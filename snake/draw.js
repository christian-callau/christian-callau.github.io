// The looks of the snake and what it eats, in black and white. One square of the board is one unit.
const { PI, min, max, hypot, atan2, exp, sin, cos, sqrt } = Math;
const mix = ([a, b], [c, d], share) => [a + (c - a) * share, b + (d - b) * share];

// ---- The snake

// The middle line of its body, from the head to the tip of the tail, with rounded corners. Each point also has how far
// it is from the head.
const spine = (snake, left, share) => {
  const centre = ([x, y]) => [x + 0.5, y + 0.5];
  const points = snake.map(centre);
  // Between two steps, the head is on its way to its new place and the tail still leaves its old one.
  if (snake.length > 1) points[0] = mix(points[1], points[0], share);
  points.push(left ? mix(centre(left), centre(snake.at(-1)), share) : centre(snake.at(-1)));

  const line = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [from, corner, to] = [mix(points[i - 1], points[i], 0.5), points[i], mix(points[i], points[i + 1], 0.5)];
    const straight = (corner[0] - from[0]) * (to[1] - corner[1]) === (corner[1] - from[1]) * (to[0] - corner[0]);
    const pieces = straight ? 4 : 10;
    for (let k = 0; k <= pieces; k++)
      line.push(mix(mix(from, corner, k / pieces), mix(corner, to, k / pieces), k / pieces));
  }
  line.push(points.at(-1));

  let far = 0;
  return line.flatMap(([x, y], i) => {
    const step = i ? hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0;
    if (i && step < 1e-4) return [];
    far += step;
    return [{ x, y, far }];
  });
};

// A head seen from above, looking to the right. `mouth` opens it, from 0 to 1.
const drawHead = (context, { x, y, angle, mouth, tongue, eyes, color }) => {
  context.save();
  context.translate(x, y);
  context.rotate(angle);

  if (tongue > 0) {
    const tip = 0.5 + 0.55 * tongue;
    context.beginPath();
    context.moveTo(0.4, 0);
    context.lineTo(tip - 0.16, 0);
    context.lineTo(tip, -0.13);
    context.moveTo(tip - 0.16, 0);
    context.lineTo(tip, 0.13);
    context.lineWidth = 0.07;
    context.strokeStyle = color;
    context.stroke();
  }

  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-0.55, -0.29);
  context.bezierCurveTo(-0.3, -0.3, -0.25, -0.5, 0.02, -0.48);
  context.bezierCurveTo(0.3, -0.45, 0.56, -0.28, 0.58, -0.1 - 0.16 * mouth);
  context.lineTo(0.58 - 0.6 * mouth, 0);
  context.lineTo(0.58, 0.1 + 0.16 * mouth);
  context.bezierCurveTo(0.56, 0.28, 0.3, 0.45, 0.02, 0.48);
  context.bezierCurveTo(-0.25, 0.5, -0.3, 0.3, -0.55, 0.29);
  // A black edge, except at the neck, keeps it apart from a body it bites.
  context.strokeStyle = '#000';
  context.lineWidth = 0.14;
  context.stroke();
  context.fill();

  context.fillStyle = context.strokeStyle = '#000';
  context.lineWidth = 0.07;
  for (const side of [-1, 1]) {
    context.beginPath();
    if (eyes === 'open') context.ellipse(0.1, side * 0.26, 0.1, 0.085, 0, 0, 2 * PI);
    // Shut, when it hits a wall.
    else if (eyes === 'shut') {
      context.moveTo(0.02, side * 0.36);
      context.lineTo(0.16, side * 0.26);
      context.lineTo(0.02, side * 0.16);
    } else
      for (const way of [-1, 1]) {
        context.moveTo(0, side * 0.26 - way * 0.1);
        context.lineTo(0.2, side * 0.26 + way * 0.1);
      }
    if (eyes === 'open') context.fill();
    else context.stroke();
  }
  context.restore();
};

// `lumps` is how far from the head whatever it has swallowed is by now.
export const drawSnake = (context, { snake, left, share, lumps, mouth, tongue, eyes, color }) => {
  const line = spine(snake, left, share);
  const long = line.at(-1).far;
  const tail = min(7, long * 0.65);
  const width = (far) => {
    const body = 0.29 + 0.08 * min(1, far / 1.5);
    const lump = lumps.reduce((sum, at) => sum + 0.14 * exp(-(((far - at) / 0.6) ** 2)), 0);
    return min(0.48, body + lump) * min(1, (long - far) / tail) ** 0.8;
  };

  // Both sides of the body, which meet at the tip of the tail.
  const [one, other] = [[], []];
  line.forEach((point, i) => {
    const [a, b] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]];
    const step = hypot(b.x - a.x, b.y - a.y) || 1;
    const half = width(point.far);
    const [nx, ny] = [(-(b.y - a.y) / step) * half, ((b.x - a.x) / step) * half];
    one.push([point.x + nx, point.y + ny]);
    other.push([point.x - nx, point.y - ny]);
  });
  context.fillStyle = color;
  context.beginPath();
  for (const place of [...one, ...other.reverse()]) context.lineTo(...place);
  context.fill();

  // Diamonds on its back, which stay where they are on the body.
  context.fillStyle = '#000';
  let next = 1.35;
  for (let i = 1; i < line.length; i++) {
    for (; next <= line[i].far && next < long - 0.8; next += 0.85) {
      const [a, b] = [line[i - 1], line[i]];
      const [x, y] = mix([a.x, a.y], [b.x, b.y], (next - a.far) / (b.far - a.far));
      const size = width(next) / 0.37;
      context.save();
      context.translate(x, y);
      context.rotate(atan2(b.y - a.y, b.x - a.x));
      context.beginPath();
      for (const [dx, dy] of [
        [-0.25, 0],
        [0, -0.14],
        [0.25, 0],
        [0, 0.14],
      ])
        context.lineTo(dx * sqrt(size), dy * size);
      context.fill();
      context.restore();
    }
  }

  // A round neck, so that the head never comes loose in a turn.
  const back = line.find(({ far }) => far > 0.3) ?? line.at(-1);
  context.fillStyle = color;
  context.beginPath();
  context.arc(back.x, back.y, 0.3, 0, 2 * PI);
  context.fill();
  const angle = atan2(line[0].y - back.y, line[0].x - back.x);
  drawHead(context, { x: line[0].x, y: line[0].y, angle, mouth, tongue, eyes, color });
};

// ---- What it eats, in the square [x, y]

export const drawApple = (context, [x, y], size = 1) => {
  context.save();
  context.translate(x + 0.5, y + 0.54);
  context.scale(size, size);
  context.fillStyle = context.strokeStyle = '#fff';
  context.beginPath();
  context.moveTo(0, -0.2);
  context.bezierCurveTo(0.16, -0.34, 0.42, -0.27, 0.42, 0.02);
  context.bezierCurveTo(0.42, 0.28, 0.22, 0.44, 0.1, 0.41);
  context.quadraticCurveTo(0, 0.37, -0.1, 0.41);
  context.bezierCurveTo(-0.22, 0.44, -0.42, 0.28, -0.42, 0.02);
  context.bezierCurveTo(-0.42, -0.27, -0.16, -0.34, 0, -0.2);
  context.fill();
  // The stem, and a leaf.
  context.lineWidth = 0.08;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(0, -0.2);
  context.quadraticCurveTo(0, -0.34, 0.05, -0.44);
  context.stroke();
  context.beginPath();
  context.moveTo(0.07, -0.33);
  context.quadraticCurveTo(0.14, -0.54, 0.36, -0.5);
  context.quadraticCurveTo(0.3, -0.31, 0.07, -0.33);
  context.fill();
  // Where the light falls on it.
  context.strokeStyle = '#000';
  context.lineWidth = 0.07;
  context.beginPath();
  context.arc(-0.05, 0.06, 0.24, PI * 1.05, PI * 1.4);
  context.stroke();
  context.restore();
};

export const drawMouse = (context, from, at, share, time) => {
  const [x, y] = mix(from, at, share);
  const running = from[0] !== at[0] || from[1] !== at[1];
  context.save();
  context.translate(x + 0.5, y + 0.5);
  if (running) context.rotate(atan2(at[1] - from[1], at[0] - from[0]));
  context.fillStyle = context.strokeStyle = '#fff';
  context.lineWidth = 0.07;
  context.lineCap = 'round';
  // Its tail wags.
  const wag = 0.16 * sin(time * 12);
  context.beginPath();
  context.moveTo(-0.32, 0);
  context.bezierCurveTo(-0.5, wag, -0.62, -wag, -0.8, wag);
  context.stroke();
  context.beginPath();
  context.moveTo(0.5, 0);
  context.bezierCurveTo(0.3, -0.2, 0.05, -0.27, -0.12, -0.25);
  context.bezierCurveTo(-0.45, -0.22, -0.45, 0.22, -0.12, 0.25);
  context.bezierCurveTo(0.05, 0.27, 0.3, 0.2, 0.5, 0);
  context.fill();
  for (const side of [-1, 1]) {
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(0.08, side * 0.24, 0.13, 0, 2 * PI);
    context.fill();
    context.fillStyle = '#000';
    context.beginPath();
    context.arc(0.08, side * 0.24, 0.06, 0, 2 * PI);
    context.arc(0.3, side * 0.08, 0.035, 0, 2 * PI);
    context.fill();
  }
  context.restore();
};
