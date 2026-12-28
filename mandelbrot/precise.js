// Numbers with 160 binary places, as whole numbers. Zooming in needs many more digits than normal ones have. A complex
// number is a pair of them.
const BITS = 160n;
const ONE = 2 ** 160;

export const exact = (value) => {
  if (!value) return 0n;
  // All the digits it has, moved to where they belong.
  const up = 52 - Math.floor(Math.log2(Math.abs(value)));
  const digits = BigInt(Math.round(value * 2 ** up));
  const by = BITS - BigInt(up);
  return by < 0n ? digits >> -by : digits << by;
};
export const normal = (value) => Number(value) / ONE;
export const read = (text) => {
  const [whole, decimals] = text.replace('-', '').split('.');
  const value = (BigInt(whole + decimals) << BITS) / 10n ** BigInt(decimals.length);
  return text.startsWith('-') ? -value : value;
};

// z² + c, the one step it all comes from.
export const step = ([x, y], [a, b]) => [((x * x - y * y) >> BITS) + a, ((x * y) >> (BITS - 1n)) + b];
