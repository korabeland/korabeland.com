import type { CorpusSection } from "../../lib/ask/types";
import type {
  ChallengeBranch,
  FunnelStep,
  TraceFindingChain,
} from "../../lib/explorable";

export const CX_STRATEGY_SLUG = "cx-strategy";
const CX_STRATEGY_END_AT = "2026-07";

const monthYear = (month: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));

export function formatCxStrategySpan(
  startedAt: string | null,
): string | undefined {
  if (!startedAt) return undefined;
  const start = monthYear(startedAt.slice(0, 7));
  const end = monthYear(CX_STRATEGY_END_AT);
  const [startMonth] = start.split(" ");
  const [endMonth, endYear] = end.split(" ");
  return `${startMonth} to ${endMonth} ${endYear}`;
}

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
  },
  {
    heading: "17 syntheses, one per function",
    detail:
      "Built from 21 workshops with 57 staff (69 attendances, 26.2 recorded hours).",
    gate: "One Claude agent per function; the CX team reviewed every synthesis. No agent read raw transcripts after this step.",
  },
  {
    heading: "27 themes in 7 groups",
    detail:
      "Ranked by how many of the 17 functions supported each, and cited to a register of 43 sources.",
    gate: "Ranked by agents reading across all 17 syntheses; approved on 7 July 2026.",
  },
  {
    heading: "39 opportunities",
    detail:
      "Sized from the ranked themes, including 8 quick wins and 5 strategic bets.",
    gate: "Approved with the themes on 7 July 2026, before drafting.",
  },
  {
    heading: "About 19,000-word report",
    detail:
      "Discovery report drafted section by section from the approved themes and opportunities.",
    gate: "Draft finished on 7 July 2026.",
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
  denominator: 17,
} as const;

export const TEAM_SUPPORT_PROBLEMS = [
  {
    label: "No single view of the student",
    amount: 15,
    focus: true,
  },
  {
    label: "Cold handovers between teams",
    amount: 12,
  },
  {
    label: "Decisions on anecdote over evidence",
    amount: 12,
  },
  {
    label: "Feedback loops never close",
    amount: 12,
  },
  {
    label: "Manual workarounds",
    amount: 11,
  },
  {
    label: "Approvals and silos block tests",
    amount: 11,
  },
] as const;

export const TEAM_SUPPORT_STRENGTHS = [
  {
    label: "Segment-led campaigns work when tried",
    amount: 7,
  },
  {
    label: "Frontline human connection",
    amount: 6,
  },
] as const;

export function teamSupportValue(amount: number): string {
  return `${amount} / ${TEAM_SUPPORT_FIGURE.denominator}`;
}

export const TRACE_FINDING_FIGURE = {
  id: "figure-trace-finding",
  label: "trace a finding",
  title: "Pick a finding to trace it back to the room it came from.",
  illustrative:
    "The structure is real: every finding linked back through a synthesis, a function, a workshop, and the question that prompted the note. Every label and entry in this chain is placeholder text. No real quotes, theme wording, or function names appear.",
} as const;

export const TRACE_FINDING_CHAINS: readonly [
  TraceFindingChain,
  TraceFindingChain,
] = [
  {
    key: "finding-a",
    label: "Finding A",
    steps: [
      {
        stage: "Finding",
        value: "Finding A",
        note: "Placeholder finding label.",
      },
      {
        stage: "Synthesis",
        value: "Synthesis 03",
        note: "Placeholder synthesis entry linked to this finding.",
      },
      {
        stage: "Function",
        value: "Function 3",
        note: "Placeholder organisational function.",
      },
      {
        stage: "Workshop",
        value: "Workshop 12",
        note: "Placeholder workshop record.",
      },
      {
        stage: "Question",
        value: "Question 2",
        note: "Placeholder workshop question linked to the contribution.",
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
        note: "Placeholder finding label.",
      },
      {
        stage: "Synthesis",
        value: "Synthesis 09",
        note: "Placeholder synthesis entry linked to this finding.",
      },
      {
        stage: "Function",
        value: "Function 9",
        note: "Placeholder organisational function.",
      },
      {
        stage: "Workshop",
        value: "Workshop 05",
        note: "Placeholder workshop record.",
      },
      {
        stage: "Question",
        value: "Question 4",
        note: "Placeholder workshop question linked to the contribution.",
      },
    ],
  },
];

/** Measured figure facts for the Ask corpus (excludes illustrative placeholders). */
export function cxStrategyFigureSections(): CorpusSection[] {
  const preDraftSteps = FUNNEL_STEPS.slice(0, 4)
    .map((step) => `${step.heading}: ${step.detail} ${step.gate}`)
    .join(" ");
  const reportStep = FUNNEL_STEPS[4];
  const report = `${reportStep.heading}: ${reportStep.detail} ${reportStep.gate}`;
  const challenge = `${CHALLENGE_BRANCH.heading}: ${CHALLENGE_BRANCH.items.join(", ")}. ${CHALLENGE_BRANCH.note}`;
  const problemSummary = TEAM_SUPPORT_PROBLEMS.map(
    (row) => `${row.label} (${teamSupportValue(row.amount)})`,
  ).join("; ");
  const strengthSummary = TEAM_SUPPORT_STRENGTHS.map(
    (row) => `${row.label} (${teamSupportValue(row.amount)})`,
  ).join("; ");
  return [
    {
      key: EVIDENCE_FUNNEL_FIGURE.id,
      heading: EVIDENCE_FUNNEL_FIGURE.title,
      anchor: EVIDENCE_FUNNEL_FIGURE.id,
      paragraphs: [preDraftSteps, challenge, report],
    },
    {
      key: TEAM_SUPPORT_FIGURE.id,
      heading: TEAM_SUPPORT_FIGURE.title,
      anchor: TEAM_SUPPORT_FIGURE.id,
      paragraphs: [
        `${TEAM_SUPPORT_FIGURE.measure}: ${problemSummary}. ${TEAM_SUPPORT_FIGURE.strengthsMeasure}: ${strengthSummary}.`,
      ],
    },
  ];
}
