// Every field on the page is an amount in its own unit, and `data-size` is how much that unit is in metres or seconds.
// Typing in one field changes all the others.
import { frame } from './wireframe.js';

const SPACE = '\u202f'; // a narrow one, that never ends a line

// Accepts spaces between the thousands, a decimal comma and exponents, such as 4.5e9. NaN if it isn't an amount.
const read = (text) => {
  const plain = text.replace(/\s/g, '').replace(',', '.');
  const amount = plain === '' ? NaN : Number(plain);
  return amount >= 0 && amount < Infinity ? amount : NaN;
};

// Always written out in full: the whole part to its last digit, and otherwise the first nine digits that count.
const write = (amount) => {
  if (Number.isNaN(amount)) return '';
  if (amount === 0) return '0';
  const [mantissa, exponent] = (amount < 1e9 ? amount : Math.round(amount))
    .toExponential(amount < 1e9 ? 8 : 14)
    .split('e');
  const digits = mantissa.replace('.', '');
  const point = Number(exponent) + 1;
  const whole = point > 0 ? digits.slice(0, point).padEnd(point, '0') : '0';
  const decimals = (point > 0 ? digits.slice(point) : '0'.repeat(-point) + digits).replace(/0+$/, '');
  const spaced = whole.replace(/\B(?=(\d{3})+$)/g, SPACE);
  // With many zeros, spaces after the point too, to be able to count them.
  return decimals ? `${spaced}.${amount < 1e-3 ? decimals.replace(/(\d{3})(?=\d)/g, `$1${SPACE}`) : decimals}` : spaced;
};

export const converter = (shapes) => {
  const fields = [...document.querySelectorAll('input[data-size]')];
  const { rest } = frame(shapes);

  const convert = (from) => {
    const amount = read(from.value) * from.dataset.size;
    from.setAttribute('aria-invalid', from.value.trim() !== '' && Number.isNaN(amount));
    for (const field of fields) {
      if (field === from) continue;
      field.value = write(amount / field.dataset.size);
      field.removeAttribute('aria-invalid');
    }
    // The field grows with its number, and the digits shrink when there is no more room (see converter.css).
    for (const field of fields) field.style.setProperty('--long', Math.max(12, field.value.length));
  };

  for (const field of fields) {
    field.addEventListener('input', () => convert(field));
    field.addEventListener('focus', () => {
      field.select();
      rest(field.closest('li'));
    });
  }

  const first = fields.find((field) => field.defaultValue);
  first.value = first.defaultValue;
  convert(first);
  // On a phone, focus would bring up the keyboard before anyone asked for it.
  if (matchMedia('(hover: hover)').matches) first.focus();
  else rest(first.closest('li'));
};
