import { hub, register } from '../core/hub.js';
import { PI, atan2, floor, hypot } from '../core/network.js';
import { insideRing } from '../core/roam.js';
import { blockedAt } from '../scene/vegetation.js';
import { parkedCars, parked, parkingColors } from '../scene/streets.js';
import { luck, paint, pathOf } from './campo.js';
register({ get aparcamientos() { return aparcamientos } });

// The dirt car park between the bus station and calle Aníbal, where half the
// town leaves its car. Rows, aisles and edges traced on the PNOA orthophoto
// (IGN, CC BY 4.0) in December 2026; which spaces are empty is drawn by lot.
const LOT = [-748, 507, -735, 501, -690, 501, -640, 489, -604, 468, -578, 446, -564, 440, -575, 465, -640, 566, -662, 600, -690, 640, -716, 640, -728, 612, -729, 545, -746, 540];
// Each row: a polyline through the middles of its cars.
const ROWS = [
  [-728, 490, -696, 490, -663, 483], [-657, 467, -629, 461.5, -605, 449, -582, 432],
  [-713, 502.5, -691, 502.5], [-677, 505, -651, 497, -631, 487, -607, 473, -590, 460, -567, 434],
  [-617, 517, -600, 493], [-657, 532, -640, 520, -624, 503], [-655, 521, -642, 512],
  [-697, 507, -697, 534], [-691, 507, -691, 534], [-677, 512, -676, 531],
  [-746, 511, -722, 510], [-731, 539, -702, 541], [-728, 551, -702, 553],
  [-731, 562, -731, 608], [-701, 577, -676, 553], [-679, 586, -652, 550], [-713, 611, -693, 601], [-707, 566, -690, 552]
];
const counts = { cars: 0 };
paint([-752, 436, -560, 644], 3, c => {
  c.fillStyle = '#ab9771'; c.fill(pathOf(LOT));
  c.save(); c.clip(pathOf(LOT));
  // Tyres have packed the aisles; the rest keeps loose earth and puddles.
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#9c896599'; c.lineWidth = 6;
  for (const line of [[-740, 520, -704, 520, -684, 545, -712, 590, -705, 636], [-684, 508, -650, 505, -612, 484, -575, 452], [-668, 540, -640, 530, -610, 500, -592, 472], [-720, 546, -700, 547], [-690, 590, -664, 556]]) c.stroke(pathOf(line, false));
  for (let i = 0; i < 90; i++) {
    const x = -750 + 190 * luck(i, 3), z = 440 + 200 * luck(i, 5);
    c.fillStyle = ['#b8a47d66', '#93805e55', '#85755644'][i % 3];
    c.beginPath(); c.ellipse(x, z, 1 + 5 * luck(i, 7), .6 + 2.4 * luck(i, 11), 3 * luck(i, 13), 0, 7); c.fill()
  }
  c.restore()
});
const clearBefore = hub.keepClear;
hub.keepClear = (x, z) => x > -752 && x < -560 && z > 436 && z < 644 && insideRing(x, z, LOT) || !!clearBefore?.(x, z);
for (const row of ROWS) for (let i = 2; i < row.length; i += 2) {
  const x = row[i - 2], z = row[i - 1], dx = row[i] - x, dz = row[i + 1] - z, d = hypot(dx, dz), a = atan2(dz, dx), n = floor(d / 2.75);
  for (let k = 0; k < n; k++) {
    const t = (k + .5) / n, X = x + dx * t, Z = z + dz * t, q = luck(X, Z);
    if (q < .13 || blockedAt(X, Z, 1.1)) continue;
    const had = parkedCars.length;
    parked(X + luck(Z, X) * .4, Z, a + (q > .55 ? PI : 0) + (luck(X, 9) - .5) * .09, parkingColors[floor(luck(Z, 21) * parkingColors.length)]);
    if (parkedCars.length > had) { hub.standCar(parkedCars.at(-1)); counts.cars++ }
  }
}

const aparcamientos = { counts, LOT };
export { aparcamientos };
