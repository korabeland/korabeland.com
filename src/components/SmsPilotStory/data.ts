import type { TextBlock } from "../../lib/ask/markdoc";

export const SMS_PILOT_SLUG = "ai-sms-pilot";

export const HOLDOUT_SPLIT = [
  { label: "AI agent", percent: 80, className: "ai-segment" },
  {
    label: "Existing automated SMS",
    percent: 20,
    className: "sms-segment",
  },
] as const;

export const VENDOR_ROUTE_FIGURE = {
  id: "figure-vendor-call",
  title: "One lead, one route",
  startupKicker: "The startup route",
  enquiry: {
    heading: "Enquiry",
    copy: "A prospective student asks a question.",
  },
  crm: {
    heading: "CRM holds the record",
    copy: "The full lead record stays with us.",
  },
  boundary: {
    kicker: "The boundary crossing",
    heading: "Our connection via an API",
    stays: { label: "Stays with us", value: "Full CRM record" },
    crosses: {
      label: "Crosses to startup",
      value: "Only the lead details the agent needs",
    },
    protections: ["Training use limited", "Breach notice deadline"],
  },
  agent: {
    heading: "Agent texts the student",
    copy: "The startup agent uses the limited lead details.",
    protections: ["Retention and deletion set"],
  },
  returnToCrm: {
    heading: "Conversation returns to CRM",
    copy: "The exchange is available for the next handoff.",
    protections: ["Exit with our data"],
  },
  advisor: {
    heading: "Advisor picks up",
    copy: "The advisor can continue where the agent left off.",
  },
  establishedRoute: {
    kicker: "The established platform route",
    heading: "A native plugin reads records directly.",
    flow: ["CRM records", "Native plugin", "Established platform"],
  },
  conclusion:
    "The startup route crosses the boundary with only the lead details the agent needs.",
} as const;

export const HOLDOUT_FIGURE = {
  id: "figure-holdout",
  title: "Randomise new leads, then follow the timeline",
  splitHeading: "New leads assigned at random",
  metricsHeading: "Key metrics chosen to measure performance",
  stages: [
    {
      title: "Enquiry",
      timing: "After a lead enquires",
      className: "enquiry-stage",
      isRange: false,
      metrics: [
        "Enquiry to SMS re-engagement conversion",
        "SMS re-engagement to booking conversion",
      ],
    },
    {
      title: "Application",
      timing: "Any time before enrolment",
      className: "application-stage",
      isRange: true,
      metrics: ["Booking to application conversion"],
    },
    {
      title: "Enrolment",
      timing: "Around day 60",
      className: "enrolment-stage",
      isRange: false,
      metrics: ["Application to enrolment conversion"],
    },
  ],
} as const;

const CONTRACT_PROTECTION_COUNT =
  VENDOR_ROUTE_FIGURE.boundary.protections.length +
  VENDOR_ROUTE_FIGURE.agent.protections.length +
  VENDOR_ROUTE_FIGURE.returnToCrm.protections.length;

export const CHAPTERS = [
  {
    href: `#${HOLDOUT_FIGURE.id}`,
    value: `${HOLDOUT_SPLIT[0].percent}/${HOLDOUT_SPLIT[1].percent} random holdout`,
  },
  {
    href: `#${VENDOR_ROUTE_FIGURE.id}`,
    value: `${CONTRACT_PROTECTION_COUNT} contract protections`,
  },
] as const;

export function smsPilotFigureBlocks(): TextBlock[] {
  const splitSummary = HOLDOUT_SPLIT.map(
    (group) => `${group.label} ${group.percent}%`,
  ).join(", ");
  const timelineStages = HOLDOUT_FIGURE.stages
    .map(
      (stage) =>
        `${stage.title} (${stage.timing}): ${stage.metrics.join("; ")}.`,
    )
    .join(" ");

  return [
    { kind: "heading", text: VENDOR_ROUTE_FIGURE.title },
    {
      kind: "paragraph",
      text: [
        `${VENDOR_ROUTE_FIGURE.startupKicker} (${CHAPTERS[1].value}).`,
        `${VENDOR_ROUTE_FIGURE.enquiry.heading}: ${VENDOR_ROUTE_FIGURE.enquiry.copy}`,
        `${VENDOR_ROUTE_FIGURE.crm.heading}: ${VENDOR_ROUTE_FIGURE.crm.copy}`,
        `${VENDOR_ROUTE_FIGURE.boundary.kicker}: ${VENDOR_ROUTE_FIGURE.boundary.heading}.`,
        `${VENDOR_ROUTE_FIGURE.boundary.stays.label}: ${VENDOR_ROUTE_FIGURE.boundary.stays.value}; ${VENDOR_ROUTE_FIGURE.boundary.crosses.label}: ${VENDOR_ROUTE_FIGURE.boundary.crosses.value}.`,
        `${VENDOR_ROUTE_FIGURE.boundary.protections.join("; ")}.`,
      ].join(" "),
    },
    {
      kind: "paragraph",
      text: [
        `${VENDOR_ROUTE_FIGURE.agent.heading}: ${VENDOR_ROUTE_FIGURE.agent.copy}`,
        `${VENDOR_ROUTE_FIGURE.agent.protections.join("; ")}.`,
        `${VENDOR_ROUTE_FIGURE.returnToCrm.heading}: ${VENDOR_ROUTE_FIGURE.returnToCrm.copy}`,
        `${VENDOR_ROUTE_FIGURE.returnToCrm.protections.join("; ")}.`,
        `${VENDOR_ROUTE_FIGURE.advisor.heading}: ${VENDOR_ROUTE_FIGURE.advisor.copy}`,
      ].join(" "),
    },
    {
      kind: "paragraph",
      text: [
        `${VENDOR_ROUTE_FIGURE.establishedRoute.kicker}: ${VENDOR_ROUTE_FIGURE.establishedRoute.heading}`,
        `${VENDOR_ROUTE_FIGURE.establishedRoute.flow.join(", ")}.`,
        VENDOR_ROUTE_FIGURE.conclusion,
      ].join(" "),
    },
    { kind: "heading", text: HOLDOUT_FIGURE.title },
    {
      kind: "paragraph",
      text: `${HOLDOUT_FIGURE.splitHeading}: ${CHAPTERS[0].value} (${splitSummary}).`,
    },
    {
      kind: "paragraph",
      text: `${HOLDOUT_FIGURE.metricsHeading}. ${timelineStages}`,
    },
  ];
}
