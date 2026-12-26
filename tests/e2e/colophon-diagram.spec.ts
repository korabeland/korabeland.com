import { expect, test } from "@playwright/test";

// KOC-251: the colophon diagram was small on a computer.

// Headless Chromium hides scrollbars by default. A visitor's can take room, and
// 100vw counts that room.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

// The wide drawing starts at 1280.
for (const width of [1280, 1440]) {
  test(`the colophon shows the wide drawing at the page's width at ${width}px`, async ({
    page,
  }) => {
    await page.goto("/colophon");
    await page.addStyleTag({ content: "::-webkit-scrollbar { width: 15px }" });
    // Resizing after the style makes the open page lay its scrollbar out.
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => window.innerWidth - document.documentElement.clientWidth,
      ),
    ).toBe(15);
    const image = page.locator(".ai-crew-diagram img:visible");
    await expect
      .poll(() => image.evaluate((e: HTMLImageElement) => e.currentSrc))
      .toMatch(/ai-crew-flow-(day|dark)\.gen\./);
    const edges = (selector: string) =>
      page.locator(selector).evaluate((e) => {
        const { left, right } = e.getBoundingClientRect();
        return [left, right];
      });
    expect(await edges(".ai-crew-diagram img:visible")).toEqual(
      await edges(".colophon-head"),
    );
  });
}

// The words were about 6px tall on a phone and 5px on a tablet, too small to
// read without zooming. 12px is the smallest allowed there. The smallest words
// in the phone drawing are 40px type in a picture 941px wide.
for (const width of [393, 1279]) {
  test(`the colophon shows the phone drawing at a readable size at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/colophon");
    const image = page.locator(".ai-crew-diagram img:visible");
    await expect
      .poll(() => image.evaluate((e: HTMLImageElement) => e.currentSrc))
      .toContain("-mobile.gen.");
    const drawn = await image.evaluate((e) => e.getBoundingClientRect().width);
    expect((drawn * 40) / 941).toBeGreaterThanOrEqual(12);
  });
}
