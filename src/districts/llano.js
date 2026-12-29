import { PI, abs, atan2, cos, hypot, max, min, segments, sin } from '../core/network.js';
import { hub } from '../core/hub.js';
import { insideBuilding, solidBox, solidCircle } from '../core/roam.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { parkingColors, standing } from '../scene/streets.js';
import { blockedAt, shrub, tuft } from '../scene/vegetation.js';
import { shade } from '../scene/shadetrees.js';
import { quayX } from '../scene/waterfront.js';
import { bench, luck, paint, pathOf, roadGap } from './campo.js';
import { mast } from './accesocentral.js';

// Llano Amarillo as it is: a bare asphalt esplanade with the white shade
// tents of the summer crossing, a pink promenade with raised beds beside the
// avenue, two paved squares with young trees and the parking lanes. Measured
// on the PNOA orthophoto; trees, kiosks and masts from OpenStreetMap. Heights
// of the tents and the species of the trees are approximate.
const edge = (z, u = 19.6) => quayX(z) - u;
const ring = (west, z0, z1) => { const p = [...west]; for (let i = 0; i <= 6; i++) { const z = z1 + (z0 - z1) * i / 6; p.push(edge(z), z) } return p };
const APRON = ring([-482, -731, -487, -694, -492, -662, -486, -624, -480, -570, -477.6, -522], -731, -521);
const YARD = ring([-489, -842, -486, -757, -484, -731], -838, -731);
const SOUTH = ring([-474, -471, -478, -462, -484, -380, -490, -300, -492, -262, -497, -236, -494, -160, -486, -128, -470, -98, -463, -100], -466, -118);
const GARDEN = ring([-478, -522, -474, -471], -522, -466), ROWS = ring([-481, -264, -484, -242], -264, -242);
const PROMENADE = [-545, -731, -534, -704, -520, -672, -512, -634, -504, -592, -498, -540, -499, -505, -492, -484, -494, -466, -474, -470, -477.6, -522, -480, -570, -486, -624, -492, -662, -487, -694, -482, -731];
const WALK = [-497, -731, -500.6, -700, -498.5, -668, -495, -650, -488, -600, -483.5, -550, -478.8, -504, -474.5, -472];
const HELI = [-427, -629];
paint([-548, -845, -335, -96], 8, c => {
  c.save(); c.lineCap = c.lineJoin = 'round';
  const fill = (p, k) => { c.fillStyle = k; c.fill(pathOf(p)) }, line = (p, w, k) => { c.lineWidth = w; c.strokeStyle = k; c.stroke(pathOf(p, false)) };
  fill(PROMENADE, '#c39c86'); fill(YARD, '#c0b08f'); fill(APRON, '#8c8c8c'); fill(SOUTH, '#878787'); fill(GARDEN, '#bda58a'); fill(ROWS, '#bda58a');
  // Asphalt west of the Aula del Mar and lanes round the yard.
  fill([-486, -842, -452, -838, -454, -757, -484, -757], '#a19f9a'); fill([-484, -757, -366, -741, -365, -729, -482, -731], '#8c8c8c');
  // Patches and sealed cracks of the old surface.
  c.save(); const all = pathOf(APRON); all.addPath(pathOf(SOUTH)); c.clip(all);
  for (let i = 0; i < 46; i++) { const x = -480 + 118 * luck(i, 1), z = -725 + 600 * luck(i, 2); c.save(); c.translate(x, z); c.rotate(.1); c.fillStyle = ['#7c7c7c', '#959595', '#828282'][i % 3]; c.fillRect(0, 0, 3 + 9 * luck(i, 3), 2 + 13 * luck(i, 4)); c.restore() }
  for (const p of [[-407, -729, -398, -640, -396, -560, -400, -522], [-389, -706, -391, -640, -396, -524], [-410, -464, -416, -400, -426, -330, -437, -262], [-443, -240, -448, -190, -455, -128], [-458, -668, -380, -657]]) { line(p, .7, '#a09e9a'); line(p, .16, '#6d6d6d') }
  c.restore();
  // Emergency landing circle.
  c.strokeStyle = '#dedcd2'; for (const [r, w] of [[14.6, .5], [6.6, .5]]) { c.lineWidth = w; c.beginPath(); c.arc(...HELI, r, 0, 2 * PI); c.stroke() }
  c.save(); c.translate(...HELI); c.rotate(.09); c.fillStyle = '#dedcd2'; c.fillRect(-1.7, -2, .6, 4); c.fillRect(1.1, -2, .6, 4); c.fillRect(-1.7, -.3, 3.4, .6); c.restore();
  // The pale walk that runs the length of the promenade, and its joints.
  for (const [w, k] of [[3.5, '#a5907f'], [3.1, '#d8cfc1']]) line(WALK, w, k);
  c.save(); c.clip(pathOf(PROMENADE)); c.strokeStyle = '#a9846f77'; c.lineWidth = .1; c.beginPath();
  for (let z = -740; z < -460; z += 3) { c.moveTo(-548, z); c.lineTo(-470, z + 9) }
  c.stroke(); c.restore();
  // Bays: white lines at right angles to each lane.
  c.strokeStyle = '#dddbd2'; c.lineWidth = .11; c.beginPath();
  for (const [x, z, a] of BAYS) { const u = sin(a), v = -cos(a); c.moveTo(x - u * 2.4 + v * 1.27, z - v * 2.4 - u * 1.27); c.lineTo(x + u * 2.4 + v * 1.27, z + v * 2.4 - u * 1.27) }
  c.stroke();
  c.restore()
});

// ------------------------------------------------------------- parked cars
// Rows on both sides of the long lane, and the northern car park.
const BAYS = [];
for (const s of segments) {
  if (s.w > 6 || min(s.x, s.X) < -493 || max(s.x, s.X) > -470 || min(s.z, s.Z) < -464 || max(s.z, s.Z) > -108 || abs(s.Z - s.z) < 20) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
  for (let t = 1.5; t < s.d - 1; t += 2.55) for (const k of [-1, 1]) BAYS.push([s.x + u * t - v * k * 5.3, s.z + v * t + u * k * 5.3, atan2(v, u) + (k > 0 ? 0 : PI)])
}
for (let z = -794; z < -743; z += 2.6) for (const x of [-517, -502, -488.6]) BAYS.push([x, z, PI / 2 + .06]);
for (let i = BAYS.length; i--;) { const [x, z] = BAYS[i]; if (roadGap(x, z) < 1.9 || insideBuilding(x, z, 6) || abs(z + 406) < 7 || blockedAt(x, z, .8)) BAYS.splice(i, 1) }
BAYS.forEach(([x, z, a], i) => { if (luck(x, z) < (z < -700 ? .55 : .74)) standing(x, z, a + (i % 4 === 1 ? PI : 0), parkingColors[(i * 5 + (i >> 2)) % parkingColors.length]) });

// ------------------------------------------------------------- shade tents
const FLAG = [-397, -372];
function tent(x, z, length, a = .09, low = false) {
  const n = max(1, Math.round(length / 5)), l = length / n, w = low ? 1.5 : 2.1, h = low ? 2.4 : 2.9;
  for (let i = 0; i < n; i++) {
    const t = (i + .5 - n / 2) * l, X = x + t * cos(a), Z = z + t * sin(a);
    if (roadGap(X, Z) < 2.6 || hypot(X - FLAG[0], Z - FLAG[1]) < 6 || insideBuilding(X, Z, 3)) continue;
    for (const s of [-1, 1]) solidCircle(X - l / 2 * cos(a) - s * w * sin(a), Z - l / 2 * sin(a) + s * w * cos(a), .08);
    add(X, Z, detail => localFrame(X, Z, a, () => {
      const e = l / 2 + .02, white = 0xf6f5f0;
      for (const s of [-1, 1]) {
        quad([-e, h, s * w], [e, h, s * w], [e, h + .85, 0], [-e, h + .85, 0], white, s > 0 ? 1.02 : .9);
        quad([-e, h - .32, s * w], [e, h - .32, s * w], [e, h, s * w], [-e, h, s * w], 0xe6e5df, s > 0 ? 1 : .86);
        for (const q of [-l / 2, l / 2]) box(q, 0, s * w, .09, h, .09, 0xc3c7c7);
        if (detail) box(0, .42, s * .55, l * .7, .06, .42, 0xb9bcba)
      }
      for (const q of [-e, e]) tri([q, h, -w], [q, h, w], [q, h + .85, 0], 0xe9e8e2, .94)
    }))
  }
}
for (const t of [[-449.3, -683.6, 51], [-419.2, -679.6, 5.5], [-406, -677.6, 13], [-441.2, -619, 60], [-446.9, -573.6, 35], [-419.3, -569, 12, .09, true], [-393.5, -567.6, 35], [-421.5, -519.8, 85, .12],
  [-450, -446, 15, .02], [-429.8, -445.6, 20, .02, true], [-404.5, -446, 25, .02], [-427.8, -373, 60, .13], [-455.2, -297, 26, .12], [-435.5, -294.5, 12, .12, true], [-418, -292.5, 15, .1], [-443.3, -232, 45, .11],
  [-458.9, -209, 35, .14], [-425.8, -203.4, 12, .06, true], [-450.2, -167, 45, .13]]) tent(...t);
for (const [x, z] of [[-428.1, -291.7], [-440.8, -204.2], [-419.5, -445.7], [-426.9, -571.4], [-423.5, -679.7], [-410.1, -807.7]]) if (roadGap(x, z) > 1) mast(x, z + 3.4, 25);

// ------------------------------------------------- squares with young trees
const GRID = [[-458, -500, -451.4, -500, -444, -498.4, -437.6, -497, -423.4, -496.4], [-459, -491.4, -452.6, -490.6, -446, -489.6, -438.6, -488.6, -431.6, -487.8, -424.6, -487, -418, -486.4, -411.4, -486, -404.4, -484.4, -397.6, -483.8, -389.6, -482.8],
  [-453.6, -482, -446.6, -481.4, -440, -480.4, -432.8, -479.2, -426, -478.4, -419.2, -478, -412.4, -477.2, -405, -475.8, -398.4, -475, -390, -474], [-454.6, -473.4, -447.6, -472.6, -441.2, -472.4, -433.8, -471, -427.2, -470, -420.6, -469.4, -413.4, -468.6, -406.4, -467.8],
  [-456.4, -518.2, -449.4, -517.2, -442, -515.6, -436, -515, -421.6, -513.4, -400.4, -511, -394.4, -510.4]];
for (const row of GRID) for (let i = 0; i < row.length; i += 2) { const x = row[i], z = row[i + 1], r = 1 + 1.1 * luck(x, z) * luck(x, z) + (hypot(x + 423.4, z + 496.4) < 2 ? 1.4 : 0); if (roadGap(x, z) > .8 && !blockedAt(x, z, .3)) shade(x, z, r, 2.3 + r * .85, { leaf: luck(z, x) < .5 ? 1 : 0, clear: .4 }) }
for (let i = 0; i < 9; i++) for (const [x, z] of [[-467 + i * 5.95, -260 + i * .75], [-468.4 + i * 5.97, -251.6 + i * .82]]) if (roadGap(x, z) > .8 && !blockedAt(x, z, .3)) shade(x, z, 2.5, 4.4 + .5 * luck(x, z), { leaf: 1, clear: .4 });
for (const [x, z] of [[-448, -494], [-430, -493], [-412, -481], [-440, -476], [-403, -492]]) if (!blockedAt(x, z, 1.4)) bench(x, z, .1 + (luck(x, z) < .5 ? PI : 0));
// Awnings and chairs of the two kiosks.
for (const [x, z, w] of [[-452, -502.6, 9], [-438.6, -501, 6], [-427, -499.6, 8.4], [-463.2, -512, 3]]) {
  if (blockedAt(x, z, .3)) continue;
  add(x, z, detail => localFrame(x, z, .12, () => {
    quad([-w / 2, 2.9, -1.7], [w / 2, 2.9, -1.7], [w / 2, 2.4, 1.7], [-w / 2, 2.4, 1.7], 0xefe9dc);
    for (const s of [-1, 1]) box(s * (w / 2 - .1), 0, 1.6, .07, 2.4, .07, 0x8d9494);
    if (detail) for (let u = -w / 2 + 1.2; u < w / 2 - .6; u += 2.2) { cylinder(u, .1, .7, .42, .05, 0xe7e2d6, 8); cylinder(u, .1, 0, .04, .7, 0x7c7f7a, 5); for (const s of [-.75, .75]) { box(u + s, .42, .1, .4, .05, .4, 0x9a6b42); box(u + s * 1.26, .42, .1, .05, .45, .4, 0x9a6b42) } }
  }))
}

// ------------------------------------------------------------ promenade beds
// Raised beds of low bushes between the walk and the esplanade.
for (const [x, z, X, Z] of [[-487.6, -720, -491.4, -696], [-492.6, -687, -496.2, -660], [-498.4, -657, -497.2, -641], [-496, -633, -492.6, -606], [-491.6, -598, -488.8, -578], [-488, -570, -485.6, -551], [-484.8, -543, -483.2, -527]]) {
  const d = hypot(X - x, Z - z), a = atan2(Z - z, X - x), n = Math.round(d / 4);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, u = x + (X - x) * t, v = z + (Z - z) * t;
    if (roadGap(u, v) < 1) continue;
    solidBox(u, v, d / n, 2.7, a, 'wall');
    add(u, v, detail => {
      box(u, -.2, v, d / n + .02, .6, 2.7, 0xcfc6b4, a); box(u, .4, v, d / n + .02, .03, 2.3, 0x6f5c42, a);
      for (let k = 0; k < (detail ? 5 : 3); k++) { const q = (k - 2) * .8, s = .55 * sin(k * 2.4 + i), px = u + q * cos(a) - s * sin(a), pz = v + q * sin(a) + s * cos(a); if (luck(px, pz) < .14) tuft(px, .4, pz, .8); else shrub(px, .36, pz, .75 + .3 * luck(px, 1), .55 + .5 * luck(pz, 2), detail) }
    })
  }
}
// White bollards along the edge of the esplanade and of the car park.
const stakes = p => { for (let i = 2; i < p.length; i += 2) { const d = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), n = Math.round(d / 2.6); for (let k = 0; k < n; k++) {
  const x = p[i - 2] + (p[i] - p[i - 2]) * k / n, z = p[i - 1] + (p[i + 1] - p[i - 1]) * k / n;
  if (roadGap(x, z) < 2.4 || blockedAt(x, z, .3)) continue;
  solidCircle(x, z, .17);
  add(x, z, detail => { cylinder(x, z, -.05, .2, .5, 0xeeebe2, detail ? 8 : 4); if (detail) cylinder(x, z, .45, .13, .16, 0xf6f4ec, 8) })
} } };
stakes([-483, -726, -487.8, -694, -493, -662, -487, -624, -481, -570, -478.4, -524]); stakes([-486, -838, -487, -757]); stakes([-520, -741, -489, -737]);
stakes([-468.6, -462, -472.4, -386]); stakes([-474.6, -394, -478, -330, -481.6, -270]); stakes([-484.6, -238, -481, -190, -476, -150, -465, -116]);

// Clipped hedge between the angled bays of the avenue and its walk.
for (const [x, z, X, Z] of [[-503.4, -236, -503.2, -181], [-499.6, -161, -491.2, -128], [-488.2, -120.6, -472, -83.8]]) {
  const d = hypot(X - x, Z - z), a = atan2(Z - z, X - x), n = Math.round(d / 2.2);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, u = x + (X - x) * t, v = z + (Z - z) * t;
    if (roadGap(u, v) < .7 || blockedAt(u, v, .4)) continue;
    solidBox(u, v, d / n, .8, a, 'wall');
    add(u, v, detail => { const p = k => [u + k * cos(a), v + k * sin(a)]; for (const k of detail ? [-.75, 0, .75] : [-.4, .6]) { const [px, pz] = p(k); shrub(px, -.05, pz, .72, .92, detail) } })
  }
}

// Yard of containers by the quay.
{
  const [x, z, a] = [-376.4, -623.4, .08];
  if (roadGap(x, z) > 8) {
    solidBox(x, z, 21, 31, a);
    add(x, z, detail => localFrame(x, z, a, () => {
      box(3.2, 0, -6.6, 13.6, 4.4, 17.4, 0x8f9696); box(3.2, 4.4, -6.6, 14, .25, 17.8, 0x43474c);
      [0x9cb3bd, 0xb06a52, 0xa9b9bd, 0x8f4b3c, 0xd9d6cc].forEach((k, i) => { box(-2.4 + i * 2.75, 0, 8.8, 2.44, 2.6, 12.1, k); if (detail) for (let j = 0; j < 9; j++) for (const s of [-1, 1]) box(-2.4 + i * 2.75 + s * 1.23, .15, 3.4 + j * 1.36, .05, 2.3, .5, k) });
      for (const s of [-1, 1]) { box(s * 10.4, 0, 0, .12, 2.1, 31, 0x7f8a84); box(0, 0, s * 15.4, 21, 2.1, .12, 0x7f8a84) }
      box(-8, 0, -3, 2.6, 2.6, 6, 0x9fc0bb); box(-8, 0, 7, 3.4, 2.2, 3.4, 0xb55a48)
    }))
  }
}

const clearBefore = hub.keepClear;
hub.keepClear = (x, z) => x > -500 && x < -340 && z > -842 && z < -118 || !!clearBefore?.(x, z);
