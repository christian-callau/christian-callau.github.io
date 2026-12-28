// A board of squares that fills the frame, for games where a wireframe would have too many lines. It only brings the lines
// of the page before to their places: around some squares of the board, which then takes over.
import { frame, loop } from './wireframe.js';

const { round, min, max, floor } = Math;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// `size()` is how many squares a side has. `first()` gives up to 28 squares [x, y] where the lines of the page before go;
// without it, they just fade away. `paint` draws everything with `square(x, y, color)` or straight on the `context`.
export const board = ({ size, first, paint }) => {
  const canvas = document.querySelector('canvas.board');
  const context = canvas.getContext('2d');

  const repaint = () => {
    const side = round(canvas.clientWidth * devicePixelRatio);
    if (canvas.width !== side) canvas.width = canvas.height = side;
    context.clearRect(0, 0, side, side);
    // On whole pixels, so that every square is sharp, with a thin line between them.
    const edge = (i) => round((i * side) / size());
    const thin = max(1, round(side / 700));
    const square = (x, y, color = '#fff') => {
      context.fillStyle = color;
      context.fillRect(edge(x), edge(y), edge(x + 1) - edge(x) - thin, edge(y + 1) - edge(y) - thin);
    };
    paint({ context, side, edge, thin, square });
  };
  new ResizeObserver(repaint).observe(canvas);

  const SIDE = 1 / 0.36; // of the frame
  const at = (x, y) => [(x / size() - 0.5) * SIDE, (0.5 - y / size()) * SIDE, 0];
  const around = () => first().flatMap(([x, y]) => loop([at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)], 0.5));
  const nothing = [];
  let places = nothing;
  const { carried } = frame(
    {},
    { only: () => ({ pose: 'face', sway: 0, lines: (time) => (time < 0.7 ? places : nothing) }) },
  );
  const landing = carried && first && !reduced.matches;
  if (landing) places = around();
  setTimeout(() => canvas.classList.add('ready'), landing ? 450 : 0);

  // The square under the pointer.
  const under = (event) => {
    const { left, top, width } = canvas.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top].map((v) => floor((v / width) * size()));
  };
  return { canvas, repaint, under };
};

// Takes `step` so many times a second, but never while nobody is looking, and then draws once with `show`.
export const clock = (step, speed, show) => {
  let before;
  let due = 0;
  const tick = (now) => {
    if (!self.running) return;
    due += (min(now - (before ?? now), 100) / 1000) * self.speed;
    before = now;
    const steps = due >= 1;
    for (; due >= 1 && self.running; due--) step();
    self.part = due;
    if (steps || self.smooth) show();
    requestAnimationFrame(tick);
  };
  const self = {
    speed,
    running: false,
    smooth: false, // whether to also draw between two steps
    part: 0, // how far it is on its way to the next step
    start: () => {
      if (self.running) return;
      [self.running, before] = [true, undefined];
      requestAnimationFrame(tick);
    },
    stop: () => (self.running = false),
  };
  return self;
};

// Lights up the one button of a list that is in use.
export const choose = (button) => {
  for (const item of button.closest('ul').children) item.classList.toggle('on', item.contains(button));
};
