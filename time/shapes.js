// Something that takes about as long as each unit.
import {
  ball,
  circle,
  cuboid,
  curve,
  hourglass,
  line,
  loop,
  middle,
  path,
  range,
  signs,
  solids,
} from '../wireframe.js';

export { hourglass };

const { PI, sin, cos, abs, floor, min, max, sqrt } = Math;

export const pendulum = () => {
  const long = 1.5;
  const top = 0.8;
  const at = (angle, r) => [r * sin(angle), top - r * cos(angle), 0];
  const wide = 0.5;
  const still = [
    line([-0.3, top, 0], [0.3, top, 0], 2),
    ...curve(16, -wide, wide, (angle) => at(angle, long + 0.28), 0.5),
    ...[-1, -0.5, 0, 0.5, 1].map((s) => line(at(s * wide, long + 0.24), at(s * wide, long + 0.32), 0.8)),
  ];
  return {
    pose: 'face',
    lines: (time) => {
      const angle = wide * cos(time * PI); // a second each way
      const [x, y] = at(angle, long);
      return [
        ...still,
        line(at(angle, 0), at(angle, long - 0.15), 1.2),
        ...circle(16, 0.15, (a, b) => [x + a, y + b, 0], 1.6),
      ];
    },
  };
};

export const stopwatch = () => {
  const y = -0.1;
  const ray = (angle, from, to, weight) =>
    line(...[from, to].map((r) => [r * sin(angle), y + r * cos(angle), 0]), weight);
  const still = [
    ...circle(44, 0.8, (a, b) => [a, y + b, 0], 1.5),
    ...range(12).map((i) => ray((i / 6) * PI, i % 3 ? 0.68 : 0.6, 0.74, i % 3 ? 0.8 : 1.5)),
    ...loop(
      [
        [-0.1, 0.8, 0],
        [0.1, 0.8, 0],
        [0.1, 0.95, 0],
        [-0.1, 0.95, 0],
      ],
      1.3,
    ),
    line([0, 0.7, 0], [0, 0.8, 0], 1.6),
    ray(PI / 4, 0.8, 0.93, 2.4),
  ];
  return {
    pose: 'face',
    lines: () => {
      const angle = (new Date().getSeconds() / 30) * PI;
      return [...still, ray(angle, -0.14, 0.66, 1.6), ...circle(8, 0.04, (a, b) => [a, y + b, 0], 1.4)];
    },
  };
};

export const sunrise = () => {
  const ground = -0.35;
  const at = (angle) => [-0.72 * cos(angle), ground + 0.85 * sin(angle)];
  const still = [
    line([-1, ground, 0], [1, ground, 0], 1.5),
    ...range(5).map((i) =>
      line([-0.7 + i * 0.1, ground - 0.12 * (i + 1), 0], [0.7 - i * 0.1, ground - 0.12 * (i + 1), 0], 0.5),
    ),
  ];
  return {
    pose: 'face',
    lines: (time) => {
      const angle = (time * 1.1 + 0.4) % (2 * PI);
      const [x, y] = at(angle);
      // What is under the horizon stays hidden.
      const up = ([, b]) => max(b, ground);
      const over = (lines) =>
        lines.map(([a, b, weight]) =>
          max(a[1], b[1]) <= ground
            ? line(middle([a, b]), middle([a, b]), 0)
            : line(a.with(1, up(a)), b.with(1, up(b)), weight),
        );
      const rays = range(12)
        .map((i) => (i / 6) * PI + time * 0.3)
        .map((t) => line(...[0.25, 0.34].map((r) => [x + r * cos(t), y + r * sin(t), 0]), 1.2));
      return [
        ...still,
        ...curve(24, 0, PI, (t) => [...at(t), 0], 0.35),
        ...over([...circle(24, 0.19, (a, b) => [x + a, y + b, 0], 1.6), ...rays]),
      ];
    },
  };
};

export const week = () => ({
  pose: 'face',
  tilt: 0.45,
  lines: () => {
    const today = (new Date().getDay() + 6) % 7; // from Monday
    return range(7).flatMap((i) => {
      const height = i === today ? 0.85 : 0.22;
      return cuboid([(i - 3) * 0.27, height / 2 - 0.3, 0], [0.21, height, 0.5], i === today ? 1.7 : 0.9);
    });
  },
});

export const moon = () => {
  const r = 0.82;
  // Starts from tonight's phase, counting from a new moon in January 2000.
  const tonight = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530589) % 1) * 2 * PI;
  const rim = circle(44, r, (a, b) => [a, b, 0], 1.2);
  return {
    pose: 'face',
    lines: (time) => {
      const phase = (tonight + max(0, time - 1.5) * 0.9) % (2 * PI);
      const growing = phase < PI;
      const edge = (width) => (growing ? 1 : -1) * cos(phase) * width;
      const light = range(17).map((i) => {
        const y = ((i - 8) / 8.6) * r;
        const width = sqrt(r * r - y * y);
        return line([edge(width), y, 0], [growing ? width : -width, y, 0], 0.7);
      });
      return [...rim, ...curve(20, -PI / 2, PI / 2, (t) => [edge(r * cos(t)), r * sin(t), 0], 1.2), ...light];
    },
  };
};

export const orbit = () => {
  const r = 0.92;
  const still = [
    ...circle(48, r, (x, z) => [x, 0, z], 0.8),
    ...ball(solids[0], 0.24, [0, 0, 0], 1.2),
    ...range(12)
      .map((i) => (i / 6) * PI)
      .map((t) => line(...[0.88, 0.96].map((s) => [s * cos(t), 0, s * sin(t)]), 0.8)),
  ];
  return {
    pose: 'table',
    tilt: 0.55,
    speed: 0.1,
    lines: (time) => [...still, ...ball(solids[2], 0.09, [r * cos(time), 0, -r * sin(time)], 1.4)],
  };
};

export const person = () => {
  // A child, an adult and someone with a stick, over and over.
  const ages = [
    [0, 0.5],
    [0.3, 1],
    [0.72, 1],
    [0.85, 0.92],
    [1, 0.9],
  ];
  const heightAt = (age) => {
    const i = max(
      1,
      ages.findIndex(([until]) => age <= until),
    );
    const [[from, a], [to, b]] = [ages[i - 1], ages[i]];
    return a + ((b - a) * (age - from)) / (to - from);
  };
  const ground = -0.85;
  return {
    pose: 'face',
    lines: (time) => {
      const age = (time % 11) / 11;
      const tall = heightAt(age);
      const old = max(0, min(1, (age - 0.74) / 0.1));
      const stride = time * (5.5 - 2 * old);
      const size = (v) => v * tall;
      const hip = [0, ground + size(0.78), 0];
      const neck = [size(0.05 + 0.2 * old), ground + size(1.36 - 0.05 * old), 0];
      const head = 0.13 + size(0.03);
      const limb = ([x, y], swing, bend, long) => {
        const joint = [x + size(long) * sin(swing), y - size(long) * cos(swing), 0];
        return [
          [x, y, 0],
          joint,
          [joint[0] + size(long) * sin(swing + bend), joint[1] - size(long) * cos(swing + bend), 0],
        ];
      };
      const leg = (side) => limb(hip, 0.5 * sin(stride + side), -0.45 * max(0, cos(stride + side)), 0.39);
      const arm = (side) => limb(neck, -0.5 * sin(stride + side), 0.4, 0.28);
      const hand = limb(neck, 0.35, 0.5, 0.28)[2];
      const stick =
        old > 0.05 ? line(hand, [hand[0] + 0.1 + 0.05 * sin(stride), ground, 0], 1.4 * old) : line(hand, hand, 0);
      const marks = range(9).map((i) => ((((i * 0.25 - time * 0.45) % 2.25) + 2.25) % 2.25) - 1.1);
      return [
        ...circle(16, head, (a, b) => [neck[0] + size(0.03) + a, neck[1] + head * 1.15 + b, 0], 1.6),
        line(hip, neck, 1.6),
        ...[0, PI].flatMap((side) => [...path(leg(side), 1.6), ...path(arm(side), 1.4)]),
        stick,
        line([-1, ground, 0], [1, ground, 0], 0.8),
        ...marks.map((x) =>
          line([max(-1, min(1, x)), ground, 0], [max(-1, min(1, x - 0.05)), ground - 0.07, 0], abs(x) < 1 ? 0.8 : 0),
        ),
      ];
    },
  };
};

export const globe = () => {
  const r = 0.85;
  const parallels = [-0.7, 0, 0.7].flatMap((t) => circle(18, r * cos(t), (x, z) => [x, r * sin(t), z], t ? 0.8 : 1.3));
  const meridians = [0, 1, 2]
    .map((i) => (i / 3) * PI)
    .flatMap((t) => circle(18, r, (a, y) => [a * cos(t), y, a * sin(t)]));
  const lines = [...parallels, ...meridians, ...signs.map((s) => line([0, s * r, 0], [0, s * 1.04, 0], 1.6))];
  return { pose: 'table', tilt: 0.41, speed: 0.6, lines: () => lines };
};

export const galaxy = () => {
  const stars = range(108).map((i) => {
    const arm = i % 4;
    const out = (floor(i / 4) + 1) / 27;
    const loose = (seed) => (((i * seed) % 1) - 0.5) * 0.13;
    return {
      r: 0.05 + 0.92 * out,
      angle: (arm * PI) / 2 + 3.6 * sqrt(out) + loose(0.618),
      up: loose(0.377) * (1.2 - out),
      weight: arm % 2 ? 1 : 1.8,
    };
  });
  return {
    pose: 'table',
    tilt: 0.85,
    speed: 0.1,
    lines: (time) =>
      stars.map(({ r, angle, up, weight }) => {
        const [a, b] = [angle - time * 0.35, angle - time * 0.35 + 0.04 / r ** 0.6];
        return line([r * cos(a), up, r * sin(a)], [r * cos(b), up, r * sin(b)], weight);
      }),
  };
};
