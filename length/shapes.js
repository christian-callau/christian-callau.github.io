// Something of about the size of each unit.
import {
  ball,
  circle,
  cube,
  cuboid,
  curve,
  line,
  loop,
  move,
  path,
  range,
  signs,
  solids,
  turns,
} from '../wireframe.js';

const { PI, sin, cos, abs, min, max, sqrt } = Math;
const mix = (a, b, share) => a.map((v, i) => v + (b[i] - v) * share);
const dot = ([x, y, z], weight = 1.6) => line([x - 0.012, y, z], [x + 0.012, y, z], weight);
const tilted = (lines, angle) =>
  move(lines, ([x, y, z]) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z]);

export const dna = () => {
  const strand = (side) => (y) => [0.36 * cos(y * 4.4 + side * PI), y, 0.36 * sin(y * 4.4 + side * PI)];
  const steps = range(15).map((i) => -0.93 + (i / 14) * 1.86);
  const lines = [
    ...[0, 1].flatMap((side) => curve(30, -1, 1, strand(side), 1.4)),
    ...steps.map((y) => line(strand(0)(y), strand(1)(y), 0.7)),
  ];
  return { pose: 'table', tilt: 0.15, speed: 0.8, lines: () => lines };
};

export const bacterium = () => {
  const [half, r] = [0.36, 0.3];
  const outline = (place) =>
    loop([
      ...range(9).map((i) => place(half + r * sin((i / 8) * PI), r * cos((i / 8) * PI))),
      ...range(9).map((i) => place(-half - r * sin((i / 8) * PI), -r * cos((i / 8) * PI))),
    ]);
  const body = [
    ...outline((x, y) => [x + 0.25, y, 0]),
    ...outline((x, z) => [x + 0.25, 0, z]),
    ...[-half, 0, half].flatMap((x) => circle(12, r, (y, z) => [x + 0.25, y, z], 0.8)),
  ];
  return {
    pose: 'face',
    tilt: 0.3,
    lines: (time) => {
      const tail = (side) => (x) => [
        -0.4 - x,
        side * (0.1 + x * 0.12) + 0.09 * min(1, x * 4) * sin(x * 11 - time * 9 + side),
        side * 0.05,
      ];
      return [...body, ...[-1, 0, 1].flatMap((side) => curve(12, 0, 0.75, tail(side), 1))];
    },
  };
};

export const ant = () => {
  const part = (x, long, wide, n) => [
    ...circle(n, 1, (a, b) => [x + a * long, 0.12, b * wide], 1.2),
    ...curve(n / 2, 0, PI, (t) => [x + cos(t) * long, 0.12 + sin(t) * wide, 0], 0.8),
  ];
  const feelers = signs.flatMap((s) =>
    path([
      [0.78, 0.16, s * 0.06],
      [0.86, 0.3, s * 0.18],
      [1.02, 0.2, s * 0.24],
    ]),
  );
  const body = [
    ...part(0.66, 0.17, 0.15, 10),
    ...part(0.24, 0.24, 0.11, 10),
    ...part(-0.42, 0.38, 0.25, 14),
    ...feelers,
  ];
  return {
    pose: 'table',
    tilt: 0.75,
    speed: 0.35,
    lines: (time) => {
      const legs = signs.flatMap((s) =>
        [0.38, 0.24, 0.1].flatMap((x, i) => {
          // Three feet on the ground at a time, as ants do.
          const step = time * 9 + ((i + (s > 0 ? 1 : 0)) % 2) * PI;
          const foot = [x + (1 - i) * 0.34 + 0.09 * cos(step), max(0, 0.08 * sin(step)) - 0.12, s * 0.58];
          return path([[x, 0.12, s * 0.1], [x + (1 - i) * 0.14, 0.32, s * 0.32], foot], 1.1);
        }),
      );
      return [...body, ...legs];
    },
  };
};

export const die = () => {
  const [side, r] = [0.56, 0.07];
  const spots = {
    1: [[0, 0]],
    2: [
      [-1, -1],
      [1, 1],
    ],
    4: [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ],
  };
  spots[3] = [...spots[1], ...spots[2]];
  spots[5] = [...spots[1], ...spots[4]];
  spots[6] = [...spots[4], [-1, 0], [1, 0]];
  // Opposite sides of a die add up to seven.
  const sides = [
    [1, (a, b) => [a, b, side]],
    [6, (a, b) => [a, b, -side]],
    [2, (a, b) => [a, side, b]],
    [5, (a, b) => [a, -side, b]],
    [3, (a, b) => [side, a, b]],
    [4, (a, b) => [-side, a, b]],
  ];
  const lines = [
    ...cuboid([0, 0, 0], [side * 2, side * 2, side * 2], 1.3),
    ...sides.flatMap(([n, place]) =>
      spots[n].flatMap(([a, b]) => circle(4, r, (x, y) => place(a * 0.29 + x, b * 0.29 + y), 1.2)),
    ),
  ];
  return { pose: 'tumble', lines: () => lines };
};

export const guitar = () => {
  const half = [
    [0, -0.95],
    [0.2, -0.93],
    [0.35, -0.8],
    [0.4, -0.62],
    [0.35, -0.44],
    [0.26, -0.3],
    [0.25, -0.17],
    [0.3, -0.04],
    [0.28, 0.08],
    [0.17, 0.15],
    [0.05, 0.16],
  ];
  const outline = [
    ...half,
    ...half
      .slice(1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
  const neck = [
    [0.045, 0.16],
    [0.035, 0.74],
    [0.08, 0.78],
    [0.065, 0.98],
    [-0.065, 0.98],
    [-0.08, 0.78],
    [-0.035, 0.74],
    [-0.045, 0.16],
  ];
  const [front, back] = [0.08, -0.08];
  const still = [
    ...loop(
      outline.map(([x, y]) => [x, y, front]),
      1.3,
    ),
    ...loop(
      outline.map(([x, y]) => [x, y, back]),
      0.8,
    ),
    ...[2, 4, 6, 8, 12, 14, 16, 18].map((i) => line([...outline[i], front], [...outline[i], back], 0.8)),
    ...circle(14, 0.105, (x, y) => [x, y - 0.18, front]),
    ...path(
      neck.map(([x, y]) => [x, y, front]),
      1.3,
    ),
    ...range(7).map((i) => line([-0.04, 0.24 + i * 0.075, front], [0.04, 0.24 + i * 0.075, front], 0.7)),
    line([-0.13, -0.58, front], [0.13, -0.58, front], 1.8),
  ];
  return {
    pose: 'face',
    lines: (time) => {
      const strings = range(4).flatMap((i) => {
        const x = (i - 1.5) * 0.022;
        const hum = 0.02 * sin(time * 40 + i) * max(0, 1 - ((time + i * 0.12) % 2.4));
        return path(
          [
            [x * 1.4, -0.58, front],
            [x * 1.2 + hum, 0.05, front],
            [x, 0.74, front],
          ],
          0.5,
        );
      });
      return tilted([...still, ...strings], -0.42);
    },
  };
};

export const bridge = () => {
  const [deck, top, tower] = [-0.22, 0.5, 0.55];
  const main = (x) => deck + 0.06 + (top - deck - 0.06) * (x / tower) ** 2;
  const outer = (x) => deck + (top - deck) * ((1 - abs(x)) / (1 - tower)) ** 1.6;
  const height = (x) => (abs(x) < tower ? main(x) : outer(x));
  const span = [
    ...range(8).map((i) => -1 + (i / 7) * 0.45),
    ...range(9).map((i) => -0.44 + (i / 8) * 0.88),
    ...range(8).map((i) => 0.55 + (i / 7) * 0.45),
  ];
  const still = signs.flatMap((s) => {
    const z = s * 0.1;
    return [
      line([-1, deck, z], [1, deck, z], 1.3),
      ...path(
        span.map((x) => [x, height(x), z]),
        1.1,
      ),
      ...span
        .filter((x) => abs(x) < 0.99 && abs(abs(x) - tower) > 0.02)
        .map((x) => line([x, height(x), z], [x, deck, z], 0.4)),
      ...signs.map((t) => line([t * tower, -0.6, z], [t * tower, top, z], 1.8)),
    ];
  });
  const bars = signs.flatMap((t) => [top, 0.25, 0].map((y) => line([t * tower, y, -0.1], [t * tower, y, 0.1], 1.3)));
  return {
    pose: 'face',
    tilt: 0.16,
    lines: (time) => [
      ...still,
      ...bars,
      ...curve(8, -1, 1, (x) => [x, -0.6 + 0.02 * sin(x * 14 + time * 2), 0.1], 0.6),
    ],
  };
};

export const coin = () => {
  const [r, thick] = [0.82, 0.05];
  const lines = [
    ...signs.flatMap((s) => circle(32, r, (x, y) => [x, y, s * thick], 1.2)),
    ...circle(20, r * 0.8, (x, y) => [x, y, thick], 0.7),
    ...range(18)
      .map((i) => (i / 18) * 2 * PI)
      .map((t) => line(...signs.map((s) => [r * cos(t), r * sin(t), s * thick]), 0.7)),
  ];
  const digit = (points) =>
    path(
      points.map(([x, y]) => [x * 0.26, y * 0.24, thick]),
      1.4,
    );
  lines.push(
    ...digit([
      [-1.4, 1],
      [-0.2, 1],
      [-0.2, 0],
      [-1.4, 0],
      [-1.4, -1],
      [-0.2, -1],
    ]),
  );
  lines.push(
    ...digit([
      [1.4, 1],
      [0.2, 1],
      [0.2, 0],
      [1.4, 0],
      [1.4, -1],
      [0.2, -1],
    ]),
  );
  return { pose: 'table', tilt: 0.12, speed: 1.6, lines: () => lines };
};

export const ruler = () => {
  const [long, high, deep] = [1.9, 0.05, 0.36];
  const tick = (i) => {
    const x = -long / 2 + (i / 48) * long;
    const length = i % 4 === 0 ? 0.16 : i % 2 === 0 ? 0.1 : 0.06;
    return line([x, high / 2, deep / 2], [x, high / 2, deep / 2 - length], i % 4 === 0 ? 1 : 0.6);
  };
  const lines = [...cuboid([0, 0, 0], [long, high, deep], 1.2), ...range(47).map((i) => tick(i + 1))];
  return { pose: 'face', tilt: 0.75, lines: () => lines };
};

export const golf = () => {
  const [ground, hole, tee] = [-0.45, [0.5, 0, 0], [-0.95, 0, 0.1]];
  const still = [
    ...circle(30, 1, (x, z) => [0.35 + x * 0.6, ground, z * 0.42]),
    ...circle(10, 0.06, (x, z) => [hole[0] + x, ground, z], 1.2),
    line([hole[0], ground, 0], [hole[0], 0.75, 0], 1.5),
  ];
  const flight = (share) => [...mix(tee, hole, share)].with(1, ground + 4 * 0.95 * share * (1 - share));
  return {
    pose: 'face',
    tilt: 0.3,
    lines: (time) => {
      const share = min(1, (time % 3.2) / 2.2);
      const wave = (x) => 0.05 * x * 3 * sin(x * 9 - time * 7);
      const flag = [0, 0.26].map((down) =>
        curve(6, 0, 0.42, (x) => [hole[0] + x, 0.75 - down * (1 - x / 0.6) - x * 0.12, wave(x)], 1.3),
      );
      const [ballX, ballY, ballZ] = flight(share);
      return [
        ...still,
        ...flag.flat(),
        ...ball(solids[2], 0.055, [ballX, ballY, ballZ], 1.2),
        ...curve(16, 0, share, flight, 0.4),
      ];
    },
  };
};

export const road = () => {
  // Drawn flat, with its own vanishing point, so it can go on for miles.
  const sky = 0.12;
  const at = (x, far) => [x / far, sky - 0.95 / far, 0];
  const hills = path([
    [-1, sky, 0],
    [-0.72, 0.36, 0],
    [-0.5, 0.2, 0],
    [-0.24, 0.5, 0],
    [0.06, 0.18, 0],
    [0.34, 0.4, 0],
    [0.62, 0.16, 0],
    [0.8, 0.27, 0],
    [1, sky, 0],
  ]);
  const still = [
    line([-1, sky, 0], [1, sky, 0], 0.8),
    ...hills,
    ...signs.map((s) => line(at(s * 0.85, 1), at(s * 0.85, 30), 1.6)),
  ];
  return {
    pose: 'face',
    lines: (time) => {
      const near = (i, gap, n) => 1 + ((((i * gap - time * 1.4) % (n * gap)) + n * gap) % (n * gap));
      const dashes = range(9)
        .map((i) => near(i, 0.9, 9))
        .map((far) => line(at(0, far), at(0, far + 0.4), 1.8 / sqrt(far)));
      const posts = range(6).flatMap((i) => signs.map((s) => [s, near(i + (s > 0 ? 0.5 : 0), 1.5, 6)]));
      return [
        ...still,
        ...dashes,
        ...posts.map(([s, far]) => line(at(s * 1.02, far), [(s * 1.02) / far, sky - 0.7 / far, 0], 1.6 / sqrt(far))),
      ];
    },
  };
};

export const sailboat = () => {
  const deck = [
    [0.72, 0],
    [0.35, 0.17],
    [-0.2, 0.21],
    [-0.6, 0.15],
    [-0.6, -0.15],
    [-0.2, -0.21],
    [0.35, -0.17],
  ].map(([x, z]) => [x, -0.36, z]);
  const keel = [
    [0.72, -0.36, 0],
    [0.4, -0.58, 0],
    [-0.2, -0.64, 0],
    [-0.55, -0.56, 0],
    [-0.6, -0.36, 0],
  ];
  const boat = [
    ...loop(deck, 1.3),
    ...path(keel, 1.3),
    ...[1, 2, 3, 4, 5, 6].map((i) => line(deck[i], keel[[0, 1, 2, 3, 3, 2, 1][i]], 0.7)),
    line([0.08, -0.36, 0], [0.08, 0.98, 0], 1.6),
    ...loop(
      [
        [0.04, 0.92, 0],
        [0.04, -0.2, 0],
        [-0.62, -0.2, 0.08],
      ],
      1.3,
    ),
    ...loop(
      [
        [0.1, 0.8, 0],
        [0.7, -0.32, 0],
        [0.12, -0.22, -0.07],
      ],
      1.3,
    ),
    ...[0.2, 0.45, 0.7].map((share) =>
      line([0.04, -0.2 + share * 1.12, 0], [0.04 - 0.66 * (1 - share), -0.2 + share * 1.12, 0.08 * (1 - share)], 0.6),
    ),
  ];
  return {
    pose: 'face',
    tilt: 0.18,
    lines: (time) => {
      const sea = (z) => curve(18, -1, 1, (x) => [x, -0.5 + 0.045 * sin(x * 7 + z * 5 + time * 2.6), z], 0.7);
      return [
        ...move(tilted(boat, 0.09 * sin(time * 1.5)), ([x, y, z]) => [x, y + 0.03 * sin(time * 2.2), z]),
        ...[-0.45, 0.1, 0.6].flatMap(sea),
      ];
    },
  };
};

export const dipper = () => {
  // Each star where it is in the sky, and nearer or further by its real distance in light years.
  const sky = [
    [11.06, 61.75, 123],
    [11.03, 56.38, 80],
    [11.9, 53.69, 83],
    [12.26, 57.03, 81],
    [12.9, 55.96, 83],
    [13.4, 54.93, 83],
    [13.79, 49.31, 104],
  ];
  const stars = sky.map(([hours, degrees, far]) => [(12.4 - hours) * 0.68, (degrees - 55.5) * 0.081, (88 - far) / 55]);
  const joined = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [3, 4],
    [4, 5],
    [5, 6],
  ].map(([a, b]) => line(stars[a], stars[b], 0.5));
  const others = range(34).map((i) =>
    dot([cos(i * 2.4) * (0.35 + (i % 7) * 0.11), sin(i * 2.4) * (0.3 + (i % 5) * 0.16), -0.5 + (i % 6) * 0.15], 0.9),
  );
  const rays = [...turns([1, 0, 0]), ...cube.filter(([x]) => x > 0).map((p) => p.map((v) => v * 0.45))];
  return {
    pose: 'face',
    lines: (time) => [
      ...joined,
      ...others,
      ...stars.flatMap(([x, y, z], i) => {
        const r = 0.075 + 0.02 * sin(time * 3 + i * 2);
        return rays.map((ray) =>
          line(...signs.map((s) => [x + s * r * ray[0], y + s * r * ray[1], z + s * r * ray[2]]), 1.2),
        );
      }),
    ],
  };
};
