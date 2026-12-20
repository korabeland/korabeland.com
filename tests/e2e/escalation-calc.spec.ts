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
