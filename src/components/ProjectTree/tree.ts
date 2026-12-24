// Grows the tree, bends it from one shape to the next and moves its leaves.
// d3-force keeps the leaves apart while each finds its place.

import {
  forceCollide,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import type { Drawing } from "../WorkingSystems/player";
import { along, lerp, type Point, random, upTo } from "./geometry";
import {
  type Brush,
  paintBud,
  paintCutoff,
  paintGround,
  paintLabels,
  paintLeaf,
  paintLimb,
  paintRootBall,
  paintRootTip,
  paintStub,
  readPalette,
} from "./paint";
import {
  BOUGH,
  type Extras,
  type Leaf,
  type LeafKind,
  type Limb,
  type Shape,
  type Step,
  TRUNK,
  TWIG,
} from "./scenes";

/** Milliseconds in one frame of movement, whatever the screen's own rate. */
const FRAME = 16.6;
/** Frames a finished shape takes to work out, with nothing shown on the way. */
export const SETTLE = 240;
/** Under this many pixels the canvas is a phone's, and takes half the leaves. */
const PHONE = 520;

interface MovingLeaf extends SimulationNodeDatum {
  x: number;
  y: number;
  /** Its place in the current shape. */
  place: Leaf;
  /** How it looks now. It takes its place's kind half way through turning over. */
  kind: LeafKind;
  /** Runs to 1. Below 0 it waits, so leaves do not turn over all at once. */
  turned: number;
  state: "climbing" | "held" | "waiting" | "falling" | "lying";
  /** When it starts to climb or fall. */
  startsAt: number;
  climbed: number;
  fallen: number;
  fallsFrom: Point;
  /** How much of its size it has reached. */
  grown: number;
  /** Unset until it opens. */
  angle?: number;
  radius: number;
  // Small lasting differences, so no two leaves move alike.
  pace: number;
  side: number;
  tilt: number;
  chance: number;
}

interface MovingLimb {
  from: Required<Limb>;
  to: Required<Limb>;
  now: Required<Limb>;
}

// The share picture settles the same leaves at build time, with no canvas, so
// what decides a finished tree's look is exported.

export const leafRadius = (count: number) => 9.9 * Math.sqrt(300 / count);

/** The space a leaf in its place keeps to itself. */
export const leafRoom = (radius: number, leafScale: number, place: Leaf) =>
  radius * leafScale * (place.size ?? 1.04);

/** A held leaf's angle: away from its branch, never quite the same twice. */
export const heldAngle = (
  { facing }: Leaf,
  { x, y, tilt }: { x: number; y: number; tilt: number },
) =>
  typeof facing === "number"
    ? facing + tilt * 0.12
    : Math.atan2(y - facing[1], x - facing[0]) + tilt * 0.45;

/** d3-force keeps leaves apart while drawing each towards its place. */
export function leafForces<
  T extends SimulationNodeDatum & {
    place: Leaf;
    radius: number;
    state: string;
  },
>(hold: () => number) {
  return forceSimulation<T>()
    .stop()
    .velocityDecay(0.38)
    .force(
      "apart",
      forceCollide<T>((leaf) => leaf.radius)
        .strength(0.8)
        .iterations(2),
    )
    .force(
      "across",
      forceX<T>((leaf) => leaf.place.x).strength((leaf) =>
        leaf.state === "held" ? 0.055 * hold() : 0,
      ),
    )
    .force(
      "up",
      forceY<T>((leaf) => leaf.place.y).strength((leaf) =>
        leaf.state === "held" ? 0.075 * hold() : 0,
      ),
    );
}

/** How hot the simulation runs `done` ticks into settling a still shape. */
export const settleAlpha = (done: number) => Math.max(0.03, 1 - done / 180);

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const whole = (limb: Limb): Required<Limb> => ({
  flare: 0,
  parent: TRUNK,
  at: 1,
  dot: 0,
  ...limb,
});

/** The same limb drawn back into the place it grows from. */
function folded(limb: Required<Limb>): Required<Limb> {
  const [x, y] = limb.curve;
  return {
    ...limb,
    curve: [x, y, x, y, x, y, x, y],
    width: [0, 0],
    flare: 0,
    dot: 0,
  };
}

function between(
  from: Required<Limb>,
  to: Required<Limb>,
  t: number,
): Required<Limb> {
  return {
    ...to,
    curve: to.curve.map((end, i) =>
      lerp(from.curve[i], end, t),
    ) as Limb["curve"],
    width: [
      lerp(from.width[0], to.width[0], t),
      lerp(from.width[1], to.width[1], t),
    ],
    flare: lerp(from.flare, to.flare, t),
    dot: lerp(from.dot, to.dot, t),
  };
}

const nothingShown = () => ({
  ground: 0,
  hole: 0,
  rootBall: 0,
  stub: 0,
  cutoff: 0,
});

export class Tree implements Drawing<Step> {
  private step?: Step;
  private shape!: Shape;
  private limbs = new Map<number, MovingLimb>();
  private leaves: MovingLeaf[] = [];
  /** The current shape's extras, and earlier ones still on their way out. */
  private extras: Extras = {};
  private shown = nothingShown();
  private labelsShown = 0;

  private still = false;
  /** Nothing is painted while a still shape is being worked out. */
  private ready = false;
  private settled = false;
  private moving = false;
  private frame = 0;
  private settling = 0;

  private time = 0;
  private grown = 0;
  private bent = 1;
  private bendsAt = 0;
  private leafScale = 1;
  /** How strongly leaves pull towards their places, cooling to nothing. */
  private heat = 0;
  private pointer?: Point;

  private leafRadius = 0;
  private scale = 1;
  private offset = { x: 0, y: 0 };
  private readonly context: CanvasRenderingContext2D;
  private readonly simulation = leafForces<MovingLeaf>(() => this.shape.hold);

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no 2d canvas");
    this.context = context;
    this.fit();
    new ResizeObserver(() => this.resize()).observe(canvas);
    new MutationObserver(() => this.draw()).observe(document.documentElement, {
      attributeFilter: ["data-time"],
    });
    void document.fonts.ready.then(() => this.draw());
    canvas.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || this.still) return;
      this.pointer = [
        (event.offsetX - this.offset.x) / this.scale,
        (event.offsetY - this.offset.y) / this.scale,
      ];
      if (this.settled) this.wake(0.12);
    });
    canvas.addEventListener("pointerleave", () => {
      if (!this.pointer) return;
      this.pointer = undefined;
      // Without this the leaves cool where they were pushed and leave a hole.
      if (this.settled || this.frame) this.wake(0.5);
    });
  }

  get done() {
    return this.settled || (!this.moving && this.heat < 0.2);
  }

  show(step: Step, still: boolean) {
    const first = this.leaves.length === 0;
    this.step = step;
    this.still = still;
    this.settled = false;
    this.moving = true;
    delete this.canvas.dataset.settled;
    this.stop();
    clearTimeout(this.settling);
    this.settling = 0;
    if (still) {
      this.plant();
      this.settle();
      return;
    }
    this.ready = true;
    if (first) {
      this.plant();
    } else {
      this.grown = 1;
      this.reshape();
    }
    this.wake(1);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  run() {
    if (!this.settled && !this.settling) this.wake(this.heat);
  }

  /** Starts a new tree: finished when still, otherwise as a seed. */
  private plant() {
    const next = random(7);
    const phone = this.onPhone();
    const count = this.leafCount();
    const shape = this.step?.shape(count);
    if (!shape) return;
    this.shape = shape;
    this.leafRadius = leafRadius(count);
    this.time = 0;
    this.grown = this.still ? 1 : 0;
    this.bent = 1;
    this.leafScale = shape.leafScale;
    this.labelsShown = this.still ? 1 : 0;
    this.extras = shape.extras;
    this.shown = nothingShown();
    for (const part of Object.keys(shape.extras) as (keyof Extras)[]) {
      this.shown[part] = 1;
    }
    this.limbs = new Map(
      [...shape.limbs].map(([slot, limb]) => {
        const now = whole(limb);
        return [slot, { from: now, to: now, now }];
      }),
    );
    this.leaves = shape.leaves.map((place) => ({
      x: place.x,
      y: place.y,
      place,
      kind: place.kind,
      turned: 1,
      state: this.still ? (place.fallen ? "lying" : "held") : "climbing",
      startsAt: 0,
      climbed: 0,
      fallen: 1,
      fallsFrom: [place.x, place.y],
      grown: this.still ? 1 : 0,
      radius: 0,
      pace: 0.9 + next() * 0.5,
      side: next() * 2 - 1,
      tilt: next() * 2 - 1,
      chance: next(),
    }));
    this.leaves.forEach((leaf, i) => {
      if (leaf.state === "climbing") {
        leaf.startsAt = 34 + i * (phone ? 1.05 : 0.52) + next() * 8;
        this.climb(leaf);
      } else if (leaf.state === "lying") {
        this.pin(leaf);
      } else {
        leaf.x += (next() - 0.5) * 30;
        leaf.y += (next() - 0.5) * 30;
      }
    });
    this.refreshForces();
  }

  /** Points every limb and leaf at the new step's shape. */
  private reshape() {
    const shape = this.step?.shape(this.leaves.length);
    if (!shape) return;
    this.shape = shape;
    this.bent = 0;
    this.bendsAt = this.time + shape.delay;
    this.labelsShown = 0;
    this.extras = { ...this.extras, ...shape.extras };
    for (const slot of new Set([...this.limbs.keys(), ...shape.limbs.keys()])) {
      const now = this.limbs.get(slot)?.now;
      const goal = shape.limbs.get(slot);
      const to = goal ? whole(goal) : now && folded(now);
      const from = now ?? (to && folded(to));
      if (from && to) this.limbs.set(slot, { from, to, now: from });
    }
    this.leaves.forEach((leaf, i) => {
      const place = shape.leaves[i];
      leaf.place = place;
      leaf.turned = place.kind === leaf.kind ? 1 : -0.2 - leaf.chance * 0.9;
      if (leaf.state === "climbing") return;
      if (!place.fallen) {
        leaf.state = "held";
        leaf.fx = leaf.fy = null;
      } else if (leaf.state !== "lying") {
        leaf.state = "waiting";
        leaf.startsAt =
          this.time + 6 + leaf.chance * 70 + (shape.delay ? 60 : 0);
        this.pin(leaf);
      }
    });
    this.refreshForces();
  }

  /** Works a still shape out in short slices, so the page stays responsive. */
  private settle() {
    this.ready = false;
    let done = 0;
    const slice = () => {
      const until = performance.now() + 10;
      while (done < SETTLE && performance.now() < until) {
        this.simulation.alpha(settleAlpha(done)).tick();
        done++;
      }
      if (done < SETTLE) {
        this.settling = window.setTimeout(slice, 0);
        return;
      }
      this.settling = 0;
      for (const leaf of this.leaves) leaf.angle = this.aim(leaf);
      this.ready = true;
      this.finish();
    };
    slice();
  }

  private finish() {
    this.settled = true;
    this.draw();
    this.canvas.dataset.settled = "";
  }

  private wake(heat: number) {
    this.heat = Math.max(this.heat, heat);
    this.settled = false;
    if (this.frame) return;
    let last = performance.now();
    let owed = 0;
    const tick = (now: number) => {
      owed += Math.min(50, now - last);
      last = now;
      for (let i = 0; i < 3 && owed >= FRAME; i++, owed -= FRAME) {
        this.advance();
      }
      if (!this.moving && this.heat < 0.02) {
        this.frame = 0;
        this.finish();
        return;
      }
      this.draw();
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** One frame of movement. */
  private advance() {
    this.time++;
    const wasMoving = this.moving;
    this.moving = false;
    this.grow();
    this.bend();
    this.revealExtras();
    for (const leaf of this.leaves) this.moveLeaf(leaf);
    // Forces read a leaf's place and size only when they are set up.
    if (this.moving ? this.time % 4 === 0 : wasMoving) this.refreshForces();
    this.simulation.alpha(this.heat).tick();
    for (const leaf of this.leaves) this.turnLeaf(leaf);
    this.heat = this.moving ? Math.max(this.heat, 0.55) : this.heat * 0.972;
  }

  private grow() {
    if (this.grown === 1) return;
    this.grown = Math.min(1, this.grown + 1 / 50);
    this.moving = true;
  }

  private bend() {
    if (this.bent === 1) return;
    this.moving = true;
    if (this.time <= this.bendsAt) return;
    this.bent = Math.min(1, this.bent + 1 / 58);
    for (const [slot, limb] of this.limbs) {
      limb.now = between(limb.from, limb.to, ease(this.bent));
      if (this.bent === 1 && !this.shape.limbs.has(slot)) {
        this.limbs.delete(slot);
      }
    }
  }

  private revealExtras() {
    for (const part of Object.keys(this.shown) as (keyof Extras)[]) {
      const goal = this.shape.extras[part] ? 1 : 0;
      const shown = this.shown[part];
      if (shown === goal) continue;
      this.moving = true;
      // A new part waits for its limbs. The root ball travels with the roots.
      if (goal && this.bent <= (part === "rootBall" ? 0.3 : 0.75)) continue;
      this.shown[part] = clamp(shown + (goal ? 1 / 28 : -1 / 16));
    }
    const { leafScale } = this.shape;
    this.leafScale =
      Math.abs(this.leafScale - leafScale) < 0.004
        ? leafScale
        : lerp(this.leafScale, leafScale, 0.06);
    const labels = this.grown === 1 && this.bent >= 0.75 ? 1 : 0;
    this.labelsShown = lerp(this.labelsShown, labels, 0.16);
  }

  private moveLeaf(leaf: MovingLeaf) {
    if (leaf.turned < 1) {
      this.moving = true;
      leaf.turned = Math.min(1, leaf.turned + 1 / 26);
      if (leaf.turned >= 0.5) leaf.kind = leaf.place.kind;
    }
    if (leaf.state === "held") {
      if (leaf.grown < 1) {
        this.moving = true;
        leaf.grown = Math.min(1, leaf.grown + 0.035);
      }
      this.brushAside(leaf);
      return;
    }
    if (leaf.state === "lying") return;
    this.moving = true;
    if (this.time <= leaf.startsAt) return;
    if (leaf.state === "climbing") {
      leaf.climbed = Math.min(1, leaf.climbed + 0.0165 * leaf.pace);
      this.climb(leaf);
      if (leaf.climbed < 1) return;
      leaf.grown = 0.05;
      leaf.state = leaf.place.fallen ? "waiting" : "held";
      if (leaf.state === "held") leaf.fx = leaf.fy = null;
      return;
    }
    if (leaf.state === "waiting") {
      leaf.state = "falling";
      leaf.grown = 1;
      leaf.fallen = 0;
      leaf.fallsFrom = [leaf.x, leaf.y];
      return;
    }
    leaf.fallen = Math.min(1, leaf.fallen + 0.0105 * leaf.pace);
    const { fallen, fallsFrom, place } = leaf;
    const swing =
      Math.sin(fallen * Math.PI * 2 * (1.2 + leaf.chance)) *
      30 *
      (1 - fallen) *
      Math.sign(leaf.side);
    leaf.x = lerp(fallsFrom[0], place.x, fallen) + swing;
    leaf.y = lerp(
      fallsFrom[1],
      place.y,
      fallen * fallen * 0.55 + fallen * 0.45,
    );
    this.pin(leaf);
    if (fallen === 1) leaf.state = "lying";
  }

  /** The leaves' own movement carries it, and nothing pushes it off course. */
  private pin(leaf: MovingLeaf) {
    leaf.fx = leaf.x;
    leaf.fy = leaf.y;
  }

  /** Up the trunk, then out along the leaf's own branch. */
  private climb(leaf: MovingLeaf) {
    const branch = this.limbs.get(leaf.place.branch)?.now;
    const trunk = this.limbs.get(branch?.parent ?? TRUNK)?.now;
    if (!branch || !trunk) return;
    const { climbed } = leaf;
    const [x, y] =
      climbed < 0.5
        ? along(trunk.curve, climbed * 2 * branch.at)
        : along(branch.curve, climbed * 2 - 1);
    leaf.x = x + leaf.side * lerp(9, 3, climbed);
    leaf.y = y;
    this.pin(leaf);
  }

  private brushAside(leaf: MovingLeaf) {
    if (!this.pointer) return;
    const dx = leaf.x - this.pointer[0];
    const dy = leaf.y - this.pointer[1];
    const distance = Math.hypot(dx, dy) || 1;
    if (distance > 62) return;
    const push = ((62 - distance) / 62) * 1.7;
    leaf.vx = (leaf.vx ?? 0) + (dx / distance) * push;
    leaf.vy = (leaf.vy ?? 0) + (dy / distance) * push;
  }

  private turnLeaf(leaf: MovingLeaf) {
    if (leaf.state === "climbing") return;
    const aim = this.aim(leaf);
    const angle = leaf.angle ?? aim;
    const turn = Math.atan2(Math.sin(aim - angle), Math.cos(aim - angle));
    leaf.angle = angle + turn * (leaf.state === "held" ? 0.12 : 1);
  }

  /** Away from its branch, or fluttering as it falls. */
  private aim(leaf: MovingLeaf): number {
    const { facing } = leaf.place;
    if (leaf.state === "waiting") return leaf.angle ?? 0;
    if (leaf.state === "held" || typeof facing !== "number") {
      return heldAngle(leaf.place, leaf);
    }
    const flutter = Math.sin(leaf.fallen * 9 + leaf.chance * 6) * 1.6;
    return facing + (1 - leaf.fallen) * flutter;
  }

  private refreshForces() {
    for (const leaf of this.leaves) {
      const { place, state, grown } = leaf;
      const far = Math.hypot(leaf.x - place.x, leaf.y - place.y) > 90;
      // A leaf crossing the tree slips between the others.
      leaf.radius =
        state === "held"
          ? leafRoom(this.leafRadius, this.leafScale, place) *
            grown *
            (far ? 0.3 : 1)
          : 0;
    }
    this.simulation.nodes(this.leaves);
  }

  private onPhone() {
    return this.canvas.clientWidth < PHONE;
  }

  private leafCount() {
    return this.onPhone() ? 150 : 300;
  }

  private fit() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const density = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = width * density;
    this.canvas.height = height * density;
    // The box is 700 by 720; the rest is room for labels and wide leaves.
    this.scale = Math.min(width / (this.onPhone() ? 736 : 760), height / 742);
    this.offset = {
      x: (width - 700 * this.scale) / 2,
      y: height - 720 * this.scale,
    };
  }

  private resize() {
    this.fit();
    if (!this.step) return;
    if (this.leafCount() === this.leaves.length) this.draw();
    // A phone's tree has its own leaves; show the new one finished.
    else this.show(this.step, true);
  }

  private draw() {
    const { context: c, canvas, scale, offset } = this;
    if (!this.step || !this.ready) return;
    const density = canvas.width / (canvas.clientWidth || canvas.width);
    const brush: Brush = { c, palette: readPalette(canvas), scale };

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(
      density * scale,
      0,
      0,
      density * scale,
      density * offset.x,
      density * offset.y,
    );
    this.drawBehind(brush);
    for (const [slot, limb] of this.limbs) this.drawLimb(brush, slot, limb.now);
    const { stub, cutoff } = this.extras;
    if (stub && this.shown.stub > 0) paintStub(brush, stub, this.shown.stub);
    for (const leaf of this.leaves) this.drawLeaf(brush, leaf);
    if (this.labelsShown > 0.02) {
      // Labels keep one size on screen whatever the tree is scaled to.
      const size = (this.onPhone() ? 14 : 17) / scale;
      const edges = { left: -offset.x / scale, right: 700 + offset.x / scale };
      paintLabels(brush, this.step.labels, size, edges, this.labelsShown);
    }
    // After the labels, whose paper edges would nick the line.
    if (cutoff && this.shown.cutoff > 0) {
      paintCutoff(brush, cutoff, ease(this.shown.cutoff));
    }
  }

  private drawBehind(brush: Brush) {
    const { ground, hole, rootBall } = this.extras;
    const { shown } = this;
    if (ground && shown.ground > 0) {
      paintGround(brush, ground, shown.ground, hole, shown.hole);
    }
    if (rootBall && shown.rootBall > 0) {
      paintRootBall(brush, rootBall, shown.rootBall);
    }
  }

  private drawLimb(brush: Brush, slot: number, limb: Required<Limb>) {
    // The trunk comes up first, then boughs, then everything they carry.
    const [from, length] =
      slot < BOUGH ? [0, 0.45] : slot < TWIG ? [0.35, 0.4] : [0.65, 0.35];
    const grown = ease(clamp((this.grown - from) / length));
    if (grown <= 0.01) return;
    const [start, end] = limb.width;
    const curve = grown < 1 ? upTo(limb.curve, grown) : limb.curve;
    const width: [number, number] = [start, lerp(start, end, grown)];
    paintLimb(brush, curve, width, limb.flare * grown);
    if (limb.dot && grown === 1) paintRootTip(brush, limb.curve, limb.dot);
  }

  private drawLeaf(brush: Brush, leaf: MovingLeaf) {
    const { x, y, kind, state, turned, angle = 0 } = leaf;
    if (state === "climbing") {
      if (leaf.climbed > 0) paintBud(brush, kind, x, y);
      return;
    }
    const radius = this.leafRadius * this.leafScale * leaf.grown;
    paintLeaf(brush, kind, { x, y, angle, turned }, radius);
  }
}
