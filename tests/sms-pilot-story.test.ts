import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@/components/SmsPilotStory/data";
import { buildStoryParts } from "@/lib/story-segments";

const body = readFileSync(
  resolve(process.cwd(), "src/content/projects/ai-sms-pilot/index.mdoc"),
  "utf8",
).replace(/^---\n[\s\S]*?\n---\n/, "");

describe("AI SMS pilot story: figures stay in the approved chapters", () => {
  it("splits into two figure chapters and a closing section", () => {
    const parts = buildStoryParts(Markdoc.parse(body), [2, 2], "AI SMS pilot");
    expect(parts.chapters.map((chapter) => chapter.title)).toEqual([
      "Closing the security gap in the contract",
      "Designing a test the team could not argue with",
    ]);
    expect(parts.chapters[0].before.children).toHaveLength(2);
    expect(parts.chapters[1].before.children).toHaveLength(2);
    expect(parts.closing.children[0].type).toBe("heading");
    expect(CHAPTERS).toHaveLength(parts.chapters.length);
  });

  it("fails when a figure heading is missing", () => {
    const oneHeading = "Intro.\n\n## Only section\n\nSetup.\n\nFinding.\n";
    expect(() =>
      buildStoryParts(Markdoc.parse(oneHeading), [2, 2], "AI SMS pilot"),
    ).toThrow(/AI SMS pilot story: expected 3 h2 sections/);
  });

});
