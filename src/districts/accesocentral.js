import { PI, atan2, cos, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { hub } from '../core/hub.js';
import { insideBuilding, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { add, box, cylinder, disc, quad } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { parkingColors, standing } from '../scene/streets.js';
import { blockedAt, palm, shrub, tuft } from '../scene/vegetation.js';
import { shade } from '../scene/shadetrees.js';
import { mallGlass, waterfrontLabel, waterfrontLight } from '../scene/waterfront.js';
import { frame, group, lit } from '../scene/fixtures.js';
import { bench, luck, paint, pathOf, roadGap, site } from './campo.js';

// Central access to the port, "Paco de Lucía", on Avenida Virgen del Carmen:
// the long white canopy over the two carriageways, the control posts, the port
// fence, the planted islands in front of it, the squares on either side and
// the roundabouts of the avenue. The canopy, the fence, the barriers and the
// trees are where OpenStreetMap (way 671903921) and the PNOA orthophoto have
// them. The posts have the sizes that the builder gives (a glazed cube of 5 m
// for vehicles, a hall of 15 x 5 x 4 m with six gates for people):
// https://www.vias.es/es/noticias/puerto-algeciras
// Height of the canopy, letters, fence pattern and species are approximate.

// ----------------------------------------------------------------- canopy
// u runs along the canopy, from north to south; v points to the avenue.
// The same axes as frame(), drawn with the material of the streets.
const city = (x, z, a, y) => {
  const f = frame(x, z, a, y);
  return { ...f, box(u, v, t, w, h, d, k) { const [X, Y, Z] = f.at(u, v, t); box(X, Y, Z, w, h, d, k, a) }, tube(u, v, t, r, R, h, k, n) { const [X, Y, Z] = f.at(u, v, t); cylinder(X, Z, Y, r, h, k, n) } }
};
const bar = (a, b, w, k) => { quad([a[0], a[1] - w / 2, a[2]], [b[0], b[1] - w / 2, b[2]], [b[0], b[1] + w / 2, b[2]], [a[0], a[1] + w / 2, a[2]], k); quad([a[0] - w / 2, a[1], a[2]], [b[0] - w / 2, b[1], b[2]], [b[0] + w / 2, b[1], b[2]], [a[0] + w / 2, a[1], a[2]], k); quad([a[0], a[1], a[2] - w / 2], [b[0], b[1], b[2] - w / 2], [b[0], b[1], b[2] + w / 2], [a[0], a[1], a[2] + w / 2], k) };
const A = 1.079, LONG = 42.6, HALF = 3.9, FOOT = elevation(-322.75, 182.65), C = city(-322.75, 182.65, A, FOOT), L = frame(-322.75, 182.65, A, FOOT);
const WHITE = 0xf4f3ee, SOFT = 0xe0e0da, GLASS = 0x7f9ba4, FRAME = 0x8d9698, DARK = 0x3d474b, STONE = 0xcdbfa8;
const spotOf = (u, v) => { const [x, , z] = C.at(u, v); return [x, z] };
const POSTS = [[1, 3.2], [1, -3.2], [11.3, 3.2], [11.3, -3.2], [24, 3.2], [24, -3.2], [33, 3.2], [41.8, 3.2], [41.8, -3.2]];
site(...spotOf(LONG / 2, 0), () => {
  C.box(LONG / 2, 0, 5.5, LONG, .85, 2 * HALF, WHITE); C.box(LONG / 2, 0, 6.35, LONG - .7, .08, 2 * HALF - .7, SOFT);
  C.box(20.9, 0, 6.36, .16, .1, 2 * HALF, FRAME);
  for (const [u, v] of POSTS) if (roadGap(...spotOf(u, v)) > .15) C.tube(u, v, -.3, .2, .2, 5.9, SOFT, 10);
  // Vehicle control: a glass box on the island between the carriageways.
  C.box(11.3, 0, -.2, 3.3, .35, 5.2, STONE); C.box(11.3, 0, .15, 2.9, 4.4, 4.8, GLASS); C.box(11.3, 0, 4.5, 3.3, .5, 5.2, WHITE);
  // Hall for people on foot, and the grey annexe behind it.
  C.box(33.2, -.4, -.2, 15.4, .3, 5.4, STONE); C.box(33.2, -.4, .1, 15, 3.8, 5, GLASS); C.box(33.2, -.4, 3.9, 15.4, .4, 5.4, WHITE);
  C.box(35, 6.3, -.2, 14.6, 3.4, 4.4, 0xb9b8b1); C.box(35, 6.3, 3.2, 14.9, .2, 4.7, 0x8f949a)
});
for (const [u, v] of POSTS) { const p = spotOf(u, v); if (roadGap(...p) > .15) solidCircle(...p, .22) }
for (const [u, v, w, d, rise] of [[11.3, 0, 3.3, 5.2, 5], [33.2, -.4, 15.2, 5.2, 4.3], [35, 6.3, 14.6, 4.4, 3.4]]) { const o = solidBoxAt(u, v, w, d); if (o) o.rise = rise }
function solidBoxAt(u, v, w, d) {
  const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => spotOf(u + i * w / 2, v + j * d / 2));
  return localObstacle(p, 'building', 4)
}
group(900, () => { for (let u = 3; u < LONG - 1; u += 4) for (const v of [-2, 2]) L.box(u, v, 5.4, 2, .08, .2, 0xfff6d8, 1) });
site(...spotOf(LONG / 2, 0), detail => {
  if (!detail) return;
  // Gutters and joints of the panels.
  for (let u = 3.05; u < LONG; u += 3.05) for (const s of [-1, 1]) C.box(u, s * (HALF + .01), 5.52, .04, .8, .03, 0xc4c5c0);
  for (const s of [-1, 1]) C.box(LONG / 2, s * (HALF + .02), 5.48, LONG, .07, .05, 0x2f7f9d);
  // Six passenger gates, each with its cabinet and green light.
  for (let i = 0; i < 6; i++) { const u = 27.4 + i * 2.3; for (const v of [-2.99, 2.19]) { C.box(u, v, .1, 1.1, 2.2, .06, DARK); C.box(u, v * 1.012, 2.45, .5, .16, .05, 0x35c46a, 1) } }
  // Doors and louvres of the annexe.
  for (let i = 0; i < 6; i++) { C.box(29.4 + i * 2.25, 8.53, 1.9, 1.5, .8, .06, i % 3 === 1 ? 0x6f797c : 0x48606b); if (i % 3 === 1) C.box(29.4 + i * 2.25, 8.53, 0, 1.1, 2.3, .07, 0x6f797c) }
  C.box(35, 8.52, -.05, 14.6, .5, .05, 0x8f949a);
  // Barriers, lifted, with their red and white arms.
  for (const [x, z, a, l] of [[-328, 204.2, 2.65, 3.6], [-337.7, 209.4, 2.65, 3.6], [-320.6, 191.9, 1.08, 3.2]]) {
    if (roadGap(x, z) < -.4 && l > 3.4) continue;
    const y = elevation(x, z), B = city(x, z, a, y);
    B.box(0, 0, 0, .42, 1.05, .34, 0xe0a52c); B.box(0, 0, 1.05, .3, .12, .26, DARK);
    for (let i = 0; i < 6; i++) bar(B.at(.1 + i * .22, .22, 1 + i * l / 6.4), B.at(.1 + (i + 1) * .22, .22, 1 + (i + 1) * l / 6.4), .12, i % 2 ? 0xc93a30 : WHITE)
  }
  // Low beige planters that split the lanes on the avenue side, and cameras.
  for (const [u, v, w, d] of [[11.3, 6, 2.6, 5.6], [23.4, 6, 1.6, 3.6]]) { if (roadGap(...spotOf(u, v)) < .5) continue; C.box(u, v, -.1, w, .55, d, STONE); C.box(u, v, .45, w - .3, .06, d - .3, 0x77674f) }
  for (const u of [6, 17]) { C.box(u, HALF + .2, 5.1, .18, .2, .5, DARK); C.box(u, HALF - .1, 5.3, .9, .5, .1, DARK); C.box(u, HALF - .03, 5.38, .3, .3, .04, 0x35c46a, 1) }
});
// Glazing of both posts.
for (const [u, v, w, d, h] of [[11.3, 0, 2.9, 4.8, 4.35], [33.2, -.4, 15, 5, 3.75]]) {
  const [x, z] = spotOf(u, v), lift = FOOT - elevation(x, z) + .12;
  add(x, z, () => { for (let k = 0; k < 4; k++) localFrame(x, z, A + k * PI / 2, () => { const W = k % 2 ? d : w; mallGlass(0, lift, (k % 2 ? w : d) / 2 + .03, W, h, Math.round(W / 1.25), 2) }) })
}
{
  const [x, z] = spotOf(0, 0);
  waterfrontLabel(x, z, A, 13.5, 5.95, HALF + .06, 15, .72, 'PUERTO DE ALGECIRAS', '#1c4f74', 'bold');
  waterfrontLabel(x, z, A, 31.5, 5.93, HALF + .06, 17, .56, 'ACCESO CENTRAL PACO DE LUCÍA', '#3c4b52', 'bold');
  waterfrontLabel(x, z, A + PI, -21, 5.95, HALF + .06, 15, .72, 'PUERTO DE ALGECIRAS', '#1c4f74', 'bold');
  waterfrontLabel(x, z, A, 32, 3.35, 2.24, 7, .42, 'ACCESO PEATONAL', '#24414f', 'bold')
}

// ------------------------------------------------------------- port fence
// Plinth, posts and vertical bars. It stops at every street and building.
function fence(line, h = 2.3, plinth = .45) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [x, z] = line[i], [X, Z] = line[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / 2.6)), u = (X - x) / d, v = (Z - z) / d, a = atan2(v, u);
    for (let k = 0; k < n; k++) {
      const at = t => [x + u * d * t, z + v * d * t], p = at(k / n), q = at((k + 1) / n), m = at((k + .5) / n), l = d / n;
      if ([p, q, m].some(o => roadGap(...o) < .35 || elevation(...o) < .4 || insideBuilding(...o, elevation(...o) + .5))) continue;
      site(...m, detail => {
        const y = elevation(...p), Y = elevation(...q), low = min(y, Y);
        box(m[0], low - .3, m[1], l + .02, plinth + .3 + Math.abs(Y - y), .28, 0xc9c2b2, a);
        box(p[0], y, p[1], .09, h, .09, 0x64706f, a);
        const rail = t => quad([p[0], y + t, p[1]], [q[0], Y + t, q[1]], [q[0], Y + t + .07, q[1]], [p[0], y + t + .07, p[1]], 0x64706f);
        rail(plinth + .12); rail(h - .14);
        if (detail) for (let i = 1; i < 14; i++) { const [bx, bz] = at((k + i / 14) / n), b = y + (Y - y) * i / 14; box(bx, b + plinth + .05, bz, .028, h - plinth, .028, 0x6d7978, a) }
        else hub.front([p[0], y + plinth, p[1]], [q[0], Y + plinth, q[1]], [q[0], Y + h, q[1]], [p[0], y + h, p[1]], 64, 2, 1, .8)
      });
      const o = localObstacle([p[0] - v * .12, p[1] + u * .12, q[0] - v * .12, q[1] + u * .12, q[0] + v * .12, q[1] - u * .12, p[0] + v * .12, p[1] - u * .12], 'wall', h);
      if (o) o.rise = h
    }
  }
}
fence([[-326.6, 184.6], [-374.4, 90.6], [-381.8, 74], [-395.8, 32.7], [-419.5, -32.2], [-415.1, -60.6], [-409.6, -108.9]]);
fence([[-305.6, 223.6], [-287.8, 255.2], [-294.6, 258.2], [-324.3, 274.3], [-326.8, 280.4], [-318.4, 306.6], [-258.9, 293.5]]);
fence([[-255, 294.1], [-219.1, 379.6], [-183.1, 470.7], [-146.4, 557.3], [-106, 653.2], [-100.4, 663.8]]);
// Concrete barrier between the carriageways inside the port.
function barrier(line) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [x, z] = line[i], [X, Z] = line[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / 4)), a = atan2(Z - z, X - x);
    for (let k = 0; k < n; k++) {
      const x1 = x + (X - x) * (k + .5) / n, z1 = z + (Z - z) * (k + .5) / n;
      if (roadGap(x1, z1) < .4) continue;
      solidBox(x1, z1, d / n, .5, a, 'wall');
      add(x1, z1, () => { box(x1, -.1, z1, d / n + .02, .35, .55, 0xbdb8ac, a); box(x1, .25, z1, d / n + .02, .55, .26, 0xc9c4b8, a) })
    }
  }
}
barrier([[-382.8, 1.3], [-370.2, 38], [-354, 68], [-335.5, 101]]);
barrier([[-288.3, 198.2], [-307.2, 155.8]]);

// --------------------------------------------------------- the two squares
const NORTH = [-424, 30, -418, 50, -397, 143, -388, 178, -381, 188, -330, 190, -327, 185, -374.4, 90.6, -381.8, 74, -395.8, 32.7, -419.5, -32.2, -415.1, -60.6, -407, -108, -405.5, -122, -462, -126, -471, -76, -441, -12, -425, 5];
const SOUTH = [-363, 231, -344, 219, -322, 206.5, -312, 223.5, -306.7, 222.4, -287.8, 255.2, -294.6, 258.2, -324.3, 274.3, -327.5, 280, -350, 292, -362, 295, -368, 270, -366, 250];
const WALK_N = [-419, -122, -425, -80, -426, -54, -416, -20, -403, 20, -396.7, 34.4, -386.7, 62.2, -376.7, 92.2, -367.8, 110, -357.8, 129, -342.2, 153.3, -338.3, 164.4, -337.8, 177.8, -334, 188];
const WALK_S = [-322.8, 208.3, -327.2, 212.2, -338.3, 216, -348.3, 221.7, -355, 230, -360.6, 244.4, -361.7, 258.9, -359.4, 274.4, -352.8, 296.7];
const SLABS = [[-385.2, 105.2], [-374, 125.6], [-361.7, 148.3], [-352.6, 165.6], [-317.2, 249.4], [-326.7, 254.4], [-335.9, 259.4], [-321.1, 265.3], [-330.2, 270.2]];
const HEDGE = [-329.8, 272.5, -325, 268.8, -296.3, 253.2, -294.8, 257.2, -324.8, 273.4, -328.4, 280];
const RINGS = [{ x: -434.7, z: 13.2, r: 6.3 }, { x: -383, z: -17.4, r: 9.4 }, { x: -311.3, z: 109.8, r: 14 }];
const CARS = [];
for (let i = 0; i < 28; i++) { const t = i / 27; CARS.push([-414.4 + 18 * t + 1.2 * sin(t * PI), 33.5 + 70 * t]) }
for (let i = 0; i < 6; i++) CARS.push([-386.6 + i * .75, 149.4 + i * 2.5]);
const dot = (c, x, z, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, z, r, 0, 2 * PI); c.fill() };
paint([-472, -128, -286, 298], 8, c => {
  c.save(); c.lineCap = c.lineJoin = 'round';
  for (const p of [NORTH, SOUTH]) {
    const path = pathOf(p);
    c.fillStyle = '#bda58a'; c.fill(path);
    c.save(); c.clip(path); c.strokeStyle = '#a08b7366'; c.lineWidth = .1; c.beginPath();
    for (let i = -60; i < 60; i++) { c.moveTo(-380 + i * 3.4, -130); c.lineTo(-380 + i * 3.4 + 212, 300) }
    c.stroke();
    // Drain channels that cross the paving.
    c.strokeStyle = '#6f6455'; c.lineWidth = .28; c.beginPath();
    for (const [x, z, X, Z] of [[-385, 91, -348, 160], [-378, 143, -367, 174], [-344.5, 232.6, -326, 257], [-330.5, 216.5, -308, 259], [-358, 252, -341.5, 282]]) { c.moveTo(x, z); c.lineTo(X, Z) }
    c.stroke(); c.restore()
  }
  // Parking bays cut into the edge of the north square.
  c.strokeStyle = '#6b6b6b'; c.lineWidth = 5.6;
  c.beginPath(); CARS.slice(0, 28).forEach(p => c.lineTo(p[0] - .5, p[1])); c.stroke();
  c.beginPath(); CARS.slice(28).forEach(p => c.lineTo(p[0] - .5, p[1])); c.stroke();
  c.strokeStyle = '#dcdad0'; c.lineWidth = .11; c.beginPath();
  for (const [x, z] of CARS) { c.moveTo(x - 2.1, z + .2); c.lineTo(x + 2, z - 2.4) }
  c.stroke();
  for (const p of [WALK_N, WALK_S]) for (const [w, k] of [[3.7, '#a39c90'], [3.4, '#d2cdc2'], [.1, '#a9a498']]) { c.strokeStyle = k; c.lineWidth = w; c.stroke(pathOf(p, false)) }
  // Ring of white slabs round the statue of the guitarist.
  dot(c, -357.4, 156.5, 3.1, '#8e8375');
  for (let i = 0; i < 6; i++) { c.fillStyle = '#e2ded3'; c.beginPath(); c.arc(-357.4, 156.5, 2.95, i * PI / 3 + .05, (i + 1) * PI / 3 - .05); c.arc(-357.4, 156.5, 1.5, (i + 1) * PI / 3 - .1, i * PI / 3 + .1, true); c.fill() }
  c.fillStyle = '#7b5c46'; c.fill(pathOf(HEDGE));
  // Islands: lawn and chequered paving, earth under the big trees.
  c.fillStyle = '#6f8a4b'; c.fill(pathOf([-372.7, 204.9, -368.8, 210.6, -366.9, 219.2, -369.6, 227.1, -372.7, 227.6, -378.3, 222.8, -381.7, 211.7, -379.4, 204.8]));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { c.fillStyle = (i + j) % 2 ? '#d9d6cb' : '#8b8478'; c.fillRect(-378.4 + i * .9, 211.8 + j * .9, .9, .9) }
  dot(c, -371.6, 220.4, 1.9, '#6d5c46');
  c.fillStyle = '#85704f'; c.fill(pathOf([-365.7, 199.1, -359.2, 213, -345.4, 205.9, -342.7, 202.6, -342.1, 198.3, -343.1, 194.4, -348.5, 191, -359.2, 194.4]));
  c.fillStyle = '#75894d'; c.fill(pathOf([-362, 205.5, -359.2, 213, -350, 208.2, -354.5, 205.5])); c.fill(pathOf([-365.7, 199.1, -363.8, 203.2, -360, 200, -361, 196]));
  c.fillStyle = '#9a8767'; c.fill(pathOf([-380.9, 233.5, -368.8, 236.7, -372.9, 259]));
  c.fillStyle = '#85704f'; c.fill(pathOf([-387.7, 191.5, -383.3, 190.6, -380.1, 195.5, -385.4, 199]));
  // Roundabouts.
  const [P, Q, R] = RINGS;
  dot(c, P.x, P.z, 7, '#cdc8bc'); dot(c, P.x, P.z, 5.3, '#77623f');
  dot(c, Q.x, Q.z, 10.6, '#8d897f'); dot(c, Q.x, Q.z, Q.r, '#b5afa2');
  dot(c, R.x, R.z, 17.4, '#a3a08f'); dot(c, R.x, R.z, R.r, '#8a7a56'); dot(c, R.x, R.z, 12.6, '#7d8a50');
  c.save(); c.translate(R.x, R.z); c.rotate(.48); c.fillStyle = '#bcb5a6'; c.fillRect(-3.4, -3.4, 6.8, 6.8); c.restore();
  c.restore()
});

// Round trees of the squares: x, z, radius of the crown.
const TREES = [-411.7, 28.3, 3.4, -404.3, 29, 2.9, -407.9, 37.4, 3.3, -400.2, 39.4, 2.8, -404.7, 47.8, 3, -396.4, 50.3, 2.5, -401.1, 58.3, 3.3, -391.6, 61.2, 2.5, -397.2, 69.2, 3.3, -389.7, 71.9, 1.9,
  -394.7, 79.9, 3.2, -384.7, 86.4, 2.8, -391.9, 91.1, 3.4, -380.7, 95.6, 3.9, -388.9, 100.4, 2.6, -374.5, 105.7, 3.1, -382, 109.8, 2.6, -388, 113.2, 3.3, -369.1, 116.7, 2.4, -376.4, 120, 2.2, -383.7, 123.5, 3.5,
  -363.5, 125.8, 3.4, -371.3, 129.8, 2.4, -378.6, 134, 2.4, -357.6, 136.5, 3.2, -367.9, 137.2, 2, -374.6, 141.5, 1.9, -364.1, 143.6, 1.7, -352.2, 146.4, 3.1, -381.9, 147.4, 2.5, -371.1, 147.7, 1.6, -378.4, 157.8, 3.2,
  -345.2, 158.4, 2.9, -341.4, 167, 2.7, -375.5, 169.4, 3, -351.1, 178.3, 4.8,
  // South square.
  -336, 245, 2.3, -330.5, 242.5, 2.2, -325.5, 239.5, 1.6, -320.8, 237.3, 2.2, -332.5, 251, 1.9, -328.3, 247.7, 2, -323, 245.5, 1.2, -318, 243, 1.8, -326.7, 261.3, 2.8, -322.3, 259, 2, -317, 255.7, 2.4, -312, 253.5, 3.7,
  // Between the Llano and the small roundabout.
  -465, -70, 3.9, -459.6, -60.6, 3.9, -454.4, -50, 3.2, -448.6, -39.6, 3.7, -443.2, -29.6, 3.6, -438.6, -21.6, 3.6, -434.6, -12.6, 4, -458.4, -98.4, 2.1, -453.2, -88.6, 1.9, -448.8, -80, 2.4, -443.6, -70.6, 2.2, -438.4, -60.4, 2.2, -433.4, -52, 2.6,
  -456.6, -124, 2.1, -450, -124, 2, -444.4, -121.4, 2.5, -434.6, -120, 2, -428.6, -120, 1.9, -444.4, -114, 2.8, -433, -113.6, 3.4, -441.6, -102.4, 3.3, -436, -106, 3.6, -431.6, -101.6, 3.4, -435.4, -91.6, 3.6, -430, -86, 2.8];
for (let i = 0; i < TREES.length; i += 3) {
  const [x, z, r] = TREES.slice(i, i + 3);
  if (roadGap(x, z) < .5 || blockedAt(x, z, .3)) continue
  shade(x, z, r, 3 + r * .75, { leaf: luck(z, x) < .3 ? 1 : 0, tint: .92 + .1 * luck(x, z), clear: .42 })
}
// Big trees of the two islands before the gate and the shrubbery south of it.
for (const [x, z, r, h, leaf] of [[-375.3, 209.4, 4.6, 7.6, 0], [-351, 202.6, 6.2, 10, 0], [-345.4, 196, 4.4, 8, 1], [-358.6, 200.6, 3.8, 6.6, 1], [-342, 224, 3, 3.9, 1], [-346, 227.8, 3.1, 4.2, 0], [-350.6, 231.4, 2.4, 3.4, 1], [-355, 237, 3.2, 3.6, 1], [-342, 290, 3.6, 5, 0], [-349, 292, 2.8, 4.4, 1]])
  if (roadGap(x, z) > .6) shade(x, z, r, h, { leaf, tint: .84, clear: h < 5 ? .12 : .3 });
for (let i = 0; i < 26; i++) { const x = -361 + 17 * luck(i, 3), z = 194 + 14 * luck(i, 8); if (roadGap(x, z) > 1) add(x, z, detail => shrub(x, -.05, z, .9, .8, detail)) }
// Clipped balls and the small round monument of the first island.
for (const [x, z, r] of [[-368.4, 221.2, 1.15], [-373.1, 224, 1]]) { solidCircle(x, z, .5); add(x, z, detail => { for (let i = 0; i < (detail ? 5 : 2); i++) shrub(x, -.1 + i * .24, z, r * (1 - .1 * i), r * 1.05, detail) }) }
solidCircle(-371.6, 220.4, .7);
add(-371.6, 220.4, () => { cylinder(-371.6, 220.4, 0, 1, .3, 0xd6d1c4, 16); cylinder(-371.6, 220.4, .3, .55, 1.15, 0xbab3a4, 12); cylinder(-371.6, 220.4, 1.45, .7, .14, 0xd6d1c4, 16) });
for (let i = 0; i < 16; i++) { const t = i / 15, x = -375.6 + (luck(i, 1) - .5) * 7 * (1 - t), z = 235.8 + 20 * t; if (roadGap(x, z) > .3) add(x, z, detail => i % 3 ? shrub(x, -.05, z, .75, .6 + .5 * luck(i, 2), detail) : tuft(x, 0, z, .9)) }
// The red hedge at the edge of the dock.
for (let i = 0; i < 24; i++) {
  const x = -326 + 29.5 * i / 23, z = 271.4 - 15.6 * i / 23;
  add(x, z, detail => { const first = hub.frontTint.length; shrub(x, -.05, z, 1.15, 1.1 + .3 * luck(i, 5), detail); hub.foliageTint(first, 1.25, .62, .6) })
}
// Row of palms along the walk, beside the fence.
for (const [x, z] of [[-371.8, 97.8], [-369.3, 103], [-366.5, 108], [-363.9, 113.6], [-361.3, 118.3], [-359, 123.1], [-356.2, 128.9], [-351.1, 133.2], [-348.7, 138.6], [-346.1, 143.9], [-343.6, 148.1], [-341, 153.6], [-337.7, 159.4], [-335.2, 164.4], [-332.8, 168.3], [-306.9, 160.3], [-303.9, 165.6], [-300.9, 170.9]]) {
  if (roadGap(x, z) < .4) continue;
  solidCircle(x, z, .22);
  add(x, z, detail => { palm(x, z, 5.2 + 1.3 * luck(x, z)); if (detail) shrub(x - .9, -.05, z + .5, .7, .75, true) })
}

// The median of the avenue south of the small roundabout: a kerbed bed with a
// palm every sixteen metres. It follows the widest point between both ways.
const WEST = [[25, -436], [38.2, -430.7], [68.2, -421], [131.5, -408.2], [146.1, -405.2], [178.3, -397.1], [190.5, -394.6]], EAST = [[25, -425.4], [48.8, -416.2], [68.3, -411.3], [143.3, -395.5], [177.4, -387.2], [183.9, -384.5], [189.3, -380.3]];
const along = (list, z) => { for (let i = 1; i < list.length; i++) if (z <= list[i][0]) { const [a, x] = list[i - 1], [b, X] = list[i]; return x + (X - x) * (z - a) / (b - a) } return list.at(-1)[1] };
for (let z = 32, k = 0; z < 187; z += 2.7, k++) {
  const x = (along(WEST, z) + along(EAST, z)) / 2, best = roadGap(x, z);
  if (best < .16) continue;
  if (blockedAt(x, z, .2)) continue;
  const w = min(3.4, best * 2), a = 1.35, tall = k % 6 === 2;
  if (tall) solidCircle(x, z, .22);
  add(x, z, detail => {
    box(x, -.1, z, 2.72, .3, w, 0xd0cabd, a); box(x, .2, z, 2.7, .03, max(.1, w - .3), 0x7a6547, a);
    if (tall) palm(x, z, 6 + luck(z, 1));
    else if (k % 6 === 3 || luck(z, 2) < .62) shrub(x, .12, z, .62, .5 + .5 * luck(z, 3), detail)
  })
}

// White stone benches of the squares.
for (const [x, z] of SLABS) {
  solidBox(x, z, 7.2, 2.1, -.47, 'wall');
  add(x, z, detail => localFrame(x, z, -.47, () => {
    box(0, 0, 0, 6.8, .36, 1.7, 0xb9b3a6); box(0, .36, 0, 7.2, .14, 2.1, 0xf0ede4);
    if (detail) for (const u of [-1.8, 1.8]) box(u, .5, 0, .03, .012, 2.1, 0xbcb7ab)
  }))
}
CARS.forEach(([x, z], i) => { if (i % 9 !== 4 && roadGap(x, z) > 1.4 && !blockedAt(x, z, .9)) standing(x, z, .98 + (i % 5 === 2 ? PI : 0), parkingColors[(i * 7 + 3) % parkingColors.length]) });
for (const [x, z] of [[-398, 88], [-385, 117], [-372, 155], [-362, 171], [-345, 172], [-409, 20], [-343, 240], [-332, 226], [-318, 232], [-303, 245], [-349, 262], [-340, 277], [-447, -62], [-436, -36], [-456, -108], [-424, -6]])
  if (roadGap(x, z) > .6 && !blockedAt(x, z, .3)) { solidCircle(x, z, .1); add(x, z, () => waterfrontLight(x, z, 6.4)) }
for (const [x, z, a] of [[-394.5, 74, 1.3], [-388, 94.5, 1.3], [-380, 128, 1.1], [-431, -72, 1.45], [-433, -40, 1.2], [-447, -92, .2]]) if (roadGap(x, z) > 1.5 && !blockedAt(x, z, 1)) bench(x, z, a);
// Low white walls and the raised bed of the northern garden.
for (const [x, z, X, Z] of [[-458, -70, -453, -57], [-453, -57, -447.5, -59.6], [-444, -43, -440, -31], [-440, -31, -434.8, -33.4]]) {
  const mx = (x + X) / 2, mz = (z + Z) / 2, a = atan2(Z - z, X - x), d = hypot(X - x, Z - z);
  if (roadGap(mx, mz) < 1 || blockedAt(mx, mz, .4)) continue;
  solidBox(mx, mz, d, .45, a, 'wall'); add(mx, mz, () => { box(mx, -.1, mz, d, .52, .45, 0xe9e5da, a); box(mx, .42, mz, d + .1, .08, .6, 0xf4f1e8, a) })
}
if (!blockedAt(-430.4, -21, 2)) {
  solidBox(-430.4, -21, 12, 5.4, 1.12, 'wall');
  add(-430.4, -21, detail => localFrame(-430.4, -21, 1.12, () => { box(0, -.1, 0, 12, .6, 5.4, 0xcfc8b9); box(0, .5, 0, 11.4, .03, 4.8, 0x735440); for (let i = 0; i < 14; i++) shrub(-5 + i * .77, .46, 1.6 * sin(i * 2.4), .8, .7, detail) }))
}

// ------------------------------------------------------------- roundabouts
const curb = (x, z, r, w = .34, h = .32, k = 0xd9d5ca) => { for (let i = 0; i < 24; i++) { const a = (i + .5) * PI / 12, X = x + r * cos(a), Z = z + r * sin(a); add(X, Z, () => box(X, -.12, Z, r * PI / 12 + .05, h + .12, w, k, a + PI / 2)) } };
const isle = (x, z, r, type) => localObstacle(Array.from({ length: 48 }, (_, i) => i % 2 ? z + r * sin((i - 1) * PI / 24) : x + r * cos(i * PI / 24)), type);
{
  const { x, z } = RINGS[0];
  curb(x, z, 6.3); curb(x, z, 5.2, .22, .4, 0xece8dd); isle(x, z, 6.4, 'kerb'); solidCircle(x, z, 1.3);
  (hub.fountainSounds ||= []).push({ x, z });
  add(x, z, detail => {
    const n = detail ? 20 : 10;
    for (let i = 0; i < 22; i++) { const a = i * 2.4, q = 2 + 2.6 * Math.sqrt(i / 22); if (i % 4 === 3) { const first = hub.frontTint.length; shrub(x + q * cos(a), 0, z + q * sin(a), .7, .6, detail); hub.foliageTint(first, 1.3, .7, .6) } else shrub(x + q * cos(a), 0, z + q * sin(a), .62, .45 + .3 * luck(i, 1), detail) }
    cylinder(x, z, 0, 1.45, .55, 0xf1eee6, n); disc(x, .57, z, 1.25, 1.25, 0x6fa7b4, n);
    cylinder(x, z, .3, .24, 1.2, 0xf1eee6, 10); cylinder(x, z, 1.5, .75, .14, 0xf4f1ea, n); cylinder(x, z, 1.6, .15, .7, 0xf1eee6, 8); cylinder(x, z, 2.3, .38, .1, 0xf4f1ea, n)
  })
}
export const mast = (x, z, h) => {
  solidCircle(x, z, .5);
  add(x, z, () => { cylinder(x, z, -.1, .8, .5, 0xaaa59a, 12) });
  group(1400, () => {
    const M = frame(x, z, 0);
    M.tube(0, 0, 0, .32, .15, h, lit(0xa4abad), 10); M.tube(0, 0, h - .6, 1.5, 1.5, .16, lit(0x7f888b), 14);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; M.box(1.75 * cos(a), 1.75 * sin(a), h - .75, .62, .34, .46, lit(0xe9e3cb), 1, a) }
  })
};
{
  const { x, z, r } = RINGS[1];
  curb(x, z, r, .4, .55); isle(x, z, r + .2, 'wall'); mast(x, z, 27);
  for (let i = 0; i < 3; i++) { const X = x + 5.4 * cos(i * 2.1 + .6), Z = z + 5.4 * sin(i * 2.1 + .6); add(X, Z, detail => { cylinder(X, Z, 0, .8, .6, 0xc6beae, 12); shrub(X, .5, Z, .95, .9, detail) }) }
}
{
  const { x, z, r } = RINGS[2];
  curb(x, z, r, .45, .6); isle(x, z, r + .2, 'wall'); mast(x, z, 27);
  for (let i = 0; i < 74; i++) {
    const a = i * 2.39996, q = 5.6 + 7.4 * Math.sqrt(i / 74), X = x + q * cos(a), Z = z + q * sin(a), t = luck(i, 6);
    add(X, Z, detail => { const first = hub.frontTint.length; if (t < .12) tuft(X, 0, Z, 1.1); else shrub(X, -.05, Z, .8 + .5 * t, .6 + .8 * luck(i, 7), detail); if (t > .84) hub.foliageTint(first, 1.35, .75, .62) })
  }
  for (const [u, v] of [[-8.6, 3.4], [7.6, -6.2], [4.8, 8.6]]) { const X = x + u, Z = z + v; solidCircle(X, Z, .25); add(X, Z, () => palm(X, Z, 5.6 + luck(X, Z))) }
}

const clearBefore = hub.keepClear;
hub.keepClear = (x, z) => x > -472 && x < -286 && z > -128 && z < 298 || !!clearBefore?.(x, z);
