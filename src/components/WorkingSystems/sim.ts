// The physics of one scene, with no drawing and no DOM, so Vitest can check
// where every ball comes to rest.

import Matter from "matter-js";
import type { Bar, Domino, Group, Scene } from "./scenes";

const { Bodies, Body, Composite, Engine } = Matter;

/** Milliseconds per step. Fixed, so a scene always plays out the same way. */
export const STEP = 1000 / 60;
/** A scene still moving after this many steps is stopped where it is. */
export const LIMIT = 2400;

/** How much deeper a ramp's body is than drawn, so a fast ball cannot tunnel through. */
const EXTRA_DEPTH = 22;

/** Steps for balls to come to rest in a hopper before its gate opens. */
const GATE_WAIT = 150;

/** Sideways speed a step adds to a ball falling from a hopper, toward its bin. */
const LEAN = 0.2;

const EVERYTHING = 0x7fffffff;
const SCENERY = 1;
const LOOSE = 2 << 21;
const doorCategory = (door: number) => 2 << (door + 1);

export interface Ball {
  body: Matter.Body;
  group: Group;
  door: number;
  /** Below the drawn ramp, and slowed so it lands under its door. */
  through: boolean;
}

function barBody(bar: Bar, mask = EVERYTHING, extra = 0) {
  const { x1, y1, x2, y2, thick, kind } = bar;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const depth = kind === "wall" ? thick : thick + EXTRA_DEPTH;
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
  readonly dominoes: { body: Matter.Body; domino: Domino }[] = [];
  steps = 0;
  done = false;
  private readonly engine = Engine.create({
    gravity: { x: 0, y: 1 },
    positionIterations: 8,
    velocityIterations: 6,
  });
  /** How far each door's flap hangs open, from 0 shut to 1. */
  readonly flaps: number[];
  private readonly gate?: Matter.Body;
  gateShut = false;
  private gateOpens = Infinity;
  private fed = 0;
  private nextFeed: number;
  private idle = 0;

  /** `from` is the step this scene carries on from, done or not; it gives up its balls. */
  constructor(
    readonly scene: Scene,
    private from?: Sim,
  ) {
    const { W, F, bars, doors, rampAt, hopper, dominoes = [] } = scene;
    const world = this.engine.world;
    const floorFrom = scene.floorFrom ?? -W;
    Composite.add(world, [
      Bodies.rectangle(
        (floorFrom + W * 2) / 2,
        F + 60,
        W * 2 - floorFrom,
        120,
        {
          isStatic: true,
          friction: 0.5,
          collisionFilter: { category: SCENERY },
        },
      ),
      ...bars
        .filter((b) => !b.ghost)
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

    for (const domino of dominoes) {
      const { x, y, width, height } = domino;
      const body = Bodies.rectangle(x, y, width, height, {
        friction: 0.35,
        frictionStatic: 0.6,
        restitution: 0.02,
        density: 0.0012,
      });
      Composite.add(world, body);
      this.dominoes.push({ body, domino });
    }

    if (hopper) {
      const { x: divider, y: top, left, right } = hopper.split;
      const lid = (bin: number, x1: number, x2: number) =>
        barBody(
          { x1, y1: top, x2, y2: top, thick: 1, kind: "ramp" },
          doorCategory(bin),
        );
      // Runs on under the funnel's sides, so a ball cannot be forced off its end.
      this.gate = barBody(hopper.gate, EVERYTHING, scene.r * 6);
      this.gateShut = true;
      Composite.add(world, [
        this.gate,
        ...hopper.pegs.map(({ x, y }) =>
          Bodies.circle(x, y, hopper.pegRadius, {
            isStatic: true,
            restitution: 0.5,
            friction: 0,
          }),
        ),
        // Unseen, and shut only to the balls bound for the other bin.
        lid(1, left, divider),
        lid(0, divider, right),
      ]);
      // Balls carried over are already at rest, so the gate need not wait.
      if (hopper.opens) this.gateOpens = from ? 10 : GATE_WAIT;
    }

    this.nextFeed = scene.feedAfter ?? 0;
    if (from) {
      this.fed = scene.feed.length;
      this.balls.push(...from.balls);
    } else {
      for (const { x, y, bin } of hopper?.balls ?? []) this.add(x, y, 1, bin);
    }
  }

  /** The scene to draw. The earlier step stays up until it has finished. */
  get stage() {
    return this.from?.scene ?? this.scene;
  }

  /** Every ball is on the stage, so another step can take them over. */
  get allFed() {
    return this.fed === this.scene.feed.length;
  }

  private runHopper() {
    const { hopper, r } = this.scene;
    if (!hopper || !this.gate) return;
    if (this.gateShut && this.steps >= this.gateOpens) {
      this.gateShut = false;
      Composite.remove(this.engine.world, this.gate);
    }
    if (this.gateShut) return;
    const { x, y } = hopper.split;
    const neck = (hopper.gate.x1 + hopper.gate.x2) / 2;
    for (const ball of this.balls) {
      const { position, velocity, speed, collisionFilter } = ball.body;
      if (ball.group !== 1 || position.y < hopper.gate.y1 - r) continue;
      const side = ball.door === 0 ? -1 : 1;
      if (position.y > y) {
        ball.group = ball.door === 0 ? 0 : 2;
        collisionFilter.mask = EVERYTHING;
      } else if (position.y <= hopper.pegs[0].y) {
        // Frees a ball wedged in the neck.
        if (speed < 0.25) {
          const way = Math.sign(neck - position.x) || 1;
          Body.setVelocity(ball.body, { x: way * 1.2, y: velocity.y });
        }
      } else {
        const over = (position.x - x) * side >= r;
        // Balls crossing to opposite bins would jam above the divider.
        collisionFilter.mask = over ? EVERYTHING : SCENERY;
        // Capped, or a ball gathers enough speed to clear the outer wall.
        if (speed < 0.25 || (!over && velocity.x * side < 2)) {
          Body.setVelocity(ball.body, {
            x: velocity.x + side * LEAN,
            y: velocity.y,
          });
        }
      }
    }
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
      friction: this.scene.hopper ? 0 : 0.002,
      frictionStatic: 0,
      frictionAir: compact ? 0.0025 : 0.001,
      // Heavy enough to push over a domino many times its size.
      density: this.dominoes.length ? 0.004 : 0.001,
      collisionFilter: {
        category: door >= 0 ? doorCategory(door) : LOOSE,
        mask: EVERYTHING,
      },
    });
    if (this.scene.hopper) {
      // Processors round a turn's sines differently, and balls that spin or rub
      // magnify that until each browser settles its own pile.
      Body.setInertia(body, Infinity);
      // Tilts only the drawn mark, as level bars read as minus signs. Set to
      // different values, the two would set it spinning.
      Object.assign(body, { angle: x, anglePrev: x });
    }
    Composite.add(this.engine.world, body);
    this.balls.push({ body, group, door, through: false });
    return body;
  }

  step() {
    if (this.from) {
      // Balls taken over while they still move come to rest in the wrong places.
      if (!this.from.done) {
        this.from.step();
        return;
      }
      Composite.add(
        this.engine.world,
        this.balls.map(({ body }) => body),
      );
      this.from = undefined;
    }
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
      const { door: index, body } = ball;
      const door = scene.doors[index];
      if (!door || body.collisionFilter.category === LOOSE) continue;
      const { x, y } = body.position;
      if (x >= door.to + r * 0.5 || y <= rampAt(x) - r * 3) continue;
      // Over its own door a ball ignores the others, so the queue behind it
      // cannot push it past.
      body.collisionFilter.mask = SCENERY;
      const under = y - rampAt(x) - scene.thick - r * 1.05;
      if (under > 0 && !ball.through) {
        ball.through = true;
        Body.setVelocity(body, {
          x: body.velocity.x * (scene.W < 900 ? 0.2 : 0.6),
          y: body.velocity.y,
        });
      }
      // Any sooner and the door's own body would throw it out sideways.
      if (under > EXTRA_DEPTH) {
        body.collisionFilter.mask = EVERYTHING;
        body.collisionFilter.category = LOOSE;
      }
    }

    this.swing();
    this.runHopper();
    Engine.update(this.engine, STEP);

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const { x, y } = this.balls[i].body.position;
      if (y > scene.H + 90 || x < -60) {
        Composite.remove(this.engine.world, this.balls[i].body);
        this.balls.splice(i, 1);
      }
    }

    const resting =
      this.allFed &&
      !(this.gateShut && scene.hopper?.opens) &&
      [...this.balls, ...this.dominoes].every((b) => b.body.speed <= 0.32);
    this.idle = resting ? this.idle + 1 : 0;
    if (this.idle > 50 || this.steps >= LIMIT) this.done = true;
  }

  settle() {
    while (!this.done) this.step();
    return this;
  }
}
