import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { labTools } from "@/lib/lab-tools";

const pagesDir = path.resolve(__dirname, "../src/pages");

describe("labTools", () => {
  it("gives every tool a non-empty title, description and href", () => {
    expect(labTools.length).toBeGreaterThan(0);
    for (const tool of labTools) {
      expect(tool.title.trim().length).toBeGreaterThan(0);
      expect(tool.description.trim().length).toBeGreaterThan(0);
      expect(tool.href.trim().length).toBeGreaterThan(0);
    }
  });

  it("keeps hrefs unique and under /lab/", () => {
    const hrefs = labTools.map((tool) => tool.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(href.startsWith("/lab/")).toBe(true);
    }
  });

  it("holds no em dash in any title or description", () => {
    for (const tool of labTools) {
      expect(tool.title).not.toContain("\u2014");
      expect(tool.description).not.toContain("\u2014");
    }
  });

  it("points the escalation break-even calculator at its page", () => {
    const tool = labTools.find(
      (t) => t.title === "Escalation break-even calculator",
    );
    expect(tool).toBeDefined();
    expect(tool?.href).toBe("/lab/escalation-break-even");
  });

  it("has a page file under src/pages for every href", () => {
    for (const tool of labTools) {
      const pagePath = path.join(pagesDir, `${tool.href}.astro`);
      expect(existsSync(pagePath)).toBe(true);
    }
  });
});
