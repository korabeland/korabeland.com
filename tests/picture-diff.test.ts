import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PNG } from "pngjs";
import { afterEach, describe, expect, it } from "vitest";
import { comparePictures, SCREENSHOT_THRESHOLD } from "../scripts/picture-diff";

type Colour = [number, number, number];

const folders: string[] = [];
afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

/** A folder holding one 100×100 picture with a 10×10 patch, 1% of its area. */
function pictureFolder(background: Colour, patch: Colour): string {
  const picture = new PNG({ width: 100, height: 100 });
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < 100; x++) {
      const colour = x < 10 && y < 10 ? patch : background;
      picture.data.set([...colour, 255], (y * 100 + x) * 4);
    }
  }
  const folder = mkdtempSync(join(tmpdir(), "picture-diff-"));
  folders.push(folder);
  writeFileSync(join(folder, "page.png"), PNG.sync.write(picture));
  return folder;
}

function changedShare(background: Colour, patch: Colour): number {
  const after = pictureFolder(background, patch);
  const [row] = comparePictures(
    pictureFolder(background, background),
    after,
    join(after, "diffs"),
    { threshold: SCREENSHOT_THRESHOLD },
  );
  return row.ratio;
}

describe("local screenshot comparison", () => {
  it.each<[string, Colour, Colour]>([
    ["light grey on white", [255, 255, 255], [228, 228, 228]],
    ["yellow losing strength", [255, 196, 0], [244, 203, 69]],
  ])("counts a faint change: %s", (_name, background, patch) => {
    expect(changedShare(background, patch)).toBe(0.01);
  });
});
