import { expect, test } from "@playwright/test";

// Source: docs/lab/will-it-fit.md, Visuals 2: matching day and dark artwork.
// Phones get the two layouts stacked so that the labels stay readable.
for (const shift of ["day", "night"]) {
  for (const { width, file } of [
    { width: 1280, file: "(680|1248)" },
    { width: 390, file: "stacked" },
  ]) {
    test(`shows the ${shift} memory diagram at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const diagram = page.getByRole("img", { name: /two memory layouts/ });
      await diagram.scrollIntoViewIfNeeded();
      await expect(diagram).toHaveCount(1);
      await expect
        .poll(() => diagram.evaluate((img: HTMLImageElement) => img.currentSrc))
        .toMatch(new RegExp(`/memory-${shift}-${file}\\.(avif|webp)$`));
      await expect
        .poll(() =>
          diagram.evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBeGreaterThan(0);
    });
  }
}
