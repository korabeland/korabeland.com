import { expect, test } from "@playwright/test";

// Covers KOC-16: About hiring details moved right after the career narrative,
// and the shared mailto + LinkedIn contact pattern on the contact button (the
// header's, or the home page's on phones), About page, Home contact line, and
// footer.

test("About places hiring details right after the intro before experience", async ({
  page,
}) => {
  await page.goto("/about");
  const positions = await page.evaluate(() => {
    const top = (selector: string) => {
      const el = document.querySelector(selector);
      return el ? el.getBoundingClientRect().top + window.scrollY : -1;
    };
    return {
      body: top(".about-body"),
      hiring: top(".about-hiring"),
      ask: top("[data-ask-section]"),
      operate: top(".about-operate"),
      experience: top(".experience-section"),
    };
  });

  expect(positions.body).toBeGreaterThan(-1);
  expect(positions.hiring).toBeGreaterThan(positions.body);
  expect(positions.ask).toBeGreaterThan(positions.hiring);
  expect(positions.operate).toBeGreaterThan(positions.ask);
  expect(positions.experience).toBeGreaterThan(positions.operate);

  const hiring = page.locator(".about-hiring");
  await expect(
    hiring.getByRole("link", { name: "hello@korabeland.com" }),
  ).toHaveAttribute("href", "mailto:hello@korabeland.com");
  await expect(hiring.getByRole("link", { name: "linkedin" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/korabeland",
  );
});

test("header contact disclosure opens and closes on Escape", async ({
  page,
}) => {
  await page.goto("/work");

  const disclosure = page.locator("details[data-chrome-contact]");
  const summary = disclosure.locator("summary.chrome-cta");
  const panel = disclosure.locator(".chrome-contact-panel");

  await expect(panel).toBeHidden();
  await summary.click();
  await expect(panel).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(summary).toBeFocused();
});

// The owner asked for the "Copy address" button to go and the email link to stay.
test("home contact line and footer hold only the email and LinkedIn links", async ({
  page,
}) => {
  await page.goto("/");

  for (const container of [
    page.locator(".close-contact"),
    page.locator("footer .site-footer-links"),
  ]) {
    await expect(
      container.locator('a[href="mailto:hello@korabeland.com"]'),
    ).toBeVisible();
    await expect(container.getByRole("button")).toHaveCount(0);
    await expect(
      container.locator('a[href="https://www.linkedin.com/in/korabeland"]'),
    ).toBeVisible();
  }
});

test("header contact disclosure keeps mailto and LinkedIn usable without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/work");

  const disclosure = page.locator("details[data-chrome-contact]");
  await disclosure.locator("summary.chrome-cta").click();
  const panel = disclosure.locator(".chrome-contact-panel");
  await expect(panel).toBeVisible();
  await expect(
    panel.getByRole("link", { name: "hello@korabeland.com" }),
  ).toHaveAttribute("href", "mailto:hello@korabeland.com");
  await expect(panel.getByRole("link", { name: "linkedin" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/korabeland",
  );

  await context.close();
});

test("phone contact disclosure closes when Shift+Tab moves focus to the icons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const disclosure = page.locator(".hero-contact details[data-chrome-contact]");
  const summary = disclosure.locator("summary.chrome-cta");
  const panel = disclosure.locator(".chrome-contact-panel");

  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(panel).toBeVisible();

  await page.keyboard.press("Shift+Tab");
  await expect(page.locator(".hero-social-link").last()).toBeFocused();
  await expect(panel).toBeHidden();
});
