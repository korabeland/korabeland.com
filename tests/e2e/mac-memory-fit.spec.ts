import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Source: KOC-76 part p4-q9 rendered test for /lab/will-it-fit.

for (const width of [375, 1280]) {
  for (const shift of ["day", "night"]) {
    test(`default state shows Qwen 4 35B A3B as Comfortable at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);
      await expect(page.locator("html")).toHaveAttribute("data-time", shift);

      const bar = page.locator("[data-budget-bar]");
      await expect(bar).toHaveAttribute("data-fit", "Comfortable");
      await expect(bar).toContainText("Qwen 4 35B A3B");
      await expect(bar).toContainText(
        "All figures are approximate estimates, not live measurements.",
      );
    });

    test(`16 GB quick pick then choosing Qwen 4 35B A3B shows Won't fit at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      // Click the 16 GB quick pick. The page auto-selects a model after memory change.
      await page.getByRole("button", { name: "16 GB", exact: true }).click();

      // After memory change, the page picks another model by itself. Choose Qwen 4 35B A3B again.
      const qwenRow = page.locator(
        'input[name="selectedModel"][value="qwen4_35b"]',
      );
      await qwenRow.check();

      const bar = page.locator("[data-budget-bar]");
      await expect(bar).toHaveAttribute("data-fit", "Won't fit");
    });

    test(`device type changes update system room and verdict at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const bar = page.locator("[data-budget-bar]");
      const deviceSelect = page.getByLabel("Device type");

      // Get initial system room value.
      const initialSystemRoom = await bar
        .locator('[data-legend-segment="system"]')
        .textContent();

      // Change to GPU.
      await deviceSelect.selectOption({ label: "GPU" });
      await expect(bar).toBeVisible();
      const gpuSystemRoom = await bar
        .locator('[data-legend-segment="system"]')
        .textContent();
      expect(gpuSystemRoom).not.toBe(initialSystemRoom);

      // Change to CPU.
      await deviceSelect.selectOption({ label: "CPU" });
      await expect(bar).toBeVisible();
      const cpuSystemRoom = await bar
        .locator('[data-legend-segment="system"]')
        .textContent();
      expect(cpuSystemRoom).not.toBe(gpuSystemRoom);

      // Back to Mac.
      await deviceSelect.selectOption({ label: "Mac" });
      await expect(bar).toBeVisible();
      const macSystemRoom = await bar
        .locator('[data-legend-segment="system"]')
        .textContent();
      expect(macSystemRoom).toBe(initialSystemRoom);
    });

    test(`each model tab allows choosing a row and updates the bar at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const bar = page.locator("[data-budget-bar]");
      const tabs = [
        "Coding & heavy work",
        "Writing & summaries",
        "Small & voice tools",
      ];

      for (const tabName of tabs) {
        // Click the tab.
        await page.getByRole("tab", { name: tabName }).click();
        await expect(page.getByRole("tab", { name: tabName })).toHaveAttribute(
          "aria-selected",
          "true",
        );

        // Choose a row in this tab (any row that is not already selected).
        const rows = page.locator(".model-row input:checked");
        const currentModelId = await rows.getAttribute("value");

        const availableRows = page.locator(
          `[role="tabpanel"]:not([hidden]) .model-row input`,
        );
        let foundDifferentRow = false;

        for (let i = 0; i < (await availableRows.count()); i++) {
          const row = availableRows.nth(i);
          const modelId = await row.getAttribute("value");
          if (modelId !== currentModelId) {
            await row.check();
            foundDifferentRow = true;
            break;
          }
        }

        expect(foundDifferentRow).toBe(true);

        // Verify the bar updated.
        await expect(bar).toBeVisible();
        const modelName = await bar.locator(".model-name").textContent();
        expect(modelName).toBeTruthy();
      }
    });

    test(`calculator text has no em dashes at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const section = page.locator("[data-mac-memory-fit]");
      const text = await section.innerText();
      expect(text).not.toContain("—");
    });

    test(`axe reports no violations at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const violations = (await new AxeBuilder({ page }).analyze()).violations;
      expect(violations).toEqual([]);
    });
  }
}

test("page shows heading, default verdict and text sections without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/lab/will-it-fit");

  // Heading should be visible.
  await expect(
    page.getByRole("heading", { name: /will it fit/i }),
  ).toBeVisible();

  // Default verdict should be visible.
  const bar = page.locator("[data-budget-bar]");
  await expect(bar).toHaveAttribute("data-fit", "Comfortable");
  await expect(bar).toContainText("Qwen 4 35B A3B");

  // Text sections should be visible.
  await expect(
    page.getByText(
      "Choose whether your computer shares memory (Apple Silicon Mac) or keeps graphics memory separate",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "All figures are approximate estimates, not live measurements.",
    ),
  ).toBeVisible();

  // The no-script note should be visible.
  await expect(page.locator("[data-no-script-note]")).toContainText(
    "The calculator above shows the default state. Turn on JavaScript to change device, memory and model.",
  );

  await context.close();
});
