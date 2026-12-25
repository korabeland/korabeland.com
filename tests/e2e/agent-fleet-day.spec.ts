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
      await page.goto(`/lab/agent-fleet-day?shift=${shift}`);
      await expect(page.locator("html")).toHaveAttribute("data-time", shift);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "A day in my agent fleet",
        }),
      ).toBeVisible();
      // Source: the owner's request that each page says its title once.
      await expect(
        page.getByRole("heading", { name: "A day in my agent fleet" }),
      ).toHaveCount(1);
      // Without this note, readers could take the day for a real log.
      await expect(
        page.getByText("This is an example day, not a real log."),
      ).toBeVisible();

      const text = await page.innerText("body");
      expect(text).not.toContain("—");
      expect(text).not.toMatch(EMAIL);
      expect(text).not.toMatch(PATH_TEXT);

      const attributeValues = await page
        .locator("body [alt], body [aria-label], body [title]")
        .evaluateAll((nodes) =>
          nodes.flatMap((node) =>
            ["alt", "aria-label", "title"].map(
              (name) => node.getAttribute(name) ?? "",
            ),
          ),
        );
      expect(attributeValues.length).toBeGreaterThan(0);
      for (const value of attributeValues) {
        expect(value).not.toContain("—");
        expect(value).not.toMatch(EMAIL);
        expect(value).not.toMatch(PATH_TEXT);
      }
    });
  }
}
