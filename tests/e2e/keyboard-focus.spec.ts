import { expect, type Page, test } from "@playwright/test";

// WCAG 2.4.11 (Focus Not Obscured) — the sticky .chrome header must never
// cover the focused element after using "skip to content" or while tabbing
// forward (Tab) and backward (Shift+Tab) through main content at phone and
// desktop widths.

const ROUTES = [
  "/notes/pascals-nebula",
  "/notes/cognitive-debt",
  "/work/call-tiering",
  "/lab/relocation-playbook",
] as const;

const VIEWPORTS = [
  { width: 390, height: 812 },
  { width: 1280, height: 800 },
] as const;

interface FocusBounds {
  inMain: boolean;
  tag: string;
  label: string;
  headerBottom: number;
  top: number;
  bottom: number;
  height: number;
}

async function readActiveFocusBounds(page: Page): Promise<FocusBounds> {
  return page.evaluate(() => {
    const header = document.querySelector("header.chrome");
    const main = document.querySelector("main#main");
    const active = document.activeElement as HTMLElement | null;
    const headerRect = header?.getBoundingClientRect();
    const activeRect = active?.getBoundingClientRect();
    return {
      inMain: Boolean(active && main?.contains(active)),
      tag: active?.tagName ?? "",
      label: (
        active?.textContent ||
        active?.getAttribute("aria-label") ||
        active?.id ||
        ""
      )
        .trim()
        .slice(0, 48),
      headerBottom: headerRect ? headerRect.bottom : 0,
      top: activeRect ? activeRect.top : 0,
      bottom: activeRect ? activeRect.bottom : 0,
      height: activeRect ? activeRect.height : 0,
    };
  });
}

for (const viewport of VIEWPORTS) {
  for (const route of ROUTES) {
    test(`sticky header does not obscure focus on ${route} at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(route);
      await page.locator("main#main").waitFor({ state: "visible" });

      // 1. Skip-link sequence: Tab -> Enter on "skip to content" -> Tab.
      await page.keyboard.press("Tab");
      await expect(page.locator("a.skip-link")).toBeFocused();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");

      const afterSkip = await readActiveFocusBounds(page);
      expect(afterSkip.inMain, "first Tab after skip enters <main>").toBe(true);
      expect(
        afterSkip.top,
        `skip-link target "${afterSkip.label}" top (${afterSkip.top}) must sit below header bottom (${afterSkip.headerBottom})`,
      ).toBeGreaterThanOrEqual(afterSkip.headerBottom);

      // 2. Forward Tab through <main> controls.
      let forwardMainStops = 1;
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press("Tab");
        const bounds = await readActiveFocusBounds(page);
        if (!bounds.inMain) break;
        forwardMainStops++;
        if (bounds.height > 0) {
          expect(
            bounds.top,
            `forward Tab "${bounds.label}" (${bounds.tag}) obscured by sticky header`,
          ).toBeGreaterThanOrEqual(bounds.headerBottom);
        }
      }
      expect(forwardMainStops).toBeGreaterThanOrEqual(1);

      // 3. Backward Shift+Tab from the footer back up through <main>.
      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        const footerLink = document.querySelector<HTMLElement>("footer a");
        footerLink?.focus({ preventScroll: true });
      });

      let backwardMainStops = 0;
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press("Shift+Tab");
        const bounds = await readActiveFocusBounds(page);
        if (!bounds.inMain) {
          if (backwardMainStops > 0) break;
          continue;
        }
        backwardMainStops++;
        if (bounds.height > 0) {
          expect(
            bounds.top,
            `backward Shift+Tab "${bounds.label}" (${bounds.tag}) obscured by sticky header`,
          ).toBeGreaterThanOrEqual(bounds.headerBottom);
        }
      }
      expect(backwardMainStops).toBeGreaterThanOrEqual(1);
    });
  }
}

test("Shift+Tab scrolls a focusable link out from behind the sticky header at 390px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 812 });
  await page.goto("/notes/cognitive-debt");
  await page.locator("main#main").waitFor({ state: "visible" });

  // Scroll the first in-article link so it sits behind the sticky header while
  // the next link sits visibly below the header, then Shift+Tab upward.
  const positioned = await page.evaluate(() => {
    const header = document.querySelector("header.chrome");
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("main#main .post-body a"),
    );
    if (!header || links.length < 2) return false;
    const headerBottom = header.getBoundingClientRect().bottom;
    const first = links[0];
    const second = links[1];
    const firstDocTop = first.getBoundingClientRect().top + window.scrollY;
    // Place first link halfway behind the sticky header.
    window.scrollTo(0, Math.max(0, firstDocTop - headerBottom / 2));
    second.focus({ preventScroll: true });
    return first.getBoundingClientRect().top < headerBottom;
  });
  expect(positioned).toBe(true);

  await page.keyboard.press("Shift+Tab");
  const after = await readActiveFocusBounds(page);
  expect(after.inMain).toBe(true);
  expect(
    after.top,
    `Shift+Tab target "${after.label}" must clear sticky header`,
  ).toBeGreaterThanOrEqual(after.headerBottom);
});
