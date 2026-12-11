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
        await expect(vendor.locator(".xf-title")).toHaveText(
          "One lead, one route",
        );
        await expect(vendor.locator(".journey-step h3")).toHaveText([
          "Enquiry",
          "CRM holds the record",
          "Our connection via an API",
          "Agent texts the student",
          "Conversation returns to CRM",
          "Advisor picks up",
        ]);
        await expect(vendor.locator(".stays-side strong")).toHaveText(
          "Full CRM record",
        );
        await expect(vendor.locator(".crosses-side strong")).toHaveText(
          "Only the lead details the agent needs",
        );
        await expect(vendor.locator(".crossing-protections li")).toHaveText([
          "Training use limited",
          "Breach notice deadline",
        ]);
        await expect(
          vendor.locator(".journey-step:nth-child(4) .protection-tags li"),
        ).toHaveText("Retention and deletion set");
        await expect(
          vendor.locator(".journey-step:nth-child(5) .protection-tags li"),
        ).toHaveText("Exit with our data");
        await expect(vendor.locator(".established-route h3")).toHaveText(
          "A native plugin reads records directly.",
        );
        await expect(vendor.locator(".route-conclusion")).toHaveText(
          "The startup route crosses the boundary with only the lead details the agent needs.",
        );
        await expect(vendor.locator(".xf-chip")).toHaveCount(0);

        const timeline = page.locator("#figure-holdout");
        await expect(timeline.locator(".split-segment strong")).toHaveText([
          "80%",
          "20%",
        ]);
        const splitGeometry = await timeline
          .locator(".split-bar")
          .evaluate((bar) => {
            const widths = [...bar.querySelectorAll(".split-segment")].map(
              (segment) => segment.getBoundingClientRect().width,
            );
            return {
              available: bar.clientWidth,
              rendered: widths.reduce((sum, width) => sum + width, 0),
              aiShare: widths[0] / (widths[0] + widths[1]),
              smsShare: widths[1] / (widths[0] + widths[1]),
            };
          });
        expect(
          Math.abs(splitGeometry.available - splitGeometry.rendered),
        ).toBeLessThanOrEqual(1);
        expect(splitGeometry.aiShare).toBeCloseTo(0.8, 2);
        expect(splitGeometry.smsShare).toBeCloseTo(0.2, 2);
        const shares = timeline.getByRole("img");
        await expect(shares).toHaveCount(2);
        await expect(shares.nth(0)).toHaveAccessibleName(
          "AI agent, 80 percent",
        );
        await expect(shares.nth(1)).toHaveAccessibleName(
          "Existing automated SMS, 20 percent",
        );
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
    await expect(
      page.locator("#figure-vendor-call .protection-tags li"),
    ).toHaveCount(4);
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
    await expect(
      page.locator("#figure-vendor-call .protection-tags li"),
    ).toHaveCount(4);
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

test("the lead journey reveals in scroll order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 240 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  const journey = page.locator("#figure-vendor-call .one-route-figure");
  await expect(journey).toHaveAttribute("data-motion-ready", "true");
  const first = journey.locator("[data-step='1']");
  const second = journey.locator("[data-step='2']");
  await page.evaluate(() => {
    const secondStep = document.querySelector(
      "#figure-vendor-call .one-route-figure [data-step='2']",
    );
    if (!secondStep) throw new Error("Second journey step is missing.");
    const secondTop = secondStep.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, secondTop - window.innerHeight - 1);
  });
  expect(
    await second.evaluate((step) => step.getBoundingClientRect().top),
  ).toBeGreaterThan(240);
  await expect(first).toBeInViewport();
  await expect(first).toHaveAttribute("data-motion-started", "true");
  await expect(first).toHaveCSS("opacity", "1");
  await expect(second).not.toHaveAttribute("data-motion-started", "true");
  await second.scrollIntoViewIfNeeded();
  await expect(second).toHaveAttribute("data-motion-started", "true");
  await expect(second).toHaveCSS("opacity", "1");
});

test("the figure link staggers visible journey steps on desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  await page.locator('.figure-rail a[href="#figure-vendor-call"]').click();
  const journey = page.locator("#figure-vendor-call .one-route-figure");
  const first = journey.locator("[data-step='1']");
  const second = journey.locator("[data-step='2']");
  await expect(first).toHaveAttribute("data-motion-started", "true");
  await expect(second).toHaveAttribute("data-motion-started", "true");
  const delays = await Promise.all(
    [first, second].map((step) =>
      step.evaluate((element) => getComputedStyle(element).animationDelay),
    ),
  );
  expect(delays).toEqual(["0s", "0.36s"]);
  await expect(journey.locator("[data-step='8']")).not.toHaveAttribute(
    "data-motion-started",
    "true",
  );
});

test("journey reveal order continues across nearby scroll batches", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 240 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  await page.locator('.figure-rail a[href="#figure-vendor-call"]').click();

  const journey = page.locator("#figure-vendor-call .one-route-figure");
  const first = journey.locator("[data-step='1']");
  const second = journey.locator("[data-step='2']");
  const third = journey.locator("[data-step='3']");
  await page.evaluate(() => {
    const thirdStep = document.querySelector(
      "#figure-vendor-call .one-route-figure [data-step='3']",
    );
    if (!thirdStep) throw new Error("Third journey step is missing.");
    const thirdTop = thirdStep.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, thirdTop - window.innerHeight - 1);
  });
  await expect(first).toHaveAttribute("data-motion-started", "true");
  await expect(second).toHaveAttribute("data-motion-started", "true");
  await expect(third).not.toHaveAttribute("data-motion-started", "true");

  await third.scrollIntoViewIfNeeded();
  await expect(third).toHaveAttribute("data-motion-started", "true");
  const delays = await Promise.all(
    [first, second, third].map((step) =>
      step.evaluate((element) => getComputedStyle(element).animationDelay),
    ),
  );
  const thirdDelay = Number.parseFloat(delays[2]);
  expect(thirdDelay).toBeGreaterThan(0);
  expect(thirdDelay).toBeLessThan(0.72);
});

test("jumping to Figure 2 then scrolling up reveals only visible Figure 1 steps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 160 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  await page.locator('.figure-rail a[href="#figure-holdout"]').click();

  const journey = page.locator("#figure-vendor-call .one-route-figure");
  const first = journey.locator("[data-step='1']");
  const establishedRoute = journey.locator("[data-step='7']");
  const conclusion = journey.locator("[data-step='8']");
  await page.evaluate(() => {
    const route = document.querySelector(
      "#figure-vendor-call .one-route-figure [data-step='7']",
    );
    if (!route) throw new Error("Established platform route is missing.");
    const routeTop = route.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, routeTop - 20);
  });
  await expect(first).not.toBeInViewport();
  await expect(establishedRoute).toBeInViewport();
  await expect(conclusion).not.toBeInViewport();
  await expect(first).not.toHaveAttribute("data-motion-started", "true");
  await expect(establishedRoute).toHaveAttribute("data-motion-started", "true");
  await expect(establishedRoute).toHaveCSS("animation-delay", "0s");
  await expect(establishedRoute).toHaveCSS("opacity", "1");

  await conclusion.scrollIntoViewIfNeeded();
  await expect(conclusion).toHaveAttribute("data-motion-started", "true");
  await expect(conclusion).toHaveCSS("animation-delay", "0s");
});

test("landscape touch phones show both figures without motion", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(`${ORIGIN}/work/ai-sms-pilot`);
  expect(
    await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
  ).toBe(true);
  await expect(page.locator("[data-motion-ready=true]")).toHaveCount(0);
  await expect(page.locator("#figure-vendor-call [data-step='1']")).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(page.locator("#figure-holdout [data-step='1']")).toHaveCSS(
    "opacity",
    "1",
  );
  await context.close();
});

test("narrow desktop reveals Figure 1 with a fine pointer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 650, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  const journey = page.locator("#figure-vendor-call .one-route-figure");
  await expect(journey).toHaveAttribute("data-motion-ready", "true");
  await expect(
    page.locator("#figure-holdout [data-motion-ready=true]"),
  ).toHaveCount(0);
  await journey.locator("[data-step='1']").scrollIntoViewIfNeeded();
  await expect(journey.locator("[data-step='1']")).toHaveAttribute(
    "data-motion-started",
    "true",
  );
});

test("Figure 2 becomes static when a wide window narrows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/work/ai-sms-pilot");
  const timeline = page.locator("#figure-holdout .timeline-figure");
  await expect(timeline).toHaveAttribute("data-motion-ready", "true");
  await timeline.scrollIntoViewIfNeeded();
  await expect(timeline).toHaveAttribute("data-motion-started", "true");
  await page.setViewportSize({ width: 650, height: 800 });
  await expect(timeline.locator("[data-step='1']")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(timeline.locator("[data-step='2']")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(timeline.locator("[data-step='1']")).toHaveCSS("opacity", "1");
  await expect(timeline.locator("[data-step='2']")).toHaveCSS("opacity", "1");
});

function gifLoopExtensions(gif: Buffer) {
  const extensions: string[] = [];
  let offset = 6;
  const screenFlags = gif[offset + 4];
  offset += 7;
  if (screenFlags & 0x80) offset += 3 * (1 << ((screenFlags & 0x07) + 1));

  const skipSubBlocks = () => {
    while (offset < gif.length) {
      const size = gif[offset++];
      if (size === 0) return;
      offset += size;
    }
  };

  while (offset < gif.length) {
    const marker = gif[offset++];
    if (marker === 0x3b) break;
    if (marker === 0x21) {
      const label = gif[offset++];
      if (label === 0xff) {
        const size = gif[offset++];
        extensions.push(gif.subarray(offset, offset + size).toString("ascii"));
        offset += size;
      }
      skipSubBlocks();
      continue;
    }
    if (marker === 0x2c) {
      offset += 8;
      const imageFlags = gif[offset++];
      if (imageFlags & 0x80) offset += 3 * (1 << ((imageFlags & 0x07) + 1));
      offset++;
      skipSubBlocks();
      continue;
    }
    throw new Error(`Unexpected GIF block marker: ${marker}`);
  }
  return extensions;
}

test("the sample conversation is labelled illustrative and described", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let releaseStillRequest!: () => void;
  const stillRequestPending = new Promise<void>((resolve) => {
    releaseStillRequest = resolve;
  });
  let releaseAnimationRequest!: () => void;
  const animationRequestPending = new Promise<void>((resolve) => {
    releaseAnimationRequest = resolve;
  });
  await page.route("**/sample-conversation-still.png", async (route) => {
    await stillRequestPending;
    await route.continue();
  });
  await page.route("**/sample-conversation.gif", async (route) => {
    await animationRequestPending;
    await route.continue();
  });
  await page.goto("/work/ai-sms-pilot", { waitUntil: "domcontentloaded" });
  const figure = page.locator("#figure-sample-conversation");
  await expect(figure.locator(".xf-chip")).toHaveText("Illustrative");
  await expect(figure.locator(".xf-foot")).toContainText(
    "It is not a real lead or a real message.",
  );
  const alt = await figure.locator(".sample-still").getAttribute("alt");
  expect(alt).toContain("brochure");
  expect(alt).toContain("advisor will call you");
  expect(`${alt} ${await figure.innerText()}`).not.toContain("—");
  const still = figure.locator(".sample-still");
  const animation = figure.locator(".sample-animation");
  const play = figure.getByRole("button", { name: "Play conversation" });
  const gifResponse = await page.request.get(
    "/figures/ai-sms-pilot/sample-conversation.gif",
  );
  expect(gifResponse.ok()).toBe(true);
  const loopExtensions = gifLoopExtensions(await gifResponse.body());
  expect(loopExtensions).not.toContain("NETSCAPE2.0");
  expect(loopExtensions).not.toContain("ANIMEXTS1.0");
  expect(await still.getAttribute("src")).toBe(
    "/figures/ai-sms-pilot/sample-conversation-still.png",
  );
  await expect(play).toBeVisible();

  await play.click();
  await expect(still).toBeVisible();
  await expect(animation).toBeHidden();
  releaseAnimationRequest();
  await page.unroute("**/sample-conversation.gif");
  await animation.evaluate((node: HTMLImageElement) => node.decode());
  expect(
    await animation.evaluate(
      (node: HTMLImageElement) => new URL(node.currentSrc).pathname,
    ),
  ).toBe("/figures/ai-sms-pilot/sample-conversation.gif");
  await expect(animation).toBeVisible();
  await expect(still).toBeHidden();
  const stop = figure.getByRole("button", { name: "Stop conversation" });
  const control = figure.locator(".sample-play");
  await expect(stop).toBeVisible();
  await stop.click();
  await expect(animation).toBeHidden();
  await expect(still).toBeVisible();
  await play.click();
  await animation.evaluate((node: HTMLImageElement) => node.decode());
  await expect(animation).toBeVisible();
  await expect(still).toBeHidden();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(control).toBeHidden();
  await expect(animation).toBeHidden();
  await expect(still).toBeVisible();
  releaseStillRequest();
  await still.evaluate((node: HTMLImageElement) => node.decode());
  expect(
    await still.evaluate(
      (node: HTMLImageElement) => new URL(node.currentSrc).pathname,
    ),
  ).toBe("/figures/ai-sms-pilot/sample-conversation-still.png");
});

test("a click after the sample conversation has played through replays it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/work/ai-sms-pilot");
  const figure = page.locator("#figure-sample-conversation");
  const still = figure.locator(".sample-still");
  const animation = figure.locator(".sample-animation");

  await figure.getByRole("button", { name: "Play conversation" }).click();
  await expect(animation).toBeVisible();

  // Past the 15 second length, one click starts the conversation again.
  await page.clock.fastForward(16_000);
  await figure.getByRole("button", { name: "Stop conversation" }).click();
  await expect(animation).toBeVisible();
  await expect(still).toBeHidden();
  await expect(
    figure.getByRole("button", { name: "Stop conversation" }),
  ).toBeVisible();

  // A click before the end is still Stop.
  await figure.getByRole("button", { name: "Stop conversation" }).click();
  await expect(animation).toBeHidden();
  await expect(still).toBeVisible();
});
