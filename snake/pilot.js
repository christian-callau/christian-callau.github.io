// Plays by itself, and always fills the whole board. It keeps a route in mind that starts at the head, goes through every
// free place exactly once and ends at the tail. As long as there is one, the snake can follow it without ever getting
// stuck, no matter how much it grows on the way. What makes it quick is bending the route, in ways that keep it whole, so
// that the next thing to eat comes as soon as possible.
import { GROWTH, SIZE } from './rules.js';

const { random, floor, abs } = Math;
const PLACES = SIZE ** 2; // each has a number, from the top left
const TRIES = 6; // to find a better route, before every step
const PATIENCE = 0.9; // what food is still worth when it comes one step later
const range = (n) => Array.from({ length: n }, (_, i) => i);
const number = ([x, y]) => y * SIZE + x;
const near = range(PLACES).map((i) =>
  [i % SIZE > 0 && i - 1, i % SIZE < SIZE - 1 && i + 1, i >= SIZE && i - SIZE, i < PLACES - SIZE && i + SIZE].filter(
    (place) => place !== false,
  ),
);
const touch = (a, b) => abs(a - b) === SIZE || (abs(a - b) === 1 && floor(a / SIZE) === floor(b / SIZE));
const shuffled = (list) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const k = floor(random() * (i + 1));
    [all[i], all[k]] = [all[k], all[i]];
  }
  return all;
};

// ---- Finding a first route

// Gives every place as many neighbours as it needs: two for the free ones, and one for the head and the tail. That is a
// flow from the dark squares of a chessboard to the light ones, and it leaves one line from head to tail, and maybe some
// loops. Null if there is no way.
const connect = (head, tail, free) => {
  const needs = new Map([[head, 1], ...free.map((place) => [place, 2]), [tail, 1]]);
  const isDark = (i) => ((i % SIZE) + floor(i / SIZE)) % 2 === 0;
  const links = new Map([...needs.keys()].map((place) => [place, new Set()]));
  const options = new Map([...needs.keys()].map((place) => [place, shuffled(near[place].filter((n) => needs.has(n)))]));
  for (const dark of shuffled([...needs.keys()].filter(isDark))) {
    while (links.get(dark).size < needs.get(dark)) {
      // The shortest chain of links to swap that ends in a light place with room for one more.
      const from = new Map([[dark, null]]);
      let end;
      for (const place of from.keys()) {
        for (const next of options.get(place)) {
          if (from.has(next) || links.get(place).has(next) === isDark(place)) continue;
          from.set(next, place);
          if (!isDark(next) && links.get(next).size < needs.get(next)) end = next;
          if (end !== undefined) break;
        }
        if (end !== undefined) break;
      }
      if (end === undefined) return null;
      for (let place = end; from.get(place) !== null; place = from.get(place)) {
        const other = from.get(place);
        if (isDark(other)) {
          links.get(other).add(place);
          links.get(place).add(other);
        } else {
          links.get(other).delete(place);
          links.get(place).delete(other);
        }
      }
    }
  }
  return [...links.values()].every((some, i) => some.size === [...needs.values()][i]) ? links : null;
};

// Joins the loops to the line, by swapping two links that lie side by side.
const join = (head, tail, links) => {
  for (;;) {
    const part = new Map();
    let parts = 0;
    for (const start of links.keys()) {
      if (part.has(start)) continue;
      const reached = [start];
      part.set(start, parts);
      for (const place of reached)
        for (const next of links.get(place))
          if (!part.has(next)) {
            part.set(next, parts);
            reached.push(next);
          }
      parts++;
    }
    if (parts === 1) break;
    const swap = () => {
      for (const a of shuffled(links.keys()))
        for (const b of links.get(a))
          for (const c of near[a]) {
            if (!links.has(c) || part.get(c) === part.get(a)) continue;
            for (const d of links.get(c)) if (touch(b, d)) return [a, b, c, d];
          }
      return null;
    };
    const found = swap();
    if (!found) return null;
    const [a, b, c, d] = found;
    links.get(a).delete(b);
    links.get(b).delete(a);
    links.get(c).delete(d);
    links.get(d).delete(c);
    links.get(a).add(c);
    links.get(c).add(a);
    links.get(b).add(d);
    links.get(d).add(b);
  }
  const route = [head];
  for (let last = -1, place = head; place !== tail;) {
    const next = [...links.get(place)].find((one) => one !== last);
    route.push(next);
    [last, place] = [place, next];
  }
  return route.length === links.size ? route : null;
};

// ---- Bending a route

// Where each place is on the route, or -1.
const placesOf = (route) => {
  const at = new Int16Array(PLACES).fill(-1);
  route.forEach((place, i) => (at[place] = i));
  return at;
};

// Puts a loop of places back into the route, somewhere after the food. Null if it doesn't touch the route there.
const insert = (route, at, loop, food) => {
  const size = loop.length;
  for (let k = 0; k < (size === 2 ? 1 : size); k++) {
    const [one, two] = [loop[k], loop[(k + 1) % size]];
    for (const place of near[one]) {
      const i = at[place];
      if (i < food) continue;
      // The loop, opened between those two.
      const opened = () => range(size).map((n) => loop[(k - n + size) % size]);
      if (i + 1 < route.length && touch(route[i + 1], two)) return [i + 1, opened()];
      if (i > food && touch(route[i - 1], two)) return [i, opened().reverse()];
    }
  }
  return null;
};

// Makes the way to `target` shorter for as long as it can.
const shorten = (route, target) => {
  for (;;) {
    const at = placesOf(route);
    const food = at[target];
    const ideas = [];
    for (let i = 0; i < food; i++) {
      for (const place of near[route[i]]) {
        const k = at[place];
        if (k < i + 2) continue;
        // Skip a stretch whose ends touch, and visit it later.
        if (k > i + 2 && k <= food && touch(route[i + 1], route[k - 1])) ideas.push([k - i - 1, 'skip', i, k]);
        // Or go through a stretch the other way around.
        if (k >= food && i + 1 <= food && k + 1 < route.length && touch(route[i + 1], route[k + 1])) {
          const gain = food - (i + 1 + k - food);
          if (gain > 0) ideas.push([gain, 'turn', i, k]);
        }
      }
    }
    ideas.sort((a, b) => b[0] - a[0]);
    let better;
    for (const [, kind, i, k] of ideas) {
      if (kind === 'turn')
        better = [...route.slice(0, i + 1), ...route.slice(i + 1, k + 1).reverse(), ...route.slice(k + 1)];
      else {
        const spot = insert(route, at, route.slice(i + 1, k), food);
        if (spot) better = [...route.slice(0, i + 1), ...route.slice(k, spot[0]), ...spot[1], ...route.slice(spot[0])];
      }
      if (better) break;
    }
    if (!better) return route;
    route = better;
  }
};

// ---- Other ways

// The way with the fewest steps from one place to each of the others, through those that are `open`. Among equals it
// takes any. Gives the places it can reach, the furthest last, and the way to one of them.
const walk = (from, open) => {
  const before = new Map([[from, null]]);
  for (const place of before.keys())
    for (const next of shuffled(near[place])) if (!before.has(next) && open.has(next)) before.set(next, place);
  const wayTo = (place) => {
    const way = [];
    for (; place !== null; place = before.get(place)) way.unshift(place);
    return way;
  };
  return { reached: [...before.keys()], wayTo };
};

// Makes a way longer, with detours through places it doesn't visit yet.
const stretch = (way, open) => {
  const unused = new Set(open);
  for (const place of way) unused.delete(place);
  const long = [...way];
  for (let i = 0; i + 1 < long.length;) {
    const [a, b] = [long[i], long[i + 1]];
    const c = near[a].find((one) => unused.has(one) && near[b].some((two) => unused.has(two) && touch(one, two)));
    if (c === undefined) i++;
    else {
      const d = near[b].find((two) => unused.has(two) && touch(c, two));
      long.splice(i + 1, 0, c, d);
      unused.delete(c);
      unused.delete(d);
    }
  }
  return long;
};

// Works the free places that a route misses into it. One of them can take the place of another on the route, so the gaps
// wander around until two of them meet, and those fit in together.
const mend = (route, free) => {
  let better = stretch(route, free);
  let at = placesOf(better);
  let gaps = free.filter((place) => at[place] < 0);
  for (let i = 0; i < 400 && gaps.length; i++) {
    const gap = gaps[floor(random() * gaps.length)];
    const [spot] = shuffled(near[gap].filter((place) => at[place] >= 0))
      .map((place) => at[place] + 1)
      .filter((k) => k + 1 < better.length && touch(better[k + 1], gap));
    if (spot === undefined) continue;
    const out = better[spot];
    better[spot] = gap;
    [at[gap], at[out]] = [spot, -1];
    gaps = gaps.map((place) => (place === gap ? out : place));
    if (!near[out].some((place) => gaps.includes(place))) continue;
    better = stretch(better, free);
    at = placesOf(better);
    gaps = gaps.filter((place) => at[place] < 0);
  }
  return better;
};

// ---- Playing

// Gives the way to go before each step of a game, which it can also take over halfway.
export const pilot = (game) => {
  let route = [];

  const whole = (head, tail, free, tries) => {
    for (; tries; tries--) {
      const links = connect(head, tail, free);
      const found = links && join(head, tail, links);
      if (found || !links) return found;
    }
    return null;
  };

  // Tries to have what it eats sooner, and the big bites first.
  const improve = (head, tail, free) => {
    const food = new Map(game.apples.map((apple) => [number(apple), GROWTH.apple]));
    if (game.mouse) food.set(number(game.mouse.at), GROWTH.mouse);
    const worth = (one) => one.reduce((sum, place, i) => sum + (food.get(place) ?? 0) * PATIENCE ** i, 0);
    let most = worth(route);
    const consider = (one) => {
      const value = worth(one);
      if (value > most) [route, most] = [one, value];
    };
    for (const place of food.keys()) consider(shorten(route, place));
    // Or straight to it, if there is a whole route from there.
    const open = new Set(free);
    for (let i = 0; i < TRIES; i++) {
      const place = [...food.keys()][floor(random() * food.size)];
      const { reached, wayTo } = walk(head, open);
      if (!reached.includes(place)) continue;
      const way = wayTo(place);
      if (way.length > route.indexOf(place)) continue;
      const rest = whole(
        place,
        tail,
        [...open].filter((one) => !way.includes(one)),
        1,
      );
      if (rest) consider([...way, ...rest.slice(1)]);
    }
  };

  // For when there is no route at all, because someone else has tangled the snake up. Any way to its tail will do, since
  // that makes room as it goes. If it can't get there, it takes the longest walk it finds, until a wall has moved away.
  const escape = (head, tail, free) => {
    const { reached, wayTo } = walk(head, new Set([...free, tail]));
    if (reached.includes(tail)) return wayTo(tail);
    const walks = shuffled(reached)
      .slice(0, 10)
      .map((place) => mend(wayTo(place), reached.slice(1)));
    return [route, ...walks].reduce((a, b) => (b.length > a.length ? b : a));
  };

  return () => {
    const body = game.snake.map(number);
    const [head, tail] = [body[0], body.at(-1)];
    const free = range(PLACES).filter((place) => !body.includes(place));
    // The route goes on from here, and the tail has made room at its end.
    route = route.includes(head) ? route.slice(route.indexOf(head)) : [head];
    if (route.at(-1) !== tail) route = touch(route.at(-1), tail) ? [...route, tail] : escape(head, tail, free);
    const isWhole = () => route.length === free.length + 2;
    if (!isWhole()) route = whole(head, tail, free, 20) ?? mend(route, free);
    if (isWhole()) improve(head, tail, free);
    const next = route[1] ?? near[head][0];
    return [(next % SIZE) - (head % SIZE), floor(next / SIZE) - floor(head / SIZE)];
  };
};
