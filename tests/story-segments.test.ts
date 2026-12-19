import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import {
  buildStoryParts,
  splitSectionAt,
  splitStorySections,
} from "@/lib/story-segments";

const body = (md: string) => Markdoc.parse(md);
const blockText = (node: ReturnType<typeof body>) =>
  node.children.map((block) =>
    Array.from(block.walk())
      .filter((child) => child.type === "text")
      .map((child) => child.attributes.content)
      .join(""),
  );

describe("splitStorySections: ordinary h2 boundaries", () => {
  it("splits on every h2 heading and keeps the intro separate", () => {
    const parts = splitStorySections(
      body("Intro.\n\n## One\n\nA.\n\nB.\n\n## Two\n\nC.\n"),
      2,
    );
    expect(parts.intro.children).toHaveLength(1);
    expect(parts.sections).toHaveLength(2);
    expect(parts.sections[0].children.map((c) => c.type)).toEqual([
      "heading",
      "paragraph",
      "paragraph",
    ]);
    expect(parts.sections[1].children.map((c) => c.type)).toEqual([
      "heading",
      "paragraph",
    ]);
  });

  it("leaves h3 headings inside their section instead of splitting on them", () => {
    const parts = splitStorySections(
      body("Intro.\n\n## One\n\n### Sub\n\nA.\n"),
      1,
    );
    expect(parts.sections).toHaveLength(1);
    expect(parts.sections[0].children.map((c) => c.type)).toEqual([
      "heading",
      "heading",
      "paragraph",
    ]);
  });

  it("handles a document with no intro content before the first h2", () => {
    const parts = splitStorySections(body("## Only\n\nA.\n"), 1);
    expect(parts.intro.children).toHaveLength(0);
    expect(parts.sections[0].children).toHaveLength(2);
  });

  it("throws the explicit section-count error when h2 count mismatches", () => {
    const doc = body("Intro.\n\n## One\n\nA.\n\n## Two\n\nB.\n");
    expect(() => splitStorySections(doc, 3)).toThrow(
      /case-study story: expected 3 h2 sections, got 2\./,
    );
    expect(() => splitStorySections(doc, 1, "about")).toThrow(
      /about story: expected 1 h2 sections, got 2\./,
    );
  });
});

describe("buildStoryParts: figure placement rules", () => {
  it("splits a chapter at the requested block count", () => {
    const parts = buildStoryParts(
      body(
        "Intro.\n\n## A\n\nOne.\n\nTwo.\n\nThree.\n\nFour.\n\n## Closing\n\nEnd.\n",
      ),
      [2],
    );
    expect(parts.chapters).toHaveLength(1);
    expect(parts.chapters[0].title).toBe("A");
    expect(blockText(parts.chapters[0].before)).toEqual(["A", "One."]);
    expect(blockText(parts.chapters[0].after)).toEqual([
      "Two.",
      "Three.",
      "Four.",
    ]);
    expect(parts.closing.children[0].type).toBe("heading");
  });

  it("throws when a figure cannot sit after the requested block", () => {
    const doc = body(
      "Intro.\n\n## A\n\nOnly paragraph.\n\n## Closing\n\nEnd.\n",
    );
    expect(() => buildStoryParts(doc, [3])).toThrow(
      /case-study story: figure chapter 1 has 2 blocks, so its figure cannot sit after block 3\./,
    );
  });

  it("throws when a figure count is below the minimum", () => {
    const doc = body("Intro.\n\n## A\n\nOne.\n\nTwo.\n\n## Closing\n\nEnd.\n");
    expect(() => buildStoryParts(doc, [1])).toThrow(
      /case-study story: figure chapter 1 has 3 blocks, so its figure cannot sit after block 1\./,
    );
  });

  it("throws the section-count error when h2 count mismatches", () => {
    const doc = body(
      "Intro.\n\n## A\n\nOne.\n\nTwo.\n\nThree.\n\nFour.\n\nFive.\n\nSix.\n\nSeven.\n\n## B\n\nEight.\n",
    );
    expect(() => buildStoryParts(doc, [2, 2])).toThrow(
      /case-study story: expected 3 h2 sections \(2 figure chapters and a closing section\), got 2\./,
    );
  });
});

describe("splitSectionAt: block slicing", () => {
  it("slices before and after the requested block", () => {
    const parts = buildStoryParts(
      body(
        "Intro.\n\n## A\n\nOne.\n\nTwo.\n\nThree.\n\nFour.\n\n## Closing\n\nEnd.\n",
      ),
      [2],
    );
    const split = splitSectionAt(parts.chapters[0].after, 2, "chapter after");
    expect(blockText(split.before)).toEqual(["Two.", "Three."]);
    expect(blockText(split.after)).toEqual(["Four."]);
  });

  it("throws when the count falls outside the section", () => {
    const parts = buildStoryParts(
      body("Intro.\n\n## A\n\nOne.\n\nTwo.\n\nThree.\n\n## Closing\n\nEnd.\n"),
      [3],
    );
    expect(() =>
      splitSectionAt(parts.chapters[0].after, 2, "chapter after"),
    ).toThrow(
      /case-study story: chapter after has 1 blocks, so a figure cannot sit after block 2\./,
    );
    expect(() =>
      splitSectionAt(parts.chapters[0].after, 0, "chapter after"),
    ).toThrow(
      /case-study story: chapter after has 1 blocks, so a figure cannot sit after block 0\./,
    );
  });
});
