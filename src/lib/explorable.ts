// Pure logic for the Explorable figure components (src/components/Explorable).
// Kept apart from the .astro files so Vitest covers it with plain fixtures and
// the client scripts share one implementation with the server render.

/** One state of a ShareShift bar: each segment's share of the whole, in
 *  percent. Exactly one segment may be "rest", which takes what is left. */
export type ShareValue = number | "rest";

export interface ShareSegment {
  key: string;
  label: string;
  /** The segment the figure is about. It takes the signal accent. */
  focus?: boolean;
}

export interface ShareState {
  /** Short name on the switch, e.g. "Before". */
  label: string;
  /** Optional context line under the name, e.g. "Every tier called". */
  detail?: string;
  /** Share per segment key, in percent. One segment may be "rest". */
  shares: Record<string, ShareValue>;
  /** Value text per segment key, as it should be printed. */
  values: Record<string, string>;
  /** The sentence this state proves. */
  verdict: string;
}

/**
 * Resolves a ShareShift state to layout percentages. A "rest" segment takes
 * the remainder so the caller never has to print (or invent) a derived
 * figure. Throws when the shares cannot describe one whole.
 */
export function resolveShares(shares: readonly ShareValue[]): number[] {
  const restCount = shares.filter((s) => s === "rest").length;
  if (restCount > 1) {
    throw new Error("ShareShift: at most one segment may be 'rest'.");
  }
  const known = shares.reduce<number>(
    (sum, s) => (s === "rest" ? sum : sum + s),
    0,
  );
  if (shares.some((s) => s !== "rest" && (s < 0 || !Number.isFinite(s)))) {
    throw new Error("ShareShift: shares must be finite and non-negative.");
  }
  if (known > 100 + 1e-9) {
    throw new Error(`ShareShift: shares add up to ${known}, more than 100.`);
  }
  if (restCount === 0 && Math.abs(known - 100) > 1e-9) {
    throw new Error(
      `ShareShift: shares add up to ${known}; add a 'rest' segment or make them total 100.`,
    );
  }
  const rest = Math.round((100 - known) * 1000) / 1000;
  return shares.map((s) => (s === "rest" ? rest : s));
}

export interface MatrixQuestion {
  /** The question as the reader should see it. */
  question: string;
  /** Short axis name for the readout, e.g. "timeframe". */
  axis: string;
  options: string[];
}

export interface MatrixBucket {
  /** Full name, e.g. "Tier 1". */
  label: string;
  /** Short code drawn in each cell, e.g. "T1". */
  short: string;
  /** What happens to a lead in this bucket, e.g. "Call first". */
  action: string;
  /** Optional illustrative rate shown wherever this bucket appears. */
  illustrativeRate?: string;
}

/**
 * Looks up the bucket for one answer pairing in a PairingMatrix. `cells` is
 * indexed [row][column] and holds bucket indexes. Throws on a ragged or
 * out-of-range matrix so a bad fixture fails the build, not the reader.
 */
export function bucketFor(
  cells: readonly (readonly number[])[],
  row: number,
  col: number,
): number {
  const bucket = cells[row]?.[col];
  if (bucket === undefined) {
    throw new Error(`PairingMatrix: no cell at row ${row}, column ${col}.`);
  }
  return bucket;
}

/** Checks a PairingMatrix definition is rectangular and in range. */
export function assertMatrix(
  cells: readonly (readonly number[])[],
  rowCount: number,
  colCount: number,
  bucketCount: number,
): void {
  if (cells.length !== rowCount) {
    throw new Error(
      `PairingMatrix: ${cells.length} rows of cells for ${rowCount} row options.`,
    );
  }
  for (const [r, row] of cells.entries()) {
    if (row.length !== colCount) {
      throw new Error(
        `PairingMatrix: row ${r} has ${row.length} cells for ${colCount} column options.`,
      );
    }
    for (const bucket of row) {
      if (!Number.isInteger(bucket) || bucket < 0 || bucket >= bucketCount) {
        throw new Error(`PairingMatrix: bucket ${bucket} is out of range.`);
      }
    }
  }
}

export interface CutoffGeometry {
  /** How many steps are cut (not kept). */
  cut: number;
  /** Position of the cutoff line from the left edge, in percent. */
  keptPercent: number;
  /** Share of the ranked population below the cutoff, in percent. */
  cutPercent: number;
}

/**
 * Geometry for a CutoffDial. The population is ranked best to worst, left to
 * right, and split into `steps` equal bands. `kept` bands stay; the rest are
 * cut.
 */
export function cutoffGeometry(kept: number, steps: number): CutoffGeometry {
  if (!Number.isInteger(steps) || steps < 1) {
    throw new Error("CutoffDial: steps must be a positive whole number.");
  }
  const clamped = Math.min(steps, Math.max(0, Math.round(kept)));
  const keptPercent = (clamped / steps) * 100;
  const cutPercent = 100 - keptPercent;
  return {
    cut: steps - clamped,
    keptPercent,
    cutPercent,
  };
}

export interface CutoffNote {
  /** Applies while the cut share is at or below this percent. */
  upTo: number;
  text: string;
}

/** Picks the note for a cut share: the first whose `upTo` covers it. */
export function noteFor(notes: readonly CutoffNote[], cutPercent: number) {
  const sorted = [...notes].sort((a, b) => a.upTo - b.upTo);
  const hit = sorted.find((n) => cutPercent <= n.upTo + 1e-9);
  return (hit ?? sorted[sorted.length - 1])?.text ?? "";
}

/** One tier in a StackedShift paired 100% stacked bar. */
export interface StackedTier {
  key: string;
  label: string;
  tone: "high" | "mid" | "focus";
}

/** One state row (e.g. Before or After) in a StackedShift bar. */
export interface StackedRow {
  label: string;
  /** Exact printed label per tier key. */
  values: Record<string, string>;
  /** Underlying positive numeric shares used to compute proportional bar widths. */
  weights: Record<string, number>;
}

/**
 * Normalizes positive numeric weights into proportional percentages summing to
 * 100. Used when published rounded shares slightly exceed 100 (e.g. 85.9 +
 * 14.1 + 0.7 = 100.7) so bar geometry fills 100% while printed labels stay
 * exact.
 */
export function normalizeProportionalWidths(
  weights: readonly number[],
): number[] {
  if (weights.length < 2) {
    throw new Error("StackedShift: pass at least two tier weights.");
  }
  if (weights.some((w) => !Number.isFinite(w) || w <= 0)) {
    throw new Error("StackedShift: weights must be positive finite numbers.");
  }
  const total = weights.reduce((sum, w) => sum + w, 0);
  return weights.map((w) => Math.round((w / total) * 100000) / 1000);
}

/** Optional sort direction for a nested sort key. Null keeps copy order-only. */
export type AgeSortDirection = "newest" | "oldest" | null;
export type AttemptSortDirection = "fewest" | "most" | null;

export interface SortIndexDirections {
  age: AgeSortDirection;
  attempts: AttemptSortDirection;
}

export interface SortKeyLevel {
  level: number;
  key: string;
  rule: string;
}

export interface SortQueueEntry {
  lead: string;
  tier: string;
  tierRank: number;
  age: string;
  ageRank: number;
  attempts: string;
  attemptRank: number;
  reason: string;
  focus?: boolean;
}

/**
 * Builds the three-level nested sort index copy. Tier order is fixed; age and
 * call-attempt directions stay order-only while null and surface a direction
 * as soon as the corresponding single data value is set.
 */
export function buildSortIndexLevels(
  directions: SortIndexDirections,
): SortKeyLevel[] {
  const ageRule =
    directions.age === "newest"
      ? "Second sort key within each tier: newest enquiry first."
      : directions.age === "oldest"
        ? "Second sort key within each tier: oldest enquiry first."
        : "Second sort key within each tier.";

  const attemptsRule =
    directions.attempts === "fewest"
      ? "Third sort key when tier and age match: fewest prior call attempts first."
      : directions.attempts === "most"
        ? "Third sort key when tier and age match: most prior call attempts first."
        : "Third sort key when tier and age match.";

  return [
    {
      level: 1,
      key: "Tier",
      rule: "Primary sort key: Tier 1, Tier 2, then Tier 3.",
    },
    { level: 2, key: "Age", rule: ageRule },
    { level: 3, key: "Call attempts", rule: attemptsRule },
  ];
}

/**
 * Orders illustrative queue examples by tier, then age, then call attempts.
 * Unconfirmed directions default to ascending rank so the worked table still
 * demonstrates every tie-breaker cleanly and flips in one line once confirmed.
 */
export function orderSortQueue<T extends SortQueueEntry>(
  entries: readonly T[],
  directions: SortIndexDirections,
): T[] {
  const ageSign = directions.age === "oldest" ? -1 : 1;
  const attemptSign = directions.attempts === "most" ? -1 : 1;
  return [...entries].sort((a, b) => {
    if (a.tierRank !== b.tierRank) return a.tierRank - b.tierRank;
    if (a.ageRank !== b.ageRank) return (a.ageRank - b.ageRank) * ageSign;
    return (a.attemptRank - b.attemptRank) * attemptSign;
  });
}
