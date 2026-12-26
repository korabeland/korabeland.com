import { expect, test } from "@playwright/test";
import { PROJECTS } from "../../src/components/WorkingSystems/scenes";
import { contrastWithGround } from "../helpers/contrast";

// Intent: the site's owner asked for the case studies page as a list, with the
// visuals on each case study's page. Tailored pages keep the machine panels, so
// the checks on the pictures run on the demo one. Its Intent (the approved
// rebrand): "machine pictures in the list".

const CASE_STUDIES = [
  { route: "/work/call-tiering", parts: 4 },
  { route: "/work/lead-scoring", parts: 3 },
  { route: "/work/ai-sms-pilot", parts: 3 },
  { route: "/work/ai-chatbot", parts: 4 },
  { route: "/work/cx-strategy", parts: 4 },
];

const lastStep = (href: string) =>
  PROJECTS.find((project) => project.href === href)?.steps.at(-1)?.alt;

test("the case studies page lists every case study without pictures", async ({
  page,
}) => {
  await page.goto("/work");
  const list = page.getByRole("region", { name: "All case studies" });
  for (const { route } of CASE_STUDIES) {
    const link = list.locator(`a[href="${route}"]`);
    await expect(link).toBeVisible();
    // The owner's report that plain rows did not look clickable: phones have no
    // hover, so the name must be marked as a link at rest.
    await expect(link.locator(".ledger-name")).toHaveCSS(
      "text-decoration-line",
      "underline",
    );
  }
  await expect(list.getByRole("img")).toHaveCount(0);
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("a tailored page shows a machine for each project that has one", async ({
    page,
  }) => {
    await page.goto("/for/demo");
    const list = page.getByRole("region", { name: "Selected work" });
    for (const href of ["/work/lead-scoring", "/work/ai-sms-pilot"]) {
      const panel = list
        .getByRole("listitem")
        .filter({ has: page.locator(`a[href="${href}"]`) });
      await expect(panel.getByRole("img")).toHaveAccessibleName(
        lastStep(href) ?? "",
      );
    }
  });
});

test("a click anywhere on a panel opens its case study", async ({ page }) => {
  await page.goto("/for/demo");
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
  await page.goto("/for/demo");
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
    await page.goto("/for/demo?shift=day");
    const ratios = await contrastWithGround(
      page.locator("main svg text"),
      "fill",
    );
    expect(ratios.length).toBeGreaterThan(0);
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
  });
});

for (const { route, parts } of CASE_STUDIES) {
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
