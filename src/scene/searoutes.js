import { SHIPS } from './shipyard.js';

// Where every ship is at a given second. Routes are closed, so nothing turns
// up or vanishes in open water, and all periods divide two days of the game
// (2880 s): the whole traffic repeats and was checked against itself, the
// coast and the ferry that sails from Algeciras (puertovivo.js). Positions are
// invented; the anchorages follow the usual ones east and west of the bay.
const CYCLE = 2880, { PI, atan2, cos, floor, hypot, sin } = Math;

const LANES = {
  // In from the Strait, round the head of the bay and out again.
  liner: [[3100, 1700], [2900, 3800], [3250, 6300], [4300, 8300], [6400, 8700], [7700, 7500], [7000, 5600], [5700, 3900], [4900, 1900], [4000, 800]],
  // Algeciras roads to the Strait and back.
  crossing: [[1950, -800], [1850, 1500], [1720, 3800], [1700, 6300], [1850, 8200], [2400, 9000], [2780, 8200], [2450, 6600], [2250, 4000], [2350, 1500], [2420, -600], [2200, -1200]],
  tangier: [[3700, 14700], [4000, 13500], [4700, 11800], [5600, 10900], [6300, 11800], [5700, 13300], [4800, 14600], [4200, 15100]],
  // A bunker barge going round the ships at anchor.
  bunker: [[4200, -2600], [5100, -2950], [5900, -2300], [6000, -1000], [5400, 100], [4600, -200], [4050, -1400]],
  roads: [[2450, -1800], [2850, -2500], [2500, -3400], [1500, -3550], [700, -3350], [950, -3050], [1900, -3000]],
  rock: [[6350, -1500], [6480, -600], [6850, 500], [7300, 1700], [6700, 1600], [6350, 500], [6200, -600]],
  getares: [[1250, 1500], [1450, 2600], [1350, 3900], [900, 4500], [560, 4250], [600, 3600], [1050, 2900], [1080, 1900]],
  atunara: [[9560, -5000], [9700, -4300], [9720, -3400], [9560, -2500], [9400, -3200], [9420, -4300]],
  palmones: [[2900, -4650], [4300, -4750], [4500, -4250], [3300, -4000]],
  medina: [[1300, 14100], [2200, 13300], [3000, 13500], [2850, 14400], [2000, 14850]]
};
const oval = (x, z, r, R, a = 0) => Array.from({ length: 8 }, (_, i) => { const u = r * cos(i * PI / 4), v = R * sin(i * PI / 4); return [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)] });

// Closed centripetal-like curve, resampled at equal steps.
function lane(points) {
  const n = points.length, fine = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => points[(i + k + n) % n]);
    for (let j = 0; j < 40; j++) {
      const t = j / 40, w = [-.5 * t ** 3 + t * t - .5 * t, 1.5 * t ** 3 - 2.5 * t * t + 1, -1.5 * t ** 3 + 2 * t * t + .5 * t, .5 * t ** 3 - .5 * t * t];
      fine.push([0, 1].map(k => w[0] * a[k] + w[1] * b[k] + w[2] * c[k] + w[3] * d[k]))
    }
  }
  const run = [0], m = fine.length;
  for (let i = 1; i <= m; i++) run.push(run[i - 1] + hypot(fine[i % m][0] - fine[i - 1][0], fine[i % m][1] - fine[i - 1][1]));
  const length = run[m], size = Math.max(64, Math.round(length / 45)), at = new Float32Array(size * 2);
  for (let i = 0, j = 0; i < size; i++) {
    const s = i * length / size;
    while (run[j + 1] < s) j++;
    const t = (s - run[j]) / (run[j + 1] - run[j]), p = fine[j], q = fine[(j + 1) % m];
    at[2 * i] = p[0] + (q[0] - p[0]) * t; at[2 * i + 1] = p[1] + (q[1] - p[1]) * t
  }
  return { length, size, at }
}

// Liveries: first colour, second colour, operator.
const V = {
  velamar: [0x1f6f7a, 0xe9c558, 'LÍNEAS VELAMAR'], alboran: [0x9c3527, 0xe8ddc4, 'TRASALBORÁN'], poniente: [0x23416e, 0xd9702e, 'NAVIERA PONIENTE'],
  korde: [0x243f58, 0xc9a03a, 'KORDEMAR'], luna: [0x5b2e2a, 0xd9d3c4, 'LUNAVANTE'], bruma: [0x1f2a30, 0xb8432f, 'BRUMASUR'], oleo: [0x2f5a48, 0xe0c25a, 'OLEOTARAJE'],
  orza: [0x1f3d4a, 0xe0a030, 'REMOLQUES ORZA'], pilot: [0x1d3247, 0xe0a030, 'PRÁCTICOS'],
  blue: [0x2d6f8f, 0xe9e4d5, 'NUEVA CARMELA'], green: [0x3c7a5c, 0xe9c558, 'MAR DE LEVA'], red: [0xa5452f, 0xf1efe6, 'NUEVA CARMELA']
};
// sails: closed route, period in seconds and share of it already run.
const sails = (type, livery, points, period, phase = 0, extra = {}) => ({ type, livery, lane: lane(points), period, phase, ...extra });
// lies: at anchor, head to the wind and swinging a little.
// lie is the heading it swings about; a is overwritten by whereabouts().
const lies = (type, livery, x, z, a, extra = {}) => ({ type, livery, x, z, a, lie: a, anchored: true, ...extra });
const TRAFFIC = [
  sails('container', V.korde, LANES.liner, 2880, .1),
  sails('container', V.luna, LANES.liner, 2880, .56),
  sails('pilot', V.pilot, LANES.liner, 2880, .13),
  sails('ferry', V.poniente, LANES.crossing, 1440, .02),
  sails('ferry', V.alboran, LANES.tangier, 1440, .05),
  sails('tanker', V.oleo, LANES.bunker, 2880, .3, { scale: .42 }),
  sails('tug', V.orza, LANES.roads, 1440, .1), sails('tug', V.orza, LANES.roads, 1440, .6), sails('tug', V.orza, LANES.rock, 1440, .3),
  sails('trawler', V.blue, LANES.getares, 1440, .15), sails('trawler', V.green, LANES.getares, 1440, .62),
  sails('trawler', V.red, LANES.atunara, 1440, .1), sails('trawler', V.blue, LANES.palmones, 1440, .4),
  sails('trawler', V.green, LANES.medina, 1440, .2), sails('trawler', V.red, LANES.medina, 1440, .7),
  lies('tanker', V.oleo, 5150, -1450, .9), lies('tanker', V.bruma, 3700, -3300, 1.05), lies('tanker', V.bruma, 9600, 900, .8),
  lies('container', V.luna, 9560, 2350, .75), lies('tanker', V.oleo, 4300, 4700, 1), lies('container', V.korde, 2600, 11900, 1.1),
  ...[[300, 3600, 150, 330], [1000, -4050, 170, 260], [5450, -3700, 200, 150], [6600, 2700, 200, 380], [8750, 3400, 330, 160], [9500, -900, 100, 420],
    [3900, 16150, 330, 170], [4900, 15650, 170, 330], [2650, 3000, 110, 330], [7400, 4000, 200, 420]]
    .map(([x, z, r, R], i) => sails('sail', [V.blue, V.red, V.green, V.korde][i % 4], oval(x, z, r, R, i * .4), 720, i * .23 % 1, { small: true }))
];
TRAFFIC.forEach((s, i) => { s.id = 'm' + i; s.hull = SHIPS[s.type] });

// Position, heading and speed of a ship (m a second of the timetable).
function whereabouts(s, t, out = {}) {
  if (s.anchored) { out.x = s.x; out.z = s.z; out.a = s.lie + .22 * sin(t * 2 * PI / CYCLE * 3 + s.x); out.v = 0; return out }
  const { at, size, length } = s.lane, k = (((t / s.period + s.phase) % 1 + 1) % 1) * size, i = floor(k), f = k - i;
  const p = j => [at[2 * ((i + j) % size)], at[2 * ((i + j) % size) + 1]], [a, b, c] = [p(0), p(1), p(2)], z = p(size - 1);
  out.x = a[0] + (b[0] - a[0]) * f; out.z = a[1] + (b[1] - a[1]) * f;
  // Heading between those of the corners before and after.
  const u0 = b[0] - z[0], v0 = b[1] - z[1], u1 = c[0] - a[0], v1 = c[1] - a[1];
  out.a = atan2(u0 + (u1 - u0) * f, -(v0 + (v1 - v0) * f)); out.v = length / s.period;
  return out
}

export { CYCLE, TRAFFIC, V as LIVERIES, whereabouts };
