// Every press switches the same lamps no matter when, and pressing twice does nothing. So a solution is only a set of
// lamps to press, and finding it is a system of equations with one yes or no per lamp.
const range = (n) => Array.from({ length: n }, (_, i) => i);

export const switched = (n, i) =>
  [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
    .map(([a, b]) => [(i % n) + a, Math.floor(i / n) + b])
    .filter(([x, y]) => x >= 0 && x < n && y >= 0 && y < n)
    .map(([x, y]) => y * n + x);

const count = (bits) => bits.toString(2).replaceAll('0', '').length;

// The fewest lamps to press to put out all that are on, or null if there is no way.
export const solve = (n, on) => {
  const lamps = range(n * n);
  const answer = 1n << BigInt(n * n); // one more bit than there are lamps
  // An equation for each lamp: which presses switch it, and whether it has to be switched.
  const rows = lamps.map((i) => switched(n, i).reduce((bits, k) => bits | (1n << BigInt(k)), on[i] ? answer : 0n));
  const pivots = [];
  for (const lamp of lamps) {
    const bit = 1n << BigInt(lamp);
    const found = rows.findIndex((row, i) => i >= pivots.length && row & bit);
    if (found < 0) continue;
    const at = pivots.length;
    [rows[at], rows[found]] = [rows[found], rows[at]];
    rows.forEach((row, i) => {
      if (i !== at && row & bit) rows[i] = row ^ rows[at];
    });
    pivots.push(lamp);
  }
  if (rows.slice(pivots.length).some((row) => row & answer)) return null;

  // Presses that don't have an equation of their own are free, and each way to choose them gives another solution.
  const free = lamps.filter((lamp) => !pivots.includes(lamp));
  const first = pivots.reduce((bits, lamp, i) => (rows[i] & answer ? bits | (1n << BigInt(lamp)) : bits), 0n);
  const changes = free.map((lamp) =>
    pivots.reduce(
      (bits, pivot, i) => ((rows[i] >> BigInt(lamp)) & 1n ? bits | (1n << BigInt(pivot)) : bits),
      1n << BigInt(lamp),
    ),
  );
  const all = changes.reduce((some, change) => [...some, ...some.map((one) => one ^ change)], [first]);
  const best = all.reduce((a, b) => (count(b) < count(a) ? b : a));
  return lamps.filter((lamp) => (best >> BigInt(lamp)) & 1n);
};
