import { hub, register } from '../core/hub.js';
import { floor, key, max, min, segments } from '../core/network.js';
import { ID, inCentre, planOf } from '../scene/barrios.js';
import { luck, pick } from './ladera.js';
register({ get coloresnorte() { return coloresnorte } });

// The quarters of the north of Algeciras, estate by estate: La Reconquista, La
// Granja, Las Flores, San José Artesano, Las Colinas and El Rinconcillo.
// Consulted in December 2026, only by eye, in Google Street View
// (google.com/maps, images up to 2026), at some 250 points spread over the
// whole of each quarter. Among them: Hamudies, Conde Lous, Pedro Ponce,
// Fernando IV, Príncipes de España; avenida de España, Venecia, Nazaret,
// Maestro Millán Picazo, Virgen del Carmen; Amanecer, Rincón de Luna, avenida
// Europa, Montepalomas, El Anteojo, Pablo Neruda, San Bernabé; avenidas de
// Italia, Francia, Luxemburgo, Bruselas and Bélgica, Los Arbolitos, La Granja;
// Huerta de las Pilas, La Palmera, El Cerezo, Doctor Power, Amapola, Vista
// Mar; Cabo Finisterre, Cabo de Rocas, El Buitre, El Reyezuelo, Diputación.
// What was taken is what the blocks of an estate share: its two or three
// colours, whether these run in columns or in bands, plain ends, the colour of
// the terraces. Within an estate each block gets its own by lot, and so does
// every house: no front here is the portrait of a real one. Limits of the
// estates are approximate.
const W = 0xffffff, CREAM = 0xfbe9c4, OCHRE = 0xf4c874, SALMON = 0xf0b48c, ORANGE = 0xeaa078;
const { azules: BLUE, verdes: GREEN, rojos: RED, franjaAzul: BLUES, franjaRoja: REDS, cocheras: LOCKUPS, celosia: LATTICE } = ID, PLAIN = ID.bloque + 2;
// [walls, windows, terraces, ends (null = as the walls), trim, more]
const S = {
  redColumns: [[CREAM, 0xfdf3dc], RED, 0xc88670, null, 0xf6e8cc],
  tanColumns: [[0xf9d9a0, CREAM], RED, 0xc88670, null, 0xd39074, { alt: LATTICE, every: .35 }],
  blue: [[W, W, 0xd9dfe8], BLUE, 0x7088b4, null, 0xf4f4f0, { low: LOCKUPS }],
  blueYellow: [[0xf7da92], BLUE, 0x5f86c0, null, 0xb5593f],
  green: [[W, 0xe6e9e6], GREEN, 0xb8695a, null, 0xe9e6dc],
  olive: [[0xc3cc7e], GREEN, 0x8b9a4e, 0xa3ae5e, 0xaab566],
  redBands: [[W, CREAM], REDS, 0xe9e4da, W, 0xbb6452],
  creamBands: [[0xf9e2b4, 0xf4d8b0], REDS, 0xeed9b4, 0xf0c79a, 0xb5593f],
  sierra: [[0xd9927a, 0xe3a78c, 0xecc9a0], PLAIN, 0xe8d8bc, null, 0x6f9074],
  blueBands: [[W, 0xf9e6b8], BLUES, 0xb9cde2, W, 0xe6ecf2],
  ochre: [[OCHRE, 0xf6d28c], PLAIN, 0xfbf3df, null, 0xfbf3df],
  cream: [[CREAM, 0xfdf3dc], PLAIN, 0xf6e8cc, null, 0xb5593f],
  white: [[W], PLAIN, 0xe3b48c, null, 0xb5714f],
  whiteGreen: [[W, W, 0xdfeaf0], PLAIN, 0x6c9c70, null, 0x6c9c70],
  whiteBrick: [[W], PLAIN, 0xc0806a, null, 0xc0806a],
  salmon: [[SALMON, 0xecbd98], PLAIN, 0xf0d2b0, null, 0xe6a67c],
  orange: [[ORANGE, 0xecab84], PLAIN, 0xf0c79a, null, 0xd77e50],
  lattice: [[0xf2c79a, 0xeebd8e], PLAIN, 0xd79a72, null, 0xb5593f, { alt: LATTICE, every: 1 }]
};
// [x0, z0, x1, z1, styles of the blocks]. The first that holds the block wins.
const ESTATES = [
  // La Reconquista
  [-1030, -805, -978, -695, ['blueBands']],
  [-940, -830, -850, -690, ['sierra']],
  [-1140, -920, -1080, -850, ['white']],
  [-1140, -1015, -930, -830, ['sierra', 'creamBands', 'redBands', 'cream']],
  [-1140, -830, -850, -640, ['creamBands', 'creamBands', 'cream']],
  // La Granja, from the avenue to the bay
  [-1040, -1090, -985, -1030, ['orange', 'ochre']],
  [-1160, -1135, -1100, -1040, ['creamBands', 'redColumns']],
  [-1100, -1200, -950, -1030, ['ochre', 'cream', 'orange']],
  [-950, -1200, -700, -1030, ['white', 'cream', 'whiteBrick']],
  [-1450, -1490, -1405, -1385, ['lattice']],
  [-1450, -1560, -1360, -1290, ['white']],
  [-1175, -1770, -1080, -1690, ['olive']],
  [-1160, -1690, -900, -1500, ['cream', 'ochre', 'cream', 'white']],
  [-1450, -1500, -900, -950, ['cream', 'white', 'salmon', 'ochre']],
  // Las Flores and San Bernabé
  [-1530, -1510, -1470, -1440, ['redBands']],
  [-1545, -1430, -1490, -1380, ['cream']],
  [-1760, -1440, -1600, -1250, ['redBands']],
  [-1760, -1440, -1450, -950, ['redBands', 'ochre']],
  [-2150, -1050, -2030, -940, ['orange']],
  [-2800, -1300, -2560, -950, ['salmon', 'orange']],
  [-2800, -1700, -2560, -1300, ['salmon', 'cream']],
  [-2520, -1800, -2300, -1680, ['salmon', 'white']],
  // San José Artesano
  [-1215, -2170, -1062, -2115, ['redColumns']],
  [-1140, -2115, -1062, -2060, ['blue']],
  [-1062, -2190, -830, -2075, ['blue', 'blue', 'blue', 'cream']],
  [-960, -2060, -890, -2020, ['redColumns']],
  [-1290, -2050, -1065, -1935, ['tanColumns']],
  [-1065, -2030, -1005, -1900, ['redColumns', 'tanColumns']],
  [-1005, -1980, -930, -1920, ['green']],
  [-1020, -1890, -970, -1850, ['green']],
  [-970, -1870, -920, -1800, ['green']],
  [-1160, -1935, -1060, -1840, ['redColumns']],
  [-930, -2080, -700, -1980, ['tanColumns', 'ochre', 'salmon']],
  // Las Colinas
  [-1600, -2280, -1545, -2150, ['orange']],
  [-1560, -2190, -1390, -1960, ['blueYellow']],
  [-1980, -2100, -1640, -1950, ['whiteGreen', 'whiteBrick']],
  [-3000, -2650, -1450, -1700, ['white', 'cream', 'salmon', 'whiteGreen']],
  // Whatever is left on this side of the port road
  [-1450, -2650, -700, -1650, ['redColumns', 'cream', 'white', 'ochre']]
];
// Streets of houses built in one go: walls and trim. The cadastre joins the
// whole row in one outline, which made it look like an office.
const ROWS_OF_HOUSES = [
  [-2350, -1705, -2205, -1635, [W], [0x8a9fd0, 0xb0563e]],
  [-2210, -1640, -2050, -1530, [0xc98452, 0xbd7747], [0xa8623a]],
  [-2345, -1620, -2240, -1520, [0xe0ab3c, W, 0xe0ab3c], [0xc2703f]],
  [-2470, -1640, -2330, -1420, [0xe6a880, W, 0xf0c677], [0xb0563e]],
  [-2280, -1520, -2180, -1395, [0xd07c6c, 0xd78c7c], [0xf0dcc0]],
  [-2480, -1290, -2330, -1030, [0xe6a880, 0xecb893], [0xb0563e, 0xc98a6a]],
  [-2330, -1060, -2160, -950, [0xe5a84e, W, 0xd07a58], [0xb0563e]]
];
// Where detached houses in their plots are the rule: La Palmera and El Cerezo,
// Nicolás Copérnico, Dragos.
const VILLAS = [[-2110, -2650, -1450, -2270], [-2480, -2650, -2290, -2520]];
const within = (q, x, z) => x > q[0] && z > q[1] && x < q[2] && z < q[3];
const north = (x, z) => !inCentre(x, z) && (x > -1140 && x < -850 && z > -1015 && z < -640 || x > -3200 && x < -700 && z > -2650 && z < -950);

const counts = { blocks: 0, rows: 0, houses: 0, lanes: 0 }, seen = new WeakSet();
function dress(h, p, style) {
  if (seen.has(p)) return;
  seen.add(p);
  if (style === 3) return;
  const plan = planOf(h, p, style), { floors, area, detached, box } = plan, { cx: x, cz: z } = box, a = luck(p[1], p[0], 91), b = luck(p[0], p[1], 97);
  if (plan.look !== undefined || plan.family === 'nave') return;
  if (plan.family === 'civic' && floors < 4) {
    const row = floors === 2 && ROWS_OF_HOUSES.find(q => within(q, x, z));
    if (!row) return;
    counts.rows++;
    plan.family = 'adosado';
    plan.look = { walls: [pick(a, row[4])], trim: pick(b, row[5]) };
    return
  }
  // Three floors on a narrow plot are still the house of a family.
  if (floors < 3 || floors === 3 && area < 210) {
    counts.houses++;
    const villas = VILLAS.some(q => within(q, x, z));
    if (villas && detached && area > 60 && floors < 3) plan.family = 'chalet';
    else if (plan.family === 'ladrillo' || plan.family === 'reciente' || plan.family === 'bloque') plan.family = a < .45 ? 'pesca' : a < .7 ? 'adosado' : 'obra';
    return
  }
  const estate = ESTATES.find(q => within(q, x, z));
  if (!estate) return;
  counts.blocks++;
  const [walls, win, rail, side, trim, more = {}] = S[pick(a, estate[4])];
  plan.family = 'bloque';
  plan.look = { walls: [pick(b, walls)], win, rail, trim, side, trade: floors > 5 ? .2 : .16 };
  if (more.low) plan.look.low = more.low;
  if (more.alt && a * 17 % 1 < more.every) plan.look.alt = more.alt
}
const before = hub.building;
hub.building = (h, p, detail, style) => {
  if (north(p[0], p[1])) dress(h, p, style);
  before(h, p, detail, style)
};

// ------------------------------------------------- lanes without asphalt
// Seen in Street View: beaten earth at the end of El Buitre, El Búho, El
// Reyezuelo, the track of El Abejaruco and the lane west of Cabo Finisterre;
// worn concrete in the older lanes of El Rinconcillo and Las Colinas. It is
// painted over the carriageway: grip and noise stay those of a street.
const EARTH = s => /Abejaruco|Reyezuelo|El Buho/.test(s.name) || /del Buitre/.test(s.name) && s.x > -1025 || !s.name && s.X < -60 && s.X > -170 && s.Z < -3915 && s.Z > -3940 && s.z < -3915;
const CONCRETE = /Cabo (de Roca|de Cros|Ortegal|Salines|Ventos|del Agua|Mayor|Lastres)\b|Cabo Roig|del Gavilan|Geranio|^Nardo|Calle Yedra|Azucena/;
const lanes = new Map(), laid = new Set(), ends = new Map(), node = (x, z) => x.toFixed(1) + ',' + z.toFixed(1);
for (const s of segments) {
  if (s.route.structure || s.x < -3000 || s.x > 260 || s.z > -1700 || s.z < -4100) continue;
  if (EARTH(s) || CONCRETE.test(s.name || '')) laid.add(s);
  for (const k of [node(s.x, s.z), node(s.X, s.Z)]) { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(s) }
}
for (const s of laid) {
  counts.lanes++;
  const earth = EARTH(s), u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, w = s.w / 2;
  // It stops at the edge of a paved street and runs on into the next stretch.
  const [cut, join] = [[s.x, s.z], [s.X, s.Z]].map(e => {
    const other = ends.get(node(...e)).filter(q => q !== s), paved = other.filter(q => !laid.has(q));
    return paved.length ? max(...paved.map(q => q.w / 2)) : other.length ? -.01 : 0
  });
  const from = max(0, cut), to = s.d - max(0, join);
  if (to - from < .5) continue;
  const P = (t, o) => [s.x + u * t - v * o, s.z + v * t + u * o];
  const line = (c, o, wide, ink) => { c.lineWidth = wide; c.strokeStyle = ink; c.beginPath(); c.moveTo(...P(from, o)); c.lineTo(...P(to, o)); c.stroke() };
  const draw = (c, detail) => {
    // A neutral grey: the ground shader takes a warmer one for paving stones.
    const ink = earth ? '#c2a47c' : '#a9a9a7';
    c.lineCap = 'butt';
    line(c, 0, s.w, ink);
    c.fillStyle = ink;
    for (const [bend, t] of [[cut, 0], [join, s.d]]) if (bend < 0) { c.beginPath(); c.arc(...P(t, 0), w, 0, 7); c.fill() }
    if (!detail) return;
    if (earth) {
      // Paler ruts, a stony crown and puddle hollows.
      for (const o of [-.85, .85]) line(c, o, .7, '#d3b88f');
      line(c, 0, .5, '#ab8f69')
    } else line(c, 0, .06, '#8b867b');
    for (let t = from + 1.5, i = 0; t < to - .5; t += earth ? 2.3 : 5, i++) {
      const o = (luck(s.x + i, s.z, 5) - .5) * s.w * .8, r = .3 + luck(s.z, s.x + i, 7) * .9;
      c.fillStyle = earth ? (i % 3 ? '#a98c66' : '#dcc6a0') : '#98989688';
      c.beginPath(); c.ellipse(...P(t, o), r, r * .55, i, 0, 7); c.fill();
      // Joints between the slabs.
      if (!earth) { c.lineWidth = .06; c.strokeStyle = '#8b867b'; c.beginPath(); c.moveTo(...P(t, w)); c.lineTo(...P(t, -w)); c.stroke() }
    }
  };
  for (let i = floor((min(s.x, s.X) - w) / 120); i <= floor((max(s.x, s.X) + w) / 120); i++) for (let j = floor((min(s.z, s.Z) - w) / 120); j <= floor((max(s.z, s.Z) + w) / 120); j++) {
    const k = i * 10000 + j;
    if (!lanes.has(k)) lanes.set(k, []);
    lanes.get(k).push(draw)
  }
}
// After the asphalt, which world.js lays over every carriageway.
const finish = hub.finishRinconcillo;
hub.finishRinconcillo = (c, x, z, detail) => {
  finish?.(c, x, z, detail);
  for (const draw of lanes.get(key(x, z)) || []) { c.save(); draw(c, detail); c.restore() }
};

const coloresnorte = { counts, ESTATES };
export { coloresnorte };
