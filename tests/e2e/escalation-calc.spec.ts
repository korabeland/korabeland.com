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
        figure.getByText("local plus monitor wins by $0.35"),
      ).toBeVisible();
      await takeover.fill("0.9");
      await expect(figure.getByText("send it to the cloud")).toBeVisible();
      expect(await figure.innerText()).not.toContain("—");
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
}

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
