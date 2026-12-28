// Pressing a lamp switches it and the ones next to it. The game is to put them all out.
import { frame, line, range } from '../wireframe.js';
import { solve, switched } from './solve.js';

const { random } = Math;

let size = 5;
let on = [];
let moves = 0;
let fewest = 0;
let won = false;

// ---- The picture. The wireframe only draws the lines of the board, and the styles the lights.

const SIDE = 1 / 0.36; // of the frame, which is the edge of the board

const board = () => {
  const at = (x, y) => [(x / size - 0.5) * SIDE, (0.5 - y / size) * SIDE, 0];
  let drawn;
  let lines;
  return {
    pose: 'face',
    sway: 0,
    lines: () => {
      if (drawn === size) return lines;
      drawn = size;
      lines = range(size - 1).flatMap((i) => [
        line(at(i + 1, 0), at(i + 1, size), 0.36),
        line(at(0, i + 1), at(size, i + 1), 0.36),
      ]);
      return lines;
    },
  };
};
const { redraw } = frame({}, { only: board });

// ---- The game

const main = document.querySelector('main');
const cells = document.querySelector('.board');
const status = document.querySelector('p');
const sizes = [...document.querySelectorAll('[data-size]')];
const again = document.querySelector('#new');
const plural = (n) => `${n} ${n === 1 ? 'move' : 'moves'}`;

const update = () => {
  [...cells.children].forEach((cell, i) => {
    cell.setAttribute('aria-pressed', on[i]);
    cell.classList.remove('hint');
  });
  status.textContent = won
    ? `Lights out in ${plural(moves)}${moves === fewest ? ', the fewest possible' : `. The fewest possible was ${fewest}`}`
    : moves
      ? plural(moves)
      : 'Press a square to switch it and those next to it. Put out all the lights';
  main.classList.toggle('won', won);
  again.parentNode.classList.toggle('on', won);
  redraw();
};

const press = (i) => {
  if (won) return;
  for (const k of switched(size, i)) on[k] = !on[k];
  moves++;
  won = !on.some(Boolean);
  update();
  if (won) again.focus({ preventScroll: true, focusVisible: false });
};

const start = (n = size) => {
  size = n;
  do {
    on = Array(n * n).fill(false);
    // Starting from the end, every board has a solution.
    for (const i of range(n * n)) if (random() < 0.5) for (const k of switched(n, i)) on[k] = !on[k];
    fewest = solve(n, on).length;
  } while (fewest < n);
  [moves, won] = [0, false];
  cells.style.setProperty('--lamps', n);
  cells.replaceChildren(
    ...range(n * n).map((i) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.tabIndex = i ? -1 : 0;
      cell.ariaLabel = `Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`;
      return cell;
    }),
  );
  for (const one of sizes) one.parentNode.classList.toggle('on', Number(one.dataset.size) === n);
  update();
};

const lampOf = (event) => [...cells.children].indexOf(event.target);
cells.addEventListener('click', (event) => lampOf(event) >= 0 && press(lampOf(event)));
// With the keyboard, the board is one stop, and the arrows move over it.
cells.addEventListener('keydown', (event) => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!step) return;
  event.preventDefault();
  const i = lampOf(event);
  const [x, y] = [(i % size) + step[0], Math.floor(i / size) + step[1]];
  if (x < 0 || x >= size || y < 0 || y >= size) return;
  cells.children[i].tabIndex = -1;
  const next = cells.children[y * size + x];
  next.tabIndex = 0;
  next.focus();
});

for (const one of sizes) one.addEventListener('click', () => start(Number(one.dataset.size)));
again.addEventListener('click', () => start());
document.querySelector('#hint').addEventListener('click', () => {
  if (won) return;
  const [lamp] = solve(size, on);
  for (const [i, cell] of [...cells.children].entries()) cell.classList.toggle('hint', i === lamp);
});

start(5);
