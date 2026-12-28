// The next rocket launch in the world, from Launch Library (https://thespacedevs.com), which lets everyone ask 15 times an
// hour. The answer is kept for a while, so that opening the page again doesn't count.
import { CHANGE, digit, HIGH, NEXT, WIDE } from './digits.js';
import { frame } from '../wireframe.js';
import { rocket } from './rocket.js';

const { floor, min, max } = Math;
const SOURCE = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=4&mode=normal&hide_recent_previous=true';
const [SECOND, MINUTE] = [1000, 60000];
const AFTER = 5 * MINUTE; // how long a launch stays on the page once it is gone
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// ---- The launches

let launches = [];
const next = () => launches.find(({ when }) => when + AFTER > Date.now());

const ask = async () => {
  const answer = await fetch(SOURCE, { signal: AbortSignal.timeout(15000) });
  if (!answer.ok) throw new Error(answer.status);
  const { results } = await answer.json();
  return results
    .filter(({ net_precision: exact }) => ['SEC', 'MIN', 'HR'].includes(exact?.abbrev)) // others only have a day or a month
    .map(({ name, net, net_precision: exact, status, pad }) => {
      const [vehicle, mission] = name.split(' | ');
      return {
        vehicle,
        mission,
        when: Date.parse(net),
        where: pad?.location?.name,
        sure: status?.abbrev === 'Go' && exact.abbrev !== 'HR',
      };
    });
};

const kept = () => {
  try {
    return JSON.parse(localStorage.getItem('launches'));
  } catch {
    return null;
  }
};

const refresh = async () => {
  const last = kept();
  launches = last?.launches ?? launches;
  const until = next() ? next().when - Date.now() : 0;
  // Launches are often put off at the last moment, so that is when it looks most.
  const age = until < 1.5 * MINUTE ? 0.8 * MINUTE : until < 15 * MINUTE ? 5 * MINUTE : 20 * MINUTE;
  if (!last || Date.now() - last.asked > age || !next()) {
    try {
      launches = await ask();
      localStorage.setItem('launches', JSON.stringify({ asked: Date.now(), launches }));
    } catch {} // what we have may still be good, and there is another try in a minute
  }
  describe();
};

const [title, details, place] = document.querySelector('.about').children;
const describe = () => {
  const launch = next();
  const say = (element, text) => element.textContent !== text && (element.textContent = text);
  say(title, launch ? launch.vehicle : 'The list of launches can’t be reached right now');
  say(
    details,
    launch ? [launch.mission, launch.where].filter(Boolean).join(', from ') : 'This page tries again every minute.',
  );
  const time =
    launch &&
    new Date(launch.when).toLocaleString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
  const gone = launch && launch.when < Date.now();
  say(place, launch ? (gone ? 'Lifted off just now' : `${time}${launch.sure ? '' : ', not confirmed yet'}`) : '');
};

// ---- The picture

const canvas = document.querySelector('canvas');
const pad = document.querySelector('button');
const groups = [...document.querySelectorAll('.digits p')].map((group) => ({
  group,
  box: group.querySelector('i'),
  digits: [digit(0.34), digit(0.34)],
}));

const BLANK = 10; // a digit that is only a line in the middle
const numbers = () => {
  const launch = next();
  if (!launch) return groups.map(() => [BLANK, BLANK]);
  const seconds = floor(Math.abs(launch.when - Date.now()) / SECOND);
  const parts = [min(99, floor(seconds / 86400)), floor(seconds / 3600) % 24, floor(seconds / 60) % 60, seconds % 60];
  return parts.map((part) => [floor(part / 10), part % 10]);
};

// A test takes off, turns around out of sight and lands again. A real launch only takes off.
const TEST = 9;
let test = -Infinity;
const flight = () => {
  if (reduced.matches) return { height: 0, fire: 0 };
  const climb = (t) => (t < 1 ? 0 : 0.35 * (t - 1) ** 2);
  const launch = next();
  const since = launch ? (Date.now() - launch.when) / SECOND : -Infinity;
  if (since > -2) return { height: climb(since + 1), fire: 1 };
  const t = performance.now() / SECOND - test;
  return t < TEST ? { height: climb(min(t, TEST - t)), fire: 1 } : { height: 0, fire: 0 };
};

const scene = () => {
  let last = {};
  return {
    pose: 'face',
    sway: 0,
    exact: true,
    lines: () => {
      const scale = min(canvas.clientWidth, canvas.clientHeight) * 0.36;
      const now = performance.now() / SECOND;
      const spot = (element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return {
          x: (left + width / 2 - canvas.clientWidth / 2) / scale,
          y: (canvas.clientHeight / 2 - top - height / 2) / scale,
          size: height / scale,
        };
      };
      const values = numbers();
      groups[0].group.hidden = values[0].every((value) => value === 0);
      const { height, fire } = flight();

      // While nothing flies, the same lines as before mean that there is nothing to draw.
      const base = spot(pad);
      const key = [
        ...values.flat(),
        base.x,
        base.y,
        base.size,
        ...groups.map(({ box }) => box.getBoundingClientRect().left),
      ].join();
      if (key !== last.key || fire) last = { key, since: now };
      if (last.lines) return last.lines;

      const up = base.size / 2.1;
      const put = ([x, y, z]) => [base.x + x * up, base.y + (y + 0.12 * z + height) * up, z * up * 0.2];
      const lines = rocket(now, fire).map(([a, b, weight]) => [put(a), put(b), weight * up * 1.1]);
      groups.forEach(({ box, digits, group }, i) => {
        const { x, y, size } = spot(box);
        const unit = size / (2 * HIGH + 0.05);
        digits.forEach((one, k) => {
          const drawn = one(values[i][k], k * NEXT - (NEXT + WIDE) / 2, 0, now, reduced.matches);
          if (!group.hidden)
            lines.push(
              ...drawn.map(([a, b, w]) => [
                ...[a, b].map(([p, q, r]) => [x + p * unit, y + q * unit, r * unit]),
                w * unit,
              ]),
            );
        });
      });
      if (now - last.since > CHANGE + 0.05) last.lines = lines;
      return lines;
    },
  };
};

const { redraw } = frame({}, { only: scene, count: 8 * 7 * 7 + 120 });
pad.addEventListener('click', () => {
  if (performance.now() / SECOND - test > TEST) test = performance.now() / SECOND;
});

const tick = () => {
  if (launches.length) describe();
  redraw();
  setTimeout(tick, SECOND - (Date.now() % SECOND) + 5);
};
tick();
refresh();
setInterval(refresh, MINUTE);
