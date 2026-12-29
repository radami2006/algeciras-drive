import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideBuilding, insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, box, cylinder, polygon, quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, fanPalm, grove, palm, shrub, tuft } from '../scene/vegetation.js';
import { crossingNear, parkingColors, standing } from '../scene/streets.js';
import { avenueLamp, cypress, foliageTint } from './paseo.js';
import { luck, paint, pathOf, roadGap, site } from './campo.js';
import { board, virgendelcarmen } from './virgendelcarmen.js';
register({ get avenidacarmen() { return avenidacarmen } });

// The ground of avenida Virgen del Carmen: paving, angled bays, planters and
// trees on the town side, the planted median, the long walls, the building
// site that stands still at number 31 and the little square of the letters.
// Seen in December 2026 in Google Street View (google.com/maps, images up to
// 2026) every 25 m on both sides; the order and number of plants, bays and
// planters are approximate.

// Middle line of the southbound carriageway, from the Cámara to the port gate.
const LINE = [-704.3, -1409.4, -699.9, -1407.7, -695.3, -1404.9, -687.5, -1395, -678, -1376.7, -669.9, -1357.4, -663.8, -1338.4, -660.5, -1324.8, -657.3, -1307.4, -655.4, -1288.6, -655.2, -1270.7, -655.8, -1258, -659.2, -1202.2, -668.4, -1069, -672.5, -1020.4, -677.6, -967, -684.1, -900.3, -685.5, -894.6, -688.5, -889.5, -692.8, -885.4, -701.2, -879.9, -704.4, -876, -706.8, -871.6, -708.3, -866.8, -709.1, -861.9, -709, -857.7, -704.5, -847.5, -701.3, -843.6, -697.4, -840.4, -693, -838, -688.1, -836.6, -683.1, -836.1, -678.1, -836.6, -673.3, -838, -668.8, -840.3, -662.8, -841.6, -658.7, -841.1, -654.7, -839.8, -646, -835, -631.9, -824.6, -621.6, -814, -614.9, -806, -595.7, -780.3, -578.5, -755, -564.5, -729.7, -555.2, -708.4, -545.9, -683.4, -531.7, -632.2, -530.8, -626.4, -523.5, -571.6, -521.3, -553.4, -514.2, -492.2, -516, -484.6, -518.8, -478.7, -518.3, -472.2, -514.6, -466.8, -510.7, -460, -509.6, -455.1, -509.7, -429.2, -514, -358.2, -520.6, -266.2, -521.2, -259.6, -523.5, -219.2, -523.3, -190.8, -523.2, -179.5, -522.1, -168.9, -520.4, -153.5, -510.3, -118.1, -497.2, -85.3, -448.7, 4.5, -446.6, 10.4, -445.7, 17.6, -440.8, 22.9, -434.1, 29.6, -430.7, 38.2, -421, 68.2, -408.2, 131.5, -405.2, 146.1, -401.5, 161.2, -397.1, 178.3, -394.6, 190.5, -393.2, 201.6, -389.3, 218.2, -386.4, 230.2, -375.3, 268, -371.3, 275.6, -364.1, 295.9];
const STEP = 1.1, stations = [];
{
  let acc = 0, next = 0;
  for (let i = 2; i < LINE.length; i += 2) {
    const x = LINE[i - 2], z = LINE[i - 1], u = LINE[i] - x, v = LINE[i + 1] - z, d = hypot(u, v);
    for (; next <= acc + d; next += STEP) {
      const t = (next - acc) / d, X = x + u * t, Z = z + v * t, a = -v / d, b = u / d; // a, b: towards the town
      const at = k => [X + a * k, Z + b * k];
      let kerb = 1, deep, sea = 1, far;
      while (roadGap(...at(kerb)) < 0 && kerb < 9) kerb += .1;
      for (deep = kerb; deep < kerb + 26; deep += .3) { const q = at(deep); if (deep > kerb + .6 && roadGap(...q) < 0 || insideBuilding(...q, elevation(...q) + .5)) break }
      const street = roadGap(...at(deep)) < 0;
      while (roadGap(...at(-sea)) < 0 && sea < 9) sea += .1;
      for (far = sea; far < sea + 9 && roadGap(...at(-far)) >= 0;) far += .1;
      stations.push({ x: X, z: Z, a, b, at, kerb, deep, room: deep - kerb, street, sea, gap: far - sea, turn: atan2(b, a), mouth: kerb > 7 })
    }
    acc += d
  }
}
const N = stations.length, clearRun = (i, r, k) => { for (let j = max(0, i - r); j <= min(N - 1, i + r); j++) if (stations[j].mouth || stations[j].room < k) return false; return true };
// Paving reaches the fronts; on open land it is as wide as beside them.
const wide = s => s.room < 25 && !s.street ? s.room : min(s.room, 7.5);

// ------------------------------------------------------------------ greenery
const hedge = (x, y, z, w, h, d, a, id = ID.seto, k = 0xffffff) => {
  const c = cos(a), s = sin(a), P = (u, v, t) => [x + u * c - v * s, y + t, z + u * s + v * c], W = w / 2, D = d / 2;
  for (const [u, v, U, V, l] of [[-W, -D, W, -D, .8], [W, -D, W, D, .92], [W, D, -W, D, 1.05], [-W, D, -W, -D, .86]])
    sheet(P(u, v, 0), P(U, V, 0), P(U, V, h), P(u, v, h), id, max(1, Math.round(hypot(U - u, V - v) / 1.1)), 1, k, l);
  sheet(P(-W, -D, h), P(W, -D, h), P(W, D, h), P(-W, D, h), id, 1, 1, k, 1.12)
};
// A turned shape: radii at growing heights.
const turned = (x, y, z, rings, id, n = 8, k = 0xffffff) => {
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) {
    const [h, r] = rings[j - 1], [H, R] = rings[j], a = i * 2 * PI / n, b = a + 2 * PI / n;
    sheet([x + r * cos(a), y + h, z + r * sin(a)], [x + r * cos(b), y + h, z + r * sin(b)], [x + R * cos(b), y + H, z + R * sin(b)], [x + R * cos(a), y + H, z + R * sin(a)], id, 1, 1, k, .86 + .2 * cos(a - .8))
  }
};
const cone = (x, y, z, h, detail) => turned(x, y, z, detail ? [[0, .95], [h * .1, 1.08], [h * .55, .72], [h * .94, .3], [h, .04]] : [[0, 1], [h, .1]], ID.setoclaro, detail ? 9 : 5);
const ball = (x, y, z, stem, r, id, detail) => {
  cylinder(x, z, y, .09, stem + r * .4, 0x5d4a38, 5);
  turned(x, y + stem, z, detail ? [[0, r * .3], [r * .3, r * .86], [r * .8, r], [r * 1.3, r * .82], [r * 1.65, r * .1]] : [[0, r * .3], [r * .35, r * .88], [r * 1.25, r * .88], [r * 1.65, r * .1]], id, detail ? 9 : 6)
};
const plum = (x, z, detail) => { const first = hub.frontTint.length; grove(x, z, true, .2, detail); foliageTint(first, 1.05, .42, .55) };

// ---------------------------------------------------------------- the median
let beds = 0;
for (let i = 2, k = 0; i < N - 2; i += 2) {
  const s = stations[i];
  if (s.z < -812 || s.z > 190 || s.z > -486 && s.z < -466 || s.mouth || s.gap < .7 || s.gap > 7.5) continue;
  const m = s.sea + s.gap / 2, [x, z] = s.at(-m), len = 2 * STEP;
  if (roadGap(x, z) < .3 || crossingNear(x, z, 3.6) || stations[i - 2].mouth || stations[i + 2]?.mouth) continue;
  // The bed stops where a street or an opening crosses it.
  if (roadGap(...stations[i - 2].at(-m)) < .15 || roadGap(...stations[i + 2].at(-m)) < .15) continue;
  const w = min(4.6, s.gap - .1), south = s.z > 0, q = luck(x, z), slot = k++ % 44, thin = w < 1.35;
  beds++;
  localObstacle([-w / 2, w / 2].flatMap((v, e) => (e ? [STEP, -STEP] : [-STEP, STEP]).flatMap(u => [x + s.a * v + s.b * u, z + s.b * v - s.a * u])), 'kerb');
  const tree = !thin && (south ? slot % 6 === 2 : [9, 14, 22, 31, 37].includes(slot)), lamp = !tree && slot % 11 === 0;
  if (tree || lamp) solidCircle(x, z, lamp ? .12 : .22);
  add(x, z, detail => {
    const A = s.turn, y = .3;
    box(x, -.15, z, w, .45, len + .04, 0xc8c3b6, A);
    box(x, .3, z, w - .34, .03, len + .05, slot > 26 && slot < 31 ? 0xb9b4a6 : 0x5c5a38, A);
    if (lamp) { avenueLamp(x, z, A, 10.4); return }
    if (thin) { if (slot % 2) shrub(x, y - .1, z, .5, .5 + .2 * q, detail); return }
    if (south) {
      // Tall Washingtonias over grasses and agaves.
      if (tree) { fanPalm(x, z, 9 + 3.5 * q, q * 6, .92); return }
      if (slot % 3) tuft(x, y - .05, z, .8 + .4 * q); else shrub(x, y - .1, z, .62, .6, detail);
      return
    }
    if (slot < 4) hedge(x, y, z, min(w - .5, 1.7), 1.25, 1.75, A, slot === 2 ? ID.setoclaro : ID.seto);
    else if (slot >= 5 && slot <= 7) cone(x, y, z, 3 + .3 * q, detail);
    else if (slot === 9 || slot === 31) cypress(x, z, y, 6 + 2 * q, detail);
    else if (slot >= 10 && slot <= 13 && slot % 2 === 0 || slot === 12) ball(x, y, z, 1.2, 1.05, z < -250 && z > -420 ? ID.setopardo : ID.seto, detail);
    else if (slot === 14 || slot === 37) plum(x, z, detail);
    else if (slot === 22) for (const [u, v, h] of [[-.5, .3, 3.4], [.45, -.4, 2.6], [.2, .7, 4.1]]) fanPalm(x + u, z + v, h, u * 9, .55);
    else if (slot >= 17 && slot <= 20) for (const v of [-.6, .1, .7]) { const first = hub.frontTint.length; shrub(x + s.b * v, y - .1, z - s.a * v, .5, .5, detail); foliageTint(first, 1.5, .5, .4) }
    else if (slot >= 33 && slot <= 35) hedge(x, y, z, min(w - .5, 1.5), 1, 1.6, A, ID.seto);
    else if (slot % 3 === 2) { if (detail) for (const v of [-.6, .5]) tuft(x + s.b * v, y - .05, z - s.a * v, .8 + .5 * q) }
    else for (const v of detail ? [-.7, 0, .7] : [0]) shrub(x + s.b * v + s.a * (q - .5) * (w - 1.6), y - .1, z - s.a * v + s.b * (q - .5) * (w - 1.6), .6, .55 + .3 * q, detail)
  })
}

// -------------------------------------------------------------- the town side
const BAYS = [], planters = [], rails = [], town = s => s.z > -841 && s.z < 262 && s.x > -667;
const oranges = [];
for (let i = 3, k = 0, rest = 0; i < N - 3; i++) {
  const s = stations[i];
  // Angled bays from the roundabout of the Ave María to the southern blocks.
  // Those in front of the tower and of the pink court are in paseo.js.
  const zone = s.z > -834 && s.z < -774 || s.z > -541 && s.z < -487 || s.z > -462 && s.z < -24;
  if (!zone || rest-- > 0 || !clearRun(i, 5, 6.6) || s.z > -186 && s.z < -136) continue;
  const [x, z] = s.at(s.kerb + 2.55), yaw = s.turn + 1.0;
  if (crossingNear(...s.at(s.kerb), 6) || [-3, 0, 3].some(u => roadGap(x - s.b * u, z + s.a * u) < .9)) continue;
  if (blockedAt(x, z, 1.2)) { rest = 1; continue }
  k++;
  if (k % 9 === 5) {
    // A planter between two groups of cars.
    planters.push([x, z, s]); solidBox(x, z, 4, 1.5, s.turn, 'wall'); rest = 1; oranges.push([x, z]); continue
  }
  rest = 2;
  BAYS.push([x, z, yaw, s]);
  if (luck(x, z) < .86) standing(x, z, yaw + (k % 7 === 3 ? PI : 0), parkingColors[(k * 5 + (k >> 2)) % parkingColors.length])
}
for (const [x, z, s] of planters) add(x, z, detail => {
  box(x, -.1, z, 4.2, .32, 1.7, 0xd9b64a, s.turn); box(x, .2, z, 3.9, .04, 1.4, 0x5c4a34, s.turn);
  hedge(x, .2, z, 3.7, .75, 1.15, s.turn);
  const first = hub.frontTint.length; grove(x + s.a * .4, z + s.b * .4, true, 0, detail); foliageTint(first, .8, .95, .7)
});
// Orange trees along the pavement, black rails where nobody parks.
for (let i = 4; i < N - 4; i += 2) {
  const s = stations[i];
  if (!town(s) || !clearRun(i, 2, 3.4)) continue;
  const bays = BAYS.some(b => hypot(b[0] - s.at(s.kerb + 2.5)[0], b[1] - s.at(s.kerb + 2.5)[1]) < 3.4), off = bays ? 5.7 : 1.5;
  if (i % 8 === 0 && s.room > off + 1.4) {
    const [x, z] = s.at(s.kerb + off);
    if (roadGap(x, z) > .8 && !blockedAt(x, z, 1.6) && !oranges.some(o => hypot(o[0] - x, o[1] - z) < 5)) {
      oranges.push([x, z]); solidCircle(x, z, .16);
      const bare = s.z > 60 && luck(x, z) < .5;
      add(x, z, detail => {
        box(x, -.03, z, 1.1, .06, 1.1, 0x5c4a34, s.turn);
        const first = hub.frontTint.length; grove(x, z, true, 0, detail); foliageTint(first, bare ? .95 : .78, bare ? .86 : .95, .68)
      })
    }
  }
  if (bays || planters.some(p => hypot(p[0] - s.x, p[1] - s.z) < s.kerb + 5) || i % 2) continue;
  const [x, z] = s.at(s.kerb + .4);
  const corner = [-7, -5, 5, 7].some(j => stations[i + j]?.mouth);
  if (!(corner || s.z > 20 && s.z < 190 || s.z < -790) || crossingNear(x, z, 5) || [-1.2, 0, 1.2].some(u => roadGap(x - s.b * u, z + s.a * u) < .15) || blockedAt(x, z, .3)) continue;
  rails.push([x, z, s])
}
for (const [x, z, s] of rails) {
  solidBox(x, z, .12, 2.1, s.turn, 'wall');
  add(x, z, detail => localFrame(x, z, s.turn, () => {
    const k = 0x23282a;
    for (const v of [-1, 1]) box(0, 0, v, .05, 1, .05, k);
    for (const h of [.2, .92]) box(0, h, 0, .045, .045, 2.1, k);
    if (detail) for (let v = -.8; v < .9; v += .2) box(0, .2, v, .022, .74, .022, k)
  }))
}
// Municipal containers where they stand.
for (const [cz, kinds] of [[-806, [0xe2c229, 0x4b5257, 0x2a5fa8]], [-746, [0x4b5257, 0xe2c229, 0xc7472f]], [-116, [0x2f7d4c, 0xc23a2c, 0x6a7074]], [-66, [0x5b6166, 0x5b6166, 0x5b6166]], [-386, [0x4b5257, 0xe2c229]]]) {
  const s = stations.reduce((p, q) => Math.abs(q.z - cz) < Math.abs(p.z - cz) && q.z > -830 ? q : p), [x, z] = s.at(s.kerb + 5.6);
  if (blockedAt(x, z, .8) || s.room < 7.4) continue;
  solidBox(x, z, 1.2, kinds.length * 1.7, s.turn, 'wall');
  add(x, z, detail => localFrame(x, z, s.turn, () => kinds.forEach((k, i) => {
    const v = (i - (kinds.length - 1) / 2) * 1.7;
    box(0, .12, v, 1.1, 1.2, 1.45, k); box(0, 1.32, v, 1.2, .2, 1.52, k === 0x4b5257 || k === 0x5b6166 ? 0x33383b : k);
    if (detail) box(.56, .95, v, .03, .2, .8, 0x1c1f20)
  })))
}

// ------------------------------------------------------------------- paint
paint([-700, -845, -355, 300], 9, c => {
  c.save(); c.lineJoin = 'round';
  const strips = [];
  let run = null;
  for (let i = 0; i < N; i++) {
    const s = stations[i];
    if (!town(s) || s.mouth || s.room < 1.2) { run = null; continue }
    if (!run || run.south !== s.z > 20) strips.push(run = { south: s.z > 20, list: run && run.south !== s.z > 20 ? [stations[i - 1]] : [] });
    run.list.push(s)
  }
  for (const { south, list } of strips) {
    if (list.length < 2) continue;
    const near = list.flatMap(s => s.at(s.kerb + .12)), far = list.toReversed().flatMap(s => s.at(s.kerb + wide(s) + .4));
    // Grey slabs with darker bands; brick from the little roundabout on.
    const path = pathOf([...near, ...far]);
    c.save(); c.clip(path); c.fillStyle = south ? '#b38a74' : '#aaa59b'; c.fill(path);
    c.lineWidth = .09; c.strokeStyle = south ? '#94705c' : '#8f8a80';
    c.beginPath(); list.forEach((s, i) => { if (i % 2) return; c.moveTo(...s.at(s.kerb)); c.lineTo(...s.at(s.kerb + wide(s) + .4)) }); c.stroke();
    for (let k = 1; k < 9; k += 1.1) { c.beginPath(); for (const s of list) c.lineTo(...s.at(s.kerb + k)); c.stroke() }
    c.lineWidth = .32; c.strokeStyle = south ? '#cdb9a6' : '#8b7f78'; for (const k of [.3, 5.2]) { c.beginPath(); for (const s of list) c.lineTo(...s.at(s.kerb + k)); c.stroke() }
    c.restore()
  }
  // The bays: asphalt, white lines, and yellow along the kerbs of the islands.
  for (const [x, z, , s] of BAYS) { c.save(); c.translate(x, z); c.rotate(s.turn); c.fillStyle = '#6f6f6e'; c.fillRect(-2.8, -2.1, 5.2, 4.2); c.restore() }
  for (const [x, z, yaw] of BAYS) { c.save(); c.translate(x, z); c.rotate(yaw); c.fillStyle = '#dcdad0'; c.fillRect(-1.42, -2.45, .11, 4.9); c.restore() }
  c.restore()
});

// ----------------------------------------------- lawn before the first blocks
const LAWN = [];
for (let i = 2; i < N; i++) { const s = stations[i]; if (s.z > -1294) break; if (s.street && s.room > 6) LAWN.push(s) }
paint([-740, -1420, -640, -1285], 9, c => {
  if (LAWN.length < 3) return;
  c.fillStyle = '#6d8c45'; c.fill(pathOf([...LAWN.flatMap(s => s.at(s.kerb + 2.4)), ...LAWN.toReversed().flatMap(s => s.at(s.deep - 2.7))]));
});
// Cars at an angle along the side street, all the way.
for (let i = 3, k = 0; i < LAWN.length - 3; i += 3, k++) {
  const s = LAWN[i], [x, z] = s.at(s.deep - 2.4);
  if (crossingNear(x, z, 5) || blockedAt(x, z, 1.1) || luck(x, z) > .85) continue;
  standing(x, z, s.turn + 2.1, parkingColors[(k * 7 + 2) % parkingColors.length])
}
LAWN.forEach((s, i) => {
  if (i % 9 === 4) {
    const [x, z] = s.at(s.kerb + 4.4 + (i % 2) * 1.2);
    if (!blockedAt(x, z, 2.5) && roadGap(x, z) > 2) { solidCircle(x, z, .45); add(x, z, detail => { const first = hub.frontTint.length; grove(x, z, false, 0, detail); grove(x + .9, z - .7, false, .9, detail); foliageTint(first, .74, .82, .7) }) }
  }
});

// ------------------------------------------------------------------ the walls
// Cream wall with a course of open brick, between the barracks and the towers.
const CREAM = 0xe6d3a4;
const wallRun = (points, height, k, lattice) => {
  for (let i = 2; i < points.length; i += 2) {
    const ax = points[i - 2], az = points[i - 1], d = hypot(points[i] - ax, points[i + 1] - az), n = max(1, Math.round(d / 4)), a = atan2(points[i + 1] - az, points[i] - ax);
    for (let j = 0; j < n; j++) {
      const x = ax + cos(a) * d * (j + .5) / n, z = az + sin(a) * d * (j + .5) / n, l = d / n;
      if (roadGap(x, z) < 1 || blockedAt(x, z, .2)) continue;
      solidBox(x, z, l, .3, a, 'wall');
      add(x, z, detail => {
        box(x, -.5, z, l + .02, height + .5, .24, k, a);
        if (!lattice) { box(x, height, z, l + .02, .1, .34, 0xc9b98f, a); return }
        const e = (u, v, y) => [x + u * cos(a) - v * sin(a), y, z + u * sin(a) + v * cos(a)];
        for (const v of [-.06, .06]) sheet(e(-l / 2, v, height), e(l / 2, v, height), e(l / 2, v, height + .55), e(-l / 2, v, height + .55), ID.celosia, max(1, Math.round(l / 1.6)), 1, k, 1);
        box(x, height + .55, z, l + .02, .12, .3, k, a); if (detail) box(...e(l / 2, 0, -.4), .32, height + 1.2, .34, k, a)
      })
    }
  }
};
wallRun([-631, -801.5, -616, -783, -608, -770.5], 1.9, CREAM, true);
wallRun([-590, -749, -579, -731, -577.5, -725], 1.9, CREAM, true);
wallRun([-567, -704, -563, -692], 1.9, CREAM, true);
// Dark red wall of the plot by the roundabout, trees leaning over it.
wallRun(stations.filter((s, i) => i % 6 === 0 && s.z > -936 && s.z < -893).flatMap(s => s.at(s.kerb + 5.4)), 2.5, 0x9a3a2c, false);
for (const s of stations.filter((s, i) => i % 9 === 4 && s.z > -938 && s.z < -891)) {
  const [x, z] = s.at(s.kerb + 7.4);
  if (roadGap(x, z) > 2 && !blockedAt(x, z, .6)) { solidCircle(x, z, .3); add(x, z, detail => grove(x, z, false, 0, detail)) }
}


// ------------------------------------------------------- the barracks corner
// Three storeys in cream with ochre surrounds and cornice over a stone plinth;
// its front bends along the avenue from the roundabout.
{
  const find = (x, z) => buildings.find(b => b[1][0] === x && b[1][1] === z);
  const L = find(-668.6, -825.7), W = find(-670.3, -816), K = find(-655.7, -803.2), old = hub.building;
  const ochre = 0xc79358, cream = 0xead9a4;
  const H = new Map([[L?.[1], 11.6], [W?.[1], 8.4], [K?.[1], 7.6]]);
  for (const b of [L, W, K]) if (b) { b[0] = H.get(b[1]); hub.settleHeight?.(b[1], b[0]) }
  hub.building = (h, p, detail, style) => {
    if (!H.has(p)) return old(h, p, detail, style);
    const top = H.get(p), base = elevation(p[0], p[1]);
    let area = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) area += p[j] * p[i + 1] - p[i] * p[j + 1];
    polygon(p, top - .3, 0xb9b0a2);
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, x = p[i], z = p[i + 1], d = hypot(p[j] - x, p[j + 1] - z), u = (p[j] - x) / d, v = (p[j + 1] - z) / d, n = Math.sign(area), nx = v * n, nz = -u * n;
      const light = .82 + .22 * (v - u * .65) * n, P = (t, y, r) => [x + u * t + nx * r, y, z + v * t + nz * r];
      const g = min(elevation(x, z), elevation(p[j], p[j + 1])) - base, face = (a, b, y, Y, k, r = 0) => quad(P(a, y, r), P(b, y, r), P(b, Y, r), P(a, Y, r), k, light);
      const lip = (y, Y, r, k) => { face(0, d, y, Y, k, r); quad(P(0, Y, 0), P(d, Y, 0), P(d, Y, r), P(0, Y, r), k, 1.1); quad(P(0, y, 0), P(d, y, 0), P(d, y, r), P(0, y, r), k, .6) };
      face(0, d, g - .6, top, cream); face(0, d, g - .6, g + .95, 0xb7ab97, .05);
      if (d < 1.5) continue;
      lip(top - .75, top - .45, .3, ochre); lip(top - .08, top + .1, .12, ochre); lip(3.55, 3.75, .07, ochre);
      const m = max(1, Math.round(d / 3.3)), floors = Math.round(top / 3.7), door = p === L[1] && d > 30 ? m >> 1 : -9;
      for (let k = 0; k < m; k++) for (let f = 0; f < floors; f++) {
        const t = d * (k + .5) / m, y = .5 + f * 3.5 + (f ? .6 : .75), w = .58, hh = f ? 1.65 : 1.8, near = Math.abs(k - door);
        if (f === 0 && near < 2) { face(t - 1.1, t + 1.1, g, 3.1, ochre, .06); face(t - .85, t + .85, g, 2.9, 0x2d2622, .09); continue }
        face(t - w - .2, t + w + .2, y - .2, y + hh + .2, ochre, .05);
        sheet(P(t - w, y, .07), P(t + w, y, .07), P(t + w, y + hh, .07), P(t - w, y + hh, .07), ID.hueco, 1, 1, 0xffffff, light, n > 0, luck(t, x));
        if (detail && !low && f === 0) for (let b = -4; b <= 4; b++) face(t + b * .13 - .015, t + b * .13 + .015, y, y + hh, 0x2b2f30, .14);
        if (f === 1 && near < 2 && detail) { quad(P(t - 1.7, y - .3, .06), P(t + 1.7, y - .3, .06), P(t + 1.7, y - .3, .9), P(t - 1.7, y - .3, .9), ochre); hub.front(P(t - 1.7, y - .3, .9), P(t + 1.7, y - .3, .9), P(t + 1.7, y + .7, .9), P(t - 1.7, y + .7, .9), 64, 2, 1, light) }
      }
    }
  }
}

// ---------------------------------------------------------- the halted works
// Four floors of bare concrete behind a fence with green mesh.
{
  const rings = buildings.filter(([, p]) => p[0] === -532.7 && p[1] === -146.8 || p[0] === -546 && p[1] === -173.9).map(b => b[1]);
  const gone = new Set(rings), old = hub.building;
  for (const p of rings) hub.ownFronts.add(p);
  hub.building = (h, p, detail, style) => {
    if (!gone.has(p)) return old(h, p, detail, style);
    const base = elevation(p[0], p[1]); let foot = 0;
    for (let i = 0; i < p.length; i += 2) foot = min(foot, elevation(p[i], p[i + 1]) - base);
    const x0 = min(...p.filter((_, i) => i % 2 === 0)), x1 = max(...p.filter((_, i) => i % 2 === 0)), z0 = min(...p.filter((_, i) => i % 2)), z1 = max(...p.filter((_, i) => i % 2));
    const a = .16, c = cos(a), s = sin(a), grey = 0x8f8b84;
    for (let f = 1; f < 5; f++) {
      const y = foot + f * 3.2;
      polygon(p, y, 0x9a968e); polygon(p, y - .32, 0x77736c);
      for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; quad([p[i], y - .32, p[i + 1]], [p[j], y - .32, p[j + 1]], [p[j], y, p[j + 1]], [p[i], y, p[i + 1]], 0xa5a198, .9) }
    }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let u = -30; u <= 30; u += 5) for (let v = -30; v <= 30; v += 5) {
      const x = cx + u * c - v * s, z = cz + u * s + v * c;
      if (!insideRing(x, z, p)) continue;
      box(x, foot - .5, z, .42, 13.3 + (luck(u, v) < .4 ? 1.4 : 0), .42, grey, a);
      if (!detail || low) continue;
      // Props left under the slabs, and starter bars.
      for (let f = 0; f < 4; f++) if (luck(x, f) < .5) for (const o of [1.4, 2.8]) box(x + o * c, foot + f * 3.2, z + o * s, .06, 2.9, .06, 0x5f4030);
      if (luck(z, x) < .5) for (const o of [-.12, .12]) box(x + o, foot + 12.8, z, .03, 1.9, .03, 0x6b4a38)
    }
    // Blockwork begun on one side.
    if (detail) for (let k = 0; k < 3; k++) box(cx - 6 * s + k * 4, foot + 9.6, cz + 7, 3.4, 1.4 + k * .4, .2, 0xb0573d, a)
  };
  const mesh = stations.filter(s => s.z > -183 && s.z < -136 && !s.mouth && s.room > 3);
  for (let i = 0; i + 2 < mesh.length; i += 2) {
    const s = mesh[i], q = mesh[i + 2], [x, z] = s.at(s.kerb + 3), [X, Z] = q.at(q.kerb + 3), d = hypot(X - x, Z - z), mx = (x + X) / 2, mz = (z + Z) / 2, a = atan2(Z - z, X - x);
    if (d > 4 || roadGap(mx, mz) < 1 || blockedAt(mx, mz, .4)) continue;
    solidBox(mx, mz, d, .2, a, 'wall');
    add(mx, mz, detail => {
      box(mx, .1, mz, d + .02, 1.95, .05, i % 6 ? 0x5e8f62 : 0x6b9b6d, a); box(x, 0, z, .06, 2.2, .06, 0x9aa19c, a);
      if (detail) box(mx, 0, mz, .7, .22, .3, 0xa9a59b, a + PI / 2)
    });
    // Red and white barriers at the kerb.
    const [bx, bz] = s.at(s.kerb + 1.3);
    if (i % 4 === 0 && !blockedAt(bx, bz, .5) && roadGap(bx, bz) > .6) { solidBox(bx, bz, 1.9, .5, a, 'wall'); add(bx, bz, () => { box(bx, 0, bz, 1.9, .3, .5, i % 8 ? 0xc8402f : 0xeeebe4, a); box(bx, .3, bz, 1.9, .5, .24, i % 8 ? 0xc8402f : 0xeeebe4, a) }) }
  }
}

// -------------------------------------------------------- square of the name
// Brick paving at the corner of the hotel, a low wall with the name of the
// town, and pots with small palms.
const SQUARE = [-396, 266.4, -377.4, 260.6, -372.6, 275.5, -372.6, 285.5, -378, 291.6, -389.6, 294.5];
paint([-425, 255, -365, 305], 9, c => {
  const path = pathOf(SQUARE); c.save(); c.fillStyle = '#b57f68'; c.fill(path); c.clip(path);
  c.lineWidth = .1; c.strokeStyle = '#8f5f4c'; c.beginPath(); for (let k = -60; k < 60; k += 1.2) { c.moveTo(-425, 280 + k); c.lineTo(-365, 263 + k) } c.stroke();
  c.lineWidth = .5; c.strokeStyle = '#d5c3b0'; c.beginPath(); for (let k = -60; k < 60; k += 7.2) { c.moveTo(-425, 280 + k); c.lineTo(-365, 263 + k) } c.stroke(); c.restore()
});
{
  // The letters face the crossing with the port road.
  const A = [-386.6, 289.4], B = [-377.2, 277.2], d = hypot(B[0] - A[0], B[1] - A[1]), a = atan2(B[1] - A[1], B[0] - A[0]), x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2;
  if (roadGap(x, z) > 1.5) {
    solidBox(x, z, d + .4, .6, a, 'wall');
    add(x, z, () => { box(x, -.3, z, d + .4, 1.05, .55, 0x8f4f3d, a); box(x, .75, z, d + .6, .1, .75, 0xc9b9a4, a) });
    const e = { x: A[0], z: A[1], u: cos(a), v: sin(a), nx: -sin(a), nz: cos(a) };
    board(e, d / 2, elevation(x, z) + 1.45, d, 1.35, 'A L G E C I R A S', ['#e9e6dd', null], .05); board({ ...e, nx: -e.nx, nz: -e.nz }, d / 2, elevation(x, z) + 1.45, d, 1.35, 'A L G E C I R A S', ['#e9e6dd', null], .05)
  }
  for (const [px, pz] of [[-387.6, 285.5], [-389.5, 277], [-383, 268.5]]) {
    if (roadGap(px, pz) < 1 || blockedAt(px, pz, .8)) continue;
    solidCircle(px, pz, .6);
    add(px, pz, detail => { cylinder(px, pz, 0, .62, .65, 0x9d5a44, 10); fanPalm(px, pz, 2.5, px, .5); if (detail) shrub(px + .2, .5, pz, .5, .4) })
  }
}

// Weeds and stray bushes of open land stay off the pavement.
const clearBefore = hub.keepClear;
const clean = new Set();
for (const s of stations) for (let k = -1; k < wide(s) + 1; k += 1.5) if (town(s) || LAWN.includes(s)) { const [x, z] = s.at(s.kerb + k); clean.add(floor(x / 2) * 10000 + floor(z / 2)) }
for (const s of LAWN) for (let k = 0; k < s.room; k += 1.5) { const [x, z] = s.at(s.kerb + k); clean.add(floor(x / 2) * 10000 + floor(z / 2)) }
hub.keepClear = (x, z) => x > -740 && x < -340 && z > -1420 && z < 310 && (clean.has(floor(x / 2) * 10000 + floor(z / 2)) || insideRing(x, z, SQUARE)) || x > -700 && x < -668 && z > -1195 && z < -1040 || !!clearBefore?.(x, z);

const avenidacarmen = { stations, BAYS, planters, rails, beds };
export { avenidacarmen };
