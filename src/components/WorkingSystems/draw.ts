// How a scene looks, whatever draws it: the home page canvas, or the still
// pictures written into the page when the site is built.

import type { Bar, Domino, Group } from "./scenes";
import type { Sim } from "./sim";

export type Pen = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "font"
  | "textAlign"
  | "textBaseline"
  | "save"
  | "restore"
  | "translate"
  | "rotate"
  | "beginPath"
  | "arc"
  | "moveTo"
  | "lineTo"
  | "fill"
  | "stroke"
  | "fillRect"
  | "strokeRect"
  | "fillText"
>;

export interface Palette {
  ink: string;
  paper: string;
  signal: string;
  signalEdge: string;
  onSignal: string;
  font: string;
}

/** A piece of the last scene, on its way out of view. */
export interface Falling {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  piece: { group: Group; r: number } | Domino;
}

/** `labelSize` is in stage units. */
export function drawScene(
  c: Pen,
  sim: Sim,
  palette: Palette,
  labelSize: number,
  falling: Falling[] = [],
) {
  const { stage: scene } = sim;
  const { ink, paper, signal, signalEdge, onSignal } = palette;
  const fill = [ink, paper, signal];
  const edge = [ink, ink, signalEdge];
  const mark = [paper, ink, onSignal];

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
    const size = scene.W < 900 ? 13 : 27;
    c.font = `700 ${size}px ${palette.font}`;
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

  for (const { x, y, angle, piece } of falling) {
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

  c.font = `700 ${labelSize}px ${palette.font}`;
  c.textBaseline = "middle";
  c.textAlign = "center";
  const under = scene.F + scene.thick;
  for (const { x, lines } of scene.labels) {
    lines.forEach((text, i) => {
      const y =
        under +
        (scene.H - under) / 2 +
        (i - (lines.length - 1) / 2) * labelSize * 1.08;
      c.fillText(text, x, y);
    });
  }
  for (const { x, y, text } of scene.marks) c.fillText(text, x, y);
}
