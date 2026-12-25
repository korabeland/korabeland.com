import { expect, test } from "@playwright/test";
import { projectRoutesSync } from "../lib/collection-routes";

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

// Intent: case study figures carry one label style "with no figure number",
// because no sentence refers to one. A number left on one page would send a
// reader looking for the others.
test("no case study figure carries a number", async ({ page }) => {
  const studies = projectRoutesSync().filter((p) => p.category === "work");
  expect(studies.length).toBeGreaterThan(0);
  for (const { path } of studies) {
    await page.goto(path);
    const figures = page.locator("figure[data-explorable]");
    expect(await figures.count(), path).toBeGreaterThan(0);
    for (const words of await figures.allInnerTexts()) {
      expect(words, path).not.toMatch(/figure\s*\d/i);
    }
  }
});
