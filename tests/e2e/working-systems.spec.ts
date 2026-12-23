import { expect, type Page, test } from "@playwright/test";

// Intent (the approved home page): visitors step through each machine, pick a
// project or pause; it plays through once and stops; and with motion turned off
// it starts still.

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

test("a phone visitor moves between projects with the arrows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await opening(page).getByRole("button", { name: "Next project" }).click();
  await expect(opening(page).locator("[data-now]")).toHaveText("Call Tiering");
  await expect(opening(page).locator("[data-count]")).toHaveText("2 of 2");
  await opening(page).getByRole("button", { name: "Next project" }).click();
  await expect(opening(page).locator("[data-now]")).toHaveText("AI Chatbot");
});

test.describe("with motion on", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("plays AI Chatbot before and after, then Call Tiering, once, and stops", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await open(page);
    await expect(pressed(page)).toHaveText("Before");
    await expect(pressed(page)).toHaveText("After", { timeout: 40_000 });
    await expect(pressed(page)).toHaveText(
      "Focus sales effort on high-intent leads",
      { timeout: 40_000 },
    );
    const play = opening(page).locator("[data-play]:visible");
    await expect(play).toHaveText("Play both", { timeout: 40_000 });
    const rest = await drawing(page);
    // Longer than the pause between scenes, so a loop would have moved on.
    await page.waitForTimeout(4000);
    await expect(pressed(page)).toHaveText(
      "Focus sales effort on high-intent leads",
    );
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
      "Play both",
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
