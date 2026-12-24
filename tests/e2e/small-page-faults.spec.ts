import { expect, test } from "@playwright/test";

// Intent: the small layout faults listed after the site went live stay fixed.

test("the evals diagram and its caption keep the text's margin on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab/evals");
  const left = (selector: string) =>
    page.locator(selector).evaluate((e) => e.getBoundingClientRect().left);
  const text = await left(".head-subtitle");
  expect(await left(".diagram-frame")).toBe(text);
  expect(await left("#run-flow-caption")).toBe(text);
});

test("the SMS pilot timeline's three headings line up on a computer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/work/ai-sms-pilot");
  const tops = await page
    .locator(".timeline-stage h4")
    .evaluateAll((headings) =>
      headings.map((h) => Math.round(h.getBoundingClientRect().top)),
    );
  expect(tops).toHaveLength(3);
  expect(new Set(tops).size).toBe(1);
});

test("the Lead Scoring cutoff line does not touch the axis words", async ({
  page,
}) => {
  await page.goto("/work/lead-scoring");
  // The dial opens with every decile kept, so its line stands at the right end.
  const line = await page.locator(".cd-line").boundingBox();
  if (!line) throw new Error("no cutoff line");
  const wordsEnd = await page
    .locator(".cd-axis span")
    .last()
    .evaluate((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getBoundingClientRect().right;
    });
  expect(line.x - wordsEnd).toBeGreaterThanOrEqual(4);
});

test("the AI Chatbot figures are numbered in page order", async ({ page }) => {
  await page.goto("/work/ai-chatbot");
  const numbers = (await page.locator("body").innerText()).match(
    /figure \d+(?=:)/gi,
  );
  expect(numbers?.map((n) => n.toLowerCase())).toEqual([
    "figure 1",
    "figure 2",
    "figure 3",
    "figure 4",
  ]);
});

// 768 is where the text column sits left of centre; 1440 is where it is centred.
for (const width of [768, 1440]) {
  test(`the colophon diagram takes the page's width at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/colophon");
    const edges = (selector: string) =>
      page.locator(selector).evaluate((e) => {
        const { left, right } = e.getBoundingClientRect();
        return [left, right];
      });
    expect(await edges(".ai-crew-diagram")).toEqual(
      await edges(".colophon-head"),
    );
  });
}
