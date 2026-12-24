import type { Page } from "@playwright/test";

/**
 * Makes the window as tall as the page, so a whole-page picture needs no resize
 * of its own. A canvas that a late resize leaves blank comes out empty: 8 of 40
 * full-page pictures of the home page lost its drawing before this, none after.
 *
 * Wait for the drawing to finish after calling this, not before.
 */
export async function fitWindowToPage(page: Page) {
  const pageHeight = () =>
    page.evaluate(() => document.documentElement.scrollHeight);
  const window = page.viewportSize();
  if (!window) throw new Error("the page has no window size to change");
  let height = await pageHeight();
  // A drawing sized from the window grows with it, up to its own limit.
  while (height > window.height) {
    window.height = height;
    await page.setViewportSize(window);
    height = await pageHeight();
  }
  // The page hears of its new size a frame later, and may then start over.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}
