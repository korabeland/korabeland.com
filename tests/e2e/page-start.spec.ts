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

// What each page may hold above its title, in order.
const pages = new Map<string, string[]>([
  ...staticRoutes.map((path) => [path, []] as [string, string[]]),
  ["/for/demo", []],
  ["/no-such-page", []],
]);
for (const { href } of labTools) {
  if (href.startsWith("/")) pages.set(href, ["link to /lab"]);
}
for (const { path } of postRoutesSync()) pages.set(path, ["link to /notes"]);
for (const { path } of projectRoutesSync()) {
  pages.set(
    path,
    path.startsWith("/lab/") ? ["link to /lab", "status"] : ["link to /work"],
  );
}
// Two case studies share a name that nothing else on their pages says.
for (const path of ["/work/call-tiering", "/work/lead-scoring"]) {
  pages.set(path, ["link to /work", "Call Tiering and Lead Scoring"]);
}

// `gap` runs from the header to the page's first words. `above` lists what
// stands between the header and the title.
const readStart = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector("header.chrome");
    const main = document.querySelector("main");
    const title = main?.querySelector("h1");
    if (!header || !main || !title) throw new Error("no header or title");
    const above: string[] = [];
    let firstTop: number | undefined;
    const words = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const text = words.currentNode.textContent?.trim();
      const element = words.currentNode.parentElement;
      if (!text || !element?.checkVisibility()) continue;
      firstTop ??= element.getBoundingClientRect().top;
      if (title.contains(element)) break;
      const link = element.closest("a");
      if (link) above.push(`link to ${link.getAttribute("href")}`);
      else above.push(element.closest(".statuschip") ? "status" : text);
    }
    if (firstTop === undefined) throw new Error("no words on the page");
    const gap = Math.round(firstTop - header.getBoundingClientRect().bottom);
    return { gap, above };
  });

for (const [path, above] of pages) {
  test(`${path} starts at the shared height with no repeated label`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    const response = await page.goto(path);
    expect(response?.status()).toBe(path === "/no-such-page" ? 404 : 200);
    expect(await readStart(page)).toEqual({ gap: 24, above });

    // The home page's words centre beside its tree on a computer.
    if (path === "/") return;
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(await readStart(page)).toEqual({ gap: 48, above });
  });
}
