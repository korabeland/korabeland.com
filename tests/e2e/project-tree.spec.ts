import { expect, type Page, test } from "@playwright/test";
import { contrastWithGround } from "../helpers/contrast";

// Intent (the approved home page): one tree changes shape for each project. It
// plays through once and stops; visitors can pause, pick a project or step
// through it; and with motion turned off it starts finished. A screen-reader
// visitor hears what each step's drawing shows.

const opening = (page: Page) => page.locator("[data-project-tree]");
const canvas = (page: Page) => opening(page).locator("canvas");
const play = (page: Page) => opening(page).locator("[data-play]:visible");
const pressed = (page: Page) =>
  opening(page).locator('[data-steps] [aria-pressed="true"]');
const drawing = (page: Page) =>
  canvas(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** Longer than the pause between scenes, so a play-through would have moved on. */
const PAST_THE_PAUSE = 4000;

const finished = (page: Page) =>
  canvas(page).and(page.locator("[data-settled]"));

/** With motion off the tree is ready once it stands finished. */
async function open(page: Page, path = "/") {
  await page.goto(path);
  await finished(page).waitFor();
}

test("starts finished and still when motion is turned off", async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await expect(pressed(page)).toHaveText("After");
  await expect(play(page)).toHaveCount(0);
  const before = await drawing(page);
  await page.clock.runFor(PAST_THE_PAUSE);
  expect(await drawing(page)).toBe(before);
  await expect(pressed(page)).toHaveText("After");
});

test("a visitor picks a project and steps through it", async ({ page }) => {
  await open(page);
  await opening(page).getByRole("button", { name: "Call Tiering" }).click();
  await expect(pressed(page)).toHaveText(
    "Focus sales effort on high-intent leads",
  );
  await expect(
    opening(page).getByRole("link", { name: "Read about Call Tiering" }),
  ).toHaveAttribute("href", "/work/call-tiering");
  await opening(page).getByRole("button", { name: "Call everyone" }).click();
  await expect(pressed(page)).toHaveText("Call everyone");
  await expect(opening(page).locator("[data-say]")).toContainText("One queue.");
});

test("every project opens its own page and describes each step's drawing", async ({
  page,
}) => {
  await open(page);
  const described = new Set<string | null>();
  let steps = 0;
  const pages: string[] = [];
  for (const pick of await opening(page).locator("[data-pick]").all()) {
    await pick.click();
    const link = opening(page).locator("[data-read]");
    await expect(link).toHaveText(`Read about ${await pick.textContent()}`);
    pages.push((await link.getAttribute("href")) ?? "");
    for (const step of await opening(page)
      .locator("[data-steps] button")
      .all()) {
      await step.click();
      await expect(step).toHaveAttribute("aria-pressed", "true");
      described.add(
        await opening(page).getByRole("img").getAttribute("aria-label"),
      );
      steps++;
    }
  }
  expect(pages).toEqual([
    "/work/ai-chatbot",
    "/work/call-tiering",
    "/work/lead-scoring",
    "/work/ai-sms-pilot",
    "/lab/relocation-playbook",
  ]);
  for (const path of pages) {
    expect((await page.request.get(path)).status(), path).toBe(200);
  }
  expect(described).not.toContain(null);
  expect(described.size).toBe(steps);
});

test("a phone visitor moves between projects with the arrows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const now = opening(page).locator("[data-now]");
  await opening(page).getByRole("button", { name: "Next project" }).click();
  await expect(now).toHaveText("Call Tiering");
  await expect(opening(page).locator("[data-count]")).toHaveText("2 of 5");
  await opening(page).getByRole("button", { name: "Previous project" }).click();
  await opening(page).getByRole("button", { name: "Previous project" }).click();
  await expect(now).toHaveText("Relocation Playbook");
  await opening(page).getByRole("button", { name: "Next project" }).click();
  await expect(now).toHaveText("AI Chatbot");
});

test.describe("in high contrast", () => {
  /** The canvas as it shows, less the edge pixels it shares with the page. */
  async function picture(page: Page) {
    const box = await canvas(page).boundingBox();
    if (!box) throw new Error("the tree is not on the page");
    const x = Math.ceil(box.x);
    const y = Math.ceil(box.y);
    const width = Math.floor(box.x + box.width) - x;
    const height = Math.floor(box.y + box.height) - y;
    return page.screenshot({ clip: { x, y, width, height } });
  }

  // DESIGN.md §11 asks for forced-colors support. The home page's drawing once
  // vanished on the black of a dark theme by day, and the dots that mark the
  // chosen project and step were once left empty.
  for (const colorScheme of ["dark", "light"] as const) {
    for (const shift of ["day", "night"]) {
      test(`the tree, its labels and the chosen dots show in a ${colorScheme} theme, by ${shift}`, async ({
        page,
      }) => {
        const path = `/?shift=${shift}`;
        await open(page, path);
        const usual = await picture(page);

        await page.emulateMedia({ colorScheme, forcedColors: "active" });
        await open(page, path);
        expect((await picture(page)).equals(usual)).toBe(true);
        const dots = await contrastWithGround(
          opening(page).locator('[aria-pressed="true"]'),
          "background-color",
          "::before",
        );
        expect(dots).toHaveLength(2);
        expect(Math.min(...dots)).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

test.describe("with motion on", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  /** The page's own clock is run ahead, as a play-through takes 50 seconds. */
  async function openMoving(page: Page) {
    await page.clock.install();
    await page.goto("/");
    await expect(play(page)).toHaveText("Pause");
  }

  test("plays through all five projects once and stops", async ({ page }) => {
    await openMoving(page);
    const seen: string[] = [];
    for (let second = 0; second < 120; second++) {
      const project = await opening(page).locator("[data-now]").textContent();
      const scene = `${project}: ${await pressed(page).textContent()}`;
      if (seen.at(-1) !== scene) seen.push(scene);
      if ((await play(page).textContent()) === "Play all") break;
      await page.clock.runFor(1000);
    }
    expect(seen).toEqual([
      "AI Chatbot: Before",
      "AI Chatbot: After",
      "Call Tiering: Sort by intent",
      "Call Tiering: Focus sales effort on high-intent leads",
      "Lead Scoring: Ten levels",
      "Lead Scoring: Find the cutoff",
      "AI SMS Pilot: One group of leads",
      "AI SMS Pilot: Split at random",
      "Relocation Playbook: Lift it",
      "Relocation Playbook: Replant it",
    ]);
    await expect(play(page)).toHaveText("Play all");
    const rest = await drawing(page);
    await page.clock.runFor(PAST_THE_PAUSE);
    await expect(pressed(page)).toHaveText("Replant it");
    expect(await drawing(page)).toBe(rest);
  });

  test("Pause freezes the tree and Play carries on", async ({ page }) => {
    await openMoving(page);
    await page.clock.runFor(600);
    await play(page).click();
    await expect(play(page)).toHaveText("Play");
    const frozen = await drawing(page);
    await page.clock.runFor(500);
    expect(await drawing(page)).toBe(frozen);
    await play(page).click();
    await page.clock.runFor(500);
    expect(await drawing(page)).not.toBe(frozen);
  });

  test("choosing a step ends the play-through", async ({ page }) => {
    await openMoving(page);
    await opening(page)
      .getByRole("button", { name: "After", exact: true })
      .click();
    await expect(play(page)).toHaveText("Play all");
    await page.clock.runFor(20_000);
    await expect(finished(page)).toHaveCount(1);
    await page.clock.runFor(PAST_THE_PAUSE);
    await expect(pressed(page)).toHaveText("After");
  });

  // The leaves once stayed where the mouse had pushed them, leaving a hole.
  test("leaves come back once the mouse has gone", async ({ page }) => {
    await openMoving(page);
    await opening(page).getByRole("button", { name: "AI SMS Pilot" }).click();
    await page.clock.runFor(20_000);
    await finished(page).waitFor();
    const box = await canvas(page).boundingBox();
    if (!box) throw new Error("the tree is not on the page");
    const spot = { x: box.width * 0.62, y: box.height * 0.3 };
    /** How much of a small circle under the mouse is painted. */
    const painted = () =>
      canvas(page).evaluate((element, { x, y }) => {
        const drawn = element as HTMLCanvasElement;
        const density = drawn.width / drawn.clientWidth;
        const radius = 30 * density;
        const { data } = (
          drawn.getContext("2d") as CanvasRenderingContext2D
        ).getImageData(
          x * density - radius,
          y * density - radius,
          radius * 2,
          radius * 2,
        );
        const size = Math.floor(radius * 2);
        let inside = 0;
        let covered = 0;
        for (let i = 0; i < size * size; i++) {
          const across = (i % size) - radius;
          const down = Math.floor(i / size) - radius;
          if (Math.hypot(across, down) > radius) continue;
          inside++;
          if (data[i * 4 + 3] > 0) covered++;
        }
        return covered / inside;
      }, spot);

    const before = await painted();
    await page.mouse.move(box.x + spot.x, box.y + spot.y, { steps: 4 });
    await page.clock.runFor(2000);
    const during = await painted();
    await page.mouse.move(box.x + spot.x, box.y + box.height + 60);
    await page.clock.runFor(10_000);
    await finished(page).waitFor();
    const after = await painted();
    expect(during).toBeLessThan(before / 2);
    expect(after).toBeGreaterThan(before * 0.8);
  });
});
