import type {
  CompareCriterion,
  CompareOption,
  ShareSegment,
  ShareState,
} from "../../lib/explorable";

export const SMS_PILOT_SLUG = "ai-sms-pilot";

export const CHAPTERS = [
  {
    href: "#vendor-call",
    value: "More than 10×",
    label: "Vendor cost difference at pilot scale",
  },
  {
    href: "#measurement",
    value: "2 programs",
    label: "Every new lead assigned at random to treatment or control",
  },
] as const;

export const VENDOR_CRITERIA: readonly CompareCriterion[] = [
  { key: "cost", label: "Cost at pilot scale" },
  { key: "security", label: "Security posture" },
  { key: "flexibility", label: "Flexibility of the developer interface" },
  { key: "iteration", label: "Iteration speed" },
];

export const VENDOR_OPTIONS: readonly CompareOption[] = [
  {
    key: "mature",
    label: "The mature vendor",
    ratings: {
      cost: "weaker",
      security: "stronger",
      flexibility: "weaker",
      iteration: "weaker",
    },
    verdict:
      "Stronger on security out of the box, but more than 10× the challenger's price at pilot scale and slower to iterate.",
  },
  {
    key: "challenger",
    label: "The challenger as offered",
    ratings: {
      cost: "stronger",
      security: "weaker",
      flexibility: "stronger",
      iteration: "stronger",
    },
    verdict:
      "More than 10× cheaper, with a more flexible developer interface and faster iteration, but weaker on security before the contract work.",
  },
  {
    key: "protected",
    label: "The challenger with contract protections",
    ratings: {
      cost: "stronger",
      security: "covered",
      flexibility: "stronger",
      iteration: "stronger",
    },
    verdict:
      "Chosen for the pilot: keeps the price, the flexible developer interface and the faster iteration, with the security gap closed in the agreement.",
  },
];

export const RATIO = {
  value: "More than 10×",
  measure: "Vendor-quoted cost at committed pilot message volume",
  rows: [
    { label: "The mature vendor", value: "More than 10×", amount: 10 },
    { label: "The challenger", value: "", amount: 1, focus: true },
  ],
  measured:
    "Shows four of the ten technical dimensions compared with the engineering lead, across the three options. The cost ratio compares vendor-quoted pricing at the pilot's committed message volume before contract signature. The bar is drawn at the 10:1 minimum.",
} as const;

export const HOLDOUT_STATES: readonly ShareState[] = [
  {
    label: "Send the SMS to every new lead",
    shares: { sms: 100, held: 0 },
    values: { sms: "", held: "" },
    verdict:
      "Sending the SMS to every new lead would have left the team guessing. If bookings rose, anyone could have credited seasonal demand or a change in the kind of leads arriving, not the new channel.",
  },
  {
    label: "Hold out a random control group",
    shares: { sms: 85, held: 15 },
    values: { sms: "", held: "" },
    verdict:
      "With treatment and control assigned at the record level, both groups met the same market at the same time, so neither factor can explain a difference between them. The same evidence base was built to inform a build-or-buy decision on an in-house engagement platform.",
  },
];

export const HOLDOUT_SEGMENTS: readonly ShareSegment[] = [
  { key: "sms", label: "Gets the AI SMS", focus: true },
  { key: "held", label: "Held out", illustrative: true },
];

export const HOLDOUT_LIST = [
  {
    short: "One record at a time",
    full: "One record at a time: each new lead is assigned at random to treatment or control as it arrives.",
  },
  {
    short: "Two partner programs",
    full: "Two partner programs: the pilot covers every new lead in both.",
  },
  {
    short: "Booking rate",
    full: "Booking rate: the primary measure, comparing treated leads with held-out leads.",
  },
  {
    short: "Downstream conversion",
    full: "Downstream conversion: the check on the booking result.",
  },
] as const;

export const HOLDOUT_ILLUSTRATIVE =
  "The held-out share is drawn at an illustrative width. No split percentage or result is published here.";

export const PUBLISHED_FIGURES = [
  {
    number: "More than 10×",
    source:
      "Existing AI SMS pilot page, vendor cost at pilot scale, before contract signature.",
  },
  {
    number: "2 vendors",
    source: "Existing AI SMS pilot page, shortlist size.",
  },
  {
    number: "10 technical dimensions",
    source: "Existing AI SMS pilot page, vendor comparison.",
  },
  {
    number: "2 partner programs",
    source: "Existing AI SMS pilot page, pilot coverage.",
  },
  {
    number: "11pm",
    source: "Existing AI SMS pilot page, narrative example only.",
  },
  {
    number: "2026-01-12",
    source: "Existing AI SMS pilot page, start date.",
  },
  {
    number: "10:1",
    source: "Approved footnote, minimum ratio used to draw the cost bars.",
  },
  {
    number: "figure 01",
    source: "Approved page text, first figure label.",
  },
  {
    number: "figure 02",
    source: "Approved page text, second figure label.",
  },
] as const;
