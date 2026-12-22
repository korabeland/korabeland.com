import { expect, test } from "@playwright/test";

// Source: KOC-76 plan part p2-q9; row-level checks live in agent-fleet-day-row.spec.ts.
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PATH_TEXT = /(?:\/Users\/|\/home\/|[A-Z]:\\)/;

for (const width of [375, 1280]) {
  for (const shift of ["day", "night"]) {
    test(`renders the finished page at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/lab/agent-fleet-day");
      await expect(page.locator("html")).toHaveAttribute("data-time", shift);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "A day in my agent fleet",
        }),
      ).toBeVisible();
      await expect(page.locator("[data-fleet-day-root] h2")).toHaveText(
        "A day in my agent fleet",
      );

      const text = await page.innerText("body");
      expect(text).not.toContain("—");
      expect(text).not.toMatch(EMAIL);
      expect(text).not.toMatch(PATH_TEXT);
    });
  }
}
