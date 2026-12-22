import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Source: KOC-121 BudgetBar.astro contract and docs/lab/will-it-fit.md Section 4.

for (const shift of ["day", "night"]) {
  test(`renders comfortable and overflowing memory budget bars in ${shift}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 812 });
    await page.goto(`/dev/will-it-fit-preview?shift=${shift}`);
    await expect(page.locator("html")).toHaveAttribute("data-time", shift);

    const comfortable = page.locator(
      '[data-case="comfortable"] [data-budget-bar]',
    );
    await expect(comfortable).toHaveAttribute("data-fit", "Comfortable");
    await expect(
      comfortable.locator('[data-legend-segment="system"]'),
    ).toContainText("12.0 GB");
    await expect(
      comfortable.locator('[data-legend-segment="model"]'),
    ).toContainText("21.0 GB");
    await expect(
      comfortable.locator('[data-legend-segment="cache"]'),
    ).toContainText("2.2 GB");
    await expect(
      comfortable.locator('[data-legend-segment="overflow"]'),
    ).toHaveCount(0);
    await expect(comfortable.locator('[aria-live="polite"]')).toContainText(
      "35.2 GB of 48.0 GB",
    );
    await expect(comfortable.locator('[aria-live="polite"]')).toContainText(
      "12.8 GB",
    );
    await expect(comfortable.locator('[aria-live="polite"]')).toContainText(
      "Comfortable",
    );
    await expect(comfortable).toContainText(
      "All figures are approximate estimates, not live measurements.",
    );
    expect(await comfortable.innerText()).not.toContain("—");

    const comfortableBarSum = await comfortable
      .locator("[data-bar-gb]")
      .evaluateAll((els) =>
        els.reduce(
          (sum, el) => sum + Number(el.getAttribute("data-bar-gb")),
          0,
        ),
      );
    expect(comfortableBarSum).toBeCloseTo(35.2, 1);

    const overflow = page.locator('[data-case="overflow"] [data-budget-bar]');
    await expect(overflow).toHaveAttribute("data-fit", "Won't fit");
    await expect(
      overflow.locator('[data-legend-segment="system"]'),
    ).toContainText("4.0 GB");
    await expect(
      overflow.locator('[data-legend-segment="model"]'),
    ).toContainText("21.0 GB");
    await expect(
      overflow.locator('[data-legend-segment="cache"]'),
    ).toContainText("2.2 GB");
    await expect(
      overflow.locator('[data-legend-segment="overflow"]'),
    ).toContainText("11.2 GB");
    await expect(overflow.locator('[aria-live="polite"]')).toContainText(
      "27.2 GB of 16.0 GB",
    );
    await expect(overflow.locator('[aria-live="polite"]')).toContainText(
      "-11.2 GB",
    );
    await expect(overflow.locator('[aria-live="polite"]')).toContainText(
      "Won't fit",
    );
    await expect(overflow).toContainText(
      "All figures are approximate estimates, not live measurements.",
    );
    expect(await overflow.innerText()).not.toContain("—");

    const overflowBarSum = await overflow
      .locator("[data-bar-gb]")
      .evaluateAll((els) =>
        els.reduce(
          (sum, el) => sum + Number(el.getAttribute("data-bar-gb")),
          0,
        ),
      );
    expect(overflowBarSum).toBeCloseTo(27.2, 1);

    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    expect(violations).toEqual([]);
  });
}
