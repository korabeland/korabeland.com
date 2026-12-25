import { createReader } from "@keystatic/core/reader";
import keystaticConfig from "../../keystatic.config";

interface ExperienceAchievement {
  text: string;
  /** The words of `text` to show in bold. */
  metric: string | null;
}
interface ExperienceTestimonial {
  quote: string;
  attribution: string;
  sourceUrl: string | null;
}
export interface ExperienceSummary {
  slug: string;
  company: string;
  role: string;
  location: string;
  startDate: string | null;
  endDate: string | null;
  current: boolean;
  achievements: ExperienceAchievement[];
  tags: string[];
  testimonial: ExperienceTestimonial | null;
}

/**
 * The subset of a Keystatic `experience` entry the reader returns, with the
 * same nullability. Declared explicitly so the pure mappers below are testable
 * with plain fixtures instead of a live filesystem reader.
 */
export interface RawExperienceEntry {
  company: string;
  role: string;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  achievements: readonly {
    text: string;
    metricValue: string | null;
  }[];
  tags: readonly string[];
  testimonial: {
    quote: string | null;
    attribution: string | null;
    sourceUrl: string | null;
  };
}

/**
 * Map one raw entry to a template-ready summary. Coalesces every optional field
 * so `undefined`/`null` never leaks into markup, and drops the testimonial
 * entirely when there is no quote. Throws when a bullet's highlight is not in
 * its sentence, so an edit to one never silently drops the bold.
 */
export function mapExperienceEntry(
  slug: string,
  raw: RawExperienceEntry,
): ExperienceSummary {
  const quote = raw.testimonial.quote ?? "";
  return {
    slug,
    company: raw.company,
    role: raw.role,
    location: raw.location ?? "",
    startDate: raw.startDate,
    endDate: raw.endDate,
    current: !raw.endDate,
    achievements: raw.achievements.map((a) => {
      const metric = a.metricValue || null;
      if (metric && !a.text.includes(metric)) {
        throw new Error(
          `Experience "${slug}": the highlight "${metric}" is not in "${a.text}".`,
        );
      }
      return { text: a.text, metric };
    }),
    tags: [...raw.tags],
    testimonial: quote
      ? {
          quote,
          attribution: raw.testimonial.attribution ?? "",
          sourceUrl: raw.testimonial.sourceUrl ?? null,
        }
      : null,
  };
}

/**
 * Reverse-chronological by start date, with current roles (no end date) floated
 * to the top. Pure and non-mutating.
 */
export function sortExperience(
  entries: ExperienceSummary[],
): ExperienceSummary[] {
  return [...entries].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    const ad = a.startDate ?? "";
    const bd = b.startDate ?? "";
    return bd.localeCompare(ad);
  });
}

/**
 * Year-only period label for a role: "2020–present" for a current role, else
 * "2018–2020". Years only (ranges-safe per the disclosure gate); en dash and
 * no spaces mirror the case-study span format.
 */
export function formatExperiencePeriod(role: {
  startDate: string | null;
  endDate: string | null;
  current: boolean;
}): string {
  const start = role.startDate ? role.startDate.slice(0, 4) : "";
  const end =
    role.current || !role.endDate ? "present" : role.endDate.slice(0, 4);
  return start ? `${start}–${end}` : end;
}

const reader = createReader(process.cwd(), keystaticConfig);

export async function listExperience(): Promise<ExperienceSummary[]> {
  const slugs = await reader.collections.experience.list();
  const entries: ExperienceSummary[] = [];
  for (const slug of slugs) {
    const raw = await reader.collections.experience.read(slug);
    if (!raw) continue;
    entries.push(mapExperienceEntry(slug, raw));
  }
  return sortExperience(entries);
}
