// The wireframe in the frame, for every page that has one. Every shape is a list of lines inside a sphere of radius 1, and
// all shapes are drawn with the same set of lines, which keep moving towards where the current shape wants them. That is
// the whole trick: changing the shape, or a shape that changes by itself, is only a new place for the lines to go.

const { PI, sin, cos, abs, sqrt, floor, min, max, hypot, exp, random } = Math;
const PHI = (1 + sqrt(5)) / 2;
export const range = (n) => Array.from({ length: n }, (_, i) => i);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// ---- Drawing with lines. A line is [from, to, weight], a point [x, y, z], with y up and z towards the viewer.

export const line = (a, b, weight = 1) => [a, b, weight];
export const path = (points, weight) => points.slice(1).map((p, i) => line(points[i], p, weight));
export const loop = (points, weight) => path([...points, points[0]], weight);
export const middle = ([a, b]) => a.map((v, i) => (v + b[i]) / 2);
export const curve = (n, from, to, place, weight) =>
  path(
    range(n + 1).map((i) => place(from + ((to - from) * i) / n)),
    weight,
  );
// Lines drawn around the middle, made smaller and moved somewhere else.
export const ball = (lines, r, [x, y, z], weight = 1) =>
  lines.map(([a, b]) => line(...[a, b].map(([i, j, k]) => [x + i * r, y + j * r, z + k * r]), weight));
export const circle = (n, r, place, weight) =>
  loop(
    range(n).map((i) => place(r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI))),
    weight,
  );
export const move = (lines, change) => lines.map(([a, b, weight]) => [change(a), change(b), weight]);

export const cuboid = ([x, y, z], [w, h, d], weight) => {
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
export const signs = [-1, 1];
export const turns = ([x, y, z]) => [
  [x, y, z],
  [y, z, x],
  [z, x, y],
];
const rectangles = (a, b) => signs.flatMap((i) => signs.flatMap((j) => turns([0, i * a, j * b])));
export const cube = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));

export const solids = [
  solid(rectangles(1, PHI)), // icosahedron
  solid([...cube, ...rectangles(1 / PHI, PHI)]), // dodecahedron
  solid(signs.flatMap((i) => turns([i, 0, 0]))), // octahedron
  solid(cube),
  solid(cube.filter(([x, y, z]) => x * y * z > 0)), // tetrahedron
];

// ---- A shape is made by a function that returns how it is held and its lines. `pose` is 'tumble', which turns every way,
// 'table', which spins at `speed` like something on a table, or 'face', which only sways, so that it can be read. `tilt` is
// how far from above it is seen. `lines` gets the seconds since the shape appeared. With `exact`, the lines follow a shape
// that moves by itself without any delay. This one is used by more than one page.

export const hourglass = () => {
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

// ---- The frame. `shapes` has a function for each `data-shape` on the page. Pointing at one of those elements shows its
// shape. After that comes back the one that rests in the frame, which is a solid unless `rest` gets another element.
// A page with a single shape of its own gives it as `only`, and `count` is the most lines any shape uses.

const IDLE = [0.42, 0.42]; // how fast it turns by itself, in radians a second
const DISTANCE = 3.1; // from the eye to the middle of the shape

export const frame = (shapes, { only, count = 112 } = {}) => {
  const canvas = document.querySelector('canvas');
  const context = canvas.getContext('2d');
  const lines = range(count).map(() => ({ at: [0, 0, 0, 0, 0, 0, 0], speed: 6 + 7 * random() }));
  let turn = times(about(1, 0, 0, 0.5), about(0, 1, 0, 0.6));
  let aim; // the lines that the shape last asked for
  let moved = true; // whether any line is still on its way there
  let spin = [...IDLE];
  let dragging = false;

  const elements = [...document.querySelectorAll('[data-shape]')];
  let resting;
  let solid = 0;
  let shape;
  let shownAt;

  const show = (element = resting) => {
    for (const one of elements) one.classList.toggle('on', one === element);
    shape = element ? shapes[element.dataset.shape]() : (only?.() ?? { pose: 'tumble', lines: () => solids[solid] });
    shownAt = performance.now();
    moved = true;
    if (still.matches) requestAnimationFrame(draw);
  };

  const moveLines = (target, time, elapsed) => {
    // Each line has its own speed while a shape is being built. After that they all move as one.
    const built = max(0, min(1, (time - 0.6) / 0.6));
    for (const [i, one] of lines.entries()) {
      let goal;
      // Without any lines to become, they fade away where they are.
      if (!target.length) goal = [...one.at.slice(0, 6), 0];
      else {
        // Lines the shape has no use for wait, without length, in the middle of one it does use.
        const used = i < target.length;
        const [a, b, weight] = target[used ? i : i % target.length];
        goal = used ? [a[0], a[1], a[2], b[0], b[1], b[2], weight] : [...middle([a, b]), ...middle([a, b]), 0];
      }
      // The last bit, too small to see, isn't worth another frame.
      if (goal.every((v, k) => abs(v - one.at[k]) < 1e-3)) {
        one.at = goal;
        continue;
      }
      const speed = (one.speed + (12 - one.speed) * built) / (shape.exact ? max(1e-6, 1 - built) : 1);
      const share = still.matches ? 1 : 1 - exp(-elapsed * speed);
      for (const k of goal.keys()) one.at[k] += (goal[k] - one.at[k]) * share;
      moved = true;
    }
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
        ? times(about(1, 0, 0, shape.tilt ?? 0.65), about(0, 1, 0, 0.5 + seconds * (shape.speed ?? 0.45)))
        : times(
            about(1, 0, 0, (shape.tilt ?? 0) + (shape.sway ?? 0.42) * 0.38 * sin(seconds * 0.9)),
            about(0, 1, 0, (shape.sway ?? 0.42) * sin(seconds * 0.7 + 0.6)),
          );
    turn = towards(turn, goal, still.matches ? 1 : 1 - exp(-elapsed * 5));
  };

  const drawLines = () => {
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    const scale = min(width, height) * 0.36;
    // Where each axis points now, which is all it takes to turn a point.
    const [right, up, front] = [rotate(turn, [1, 0, 0]), rotate(turn, [0, 1, 0]), rotate(turn, [0, 0, 1])];
    const project = (x, y, z) => {
      const deep = x * right[2] + y * up[2] + z * front[2];
      const near = DISTANCE / (DISTANCE - deep);
      return {
        x: width / 2 + (x * right[0] + y * up[0] + z * front[0]) * near * scale,
        y: height / 2 - (x * right[1] + y * up[1] + z * front[1]) * near * scale,
        z: deep,
        near,
      };
    };
    const seen = lines
      .filter(({ at }) => at[6] > 0.02)
      .map(({ at }) => ({ a: project(at[0], at[1], at[2]), b: project(at[3], at[4], at[5]), weight: at[6] }));
    seen.sort((one, other) => one.a.z + one.b.z - other.a.z - other.b.z);

    for (const { a, b, weight } of seen) {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const length = hypot(dx, dy);
      if (length < 0.5) continue;
      // Closer means thicker and brighter, so each line narrows towards its far end.
      const half = (end) => (scale / 120) * weight * end.near;
      const [p, q] = [half(a), half(b)];
      const angle = Math.atan2(dy, dx);
      const light = Math.round(min(255, 225 + (a.z + b.z) * 30));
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
    // Sixty times a second is enough, also on screens that could do more.
    if (!still.matches && now - before < 12) return requestAnimationFrame(draw);
    const elapsed = min((now - before) / 1000, 0.05);
    const time = (now - shownAt) / 1000;
    before = now;
    const target = shape.lines(still.matches ? 0 : time);
    // When every line is where a shape that doesn't change wants it, there is nothing to do.
    if (target !== aim || moved) {
      moved = false;
      moveLines(target, time, elapsed);
    }
    aim = target;
    const old = turn;
    turnShape(time, elapsed);
    if (moved || dragging || turn.some((v, k) => abs(v - old[k]) > 1e-6)) drawLines();
    if (!still.matches) requestAnimationFrame(draw);
  }

  const fit = () => {
    canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
    canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
    drawLines();
  };
  new ResizeObserver(fit).observe(canvas);
  still.addEventListener('change', () => requestAnimationFrame(draw));

  let leaving;
  const point = (element) => {
    clearTimeout(leaving);
    stopTour();
    show(element);
  };
  const leave = () => {
    clearTimeout(leaving);
    leaving = setTimeout(show, 200);
  };
  for (const element of elements) {
    element.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && point(element));
    element.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && leave());
    element.addEventListener('focusin', (event) => event.target.matches(':focus-visible') && point(element));
    element.addEventListener('focusout', leave);
  }

  // Without a mouse there is nothing to point with, so the shapes of links take turns until someone touches the frame.
  let tour;
  let stop = 0;
  const stopTour = () => clearInterval(tour);
  if (
    matchMedia('(hover: none)').matches &&
    !still.matches &&
    elements.every((element) => element.querySelector('a'))
  ) {
    tour = setInterval(() => {
      show(elements[stop]);
      stop = (stop + 1) % (elements.length + 1);
    }, 4000);
  }

  // Drag to turn the shape, click for the next solid.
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
    const [x, y] = [dx, dy].map((v) => (v / min(canvas.clientWidth, canvas.clientHeight)) * PI);
    turn = unit(times(times(about(1, 0, 0, y), about(0, 1, 0, x)), turn));
    spin = [x, y].map((v, i) => spin[i] * 0.6 + max(-12, min(12, v / elapsed)) * 0.4);
    [travelled, last] = [travelled + hypot(dx, dy), event];
    if (still.matches) requestAnimationFrame(draw);
  });
  canvas.addEventListener('pointerup', () => {
    dragging = false;
    if (travelled > 5 || resting || only) return;
    solid = (solid + 1) % solids.length;
    show();
  });
  canvas.addEventListener('pointercancel', () => (dragging = false));

  // The next page starts with the lines where this one leaves them, so the shape turns into the next one on the way. A page
  // that the browser kept, to go back to it, starts over in the same way.
  const leaveLines = () => {
    const state = { when: Date.now(), turn, lines: lines.map(({ at }) => at.map((v) => Math.round(v * 1e3) / 1e3)) };
    try {
      sessionStorage.setItem('wireframe', JSON.stringify(state));
    } catch {} // without storage, the lines just come from the middle
  };
  const takeLines = () => {
    try {
      const state = JSON.parse(sessionStorage.getItem('wireframe'));
      if (!state || Date.now() - state.when > 5000) return false;
      turn = state.turn;
      lines.forEach((one, i) => (one.at = [...state.lines[i % state.lines.length]]));
      return true;
    } catch {
      return false;
    }
  };
  addEventListener('pagehide', leaveLines);
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    takeLines();
    show();
  });

  const carried = takeLines();
  show();
  fit();
  requestAnimationFrame(draw);
  return {
    carried, // whether there were lines of a page before
    rest: (element) => {
      resting = element;
      point(element);
    },
    // For a shape that changes by itself, when animations are off and nothing else would draw it again.
    redraw: () => still.matches && draw(),
  };
};
