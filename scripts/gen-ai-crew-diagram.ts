#!/usr/bin/env tsx
// Emit responsive day/night variants from the committed AI crew artwork,
// recoloured to the site's palette on the way.

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp, { type Sharp } from "sharp";

const repoRoot = resolve(process.cwd());
const outputDir = resolve(repoRoot, "public/diagrams");
const shifts = ["day", "dark"] as const;
const maxBytes = 200 * 1024;

type Rgb = readonly [number, number, number];
type Shift = (typeof shifts)[number];

// `teal` is the line colour measured in each piece of artwork. A value darker
// than the real one turns the night lines from yellow to a greenish yellow.
const layouts: readonly {
  suffix: string;
  widths: readonly number[];
  teal: Record<Shift, Rgb>;
}[] = [
  {
    suffix: "",
    widths: [1360, 2172],
    teal: { day: [0, 168, 176], dark: [0, 210, 214] },
  },
  {
    suffix: "-mobile",
    widths: [750, 941],
    teal: { day: [0, 168, 176], dark: [0, 247, 252] },
  },
];

/* The artwork was drawn on cream and navy with teal lines. `page` and `line`
   follow --paper, --ink and --signal in src/styles/tokens.css: ink lines by day,
   because yellow lines would be too faint on white. `ground` sits just inside
   the artwork's grain so the picture's edge disappears into the page. */
const palette: Record<Shift, { ground: Rgb; page: 0 | 255; line: Rgb }> = {
  day: {
    ground: [247, 245, 239],
    page: 255,
    line: [17, 17, 17],
  },
  dark: {
    ground: [25, 38, 47],
    page: 0,
    line: [255, 210, 31],
  },
};

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

async function recolour(file: string, shift: Shift, teal: Rgb): Promise<Sharp> {
  const { ground, page, line } = palette[shift];
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const level = (value: number, channel: 0 | 1 | 2) =>
    page === 255
      ? (value * 255) / ground[channel]
      : ((value - ground[channel]) * 255) / (255 - ground[channel]);
  const tealR = level(teal[0], 0);
  const tealG = level(teal[1], 1);
  const tealB = level(teal[2], 2);
  const fullTeal = Math.min(tealG, tealB) - tealR;

  for (let i = 0; i < data.length; i += 3) {
    const r = level(data[i], 0);
    const g = level(data[i + 1], 1);
    const b = level(data[i + 2], 2);
    // Teal has green and blue nearly equal. The balance term keeps the blue and
    // green of the Google logo out of the swap.
    const balance = Math.min(g, b) / Math.max(g, b, 1);
    const share =
      clamp((Math.min(g, b) - r) / fullTeal, 1) *
      clamp((balance - 0.7) / 0.15, 1);
    data[i] = clamp(r + share * (line[0] - tealR), 255);
    data[i + 1] = clamp(g + share * (line[1] - tealG), 255);
    data[i + 2] = clamp(b + share * (line[2] - tealB), 255);
  }

  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 3 },
  });
}

async function encode(
  artwork: Sharp,
  name: string,
  width: number,
  format: "avif" | "webp",
): Promise<Buffer> {
  const qualities =
    format === "avif" ? [50, 42, 34, 26, 20] : [75, 65, 55, 45, 35];
  for (const quality of qualities) {
    const pipeline = artwork
      .clone()
      .resize({ width, withoutEnlargement: true });
    const bytes =
      format === "avif"
        ? await pipeline.avif({ quality, effort: 2 }).toBuffer()
        : await pipeline.webp({ quality, effort: 2 }).toBuffer();
    if (bytes.byteLength <= maxBytes) return bytes;
  }
  throw new Error(
    `gen-ai-crew-diagram: ${name} exceeds ${maxBytes} bytes at ${width}w ${format}`,
  );
}

async function main(): Promise<void> {
  mkdirSync(outputDir, { recursive: true });
  for (const shift of shifts) {
    for (const layout of layouts) {
      const name = `ai-crew-flow-${shift}${layout.suffix}`;
      const artwork = await recolour(
        resolve(repoRoot, `src/assets/${name}.png`),
        shift,
        layout.teal[shift],
      );
      for (const width of layout.widths) {
        for (const format of ["avif", "webp"] as const) {
          const bytes = await encode(artwork, name, width, format);
          writeFileSync(
            resolve(outputDir, `${name}.gen.${width}.${format}`),
            bytes,
          );
        }
      }
    }
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
