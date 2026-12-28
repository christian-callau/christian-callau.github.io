// Draws a maze while it is being made, and then the way from one corner to the other.
import { board, choose, clock } from '../board.js';
import { between, empty, solve, ways } from './ways.js';

const { floor } = Math;
const SIZE = 50;
const SECONDS = 15; // to make one, whichever way
const STEPS = { depth: 2 * SIZE ** 2, prim: SIZE ** 2, kruskal: SIZE ** 2, division: (SIZE - 1) ** 2 };

let way = 'depth';
let maze;
let making;
let solution = [];
let shown = 0; // how much of the solution is drawn

const text = document.querySelector('p');
const [again, solver] = ['new', 'solve'].map((id) => document.getElementById(id));

const paint = ({ context, side, edge, thin }) => {
  const at = (i) => [i % SIZE, floor(i / SIZE)];
  const fill = (room, color) => {
    const [x, y] = at(room);
    context.fillStyle = color;
    context.fillRect(edge(x), edge(y), edge(x + 1) - edge(x), edge(y + 1) - edge(y));
  };
  for (const room of maze.trail) fill(room, '#444');
  if (maze.head !== null) fill(maze.head, '#fff');

  // The way out, through the middle of its rooms.
  if (shown > 1) {
    const middle = (i) => at(i).map((v) => (edge(v) + edge(v + 1)) / 2);
    context.beginPath();
    for (const room of solution.slice(0, shown)) context.lineTo(...middle(room));
    context.strokeStyle = '#fff';
    context.lineWidth = (side / SIZE) * 0.42;
    context.lineJoin = context.lineCap = 'round';
    context.stroke();
  }

  // Each wall belongs to the room before it, and only shows once one of its rooms is part of the maze.
  context.fillStyle = shown ? '#666' : '#fff';
  for (const wall of maze.walls) {
    const [a, b] = between(maze, wall);
    if (!maze.seen.has(a) && !maze.seen.has(b)) continue;
    const [x, y] = at(b);
    if (b === a + 1) context.fillRect(edge(x) - thin, edge(y) - thin, thin, edge(y + 1) - edge(y) + thin);
    else context.fillRect(edge(x) - thin, edge(y) - thin, edge(x + 1) - edge(x) + thin, thin);
  }
};

const step = () => {
  if (making) {
    if (making.next().done) finish();
  } else if (shown < solution.length) shown += 1;
  else time.stop();
};
const time = clock(step, 60, () => {
  repaint();
  say();
});

const finish = () => {
  making = null;
  maze.trail.clear();
  maze.head = null;
  if (!solution.length) time.stop();
};
const say = () => {
  text.textContent = making
    ? `${Math.round((maze.seen.size / SIZE ** 2) * 100)}% of the maze`
    : solution.length
      ? `${solution.length} rooms from one corner to the other`
      : 'Done. Can you find the way from the top left to the bottom right?';
  if (making && way === 'division') text.textContent = `${maze.walls.size} pieces of wall`;
};

const start = (name = way) => {
  way = name;
  maze = empty(SIZE);
  making = ways[way](maze);
  [solution, shown] = [[], 0];
  time.speed = STEPS[way] / SECONDS;
};

start();
const { repaint } = board({
  size: () => SIZE,
  // The lines arrive in the corner where the maze begins.
  first: () => [0, 1, 2, 3, 4].flatMap((y) => [0, 1, 2, 3, 4].map((x) => [x, y])),
  paint,
});
say();

const begin = (name) => {
  start(name);
  choose(document.querySelector(`[data-way="${way}"]`));
  time.start();
};
for (const button of document.querySelectorAll('[data-way]'))
  button.addEventListener('click', () => begin(button.dataset.way));
again.addEventListener('click', () => begin());
solver.addEventListener('click', () => {
  // No need to wait for the end of it.
  while (making && !making.next().done);
  finish();
  solution = solve(maze, 0, SIZE ** 2 - 1);
  shown = 0;
  time.speed = solution.length / 2.5;
  time.start();
});

choose(document.querySelector('[data-way="depth"]'));
setTimeout(() => time.start(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800);
