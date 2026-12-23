import { hub } from '../core/hub.js';
import { $ } from '../core/network.js';

// Levante's own HUD, built around harbour instruments: a draught scale for
// health, a tide line for stamina, signal pennants for the police search and
// a harbour-office clock with the wind. game.js still writes the street, the
// speed and the chart; this module adds the rest and decides what is shown.
// It polls ten times a second because the 3D loop sleeps when nothing moves.

const NS = 'http://www.w3.org/2000/svg';
const CAL = '#f4ecdb', SEA = '#1d6f78', TILE = '#cf5a33', MUSTARD = '#e6a92f', INK = '#0c2a31';

// One pennant per search level. The patterns are our own simple geometry.
const PENNANTS = [
  `<path fill="${CAL}" d="M0 0H26V18H0Z"/><path fill="${SEA}" d="M0 6H26V12H0Z"/>`,
  `<path fill="${MUSTARD}" d="M0 0H26V18H0Z"/><path fill="${INK}" d="M0 0 13 9 0 18Z"/>`,
  `<path fill="${CAL}" d="M0 0H26V18H0Z"/><path fill="${TILE}" d="M0 0H13V9H0ZM13 9H26V18H13Z"/>`,
  `<path fill="${SEA}" d="M0 0H26V18H0Z"/><path fill="${CAL}" d="M13 2 22 9 13 16 4 9Z"/>`,
  `<path fill="${TILE}" d="M0 0H26V18H0Z"/><path fill="${MUSTARD}" d="M0 18 26 0V7L10 18Z"/>`,
  `<path fill="${INK}" d="M0 0H26V18H0Z"/><path fill="${TILE}" d="M4 3H22V15H4Z"/><path fill="${CAL}" d="M10 7H16V11H10Z"/>`,
  `<path fill="${CAL}" d="M0 0H26V18H0Z"/><path fill="${INK}" d="M0 0H7V18H0ZM13 0H20V18H13Z"/><circle cx="13" cy="9" r="4" fill="${TILE}"/>`
];
const WINDS = {despejado: 'Calma', levante: 'Levante', poniente: 'Poniente', lluvia: 'Lluvia'};
const BEARING = {levante: 270, poniente: 90, lluvia: 45};

const line = $('pennants'), marks = [];
PENNANTS.forEach((art, i) => {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 26 18');
  svg.style.setProperty('--i', i);
  svg.innerHTML = art;
  line.append(svg);
  marks.push(svg)
});

const last = {};
function set(id, value, apply) {
  if (last[id] === value) return false;
  last[id] = value;
  apply(value);
  return true
}
const text = (id, value) => set(id, value, v => { $(id).textContent = v });
const scale = (id, value, axis) => set(id, Math.round(value * 100), v => { $(id).style.transform = `scale${axis}(${v / 100})` });

// Show an element for a while after something changed, then let it fade.
const timers = new Map();
function reveal(el, ms) {
  el.classList.add('on');
  clearTimeout(timers.get(el));
  timers.set(el, setTimeout(() => el.classList.remove('on'), ms))
}

function update() {
  if (document.hidden || document.body.hasAttribute('data-loading')) return;
  const police = hub.police, walker = hub.walker, clock = hub.clock, weather = hub.weather;

  // Condition: always visible when hurt or wanted, otherwise only briefly.
  const hp = Math.max(0, Math.min(100, police?.hp ?? 100)), level = police?.stars || 0;
  scale('hull', hp / 100, 'Y');
  set('hullState', hp > 50 ? 'ok' : hp > 25 ? 'low' : 'bad', v => { $('condition').dataset.state = v });
  const vest = hub.armoury?.vest || 0;
  if (set('vestOn', vest > .5, v => { $('vest').hidden = !v }) || vest) scale('plate', vest / 100, 'Y');
  const stamina = walker?.stamina ?? 1;
  scale('tide', stamina, 'X');
  $('tideLine').classList.toggle('on', !!walker && stamina < .98);
  const cash = hub.action?.cash || 0;
  if (set('cash', cash, v => { $('cash').textContent = v.toLocaleString('es-ES') + ' €' }) && cash) reveal($('cash'), 6000);
  $('cash').classList.toggle('none', !cash);
  $('condition').classList.toggle('on', hp < 99 || level > 0);

  // Search level.
  if (set('level', level, v => {
    marks.forEach((m, i) => m.classList.toggle('up', i < v));
    line.classList.toggle('on', v > 0);
    line.setAttribute('aria-label', v ? 'Nivel de búsqueda ' + v + ' de 7' : '')
  }) && level) reveal($('condition'), 4000);
  line.classList.toggle('losing', level > 0 && (police?.lost || 0) > 0);

  // Harbour clock, in steps of five minutes.
  if (clock) {
    const m = Math.floor(clock.hour * 12) * 5, pad = n => String(n).padStart(2, '0');
    text('time', pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60));
    if (weather) set('wind', weather.kind, v => {
      $('wind').textContent = WINDS[v] || '';
      $('vane').style.transform = `rotate(${BEARING[v] ?? 0}deg)`;
      $('vane').classList.toggle('still', !(v in BEARING))
    });
    $('harbourClock').hidden = false
  }

  // Street name: on arrival in a new street, then out of the way.
  if (set('place', $('street').textContent, () => {})) reveal($('location'), 5200);

  // Speed line, up to 300 km/h.
  if (!walker) {
    const km = Math.abs(hub.speed || 0) * 3.6;
    scale('log', Math.min(1, km / 300), 'X');
    $('dial').classList.toggle('fast', km > 180);
    const wear = hub.craft || hub.vehicleType ? 100 : hub.wear;
    set('wear', wear < 20 ? 'bad' : wear < 45 ? 'low' : wear < 70 ? 'worn' : '', v => { $('wear').dataset.state = v })
  }
}

// Menu buttons appear only while the mouse is free.
const free = () => document.body.classList.toggle('mouseFree', !document.pointerLockElement);
document.addEventListener('pointerlockchange', free);
free();
setInterval(update, 100);
update();

export { update as updateHud };
