import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import * as callTiering from "@/components/CallTieringStory/data";
import * as leadScoring from "@/components/LeadScoringStory/data";
import { resolveCallVolumeStates } from "@/lib/explorable";
import { mapMetrics, readProject } from "@/lib/projects";
import { buildStoryParts, splitSectionAt } from "@/lib/story-segments";

const ROOT = process.cwd();
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");
const body = (slug: string) =>
  read(`src/content/projects/${slug}/index.mdoc`).replace(
    /^---\n[\s\S]*?\n---\n/,
    "",
  );

const callBody = body("call-tiering");
const leadBody = body("lead-scoring");

describe("the linked case studies use the approved figures", () => {
  it("pairs the real readiness answers with an illustrative tier layout", () => {
    expect(callTiering.MATRIX_COLS.question).toMatch(
      /reason for enquiring.*ready.*enroll/i,
    );
    expect(callTiering.MATRIX_COLS.options).toEqual([
      "Ready to enroll",
      "Gathering information",
      "Just browsing",
    ]);
    expect(callTiering.MATRIX_CELLS[0][0]).toBe(0);
    expect(callTiering.MATRIX_CELLS[3][2]).toBe(2);
    expect(callTiering.MATRIX_CELLS).toHaveLength(4);
    expect(callTiering.MATRIX_CELLS.every((row) => row.length === 3)).toBe(
      true,
    );
  });

  it("keeps the rounded call effort result and the conversion ratio", async () => {
    const project = await readProject("call-tiering");
    expect(project).not.toBeNull();
    if (!project) return;
    const values = mapMetrics("call-tiering", project.outcomeMetrics).map(
      (metric) => metric.value,
    );
    expect(values).toContain("about 30% → less than 1%");
    expect(values).toContain("8x");
    expect(project.outcomeMetrics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          value: "8x",
          label: "Tier 1 application rate versus Tier 3",
          provenance: expect.stringContaining("30-day application rates"),
        }),
      ]),
    );
    expect(
      project.outcomeMetrics.map(({ label, provenance }) => [
        label,
        provenance,
      ]),
    ).toEqual([
      [
        "Share of call effort spent on Tier 3",
        expect.stringContaining("Rounded from the published before and after"),
      ],
      [
        "Tier 1 application rate versus Tier 3",
        expect.stringContaining("30-day application rates"),
      ],
      [
        "Weekly volume after the change",
        expect.stringContaining("staffing shortfall absorbed the freed effort"),
      ],
    ]);
    expect(callTiering.EFFORT_STATES[0].values.bottom).toBe("about 30%");
    expect(callTiering.EFFORT_STATES[1].values.bottom).toBe("less than 1%");
    expect(callTiering.TIER_RATES.map((row) => [row.label, row.value])).toEqual(
      [
        ["Tier 1", "6.7%"],
        ["Tier 2", "2.5%"],
        ["Tier 3", "0.8%"],
      ],
    );
  });

  it("keeps the decile figure illustrative and the real dataset size", async () => {
    const project = await readProject("lead-scoring");
    expect(project).not.toBeNull();
    if (!project) return;
    const values = mapMetrics("lead-scoring", project.outcomeMetrics).map(
      (metric) => metric.value,
    );
    expect(values).toEqual(["98.6%", "628,176 leads", "6 stakeholders"]);
    expect(leadScoring.DECILE_HEIGHTS).toHaveLength(10);
    expect(project.outcomeMetrics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          value: "628,176 leads",
          provenance: expect.stringContaining("120 columns"),
        }),
        expect.objectContaining({
          value: "6 stakeholders",
          provenance: expect.stringContaining(
            "Senior leaders backed the design in 2026",
          ),
        }),
      ]),
    );
  });

  it("links both studies and preserves their distinct completion states", async () => {
    const call = await readProject("call-tiering");
    const lead = await readProject("lead-scoring");
    expect(call?.nextProject).toBe("lead-scoring");
    expect(call?.shippedAt).toBe("2025-11-13");
    expect(lead?.statusLabel).toBe("");
  });
});

describe("buildStoryParts: figure placements remain attached to the copy", () => {
  it("splits Call Tiering into three figure sections and a split closing section", () => {
    const parts = buildStoryParts(Markdoc.parse(callBody), [4, 2, 3]);
    expect(parts.chapters).toHaveLength(3);
    expect(parts.intro.children.length).toBeGreaterThan(0);
    expect(parts.chapters[0].before.children).toHaveLength(4);
    expect(parts.chapters[0].after.children).toHaveLength(0);
    expect(parts.chapters[1].before.children).toHaveLength(2);
    expect(parts.chapters[1].after.children).toHaveLength(4);
    const chapter2After = splitSectionAt(
      parts.chapters[1].after,
      3,
      "chapter 2 after sort-order",
    );
    expect(chapter2After.before.children).toHaveLength(3);
    expect(chapter2After.after.children).toHaveLength(1);
    expect(parts.chapters[2].title).toBe("Daily call efficiency dashboard");
    expect(parts.chapters[2].before.children).toHaveLength(3);
    expect(parts.chapters[2].after.children).toHaveLength(1);
    expect(parts.closing.children[0].type).toBe("heading");
    const closing = splitSectionAt(parts.closing, 2, "closing section");
    expect(closing.before.children).toHaveLength(2);
    expect(closing.after.children).toHaveLength(2);
    expect(callTiering.TRANSCRIPT_NUMBER_TOKENS).toEqual([
      "2017",
      "2019",
      "2021",
    ]);
    expect(callTiering.DASHBOARD_SKETCH_ROWS.map((r) => r.tier)).toEqual([
      "Tier 1",
      "Tier 2",
      "Tier 3",
    ]);
    expect(callTiering.HEADLINE_TIERS.map((t) => t.label)).toEqual([
      "Tier 1",
      "Tier 2",
      "Tier 3",
    ]);
    expect(callTiering.HEADLINE_SHIFT_ROWS[0].values).toEqual({
      t1: "57.5%",
      t2: "14.8%",
      t3: "about 30%",
    });
    expect(callTiering.HEADLINE_SHIFT_ROWS[1].values).toEqual({
      t1: "85.9%",
      t2: "14.1%",
      t3: "less than 1%",
    });
    expect(
      callTiering.MATRIX_BUCKETS.map((b) => [b.label, b.illustrativeRate]),
    ).toEqual([
      ["Tier 1", "6.7%"],
      ["Tier 2", "2.5%"],
      ["Tier 3", "0.8%"],
    ]);
    expect(callTiering.SORT_INDEX_LEVELS.map((l) => l.key)).toEqual([
      "Tier",
      "Age",
      "Call attempts",
    ]);
    expect(callTiering.SORT_INDEX_LEVELS[1].rule).toContain(
      "newest enquiry first",
    );
    expect(callTiering.SORT_INDEX_LEVELS[2].rule).toContain(
      "fewest prior call attempts first",
    );
    expect(callTiering.QUEUE_EXAMPLES).toHaveLength(6);
    const volumeStates = resolveCallVolumeStates(
      callTiering.VOLUME_TIERS,
      callTiering.VOLUME_STRATEGIES,
    );
    expect(volumeStates.map((s) => [s.label, s.totalAttempts])).toEqual([
      ["6 calls for every tier", 6000],
      ["Staggered by tier (6, 4, 2)", 4500],
      ["Reduced further (4, 2, 1)", 2800],
    ]);
  });

  it("splits Lead Scoring into one figure chapter and a close", () => {
    const parts = buildStoryParts(Markdoc.parse(leadBody), [13]);
    expect(parts.chapters).toHaveLength(1);
    expect(parts.chapters[0].before.children).toHaveLength(13);
    expect(parts.chapters[0].after.children.length).toBeGreaterThan(0);
    expect(parts.closing.children[0].type).toBe("heading");
  });

  it("fails when an expected section or figure setup is missing", () => {
    const oneHeading = "Intro.\n\n## Only section\n\nOne.\n\nTwo.\n\nThree.\n";
    expect(() => buildStoryParts(Markdoc.parse(oneHeading), [3, 3])).toThrow(
      /expected 3 h2 sections/,
    );
    const noFigureBody =
      "Intro.\n\n## A\n\nOnly paragraph.\n\n## Closing\n\nEnd.\n";
    expect(() => buildStoryParts(Markdoc.parse(noFigureBody), [3])).toThrow(
      /cannot sit after block 3/,
    );
  });
});
