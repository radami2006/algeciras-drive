import { PI, atan2, buildings, cos, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, localObstacle, solidCircle } from '../core/roam.js';
import { hub } from '../core/hub.js';
import { box, cylinder, quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { tube } from '../scene/waterfront.js';
import { crown } from '../scene/shadetrees.js';
import { palm } from '../scene/vegetation.js';
import { add } from '../scene/world.js';
import { camara } from './camara.js';
import { paint, pathOf, site } from './campo.js';
import { claim, letters, settle } from './naves.js';

// Paseo de Cornisa «Torre del Almirante», south of the Cámara: a walled garden
// bar behind a long sign, a square of terracotta and white bands, steps, and a
// white pergola along the shore path; a second pergola stands further north,
// by the playground. Plan: PNOA orthophoto. Fronts: Google Street View from the
// avenue (December 2026), as a reference only. The name of the bar is invented.
const WHITE = 0xe8e6e0, GREEN = 0x1f5a3c, WOOD = 0x7a6551, GREY = 0x9aa0a0;
const ground = (x, z) => elevation(x, z);
const kiosk = buildings.find(b => Math.abs(b[1][0] + 624.9) < .06 && Math.abs(b[1][1] + 1351.7) < .06);
if (kiosk) { claim(kiosk[1], 3.2); settle() }

// An upright strip along a line, feet and head following the ground.
function run(x, z, X, Z, low, high, color, { light = 1, thick = 0, step = 3 } = {}) {
  const d = hypot(X - x, Z - z), n = max(1, Math.round(d / step)), u = (X - x) / d, v = (Z - z) / d;
  for (let i = 0; i < n; i++) {
    const a = [x + (X - x) * i / n, z + (Z - z) * i / n], b = [x + (X - x) * (i + 1) / n, z + (Z - z) * (i + 1) / n], g = ground(...a), h = ground(...b);
    for (const e of thick ? [-thick / 2, thick / 2] : [0]) quad([a[0] - v * e, g + low, a[1] + u * e], [b[0] - v * e, h + low, b[1] + u * e], [b[0] - v * e, h + high, b[1] + u * e], [a[0] - v * e, g + high, a[1] + u * e], color, e < 0 ? light * .8 : light);
    if (thick) { const e = thick / 2; quad([a[0] + v * e, g + high, a[1] - u * e], [b[0] + v * e, h + high, b[1] - u * e], [b[0] - v * e, h + high, b[1] + u * e], [a[0] - v * e, g + high, a[1] + u * e], color, light * 1.1) }
  }
}
const posts = (x, z, X, Z, gap, high, r, c) => { const n = Math.round(hypot(X - x, Z - z) / gap); for (let i = 0; i <= n; i++) { const a = x + (X - x) * i / n, b = z + (Z - z) * i / n; box(a, ground(a, b) - .2, b, r, high + .2, r, c) } };

// ------------------------------------------------------------- the garden bar
const WEST = [[-651.4, -1365.2], [-645.4, -1350], [-643.4, -1344.4]], SIGN = [-643.4, -1344.4, -637.4, -1341.5], TIP = [-632, -1337.6], EAST = [-625.6, -1348.2];
site(-640, -1350, detail => {
  // White wall that grows towards the square, under green mesh and brushwood.
  for (let i = 0; i < 2; i++) {
    const [a, b] = WEST[i], [c, d] = WEST[i + 1];
    run(a, b, c, d, -.5, .55 + .3 * i, WHITE, { thick: .3 }); run(a + .3, b + .1, c + .3, d + .1, .5, 2.55, 0x9c927c, { light: .95 });
    if (detail) for (let y = .7; y < 2.5; y += .17) run(a + .26, b + .1, c + .26, d + .1, y, y + .03, 0x7e7461);
    posts(a - .1, b, c - .1, d, 2.6, 2.5, .06, GREEN); for (const y of [.8, 1.6, 2.4]) run(a - .1, b, c - .1, d, y, y + .03, GREEN)
  }
  const [x, z, X, Z] = SIGN, g = ground(x, z);
  run(x, z, X, Z, -.5, 1.4, WHITE, { thick: .34 }); quad([x, g + 1.4, z], [X, g + 1.4, Z], [X, g + 3.75, Z], [x, g + 3.75, z], 0x5b4740, 1);
  if (detail) for (let i = 1; i < 26; i++) { const t = i / 26; box(x + (X - x) * t, g + 1.4, z + (Z - z) * t, .03, 2.35, .06, 0x43332e, .45) }
  // Grey gate, then the mesh and glass screen of the terrace on a low wall.
  const L = [X + 2.2, Z + 1.5]; run(X, Z, ...L, .05, 2.2, 0xb9bdbb, { light: .95 }); posts(X, Z, ...L, 1.3, 2.4, .08, GREY);
  for (const [a, b, c, d] of [[...L, ...TIP], [...TIP, ...EAST]]) { run(a, b, c, d, -.5, .6, 0xc4c7c4, { thick: .2 }); posts(a, b, c, d, 1.5, 2.6, .07, GREY); for (const y of [1.3, 1.95, 2.58]) run(a, b, c, d, y, y + .04, GREY); run(a, b, c, d, .6, 2.58, 0x9fb7b2, { light: .5 * 0 + 1 }) }
  // Slatted roof over the counters and the shelter by the sign.
  const roof = (p, h, c, slats) => { const y = ground(p[0], p[1]) + h; quad(...[0, 2, 4, 6].map(i => [p[i], y, p[i + 1]]), c, 1.05); for (let i = 0; i < 8; i += 2) { const j = (i + 2) % 8; quad([p[i], y - .25, p[i + 1]], [p[j], y - .25, p[j + 1]], [p[j], y, p[j + 1]], [p[i], y, p[i + 1]], c, .8); box(p[i], y - h - .3, p[i + 1], .14, h + .2, .14, WOOD) }
    if (detail) for (let k = 1; k < slats; k++) { const t = k / slats, a = [p[0] + (p[2] - p[0]) * t, p[1] + (p[3] - p[1]) * t], b = [p[6] + (p[4] - p[6]) * t, p[7] + (p[5] - p[7]) * t]; quad([a[0], y + .03, a[1]], [a[0] + .12, y + .03, a[1] + .08], [b[0] + .12, y + .03, b[1] + .08], [b[0], y + .03, b[1]], 0x3e3835, 1) } };
  const K = [-626.6, -1350.4, -634.5, -1355.8, -631.7, -1359.8, -623.8, -1354.4], y = ground(-629, -1355);
  for (let i = 0; i < 8; i += 2) { const j = (i + 2) % 8; quad([K[i], y - .8, K[i + 1]], [K[j], y - .8, K[j + 1]], [K[j], y + 3, K[j + 1]], [K[i], y + 3, K[i + 1]], WHITE, [1, .8, .7, .9][i / 2]) }
  roof(K, 3.15, 0x6a605a, 14); roof([-643, -1346.4, -637.4, -1342.8, -633.6, -1348.9, -639.2, -1352.4], 2.75, 0x9b8069, 9);
  box(-640, ground(-640, -1345.6), -1345.6, 4, 1.1, .7, WOOD, .55);
  // Tables on the pale floor.
  if (detail) for (const [a, b] of [[-645.5, -1356], [-645.6, -1359.5], [-642, -1361], [-639.6, -1357.6], [-634.6, -1346], [-631.6, -1343.6]]) { const g = ground(a, b); cylinder(a, b, g, .04, .72, 0x55504a, 6); cylinder(a, b, g + .72, .45, .04, 0xb79a72, 10); for (let k = 0; k < 3; k++) box(a + cos(k * 2.1) * .8, g, b + sin(k * 2.1) * .8, .42, .46, .42, 0x8b7355, k) }
});
const facing = (() => { const [x, z, X, Z] = SIGN, d = hypot(X - x, Z - z); return [-(Z - z) / d, (X - x) / d] })();
{ const [x, z, X, Z] = SIGN, m = [(x + X) / 2 + facing[0] * .2, (z + Z) / 2 + facing[1] * .2], g = ground(x, z);
  letters('EL JARDÍN', m[0], g + 2.1, m[1], ...facing, 4.4, 1.15, '#eef0ea'); letters('PASEO DE CORNISA', m[0] + .5, g + .78, m[1] + .24, ...facing, 4.3, .34, '#8f6a58'); letters('TORRE DEL ALMIRANTE', m[0] + .5, g + .36, m[1] + .24, ...facing, 4.3, .34, '#8f6a58') }
// Tall hedge behind the bar.
const HEDGE = [[-651, -1366], [-645, -1367.6], [-638.5, -1368], [-631, -1364.9], [-624, -1360.6], [-618.6, -1358]];
for (let i = 1; i < HEDGE.length; i++) {
  const [x, z] = HEDGE[i - 1], [X, Z] = HEDGE[i], d = hypot(X - x, Z - z), u = (X - x) / d * .8, v = (Z - z) / d * .8;
  localObstacle([x, z, X, Z], 'wall');
  site((x + X) / 2, (z + Z) / 2, () => {
    const P = (a, b, s, h) => [a - v * s, ground(a, b) + h, b + u * s], n = Math.round(d / 1.2);
    for (const s of [-1, 1]) sheet(P(x, z, s, -.2), P(X, Z, s, -.2), P(X, Z, s, 2.7), P(x, z, s, 2.7), ID.seto, n, 2, 0xffffff, s > 0 ? 1 : .8);
    sheet(P(x, z, -1, 2.7), P(X, Z, -1, 2.7), P(X, Z, 1, 2.7), P(x, z, 1, 2.7), ID.seto, n, 1, 0xffffff, 1.12)
  })
}
for (const [x, z, X, Z] of [[...WEST[0], ...WEST[1]], [...WEST[1], ...WEST[2]], [WEST[2][0], WEST[2][1], ...TIP], [...TIP, ...EAST]]) localObstacle([x, z, X, Z], 'wall');

// ------------------------------------------------------------------ pergolas
// A white frame of slim square columns under a flat rim with open bays.
function pergola(x, z, a, L, W, bays) {
  const u = cos(a), v = sin(a), at = (s, w) => [x + u * s - v * w, z + v * s + u * w];
  let top = -99; for (const s of [0, L / 2, L]) for (const w of [0, W]) top = max(top, ground(...at(s, w))); top += 2.75;
  for (let i = 0; i <= bays; i++) for (const w of [0, W]) solidCircle(...at(L * i / bays, w), .16);
  site(...at(L / 2, W / 2), detail => {
    const beam = (s, w, S, w2, r, h, y = top) => { const p = at((s + S) / 2, (w + w2) / 2); box(p[0], y, p[1], hypot(S - s, w2 - w) + r, h, r, WHITE, S === s ? a + PI / 2 : a) };
    for (const w of [0, W]) beam(0, w, L, w, .26, .34);
    for (let i = 0; i <= bays; i++) { const s = L * i / bays; beam(s, 0, s, W, .3, .34); for (const w of [0, W]) { const p = at(s, w), g = ground(...p); box(p[0], g - .3, p[1], .22, top - g + .3, .22, WHITE, a) }
      if (i < bays) { const n = detail ? 4 : 2; for (let k = 1; k < n; k++) beam(s + L / bays * k / n, 0, s + L / bays * k / n, W, .1, .16, top + .1); const p = at(s + L / bays / 2, W - .7), g = ground(...p); box(p[0], g, p[1], 2.2, .45, .5, 0xc9c5bb, a) } }
  })
}
pergola(-619.9, -1349.2, 2.156, 22, 4.6, 6);
pergola(-545.4, -1441.4, 2.24, 14.5, 5, 4);

// -------------------------------------------------------------------- paving
const SQUARE = [-643.3, -1343.6, -637.4, -1340.8, -632, -1337.2, -625.2, -1347.7, -622.5, -1350, -618.6, -1348.6, -633.2, -1326.8, -637.8, -1321.6, -640.4, -1328];
const BARRED = [-651, -1365, -640, -1367, -624, -1359, -625.6, -1348.2, -632, -1337.6, -643.4, -1344.4], TURF = [-644.5, -1349.4, -642.6, -1353, -636.4, -1355, -627.2, -1349, -632.2, -1338.6, -637, -1342];
const NORTH = [-578, -1409, -570.5, -1418, -559, -1444, -552, -1452, -543.5, -1444, -556, -1424, -567, -1410, -573, -1402];
const inked = (c, p, ink) => { c.fillStyle = ink; c.fill(p) };
const bands = (c, p, x, z, a, gap) => { c.save(); c.clip(p); c.translate(x, z); c.rotate(a); c.strokeStyle = '#d5cfc3'; c.lineWidth = .55; for (let i = -9; i < 10; i++) { c.beginPath(); c.moveTo(i * gap, -50); c.lineTo(i * gap, 50); c.moveTo(-50, i * gap); c.lineTo(50, i * gap); c.stroke() } c.restore() };
const sq = pathOf(SQUARE), bar = pathOf(BARRED), turf = pathOf(TURF), north = pathOf(NORTH);
paint([-655, -1370, -612, -1318], 7, c => {
  inked(c, sq, '#b98e74'); bands(c, sq, -632.6, -1337.3, 2.156, 3.9);
  // Broad steps down to the avenue.
  c.save(); c.clip(sq); c.lineWidth = 5.6; c.strokeStyle = '#bdb7aa'; c.beginPath(); c.moveTo(-645, -1326.5); c.lineTo(-630, -1320); c.stroke(); c.lineWidth = .3; c.strokeStyle = '#8c867b'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-645, -1329 + i * 1.4); c.lineTo(-630, -1323 + i * 1.4); c.stroke() } c.restore();
  inked(c, bar, '#cbc8c0'); inked(c, turf, '#4f7b57')
});
paint([-580, -1455, -540, -1400], 7, c => { inked(c, north, '#b9a78f'); bands(c, north, -556, -1436, 2.24, 4.2) });
// Coloured squares of the exercise stations beside the shore path.
const { pointOn, PATH_E } = camara, STATIONS = [[45, 4.6, '#a86c5c'], [49.4, 4.4, '#cdb693'], [60, 4.4, '#cbab91'], [64.6, 4.8, '#a86c5c'], [69.6, 5, '#b98778'], [96, 5.5, '#a86c5c']];
paint([-622, -1430, -560, -1345], 7, c => { for (const [t, d, ink] of STATIONS) { const p = pointOn(PATH_E, t, 5.2); c.save(); c.translate(p.x, p.z); c.rotate(p.a); c.fillStyle = '#8d877b'; c.fillRect(-d / 2 - .12, -2.7, d + .24, 5.4); c.fillStyle = ink; c.fillRect(-d / 2, -2.6, d, 5.2); c.restore() } });
STATIONS.forEach(([t], i) => { const p = pointOn(PATH_E, t, 5.2); solidCircle(p.x, p.z, .3); site(p.x, p.z, () => { const y = ground(p.x, p.z), h = i % 2 ? 2.2 : 1.1; for (const s of [-.8, .8]) cylinder(p.x + cos(p.a) * s, p.z + sin(p.a) * s, y - .1, .05, h, 0x2f6d9c, 7); box(p.x, y + h - .12, p.z, 1.7, .08, .08, 0xd8b23c, p.a); if (h < 2) box(p.x, y + .45, p.z, 1.5, .07, .4, 0x2f6d9c, p.a) }) });

// --------------------------------------------------------------------- trees
const others = hub.keepClear;
hub.keepClear = (x, z) => x > -655 && x < -540 && z > -1455 && z < -1315 && [SQUARE, BARRED, NORTH].some(r => insideRing(x, z, r)) || !!others?.(x, z);
for (const [x, z, r, h, leaf] of [[-634.6, -1319.8, 4.6, 7.4, 2], [-628.8, -1324.6, 4.8, 8, 2], [-624.6, -1328.4, 4, 8.4, 0], [-636.4, -1329.8, 1.6, 3.6, 0], [-562.6, -1437, 3.8, 6, 2], [-566.6, -1412.6, 2.6, 5, 0]]) { solidCircle(x, z, .34); add(x, z, detail => crown(x, z, r, h, { leaf, detail, clear: leaf === 2 ? .12 : .4, tint: .95 })) }
for (const [x, z, h] of [[-619.4, -1360, 6.4], [-612.6, -1368.4, 5.6], [-634.8, -1362.6, 4.6]]) add(x, z, () => palm(x, z, h));
