import { expect, test } from "@playwright/test";

// Intent: the approved plan for calmer notes puts the title and the text on one
// left edge and has the first sentence "at 480 px or higher on a 1280x800
// screen". A page-width title, or another row above the text, breaks it.
test("a note starts its first sentence high on the screen, under its title", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/notes/cognitive-debt");
  await page.evaluate(() => document.fonts.ready);
  const title = await page.locator("article h1").boundingBox();
  const sentence = await page.locator(".post-body p").first().boundingBox();
  expect(sentence?.x).toBe(title?.x);
  expect(sentence?.y).toBeLessThanOrEqual(480);
});
