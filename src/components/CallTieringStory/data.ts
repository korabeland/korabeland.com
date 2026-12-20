import {
  buildSortIndexLevels,
  type CallVolumeStrategy,
  type CallVolumeTier,
  type MatrixBucket,
  type MatrixQuestion,
  orderSortQueue,
  type ShareSegment,
  type ShareState,
  type SortQueueEntry,
  type StackedRow,
  type StackedTier,
} from "../../lib/explorable";

export const CALL_TIERING_SLUG = "call-tiering";

// Years introduced in the 2017-2019 lead-backlog origin story and 2021 daily
// call efficiency dashboard section. Sourced from inventory-notes.md
// (Marketing Manager May 2017 to Feb 2019; CX Manager from 2021).
export const TRANSCRIPT_NUMBER_TOKENS = ["2017", "2019", "2021"] as const;

export interface DashboardSketchRow {
  readonly tier: string;
  readonly tone: "high" | "mid" | "focus";
  /** Illustrative bar widths (percent of track) only; never printed as numbers. */
  readonly capacityWidth: number;
  readonly goalTimeWidth: number;
}

// Static layout sketch for the daily call efficiency dashboard. Widths are
// purely illustrative proportions to show the two daily readings per tier.
export const DASHBOARD_SKETCH_ROWS: readonly DashboardSketchRow[] = [
  { tier: "Tier 1", tone: "high", capacityWidth: 78, goalTimeWidth: 58 },
  { tier: "Tier 2", tone: "mid", capacityWidth: 62, goalTimeWidth: 68 },
  { tier: "Tier 3", tone: "focus", capacityWidth: 54, goalTimeWidth: 42 },
];

export const HEADLINE_TIERS: readonly StackedTier[] = [
  { key: "t1", label: "Tier 1", tone: "high" },
  { key: "t2", label: "Tier 2", tone: "mid" },
  { key: "t3", label: "Tier 3", tone: "focus" },
];

// Measured call-effort shares from the locked Feb 2026 Tier 3 executive
// summary. Printed labels match the page text for Tier 3; segment widths
// normalize proportionally from the underlying shares because Before (100.1)
// and After (100.7 with 0.7% Tier 3) slightly exceed 100.
export const HEADLINE_SHIFT_ROWS: readonly StackedRow[] = [
  {
    label: "Before",
    values: { t1: "57.5%", t2: "14.8%", t3: "about 30%" },
    weights: { t1: 57.5, t2: 14.8, t3: 27.8 },
  },
  {
    label: "After",
    values: { t1: "85.9%", t2: "14.1%", t3: "less than 1%" },
    weights: { t1: 85.9, t2: 14.1, t3: 0.7 },
  },
];

export const SORT_INDEX_LEVELS = buildSortIndexLevels();

const RAW_QUEUE_EXAMPLES: readonly SortQueueEntry[] = [
  {
    lead: "Lead A",
    tier: "Tier 1",
    tierRank: 1,
    age: "Recent",
    ageRank: 0,
    attempts: "None",
    attemptRank: 0,
    reason: "Top tier, newest enquiry, no prior calls",
  },
  {
    lead: "Lead B",
    tier: "Tier 1",
    tierRank: 1,
    age: "Recent",
    ageRank: 0,
    attempts: "Prior call",
    attemptRank: 1,
    reason: "Same tier and age, behind fewer prior calls",
  },
  {
    lead: "Lead C",
    tier: "Tier 1",
    tierRank: 1,
    age: "Earlier",
    ageRank: 1,
    attempts: "None",
    attemptRank: 0,
    reason: "Older Tier 1 lead, still ahead of Tier 2",
  },
  {
    lead: "Lead D",
    tier: "Tier 2",
    tierRank: 2,
    age: "Recent",
    ageRank: 0,
    attempts: "None",
    attemptRank: 0,
    reason: "Newest Tier 2 lead, waits behind Tier 1",
  },
  {
    lead: "Lead E",
    tier: "Tier 2",
    tierRank: 2,
    age: "Earlier",
    ageRank: 1,
    attempts: "Prior call",
    attemptRank: 1,
    reason: "Older Tier 2 lead with a prior call",
  },
  {
    lead: "Lead F",
    tier: "Tier 3",
    tierRank: 3,
    age: "Recent",
    ageRank: 0,
    attempts: "None",
    attemptRank: 0,
    reason: "Bottom tier (later removed from queue)",
    focus: true,
  },
];

export const QUEUE_EXAMPLES = orderSortQueue(RAW_QUEUE_EXAMPLES);

export const TIER_RATES = [
  { label: "Tier 1", value: "6.7%", amount: 6.7 },
  { label: "Tier 2", value: "2.5%", amount: 2.5 },
  { label: "Tier 3", value: "0.8%", amount: 0.8, focus: true },
] as const;

export const MATRIX_ROWS: MatrixQuestion = {
  question: "When were you hoping to start studying?",
  axis: "start timeframe",
  options: ["As soon as possible", "This year", "Next year", "Not sure yet"],
};

export const MATRIX_COLS: MatrixQuestion = {
  question: "Reason for enquiring: how ready are you to enroll?",
  axis: "intent to enroll",
  options: ["Ready to enroll", "Gathering information", "Just browsing"],
};

export const MATRIX_BUCKETS: MatrixBucket[] = [
  {
    label: "Tier 1",
    short: "T1",
    action: "Call first",
    illustrativeRate: "6.7%",
  },
  {
    label: "Tier 2",
    short: "T2",
    action: "Call next",
    illustrativeRate: "2.5%",
  },
  {
    label: "Tier 3",
    short: "T3",
    action: "Call last",
    illustrativeRate: "0.8%",
  },
];

// Pair-to-tier assignments are illustrative. The source pages publish the
// method, not the original conversion table.
export const MATRIX_CELLS = [
  [0, 0, 1],
  [0, 1, 1],
  [1, 1, 2],
  [1, 2, 2],
];

export const EFFORT_SEGMENTS: ShareSegment[] = [
  { key: "rest", label: "Tier 1 and Tier 2" },
  { key: "bottom", label: "Tier 3", focus: true },
];

export const EFFORT_STATES: ShareState[] = [
  {
    label: "Before",
    shares: { rest: "rest", bottom: 30 },
    values: { rest: "the rest", bottom: "about 30%" },
    verdict: "about 30% of call effort went to Tier 3.",
  },
  {
    label: "After",
    detail: "No calls to Tier 3",
    shares: { rest: "rest", bottom: 0.8 },
    values: { rest: "the rest", bottom: "less than 1%" },
    verdict: "less than 1% of call effort went to Tier 3, and conversion held.",
  },
];

// Illustrative 1,000-lead mix for the call-volume strategy comparison chart.
// Explicitly labelled illustrative (not measured).
export const VOLUME_TIERS: readonly CallVolumeTier[] = [
  { key: "t1", label: "Tier 1", leads: 550, tone: "high" },
  { key: "t2", label: "Tier 2", leads: 150, tone: "mid" },
  { key: "t3", label: "Tier 3", leads: 300, tone: "focus" },
];

export const VOLUME_STRATEGIES: readonly CallVolumeStrategy[] = [
  {
    key: "flat",
    label: "6 calls for every tier",
    callsEach: { t1: 6, t2: 6, t3: 6 },
  },
  {
    key: "staggered",
    label: "Staggered by tier (6, 4, 2)",
    callsEach: { t1: 6, t2: 4, t3: 2 },
  },
  {
    key: "reduced",
    label: "Reduced further (4, 2, 1)",
    callsEach: { t1: 4, t2: 2, t3: 1 },
  },
];
