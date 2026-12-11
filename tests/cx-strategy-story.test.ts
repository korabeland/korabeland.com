// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildSiteCorpus } from "@/lib/ask/site";
import { mapMetrics, readProject } from "@/lib/projects";

const FIGURE_ONE_TITLE =
  "Step through how 4,363 data points became a cited report.";
const FIGURE_TWO_TITLE = "How many of the 17 functions raised each problem.";

describe("CX strategy case study published contract and emitted corpus", () => {
  it("exposes the approved frontmatter, outcome metrics, and nextProject loop via project readers", async () => {
    const project = await readProject("cx-strategy");
    const chatbot = await readProject("ai-chatbot");
    expect(project).not.toBeNull();
    if (!project) return;

    expect(project.title).toBe(
      "CX Strategy: From 21 Workshops to One Traceable Plan",
    );
    expect(project.listingTitle).toBe("CX Strategy: 21 Workshops, One Plan");
    expect(project.category).toBe("work");
    expect(project.statusLabel).toBe("");
    expect(project.role).toBe("Led discovery and definition");
    expect(project.team).toBe("CX team, with staff from 17 functions");
    expect(project.stack).toBe(
      "Claude · Miro · Juno · Microsoft Teams · Microsoft SharePoint",
    );
    expect(project.outcome).toBe(
      "21 workshops, 57 staff, 17 functions · strategy approved",
    );
    expect(project.nextProject).toBe("call-tiering");
    expect(chatbot?.nextProject).toBe("cx-strategy");

    const metrics = mapMetrics("cx-strategy", project.outcomeMetrics);
    expect(metrics.map(({ value, label }) => [value, label])).toEqual([
      ["57 staff, 17 functions", "Reached across 21 workshops"],
      ["4,363 data points", "Structured and linked to the question asked"],
      ["27 themes, 39 opportunities", "Ranked and cited to 43 sources"],
    ]);
  });

  it("emits measured CX strategy facts in the live Ask corpus without illustrative placeholders or invented day precision", async () => {
    const { passages } = await buildSiteCorpus();
    const cxPassages = passages.filter(
      (passage) => passage.route === "/work/cx-strategy",
    );
    expect(cxPassages.length).toBeGreaterThan(0);

    const cxText = cxPassages.map((passage) => passage.text).join("\n");
    const figureOnePassages = cxPassages.filter(
      (passage) => passage.sectionTitle === FIGURE_ONE_TITLE,
    );
    const figureTwoPassages = cxPassages.filter(
      (passage) => passage.sectionTitle === FIGURE_TWO_TITLE,
    );
    const figureOneText = figureOnePassages
      .map((passage) => passage.text)
      .join("\n");
    const figureTwoText = figureTwoPassages
      .map((passage) => passage.text)
      .join("\n");
    expect(cxText).toContain("Span: May to July 2026.");
    expect(figureOnePassages.length).toBeGreaterThan(0);
    expect(figureTwoPassages.length).toBeGreaterThan(0);
    for (const passage of figureOnePassages) {
      expect(passage.anchor).toBe("figure-evidence-funnel");
    }
    for (const passage of figureTwoPassages) {
      expect(passage.anchor).toBe("figure-team-support");
    }
    expect(figureOneText).not.toBe("");
    expect(figureTwoText).not.toBe("");
    expect(figureOneText.indexOf("39 opportunities")).toBeLessThan(
      figureOneText.indexOf("Challenge check before drafting"),
    );
    expect(
      figureOneText.indexOf("Challenge check before drafting"),
    ).toBeLessThan(figureOneText.indexOf("About 19,000-word report"));
    for (const fact of [
      "4,363 data points",
      "2,575 spoken contributions",
      "1,455 Miro sticky notes",
      "333 structured note rows",
      "209,500 spoken words",
      "17 syntheses, one per function",
      "21 workshops with 57 staff",
      "69 attendances",
      "26.2 recorded hours",
      "27 themes in 7 groups",
      "43 sources",
      "39 opportunities",
      "8 quick wins",
      "5 strategic bets",
      "About 19,000-word report",
    ]) {
      expect(figureOneText).toContain(fact);
    }
    for (const fact of [
      "Challenge check before drafting",
      "8 contradictions",
      "12 thin themes",
      "15 unverified figures",
      "8 blind spots",
    ]) {
      expect(figureOneText).toContain(fact);
    }
    for (const fact of [
      "No single view of the student (15 / 17)",
      "Cold handovers between teams (12 / 17)",
      "Decisions on anecdote over evidence (12 / 17)",
      "Feedback loops never close (12 / 17)",
      "Manual workarounds (11 / 17)",
      "Approvals and silos block tests (11 / 17)",
      "Segment-led campaigns work when tried (7 / 17)",
      "Frontline human connection (6 / 17)",
    ]) {
      expect(figureTwoText).toContain(fact);
    }

    expect(cxText).not.toContain("2026-05-01");
    for (const placeholder of [
      "Finding A",
      "Finding B",
      "Synthesis 03",
      "Synthesis 09",
      "Function 3",
      "Function 9",
      "Workshop 12",
      "Workshop 05",
      "Question 2",
      "Question 4",
      "Placeholder",
    ]) {
      expect(cxText).not.toContain(placeholder);
    }
  });
});
