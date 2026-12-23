import { expect, test } from "@playwright/test";
import { PROJECTS } from "../../src/components/WorkingSystems/scenes";

// Intent (the approved rebrand): "machine pictures in the list and calm
// single-column reading pages for the case studies". CX Strategy has no machine
// because the site's owner ruled it out as a visual example.

const lastStep = (href: string) =>
  PROJECTS.find((project) => project.href === href)?.steps.at(-1)?.alt;

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the work list shows a machine for every project but CX Strategy", async ({
    page,
  }) => {
    await page.goto("/work");
    const list = page.getByRole("region", { name: "All case studies" });
    for (const [name, href] of [
      ["Call Tiering", "/work/call-tiering"],
      ["Lead Scoring", "/work/lead-scoring"],
      ["AI SMS Pilot", "/work/ai-sms-pilot"],
      ["AI Chatbot", "/work/ai-chatbot"],
    ]) {
      const panel = list.getByRole("listitem").filter({ hasText: name });
      await expect(panel.getByRole("link")).toHaveAttribute("href", href);
      await expect(panel.getByRole("img")).toHaveAccessibleName(
        lastStep(href) ?? "",
      );
    }
    const words = list.getByRole("listitem").filter({ hasText: "CX Strategy" });
    await expect(words.getByRole("link")).toBeVisible();
    await expect(words.getByRole("img")).toHaveCount(0);
  });
});

test("a click anywhere on a panel opens its case study", async ({ page }) => {
  await page.goto("/work");
  const picture = page.getByRole("img", {
    name: lastStep("/work/lead-scoring"),
  });
  const box = await picture.boundingBox();
  if (!box) throw new Error("the Lead Scoring picture is not on the page");
  await page.mouse.click(box.x + box.width / 2, box.y + 10);
  await expect(page).toHaveURL(/\/work\/lead-scoring$/);
});

test("picture labels stay at least 12px on the smallest phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/work");
  const sizes = await page.locator("main svg text").evaluateAll((labels) =>
    labels.map((label) => {
      const svg = (label as SVGTextElement).ownerSVGElement;
      const scale = svg?.getScreenCTM()?.a ?? 0;
      return Number.parseFloat(getComputedStyle(label).fontSize) * scale;
    }),
  );
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
});

// Intent: DESIGN.md §11 asks for forced-colors support, and dark walls and labels
// once vanished on the black panel of a dark high contrast theme by day.
test.describe("in a dark high contrast theme, by day", () => {
  test.use({
    colorScheme: "dark",
    contextOptions: { forcedColors: "active", reducedMotion: "reduce" },
  });

  test("picture labels stay readable", async ({ page }) => {
    await page.goto("/work?shift=day");
    const ratios = await page.locator("main svg text").evaluateAll((labels) => {
      const channels = (color: string) =>
        (color.match(/[\d.]+/g) ?? []).map(Number);
      const luminance = (color: string) => {
        const [r, g, b] = channels(color).map((channel) => {
          const c = channel / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ground = (element: Element | null): string => {
        if (!element) return "rgb(255, 255, 255)";
        const { backgroundColor } = getComputedStyle(element);
        return channels(backgroundColor)[3] === 0
          ? ground(element.parentElement)
          : backgroundColor;
      };
      return labels.map((label) => {
        const [dark, light] = [getComputedStyle(label).fill, ground(label)]
          .map(luminance)
          .sort((a, b) => a - b);
        return (light + 0.05) / (dark + 0.05);
      });
    });
    expect(ratios.length).toBeGreaterThan(0);
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
  });
});

for (const { route, parts } of [
  { route: "/work/call-tiering", parts: 5 },
  { route: "/work/lead-scoring", parts: 3 },
  { route: "/work/ai-sms-pilot", parts: 3 },
  { route: "/work/ai-chatbot", parts: 5 },
  { route: "/work/cx-strategy", parts: 5 },
]) {
  test(`${route} reads as one centred column`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(route);
    const edges = await page
      .locator(
        "main .strip, main .results-strip, main .prose, main .outcome, main .next-row",
      )
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { left, right } = element.getBoundingClientRect();
          return `${element.className} ${left} to ${right}`;
        }),
      );
    expect(edges).toHaveLength(parts);
    // 680px of a 1280px window, as DESIGN.md's reading width.
    expect(edges.filter((edge) => !edge.endsWith(" 300 to 980"))).toEqual([]);
  });
}

// Intent: a fault once cut up to 62px off the diagram's left side at these
// widths, where no scrolling could reach it.
for (const width of [820, 900]) {
  test(`the evaluation run diagram stays on a ${width}px screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/lab/evals");
    const box = await page
      .getByRole("group", { name: "Evaluation run flow diagram" })
      .boundingBox();
    if (!box) throw new Error("the run diagram is not on the page");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  });
}
