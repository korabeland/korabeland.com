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
        await expect(
          page.locator(".fact-value").filter({ hasText: "January 2026" }),
        ).toHaveCount(1);
        await expect(page.locator(".outcome")).toHaveCount(0);
        await expect(page.locator(".prose")).toContainText(
          "Outsourcing the solution required us to navigate a few hurdles with pros and cons to each.",
        );
        await expect(page.locator(".prose")).toContainText(
          "The established platform connected straight into our CRM via a native Dynamics plugin.",
        );
        await expect(page.locator(".prose")).toContainText(
          "The startup needed us to build the connection ourselves via an API",
        );

        const vendor = page.locator("#figure-vendor-call");
        await expect(vendor.locator(".path-card h3")).toHaveText([
          "Established platform",
          "Startup",
        ]);
        await expect(vendor.locator(".protections span")).toHaveText([
          "Training use limited",
          "Retention and deletion set",
          "Breach notice deadline",
          "Exit with our data",
        ]);
        await expect(vendor.locator(".xf-chip")).toHaveCount(0);

        const timeline = page.locator("#figure-holdout");
        await expect(timeline.locator(".split-segment strong")).toHaveText([
          "80%",
          "20%",
        ]);
        await expect(timeline.locator(".split-labels span")).toHaveText([
          "AI agent",
          "Existing automated SMS",
        ]);
        await expect(timeline.locator(".metric-timeline > h3")).toHaveText(
          "Key metrics chosen to measure performance",
        );
        await expect(timeline.locator(".timeline-stage h4")).toHaveText([
          "Enquiry",
          "Application",
          "Enrolment",
        ]);
        await expect(timeline.locator(".timeline-stage .timing")).toHaveText([
          "After a lead enquires",
          "Any time before enrolment",
          "Around day 60",
        ]);
        await expect(timeline.locator(".timeline-stage li")).toHaveText([
          "Enquiry to SMS re-engagement conversion",
          "SMS re-engagement to booking conversion",
          "Booking to application conversion",
          "Application to enrolment conversion",
        ]);
        await expect(timeline).not.toContainText("Attendance");
        await expect(timeline).not.toContainText("Continue, adjust or stop");
        await expect(
          timeline.locator(
            viewport.width <= 680 ? ".application-span" : ".application-range",
          ),
        ).toBeVisible();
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
    await expect(page.locator(".split-segment strong")).toHaveText([
      "80%",
      "20%",
    ]);
    await expect(page.locator(".timeline-stage h4")).toHaveCount(3);
    await context.close();
  });

  test("shows complete figures with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/work/ai-sms-pilot");
    await expect(page.locator(".protections span")).toHaveCount(4);
    await expect(page.locator(".timeline-stage h4")).toHaveCount(3);
    await expect(page.locator("[data-motion-ready=true]")).toHaveCount(0);
  });
});

test("the test design reveals in scroll order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  const timeline = page.locator("#figure-holdout .motion-figure");
  await expect(timeline).toHaveAttribute("data-motion-ready", "true");
  await timeline.scrollIntoViewIfNeeded();
  await expect(timeline).toHaveAttribute("data-motion-started", "true");
  await expect(timeline.locator(".split-step")).toHaveCSS("opacity", "1");
  await expect(timeline.locator(".metric-timeline")).toHaveCSS("opacity", "1");
});

test("the three Figure 1 variations are available only on dev previews", async ({
  page,
}) => {
  for (const variant of ["paired", "boundary", "comparison"]) {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/dev/ai-sms-figure-01/${variant}`);
      await expect(page.locator(".xf")).toHaveCount(1);
      await expect(page.locator(".vendor-content")).toHaveClass(
        new RegExp(`variant-${variant}`),
      );
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  }
});
