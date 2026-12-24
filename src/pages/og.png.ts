import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { APIRoute } from "astro";
import satori from "satori";
import { finishedTree } from "../components/ProjectTree/picture";

// Prerendered by default under `output: "static"` — emitted as a static
// /og.png at build time, so satori + resvg never reach the server function.

// The home page's finished tree beside the name, on the night shift's black. The
// accent is only on the tree's one group that matters.

// Load Atkinson Hyperlegible Next WOFFs once at module init — avoids re-reading on
// each request.
// Keep the Buffers as-is: `.buffer` would hand satori the whole underlying
// (possibly pooled) ArrayBuffer, not just this file's bytes.
const sans400 = readFileSync(
  resolve(
    process.cwd(),
    "node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-normal.woff",
  ),
);
const sans800 = readFileSync(
  resolve(
    process.cwd(),
    "node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-800-normal.woff",
  ),
);

// satori's ReactNode type requires JSX compilation; we pass a compatible vnode
// object and cast via unknown since the runtime shape is correct.
type SatoriInput = Parameters<typeof satori>[0];

/** tokens.css, night shift. */
const NIGHT = {
  paper: "#000000",
  ink: "#f5f5f7",
  signal: "#ffd21f",
  signalEdge: "#ffd21f",
  onSignal: "#111111",
  font: "Atkinson Hyperlegible Next",
};

/** Pixels in one tree unit, and the pixel row the tree stands on. */
const SCALE = 0.76;
const GROUND = 568;
/** Where the tree's 700 by 720 box starts. */
const TREE = { left: 624, top: GROUND - 720 * SCALE };

const text = (style: Record<string, unknown>, children: string) => ({
  type: "div",
  props: {
    style: { fontFamily: NIGHT.font, position: "absolute", ...style },
    children,
  },
});

export const GET: APIRoute = async () => {
  const tree = finishedTree(NIGHT, SCALE);
  // Ending at the ground cuts the trunk's foot flat, as the page's canvas does.
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${GROUND}"><g transform="translate(${TREE.left} ${TREE.top}) scale(${SCALE})">${tree.paths}</g></svg>`;

  const vnode = {
    type: "div",
    props: {
      style: {
        display: "flex",
        width: "1200px",
        height: "630px",
        background: NIGHT.paper,
        position: "relative",
      },
      children: [
        // The ground the tree stands on
        text(
          {
            left: "80px",
            top: `${GROUND}px`,
            width: "1040px",
            height: "1px",
            background: "#2e2e33",
          },
          "",
        ),
        {
          type: "img",
          props: {
            src: `data:image/svg+xml;base64,${Buffer.from(drawing).toString("base64")}`,
            width: 1200,
            height: GROUND,
            style: { position: "absolute", left: 0, top: 0 },
          },
        },
        ...tree.labels.map(({ x, y, text: label }) =>
          text(
            {
              left: `${TREE.left + x * SCALE - 110}px`,
              top: `${TREE.top + y * SCALE - 14}px`,
              width: "220px",
              display: "flex",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: 800,
              color: NIGHT.ink,
              lineHeight: 1.25,
            },
            label,
          ),
        ),
        text(
          {
            left: "80px",
            top: "176px",
            fontSize: "80px",
            fontWeight: 800,
            color: NIGHT.ink,
            letterSpacing: "-0.02em",
            lineHeight: 1,
          },
          "Korab Eland",
        ),
        text(
          {
            left: "80px",
            top: "292px",
            width: "460px",
            fontSize: "36px",
            color: "#a5a5ab",
            lineHeight: 1.35,
          },
          "I turn ambiguous problems into systems that ship.",
        ),
        text(
          { left: "80px", top: "584px", fontSize: "20px", color: "#8e8e94" },
          "korabeland.com",
        ),
      ],
    },
  } as unknown as SatoriInput;

  const svg = await satori(vnode, {
    width: 1200,
    height: 630,
    fonts: [
      {
        name: "Atkinson Hyperlegible Next",
        data: sans400,
        weight: 400,
        style: "normal",
      },
      {
        name: "Atkinson Hyperlegible Next",
        data: sans800,
        weight: 800,
        style: "normal",
      },
    ],
  });

  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } });
  const png = resvg.render().asPng();

  // Copy into a tightly-sized Uint8Array so the body is exactly the PNG bytes.
  // `png.buffer as ArrayBuffer` would expose the underlying (possibly pooled)
  // allocation with trailing bytes — a latent footgun that only works today by
  // accident of non-pooled allocations.
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
};
