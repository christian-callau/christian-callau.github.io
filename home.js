// What the wireframe on the home page turns into: a shape for each project.
import { circle, cube, cuboid, frame, line, loop, middle, move, range, signs, turns } from './wireframe.js';
import { flying } from './launch/rocket.js';
import { ruler } from './length/shapes.js';
import { mandelbrot } from './mandelbrot/shape.js';
import { pendulum } from './time/shapes.js';

const { PI, sin, cos, abs, floor, min, max, hypot, random } = Math;

const life = () => {
  let cells = [
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ];
  let generation = 0;
  const near = ([x, y], [a, b]) => max(abs(x - a), abs(y - b)) === 1;
  const step = () => {
    const alive = new Set(cells.map(String));
    const around = new Map(
      cells.flatMap(([x, y]) => range(9).map((i) => [x - 1 + (i % 3), y - 1 + floor(i / 3)])).map((c) => [`${c}`, c]),
    );
    const next = [...around.values()].filter((c) => {
      const neighbours = cells.filter((other) => near(c, other)).length;
      return neighbours === 3 || (neighbours === 2 && alive.has(`${c}`));
    });
    // Cells that stay keep their lines, so only the others move.
    const born = next.filter((c) => !alive.has(`${c}`));
    cells = cells.map((c) => next.find((n) => `${n}` === `${c}`) || born.pop());
  };
  return {
    pose: 'table',
    tilt: 0.95,
    lines: (time) => {
      for (; generation < floor(time / 0.7); generation++) step();
      const [x, y] = [0, 1].map((k) => (min(...cells.map((c) => c[k])) + max(...cells.map((c) => c[k]))) / 2);
      return cells.flatMap((c) => cuboid([(c[0] - x) * 0.6, 0, (c[1] - y) * 0.6], [0.5, 0.16, 0.5]));
    },
  };
};

const maze = () => {
  const n = 6;
  const at = (x, y) => [(x / n - 0.5) * 1.6, 0, (y / n - 0.5) * 1.6];
  const walls = [];
  const between = new Map(); // the wall between two rooms, by their numbers
  for (const i of range(n + 1)) {
    for (const j of range(n)) {
      if (i > 0 && i < n) between.set(`${j * n + i - 1},${j * n + i}`, walls.length);
      walls.push(line(at(i, j), at(i, j + 1)));
      if (i > 0 && i < n) between.set(`${(i - 1) * n + j},${i * n + j}`, walls.length);
      walls.push(line(at(j, i), at(j + 1, i)));
    }
  }
  const carve = () => {
    const order = [];
    const seen = new Set([0]);
    for (const trail = [0]; trail.length;) {
      const room = trail.at(-1);
      const [x, y] = [room % n, floor(room / n)];
      const next = [x > 0 && room - 1, x < n - 1 && room + 1, y > 0 && room - n, y < n - 1 && room + n];
      const open = next.filter((other) => other !== false && !seen.has(other));
      if (!open.length) trail.pop();
      else {
        const chosen = open[floor(random() * open.length)];
        order.push(between.get(`${min(room, chosen)},${max(room, chosen)}`));
        seen.add(chosen);
        trail.push(chosen);
      }
    }
    return order;
  };
  let round = -1;
  let order;
  return {
    pose: 'table',
    tilt: 0.95,
    lines: (time) => {
      const [now, clock] = [floor(time / 7), time % 7];
      if (now !== round) [round, order] = [now, carve()];
      const gone = new Set(order.slice(0, max(0, floor((clock - 0.6) * 14))));
      return walls.map((wall, i) => (gone.has(i) ? line(middle(wall), middle(wall), 0) : wall));
    },
  };
};

const snake = () => {
  // Once around a cube, over all its faces but the one below.
  const bends = [
    [-1, 2, 1],
    [1, 2, 1],
    [1, 2, -1],
    [2, 2, -1],
    [2, -1, -1],
    [2, -1, 2],
    [-1, -1, 2],
    [-1, 1, 2],
    [-2, 1, 2],
  ];
  bends.push([-2, 1, 0], [-2, -1, 0], [-2, -1, -2], [0, -1, -2], [0, 1, -2], [-1, 1, -2], [-1, 2, -2], [-1, 2, 1]);
  const track = bends.slice(1).flatMap((to, i) => {
    const from = bends[i];
    const steps = max(...to.map((v, k) => abs(v - from[k])));
    return range(steps).map((s) => from.map((v, k) => ((v + ((to[k] - v) * s) / steps) / 2) * 0.62));
  });
  const on = (i) => track[((i % track.length) + track.length) % track.length];
  const body = 9;
  const edges = cuboid([0, 0, 0], [1.16, 1.16, 1.16], 0.5);
  return {
    pose: 'table',
    lines: (time) => {
      const head = floor(time * 7) + body;
      const food = (floor(head / 12) + 1) * 12;
      const links = range(body).map((i) => line(on(head - i), on(head - i - 1), 2.6));
      return [...links, ...edges, ...cuboid(on(food), [0.13, 0.13, 0.13], 1.2)];
    },
  };
};

const mine = () => {
  const rings = [(a, b) => [a, b, 0], (a, b) => [a, 0, b], (a, b) => [0, a, b]].flatMap((place) =>
    circle(20, 0.68, place),
  );
  const spike = (p, to) => line(...[0.68, to].map((r) => p.map((v) => (v * r) / hypot(...p))), 1.5);
  const lines = [
    ...rings,
    ...signs.flatMap((i) => turns([i, 0, 0])).map((p) => spike(p, 1.04)),
    ...cube.map((p) => spike(p, 0.9)),
  ];
  return { pose: 'tumble', lines: () => lines };
};

const lights = () => {
  const n = 4;
  const size = 1.5 / n;
  const at = (x, y) => [(x - n / 2) * size, (y - n / 2) * size, 0];
  const grid = range(n + 1).flatMap((i) => [line(at(i, 0), at(i, n), 0.6), line(at(0, i), at(n, i), 0.6)]);
  const on = range(n * n).map(() => random() < 0.5);
  let presses = 0;
  return {
    pose: 'face',
    lines: (time) => {
      for (; presses < floor(time / 0.9); presses++) {
        const [x, y] = [floor(random() * n), floor(random() * n)];
        for (const i of range(n * n)) if (abs((i % n) - x) + abs(floor(i / n) - y) < 2) on[i] = !on[i];
      }
      const lamp = (i) => {
        const [x, y] = at((i % n) + 0.5, floor(i / n) + 0.5);
        const r = on[i] ? size * 0.34 : 0;
        return loop(
          [
            [-r, -r],
            [r, -r],
            [r, r],
            [-r, r],
          ].map(([a, b]) => [x + a, y + b, on[i] ? 0.14 : 0]),
          on[i] ? 1.8 : 0,
        );
      };
      return [...grid, ...on.flatMap((_, i) => lamp(i))];
    },
  };
};

// A wooden figure, like the ones in a box of board games.
const meeple = () => {
  const head = range(7)
    .map((i) => PI / 2 - (i / 6) * 2.35)
    .map((t) => [0.31 * cos(t), 0.56 + 0.31 * sin(t)]);
  const right = [
    ...head,
    [0.42, 0.24],
    [0.8, 0.08],
    [0.88, -0.06],
    [0.78, -0.17],
    [0.4, -0.18],
    [0.68, -0.76],
    [0.62, -0.87],
    [0.22, -0.87],
    [0, -0.52],
  ];
  const left = right.slice(1, -1).map(([x, y]) => [-x, y]);
  const outline = [...right, ...left.reverse()];
  const [front, back] = [0.17, -0.17].map((z) => outline.map(([x, y]) => [x, y, z]));
  const lines = [...loop(front), ...loop(back), ...outline.map((_, i) => line(front[i], back[i], 0.6))];
  return { pose: 'face', sway: 0.6, lines: () => lines };
};

frame({ life, mandelbrot, maze, snake, lights, mine, flying, ruler, pendulum, meeple });
