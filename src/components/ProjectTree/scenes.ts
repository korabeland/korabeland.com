// The home page's one tree: what each project's steps say and the shape the tree
// takes for them. The box is 700 by 720 units with the ground along its bottom
// edge, and drawing only scales it, so a shape is the same at every screen size.
//
// Leaves are illustrations, never real counts. Where a caption gives a share, the
// leaves keep to it: inside a range, or as near a figure as whole leaves allow.

import type { Showcase } from "../WorkingSystems/player";
import { along, type Curve, lerp, type Point, random, upTo } from "./geometry";

/** 0 is a solid ink leaf, 1 an empty one, 2 the accent. */
export type LeafKind = 0 | 1 | 2;

export interface Leaf {
  x: number;
  y: number;
  kind: LeafKind;
  /** The branch it climbs to reach its place. */
  branch: number;
  /** A fixed angle, or the point it faces away from. */
  facing: number | Point;
  /** Against the usual size. */
  size?: number;
  /** It has dropped to the ground. */
  fallen?: boolean;
}

export interface Limb {
  curve: Curve;
  /** Thickness at its start and at its end. */
  width: [start: number, end: number];
  /** Extra thickness where a trunk meets the ground. */
  flare?: number;
  /** The trunk it grows from, and how far up. The first trunk's tip by default. */
  parent?: number;
  at?: number;
  /** Radius of an accent dot at its end. */
  dot?: number;
}

export interface Extras {
  ground?: { y: number; from: number; to: number };
  hole?: { x: number; radius: number; depth: number };
  rootBall?: { x: number; y: number; radius: number };
  /** The face of a cut branch. */
  stub?: Point;
  cutoff?: { y: number; from: number; to: number };
}

export interface Shape {
  /** By slot. A limb bends into the one that has its slot in the next shape. */
  limbs: Map<number, Limb>;
  leaves: Leaf[];
  extras: Extras;
  /** Against the usual leaf size. */
  leafScale: number;
  /** How firmly leaves keep to their places. */
  hold: number;
  /** Frames before the limbs start to bend. */
  delay: number;
}

export interface Step {
  name: string;
  /** The caption under the drawing. */
  say: string;
  /** What the finished drawing shows, for a screen reader. */
  alt: string;
  labels: { x: number; y: number; text: string }[];
  shape: (leaves: number) => Shape;
}

/** Limbs of one kind share a run of slots. The second trunk has slot 1. */
export const TRUNK = 0;
export const BOUGH = 2;
export const TWIG = 24;
const ROOT = 60;

const plain = { extras: {}, leafScale: 1, hold: 1, delay: 0 };

/** The first of `count` places spread evenly over an oval, as seeds on a flower. */
function spread(i: number, count: number, rx: number, ry: number): Point {
  const reach = Math.sqrt((i + 0.5) / count);
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(angle) * reach * rx, Math.sin(angle) * reach * ry];
}

const times = <T>(count: number, make: (i: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i));

// AI Chatbot: a willow whose every hanging strand is a chat.

const STRANDS = 22;

const chatbot = (step: "before" | "after") => (count: number) => {
  const strandX = (i: number) => 28 + (i * 644) / (STRANDS - 1);
  const arch = (x: number) => 96 + ((x - 350) / 322) ** 2 * 150;
  const strandLength = (i: number) =>
    300 + ((i * 7) % 5) * 17 - (Math.abs(i - 10.5) < 2 ? 70 : 0);
  const limbs = new Map<number, Limb>([
    [
      TRUNK,
      {
        curve: [350, 724, 344, 600, 362, 440, 350, 300],
        width: [50, 30],
        flare: 86,
      },
    ],
  ]);
  const boughs = [90, 200, 300, 400, 500, 610];
  boughs.forEach((x, i) => {
    limbs.set(BOUGH + i, {
      curve: [
        350,
        lerp(320, 380, Math.abs(i - 2.5) / 2.5),
        350 + (x - 350) * 0.12,
        240,
        lerp(350, x, 0.6),
        arch(x) - 22,
        x,
        arch(x),
      ],
      width: [17, 5],
      at: 0.94,
    });
  });
  for (let i = 0; i < STRANDS; i++) {
    const x = strandX(i);
    const y = arch(x);
    const end = y + strandLength(i);
    limbs.set(TWIG + i, {
      curve: [
        lerp(350, x, 0.9),
        y + 4 - Math.abs(x - 350) * 0.03,
        x,
        y - 10,
        x + 2,
        lerp(y, end, 0.5),
        x,
        end,
      ],
      width: [3.4, 2],
    });
  }

  const leaves = times(count, (k): Leaf => {
    const strand = k % STRANDS;
    const i = Math.floor(k / STRANDS);
    const x = strandX(strand);
    const side = i % 2 ? 1 : -1;
    // 8 of the 22 strands, inside the caption's 20% to 50%.
    const unanswered = strand >= 15 || strand === 4;
    return {
      x: x + side * 5.5,
      y: arch(x) + 8 + ((i + 0.5) * strandLength(strand) * STRANDS) / count,
      kind: unanswered ? (step === "after" ? 2 : 1) : 0,
      branch: BOUGH + Math.floor((strand / STRANDS) * boughs.length),
      facing: Math.PI / 2 - side * 0.42,
    };
  });
  return { ...plain, limbs, leaves, leafScale: 0.86, hold: 3 };
};

// Call Tiering: a tangled crown, three sorted branches, then the lowest is cut.

const TIERS: {
  limb: Limb;
  crown: Point;
  clusters: Point[];
  facing: Point;
}[] = [
  {
    limb: {
      curve: [360, 492, 344, 408, 392, 312, 342, 170],
      width: [30, 9],
      at: 1,
    },
    crown: [338, 136],
    clusters: [
      [-86, 14],
      [0, -18],
      [84, 12],
      [20, 30],
    ],
    facing: [338, 202],
  },
  {
    limb: {
      curve: [361, 452, 368, 362, 476, 384, 548, 336],
      width: [19, 8],
      at: 0.98,
    },
    crown: [556, 322],
    clusters: [
      [-84, -4],
      [-6, -34],
      [78, -8],
      [4, 36],
    ],
    facing: [556, 400],
  },
  {
    limb: {
      curve: [364, 612, 352, 506, 224, 530, 158, 446],
      width: [21, 8],
      at: 0.5,
    },
    crown: [156, 432],
    clusters: [
      [-76, 8],
      [0, -20],
      [74, 6],
      [4, 26],
    ],
    facing: [156, 496.5],
  },
];
/** An illustration, as no page gives the shares: 3, 3 and 4 leads in 10. */
const TIER_OF: LeafKind[] = [0, 1, 2, 2, 1, 0, 2, 1, 0, 2];
/** Where leaves gather while every tier hangs together. */
const TANGLE: Point[] = [
  [268, 146],
  [350, 108],
  [438, 142],
  [186, 216],
  [284, 232],
  [494, 214],
  [110, 300],
  [214, 318],
  [330, 310],
  [436, 296],
  [556, 280],
  [640, 316],
  [30, 404],
  [112, 392],
  [204, 400],
  [512, 374],
  [600, 380],
];

const tiering = (step: "mixed" | "sorted" | "cut") => (count: number) => {
  const next = random(5);
  const limbs = new Map<number, Limb>([
    [
      TRUNK,
      {
        curve: [364, 724, 360, 640, 374, 566, 360, 492],
        width: [46, 30],
        flare: 84,
      },
    ],
  ]);
  TIERS.forEach(({ limb, crown, clusters }, tier) => {
    const last = tier === TIERS.length - 1;
    const slot = TWIG + tier * clusters.length;
    if (step === "cut" && last) {
      limbs.set(BOUGH + tier, {
        ...limb,
        curve: upTo(limb.curve, 0.44),
        width: [21, 15],
      });
      const [x, y] = along(limb.curve, 0.4);
      limbs.set(slot, {
        curve: [x + 4, y, x - 2, y - 16, x - 6, y - 26, x - 20, y - 46],
        width: [5, 2],
      });
      limbs.set(slot + 1, {
        curve: [x - 3, y - 20, x + 2, y - 28, x + 6, y - 34, x + 7, y - 46],
        width: [3.4, 2],
      });
      return;
    }
    limbs.set(BOUGH + tier, limb);
    clusters.forEach(([dx, dy], i) => {
      const [x0, y0] = along(limb.curve, [0.7, 0.84, 0.78, 0.93][i]);
      const [x, y] = [crown[0] + dx, crown[1] + dy];
      const middle = (x0 + x) / 2;
      limbs.set(slot + i, {
        curve: [
          x0,
          y0,
          middle,
          Math.max(y0, y) - 6,
          lerp(middle, x, 0.7),
          y + 14,
          x,
          y,
        ],
        width: [7.5, 2.4],
      });
    });
  });

  const placed = [0, 0, 0];
  const pile = new Map<number, number>();
  const [stubX, stubY] = along(TIERS[2].limb.curve, 0.4);
  const leaves = times(count, (k): Leaf => {
    const kind = TIER_OF[k % TIER_OF.length];
    if (step === "mixed") {
      const [x, y] = TANGLE[Math.floor(next() * TANGLE.length)];
      const branch = y < 200 ? 0 : x < 300 ? 2 : 1;
      return {
        x: lerp(345, x, 0.93) + (next() - 0.5) * 46,
        y: y + (next() - 0.5) * 50,
        kind,
        branch: BOUGH + branch,
        facing: [345, 330],
        size: 1.17,
      };
    }
    const { crown, clusters, facing } = TIERS[kind];
    const i = placed[kind]++;
    const branch = BOUGH + kind;
    if (step === "cut" && kind === 2) {
      if (i < (count < 200 ? 1 : 2)) {
        return {
          x: stubX - 26 + i * 36,
          y: stubY - 52 - i * 2,
          kind,
          branch,
          facing: [stubX, stubY + 10],
        };
      }
      const middle = lerp(-42, 352, (next() + next()) / 2);
      const x = Math.min(322 - next() * 14, Math.max(8 + next() * 20, middle));
      const column = Math.round(x / 17);
      const under = pile.get(column) ?? 0;
      pile.set(column, under + 1);
      return {
        x,
        y: 714 - under * 6.8 - next() * 3,
        kind,
        branch,
        facing:
          (next() - 0.5) * (under ? 2 : 0.5) + (next() > 0.5 ? Math.PI : 0),
        fallen: true,
      };
    }
    const [dx, dy] = clusters[i % clusters.length];
    return { x: crown[0] + dx, y: crown[1] + dy, kind, branch, facing };
  });
  if (step !== "cut") return { ...plain, limbs, leaves };
  const stub = along(TIERS[2].limb.curve, 0.44);
  return { ...plain, limbs, leaves, extras: { stub }, delay: 95 };
};

// Lead Scoring: a pine with ten equal layers and a cutoff.

/** Applicants in every 15 leads of each group. The last two groups hold 1 of the
 * 22, as the study's lowest 19.7% of leads held 4.5% of its applicants. */
const APPLIED = [6, 4, 3, 2, 2, 2, 1, 1, 1, 0];

const scoring = (step: "tiers" | "levels" | "cutoff") => (count: number) => {
  const tiers = step === "tiers";
  const height = (group: number) =>
    tiers
      ? 62 + group * 51 + (group > 2 ? 48 : 0) + (group > 6 ? 48 : 0)
      : 54 + group * 62;
  const reach = (group: number) => 76 + group * 19;
  const limbs = new Map<number, Limb>([
    [
      TRUNK,
      {
        curve: [350, 724, 350, 520, 350, 240, 350, 34],
        width: [38, 7],
        flare: 62,
      },
    ],
  ]);
  APPLIED.forEach((_, group) => {
    const y = height(group);
    [-1, 1].forEach((side, i) => {
      const out = side * reach(group);
      limbs.set(BOUGH + group * 2 + i, {
        curve: [
          350,
          y - 30,
          350 + out * 0.3,
          y - 26,
          350 + out * 0.62,
          y - 8,
          350 + out * 0.9,
          y + 12,
        ],
        width: [8, 3],
        at: 1 - (y - 30) / 724,
      });
    });
  });

  const size = count / APPLIED.length;
  const rows = count < 200 ? 2 : 3;
  const leaves = times(count, (k): Leaf => {
    const group = k % APPLIED.length;
    const i = Math.floor(k / APPLIED.length);
    const row = i % rows;
    const across = Math.ceil((size - row) / rows);
    const column = Math.floor(i / rows) + 0.5 + (row % 2 ? 0.18 : -0.18);
    /** -1 at the left end of the layer, 1 at the right. */
    const u = (column / across) * 2 - 1;
    // 7 shares no factor with a group's size, so each leaf draws its own number.
    const applied = (i * 7 + group * 4) % size < (APPLIED[group] * size) / 15;
    const dropped = step === "cutoff" && group > 7;
    return {
      x: 350 + u * reach(group) * (0.72 + (0.28 * row) / (rows - 1)),
      y:
        height(group) -
        22 +
        (row * (tiers ? 24 : 36)) / (rows - 1) +
        Math.abs(u) * 14,
      kind: applied ? 0 : dropped ? 2 : 1,
      branch: BOUGH + group * 2 + (u > 0 ? 1 : 0),
      facing: Math.PI / 2 - u * 1.05,
    };
  });
  return {
    ...plain,
    limbs,
    leaves,
    extras: step === "cutoff" ? { cutoff: { y: 519, from: 20, to: 680 } } : {},
    leafScale: tiers ? 0.78 : 0.86,
    hold: 3,
  };
};

// AI SMS Pilot: one tree becomes a small one and a large one, 20 to 80.

interface Whole {
  x: number;
  /** Top of its trunk. */
  top: number;
  trunk: [start: number, end: number];
  flare: number;
  boughs: { y: number; reach: number; width: [number, number] };
  crown: { y: number; rx: number; ry: number; facing: number };
}

const TOGETHER: Whole = {
  x: 350,
  top: 440,
  trunk: [44, 27],
  flare: 84,
  boughs: { y: 248, reach: 1.35, width: [12, 4] },
  crown: { y: 226, rx: 208, ry: 190, facing: 366 },
};
const USUAL_TEXTS: Whole = {
  x: 118,
  top: 470,
  trunk: [20, 11],
  flare: 34,
  boughs: { y: 430, reach: 0.62, width: [6, 2.6] },
  crown: { y: 404, rx: 84, ry: 84, facing: 466 },
};
const AI_AGENT: Whole = {
  x: 446,
  top: 400,
  trunk: [40, 25],
  flare: 74,
  boughs: { y: 266, reach: 1.12, width: [12, 4] },
  crown: { y: 232, rx: 196, ry: 182, facing: 356 },
};
const FORK: Point[] = [
  [-1, -0.35],
  [0.05, -0.9],
  [1, -0.4],
  [-0.55, 0.25],
  [0.6, 0.2],
];

const pilot = (step: "together" | "split") => (count: number) => {
  const split = step === "split";
  const limbs = new Map<number, Limb>();
  // The whole tree is both trees in one place, so it can part into them.
  const trees = split ? [USUAL_TEXTS, AI_AGENT] : [TOGETHER, TOGETHER];
  trees.forEach(({ x, top, trunk, flare, boughs }, tree) => {
    const { y, reach, width } = boughs;
    const curve: Curve = [
      x,
      724,
      x - 4 * reach,
      620,
      x + 5 * reach,
      top + 90,
      x,
      top,
    ];
    limbs.set(TRUNK + tree, { curve, width: trunk, flare });
    const lift = Math.min(1, reach);
    FORK.forEach(([dx, dy], i) => {
      const [x0, y0] = along(curve, Math.min(1, 0.72 + i * 0.07));
      const [endX, endY] = [x + dx * 82 * reach, y + dy * 74 * reach];
      limbs.set(BOUGH + tree * FORK.length + i, {
        curve: [
          x0,
          y0,
          x + dx * 10,
          y0 - 50 * lift,
          lerp(x, endX, 0.75),
          endY + 60 * lift,
          endX,
          endY,
        ],
        width,
        parent: TRUNK + tree,
        at: 0.9,
      });
    });
  });

  const placed = [0, 0];
  const leaves = times(count, (k): Leaf => {
    // One leaf in five keeps the usual texts.
    const tree = split && k % 5 !== 2 ? 1 : 0;
    const share = split ? (tree ? 0.8 : 0.2) : 1;
    const { x, crown } = trees[tree];
    const [dx, dy] = spread(placed[tree]++, count * share, crown.rx, crown.ry);
    return {
      x: x + dx,
      y: crown.y + dy,
      kind: split ? (tree ? 2 : 0) : 1,
      branch: BOUGH + tree * FORK.length + (k % FORK.length),
      facing: [x, crown.facing],
    };
  });
  return { ...plain, limbs, leaves };
};

// Relocation Playbook: a tree lifted with its roots, then replanted.

const moving = (step: "lifted" | "planted") => (count: number) => {
  const planted = step === "planted";
  const [x, y] = planted ? [424, 566] : [276, 456];
  const lean = planted ? 0 : -0.07;
  const crown = planted
    ? { y: y - 300, rx: 196, ry: 150 }
    : { y: y - 276, rx: 176, ry: 134 };
  const tilt = (px: number, py: number): Point => {
    const [dx, dy] = [px - x, py - y];
    return [
      x + dx * Math.cos(lean) - dy * Math.sin(lean),
      y + dx * Math.sin(lean) + dy * Math.cos(lean),
    ];
  };
  const tilted = (c: Curve): Curve => [
    ...tilt(c[0], c[1]),
    ...tilt(c[2], c[3]),
    ...tilt(c[4], c[5]),
    ...tilt(c[6], c[7]),
  ];
  const limbs = new Map<number, Limb>([
    [
      TRUNK,
      {
        curve: tilted([x, y + 4, x - 3, y - 70, x + 5, y - 140, x, y - 190]),
        width: [34, 24],
        flare: planted ? 50 : 16,
      },
    ],
  ]);
  const boughs: Point[] = [
    [-1.05, 0.1],
    [-0.55, -0.6],
    [0.1, -0.95],
    [0.7, -0.55],
    [1.08, 0.15],
  ];
  boughs.forEach(([dx, dy], i) => {
    limbs.set(BOUGH + i, {
      curve: tilted([
        x,
        y - 150 - (i % 3) * 16,
        x + dx * 16,
        y - 220,
        x + dx * 90,
        crown.y + dy * 80 + 40,
        x + dx * 128,
        crown.y + dy * 110,
      ]),
      width: [15, 5],
      at: 0.9,
    });
  });
  for (let i = 0; i < 8; i++) {
    /** -1 for the root furthest left, 1 for the one furthest right. */
    const t = (i - 3.5) / 3.5;
    limbs.set(ROOT + i, {
      curve: tilted(
        planted
          ? [
              x + t * 14,
              y - 2,
              x + t * 48,
              y + 34,
              x + t * 120,
              y + 60,
              x + t * 196,
              y + 136 - Math.abs(t) * 52,
            ]
          : [
              x + t * 12,
              y - 2,
              x + t * 62,
              y + 22,
              x + t * 74,
              y + 70,
              x + t * 34,
              y + 100 - Math.abs(t) * 14,
            ],
      ),
      width: [9, 4],
      dot: planted ? 11 : 0,
    });
  }

  const facing = tilt(x, crown.y + 120);
  const leaves = times(count, (k): Leaf => {
    const [dx, dy] = spread(k, count, crown.rx, crown.ry);
    const [leafX, leafY] = tilt(x + dx, crown.y - 14 + dy);
    const branch = BOUGH + (k % boughs.length);
    return { x: leafX, y: leafY, kind: 0, branch, facing };
  });
  const ground = { y: 566, from: 40, to: 660 };
  const [ballX, ballY] = tilt(x, y + 50);
  return {
    ...plain,
    limbs,
    leaves,
    extras: planted
      ? { ground }
      : {
          ground,
          hole: { x: 424, radius: 74, depth: 64 },
          rootBall: { x: ballX, y: ballY, radius: 66 },
        },
    leafScale: 0.96,
  };
};

// In the order the play-through shows them.
export const PROJECTS: Showcase<Step>[] = [
  {
    name: "AI Chatbot",
    href: "/work/ai-chatbot",
    tour: [0, 1],
    steps: [
      {
        name: "Before",
        say: "20% to 50% of chats went unanswered, depending on the team. Empty leaves are those chats. After hours was the gap that mattered.",
        alt: "A weeping tree with hanging strands of leaves. Strands on the left are marked Business hours and are almost all solid. Most strands on the right, marked After hours, are empty outlines.",
        labels: [
          { x: 170, y: 30, text: "Business hours" },
          { x: 530, y: 30, text: "After hours" },
        ],
        shape: chatbot("before"),
      },
      {
        name: "After",
        say: "The chatbot closes the gap. No after-hours chat was missed, and under 5% of its chats needed a person.",
        alt: "The same weeping tree. Every empty leaf has turned yellow, so no strand is empty.",
        labels: [
          { x: 170, y: 30, text: "Business hours" },
          { x: 530, y: 30, text: "After hours" },
        ],
        shape: chatbot("after"),
      },
    ],
  },
  {
    name: "Call Tiering",
    href: "/work/call-tiering",
    tour: [1, 2],
    steps: [
      {
        name: "Call everyone",
        say: "One queue. Everyone gets the same effort, and the backlog keeps growing.",
        alt: "One wide crown with solid, white and yellow leaves mixed together.",
        labels: [],
        shape: tiering("mixed"),
      },
      {
        name: "Sort by intent",
        say: "Each lead is assigned a tier based on intent signals, so the strongest leads are called first.",
        alt: "The crown has separated onto three branches. The top branch is marked Tier 1, called first, the right one Tier 2, called next, and the low left one Tier 3, called last.",
        labels: [
          { x: 338, y: 22, text: "Tier 1, called first" },
          { x: 566, y: 460, text: "Tier 2, called next" },
          { x: 156, y: 558, text: "Tier 3, called last" },
        ],
        shape: tiering("sorted"),
      },
      {
        name: "Focus sales effort on high-intent leads",
        say: "The lowest tier drops away. Calls spent on it fell from about 30% to under 1%, and conversion held.",
        alt: "The lowest branch has been cut back to a stub and its yellow leaves lie on the ground. The other two branches are unchanged.",
        labels: [
          { x: 338, y: 22, text: "Tier 1, called first" },
          { x: 566, y: 460, text: "Tier 2, called next" },
          { x: 120, y: 558, text: "Tier 3, not called" },
        ],
        shape: tiering("cut"),
      },
    ],
  },
  {
    name: "Lead Scoring",
    href: "/work/lead-scoring",
    tour: [1, 2],
    steps: [
      {
        name: "Three tiers",
        say: "Solid leaves are leads who applied. Three tiers were too broad to show where calling should stop.",
        alt: "A pine with three wide tiers of leaves. The top tier has the most solid leaves, but every tier has some.",
        labels: [
          { x: 590, y: 118, text: "Tier 1" },
          { x: 640, y: 330, text: "Tier 2" },
          { x: 60, y: 520, text: "Tier 3" },
        ],
        shape: scoring("tiers"),
      },
      {
        name: "Ten levels",
        say: "Ten equal groups, ranked by chance of applying. Group 1 is the most likely. Solid leaves are leads who applied.",
        alt: "A pine with ten layers of leaves, the same number in each. The top layer has the most solid leaves and the lowest has none.",
        labels: [
          { x: 508, y: 54, text: "Group 1" },
          { x: 52, y: 596, text: "Group 10" },
        ],
        shape: scoring("levels"),
      },
      {
        name: "Find the cutoff",
        say: "In testing, the lowest 19.7% of leads held only 4.5% of the applicants. That is where calling could stop.",
        alt: "A yellow line marked Stop here crosses the pine above its two lowest layers. The leaves below the line have turned yellow, with very few solid ones among them.",
        labels: [
          { x: 508, y: 54, text: "Group 1" },
          { x: 64, y: 500, text: "Stop here" },
        ],
        shape: scoring("cutoff"),
      },
    ],
  },
  {
    name: "AI SMS Pilot",
    href: "/work/ai-sms-pilot",
    tour: [0, 1],
    steps: [
      {
        name: "One group of leads",
        say: "New leads who left a phone number, all waiting for a first text.",
        alt: "One round tree with a full crown of matching white leaves.",
        labels: [],
        shape: pilot("together"),
      },
      {
        name: "Split at random",
        say: "Chance sends 80% of leads to the AI agent. The other 20% keep the usual texts, so any difference can be measured fairly.",
        alt: "The tree has split in two. A small tree with solid leaves is marked Usual texts. A large tree with yellow leaves is marked AI agent.",
        labels: [
          { x: 118, y: 288, text: "Usual texts" },
          { x: 446, y: 16, text: "AI agent" },
        ],
        shape: pilot("split"),
      },
    ],
  },
  {
    name: "Relocation Playbook",
    href: "/lab/relocation-playbook",
    tour: [0, 1],
    steps: [
      {
        name: "Lift it",
        say: "An international move is dozens of problems that depend on each other. Move one and the rest move too.",
        alt: "A tree leans over a hole in the ground, lifted out with its roots balled up under it.",
        labels: [],
        shape: moving("lifted"),
      },
      {
        name: "Replant it",
        say: "Every fact and deadline sits in one plan, checked in a weekly review. The method is now a free, open-source kit.",
        alt: "The same tree stands upright in the ground. Eight roots spread under it, each ending in a yellow dot.",
        labels: [],
        shape: moving("planted"),
      },
    ],
  },
];
