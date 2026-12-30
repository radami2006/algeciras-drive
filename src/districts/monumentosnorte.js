import { hub, register } from '../core/hub.js';
import { PI, atan2, buildings, cos, hypot, sin } from '../core/network.js';
import { insideRing, solidBox } from '../core/roam.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, shrub } from '../scene/vegetation.js';
import { open, paint, pathOf, roadGap, tree } from './campo.js';
import { claim } from './naves.js';
register({ get monumentosnorte() { return monumentosnorte } });

// Landmarks of the north that were missing: the stone tambourine of the fair on
// its roundabout, the domed hermitage of Los Milagros, the row of palms of El
// Pajarete with its blue kerb and the red pergola by the parish of La Trinidad.
// Places: OpenStreetMap (ODbL) and PNOA orthophoto (IGN, CC BY 4.0). Shapes and
// colours by eye from Google Street View (images up to 2025); sizes approximate.

// ---- Monumento al Pandero: two pillars and a great disc on three steps.
{
  const X = -1424.5, Z = -1018, A = atan2(-.574, .819), STONE = 0xb3a08f, DARK = 0x9a8878;
  solidBox(X, Z, 10.4, 2.6, A, 'wall');
  add(X, Z, detail => localFrame(X, Z, A, () => {
    for (let i = 0; i < 3; i++) box(0, i * .32 - (i ? 0 : .5), 0, 7 - i * .7, .32 + (i ? 0 : .5), 2.6 - i * .5, i % 2 ? DARK : STONE);
    for (const s of [-1, 1]) {
      const u = s * 4.4;
      box(u, -.5, 0, 1.5, 1.1, 1.5, DARK); box(u, .6, 0, 1.12, 6.6, 1.12, STONE); box(u, 7.2, 0, 1.5, .3, 1.5, DARK);
      for (let k = 0; k < 4; k++) { const e = [[-.55, -.55], [.55, -.55], [.55, .55], [-.55, .55], [-.55, -.55]]; tri([u + e[k][0], 7.5, e[k][1]], [u + e[k + 1][0], 7.5, e[k + 1][1]], [u, 9.1, 0], STONE, .85 + k * .08) }
      if (detail) { box(u, 9.05, 0, .4, .4, .4, DARK); for (const y of [2.2, 3.8, 5.4]) box(u, y, 0, 1.16, .05, 1.16, DARK) }
    }
    // The disc: a thick rim, a sunken skin and the jingles as slots in the rim.
    const n = detail ? 28 : 14, y = 3.75, R = 2.8, P = (r, t, v) => [r * cos(t), y + r * sin(t), v];
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n, b = a + 2 * PI / n, slot = detail && i % 4 === 0 ? DARK : STONE;
      quad(P(R, a, -.4), P(R, b, -.4), P(R, b, .4), P(R, a, .4), slot, .8 + .25 * sin(a));
      for (const s of [-1, 1]) { quad(P(R - .45, a, .4 * s), P(R - .45, b, .4 * s), P(R, b, .4 * s), P(R, a, .4 * s), slot, 1); tri([0, y, .28 * s], P(R - .45, a, .28 * s), P(R - .45, b, .28 * s), 0xa8978a, .96 + .06 * (i % 3)) }
    }
    if (detail) for (const s of [-1, 1]) for (const [u, v, w] of [[-.5, .9, 2.1], [.1, 1.4, 1.5], [-.2, -.4, 2.6], [.3, -1, 2.1], [.1, .3, 1.4]]) box(u, y + v, .3 * s, w, .16, .06, DARK)
  }))
}

// Low clipped bushes round it, no trees.
for (const [u, v, r] of [[-7.6, .6, .8], [-6.4, 1.6, .7], [-5.6, -1.9, .6], [6.4, 1.7, .5], [8, .5, 1], [7.2, -1.6, .8], [0, -4.4, .6], [2.6, 4.2, .5]]) {
  const x = -1424.5 + .819 * u + .574 * v, z = -1018 - .574 * u + .819 * v;
  add(x, z, detail => shrub(x, .2, z, r, .85, detail))
}

// ---- Hermitage of Los Milagros: an octagon with an arcade, a drum and a dome.
{
  const hit = buildings.find(([, p]) => insideRing(-991, -2724.8, p) && p.length === 16);
  if (hit) {
    const p = hit[1], X = -991.2, Z = -2724.8, WHITE = 0xf6f4ee, SHADE = 0x5b5a58, turn = atan2(-4.6, 7), low = 4.4, high = 8.6, D = 4.8;
    claim(p, high);
    const ex = X + 8.6 * cos(turn), ez = Z + 8.6 * sin(turn); solidBox(ex, ez, 3.2, 5.4, turn, 'building');
    add(X, Z, detail => localFrame(X, Z, 0, () => {
      const c = []; for (let i = 0; i < 16; i += 2) c.push([p[i] - X, p[i + 1] - Z]);
      const at = (q, k, y) => [q[0] * k, y, q[1] * k];
      for (let i = 0; i < 8; i++) {
        const a = c[i], b = c[(i + 1) % 8], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = hypot(b[0] - a[0], b[1] - a[1]), l = .9 + .12 * cos(atan2(m[1], m[0]) - .8);
        quad(at(a, 1, -.6), at(b, 1, -.6), at(b, 1, low), at(a, 1, low), WHITE, l);
        quad(at(a, 1.04, low), at(b, 1.04, low), at(b, 1.04, low + .3), at(a, 1.04, low + .3), WHITE, l * 1.03);
        quad(at(a, 1.04, low + .3), at(b, 1.04, low + .3), at(b, .78, low + .5), at(a, .78, low + .5), WHITE, 1.06);
        quad(at(a, .8, low + .3), at(b, .8, low + .3), at(b, .8, high), at(a, .8, high), WHITE, l);
        quad(at(a, .84, high), at(b, .84, high), at(b, .84, high + .25), at(a, .84, high + .25), WHITE, l * 1.03);
        tri(at(a, .84, high + .25), at(b, .84, high + .25), [0, high + .3, 0], WHITE, 1.05);
        // Pointed arches, three to a side, and a slit in the drum.
        const f = (s, y, k = 1.012) => at([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], k, y), k = d > 6.5 ? 3 : 2;
        for (let j = 0; j < k; j++) { const s = (j + .5) / k, w = .32 / k; quad(f(s - w, .3), f(s + w, .3), f(s + w, 2.6), f(s - w, 2.6), SHADE, .9); tri(f(s - w, 2.6), f(s + w, 2.6), f(s, 3.6), SHADE, .9) }
        if (detail) quad(f(.46, 5.6, .812), f(.54, 5.6, .812), f(.54, 7.4, .812), f(.46, 7.4, .812), SHADE)
      }
      const n = detail ? 20 : 10, m = detail ? 7 : 4, S = (i, j) => { const t = i * 2 * PI / n, q = j * PI / 2 / m; return [D * cos(q) * cos(t), high + .3 + D * sin(q), D * cos(q) * sin(t)] };
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) quad(S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1), WHITE, .9 + .1 * cos(i * 2 * PI / n - .8) + .08 * j / m);
      cylinder(0, 0, high + D + .2, .35, .5, WHITE, 8); box(0, high + D + .7, 0, .1, 1.5, .1, 0x4a4a48); box(0, high + D + 1.6, 0, .75, .1, .1, 0x4a4a48);
    }));
    // The porch, with a gable for one bell.
    add(X, Z, detail => localFrame(X, Z, turn, () => {
      box(8.6, -.6, 0, 3.2, 5, 5.4, WHITE); box(8.6, 4.4, 0, 3.5, .25, 5.7, WHITE);
      const o = 10.22; for (const [v, w, h] of [[0, 1, 3], [-1.9, .5, 2.4], [1.9, .5, 2.4]]) { quad([o, 0, v - w], [o, 0, v + w], [o, h - .6, v + w], [o, h - .6, v - w], v ? SHADE : 0x6b4a30); tri([o, h - .6, v - w], [o, h - .6, v + w], [o, h + .3, v], SHADE) }
      for (const v of [-.95, .95]) box(9.6, 4.6, v, .7, 2, .6, WHITE); box(9.6, 6.5, 0, .7, .5, 2.5, WHITE);
      tri([9.6, 7, -1.3], [9.6, 7, 1.3], [9.6, 8.1, 0], WHITE); tri([9.6, 7, 1.3], [9.6, 7, -1.3], [9.6, 8.1, 0], WHITE, .8);
      if (detail) { cylinder(9.6, 0, 5.3, .38, .7, 0x6d5a35, 8); box(9.6, 8, 0, .08, .9, .08, 0x4a4a48); box(9.6, 8.5, 0, .08, .08, .5, 0x4a4a48) }
    }))
  }
}

// ---- El Pajarete: a lawn between two roads, a blue kerb and eleven palms.
const LAWN = [-1894, -662.7, -1904.9, -665.8, -1907.4, -665.6, -1910.6, -664.1, -1912.8, -660.9, -1913.4, -657.8, -1912.2, -654.9, -1910.4, -653, -1908.3, -652.1, -1875.3, -643.1, -1873.6, -642.9, -1871.7, -644, -1870.4, -647.5, -1868.3, -654.1, -1868.2, -655.6, -1869.4, -656.6];
// The lawn reaches the asphalt, with no pavement between, and the blue follows
// its edge: from the outline outwards to where the street of the game begins.
const EDGE = [];
for (let i = 0; i < LAWN.length; i += 2) {
  const x = LAWN[i], z = LAWN[i + 1], X = LAWN[(i + 2) % LAWN.length], Z = LAWN[(i + 3) % LAWN.length], d = hypot(X - x, Z - z), n = Math.max(1, Math.round(d / 2));
  for (let k = 0; k < n; k++) {
    const a = x + (X - x) * k / n, b = z + (Z - z) * k / n, f = [(Z - z) / d, -(X - x) / d], s = insideRing(a + f[0] * .3, b + f[1] * .3, LAWN) ? -1 : 1;
    let r = 0; while (r < 5 && roadGap(a + f[0] * s * r, b + f[1] * s * r) > .3) r += .2;
    if (r < 5) EDGE.push(a + f[0] * s * r, b + f[1] * s * r)
  }
}
const lawn = pathOf(EDGE.length > 20 ? EDGE : LAWN), paved = hub.paintPavements;
hub.paintPavements = (c, x, z) => { paved?.(c, x, z); if (x > -2045 && x < -1860 && z > -790 && z < -635) { c.save(); c.fillStyle = '#6f8d47'; c.fill(lawn); c.restore() } };
paint([-1920, -673, -1861, -636], 9, c => { c.strokeStyle = '#3f6fa8'; c.lineWidth = .5; c.lineJoin = 'round'; c.stroke(lawn) });
const palms = [[-1903.7, -654.8], [-1898.8, -653.7], [-1893.9, -652.7], [-1888.7, -651.2], [-1883.7, -649.6], [-1879.1, -648.6], [-1901.9, -662.7], [-1896.6, -661.2], [-1892, -660.2], [-1886.9, -658.8], [-1881.2, -657.3]];
const before = hub.keepClear;
hub.keepClear = (x, z) => x > -1920 && x < -1861 && z > -673 && z < -636 || hypot(x + 1424.5, z + 1018) < 14 || !!before?.(x, z);
for (const [x, z] of palms) if (roadGap(x, z) > .5) tree(x, z, 'palm', .95);

// ---- The pergola of avenida Holanda: brick pillars under blue beams.
{
  const row = []; for (let i = 0; i < 8; i++) for (const r of [-1.6, 1.6]) { const x = -884.5 + r, z = -1972 + i * 2.9; if (open(x, z, .35, 1) && !blockedAt(x, z, .4)) row.push([x, z, i]) }
  for (const [x, z] of row) { solidBox(x, z, .5, .5, 0, 'post'); add(x, z, detail => { box(x, -.3, z, .46, 2.9, .46, 0x9c4334); if (detail) box(x, 0, z, .6, .35, .6, 0x8a3a2e); box(x, 2.6, z, .22, .2, 3, 0x3b7f9b) }) }
  for (const [x, z] of row) if (x < -884.5 && row.some(q => q[0] > x && q[1] === z)) add(x, z, () => { for (const t of [0, .95, 1.9]) box(x + 1.6, 2.8, z + t, 4.4, .16, .12, 0x3b7f9b) })
}
const monumentosnorte = { palms, EDGE };
export { monumentosnorte };
