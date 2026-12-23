// The one map of the /lab topics. Every published side project and lab tool
// belongs to exactly one topic here, by its link.
import type { LabTool } from "./lab-tools";
import { type ProjectSummary, projectHref, projectStatus } from "./projects";

export type LabKind = "Case study" | "Interactive" | "Code";

export interface LabEntry {
  href: string;
  title: string;
  kind: LabKind;
  /** A case study's result, or a tool's sentence. Only a pick shows it. */
  detail: string;
  status?: "shipped" | "in-flight";
}

export interface LabTopic {
  id: string;
  name: string;
  line: string;
  /** Links in page order. The first is the pick: shown large, with a picture
   *  that src/pages/lab/index.astro chooses by link, so a new pick needs one
   *  added there. */
  hrefs: readonly [string, ...string[]];
}

export interface LabGroup {
  id: string;
  name: string;
  line: string;
  pick?: LabEntry;
  rest: LabEntry[];
}

export const labTopics: readonly LabTopic[] = [
  {
    id: "everyday",
    name: "AI in everyday life",
    line: "Systems I built to plan work and life.",
    hrefs: [
      "/lab/personal-os",
      "/lab/relocation-playbook",
      "https://github.com/korabeland/used-car-search",
    ],
  },
  {
    id: "models",
    name: "Choosing AI models",
    line: "Tests and tools for picking the right model for a job.",
    hrefs: [
      "/lab/evals",
      "/lab/escalation-break-even",
      "/lab/perian",
      "/lab/will-it-fit",
    ],
  },
  {
    id: "agents",
    name: "Running AI agents",
    line: "How I direct agents and check what they make.",
    hrefs: [
      "/lab/agent-fleet-day",
      "https://github.com/korabeland/deploy-shield",
    ],
  },
];

/** Throws on an entry with no topic, so a build never drops one unnoticed. */
export function groupLabEntries(
  projects: readonly ProjectSummary[],
  tools: readonly LabTool[],
  topics: readonly LabTopic[] = labTopics,
): LabGroup[] {
  const entries = new Map<string, LabEntry>();
  for (const project of projects) {
    if (project.category !== "side") continue;
    const href = projectHref(project);
    entries.set(href, {
      href,
      title: project.title,
      kind: "Case study",
      detail: project.outcome,
      status: projectStatus(project),
    });
  }
  for (const tool of tools) {
    entries.set(tool.href, {
      href: tool.href,
      title: tool.title,
      kind: tool.href.startsWith("https://") ? "Code" : "Interactive",
      detail: tool.description,
    });
  }

  const grouped = new Set(topics.flatMap((topic) => topic.hrefs));
  const missing = [...entries.keys()].filter((href) => !grouped.has(href));
  if (missing.length > 0) {
    throw new Error(
      `No lab topic for ${missing.join(", ")}. Add it to labTopics in src/lib/lab-groups.ts.`,
    );
  }

  return topics.flatMap(({ id, name, line, hrefs }) => {
    const pick = entries.get(hrefs[0]);
    const rest = hrefs.slice(1).flatMap((href) => entries.get(href) ?? []);
    return pick || rest.length > 0 ? [{ id, name, line, pick, rest }] : [];
  });
}

/** The side projects whose result /lab prints, for citations that point there. */
export function projectsWithResultOnLab(
  projects: readonly ProjectSummary[],
): ProjectSummary[] {
  const picks = new Set(labTopics.map((topic) => topic.hrefs[0]));
  return projects.filter((project) => picks.has(projectHref(project)));
}
