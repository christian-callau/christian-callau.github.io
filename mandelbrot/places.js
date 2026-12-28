// Where to fly to: tiny copies of the whole set, which are hidden everywhere along its edge. A copy is `at` a place, comes
// back to zero after `period` steps, and is so many times smaller as its `size` says.
import { exact, normal, read, step } from './precise.js';

const { hypot, random, sqrt, sin, cos, PI, max } = Math;
const times = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
const inverse = ([a, b]) => [a / (a * a + b * b), -b / (a * a + b * b)];

// Takes up to so many steps, or until `check` likes z and how it changes with c. Null if it escapes.
const run = (at, most, check) => {
  let z = [0n, 0n];
  let slope = [0, 0];
  for (let steps = 1; ; steps++) {
    slope = times(
      z.map((v) => 2 * normal(v)),
      slope,
    );
    slope[0] += 1;
    z = step(z, at);
    const now = z.map(normal);
    if (hypot(...now) > 4) return null;
    if (steps === most || check?.(now, slope)) return { z: now, slope, steps };
  }
};

// The copy that is the easiest to find in a disc, or null.
const copy = (at, radius, most) => {
  const period = run(at, most, (z, slope) => hypot(...z) < radius * hypot(...slope))?.steps;
  if (!period || period === most) return null;
  // Closer and closer to where it comes back to exactly zero, which is Newton's method.
  let off = radius;
  for (let i = 0; i < 12 && off > 1e-40; i++) {
    const end = run(at, period);
    const by = end && times(end.z, inverse(end.slope));
    off = by && hypot(...by);
    if (!by || !(off < 4 * radius)) return null;
    at = at.map((v, k) => v - exact(by[k]));
  }
  const size = off <= 1e-40 && sizeOf(at, period);
  return size ? { at, period, size } : null;
};
const sizeOf = (at, period) => {
  let z = at;
  let [change, sum] = [
    [1, 0],
    [1, 0],
  ];
  for (let i = 1; i < period; i++) {
    change = times(
      z.map((v) => 2 * normal(v)),
      change,
    );
    sum = sum.map((v, k) => v + inverse(change)[k]);
    z = step(z, at);
    // It was at zero before, so this is part of something bigger that comes back more often.
    if (i + 1 < period && hypot(...z.map(normal)) < 1e-30) return null;
  }
  return hypot(...inverse(times(sum, times(change, change))));
};

const escape = (a, b, most) => {
  let [x, y] = [0, 0];
  for (let i = 1; i <= most; i++) {
    [x, y] = [x * x - y * y + a, 2 * x * y + b];
    if (x * x + y * y > 4) return i;
  }
  return 0;
};

// A copy that probably nobody has seen before. It starts anywhere along the edge, and goes on to the place around it that
// takes the longest to escape, closer and closer.
export const somewhere = () => {
  for (;;) {
    let [x, y, radius] = [-0.6, 0, 1.4];
    const depth = 1e-5 * 1e-6 ** random();
    while (radius > depth) {
      let most = 0;
      let next;
      for (let i = 0; i < 30; i++) {
        const [turn, far] = [2 * PI * random(), radius * sqrt(random())];
        const [a, b] = [x + far * cos(turn), y + far * sin(turn)];
        const steps = escape(a, b, 1500);
        if (steps > most) [most, next] = [steps, [a, b]];
      }
      if (!next) break;
      [x, y] = next;
      radius /= 8;
    }
    if (radius > depth) continue;
    const found = copy([exact(x), exact(y)], radius * 8, 400);
    if (found && found.period > 20 && found.size < 1e-8 && found.size > 1e-26) return found;
  }
};

const place = (x, y, period, size) => ({ at: [read(x), read(y)], period, size });
export const places = {
  seahorses: place('-0.74581326094157775370002605759906', '0.11389822454378939461298486554447', 312, 4.44e-12),
  elephants: place('0.28067587447704054239702353890182', '0.00816163305519745237220283948772', 189, 3.37e-11),
  spirals: place('-0.09070782415731531298423206891708', '0.65431298100515973072175668315424', 391, 1.29e-10),
  lightning: place(
    '-0.0008995666746601682696394190881219023732588612',
    '1.0019186859868203187956178479163872530632219251',
    66,
    5.01e-25,
  ),
};
