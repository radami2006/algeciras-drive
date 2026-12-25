import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, cos, floor, sin } from '../core/network.js';
import { localObstacle, solidBox } from '../core/roam.js';
import { add, blob, box, cylinder, quad } from '../scene/world.js';
import { blockedAt } from '../scene/vegetation.js';
import { localFrame } from '../scene/landmarks.js';
import { parked, parkedCars, parkingColors } from '../scene/streets.js';
import { bench, luck, paint, roadGap, tree } from './campo.js';
import { taller } from './taller.js';

// The open ground across the dock road from Nerea's yard. It was an empty
// meadow behind a fence. Now the gate is open, boats winter there on stands, nets
// dry on rails and the boys of the quarter have a pitch of beaten earth. The
// outline and the fence are the real ones; what is inside is invented.
const A = .386, U = cos(A), V = sin(A), P = (x, z) => (u, v) => [x + u * U - v * V, z + u * V + v * U];
const boundsOf = (x, z, r) => [x - r, z - r, x + r, z + r], EARTH = '#a58e67';
const PITCH = P(14, 1430), GATE = [-32, 1362], ROAD = [[-15, 1341.5], [-19.3, 1347]]; // by the opening in the car-park wall

paint([-120, 1330, 70, 1465], 5, c => {
  c.strokeStyle = EARTH; c.lineCap = c.lineJoin = 'round';
  // One track from the car park through the gate, forking to the boats and the pitch.
  for (const [w, p] of [[5.4, [...ROAD, GATE, [-38, 1382], [-62, 1392], [-102, 1378]]], [4, [[-38, 1382], [-30, 1404], [-14, 1416]]], [3.4, [[-62, 1392], [-80, 1412], [-100, 1408]]]]) {
    c.lineWidth = w; c.beginPath(); for (const q of p) c.lineTo(...q); c.stroke();
    c.save(); c.strokeStyle = '#94805a'; c.lineWidth = .4; for (const d of [-.8, .8]) { c.beginPath(); for (const q of p) c.lineTo(q[0] + d, q[1] + d * .5); c.stroke() } c.restore()
  }
});
paint(boundsOf(14, 1430, 32), 5.4, c => {
  c.translate(14, 1430); c.rotate(A);
  c.fillStyle = EARTH; c.beginPath(); for (let i = 0; i < 40; i++) { const b = i * PI / 20, q = 1 + .09 * luck(i, 3); c.lineTo(26 * q * Math.sign(cos(b)) * Math.abs(cos(b)) ** .5, 14 * q * Math.sign(sin(b)) * Math.abs(sin(b)) ** .5) } c.fill();
  c.fillStyle = '#94805a'; for (const [u, v, r] of [[-20, 0, 3], [20, 0, 3], [0, 0, 4]]) { c.beginPath(); c.ellipse(u, v, r, r * 1.3, 0, 0, 2 * PI); c.fill() }
  c.strokeStyle = '#e6decb'; c.lineWidth = .1; c.setLineDash([2.2, .7]); c.strokeRect(-22, -11.5, 44, 23); c.beginPath(); c.moveTo(0, -11.5); c.lineTo(0, 11.5); c.stroke(); c.beginPath(); c.arc(0, 0, 3.6, 0, 2 * PI); c.stroke()
});
for (const s of [-1, 1]) {
  const [x, z] = PITCH(s * 22, 0);
  solidBox(x, z, .4, 5.2, A, 'wall');
  add(x, z, detail => localFrame(x, z, A, () => {
    for (const v of [-2.5, 2.5]) cylinder(0, v, 0, .06, 2.1, 0xe4e0d2, 6);
    box(0, 2.04, 0, .12, .12, 5.1, 0xe4e0d2);
    if (detail) for (let i = 0; i <= 10; i++) { const v = -2.5 + i * .5; quad([0, 2.04, v], [0, 2.04, v + .03], [s * 1.3, 0.01, v + .03], [s * 1.3, 0.01, v], 0xd8dbd4) }
  }))
}
bench(...PITCH(-7, 14.2), A + PI); bench(...PITCH(7, 14.2), A + PI);

// Two rows of boats, bows to the south.
const PAINTS = [0xf2efe6, 0x2f6f8f, 0xb5442f, 0xf6f5f0, 0x3f7f5a, 0xe0a93a, 0x1f5a68];
for (let i = 0; i < 11; i++) {
  const row = i < 6 ? 0 : 1, [x, z] = P(-104, 1362)((row ? i - 6 : i) * 8.2 + 2, row ? 38 : 1), kind = [2, 1, 0, 3, 1, 2, 0, 2, 1, 0, 2][i], L = [6.2, 8.4, 5.2, 7.4, 9, 5.8, 5, 6.6, 8, 5.4, 6][i], B = L * .31;
  if (blockedAt(x, z, 3) || roadGap(x, z) < 4) continue;
  const a = A + .08 * (luck(i, 9) - .5);
  solidBox(x, z, B, L, a, 'wall');
  add(x, z, detail => localFrame(x, z, a, () => {
    taller.boat(L, B, .9 + L * .05, PAINTS[i % 7], [0x33383a, 0x7a3428, 0x2c5a78][i % 3], kind, detail);
    for (const s of [-1, 1]) for (const t of [-.2, .26]) box(s * B * .4, 0, t * L, .12, 1, .12, 0x8a6238);
    for (const t of [-.24, .05, .3]) box(0, 0, t * L, .8, .62, .26, 0x8a6238)
  }))
}
// Nets over their rails, pots in piles.
for (let i = 0; i < 4; i++) {
  const [x, z] = P(-60, 1424)(i * 4 - 2, i % 2 * 5), k = [0x2f6b62, 0x2f5f7a, 0x8c4a2f, 0x3f7f5a][i];
  if (blockedAt(x, z, 1)) continue;
  localObstacle([...P(x, z)(0, -3.6), ...P(x, z)(0, 3.6)], 'wall', 1.4);
  add(x, z, detail => localFrame(x, z, A + PI / 2, () => {
    for (const u of [-3.5, 0, 3.5]) box(u, 0, 0, .1, 1.45, .1, 0x8a6238);
    box(0, 1.4, 0, 7.3, .08, .08, 0x8a6238);
    const n = detail ? 8 : 3, w = 6.6 / n;
    for (let j = 0; j < n; j++) for (const s of [-1, 1]) quad([-3.3 + j * w, 1.48, 0], [-3.3 + (j + 1) * w, 1.48, 0], [-3.3 + (j + 1) * w, .3 + .15 * sin(j * 2 + 2), s * .45], [-3.3 + j * w, .3 + .15 * sin(j * 2), s * .45], k, s > 0 ? 1 : .8)
  }))
}
for (const [u, v] of [[0, 0], [2.2, .6], [1, 2]]) { const [x, z] = P(-74, 1382)(u, v); add(x, z, detail => { for (let j = 0; j < 3; j++) box(x, j * .34 + .01, z, .8, .3, .5, j % 2 ? 0x2f6f8f : 0xb5442f, j * .2); if (detail) blob(x + .9, .2, z, .4, .3, .4, 0x2f6b62, 6) }) }
// A few cars by the gate and trees along the fence.
for (let i = 0; i < 6; i++) {
  const [x, z] = P(-22, 1372)(i * 3, 0); if (i === 2 || blockedAt(x, z, 2)) continue;
  const n = parkedCars.length; parked(x, z, A + PI * (i % 2), parkingColors[floor(luck(i, 7) * parkingColors.length)]);
  if (parkedCars.length > n) hub.standCar(parkedCars.at(-1))
}
for (const [x, z, k] of [[-118, 1432, 'pine'], [-98, 1450, 'wood'], [-78, 1454, 'pine'], [-52, 1458, 'wood'], [-24, 1457, 'pine'], [50, 1408, 'wood'], [66, 1440, 'pine'], [88, 1450, 'wood'], [98, 1420, 'pine'], [74, 1412, 'wood'], [-6, 1385, 'wood'], [24, 1396, 'pine']])
  if (!blockedAt(x, z, 1.5)) tree(x, z, k, luck(x, z));
const free = hub.keepClear;
hub.keepClear = (x, z) => x > -112 && x < 46 && z > 1352 && z < 1458 && elevation(x, z) > 0 && (x < -45 || Math.abs((x - 14) * U + (z - 1430) * V) < 28 || Math.hypot(x - GATE[0], z - GATE[1]) < 16) || !!free?.(x, z);
