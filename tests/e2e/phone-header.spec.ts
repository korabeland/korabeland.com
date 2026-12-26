import { expect, test } from "@playwright/test";

// Intent: the approved phone header. Two rows that scroll away, every page one
// tap away, the shift toggle at the top right, and the contact button
// under the home page's social icons instead of in the header.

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

// Intent: the layout audit fix that in short windows (a phone held sideways, a
// laptop at 200% zoom) "the header scrolls away" and links to a section still
// land in view. Taller windows keep it.
for (const [width, height] of [
  [852, 393],
  [720, 450],
]) {
  test(`the header scrolls away in a ${width}x${height} window`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/about#experience-heading");
    const target = page.locator("#experience-heading");
    await expect(page.locator("header.chrome")).not.toBeInViewport();
    await expect(target).toBeInViewport();
    expect(
      await target.evaluate((e) => e.getBoundingClientRect().top),
    ).toBeGreaterThanOrEqual(0);
  });
}

test("the header stays at the top of a 600px tall window", async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 600 });
  await page.goto("/about#experience-heading");
  await expect(page.locator("header.chrome")).toBeInViewport({ ratio: 1 });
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

for (const width of [320, 390, 430]) {
  test(`approved phone header puts the toggle at the top right and leaves out contact at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/work");
    const header = page.locator("header.chrome");
    await expect(header.locator(".chrome-cta")).toBeHidden();
    await expect(
      page.locator('footer a[href="mailto:hello@korabeland.com"]'),
    ).toBeVisible();
    const toggle = await header.locator(".shift-toggle").boundingBox();
    if (!toggle) throw new Error("The shift toggle has no box.");
    // 16px is the page margin on phones.
    expect(toggle.x + toggle.width).toBeCloseTo(width - 16, 0);
    expect((await header.boundingBox())?.height).toBe(105);
  });

  test(`home contact button stands under the social icons at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const button = page.locator(".chrome-cta:visible");
    await expect(button).toHaveCount(1);
    const box = await button.boundingBox();
    const icons = await page.locator(".hero-social").boundingBox();
    const headline = await page
      .getByRole("heading", { level: 1 })
      .boundingBox();
    if (!box || !icons || !headline) throw new Error("The opening has no box.");
    expect(box.y - (icons.y + icons.height)).toBeCloseTo(16, 0);
    expect(box.x).toBeCloseTo(headline.x, 0);
    expect(box.height).toBeCloseTo(44, 0);
  });
}

test("the header keeps its contact button above 680px and the home page takes it below", async ({
  page,
}) => {
  await page.goto("/");
  const headerButton = page.locator("header.chrome .chrome-cta");
  const homeButton = page.locator(".hero-contact .chrome-cta");

  await page.setViewportSize({ width: 681, height: 844 });
  await expect(headerButton).toBeVisible();
  await expect(homeButton).toBeHidden();

  await page.setViewportSize({ width: 680, height: 844 });
  await expect(headerButton).toBeHidden();
  await expect(homeButton).toBeVisible();
});

test("home contact button closes on Escape and on a tap outside it", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 720 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/");
  const button = page.locator(".chrome-cta:visible");
  const email = page
    .locator(".hero-contact")
    .getByRole("link", { name: "hello@korabeland.com" });

  await button.tap();
  await expect(email).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(email).toBeHidden();
  await expect(button).toBeFocused();

  await button.tap();
  await expect(email).toBeVisible();
  // Blank page beside the button, level with it.
  const box = await button.boundingBox();
  if (!box) throw new Error("The contact button has no box.");
  await page.touchscreen.tap(box.x + box.width + 40, box.y + box.height / 2);
  await expect(email).toBeHidden();
  await context.close();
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
    ["/", ".hero-contact .chrome-cta"],
    ["/", ".close-contact .contact-links a"],
    ["/about", ".about-jump a"],
    ["/about", ".about .contact-links a"],
    ["/work/ai-sms-pilot", ".case-contact a"],
    // The layout audit's links: tailored pages and the three lab tools.
    ["/for/demo", ".tailored-cta .contact-links a"],
    ["/for/demo", ".tailored-home a"],
    ["/lab/will-it-fit", ".tool-head .back-link"],
    ["/lab/escalation-break-even", ".tool-head .back-link"],
    ["/lab/agent-fleet-day", ".tool-head .back-link"],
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
