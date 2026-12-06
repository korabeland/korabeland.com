import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import { CHAPTERS, PUBLISHED_FIGURES } from "@/components/SmsPilotStory/data";
import { splitSectionAt, splitStorySections } from "@/lib/story-segments";

const body = readFileSync(
  resolve(process.cwd(), "src/content/projects/ai-sms-pilot/index.mdoc"),
  "utf8",
).replace(/^---\n[\s\S]*?\n---\n/, "");

describe("AI SMS pilot story: figures stay with the approved sections", () => {
  it("publishes only the approved figure numbers and figure links", () => {
    expect(PUBLISHED_FIGURES).toEqual([80, 20, 4, 60]);
    expect(CHAPTERS.map(({ href, value }) => [href, value])).toEqual([
      ["#figure-holdout", "80/20 random holdout"],
      ["#figure-vendor-call", "4 contract protections"],
    ]);
  });

  it("keeps all five approved sections in order around both figures", () => {
    const story = splitStorySections(Markdoc.parse(body), 5, "AI SMS pilot");
    expect(story.intro.children).toHaveLength(1);
    expect(story.sections).toHaveLength(5);
    expect(
      story.sections.map((section) => section.children?.[0]?.type),
    ).toEqual(["heading", "heading", "heading", "heading", "heading"]);

    const measurement = splitSectionAt(
      story.sections[3],
      3,
      "Making it measurable",
    );
    expect(measurement.before.children).toHaveLength(3);
    expect(measurement.after.children).toHaveLength(1);
    expect(story.sections[4].children).toHaveLength(4);
  });

  it("fails when an approved section heading is missing", () => {
    const oneHeading = "Intro.\n\n## Only section\n\nSetup.\n\nFinding.\n";
    expect(() =>
      splitStorySections(Markdoc.parse(oneHeading), 5, "AI SMS pilot"),
    ).toThrow(/AI SMS pilot story: expected 5 h2 sections, got 1/);
  });
});
