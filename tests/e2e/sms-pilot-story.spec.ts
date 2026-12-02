import { expect, type Page, test } from "@playwright/test";
import { ORIGIN } from "../helpers/port";

const VIEWPORTS = [
  { name: "phone", width: 375, height: 812 },
  { name: "desktop", width: 1280, height: 800 },
] as const;
const SHIFTS = ["night", "day"] as const;

const shiftState = (shift: (typeof SHIFTS)[number]) => ({
  cookies: [],
  origins: [
    { origin: ORIGIN, localStorage: [{ name: "korab-shift", value: shift }] },
  ],
});

async function expectNoCopyDashes(page: Page) {
  const copy = await page
    .locator(
      ".head-title, .head-subtitle, .fact-value, .prose, .xf, .chapter-rail",
    )
    .allTextContents();
  expect(copy.join(" ")).not.toMatch(/[—–]|\s-\s/);
}

for (const shift of SHIFTS) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${viewport.name}, ${shift} shift`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        storageState: shiftState(shift),
      });

      test("renders both figures without overflow or status chips", async ({
        page,
      }) => {
        await page.goto("/work/ai-sms-pilot");
        await expect(page.locator("html")).toHaveAttribute("data-time", shift);
        await expect(page.locator("h1.head-title")).toHaveText(
          "AI SMS engagement: choosing a vendor more than 10× cheaper",
        );
        await expect(page.locator(".head-meta .statuschip")).toHaveCount(0);
        await expect(
          page.locator(".fact-label", { hasText: "status" }),
        ).toHaveCount(0);
        await expect(page.locator("#figure-holdout .xf-chip")).toHaveText(
          "Illustrative",
        );
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        await expectNoCopyDashes(page);

        for (const target of await page
          .locator(".oc-option, .ss-state")
          .all()) {
          const box = await target.boundingBox();
          expect(box).not.toBeNull();
          if (box) expect(box.height).toBeGreaterThanOrEqual(44);
        }
      });

      test("keyboard selection changes both figures", async ({ page }) => {
        await page.goto("/work/ai-sms-pilot");
        const comparison = page.locator("#figure-vendor-call");
        const options = comparison.locator('.oc-options input[type="radio"]');
        const verdicts = comparison.locator(".oc-verdict");
        await options.nth(2).focus();
        await expect(verdicts.nth(2)).toBeVisible();
        await page.keyboard.press("ArrowUp");
        await expect(options.nth(1)).toBeChecked();
        await expect(verdicts.nth(1)).toBeVisible();
        await page.keyboard.press("ArrowUp");
        await expect(options.nth(0)).toBeChecked();
        await expect(verdicts.nth(0)).toBeVisible();

        const holdout = page.locator("#figure-holdout");
        const states = holdout.locator(
          '[data-share-shift] input[type="radio"]',
        );
        const heldOut = holdout.locator(".ss-seg").nth(1);
        await states.nth(1).focus();
        const holdoutWidth = await heldOut.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        await page.keyboard.press("ArrowUp");
        await expect(states.nth(0)).toBeChecked();
        const noHoldoutWidth = await heldOut.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        expect(noHoldoutWidth).toBe(0);
        await page.keyboard.press("ArrowDown");
        await expect(states.nth(1)).toBeChecked();
        const restoredWidth = await heldOut.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        expect(restoredWidth).toBeGreaterThan(0);
        expect(restoredWidth).toBe(holdoutWidth);
      });
    });
  }
}

for (const shift of SHIFTS) {
  test.describe(`scripts off, ${shift} shift`, () => {
    test.use({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 812 },
      storageState: shiftState(shift),
    });

    test("shows the chosen vendor and random holdout", async ({ page }) => {
      await page.goto("/work/ai-sms-pilot");
      await expect(
        page.locator("#figure-vendor-call .oc-option").nth(2),
      ).toContainText("The challenger with contract protections");
      await expect(
        page
          .locator('#figure-holdout [data-share-shift] input[type="radio"]')
          .nth(1),
      ).toBeChecked();
      const heldOutWidth = await page
        .locator("#figure-holdout .ss-seg")
        .nth(1)
        .evaluate((el) => el.getBoundingClientRect().width);
      expect(heldOutWidth).toBeGreaterThan(0);
      await expect(page.locator("#figure-holdout .ss-verdict")).toHaveCount(2);
      await expect(page.locator("#figure-holdout .xf-chip")).toHaveText(
        "Illustrative",
      );
    });
  });
}
