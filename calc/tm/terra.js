const dd = {
  'Auren':      {'sh': [4,  6], 'sa': [4,  8], 'color': 'g'},
  'Witches':    {'sh': [4,  6], 'sa': [4,  6], 'color': 'g'},
  'Fakirs':     {'sh': [4, 10], 'sa': [4,  6], 'color': 'y'},
  'Nomads':     {'sh': [4,  8], 'sa': [4,  6], 'color': 'y'},
  'Chaos':      {'sh': [4,  4], 'sa': [4,  8], 'color': 'r'},
  'Giants':     {'sh': [4,  6], 'sa': [4,  6], 'color': 'r'},
  'Swarmlings': {'sh': [5,  8], 'sa': [5,  8], 'color': 'b'},
  'Mermaids':   {'sh': [4,  6], 'sa': [4,  8], 'color': 'b'},
  'Dwarves':    {'sh': [4,  6], 'sa': [4,  6], 'color': 'w'},
  'Engineers':  {'sh': [3,  6], 'sa': [3,  6], 'color': 'w'},
  'Halflings':  {'sh': [4,  8], 'sa': [4,  6], 'color': 'o'},
  'Cultists':   {'sh': [4,  8], 'sa': [4,  8], 'color': 'o'},
  'Alchemists': {'sh': [4,  6], 'sa': [4,  6], 'color': 'd'},
  'Darklings':  {'sh': [4,  6], 'sa': [4, 10], 'color': 'd'}
}

const vs = {
  'odw': 0, 'otp': 0, 'otpp': 0, 'ote': 0, 'osa': 0, 'osh': 0, 'ospd': 0, 'odig': 0, 'oship': 0,
  'aw': 0, 'ac': 0, 'ap': 0, 'adig': 0, 'iw': 0, 'ic': 0, 'ip': 0, 'bw': 0, 'bc': 0, 'bp': 0
}

const get = (id) => document.getElementById(id)
const buttons = document.querySelectorAll('.button')

let race = 'Alchemists'

// Hides what a race doesn't have, with its number, or shows it again
function toggle(id, shown) {
  get(id).classList.toggle('disabled', !shown)
  get(id + '-text').classList.toggle('disabled', !shown)
  get(id + '-text').disabled = !shown
}

for (const element of document.querySelectorAll('.race-button')) {
  element.addEventListener('click', () => {
    get(race).classList.remove('selected')
    element.classList.add('selected')
    race = element.value

    toggle('odig', race !== 'Darklings')
    toggle('adig', race !== 'Darklings')
    toggle('oship', race !== 'Fakirs' && race !== 'Dwarves')
    updateIcons()
    recalc()
  })
}

for (const element of buttons) {
  const id = element.id

  element.addEventListener('click', () => {
    if (vs[id] === 99) return

    switch (id) {
      case 'oship':
        if (vs['oship'] < 4) vs[id]++
        break
      case 'odw':
        if (vs['odw'] < 16) vs[id]++
        break
      case 'otp':
      case 'otpp':
        if (vs['otp'] + vs['otpp'] < 9) vs[id]++
        break
      case 'ote':
        if (vs['ote'] < 4) vs[id]++
        break
      case 'osa':
      case 'osh':
        if (vs[id] < 1) vs[id]++
        break
      case 'odig':
      case 'adig':
        if ((vs['odig'] + vs['adig'] < 2)) vs[id]++
        break
      default:
        vs[id]++
    }

    get(id + '-text').value = vs[id]
    recalc()
  })

  element.addEventListener('contextmenu', () => {
    if (vs[id] === 0) return
    vs[id]--
    get(id + '-text').value = vs[id]
    recalc()
  })
}

for (const element of document.querySelectorAll('[id$="-text"]')) {
  element.addEventListener('focus', () => element.select())

  element.addEventListener('keyup', () => {
    if (isNaN(element.value) || element.value < 0) element.value = 0
    if (element.value > 99) element.value = 99

    // An empty one counts as zero
    vs[element.id.replace('-text', '')] = parseInt(element.value) || 0
    recalc()
  })
}

function recalc() {
  vs['bw'] = vs['aw'] + vs['iw']
  vs['bc'] = vs['ac'] + vs['ic']
  vs['bp'] = vs['ap'] + vs['ip']

  // Std structures
  if (race === 'Swarmlings') {
    vs['bw'] -= vs['odw'] * 2 + vs['otp'] * 3 + vs['otpp'] * 3 + vs['ote'] * 3
    vs['bc'] -= vs['odw'] * 3 + vs['otp'] * 4 + vs['otpp'] * 8 + vs['ote'] * 6
  } else if (race === 'Engineers') {
    vs['bw'] -= vs['odw']     + vs['otp']     + vs['otpp']     + vs['ote']
    vs['bc'] -= vs['odw']     + vs['otp'] * 2 + vs['otpp'] * 4 + vs['ote'] * 4
  } else {
    vs['bw'] -= vs['odw']     + vs['otp'] * 2 + vs['otpp'] * 2 + vs['ote'] * 2
    vs['bc'] -= vs['odw'] * 2 + vs['otp'] * 3 + vs['otpp'] * 6 + vs['ote'] * 5
  }

  // Specific structures
  vs['bw'] -= vs['osa'] * dd[race]['sa'][0] + vs['osh'] * dd[race]['sh'][0]
  vs['bc'] -= vs['osa'] * dd[race]['sa'][1] + vs['osh'] * dd[race]['sh'][1]

  // Spades
  if (race === 'Darklings') {
    vs['bp'] -= vs['ospd']
  } else {
    vs['bw'] -= vs['ospd'] * (3 - vs['adig'] - vs['odig'])
  }

  // Dig
  if (race !== 'Darklings') {
    vs['bw'] -= vs['odig'] * 2
    vs['bc'] -= vs['odig'] * (race === 'Halflings' ? 1 : 5)
    vs['bp'] -= vs['odig']
  }

  // Shipping
  if (!(race === 'Fakirs' || race === 'Dwarves')) {
    vs['bc'] -= vs['oship'] * 4
    vs['bp'] -= vs['oship']
  }

  for (const id of ['bw', 'bc', 'bp']) {
    const element = get(id + '-text')
    element.value = vs[id]
    element.classList.toggle('negative', vs[id] < 0)
    element.classList.toggle('positive', vs[id] > 0)
    element.classList.toggle('neutral', vs[id] === 0)
  }
}

function updateIcons() {
  for (const button of buttons) {
    const aux = button.id.replace(/^[oia]/g, '')
    button.value = ''
    if (aux === 'ship' || aux === 'w' || aux === 'c' || aux === 'spd') {
      button.style.background = 'url("./img/' + aux + '.png") center no-repeat #111'
    } else {
      button.style.background = 'url("./img/' + dd[race]['color'] + aux + '.png") center no-repeat #111'
    }
  }
}
