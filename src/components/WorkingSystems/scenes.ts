// The home page's small machines: what each step says and the shapes its balls
// fall through. Geometry is in stage units and there are only two stages, so a
// scene behaves the same at every screen size; drawing only scales it.
//
// Balls are illustrations. The one count that is real is how many of the 17 CX
// Strategy tubes open, which its captions state.

export type Layout = "wide" | "compact";

/** 0 is a solid ink ball, 1 a ring, 2 the accent. Each also has its own mark. */
export type Group = 0 | 1 | 2;

export interface Bar {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thick: number;
  /** A ramp's top face is the line; a wall and a plate hang from it or centre on it; drawn has no body. */
  kind: "ramp" | "wall" | "plate" | "drawn";
}

export interface Door {
  from: number;
  to: number;
  /** Drawn as a sieve gate. An open door is a plain gap in the ramp. */
  sieve: boolean;
}

export interface Scene {
  W: number;
  H: number;
  /** Floor height. */
  F: number;
  /** Ramp thickness. */
  thick: number;
  /** Ball radius. */
  r: number;
  bars: Bar[];
  /** Plates that hold balls, then drop away at step `release`. */
  pins: Bar[];
  release: number;
  /** Balls already in place when the scene starts. */
  place: { x: number; y: number; group: Group }[];
  /** Balls fed one by one down the ramp; door -1 passes over every door. */
  feed: { group: Group; door: number }[];
  feedEvery: number;
  feedSpeed: number;
  doors: Door[];
  /** Height of the ramp surface at x. */
  rampAt: (x: number) => number;
  /** Text under the floor, one entry per line on the compact stage. */
  labels: { x: number; lines: string[] }[];
  marks: { x: number; y: number; text: string; align: "center" | "right" }[];
}

function stage(layout: Layout) {
  const compact = layout === "compact";
  return {
    compact,
    W: compact ? 390 : 1440,
    H: compact ? 400 : 350,
    F: compact ? 350 : 298,
    thick: compact ? 7 : 10,
  };
}

type Stage = ReturnType<typeof stage>;

const bar = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thick: number,
  kind: Bar["kind"],
): Bar => ({ x1, y1, x2, y2, thick, kind });

const floor = (g: Stage) => bar(-60, g.F, g.W + 60, g.F, g.thick, "drawn");

const wall = (g: Stage, x: number, y: number) =>
  bar(x, y, x, g.F, g.thick, "wall");

/** Spread `count` balls over the groups in the given shares, evenly shuffled. */
function mix(count: number, shares: number[]): Group[] {
  const used = shares.map(() => 0);
  const out: Group[] = [];
  for (let i = 0; i < count; i++) {
    let best = 0;
    let bestScore = -Infinity;
    shares.forEach((share, k) => {
      const score =
        share * (i + 1) - used[k] + Math.sin(i * 2.3 + k * 1.7) * 0.42;
      if (score > bestScore && used[k] < Math.round(share * count)) {
        best = k;
        bestScore = score;
      }
    });
    used[best]++;
    out.push(best as Group);
  }
  return out;
}

type TierMode = "all" | "sort" | "stop";

function tiering(mode: TierMode) {
  return (layout: Layout): Scene => {
    const g = stage(layout);
    const { compact } = g;
    const slope = compact ? 0.12 : 0.085;
    const count = compact ? 66 : 108;
    const left = compact ? 16 : g.W * 0.05;
    const right = g.W - left;
    const binWidth = (right - left) / 3;
    const top = compact ? 78 : 14;
    const doorWidth = compact ? 44 : 120;
    const rampAt = (x: number) => top + (g.W - x) * slope;
    // Tier 1's door is the rightmost, so the ramp reaches it first.
    const gaps = [0, 1, 2].map((i) => {
      const to = right - binWidth * i - binWidth * (compact ? 0.2 : 0.26);
      return { from: to - doorWidth, to };
    });
    const open =
      mode === "all" ? [gaps[1]] : mode === "stop" ? gaps.slice(0, 2) : gaps;

    const bars: Bar[] = [];
    let end = g.W + 90;
    for (const gap of open) {
      bars.push(bar(gap.to, rampAt(gap.to), end, rampAt(end), g.thick, "ramp"));
      end = gap.from;
    }
    bars.push(bar(-80, rampAt(-80), end, rampAt(end), g.thick, "ramp"));
    bars.push(floor(g));
    const drop = [0.3, 0.5, 0.5, 0.3];
    for (let i = 0; i < 4; i++) {
      const x = right - binWidth * i;
      const ramp = rampAt(x);
      // One shared queue overflows a single bin, so its sides stand taller.
      const y =
        mode === "all" && (i === 1 || i === 2)
          ? g.F - (compact ? 168 : 156)
          : ramp + (g.F - ramp) * drop[i];
      bars.push(wall(g, x, y));
    }

    const bin = (i: number) => right - binWidth * (i + 0.5);
    const lines = (short: string[], long: string) => (compact ? short : [long]);
    const third =
      mode === "stop"
        ? lines(["Tier 3", "not called"], "Tier 3, not called")
        : lines(["Tier 3", "last"], "Tier 3, called last");

    return {
      ...g,
      r: compact ? 8.2 : 13,
      bars,
      pins: [],
      release: 0,
      place: [],
      feed: mix(count, [0.27, 0.33, 0.4]).map((group) => ({
        group,
        door: mode === "all" ? 0 : mode === "stop" && group === 2 ? -1 : group,
      })),
      feedEvery: compact ? 8 : 5.5,
      feedSpeed: compact ? -3 : -7,
      doors: open.map((gap) => ({ ...gap, sieve: mode !== "all" })),
      rampAt,
      labels:
        mode === "all"
          ? [
              {
                x: bin(1),
                lines: lines(["One queue"], "One queue for everyone"),
              },
            ]
          : [
              {
                x: bin(0),
                lines: lines(["Tier 1", "first"], "Tier 1, called first"),
              },
              {
                x: bin(1),
                lines: lines(["Tier 2", "next"], "Tier 2, called next"),
              },
              { x: bin(2), lines: third },
            ],
      marks: [],
    };
  };
}

const RAISED = [15, 12, 11];
// Which tubes stay shut is arbitrary; only how many is real.
const SHUT = [
  [4, 13],
  [1, 5, 8, 12, 16],
  [0, 3, 6, 9, 11, 15],
];

function cx(finding: 0 | 1 | 2) {
  return (layout: Layout): Scene => {
    const g = stage(layout);
    const { compact } = g;
    const teams = 17;
    const left = compact ? 12 : g.W * 0.07;
    const right = g.W - left;
    const tube = (right - left) / teams;
    const r = compact ? 8.6 : 19;
    const tubeTop = compact ? 64 : 14;
    const tubeBottom = compact ? 118 : 94;
    const mid = g.W / 2;
    const trayHalf = compact ? 66 : 200;
    const side = compact ? 4 : 7;
    const funnelTop = compact ? 150 : 128;
    const funnelBottom = compact ? 268 : 214;
    const reach = compact ? 30 : 80;
    const shut = SHUT[finding];
    const plate = (i: number) =>
      bar(
        left + tube * i,
        tubeBottom,
        left + tube * (i + 1),
        tubeBottom,
        side,
        "plate",
      );

    const bars: Bar[] = [];
    for (let i = 0; i <= teams; i++) {
      const x = left + tube * i;
      bars.push(bar(x, tubeTop, x, tubeBottom, side, "wall"));
    }
    bars.push(
      ...shut.map(plate),
      bar(
        left - reach,
        funnelTop,
        mid - trayHalf,
        funnelBottom,
        g.thick,
        "ramp",
      ),
      bar(
        mid + trayHalf,
        funnelBottom,
        right + reach,
        funnelTop,
        g.thick,
        "ramp",
      ),
      wall(g, mid - trayHalf, funnelBottom),
      wall(g, mid + trayHalf, funnelBottom),
      floor(g),
    );

    const places = Array.from({ length: teams }, (_, i) => i);
    return {
      ...g,
      r,
      bars,
      pins: places.filter((i) => !shut.includes(i)).map(plate),
      release: 55,
      place: places.map((i) => ({
        x: left + tube * (i + 0.5),
        y: tubeTop - r - 4 - ((i * 7) % 5) * (compact ? 5 : 9),
        group: shut.includes(i) ? 0 : 2,
      })),
      feed: [],
      feedEvery: 0,
      feedSpeed: 0,
      doors: [],
      rampAt: () => 0,
      labels: [{ x: mid, lines: [`${RAISED[finding]} of 17 teams`] }],
      marks: [
        {
          x: compact ? right : mid,
          y: compact ? 30 : -16,
          text: "17 teams",
          align: compact ? "right" : "center",
        },
      ],
    };
  };
}

export interface Step {
  name: string;
  say: string;
  scene: (layout: Layout) => Scene;
}

export interface Project {
  slug: string;
  name: string;
  /** Text alternative for the drawing. */
  alt: string;
  steps: Step[];
  /** The step the play-through shows for this project. */
  tour: number;
}

export const PROJECTS: Project[] = [
  {
    slug: "cx-strategy",
    name: "CX Strategy",
    alt: "17 tubes, one for each team, drop balls down a funnel into one tray.",
    tour: 0,
    steps: [
      {
        name: "One student view",
        say: "I heard from 17 teams. 15 of them raised the same problem: no single view of the student.",
        scene: cx(0),
      },
      {
        name: "Cold handovers",
        say: "12 of the 17 raised cold handovers between teams. Every finding traces back to the people who said it.",
        scene: cx(1),
      },
      {
        name: "Manual work",
        say: "11 of the 17 relied on manual workarounds. The shared problems became one strategy, and leadership approved it.",
        scene: cx(2),
      },
    ],
  },
  {
    slug: "call-tiering",
    name: "Call Tiering",
    alt: "Balls roll down a ramp. Gates drop each one into the bin for its tier.",
    tour: 2,
    steps: [
      {
        name: "Call everyone",
        say: "One queue. Everyone gets the same effort, and the backlog keeps growing.",
        scene: tiering("all"),
      },
      {
        name: "Sort by intent",
        say: "Two questions on the form decide each lead’s tier, so the strongest leads are called first.",
        scene: tiering("sort"),
      },
      {
        name: "Stop calling the lowest",
        say: "The lowest tier rolls past. Calls spent on it fell from about 30% to under 1%, and conversion held.",
        scene: tiering("stop"),
      },
    ],
  },
];
