// The game without its looks. Places are [x, y], and the snake goes from head to tail.
const { random, floor, abs } = Math;

export const SIZE = 20;
const APPLES = 3; // on the board at the same time
export const GROWTH = { apple: 3, mouse: 8 };
const MOUSE = { after: 5, stays: 80, pace: 2 }; // apples before it comes, and steps it stays and takes for one of its own

export const same = ([a, b], [c, d]) => a === c && b === d;
const add = ([a, b], [c, d]) => [a + c, b + d];
const inside = ([x, y]) => x >= 0 && x < SIZE && y >= 0 && y < SIZE;
const ways = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export const create = () => {
  const middle = floor(SIZE / 2);
  const game = {
    snake: [0, 1, 2, 3, 4].map((i) => [middle + 2 - i, middle]),
    left: null, // the place the tail has just come from
    heading: [1, 0],
    started: false,
    steps: 0,
    stopped: false, // by a wall
    over: false, // it bit itself, or won
    won: false, // by filling the whole board
    apples: [],
    mouse: null,
    swallowed: [], // what it ate in this step
  };
  let planned = []; // the turns still to take, so that two quick ones both count
  let growing = 0;
  let eaten = 0;

  const isSnake = (place) => game.snake.some((part) => same(part, place));
  const isApple = (place) => game.apples.some((apple) => same(apple, place));
  const isFree = (place) =>
    inside(place) && !isSnake(place) && !isApple(place) && !(game.mouse && same(game.mouse.at, place));
  const anywhere = () => {
    const free = [];
    for (let i = 0; i < SIZE ** 2; i++) if (isFree([i % SIZE, floor(i / SIZE)])) free.push([i % SIZE, floor(i / SIZE)]);
    return free[floor(random() * free.length)];
  };
  const refill = () => {
    while (game.apples.length < APPLES) {
      const place = anywhere();
      if (!place) return;
      game.apples.push(place);
    }
  };

  const moveMouse = () => {
    const { mouse } = game;
    if (!mouse) return;
    mouse.age++;
    if (mouse.age > MOUSE.stays) {
      game.mouse = null;
      return;
    }
    if (mouse.age % MOUSE.pace) return;
    mouse.from = mouse.at;
    const [x, y] = game.snake[0];
    const away = ([a, b]) => abs(a - x) + abs(b - y);
    // It runs from the head when that is close, and otherwise wherever it likes.
    const steps = ways.map((way) => add(mouse.at, way)).filter(isFree);
    if (!steps.length) return;
    const wise = away(mouse.at) < 7 && random() < 0.75;
    mouse.at = wise ? steps.reduce((a, b) => (away(b) > away(a) ? b : a)) : steps[floor(random() * steps.length)];
  };

  game.turn = (to) => {
    if (game.over) return;
    const last = planned.at(-1) ?? game.heading;
    if (!game.started) {
      // It still lies still, so it can also leave tail first.
      if (same(to, [-game.heading[0], -game.heading[1]])) game.snake.reverse();
      [game.started, game.heading, planned] = [true, to, []];
      return;
    }
    // Straight on changes nothing, and it can't go back through itself.
    if (same(last, to) || same(last, [-to[0], -to[1]])) return;
    if (planned.length < 3) planned.push(to);
  };

  // Goes on for one place: towards `to`, or else as planned.
  game.step = (to) => {
    if (to) [game.started, planned] = [true, [to]];
    if (game.over || !game.started) return;
    game.steps++;
    game.swallowed = [];
    game.heading = planned.shift() ?? game.heading;
    const place = add(game.snake[0], game.heading);
    game.stopped = !inside(place);
    if (game.stopped) {
      game.left = null;
      moveMouse();
      return;
    }
    if (growing) {
      growing--;
      game.left = null;
    } else game.left = game.snake.pop();
    if (isSnake(place)) game.over = true;
    game.snake.unshift(place);
    if (game.snake.length === SIZE ** 2) game.over = game.won = true;
    if (game.over) return;

    if (isApple(place)) {
      game.apples = game.apples.filter((apple) => !same(apple, place));
      growing += GROWTH.apple;
      eaten++;
      game.swallowed.push('apple');
      if (eaten % MOUSE.after === 0 && !game.mouse) {
        const at = anywhere();
        if (at) game.mouse = { at, from: at, age: 0 };
      }
    }
    if (game.mouse && same(game.mouse.at, place)) {
      game.mouse = null;
      growing += GROWTH.mouse;
      game.swallowed.push('mouse');
    }
    moveMouse();
    refill();
  };

  // How far the mouse is on its way, and whether it is about to leave.
  game.mouseShare = (share) => ((game.mouse.age % MOUSE.pace) + share) / MOUSE.pace;
  game.mouseLeaves = () => game.mouse.age > MOUSE.stays - 24;

  refill();
  return game;
};
