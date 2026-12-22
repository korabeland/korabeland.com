import { type ElementHandle, expect, type Page, test } from "@playwright/test";
import {
  postRoutesSync,
  projectRoutesSync,
  staticRoutes,
} from "../lib/collection-routes";

// Forced-colors (Windows High Contrast) strips box-shadow, which is the site's
// normal focus indicator (src/styles/global.css). Every keyboard stop must
// therefore show a real outline in that mode. A normal-mode computed
// box-shadow proves nothing here.

const ROUTES = [
  "/work/call-tiering",
  "/work/lead-scoring",
  "/work/ai-chatbot",
] as const;

const ALL_ROUTES = [
  ...staticRoutes,
  ...projectRoutesSync().map((entry) => entry.path),
  ...postRoutesSync().map((entry) => entry.path),
  "/lab/agent-fleet-day",
  "/lab/escalation-break-even",
  "/for/demo",
  "/no-such-page",
  // Controls that no public page shows yet.
  "/dev/will-it-fit-preview",
];

test.use({
  contextOptions: { forcedColors: "active", reducedMotion: "reduce" },
});

interface Stop {
  tag: string;
  label: string;
  visible: boolean;
}

// A stop shows focus when the focused element carries a non-zero outline, or,
// for a transparent radio, when its visible card does.
async function readFocusIndicator(page: Page): Promise<Stop> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const hasOutline = (node: Element | null) => {
      if (!node) return false;
      const cs = getComputedStyle(node);
      return (
        cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0
      );
    };
    const isRadio = el?.matches('input[type="radio"]') ?? false;
    const wrapper =
      el && isRadio && getComputedStyle(el).opacity === "0"
        ? el.closest("label")
        : null;
    return {
      tag: el?.tagName ?? "",
      label:
        `${isRadio ? (el as HTMLInputElement).name : ""} ${wrapper?.textContent || el?.getAttribute("aria-label") || el?.textContent || el?.id || ""}`
          .trim()
          .slice(0, 40),
      visible: hasOutline(wrapper ?? el),
    };
  });
}

async function hasOutline(node: ElementHandle<Element>): Promise<boolean> {
  return node.evaluate((element) => {
    const style = getComputedStyle(element);
    return (
      style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0
    );
  });
}

// Source: the escalation calculator's back link, like most links and controls
// outside the figures, lost its focus ring in forced colors.
for (const route of ALL_ROUTES) {
  test(`every keyboard stop shows a focus outline in forced colors on ${route}`, async ({
    page,
  }) => {
    await page.goto(route);
    const lastFooterLink = page.locator(".site-footer a").last();
    const stops: Stop[] = [];
    let reachedEnd = false;
    for (let i = 0; i < 200 && !reachedEnd; i++) {
      await page.keyboard.press("Tab");
      // Inside a player's built-in buttons the video stays the active element
      // without matching :focus. The browser draws their focus mark, out of
      // reach of page styles.
      const inPlayerButtons = await page.evaluate(
        () => document.activeElement?.matches("video:not(:focus)") ?? false,
      );
      if (!inPlayerButtons) stops.push(await readFocusIndicator(page));
      reachedEnd = await lastFooterLink.evaluate(
        (link) => link === document.activeElement,
      );
    }
    expect(reachedEnd, "Tab walks the whole page").toBe(true);
    expect(stops.filter((stop) => !stop.visible)).toEqual([]);
  });
}

// Source: the scrolling tab row clipped the first tab's outline to one edge.
test("the finding tabs have room for their whole focus outline", async ({
  page,
}) => {
  await page.goto("/work/cx-strategy");
  const firstTab = page.locator(".tc-tab").first();
  await firstTab.focus();
  const room = await firstTab.evaluate((tab) => {
    const row = tab.closest(".tc-tablist");
    if (!row) throw new Error("Tab row was not found");
    const style = getComputedStyle(tab);
    const reach =
      Number.parseFloat(style.outlineWidth) +
      Number.parseFloat(style.outlineOffset);
    const outer = row.getBoundingClientRect();
    const inner = tab.getBoundingClientRect();
    return {
      reach,
      top: inner.top - outer.top,
      left: inner.left - outer.left,
      bottom: outer.bottom - inner.bottom,
    };
  });
  expect(room.reach).toBeGreaterThan(0);
  expect(room.top).toBeGreaterThanOrEqual(room.reach);
  expect(room.left).toBeGreaterThanOrEqual(room.reach);
  expect(room.bottom).toBeGreaterThanOrEqual(room.reach);
});

for (const route of ROUTES) {
  test(`figure controls show a focus outline in forced colors on ${route}`, async ({
    page,
  }) => {
    await page.goto(route);
    expect(
      await page.evaluate(() => matchMedia("(forced-colors: active)").matches),
    ).toBe(true);

    const figureStops: Stop[] = [];
    // Header and nav stops come first, so count every stop on the page.
    const total = await page
      .locator(
        "a[href], button, input, summary, [tabindex]:not([tabindex='-1'])",
      )
      .count();
    for (let i = 0; i < total + 5; i++) {
      await page.keyboard.press("Tab");
      const inFigure = await page.evaluate(() =>
        Boolean(document.activeElement?.closest("figure")),
      );
      if (inFigure) {
        const stop = await readFocusIndicator(page);
        figureStops.push(stop);
        const legendOffsets = await page.evaluate(() => {
          const focused = document.activeElement;
          if (!focused?.matches(".pm-bucket")) return null;
          const parent = focused.parentElement;
          if (!parent) throw new Error("Matrix legend row has no parent");
          const rows = [...parent.querySelectorAll(".pm-bucket")];
          return {
            focused: getComputedStyle(focused).outlineOffset,
            siblings: rows
              .filter((row) => row !== focused)
              .map((row) => getComputedStyle(row).outlineOffset),
          };
        });
        if (legendOffsets) {
          expect(
            legendOffsets.siblings.every(
              (offset) => offset !== legendOffsets.focused,
            ),
          ).toBe(true);
        }
        const isFigureRadio = await page.evaluate(() =>
          Boolean(
            document.activeElement?.matches('input[type="radio"]') &&
              document.activeElement.closest("figure"),
          ),
        );
        if (isFigureRadio) {
          const previousCard = await page
            .locator('input[type="radio"]:focus-visible')
            .locator("xpath=..")
            .elementHandle();
          expect(previousCard).not.toBeNull();
          if (!previousCard)
            throw new Error("Focused radio card was not found");
          await page.keyboard.press("ArrowRight");
          const nextStop = await readFocusIndicator(page);
          expect(nextStop.label).not.toBe(stop.label);
          expect(nextStop.visible).toBe(true);
          expect(await hasOutline(previousCard)).toBe(false);
          figureStops.push(nextStop);
          const selectedCard = await page
            .locator('input[type="radio"]:focus-visible')
            .locator("xpath=..")
            .elementHandle();
          expect(selectedCard).not.toBeNull();
          if (!selectedCard)
            throw new Error("Selected radio card was not found");
          await page.keyboard.press("Tab");
          expect(await hasOutline(selectedCard)).toBe(false);
          await page.keyboard.press("Shift+Tab");
        }
      }
    }

    expect(figureStops.length).toBeGreaterThan(0);
    expect(figureStops.filter((s) => !s.visible)).toEqual([]);
    if (route === "/work/ai-chatbot") {
      expect(
        figureStops.some((s) => s.label.startsWith("channel-stage ")),
      ).toBe(true);
      expect(figureStops.some((s) => s.label.startsWith("route-stage "))).toBe(
        true,
      );
    }
  });
}

test("SMS pilot chapter links show focus outlines in forced colors", async ({
  page,
}) => {
  await page.goto("/work/ai-sms-pilot");
  expect(
    await page.evaluate(() => matchMedia("(forced-colors: active)").matches),
  ).toBe(true);

  const linkStops: Stop[] = [];
  const total = await page
    .locator("a[href], button, input, summary, [tabindex]:not([tabindex='-1'])")
    .count();
  for (let i = 0; i < total + 5; i++) {
    await page.keyboard.press("Tab");
    if (
      await page.evaluate(() =>
        Boolean(document.activeElement?.matches(".figure-rail a")),
      )
    ) {
      linkStops.push(await readFocusIndicator(page));
    }
  }

  expect(
    linkStops.find((s) => s.label === "80/20 random holdout")?.visible,
  ).toBe(true);
  expect(
    linkStops.find((s) => s.label === "4 contract protections")?.visible,
  ).toBe(true);
});
