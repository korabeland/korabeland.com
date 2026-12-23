// The home page's small machines: what each step says and the shapes its balls
// fall through. Geometry is in stage units and there are only two stages, so a
// scene behaves the same at every screen size; drawing only scales it.
//
// Balls are illustrations, never real counts. A share a caption gives, such as
// 20% to 50% unanswered, is a range the balls stay inside.

export type Layout = "wide" | "compact";

/** 0 is a solid ink ball, 1 a ring, 2 the accent. Each also has its own mark. */
export type Group = 0 | 1 | 2;

export interface Bar {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thick: number;
  /** A ramp's top face is the line; a wall centres on it; drawn has no body. A plank is a ramp in the accent. */
  kind: "ramp" | "plank" | "wall" | "drawn";
}

interface Door {
  from: number;
  to: number;
  /** Open is a plain gap. A sieve and a flap are floor to every ball but their own. */
  kind: "open" | "sieve" | "flap";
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
  /** Balls fed one by one down the ramp; door -1 passes over every door. */
  feed: { group: Group; door: number }[];
  feedEvery: number;
  feedSpeed: number;
  doors: Door[];
  /** Height of the ramp surface at x. */
  rampAt: (x: number) => number;
  /** Text under the floor, one entry per line on the compact stage. */
  labels: { x: number; lines: string[] }[];
  marks: { x: number; y: number; text: string }[];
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

/** A ramp falling to the left across the stage, broken by gaps listed right to left. */
function ramp(
  g: Stage,
  rampAt: (x: number) => number,
  gaps: { from: number; to: number }[],
): Bar[] {
  const bars: Bar[] = [];
  let end = g.W + 90;
  for (const gap of gaps) {
    bars.push(bar(gap.to, rampAt(gap.to), end, rampAt(end), g.thick, "ramp"));
    end = gap.from;
  }
  bars.push(bar(-80, rampAt(-80), end, rampAt(end), g.thick, "ramp"));
  return bars;
}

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

    const bars = [...ramp(g, rampAt, open), floor(g)];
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
      feed: mix(count, [0.27, 0.33, 0.4]).map((group) => ({
        group,
        door: mode === "all" ? 0 : mode === "stop" && group === 2 ? -1 : group,
      })),
      feedEvery: compact ? 8 : 5.5,
      feedSpeed: compact ? -3 : -7,
      doors: open.map((gap) => ({
        ...gap,
        kind: mode === "all" ? "open" : "sieve",
      })),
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

function chatbot(after: boolean) {
  return (layout: Layout): Scene => {
    const g = stage(layout);
    const { compact } = g;
    const slope = compact ? 0.12 : 0.085;
    const count = compact ? 36 : 60;
    const left = compact ? 14 : g.W * 0.05;
    const right = g.W - left;
    const width = right - left;
    const top = compact ? 84 : 14;
    const rampAt = (x: number) => top + (g.W - x) * slope;

    const missedEdge = right - width * 0.42;
    const advisorEdge = missedEdge - (compact ? 64 : 150);
    const edges = [right, missedEdge, ...(after ? [advisorEdge] : []), left];

    const gapFrom = right - width * 0.31;
    const gap = { from: gapFrom, to: gapFrom + (compact ? 48 : 120) };
    const advisorTo = missedEdge - (compact ? 14 : 34);
    const advisor = { from: advisorTo - (compact ? 36 : 86), to: advisorTo };
    const lastFrom = left + width * 0.2;
    const last = { from: lastFrom, to: lastFrom + (compact ? 52 : 130) };

    // Solid balls are chats that came in after hours: two in every five.
    const afterHours = (i: number) => i % 9 > 4 && !(i % 9 === 5 && i % 18 > 9);
    const daytimeMissed = compact ? 1 : 2;
    let nights = Math.round(count * 0.35) - daytimeMissed;
    let days = daytimeMissed;
    const toAdvisor = compact ? [17] : [16, 43];
    const feed = Array.from({ length: count }, (_, i) => {
      const night = afterHours(i);
      let door = 1;
      if (after) door = toAdvisor.includes(i) ? 0 : 1;
      else if (night && nights > 0) {
        nights--;
        door = 0;
      } else if (!night && i % 27 === 3 && days > 0) {
        days--;
        door = 0;
      }
      return { group: (night ? 0 : 1) as Group, door };
    });

    const middle = (i: number) => (edges[i] + edges[i + 1]) / 2;
    const bars = [
      ...ramp(g, rampAt, after ? [gap, advisor, last] : [gap, last]),
      floor(g),
      ...edges.map((x) => {
        const drop = x === left ? 0.02 : 0.42;
        return wall(g, x, rampAt(x) + (g.F - rampAt(x)) * drop);
      }),
    ];
    if (after) {
      bars.push(
        bar(
          gap.from,
          rampAt(gap.from),
          gap.to,
          rampAt(gap.to),
          g.thick,
          "plank",
        ),
      );
    }

    return {
      ...g,
      r: compact ? 9 : 14,
      bars,
      feed,
      feedEvery: compact ? 10 : 8,
      feedSpeed: compact ? -3.2 : -7.5,
      doors: [
        { ...(after ? advisor : gap), kind: "flap" },
        { ...last, kind: "open" },
      ],
      rampAt,
      labels: after
        ? [
            {
              x: middle(0),
              lines: compact
                ? ["None missed", "after hours"]
                : ["None missed after hours"],
            },
            { x: middle(1), lines: [compact ? "Advisor" : "To an advisor"] },
            {
              x: middle(2),
              lines: compact
                ? ["Answered", "by the chatbot"]
                : ["Answered by the chatbot"],
            },
          ]
        : [
            { x: middle(0), lines: ["Missed"] },
            { x: middle(1), lines: ["Answered"] },
          ],
      marks: after
        ? [
            {
              x: (gap.from + gap.to) / 2,
              y: rampAt(gap.to) - (compact ? 34 : 46),
              text: "Chatbot",
            },
          ]
        : [],
    };
  };
}

interface Step {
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
  /** The steps the play-through shows for this project, in order. */
  tour: number[];
}

export const PROJECTS: Project[] = [
  {
    slug: "ai-chatbot",
    name: "AI Chatbot",
    alt: "Balls roll down a ramp with a gap in it. A yellow plank marked Chatbot closes the gap.",
    tour: [0, 1],
    steps: [
      {
        name: "Before",
        say: "20% to 50% of chats went unanswered, depending on the team. Solid balls came in after hours, the gap that mattered.",
        scene: chatbot(false),
      },
      {
        name: "After",
        say: "The chatbot closes the gap. No after-hours chat was missed, and under 5% of its chats needed a person.",
        scene: chatbot(true),
      },
    ],
  },
  {
    slug: "call-tiering",
    name: "Call Tiering",
    alt: "Balls roll down a ramp. Gates drop each one into the bin for its tier.",
    tour: [2],
    steps: [
      {
        name: "Call everyone",
        say: "One queue. Everyone gets the same effort, and the backlog keeps growing.",
        scene: tiering("all"),
      },
      {
        name: "Sort by intent",
        say: "Each lead is assigned a tier based on intent signals, so the strongest leads are called first.",
        scene: tiering("sort"),
      },
      {
        name: "Focus sales effort on high-intent leads",
        say: "The lowest tier rolls past. Calls spent on it fell from about 30% to under 1%, and conversion held.",
        scene: tiering("stop"),
      },
    ],
  },
];
