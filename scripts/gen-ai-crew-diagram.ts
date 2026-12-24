#!/usr/bin/env tsx
// Emit responsive day/night variants from the committed AI crew artwork,
// recoloured to the site's palette on the way.

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp, { type Sharp } from "sharp";

const repoRoot = resolve(process.cwd());
const outputDir = resolve(repoRoot, "public/diagrams");
const shifts = ["day", "dark"] as const;
const layouts = [
  { suffix: "", widths: [680, 1360, 2172] as const },
  { suffix: "-mobile", widths: [375, 750] as const },
] as const;
const maxBytes = 200 * 1024;

type Rgb = readonly [number, number, number];

/* The artwork was drawn on cream and navy with teal lines. `page` and `line`
   follow --paper, --ink and --signal in src/styles/tokens.css: ink lines by day,
   because yellow lines would be too faint on white. `ground` sits just inside
   the artwork's grain so the picture's edge disappears into the page. */
const palette: Record<
  (typeof shifts)[number],
  { ground: Rgb; page: 0 | 255; teal: Rgb; line: Rgb }
> = {
  day: {
    ground: [247, 245, 239],
    page: 255,
    teal: [0, 168, 176],
    line: [17, 17, 17],
  },
  dark: {
    ground: [25, 38, 47],
    page: 0,
    teal: [0, 210, 214],
    line: [255, 210, 31],
  },
};

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

async function recolour(
  file: string,
  shift: (typeof shifts)[number],
  keepNavy: boolean,
): Promise<Sharp> {
  const { ground, page, teal, line } = palette[shift];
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
    const source = [data[i], data[i + 1], data[i + 2]] as const;
    const r = level(source[0], 0);
    const g = level(source[1], 1);
    const b = level(source[2], 2);
    // Teal has green and blue nearly equal. The balance term keeps the blue and
    // green of the Google logo out of the swap.
    const balance = Math.min(g, b) / Math.max(g, b, 1);
    const share =
      clamp((Math.min(g, b) - r) / fullTeal, 1) *
      clamp((balance - 0.7) / 0.15, 1);
    const mapped = [
      r + share * (line[0] - tealR),
      g + share * (line[1] - tealG),
      b + share * (line[2] - tealB),
    ] as const;
    // Navy is bluer than the ground and, unlike the edge of a teal line, has
    // clearly less green than blue. It keeps its own colour, lifted while dark.
    // The floor of 20 leaves out the robot's face, which is darker than the ground.
    const navy = keepNavy
      ? clamp((source[2] - Math.max(source[0], 20) - 20) / 3, 1) *
        clamp((0.88 * source[2] - source[1]) / 2, 1)
      : 0;
    const lift = 36 * (1 - source[2] / 255);
    for (const channel of [0, 1, 2] as const) {
      const kept = source[channel] + lift;
      data[i + channel] = clamp(
        mapped[channel] + navy * (kept - mapped[channel]),
        255,
      );
    }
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
        // Only the phone artwork draws hair and clothes in navy with no outline,
        // so on black they would vanish.
        shift === "dark" && layout.suffix === "-mobile",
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
