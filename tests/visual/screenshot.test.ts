import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { fitWindowToPage } from "../helpers/page-height";
import {
  postRoutesSync,
  projectRoutesSync,
  staticRoutes,
} from "../lib/collection-routes";

// `pnpm reseed:visual` points this at a gitignored staging dir so a reseed
// regenerates every baseline through this exact capture path WITHOUT touching
// the committed set — promotion into tests/visual/baselines/ is a separate,
// reviewed step (see scripts/reseed-visual.mjs). CI points it at an empty
// folder to collect a pull request's pictures. Unset in normal runs.
const BASELINE_DIR = process.env.VISUAL_BASELINE_DIR
  ? resolve(process.env.VISUAL_BASELINE_DIR)
  : join(process.cwd(), "tests/visual/baselines");
const DIFF_DIR = join(process.cwd(), "tests/visual/diffs");
const DIFF_THRESHOLD = 0.005;

function ensureDirs() {
  for (const dir of [BASELINE_DIR, DIFF_DIR]) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }
}

// Newly enumerated project/post routes with no baseline yet auto-seed on
// first local run (see the !existsSync(baselinePath) branch below). Sync (not
// the async reader-based helper): Playwright transforms spec files to CJS,
// where a top-level `await` throws at collect time.
const ROUTES = [
  ...staticRoutes,
  ...projectRoutesSync().map((entry) => entry.path),
  ...postRoutesSync().map((entry) => entry.path),
];

for (const route of ROUTES) {
  test(`screenshot: ${route}`, async ({ page }, testInfo) => {
    await page.goto(route);
    // Deterministic readiness: BaseLayout renders <main id="main"> on every
    // route, so waiting for it is stable — unlike networkidle, which flakes on
    // background revalidation and font swaps.
    await page.locator("main#main").waitFor({ state: "visible" });
    // Font swaps can change line wrapping and full-page height. Wait for the
    // page's declared fonts before capturing, especially under parallel load.
    try {
      await page.evaluate(() => document.fonts.ready);
    } catch (error) {
      // Astro can complete a dev-server reload between `goto` and this wait.
      // Wait for the new document, then wait for its fonts before capturing.
      if (
        !(error instanceof Error) ||
        !error.message.includes("Execution context was destroyed")
      ) {
        throw error;
      }
      await page.locator("main#main").waitFor({ state: "visible" });
      await page.evaluate(() => document.fonts.ready);
    }

    if (route === "/lab/relocation-playbook") {
      await page.waitForFunction(() => {
        const shift =
          document.documentElement.dataset.time === "day" ? "day" : "night";
        const images = Array.from(
          document.querySelectorAll<HTMLImageElement>(
            `figure[data-diagram] .diagram-${shift} img`,
          ),
        );
        return (
          images.length === 5 &&
          images.every((image) => image.complete && image.naturalWidth > 0)
        );
      });
      await page
        .locator("figure[data-diagram]")
        .evaluateAll(async (figures) => {
          const shift =
            document.documentElement.dataset.time === "day" ? "day" : "night";
          await Promise.all(
            figures.map((figure) =>
              figure
                .querySelector<HTMLImageElement>(`.diagram-${shift} img`)
                ?.decode(),
            ),
          );
        });
    }

    const drawn = page.locator("[data-project-tree], [data-working-model]");
    if (await drawn.count()) {
      await fitWindowToPage(page);
      // The tree and the machines load after the page, a machine only once it
      // is in view, and both settle over a few tasks.
      await page.locator("canvas[data-settled]").waitFor();
    }

    // A diagram loads lazily, so the page counts as loaded without it, and one
    // far below the window is not even requested. Ask for it, then wait.
    await page
      .locator(".shift-diagram img:visible")
      .evaluateAll((images: HTMLImageElement[]) =>
        Promise.all(
          images.map((image) => {
            image.loading = "eager";
            return image.decode();
          }),
        ),
      );

    if (route === "/lab") {
      // Its drawings are lazy, so the page counts as loaded without them.
      await page
        .locator("main img:visible")
        .evaluateAll((images: HTMLImageElement[]) =>
          Promise.all(images.map((image) => image.decode())),
        );
    }

    if (route === "/work/ai-sms-pilot") {
      await page
        .locator("#figure-sample-conversation .sample-still")
        .evaluate((image: HTMLImageElement) => image.decode());
    }

    if (route === "/notes/pascals-nebula") {
      const video = page.locator("video.hero-video");
      await video.waitFor({ state: "visible" });
      await page.waitForFunction(() => {
        const el = document.querySelector<HTMLVideoElement>("video.hero-video");
        if (!el?.poster) return false;
        const posterUrl = new URL(el.poster, document.baseURI).href;
        return performance
          .getEntriesByType("resource")
          .some(
            (entry) =>
              entry instanceof PerformanceResourceTiming &&
              entry.name === posterUrl &&
              entry.responseEnd > 0,
          );
      });
      await video.evaluate(async (el: HTMLVideoElement) => {
        const posterUrl = new URL(el.poster, document.baseURI).href;
        const image = new Image();
        image.src = posterUrl;
        await image.decode();
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      });
      // Chromium's native media controls animate a loading indicator inside a
      // closed UA shadow root after `preload="none"` resource selection settles.
      // Neither `document.getAnimations()` nor `animations: "disabled"` reaches
      // it, so wait until two consecutive captures of the video box match.
      let previousFrame: Buffer | null = null;
      await expect
        .poll(
          async () => {
            const currentFrame = await video.screenshot();
            const settled =
              previousFrame !== null &&
              Buffer.compare(previousFrame, currentFrame) === 0;
            previousFrame = currentFrame;
            return settled;
          },
          { intervals: [150], timeout: 10_000 },
        )
        .toBe(true);
      // `locator.screenshot()` scrolls the video into view when it extends past
      // the fold (e.g. 1280×800); return to the top so the sticky header stays
      // anchored at y=0 in the full-page capture.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            window.scrollTo(0, 0);
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          }),
      );
    }

    // The committed baselines are macOS renders and Linux draws differently, so
    // CI never compares with them. Its `pictures` job compares these pictures
    // with the base branch's, drawn on the same kind of machine.
    if (process.env.CI && !process.env.VISUAL_BASELINE_DIR) return;

    ensureDirs();
    const viewport = testInfo.project.name;
    const slug =
      route === "/" ? "home" : route.replace(/\//g, "-").replace(/^-/, "");
    const name = `${slug}_${viewport}.png`;

    const screenshot = await page.screenshot({ fullPage: true });
    const baselinePath = join(BASELINE_DIR, name);

    if (!existsSync(baselinePath)) {
      writeFileSync(baselinePath, screenshot);
      return;
    }

    const baseline = PNG.sync.read(readFileSync(baselinePath));
    const current = PNG.sync.read(Buffer.from(screenshot));
    const { width: w, height: h } = baseline;
    // pixelmatch throws an opaque "Image sizes do not match" if a layout change
    // altered the full-page dimensions; surface that as an actionable message.
    if (current.width !== w || current.height !== h) {
      throw new Error(
        `Baseline size mismatch on ${route} @ ${viewport}px: baseline is ` +
          `${w}×${h}, current render is ${current.width}×${current.height}. ` +
          `A layout change resized the page — review it, then run \`pnpm reseed:visual\` and \`pnpm reseed:visual --promote\`.`,
      );
    }
    const diffPng = new PNG({ width: w, height: h });

    const mismatch = pixelmatch(
      baseline.data,
      current.data,
      diffPng.data,
      w,
      h,
      {
        threshold: 0.1,
      },
    );
    const diffRatio = mismatch / (w * h);

    if (diffRatio > DIFF_THRESHOLD) {
      const diffPath = join(DIFF_DIR, `diff_${name}`);
      writeFileSync(diffPath, PNG.sync.write(diffPng));
      throw new Error(
        `Visual regression on ${route} @ ${viewport}px: ${(diffRatio * 100).toFixed(2)}% pixel diff exceeds ${DIFF_THRESHOLD * 100}% threshold. ` +
          `Diff saved to ${diffPath}. If the change is intended, review the diff, then run \`pnpm reseed:visual\` and \`pnpm reseed:visual --promote\`.`,
      );
    }
  });
}
