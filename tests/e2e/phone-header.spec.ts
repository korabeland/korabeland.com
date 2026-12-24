import { expect, test } from "@playwright/test";

test("approved phone header scrolls away and keeps Colophon in the footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const header = page.locator("header.chrome");
  await expect(
    page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("link", { name: "colophon" }),
  ).toHaveCount(0);
  await expect(
    page.locator("footer").getByRole("link", { name: "colophon" }),
  ).toBeVisible();
  expect(await header.evaluate((el) => getComputedStyle(el).position)).toBe(
    "static",
  );
  const rows = await page
    .locator(".chrome-left, .chrome-nav")
    .evaluateAll((elements) =>
      elements.map((el) => el.getBoundingClientRect().top),
    );
  expect(rows[1]).toBeGreaterThan(rows[0]);
  await page.evaluate(() => window.scrollTo(0, 600));
  expect((await header.boundingBox())?.y).toBeLessThan(0);
});

test("compact navigation fits a 320px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  const fits = await page.locator("header.chrome").evaluate((header) =>
    [...header.querySelectorAll("a, button")].every((element) => {
      const bounds = element.getBoundingClientRect();
      return bounds.left >= 0 && bounds.right <= window.innerWidth;
    }),
  );
  expect(fits).toBe(true);
});

test("approved phone touch targets have independent 44px hit areas", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  // Every contact row and About's section links: "44px links" on phones, from
  // the approved phone audit.
  for (const [route, selector] of [
    ["/", ".chrome-brand"],
    ["/", ".chrome-nav a"],
    ["/", ".shift-toggle"],
    ["/", ".hero-social-link"],
    ["/", ".close-contact .contact-links :is(a, button)"],
    ["/about", ".about-jump a"],
    ["/about", ".about .contact-links :is(a, button)"],
    ["/work/ai-sms-pilot", ".case-contact :is(a, button)"],
  ]) {
    await page.goto(route);
    const controls = page.locator(selector);
    await expect(controls, selector).not.toHaveCount(0);
    for (const control of await controls.all()) {
      await control.scrollIntoViewIfNeeded();
      const result = await control.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        return [
          [x - 21, y],
          [x + 21, y],
          [x, y - 21],
          [x, y + 21],
        ].map(([px, py]) => {
          const hit = document.elementFromPoint(px, py);
          return hit === el || el.contains(hit)
            ? "hit"
            : `${px},${py}: ${hit?.outerHTML.slice(0, 120)}`;
        });
      });
      expect(
        result,
        `${selector}: ${(await control.getAttribute("aria-label")) || (await control.textContent())}`,
      ).toEqual(["hit", "hit", "hit", "hit"]);
    }
  }
  const toggle = page.locator(".shift-toggle");
  const before = await toggle.getAttribute("aria-pressed");
  await toggle.tap();
  await expect(toggle).toHaveAttribute(
    "aria-pressed",
    before === "true" ? "false" : "true",
  );
  await context.close();
});
