import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { groupLabEntries, type LabGroup, labTopics } from "@/lib/lab-groups";
import { labTools } from "@/lib/lab-tools";
import { listProjects } from "@/lib/projects";

const pagesDir = path.resolve(__dirname, "../src/pages");

describe("labTools", () => {
  // Source: docs/lab-template.md, the /lab index lists each published tool as a
  // titled, described link.
  it("gives every tool a non-empty title, description and href", () => {
    expect(labTools.length).toBeGreaterThan(0);
    for (const tool of labTools) {
      expect(tool.title.trim().length).toBeGreaterThan(0);
      expect(tool.description.trim().length).toBeGreaterThan(0);
      expect(tool.href.trim().length).toBeGreaterThan(0);
    }
  });

  // Source: docs/lab-template.md, one index entry per tool.
  it("keeps hrefs unique", () => {
    const hrefs = labTools.map((tool) => tool.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  // Source: the site's copy rule, no em dashes.
  it("holds no em dash in any title or description", () => {
    for (const tool of labTools) {
      expect(tool.title).not.toContain("\u2014");
      expect(tool.description).not.toContain("\u2014");
    }
  });

  // Source: docs/lab-template.md, the calculator is published in the index.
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

  // Source: docs/lab/will-it-fit.md, the page is listed on /lab under its
  // approved title (its "Title" line).
  it("lists Will it fit on my device? at its page", () => {
    const tool = labTools.find((t) => t.href === "/lab/will-it-fit");
    expect(tool?.title).toBe("Will it fit on my device?");
  });

  // Source: docs/lab/ai-usage.md, the page's approved title, address and place
  // on /lab.
  it("lists the AI Usage Dashboard under Running AI agents", () => {
    const agents = groupLabEntries([], labTools).find(
      (group) => group.name === "Running AI agents",
    );
    expect(agents?.rest).toContainEqual(
      expect.objectContaining({
        title: "AI Usage Dashboard",
        href: "/ai-usage",
      }),
    );
  });

  // Source: docs/lab-template.md, an index link opens a real page.
  it("has a page file under src/pages for every on-site href", () => {
    const onSite = labTools.filter((tool) => !tool.href.startsWith("https://"));
    for (const tool of onSite) {
      expect(tool.href.startsWith("/")).toBe(true);
      const pagePath = path.join(pagesDir, `${tool.href}.astro`);
      expect(existsSync(pagePath)).toBe(true);
    }
  });
});

// Source: the owner's ask that /lab break its entries into clear topics, each
// published entry listed once, with no empty topic.
describe("groupLabEntries", () => {
  const links = (groups: LabGroup[]) =>
    groups.flatMap((g) => [...(g.pick ? [g.pick] : []), ...g.rest]);

  it("places every published side project and tool exactly once", async () => {
    const projects = await listProjects();
    const published = [
      ...projects
        .filter((p) => p.category === "side")
        .map((p) => `/lab/${p.slug}`),
      ...labTools.map((t) => t.href),
    ];
    const listed = links(groupLabEntries(projects, labTools)).map(
      (e) => e.href,
    );
    expect(listed.sort()).toEqual(published.sort());
  });

  it("fails when a published entry has no topic", () => {
    const tool = { title: "New tool", description: "New.", href: "/lab/new" };
    expect(() => groupLabEntries([], [...labTools, tool])).toThrow(
      "No lab topic for /lab/new",
    );
  });

  it("leaves out a topic with nothing published in it", () => {
    const shield = labTools.filter((t) => t.href.endsWith("/deploy-shield"));
    expect(groupLabEntries([], shield, labTopics).map((g) => g.name)).toEqual([
      "Running AI agents",
    ]);
  });
});
