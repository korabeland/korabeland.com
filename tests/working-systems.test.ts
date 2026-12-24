// Intent: each project's machine shows what its caption says. AI Chatbot's are
// the published case study's: 20% to 50% of chats unanswered before, mostly after
// hours, then none missed and under 5% passed to a person. Call Tiering's steps
// are its one queue, sort by intent, and lowest tier not called. Lead Scoring's
// are its three broad tiers, then ten equal groups, then a cutoff whose lowest
// 19.7% of leads held 4.5% of applicants. AI SMS Pilot's is its case study's
// random split of new leads, 80% to the AI agent. Relocation Playbook's are its
// captions: one moved date moves everything after it, and a review catches it.
// A step picked before the one it carries on from is done must still end where
// its caption says. AI SMS Pilot's leads must land the same in every browser: one
// processor's rounding once left a lead outside its bin.
// The work list's still pictures (the approved rebrand: "machine pictures in the
// list") show each project's machine as its last step leaves it.
// Runs the real physics for every step on both stages.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { HOLDOUT_SPLIT } from "../src/components/SmsPilotStory/data";
import { type Layout, PROJECTS } from "../src/components/WorkingSystems/scenes";
import { LIMIT, Sim } from "../src/components/WorkingSystems/sim";
import { stillPicture } from "../src/components/WorkingSystems/still";

const LAYOUTS: Layout[] = ["wide", "compact"];
const [chatbot, tiering, scoring, texting, moving] = PROJECTS;

type Step = (typeof chatbot.steps)[number];

/** `after` is how far the earlier step had run when this one took it over. */
function carryOn(step: Step, layout: Layout, after: number) {
  const scene = step.scene(layout);
  if (!scene.continues) throw new Error(`${step.name} starts afresh`);
  const from = new Sim(scene.continues(layout));
  while (!from.done && from.steps < after) from.step();
  return new Sim(scene, from);
}

function settle(step: Step, layout: Layout, after?: number) {
  const sim =
    after === undefined
      ? new Sim(step.scene(layout))
      : carryOn(step, layout, after);
  sim.settle();
  // Coming to rest by itself, not being cut off while still moving.
  expect(sim.steps).toBeLessThan(LIMIT);
  return {
    scene: sim.scene,
    flaps: sim.flaps,
    balls: sim.balls.map((b) => ({ ...b.body.position, group: b.group })),
    dominoes: sim.dominoes.map(({ body }) => ({
      lean: Math.abs((body.angle * 180) / Math.PI),
      left: body.bounds.min.x,
      right: body.bounds.max.x,
    })),
  };
}

/** The balls lying between the two walls either side of a label. */
function inBin({ scene, balls }: ReturnType<typeof settle>, label: string) {
  const at = scene.labels.find(({ lines }) => lines.join(" ").includes(label));
  if (!at) throw new Error(`no bin labelled ${label}`);
  const walls = scene.bars
    .filter((b) => b.kind === "wall" && b.x1 === b.x2)
    .map((b) => b.x1);
  const left = Math.max(...walls.filter((x) => x < at.x));
  const right = Math.min(...walls.filter((x) => x > at.x));
  return balls.filter(
    (b) =>
      b.x > left &&
      b.x < right &&
      b.y > (scene.hopper?.split.y ?? scene.rampAt(b.x)),
  );
}
const AFTER_HOURS = 0;
const APPLIED = 0;
const applicants = (balls: { group: number }[]) =>
  balls.filter((b) => b.group === APPLIED).length;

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

  it("Lead Scoring's three tiers each hold applicants, so none can be dropped", () => {
    const tiers = settle(scoring.steps[0], layout);
    const bins = ["Tier 1", "Tier 2", "Tier 3"].map((t) => inBin(tiers, t));
    expect(bins.flat()).toHaveLength(tiers.scene.feed.length);
    for (const bin of bins) expect(applicants(bin)).toBeGreaterThan(0);
  });

  it("Lead Scoring sorts leads into ten equal groups, likeliest to apply first", () => {
    const levels = settle(scoring.steps[1], layout);
    const bins = Array.from({ length: 10 }, (_, i) =>
      inBin(levels, String(i + 1)),
    );
    const share = levels.scene.feed.length / 10;
    expect(bins.map((b) => b.length)).toEqual(Array(10).fill(share));
    const applied = bins.map(applicants);
    expect(applied).toEqual([...applied].sort((a, b) => b - a));
    expect(applied[0]).toBeGreaterThan(applied[9]);
  });

  it.each([
    ["shown on its own", undefined],
    ["carrying on from the ten groups", Infinity],
    ["picked while the last leads still roll", 669],
  ])("Lead Scoring's cutoff drops the two lowest groups, %s", (_, after) => {
    const { feed } = settle(scoring.steps[1], layout).scene;
    const cutoff = settle(scoring.steps[2], layout, after);
    const kept = Array.from({ length: 8 }, (_, i) =>
      inBin(cutoff, String(i + 1)),
    ).flat();
    expect(kept).toHaveLength(cutoff.balls.length);
    // The published shares, to the nearest whole ball.
    expect(feed.length - kept.length).toBe(Math.round(feed.length * 0.197));
    expect(applicants(feed) - applicants(kept)).toBe(
      Math.round(applicants(feed) * 0.045),
    );
  });

  it("AI SMS Pilot holds one group of matching leads above the gate", () => {
    const { scene, balls } = settle(texting.steps[0], layout);
    expect(balls).toHaveLength(scene.hopper?.balls.length ?? 0);
    expect(new Set(balls.map((b) => b.group)).size).toBe(1);
    for (const b of balls) {
      expect(b.y).toBeLessThan(scene.hopper?.gate.y1 ?? 0);
    }
  });

  it.each([0, 32])(
    "AI SMS Pilot gathers the leads above the gate before it opens, picked %i steps into their drop",
    (after) => {
      const split = carryOn(texting.steps[1], layout, after);
      while (split.gateShut) split.step();
      expect(split.balls).toHaveLength(split.scene.hopper?.balls.length ?? 0);
      for (const { body } of split.balls) {
        expect(body.position.y).toBeLessThan(split.scene.hopper?.gate.y1 ?? 0);
        // A ball still dropping moves several pixels a step.
        expect(body.speed).toBeLessThan(1);
      }
    },
  );

  it.each([
    ["shown on its own", undefined],
    ["carrying on from the one group", Infinity],
    ["picked while the leads still drop", 32],
  ])("AI SMS Pilot splits every lead as published, %s", (_, after) => {
    const step = texting.steps[1];
    const split = settle(step, layout, after);
    const usual = inBin(split, "Usual texts");
    const agent = inBin(split, "AI agent");
    const total = split.scene.hopper?.balls.length ?? 0;
    expect(usual.length + agent.length).toBe(total);
    const [toAgent, toUsual] = HOLDOUT_SPLIT.map(({ percent }) => percent);
    expect(step.say).toContain(`${toAgent}% of leads to the AI agent`);
    expect(step.say).toContain(`${toUsual}% keep the usual texts`);
    expect((100 * agent.length) / total).toBe(toAgent);
    expect(new Set(usual.map((b) => b.group)).size).toBe(1);
    expect(new Set(agent.map((b) => b.group)).size).toBe(1);
    expect(usual[0].group).not.toBe(agent[0].group);
  });

  it("AI SMS Pilot's leads land in the same places on every processor", () => {
    const land = () => settle(texting.steps[1], layout).balls;
    const here = land();
    onTestFinished(() => void vi.restoreAllMocks());
    // Processors disagree on the last digits of these, so this rounds them up.
    for (const name of ["sin", "cos", "atan2"] as const) {
      const real = Math[name] as (...args: number[]) => number;
      vi.spyOn(Math, name).mockImplementation(
        (...args: number[]) => real(...args) * (1 + 2 * Number.EPSILON),
      );
    }
    const there = land();
    expect(there).toHaveLength(here.length);
    there.forEach((ball, i) => {
      expect(ball.x).toBeCloseTo(here[i].x, 3);
      expect(ball.y).toBeCloseTo(here[i].y, 3);
    });
  });

  it("Relocation Playbook's one moved date knocks over all eight parts, still on the stage", () => {
    const { scene, dominoes, balls } = settle(moving.steps[0], layout);
    expect(dominoes).toHaveLength(8);
    for (const { lean, left, right } of dominoes) {
      expect(lean).toBeGreaterThan(45);
      expect(left).toBeGreaterThan(0);
      expect(right).toBeLessThan(scene.W);
    }
    expect(balls[0].x + scene.r).toBeLessThan(scene.W);
  });

  it("Relocation Playbook's review catches the first part and leaves seven standing", () => {
    const [first, ...rest] = settle(moving.steps[1], layout).dominoes;
    expect(first.lean).toBeGreaterThan(10);
    expect(first.lean).toBeLessThan(45);
    expect(rest).toHaveLength(7);
    for (const { lean } of rest) expect(lean).toBeLessThan(3);
  });
});

describe("still pictures", () => {
  it.each(PROJECTS.filter(({ href }) => href.startsWith("/work/")))(
    "$name's shows every ball and its mark where the last step leaves them, and every label",
    ({ steps }) => {
      const last = steps[steps.length - 1];
      const { scene, balls } = settle(last, "compact");
      const picture = new DOMParser().parseFromString(
        `<svg xmlns="http://www.w3.org/2000/svg">${stillPicture(scene, 19)}</svg>`,
        "image/svg+xml",
      );
      const centres = Array.from(
        picture.querySelectorAll("circle, path"),
        (shape) => {
          const at = (name: string) => Number(shape.getAttribute(name));
          if (shape.tagName === "circle") return { x: at("cx"), y: at("cy") };
          const corners = (shape.getAttribute("d") ?? "")
            .split(/[MLZ]/)
            .filter(Boolean)
            .map((corner) => corner.split(" ").map(Number));
          const middle = (axis: number) =>
            corners.reduce((sum, corner) => sum + corner[axis], 0) /
            corners.length;
          return { x: middle(0), y: middle(1) };
        },
      );
      expect(balls.length).toBeGreaterThan(0);
      // Two shapes each: the ball, and the mark that tells its group apart.
      expect(
        balls.filter(
          ({ x, y }) =>
            centres.filter((c) => Math.hypot(c.x - x, c.y - y) < 0.2).length !==
            2,
        ),
      ).toEqual([]);
      expect(
        Array.from(picture.querySelectorAll("text"), (t) => t.textContent),
      ).toEqual(
        expect.arrayContaining(scene.labels.flatMap(({ lines }) => lines)),
      );
    },
  );
});
