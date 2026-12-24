// Compares two folders of page pictures, file by file. `pnpm reseed:visual`
// and CI's picture comparison (scripts/report-pictures.ts) both use it.

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

export interface PictureRow {
  name: string;
  status: "identical" | "differs" | "resized" | "new" | "removed";
  /** Share of pixels that differ, 0 to 1. */
  ratio: number;
  /** How much taller the page became, in pixels. */
  tallerBy: number;
}

export function picturesIn(dir: string): string[] {
  return existsSync(dir)
    ? readdirSync(dir).filter((file) => file.endsWith(".png"))
    : [];
}

function padTo(picture: PNG, width: number, height: number): PNG {
  if (picture.width === width && picture.height === height) return picture;
  const padded = new PNG({ width, height });
  PNG.bitblt(picture, padded, 0, 0, picture.width, picture.height, 0, 0);
  return padded;
}

/**
 * Writes an overlay named `diff_<name>` for every picture that differs. By
 * default pixelmatch leaves out pixels it takes for edge smoothing; `includeAA`
 * counts them.
 */
export function comparePictures(
  beforeDir: string,
  afterDir: string,
  diffDir: string,
  options: { threshold: number; includeAA?: boolean },
): PictureRow[] {
  mkdirSync(diffDir, { recursive: true });
  const names = new Set([...picturesIn(beforeDir), ...picturesIn(afterDir)]);
  return [...names].sort().map((name): PictureRow => {
    const beforePath = join(beforeDir, name);
    const afterPath = join(afterDir, name);
    if (!existsSync(beforePath)) {
      return { name, status: "new", ratio: 1, tallerBy: 0 };
    }
    if (!existsSync(afterPath)) {
      return { name, status: "removed", ratio: 1, tallerBy: 0 };
    }
    const beforeFile = readFileSync(beforePath);
    const afterFile = readFileSync(afterPath);
    const identical: PictureRow = {
      name,
      status: "identical",
      ratio: 0,
      tallerBy: 0,
    };
    // Most pictures match, and comparing bytes first saves decoding them.
    if (beforeFile.equals(afterFile)) return identical;

    const before = PNG.sync.read(beforeFile);
    const after = PNG.sync.read(afterFile);
    const width = Math.max(before.width, after.width);
    const height = Math.max(before.height, after.height);
    const diff = new PNG({ width, height });
    const mismatch = pixelmatch(
      padTo(before, width, height).data,
      padTo(after, width, height).data,
      diff.data,
      width,
      height,
      options,
    );
    const resized =
      before.width !== after.width || before.height !== after.height;
    if (mismatch === 0 && !resized) return identical;
    writeFileSync(join(diffDir, `diff_${name}`), PNG.sync.write(diff));
    return {
      name,
      status: resized ? "resized" : "differs",
      ratio: mismatch / (width * height),
      tallerBy: after.height - before.height,
    };
  });
}
