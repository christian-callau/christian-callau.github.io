// The wireframe on the home page. Every shape is a list of lines inside a sphere of radius 1, and all shapes are drawn
// with the same set of lines, which keep moving towards where the current shape wants them. That is the whole trick:
// changing the shape, or a shape that changes by itself, is only a new place for the lines to go.

const { PI, sin, cos, abs, sqrt, floor, min, max, hypot, exp, random } = Math;
const PHI = (1 + sqrt(5)) / 2;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// ---- Drawing with lines. A line is [from, to, weight], a point [x, y, z], with y up and z towards the viewer.

const line = (a, b, weight = 1) => [a, b, weight];
const path = (points, weight) => points.slice(1).map((p, i) => line(points[i], p, weight));
const loop = (points, weight) => path([...points, points[0]], weight);
const middle = ([a, b]) => a.map((v, i) => (v + b[i]) / 2);
const circle = (n, r, place, weight) =>
  loop(
    range(n).map((i) => place(r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI))),
    weight,
  );
const move = (lines, change) => lines.map(([a, b, weight]) => [change(a), change(b), weight]);

const cuboid = ([x, y, z], [w, h, d], weight) => {
  const corner = (i) => [x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2];
  return range(8).flatMap((i) =>
    [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => line(corner(i), corner(i | bit), weight)),
  );
};

// ---- The solids, which have an edge between every two corners that are as close as they get.

const solid = (corners) => {
  const size = hypot(...corners[0]);
  const points = corners.map((p) => p.map((v) => v / size));
  const pairs = points.flatMap((a, i) => points.slice(i + 1).map((b) => [a, b, hypot(...a.map((v, k) => v - b[k]))]));
  const edge = min(...pairs.map(([, , length]) => length));
  return pairs.filter(([, , length]) => length < edge + 0.01).map(([a, b]) => line(a, b));
};
const signs = [-1, 1];
const turns = ([x, y, z]) => [
  [x, y, z],
  [y, z, x],
  [z, x, y],
];
const rectangles = (a, b) => signs.flatMap((i) => signs.flatMap((j) => turns([0, i * a, j * b])));
const cube = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));

const solids = [
  solid(rectangles(1, PHI)), // icosahedron
  solid([...cube, ...rectangles(1 / PHI, PHI)]), // dodecahedron
  solid(signs.flatMap((i) => turns([i, 0, 0]))), // octahedron
  solid(cube),
  solid(cube.filter(([x, y, z]) => x * y * z > 0)), // tetrahedron
];

// ---- The projects. `pose` is how a shape is held: 'tumble' turns every way, 'table' spins it like a board seen from
// above, and 'face' keeps it towards the viewer. `lines` gets the seconds since the shape appeared.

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

const arrows = () => {
  const outline = [
    [-0.8, 0.13],
    [0.3, 0.13],
    [0.3, 0.36],
    [0.85, 0],
    [0.3, -0.36],
    [0.3, -0.13],
    [-0.8, -0.13],
  ];
  const sides = [-0.14, 0.14].map((z) => outline.map(([x, y]) => [x, y, z]));
  const arrow = [...sides.flatMap((side) => loop(side)), ...outline.map((_, i) => line(sides[0][i], sides[1][i]))];
  return {
    pose: 'face',
    lines: (time) => {
      const slide = 0.12 * sin(time * 2.4);
      return [
        ...move(arrow, ([x, y, z]) => [x + slide, y + 0.42, z]),
        ...move(arrow, ([x, y, z]) => [-x - slide, y - 0.42, z]),
      ];
    },
  };
};

const mandelbrot = () => {
  const bulb = (x, y, r, n) => circle(n, r, (a, b) => [x + a, y + b, 0]);
  const heart = loop(
    range(44)
      .map((i) => (i / 44) * 2 * PI)
      .map((t) => [cos(t) / 2 - cos(2 * t) / 4, sin(t) / 2 - sin(2 * t) / 4, 0]),
  );
  const pairs = signs.flatMap((s) => [...bulb(-0.125, s * 0.744, 0.094, 10), ...bulb(0.281, s * 0.531, 0.044, 7)]);
  const set = [
    ...heart,
    ...bulb(-1, 0, 0.25, 18),
    ...pairs,
    ...bulb(-1.309, 0, 0.059, 8),
    line([-1.368, 0, 0], [-1.85, 0, 0]),
  ];
  const lines = move(set, ([x, y]) => [(x + 0.72) * 0.95, y * 0.95, 0]).map(([a, b]) => line(a, b, 1.3));
  return { pose: 'face', lines: () => lines };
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

const hourglass = () => {
  const profile = [
    [0.95, 0.56],
    [0.5, 0.5],
    [0, 0.05],
    [-0.5, 0.5],
    [-0.95, 0.56],
  ];
  const width = (y) => {
    const i = max(
      1,
      profile.findIndex(([height]) => height <= y),
    );
    const [[top, a], [bottom, b]] = [profile[i - 1], profile[i]];
    return a + ((b - a) * (top - y)) / (top - bottom);
  };
  const ring = (y, r = width(y), weight = 1) => circle(16, r, (a, b) => [a, y, b], weight);
  const sides = range(6)
    .map((i) => (i / 6) * 2 * PI)
    .flatMap((t) =>
      path(
        profile.map(([y, r]) => [r * cos(t), y, r * sin(t)]),
        0.7,
      ),
    );
  const glass = [...ring(0.95), ...ring(-0.95), ...sides];
  return {
    pose: 'table',
    tilt: 0.3,
    lines: (time) => {
      // Runs for six seconds, and then someone turns it over.
      const clock = time % 7.2;
      const run = min(clock / 6, 1);
      const over = max(0, (clock - 6) / 1.2);
      const angle = PI * over * over * (3 - 2 * over);
      const [left, fallen] = [0.62 * (1 - run), -0.95 + 0.5 * run];
      const sand = [...ring(left, width(left) * 0.92, 1.6), ...ring(fallen, width(fallen) * 0.92, 1.6)];
      const stream = line([0, 0, 0], [0, run < 1 ? fallen : 0, 0], 1.6);
      return move([...glass, ...sand, stream], ([x, y, z]) => [
        x * cos(angle) - y * sin(angle),
        x * sin(angle) + y * cos(angle),
        z,
      ]);
    },
  };
};

const clock = () => {
  const [w, h] = [0.5, 0.29];
  const segments = [
    [0, 2, 1, 2],
    [1, 2, 1, 1],
    [1, 1, 1, 0],
    [0, 0, 1, 0],
    [0, 1, 0, 0],
    [0, 2, 0, 1],
    [0, 1, 1, 1],
  ];
  const lit = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];
  const digit = (value, x, y) =>
    segments.map(([a, b, c, d], i) => {
      const segment = line([x + a * w, y + b * h, 0], [x + c * w, y + d * h, 0], 2);
      return lit[value].includes(i) ? segment : line(middle(segment), middle(segment), 0);
    });
  return {
    pose: 'face',
    lines: () => {
      const now = new Date();
      const rows = [now.getHours(), now.getMinutes(), now.getSeconds()];
      return rows.flatMap((value, row) =>
        [floor(value / 10), value % 10].flatMap((v, i) => digit(v, i ? 0.11 : -0.11 - w, 0.45 - row * 0.74)),
      );
    },
  };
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

const branches = () => {
  const [r, x] = [0.13, 0.42];
  const commit = (cx, cy) => circle(12, r, (a, b) => [cx + a, cy + b, 0], 1.4);
  const lines = [
    ...[-0.8, -0.27, 0.27, 0.8].flatMap((y) => commit(-x, y)),
    ...[-0.27, 0.27].flatMap((y) => commit(x, y)),
    ...[-0.8, -0.27, 0.27].map((y) => line([-x, y + r, 0], [-x, y + 0.535 - r, 0], 1.4)),
    line([x, -0.27 + r, 0], [x, 0.27 - r, 0], 1.4),
    ...path(
      [
        [-x + r, -0.8, 0],
        [x - 0.25, -0.8, 0],
        [x, -0.62, 0],
        [x, -0.27 - r, 0],
      ],
      1.4,
    ),
    ...path(
      [
        [-x + r, 0.8, 0],
        [x - 0.25, 0.8, 0],
        [x, 0.62, 0],
        [x, 0.27 + r, 0],
      ],
      1.4,
    ),
  ];
  return { pose: 'face', lines: () => lines };
};

const projects = { life, arrows, mandelbrot, maze, snake, mine, hourglass, clock, lights, branches };

// ---- Turning, with quaternions: [w, x, y, z].

const times = ([a, b, c, d], [e, f, g, h]) => [
  a * e - b * f - c * g - d * h,
  a * f + b * e + c * h - d * g,
  a * g - b * h + c * e + d * f,
  a * h + b * g - c * f + d * e,
];
const about = (x, y, z, angle) => [cos(angle / 2), ...[x, y, z].map((v) => v * sin(angle / 2))];
const unit = (q) => q.map((v) => v / hypot(...q));
const towards = (q, goal, share) => {
  const side = q.reduce((sum, v, i) => sum + v * goal[i], 0) < 0 ? -1 : 1;
  return unit(q.map((v, i) => v + (goal[i] * side - v) * share));
};
const rotate = ([w, x, y, z], [a, b, c]) => {
  const [p, q, r] = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
  return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p];
};

// ---- The picture

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const COUNT = 112; // the most lines any shape uses
const lines = range(COUNT).map(() => ({ at: [0, 0, 0, 0, 0, 0, 0], speed: 6 + 7 * random() }));

const IDLE = [0.42, 0.42]; // how fast it turns by itself, in radians a second
let turn = times(about(1, 0, 0, 0.5), about(0, 1, 0, 0.6));
let spin = [...IDLE];
let dragging = false;

let home = 0;
const tumble = (index) => ({ pose: 'tumble', lines: () => solids[index] });
let shape = tumble(home);
let shownAt = performance.now();

const show = (name) => {
  shape = name ? projects[name]() : tumble(home);
  shownAt = performance.now();
  if (still.matches) requestAnimationFrame(draw);
};

const moveLines = (target, time, elapsed) => {
  // Each line has its own speed while a shape is being built. After that they all move as one.
  const built = max(0, min(1, (time - 0.6) / 0.6));
  lines.forEach((one, i) => {
    // Lines the shape has no use for wait, without length, in the middle of one it does use.
    const wanted = target[i] || target[i % target.length];
    const centre = middle(wanted);
    const goal = i < target.length ? [...wanted[0], ...wanted[1], wanted[2]] : [...centre, ...centre, 0];
    const share = still.matches ? 1 : 1 - exp(-elapsed * (one.speed + (12 - one.speed) * built));
    one.at = one.at.map((v, k) => v + (goal[k] - v) * share);
  });
};

const turnShape = (time, elapsed) => {
  if (dragging) return;
  if (shape.pose === 'tumble') {
    const back = 1 - exp(-elapsed * 0.9);
    spin = spin.map((v, i) => v + (IDLE[i] - v) * back);
    if (!still.matches)
      turn = unit(times(times(about(1, 0, 0, spin[1] * elapsed), about(0, 1, 0, spin[0] * elapsed)), turn));
    return;
  }
  const seconds = still.matches ? 0 : time;
  const goal =
    shape.pose === 'table'
      ? times(about(1, 0, 0, shape.tilt ?? 0.65), about(0, 1, 0, 0.5 + seconds * 0.45))
      : times(about(1, 0, 0, 0.16 * sin(seconds * 0.9)), about(0, 1, 0, 0.42 * sin(seconds * 0.7 + 0.6)));
  turn = towards(turn, goal, still.matches ? 1 : 1 - exp(-elapsed * 5));
};

const DISTANCE = 3.1; // from the eye to the middle of the shape

const drawLines = () => {
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  const scale = width * 0.36;
  const project = (point) => {
    const [x, y, z] = rotate(turn, point);
    const near = DISTANCE / (DISTANCE - z);
    return { x: width / 2 + x * near * scale, y: height / 2 - y * near * scale, z, near };
  };
  const seen = lines.map(({ at }) => ({ a: project(at.slice(0, 3)), b: project(at.slice(3, 6)), weight: at[6] }));
  seen.sort((one, other) => one.a.z + one.b.z - other.a.z - other.b.z);

  for (const { a, b, weight } of seen) {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const length = hypot(dx, dy);
    if (length < 0.5 || weight < 0.02) continue;
    // Closer means thicker and brighter, so each line narrows towards its far end.
    const half = (end) => (width / 400) * 0.85 * weight * end.near ** 2;
    const [p, q] = [half(a), half(b)];
    const angle = Math.atan2(dy, dx);
    const light = Math.round(min(255, max(70, 175 + (a.z + b.z) * 60)));
    context.fillStyle = `rgb(${light} ${light} ${light})`;
    context.beginPath();
    context.arc(b.x, b.y, q, angle - PI / 2, angle + PI / 2);
    context.arc(a.x, a.y, p, angle + PI / 2, angle - PI / 2);
    context.fill();
  }
};

let before = performance.now();
function draw() {
  const now = performance.now();
  const elapsed = min((now - before) / 1000, 0.05);
  const time = (now - shownAt) / 1000;
  before = now;
  moveLines(shape.lines(still.matches ? 0 : time), time, elapsed);
  turnShape(time, elapsed);
  drawLines();
  if (!still.matches) requestAnimationFrame(draw);
}

new ResizeObserver(([{ contentRect }]) => {
  canvas.width = canvas.height = Math.round(contentRect.width * devicePixelRatio);
  drawLines();
}).observe(canvas);
still.addEventListener('change', () => requestAnimationFrame(draw));
requestAnimationFrame(draw);

// ---- Links: pointing at one shows its shape, and leaving them brings the solid back.

const links = [...document.querySelectorAll('a[data-shape]')];
let leaving;
const point = (link) => {
  clearTimeout(leaving);
  stopTour();
  show(link.dataset.shape);
};
const leave = () => {
  clearTimeout(leaving);
  leaving = setTimeout(show, 200);
};
for (const link of links) {
  link.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && point(link));
  link.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && leave());
  link.addEventListener('focus', () => link.matches(':focus-visible') && point(link));
  link.addEventListener('blur', leave);
}

// Without a mouse there is nothing to point with, so the shapes take turns until someone touches the frame.
let tour;
let stop = 0;
const stopTour = () => {
  clearInterval(tour);
  links.forEach((link) => link.classList.remove('on'));
};
if (matchMedia('(hover: none)').matches && !still.matches) {
  tour = setInterval(() => {
    links.forEach((link, i) => link.classList.toggle('on', i === stop));
    show(links[stop]?.dataset.shape);
    stop = (stop + 1) % (links.length + 1);
  }, 4000);
}

// ---- The frame: drag to turn the shape, click for the next solid.

let last;
let travelled = 0;
canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  stopTour();
  [dragging, travelled, last] = [true, 0, event];
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const [dx, dy] = [event.clientX - last.clientX, event.clientY - last.clientY];
  const elapsed = max(event.timeStamp - last.timeStamp, 1) / 1000;
  const [x, y] = [dx, dy].map((v) => (v / canvas.clientWidth) * PI);
  turn = unit(times(times(about(1, 0, 0, y), about(0, 1, 0, x)), turn));
  spin = [x, y].map((v, i) => spin[i] * 0.6 + max(-12, min(12, v / elapsed)) * 0.4);
  [travelled, last] = [travelled + hypot(dx, dy), event];
  if (still.matches) requestAnimationFrame(draw);
});
canvas.addEventListener('pointerup', () => {
  dragging = false;
  if (travelled > 5) return;
  home = (home + 1) % solids.length;
  show();
});
canvas.addEventListener('pointercancel', () => (dragging = false));
