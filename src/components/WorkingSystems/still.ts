// Draws a finished scene as SVG while the site is built, so a page can show a
// machine without a canvas, the physics library or any script.

import { drawScene, type Pen } from "./draw";
import type { Scene } from "./scenes";
import { Sim } from "./sim";

/** Tokens, so one picture follows both themes. It sits on a `--paper-2` panel. */
const PALETTE = {
  ink: "var(--ink)",
  paper: "var(--paper-2)",
  signal: "var(--signal)",
  signalEdge: "var(--signal-edge)",
  onSignal: "var(--on-signal)",
  font: "var(--font-body)",
};

const escapeText = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** The canvas calls of a scene, or of a tree's limbs and leaves, as SVG. */
export class SvgPen implements Pen {
  /** `per` is the steps written in one unit: ten keeps one decimal. */
  constructor(private readonly per = 10) {}

  private readonly round = (n: number) =>
    String(Math.round(n * this.per) / this.per);
  readonly elements: string[] = [];
  fillStyle = "";
  strokeStyle = "";
  lineWidth = 1;
  font = "";
  textAlign: CanvasTextAlign = "start";
  textBaseline: CanvasTextBaseline = "alphabetic";
  private at = { x: 0, y: 0, angle: 0 };
  private readonly saved: (typeof this.at)[] = [];
  private shape = "";
  private filled = false;

  save() {
    this.saved.push({ ...this.at });
  }

  restore() {
    this.at = this.saved.pop() ?? this.at;
  }

  translate(x: number, y: number) {
    this.at = { ...this.at, ...this.place(x, y) };
  }

  rotate(angle: number) {
    this.at.angle += angle;
  }

  beginPath() {
    this.shape = "";
    this.filled = false;
  }

  /** Only ever a whole circle. */
  arc(x: number, y: number, r: number) {
    const { x: cx, y: cy } = this.place(x, y);
    this.shape = `circle cx="${this.round(cx)}" cy="${this.round(cy)}" r="${this.round(r)}"`;
  }

  moveTo(x: number, y: number) {
    this.shape = `path d="M${this.point(x, y)}"`;
  }

  /** As on a canvas, a line with no path yet only starts one. */
  lineTo(x: number, y: number) {
    if (this.shape) this.extend(`L${this.point(x, y)}`);
    else this.moveTo(x, y);
  }

  bezierCurveTo(...[a, b, c, d, x, y]: number[]) {
    this.extend(`C${this.point(a, b)} ${this.point(c, d)} ${this.point(x, y)}`);
  }

  closePath() {
    this.extend("Z");
  }

  fill() {
    this.elements.push(`<${this.shape} fill="${this.fillStyle}"/>`);
    this.filled = true;
  }

  stroke() {
    const line = `stroke="${this.strokeStyle}" stroke-width="${this.round(this.lineWidth)}"`;
    if (this.filled) {
      this.elements.push(
        this.elements.pop()?.replace("/>", ` ${line}/>`) ?? "",
      );
    } else this.elements.push(`<${this.shape} fill="none" ${line}/>`);
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.box(x, y, width, height);
    this.fill();
  }

  strokeRect(x: number, y: number, width: number, height: number) {
    this.box(x, y, width, height);
    this.stroke();
  }

  fillText(text: string, x: number, y: number) {
    const { x: tx, y: ty } = this.place(x, y);
    const degrees = (this.at.angle * 180) / Math.PI;
    const turn = degrees
      ? ` transform="rotate(${[degrees, tx, ty].map(this.round)})"`
      : "";
    const anchor = this.textAlign === "center" ? "middle" : "start";
    this.elements.push(
      `<text x="${this.round(tx)}" y="${this.round(ty)}"${turn} fill="${this.fillStyle}" text-anchor="${anchor}" dominant-baseline="central" style="font:${this.font}">${escapeText(text)}</text>`,
    );
  }

  /** Adds to the path's data, inside its closing quote. */
  private extend(data: string) {
    this.shape = `${this.shape.slice(0, -1)}${data}"`;
  }

  private box(x: number, y: number, width: number, height: number) {
    this.beginPath();
    const corners = [
      this.point(x, y),
      this.point(x + width, y),
      this.point(x + width, y + height),
      this.point(x, y + height),
    ];
    this.shape = `path d="M${corners.join("L")}Z"`;
  }

  private place(x: number, y: number) {
    const sin = Math.sin(this.at.angle);
    const cos = Math.cos(this.at.angle);
    return {
      x: this.at.x + x * cos - y * sin,
      y: this.at.y + x * sin + y * cos,
    };
  }

  private point(x: number, y: number) {
    const placed = this.place(x, y);
    return `${this.round(placed.x)} ${this.round(placed.y)}`;
  }
}

/** The inside of an `<svg>` whose viewBox is the scene's own stage. */
export function stillPicture(scene: Scene, labelSize: number): string {
  const sim = new Sim(scene);
  sim.settle();
  const pen = new SvgPen();
  drawScene(pen, sim, PALETTE, labelSize);
  return pen.elements.join("");
}
