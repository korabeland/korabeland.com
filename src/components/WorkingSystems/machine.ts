// Draws one scene at a time on the home page canvas, in the current palette.

import type { Bar, Domino, Group, Layout, Scene } from "./scenes";
import { Sim, STEP } from "./sim";

/** Room above each stage for balls and marks that start over it. */
const HEADROOM: Record<Layout, number> = { wide: 50, compact: 10 };
/** Steps before new balls arrive, so the last scene's can fall out of view. */
const HANDOVER = 34;

interface Falling {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  piece: { group: Group; r: number } | Domino;
}

export class Machine {
  private sim!: Sim;
  private make!: (layout: Layout) => Scene;
  private layout: Layout = "wide";
  private falling: Falling[] = [];
  private wait = 0;
  private frame = 0;
  private settling = 0;
  private scale = 1;
  private offset = { x: 0, y: 0 };
  private readonly context: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no 2d canvas");
    this.context = context;
    new ResizeObserver(() => this.resize()).observe(canvas);
    new MutationObserver(() => this.draw()).observe(document.documentElement, {
      attributeFilter: ["data-time"],
    });
    void document.fonts.ready.then(() => this.draw());
    this.fit();
  }

  get done() {
    return this.sim.done;
  }

  /** `still` shows the finished scene without moving anything on the way. */
  show(make: (layout: Layout) => Scene, still: boolean) {
    const old = this.sim;
    const scene = make(this.layout);
    const carriesOn = !still && old?.allFed && scene.continues === this.make;
    this.make = make;
    this.stop();
    this.sim = new Sim(scene, carriesOn ? old : undefined);
    delete this.canvas.dataset.settled;
    if (still) {
      this.falling = [];
      this.wait = 0;
      this.settleThenDraw();
      return;
    }
    if (old && !carriesOn) {
      const { r } = old.scene;
      this.falling = [
        ...old.balls.map(({ body, group }) => ({ body, piece: { group, r } })),
        ...old.dominoes.map(({ body, domino }) => ({ body, piece: domino })),
      ].map(({ body: { position, velocity, angle }, piece }) => ({
        ...position,
        vx: velocity.x * 0.6,
        vy: velocity.y,
        angle,
        piece,
      }));
      this.wait = HANDOVER;
    }
    this.run();
  }

  pause() {
    this.stop();
  }

  resume() {
    this.run();
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.settling);
    this.frame = 0;
    this.settling = 0;
  }

  private settleThenDraw() {
    const sim = this.sim;
    const slice = () => {
      const until = performance.now() + 12;
      while (!sim.done && performance.now() < until) sim.step();
      if (!sim.done) {
        this.settling = window.setTimeout(slice, 0);
        return;
      }
      this.settling = 0;
      this.draw();
    };
    // Marks the drawing as not ready until the first slice has a result.
    this.settling = -1;
    slice();
  }

  private run() {
    if (this.frame || this.sim.done) return;
    let last = performance.now();
    let owed = STEP;
    const tick = (now: number) => {
      owed += Math.min(50, now - last);
      last = now;
      for (let i = 0; i < 3 && owed >= STEP; i++, owed -= STEP) this.advance();
      this.draw();
      this.frame = this.sim.done ? 0 : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private advance() {
    for (const it of this.falling) {
      it.vy += 0.55;
      it.y += it.vy;
      it.x += it.vx;
      it.angle += 0.02;
    }
    this.falling = this.falling.filter((it) => it.y < this.sim.scene.H + 120);
    if (this.wait > 0) this.wait--;
    else this.sim.step();
  }

  private fit() {
    const width = this.canvas.clientWidth || 900;
    const height = this.canvas.clientHeight || 300;
    this.layout = width <= 680 ? "compact" : "wide";
    const stageWidth = this.layout === "compact" ? 390 : 1440;
    const stageHeight = this.layout === "compact" ? 400 : 350;
    this.scale = Math.min(
      width / stageWidth,
      height / (stageHeight + HEADROOM[this.layout]),
    );
    this.offset = {
      x: (width - stageWidth * this.scale) / 2,
      y: height - stageHeight * this.scale,
    };
    const density = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = width * density;
    this.canvas.height = height * density;
  }

  private resize() {
    const before = this.layout;
    this.fit();
    if (!this.make) return;
    if (before === this.layout) this.draw();
    // The two stages are different machines; show the new one finished.
    else this.show(this.make, true);
  }

  private draw() {
    const { context: c, canvas, sim, scale, offset } = this;
    // A still scene appears only finished, never part way through its fall.
    if (!sim || (this.settling && !sim.done)) return;
    if (sim.done) canvas.dataset.settled = "";
    const { stage: scene } = sim;
    const style = getComputedStyle(document.documentElement);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const ink = token("--ink");
    const paper = token("--paper");
    const fill = [ink, paper, token("--signal")];
    const edge = [ink, ink, token("--signal-edge")];
    const mark = [paper, ink, token("--on-signal")];
    const density = canvas.width / (canvas.clientWidth || canvas.width);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(
      density * scale,
      0,
      0,
      density * scale,
      density * offset.x,
      density * offset.y,
    );

    const ball = (
      x: number,
      y: number,
      angle: number,
      group: Group,
      r: number,
    ) => {
      c.fillStyle = fill[group];
      c.strokeStyle = edge[group];
      c.lineWidth = r * 0.17;
      c.beginPath();
      c.arc(x, y, r * 0.9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Each group has its own mark, so colour is never the only difference.
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.fillStyle = mark[group];
      c.strokeStyle = mark[group];
      c.beginPath();
      if (group === 0) {
        c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
        c.fill();
      } else if (group === 1) {
        c.lineWidth = r * 0.2;
        c.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        c.stroke();
      } else {
        c.fillRect(-r * 0.55, -r * 0.12, r * 1.1, r * 0.24);
      }
      c.restore();
    };

    const domino = (
      x: number,
      y: number,
      angle: number,
      { width, height, text }: Domino,
    ) => {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.fillStyle = ink;
      c.fillRect(-width / 2, -height / 2, width, height);
      // Keeps fallen dominoes apart where they lie on each other.
      c.strokeStyle = paper;
      c.lineWidth = 1.5;
      c.strokeRect(-width / 2, -height / 2, width, height);
      c.rotate(Math.PI / 2);
      c.fillStyle = paper;
      const size = this.layout === "compact" ? 13 : 27;
      c.font = `700 ${size}px ${token("--font-body")}`;
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(text, -height / 2 + size / 2, 0);
      c.restore();
    };

    const line = ({ x1, y1, x2, y2, thick, kind, accent }: Bar) => {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const down = kind === "wall" ? 0 : thick / 2;
      const dx = -Math.sin(angle) * down;
      const dy = Math.cos(angle) * down;
      const stroke = (colour: string, width: number) => {
        c.strokeStyle = colour;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(x1 + dx, y1 + dy);
        c.lineTo(x2 + dx, y2 + dy);
        c.stroke();
      };
      stroke(accent ? edge[2] : ink, thick);
      if (accent) stroke(fill[2], thick * 0.7);
    };

    for (const { x, y, angle, piece } of this.falling) {
      if ("text" in piece) domino(x, y, angle, piece);
      else ball(x, y, angle, piece.group, piece.r);
    }
    for (const { body, group } of sim.balls) {
      ball(body.position.x, body.position.y, body.angle, group, scene.r);
    }
    scene.bars.forEach(line);
    for (const { body, domino: piece } of sim.dominoes) {
      domino(body.position.x, body.position.y, body.angle, piece);
    }
    if (scene.hopper && sim.gateShut) line(scene.hopper.gate);
    c.fillStyle = ink;
    for (const { x, y } of scene.hopper?.pegs ?? []) {
      c.beginPath();
      c.arc(x, y, scene.hopper?.pegRadius ?? 0, 0, Math.PI * 2);
      c.fill();
    }
    scene.doors.forEach((door, i) => {
      if (door.kind !== "flap") return;
      const y = scene.rampAt(door.to);
      const run = door.to - door.from;
      const fall = scene.rampAt(door.from) - y;
      c.save();
      c.translate(door.to, y);
      c.rotate(-Math.atan2(fall, run) - sim.flaps[i] * 1.15);
      c.fillRect(-Math.hypot(run, fall), 0, Math.hypot(run, fall), scene.thick);
      c.restore();
    });
    for (const door of scene.doors.filter((d) => d.kind === "sieve")) {
      const slats = Math.max(
        2,
        Math.round((door.to - door.from) / (scene.r * 2.5)),
      );
      const width = scene.thick * 0.42;
      for (let i = 0; i <= slats; i++) {
        const x = door.from + ((door.to - door.from) * i) / slats;
        c.fillRect(x - width / 2, scene.rampAt(x), width, scene.thick * 1.45);
      }
    }

    // Text keeps one size on screen whatever the stage is scaled to.
    const pixels = canvas.clientWidth < 900 ? 15 : 18;
    const size = pixels / scale;
    c.font = `700 ${size}px ${token("--font-body")}`;
    c.textBaseline = "middle";
    c.textAlign = "center";
    const under = scene.F + scene.thick;
    for (const { x, lines } of scene.labels) {
      lines.forEach((text, i) => {
        const y =
          under +
          (scene.H - under) / 2 +
          (i - (lines.length - 1) / 2) * size * 1.08;
        c.fillText(text, x, y);
      });
    }
    for (const { x, y, text } of scene.marks) c.fillText(text, x, y);
  }
}
