import { expect, test } from "@playwright/test";
import { projectRoutesSync } from "../lib/collection-routes";

// Intent: the approved plan for calmer pages asks that case studies, lab
// write-ups, their figures and the colophon use only the text sizes DESIGN.md §3
// names, nothing under 12px. One page once used 15 sizes, 12.5 and 13.5px among
// them, and a chart drew its 12px labels at 10.5px to fit its column.
const WRITE_UP_SIZES = [12, 13, 16, 17, 18, 20, 24, 32];

for (const route of [
  ...projectRoutesSync().map((entry) => entry.path),
  "/colophon",
]) {
  test(`${route} uses only the named text sizes`, async ({ page }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(route);
      const texts = await page.locator("main#main").evaluate((main) => {
        const found: { text: string; size: number; drawn: number }[] = [];
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent?.trim() ?? "";
          const element = walker.currentNode.parentElement;
          // The page title is the one size that follows the window.
          if (!text || !element || element.closest("script, style, h1"))
            continue;
          const size = Number.parseFloat(getComputedStyle(element).fontSize);
          // A chart scaled to its column scales its words too, which the
          // computed size does not show. A hidden chart has no matrix.
          const matrix =
            element instanceof SVGGraphicsElement
              ? element.getScreenCTM()
              : null;
          const scale = matrix ? Math.hypot(matrix.a, matrix.b) : 1;
          found.push({ text: text.slice(0, 40), size, drawn: size * scale });
        }
        return found;
      });
      expect(texts.length).toBeGreaterThan(0);
      expect(
        texts.filter(({ size }) => !WRITE_UP_SIZES.includes(size)),
        `sizes outside the named set at ${width}px`,
      ).toEqual([]);
      expect(
        // A hair of tolerance: the browser reports a drawn scale of 1 as 0.99999.
        texts.filter(({ drawn }) => drawn < 11.99),
        `text drawn under 12px at ${width}px`,
      ).toEqual([]);
    }
  });
}

// Intent: the same plan asks that a figure show its mark once. The note under a
// figure used to repeat the "Illustrative" already beside its label.
test("no figure shows its Illustrative or Measured mark twice", async ({
  page,
}) => {
  for (const route of [
    "/work/ai-chatbot",
    "/work/ai-sms-pilot",
    "/work/call-tiering",
    "/work/cx-strategy",
    "/work/lead-scoring",
  ]) {
    await page.goto(route);
    const marks = await page.locator("main figure").evaluateAll((figures) =>
      figures.map((figure) => ({
        figure: figure.id,
        marks: [...figure.querySelectorAll(":not(:has(*))")]
          .map((element) => element.textContent?.trim())
          .filter((text) => text === "Illustrative" || text === "Measured"),
      })),
    );
    expect(marks.flatMap(({ marks }) => marks).length).toBeGreaterThan(0);
    expect(
      marks.filter(({ marks }) => new Set(marks).size < marks.length),
      `${route}: figures with the same mark twice`,
    ).toEqual([]);
  }
});

// Intent: the layout audit answer that Outcome and Reflection are parts of the
// story, so inside a write-up they take the section heading size, 32px and 24px
// on phones.
test("Outcome and Reflection headings take the section heading size", async ({
  page,
}) => {
  for (const [route, heading] of [
    ["/work/ai-chatbot", "#outcome-heading"],
    ["/lab/relocation-playbook", "#reflection-heading"],
  ]) {
    for (const [width, size] of [
      [1280, "32px"],
      [390, "24px"],
    ] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(route);
      await expect(page.locator(heading), `${route} at ${width}px`).toHaveCSS(
        "font-size",
        size,
      );
    }
  }
});
