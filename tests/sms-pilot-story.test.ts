import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import { splitStorySections } from "@/lib/story-segments";

const body = readFileSync(
  resolve(process.cwd(), "src/content/projects/ai-sms-pilot/index.mdoc"),
  "utf8",
).replace(/^---\n[\s\S]*?\n---\n/, "");

describe("AI SMS pilot story: figures stay with the approved sections", () => {
  it("splits the approved text into an intro and six headed sections", () => {
    const story = splitStorySections(Markdoc.parse(body), 6, "AI SMS pilot");
    expect(story.intro.children).toHaveLength(1);
    expect(story.sections).toHaveLength(6);
    expect(
      story.sections.map((section) => section.children?.[0]?.type),
    ).toEqual(Array(6).fill("heading"));
    expect(story.sections[5].children).toHaveLength(4);
  });

  it("fails when an approved section heading is missing", () => {
    const oneHeading = "Intro.\n\n## Only section\n\nSetup.\n\nFinding.\n";
    expect(() =>
      splitStorySections(Markdoc.parse(oneHeading), 6, "AI SMS pilot"),
    ).toThrow(/AI SMS pilot story: expected 6 h2 sections, got 1/);
  });
});
