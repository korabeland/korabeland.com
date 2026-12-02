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
  /** Draw an unsupported share with a hatch instead of a measured solid. */
  illustrative?: boolean;
}

export function shareSegmentStateFlags(
  segment: ShareSegment,
  layouts: readonly (readonly number[])[],
  segmentIndex: number,
): { illustrative: boolean; zeroStates: boolean[] } {
  return {
    illustrative: segment.illustrative === true,
    zeroStates: layouts.map((layout) => layout[segmentIndex] === 0),
  };
}

export type OptionRating = "stronger" | "weaker" | "covered";

export interface CompareOption {
  key: string;
  label: string;
  ratings: Record<string, OptionRating>;
  verdict: string;
}

export interface CompareCriterion {
  key: string;
  label: string;
}

export function assertOptionCompare(
  options: readonly CompareOption[],
  criteria: readonly CompareCriterion[],
): void {
  if (options.length < 2) {
    throw new Error("OptionCompare: pass at least two options.");
  }
  if (criteria.length === 0) {
    throw new Error("OptionCompare: pass at least one criterion.");
  }
  const keys = new Set(criteria.map((criterion) => criterion.key));
  for (const option of options) {
    for (const criterion of criteria) {
      const rating = option.ratings[criterion.key];
      if (rating === undefined) {
        throw new Error(
          `OptionCompare: ${option.label} is missing a rating for ${criterion.label}.`,
        );
      }
      if (!["stronger", "weaker", "covered"].includes(rating)) {
        throw new Error(
          `OptionCompare: ${option.label} has an unknown rating for ${criterion.label}.`,
        );
      }
    }
    if (Object.keys(option.ratings).some((key) => !keys.has(key))) {
      throw new Error(
        `OptionCompare: ${option.label} has a rating for an unknown criterion.`,
      );
    }
  }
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

export interface GroupEdges {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

/**
 * Identifies which edges of cell (row, col) border a different bucket (or the
 * matrix boundary) so hovering or focusing a tier draws one outer outline
 * around the entire tier group rather than a box per cell.
 */
export function groupOuterEdges(
  cells: readonly (readonly number[])[],
  row: number,
  col: number,
): GroupEdges {
  const bucket = bucketFor(cells, row, col);
  return {
    top: cells[row - 1]?.[col] !== bucket,
    right: cells[row]?.[col + 1] !== bucket,
    bottom: cells[row + 1]?.[col] !== bucket,
    left: cells[row]?.[col - 1] !== bucket,
  };
}

/** Builds the CSS inset box-shadow string for a cell's outer group edges. */
export function groupOutlineShadow(
  cells: readonly (readonly number[])[],
  row: number,
  col: number,
  color = "var(--ink)",
): string {
  const edges = groupOuterEdges(cells, row, col);
  const shadows: string[] = [];
  if (edges.top) shadows.push(`inset 0 2px 0 0 ${color}`);
  if (edges.bottom) shadows.push(`inset 0 -2px 0 0 ${color}`);
  if (edges.left) shadows.push(`inset 2px 0 0 0 ${color}`);
  if (edges.right) shadows.push(`inset -2px 0 0 0 ${color}`);
  return shadows.join(", ") || "none";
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

/** Builds the fixed three-level nested sort index copy. */
export function buildSortIndexLevels(): SortKeyLevel[] {
  return [
    {
      level: 1,
      key: "Tier",
      rule: "Primary sort key: Tier 1, Tier 2, then Tier 3.",
    },
    {
      level: 2,
      key: "Age",
      rule: "Second sort key within each tier: newest enquiry first.",
    },
    {
      level: 3,
      key: "Call attempts",
      rule: "Third sort key when tier and age match: fewest prior call attempts first.",
    },
  ];
}

/** Orders illustrative queue examples by tier, then age, then call attempts. */
export function orderSortQueue<T extends SortQueueEntry>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((a, b) => {
    if (a.tierRank !== b.tierRank) return a.tierRank - b.tierRank;
    if (a.ageRank !== b.ageRank) return a.ageRank - b.ageRank;
    return a.attemptRank - b.attemptRank;
  });
}

export interface CallVolumeTier {
  key: string;
  label: string;
  leads: number;
  tone: "high" | "mid" | "focus";
}

export interface CallVolumeStrategy {
  key: string;
  label: string;
  /** Call attempts per lead for each tier key. */
  callsEach: Record<string, number>;
}

export interface CallVolumeResolvedRow {
  key: string;
  label: string;
  leads: number;
  tone: "high" | "mid" | "focus";
  callsEach: number;
  attempts: number;
  widthPercent: number;
}

export interface CallVolumeResolvedState {
  key: string;
  label: string;
  totalAttempts: number;
  savedAttempts: number;
  savedPercent: number;
  deltaText: string;
  rows: CallVolumeResolvedRow[];
}

/**
 * Resolves illustrative call-volume strategies against the first strategy's
 * total attempts (the baseline maximum). Throws on invalid counts so a broken
 * fixture fails the build rather than printing bad arithmetic.
 */
export function resolveCallVolumeStates(
  tiers: readonly CallVolumeTier[],
  strategies: readonly CallVolumeStrategy[],
): CallVolumeResolvedState[] {
  if (tiers.length < 1) {
    throw new Error("CallVolume: pass at least one tier.");
  }
  if (strategies.length < 2) {
    throw new Error("CallVolume: pass at least two strategies.");
  }
  if (tiers.some((t) => !Number.isFinite(t.leads) || t.leads < 0)) {
    throw new Error("CallVolume: tier leads must be finite and non-negative.");
  }

  const rawTotals = strategies.map((strategy) =>
    tiers.reduce((sum, tier) => {
      const each = strategy.callsEach[tier.key];
      if (each === undefined || !Number.isFinite(each) || each < 0) {
        throw new Error(
          `CallVolume: strategy "${strategy.key}" has invalid callsEach for "${tier.key}".`,
        );
      }
      return sum + tier.leads * each;
    }, 0),
  );

  const baseline = rawTotals[0];
  if (baseline <= 0) {
    throw new Error("CallVolume: baseline total attempts must be positive.");
  }

  return strategies.map((strategy, idx) => {
    const totalAttempts = rawTotals[idx];
    if (totalAttempts > baseline) {
      throw new Error(
        `CallVolume: strategy "${strategy.key}" (${totalAttempts}) exceeds baseline (${baseline}).`,
      );
    }
    const savedAttempts = baseline - totalAttempts;
    const savedPercent = Math.round((savedAttempts / baseline) * 100);
    const deltaText =
      savedAttempts > 0
        ? `${savedAttempts.toLocaleString("en-US")} fewer (${savedPercent}% less)`
        : "";

    const rows: CallVolumeResolvedRow[] = tiers.map((tier) => {
      const callsEach = strategy.callsEach[tier.key];
      const attempts = tier.leads * callsEach;
      const widthPercent = Math.round((attempts / baseline) * 100000) / 1000;
      return {
        key: tier.key,
        label: tier.label,
        leads: tier.leads,
        tone: tier.tone,
        callsEach,
        attempts,
        widthPercent,
      };
    });

    return {
      key: strategy.key,
      label: strategy.label,
      totalAttempts,
      savedAttempts,
      savedPercent,
      deltaText,
      rows,
    };
  });
}
