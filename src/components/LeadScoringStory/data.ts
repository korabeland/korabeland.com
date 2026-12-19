import type { CutoffNote } from "../../lib/explorable";

// Relative bar heights are a drawn shape, not model output.
export const DECILE_HEIGHTS = [100, 72, 58, 45, 35, 27, 20, 15, 10, 6];

export const DECILE_NOTES: CutoffNote[] = [
  {
    upTo: 0,
    text: "All ten deciles stay in the call queue at this setting.",
  },
  {
    upTo: 90,
    text: "This example shows where the call queue would end at the selected cutoff.",
  },
  {
    upTo: 100,
    text: "At this setting, every decile sits outside the call queue.",
  },
];

export function decileReadout(cut: number, steps: number): string {
  if (cut === 0) return `All ${steps} deciles remain in the call queue.`;
  if (cut === steps) return `No calls go to any of the ${steps} deciles.`;
  if (cut === 1) return "The bottom decile sits below the cutoff.";
  const noun = cut === 1 ? "decile" : "deciles";
  return `Bottom ${cut} ${noun} sit below the cutoff.`;
}
