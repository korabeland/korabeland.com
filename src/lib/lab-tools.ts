export interface LabTool {
  title: string;
  description: string;
  href: string;
}

export const labTools: LabTool[] = [
  {
    title: "Escalation break-even calculator",
    description:
      "Move the sliders to see when a local model plus a cheap monitor still beats sending the job straight to the cloud.",
    href: "/lab/escalation-break-even",
  },
  {
    title: "A day in my agent fleet",
    description:
      "Follow an illustrative morning as one plain-English goal splits across AI agents, then comes back to me to review and merge.",
    href: "/lab/agent-fleet-day",
  },
  {
    title: "AI Usage Dashboard",
    description:
      "How much I use AI, month by month: tokens by model, and the pull requests I merged.",
    href: "/ai-usage",
  },
  {
    title: "Will it fit on my device?",
    description:
      "Running AI locally feels free until a model freezes your machine or crashes on a long chat.",
    href: "/lab/will-it-fit",
  },
  {
    title: "Deploy Shield",
    description:
      "A GitHub template for TypeScript code that AI agents write. Automated checks run on every change, and nothing deploys to production until they pass.",
    href: "https://github.com/korabeland/deploy-shield",
  },
  {
    title: "Used-car search",
    description:
      "A method for buying a used car where an AI agent does the research and you make the decisions. The agent never contacts a dealer or makes an offer for you.",
    href: "https://github.com/korabeland/used-car-search",
  },
];
