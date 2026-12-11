import { expect, type Page, test } from "@playwright/test";

// Forced-colors (Windows High Contrast) strips box-shadow, which is the site's
// only focus indicator (src/styles/global.css). Every keyboard stop inside the
// case-study figures must therefore show a real outline in that mode. A
// normal-mode computed box-shadow proves nothing here.

const ROUTES = ["/work/call-tiering", "/work/lead-scoring"] as const;

test.use({
  contextOptions: { forcedColors: "active", reducedMotion: "reduce" },
});

interface Stop {
  tag: string;
  label: string;
  visible: boolean;
}

// A stop shows focus when the focused element, or the visible card that
// wraps a transparent native input, carries a non-zero outline.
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
    const wrapper = el?.closest("label");
    return {
      tag: el?.tagName ?? "",
      label: (el?.getAttribute("aria-label") || el?.textContent || el?.id || "")
        .trim()
        .slice(0, 40),
      visible: hasOutline(el) || hasOutline(wrapper ?? null),
    };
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
      if (inFigure) figureStops.push(await readFocusIndicator(page));
    }

    expect(figureStops.length).toBeGreaterThan(0);
    expect(figureStops.filter((s) => !s.visible)).toEqual([]);
  });
}
