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
  title: "One lead, one route",
  boundaryFacts: {
    stays: { label: "Stays with us", value: "Full CRM record" },
    crosses: {
      label: "Crosses to startup",
      value: "Only the lead details the agent needs",
    },
  },
} as const;

export const HOLDOUT_FIGURE = {
  title: "Randomise new leads, then follow the timeline",
  stages: [
    {
      title: "Enquiry",
      timing: "After a lead enquires",
      metrics: [
        "Enquiry to SMS re-engagement conversion",
        "SMS re-engagement to booking conversion",
      ],
    },
    {
      title: "Application",
      timing: "Any time before enrolment",
      metrics: ["Booking to application conversion"],
    },
    {
      title: "Enrolment",
      timing: "Around day 60",
      metrics: ["Application to enrolment conversion"],
    },
  ],
} as const;

export const SAMPLE_CONVERSATION = {
  title: "What a new lead received",
  illustrative:
    "A sample conversation written for this page in the style of the pilot's messages. It is not a real lead or a real message.",
  gifSrc: "/figures/ai-sms-pilot/sample-conversation.gif",
  stillSrc: "/figures/ai-sms-pilot/sample-conversation-still.png",
  alt: "A phone showing a sample text conversation in three steps. First, a message to a new lead called Sam: thanks for downloading the course brochure, I can answer questions about the course, what would you like to know? Second, the lead replies: can I talk to someone about it? Third, the handover: yes, an advisor will call you to talk it through, and they can see this conversation, so you won't need to repeat yourself.",
} as const;

export const CHAPTERS = [
  {
    href: "#figure-holdout",
    value: `${HOLDOUT_SPLIT[0].percent}/${HOLDOUT_SPLIT[1].percent} random holdout`,
  },
  {
    href: "#figure-vendor-call",
    value: "4 contract protections",
  },
] as const;

export function smsPilotFigureBlocks(): TextBlock[] {
  const splitSummary = HOLDOUT_SPLIT.map(
    (group) => `${group.label} ${group.percent}%`,
  ).join(", ");
  return [
    {
      kind: "heading",
      text: `AI SMS pilot vendor data sharing boundary: ${VENDOR_ROUTE_FIGURE.title}`,
    },
    {
      kind: "paragraph",
      text: `${VENDOR_ROUTE_FIGURE.boundaryFacts.stays.label}: ${VENDOR_ROUTE_FIGURE.boundaryFacts.stays.value}; ${VENDOR_ROUTE_FIGURE.boundaryFacts.crosses.label}: ${VENDOR_ROUTE_FIGURE.boundaryFacts.crosses.value}.`,
    },
    { kind: "heading", text: HOLDOUT_FIGURE.title },
    {
      kind: "paragraph",
      text: `AI SMS pilot allocation split: ${CHAPTERS[0].value} (${splitSummary}).`,
    },
    { kind: "heading", text: "AI SMS pilot measurement timeline" },
    {
      kind: "paragraph",
      text: `Planned AI SMS pilot metrics to measure: ${HOLDOUT_FIGURE.stages
        .map(
          (stage) =>
            `${stage.title} (${stage.timing}), ${stage.metrics.join(", ")}`,
        )
        .join("; ")}.`,
    },
  ];
}
