import { describe, expect, it } from "vitest";
import {
  assertMatrix,
  bucketFor,
  buildSortIndexLevels,
  cutoffGeometry,
  normalizeProportionalWidths,
  noteFor,
  orderSortQueue,
  resolveShares,
  type SortQueueEntry,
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
  });

  it("refuses shares that cannot describe one whole", () => {
    expect(() => resolveShares([60, 30])).toThrow(/add a 'rest' segment/);
    expect(() => resolveShares([80, 30, "rest"])).toThrow(/more than 100/);
    expect(() => resolveShares(["rest", "rest"])).toThrow(/at most one/);
    expect(() => resolveShares([-5, "rest"])).toThrow(/non-negative/);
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

describe("buildSortIndexLevels and orderSortQueue: nested key order and single-line direction flips", () => {
  it("states key order only when age and attempt directions are null", () => {
    const levels = buildSortIndexLevels({ age: null, attempts: null });
    expect(levels.map((l) => l.key)).toEqual(["Tier", "Age", "Call attempts"]);
    expect(levels[1].rule).not.toMatch(/newest|oldest/i);
    expect(levels[2].rule).not.toMatch(/fewest|most/i);
  });

  it("includes explicit direction wording when age or attempt direction is set", () => {
    const asc = buildSortIndexLevels({ age: "newest", attempts: "fewest" });
    expect(asc[1].rule).toContain("newest enquiry first");
    expect(asc[2].rule).toContain("fewest prior call attempts first");

    const desc = buildSortIndexLevels({ age: "oldest", attempts: "most" });
    expect(desc[1].rule).toContain("oldest enquiry first");
    expect(desc[2].rule).toContain("most prior call attempts first");
  });

  it("orders queue rows by tier, then age, then call attempts and flips in one line", () => {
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

    expect(
      orderSortQueue(rows, { age: null, attempts: null }).map((r) => r.lead),
    ).toEqual([
      "T1 recent none",
      "T1 recent prior",
      "T1 earlier none",
      "T2 recent",
    ]);

    expect(
      orderSortQueue(rows, { age: "oldest", attempts: "most" }).map(
        (r) => r.lead,
      ),
    ).toEqual([
      "T1 earlier none",
      "T1 recent prior",
      "T1 recent none",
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
