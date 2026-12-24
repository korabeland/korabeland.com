import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { pagesForPart } from "../scripts/lighthouse-part";

// Source: the checks were split into parts on the condition that a new page is
// never skipped. The fault this catches: a page listed in a Lighthouse settings
// file that no part loads, so it could turn slow or inaccessible while every
// check stays green.

const SETTINGS_FILES = [".lighthouserc.json", ".lighthouserc.mobile.json"];
const PARTS = 4;

const copies: string[] = [];
afterEach(() => {
  for (const dir of copies.splice(0)) rmSync(dir, { recursive: true });
});

function readSettings(file: string) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function pagesOfAllParts(dir?: string): string[] {
  return Array.from({ length: PARTS }, (_, index) =>
    pagesForPart(index + 1, PARTS, dir),
  )
    .flat()
    .map(({ settings, url }) => `${settings} ${url}`);
}

describe("Lighthouse parts", () => {
  it("load every page in both settings files exactly once", () => {
    const listed = SETTINGS_FILES.flatMap((file) =>
      readSettings(file).ci.collect.url.map((url: string) => `${file} ${url}`),
    );
    expect(pagesOfAllParts().sort()).toEqual(listed.sort());
  });

  it("load a page added to the settings files", () => {
    const dir = mkdtempSync(join(tmpdir(), "lighthouse-part-"));
    copies.push(dir);
    const added = "http://localhost:4321/work/ai-sms-pilot?shift=night";
    for (const file of SETTINGS_FILES) {
      const settings = readSettings(file);
      settings.ci.collect.url.push(added);
      writeFileSync(join(dir, file), JSON.stringify(settings));
    }
    expect(
      pagesOfAllParts(dir).filter((page) => page.endsWith(` ${added}`)),
    ).toEqual(SETTINGS_FILES.map((file) => `${file} ${added}`));
  });
});
