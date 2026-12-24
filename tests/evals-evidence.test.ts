import { describe, expect, it } from "vitest";
import {
  evalsDefects,
  evalsEvidenceBlocks,
  evalsScorecard,
} from "@/lib/evals-evidence";

describe("evalsScorecard", () => {
  it("covers the stated date window and names its rounding rule", () => {
    expect(evalsScorecard.intro).toContain("2026-11-01 through 2026-11-14");
    expect(evalsScorecard.intro).toContain(
      "rounded to the nearest whole percent",
    );
  });

  it("lists three scored model rows with attempt counts and pass rates", () => {
    expect(evalsScorecard.rows).toHaveLength(3);
    for (const row of evalsScorecard.rows) {
      expect(row.model).toMatch(/^qwen/);
      expect(row.setup).toBe("Pi");
      expect(row.taskGroup).toBe("Software building");
      expect(row.attempts).toBeGreaterThan(0);
      expect(row.passRate).toMatch(/^\d+%$/);
    }
  });

  it("states its own limits so the numbers are not read as a controlled test", () => {
    expect(evalsScorecard.limit).toContain("not a controlled head-to-head");
  });
});

describe("evalsDefects", () => {
  it("gives each defect a title, summary and named source", () => {
    expect(evalsDefects.length).toBeGreaterThan(0);
    for (const defect of evalsDefects) {
      expect(defect.title.trim()).not.toBe("");
      expect(defect.summary.trim()).not.toBe("");
      expect(defect.source.trim()).not.toBe("");
    }
  });

  it("cites a named file in every source so claims stay traceable", () => {
    for (const defect of evalsDefects) {
      expect(defect.source).toMatch(/\.(md|csv)\b/);
    }
  });
});

describe("evalsEvidenceBlocks", () => {
  it("opens with a scorecard heading and its intro paragraph", () => {
    const blocks = evalsEvidenceBlocks();
    expect(blocks[0]).toEqual({ kind: "heading", text: "Sample scorecard" });
    expect(blocks[1].kind).toBe("paragraph");
    expect(blocks[1].text).toContain(evalsScorecard.intro);
  });

  it("folds every scorecard row into the intro paragraph", () => {
    const blocks = evalsEvidenceBlocks();
    for (const row of evalsScorecard.rows) {
      expect(blocks[1].text).toContain(
        `${row.model}: ${row.setup}, ${row.taskGroup}, ${row.attempts} attempts, ${row.passRate} pass rate.`,
      );
    }
    expect(blocks[1].text).toContain(evalsScorecard.limit);
  });

  it("emits a heading and paragraph pair for each defect", () => {
    const blocks = evalsEvidenceBlocks();
    const defectsStart = blocks.findIndex(
      (block) => block.text === "Defects the suite exposed",
    );
    expect(defectsStart).toBeGreaterThan(0);

    const tail = blocks.slice(defectsStart + 1);
    expect(tail).toHaveLength(evalsDefects.length * 2);
    evalsDefects.forEach((defect, i) => {
      expect(tail[i * 2]).toEqual({ kind: "heading", text: defect.title });
      expect(tail[i * 2 + 1]).toEqual({
        kind: "paragraph",
        // Source: the owner's ask to keep internal file names off the page.
        text: defect.summary,
      });
    });
  });

  it("returns only heading and paragraph blocks", () => {
    for (const block of evalsEvidenceBlocks()) {
      expect(["heading", "paragraph"]).toContain(block.kind);
      expect(typeof block.text).toBe("string");
    }
  });
});
