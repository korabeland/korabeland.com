#!/usr/bin/env tsx
// Says which page pictures a pull request changes, at which window width:
//
//   tsx scripts/report-pictures.ts <before folder> <after folder> <out folder>
//
// Writes report.md and, for each changed picture, its before, after and
// difference picture to the out folder. A difference is news, not a failure:
// intended look changes differ too.

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { comparePictures, type PictureRow, picturesIn } from "./picture-diff";

// Both sides are drawn by the same browser on the same kind of machine, so
// every changed pixel comes from the change itself.
const COUNT_EVERY_PIXEL = { threshold: 0, includeAA: true };

function describeChange({ status, ratio, tallerBy }: PictureRow): string {
  if (status === "identical") return "same";
  if (status === "new" || status === "removed") return status;
  const share = ratio < 0.0001 ? "under 0.01%" : `${(ratio * 100).toFixed(2)}%`;
  if (tallerBy === 0) return share;
  return `${share}, ${Math.abs(tallerBy)} px ${tallerBy > 0 ? "taller" : "shorter"}`;
}

export function reportPictures(
  beforeDir: string,
  afterDir: string,
  outDir: string,
  base = "main",
): string {
  // Without this, a run that took no pictures of the base would call every
  // page new and compare nothing.
  for (const dir of [beforeDir, afterDir]) {
    if (picturesIn(dir).length === 0) {
      throw new Error(`report-pictures: no pictures in ${dir}`);
    }
  }

  mkdirSync(outDir, { recursive: true });
  const rows = comparePictures(beforeDir, afterDir, outDir, COUNT_EVERY_PIXEL);
  const changed = rows.filter((row) => row.status !== "identical");
  for (const { name, status } of changed) {
    if (status !== "new") {
      copyFileSync(join(beforeDir, name), join(outDir, `before_${name}`));
    }
    if (status !== "removed") {
      copyFileSync(join(afterDir, name), join(outDir, `after_${name}`));
    }
  }

  // Pictures are named <page>_<window width>.png.
  const widths = new Set<string>();
  const pages = new Map<string, Map<string, PictureRow>>();
  for (const row of rows) {
    const file = parse(row.name).name;
    const split = file.lastIndexOf("_");
    const page = file.slice(0, split);
    const width = file.slice(split + 1);
    widths.add(width);
    pages.set(page, (pages.get(page) ?? new Map()).set(width, row));
  }
  const columns = [...widths].sort((a, b) => Number(a) - Number(b));

  const lines = ["### Page pictures", ""];
  if (changed.length === 0) {
    lines.push(`All ${rows.length} pictures match ${base}.`);
  } else {
    lines.push(
      `Different from ${base}: ${changed.length} of ${rows.length} pictures. Each cell is the share of the picture that changed.`,
      "",
      `| Page | ${columns.map((width) => `${width} px`).join(" | ")} |`,
      `| --- |${" --- |".repeat(columns.length)}`,
    );
    for (const [page, byWidth] of pages) {
      const cells = [...byWidth.values()];
      if (cells.every((row) => row.status === "identical")) continue;
      const line = columns.map((width) => {
        const row = byWidth.get(width);
        return row ? describeChange(row) : "";
      });
      lines.push(`| ${page} | ${line.join(" | ")} |`);
    }
  }
  return `${lines.join("\n")}\n`;
}

function main(): void {
  const [beforeDir, afterDir, outDir] = process.argv.slice(2);
  if (!beforeDir || !afterDir || !outDir) {
    console.error("report-pictures: pass <before> <after> <out> folders.");
    process.exit(1);
  }
  const report = reportPictures(
    beforeDir,
    afterDir,
    outDir,
    process.env.GITHUB_BASE_REF,
  );
  writeFileSync(join(outDir, "report.md"), report);
  console.log(report);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
