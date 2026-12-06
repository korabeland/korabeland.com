import { expect, type Page, test } from "@playwright/test";
import { ORIGIN } from "../helpers/port";

const VIEWPORTS = [
  { name: "phone", width: 375, height: 812 },
  { name: "desktop", width: 1280, height: 800 },
] as const;
const SHIFTS = ["night", "day"] as const;

const shiftState = (shift: (typeof SHIFTS)[number]) => ({
  cookies: [],
  origins: [
    { origin: ORIGIN, localStorage: [{ name: "korab-shift", value: shift }] },
  ],
});

async function expectNoCopyDashes(page: Page) {
  const copy = await page.locator(".xf, .figure-rail").allTextContents();
  expect(copy.join(" ")).not.toMatch(/[—–]|\s-\s/);
}

for (const shift of SHIFTS) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${viewport.name}, ${shift} shift`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        storageState: shiftState(shift),
      });

      test("renders both static figures and the figure links", async ({
        page,
      }) => {
        await page.goto("/work/ai-sms-pilot");
        await expect(page.locator("html")).toHaveAttribute("data-time", shift);
        await expect(page.locator(".head-meta .statuschip")).toHaveCount(0);
        await expect(
          page.locator(".fact-label", { hasText: "status" }),
        ).toHaveCount(0);
        await expect(page.locator(".figure-rail a")).toHaveText([
          "80/20 random holdout",
          "4 contract protections",
        ]);
        await expect(page.locator(".figure-rail a").nth(0)).toHaveAttribute(
          "href",
          "#figure-holdout",
        );
        await expect(page.locator(".figure-rail a").nth(1)).toHaveAttribute(
          "href",
          "#figure-vendor-call",
        );
        await expect(page.locator(".prose h2")).toHaveText([
          "Build or buy",
          "Choosing a vendor",
          "Making it safe",
          "Making it measurable",
          "Making it fit each university",
        ]);

        const vendor = page.locator("#figure-vendor-call");
        await expect(vendor.locator(".vendor-lane h3")).toHaveText([
          "established platform",
          "startup",
        ]);
        await expect(vendor.locator(".lead-details")).toHaveText(
          "Only the lead details the agent needs",
        );
        await expect(vendor.locator(".protections span")).toHaveText([
          "training use limited",
          "retention and deletion set",
          "breach notice deadline",
          "exit with our data",
        ]);
        await expect(vendor.locator(".xf-chip")).toHaveCount(0);

        const timeline = page.locator("#figure-holdout");
        await expect(timeline.locator(".branch strong")).toHaveText([
          "80%",
          "20%",
        ]);
        await expect(timeline.locator(".branch span")).toHaveText([
          "AI agent",
          "Existing automated SMS",
        ]);
        await expect(timeline.locator(".timeline-period h3")).toHaveText([
          "Within weeks",
          "First month",
          "Around day 60",
        ]);
        await expect(timeline.locator(".timeline-period li")).toHaveText([
          "Replies",
          "Booking link requests",
          "Bookings",
          "Attendance",
        ]);
        await expect(timeline.locator(".timeline-period p")).toHaveText([
          "Continue, adjust or stop",
          "Applications and enrolments",
        ]);
        await expect(
          page.locator("#figure-vendor-call button, #figure-holdout button"),
        ).toHaveCount(0);
        await expect(
          page.locator("#figure-vendor-call input, #figure-holdout input"),
        ).toHaveCount(0);
        await expectNoCopyDashes(page);
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });

      test("figure links reach their targets", async ({ page }) => {
        await page.goto("/work/ai-sms-pilot");
        for (const [index, target] of [
          [0, "#figure-holdout"],
          [1, "#figure-vendor-call"],
        ] as const) {
          await page.locator(".figure-rail a").nth(index).click();
          await expect(page).toHaveURL(new RegExp(`${target}$`));
          await expect(page.locator(target)).toBeInViewport();
        }
      });
    });
  }
}

test.describe("static fallbacks", () => {
  test.use({
    viewport: { width: 375, height: 812 },
    storageState: shiftState("night"),
  });

  test("shows complete figures without scripts", async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 812 },
    });
    const page = await context.newPage();
    await page.goto(`${ORIGIN}/work/ai-sms-pilot`);
    await expect(page.locator(".protections span")).toHaveCount(4);
    await expect(page.locator(".branch strong")).toHaveText(["80%", "20%"]);
    await expect(page.locator(".timeline-period h3")).toHaveCount(3);
    await context.close();
  });

  test("shows complete figures with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/work/ai-sms-pilot");
    await expect(page.locator(".protections span")).toHaveCount(4);
    await expect(page.locator(".timeline-period h3")).toHaveCount(3);
    await expect(page.locator("[data-motion-ready=true]")).toHaveCount(0);
  });
});

test("desktop figures reveal in scroll order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  const vendor = page.locator("#figure-vendor-call .motion-figure");
  await expect(vendor).toHaveAttribute("data-motion-ready", "true");
  await vendor.scrollIntoViewIfNeeded();
  await expect(vendor).toHaveAttribute("data-motion-started", "true");
  await expect(vendor.locator(".vendor-lane").nth(0)).toHaveCSS("opacity", "1");
  await expect(vendor.locator(".protections")).toHaveCSS("opacity", "1");

  const timeline = page.locator("#figure-holdout .motion-figure");
  await expect(timeline).toHaveAttribute("data-motion-ready", "true");
  await timeline.scrollIntoViewIfNeeded();
  await expect(timeline).toHaveAttribute("data-motion-started", "true");
  await expect(timeline.locator(".split-step")).toHaveCSS("opacity", "1");
  await expect(timeline.locator(".timeline-step")).toHaveCSS("opacity", "1");
});
