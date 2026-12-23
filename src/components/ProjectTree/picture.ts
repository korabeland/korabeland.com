// The home page's finished tree as a still SVG, for the share picture. The
// shapes, leaf forces and painting are the page's own; the starting scatter and
// the settling loop are this file's.

import { SvgPen } from "../WorkingSystems/still";
import { random } from "./geometry";
import { type Brush, paintLeaf, paintLimb } from "./paint";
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
  // Two decimals: at one, the share picture's PNG passes the 200 KB budget.
  const pen = new SvgPen(100);
  // Limbs and leaves only: the willow has no ground, roots, stub or cutoff.
  const brush = { c: pen, palette, scale };
  for (const limb of shape.limbs.values()) {
    paintLimb(brush, limb.curve, limb.width, limb.flare ?? 0);
  }
  const { leaves, radius } = settle(shape);
  for (const leaf of leaves) {
    const { x, y, place } = leaf;
    const angle = heldAngle(place, leaf);
    paintLeaf(brush, place.kind, { x, y, angle, turned: 1 }, radius);
  }
  return { paths: pen.elements.join(""), labels: FINISHED.labels };
}
