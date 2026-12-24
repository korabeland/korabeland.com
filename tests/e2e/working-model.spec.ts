import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastWithGround } from "../helpers/contrast";

// Intent (the approved working models): five project pages each show their own
// machine at the top, under the title and above the facts. It plays once when it
// comes into view, with Pause and steps, and starts finished with motion turned
// off. CX Strategy's page stays words only.

/** Each page's project, and the steps its play-through shows. */
const PAGES = [
  ["/work/ai-chatbot", "AI Chatbot", ["Before", "After"]],
  [
    "/work/call-tiering",
    "Call Tiering",
    ["Focus sales effort on high-intent leads"],
  ],
  ["/work/lead-scoring", "Lead Scoring", ["Ten levels", "Find the cutoff"]],
  [
    "/work/ai-sms-pilot",
    "AI SMS Pilot",
    ["One group of leads", "Split at random"],
  ],
  [
    "/lab/relocation-playbook",
    "Relocation Playbook",
    ["One date moves", "With the playbook"],
  ],
] as const;

const model = (page: Page) => page.locator("[data-working-model]");
const canvas = (page: Page) => model(page).locator("canvas");
const play = (page: Page) => model(page).locator("[data-play]:visible");
const steps = (page: Page) => model(page).locator("[data-steps] button");
const pressed = (page: Page) =>
  model(page).locator('[data-steps] [aria-pressed="true"]');
const finished = (page: Page) =>
  canvas(page).and(page.locator("[data-settled]"));
const drawing = (page: Page) =>
  canvas(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL());
const height = (element: Locator) =>
  element.evaluate((e) => e.getBoundingClientRect().height);

/** Longer than the pause between scenes, so a play-through would have moved on. */
const PAST_THE_PAUSE = 4000;

const reach = (page: Page) =>
  canvas(page).evaluate((c) => c.scrollIntoView({ block: "center" }));

/** With motion off the machine is ready once it stands finished. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await reach(page);
  await finished(page).waitFor();
}

for (const [path, name, tour] of PAGES) {
  test(`${name} stands finished under its title when motion is turned off`, async ({
    page,
  }) => {
    await page.clock.install();
    await open(page, path);
    await expect(
      page.getByRole("region", { name: `${name}, working model` }),
    ).toBeVisible();
    const order = await page
      .locator("h1, [data-working-model], .strip, .results-strip, .prose")
      .evaluateAll((nodes) =>
        nodes.map((node) =>
          node.matches("[data-working-model]") ? "model" : node.tagName,
        ),
      );
    expect(order.slice(0, 2)).toEqual(["H1", "model"]);
    await expect(pressed(page)).toHaveText(tour[tour.length - 1]);
    await expect(play(page)).toHaveCount(0);
    const before = await drawing(page);
    await page.clock.runFor(PAST_THE_PAUSE);
    expect(await drawing(page)).toBe(before);
  });
}

test("CX Strategy's page stays words only", async ({ page }) => {
  await page.goto("/work/cx-strategy");
  await expect(page.locator(".prose")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test.describe("without scripting", () => {
  test.use({ javaScriptEnabled: false });

  test("the steps are a plain list", async ({ page }) => {
    await page.goto("/work/lead-scoring");
    await expect(model(page).getByRole("listitem")).toContainText([
      "Three tiers. Solid balls are leads who applied.",
      "Ten levels. Ten equal groups",
      "Find the cutoff. In testing",
    ]);
    await expect(canvas(page)).toBeHidden();
    await expect(model(page).getByRole("button")).toHaveCount(0);
  });
});

test.describe("in high contrast", () => {
  /** The canvas as it shows, less the edge pixels it shares with the page. */
  async function picture(page: Page) {
    const box = await canvas(page).boundingBox();
    if (!box) throw new Error("the machine is not on the page");
    const x = Math.ceil(box.x);
    const y = Math.ceil(box.y);
    const width = Math.floor(box.x + box.width) - x;
    const height = Math.floor(box.y + box.height) - y;
    return page.screenshot({ clip: { x, y, width, height } });
  }

  // DESIGN.md §11 asks for forced-colors support. The home page's drawing once
  // vanished on the black of a dark theme by day, and the dot that marks the
  // chosen step was once left empty.
  for (const colorScheme of ["dark", "light"] as const) {
    for (const shift of ["day", "night"]) {
      test(`the machine, its labels and the chosen dot show in a ${colorScheme} theme, by ${shift}`, async ({
        page,
      }) => {
        const path = `/work/ai-sms-pilot?shift=${shift}`;
        await open(page, path);
        const usual = await picture(page);

        await page.emulateMedia({ colorScheme, forcedColors: "active" });
        await open(page, path);
        expect((await picture(page)).equals(usual)).toBe(true);
        const [dot] = await contrastWithGround(
          pressed(page),
          "background-color",
          "::before",
        );
        expect(dot).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

test.describe("with motion on", () => {
  test.use({
    contextOptions: { reducedMotion: "no-preference" },
    // Short enough that every machine starts out of view.
    viewport: { width: 1280, height: 500 },
  });

  for (const [path, name, tour] of PAGES) {
    test(`${name} waits to be reached, plays once and stops`, async ({
      page,
    }) => {
      await page.clock.install();
      await page.goto(path);
      await page.clock.runFor(PAST_THE_PAUSE);
      await expect(play(page)).toHaveCount(0);
      await reach(page);
      await expect(play(page)).toHaveText("Pause");
      const seen: string[] = [];
      for (let second = 0; second < 60; second++) {
        const step = await pressed(page).innerText();
        if (seen.at(-1) !== step) seen.push(step);
        if ((await play(page).textContent()) === "Play again") break;
        await page.clock.runFor(1000);
      }
      expect(seen).toEqual(tour);
      await expect(play(page)).toHaveText("Play again");
      const rest = await drawing(page);
      await page.clock.runFor(PAST_THE_PAUSE);
      expect(await drawing(page)).toBe(rest);
    });
  }

  test("Pause freezes the machine and Play carries on", async ({ page }) => {
    await page.clock.install();
    await page.goto("/work/ai-chatbot");
    await reach(page);
    await expect(play(page)).toHaveText("Pause");
    await page.clock.runFor(2000);
    await play(page).click();
    await expect(play(page)).toHaveText("Play");
    const frozen = await drawing(page);
    await page.clock.runFor(500);
    expect(await drawing(page)).toBe(frozen);
    await play(page).click();
    await page.clock.runFor(500);
    expect(await drawing(page)).not.toBe(frozen);
  });

  // The page once jumped when Pause appeared and when a longer caption came up.
  test("a phone visitor steps through without the page moving", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 300 });
    for (const [path] of PAGES) {
      await page.goto(path);
      await expect(play(page)).toHaveCount(0);
      const before = await height(model(page));
      await reach(page);
      await expect(play(page)).toHaveText("Pause");
      expect(await height(model(page)), path).toBe(before);
      const described = new Set<string | null>();
      for (const step of await steps(page).all()) {
        await step.click();
        await expect(step).toHaveAttribute("aria-pressed", "true");
        described.add(await canvas(page).getAttribute("aria-label"));
        expect(await height(model(page)), await step.innerText()).toBe(before);
      }
      expect(described.size, path).toBe(await steps(page).count());
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        path,
      ).toBe(0);
    }
  });

  // Reaching a step with Tab brings the machine into view, which starts it. The
  // controls it then built once took the keyboard's place on the page with them.
  test("a keyboard visitor keeps their place when the machine starts", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/work/lead-scoring");
    const first = steps(page).first();
    await page.locator(".return a").focus();
    await page.keyboard.press("Tab");
    await expect(first).toBeFocused();
    await expect(play(page)).toHaveText("Pause");
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(first).toHaveAttribute("aria-pressed", "true");
    await expect(play(page)).toHaveText("Play again");
    await page.keyboard.press("Tab");
    await expect(steps(page).nth(1)).toBeFocused();
  });

  // The steps once did nothing for a visitor who came to them from below, as
  // after Back or a reload: the machine waited for its drawing to be reached.
  test("a step works before the machine has been reached", async ({ page }) => {
    await page.clock.install();
    await page.goto("/work/lead-scoring");
    const step = steps(page).filter({ hasText: "Three tiers" });
    await step.evaluate((button) => button.scrollIntoView());
    await expect(canvas(page)).not.toBeInViewport({ ratio: 0.35 });
    await step.click();
    await expect(step).toHaveAttribute("aria-pressed", "true");
    await page.clock.runFor(15_000);
    await expect(finished(page)).toBeAttached();
    await expect(step).toHaveAttribute("aria-pressed", "true");
    await expect(play(page)).toHaveText("Play again");
    await expect(canvas(page)).not.toBeInViewport({ ratio: 0.35 });
  });
});

// Intent: no caption on the Relocation Playbook's drawing loses a letter on a
// phone (the fault listed after the site went live).
for (const width of [320, 390]) {
  test(`the Relocation Playbook's captions stay inside its drawing at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page, "/lab/relocation-playbook");
    for (const step of await steps(page).all()) {
      await step.click();
      await finished(page).waitFor();
      const inked = await canvas(page).evaluate((c) => {
        const { width: w, height: h } = c as HTMLCanvasElement;
        const pen = (c as HTMLCanvasElement).getContext("2d");
        if (!pen) throw new Error("no canvas context");
        // The right-hand edge of the rows that hold only words: the mark above
        // the ramp, and the caption under the floor.
        return [
          [0.18, 0.32],
          [0.82, 1],
        ].map(([from, to]) =>
          pen
            .getImageData(w - 2, h * from, 2, h * (to - from))
            .data.some((value, i) => i % 4 === 3 && value > 0),
        );
      });
      expect(inked).toEqual([false, false]);
    }
  });
}
