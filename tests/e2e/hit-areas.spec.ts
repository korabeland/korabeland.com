import { expect, test } from "@playwright/test";

// Expanded hit areas must not steal taps from adjacent controls. Phone nav
// links have full-size boxes; desktop links can use centred pseudo-elements.
function padOverlaps(selector: string) {
  return `(() => {
    const pads = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const pseudo = getComputedStyle(el, '::after');
        const hasPad = pseudo.content !== 'none' && pseudo.content !== 'normal';
        const w = hasPad ? Math.max(r.width, parseFloat(pseudo.width) || 0) : r.width;
        const h = hasPad ? Math.max(r.height, parseFloat(pseudo.height) || 0) : r.height;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        return {
          left: cx - w / 2,
          right: cx + w / 2,
          top: cy - h / 2,
          bottom: cy + h / 2,
          label: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 12),
        };
      });
    const overlaps = [];
    for (let i = 0; i < pads.length - 1; i++) {
      const a = pads[i];
      const b = pads[i + 1];
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      // Sub-pixel touching is allowed; a real overlap steals taps.
      if (ox > 0.5 && oy > 0.5) overlaps.push(a.label + "|" + b.label + ":" + ox.toFixed(1));
    }
    return overlaps;
  })()`;
}

for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
]) {
  test(`chrome hit-area pads do not overlap at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator("main#main").waitFor({ state: "visible" });

    for (const selector of [
      ".chrome-nav a",
      ".site-footer a",
      ".hero-social-link",
    ]) {
      const overlaps = (await page.evaluate(padOverlaps(selector))) as string[];
      expect(overlaps, `${selector} pads overlap`).toEqual([]);
    }
  });
}

for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
]) {
  test(`a tap near the top of a nav target activates it at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator("main#main").waitFor({ state: "visible" });

    const hit = await page.evaluate(() => {
      const link = document.querySelector(".chrome-nav a");
      if (!link) return "no-link";
      const r = link.getBoundingClientRect();
      const y = r.height >= 44 ? r.top + 1 : r.top - 8;
      const hit = document.elementFromPoint(r.left + r.width / 2, y);
      return hit === link || link.contains(hit) ? "hit" : "miss";
    });
    expect(hit).toBe("hit");
  });
}
