import { expect, test } from "@playwright/test";

// Intent: B3/D8 SailCast /lab page with image-generated day/dark flow diagram
// within the 200 KB image delivery budget and zero em dashes in visible copy.
const MAX_IMAGE_BYTES = 200 * 1024;
const diagramImagePath =
  /\/lab\/sailcast\/diagrams\/forecast-to-alert-(?:day|night)\.gen\.(?:680|1360)\.(?:avif|webp)$/;

test.describe("SailCast flow diagram", () => {
  test.use({ deviceScaleFactor: 2 });

  test("follows the active shift toggle, stays within budget, and uses no em dashes", async ({
    page,
  }) => {
    const delivered = new Map<string, number>();
    page.on("requestfinished", async (request) => {
      if (!diagramImagePath.test(new URL(request.url()).pathname)) return;
      const response = await request.response();
      if (response && response.status() >= 200 && response.status() < 300) {
        delivered.set(
          new URL(request.url()).pathname,
          (await response.body()).length,
        );
      }
    });

    await page.goto("/lab/sailcast?shift=day");
    await expect(page.locator("html")).toHaveAttribute("data-time", "day");

    const figure = page.locator('[data-diagram="forecast-to-alert"]');
    await figure.scrollIntoViewIfNeeded();
    const dayImage = figure.locator("picture.diagram-day img");
    await expect(dayImage).toBeVisible();
    await expect
      .poll(() => dayImage.evaluate((img: HTMLImageElement) => img.currentSrc))
      .toContain("/diagrams/forecast-to-alert-day.gen.1360.avif");
    await expect
      .poll(() =>
        dayImage.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      )
      .toBe(true);
    const dayAlt = (await dayImage.getAttribute("alt")) ?? "";

    await page.locator(".shift-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-time", "night");

    const nightImage = figure.locator("picture.diagram-night img");
    await expect(nightImage).toBeVisible();
    await expect
      .poll(() =>
        nightImage.evaluate((img: HTMLImageElement) => img.currentSrc),
      )
      .toContain("/diagrams/forecast-to-alert-night.gen.1360.avif");
    await expect
      .poll(() =>
        nightImage.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      )
      .toBe(true);
    const nightAlt = (await nightImage.getAttribute("alt")) ?? "";

    expect(dayAlt.length).toBeGreaterThan(0);
    expect(dayAlt).toBe(nightAlt);

    await expect.poll(() => delivered.size).toBe(2);
    expect([...delivered.keys()].sort()).toEqual([
      "/lab/sailcast/diagrams/forecast-to-alert-day.gen.1360.avif",
      "/lab/sailcast/diagrams/forecast-to-alert-night.gen.1360.avif",
    ]);
    for (const [path, bytes] of delivered) {
      expect(
        bytes,
        `${path} exceeded the 200 KB image budget`,
      ).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    }

    const bodyText = await page.locator("main#main").innerText();
    expect(bodyText).not.toContain("\u2014");
  });
});
