import type { TextBlock } from "../../lib/ask/markdoc";
import type {
  ChallengeBranch,
  FunnelStep,
  TraceFindingChain,
} from "../../lib/explorable";

export const CX_STRATEGY_SLUG = "cx-strategy";
export const CX_STRATEGY_SPAN = "May to July 2026";

export const EVIDENCE_FUNNEL_FIGURE = {
  id: "figure-evidence-funnel",
  label: "figure 01 · evidence funnel",
  title: "Step through how 4,363 data points became a cited report.",
  measured:
    "Counts from the 8 July 2026 discovery numbers file and the 7 July 2026 checkpoint summaries.",
} as const;

export const FUNNEL_STEPS: readonly FunnelStep[] = [
  {
    heading: "4,363 data points",
    detail:
      "2,575 spoken contributions, 1,455 Miro sticky notes, and 333 structured note rows (about 209,500 spoken words).",
    gate: "Each transcript saved under a consistent file name; each contribution linked to the question that prompted it.",
    widthPercent: 100,
  },
  {
    heading: "17 syntheses, one per function",
    detail:
      "Built from 21 workshops with 57 staff (69 attendances, 26.2 recorded hours).",
    gate: "One Claude agent per function; the CX team reviewed every synthesis. No agent read raw transcripts after this step.",
    widthPercent: 78,
  },
  {
    heading: "27 themes in 7 groups",
    detail:
      "Ranked by how many of the 17 functions supported each, and cited to a register of 43 sources.",
    gate: "Ranked by agents reading across all 17 syntheses; approved on 7 July 2026.",
    widthPercent: 60,
  },
  {
    heading: "39 opportunities",
    detail:
      "Sized from the ranked themes, including 8 quick wins and 5 strategic bets.",
    gate: "Approved with the themes on 7 July 2026, before drafting.",
    widthPercent: 46,
  },
  {
    heading: "About 19,000-word report",
    detail:
      "Discovery report drafted section by section from the approved themes and opportunities.",
    gate: "Draft finished on 7 July 2026.",
    widthPercent: 34,
  },
];

export const CHALLENGE_BRANCH: ChallengeBranch = {
  heading: "Challenge check before drafting",
  items: [
    "8 contradictions",
    "12 thin themes",
    "15 unverified figures",
    "8 blind spots",
  ],
  note: "Flagged by a separate agent set up to challenge the findings, before drafting began.",
};

export const TEAM_SUPPORT_FIGURE = {
  id: "figure-team-support",
  label: "figure 02 · team support",
  title: "How many of the 17 functions raised each problem.",
  measured:
    "Number of the 17 syntheses supporting each theme in the 7 July 2026 consolidation.",
  measure: "Syntheses supporting each finding (out of 17)",
  strengthsMeasure: "Strengths",
  scaleMax: 17,
} as const;

export const TEAM_SUPPORT_PROBLEMS = [
  {
    label: "No single view of the student",
    value: "15 / 17",
    amount: 15,
    focus: true,
  },
  {
    label: "Cold handovers between teams",
    value: "12 / 17",
    amount: 12,
  },
  {
    label: "Decisions on anecdote over evidence",
    value: "12 / 17",
    amount: 12,
  },
  {
    label: "Feedback loops never close",
    value: "12 / 17",
    amount: 12,
  },
  {
    label: "Manual workarounds",
    value: "11 / 17",
    amount: 11,
  },
  {
    label: "Approvals and silos block tests",
    value: "11 / 17",
    amount: 11,
  },
] as const;

export const TEAM_SUPPORT_STRENGTHS = [
  {
    label: "Segment-led campaigns work when tried",
    value: "7 / 17",
    amount: 7,
  },
  {
    label: "Frontline human connection",
    value: "6 / 17",
    amount: 6,
  },
] as const;

export const TRACE_FINDING_FIGURE = {
  id: "figure-trace-finding",
  label: "trace a finding",
  title: "Pick a finding to trace it back to the room it came from.",
  illustrative:
    "The structure is real: every finding linked back through a synthesis, a function, a workshop, and the question that prompted the note. Every label and entry below is placeholder text; no real quotes, theme wording, or function names appear.",
  promptLabel: "select an illustrative finding",
} as const;

export const TRACE_FINDING_CHAINS: readonly TraceFindingChain[] = [
  {
    key: "finding-a",
    label: "Finding A",
    steps: [
      {
        stage: "Finding",
        value: "Finding A",
        note: "Placeholder theme entry in the consolidated register.",
      },
      {
        stage: "Synthesis",
        value: "Synthesis 03",
        note: "Reviewed function synthesis cited by this finding.",
      },
      {
        stage: "Function",
        value: "Function 3",
        note: "Placeholder organisational function (one of 17).",
      },
      {
        stage: "Workshop",
        value: "Workshop 12",
        note: "Recorded workshop session and shared Miro board (one of 21).",
      },
      {
        stage: "Question",
        value: "Question 2",
        note: "Shared workshop prompt linked to the placeholder contribution.",
      },
    ],
  },
  {
    key: "finding-b",
    label: "Finding B",
    steps: [
      {
        stage: "Finding",
        value: "Finding B",
        note: "Placeholder theme entry in the consolidated register.",
      },
      {
        stage: "Synthesis",
        value: "Synthesis 09",
        note: "Reviewed function synthesis cited by this finding.",
      },
      {
        stage: "Function",
        value: "Function 9",
        note: "Placeholder organisational function (one of 17).",
      },
      {
        stage: "Workshop",
        value: "Workshop 05",
        note: "Recorded workshop session and shared Miro board (one of 21).",
      },
      {
        stage: "Question",
        value: "Question 4",
        note: "Shared workshop prompt linked to the placeholder contribution.",
      },
    ],
  },
  {
    key: "finding-c",
    label: "Finding C",
    steps: [
      {
        stage: "Finding",
        value: "Finding C",
        note: "Placeholder theme entry in the consolidated register.",
      },
      {
        stage: "Synthesis",
        value: "Synthesis 14",
        note: "Reviewed function synthesis cited by this finding.",
      },
      {
        stage: "Function",
        value: "Function 14",
        note: "Placeholder organisational function (one of 17).",
      },
      {
        stage: "Workshop",
        value: "Workshop 18",
        note: "Recorded workshop session and shared Miro board (one of 21).",
      },
      {
        stage: "Question",
        value: "Question 1",
        note: "Shared workshop prompt linked to the placeholder contribution.",
      },
    ],
  },
];

/** Measured figure facts for the Ask corpus (excludes illustrative placeholders). */
export function cxStrategyFigureBlocks(): TextBlock[] {
  const funnelSteps = FUNNEL_STEPS.map(
    (step) => `${step.heading}: ${step.detail} ${step.gate}`,
  ).join(" ");
  const challenge = `${CHALLENGE_BRANCH.heading}: ${CHALLENGE_BRANCH.items.join(", ")}. ${CHALLENGE_BRANCH.note}`;
  const problemSummary = TEAM_SUPPORT_PROBLEMS.map(
    (row) => `${row.label} (${row.value})`,
  ).join("; ");
  const strengthSummary = TEAM_SUPPORT_STRENGTHS.map(
    (row) => `${row.label} (${row.value})`,
  ).join("; ");
  return [
    { kind: "heading", text: EVIDENCE_FUNNEL_FIGURE.title },
    { kind: "paragraph", text: funnelSteps },
    { kind: "paragraph", text: challenge },
    { kind: "heading", text: TEAM_SUPPORT_FIGURE.title },
    {
      kind: "paragraph",
      text: `${TEAM_SUPPORT_FIGURE.measure}: ${problemSummary}. ${TEAM_SUPPORT_FIGURE.strengthsMeasure}: ${strengthSummary}.`,
    },
  ];
}
