import { expect, type Page, test } from "@playwright/test";

// Intent (the approved home page): visitors step through each machine, pick a
// project or pause; it plays through once and stops; and with motion turned off
// it starts still. A screen-reader visitor hears what each step's drawing shows.

const opening = (page: Page) => page.locator("[data-working-systems]");
const pressed = (page: Page) =>
  opening(page).locator('[data-steps] [aria-pressed="true"]');
const drawing = (page: Page) =>
  page
    .locator("[data-working-systems] canvas")
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** The machine is ready once its script has drawn the first scene. */
async function open(page: Page) {
  await page.goto("/");
  await expect
    .poll(() =>
      page
        .locator("[data-working-systems] canvas")
        .evaluate((c) => (c as HTMLCanvasElement).width),
    )
    .not.toBe(300); // an untouched canvas's default width
}

test("starts still when motion is turned off", async ({ page }) => {
  await open(page);
  await expect(pressed(page)).toHaveText("After");
  await expect(opening(page).locator("[data-play]:visible")).toHaveCount(0);
  await page.waitForTimeout(500);
  const before = await drawing(page);
  // Longer than the pause between scenes, so a play-through would have moved on.
  await page.waitForTimeout(3500);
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

test.describe("with motion on", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("plays through all five projects once and stops", async ({ page }) => {
    test.setTimeout(120_000);
    // About two minutes of animation, so the page's own clock is run ahead.
    await page.clock.install();
    await open(page);
    const play = opening(page).locator("[data-play]:visible");
    const watch = async () => {
      const seen: string[] = [];
      for (let second = 0; second < 240; second++) {
        const scene = `${await opening(page).locator("[data-now]").textContent()}: ${await pressed(page).textContent()}`;
        if (seen.at(-1) !== scene) seen.push(scene);
        if ((await play.textContent()) === "Play all") break;
        await page.clock.runFor(1000);
      }
      return seen;
    };
    expect(await watch()).toEqual([
      "AI Chatbot: Before",
      "AI Chatbot: After",
      "Call Tiering: Focus sales effort on high-intent leads",
      "Lead Scoring: Ten levels",
      "Lead Scoring: Find the cutoff",
      "AI SMS Pilot: One group of leads",
      "AI SMS Pilot: Split at random",
      "Relocation Playbook: One date moves",
      "Relocation Playbook: With the playbook",
    ]);
    await expect(play).toHaveText("Play all");
    const rest = await drawing(page);
    // Longer than the pause between scenes, so a loop would have moved on.
    await page.clock.runFor(4000);
    await expect(pressed(page)).toHaveText("With the playbook");
    expect(await drawing(page)).toBe(rest);
  });

  test("Pause freezes the machine and Play carries on", async ({ page }) => {
    await open(page);
    const play = opening(page).locator("[data-play]:visible");
    await page.waitForTimeout(600);
    await play.click();
    await expect(play).toHaveText("Play");
    const frozen = await drawing(page);
    await page.waitForTimeout(500);
    expect(await drawing(page)).toBe(frozen);
    await play.click();
    await expect.poll(() => drawing(page)).not.toBe(frozen);
  });

  test("choosing a step ends the play-through", async ({ page }) => {
    test.setTimeout(60_000);
    await open(page);
    await opening(page)
      .getByRole("button", { name: "After", exact: true })
      .click();
    await expect(opening(page).locator("[data-play]:visible")).toHaveText(
      "Play all",
    );
    await expect(opening(page).locator("canvas")).toHaveAttribute(
      "data-settled",
      "",
      { timeout: 30_000 },
    );
    // Longer than the pause between scenes, so a play-through would have moved on.
    await page.waitForTimeout(4000);
    await expect(pressed(page)).toHaveText("After");
  });
});
