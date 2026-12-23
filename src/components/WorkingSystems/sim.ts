// The physics of one scene, with no drawing and no DOM, so Vitest can check
// where every ball comes to rest.

import Matter from "matter-js";
import type { Bar, Group, Scene } from "./scenes";

const { Bodies, Body, Composite, Engine } = Matter;

/** Milliseconds per step. Fixed, so a scene always plays out the same way. */
export const STEP = 1000 / 60;
/** A scene still moving after this many steps is stopped where it is. */
export const LIMIT = 2400;

const EVERYTHING = 0x7fffffff;
const SCENERY = 1;
const LOOSE = 2 << 21;
const doorCategory = (door: number) => 2 << (door + 1);

export interface Ball {
  body: Matter.Body;
  group: Group;
  door: number;
  through: boolean;
}

function barBody(bar: Bar, mask = EVERYTHING, extra = 0) {
  const { x1, y1, x2, y2, thick, kind } = bar;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  // Ramps are thicker than drawn so a fast ball cannot tunnel through.
  const depth = kind === "wall" ? thick : thick + 22;
  const offset = kind === "wall" ? 0 : depth / 2;
  return Bodies.rectangle(
    (x1 + x2) / 2 - Math.sin(angle) * offset,
    (y1 + y2) / 2 + Math.cos(angle) * offset,
    length + extra,
    depth,
    {
      isStatic: true,
      angle,
      friction: kind === "wall" ? 0.02 : 0.001,
      frictionStatic: 0,
      restitution: 0.12,
      collisionFilter: { category: SCENERY, mask },
    },
  );
}

export class Sim {
  readonly balls: Ball[] = [];
  steps = 0;
  done = false;
  private readonly engine = Engine.create({
    gravity: { x: 0, y: 1 },
    positionIterations: 8,
    velocityIterations: 6,
  });
  /** How far each door's flap hangs open, from 0 shut to 1. */
  readonly flaps: number[];
  private fed = 0;
  private nextFeed = 0;
  private idle = 0;

  constructor(readonly scene: Scene) {
    const { W, F, bars, doors, rampAt } = scene;
    const world = this.engine.world;
    Composite.add(world, [
      Bodies.rectangle(W / 2, F + 60, W * 3, 120, {
        isStatic: true,
        friction: 0.5,
        collisionFilter: { category: SCENERY },
      }),
      ...bars
        .filter((b) => b.kind !== "drawn")
        .map((b) => barBody(b, EVERYTHING, b.kind === "wall" ? 0 : 1)),
      // Well outside the stage, past where balls roll off the end of the ramp.
      Bodies.rectangle(-130, 0, 60, 3000, { isStatic: true }),
      Bodies.rectangle(W + 160, 0, 60, 3000, { isStatic: true }),
    ]);
    doors.forEach((door, i) => {
      const gap: Bar = {
        x1: door.from,
        y1: rampAt(door.from),
        x2: door.to,
        y2: rampAt(door.to),
        thick: scene.thick,
        kind: "ramp",
      };
      if (door.kind !== "open") {
        Composite.add(world, barBody(gap, EVERYTHING & ~doorCategory(i), 2));
      }
      const x = door.from - 4;
      const height = scene.W < 900 ? 70 : 120;
      Composite.add(
        world,
        Bodies.rectangle(x, rampAt(x) - height * 0.12, 8, height, {
          isStatic: true,
          friction: 0,
          restitution: 0,
          collisionFilter: { category: SCENERY, mask: doorCategory(i) },
        }),
      );
    });
    this.flaps = doors.map((door) => (door.kind === "flap" ? 1 : 0));
  }

  // A flap hangs open and shuts under each ball that is to pass over it. Only
  // for show: the ball filters decide who falls through.
  private swing() {
    const { doors, r, rampAt } = this.scene;
    doors.forEach((door, i) => {
      if (door.kind !== "flap") return;
      const near = (reach: number) =>
        this.balls.filter(({ body: { position: p } }) => {
          const above = p.y < rampAt(p.x) + r;
          return above && p.x < door.to + r * reach && p.x > door.from - r;
        });
      const open =
        near(4).some((b) => b.door === i) || !near(6).some((b) => b.door !== i);
      this.flaps[i] += ((open ? 1 : 0) - this.flaps[i]) * 0.28;
    });
  }

  private add(x: number, y: number, group: Group, door: number) {
    const compact = this.scene.W < 900;
    const body = Bodies.polygon(x, y, 22, this.scene.r, {
      restitution: 0.42,
      friction: 0.002,
      frictionStatic: 0,
      frictionAir: compact ? 0.0025 : 0.001,
      density: 0.001,
      collisionFilter: {
        category: door >= 0 ? doorCategory(door) : LOOSE,
        mask: EVERYTHING,
      },
    });
    Composite.add(this.engine.world, body);
    this.balls.push({ body, group, door, through: false });
    return body;
  }

  step() {
    const { scene } = this;
    const { r, feed, rampAt } = scene;
    this.steps++;
    if (feed.length > this.fed && this.steps >= this.nextFeed) {
      const x = scene.W + r * 2 + 6;
      const { group, door } = feed[this.fed++];
      const body = this.add(x, rampAt(x) - r * 1.15, group, door);
      Body.setVelocity(body, {
        x: scene.feedSpeed,
        y: -scene.feedSpeed * 0.085,
      });
      this.nextFeed += scene.feedEvery;
    }
    for (const ball of this.balls) {
      if (ball.door < 0 || ball.through) continue;
      const door = scene.doors[ball.door];
      const { x, y } = ball.body.position;
      if (x >= door.to + r * 0.5 || y <= rampAt(x) - r * 3) continue;
      // Over its own door a ball ignores the others, so the queue behind it
      // cannot push it past.
      ball.body.collisionFilter.mask = SCENERY;
      if (y > rampAt(x) + scene.thick + r * 1.05) {
        ball.through = true;
        const { velocity } = ball.body;
        Body.setVelocity(ball.body, {
          x: velocity.x * (scene.W < 900 ? 0.2 : 0.6),
          y: velocity.y,
        });
        ball.body.collisionFilter.mask = EVERYTHING;
        ball.body.collisionFilter.category = LOOSE;
      }
    }

    this.swing();
    Engine.update(this.engine, STEP);

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const { x, y } = this.balls[i].body.position;
      if (y > scene.H + 90 || x < -60) {
        Composite.remove(this.engine.world, this.balls[i].body);
        this.balls.splice(i, 1);
      }
    }

    const resting =
      this.fed === feed.length && this.balls.every((b) => b.body.speed <= 0.32);
    this.idle = resting ? this.idle + 1 : 0;
    if (this.idle > 50 || this.steps >= LIMIT) this.done = true;
  }

  settle() {
    while (!this.done) this.step();
    return this;
  }
}
