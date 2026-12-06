export const SMS_PILOT_SLUG = "ai-sms-pilot";

export const CHAPTERS = [
  {
    href: "#figure-holdout",
    value: "80/20 random holdout",
    label: "New leads split between the AI agent and existing SMS",
  },
  {
    href: "#figure-vendor-call",
    value: "4 contract protections",
    label: "Limits on training, retention, breach notice and exit",
  },
] as const;

export const PUBLISHED_FIGURES = [80, 20, 4, 60] as const;
