// Moves one scene at a time on a project page's canvas, in the current palette.

import { drawScene, type Falling } from "./draw";
import type { Layout, MakeScene } from "./scenes";
import { Sim, STEP } from "./sim";

/** Steps before new balls arrive, so the last scene's can fall out of view. */
const HANDOVER = 34;

export class Machine {
  private sim!: Sim;
  private make!: MakeScene;
  private layout: Layout = "wide";
  private falling: Falling[] = [];
  private wait = 0;
  private frame = 0;
  private settling = 0;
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
  show({ scene: make }: { scene: MakeScene }, still: boolean) {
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

  stop() {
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

  run() {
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
    else this.show({ scene: this.make }, true);
  }

  private draw() {
    const { context: c, canvas, sim } = this;
    // A still scene appears only finished, never part way through its fall.
    if (!sim || (this.settling && !sim.done)) return;
    if (sim.done) canvas.dataset.settled = "";
    const style = getComputedStyle(document.documentElement);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const palette = {
      ink: token("--ink"),
      paper: token("--paper"),
      signal: token("--signal"),
      signalEdge: token("--signal-edge"),
      onSignal: token("--on-signal"),
      font: token("--font-body"),
    };
    const { width, height } = canvas;
    const { W, H, headroom } = sim.scene;
    const scale = Math.min(width / W, height / (H + headroom));

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    c.setTransform(
      scale,
      0,
      0,
      scale,
      (width - W * scale) / 2,
      height - H * scale,
    );

    // Text keeps one size on screen whatever the stage is scaled to.
    const density = width / (canvas.clientWidth || width);
    const pixels = (canvas.clientWidth < 900 ? 15 : 18) * density;
    drawScene(c, sim, palette, pixels / scale, this.falling);
  }
}
