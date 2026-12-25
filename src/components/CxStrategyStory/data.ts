import type { TextBlock } from "../../lib/ask/markdoc";
import type { ChallengeBranch, FunnelStep } from "../../lib/explorable";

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
  label: "Evidence funnel",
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
  label: "Team support",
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

/** Measured figure facts for the Ask corpus. */
export function cxStrategyFigureBlocks(): TextBlock[] {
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
    { kind: "heading", text: EVIDENCE_FUNNEL_FIGURE.title },
    { kind: "paragraph", text: preDraftSteps },
    { kind: "paragraph", text: challenge },
    { kind: "paragraph", text: report },
    { kind: "heading", text: TEAM_SUPPORT_FIGURE.title },
    {
      kind: "paragraph",
      text: `${TEAM_SUPPORT_FIGURE.measure}: ${problemSummary}. ${TEAM_SUPPORT_FIGURE.strengthsMeasure}: ${strengthSummary}.`,
    },
  ];
}
