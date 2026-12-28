// Conway's Game of Life. A cell comes alive with three living neighbours, and stays alive with two or three.
import { board, choose, clock } from '../board.js';

const { random, floor } = Math;
const SIZE = 50;
// It goes on a bit outside of the board, so that what leaves it doesn't pile up at the edge.
const MARGIN = 30;
const WIDE = SIZE + 2 * MARGIN;
const at = (x, y) => (y + MARGIN) * WIDE + x + MARGIN;

const patterns = {
  gun: [
    '........................O...........',
    '......................O.O...........',
    '............OO......OO............OO',
    '...........O...O....OO............OO',
    'OO........O.....O...OO..............',
    'OO........O...O.OO....O.O...........',
    '..........O.....O.......O...........',
    '...........O...O....................',
    '............OO......................',
  ],
  pulsar: [
    '..OOO...OOO..',
    '.............',
    'O....O.O....O',
    'O....O.O....O',
    'O....O.O....O',
    '..OOO...OOO..',
    '.............',
    '..OOO...OOO..',
    'O....O.O....O',
    'O....O.O....O',
    'O....O.O....O',
    '.............',
    '..OOO...OOO..',
  ],
  acorn: ['.O.....', '...O...', 'OO..OOO'],
  diehard: ['......O.', 'OO......', '.O...OOO'],
};

let cells = new Uint8Array(WIDE * WIDE);
let generation = 0;

const each = (visit) => {
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) visit(x, y);
};
const start = (name) => {
  cells.fill(0);
  generation = 0;
  if (name === 'random') each((x, y) => (cells[at(x, y)] = random() < 0.3 ? 1 : 0));
  const rows = patterns[name];
  if (!rows) return;
  const [left, top] = [rows[0].length, rows.length].map((length) => floor((SIZE - length) / 2));
  // The gun needs room below it for its gliders.
  rows.forEach((row, y) =>
    [...row].forEach((cell, x) => (cells[at(left + x, (name === 'gun' ? 5 : top) + y)] = cell === 'O' ? 1 : 0)),
  );
};

const step = () => {
  const next = new Uint8Array(cells.length);
  // The outermost cells never live, which ends whatever gets there.
  for (let y = 2; y < WIDE - 2; y++) {
    for (let x = 2; x < WIDE - 2; x++) {
      const i = y * WIDE + x;
      const [up, down] = [i - WIDE, i + WIDE];
      const around =
        cells[up - 1] +
        cells[up] +
        cells[up + 1] +
        cells[i - 1] +
        cells[i + 1] +
        cells[down - 1] +
        cells[down] +
        cells[down + 1];
      next[i] = around === 3 || (around === 2 && cells[i]) ? 1 : 0;
    }
  }
  cells = next;
  generation++;
};

// ---- The page

const [play, once, clear] = ['play', 'step', 'clear'].map((id) => document.getElementById(id));
const text = document.querySelector('p');
start('random');

const { canvas, repaint, under } = board({
  size: () => SIZE,
  first: () => {
    const living = [];
    each((x, y) => cells[at(x, y)] && living.push([x, y]));
    return living.filter((_, i) => i % Math.ceil(living.length / 28) === 0);
  },
  paint: ({ square }) => each((x, y) => cells[at(x, y)] && square(x, y)),
});
const time = clock(step, 10, () => show());

const show = () => {
  let living = 0;
  each((x, y) => (living += cells[at(x, y)]));
  text.textContent =
    !time.running && generation === 0
      ? 'Draw some cells on the board, and press Play'
      : `Generation ${generation}, ${living} alive`;
  play.textContent = time.running ? 'Pause' : 'Play';
  repaint();
};
const run = (on) => {
  if (on) time.start();
  else time.stop();
  show();
};

for (const button of document.querySelectorAll('[data-pattern]'))
  button.addEventListener('click', () => {
    start(button.dataset.pattern);
    choose(button);
    run(true);
  });
play.addEventListener('click', () => run(!time.running));
once.addEventListener('click', () => {
  time.stop();
  step();
  show();
});
clear.addEventListener('click', () => {
  start();
  for (const item of document.querySelectorAll('.on')) item.classList.remove('on');
  run(false);
});

// Drawing: the first cell decides whether the pointer brings cells to life or ends them. Time waits meanwhile.
let life;
let last;
let waited;
const draw = (event) => {
  const [x, y] = under(event);
  // Everything between the last cell and this one, or a fast pointer would leave gaps.
  const steps = Math.max(1, Math.abs(x - last[0]), Math.abs(y - last[1]));
  for (let i = 0; i <= steps; i++) {
    const [a, b] = [0, 1].map((k) => Math.round(last[k] + (([x, y][k] - last[k]) * i) / steps));
    if (a >= 0 && a < SIZE && b >= 0 && b < SIZE) cells[at(a, b)] = life;
  }
  last = [x, y];
  show();
};
canvas.style.touchAction = 'none';
canvas.style.cursor = 'crosshair';
canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  last = under(event);
  life = cells[at(...last)] ? 0 : 1;
  waited = time.running;
  time.stop();
  draw(event);
});
canvas.addEventListener('pointermove', (event) => last && draw(event));
for (const type of ['pointerup', 'pointercancel'])
  canvas.addEventListener(type, () => {
    if (!last) return;
    last = undefined;
    run(waited);
  });

choose(document.querySelector('[data-pattern="random"]'));
show();
// The lines of the page before arrive first.
if (matchMedia('(prefers-reduced-motion: reduce)').matches) show();
else setTimeout(() => run(true), 900);
