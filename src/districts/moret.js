import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, hypot, max, min, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { add, box, cylinder, quad } from '../scene/world.js';
import { ID, planOf, sheet, terrace } from '../scene/barrios.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, fanPalm, grove } from '../scene/vegetation.js';
import { crossingNear } from '../scene/streets.js';
import { cypress, foliageTint } from './paseo.js';
import { luck, paint, pathOf, roadGap } from './campo.js';
import { board } from './virgendelcarmen.js';
register({ get moret() { return moret } });

// The square between calle Segismundo Moret and the Moroccan consulate: grey
// slabs, lawns, tall palms, a clump of round trees, weathering-steel lamps and
// the low stone tourist office. Lawns and trunks were placed on the
// orthophoto of the PNOA (IGN); the rest was seen in December 2026, by eye, in
// Google Street View. Heights are approximate.

// Points are read on a view of the orthophoto, 0.17 m to the unit.
const at = (a, b) => [-525 + a * .17, 250 + b * .17];
const ring = list => { const r = []; for (let i = 0; i < list.length; i += 2) r.push(...at(list[i], list[i + 1])); return r };
const PLAZA = ring([75, 582, 62, 645, 130, 712, 205, 700, 330, 710, 590, 745, 602, 702, 712, 700, 704, 562, 832, 545, 925, 515, 975, 625, 990, 625, 985, 500, 965, 420, 930, 372, 860, 348, 430, 438, 90, 530]);
const LAWNS = [[570, 465, 680, 405, 760, 390, 762, 415, 620, 435, 572, 470], [815, 370, 870, 357, 878, 388, 820, 400], [497, 512, 550, 477, 553, 490, 505, 525], [80, 615, 115, 568, 175, 568, 110, 600, 100, 618], [225, 570, 312, 568, 310, 576, 230, 582], [238, 645, 355, 638, 362, 652, 350, 668, 300, 655, 245, 667], [378, 680, 495, 683, 495, 700, 400, 698], [968, 505, 985, 505, 998, 590, 985, 590]].map(ring);
// The plot beside the hotel, where a block was pulled down.
const PLOT = ring([608, 132, 755, 100, 792, 226, 643, 268]);

const line = (c, p, w, k) => { c.lineWidth = w; c.strokeStyle = k; c.stroke(pathOf(p)) };
paint([-520, 300, -350, 380], 9, c => {
  c.save(); c.beginPath(); const slab = pathOf(PLAZA); c.fillStyle = '#b1b0ab'; c.fill(slab); c.clip(slab);
  c.lineWidth = .07; c.strokeStyle = '#93928d'; c.beginPath();
  for (let k = -200; k < 200; k += 1.4) { c.moveTo(-520, 340 + k); c.lineTo(-350, 303 + k); c.moveTo(-435 + k, 300); c.lineTo(-418 + k, 380) }
  c.stroke(); c.restore();
  for (const p of LAWNS) { c.fillStyle = '#6f8d42'; c.fill(pathOf(p)); line(c, p, .45, '#d2cfc6') }
});
paint([-425, 262, -385, 300], 10, c => { c.fillStyle = '#a39a74'; c.fill(pathOf(PLOT)); c.fillStyle = '#7f8b4c'; for (let i = 0; i < 90; i++) { const x = -423 + luck(i, 3) * 35, z = 266 + luck(5, i) * 32; if (insideRing(x, z, PLOT)) { c.beginPath(); c.ellipse(x, z, .5 + luck(i, 9) * 1.6, .4 + luck(9, i), i, 0, 7); c.fill() } } });

// ------------------------------------------------------- trees and furniture
const inSquare = (x, z) => insideRing(x, z, PLAZA) || insideRing(x, z, PLOT);
const before = hub.keepClear;
hub.keepClear = (x, z) => x > -520 && x < -350 && z > 262 && z < 380 && inSquare(x, z) || !!before?.(x, z);
const PALMS = [455, 485, 450, 510, 480, 490, 490, 520, 465, 530, 350, 515, 370, 545, 400, 545, 290, 540, 580, 490, 600, 480, 625, 455, 655, 445, 635, 485, 665, 480, 690, 480, 715, 460, 740, 440, 770, 435, 735, 475, 785, 400, 795, 430, 830, 430, 895, 410, 933, 408, 810, 500, 850, 490, 877, 480, 670, 535, 705, 530, 735, 525, 765, 525, 585, 560, 615, 555, 540, 560];
const ROUND = [110, 650, 145, 632, 178, 618, 212, 602, 245, 592, 128, 660, 165, 640, 605, 685, 632, 685, 515, 687, 548, 685, 210, 410, 245, 405, 280, 390, 310, 380, 338, 377, 408, 358, 520, 322, 553, 312];
const each = (list, r, f) => { let n = 0; for (let i = 0; i < list.length; i += 2) { const [x, z] = at(list[i], list[i + 1]); if (roadGap(x, z) < .7 || blockedAt(x, z, r)) continue; n++; f(x, z) } return n };
const palms = each(PALMS, .4, (x, z) => { solidCircle(x, z, .3); add(x, z, () => fanPalm(x, z, 8.5 + luck(x, z) * 4.5, luck(z, x) * 6.28, 1)) });
const round = each(ROUND, .4, (x, z) => { solidCircle(x, z, .25); add(x, z, detail => { const first = hub.frontTint.length; grove(x, z, z < 330, 0, detail); foliageTint(first, .74, .86, .7) }) });
// Tall lamps of weathering steel with a bent arm.
const STEEL = 0x5b3a2c, lamps = each([118, 545, 235, 513, 330, 488, 540, 432, 660, 405, 800, 375, 925, 395, 180, 545, 420, 500, 560, 520, 690, 505, 790, 470, 215, 625, 440, 650, 565, 600, 190, 432, 370, 385, 480, 352], .5, (x, z) => {
  solidCircle(x, z, .2); const a = -.23 + (luck(x, z) < .5 ? PI : 0) + luck(z, x) * .7;
  add(x, z, () => localFrame(x, z, a, () => { box(0, -.2, 0, .3, 7.4, .2, STEEL); box(.95, 7, 0, 2.3, .22, .3, STEEL); box(1.35, 6.95, 0, 1.2, .05, .2, 0xefe6c8) }))
});
// Benches of pale stone along the lawns, and a brown kiosk by the round trees.
each([590, 478, 665, 428, 735, 412, 520, 512, 270, 590, 320, 622, 845, 410], .7, (x, z) => { const a = -.25; solidBox(x, z, 3, .6, a); add(x, z, () => { box(x, 0, z, 3, .42, .55, 0xcfcac0, a); box(x, .42, z, 3.1, .08, .65, 0xe0dcd2, a) }) });
each([84, 662], 1.6, (x, z) => { solidBox(x, z, 3, 2.6, -.4); add(x, z, () => localFrame(x, z, -.4, () => { box(0, -.2, 0, 3, 2.7, 2.6, 0x4e3128); box(0, 1.1, 1.31, 2.3, 1.05, .06, 0xc9c0a4); box(0, 2.5, 0, 3.7, .22, 3.3, 0x3b2720) })) });
// Cypresses between hedges in the middle of the street.
let trees = 0;
for (let x = -500, k = 0; x < -385; x += 6.5, k++) {
  const z0 = 338 - (x + 525) * .287; let best = .55, z = 0;
  for (let q = z0 - 7; q < z0 + 7; q += .25) { const g = roadGap(x, q); if (g > best && g < 2.5) { best = g; z = q } }
  if (!z || crossingNear(x, z, 4) || blockedAt(x, z, .3)) continue;
  trees++; const X = x, Z = z; add(X, Z, detail => cypress(X, Z, 0, k % 3 === 1 ? 5.4 : 2.1, detail))
}
// Low yellow wall and wire round the empty plot.
for (let i = 0; i < 8; i += 2) {
  const x = PLOT[i], z = PLOT[i + 1], X = PLOT[(i + 2) % 8], Z = PLOT[(i + 3) % 8], d = hypot(X - x, Z - z), a = atan2(Z - z, X - x), n = Math.ceil(d / 5), w = d / n;
  for (let k = 0; k < n; k++) {
    const mx = x + (X - x) * (k + .5) / n, mz = z + (Z - z) * (k + .5) / n;
    if (roadGap(mx, mz) < .6 || blockedAt(mx, mz, .3)) continue;
    solidBox(mx, mz, w, .3, a);
    add(mx, mz, detail => { box(mx, -.4, mz, w, 1.3, .2, 0xe2b84e, a); if (detail) { box(mx, .9, mz, .06, 1.1, .06, 0x8d9294, a); const u = cos(a) * w / 2, v = sin(a) * w / 2; hub.front([mx - u, .9, mz - v], [mx + u, .9, mz + v], [mx + u, 1.95, mz + v], [mx - u, 1.95, mz - v], 64, 4, 1, 1) } })
  }
}

// White block wall of the empty ground in avenida Villanueva, and the red
// railing of the consulate's yard.
const along = (a, b, h, draw) => {
  const [x, z] = at(...a), [X, Z] = at(...b), d = hypot(X - x, Z - z), t = atan2(Z - z, X - x), n = Math.ceil(d / 5), w = d / n;
  for (let k = 0; k < n; k++) {
    const mx = x + (X - x) * (k + .5) / n, mz = z + (Z - z) * (k + .5) / n;
    if (roadGap(mx, mz) < .5 || blockedAt(mx, mz, .25)) continue;
    solidBox(mx, mz, w, .3, t); add(mx, mz, detail => draw(mx, mz, w, t, h, detail))
  }
};
const blocks = (x, z, w, a, h) => {
  const u = cos(a) * w / 2, v = sin(a) * w / 2;
  // Courses of bare blocks, painted white long ago.
  for (const s of [-1, 1]) for (let y = -.5, k = 0; y < h - .01; y += .4, k++) {
    const X = -sin(a) * .12 * s, Z = cos(a) * .12 * s, top = min(h, y + .37);
    quad([x - u + X, y, z - v + Z], [x + u + X, y, z + v + Z], [x + u + X, top, z + v + Z], [x - u + X, top, z - v + Z], [0xdededa, 0xd6d6d1, 0xe2e2de][k % 3], s > 0 ? 1 : .92);
    quad([x - u + X, top, z - v + Z], [x + u + X, top, z + v + Z], [x + u + X, y + .4, z + v + Z], [x - u + X, y + .4, z - v + Z], 0xb9b8b2, s > 0 ? 1 : .92)
  }
  box(x, h, z, w, .1, .34, 0xb9b8b2, a)
};
const railing = (x, z, w, a, h, detail) => {
  box(x, -.4, z, w, 1, .24, 0xb4594a, a);
  if (detail) for (let k = -w / 2 + .15; k < w / 2; k += .3) box(x + cos(a) * k, .6, z + sin(a) * k, .05, h - .6, .05, 0x9c3a34, a);
  box(x, h, z, w, .07, .08, 0x9c3a34, a)
};
along([338, 713], [420, 716], 3.1, blocks); along([420, 716], [592, 744], 3.1, blocks); along([338, 713], [342, 850], 2.6, blocks);
along([104, 722], [205, 706], 2.1, railing); along([104, 722], [136, 868], 2.1, railing);

// --------------------------------------------------------- the tourist office
const office = buildings.find(b => b[1].length === 10 && insideRing(-447, 356, b[1]))?.[1], under = hub.building;
hub.building = (h, p, detail, style) => {
  if (p !== office) return under(h, p, detail, style);
  terrace(p, 3.1, 0xcdbf9f);
  const plan = planOf(h, p, style), g = elevation(p[0], p[1]);
  for (const e of plan.edges) {
    const P = (t, y, r = 0) => [e.x + e.u * t + e.nx * r, y, e.z + e.v * t + e.nz * r], l = .84 + .16 * e.nx, low = min(elevation(e.x, e.z), elevation(e.x + e.u * e.d, e.z + e.v * e.d)) - g - .5;
    for (let y = low, j = 0; y < 3.2; y = min(3.2, y + .8) + (y + .8 >= 3.2 ? 1 : 0), j++) quad(P(0, y), P(e.d, y), P(e.d, min(3.2, y + .8)), P(0, min(3.2, y + .8)), j % 2 ? 0xc7b795 : 0xbdac8a, l);
    quad(P(0, 3.2, .1), P(e.d, 3.2, .1), P(e.d, 3.45, .1), P(0, 3.45, .1), 0x5b3a2c, l);
    if (e.nz < -.5 && e.d > 12) sheet(P(e.d * .3, .2, .05), P(e.d * .3 + 6, .2, .05), P(e.d * .3 + 6, 2.7, .05), P(e.d * .3, 2.7, .05), ID.corrida, 4, 1, 0xffffff, l)
  }
};
if (office) {
  const e = planOf(3.6, office, 2).edges.filter(e => e.nz < -.5).sort((a, b) => b.d - a.d)[0];
  if (e) board(e, e.d * .72, elevation(office[0], office[1]) + 2.55, 6, .7, 'Oficina de Turismo', ['#f4f5f7', '#2d6fae'], .12)
}

const moret = { palms, round, lamps, trees, office: !!office, PLAZA, LAWNS };
export { moret };
