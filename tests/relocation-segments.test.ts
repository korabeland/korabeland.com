import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Markdoc from "@markdoc/markdoc";
import { describe, expect, it } from "vitest";
import { buildRelocationStoryParts } from "@/components/RelocationSystemDiagram/segments";

const body = readFileSync(
  resolve(process.cwd(), "src/content/projects/relocation-playbook/index.mdoc"),
  "utf8",
).replace(/^---\n[\s\S]*?\n---\n/, "");

describe("buildRelocationStoryParts: the real playbook story", () => {
  it("keeps the five approved diagrams in order beside their text", () => {
    const parts = buildRelocationStoryParts(Markdoc.parse(body));
    expect(parts.map((part) => part.diagram)).toEqual([
      "system-overview",
      "ripple-effects",
      "first-system",
      "weekly-agenda",
      "redesigned-system",
    ]);
    expect(parts[0].document.children).toHaveLength(1);
    expect(parts[1].document.children).toHaveLength(2);
    expect(parts[2].document.children).toHaveLength(2);
    expect(parts[3].document.children).toHaveLength(3);
    expect(parts[4].document.children.length).toBeGreaterThanOrEqual(1);
  });

  it("accepts a raw Markdoc Node and a { node: Node } wrapper alike", () => {
    const doc = Markdoc.parse(body);
    const raw = buildRelocationStoryParts(doc);
    const wrapped = buildRelocationStoryParts({ node: doc });
    expect(wrapped.map((part) => part.diagram)).toEqual(
      raw.map((part) => part.diagram),
    );
  });

  it("throws the explicit block-count error when the story is too short", () => {
    const short = Markdoc.parse(
      "One.\n\nTwo.\n\nThree.\n\nFour.\n\nFive.\n\nSix.\n\nSeven.\n\nEight.\n",
    );
    expect(() => buildRelocationStoryParts(short)).toThrow(
      /relocation-playbook: expected at least 9 top-level Markdoc blocks for inline diagram placement, got 8\./,
    );
  });
});
