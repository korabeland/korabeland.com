import { expect, test } from "@playwright/test";
import { ORIGIN } from "../helpers/port";

const ROUTE = "/work/cx-strategy";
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

for (const shift of SHIFTS) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${viewport.name}, ${shift} shift`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        storageState: shiftState(shift),
      });

      test("renders the approved copy, fact strip, metrics, and all three figures without overflow", async ({
        page,
      }) => {
        await page.goto(ROUTE);
        await expect(page.locator("html")).toHaveAttribute("data-time", shift);

        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);

        await expect(page.locator("h1.head-title")).toHaveText(
          "CX Strategy: From 21 Workshops to One Traceable Plan",
        );
        await expect(page.locator(".head-subtitle")).toHaveText(
          "I led discovery and definition for a customer experience strategy across 21 workshops, 57 staff, and 17 functions, with every finding traced back to what staff said. Leadership approved the strategy, with design sprints planned next.",
        );
        await expect(page.locator(".statuschip")).toHaveCount(0);
        await expect(page.locator(".strip .fact-label")).toHaveText([
          "role",
          "team",
          "stack",
          "span",
        ]);
        await expect(page.locator(".strip .fact-value")).toHaveText([
          "Led discovery and definition",
          "CX team, with staff from 17 functions",
          "Claude · Miro · Juno · Microsoft Teams · Microsoft SharePoint",
          "May to July 2026",
        ]);

        // Only the illustrative 'trace a finding' figure carries the Illustrative chip.
        const illustrativeChips = page.locator(".xf-chip");
        await expect(illustrativeChips).toHaveCount(1);
        await expect(illustrativeChips).toHaveText(["Illustrative"]);

        // Figure 1: Evidence funnel + adversarial challenge branch.
        const funnel = page.locator("#figure-evidence-funnel");
        await expect(funnel.locator(".xf-chip")).toHaveCount(0);
        await expect(funnel.locator(".xf-meta .t-label")).toHaveText(
          "figure 01 · evidence funnel",
        );
        await expect(funnel.locator(".ef-step")).toHaveCount(5);
        await expect(funnel.locator(".ef-branch-heading")).toHaveText(
          "Challenge check before drafting",
        );
        await expect(funnel.locator(".ef-branch-items li")).toHaveText([
          "8 contradictions",
          "12 thin themes",
          "15 unverified figures",
          "8 blind spots",
        ]);

        // Figure 2: Team support problems + Strengths group.
        const support = page.locator("#figure-team-support");
        await expect(support.locator(".xf-chip")).toHaveCount(0);
        await expect(support.locator(".xf-meta .t-label")).toHaveText(
          "figure 02 · team support",
        );
        await expect(support.locator(".rp")).toHaveCount(2);
        await expect(support.locator(".rp .t-label")).toHaveText([
          "Syntheses supporting each finding (out of 17)",
          "Strengths",
        ]);
        await expect(support.locator(".rp-row")).toHaveCount(8);

        // Outcome metrics render in exact order without overlap.
        const metrics = page.locator(".outcome .metric-details");
        await expect(metrics).toHaveCount(3);
        await expect(metrics.locator(".metric-value")).toHaveText([
          "57 staff, 17 functions",
          "4,363 data points",
          "27 themes, 39 opportunities",
        ]);
        for (const metric of await metrics.all()) {
          const label = await metric.locator(".metric-label").boundingBox();
          const value = await metric
            .locator(".metric-value-group")
            .boundingBox();
          expect(label).not.toBeNull();
          expect(value).not.toBeNull();
          if (!label || !value) continue;
          const overlaps =
            label.x < value.x + value.width &&
            label.x + label.width > value.x &&
            label.y < value.y + value.height &&
            label.y + label.height > value.y;
          expect(overlaps).toBe(false);
          expect(value.x + value.width).toBeLessThanOrEqual(viewport.width);
        }

        // Next project link points to call-tiering.
        await expect(page.locator(".next-link")).toHaveAttribute(
          "href",
          "/work/call-tiering",
        );

        // No em dashes, en dashes, or spaced hyphens in rendered page copy.
        const renderedCopy = await page.evaluate(() => {
          const selectors = [
            ".head-title",
            ".head-subtitle",
            ".fact-value",
            ".prose",
            ".outcome .metric-details",
          ];
          return selectors
            .flatMap((selector) =>
              Array.from(document.querySelectorAll(selector)),
            )
            .map((el) => el.textContent ?? "")
            .join(" ");
        });
        expect(renderedCopy).not.toMatch(/[—–]|\s-\s/);
      });
    });
  }
}

test("trace a finding interactive figure switches chains by click and keyboard with 44px targets", async ({
  page,
}) => {
  await page.goto(ROUTE);
  const figure = page.locator("#figure-trace-finding");
  await expect(figure.locator(".xf-chip")).toHaveText("Illustrative");

  const tabs = figure.getByRole("tab");
  await expect(tabs).toHaveCount(3);
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "false");

  for (const tab of await tabs.all()) {
    const box = await tab.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }

  const activePanel = figure.locator('[role="tabpanel"]:not([hidden])');
  await expect(activePanel).toHaveCount(1);
  await expect(activePanel).toContainText("Finding A");
  await expect(activePanel).toContainText("Synthesis 03");
  await expect(activePanel).toContainText("Function 3");
  await expect(activePanel).toContainText("Workshop 12");
  await expect(activePanel).toContainText("Question 2");

  // Keyboard navigation: selection follows focus via ArrowRight, End, Home, ArrowLeft.
  await tabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Finding B");
  await expect(activePanel).toContainText("Workshop 05");

  await page.keyboard.press("End");
  await expect(tabs.nth(2)).toBeFocused();
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Finding C");
  await expect(activePanel).toContainText("Workshop 18");

  await page.keyboard.press("Home");
  await expect(tabs.nth(0)).toBeFocused();
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Finding A");

  // Mouse click works cleanly too.
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Function 9");
});

test("work listing and ai-chatbot link to /work/cx-strategy", async ({
  page,
}) => {
  await page.goto("/work");
  const entry = page.locator('.ledger a[href="/work/cx-strategy"]');
  await expect(entry).toBeVisible();
  await expect(entry.locator(".ledger-name")).toHaveText(
    "CX Strategy: 21 Workshops, One Plan",
  );

  await page.goto("/work/ai-chatbot");
  await expect(page.locator(".next-link")).toHaveAttribute(
    "href",
    "/work/cx-strategy",
  );
});

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });

  test("all three figures keep complete static fallback content without JavaScript", async ({
    page,
  }) => {
    await page.goto(ROUTE);
    await expect(page.locator("#figure-evidence-funnel .ef-step")).toHaveCount(
      5,
    );
    await expect(page.locator("#figure-team-support .rp-row")).toHaveCount(8);
    const tracePanel = page.locator(
      '#figure-trace-finding [role="tabpanel"]:not([hidden])',
    );
    await expect(tracePanel).toHaveCount(1);
    await expect(tracePanel.locator(".tc-node")).toHaveCount(5);
    await expect(tracePanel).toContainText("Finding A");
    await expect(tracePanel).toContainText("Question 2");
  });
});
