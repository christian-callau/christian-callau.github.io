// A rocket standing on its engine, from -1 to 1 in height. `fire` is how long the flame is.
import { circle, line, path, range } from '../wireframe.js';

const { PI, sin, cos, sqrt } = Math;
const around = (n, turn = 0) => range(n).map((i) => ((i + turn) / n) * 2 * PI);
const ring = (n, r, y, weight) => circle(n, r, (x, z) => [x, y, z], weight);

const [WIDE, TAIL, SHOULDER] = [0.17, -0.7, 0.45];
const nose = range(5).map((i) => i / 4);
const still = [
  ...[TAIL, -0.15, SHOULDER].flatMap((y) => ring(12, WIDE, y, 1.3)),
  ...around(6).map((t) => line(...[TAIL, SHOULDER].map((y) => [WIDE * cos(t), y, WIDE * sin(t)]), 0.8)),
  ...around(6).flatMap((t) =>
    path(
      nose.map((up) => [
        WIDE * sqrt(1 - up ** 1.7) * cos(t),
        SHOULDER + up * 0.55,
        WIDE * sqrt(1 - up ** 1.7) * sin(t),
      ]),
      0.8,
    ),
  ),
  ...around(4, 0.5).flatMap((t) =>
    path(
      [
        [WIDE, -0.35],
        [0.4, -0.72],
        [0.4, -0.9],
        [WIDE, TAIL],
      ].map(([r, y]) => [r * cos(t), y, r * sin(t)]),
      1.3,
    ),
  ),
  ...ring(8, 0.1, -0.86, 1.1),
  ...around(4).map((t) => line([0.07 * cos(t), TAIL, 0.07 * sin(t)], [0.1 * cos(t), -0.86, 0.1 * sin(t)], 0.8)),
];

export const rocket = (time, fire = 0) => [
  ...still,
  ...around(8, 0.5).map((t, i) => {
    const long = fire * (0.5 + 0.2 * sin(time * 31 + i * 2.4) + 0.12 * sin(time * 47 + i * 5));
    return line([0.08 * cos(t), -0.87, 0.08 * sin(t)], [0.03 * cos(t), -0.87 - long, 0.03 * sin(t)], fire ? 1.6 : 0);
  }),
];

// For the home page: on its way.
export const flying = () => ({
  pose: 'table',
  tilt: 0.3,
  speed: 0.5,
  lines: (time) =>
    rocket(time, 1).map(([a, b, weight]) => [
      ...[a, b].map(([x, y, z]) => [x * 0.95, y * 0.85 + 0.13 + 0.03 * sin(time * 2), z * 0.95]),
      weight,
    ]),
});
