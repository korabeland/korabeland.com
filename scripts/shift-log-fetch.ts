// The GitHub contribution-calendar fetch + validation behind gen-shift-log.ts,
// split out so Vitest can drive the failure paths (timeout, bad shape) with an
// injected fetch. No filesystem access here: the caller owns the seed fallback.

// No login constant: the live path queries `viewer`, so the account is
// whoever owns GITHUB_CONTRIB_TOKEN (Korab). The seed is a fixed committed file.
const CONTRIBUTION_LEVELS = [
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
] as const;

interface RawDay {
  date: string;
  contributionCount: number;
  contributionLevel: string;
}

// The response is validated at runtime before use; this type makes the
// optional-chained navigation compile without asserting the data is present.
interface GraphQLCalendarResponse {
  data?: {
    viewer?: {
      contributionsCollection?: {
        contributionCalendar?: {
          totalContributions: number;
          weeks: { contributionDays: RawDay[] }[];
        };
      };
    };
  };
}

// `viewer`, NOT `user(login:)`. The public `user(login:)` calendar returns
// PUBLIC contributions only, regardless of token — so it would ignore private
// work entirely. `viewer` resolves to the token owner and includes PRIVATE
// contribution counts *iff* "Include private contributions on my profile" is
// enabled in GitHub profile settings. Both the query and that setting are
// load-bearing: flip one without the other and private work stays invisible.
// (The tokenless path copies a committed public seed — public-only by nature —
// so private counts only ever appear on the live token GraphQL path.)
const QUERY = `query {
  viewer {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

export interface Calendar {
  total: number;
  weeks: { days: { date: string; count: number; level: string }[] }[];
}

// A normal GraphQL response lands in about a second; 15s leaves ample room for a
// slow one while bounding a stalled connection, which would otherwise hold the
// build until the platform's own build timeout and never reach the seed fallback.
export const FETCH_TIMEOUT_MS = 15_000;

export interface FetchCalendarOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export type FetchCalendarResult =
  | { calendar: Calendar; reason: null }
  | { calendar: null; reason: string };

export type SeedFallbackReason =
  | { kind: "no-token" }
  | { kind: "fetch-failed"; detail?: string };

/** Formats a human-readable fallback reason that always names no-token or fetch-failed. */
export function formatFallbackReason(reason: SeedFallbackReason): string {
  if (reason.kind === "no-token") {
    return "no token (GITHUB_CONTRIB_TOKEN not set in env or .env.local)";
  }
  const detail = reason.detail?.trim();
  if (!detail) return "fetch failed";
  return /^fetch failed\b/i.test(detail) ? detail : `fetch failed (${detail})`;
}

/** Escapes special characters for GitHub Actions workflow command data. */
function escapeGitHubAnnotationData(message: string): string {
  return message
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A");
}

/** Formats the visible build-log warning emitted whenever shift-log falls back to the seed. */
export function formatBuildFallbackWarning(
  reason: SeedFallbackReason,
  outFile: string,
): string {
  const summary = formatFallbackReason(reason);
  return [
    "========================================================================",
    `[WARNING] gen-shift-log: SEED FALLBACK — ${summary}`,
    `Copied committed seed → ${outFile}`,
    "The home-page shift log will render seed data instead of live GitHub contributions.",
    "========================================================================",
  ].join("\n");
}

/** Formats the GitHub Actions ::warning:: annotation for CI visibility. */
export function formatCiFallbackAnnotation(reason: SeedFallbackReason): string {
  const summary = formatFallbackReason(reason);
  const message = `gen-shift-log: SEED FALLBACK — ${summary}. Copied committed seed; home-page shift log will render seed data.`;
  return `::warning::${escapeGitHubAnnotationData(message)}`;
}

/** Emits the build-log warning and, under GitHub Actions, a ::warning:: annotation on stdout. */
export function emitSeedFallbackWarning(
  reason: SeedFallbackReason,
  outFile: string,
  {
    env = process.env,
    warn = console.warn,
    log = console.log,
  }: {
    env?: NodeJS.ProcessEnv;
    warn?: (message: string) => void;
    log?: (message: string) => void;
  } = {},
): void {
  warn(formatBuildFallbackWarning(reason, outFile));
  if (env.GITHUB_ACTIONS === "true") {
    log(formatCiFallbackAnnotation(reason));
  }
}

/** Returns the validated calendar plus a failure reason when unavailable. */
export async function fetchCalendarWithReason(
  token: string,
  {
    fetchImpl = fetch,
    timeoutMs = FETCH_TIMEOUT_MS,
  }: FetchCalendarOptions = {},
): Promise<FetchCalendarResult> {
  let json: unknown;
  try {
    // The signal also covers reading the body, so a response that starts and
    // then stalls is aborted too.
    const resp = await fetchImpl("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "korabeland.com-shift-log",
      },
      body: JSON.stringify({ query: QUERY }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) {
      const detail = `GitHub GraphQL returned HTTP ${resp.status}`;
      console.warn(`gen-shift-log: ${detail}`);
      return { calendar: null, reason: detail };
    }
    json = await resp.json();
  } catch (err) {
    const timedOut = (err as Error).name === "TimeoutError";
    const detail = timedOut
      ? `timed out after ${timeoutMs}ms`
      : (err as Error).message;
    console.warn(
      timedOut
        ? `gen-shift-log: fetch timed out after ${timeoutMs}ms`
        : `gen-shift-log: fetch failed: ${detail}`,
    );
    return { calendar: null, reason: detail };
  }

  // Validate shape before accepting. contributionLevel returns enum STRINGS
  // (NONE..FOURTH_QUARTILE), not 0-4 numbers — validating against numbers would
  // reject every real response and permanently route production to the seed.
  const calendar = (json as GraphQLCalendarResponse)?.data?.viewer
    ?.contributionsCollection?.contributionCalendar;

  if (!calendar || !Array.isArray(calendar.weeks)) {
    const detail = "response missing contributionCalendar/weeks";
    console.warn(`gen-shift-log: ${detail}`);
    return { calendar: null, reason: detail };
  }
  if (calendar.weeks.length < 52) {
    const detail = `only ${calendar.weeks.length} weeks (< 52)`;
    console.warn(`gen-shift-log: ${detail}; rejecting`);
    return { calendar: null, reason: detail };
  }

  const weeks: Calendar["weeks"] = [];
  for (const week of calendar.weeks) {
    if (!Array.isArray(week.contributionDays)) {
      const detail = "a week is missing contributionDays";
      console.warn(`gen-shift-log: ${detail}`);
      return { calendar: null, reason: detail };
    }
    const days = [];
    for (const day of week.contributionDays) {
      if (
        typeof day.date !== "string" ||
        typeof day.contributionCount !== "number" ||
        !CONTRIBUTION_LEVELS.includes(
          day.contributionLevel as (typeof CONTRIBUTION_LEVELS)[number],
        )
      ) {
        console.warn(
          `gen-shift-log: malformed day ${JSON.stringify(day)}; rejecting`,
        );
        return { calendar: null, reason: "malformed day in response" };
      }
      days.push({
        date: day.date,
        count: day.contributionCount,
        level: day.contributionLevel,
      });
    }
    weeks.push({ days });
  }

  return {
    calendar: { total: calendar.totalContributions, weeks },
    reason: null,
  };
}

/** Returns the validated calendar, or null on ANY failure (caller falls back to the seed). */
export async function fetchCalendar(
  token: string,
  options: FetchCalendarOptions = {},
): Promise<Calendar | null> {
  const result = await fetchCalendarWithReason(token, options);
  return result.calendar;
}
