const vs = {
  'p1c': 0, 'p1t': 0, 'p1s': 0, 'p1p': 0,
  'p2c': 0, 'p2t': 0, 'p2s': 0, 'p2p': 0,
  'p3c': 0, 'p3t': 0, 'p3s': 0, 'p3p': 0,
  'p4c': 0, 'p4t': 0, 'p4s': 0, 'p4p': 0,
  'cot': 0, 'tot': 0, 'sut': 0,
  'com': 5, 'tom': 4, 'sum': 3
};

const get = (id) => document.getElementById(id);

function recalc() {
  // total resources
  vs.cot = vs.p1c + vs.p2c + vs.p3c + vs.p4c;
  vs.tot = vs.p1t + vs.p2t + vs.p3t + vs.p4t;
  vs.sut = vs.p1s + vs.p2s + vs.p3s + vs.p4s;
  // cotton multiplier
  if (vs.cot <= vs.tot && vs.cot <= vs.sut) vs.com = 5;
  else if (vs.cot <= vs.tot || vs.cot <= vs.sut) vs.com = 4;
  else vs.com = 3;
  // tobacco multiplier
  if (vs.tot < vs.cot && vs.tot <= vs.sut) vs.tom = 5;
  else if (vs.tot < vs.cot || vs.tot <= vs.sut) vs.tom = 4;
  else vs.tom = 3;
  // sugar multiplier
  if (vs.sut < vs.cot && vs.sut < vs.tot) vs.sum = 5;
  else if (vs.sut < vs.cot || vs.sut < vs.tot) vs.sum = 4;
  else vs.sum = 3;
  // player points
  for (const p of ['p1', 'p2', 'p3', 'p4'])
    vs[p + 'p'] = vs[p + 'c'] * vs.com + vs[p + 't'] * vs.tom + vs[p + 's'] * vs.sum;
  update();
}

function update() {
  // total resources
  get('co-total').value = vs.cot;
  get('to-total').value = vs.tot;
  get('su-total').value = vs.sut;
  // multipliers
  get('co-mult').value = 'x' + vs.com;
  get('to-mult').value = 'x' + vs.tom;
  get('su-mult').value = 'x' + vs.sum;
  // player points
  for (const p of ['p1', 'p2', 'p3', 'p4']) get(p + '-i-x').value = vs[p + 'p'];
}

for (const button of document.querySelectorAll('.btn')) {
  button.addEventListener('click', () => {
    const [player, sign, type] = button.id.split('-');
    const id = player + type;
    if (sign === 'plus') { if (vs[id] < 100) vs[id]++; }
    else { if (vs[id] > 0) vs[id]--; }

    get(`${player}-i-${type}`).value = vs[id];
    recalc();
  });
}

for (const input of document.querySelectorAll('.inp')) {
  input.addEventListener('focus', () => input.select());
  input.addEventListener('input', () => {
    let value = input.value;

    if (isNaN(value) || value === '') value = 0;
    else if (value > 99) value = 99;
    else if (value < 0) value = 0;
    value = parseInt(value);

    vs[input.id.replace('-i-', '')] = value;
    input.value = value;
    recalc();
  });
}
