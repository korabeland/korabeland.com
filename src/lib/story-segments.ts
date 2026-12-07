import Markdoc, { type Node } from "@markdoc/markdoc";

export interface StoryChapter {
  title: string;
  before: Node;
  after: Node;
}

export interface StoryParts {
  intro: Node;
  chapters: StoryChapter[];
  closing: Node;
}

export interface StorySections {
  intro: Node;
  sections: Node[];
}

function extractNode(doc: unknown): Node {
  if (doc && typeof doc === "object" && "node" in doc) {
    return (doc as { node: Node }).node;
  }
  return doc as Node;
}

function isChapterHeading(node: Node): boolean {
  return node.type === "heading" && node.attributes.level === 2;
}

function headingText(node: Node): string {
  let text = "";
  for (const child of node.walk()) {
    if (child.type === "text") text += child.attributes.content ?? "";
  }
  return text.trim();
}

export function splitStorySections(
  document: unknown,
  expectedSections: number,
  pageName = "case-study",
): StorySections {
  const root = extractNode(document);
  const children = root.children ?? [];
  const slice = (blocks: Node[]) =>
    new Markdoc.Ast.Node("document", root.attributes, blocks);
  const starts = children.flatMap((child, i) =>
    isChapterHeading(child) ? [i] : [],
  );
  if (starts.length !== expectedSections) {
    throw new Error(
      `${pageName} story: expected ${expectedSections} h2 sections, got ${starts.length}.`,
    );
  }
  return {
    intro: slice(children.slice(0, starts[0])),
    sections: starts.map((start, i) =>
      slice(children.slice(start, starts[i + 1] ?? children.length)),
    ),
  };
}

export function buildStoryParts(
  document: unknown,
  figureAfter: readonly number[],
  pageName = "case-study",
): StoryParts {
  const root = extractNode(document);
  const children = root.children ?? [];
  const slice = (blocks: Node[]) =>
    new Markdoc.Ast.Node("document", root.attributes, blocks);
  const starts = children.flatMap((child, i) =>
    isChapterHeading(child) ? [i] : [],
  );
  const expected = figureAfter.length + 1;
  if (starts.length !== expected) {
    throw new Error(
      `${pageName} story: expected ${expected} h2 sections (${figureAfter.length} figure chapters and a closing section), got ${starts.length}.`,
    );
  }
  const sections = starts.map((start, i) =>
    children.slice(start, starts[i + 1] ?? children.length),
  );
  const chapters = figureAfter.map((count, i) => {
    const blocks = sections[i];
    if (count < 2 || count > blocks.length) {
      throw new Error(
        `${pageName} story: figure chapter ${i + 1} has ${blocks.length} blocks, so its figure cannot sit after block ${count}.`,
      );
    }
    return {
      title: headingText(blocks[0]),
      before: slice(blocks.slice(0, count)),
      after: slice(blocks.slice(count)),
    };
  });
  return {
    intro: slice(children.slice(0, starts[0])),
    chapters,
    closing: slice(sections[sections.length - 1]),
  };
}

export function splitSectionAt(
  section: Node,
  count: number,
  label: string,
): { before: Node; after: Node } {
  const blocks = section.children ?? [];
  if (count < 1 || count > blocks.length) {
    throw new Error(
      `case-study story: ${label} has ${blocks.length} blocks, so a figure cannot sit after block ${count}.`,
    );
  }
  return {
    before: new Markdoc.Ast.Node(
      "document",
      section.attributes,
      blocks.slice(0, count),
    ),
    after: new Markdoc.Ast.Node(
      "document",
      section.attributes,
      blocks.slice(count),
    ),
  };
}
