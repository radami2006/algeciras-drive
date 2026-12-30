import { abs, buildings, floor, hypot, max, min } from '../core/network.js';
import { solids } from '../core/roam.js';
import { elevation } from '../core/terrain.js';
import { ALTURAS } from '../districts/gibraltardatos.js';

// Gibraltar and La Línea before anything is drawn: which streets without cars
// are lined with shops, and how high the buildings of Gibraltar stand. The
// footprints came with one default height (five storeys) for nearly a thousand
// of them, so the city read as a single flat roof from the water to the Rock.
// Storeys of named buildings: OpenStreetMap (building:levels, December 2026).
// The rest follow the usual height of their quarter and are approximate.

// Pedestrian streets, as [half width, x, z, x, z...], traced on OpenStreetMap.
const PARADES = {
  main: [4.2, 7806, -833, 7806, -839, 7803, -848, 7780, -926, 7777, -956, 7776, -981, 7774, -997, 7765, -1059, 7762, -1074, 7759, -1092, 7770, -1130, 7773, -1149, 7774, -1156, 7776, -1173, 7780, -1215, 7787, -1259, 7790, -1271, 7799, -1309, 7807, -1355, 7810, -1397, 7811, -1463, 7812, -1496, 7812, -1502, 7819, -1557, 7820, -1566, 7822, -1600, 7818, -1640],
  south: [4.4, 7833, -566, 7828, -578, 7817, -662, 7818, -667, 7821, -677, 7821, -726, 7820, -782, 7814, -811, 7806, -833],
  irish: [3.2, 7731, -1221, 7731, -1276, 7739, -1364, 7747, -1461, 7753, -1505, 7756, -1531],
  casemates: [7, 7829, -1690, 7909, -1630],
  square: [7, 7814, -1607, 7886, -1649],
  real: [4.2, 7981, -3558, 7989, -3556, 8056, -3540, 8136, -3520, 8164, -3514, 8174, -3511, 8182, -3508, 8236, -3481, 8250, -3473],
  doctor: [3.4, 8042, -3440, 8056, -3540, 8062, -3575],
  paz: [3, 7971, -3531, 8036, -3497, 8092, -3483, 8118, -3472],
  isabel: [3, 8108, -3442, 8148, -3570]
};
const spans = [];
for (const [name, [w, ...p]] of Object.entries(PARADES)) for (let i = 2; i < p.length; i += 2)
  spans.push({ name, w, x: p[i - 2], z: p[i - 1], X: p[i], Z: p[i + 1] });
// Nearest pedestrian street: { d, x, z, name }, or null when none is close.
function paradeAt(x, z, reach = 16) {
  if (x < 7690 || x > 8280 || z > -540 || z < -3600) return null;
  let best = null;
  for (const s of spans) {
    if (x < min(s.x, s.X) - reach || x > max(s.x, s.X) + reach || z < min(s.z, s.Z) - reach || z > max(s.z, s.Z) + reach) continue;
    const u = s.X - s.x, v = s.Z - s.z, t = max(0, min(1, ((x - s.x) * u + (z - s.z) * v) / (u * u + v * v)));
    const X = s.x + u * t, Z = s.z + v * t, d = hypot(X - x, Z - z);
    if (d < reach && d < (best?.d ?? 1e9)) best = { d, x: X, z: Z, name: s.name, w: s.w }
  }
  return best
}

// ---- heights ----
const inGibraltar = (x, z) => x > 6900 && z > -2760 && z < 2600;
const id = (x, z) => Math.round(x) + ',' + Math.round(z);
// First corner of the footprint: height. Works, barracks, hangars and churches.
const KNOWN = {
  '7933,-1659': 9.4, '7823,-1684': 8, '7704,-1669': 7.5, '7634,-1686': 7, '7696,-1538': 7.5, '7831,-1718': 8, '7872,-1741': 7,
  '7652,-1041': 10.5, '7973,-565': 7, '7998,-559': 4.5, '7768,-421': 7, '8358,-2705': 14, '8555,-2645': 9, '8259,-2214': 12,
  '7996,-2148': 11, '7948,-2142': 21.9, '7762,-1697': 6.5, '7800,-2015': 9.7, '8000,-1474': 7, '7682,-102': 13, '8099,-1540': 26,
  '8472,1981': 9, '7813,-793': 9.7, '7795,-1094': 11, '7715,-911': 11, '7687,-1224': 14, '7756,-1202': 8, '8063,-270': 21.9,
  '8914,-850': 18.9, '7789,-1621': 18.9, '8945,-1886': 9.7, '7832,-877': 7.5, '8345,-2097': 12, '8343,-2120': 11, '8293,-2143': 10,
  '8043,-1034': 14, '7727,-1943': 6.7, '7745,-1970': 6.7, '7709,-1916': 6.7, '7687,-2052': 6.7, '7543,-2189': 6.7, '7583,-2189': 6.7,
  '7628,-2135': 6.7, '7628,-2162': 6.7, '7626,-2191': 6.7
};
// Fixed luck of a footprint, so every load builds the same city.
const luck = p => { const s = Math.sin(p[0] * 12.9898 + p[1] * 78.233) * 43758.5453; return s - floor(s) };
const pick = (r, list) => list[floor(r * list.length)];
const STOREY = [3.6, 3.6, 6.7, 9.7, 12.8, 15.8, 18.9, 21.9, 25];
function storeys(x, z, y, p) {
  const r = luck(p);
  if (y > 105) return 1;                                                         // batteries and huts of the Upper Rock
  if (x > 8780 && z > -1260 && z < -780) return pick(r, [2, 3, 3, 4]);           // Catalan Bay
  if (x < 7420 && z < -1540) return pick(r, [6, 6, 7]);                          // Varyl Begg, Waterport
  if (x < 7690 && z < -400) return pick(r, [5, 6, 6, 7]);                        // Montagu, Harbour Views, the Island
  if (z < -2440) return pick(r, [3, 3, 4]);                                      // North Front
  if (z < -2060 && x > 8650) return pick(r, [3, 4, 4]);                          // RAF quarters
  if (z < -1660 && x > 8380) return pick(r, [4, 5, 6, 7]);                       // Devil's Tower Road
  if (z < -1720) return pick(r, [5, 5, 6]);                                      // Glacis and Laguna estates
  if (x < 8080 && z < -540) return pick(r, [3, 3, 4, 4, 5]);                     // the old town
  if (z > 1700) return pick(r, [2, 3, 3]);                                       // Europa Flats
  return pick(r, [2, 3, 3, 4, 5])                                                // the South District
}
const adjusted = new Map();
for (const b of buildings) {
  const [h, p] = b;
  if (!inGibraltar(p[0], p[1])) continue;
  let to = ALTURAS.get(Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10)) ?? KNOWN[id(p[0], p[1])];
  const y = elevation(p[0], p[1]);
  if (to === undefined && y > 105 && h > 4.5) to = STOREY[1];
  // 15.8 m is the value given to every building without a known height.
  if (to === undefined && abs(h - 15.8) < .06) to = STOREY[storeys(p[0], p[1], y, p)];
  if (to === undefined || abs(to - h) < .05) continue;
  b[0] = to;
  adjusted.set(p, to)
}
// The obstacles were registered with the old height.
for (const list of solids.values()) for (const o of list) if (o.type === 'building' && adjusted.has(o.p) && o.rise !== adjusted.get(o.p)) { o.rise = adjusted.get(o.p); o.roof = undefined }

export { PARADES, adjusted, inGibraltar, paradeAt };
