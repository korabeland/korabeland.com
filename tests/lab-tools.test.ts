import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { labTools } from "@/lib/lab-tools";

const pagesDir = path.resolve(__dirname, "../src/pages");

describe("labTools", () => {
  // Source: KOC-76 plan, lab template: the /lab index lists each tool as a
  // titled, described link.
  it("gives every tool a non-empty title, description and href", () => {
    expect(labTools.length).toBeGreaterThan(0);
    for (const tool of labTools) {
      expect(tool.title.trim().length).toBeGreaterThan(0);
      expect(tool.description.trim().length).toBeGreaterThan(0);
      expect(tool.href.trim().length).toBeGreaterThan(0);
    }
  });

  // Source: KOC-76 plan, lab template: one index entry per tool.
  it("keeps hrefs unique", () => {
    const hrefs = labTools.map((tool) => tool.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  // Source: owner's standing rule, no em dashes in site copy.
  it("holds no em dash in any title or description", () => {
    for (const tool of labTools) {
      expect(tool.title).not.toContain("\u2014");
      expect(tool.description).not.toContain("\u2014");
    }
  });

  // Source: KOC-76 plan part p1-finish, the calculator gets its /lab index entry.
  it("points the escalation break-even calculator at its page", () => {
    const tool = labTools.find(
      (t) => t.title === "Escalation break-even calculator",
    );
    expect(tool).toBeDefined();
    expect(tool?.href).toBe("/lab/escalation-break-even");
  });

  // Intent (owner's approved list): add deploy-shield and
  // used-car-search to /lab, each linking to its repository.
  it.each([
    ["Deploy Shield", "https://github.com/korabeland/deploy-shield"],
    ["Used-car search", "https://github.com/korabeland/used-car-search"],
  ])("links %s to its repository", (title, href) => {
    expect(labTools.find((t) => t.title === title)?.href).toBe(href);
  });

  // Source: KOC-76 plan part p2-finish, the day page gets its /lab index entry.
  it("lists A day in my agent fleet at its page", () => {
    const tool = labTools.find((t) => t.title === "A day in my agent fleet");
    expect(tool?.href).toBe("/lab/agent-fleet-day");
  });

  // Source: KOC-76 plan part p4-finish, the page gets its /lab index entry
  // under its approved title (docs/lab/will-it-fit.md, "Title").
  it("lists Will it fit on my device? at its page", () => {
    const tool = labTools.find((t) => t.href === "/lab/will-it-fit");
    expect(tool?.title).toBe("Will it fit on my device?");
  });

  // Source: KOC-76 plan, lab template: an index link opens a real page.
  it("has a page file under src/pages for every on-site href", () => {
    const onSite = labTools.filter((tool) => !tool.href.startsWith("https://"));
    for (const tool of onSite) {
      expect(tool.href.startsWith("/lab/")).toBe(true);
      const pagePath = path.join(pagesDir, `${tool.href}.astro`);
      expect(existsSync(pagePath)).toBe(true);
    }
  });
});
