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
  const copy = await page
    .locator(
      ".head-title, .head-subtitle, .fact-value, .prose, .xf, .chapter-rail",
    )
    .allTextContents();
  expect(copy.join(" ")).not.toMatch(/[—–]/);
}

for (const shift of SHIFTS) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${viewport.name}, ${shift} shift`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        storageState: shiftState(shift),
      });

      test("renders both figures without overflow or status chips", async ({
        page,
      }) => {
        await page.goto("/work/ai-sms-pilot");
        await expect(page.locator("html")).toHaveAttribute("data-time", shift);
        await expect(page.locator("h1.head-title")).toHaveText(
          "AI SMS Pilot: running a pilot from end to end",
        );
        await expect(page.locator(".head-subtitle")).toHaveText(
          "How I took an AI SMS pilot at Keypath Education from first idea to launch: building on our AI chatbot work, choosing a startup vendor while meeting our data privacy requirements, and designing a randomised holdout to measure the uplift.",
        );
        await expect(page.locator(".fact-value")).toContainText([
          "End-to-end pilot lead",
          "Marketing automation lead, engineering lead and legal counsel",
          "AI SMS platform · CRM integration · randomised holdout",
          "Pilot shipped with a custom agent for each university partner and a randomised holdout design",
          "12 January 2026",
          "September 2026",
        ]);
        await expect(page.locator(".prose")).toContainText(
          "This project was a natural build on the AI chatbot I wrote about, here.",
        );
        await expect(page.locator(".prose h2")).toHaveText([
          "Build or buy",
          "Choosing a vendor",
          "Making it safe",
          "Making it measurable",
          "Making it fit each university",
        ]);
        await expect(
          page.getByRole("link", { name: "here", exact: true }),
        ).toHaveAttribute("href", "/work/chat-capture-gap");
        await expect(page.locator(".head-meta .statuschip")).toHaveCount(0);
        await expect(
          page.locator(".fact-label", { hasText: "status" }),
        ).toHaveCount(0);
        const articleJsonLd = await page
          .locator('script[type="application/ld+json"]')
          .evaluateAll((scripts) =>
            scripts
              .map((script) => JSON.parse(script.textContent ?? "{}"))
              .find((item) => item["@type"] === "Article"),
          );
        expect(articleJsonLd).toBeDefined();
        expect(articleJsonLd.datePublished).toBeUndefined();
        await expect(page.locator("#figure-holdout .xf-chip")).toHaveText(
          "Illustrative",
        );
        const vendorFigure = page.locator("#figure-vendor-call");
        await expect(vendorFigure.locator("fieldset")).toHaveAccessibleName(
          "How did the shortlisted options compare at pilot scale?",
        );
        await expect(vendorFigure.locator(".oc-option")).toHaveText([
          "The mature vendor",
          "The challenger as offered",
          "The challenger with contract protections",
        ]);
        await expect(vendorFigure.locator(".oc-verdict").nth(2)).toBeVisible();
        await expect(vendorFigure.locator(".oc-verdict").nth(2)).toHaveText(
          "Chosen for the pilot: keeps the price, the flexible developer interface and the faster iteration, with the security gap closed in the agreement.",
        );
        await expect(vendorFigure.locator(".rp-row dt")).toHaveText([
          "The mature vendor",
          "The challenger",
        ]);
        await expect(vendorFigure.locator(".rp .t-label")).toHaveText(
          "Vendor-quoted cost at committed pilot message volume",
        );
        await expect(vendorFigure.locator(".rp-value").first()).toHaveText(
          "More than 10×",
        );
        await expect(vendorFigure.locator(".xf-foot dd")).toHaveText(
          "Shows four of the ten technical dimensions compared with the engineering lead, across the three options. The cost ratio compares vendor-quoted pricing at the pilot's committed message volume before contract signature. The bar is drawn at the 10:1 minimum.",
        );
        const holdoutFigure = page.locator("#figure-holdout");
        await expect(
          holdoutFigure.getByText(
            "Why hold back a random slice of leads instead of messaging everyone?",
            { exact: true },
          ),
        ).toHaveCount(1);
        await expect(holdoutFigure.locator("fieldset")).toHaveAccessibleName(
          "Why hold back a random slice of leads instead of messaging everyone?",
        );
        await expect(holdoutFigure.locator(".ss-chart > .t-label")).toHaveCount(
          0,
        );
        await expect(holdoutFigure.locator(".holdout-list li")).toHaveText([
          "One record at a time: each new lead is assigned at random to treatment or control as it arrives.",
          "Two partner programs: the pilot covers every new lead in both.",
          "Booking rate: the primary measure, comparing treated leads with held-out leads.",
          "Downstream conversion: the check on the booking result.",
        ]);
        await expect(holdoutFigure.locator(".xf-foot dd")).toHaveText(
          "The held-out share is drawn at an illustrative width. No split percentage or result is published here.",
        );
        await expect(holdoutFigure.locator(".ss-legend-label")).toHaveText([
          "Gets the AI SMS",
          "Held out",
        ]);
        expect(
          await holdoutFigure
            .locator(".ss-legend-row[data-illustrative] .ss-swatch")
            .evaluate((el) => getComputedStyle(el).backgroundImage),
        ).not.toBe("none");
        expect(
          await holdoutFigure
            .locator(".ss-seg[data-illustrative]")
            .evaluate((el) => getComputedStyle(el).backgroundImage),
        ).not.toBe("none");
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        await expectNoCopyDashes(page);

        for (const target of await page
          .locator(".oc-option, .ss-state")
          .all()) {
          const box = await target.boundingBox();
          expect(box).not.toBeNull();
          if (box) expect(box.height).toBeGreaterThanOrEqual(44);
        }
      });

      test("keyboard selection changes both figures", async ({ page }) => {
        await page.goto("/work/ai-sms-pilot");
        const chapterLink = page.locator(".chapter-link").first();
        await chapterLink.focus();
        expect(
          await chapterLink.evaluate((el) => getComputedStyle(el).boxShadow),
        ).not.toBe("none");
        const comparison = page.locator("#figure-vendor-call");
        const options = comparison.locator('.oc-options input[type="radio"]');
        const verdicts = comparison.locator(".oc-verdict");
        await options.nth(2).focus();
        await expect(verdicts.nth(2)).toHaveText(
          "Chosen for the pilot: keeps the price, the flexible developer interface and the faster iteration, with the security gap closed in the agreement.",
        );
        expect(
          await comparison
            .locator(".oc-option")
            .nth(2)
            .evaluate((el) => getComputedStyle(el).boxShadow),
        ).not.toBe("none");
        await expect(verdicts.nth(2)).toBeVisible();
        await page.keyboard.press("ArrowUp");
        await expect(options.nth(1)).toBeChecked();
        await expect(verdicts.nth(1)).toBeVisible();
        await expect(verdicts.nth(1)).toHaveText(
          "More than 10× cheaper, with a more flexible developer interface and faster iteration, but weaker on security before the contract work.",
        );
        await page.keyboard.press("ArrowUp");
        await expect(options.nth(0)).toBeChecked();
        await expect(verdicts.nth(0)).toBeVisible();
        await expect(verdicts.nth(0)).toHaveText(
          "Stronger on security out of the box, but more than 10× the challenger's price at pilot scale and slower to iterate.",
        );

        const holdout = page.locator("#figure-holdout");
        const states = holdout.locator(
          '[data-share-shift] input[type="radio"]',
        );
        const heldOut = holdout.locator(".ss-seg").nth(1);
        const treatment = holdout.locator(".ss-seg").nth(0);
        const bar = holdout.locator(".ss-bar");
        await states.nth(1).focus();
        const holdoutWidth = await heldOut.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        await page.keyboard.press("ArrowUp");
        await expect(states.nth(0)).toBeChecked();
        const noHoldoutWidth = await heldOut.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        expect(noHoldoutWidth).toBe(0);
        const barWidth = await bar.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        const treatmentWidth = await treatment.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        expect(Math.abs(treatmentWidth - barWidth)).toBeLessThanOrEqual(1);
        await page.keyboard.press("ArrowDown");
        await expect(states.nth(1)).toBeChecked();
        const restoredWidth = await heldOut.evaluate(
          (el) => el.getBoundingClientRect().width,
        );
        expect(restoredWidth).toBeGreaterThan(0);
        expect(restoredWidth).toBe(holdoutWidth);
      });

      test("chapter rail links reach their matching headings", async ({
        page,
      }) => {
        await page.goto("/work/ai-sms-pilot");
        const links = page.locator(".chapter-rail .chapter-link");
        await expect(links).toHaveCount(2);

        for (const [index, destination] of [
          [0, "#vendor-call"],
          [1, "#measurement"],
        ] as const) {
          const link = links.nth(index);
          await expect(link).toHaveAttribute("href", destination);
          await link.click();
          await expect(page).toHaveURL(new RegExp(`${destination}$`));
          await expect(page.locator(`${destination} h2`)).toBeInViewport();
        }
      });
    });
  }
}

test.describe("scripts off", () => {
  test.use({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
    storageState: shiftState("night"),
  });

  test("shows the chosen vendor verdict and random holdout", async ({
    page,
  }) => {
    await page.goto("/work/ai-sms-pilot");
    await expect(
      page.locator("#figure-vendor-call .oc-option").nth(2),
    ).toContainText("The challenger with contract protections");
    await expect(
      page.locator("#figure-vendor-call .oc-verdict").nth(2),
    ).toBeVisible();
    await expect(
      page.locator("#figure-vendor-call .oc-verdict").nth(2),
    ).toContainText("Chosen for the pilot: keeps the price");
    await expect(
      page
        .locator('#figure-holdout [data-share-shift] input[type="radio"]')
        .nth(1),
    ).toBeChecked();
    const heldOutWidth = await page
      .locator("#figure-holdout .ss-seg")
      .nth(1)
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(heldOutWidth).toBeGreaterThan(0);
    await expect(page.locator("#figure-holdout .xf-chip")).toHaveText(
      "Illustrative",
    );
  });
});
