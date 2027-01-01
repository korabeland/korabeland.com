import { expect, type Locator, test } from "@playwright/test";
import figures from "../../src/components/AiUsage/figures.json";

// Source: the owner's approved page: one stacked bar a month, a switch for
// written tokens only, months with missing records marked, and a table of the
// same figures. A finished month is never recounted, so October 2026's numbers
// can be typed here.

const box = async (locator: Locator) => {
  const bounds = await locator.boundingBox();
  if (!bounds) throw new Error(`${locator} has no box`);
  return bounds;
};

test("each bar is as tall as its month's share of the highest month", async ({
  page,
}) => {
  await page.goto("/ai-usage");
  for (const [name, count] of [
    [
      "All tokens",
      (t: { readAgain: number; otherRead: number; written: number }) =>
        t.readAgain + t.otherRead + t.written,
    ],
    ["Written only", (t: { written: number }) => t.written],
  ] as const) {
    await page.getByRole("button", { name }).click();
    const totals = figures.months.map((month) =>
      Object.values(month.tokens).reduce((sum, t) => sum + count(t), 0),
    );
    const highest = Math.max(...totals);
    const columns = page.locator("[data-chart]:visible [data-month]");
    await expect(columns).toHaveCount(totals.length);
    const tallest = (
      await box(columns.nth(totals.indexOf(highest)).locator(".month-bar"))
    ).height;

    for (const [i, total] of totals.entries()) {
      const bar = columns.nth(i).locator(".month-bar");
      const { y, height } = await box(bar);
      const label = `${name}, ${figures.months[i].month}`;
      // A month too small to see is still drawn, two pixels tall.
      const expected = Math.max((tallest * total) / highest, 2);
      expect(Math.abs(height - expected), label).toBeLessThan(1);

      const parts = bar.locator("[data-part]");
      if ((await parts.count()) === 0) continue;
      // The parts stack from the bottom, so the last one reaches the top.
      expect(Math.abs((await box(parts.last())).y - y), label).toBeLessThan(1);
    }
  }
});

test("shows one month's models, all months again, and written tokens only", async ({
  page,
}) => {
  await page.goto("/ai-usage");
  const list = page.locator("[data-chart]:visible .month-side");
  await expect(list.getByRole("heading")).toHaveText("All months");

  const october = page.getByRole("button", { name: /, Oct$/ });
  await october.click();
  await expect(october).toHaveAttribute("aria-pressed", "true");
  await expect(list).toContainText("October 2026");
  await expect(list).toContainText("5.5 billion");
  await expect(list.getByRole("listitem").first()).toContainText("2.4B");

  await page.getByRole("button", { name: "Written only" }).click();
  await expect(list).toContainText("October 2026");
  await expect(list).toContainText("21 million");
  await expect(list.getByRole("listitem").first()).toContainText("5.0M");

  await list.getByRole("button", { name: "Show all months" }).click();
  await expect(list.getByRole("heading")).toHaveText("All months");
  await expect(october).toHaveAttribute("aria-pressed", "false");
});

test("names the first bar's dates and the months with missing records", async ({
  page,
}) => {
  await page.goto("/ai-usage");
  const months = page.locator("[data-chart]:visible [data-month]");
  // A phone hides the numbers over short bars, and a screen reader there still
  // needs them.
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 812 });
    for (const [i, name] of [
      "2.9B tokens, Mar 19 to Apr 10",
      "3.6M tokens, Apr (most records missing)",
      "102M tokens, May (most records missing)",
      "198M tokens, Jun (most records missing)",
      "218M tokens, Jul (most records missing)",
      "2.5B tokens, Aug",
    ].entries()) {
      await expect(months.nth(i)).toHaveAccessibleName(name);
    }
  }
  await months.nth(1).click();
  await expect(
    page.getByRole("heading", { name: "April 11 to 30, 2026" }),
  ).toBeVisible();
});

test("the table gives the chart's figures", async ({ page }) => {
  await page.goto("/ai-usage");
  await page.getByText("Show every figure as a table").click();
  const october = (table: string) =>
    page
      .getByRole("table", { name: table })
      .getByRole("row", { name: /^October 2026/ });
  await expect(october("Tokens read and written")).toHaveText(
    /5\.3B\s*192M\s*21M\s*5\.5B/,
  );
  await expect(october("All tokens by model")).toContainText("2.4B");
  await expect(october("Written tokens by model")).toContainText("5.0M");
  await expect(october("Pull requests merged")).toContainText("110");
});

// Every monthly update narrows the columns, so this is where a phone breaks.
test("keeps the chart's words apart on the narrowest phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/ai-usage");
  for (const measure of ["All tokens", "Written only"]) {
    await page.getByRole("button", { name: measure }).click();
    const collisions = await page.evaluate(() => {
      const words = [
        ...document.querySelectorAll(".month-total, .month-label"),
      ].flatMap((element) => {
        if (getComputedStyle(element).clipPath !== "none") return [];
        const range = document.createRange();
        // The first node holds the words on screen, before any hidden ones.
        range.selectNode(element.firstChild as Node);
        const { left, right, top, bottom, width } =
          range.getBoundingClientRect();
        return width > 0
          ? [{ text: element.textContent, left, right, top, bottom }]
          : [];
      });
      return words.flatMap((a, i) => [
        ...(a.left < 0 || a.right > window.innerWidth
          ? [`${a.text} leaves the screen`]
          : []),
        ...words
          .slice(i + 1)
          .filter(
            (b) =>
              a.left < b.right &&
              b.left < a.right &&
              a.top < b.bottom &&
              b.top < a.bottom,
          )
          .map((b) => `${a.text} meets ${b.text}`),
      ]);
    });
    expect(collisions, measure).toEqual([]);
  }
});
