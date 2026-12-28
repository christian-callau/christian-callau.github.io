// Digits like those of an old alarm clock, with seven places for a stick. When a digit changes, the sticks that go off
// shrink into their middle, and those that come on grow out of it.
import { line, loop } from '../wireframe.js';

const { PI, cos, sin, min } = Math;

export const [WIDE, HIGH] = [0.27, 0.27]; // of half a digit: the distance between two places
export const NEXT = WIDE + 0.1; // from one digit to the next
export const CHANGE = 0.2; // seconds

const places = [
  { x: 0.5, y: 1, angle: 0 },
  { x: 1, y: 0.5, angle: PI / 2 },
  { x: 1, y: -0.5, angle: PI / 2 },
  { x: 0.5, y: -1, angle: 0 },
  { x: 0, y: -0.5, angle: PI / 2 },
  { x: 0, y: 0.5, angle: PI / 2 },
  { x: 0.5, y: 0, angle: 0 },
];
// Which places each digit uses. The last one isn't a number, but a line in the middle.
const lit = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356', '6'].map(
  (digits) => [...digits].map(Number),
);

// A stick is an outline with a solid core, thick enough to read from across the room. `size` goes from 0 to 1.
const [HALF, THICK] = [0.12, 0.024];
const stick = (x, y, angle, weight, size) => {
  const at = (a, b) => [x + size * (a * cos(angle) - b * sin(angle)), y + size * (a * sin(angle) + b * cos(angle)), 0];
  const side = HALF - THICK;
  const outline = [at(-HALF, 0), at(-side, THICK), at(side, THICK), at(HALF, 0), at(side, -THICK), at(-side, -THICK)];
  return [...loop(outline, weight * size), line(at(-side, 0), at(side, 0), weight * size * 3.6)];
};

// Gives a function that draws the digit with its left side at x and its middle at y. `now` is in seconds.
export const digit = (weight) => {
  let value;
  let before;
  let changed = -Infinity;
  return (next, x, y, now, still) => {
    if (next !== value) [before, value, changed] = [lit[value] ?? lit[next], next, now];
    const share = still ? 1 : min(1, (now - changed) / CHANGE);
    return places.flatMap((place, i) => {
      const [was, is] = [before.includes(i), lit[value].includes(i)].map(Number);
      return stick(x + place.x * WIDE, y + place.y * HIGH, place.angle, weight, was + (is - was) * share);
    });
  };
};
