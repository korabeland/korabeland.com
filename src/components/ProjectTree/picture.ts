// The home page's finished tree as a still SVG, for the share picture. It is
// built by the code that draws the tree on the page, so the two cannot drift.

import { random } from "./geometry";
import { type Brush, paintLeaf, paintLimb, paintRootTip } from "./paint";
import { type Leaf, PROJECTS, type Shape } from "./scenes";
import {
  heldAngle,
  leafForces,
  leafRadius,
  leafRoom,
  SETTLE,
  settleAlpha,
} from "./tree";

/** What the home page shows at rest with reduced motion: AI Chatbot's "After". */
const FINISHED = PROJECTS[0].steps[PROJECTS[0].steps.length - 1];

const LEAVES = 300;

/** The canvas calls that limbs and leaves are painted with, written as SVG. */
function svgPen() {
  const parts: string[] = [];
  let path = "";
  let transform = "";
  const saved: string[] = [];
  const at = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const add = (paint: string) => {
    const moved = transform && ` transform="${transform.trim()}"`;
    parts.push(`<path d="${path}" ${paint}${moved}/>`);
  };
  const pen = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    beginPath() {
      path = "";
    },
    moveTo(x: number, y: number) {
      path += `M${at(x, y)}`;
    },
    lineTo(x: number, y: number) {
      path += `${path ? "L" : "M"}${at(x, y)}`;
    },
    bezierCurveTo(...[a, b, c, d, x, y]: number[]) {
      path += `C${at(a, b)} ${at(c, d)} ${at(x, y)}`;
    },
    // Only whole circles are painted here.
    arc(x: number, y: number, r: number) {
      path = `M${at(x - r, y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    },
    closePath() {
      path += "Z";
    },
    fill() {
      add(`fill="${pen.fillStyle}"`);
    },
    stroke() {
      add(
        `fill="none" stroke="${pen.strokeStyle}" stroke-width="${pen.lineWidth.toFixed(2)}"`,
      );
    },
    save() {
      saved.push(transform);
    },
    restore() {
      transform = saved.pop() ?? "";
    },
    translate(x: number, y: number) {
      transform += ` translate(${at(x, y)})`;
    },
    rotate(angle: number) {
      transform += ` rotate(${((angle * 180) / Math.PI).toFixed(2)})`;
    },
  };
  return { pen, parts };
}

/** Each leaf near its place, then pushed apart as the page does for a still tree. */
function settle(shape: Shape) {
  const next = random(7);
  const radius = leafRadius(LEAVES);
  const leaves = shape.leaves.map((place: Leaf) => ({
    x: place.x + (next() - 0.5) * 30,
    y: place.y + (next() - 0.5) * 30,
    place,
    state: "held",
    radius: leafRoom(radius, shape.leafScale, place),
    tilt: next() * 2 - 1,
  }));
  const forces = leafForces<(typeof leaves)[number]>(() => shape.hold);
  forces.nodes(leaves);
  for (let done = 0; done < SETTLE; done++) {
    forces.alpha(settleAlpha(done)).tick();
  }
  return { leaves, radius: radius * shape.leafScale };
}

/**
 * The finished tree in the tree's own 700 by 720 units, ground at the bottom.
 * `scale` is the pixels one unit will take, so thin outlines stay a pixel wide.
 * The labels are left to the caller, which has the font.
 */
export function finishedTree(palette: Brush["palette"], scale: number) {
  const shape = FINISHED.shape(LEAVES);
  const { pen, parts } = svgPen();
  // Limbs and leaves only: the willow has no ground, roots, stub or cutoff.
  const brush = {
    c: pen as unknown as CanvasRenderingContext2D,
    palette,
    scale,
  };
  for (const limb of shape.limbs.values()) {
    paintLimb(brush, limb.curve, limb.width, limb.flare ?? 0);
    if (limb.dot) paintRootTip(brush, limb.curve, limb.dot);
  }
  const { leaves, radius } = settle(shape);
  for (const leaf of leaves) {
    const { x, y, place } = leaf;
    const angle = heldAngle(place, leaf);
    paintLeaf(brush, place.kind, { x, y, angle, turned: 1 }, radius);
  }
  return { paths: parts.join(""), labels: FINISHED.labels };
}
