// Shared hero <picture> source builder for ReadingRoom (posts) and CaseStudy
// (projects). heroImage arrives as the bare Keystatic filename; variants live
// next to the source under the collection's fixed public directory and are
// emitted by scripts/gen-hero-variants.ts via predev/prebuild. Srcset/src
// values start at the site root, so a picture loads from any page. The two
// components keep their own `sizes` contracts (620px reading column vs
// 680px case-study column) — only the variant plumbing is shared.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

interface HeroMeta {
  width: number;
  height: number;
  widths: number[];
}

interface HeroPicture {
  avifSrcset: string;
  webpSrcset: string;
  fallbackSrc: string;
  posterSrc: string;
  width: number;
  height: number;
}

export function loadHeroPicture(
  publicDir: string,
  filename: string,
  caller: string,
): HeroPicture {
  const basename = filename.replace(/\.[^./]+$/, "");
  const metaPath = resolve(
    process.cwd(),
    publicDir,
    `${basename}.gen.meta.json`,
  );
  if (!existsSync(metaPath)) {
    throw new Error(
      `${caller}: missing hero variants for "${filename}" (expected ${metaPath}). Run \`pnpm exec tsx scripts/gen-hero-variants.ts\` — see scripts/gen-hero-variants.ts.`,
    );
  }
  const meta: HeroMeta = JSON.parse(readFileSync(metaPath, "utf8"));
  const base = `${publicDir.replace(/^public/, "")}/${basename}`;
  const posterWidth =
    [...meta.widths].sort((a, b) => b - a).find((w) => w <= 960) ??
    Math.min(...meta.widths);
  return {
    avifSrcset: meta.widths
      .map((w) => `${base}.gen.${w}.avif ${w}w`)
      .join(", "),
    webpSrcset: meta.widths
      .map((w) => `${base}.gen.${w}.webp ${w}w`)
      .join(", "),
    fallbackSrc: `${base}.gen.960.png`,
    posterSrc: `${base}.gen.${posterWidth}.webp`,
    width: meta.width,
    height: meta.height,
  };
}
