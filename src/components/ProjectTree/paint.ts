// How each part of the tree looks, in tree units.

import type { Palette } from "../WorkingSystems/draw";
import { along, type Curve, lerp } from "./geometry";
import type { Extras, LeafKind, Step } from "./scenes";

/** The calls limbs and leaves are painted with, which SVG can write down too. */
type ShapePen = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "save"
  | "restore"
  | "translate"
  | "rotate"
  | "beginPath"
  | "arc"
  | "moveTo"
  | "lineTo"
  | "bezierCurveTo"
  | "closePath"
  | "fill"
  | "stroke"
>;

export interface Brush<Pen extends ShapePen = CanvasRenderingContext2D> {
  c: Pen;
  palette: Palette;
  /** Pixels in one tree unit. */
  scale: number;
}

/** Length and width of each kind of leaf, so colour is never the only difference. */
const LEAF: Record<LeafKind, [length: number, width: number]> = {
  0: [1.5, 0.98],
  1: [1.42, 1.22],
  2: [1.62, 0.8],
};

const leafColours = (
  { ink, paper, signal, signalEdge, onSignal }: Palette,
  kind: LeafKind,
) =>
  [
    { fill: ink, edge: ink, vein: paper },
    { fill: paper, edge: ink, vein: ink },
    { fill: signal, edge: signalEdge, vein: onSignal },
  ][kind];

const circle = (c: ShapePen, x: number, y: number, radius: number) => {
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
};

export function readPalette(canvas: HTMLCanvasElement): Palette {
  const style = getComputedStyle(canvas);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    ink: token("--ink"),
    paper: token("--paper"),
    signal: token("--signal"),
    signalEdge: token("--signal-edge"),
    onSignal: token("--on-signal"),
    font: token("--font-body"),
  };
}

export function paintLimb(
  { c, palette }: Brush<ShapePen>,
  curve: Curve,
  [start, end]: [number, number],
  flare: number,
) {
  // The last of a limb that is leaving or has barely grown.
  if (Math.max(start, end) < 0.3) return;
  const sides = 26;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i <= sides; i++) {
    const t = i / sides;
    const [x, y] = along(curve, t);
    const [backX, backY] = along(curve, Math.max(0, t - 0.01));
    const [onX, onY] = along(curve, Math.min(1, t + 0.01));
    const [dx, dy] = [onX - backX, onY - backY];
    const half = (lerp(start, end, t) + flare * Math.exp(-t * 11)) / 2;
    const scale = half / (Math.hypot(dx, dy) || 1);
    left.push([x - dy * scale, y + dx * scale]);
    right.unshift([x + dy * scale, y - dx * scale]);
  }
  c.fillStyle = palette.ink;
  c.beginPath();
  for (const point of [...left, ...right]) c.lineTo(...point);
  c.closePath();
  c.fill();
  circle(c, curve[6], curve[7], end / 2);
  c.fill();
}

export function paintRootTip(
  { c, palette }: Brush,
  curve: Curve,
  radius: number,
) {
  circle(c, curve[6], curve[7], radius);
  c.fillStyle = palette.signal;
  c.fill();
  c.strokeStyle = palette.signalEdge;
  c.lineWidth = 3;
  c.stroke();
}

/** `turned` runs from 0 to 1 while a leaf turns over; it is edge on half way. */
export function paintLeaf(
  { c, palette, scale }: Brush<ShapePen>,
  kind: LeafKind,
  at: { x: number; y: number; angle: number; turned: number },
  radius: number,
) {
  const { fill, edge, vein } = leafColours(palette, kind);
  const [length, width] = LEAF[kind];
  const facing = at.turned > 0 ? Math.abs(1 - 2 * at.turned) : 1;
  const l = radius * length;
  const w = radius * width * Math.max(0.06, facing);
  c.save();
  c.translate(at.x, at.y);
  c.rotate(at.angle);
  c.beginPath();
  c.moveTo(-l, 0);
  c.bezierCurveTo(-l * 0.45, -w * 1.12, l * 0.35, -w * 1.05, l, 0);
  c.bezierCurveTo(l * 0.35, w * 1.05, -l * 0.45, w * 1.12, -l, 0);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = edge;
  // At least a pixel wide, so an empty leaf keeps its outline on a phone.
  c.lineWidth = Math.max(radius * 0.14, 1 / scale);
  c.stroke();
  c.strokeStyle = vein;
  c.lineWidth = radius * 0.1;
  c.beginPath();
  c.moveTo(-l * 0.9, 0);
  c.lineTo(l * 0.55, 0);
  c.stroke();
  c.restore();
}

/** A leaf on its way up the trunk. */
export function paintBud(
  { c, palette }: Brush,
  kind: LeafKind,
  x: number,
  y: number,
) {
  const { fill, edge } = leafColours(palette, kind);
  circle(c, x, y, 6.2);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 1.6;
  c.stroke();
}

/** `shown` runs from 0 to 1 as each part comes and goes. */
export function paintGround(
  { c, palette }: Brush,
  ground: NonNullable<Extras["ground"]>,
  shown: number,
  hole: Extras["hole"],
  open: number,
) {
  const { y, from, to } = ground;
  c.strokeStyle = palette.ink;
  c.lineWidth = 3.4;
  c.lineCap = "round";
  c.globalAlpha = shown;
  c.beginPath();
  if (hole && open > 0) {
    const { x, radius, depth } = hole;
    const bottom = y + depth * 1.3 * open;
    c.moveTo(from, y);
    c.lineTo(x - radius, y);
    c.bezierCurveTo(
      x - radius * 0.8,
      bottom,
      x + radius * 0.8,
      bottom,
      x + radius,
      y,
    );
    c.lineTo(to, y);
  } else {
    const middle = (from + to) / 2;
    c.moveTo(lerp(middle, from, shown), y);
    c.lineTo(lerp(middle, to, shown), y);
  }
  c.stroke();
  c.globalAlpha = 1;
}

export function paintRootBall(
  { c, palette }: Brush,
  { x, y, radius }: NonNullable<Extras["rootBall"]>,
  shown: number,
) {
  c.globalAlpha = shown;
  c.beginPath();
  c.ellipse(x, y, radius, radius * 0.86, 0, 0, Math.PI * 2);
  c.fillStyle = palette.signal;
  c.fill();
  c.strokeStyle = palette.signalEdge;
  c.lineWidth = 5;
  c.stroke();
  c.globalAlpha = 1;
}

export function paintStub(
  { c, palette }: Brush,
  [x, y]: NonNullable<Extras["stub"]>,
  shown: number,
) {
  const radius = 8.5 * shown;
  c.save();
  c.translate(x - 3, y);
  c.rotate(0.12);
  c.fillStyle = palette.ink;
  c.beginPath();
  c.ellipse(0, 0, radius * 0.72, radius * 1.08, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.paper;
  c.beginPath();
  c.ellipse(-1, 0, radius * 0.42, radius * 0.74, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function paintCutoff(
  { c, palette }: Brush,
  { y, from, to }: NonNullable<Extras["cutoff"]>,
  shown: number,
) {
  c.lineCap = "butt";
  for (const [colour, width] of [
    [palette.signalEdge, 9],
    [palette.signal, 5.4],
  ] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(from, y);
    c.lineTo(lerp(from, to, shown), y);
    c.stroke();
  }
}

/** Kept between `left` and `right`, the edges of the canvas. */
export function paintLabels(
  { c, palette }: Brush,
  labels: Step["labels"],
  size: number,
  { left, right }: { left: number; right: number },
  shown: number,
) {
  c.font = `700 ${size}px ${palette.font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size * 0.5;
  c.strokeStyle = palette.paper;
  c.fillStyle = palette.ink;
  c.globalAlpha = shown;
  for (const { x, y, text } of labels) {
    const room = c.measureText(text).width / 2 + 6;
    const middle = Math.min(right - room, Math.max(left + room, x));
    // A paper edge, so a leaf never touches a word.
    c.strokeText(text, middle, y);
    c.fillText(text, middle, y);
  }
  c.globalAlpha = 1;
}
