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

      test("renders the approved copy, fact strip, metrics, and all three figures in place without overflow", async ({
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

        // Public JSON-LD metadata preserves month-only precision (no invented day).
        const jsonLd = JSON.parse(
          (await page
            .locator('script[type="application/ld+json"]')
            .textContent()) ?? "{}",
        );
        expect(jsonLd.dateCreated).toBe("2026-05");
        expect(jsonLd.datePublished).toBeUndefined();

        // Verify figures sit in their intended narrative positions.
        const narrativeOrder = await page.evaluate(() => {
          const prose = document.querySelector(".prose");
          if (!prose) return [];
          const nodes = Array.from(
            prose.querySelectorAll("h2, p, figure[data-explorable]"),
          );
          const pick = (needle: string) =>
            nodes.findIndex((el) =>
              el.tagName === "FIGURE"
                ? el.id === needle
                : (el.textContent ?? "").includes(needle),
            );
          return [
            pick("In all, the work took about 9 weeks"),
            pick("figure-evidence-funnel"),
            pick("That structure had one goal:"),
            pick("figure-trace-finding"),
            pick("What 17 functions agreed was broken"),
            pick("The same gaps kept appearing across the 17 functions."),
            pick("figure-team-support"),
            pick("Workshops only show how staff see the operation"),
          ];
        });
        expect(narrativeOrder.every((idx) => idx >= 0)).toBe(true);
        for (let i = 1; i < narrativeOrder.length; i += 1) {
          expect(narrativeOrder[i]).toBeGreaterThan(narrativeOrder[i - 1]);
        }

        // Only the illustrative 'trace a finding' figure carries the Illustrative chip.
        const illustrativeChips = page.locator(".xf-chip");
        await expect(illustrativeChips).toHaveCount(1);
        await expect(illustrativeChips).toHaveText(["Illustrative"]);

        // Figure 1: 5 measured steps (no unmeasured percentage bars) + challenge branch attached before step 5.
        const funnel = page.locator("#figure-evidence-funnel");
        await expect(funnel.locator(".xf-chip")).toHaveCount(0);
        await expect(funnel.locator(".xf-meta .t-label")).toHaveText(
          "figure 01 · evidence funnel",
        );
        await expect(funnel.locator(".ef-step")).toHaveCount(5);
        await expect(funnel.locator(".ef-step-heading")).toHaveText([
          "4,363 data points",
          "17 syntheses, one per function",
          "27 themes in 7 groups",
          "39 opportunities",
          "About 19,000-word report",
        ]);
        await expect(funnel.locator(".ef-step-bar")).toHaveCount(0);
        await expect(funnel.locator(".ef-branch-heading")).toHaveText(
          "Challenge check before drafting",
        );
        await expect(funnel.locator(".ef-branch-items li")).toHaveText([
          "8 contradictions",
          "12 thin themes",
          "15 unverified figures",
          "8 blind spots",
        ]);

        const step3Box = await funnel
          .locator('.ef-step[data-stage="3"]')
          .boundingBox();
        const step4Box = await funnel
          .locator('.ef-step[data-stage="4"]')
          .boundingBox();
        const branchBox = await funnel.locator(".ef-branch").boundingBox();
        const step5Box = await funnel
          .locator('.ef-step[data-stage="5"]')
          .boundingBox();
        expect(step3Box && step4Box && branchBox && step5Box).toBeTruthy();
        if (step3Box && step4Box && branchBox && step5Box) {
          if (viewport.width <= 680) {
            // On phone, Challenge check sits between step 4 and step 5.
            expect(branchBox.y).toBeGreaterThanOrEqual(
              step4Box.y + step4Box.height - 1,
            );
            expect(branchBox.y + branchBox.height).toBeLessThanOrEqual(
              step5Box.y + 1,
            );
            const phoneConnectors = await funnel.evaluate((root) => {
              const branch = root.querySelector(".ef-branch");
              const step4 = root.querySelector('.ef-step[data-stage="4"]');
              if (!branch || !step4) return null;
              const branchBox = branch.getBoundingClientRect();
              const step4Box = step4.getBoundingClientRect();
              const line = getComputedStyle(branch, "::before");
              const borderTop = Number.parseFloat(
                getComputedStyle(branch).borderTopWidth,
              );
              const borderLeft = Number.parseFloat(
                getComputedStyle(branch).borderLeftWidth,
              );
              const lineTop =
                branchBox.top + borderTop + Number.parseFloat(line.top);
              const lineBottom = lineTop + Number.parseFloat(line.height);
              const lineX =
                branchBox.left + borderLeft + Number.parseFloat(line.left);
              const step4SpineX =
                step4Box.left +
                Number.parseFloat(getComputedStyle(step4).borderLeftWidth) +
                23;
              const gapHeight = branchBox.top - step4Box.bottom;
              const lineHeight = Number.parseFloat(line.height);
              return {
                lineVisible:
                  line.borderLeftStyle === "dashed" &&
                  Number.parseFloat(line.borderLeftWidth) > 0,
                lineReachesStep4: Math.abs(lineTop - step4Box.bottom) <= 2,
                lineReachesBranch: Math.abs(lineBottom - branchBox.top) <= 2,
                lineReachesSpine: Math.abs(lineX - step4SpineX) <= 2,
                lineMatchesGap:
                  gapHeight >= 8 && Math.abs(lineHeight - gapHeight) <= 2,
                step4ContinuesToBranch:
                  getComputedStyle(step4, "::after").content !== "none",
              };
            });
            expect(phoneConnectors).not.toBeNull();
            if (phoneConnectors) {
              expect(phoneConnectors.lineVisible).toBe(true);
              expect(phoneConnectors.lineReachesStep4).toBe(true);
              expect(phoneConnectors.lineReachesBranch).toBe(true);
              expect(phoneConnectors.lineReachesSpine).toBe(true);
              expect(phoneConnectors.lineMatchesGap).toBe(true);
              expect(phoneConnectors.step4ContinuesToBranch).toBe(false);
            }
          } else {
            // On desktop, Challenge check sits beside steps 3 and 4, above step 5.
            expect(branchBox.x).toBeGreaterThanOrEqual(
              step3Box.x + step3Box.width - 1,
            );
            expect(branchBox.y).toBeGreaterThanOrEqual(step3Box.y - 4);
            expect(branchBox.y + branchBox.height).toBeLessThanOrEqual(
              step4Box.y + step4Box.height + 4,
            );
            const desktopConnector = await funnel.evaluate((root) => {
              const branch = root.querySelector(".ef-branch");
              const step3 = root.querySelector('.ef-step[data-stage="3"]');
              const step4 = root.querySelector('.ef-step[data-stage="4"]');
              if (!branch || !step3 || !step4) return null;
              const branchBox = branch.getBoundingClientRect();
              const step3Box = step3.getBoundingClientRect();
              const step4Box = step4.getBoundingClientRect();
              const step5 = root.querySelector('.ef-step[data-stage="5"]');
              if (!step5) return null;
              const step5Box = step5.getBoundingClientRect();
              const line = getComputedStyle(branch, "::before");
              const borderLeft = Number.parseFloat(
                getComputedStyle(branch).borderLeftWidth,
              );
              const step3Line = getComputedStyle(step3, "::after");
              const step3RectStyle = getComputedStyle(step3);
              const step3BorderLeft = Number.parseFloat(
                step3RectStyle.borderLeftWidth,
              );
              const step3LineX =
                step3Box.left +
                step3BorderLeft +
                Number.parseFloat(step3Line.left);
              const step3LineStart =
                step3Box.bottom -
                Number.parseFloat(step3RectStyle.borderBottomWidth) -
                Number.parseFloat(step3Line.bottom) -
                Number.parseFloat(step3Line.height);
              const step3LineEnd =
                step3LineStart + Number.parseFloat(step3Line.height);
              const step4Line = getComputedStyle(step4, "::after");
              const step4RectStyle = getComputedStyle(step4);
              const step4LineX =
                step4Box.left +
                Number.parseFloat(step4RectStyle.borderLeftWidth) +
                Number.parseFloat(step4Line.left);
              const step4LineStart =
                step4Box.bottom -
                Number.parseFloat(step4RectStyle.borderBottomWidth) -
                Number.parseFloat(step4Line.bottom) -
                Number.parseFloat(step4Line.height);
              const step4LineEnd =
                step4LineStart + Number.parseFloat(step4Line.height);
              const lineStart =
                branchBox.left + borderLeft + Number.parseFloat(line.left);
              const lineEnd = lineStart + Number.parseFloat(line.width);
              const lineY = branchBox.top + Number.parseFloat(line.top);
              return {
                linesVisible:
                  line.borderTopStyle === "dashed" &&
                  Number.parseFloat(line.borderTopWidth) > 0 &&
                  Number.parseFloat(step3Line.width) > 0 &&
                  Number.parseFloat(step4Line.width) > 0,
                reachesTransitionSpine:
                  lineStart <= step3LineX + 1 &&
                  lineStart >= step3LineX - 3 &&
                  Math.abs(
                    step3LineX - (step3Box.left + step3BorderLeft + 23),
                  ) <= 2,
                endsAtBranch:
                  Math.abs(lineEnd - (branchBox.left + borderLeft)) <= 2,
                reachesStepTransition:
                  Math.abs(lineY - (step3Box.bottom + step4Box.top) / 2) <= 2,
                meetsStep3Connector:
                  lineY >= step3LineStart - 2 && lineY <= step3LineEnd + 2,
                step4ConnectorContinuesToReport:
                  Math.abs(step4LineX - step3LineX) <= 2 &&
                  Math.abs(step4LineStart - step4Box.bottom) <= 2 &&
                  Math.abs(step4LineEnd - step5Box.top) <= 2,
              };
            });
            expect(desktopConnector).toEqual({
              linesVisible: true,
              reachesTransitionSpine: true,
              endsAtBranch: true,
              reachesStepTransition: true,
              meetsStep3Connector: true,
              step4ConnectorContinuesToReport: true,
            });
          }
        }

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
        const problems = support.locator(".rp").nth(0);
        const strengths = support.locator(".rp").nth(1);
        const rowsFor = (group: typeof problems) =>
          group
            .locator(".rp-row")
            .evaluateAll((rows) =>
              rows.map((row) => [
                row.querySelector("dt")?.textContent,
                row.querySelector(".rp-value")?.textContent,
              ]),
            );
        expect(await rowsFor(problems)).toEqual([
          ["No single view of the student", "15 / 17"],
          ["Cold handovers between teams", "12 / 17"],
          ["Decisions on anecdote over evidence", "12 / 17"],
          ["Feedback loops never close", "12 / 17"],
          ["Manual workarounds", "11 / 17"],
          ["Approvals and silos block tests", "11 / 17"],
        ]);
        expect(await rowsFor(strengths)).toEqual([
          ["Segment-led campaigns work when tried", "7 / 17"],
          ["Frontline human connection", "6 / 17"],
        ]);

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

test("trace a finding interactive figure switches two generic chains by click and horizontal keyboard controls", async ({
  page,
}) => {
  await page.goto(ROUTE);
  const figure = page.locator("#figure-trace-finding");
  await expect(figure.locator(".xf-chip")).toHaveText("Illustrative");
  await expect(figure.locator(".xf-foot")).toContainText(
    "Every label and entry in this chain is placeholder text.",
  );
  await expect(figure.locator("[data-tc-controls]")).toBeVisible();

  const tabs = figure.getByRole("tab");
  await expect(figure.getByRole("tablist")).toHaveAccessibleName(
    "Pick a finding to trace it back to the room it came from.",
  );
  await expect(figure.locator("[data-tc-controls]")).not.toContainText(
    "select an illustrative finding",
  );
  await expect(tabs).toHaveCount(2);
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(0)).toHaveAttribute(
    "aria-controls",
    "figure-trace-finding-panel-finding-a",
  );
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "false");
  await expect(tabs.nth(1)).toHaveAttribute(
    "aria-controls",
    "figure-trace-finding-panel-finding-b",
  );

  for (const tab of await tabs.all()) {
    const box = await tab.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }

  const activePanel = figure.locator('[role="tabpanel"]:not([hidden])');
  await expect(activePanel).toHaveCount(1);
  await expect(activePanel.locator(".tc-stage")).toHaveText([
    "Finding",
    "Synthesis",
    "Function",
    "Workshop",
    "Question",
  ]);
  await expect(activePanel).toContainText("Finding A");
  await expect(activePanel).toContainText("Synthesis 03");
  await expect(activePanel).toContainText("Function 3");
  await expect(activePanel).toContainText("Workshop 12");
  await expect(activePanel).toContainText("Question 2");
  await expect(activePanel.locator(".tc-note")).toHaveText([
    "Placeholder finding label.",
    "Placeholder synthesis entry linked to this finding.",
    "Placeholder organisational function.",
    "Placeholder workshop record.",
    "Placeholder workshop question linked to the contribution.",
  ]);

  // Placeholder chains contain no real counts, tools, or research wording.
  const allChainText = (
    await figure.locator(".tc-chain").allTextContents()
  ).join(" ");
  for (const forbidden of [
    "one of 17",
    "one of 21",
    "Miro",
    "No single view",
    "Cold handovers",
    "Frontline human connection",
  ]) {
    expect(allChainText).not.toContain(forbidden);
  }

  // ArrowDown does not switch horizontal tabs.
  await tabs.nth(0).focus();
  await page.keyboard.press("ArrowDown");
  await expect(tabs.nth(0)).toBeFocused();
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");

  // Horizontal keyboard selection: ArrowRight, Home, End, ArrowLeft.
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Finding B");
  await expect(activePanel).toContainText("Workshop 05");
  await expect(activePanel.locator(".tc-stage")).toHaveText([
    "Finding",
    "Synthesis",
    "Function",
    "Workshop",
    "Question",
  ]);
  await expect(activePanel.locator(".tc-value")).toHaveText([
    "Finding B",
    "Synthesis 09",
    "Function 9",
    "Workshop 05",
    "Question 4",
  ]);
  await expect(activePanel.locator(".tc-note")).toHaveText([
    "Placeholder finding label.",
    "Placeholder synthesis entry linked to this finding.",
    "Placeholder organisational function.",
    "Placeholder workshop record.",
    "Placeholder workshop question linked to the contribution.",
  ]);

  await page.keyboard.press("Home");
  await expect(tabs.nth(0)).toBeFocused();
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Finding A");

  await page.keyboard.press("End");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Function 9");

  await tabs.nth(0).click();
  await expect(tabs.nth(0)).toBeFocused();
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(activePanel).toContainText("Finding A");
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
  await expect(entry.locator(".ledger-datum")).toHaveText(
    "21 workshops, 57 staff, 17 functions · strategy approved",
  );

  await page.goto("/work/ai-chatbot");
  await expect(page.locator(".next-link")).toHaveAttribute(
    "href",
    "/work/cx-strategy",
  );
});

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });

  test("hides the JS-only tab controls while keeping Finding A and static figures readable", async ({
    page,
  }) => {
    await page.goto(ROUTE);
    await expect(page.locator("#figure-evidence-funnel .ef-step")).toHaveCount(
      5,
    );
    await expect(page.locator("#figure-team-support .rp-row")).toHaveCount(8);
    await expect(
      page.locator("#figure-trace-finding [data-tc-controls]"),
    ).toBeHidden();
    const tracePanel = page.locator(
      '#figure-trace-finding [role="tabpanel"]:not([hidden])',
    );
    await expect(tracePanel).toHaveCount(1);
    await expect(tracePanel.locator(".tc-node")).toHaveCount(5);
    await expect(tracePanel).toContainText("Finding A");
    await expect(tracePanel).toContainText("Question 2");
  });
});
