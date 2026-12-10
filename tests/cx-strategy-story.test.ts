import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import * as cxStrategy from "@/components/CxStrategyStory/data";
import { mapMetrics, readProject } from "@/lib/projects";
import { buildStoryParts } from "@/lib/story-segments";

const body = readFileSync(
  resolve(process.cwd(), "src/content/projects/cx-strategy/index.mdoc"),
  "utf8",
).replace(/^---\n[\s\S]*?\n---\n/, "");

describe("CX strategy case study content and chain integrity", () => {
  it("carries the approved frontmatter, metrics order, and nextProject loop", async () => {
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

  it("splits the approved sections cleanly for Figure 1, Trace a Finding, and Figure 2", () => {
    const parts = buildStoryParts(Markdoc.parse(body), [6, 2], "CX strategy");
    expect(parts.intro.children).toHaveLength(3);
    expect(parts.chapters).toHaveLength(2);
    expect(parts.chapters[0].title).toBe(
      "Turning 21 workshops into a traceable store",
    );
    expect(parts.chapters[0].before.children).toHaveLength(6);
    expect(parts.chapters[0].after.children).toHaveLength(1);
    expect(parts.chapters[1].title).toBe("What 17 functions agreed was broken");
    expect(parts.chapters[1].before.children).toHaveLength(2);
    expect(parts.chapters[1].after.children).toHaveLength(3);
    expect(parts.closing.children[0].type).toBe("heading");
    expect(parts.closing.children).toHaveLength(4);
  });

  it("keeps Figure 1, Figure 2, and Trace a Finding clean of dashes and real research wording in placeholders", () => {
    expect(cxStrategy.FUNNEL_STEPS).toHaveLength(5);
    expect(cxStrategy.CHALLENGE_BRANCH.items).toEqual([
      "8 contradictions",
      "12 thin themes",
      "15 unverified figures",
      "8 blind spots",
    ]);
    expect(cxStrategy.TEAM_SUPPORT_PROBLEMS).toHaveLength(6);
    expect(cxStrategy.TEAM_SUPPORT_STRENGTHS).toEqual([
      {
        label: "Segment-led campaigns work when tried",
        value: "7 / 17",
        amount: 7,
      },
      {
        label: "Frontline human connection",
        value: "6 / 17",
        amount: 6,
      },
    ]);

    const realThemes = [
      ...cxStrategy.TEAM_SUPPORT_PROBLEMS.map((r) => r.label.toLowerCase()),
      ...cxStrategy.TEAM_SUPPORT_STRENGTHS.map((r) => r.label.toLowerCase()),
    ];

    for (const chain of cxStrategy.TRACE_FINDING_CHAINS) {
      expect(chain.steps.map((s) => s.stage)).toEqual([
        "Finding",
        "Synthesis",
        "Function",
        "Workshop",
        "Question",
      ]);
      const chainText = chain.steps
        .map((s) => `${s.stage} ${s.value} ${s.note}`)
        .join(" ");
      expect(chainText).not.toMatch(/[—–]|\s-\s/);
      for (const theme of realThemes) {
        expect(chainText.toLowerCase()).not.toContain(theme);
      }
    }

    const corpusBlocks = cxStrategy
      .cxStrategyFigureBlocks()
      .map((b) => b.text)
      .join(" ");
    expect(corpusBlocks).toContain("4,363 data points");
    expect(corpusBlocks).toContain("No single view of the student (15 / 17)");
    expect(corpusBlocks).toContain("Frontline human connection (6 / 17)");
    expect(corpusBlocks).not.toContain("Finding A");
    expect(corpusBlocks).not.toContain("Workshop 12");
  });
});
