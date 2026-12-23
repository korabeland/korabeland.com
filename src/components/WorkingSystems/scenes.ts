// The home page's small machines: what each step says and the shapes its balls
// meet. Geometry is in stage units and there are only two stages, so a
// scene behaves the same at every screen size; drawing only scales it.
//
// Balls are illustrations, never real counts. Where a caption gives a share, the
// balls keep to it: inside a range, or as near a figure as whole balls allow.

export type Layout = "wide" | "compact";

/** 0 is a solid ink ball, 1 a ring, 2 the accent. Each also has its own mark. */
export type Group = 0 | 1 | 2;

export interface Bar {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thick: number;
  /** A ramp's top face is the line; a wall centres on it. */
  kind: "ramp" | "wall";
  accent?: boolean;
  /** Only drawn: balls pass straight through it. */
  ghost?: boolean;
}

interface Door {
  from: number;
  to: number;
  /** Open is a plain gap. A sieve and a flap are floor to every ball but their own. */
  kind: "open" | "sieve" | "flap";
}

/** Balls waiting in a funnel over a gate, with pegs and two bins below. */
interface Hopper {
  /** Bin 0 is the left one, bin 1 the right. */
  balls: { x: number; y: number; bin: 0 | 1 }[];
  gate: Bar;
  opens: boolean;
  pegs: { x: number; y: number }[];
  pegRadius: number;
  /** The bins meet at x and open at y. A ball takes its bin's group on the way in. */
  split: { x: number; y: number; left: number; right: number };
}

export interface Domino {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
}

type MakeScene = (layout: Layout) => Scene;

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
  /** Steps before the first ball, so what it is about to hit can be read. */
  feedAfter?: number;
  doors: Door[];
  /** Height of the ramp surface at x. */
  rampAt: (x: number) => number;
  /** Where the floor starts; to the left of it balls drop out of sight. */
  floorFrom?: number;
  hopper?: Hopper;
  dominoes?: Domino[];
  /** The step this one carries on from, keeping its balls where they lie. */
  continues?: MakeScene;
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
  look: Pick<Bar, "accent" | "ghost"> = {},
): Bar => ({ x1, y1, x2, y2, thick, kind, ...look });

// The floor's body is one deep block the physics adds itself.
const floor = (g: Stage, from = -60) =>
  bar(from, g.F, g.W + 60, g.F, g.thick, "ramp", { ghost: true });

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

function tiering(mode: TierMode): MakeScene {
  return (layout) => {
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

function chatbot(after: boolean): MakeScene {
  return (layout) => {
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
          "ramp",
          { accent: true },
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

// 120 balls, 12 in each of ten equal groups. 22 are applicants, so the one below
// the cutoff is 4.5% of them, and the two groups below it 20% of all the balls.
const PER_GROUP = 12;
const APPLICANTS = [6, 4, 3, 2, 2, 2, 1, 1, 1, 0];
const KEPT_GROUPS = 8;

type ScoreMode = "tiers" | "levels" | "cutoff";

function scoring(mode: ScoreMode, continues?: MakeScene): MakeScene {
  return (layout) => {
    const g = stage(layout);
    const { compact } = g;
    const slope = compact ? 0.1 : 0.07;
    const left = compact ? 10 : g.W * 0.04;
    const right = g.W - left;
    const width = (right - left) / APPLICANTS.length;
    const top = compact ? 96 : 26;
    const rampAt = (x: number) => top + (g.W - x) * slope;
    const edge = (group: number) => right - width * group;
    const cut = edge(KEPT_GROUPS);

    // Each bin holds the groups from its first number up to its second.
    const bins =
      mode === "tiers"
        ? [
            [0, 3],
            [3, 7],
            [7, 10],
          ]
        : APPLICANTS.map((_, i) => [i, i + 1]);
    const middle = ([from, to]: number[]) => (edge(from) + edge(to)) / 2;
    const [doorWidth, nudge] =
      mode === "tiers" ? [compact ? 44 : 110, 0] : compact ? [26, 0] : [64, 10];
    const doors = bins.map((bin) => {
      const from = middle(bin) - doorWidth / 2 + nudge;
      return { from, to: from + doorWidth, kind: "sieve" as const };
    });

    const feed = Array.from(
      { length: PER_GROUP * APPLICANTS.length },
      (_, i) => {
        const turn = Math.floor(i / APPLICANTS.length);
        const group = ((i % APPLICANTS.length) * 3 + turn) % APPLICANTS.length;
        const applied = Array.from({ length: APPLICANTS[group] }, (_, a) =>
          Math.floor(((a + 0.5) * PER_GROUP) / APPLICANTS[group]),
        ).includes(turn);
        return {
          group: (applied ? 0 : 1) as Group,
          door: bins.findIndex(([from, to]) => group >= from && group < to),
        };
      },
    );

    const walls = [0, ...bins.map(([, to]) => to)]
      .filter((group) => mode !== "cutoff" || group <= KEPT_GROUPS)
      .map((group) => {
        const x = edge(group);
        const y = rampAt(x) + (group === 0 ? g.thick : compact ? 24 : 46);
        return bar(x, y, x, g.F, compact ? 5 : 8, "wall");
      });
    const bars = [
      ...ramp(g, rampAt, doors),
      ...walls,
      floor(g, mode === "cutoff" ? cut : undefined),
    ];
    if (mode === "cutoff") {
      const over = rampAt(cut) - (compact ? 46 : 62);
      bars.push(
        bar(cut, over, cut, g.F + g.thick, g.thick, "wall", {
          accent: true,
          ghost: true,
        }),
      );
    }

    const labels = bins.map((bin, i) => ({
      x: middle(bin),
      lines: [mode === "tiers" ? `Tier ${i + 1}` : String(i + 1)],
    }));
    if (mode === "cutoff") {
      labels.splice(KEPT_GROUPS, labels.length, {
        x: middle([KEPT_GROUPS, APPLICANTS.length]),
        lines: compact ? ["Stop", "here"] : ["Stop here"],
      });
    }

    return {
      ...g,
      r: compact ? 7.6 : 12.5,
      bars,
      feed,
      feedEvery: compact ? 5.6 : 4.4,
      feedSpeed: compact ? -3.3 : -7,
      doors,
      rampAt,
      floorFrom: mode === "cutoff" ? cut : undefined,
      labels,
      marks: [],
      continues,
    };
  };
}

function texting(split: boolean, continues?: MakeScene): MakeScene {
  return (layout) => {
    const g = stage(layout);
    const { compact } = g;
    // Off-centre, as most of the bins' width lies to the right of the funnel.
    const middle = compact ? 180 : 660;
    const count = compact ? 45 : 50;
    const r = compact ? 8 : 12;
    // Room in proportion to the leads each bin takes.
    const usual = compact ? 60 : 120;
    const agent = usual * 4;
    const divider = middle - (compact ? 50 : 25);
    const left = divider - usual;
    const right = divider + agent;
    // Low enough for a ball to roll between a peg and the wall, not wedge there.
    const dividerTop = compact ? 226 : 200;
    // High enough to turn back a ball that bounces wide off the pegs.
    const sideTop = compact ? 150 : 160;
    const neck = { half: compact ? 25 : 40, y: compact ? 128 : 92 };
    const mouth = { half: compact ? 150 : 320, y: compact ? 34 : -14 };

    const pegs: { x: number; y: number }[] = [];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i <= row + 1; i++) {
        const across = i - (row + 1) / 2;
        pegs.push({
          x: middle + across * (compact ? 42 : 86),
          y: neck.y + (compact ? 26 : 28) + row * (compact ? 22 : 24),
        });
      }
    }

    // The same marks on both bins, to measure one against the other.
    const marks = [-1, 1].flatMap((side) =>
      [1, 2, 3, 4, 5].map((i) => {
        const x = (side < 0 ? left : right) + (side * g.thick) / 2;
        const y = g.F - i * (compact ? 16 : 17);
        const end = x + side * (compact ? 8 : 16);
        return bar(x, y, end, y, compact ? 3 : 4, "wall", { ghost: true });
      }),
    );

    return {
      ...g,
      r,
      bars: [
        bar(
          middle - mouth.half,
          mouth.y,
          middle - neck.half,
          neck.y,
          g.thick,
          "wall",
        ),
        bar(
          middle + neck.half,
          neck.y,
          middle + mouth.half,
          mouth.y,
          g.thick,
          "wall",
        ),
        wall(g, left, sideTop),
        wall(g, divider, dividerTop),
        wall(g, right, sideTop),
        ...marks,
        floor(g),
      ],
      feed: [],
      feedEvery: 0,
      feedSpeed: 0,
      doors: [],
      rampAt: () => 0,
      hopper: {
        balls: Array.from({ length: count }, (_, i) => ({
          x:
            middle +
            (((i * 37) % count) / count - 0.5) *
              mouth.half *
              (compact ? 1.05 : 1.6),
          // From out of sight, or they would hang there while the last scene clears.
          y: (compact ? -24 : -68) - Math.floor(i / 10) * (compact ? 18 : 26),
          // One lead in five. Left to the pegs, each browser's rounding would
          // give a different share.
          bin: i % 5 === 2 ? 0 : 1,
        })),
        gate: bar(
          middle - neck.half - 4,
          neck.y,
          middle + neck.half + 4,
          neck.y,
          g.thick,
          "ramp",
          { accent: true },
        ),
        opens: split,
        pegs,
        pegRadius: compact ? 3.6 : 5,
        split: { x: divider, y: dividerTop, left, right },
      },
      labels: split
        ? [
            { x: divider - usual / 2, lines: ["Usual texts"] },
            { x: divider + agent / 2, lines: ["AI agent"] },
          ]
        : [{ x: middle, lines: ["Leads who enquired"] }],
      marks: [],
      continues,
    };
  };
}

const MOVE = [
  "Lease",
  "Home",
  "Work",
  "Health",
  "ID",
  "Tax",
  "Shipping",
  "Selling",
];

function moving(reviewed: boolean): MakeScene {
  return (layout) => {
    const g = stage(layout);
    const { compact } = g;
    const width = compact ? 16 : 44;
    const height = compact ? 92 : 200;
    const spacing = compact ? 29 : 118;
    const first = compact ? g.W - 60 : g.W * 0.8;
    const dominoes = MOVE.map((text, i) => ({
      x: first - spacing * i,
      y: g.F - height / 2,
      width,
      height,
      text,
    }));

    // A short ramp that ends level with the upper part of the first domino.
    const lip = first + (compact ? 26 : 56);
    const lipY = g.F - height + (compact ? 34 : 58);
    const slope = compact ? 0.2 : 0.1;
    const rampAt = (x: number) => lipY - (x - lip) * slope;
    const end = g.W + 90;

    const bars = [bar(lip, lipY, end, rampAt(end), g.thick, "ramp"), floor(g)];
    if (reviewed) {
      for (const { x } of dominoes) {
        const post = x - width / 2 - (compact ? 6 : 14);
        const top = g.F - height * (compact ? 0.5 : 0.46);
        bars.push(
          bar(post, top, post, g.F, compact ? 6 : 10, "wall", { accent: true }),
        );
      }
    }

    return {
      ...g,
      r: compact ? 15 : 25,
      bars,
      feed: [{ group: 2, door: -1 }],
      feedEvery: 0,
      feedSpeed: compact ? -5.6 : -5,
      feedAfter: 60,
      doors: [],
      rampAt,
      dominoes,
      labels: [
        {
          x: (dominoes[0].x + dominoes[MOVE.length - 1].x) / 2,
          lines: [
            reviewed
              ? "A weekly review catches the change"
              : compact
                ? "Eight things that depend on each other"
                : "Eight parts of the move, each depending on the next",
          ],
        },
      ],
      marks: [
        {
          x: compact ? g.W - 62 : lip + 90,
          y: lipY - (compact ? 58 : 80),
          text: "A date moves",
        },
      ],
    };
  };
}

const tenLevels = scoring("levels");
const oneGroup = texting(false);

interface Step {
  name: string;
  say: string;
  /** Text alternative: what the drawing shows once this step comes to rest. */
  alt: string;
  scene: MakeScene;
}

export interface Project {
  name: string;
  href: string;
  steps: Step[];
  /** The steps the play-through shows for this project, in order. */
  tour: number[];
}

export const PROJECTS: Project[] = [
  {
    name: "AI Chatbot",
    href: "/work/ai-chatbot",
    tour: [0, 1],
    steps: [
      {
        name: "Before",
        say: "20% to 50% of chats went unanswered, depending on the team. Solid balls came in after hours, the gap that mattered.",
        alt: "Balls roll down a ramp with a gap in it. About a third fall through into a bin marked Missed, most of them solid. The rest reach a bin marked Answered.",
        scene: chatbot(false),
      },
      {
        name: "After",
        say: "The chatbot closes the gap. No after-hours chat was missed, and under 5% of its chats needed a person.",
        alt: "A yellow plank marked Chatbot closes the gap, so the bin under it stays empty. Almost every ball reaches a bin marked Answered by the chatbot. One or two drop into a bin for an advisor.",
        scene: chatbot(true),
      },
    ],
  },
  {
    name: "Call Tiering",
    href: "/work/call-tiering",
    tour: [2],
    steps: [
      {
        name: "Call everyone",
        say: "One queue. Everyone gets the same effort, and the backlog keeps growing.",
        alt: "Balls roll down a ramp and all drop through one gap into a single full bin marked One queue.",
        scene: tiering("all"),
      },
      {
        name: "Sort by intent",
        say: "Each lead is assigned a tier based on intent signals, so the strongest leads are called first.",
        alt: "Gates in the ramp drop each ball into the bin for its tier. Tier 1 is called first, Tier 2 next and Tier 3 last.",
        scene: tiering("sort"),
      },
      {
        name: "Focus sales effort on high-intent leads",
        say: "The lowest tier rolls past. Calls spent on it fell from about 30% to under 1%, and conversion held.",
        alt: "Gates drop balls into the bins for Tier 1 and Tier 2. Tier 3 has no gate, so its balls roll past and its bin, marked not called, stays empty.",
        scene: tiering("stop"),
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
        say: "Solid balls are leads who applied. Three tiers were too broad to show where calling should stop.",
        alt: "Gates in a ramp drop balls into three wide bins, Tier 1 to Tier 3. Most of the solid balls are in Tier 1, but every bin has some.",
        scene: scoring("tiers"),
      },
      {
        name: "Ten levels",
        say: "Ten equal groups, ranked by chance of applying. Group 1 is the most likely. Solid balls are leads who applied.",
        alt: "Gates in a ramp drop balls into ten bins, numbered 1 to 10, with the same number in each. Bin 1 has the most solid balls, and bin 10 has none.",
        scene: tenLevels,
      },
      {
        name: "Find the cutoff",
        say: "In testing, the lowest 19.7% of leads held only 4.5% of the applicants. That is where calling could stop.",
        alt: "A yellow line marked Stop here stands after bin 8. The balls from the last two bins have dropped out of sight, with only one solid ball among them.",
        scene: scoring("cutoff", tenLevels),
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
        alt: "Matching balls wait together in a funnel, held by a yellow gate. Two empty bins stand below, one narrow and one wide.",
        scene: oneGroup,
      },
      {
        name: "Split at random",
        say: "Chance sends 80% of leads to the AI agent. The other 20% keep the usual texts, so any difference can be measured fairly.",
        alt: "The gate is open. The balls have bounced through pegs at random into two bins. About one in five are in the narrow bin, marked Usual texts. The rest are in the wide bin, marked AI agent.",
        scene: texting(true, oneGroup),
      },
    ],
  },
  {
    name: "Relocation Playbook",
    href: "/lab/relocation-playbook",
    tour: [0, 1],
    steps: [
      {
        name: "One date moves",
        say: "An international move is dozens of problems that depend on each other. Shift one date and the rest move too.",
        alt: "A ball marked A date moves has knocked over a row of eight dominoes, one after another. They are named Lease, Home, Work, Health, ID, Tax, Shipping and Selling.",
        scene: moving(false),
      },
      {
        name: "With the playbook",
        say: "Every fact and deadline sits in one plan, checked in a weekly review. The method is now a free, open-source kit.",
        alt: "The same eight dominoes, now with a yellow post behind each one. The ball has tipped the first against its post, and the other seven still stand.",
        scene: moving(true),
      },
    ],
  },
];
