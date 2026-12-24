#!/usr/bin/env tsx
// Runs one share of the Lighthouse checks, so CI can spread them over machines
// that work side by side: `tsx scripts/lighthouse-part.ts 2/4`. Needs a prior
// `pnpm build`.
//
// The pages come from the two Lighthouse settings files, so a page added there
// is measured without touching the split.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SETTINGS_FILES = [".lighthouserc.json", ".lighthouserc.mobile.json"];

export interface PageCheck {
  settings: string;
  url: string;
}

export function pagesForPart(
  part: number,
  parts: number,
  dir = process.cwd(),
): PageCheck[] {
  const all = SETTINGS_FILES.flatMap((settings) => {
    const { ci } = JSON.parse(readFileSync(join(dir, settings), "utf8")) as {
      ci: { collect: { url: string[] } };
    };
    return ci.collect.url.map((url) => ({ settings, url }));
  });
  return all.slice(
    Math.floor(((part - 1) * all.length) / parts),
    Math.floor((part * all.length) / parts),
  );
}

function main(): void {
  const [part, parts] = (process.argv[2] ?? "").split("/").map(Number);
  // An unusable or empty share fails: passing would report pages as checked
  // that nothing loaded.
  const pages = part >= 1 && part <= parts ? pagesForPart(part, parts) : [];
  if (pages.length === 0) {
    console.error(
      `lighthouse-part: "${process.argv[2] ?? ""}" holds no pages. Pass <part>/<parts>, with no more parts than pages.`,
    );
    process.exit(1);
  }

  for (const settings of SETTINGS_FILES) {
    const urls = pages.filter((page) => page.settings === settings);
    if (urls.length === 0) continue;
    // `--collect.url` replaces the page list of the settings file; everything
    // else in it, such as the thresholds, still applies.
    const { status } = spawnSync(
      "pnpm",
      [
        "exec",
        "lhci",
        "autorun",
        `--config=${settings}`,
        ...urls.map(({ url }) => `--collect.url=${url}`),
      ],
      { stdio: "inherit" },
    );
    if (status !== 0) process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
