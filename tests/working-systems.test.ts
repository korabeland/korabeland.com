// Intent: each home page machine shows what its caption says. The CX Strategy
// counts are the published case study's (15, 12 and 11 of 17 teams), and Call
// Tiering's steps are its one queue, sort by intent, and lowest tier not called.
// Runs the real physics for every step on both stages.
import { describe, expect, it } from "vitest";
import { type Layout, PROJECTS } from "../src/components/WorkingSystems/scenes";
import { LIMIT, Sim } from "../src/components/WorkingSystems/sim";

const LAYOUTS: Layout[] = ["wide", "compact"];
const [cx, tiering] = PROJECTS;

function settle(step: (typeof cx.steps)[number], layout: Layout) {
  const sim = new Sim(step.scene(layout)).settle();
  // Coming to rest by itself, not being cut off while still moving.
  expect(sim.steps).toBeLessThan(LIMIT);
  return {
    scene: sim.scene,
    balls: sim.balls.map((b) => ({ ...b.body.position, group: b.group })),
  };
}

describe.each(LAYOUTS)("%s stage", (layout) => {
  it.each([
    [0, 15],
    [1, 12],
    [2, 11],
  ])("CX Strategy step %i drops %i of 17 balls into the tray", (i, raised) => {
    const { scene, balls } = settle(cx.steps[i], layout);
    // Between the tray's two walls, so a ball left on the funnel does not count.
    const [left, right] = scene.bars
      .filter((b) => b.kind === "wall" && b.y2 === scene.F)
      .map((b) => b.x1);
    const tray = balls.filter(
      (b) => b.y > scene.H * 0.4 && b.x > left && b.x < right,
    );
    const tubes = balls.filter((b) => b.y < scene.H * 0.4);
    expect([tray.length, tubes.length]).toEqual([raised, 17 - raised]);
    expect(scene.labels[0].lines).toEqual([`${raised} of 17 teams`]);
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
