import { expect, test } from "@playwright/test";

// KOC-251: the colophon diagram was small on a computer.

// Headless Chromium hides scrollbars by default. A visitor's can take room, and
// 100vw counts that room.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

// 768 is where the text column sits left of centre; 1440 is where it is centred.
for (const width of [768, 1440]) {
  test(`the colophon diagram takes the page's width at ${width}px`, async ({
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
    const edges = (selector: string) =>
      page.locator(selector).evaluate((e) => {
        const { left, right } = e.getBoundingClientRect();
        return [left, right];
      });
    expect(await edges(".ai-crew-diagram")).toEqual(
      await edges(".colophon-head"),
    );
  });
}
