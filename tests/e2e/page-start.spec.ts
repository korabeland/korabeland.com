import { expect, type Page, test } from "@playwright/test";
import { labTools } from "../../src/lib/lab-tools";
import {
  postRoutesSync,
  projectRoutesSync,
  staticRoutes,
} from "../lib/collection-routes";

// Intent: the site owner asked for Lab to stop starting lower than the other
// pages, and for the small label above a title to go from every page where the
// navigation already says it.
const pages: string[] = [
  ...staticRoutes,
  ...labTools.map((tool) => tool.href).filter((href) => href.startsWith("/")),
  ...[...projectRoutesSync(), ...postRoutesSync()].map((entry) => entry.path),
  "/for/demo",
  "/no-such-page",
];

// Two case studies share a name that nothing else on their pages says.
const sharedNames: Record<string, string[]> = {
  "/work/call-tiering": ["Call Tiering and Lead Scoring"],
  "/work/lead-scoring": ["Call Tiering and Lead Scoring"],
};

// `gap` runs from the header to the page's first words. `labels` holds the
// words above the title that are neither a link nor a project's status.
const readStart = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector("header.chrome");
    const main = document.querySelector("main");
    const title = main?.querySelector("h1");
    if (!header || !main || !title) throw new Error("no header or title");
    const labels: string[] = [];
    let firstTop: number | undefined;
    const words = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode.textContent?.trim();
      const element = words.currentNode.parentElement;
      if (!text || !element?.checkVisibility()) continue;
      firstTop ??= element.getBoundingClientRect().top;
      if (title.contains(element)) break;
      if (!element.closest("a, .statuschip")) labels.push(text);
    }
    if (firstTop === undefined) throw new Error("no words on the page");
    const gap = Math.round(firstTop - header.getBoundingClientRect().bottom);
    return { gap, labels };
  });

for (const route of pages) {
  test(`${route} starts at the shared height with no repeated label`, async ({
    page,
  }) => {
    const labels = sharedNames[route] ?? [];
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto(route);
    expect(await readStart(page)).toEqual({ gap: 24, labels });

    // The home page's words centre beside its tree on a computer.
    if (route === "/") return;
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(await readStart(page)).toEqual({ gap: 48, labels });
  });
}
