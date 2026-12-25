import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [375, 1280]) {
  for (const shift of ["day", "night"]) {
    test(`takeover rate changes the verdict at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/dev/escalation-break-even-preview?shift=${shift}`);
      await expect(page.locator("html")).toHaveAttribute("data-time", shift);
      const figure = page.locator("[data-escalation-calc]");
      const takeover = figure.getByLabel("Takeover rate", { exact: false });
      await takeover.fill("0.3");
      await expect(
        figure.getByText("Local plus monitor is $0.35 cheaper"),
      ).toBeVisible();
      await takeover.fill("0.9");
      await expect(
        figure.getByText("Cloud only is $0.01 cheaper"),
      ).toBeVisible();
      expect(await figure.innerText()).not.toContain("—");
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
}

// Source: the owner's request that assistive technology gets the values shown on
// screen. A range input otherwise reads out its raw number, such as 0.9 or 250.
test("each slider reads out the value it shows", async ({ page }) => {
  await page.goto("/dev/escalation-break-even-preview");
  const figure = page.locator("[data-escalation-calc]");
  for (const { name, start, raw, shown } of [
    {
      name: "Monitor cost per job",
      start: "$0.05",
      raw: "0.2",
      shown: "$0.20",
    },
    { name: "Takeover rate", start: "30%", raw: "0.9", shown: "90%" },
    {
      name: "Job size",
      start: "100,000 tokens",
      raw: "250",
      shown: "250,000 tokens",
    },
  ]) {
    const slider = figure.getByRole("slider", { name, exact: true });
    await expect(slider).toHaveAttribute("aria-valuetext", start);
    await slider.fill(raw);
    await expect(slider).toHaveAttribute("aria-valuetext", shown);
    await expect(figure.getByText(shown, { exact: true })).toBeVisible();
  }
});

// Source: keyboard use is kept across the redesign. The selected preset's own
// shadow replaced the focus ring, so Tab landed on it with nothing to see.
test("the selected preset shows the same focus ring as the others", async ({
  page,
}) => {
  await page.goto("/dev/escalation-break-even-preview");
  const figure = page.locator("[data-escalation-calc]");
  const selected = figure.locator('.preset-btn[aria-pressed="true"]');
  const other = figure.locator('.preset-btn[aria-pressed="false"]').first();
  const shadow = (el: Element) => getComputedStyle(el).boxShadow;
  const atRest = await selected.evaluate(shadow);

  // Tab, not focus(), so the browser applies :focus-visible.
  const tabTo = async (target: typeof selected) => {
    await page.locator("body").click({ position: { x: 1, y: 1 } });
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      if (await target.evaluate((el) => el === document.activeElement)) return;
    }
    throw new Error("Tab never reached the preset");
  };

  await tabTo(other);
  const ring = await other.evaluate(shadow);
  await tabTo(selected);
  expect(ring).not.toBe(atRest);
  await expect(selected).toHaveCSS("box-shadow", ring);
});
