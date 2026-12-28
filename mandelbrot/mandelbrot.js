// The page: flying to places, and looking around with a mouse, fingers or the keyboard.
import { frame } from '../wireframe.js';
import { flight } from './flight.js';
import { picture } from './picture.js';
import { places, somewhere } from './places.js';
import { exact, normal } from './precise.js';
import { mandelbrot, whole } from './shape.js';

const { min, max, abs, exp, log, log10, hypot, floor, round } = Math;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(hover: none)').matches;
const [DEEPEST, WIDEST] = [1e-29, whole.wide * 1.5];
const WHOLE = { at: [exact(whole.centre), 0n], wide: whole.wide };

const canvas = document.querySelector('canvas.board');
const text = document.querySelector('p');
const [contours, back, full] = ['contours', 'whole', 'full'].map((id) => document.getElementById(id));

// The outline from the page before comes first, and the picture appears in it.
const { carried } = frame({}, { only: () => ({ ...mandelbrot(), sway: 0 }) });
setTimeout(() => canvas.classList.add('ready'), carried && !still.matches ? 600 : 0);

const image = picture(canvas);
if (!image) throw new Error((text.textContent = 'This page needs WebGL 2, which this browser does not have'));

let view = WHOLE;
let shown; // the view in the picture
let trip; // the flight it is on
let place; // where that goes, or where it is
let zoom = { by: 0, x: 0, y: 0 }; // what is left of it, and around which point

// ---- Moving

let before;
let awake = false;
const tick = (now) => {
  const elapsed = min(0.05, (now - (before ?? now)) / 1000);
  before = now;
  if (trip) {
    trip.time += elapsed;
    const landed = trip.time >= trip.lasts;
    view = landed ? trip.to : trip.at(trip.long * ease(trip.time / trip.lasts));
    if (landed) trip = undefined;
  }
  if (zoom.by) {
    const part = abs(zoom.by) < 0.002 ? zoom.by : zoom.by * (1 - exp(-elapsed * 12));
    zoom.by -= part;
    zoomBy(exp(part), zoom.x, zoom.y);
  }
  // When nothing moves, the picture gets finer until it is done, and then there is nothing left to do.
  awake = view !== shown || !!trip || zoom.by !== 0;
  if (view !== shown) {
    image.show(view);
    shown = view;
    say();
  } else if (image.refine()) awake = true;
  if (awake) requestAnimationFrame(tick);
};
const wake = () => {
  if (awake) return;
  [awake, before] = [true, undefined];
  requestAnimationFrame(tick);
};
// Starts and lands softly.
const ease = (t) => {
  const [up, down] = [0.15, 0.3];
  const top = 1 / (1 - up / 2 - down / 2);
  if (t < up) return (top * t * t) / up / 2;
  if (t > 1 - down) return 1 - (top * (1 - t) ** 2) / down / 2;
  return top * (t - up / 2);
};

const fly = (to, name) => {
  zoom.by = 0;
  place = name && { ...to, name };
  if (to.period) image.aim(to);
  const goal = to.size ? { at: to.at, wide: to.size * 6 } : to;
  const { long, at } = flight(view, goal);
  // Ten times closer takes a bit more than half a second.
  trip = { to: goal, long, at, time: 0, lasts: still.matches ? 0 : 1 + 0.38 * long };
  say();
  wake();
};
const look = (next) => {
  trip = place = undefined;
  const wide = max(DEEPEST, min(WIDEST, next.wide));
  const edge = exact(2.5);
  view = { at: next.at.map((v) => (v > edge ? edge : v < -edge ? -edge : v)), wide };
};
// `x` and `y` are in pixels from the middle, and stay where they are.
const unit = () => view.wide / min(canvas.clientWidth, canvas.clientHeight);
const pan = (x, y) => look({ ...view, at: [view.at[0] - exact(x * unit()), view.at[1] + exact(y * unit())] });
const zoomBy = (closer, x, y) => {
  const wide = max(DEEPEST, min(WIDEST, view.wide / closer));
  const change = unit() * (1 - wide / view.wide);
  look({ at: [view.at[0] + exact(x * change), view.at[1] - exact(y * change)], wide });
};

// ---- The page

// With all its digits, but only the first three of them exact.
const count = (n) => {
  const zeros = max(0, floor(log10(n)) - 2);
  return (BigInt(round(n / 10 ** zeros)) * 10n ** BigInt(zeros)).toLocaleString('en');
};
const say = () => {
  const closer = whole.wide / view.wide;
  let line = `Zoomed in ${count(closer)} times`;
  if (closer < 1.5)
    line = touch
      ? 'Pinch or tap to zoom in, and drag to look around'
      : 'Scroll or click to zoom in, and drag to look around';
  if (place?.size && !trip) line = `A copy of the whole set, ${count(1 / place.size)} times smaller`;
  if (text.textContent !== line) text.textContent = line;
  for (const button of document.querySelectorAll('[data-place]'))
    button.parentNode.classList.toggle('on', button.dataset.place === place?.name);
};

for (const button of document.querySelectorAll('[data-place]'))
  button.addEventListener('click', () => {
    const { place: name } = button.dataset;
    fly(places[name] ?? somewhere(), name);
  });
back.addEventListener('click', () => fly(WHOLE));
contours.addEventListener('click', () => {
  const on = contours.parentNode.classList.toggle('on');
  contours.setAttribute('aria-pressed', on);
  image.contour(on);
  wake();
});
full.parentNode.hidden = !document.fullscreenEnabled;
full.addEventListener('click', () => canvas.requestFullscreen());

// ---- Looking around

const fromMiddle = ({ clientX, clientY }) => {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  return [clientX - left - width / 2, clientY - top - height / 2];
};
const nudge = (by, [x, y]) => {
  zoom = { by: max(-4, min(4, zoom.by + by)), x, y };
  wake();
};

canvas.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault();
    const lines = event.deltaMode ? 16 : 1;
    // Pinching on a trackpad arrives as a scroll with the control key, in smaller steps.
    nudge(-event.deltaY * lines * (event.ctrlKey ? 0.012 : 0.003), fromMiddle(event));
  },
  { passive: false },
);

const fingers = new Map();
let travelled = 0;
// Where the fingers are together, and how far apart.
const grip = () => {
  const all = [...fingers.values()];
  const [x, y] = [0, 1].map((k) => all.reduce((sum, finger) => sum + finger[k], 0) / all.length);
  return { x, y, wide: all.length > 1 ? hypot(all[0][0] - all[1][0], all[0][1] - all[1][1]) : 0 };
};
canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  if (!fingers.size) travelled = 0;
  fingers.set(event.pointerId, fromMiddle(event));
});
canvas.addEventListener('pointermove', (event) => {
  if (!fingers.has(event.pointerId)) return;
  const old = grip();
  fingers.set(event.pointerId, fromMiddle(event));
  const { x, y, wide } = grip();
  travelled += hypot(x - old.x, y - old.y) + abs(wide - old.wide);
  if (travelled < 5) return;
  zoom.by = 0;
  pan(x - old.x, y - old.y);
  if (wide && old.wide) zoomBy(wide / old.wide, x, y);
  wake();
});
for (const type of ['pointerup', 'pointercancel'])
  canvas.addEventListener(type, (event) => {
    if (type === 'pointerup' && fingers.size === 1 && travelled < 5) nudge(log(3), fromMiddle(event));
    fingers.delete(event.pointerId);
  });

const keys = {
  ArrowUp: () => pan(0, 40),
  ArrowDown: () => pan(0, -40),
  ArrowLeft: () => pan(40, 0),
  ArrowRight: () => pan(-40, 0),
  '+': () => nudge(log(2), [0, 0]),
  '=': () => nudge(log(2), [0, 0]),
  '-': () => nudge(-log(2), [0, 0]),
  0: () => fly(WHOLE),
};
addEventListener('keydown', (event) => {
  if (!keys[event.key] || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  keys[event.key]();
  wake();
});

new ResizeObserver(() => {
  image.fit();
  shown = undefined;
  wake();
}).observe(canvas);
