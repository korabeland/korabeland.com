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

// Source: docs/lab/will-it-fit.md, "Automatically highlight a default pick that
// fits the entered memory": the pick has to be on screen, even when it is unchanged.
test("shows the recommended row after a memory change made from another tab", async ({
  page,
}) => {
  await page.goto("/lab/will-it-fit");
  const pick = page.locator(".model-row input:checked");
  await page.getByRole("button", { name: "64 GB", exact: true }).click();
  const pickAt64 = await pick.getAttribute("value");
  await page.getByRole("tab", { name: "Writing & summaries" }).click();
  await expect(pick).toBeHidden();

  // 128 GB recommends the same model as 64 GB, so only the tab has to move.
  await page.getByRole("button", { name: "128 GB", exact: true }).click();

  await expect(
    page.getByRole("tab", { name: "Coding & heavy work" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(pick).toBeVisible();
  await expect(pick).toHaveAttribute("value", pickAt64 ?? "");
});

// Source: the owner's request to keep the memory bar beside the model choice that
// changes it. Without it, the last model on a phone sits 1,300px below the bar.
for (const width of [375, 1280]) {
  test(`keeps the memory bar in sight while models are chosen at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/lab/will-it-fit");
    const summary = page.locator("[data-budget-bar] .bar-summary");
    // What is painted there, because the laptop header can cover a bar that is on screen.
    const uncovered = (el: Element) => {
      const { left, top } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(left + 4, top + 4));
    };
    const rows = page.locator(
      '[role="tabpanel"]:not([hidden]) .model-row input',
    );

    await rows.last().check();
    await expect(summary).toContainText("Gemma 4 31B (dense, 8-bit)");
    expect(await summary.evaluate(uncovered)).toBe(true);

    // Arrow keys move up the list, where the bar could hide the focused model.
    for (let i = (await rows.count()) - 2; i >= 0; i--) {
      await page.keyboard.press("ArrowUp");
      await expect(rows.nth(i)).toBeFocused();
      expect(await rows.nth(i).evaluate(uncovered)).toBe(true);
    }
  });
}

// Source: the owner's choice that the quick pick matching the memory value looks selected.
test("marks only the quick pick that matches the memory value", async ({
  page,
}) => {
  await page.goto("/lab/will-it-fit");
  const selected = page.locator('.quick-picks button[aria-pressed="true"]');
  await expect(selected).toHaveText("48 GB");

  await page.getByRole("button", { name: "16 GB", exact: true }).click();
  await expect(selected).toHaveText("16 GB");

  await page.getByLabel("Memory in GB").fill("50");
  await expect(selected).toHaveCount(0);
});

// Source: the same choice; a high-contrast mode repaints fills, so it needs its own.
test("keeps the selected quick pick distinct in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/lab/will-it-fit");
  // Text color, because a white fill and no fill compute differently but look alike.
  const textColor = (name: string) =>
    page
      .getByRole("button", { name, exact: true })
      .evaluate((button) => getComputedStyle(button).color);

  expect(await textColor("48 GB")).not.toBe(await textColor("64 GB"));
});
