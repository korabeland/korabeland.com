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
];
