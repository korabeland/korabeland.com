import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PNG } from "pngjs";
import { afterEach, beforeEach, expect, it } from "vitest";
import { reportPictures } from "../scripts/report-pictures";

// Source: every page's picture is to be compared at all four window widths on
// each pull request. The fault this catches: the earlier service named pictures
// by page only, so the widths overwrote each other and a change at phone width
// went unreported while the check stayed green.

const BASELINES = "tests/visual/baselines";
const WIDTHS = [375, 768, 1280, 1920];

let dir: string;
let before: string;
let after: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "report-pictures-"));
  before = join(dir, "before");
  after = join(dir, "after");
  for (const side of [before, after]) {
    mkdirSync(side);
    for (const page of ["notes", "off-trail"]) {
      for (const width of WIDTHS) {
        const name = `${page}_${width}.png`;
        cpSync(join(BASELINES, name), join(side, name));
      }
    }
  }
});
afterEach(() => rmSync(dir, { recursive: true }));

const compare = () => reportPictures(before, after, join(dir, "out"));

it("names the page and the one width that changed", () => {
  const path = join(after, "off-trail_375.png");
  const picture = PNG.sync.read(readFileSync(path));
  // The page has no pure green, so its top half differs in full.
  for (let y = 0; y < Math.floor(picture.height / 2); y++) {
    for (let x = 0; x < picture.width; x++) {
      picture.data.set([0, 255, 0, 255], (y * picture.width + x) * 4);
    }
  }
  writeFileSync(path, PNG.sync.write(picture));

  const report = compare();
  expect(report).toContain("1 of 8 pictures");
  expect(report).toContain("| off-trail | 50.00% | same | same | same |");
  expect(report).not.toContain("| notes |");
});

it("names a page that is missing at one width", () => {
  rmSync(join(after, "notes_768.png"));
  expect(compare()).toContain("| notes | same | removed | same | same |");
});

it("refuses to report when the base branch gave no pictures", () => {
  rmSync(before, { recursive: true });
  expect(compare).toThrow("no pictures");
});
