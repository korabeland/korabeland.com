import { describe, expect, it } from "vitest";
import { ABOUT_ANCHORS, ABOUT_HIRING, ABOUT_NARRATIVE } from "@/lib/about";
import { STATUS } from "@/lib/status";

describe("ABOUT_HIRING derived from STATUS", () => {
  const hiring = (label: string) => {
    const row = ABOUT_HIRING.find((r) => r.label === label);
    if (!row) throw new Error(`missing hiring row: ${label}`);
    return row.value;
  };

  it("derives the work-authorization value from STATUS", () => {
    expect(hiring("Work authorization")).toBe(
      `${STATUS.authorization.charAt(0).toUpperCase()}${STATUS.authorization.slice(1)}.`,
    );
  });

  it("derives the location value from STATUS.base", () => {
    expect(hiring("Location")).toContain(`Based in ${STATUS.base}.`);
  });

  it("does not mention citizenship in work authorization", () => {
    expect(hiring("Work authorization")).not.toMatch(/citizen/i);
  });

  it("gives every hiring row a non-empty label and value", () => {
    for (const row of ABOUT_HIRING) {
      expect(row.label.length).toBeGreaterThan(0);
      expect(row.value.length).toBeGreaterThan(0);
    }
  });
});

describe("ABOUT_NARRATIVE and ABOUT_ANCHORS", () => {
  it("keeps the narrative as non-empty paragraphs", () => {
    expect(ABOUT_NARRATIVE.length).toBeGreaterThan(0);
    for (const paragraph of ABOUT_NARRATIVE) {
      expect(paragraph.trim().length).toBeGreaterThan(0);
    }
  });

  it("names every rendered heading anchor with a stable id", () => {
    expect(ABOUT_ANCHORS).toEqual({
      narrative: "narrative",
      operate: "operate",
      hiring: "hiring",
      close: "close",
    });
  });
});
