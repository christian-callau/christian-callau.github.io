// The way from one view to another that feels the shortest: out, across and in again, all at the same time. It is the one
// by Van Wijk and Nuij, written so that both ends are exact however deep they are.
import { exact, normal } from './precise.js';

const { hypot, sinh, cosh, asinh, exp, log, abs, SQRT2: BEND } = Math;

// Gives how long it is, and the view after some of it.
export const flight = (from, to) => {
  const way = to.at.map((v, i) => normal(v - from.at[i]));
  const far = hypot(...way);
  const [a, b] = [from.wide, to.wide];
  const near = far < Math.min(a, b) * 1e-6;
  // Only in or out.
  if (near)
    return { long: abs(log(b / a)) / BEND, at: (s) => ({ at: to.at, wide: a * exp(b > a ? BEND * s : -BEND * s) }) };

  const start = asinh((a * a - b * b - 4 * far * far) / (4 * a * far));
  const end = asinh((a * a - b * b + 4 * far * far) / (4 * b * far));
  const long = (end - start) / BEND;
  // Seen from the closest end: `side` is where that one is on the curve.
  const seen = (view, side, s, sign) => {
    const across = (view.wide / 2) * (sinh(BEND * s) / cosh(BEND * s + side));
    return {
      at: view.at.map((v, i) => v + exact((sign * across * way[i]) / far)),
      wide: (view.wide * cosh(side)) / cosh(BEND * s + side),
    };
  };
  return { long, at: (s) => (s < long / 2 ? seen(from, start, s, 1) : seen(to, -end, long - s, -1)) };
};
