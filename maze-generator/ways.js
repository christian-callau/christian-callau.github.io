// Four ways to make a maze in which there is exactly one way between any two rooms. Each one changes the `maze` a bit at a
// time, and stops after every change to be drawn. Rooms are numbered row by row.
const { random, floor } = Math;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const pick = (list) => list[floor(random() * list.length)];

export const rooms = (n, i) =>
  [i % n > 0 && i - 1, i % n < n - 1 && i + 1, i >= n && i - n, i < n * (n - 1) && i + n].filter(
    (room) => room !== false,
  );

// `walls` has the walls that are closed, `seen` the rooms that are part of the maze, `trail` those to
// highlight, and `head` is where it is working.
export const empty = (n) => ({ n, walls: new Set(), seen: new Set(), trail: new Set(), head: null });
// A wall is a number too: twice its first room, and one more if the other room is below and not to the right.
const name = (a, b) => 2 * Math.min(a, b) + (Math.abs(a - b) === 1 ? 0 : 1);
export const between = (maze, wall) => [wall >> 1, (wall >> 1) + (wall % 2 ? maze.n : 1)];
export const isOpen = (maze, a, b) => !maze.walls.has(name(a, b));

const close = (maze) => {
  for (const a of range(maze.n ** 2)) for (const b of rooms(maze.n, a)) maze.walls.add(name(a, b));
};
const open = (maze, a, b) => {
  maze.walls.delete(name(a, b));
  maze.seen.add(a).add(b);
};

export const ways = {
  // Goes on into any new room next to it, and back along its trail when there is none.
  *depth(maze) {
    close(maze);
    const trail = [0];
    maze.seen.add(0);
    while (trail.length) {
      const room = trail.at(-1);
      const next = pick(rooms(maze.n, room).filter((other) => !maze.seen.has(other)));
      if (next === undefined) maze.trail.delete(trail.pop());
      else {
        open(maze, room, next);
        maze.trail.add(room);
        trail.push(next);
      }
      maze.head = trail.at(-1) ?? null;
      yield;
    }
  },

  // Grows from one room, each time through any of the walls around it.
  *prim(maze) {
    close(maze);
    const first = floor(random() * maze.n ** 2);
    maze.seen.add(first);
    const edge = rooms(maze.n, first).map((room) => [first, room]);
    while (edge.length) {
      const i = floor(random() * edge.length);
      const [from, to] = edge[i];
      edge[i] = edge.at(-1);
      edge.pop();
      maze.trail.delete(to);
      if (maze.seen.has(to)) continue;
      open(maze, from, to);
      for (const room of rooms(maze.n, to)) {
        if (maze.seen.has(room)) continue;
        edge.push([to, room]);
        maze.trail.add(room);
      }
      yield;
    }
  },

  // Takes the walls in any order, and opens each one that still separates two parts.
  *kruskal(maze) {
    close(maze);
    const part = range(maze.n ** 2);
    const partOf = (room) => {
      while (part[room] !== room) room = part[room] = part[part[room]];
      return room;
    };
    const walls = [...maze.walls].map((wall) => between(maze, wall));
    while (walls.length) {
      const i = floor(random() * walls.length);
      const [a, b] = walls[i];
      walls[i] = walls.at(-1);
      walls.pop();
      if (partOf(a) === partOf(b)) continue;
      part[partOf(a)] = partOf(b);
      open(maze, a, b);
      yield;
    }
  },

  // The other way around: starts with one big room, and splits it with walls that have a single gap.
  *division(maze) {
    for (const i of range(maze.n ** 2)) maze.seen.add(i);
    const areas = [[0, 0, maze.n, maze.n]];
    while (areas.length) {
      const [x, y, width, height] = areas.pop();
      if (width < 2 || height < 2) continue;
      const across = height > width || (height === width && random() < 0.5);
      const at = floor(random() * ((across ? height : width) - 1));
      const gap = floor(random() * (across ? width : height));
      for (const i of range(across ? width : height)) {
        if (i === gap) continue;
        const room = across ? (y + at) * maze.n + x + i : (y + i) * maze.n + x + at;
        maze.walls.add(name(room, room + (across ? maze.n : 1)));
        yield;
      }
      if (across) areas.push([x, y + at + 1, width, height - at - 1], [x, y, width, at + 1]);
      else areas.push([x + at + 1, y, width - at - 1, height], [x, y, at + 1, height]);
    }
  },
};

// The only way from one room to another.
export const solve = (maze, from, to) => {
  const before = new Map([[from, null]]);
  for (const room of before.keys()) {
    if (room === to) break;
    for (const next of rooms(maze.n, room)) if (!before.has(next) && isOpen(maze, room, next)) before.set(next, room);
  }
  const way = [];
  for (let room = to; room !== null; room = before.get(room)) way.unshift(room);
  return way;
};
