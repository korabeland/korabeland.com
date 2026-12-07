export const SMS_PILOT_SLUG = "ai-sms-pilot";

export const HOLDOUT_SPLIT = [
  { label: "AI agent", percent: 80, className: "ai-segment" },
  {
    label: "Existing automated SMS",
    percent: 20,
    className: "sms-segment",
  },
] as const;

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
