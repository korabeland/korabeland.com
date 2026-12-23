// Intent: each home page machine shows what its caption says. AI Chatbot's are
// the published case study's: 20% to 50% of chats unanswered before, mostly after
// hours, then none missed and under 5% passed to a person. Call Tiering's steps
// are its one queue, sort by intent, and lowest tier not called.
// Runs the real physics for every step on both stages.
import { describe, expect, it } from "vitest";
import { type Layout, PROJECTS } from "../src/components/WorkingSystems/scenes";
import { LIMIT, Sim } from "../src/components/WorkingSystems/sim";

const LAYOUTS: Layout[] = ["wide", "compact"];
const [chatbot, tiering] = PROJECTS;

function settle(step: (typeof chatbot.steps)[number], layout: Layout) {
  const sim = new Sim(step.scene(layout)).settle();
  // Coming to rest by itself, not being cut off while still moving.
  expect(sim.steps).toBeLessThan(LIMIT);
  return {
    scene: sim.scene,
    flaps: sim.flaps,
    balls: sim.balls.map((b) => ({ ...b.body.position, group: b.group })),
  };
}

/** The balls lying between the two walls either side of a label. */
function inBin({ scene, balls }: ReturnType<typeof settle>, label: string) {
  const at = scene.labels.find(({ lines }) => lines.join(" ").includes(label));
  if (!at) throw new Error(`no bin labelled ${label}`);
  const walls = scene.bars.filter((b) => b.kind === "wall").map((b) => b.x1);
  const left = Math.max(...walls.filter((x) => x < at.x));
  const right = Math.min(...walls.filter((x) => x > at.x));
  return balls.filter(
    (b) => b.x > left && b.x < right && b.y > scene.rampAt(b.x),
  );
}
const AFTER_HOURS = 0;

describe.each(LAYOUTS)("%s stage", (layout) => {
  it("AI Chatbot loses 20% to 50% of chats through the gap before, most of them after hours", () => {
    const before = settle(chatbot.steps[0], layout);
    const missed = inBin(before, "Missed");
    const answered = inBin(before, "Answered");
    expect(missed.length + answered.length).toBe(before.scene.feed.length);
    const share = missed.length / before.scene.feed.length;
    expect(share).toBeGreaterThanOrEqual(0.2);
    expect(share).toBeLessThanOrEqual(0.5);
    const night = missed.filter((b) => b.group === AFTER_HOURS);
    expect(night.length).toBeGreaterThan(missed.length / 2);
    // Left hanging open, so the still picture shows the gap.
    expect(before.flaps[0]).toBeGreaterThan(0.95);
  });

  it("AI Chatbot misses none after, and passes under 5% to an advisor", () => {
    const after = settle(chatbot.steps[1], layout);
    const total = after.scene.feed.length;
    const advisor = inBin(after, "dvisor").length;
    expect(inBin(after, "None missed")).toEqual([]);
    expect(advisor).toBeGreaterThan(0);
    expect(advisor / total).toBeLessThan(0.05);
    expect(inBin(after, "by the chatbot")).toHaveLength(total - advisor);
  });

  it("Call Tiering puts every ball in one queue before sorting", () => {
    const { scene, balls } = settle(tiering.steps[0], layout);
    expect(balls).toHaveLength(scene.feed.length);
    const queue = scene.labels[0];
    for (const b of balls) {
      expect(Math.abs(b.x - queue.x)).toBeLessThan(scene.W * 0.16);
      expect(b.y).toBeGreaterThan(scene.rampAt(b.x));
    }
  });

  it.each([
    ["sorts each ball into its own tier's bin", 1, [1, 2, 3]],
    ["lets the lowest tier roll past", 2, [1, 2]],
  ])("Call Tiering %s", (_, step, tiers) => {
    const { scene, balls } = settle(tiering.steps[step], layout);
    const fed = scene.feed.filter((b) => tiers.includes(b.group + 1));
    expect(balls).toHaveLength(fed.length);
    for (const b of balls) {
      const nearest = scene.labels.reduce((best, label) =>
        Math.abs(label.x - b.x) < Math.abs(best.x - b.x) ? label : best,
      );
      expect(nearest.lines[0]).toContain(`Tier ${b.group + 1}`);
      expect(b.y).toBeGreaterThan(scene.rampAt(b.x));
    }
  });
});
