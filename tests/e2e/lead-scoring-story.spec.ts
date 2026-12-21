import { expect, type Page, test } from "@playwright/test";
import { TRANSCRIPT_NUMBER_TOKENS } from "../../src/components/CallTieringStory/data";
import { ORIGIN } from "../helpers/port";

const CALL = "/work/call-tiering";
const LEAD = "/work/lead-scoring";
const VIEWPORTS = [
  { name: "phone", width: 375, height: 812 },
  { name: "desktop", width: 1280, height: 800 },
] as const;
const SHIFTS = ["night", "day"] as const;
const SOURCE_NUMBER_TOKENS = new Set([
  "000",
  "0.6843",
  "0.7264",
  "0.8",
  "1.22",
  "1.4",
  "1.43",
  "4.5",
  "5",
  "18",
  "19.7",
  "45",
  "57",
  "98.6",
  "120",
  "176",
  "256",
  "300",
  "492",
  "628",
  "1",
  "2",
  "2.5",
  "3",
  "4",
  "6",
  "6.7",
  "7",
  "8",
  "8.2",
  "10",
  "12",
  "13",
  "14",
  "14.1",
  "14.8",
  "16",
  "30",
  "57.5",
  "85.9",
  "290",
  "600",
  "2025",
  "2026",
  ...TRANSCRIPT_NUMBER_TOKENS,
]);

const shiftState = (shift: (typeof SHIFTS)[number]) => ({
  cookies: [],
  origins: [
    { origin: ORIGIN, localStorage: [{ name: "korab-shift", value: shift }] },
  ],
});

async function expectRenderedCopy(page: Page, expectedKept?: number) {
  const rendered = await page.evaluate(() => {
    const selectors = [
      ".head-title",
      ".head-subtitle",
      ".fact-value",
      ".prose",
      ".outcome .metric-details",
    ];
    const roots = selectors.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)),
    );
    const copyParts = roots.map((root) => {
      const clone = root.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".next-row, .xf-meta, .cr-n").forEach((el) => {
        el.remove();
      });
      if (clone.matches(".metric-details")) {
        clone.querySelector(".sr-only")?.remove();
      }
      const numberCopy = clone.cloneNode(true) as HTMLElement;
      numberCopy
        .querySelectorAll(".cd-read-main, #figure-call-volume")
        .forEach((el) => {
          el.remove();
        });
      return {
        text: clone.textContent ?? "",
        numbers: numberCopy.textContent ?? "",
      };
    });
    return {
      text: copyParts.map((part) => part.text).join(" "),
      numbers: copyParts.map((part) => part.numbers).join(" "),
      dial: document.querySelector(".cd-read-main")?.textContent ?? null,
    };
  });
  expect(rendered.text).not.toMatch(/[—–]|\s-\s/);
  const numbers = rendered.numbers.match(/\d+(?:\.\d+)?/g) ?? [];
  expect(numbers.filter((number) => !SOURCE_NUMBER_TOKENS.has(number))).toEqual(
    [],
  );
  if (expectedKept !== undefined) {
    const cut = 10 - expectedKept;
    const expectedReadout =
      cut === 0
        ? "All 10 deciles remain in the call queue."
        : cut === 10
          ? "No calls go to any of the 10 deciles."
          : cut === 1
            ? "The bottom decile sits below the cutoff."
            : `Bottom ${cut} deciles sit below the cutoff.`;
    expect(rendered.dial).toBe(expectedReadout);
  }
}

for (const shift of SHIFTS) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${viewport.name}, ${shift} shift`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        storageState: shiftState(shift),
      });

      test("both case studies fit and label their illustrative figures", async ({
        page,
      }) => {
        for (const route of [CALL, LEAD]) {
          await page.goto(route);
          await expect(page.locator("html")).toHaveAttribute(
            "data-time",
            shift,
          );
          const overflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          );
          expect(overflow, route).toBeLessThanOrEqual(0);
          const illustrative = page.locator(".xf-chip");
          const expectedChips = route === CALL ? 5 : 1;
          await expect(illustrative).toHaveCount(expectedChips);
          await expect(illustrative).toHaveText(
            Array.from({ length: expectedChips }, () => "Illustrative"),
          );
          for (const metric of await page
            .locator(".outcome .metric-details")
            .all()) {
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
            expect(overlaps, `${route} metric label/value`).toBe(false);
            expect(value.x + value.width).toBeLessThanOrEqual(viewport.width);
          }
        }

        await page.goto(CALL);
        await expect(page.locator("h1.head-title")).toHaveText(
          "From Coverage to Intent-based Dialling",
        );
        await expect(page.locator(".statuschip")).toHaveCount(0);
        await page.goto(LEAD);
        await expect(page.locator("h1.head-title")).toHaveText(
          "Precision Dialling via Predictive Modelling",
        );
        await expect(page.locator(".statuschip")).toHaveCount(0);
      });
    });
  }
}

test("the matrix sorts a lead by both answers with keyboard controls", async ({
  page,
}) => {
  await page.goto(CALL);
  const figure = page.locator("#figure-tier-matrix");
  const result = figure.locator("[data-pm-say]");
  await expect(figure.locator(".pm-bucket-rate")).toHaveCount(3);
  await expect(result).toContainText(
    "Tier 1. Call first. Average conversion rate 6.7% (illustrative cell pairing).",
  );

  const timeframe = figure.getByRole("radio", { name: "As soon as possible" });
  await timeframe.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(
    figure.getByRole("radio", { name: "Not sure yet" }),
  ).toBeChecked();
  const intent = figure.getByRole("radio", { name: "Ready to enroll" });
  await intent.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(result).toContainText(
    "Not sure yet + Just browsing: Tier 3. Call last. Average conversion rate 0.8% (illustrative cell pairing).",
  );

  await expect(
    figure.getByRole("group", {
      name: "Reason for enquiring: how ready are you to enroll?",
    }),
  ).toBeVisible();

  const rowChoices = figure.locator('[data-pm-axis="row"] input');
  const columnChoices = figure.locator('[data-pm-axis="col"] input');
  for (let row = 0; row < 4; row += 1) {
    await figure.locator('[data-pm-axis="row"] input:checked').focus();
    await page.keyboard.press("ArrowDown");
    await expect(rowChoices.nth(row)).toBeChecked();
    for (let column = 0; column < 3; column += 1) {
      await figure.locator('[data-pm-axis="col"] input:checked').focus();
      await page.keyboard.press("ArrowDown");
      await expect(columnChoices.nth(column)).toBeChecked();
      await expectRenderedCopy(page);
    }
  }
});

test("the matrix links legend tiers and cell groups with one outer outline on hover and keyboard focus", async ({
  page,
}) => {
  await page.goto(CALL);
  const figure = page.locator("#figure-tier-matrix");
  const tier2Legend = figure.locator('.pm-bucket[data-pm-bucket="1"]');
  const tier2CellA = figure.locator('.pm-cell[data-r="1"][data-c="1"]');
  const tier2CellB = figure.locator('.pm-cell[data-r="1"][data-c="2"]');
  const tier3Cell = figure.locator('.pm-cell[data-r="2"][data-c="2"]');
  const tier3Legend = figure.locator('.pm-bucket[data-pm-bucket="2"]');

  // Hovering Tier 2 in the legend outlines only the outer edges of Tier 2 cells.
  await tier2Legend.hover();
  const shadowA = await tier2CellA.evaluate(
    (el) => getComputedStyle(el).boxShadow,
  );
  const shadowB = await tier2CellB.evaluate(
    (el) => getComputedStyle(el).boxShadow,
  );
  expect(shadowA).toMatch(/(?<!-)0px 2px 0px 0px inset/);
  expect(shadowA).toMatch(/(?<!-)2px 0px 0px 0px inset/);
  expect(shadowA).not.toContain("-2px 0px 0px 0px inset");
  expect(shadowB).toContain("0px -2px 0px 0px inset");
  expect(shadowB).toContain("-2px 0px 0px 0px inset");
  expect(shadowB).not.toMatch(/(?<!-)2px 0px 0px 0px inset/);

  // Hovering a Tier 3 cell outlines Tier 3 in the legend and the Tier 3 group.
  await tier3Cell.hover();
  const tier3Outline = await tier3Legend.evaluate(
    (el) => getComputedStyle(el).outlineColor,
  );
  expect(tier3Outline).not.toBe("rgba(0, 0, 0, 0)");
  const tier3CornerShadow = await figure
    .locator('.pm-cell[data-r="3"][data-c="2"]')
    .evaluate((el) => getComputedStyle(el).boxShadow);
  expect(tier3CornerShadow).toContain("0px -2px 0px 0px inset");
  expect(tier3CornerShadow).toContain("-2px 0px 0px 0px inset");

  // Keyboard focus works both ways: legend -> cell group and cell -> legend.
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await tier2Legend.focus();
  const focusedShadowA = await tier2CellA.evaluate(
    (el) => getComputedStyle(el).boxShadow,
  );
  expect(focusedShadowA).toMatch(/(?<!-)0px 2px 0px 0px inset/);
  expect(focusedShadowA).toMatch(/(?<!-)2px 0px 0px 0px inset/);

  await tier3Cell.focus();
  const focusedTier3Outline = await tier3Legend.evaluate(
    (el) => getComputedStyle(el).outlineColor,
  );
  expect(focusedTier3Outline).not.toBe("rgba(0, 0, 0, 0)");

  await page.keyboard.press("Tab");
  const tier1Corner = figure.locator('.pm-cell[data-r="0"][data-c="0"]');
  await tier1Corner.focus();
  await expect(tier1Corner).toBeFocused();
  const focusedCornerStyles = await tier1Corner.evaluate((el) => {
    const cell = getComputedStyle(el);
    const codeEl = el.querySelector(".pm-code");
    if (!codeEl) throw new Error("Expected .pm-code inside matrix cell");
    const code = getComputedStyle(codeEl);
    return {
      outlineStyle: cell.outlineStyle,
      boxShadow: cell.boxShadow,
      fontWeight: code.fontWeight,
      textDecorationLine: code.textDecorationLine,
    };
  });
  expect(focusedCornerStyles.outlineStyle).toBe("none");
  expect(focusedCornerStyles.boxShadow).toMatch(/(?<!-)0px 2px 0px 0px inset/);
  expect(focusedCornerStyles.boxShadow).toMatch(/(?<!-)2px 0px 0px 0px inset/);
  expect(focusedCornerStyles.boxShadow).not.toContain("0px -2px 0px 0px inset");
  expect(focusedCornerStyles.boxShadow).not.toContain("-2px 0px 0px 0px inset");
  expect(focusedCornerStyles.fontWeight).toBe("700");
  expect(focusedCornerStyles.textDecorationLine).toContain("underline");

  // Hovering another tier replaces a keyboard-focused tier so only one group is outlined.
  await tier2CellA.hover();
  expect(
    await tier1Corner.evaluate((el) => getComputedStyle(el).boxShadow),
  ).toBe("none");
  expect(
    await tier2CellA.evaluate((el) => getComputedStyle(el).boxShadow),
  ).toMatch(/(?<!-)0px 2px 0px 0px inset/);

  // Tabbing away from the matrix clears all outlines.
  await page.mouse.move(0, 0);
  await figure.locator('.pm-bucket[data-pm-bucket="2"]').focus();
  await page.keyboard.press("Tab");
  for (const cell of await figure.locator(".pm-cell").all()) {
    expect(await cell.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(
      "none",
    );
  }
  for (const bucket of await figure.locator(".pm-bucket").all()) {
    expect(
      await bucket.evaluate((el) => getComputedStyle(el).outlineColor),
    ).toBe("rgba(0, 0, 0, 0)");
  }
});

test("the matrix is hover-only: clicking a cell leaves nothing stuck on hover or move-away", async ({
  page,
}) => {
  await page.goto(CALL);
  const figure = page.locator("#figure-tier-matrix");
  const tierCells = [
    figure.locator('.pm-cell[data-r="0"][data-c="0"]'),
    figure.locator('.pm-cell[data-r="1"][data-c="1"]'),
    figure.locator('.pm-cell[data-r="2"][data-c="2"]'),
  ];

  const readMatrixOutlines = () =>
    figure.evaluate((root) => {
      const cells = Array.from(root.querySelectorAll<HTMLElement>(".pm-cell"));
      const buckets = Array.from(
        root.querySelectorAll<HTMLElement>(".pm-bucket"),
      );
      return {
        outlinedCellBuckets: [
          ...new Set(
            cells
              .filter((c) => getComputedStyle(c).boxShadow !== "none")
              .map((c) => c.dataset.bucket),
          ),
        ],
        outlinedLegendBuckets: buckets
          .filter(
            (b) => getComputedStyle(b).outlineColor !== "rgba(0, 0, 0, 0)",
          )
          .map((b) => b.dataset.pmBucket),
        outlinedSwatches: buckets
          .filter((b) => {
            const s = b.querySelector<HTMLElement>(".pm-swatch");
            return s ? getComputedStyle(s).boxShadow !== "none" : false;
          })
          .map((b) => b.dataset.pmBucket),
      };
    });

  for (const [clickedTier, hoveredTier] of [
    [0, 1],
    [1, 2],
    [2, 1],
  ]) {
    await tierCells[clickedTier].click();
    await tierCells[hoveredTier].hover();
    expect(await readMatrixOutlines()).toEqual({
      outlinedCellBuckets: [`${hoveredTier}`],
      outlinedLegendBuckets: [`${hoveredTier}`],
      outlinedSwatches: [],
    });
  }

  for (const tierCell of tierCells) {
    await tierCell.click();
    await page.mouse.move(0, 0);
    expect(await readMatrixOutlines()).toEqual({
      outlinedCellBuckets: [],
      outlinedLegendBuckets: [],
      outlinedSwatches: [],
    });
  }
});

test("rendered flagship copy keeps supported numbers and clean punctuation", async ({
  page,
}) => {
  for (const route of [CALL, LEAD]) {
    await page.goto(route);
    await expectRenderedCopy(page);
  }

  await page.goto(CALL);
  await expect(page.locator(".head-title")).toHaveText(
    "From Coverage to Intent-based Dialling",
  );
  await expect(page.locator(".head-subtitle")).toHaveText(
    "When lead volume outgrew what the team could call, I used the answers leads were already giving us to rank them by intent. That ranking showed the team where to focus first, and where it could stop calling without losing applications.",
  );
  const callCopy = page.locator(".prose");
  for (const fact of [
    "Keypath's calling operation was built for coverage",
    "Between 2017 and 2019, while I was a Marketing Manager leading one of the largest partnerships",
    "a backlog of leads began to form.",
    "lead prioritisation and staggered call strategy",
    "I used SQL to pull 3 years of lead data",
    "sorted leads by tier, age and call attempt count",
    "The second challenge was getting leadership to prioritise the work in the IT team's backlog.",
    "staggering the total number of call attempts made to each lead based on its tier, with Tier 1 leads receiving the maximum (6), and dropping calls for Tier 2 (4) and Tier 3 (2).",
    "Testing was completed on a single university partner, before eventually being scaled across all teams.",
    "From 2021, in my role as CX Manager, I built a daily call efficiency dashboard for the outbound sales teams.",
    "The gap was initially anecdotal feedback, and the dashboard helped prove out that it was real.",
    "My analysis showed it took 290 call attempts to produce a single Tier 3 application.",
    "Our tiering approach was effective, in part, because it was simple.",
    "That is where my work on lead scoring began, with a score for each lead that leveraged machine learning across multiple data points.",
  ]) {
    await expect(callCopy).toContainText(fact);
  }
  const dashboard = page.locator("#figure-efficiency-dashboard");
  await expect(dashboard.locator(".xf-chip")).toHaveText("Illustrative");
  await expect(dashboard.locator(".db-row")).toHaveCount(3);
  await expect(dashboard.locator(".db-bar")).toHaveCount(6);
  for (const bar of await dashboard.locator(".db-bar").all()) {
    await expect(bar).toHaveText("");
  }
  await expect(dashboard.locator(".db-rows")).toMatchAriaSnapshot(`
    - list:
      - listitem: Tier 1 Capacity used Reached within goal time
      - listitem: Tier 2 Capacity used Reached within goal time
      - listitem: Tier 3 Capacity used Reached within goal time
  `);
  await expect(page.locator(".story-closing article strong")).toHaveCount(0);
  await expect(
    page.locator(".story-closing #figure-call-effort .xf-meta .t-label"),
  ).toHaveText("figure 03 · call effort");
  await expect(page.locator("#figure-tier-matrix .xf-chip")).toHaveText(
    "Illustrative",
  );
  await expect(page.locator("#figure-tier-matrix .xf-foot")).toContainText(
    "tier averages (6.7%, 2.5%, 0.8%)",
  );
  await expect(
    page.locator("#figure-tier-matrix .pm-result .t-label"),
  ).toHaveText("intent tiers");
  const sortOrder = page.locator("#figure-sort-order");
  await expect(sortOrder.locator(".xf-chip")).toHaveText("Illustrative");
  await expect(sortOrder.locator(".si-key-row")).toHaveCount(3);
  await expect(sortOrder).toContainText("newest enquiry first");
  await expect(sortOrder).toContainText("fewest prior call attempts first");
  await expect(sortOrder.locator(".si-table tbody tr")).toHaveCount(6);
  for (const metric of await page.locator(".outcome .metric-details").all()) {
    await metric.locator("summary").click();
    await expect(metric.locator(".metric-provenance")).toBeVisible();
    await expect(metric.locator(".metric-provenance")).not.toContainText("—");
  }
  await page.goto(LEAD);
  await expect(page.locator(".head-subtitle")).toHaveText(
    "Predictive lead scoring can help sales teams focus their calls where they are most useful, rather than spending time on leads unlikely to convert.",
  );
  const leadCopy = page.locator(".prose");
  await expect(leadCopy).toContainText("requirements from six people");
  await expect(leadCopy).toContainText("Senior leaders backed a design");
  await expect(leadCopy).toContainText("628,176 distinct leads");
  await expect(leadCopy).toContainText(
    "Analysis of the lowest tier showed 290 call attempts per application.",
  );
  await expect(leadCopy).toContainText(
    "I handed IT the brief, design, SQL reference, dataset and the data scientist's deck.",
  );
  await expect(leadCopy).toContainText(
    "The higher estimate came from the version before I fixed the leakage.",
  );
  await expect(
    page.getByRole("link", { name: "Call Tiering" }).first(),
  ).toHaveAttribute("href", CALL);
  for (const metric of await page.locator(".outcome .metric-details").all()) {
    await metric.locator("summary").click();
    await expect(metric.locator(".metric-provenance")).toBeVisible();
    await expect(metric.locator(".metric-provenance")).not.toContainText("—");
  }
});

test("the headline stacked chart shows measured before and after shares across all three tiers", async ({
  page,
}) => {
  await page.goto(CALL);
  const headline = page.locator("#figure-headline-effort");
  await expect(headline.locator(".xf-chip")).toHaveCount(0);
  await expect(headline.locator(".sk-bar-row")).toHaveCount(2);
  await expect(headline.locator(".sk-table tbody tr")).toHaveCount(3);
  for (const label of [
    "57.5%",
    "14.8%",
    "about 30%",
    "85.9%",
    "14.1%",
    "less than 1%",
    "Weekly call attempts by tier, before (13 Aug to 12 Nov 2025) and after the 13 November 2025 change.",
  ]) {
    await expect(headline).toContainText(label);
  }
});

test("the illustrative call-volume chart toggles all three strategies and totals", async ({
  page,
}) => {
  await page.goto(CALL);
  const figure = page.locator("#figure-call-volume");
  await expect(figure.locator(".xf-meta .t-label")).toHaveCount(0);
  await expect(figure.locator(".xf-chip")).toHaveText("Illustrative");
  await expect(figure.locator(".xf-title")).toHaveText(
    "Total call attempts for 1,000 new leads under each call strategy.",
  );
  await expect(figure.locator(".xf-foot")).toContainText(
    "The lead mix (55% Tier 1, 15% Tier 2, 30% Tier 3) is assumed for illustration and is not a measured figure.",
  );

  const flat = figure.getByRole("radio", { name: "6 calls for every tier" });
  const staggered = figure.getByRole("radio", {
    name: "Staggered by tier (6, 4, 2)",
  });
  const reduced = figure.getByRole("radio", {
    name: "Reduced further (4, 2, 1)",
  });
  const total = figure.locator(".cv-num:visible");
  const delta = figure.locator(".cv-delta:visible");

  await expect(flat).toBeChecked();
  await expect(total).toHaveText("6,000");
  await expect(delta).toHaveCount(0);
  await expect(figure.locator(".cv-table tbody tr").nth(0)).toContainText(
    "3,300",
  );
  await expect(figure.locator(".cv-table tbody tr").nth(1)).toContainText(
    "900",
  );
  await expect(figure.locator(".cv-table tbody tr").nth(2)).toContainText(
    "1,800",
  );

  await flat.focus();
  await page.keyboard.press("ArrowRight");
  await expect(staggered).toBeChecked();
  await expect(total).toHaveText("4,500");
  await expect(delta).toHaveText("1,500 fewer (25% less)");
  await expect(
    figure
      .locator(".cv-table tbody tr")
      .nth(1)
      .locator("td:last-child span:visible"),
  ).toHaveText("600");
  await expect(
    figure
      .locator(".cv-table tbody tr")
      .nth(2)
      .locator("td:last-child span:visible"),
  ).toHaveText("600");

  await reduced.check();
  await expect(reduced).toBeChecked();
  await expect(total).toHaveText("2,800");
  await expect(delta).toHaveText("3,200 fewer (53% less)");
  await expect(
    figure
      .locator(".cv-table tbody tr")
      .nth(0)
      .locator("td:last-child span:visible"),
  ).toHaveText("2,200");
  await expect(
    figure
      .locator(".cv-table tbody tr")
      .nth(1)
      .locator("td:last-child span:visible"),
  ).toHaveText("300");
  await expect(
    figure
      .locator(".cv-table tbody tr")
      .nth(2)
      .locator("td:last-child span:visible"),
  ).toHaveText("300");
});

test("the effort switch keeps the rounded result and conversion context", async ({
  page,
}) => {
  await page.goto(CALL);
  const figure = page.locator("#figure-call-effort");
  const share = figure.locator(
    ".ss-legend-row[data-focus] .ss-legend-value span:visible",
  );
  await expect(share).toHaveText("about 30%");
  await expectRenderedCopy(page);
  await figure.getByRole("radio", { name: /After/ }).check();
  await expectRenderedCopy(page);
  await expect(share).toHaveText("less than 1%");
  await expect(figure.locator(".ss-verdict:visible")).toContainText(
    "conversion held",
  );
  await expect(figure.locator(".rp")).toContainText("6.7%");
  await expect(figure.locator(".rp")).toContainText("2.5%");
  await expect(figure.locator(".rp")).toContainText("0.8%");
});

test("under reduced motion, scrolling Figure 03 past mid-viewport does not auto-flip", async ({
  page,
}) => {
  await page.goto(CALL);
  const figure = page.locator("#figure-call-effort");
  const share = figure.locator(
    ".ss-legend-row[data-focus] .ss-legend-value span:visible",
  );
  await figure.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 260));
  await page.waitForTimeout(150);
  await expect(share).toHaveText("about 30%");
});

test.describe("with motion allowed", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("hovering a new tier replaces the previous group outline immediately", async ({
    page,
  }) => {
    await page.goto(CALL);
    const figure = page.locator("#figure-tier-matrix");
    const tier2Cell = figure.locator('.pm-cell[data-r="1"][data-c="1"]');
    const tier3Cell = figure.locator('.pm-cell[data-r="2"][data-c="2"]');
    const tier3Cells = figure.locator('.pm-cell[data-bucket="2"]');
    const tier2Cells = figure.locator('.pm-cell[data-bucket="1"]');
    const tier3Legend = figure.locator('.pm-bucket[data-pm-bucket="2"]');
    const tier2Legend = figure.locator('.pm-bucket[data-pm-bucket="1"]');

    await tier3Cell.hover();
    await tier2Cell.hover();

    for (const cell of await tier3Cells.all()) {
      expect(await cell.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(
        "none",
      );
    }
    expect(
      await tier3Legend.evaluate((el) => getComputedStyle(el).outlineColor),
    ).toBe("rgba(0, 0, 0, 0)");
    for (const cell of await tier2Cells.all()) {
      expect(
        await cell.evaluate((el) => getComputedStyle(el).boxShadow),
      ).not.toBe("none");
    }
    expect(
      await tier2Legend.evaluate((el) => getComputedStyle(el).outlineColor),
    ).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("scrolling Figure 03 past mid-viewport flips once to After and manual click locks the choice", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(CALL);
    const figure = page.locator("#figure-call-effort");
    const beforeRadio = figure.getByRole("radio", { name: /Before/ });
    const afterRadio = figure.getByRole("radio", { name: /After/ });
    const share = figure.locator(
      ".ss-legend-row[data-focus] .ss-legend-value span:visible",
    );

    await expect(beforeRadio).toBeChecked();
    await expect(share).toHaveText("about 30%");

    const box = await figure.boundingBox();
    expect(box).not.toBeNull();
    await page.evaluate((top) => window.scrollTo(0, top - 399), box?.y ?? 0);

    await expect(afterRadio).toBeChecked();
    await expect(share).toHaveText("less than 1%");

    // Manual click switches back to Before and stays locked on further scrolling.
    await beforeRadio.check();
    await expect(beforeRadio).toBeChecked();
    await expect(share).toHaveText("about 30%");

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);
    await page.evaluate((top) => window.scrollTo(0, top - 399), box?.y ?? 0);
    await page.waitForTimeout(150);
    await expect(beforeRadio).toBeChecked();
    await expect(share).toHaveText("about 30%");
  });

  test("a manual choice before crossing mid-viewport prevents the scroll flip", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(CALL);
    const figure = page.locator("#figure-call-effort");
    const beforeRadio = figure.getByRole("radio", { name: /Before/ });
    const afterRadio = figure.getByRole("radio", { name: /After/ });

    // Interact with Before before scrolling the figure across mid-viewport.
    await beforeRadio.dispatchEvent("pointerdown");
    const box = await figure.boundingBox();
    expect(box).not.toBeNull();
    await page.evaluate((top) => window.scrollTo(0, top - 399), box?.y ?? 0);
    await page.waitForTimeout(150);

    await expect(beforeRadio).toBeChecked();
    await expect(afterRadio).not.toBeChecked();
  });

  test("resizing refreshes the figure midpoint boundary", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(CALL);
    const figure = page.locator("#figure-call-effort");
    const beforeRadio = figure.getByRole("radio", { name: /Before/ });
    const afterRadio = figure.getByRole("radio", { name: /After/ });
    const box = await figure.boundingBox();
    expect(box).not.toBeNull();

    await page.evaluate((top) => window.scrollTo(0, top - 450), box?.y ?? 0);
    await expect(beforeRadio).toBeChecked();

    await page.setViewportSize({ width: 1280, height: 1000 });
    await expect(afterRadio).toBeChecked();
  });
});

test("the decile cutoff explores a method without implying a result", async ({
  page,
}) => {
  await page.goto(LEAD);
  const figure = page.locator("#figure-cutoff");
  const slider = figure.getByRole("slider");
  const readout = figure.locator(".cd-read");
  await expect(readout).toContainText(
    "All 10 deciles remain in the call queue.",
  );
  await expect(readout).toContainText(
    "All ten deciles stay in the call queue at this setting.",
  );
  await expectRenderedCopy(page, 10);

  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await expectRenderedCopy(page, 9);
  await expect(readout).toContainText(
    "The bottom decile sits below the cutoff.",
  );
  await expect(readout).toContainText(
    "This example shows where the call queue would end at the selected cutoff.",
  );
  await expect(figure.locator(".cd-bar[data-cut]")).toHaveCount(1);

  for (let step = 0; step < 9; step += 1) {
    await page.keyboard.press("ArrowLeft");
    await expectRenderedCopy(page, 8 - step);
  }
  await expect(readout).toContainText("No calls go to any of the 10 deciles.");
  await expect(readout).toContainText(
    "At this setting, every decile sits outside the call queue.",
  );
});

test("the two case studies link in both directions and the work listing includes both", async ({
  page,
}) => {
  await page.goto(CALL);
  await page.getByRole("link", { name: "lead scoring began" }).click();
  await expect(page).toHaveURL(LEAD);
  await page.getByRole("link", { name: "Call Tiering" }).first().click();
  await expect(page).toHaveURL(CALL);

  await page.goto("/work");
  await expect(
    page.locator('.ledger a[href="/work/call-tiering"]'),
  ).toBeVisible();
  await expect(
    page.locator('.ledger a[href="/work/call-tiering"]'),
  ).toHaveCount(1);
  await expect(
    page.locator('.ledger a[href="/work/lead-scoring"]'),
  ).toBeVisible();
});

test("keyboard controls meet the touch target size", async ({ page }) => {
  for (const [route, selectors] of [
    [
      CALL,
      [
        "#figure-tier-matrix .pm-opt",
        "#figure-call-volume .cv-option",
        "#figure-call-effort .ss-state",
      ],
    ],
    [LEAD, ["#figure-cutoff .cd-control input"]],
  ] as const) {
    await page.goto(route);
    for (const selector of selectors) {
      for (const target of await page.locator(selector).all()) {
        const box = await target.boundingBox();
        expect(box?.height, `${route} ${selector}`).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });

  test("the static figures still carry the point on both pages", async ({
    page,
  }) => {
    await page.goto(CALL);
    const matrix = page.locator("#figure-tier-matrix");
    await expect(matrix.locator("table .pm-cell")).toHaveCount(12);
    await expect(matrix.getByRole("rowheader")).toHaveCount(4);
    await expect(matrix.locator("[data-pm-controls]")).toBeHidden();
    await expect(matrix.locator(".pm-legend")).toContainText("Call first");
    await expect(matrix.locator(".pm-bucket-rate")).toHaveText([
      "Average conversion rate 6.7%",
      "Average conversion rate 2.5%",
      "Average conversion rate 0.8%",
    ]);
    await expect(matrix.locator("table .pm-cell").first()).toContainText(
      "average conversion rate 6.7% (illustrative cell pairing)",
    );

    const headline = page.locator("#figure-headline-effort");
    await expect(headline.locator(".sk-table tbody tr")).toHaveCount(3);
    await expect(headline).toContainText("85.9%");

    const sortOrder = page.locator("#figure-sort-order");
    await expect(sortOrder.locator(".si-key-row")).toHaveCount(3);
    await expect(sortOrder.locator(".si-table tbody tr")).toHaveCount(6);

    const volume = page.locator("#figure-call-volume");
    await expect(volume.locator(".cv-num:visible")).toHaveText("6,000");
    await expect(volume.locator(".cv-table tbody tr")).toHaveCount(3);
    await volume
      .getByRole("radio", { name: "Staggered by tier (6, 4, 2)" })
      .check();
    await expect(volume.locator(".cv-num:visible")).toHaveText("4,500");

    const dashboard = page.locator("#figure-efficiency-dashboard");
    await expect(dashboard.locator(".xf-chip")).toHaveText("Illustrative");
    await expect(dashboard.locator(".db-row")).toHaveCount(3);

    const effort = page.locator("#figure-call-effort");
    await effort.getByRole("radio", { name: /After/ }).check();
    await expect(
      effort.locator(
        ".ss-legend-row[data-focus] .ss-legend-value span:visible",
      ),
    ).toHaveText("less than 1%");

    await page.goto(LEAD);
    const cutoff = page.locator("#figure-cutoff");
    await expect(cutoff.locator(".cd-read")).toContainText(
      "All 10 deciles remain in the call queue.",
    );
    await expect(cutoff.getByRole("slider")).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: "Conclusion and next step",
      }),
    ).toBeVisible();
  });
});
