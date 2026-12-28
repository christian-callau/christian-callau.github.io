// The page of the game: what is where, the keyboard and the fingers.
import { board, choose, clock } from '../board.js';
import { drawApple, drawMouse, drawSnake } from './draw.js';
import { pilot } from './pilot.js';
import { create, same, SIZE } from './rules.js';

const { abs, max, min, sign } = Math;
const BEST = 'snake-best';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;

const turns = {
  ArrowUp: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyS: [0, 1],
  KeyD: [1, 0],
};

let game = create();
let next; // gives the way to go while it plays by itself
let helped = false; // whether it did in this game, which then doesn't count for the best
let later; // the next game it plays
let lumps = [];
let born = new Map(); // when each apple appeared, to let it grow
let best = 0;
try {
  best = Number(localStorage.getItem(BEST)) || 0;
} catch {} // without storage, it only lasts until the page closes

// ---- The picture

const seconds = () => performance.now() / 1000;
let before = seconds();

const paint = ({ context, side }) => {
  const now = seconds();
  const elapsed = min(0.1, now - before);
  before = now;
  const share = still || game.stopped || game.over || !game.started ? 1 : min(1, time.part);
  context.save();
  context.scale(side / SIZE, side / SIZE);

  for (const apple of game.apples) {
    const key = `${apple}`;
    // Before the first move nothing is drawn again, so those are there at once.
    if (!born.has(key)) born.set(key, game.started ? now : -Infinity);
    drawApple(context, apple, still ? 1 : min(1, (now - born.get(key)) * 5));
  }
  for (const key of born.keys()) if (!game.apples.some((apple) => `${apple}` === key)) born.delete(key);
  // It blinks when it is about to go.
  if (game.mouse && !(game.mouseLeaves() && now % 0.3 < 0.12))
    drawMouse(context, game.mouse.from, game.mouse.at, still ? 1 : game.mouseShare(share), now);

  if (time.running) lumps = lumps.map((at) => at + elapsed * 13).filter((at) => at < game.snake.length);
  // It opens its mouth for what is right in front of it, and shows its tongue every now and then.
  const [x, y] = game.snake[0];
  const ahead = [1, 2].map((far) => [x + game.heading[0] * far, y + game.heading[1] * far]);
  const food = [...game.apples, ...(game.mouse ? [game.mouse.at] : [])];
  const near = ahead.findIndex((place) => food.some((one) => same(one, place)));
  const mouth = near === 0 ? 0.35 + 0.65 * share : near === 1 ? 0.35 * share : 0;
  const lick = now % 2.4;
  const lost = game.over && !game.won;
  drawSnake(context, {
    snake: game.snake,
    left: game.left,
    share,
    lumps,
    mouth: game.over ? 0 : mouth,
    tongue: !mouth && !game.over && !still && lick < 0.45 ? Math.sin((lick / 0.45) * Math.PI) : 0,
    eyes: lost ? 'gone' : game.stopped ? 'shut' : 'open',
    color: lost ? '#777' : '#fff',
  });
  context.restore();
};

const { canvas, repaint } = board({ size: () => SIZE, paint });

// ---- The page

const [again, pause, auto] = ['new', 'pause', 'auto'].map((id) => document.getElementById(id));
const text = document.querySelector('p');

const step = () => {
  game.step(next?.());
  for (const what of game.swallowed) lumps.push(0, ...(what === 'mouse' ? [-0.8] : []));
  if (game.snake.length > best && !helped && (!game.over || game.won)) {
    best = game.snake.length;
    try {
      localStorage.setItem(BEST, best);
    } catch {}
  }
  if (game.over) {
    time.stop();
    if (next) later = setTimeout(restart, 5000);
  }
  say();
};
const time = clock(step, 9, () => repaint());
time.smooth = true;

const say = () => {
  const long = game.snake.length;
  const record = best > 5 && !helped ? `, best ${best}` : '';
  const replay = next ? '' : `. ${touch ? 'Tap the board' : 'Press space'} to play again`;
  let line = `Length ${long}${record}`;
  if (game.won) line = `It filled the whole board in ${game.steps.toLocaleString('en')} steps${replay}`;
  else if (game.over) line = `It bit itself with a length of ${long}${record}${replay}`;
  else if (next) line += `. ${touch ? 'Swipe' : 'Press an arrow key'} to take over`;
  else if (!game.started) line = `${touch ? 'Swipe on the board' : 'Press an arrow key'} to start`;
  if (text.textContent !== line) text.textContent = line;
  const name = !time.running && game.started && !game.over ? 'Go on' : 'Pause';
  if (pause.textContent !== name) pause.textContent = name;
  again.parentNode.classList.toggle('on', game.over && !next);
  auto.parentNode.classList.toggle('on', !!next);
  auto.setAttribute('aria-pressed', !!next);
};
const show = () => {
  say();
  repaint();
};

const turn = (to) => {
  if (game.over) return;
  next = undefined; // whoever steers, plays
  game.turn(to);
  if (!time.running) time.start();
  show();
};
const restart = () => {
  time.stop();
  clearTimeout(later);
  [game, lumps, born, helped] = [create(), [], new Map(), false];
  if (next) play();
  show();
};
const play = () => {
  [next, helped] = [pilot(game), true];
  time.start();
};
// Without it, the game waits until you go on.
const autoplay = () => {
  if (next) {
    next = undefined;
    time.stop();
    clearTimeout(later);
  } else {
    if (game.over) restart();
    play();
  }
  show();
};
const toggle = () => {
  if (game.over) restart();
  else if (time.running) time.stop();
  else if (game.started) time.start();
  show();
};

addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const to = turns[event.code] ?? turns[event.key];
  if (to) turn(to);
  else if (event.code === 'Space') toggle();
  else if (event.code === 'KeyR') restart();
  else return;
  // Arrows would scroll the page, and space would press the last button again.
  event.preventDefault();
});

// A finger steers by moving, without having to let go for the next turn.
let from;
canvas.style.touchAction = 'none';
canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  from = event;
  if (game.over) restart();
});
canvas.addEventListener('pointermove', (event) => {
  if (!from) return;
  const [x, y] = [event.clientX - from.clientX, event.clientY - from.clientY];
  if (max(abs(x), abs(y)) < 18) return;
  turn(abs(x) > abs(y) ? [sign(x), 0] : [0, sign(y)]);
  from = event;
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => (from = undefined));

// The keyboard belongs to the snake, not to the button that was used last.
for (const button of document.querySelectorAll('li button')) button.addEventListener('click', () => button.blur());
for (const button of document.querySelectorAll('[data-speed]'))
  button.addEventListener('click', () => {
    time.speed = Number(button.dataset.speed);
    choose(button);
  });
again.addEventListener('click', restart);
pause.addEventListener('click', toggle);
auto.addEventListener('click', autoplay);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && time.running && !next) toggle();
});

choose(document.querySelector('[data-speed="9"]'));
show();
