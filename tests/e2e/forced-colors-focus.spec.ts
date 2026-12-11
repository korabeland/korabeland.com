import { type ElementHandle, expect, type Page, test } from "@playwright/test";

// Forced-colors (Windows High Contrast) strips box-shadow, which is the site's
// only focus indicator (src/styles/global.css). Every keyboard stop inside the
// case-study figures must therefore show a real outline in that mode. A
// normal-mode computed box-shadow proves nothing here.

const ROUTES = [
  "/work/call-tiering",
  "/work/lead-scoring",
  "/work/ai-chatbot",
] as const;

test.use({
  contextOptions: { forcedColors: "active", reducedMotion: "reduce" },
});

interface Stop {
  tag: string;
  label: string;
  visible: boolean;
}

// A stop shows focus when the focused element, or its visible radio card,
// carries a non-zero outline.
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
    const wrapper = isRadio ? el?.closest("label") : null;
    return {
      tag: el?.tagName ?? "",
      label:
        `${isRadio ? (el as HTMLInputElement).name : ""} ${wrapper?.textContent || el?.getAttribute("aria-label") || el?.textContent || el?.id || ""}`
          .trim()
          .slice(0, 40),
      visible: isRadio ? hasOutline(wrapper ?? null) : hasOutline(el),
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
