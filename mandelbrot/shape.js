// The outline of the set, for the wireframe.
import { circle, line, loop, move, range, signs } from '../wireframe.js';

const { PI, sin, cos } = Math;
const [LEFT, SCALE] = [0.72, 0.95];

export const mandelbrot = () => {
  const bulb = (x, y, r, n) => circle(n, r, (a, b) => [x + a, y + b, 0]);
  const heart = loop(
    range(44)
      .map((i) => (i / 44) * 2 * PI)
      .map((t) => [cos(t) / 2 - cos(2 * t) / 4, sin(t) / 2 - sin(2 * t) / 4, 0]),
  );
  const pairs = signs.flatMap((s) => [...bulb(-0.125, s * 0.744, 0.094, 10), ...bulb(0.281, s * 0.531, 0.044, 7)]);
  const set = [
    ...heart,
    ...bulb(-1, 0, 0.25, 18),
    ...pairs,
    ...bulb(-1.309, 0, 0.059, 8),
    line([-1.368, 0, 0], [-1.85, 0, 0]),
  ];
  const lines = move(set, ([x, y]) => [(x + LEFT) * SCALE, y * SCALE, 0]).map(([a, b]) => line(a, b, 1.3));
  return { pose: 'face', lines: () => lines };
};

// The part of the plane that the frame shows then: a shape of size 1 takes 0.36 of it.
export const whole = { centre: -LEFT, wide: 1 / (SCALE * 0.36) };
