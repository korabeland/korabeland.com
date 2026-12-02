import { describe, expect, it } from "vitest";
import {
  assertMatrix,
  assertOptionCompare,
  bucketFor,
  buildSortIndexLevels,
  cutoffGeometry,
  groupOuterEdges,
  groupOutlineShadow,
  normalizeProportionalWidths,
  noteFor,
  orderSortQueue,
  resolveCallVolumeStates,
  resolveShares,
  type SortQueueEntry,
  shareSegmentStateFlags,
} from "@/lib/explorable";

// The pure logic behind the Explorable figures. Each case states a reader-
// visible behaviour: where a bar segment ends, which tier a pairing lands in,
// where the cutoff band sits, which note the reader sees.

describe("resolveShares: a ShareShift state becomes bar widths", () => {
  it("gives the 'rest' segment whatever the named shares leave", () => {
    expect(resolveShares(["rest", 27.8])).toEqual([72.2, 27.8]);
    expect(resolveShares(["rest", 0.7])).toEqual([99.3, 0.7]);
  });

  it("accepts shares that already total 100 with no rest segment", () => {
    expect(resolveShares([60, 40])).toEqual([60, 40]);
    expect(resolveShares([100, 0])).toEqual([100, 0]);
  });

  it("refuses shares that cannot describe one whole", () => {
    expect(() => resolveShares([60, 30])).toThrow(/add a 'rest' segment/);
    expect(() => resolveShares([80, 30, "rest"])).toThrow(/more than 100/);
    expect(() => resolveShares(["rest", "rest"])).toThrow(/at most one/);
    expect(() => resolveShares([-5, "rest"])).toThrow(/non-negative/);
  });
});

describe("ShareShift segment presentation: illustrative and zero-share marks", () => {
  it("keeps the illustrative mark and records a zero-width held-out state", () => {
    const flags = shareSegmentStateFlags(
      { key: "held", label: "Held out", illustrative: true },
      [
        [100, 0],
        [85, 15],
      ],
      1,
    );
    expect(flags).toEqual({ illustrative: true, zeroStates: [true, false] });
  });
});

describe("OptionCompare validation: every option has a known rating per criterion", () => {
  const criteria = [
    { key: "cost", label: "Cost at pilot scale" },
    { key: "security", label: "Security posture" },
  ];
  const option = {
    key: "challenger",
    label: "The challenger as offered",
    ratings: { cost: "stronger", security: "weaker" } as const,
    verdict:
      "More than 10× cheaper, but weaker on security before the contract work.",
  };

  it("accepts complete ratings", () => {
    expect(() => assertOptionCompare([option, option], criteria)).not.toThrow();
  });

  it("rejects missing and unknown ratings", () => {
    expect(() =>
      assertOptionCompare(
        [{ ...option, ratings: { cost: "stronger" } as never }, option],
        criteria,
      ),
    ).toThrow(/missing a rating/);
    expect(() =>
      assertOptionCompare(
        [
          {
            ...option,
            ratings: { cost: "neutral", security: "weaker" } as never,
          },
          option,
        ],
        criteria,
      ),
    ).toThrow(/unknown rating/);
  });
});

describe("bucketFor and assertMatrix: a pairing lands in one tier", () => {
  const cells = [
    [0, 1],
    [1, 2],
  ];

  it("returns the bucket at a row and column", () => {
    expect(bucketFor(cells, 0, 0)).toBe(0);
    expect(bucketFor(cells, 1, 1)).toBe(2);
  });

  it("refuses a pairing the matrix does not define", () => {
    expect(() => bucketFor(cells, 2, 0)).toThrow(/no cell/);
  });

  it("accepts a rectangular matrix whose buckets are in range", () => {
    expect(() => assertMatrix(cells, 2, 2, 3)).not.toThrow();
  });

  it("refuses a ragged matrix or an unknown bucket", () => {
    expect(() => assertMatrix(cells, 3, 2, 3)).toThrow(/rows of cells/);
    expect(() => assertMatrix([[0], [1, 2]], 2, 2, 3)).toThrow(/row 0/);
    expect(() => assertMatrix(cells, 2, 2, 2)).toThrow(/out of range/);
  });
});

describe("cutoffGeometry: the kept and cut shares", () => {
  it("cuts nothing when every step is kept", () => {
    const g = cutoffGeometry(10, 10);
    expect(g).toMatchObject({ cut: 0, keptPercent: 100, cutPercent: 0 });
  });

  it("reports the share cut by a fine cutoff", () => {
    const g = cutoffGeometry(8, 10);
    expect(g.cutPercent).toBe(20);
  });

  it("reports the shares for a midpoint cutoff", () => {
    const g = cutoffGeometry(5, 10);
    expect(g).toMatchObject({ cut: 5, keptPercent: 50, cutPercent: 50 });
  });

  it("clamps a cutoff outside the scale", () => {
    expect(cutoffGeometry(14, 10).cut).toBe(0);
    expect(cutoffGeometry(-3, 10).cut).toBe(10);
  });

  it("refuses a scale with no steps", () => {
    expect(() => cutoffGeometry(1, 0)).toThrow(/positive whole number/);
  });
});

describe("noteFor: the plain-language note for a cut share", () => {
  const notes = [
    { upTo: 50, text: "half" },
    { upTo: 0, text: "none" },
    { upTo: 30, text: "tiers" },
  ];

  it("picks the first note whose ceiling covers the cut, in any order", () => {
    expect(noteFor(notes, 0)).toBe("none");
    expect(noteFor(notes, 30)).toBe("tiers");
    expect(noteFor(notes, 40)).toBe("half");
  });

  it("falls back to the last note past every ceiling", () => {
    expect(noteFor(notes, 90)).toBe("half");
  });
});

describe("buildSortIndexLevels and orderSortQueue: fixed nested key order", () => {
  it("describes the required tier, age, and attempt sort keys", () => {
    const levels = buildSortIndexLevels();
    expect(levels.map((l) => l.key)).toEqual(["Tier", "Age", "Call attempts"]);
    expect(levels[0].rule).toContain("Tier 1, Tier 2, then Tier 3");
    expect(levels[1].rule).toContain("newest enquiry first");
    expect(levels[2].rule).toContain("fewest prior call attempts first");
  });

  it("orders queue rows by tier, then newest age, then fewest attempts", () => {
    const rows: SortQueueEntry[] = [
      {
        lead: "T2 recent",
        tier: "Tier 2",
        tierRank: 2,
        age: "Recent",
        ageRank: 0,
        attempts: "None",
        attemptRank: 0,
        reason: "tier 2",
      },
      {
        lead: "T1 earlier none",
        tier: "Tier 1",
        tierRank: 1,
        age: "Earlier",
        ageRank: 1,
        attempts: "None",
        attemptRank: 0,
        reason: "older tier 1",
      },
      {
        lead: "T1 recent prior",
        tier: "Tier 1",
        tierRank: 1,
        age: "Recent",
        ageRank: 0,
        attempts: "Prior call",
        attemptRank: 1,
        reason: "tied tier and age",
      },
      {
        lead: "T1 recent none",
        tier: "Tier 1",
        tierRank: 1,
        age: "Recent",
        ageRank: 0,
        attempts: "None",
        attemptRank: 0,
        reason: "top",
      },
    ];

    expect(orderSortQueue(rows).map((r) => r.lead)).toEqual([
      "T1 recent none",
      "T1 recent prior",
      "T1 earlier none",
      "T2 recent",
    ]);
  });
});

describe("normalizeProportionalWidths: StackedShift bar geometry", () => {
  it("normalizes rounded shares that slightly exceed 100 into proportional percentages summing to 100", () => {
    const before = normalizeProportionalWidths([57.5, 14.8, 27.8]);
    expect(before.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 2);
    expect(before[0]).toBeGreaterThan(57);
    expect(before[2]).toBeGreaterThan(27);

    const after = normalizeProportionalWidths([85.9, 14.1, 0.7]);
    expect(after.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 2);
    expect(after[0]).toBeGreaterThan(85);
    expect(after[2]).toBeLessThan(1);
  });

  it("refuses fewer than two weights or non-positive values", () => {
    expect(() => normalizeProportionalWidths([100])).toThrow(/at least two/);
    expect(() => normalizeProportionalWidths([50, 0])).toThrow(/positive/);
    expect(() => normalizeProportionalWidths([50, -1])).toThrow(/positive/);
  });
});

describe("groupOuterEdges and groupOutlineShadow: one outer outline per tier group", () => {
  const matrix = [
    [0, 0, 1],
    [0, 1, 1],
    [1, 1, 2],
    [1, 2, 2],
  ];

  it("marks only outer edges where neighbours belong to another tier or outside the grid", () => {
    // Tier 1 top-left shares right (0,1) and bottom (1,0) with Tier 1.
    expect(groupOuterEdges(matrix, 0, 0)).toEqual({
      top: true,
      right: false,
      bottom: false,
      left: true,
    });
    // Tier 2 interior corner (1,1) borders Tier 2 on right and bottom.
    expect(groupOuterEdges(matrix, 1, 1)).toEqual({
      top: true,
      right: false,
      bottom: false,
      left: true,
    });
    // Tier 3 bottom-right (3,2) borders Tier 3 on top and left.
    expect(groupOuterEdges(matrix, 3, 2)).toEqual({
      top: false,
      right: true,
      bottom: true,
      left: false,
    });
  });

  it("formats only active edges into CSS inset box-shadows", () => {
    expect(groupOutlineShadow(matrix, 0, 0)).toBe(
      "inset 0 2px 0 0 var(--ink), inset 2px 0 0 0 var(--ink)",
    );
    expect(groupOutlineShadow(matrix, 3, 2, "var(--signal)")).toBe(
      "inset 0 -2px 0 0 var(--signal), inset -2px 0 0 0 var(--signal)",
    );
  });
});

describe("resolveCallVolumeStates: illustrative call-attempt totals and savings", () => {
  const tiers = [
    { key: "t1", label: "Tier 1", leads: 550, tone: "high" as const },
    { key: "t2", label: "Tier 2", leads: 150, tone: "mid" as const },
    { key: "t3", label: "Tier 3", leads: 300, tone: "focus" as const },
  ];
  const strategies = [
    {
      key: "flat",
      label: "6 calls for every tier",
      callsEach: { t1: 6, t2: 6, t3: 6 },
    },
    {
      key: "staggered",
      label: "Staggered by tier (6, 4, 2)",
      callsEach: { t1: 6, t2: 4, t3: 2 },
    },
    {
      key: "reduced",
      label: "Reduced further (4, 2, 1)",
      callsEach: { t1: 4, t2: 2, t3: 1 },
    },
  ];

  it("computes totals, savings, and bar widths against the baseline maximum", () => {
    const resolved = resolveCallVolumeStates(tiers, strategies);
    expect(resolved.map((s) => s.totalAttempts)).toEqual([6000, 4500, 2800]);
    expect(resolved.map((s) => s.deltaText)).toEqual([
      "",
      "1,500 fewer (25% less)",
      "3,200 fewer (53% less)",
    ]);
    expect(resolved[0].rows.map((r) => r.attempts)).toEqual([3300, 900, 1800]);
    expect(resolved[1].rows.map((r) => r.attempts)).toEqual([3300, 600, 600]);
    expect(resolved[2].rows.map((r) => r.attempts)).toEqual([2200, 300, 300]);
    expect(
      resolved[0].rows.reduce((sum, r) => sum + r.widthPercent, 0),
    ).toBeCloseTo(100, 2);
    expect(
      resolved[1].rows.reduce((sum, r) => sum + r.widthPercent, 0),
    ).toBeCloseTo(75, 2);
  });

  it("rejects broken strategy fixtures", () => {
    expect(() => resolveCallVolumeStates([], strategies)).toThrow(
      /at least one tier/,
    );
    expect(() => resolveCallVolumeStates(tiers, [strategies[0]])).toThrow(
      /at least two strategies/,
    );
    expect(() =>
      resolveCallVolumeStates(tiers, [strategies[1], strategies[0]]),
    ).toThrow(/exceeds baseline/);
  });
});
