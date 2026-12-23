// Intent: the home page tree shows what its captions say, on a computer and with
// a phone's half as many leaves. AI Chatbot: 20% to 50% of chats unanswered
// before, mostly after hours, then none. Call Tiering: the lowest tier drops away.
// Lead Scoring: ten equal groups, and a cutoff under which the lowest 19.7% of
// leads held 4.5% of applicants. AI SMS Pilot: the case study's 80% to 20% split.
import { describe, expect, it } from "vitest";
import { type Leaf, PROJECTS } from "../src/components/ProjectTree/scenes";
import { HOLDOUT_SPLIT } from "../src/components/SmsPilotStory/data";

const SOLID = 0;
const EMPTY = 1;
const YELLOW = 2;

const [chatbot, tiering, scoring, texting] = PROJECTS;
const share = (part: Leaf[], all: Leaf[]) => (100 * part.length) / all.length;

describe.each([300, 150])("with %i leaves", (count) => {
  it("AI Chatbot's empty leaves are 20% to 50%, mostly after hours, and all fill", () => {
    const [before, after] = chatbot.steps.map((s) => s.shape(count).leaves);
    const empty = before.filter((leaf) => leaf.kind === EMPTY);
    expect(share(empty, before)).toBeGreaterThanOrEqual(20);
    expect(share(empty, before)).toBeLessThanOrEqual(50);
    const [day, night] = chatbot.steps[0].labels;
    expect(night.text).toBe("After hours");
    const nights = empty.filter((leaf) => leaf.x > (day.x + night.x) / 2);
    expect(nights.length).toBeGreaterThan(empty.length / 2);
    expect(after.filter((leaf) => leaf.kind === EMPTY)).toEqual([]);
  });

  it("Call Tiering's lowest tier falls to the ground and the others stay", () => {
    const [, sorted, cut] = tiering.steps.map((s) => s.shape(count).leaves);
    const lowest = sorted.filter((leaf) => leaf.kind === YELLOW);
    expect(lowest.length).toBeGreaterThan(0);
    expect(lowest.some((leaf) => leaf.fallen)).toBe(false);
    // One or two still cling to the cut branch.
    const fallen = cut.filter((leaf) => leaf.fallen);
    expect(share(fallen, lowest)).toBeGreaterThan(95);
    expect(fallen.every((leaf) => leaf.kind === YELLOW)).toBe(true);
    expect(cut.filter((leaf) => leaf.kind !== YELLOW)).toEqual(
      sorted.filter((leaf) => leaf.kind !== YELLOW),
    );
  });

  it("Lead Scoring's ten groups are equal, likeliest to apply first, with few applicants below the cutoff", () => {
    const [, levels, cutoff] = scoring.steps.map((s) => s.shape(count));
    const layers = new Map<number, Leaf[]>();
    for (const leaf of levels.leaves) {
      const height = levels.limbs.get(leaf.branch)?.curve[1] ?? 0;
      layers.set(height, [...(layers.get(height) ?? []), leaf]);
    }
    const groups = [...layers].sort(([a], [b]) => a - b).map(([, l]) => l);
    expect(groups.map((g) => g.length)).toEqual(Array(10).fill(count / 10));
    const applied = (leaves: Leaf[]) => leaves.filter((l) => l.kind === SOLID);
    const each = groups.map((group) => applied(group).length);
    expect(each).toEqual([...each].sort((a, b) => b - a));
    expect(each[0]).toBeGreaterThan(each[9]);

    const line = cutoff.extras.cutoff?.y ?? 0;
    const below = cutoff.leaves.filter((leaf) => leaf.y > line);
    // The published shares, as near as whole leaves in equal groups come.
    expect(share(below, cutoff.leaves)).toBeCloseTo(19.7, 0);
    expect(applied(below)).toHaveLength(
      Math.round(applied(cutoff.leaves).length * 0.045),
    );
  });

  it("AI SMS Pilot splits one group of leads as published", () => {
    const [together, split] = texting.steps.map((s) => s.shape(count).leaves);
    expect(new Set(together.map((leaf) => leaf.kind)).size).toBe(1);
    const [toAgent, toUsual] = HOLDOUT_SPLIT.map(({ percent }) => percent);
    const kinds = [YELLOW, SOLID].map((kind) =>
      split.filter((leaf) => leaf.kind === kind),
    );
    expect(kinds.map((leaves) => share(leaves, split))).toEqual([
      toAgent,
      toUsual,
    ]);
    // Each group hangs under its own label.
    const { labels } = texting.steps[1];
    for (const [i, text] of ["AI agent", "Usual texts"].entries()) {
      const middle =
        kinds[i].reduce((sum, { x }) => sum + x, 0) / kinds[i].length;
      const nearest = [...labels].sort(
        (a, b) => Math.abs(a.x - middle) - Math.abs(b.x - middle),
      )[0];
      expect(nearest.text).toBe(text);
    }
  });
});
