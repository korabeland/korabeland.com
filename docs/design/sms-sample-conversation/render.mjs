// Renders index.html into the sample conversation GIF and its still frame.
//
//   node docs/design/sms-sample-conversation/render.mjs
//
// Needs the repo's dev dependencies (Playwright and its Chromium) and ffmpeg
// on the PATH. Writes into public/figures/ai-sms-pilot/. The GIF is 15 seconds
// at 10 frames per second. The PNG is the final frame, served instead of the
// GIF to visitors who ask for reduced motion.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "../../../public/figures/ai-sms-pilot");
const FPS = 10;
const SCALE = 2;
const COLORS = 24;
const STILL_AT = 14.5;
const BUDGET_BYTES = 200 * 1024;

mkdirSync(outDir, { recursive: true });
const work = mkdtempSync(join(outDir, ".sms-sample-"));
const still = join(work, "sample-conversation-still.png");
const gif = join(work, "sample-conversation.gif");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 576 },
    deviceScaleFactor: SCALE,
  });
  await page.goto(pathToFileURL(join(here, "index.html")).href);
  await page.evaluate(() => document.fonts.ready);
  const total = await page.evaluate(() => window.TOTAL);
  const frames = Math.round(total * FPS);
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.setT(t), i / FPS);
    await page.screenshot({
      path: join(work, `f${String(i).padStart(4, "0")}.png`),
    });
  }
  await page.evaluate((t) => window.setT(t), STILL_AT);
  await page.screenshot({ path: still });
} finally {
  await browser.close();
}

const palette = join(work, "palette.png");
const input = ["-framerate", String(FPS), "-i", join(work, "f%04d.png")];
execFileSync("ffmpeg", [
  "-y",
  ...input,
  "-vf",
  `palettegen=max_colors=${COLORS}:stats_mode=full`,
  palette,
]);
execFileSync("ffmpeg", [
  "-y",
  ...input,
  "-i",
  palette,
  "-lavfi",
  "paletteuse=dither=none:diff_mode=rectangle",
  "-loop",
  "1",
  gif,
]);
renameSync(still, join(outDir, "sample-conversation-still.png"));
renameSync(gif, join(outDir, "sample-conversation.gif"));
rmSync(work, { recursive: true, force: true });

const kb = (p) => (statSync(p).size / 1024).toFixed(0);
console.log(
  `gif ${kb(join(outDir, "sample-conversation.gif"))} KB, still ${kb(join(outDir, "sample-conversation-still.png"))} KB`,
);
if (statSync(join(outDir, "sample-conversation.gif")).size > BUDGET_BYTES) {
  console.warn(`gif is over the ${BUDGET_BYTES / 1024} KB delivery budget`);
}
