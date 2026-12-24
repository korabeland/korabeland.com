export type Point = [x: number, y: number];

/** A cubic curve: its start, two control points and its end, as x and y pairs. */
export type Curve = [
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
];

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The point a share `t` of the way along a curve. */
export function along(curve: Curve, t: number): Point {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
  const u = 1 - t;
  const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3];
}

/** The first part of a curve, as far as `t`. */
export function upTo(curve: Curve, t: number): Curve {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
  const mid = (a: Point, b: Point): Point => [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
  ];
  const a = mid([x0, y0], [x1, y1]);
  const b = mid([x1, y1], [x2, y2]);
  const c = mid([x2, y2], [x3, y3]);
  const ab = mid(a, b);
  const bc = mid(b, c);
  return [x0, y0, ...a, ...ab, ...mid(ab, bc)];
}

/** Numbers from 0 to 1 that come out the same on every visit. */
export function random(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}
