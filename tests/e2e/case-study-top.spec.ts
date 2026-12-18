import { expect, test } from "@playwright/test";

// KOC-12: each case study puts a uniform fact strip and existing results before its story.
const cases = [
  ["/work/call-tiering", "about 30% → less than 1%"],
  ["/work/lead-scoring", "about 600k leads"],
  ["/work/cx-strategy", "57 staff, 17 functions"],
  ["/work/ai-chatbot", "0"],
  ["/lab/relocation-playbook", "8 workflows"],
  ["/lab/personal-os", "~12 skills"],
  ["/lab/perian", "$0 / run"],
] as const;

for (const [route, result] of cases) {
  test(`${route} places the existing outcome before the story`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.locator(".strip .fact-label")).toHaveText([
      "role",
      "team",
      "span",
      "result",
    ]);
    await expect(page.locator(".results-strip li").first()).toContainText(
      result,
    );
    await expect(
      page.locator(".outcome .metric-details").first(),
    ).toContainText(result);
    const order = await page
      .locator(".results-strip, .prose, .outcome")
      .evaluateAll((nodes) => nodes.map((node) => node.className));
    expect(order).toEqual(["results-strip", "prose", "outcome"]);
  });
}

test("KOC-12: Call Tiering phone headings fit without splitting words", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/work/call-tiering");
  const headings = page.locator("#figure-tier-matrix th[scope=col]");
  await expect(headings).toHaveText([
    "Ready to enroll",
    "Gathering information",
    "Just browsing",
  ]);
  for (const heading of await headings.all()) {
    const fits = await heading.evaluate((element) => {
      const range = document.createRange();
      const text = element.firstChild;
      if (!text) return false;
      const words = (text.textContent ?? "").matchAll(/\S+/g);
      for (const word of words) {
        range.setStart(text, word.index ?? 0);
        range.setEnd(text, (word.index ?? 0) + word[0].length);
        if (range.getClientRects().length !== 1) return false;
      }
      return element.scrollWidth <= element.clientWidth;
    });
    expect(fits).toBe(true);
  }
});

test("KOC-12: relocation diagrams select phone artwork in each shift", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const shift of ["day", "night"]) {
    await page.goto(`/lab/relocation-playbook?shift=${shift}`);
    const images = page.locator(`.diagram-${shift} img`);
    await expect(images).toHaveCount(5);
    for (const image of await images.all()) {
      await expect(image).toBeVisible();
      expect(
        await image.evaluate((img: HTMLImageElement) => img.currentSrc),
      ).toContain(`-phone-${shift}.gen.680.`);
      expect(
        await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
      ).toBeGreaterThan(0);
    }
  }
});
