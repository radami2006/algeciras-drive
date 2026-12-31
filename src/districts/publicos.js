import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideBuilding, insideRing, localObstacle, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { luck, open, roadGap, tree } from './campo.js';
import { panel, raiseSheet, sheet } from './campohitos.js';
import { flag } from '../scene/fixtures.js';
import { items as courts } from './canchas.js';
import { at, edgesOf, toward } from './comercios.js';
import { GREY, beam, block, claim, clear, dim, face, lampAt, nave, pipe, settle, tube, yard } from './naves.js';

// Public services of Algeciras: the police station, the fire station, the petrol stations, and the names of schools, health centres and
// parishes. Footprints come from the cadastre and OpenStreetMap, layouts from
// the PNOA orthophoto and the fronts of the first two from press pictures.
// Heights are approximate. The petrol brands are invented.
const SIGNS = [
  // text, back (null = loose letters), ink
  ['PARQUE DE BOMBEROS', null, '#e8b21c'], ['COMISARÍA DE POLICÍA', '#f3f1ea', '#2b2d2f'], ['ALGECIRAS', '#f3f1ea', '#2b2d2f'], ['BOMBEROS', '#e6cf1d', '#b3231d'],
  ['VIRAZÓN', '#1f7a5a', '#ffffff'], ['ALISIO', '#e0701c', '#ffffff'], ['GASOBAHÍA', '#1d4f86', '#f4d23a'], ['TIENDA · CAFÉ · PAN', '#23262a', '#ffffff'],
  ...['CEIP Caetaria', 'CEIP General Castaños', 'CEIP Juan Sebastián Elcano', 'CEIP Mediterráneo', 'CEIP Puerta del Mar', 'CEIP San García', 'CEIP Parque del Estrecho', 'CEIP Campo de Gibraltar', 'CEIP Santa Teresa de Jesús', 'CEIP Tartessos', 'CEIP San Bernardo',
    'CEIP Blanca de los Ríos', 'CEE Virgen de la Esperanza', 'CEIP Adalides', 'CEIP Virgen del Mar', 'CEIP Virgen del Pilar', 'CEIP Andalucía', 'CEIP Gloria Fuertes', 'CEIP Nuestra Señora de Europa', 'CEIP Los Arcos',
    'Colegio La Inmaculada', 'Colegio Montecalpe', 'Colegio Puertoblanco', 'Colegio San José', 'Colegio Los Pinos', 'Colegio Los Milagros', 'IES Baelo Claudia', 'IES Isla Verde', 'IES El Getares', 'IES Ciudad de Algeciras', 'IES García Lorca', 'IES Kursaal', 'IES Las Palomas', 'IES Levante', 'IES Saladillo', 'IES Torre Almirante', 'IES Ventura Morón', 'IES Bahía de Algeciras'].map(t => [t, '#f3f1ea', '#1f6b45']),
  ...['Centro de Salud Norte', 'Centro de Salud El Saladillo', 'Centro de Salud La Bajadilla', 'Centro de Salud San García', 'Consultorio El Cobre'].map(t => [t, '#1f7a4c', '#ffffff']),
  ...['Parroquia del Corpus Christi', 'Parroquia del Carmen', 'Parroquia de San García Abad', 'Parroquia Santísima Trinidad', 'Iglesia Santa María Micaela', 'Parroquia de San Pedro', 'Parroquia Santa María del Saladillo', 'Parroquia del Espíritu Santo', 'Parroquia María Auxiliadora', 'Parroquia de San José'].map(t => [t, '#efe6d2', '#5a3b22'])];
const H = 72, ROWS = SIGNS.length + 4, points = [], uvs = [], CELL = SIGNS.length; // the last rows: figures and emblems
const atlas = sheet(1024, ROWS * H, c => {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  SIGNS.forEach(([text, back, ink], i) => { if (back) { c.fillStyle = back; c.fillRect(0, i * H, 1024, H) } c.fillStyle = ink; c.font = `800 ${back ? 50 : 66}px Arial, sans-serif`; c.save(); c.translate(512, i * H + H / 2 + 3); c.scale(min(1.7, 970 / c.measureText(text).width), 1); c.fillText(text, 0, 0); c.restore() });
  const y = CELL * H; // 1 to 5 on the doors of the engines
  for (let i = 0; i < 5; i++) { c.fillStyle = '#e9e8e2'; c.fillRect(i * 200, y, 200, 3 * H); c.fillStyle = '#c9c9c3'; for (let k = 0; k < 8; k++) c.fillRect(i * 200, y + k * 27, 200, 2); c.fillStyle = '#e8b21c'; c.font = '700 215px Arial, sans-serif'; c.fillText(String(i + 1), i * 200 + 100, y + 118); c.fillRect(i * 200, y + 20, 200, 9) }
  const e = y + 3 * H; c.fillStyle = '#7d6a3e'; c.beginPath(); c.arc(36, e + 40, 28, 0, 7); c.fill(); c.fillRect(20, e + 2, 32, 14); c.fillStyle = '#c9b06a'; c.beginPath(); c.arc(36, e + 40, 16, 0, 7); c.fill();
  c.fillStyle = '#1f7a4c'; c.fillRect(100, e, 72, 72); c.fillStyle = '#fff'; c.fillRect(126, e + 10, 20, 52); c.fillRect(110, e + 26, 52, 20)
});
function put(x, y, z, nx, nz, w, h, row, rows = 1, u = 0, U = 1) {
  const a = nz * w / 2, b = -nx * w / 2, V = 1 - (row + rows) / ROWS, W = 1 - row / ROWS;
  points.push(x - a, y, z - b, x + a, y, z + b, x + a, y + h, z + b, x - a, y, z - b, x + a, y + h, z + b, x - a, y + h, z - b); uvs.push(u, V, U, V, U, W, u, V, U, W, u, W)
}
const sign = (x, y, z, nx, nz, w, text, k = .1) => put(x, y, z, nx, nz, w, w * k, SIGNS.findIndex(s => s[0] === text));
// Windows set in rows on a wall: [height, how tall, how wide], every `step` m.
function windows(e, level, rows, step, { from = 0, to = e.d, sill = 0xc9c3b4, blind = 0xd9ceb4, skip } = {}) {
  const n = floor((to - from - .6) / step), m = (to - from - n * step) / 2; if (n < 1) return;
  for (const [y, h, w, bars] of rows) for (let i = 0; i < n; i++) {
    const s = from + m + (i + .5) * step; if (skip && skip(s, y)) continue;
    const q = luck(e.x + i, e.z + y), lit = q < .3, P = (a, b, r) => { const p = e.at(a, r); return [p[0], level + b, p[1]] }, pane = (a, A, b, B, r, c, g = 0) => face([P(s + a, y + b, r), P(s + A, y + b, r), P(s + A, y + B, r), P(s + a, y + B, r)], c, g), d = q > .72 ? h : q > .5 ? h * .4 : 0;
    pane(-w / 2 - .12, w / 2 + .12, -.12, h + .12, .05, sill); pane(-w / 2, w / 2, 0, h, .08, lit ? 0x8f8b76 : 0x2c3a43, lit ? .8 : 0);
    if (d) pane(-w / 2, w / 2, h - d, h, .1, blind); else pane(-.03, .03, 0, h, .1, sill); if (bars) for (let b = -w / 2 + .15; b < w / 2; b += .22) pane(b, b + .04, 0, h, .13, 0x23282b)
  }
}
const post = (x, z, h, r = .1, c = GREY) => pipe([x, elevation(x, z) - .4, z], [x, elevation(x, z) + h, z], r, c);
const banner = (x, z, h, kind) => { if (open(x, z, .3, .3)) { flag(x, z, elevation(x, z), h, kind); solidBox(x, z, .3, .3, 0, 'post') } };


// ------------------------------------------------------------ the fire station
{
  const p = at(-1938, 380, 30), DARK = 0x4a4b48, PIER = 0xc4c4be, WHITE = 0xe9e8e2;
  if (p) {
    yard([-1950,328,-1888,378,-1937,436,-1996,395], '#a9a59b', 1.2); yard([-1943,413,-1911,367,-1889,379,-1934,431], '#b8b4a9', 1.3);
    claim(p, 8); const { level: L, top } = nave(p, 7, { wall: 0xb9b8b1, roof: 0xc2c3be, trim: PIER, plinth: null, skin: 0, bay: 0, panes: false, doors: false, windows: 3.3 });
    const f = edgesOf(p).filter(e => e.d > 40 && toward(e, [-1905, 410]) > .5).sort((a, b) => b.d - a.d)[0], n = 9, w = f.d / n, flip = f.at(1)[0] > f.at(f.d - 1)[0], S = i => flip ? f.d - (i + .5) * w : (i + .5) * w;
    const B = (s, r, y, l, h, d, c, g = 0) => { const q = f.at(s, r); block(q[0], L + y, q[1], l, h, d, c, f.a, g) }, on = (s, r, y, W, Z, row, rows, u, U) => { const q = f.at(s, r); put(q[0], L + y, q[1], f.nx, f.nz, W, Z, row, rows, u, U) };
    // From the south-west: engines 5 to 1, two workshops, the way in, offices.
    for (let i = 0; i < n; i++) {
      const s = S(i), dark = i > 4 && i !== 7, c = dark ? DARK : PIER, y = i === 8 ? 8 : 7.3;
      for (const e of [-1, 1]) B(s + e * (w / 2 - .45), .5, -.6, .7, y + .6, 1.6, c); B(s, .5, y - .8, w - .2, .8, 1.6, c);
      if (i < 5) on(s, .1, 0, w - 1.6, 6.2, CELL, 3, (4 - i) * 200 / 1024, ((4 - i) * 200 + 200) / 1024);
      else if (i < 7) { B(s, .02, 0, w - 1.6, 6.4, .12, WHITE); for (const h of [2, 4]) for (const e of [-1, 0, 1]) B(s + e * 1.4, .09, h, 1, .8, .06, 0x36505a) }
      else if (i === 7) { B(s, .02, 0, w - 1.6, 5.2, .12, 0x2b3236); B(s, .3, 5.2, w - 1.6, 1.2, .2, 0x3b3d3b); on(s, .45, 5.35, 3.8, .6, SIGNS.findIndex(e => e[0] === 'BOMBEROS')); for (const e of [-1.3, 1.3]) B(s + e, .1, 0, .1, 5.2, .1, GREY); const l = f.at(s, .8); lampAt(l[0], L + 4.6, l[1]) }
      else { B(s, .02, 0, w - 1.6, 7, .12, WHITE); for (const h of [.9, 2.1, 4.2, 5.4]) for (const e of [-1.2, 1.2]) B(s + e, .09, h, 1.9, .8, .06, 0x5f7f8c) }
      const l = f.at(s, 1.5); lampAt(l[0], L + 6.9, l[1])
    }
    on(S(5.5), .6, 7.45, 27, 2.5, 0); for (let i = 3.4; i < 7.8; i += .7) B(S(i), .35, 7.2, .12, 1.6, .12, GREY);
    for (const [s, h] of [[8, 9], [8.3, 7]]) { const q = f.at(S(s), -4); pipe([q[0], top, q[1]], [q[0], top + h, q[1]], .07, GREY) }
    for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const q = f.at(S(i) , -4 - k * 3.4), a = f.a, P = (s, t, y) => [q[0] + cos(a) * s - sin(a) * t, top + y, q[1] + sin(a) * s + cos(a) * t]; if (insideRing(q[0], q[1], p)) face([P(-2.4, -1.2, .25), P(2.4, -1.2, .25), P(2.4, 1.2, .7), P(-2.4, 1.2, .7)], 0x26344e) }
    // The yard behind, closed by a wall, with the drill tower.
    for (const [x, z, X, Z] of [[-1949, 350, -1981, 395], [-1981, 395, -1963, 406]]) { const d = hypot(X - x, Z - z), a = atan2(Z - z, X - x), mx = (x + X) / 2, mz = (z + Z) / 2; block(mx, L - 1.5, mz, d, 5.2, .3, 0xb9b8b1, a); solidBox(mx, mz, d, .5, a, 'building').rise = 3.7 }
    yard([-1948,351,-1932,363,-1963,404,-1980,394], '#c4b9a4', 1.4);
    { const [x, z] = [-1959, 372], a = f.a; for (let k = 0; k < 4; k++) { block(x, L + k * 3, z, 4.6, .3, 4.6, 0xb0aea6, a); for (const i of [-2, 2]) for (const j of [-2, 2]) block(x + cos(a) * i - sin(a) * j, L + k * 3, z + sin(a) * i + cos(a) * j, .4, 3, .4, 0x9c9a92, a) } block(x, L + 12, z, 5, .4, 5, 0xb3231d, a); solidBox(x, z, 4.6, 4.6, a, 'building').rise = 12.4 }
    // Three engines out on the apron, in the yellow of the Consorcio.
    const engine = (x, z, a, ladder) => {
      if (!open(x, z, 3, .4)) return; const y = elevation(x, z), u = cos(a), v = sin(a), P = (s, t) => [x + u * s - v * t, z + v * s + u * t], K = (s, t, h, l, H, d, c, g = 0) => { const q = P(s, t); block(q[0], y + h, q[1], l, H, d, c, a, g) }, Y = 0xe6cf1d;
      K(-.3, 0, .55, 7.4, .4, 2.2, 0x2a2c2c); K(2.6, 0, .75, 1.9, 2.05, 2.4, Y); K(2.6, 0, 1.75, 1.95, .8, 2.44, 0x27343c); K(3.56, 0, 1.7, .06, .95, 2.1, 0x27343c); K(3.58, 0, .8, .1, .5, 2.4, 0x3a3c3c); K(2.6, 0, 2.55, 1.8, .3, 2.3, Y);
      K(-1.2, 0, .85, 5.2, 2, 2.44, Y); for (const s of [-2.8, -1.2, .4]) K(s, 0, 1, 1.35, 1.35, 2.48, 0xb9bdbb); K(-1.2, 0, 2.5, 5.2, .14, 2.5, 0xb3231d); K(-.4, 0, .82, 7, .1, 2.5, 0xb3231d); K(2.7, 0, 2.86, .5, .22, 1.7, 0x2f6fd0, .6);
      for (const s of [2.5, -1.9, -3]) for (const t of [-1.08, 1.08]) for (const [r, c, o] of [[.5, 0x1d1f20, 0], [.24, 0xb9bdbb, .03]]) { const A = P(s, t - .16 - o), C = P(s, t + .16 + o); pipe([A[0], y + .5, A[1]], [C[0], y + .5, C[1]], r, c) }
      if (ladder) { for (const t of [-.4, .4]) { const A = P(-3.6, t), C = P(3.9, t); pipe([A[0], y + 3, A[1]], [C[0], y + 3.5, C[1]], .07, 0xd9dcd8) } for (let s = -3.4; s < 3.9; s += .5) { const A = P(s, -.4), C = P(s, .4), h = y + 3 + (s + 3.6) / 15; beam([A[0], h, A[1]], [C[0], h, C[1]], .06, 0xd9dcd8) } K(4.2, 0, 3.1, .8, 1, 1.4, 0xd9dcd8) }
      for (const e of [-1, 1]) { const q = P(-1.2, 1.27 * e); put(q[0], y + 2.36, q[1], -v * e, u * e, 2.6, .28, SIGNS.findIndex(e => e[0] === 'BOMBEROS')) } solidBox(x, z, 7.6, 2.5, a, 'vehicle')
    };
    for (const [i, l] of [[1, 0], [2, 1], [4, 0]]) { const q = f.at(S(i), 8.5); engine(q[0], q[1], atan2(f.nz, f.nx), l) }
    for (const s of [2, f.d / 2, f.d - 2]) { const q = f.at(s, 27); if (open(q[0], q[1], .3, .5)) { post(q[0], q[1], 9); lampAt(q[0], elevation(...q) + 9, q[1]); solidBox(q[0], q[1], .3, .3, 0, 'post') } }
    for (const [i, k] of ['spain', 'andalucia'].entries()) { const q = f.at(S(8) , 5 + i * 3); banner(q[0], q[1], 8, k) }
  }
}

// --------------------------------------------------------- the police station
{
  const p = at(-1343, -3028, 25), q = at(-1367, -3011, 12), CONCRETE = 0xb4b2a9, look = { wall: CONCRETE, roof: 0xa3a197, trim: 0x9c9a90, plinth: 0x9a978d, skin: 0, bay: 0, panes: false, doors: false };
  for (const k of [p, q]) if (k) {
    claim(k, 8.4); const { level: L, top } = nave(k, 8, look); for (const e of edgesOf(k)) if (e.d > 5) windows(e, L, [[1.3, 1.5, 2.3, 1], [4.9, 1.5, 2.3]], 3.1, { sill: 0x8f8d84, blind: 0xc9c7bd });
    const c = dim(k); for (let i = 0; i < 5; i++) { const x = c.x + 26 * (luck(i, 3) - .5), z = c.z + 26 * (luck(3, i) - .5); if ([[-2, -2], [2, -2], [2, 2], [-2, 2]].every(([a, b]) => insideRing(x + a, z + b, k))) block(x, top, z, 2.6, 1.5, 1.8, 0xb9bcb8, -.78) }
  }
  if (p) {
    for (const [x, z] of [[-1352, -3030], [-1349, -3026], [-1346, -3031], [-1351, -3035]]) if (open(x, z, .6, -9)) tree(x, z, 'palm', luck(x, z));
    // Porch over the way in, on the side of the avenue.
    const f = edgesOf(p).filter(e => e.d > 5 && toward(e, [-1300, -3040]) > .3).sort((a, b) => b.mx - a.mx)[0];
    if (f) { const m = f.at(f.d / 2, 2.4), y = elevation(...m); block(m[0], y + 3.4, m[1], min(f.d, 9), .5, 4.8, 0xc3c1b8, f.a); for (const s of [-3, 3]) { const c = f.at(f.d / 2 + s, 4.3); if (roadGap(...c) < .3) continue; block(c[0], y - .5, c[1], .4, 4, .4, CONCRETE, f.a); solidBox(c[0], c[1], .4, .4, f.a, 'post') } const g = f.at(f.d / 2, .16); block(g[0], y, g[1], 4, 2.8, .2, 0x35464e, f.a, .3); lampAt(m[0], y + 3.3, m[1]); const s = f.at(f.d / 2, 4.86); block(s[0], y + 3.3, s[1], 6.4, .8, .1, 0x1d3f77, f.a) }
  }
  // The long wall with the name, by the gate, and the flag.
  const wall = (x, z, a, w) => { const y = elevation(x, z), nx = -sin(a), nz = cos(a), F = nx * (-1290 - x) + nz * (-3040 - z) > 0 ? 1 : -1; block(x, y - .6, z, w, 3, .45, 0xe4e2da, a); solidBox(x, z, w, .6, a, 'wall').rise = 2.4; const X = x + nx * F * .26, Z = z + nz * F * .26; sign(X, y + 1.25, Z, nx * F, nz * F, 7, 'COMISARÍA DE POLICÍA', .09); sign(X, y + .55, Z, nx * F, nz * F, 4, 'ALGECIRAS', .11); const s = F * (w / 2 - 1.3); put(X - cos(a) * s, y + .7, Z - sin(a) * s, nx * F, nz * F, 1.2, 1.2, CELL + 3, 1, 0, 72 / 1024); for (const t of [-3, 3]) lampAt(X + cos(a) * t + nx * F * 1.4, y + .3, Z + sin(a) * t + nz * F * 1.4) };
  let best = null; for (let x = -1336; x < -1300; x += 1.5) for (let z = -3075; z < -3034; z += 1.5) for (let a = 0; a < PI; a += PI / 12) { const gaps = [-6, -3, 0, 3, 6].map(s => [x + cos(a) * s, z + sin(a) * s]); if (!gaps.every(g => open(g[0], g[1], .6, .9))) continue; const g = gaps.map(g => roadGap(...g)), s = max(...g) + (max(...g) - min(...g)) * 2 + hypot(x + 1318, z + 3046) * .15; if (!best || s < best[0]) best = [s, x, z, a] }
  if (best) { const [, x, z, a] = best; wall(x, z, a, 13); banner(x + cos(a) * 8.4, z + sin(a) * 8.4, 10, 'spain'); for (const s of [-3, 4]) for (const t of [-3.5, 3.5]) { const X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t; if (hypot(X + 1343, Z + 3028) < hypot(x + 1343, z + 3028) && open(X, Z, .8, 1.5)) { const y = elevation(X, Z); tube(X, y, Z, .16, .14, .8, 0x5a4532, 6); tube(X, y + .7, Z, .8, .95, 3, 0x2f4a30, 8); tube(X, y + 3.7, Z, .95, .08, 4, 0x35523a, 8); solidBox(X, Z, .6, .6, 0, 'post') } } } else console.warn('No room for the police wall')
}

// ---------------------------------------------------------- petrol stations
// canopy ring, shop ring, brand, colour, footprints to clear, seen from
for (const [roof, shop, brand, ink, where, to] of [
  [[-1379,-2372,-1356,-2371,-1357,-2362,-1379,-2363], [-1375,-2362.6,-1360,-2362,-1361,-2347,-1375,-2347], 'VIRAZÓN', 0x1f7a5a, [-1367, -2360], [-1366, -2385]],
  [[-1312,-2209,-1292,-2209,-1292,-2196,-1312,-2196], [-1291.8,-2208,-1282,-2208,-1283,-2194,-1291.8,-2194], 'ALISIO', 0xe0701c, [-1298, -2202], [-1330, -2202]],
  [[-1095,-394,-1087,-395,-1076.5,-383,-1083,-374,-1092,-369], [-1091,-379,-1083,-379,-1084,-374,-1092,-370], 'GASOBAHÍA', 0x1d4f86, [-1086, -384], [-1088, -400]],
  [[-1210,1957.7,-1204,1952,-1188,1974,-1195.5,1979.5], [-1197,1953.5,-1189,1949,-1180.5,1960.4,-1188.5,1965.5], 'VIRAZÓN', 0x1f7a5a, [-1197, 1963], [-1178, 1978]],
  [[-2790.8,-3092.5,-2783.4,-3088.4,-2787.1,-3080,-2794,-3084], null, 'GASOBAHÍA', 0x1d4f86, null, [-2770, -3075]],
  [[-1388.5,-2091,-1367,-2091.5,-1367,-2084,-1388.5,-2083.5], [-1402,-2090,-1391,-2090,-1391,-2083.7,-1402,-2083.7], 'GASOBAHÍA', 0x1d4f86, [-1375, -2088], [-1396, -2075]],
  [[-2064,-3669,-2039,-3669.5,-2039,-3661.5,-2064,-3661], null, 'GASOBAHÍA', 0x1d4f86, null, [-2050, -3680]],
  [[-2265,-3316.4,-2270.4,-3319,-2279,-3302.2,-2273.4,-3299.6], [-2287,-3321,-2280,-3318.5,-2285,-3296,-2289,-3297], 'GASOBAHÍA', 0x1d4f86, [-2275, -3308], [-2262, -3308]]]) {
  if (where) { const p = at(...where, 22); if (p) clear(p) }
  const c = dim(roof), es = edgesOf(roof), g = max(...es.map(e => elevation(e.x, e.z))), y = g + 4.7; yard(roof, '#b3b0a6', 1.5);
  if (shop) { claim(shop, 0); localObstacle(shop, 'building', 4).rise = 4; const { level: L } = nave(shop, 3.7, { wall: 0xe2dfd4, roof: 0xb9bab4, trim: ink, plinth: null, skin: 0, bay: 0, panes: false, doors: false }), f = edgesOf(shop).filter(e => e.d > 6).sort((a, b) => toward(b, to) - toward(a, to))[0], m = f.at(f.d / 2, .1), gy = max(L, elevation(...m)); block(m[0], gy, m[1], f.d * .8, 2.5, .16, 0x4c636c, f.a, .35); for (let s = f.d * .12; s < f.d * .9; s += 1.6) { const q = f.at(s, .2); block(q[0], gy, q[1], .08, 2.5, .08, 0xe0e3e1, f.a) } const q = f.at(f.d / 2, .22); sign(q[0], gy + 2.7, q[1], f.nx, f.nz, min(f.d * .7, 7), 'TIENDA · CAFÉ · PAN') }
  const ring = roof.length === 8 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2], [0, 2, 3], [0, 3, 4]], P = (i, h) => [roof[i * 2], h, roof[i * 2 + 1]];
  for (const t of ring) { face(t.map(i => P(i, y + .85)), 0xc6c8c4); face(t.map(i => P(i, y)), 0xe4e6e3) }
  for (const e of es) { block(e.mx, y, e.mz, e.d + .2, .9, .16, ink, e.a); block(e.mx, y - .02, e.mz, e.d + .3, .12, .22, 0xf0f0ea, e.a); const q = e.at(e.d / 2, .1); if (e.d > 7) sign(q[0], y + .12, q[1], e.nx, e.nz, min(6.4, e.d * .7), brand) }
  // Pumps under it, in line, away from the shop.
  const e = [...es].sort((a, b) => b.d - a.d)[0], n = max(1, Math.round(e.d / 9)), s0 = shop ? dim(shop) : c;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, x = c.x + cos(e.a) * t * e.d * .92 , z = c.z + sin(e.a) * t * e.d * .92; if (shop && insideRing(x, z, shop) || insideBuilding(x, z, g + .5) || !insideRing(x, z, roof) || to[1] === -3680 && roadGap(x, z) < .8) continue; const h = elevation(x, z), a = e.a; block(x, h - .3, z, 4.4, .48, 1.3, 0xb9b6ac, a); block(x, h + .15, z, .5, y - h, .5, 0xe4e6e3, a); for (const s of [-1.3, 1.3]) { const X = x + cos(a) * s, Z = z + sin(a) * s; block(X, h + .18, Z, .9, 1.75, .6, 0xe9e8e2, a); block(X, h + 1.25, Z, .7, .4, .64, 0x2a3438, a); block(X, h + 1.93, Z, 1, .22, .66, ink, a) } solidBox(x, z, 4.4, 1.2, a, 'wall'); lampAt(x + 1.8 * sin(a), y - .1, z - 1.8 * cos(a)) }
  // Price sign by the road.
  let best = null; for (let i = 0; i < 40; i++) { const x = c.x + cos(i * PI / 20) * 19, z = c.z + sin(i * PI / 20) * 19; if (open(x, z, 1.2, .5) && hypot(x - s0.x, z - s0.z) > 9) { const r = roadGap(x, z); if (!best || r < best[0]) best = [r, x, z, i * PI / 20] } }
  if (best) { const [, x, z, a] = best, h = elevation(x, z); block(x, h - .4, z, 2.4, 6.4, .5, 0xe9e8e2, a); block(x, h + 4.6, z, 2.5, 1.5, .56, ink, a); for (const k of [-1, 1]) { sign(x - sin(a) * .3 * k, h + 5.1, z + cos(a) * .3 * k, -sin(a) * k, cos(a) * k, 2.3, brand, .2); for (let j = 0; j < 3; j++) block(x - sin(a) * .26 * k, h + 1.4 + j, z + cos(a) * .26 * k, 1.7, .6, .06, 0x23282b, a) } lampAt(x, h + 6.2, z); solidBox(x, z, 2.4, .6, a, 'wall') }
}

// ------------------------------------ schools, health centres and parishes
const doors = [], taken = new Set();
function named(x, z, text, kind, r = 85) {
  let best = null;
  // A school deep inside its own plot has its door far from any street, and a
  // church or a hall may be taller than its storeys say.
  const close = buildings.filter(([, p]) => hypot(p[0] - x, p[1] - z) <= r + 60);
  for (const [reach, over] of [[34, 0], [60, 0], [34, 6], [60, 6]]) if (!best) for (const [h, p] of close) {
    const c = dim(p), d = hypot(c.x - x, c.z - z); if (d > r || c.area < (kind === 'school' ? 260 : 90) || h < 3 || h > (r < 61 && kind === 'school' ? 14 : 10.5) + over || taken.has(p)) continue;
    for (const e of edgesOf(p)) { if (e.d < 5) continue; const m = e.at(e.d / 2, 2.2), g = roadGap(...m); if (g < .3 || g > reach || insideBuilding(m[0], m[1], elevation(...m) + .5)) continue; const s = d * (kind === 'school' ? 1 : 2) + g * 1.2 - min(e.d, 20) * .8 - min(c.area, 1500) / (kind === 'school' ? 40 : 60); if (!best || s < best.s) best = { s, e, h, p } }
  }
  if (!best) { console.warn('No building for', text); return }
  taken.add(best.p); const { e, h } = best, m = e.at(e.d / 2, .42), y = max(elevation(...e.at(e.d / 2, .6)), elevation(...e.at(e.d * .3, .6)), elevation(...e.at(e.d * .7, .6))), w = min(e.d * .8, 8.4), top = min(h - 1, 3.5), a = e.a, L = (s, q, H, l, k, d, c, g) => { const v = e.at(e.d / 2 + s, q); block(v[0], y + H, v[1], l, k, d, c, a, g) };
  const far = [14, 11, 8, 6, 4].find(q => { const v = e.at(e.d / 2, q); return !insideBuilding(v[0], v[1], elevation(...v) + 1) }) || 3; doors.push([text, ...e.at(e.d / 2, far), e.mx, e.mz]); L(0, .2, top - .12, w + .3, w * .1 + .24, .4, 0x8f9391); sign(m[0], y + top, m[1], e.nx, e.nz, w, text); const l = e.at(e.d / 2, .8); lampAt(l[0], y + top + w * .1 + .3, l[1]);
  L(0, .06, 0, 2.6, 2.5, .1, kind === 'parish' ? 0x5a3b22 : 0x3d5a62, kind === 'parish' ? 0 : .25); if (kind !== 'parish') { L(0, .14, 0, .08, 2.5, .06, 0xe0e3e1); L(0, .8, 2.6, 3.6, .16, 1.5, 0xc9ccc8) }
  if (kind === 'school') for (const [i, k] of ['andalucia', 'spain', 'eu'].entries()) { const q = e.at(e.d / 2 + 3.4 + i * 1.3, 1.6); banner(q[0], q[1], 6, k) }
  if (kind === 'health') { const q = e.at(e.d / 2 - w / 2 + .5, .42); put(...[q[0], y + top + w * .1 + .3, q[1]], e.nx, e.nz, 1.2, 1.2, CELL + 3, 1, 100 / 1024, 172 / 1024) }
  if (kind === 'parish') { // a belfry of one bell over the door
    const H = y + h - .4, q = e.at(e.d / 2, -.5); for (const s of [-1.1, 1.1]) L(s, -.5, h - .5, .6, 2.6, .7, 0xe9e2d0); L(0, -.5, h + 2.1, 3.2, .6, .8, 0xe9e2d0); L(0, -.5, h - .8, 3.4, .5, .9, 0xe9e2d0); tube(q[0], H + .9, q[1], .5, .2, .8, 0x6b5a33, 9); L(0, -.5, h + 2.7, .12, 1.5, .12, 0x2b2d2f); L(0, -.5, h + 3.6, .8, .12, .12, 0x2b2d2f) }
  // A school playground on the nearest clear and level ground, unless its own
  // courts are on the map.
  if (kind !== 'school' || courts.some(c => hypot(c.x - m[0], c.z - m[1]) < 95)) return;
  const c = { x: e.mx, z: e.mz }; let spot = null;
  for (let R = 16; R < 62 && !spot; R += 4) for (let i = 0; i < 28 && !spot; i++) for (const t of [a, a + PI / 2]) {
    const X = c.x + cos(i * PI / 14) * R, Z = c.z + sin(i * PI / 14) * R, ys = []; let ok = true;
    for (let s = -14; ok && s <= 14; s += 4.6) for (let q = -8; ok && q <= 8; q += 4) { const u = X + cos(t) * s - sin(t) * q, v = Z + sin(t) * s + cos(t) * q; ok = open(u, v, 1, 1) && !insideBuilding(u, v, elevation(u, v) + .5); ys.push(elevation(u, v)) }
    if (ok && max(...ys) - min(...ys) < 1.6) { spot = [X, Z, t]; break }
  }
  if (!spot) return; const [X, Z, t] = spot, V = (s, q) => [X + cos(t) * s - sin(t) * q, Z + sin(t) * s + cos(t) * q], line = (s, q, S, Q) => { const d = hypot(S - s, Q - q), u = (S - s) / d * .06, v = (Q - q) / d * .06; yard([V(s - v, q + u), V(S - v, Q + u), V(S + v, Q - u), V(s + v, q - u)].flat(), '#eeece2', 2.6) };
  yard([V(-15, -9), V(15, -9), V(15, 9), V(-15, 9)].flat(), '#a7a297', 2.4); yard([V(-13, -7), V(13, -7), V(13, 7), V(-13, 7)].flat(), luck(x, z) < .5 ? '#7f5a4b' : '#5f7a68', 2.5);
  for (const k of [[-13, -7, 13, -7], [13, -7, 13, 7], [13, 7, -13, 7], [-13, 7, -13, -7], [0, -7, 0, 7], [-13, -3, -8, -3], [-8, -3, -8, 3], [-8, 3, -13, 3], [13, -3, 8, -3], [8, -3, 8, 3], [8, 3, 13, 3]]) line(...k);
  for (const s of [-13.3, 13.3]) { for (const q of [-1.5, 1.5]) { const v = V(s, q), g = elevation(...v); pipe([v[0], g, v[1]], [v[0], g + 2, v[1]], .06, 0xe9e8e2) } const v = V(s, 0), A = V(s, -1.5), B = V(s, 1.5), g = elevation(...v); pipe([A[0], elevation(...A) + 2, A[1]], [B[0], elevation(...B) + 2, B[1]], .06, 0xe9e8e2); const k = V(s * 1.05, 0); pipe([k[0], g, k[1]], [k[0], g + 3.6, k[1]], .08, GREY); block(v[0], g + 2.8, v[1], .08, 1.1, 1.8, 0xf0eee6, t); solidBox(v[0], v[1], .3, 3, t, 'wall') }
}
// Points from the schools of OpenStreetMap, set on the main building over the
// orthophoto; the fourth number narrows the search where houses stand close by.
for (const [x, z, t, r] of [[-138, 2243, 'CEIP Caetaria'], [-969, -332, 'CEIP General Castaños'], [-606, 1212, 'CEIP Juan Sebastián Elcano'], [-653, -2106, 'CEIP Mediterráneo'], [-1548, -835, 'CEIP Puerta del Mar', 40], [-890, 2640, 'CEIP San García'],
  [-957, 3137, 'CEIP Parque del Estrecho', 40], [-1520, -396, 'CEIP Campo de Gibraltar', 32], [-1092, -985, 'CEIP Santa Teresa de Jesús'], [-1058, 1649, 'CEIP Tartessos'], [-1157, -1498, 'CEIP San Bernardo', 32], [-2307, -1200, 'CEIP Blanca de los Ríos', 60],
  [-2250, -1340, 'CEE Virgen de la Esperanza', 45], [-2378, -2017, 'CEIP Adalides', 45], [-722, -1157, 'CEIP Virgen del Mar', 40], [-1087, 695, 'CEIP Virgen del Pilar', 40], [-1201, 821, 'CEIP Andalucía', 40], [-963, 1281, 'CEIP Gloria Fuertes', 45],
  [-1682, 2107, 'CEIP Nuestra Señora de Europa', 45], [-2801, 1257, 'CEIP Los Arcos', 60], [-1244, -2531, 'Colegio La Inmaculada', 45], [-472, 2494, 'Colegio Montecalpe', 45], [149, 2330, 'Colegio Puertoblanco', 45], [-496, 518, 'Colegio San José', 60], [-2007, -2781, 'Colegio Los Pinos', 60], [-575, -3056, 'Colegio Los Milagros', 45],
  [-960, 1345, 'IES Ciudad de Algeciras'], [-964, 1066, 'IES García Lorca', 45], [-1032, -410, 'IES Kursaal', 40], [-2452, -1945, 'IES Las Palomas'], [-790, -2264, 'IES Levante'], [-950, 955, 'IES Saladillo', 45], [-619, -2009, 'IES Torre Almirante'],
  [-760, 311, 'IES Ventura Morón', 32], [-911, -1921, 'IES Bahía de Algeciras'], [-1726, -769, 'IES Baelo Claudia', 45], [-1564, -837, 'IES Isla Verde', 45], [-305, 1629, 'IES El Getares', 50]]) named(x, z, t, 'school', r);
for (const [x, z, t] of [[-1210, -1442, 'Centro de Salud Norte'], [-809, 919, 'Centro de Salud El Saladillo'], [-1494, -213, 'Centro de Salud La Bajadilla'], [-644, 2807, 'Centro de Salud San García'], [-2758, 1436, 'Consultorio El Cobre']]) named(x, z, t, 'health', 60);
for (const [x, z, t] of [[-971, -1100, 'Parroquia del Corpus Christi'], [-802, 282, 'Parroquia del Carmen'], [-29, 2227, 'Parroquia de San García Abad'], [-828, -1955, 'Parroquia Santísima Trinidad'], [-1601, -130, 'Iglesia Santa María Micaela'], [-543, 1114, 'Parroquia de San Pedro'], [-967, 1572, 'Parroquia Santa María del Saladillo'], [-1239, 763, 'Parroquia del Espíritu Santo'], [-1152, 6, 'Parroquia María Auxiliadora'], [-1698, -1334, 'Parroquia de San José']]) named(x, z, t, 'parish', 40);

raiseSheet(points, uvs, panel(atlas, low ? '' : 'c+=t.rgb*t.rgb*lampK*.35;'));
settle();

export { doors };
