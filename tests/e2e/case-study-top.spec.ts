import { expect, test } from "@playwright/test";

// Intent: the approved plan for calmer case studies gives the result twice outside
// the story, as one line under the intro and in full at the end. A lab write-up
// has no such line, so a short strip stands in for it.
const cases = [
  [
    "/work/call-tiering",
    "Less than 1% of call effort on the lowest tier, down from about 30%.",
    "about 30% → less than 1%",
  ],
  [
    "/work/cx-strategy",
    "57 staff across 17 functions; strategy approved.",
    "57 staff, 17 functions",
  ],
  ["/work/ai-chatbot", "88% positive on rated chatbot chats.", "0"],
  ["/lab/relocation-playbook", null, "8 workflows"],
  ["/lab/personal-os", null, "~12 skills"],
  ["/lab/perian", null, "$0 / run"],
] as const;

for (const [route, line, result] of cases) {
  test(`${route} states its result once before the story and once after`, async ({
    page,
  }) => {
    await page.goto(route);
    if (line === null) {
      await expect(page.locator(".strip")).toHaveCount(0);
      const borderTop = await page
        .locator(".results-strip")
        .evaluate((el) => getComputedStyle(el).borderTopWidth);
      expect(borderTop).toBe("1px");
      // Relocation Playbook's working model stands between the two.
      const aboveBox = await page
        .locator(".head-subtitle, [data-working-model]")
        .last()
        .boundingBox();
      const stripBox = await page.locator(".results-strip").boundingBox();
      expect(aboveBox).not.toBeNull();
      expect(stripBox).not.toBeNull();
      expect(
        (stripBox?.y ?? 0) - ((aboveBox?.y ?? 0) + (aboveBox?.height ?? 0)),
      ).toBeLessThanOrEqual(40);
      await expect(page.locator(".results-strip li").first()).toContainText(
        result,
      );
    } else {
      await expect(page.locator(".head-result")).toBeVisible();
      await expect(page.locator(".head-result")).toHaveText(line);
      await expect(page.locator(".strip .fact-label")).toHaveText([
        "Role",
        "Team",
        "Span",
      ]);
      await expect(page.locator(".strip")).not.toContainText("Not specified");
      if (route === "/work/ai-chatbot") {
        await expect(page.locator(".strip .fact-value").nth(2)).toHaveText(
          "October 2025 to August 2026",
        );
      }
    }
    await expect(
      page.locator(".outcome .metric-details").first(),
    ).toContainText(result);
    const order = await page
      .locator(".head-result, .results-strip, .prose, .outcome")
      .evaluateAll((nodes) => nodes.map((node) => node.className));
    expect(order).toEqual([
      line === null ? "results-strip" : "head-result",
      "prose",
      "outcome",
    ]);
  });
}

// Intent: the approved phone audit puts each case study's result under its intro
// with "the working model still" starting "on the first 390x699 screen". A longer
// title, intro or result pushes it off. CX Strategy has no model, so its facts
// stand in.
for (const [slug, next] of [
  ["call-tiering", "[data-working-model]"],
  ["lead-scoring", "[data-working-model]"],
  ["ai-sms-pilot", "[data-working-model]"],
  ["ai-chatbot", "[data-working-model]"],
  ["cx-strategy", ".strip"],
]) {
  test(`${slug} shows its result and starts its evidence on a phone's first screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 699 });
    await page.goto(`/work/${slug}`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".head-result")).toBeInViewport({ ratio: 1 });
    expect((await page.locator(next).boundingBox())?.y).toBeLessThan(699);
  });
}

test("Lead Scoring omits both results sections as requested", async ({
  page,
}) => {
  await page.goto("/work/lead-scoring");
  await expect(page.locator(".results-strip")).toHaveCount(0);
  await expect(page.locator(".outcome")).toHaveCount(0);
  await expect(page.locator(".prose")).toBeVisible();
});

test("/work/ai-sms-pilot retains its three fact labels and its result without em dashes", async ({
  page,
}) => {
  await page.goto("/work/ai-sms-pilot");
  await expect(page.locator(".strip .fact-label")).toHaveText([
    "Role",
    "Team",
    "Span",
  ]);
  await expect(page.locator(".strip")).not.toContainText("—");
  await expect(page.locator(".head-result")).toBeVisible();
  await expect(page.locator(".head-result")).not.toContainText("—");
});

test("Lab evaluation suite omits the work case-study fact strip", async ({
  page,
}) => {
  await page.goto("/lab/evals");
  await expect(page.locator(".strip")).toHaveCount(0);
  await expect(page.locator(".results-strip")).toHaveCount(0);
  const subtitleBox = await page.locator(".head-subtitle").boundingBox();
  const diagramBox = await page.locator(".diagram-frame").boundingBox();
  expect(subtitleBox).not.toBeNull();
  expect(diagramBox).not.toBeNull();
  expect(
    (diagramBox?.y ?? 0) - ((subtitleBox?.y ?? 0) + (subtitleBox?.height ?? 0)),
  ).toBeLessThanOrEqual(40);
});

test("Call Tiering headings fit without splitting words at phone and desktop widths", async ({
  page,
}) => {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 812 });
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
    const gaps = await headings.evaluateAll((elements) =>
      elements.slice(0, -1).map((element, index) => {
        const last = document.createRange();
        const next = document.createRange();
        last.selectNodeContents(element);
        next.selectNodeContents(elements[index + 1]);
        return (
          Math.min(...Array.from(next.getClientRects(), (rect) => rect.left)) -
          Math.max(...Array.from(last.getClientRects(), (rect) => rect.right))
        );
      }),
    );
    expect(
      Math.min(...gaps),
      `smallest gap between headings at ${width}px: ${gaps.map((gap) => gap.toFixed(1)).join(", ")}`,
    ).toBeGreaterThanOrEqual(8);
  }
});

test("Relocation diagrams select phone artwork in each shift", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const shift of ["day", "night"]) {
    await page.goto(`/lab/relocation-playbook?shift=${shift}`);
    const images = page.locator(`.diagram-${shift} img`);
    await expect(images).toHaveCount(5);
    for (const image of await images.all()) {
      await expect(image).toBeVisible();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.currentSrc))
        .toContain(`-phone-${shift}.gen.680.`);
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  }
});
