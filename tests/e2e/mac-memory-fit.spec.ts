import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Source: KOC-76 part p4-q9 rendered test for /lab/will-it-fit.

// Expected figures at 48 GB for Qwen 4 35B A3B (21.0 GB weights, 2.2 GB cache),
// with the system reserve from reserveGb in src/components/MacMemoryFit/memory.ts:
// Mac 12.0 GB, PC GPU 2.5 GB (capped), PC CPU 10.0 GB (capped).
const deviceCases = [
  { value: "mac", system: "12.0 GB", total: "35.2 GB of 48.0 GB" },
  { value: "gpu", system: "2.5 GB", total: "25.7 GB of 48.0 GB" },
  { value: "cpu", system: "10.0 GB", total: "33.2 GB of 48.0 GB" },
] as const;

const tabNames = [
  "Coding & heavy work",
  "Writing & summaries",
  "Small & voice tools",
];

// Intent: the layout audit fix that the tabs follow DESIGN.md's rule for
// choices in a figure, where "words keep their weight". Picking one moves no
// words, and on a computer the three stay on one row.
test("picking a model tab moves no tab words and keeps one row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.goto("/lab/will-it-fit");
  const words = () =>
    page.getByRole("tab").evaluateAll((tabs) =>
      tabs.map((tab) => {
        const range = document.createRange();
        range.selectNodeContents(tab);
        const box = range.getBoundingClientRect();
        // Measured from the row, because the click may scroll the page.
        const row = tab.parentElement?.getBoundingClientRect();
        return [box.x - (row?.x ?? 0), box.y - (row?.y ?? 0), box.width];
      }),
    );
  await expect(page.getByRole("tab", { name: tabNames[0] })).toBeEnabled();
  const before = await words();
  expect(new Set(before.map(([, y]) => y)).size).toBe(1);
  await page.getByRole("tab", { name: tabNames[1] }).click();
  await expect(page.getByRole("tab", { name: tabNames[1] })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(await words()).toEqual(before);
});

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

      await page.getByRole("button", { name: "16 GB", exact: true }).click();

      // A memory change makes the page pick another model, and it may move to
      // that model's tab. Qwen 4 35B A3B sits in the coding tab, so open it
      // before choosing its row.
      await page.getByRole("tab", { name: tabNames[0] }).click();
      await page
        .locator('input[name="selectedModel"][value="qwen4_35b"]')
        .check();

      const bar = page.locator("[data-budget-bar]");
      await expect(bar).toHaveAttribute("data-fit", "Won't fit");
    });

    test(`device type changes update the system room and headroom at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const bar = page.locator("[data-budget-bar]");
      const deviceSelect = page.getByLabel("Device type");

      for (const { value, system, total } of deviceCases) {
        await deviceSelect.selectOption(value);

        // A device change auto-picks another model too, so choose Qwen 4 35B A3B
        // again before reading its figures.
        await page.getByRole("tab", { name: tabNames[0] }).click();
        await page
          .locator('input[name="selectedModel"][value="qwen4_35b"]')
          .check();

        await expect(
          bar.locator('[data-legend-segment="system"]'),
        ).toContainText(system);
        await expect(bar.locator('[aria-live="polite"]')).toContainText(total);
        await expect(bar).toHaveAttribute("data-fit", "Comfortable");
      }
    });

    test(`each model tab allows choosing a row and the bar shows it at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/lab/will-it-fit?shift=${shift}`);

      const bar = page.locator("[data-budget-bar]");

      for (const tabName of tabNames) {
        await page.getByRole("tab", { name: tabName }).click();
        await expect(page.getByRole("tab", { name: tabName })).toHaveAttribute(
          "aria-selected",
          "true",
        );

        const currentModelId = await page
          .locator(".model-row input:checked")
          .getAttribute("value");

        const visibleRows = page.locator(
          '[role="tabpanel"]:not([hidden]) .model-row',
        );
        let chosenLabel: string | null = null;

        for (let i = 0; i < (await visibleRows.count()); i++) {
          const row = visibleRows.nth(i);
          const input = row.locator("input");
          if ((await input.getAttribute("value")) !== currentModelId) {
            await input.check();
            chosenLabel = await row.locator(".model-name").textContent();
            break;
          }
        }

        expect(chosenLabel).toBeTruthy();
        await expect(bar.locator(".model-name")).toHaveText(chosenLabel ?? "");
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

    test(`axe reports no violations on the page at ${width}px in ${shift}`, async ({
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

  await expect(
    page.getByRole("heading", { name: /will it fit/i }),
  ).toBeVisible();

  const bar = page.locator("[data-budget-bar]");
  await expect(bar).toHaveAttribute("data-fit", "Comfortable");
  await expect(bar).toContainText("Qwen 4 35B A3B");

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

  await expect(page.locator("[data-no-script-note]")).toContainText(
    "The calculator above shows the default state. Turn on JavaScript to change device, memory and model.",
  );

  await context.close();
});
