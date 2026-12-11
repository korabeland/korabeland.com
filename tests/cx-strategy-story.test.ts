// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildSiteCorpus } from "@/lib/ask/site";
import { mapMetrics, readProject } from "@/lib/projects";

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
    expect(cxText).toContain("Span: May to July 2026.");
    expect(cxText).toContain("4,363 data points");
    expect(cxText).toContain("Challenge check before drafting");
    expect(cxText).toContain("No single view of the student (15 / 17)");
    expect(cxText).toContain("Segment-led campaigns work when tried (7 / 17)");
    expect(cxText).toContain("Frontline human connection (6 / 17)");

    expect(cxText).not.toContain("2026-05-01");
    expect(cxText).not.toContain("Finding A");
    expect(cxText).not.toContain("Finding B");
    expect(cxText).not.toContain("Workshop 12");
    expect(cxText).not.toContain("Workshop 05");
  });
});
