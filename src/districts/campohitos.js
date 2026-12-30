import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, box, cylinder, disc, polygon, quad, scene, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { planOf } from '../scene/barrios.js';
import { blockedAt, boulder, cane } from '../scene/vegetation.js';
import { atm, atmGLSL } from '../scene/skystate.js';
import { taller } from './taller.js';
import { bench, lamp, luck, open, paint, paintLayers, pathOf, roadGap, site, spaced, tables, tree } from './campo.js';

// Buildings that tell one town of the bay from another. Sources: footprints
// from OpenStreetMap, seen against the PNOA orthophoto; San Isidro, see campo.js.
// The two Torres de Hercules (Rafael de La-Hoz, 2009) stand 100 m high inside
// a lattice of letters. No picture was found of Santa Maria la Coronada, so its
// front is approximate: only plan, roofs and the place of its tower are known.
const find = (x, z) => buildings.find(([, p]) => abs(p[0] - x) < 90 && abs(p[1] - z) < 90 && insideRing(x, z, p));
const models = new Map();
const STONE = 0xcbb58b, STONE2 = 0xb39a70, LIME = 0xf5efe1, TILE = 0xb5653f, DARK = 0x23262a, WOOD = 0x55392a;

// ------------------------------------------------------------------ vocabulary
// Everything in a local frame whose +z is the front.
function arch(x, y, z, w, h, k, n = 8) { // a flat opening with a round head
  const r = w / 2, rise = h - r;
  quad([x - r, y, z], [x + r, y, z], [x + r, y + rise, z], [x - r, y + rise, z], k);
  for (let i = 0; i < n; i++) { const a = i * PI / n, b = a + PI / n; tri([x, y + rise, z], [x + r * cos(a), y + rise + r * sin(a), z], [x + r * cos(b), y + rise + r * sin(b), z], k) }
}
function prism(ring, y, h, k, R = ring) { // walls between two rings of the same size
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b] = ring[i], [c, d] = ring[j], l = hypot(c - a, d - b) || 1;
    quad([a, y, b], [c, y, d], [R[j][0], y + h, R[j][1]], [R[i][0], y + h, R[i][1]], k, .8 + .2 * ((c - a) / l * .7 + abs(d - b) / l * .3))
  }
  for (let i = 1; i < n - 1; i++) tri([R[0][0], y + h, R[0][1]], [R[i][0], y + h, R[i][1]], [R[i + 1][0], y + h, R[i + 1][1]], k, 1.08)
}
const chamfer = (x, z, w, c) => { const r = w / 2; return [[x - r + c, z + r], [x + r - c, z + r], [x + r, z + r - c], [x + r, z - r + c], [x + r - c, z - r], [x - r + c, z - r], [x - r, z - r + c], [x - r, z + r - c]] };
function cap(x, y, z, r, h, k, n = 10, power = .5) { // dome or spire by rings
  const m = low ? 3 : 5;
  for (let j = 0; j < m; j++) { const t = j / m, u = (j + 1) / m, R = q => r * (1 - q) ** power; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = a + 2 * PI / n; quad([x + R(t) * cos(a), y + h * t, z + R(t) * sin(a)], [x + R(t) * cos(b), y + h * t, z + R(t) * sin(b)], [x + R(u) * cos(b), y + h * u, z + R(u) * sin(b)], [x + R(u) * cos(a), y + h * u, z + R(u) * sin(a)], k, .85 + .25 * sin(a + .7)) } }
}
function finial(x, y, z) { cylinder(x, z, y, .05, 1.8, 0x3d3a36, 5); box(x, y + 1.05, z, .8, .09, .09, 0x3d3a36) }
// Gabled hall from z to z - L; the walls sink into the ground.
function hall(x, z, W, L, eaves, rise, wall, detail, roof = TILE) {
  const w = W / 2;
  box(x, 0, z - L / 2, W, eaves, L, wall);
  for (const [Z, f] of [[z, 1], [z - L, .7]]) tri([x - w, eaves, Z], [x + w, eaves, Z], [x, eaves + rise, Z], wall, f);
  const n = detail && !low ? max(4, Math.round(L / 1.6)) : 1;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) quad([x + s * (w + .4), eaves - .15, z + .25 - (L + .5) * i / n], [x + s * (w + .4), eaves - .15, z + .25 - (L + .5) * (i + 1) / n], [x, eaves + rise + .12, z + .25 - (L + .5) * (i + 1) / n], [x, eaves + rise + .12, z + .25 - (L + .5) * i / n], roof, (s > 0 ? 1 : .82) * (i % 2 ? .93 : 1.03));
  if (detail) box(x, eaves + rise + .02, z - L / 2, .36, .2, L + .5, 0x9c5334)
}
// The mapped outline as the lower body, so that walls and collisions agree.
function body(p, h, wall, roof, detail, blind) {
  const n = p.length / 2; let t = 0;
  for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; t += p[i] * p[j + 1] - p[j] * p[i + 1] }
  const g = Math.sign(t);
  for (let i = 0; i < n; i++) {
    const x = p[2 * i], z = p[2 * i + 1], j = (i + 1) % n, X = p[2 * j], Z = p[2 * j + 1], d = hypot(X - x, Z - z) || 1, u = (X - x) / d, v = (Z - z) / d, f = .82 + .22 * (v - u * .65) * g;
    const at = (s, y, r) => [x + u * s + v * g * r, y, z + v * s - u * g * r];
    quad([x, 0, z], [X, 0, Z], [X, h, Z], [x, h, z], wall, f);
    if (!detail) continue;
    quad(at(0, .7, .03), at(d, .7, .03), at(d, 0, .03), at(0, 0, .03), 0xb7a88b, f);
    quad(at(-.2, h - .1, .3), at(d + .2, h - .1, .3), at(d + .2, h + .12, .3), at(-.2, h + .12, .3), 0xded3bb, f); quad(at(-.2, h - .1, 0), at(d + .2, h - .1, 0), at(d + .2, h - .1, .3), at(-.2, h - .1, .3), 0xded3bb, .6);
    // High windows, deep in the wall, but none behind an added front.
    if (blind && hypot((x + X) / 2 - blind[0], (z + Z) / 2 - blind[1]) < 9) continue;
    for (let s = 3; s < d - 2; s += 5.2) { quad(at(s - .55, h - 2.6, .04), at(s + .55, h - 2.6, .04), at(s + .55, h - .9, .04), at(s - .55, h - .9, .04), 0xd8cbb0, f); quad(at(s - .38, h - 2.42, .06), at(s + .38, h - 2.42, .06), at(s + .38, h - 1.08, .06), at(s - .38, h - 1.08, .06), DARK, 1.2) }
  }
  polygon(p, h + .1, roof)
}
function bell(x, y, z, r = .42) { cylinder(x, z, y, r, r * 1.5, 0x7a5a2e, 8); cylinder(x, z, y + r * 1.5, r * .5, .16, 0x5e4526, 6) }

// ------------------------------------------------------------------ San Isidro
{
  const hit = find(-4765, -6105), STONE = 0xc0a376, STONE2 = 0xa3875c;
  // Middle of the front, which looks on to the Plaza de la Iglesia.
  const X = -4757, Z = -6130.2, a = atan2(-.4, -.915);
  if (hit) models.set(hit[1], (h, p, detail) => {
    body(p, 6.8, LIME, 0xa85c3a, detail, [X, Z]);
    localFrame(X, Z, a, () => {
      hall(0, -3, 12, 41, 10.6, 3.2, LIME, detail);
      hall(0, -33, 21, 9, 9.6, 2.6, LIME, detail);
      // Side fronts: lean-to roofs and one round window each.
      for (const s of [-1, 1]) {
        quad([s * 4, 0, -.4], [s * 11.4, 0, -.4], [s * 11.4, 7.4, -.4], [s * 4, 11.4, -.4], LIME, 1);
        quad([s * 4, 11.4, -.2], [s * 11.6, 7.3, -.2], [s * 11.6, 7.8, -.2], [s * 4, 11.9, -.2], STONE, 1.05);
        quad([s * 4, 11.9, -.2], [s * 11.6, 7.8, -.2], [s * 11.6, 7.8, -4], [s * 4, 11.9, -4], TILE, 1);
        quad([s * 11.4, 0, -.4], [s * 11.4, 0, -4], [s * 11.4, 7.5, -4], [s * 11.4, 7.5, -.4], LIME, s > 0 ? .9 : .7);
        const ring = (r, z, k) => { for (let i = 0; i < 12; i++) { const b = i * PI / 6, c = b + PI / 6; tri([s * 7.4, 6.1, z], [s * 7.4 + r * cos(b), 6.1 + r * sin(b), z], [s * 7.4 + r * cos(c), 6.1 + r * sin(c), z], k) } };
        ring(1.15, -.34, STONE); ring(.78, -.3, DARK); box(s * 11, 0, -.3, .8, 7.6, .4, STONE)
      }
      // Tower-front: portal, balcony window and two bodies of bells.
      const c = .4, seams = (w, y, h, z) => { if (detail && !low) for (let q = y + .7; q < y + h; q += .7) box(0, q, z + .005, w, .035, .02, STONE2) };
      box(0, 0, c, 9.4, 10.6, 8, STONE); seams(9.3, 0, 10.6, c + 4);
      arch(0, 0, c + 4.06, 3.6, 6, STONE2); arch(0, 0, c + 4.1, 2.8, 5.4, WOOD);
      for (const s of [-1, 1]) for (const q of [2.35, 3.95]) { cylinder(s * q, c + 4.5, 0, .36, 6.6, 0xd8c59d, detail ? 9 : 5); box(s * q, 0, c + 4.5, .95, 1.1, .95, STONE2); box(s * q, 6.6, c + 4.5, .95, .35, .95, STONE2) }
      for (const s of [-1, 1]) { arch(s * 3.15, 2.2, c + 4.06, .95, 2.4, DARK, 6); box(s * 3.15, 2.2, c + 4.2, .4, 1.5, .3, 0xded3bb) }
      box(0, 6.95, c + 4.35, 9.3, .75, 1.4, 0xd8c59d); box(0, 10.4, c, 10, .7, 8.7, 0xd8c59d);
      box(0, 11, c, 8.4, 8, 7.2, STONE); seams(8.3, 11, 8, c + 3.6);
      box(0, 11.2, c + 4, 4.4, .25, 1.2, STONE2); for (let i = -4; i <= 4; i++) box(i * .5, 11.4, c + 4.5, .07, .95, .07, 0x33383a); box(0, 12.35, c + 4.5, 4.4, .08, .1, 0x33383a);
      box(0, 11.4, c + 3.62, 2, 3.7, .1, DARK); for (const s of [-1.5, 1.5]) { cylinder(s, c + 3.85, 11.4, .22, 3.8, 0xd8c59d, 7); }
      box(0, 15.2, c + 3.8, 4, .4, .7, 0xd8c59d); tri([-2.1, 15.6, c + 4.1], [2.1, 15.6, c + 4.1], [0, 17, c + 4.1], 0xd8c59d, 1.05); tri([-2.1, 15.6, c + 3.6], [2.1, 15.6, c + 3.6], [0, 17, c + 4.1], STONE2);
      for (const s of [-1, 1]) for (const e of [-1, 1]) box(s * 3.95, 11, c + e * 3.35, .8, 8, .8, 0xd8c59d);
      box(0, 18.8, c, 9.1, .7, 7.9, 0xd8c59d);
      for (const [y, H, w] of [[19.5, 7, 6.6], [26.9, 5.4, 4.9]]) {
        prism(chamfer(0, c, w, w * .2), y, H, STONE); prism(chamfer(0, c, w + .8, w * .22), y + H, .45, 0xd8c59d);
        const t = w / 2;
        for (const s of [-1, 1]) {
          if (y < 20 && s < 0) continue;
          arch(0, y + 1, c + s * (t + .03), w * .34, H * .68, DARK); bell(0, y + 2, c + s * (t + .08), .5)
        }
        for (const s of [-1, 1]) if (y > 20 || detail) { const q = s * (t + .03), r = w * .17, m = y + 1 + H * .5; quad([q, y + 1, c - r], [q, y + 1, c + r], [q, m, c + r], [q, m, c - r], DARK); for (let i = 0; i < 6; i++) { const b = i * PI / 6, e = b + PI / 6; tri([q, m, c], [q, m + r * sin(b), c + r * cos(b)], [q, m + r * sin(e), c + r * cos(e)], DARK) } }
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { box(u * t * .84, y + H + .45, c + v * t * .84, .4, .7, .4, STONE2); cap(u * t * .84, y + H + 1.15, c + v * t * .84, .22, .8, STONE2, 6, 1) }
      }
      cap(0, 32.75, c, 2.05, 2.1, 0xc9b48b, detail ? 12 : 8); cylinder(0, c, 34.6, .5, 1.1, 0xd8c59d, 8); cap(0, 35.7, c, .62, .8, 0xc9b48b, 8); finial(0, 36.4, c)
    })
  })
}

// -------------------------------------------------------- Santa Maria la Coronada
{
  const hit = find(5030, -8860), X = 5016, Z = -8859.5, a = atan2(1, -.05);
  if (hit) models.set(hit[1], (h, p, detail) => {
    body(p, 8.4, LIME, 0xa85c3a, detail, [X, Z]);
    localFrame(X, Z, a, () => {
      hall(0, -.4, 11.5, 33, 13, 3.6, LIME, detail);
      hall(0, -21, 21, 9, 12, 3, LIME, detail);
      // Front: pilasters, a carved door, a window and a stepped gable.
      box(0, 0, -.2, 12.6, 13.6, 1, 0xf0e6d0);
      for (const s of [-1, 1]) for (const q of [6, 2.9]) box(s * q, 0, .42, .8, q > 4 ? 13.8 : 8.2, .4, STONE);
      box(0, 13.5, 0, 13.4, .6, 1.4, STONE); box(0, 8.1, .5, 7.2, .5, .8, STONE);
      const g = [[-6, 14.1], [6, 14.1], [5.2, 15.6], [3.2, 16.2], [2.4, 18], [0, 19.1], [-2.4, 18], [-3.2, 16.2], [-5.2, 15.6]];
      for (const z of [.3, -.6]) for (let i = 1; i < g.length - 1; i++) tri([...g[0], z], [...g[i], z], [...g[i + 1], z], 0xf0e6d0, z > 0 ? 1 : .7);
      for (let i = 1; i < g.length; i++) { const [u, y] = g[i], [U, V] = g[(i + 1) % g.length]; if (i < g.length - 1) quad([u, y, .45], [U, V, .45], [U, V + .25, -.7], [u, y + .25, -.7], STONE, 1.1) }
      arch(0, 0, .36, 4.2, 6.6, STONE); arch(0, 0, .42, 3, 5.6, WOOD); arch(0, 9.4, .36, 2.2, 3.2, STONE); arch(0, 9.7, .42, 1.5, 2.6, DARK);
      finial(0, 19.1, 0);
      // The tower stands to the north of the front, under a tiled spire.
      localFrame(-9.6 * -1, -3.6, 0, () => {
        for (const [y, H, w] of [[0, 15, 5.6], [15.5, 6.4, 5.2]]) { box(0, y, 0, w, H, w, y ? 0xf0e6d0 : LIME); for (const s of [-1, 1]) for (const e of [-1, 1]) box(s * w * .47, y, e * w * .47, .6, H, .6, STONE); box(0, y + H, 0, w + .9, .5, w + .9, STONE) }
        for (const s of [-1, 1]) { arch(0, 16.7, s * 2.64, 1.7, 3.9, DARK); bell(0, 17.8, s * 2.7); const q = s * 2.64; quad([q, 16.7, -.85], [q, 16.7, .85], [q, 20.2, .85], [q, 20.2, -.85], DARK) }
        const r = [[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]];
        r.forEach(([u, v], i) => { const [U, V] = r[(i + 1) % 4]; for (let k = 0; k < 4; k++) { const f = 1 - k / 4, F = 1 - (k + 1) / 4; quad([u * f, 22.4 + k * 1.25, v * f], [U * f, 22.4 + k * 1.25, V * f], [U * F, 23.65 + k * 1.25, V * F], [u * F, 23.65 + k * 1.25, v * F], k % 2 ? 0xc8684a : 0xe9ddc6, [.75, .9, 1.05, .85][i]) } });
        finial(0, 27.3, 0); box(0, 9.5, 2.84, 1.7, 1.7, .08, 0xf7f4ea); box(0, 10.3, 2.9, .08, .65, .04, DARK); box(.2, 10.3, 2.9, .5, .08, .04, DARK)
      })
    })
  });
  // Chequered paving in front of it; the larger square to the south has trees.
  paint([4966, -8880, 5018, -8842], 7, c => {
    const path = pathOf([4982, -8868.5, 5005, -8871, 5014.5, -8871.5, 5015, -8849, 4982, -8846.5]);
    c.save(); c.clip(path); c.translate(5000, -8860); c.rotate(.06);
    for (let i = -26; i < 26; i++) for (let j = -22; j < 22; j++) { c.fillStyle = (i + j) % 2 ? '#d9d5cc' : '#8d8478'; c.fillRect(i * .9, j * .9, .92, .92) }
    c.restore()
  });
  for (const [x, z] of [[5011, -8870], [5011.5, -8851.5], [5004, -8851], [4996.5, -8851.5]]) if (open(x, z, .5, .5) && spaced(x, z, 3)) tree(x, z, 'orange', .4);
  tables(5007, -8846.5, 0, 0xe9e2cf);
  // Plaza de Armas: three rows of trees and a bar under its awning.
  for (let z = -8838; z < -8796; z += 7) for (const x of [5024.5, 5031]) if (open(x - (z + 8838) * .02, z, .5, .6) && spaced(x, z, 4)) x < 5030 && floor(z) % 2 ? bench(x, z, PI / 2) : tree(x, z, 'orange', luck(x, z));
  paint([5019, -8848, 5040, -8788], 7, c => { c.fillStyle = '#beb3a4'; c.fill(pathOf([5021, -8846.5, 5036, -8844.5, 5034.5, -8791, 5021.5, -8793.5])); c.strokeStyle = '#a08a76'; c.lineWidth = .5; for (let z = -8845; z < -8792; z += 7) { c.beginPath(); c.moveTo(5021, z); c.lineTo(5036, z + 1.5); c.stroke() } });
  for (const z of [-8830, -8812]) tables(5028, z, PI / 2, 0xc8452f)
}

// ------------------------------------------------------------- smaller churches
// A gabled front with a door, a round window and a bell-gable, on the longest
// axis of the plan. style: wall, trim.
function chapel(x, z, wall, trim, tall = 0, to) {
  const hit = find(x, z);
  if (!hit) return;
  models.set(hit[1], (h, p, detail, style) => {
    const { box: q, area } = planOf(h, p, style);
    // Towards a named square, if there is one, whichever axis that is.
    if (to) { const u = (to[0] - q.cx) * q.c + (to[1] - q.cz) * q.s, v = (to[1] - q.cz) * q.c - (to[0] - q.cx) * q.s; if (abs(v) > abs(u)) { [q.len, q.dep] = [q.dep, q.len]; q.a += PI / 2; [q.c, q.s] = [cos(q.a), sin(q.a)] } }
    const L = q.len, W = q.dep, solid = area / (L * W) > .72;
    // The end that looks on to more open ground is the front.
    const free = s => { const X = q.cx + q.c * s * (L / 2 + 4), Z = q.cz + q.s * s * (L / 2 + 4); return buildings.some(([, r]) => abs(r[0] - X) < 60 && abs(r[1] - Z) < 60 && insideRing(X, Z, r)) ? 99 : roadGap(X, Z) }, s = to ? (to[0] - q.cx) * q.c + (to[1] - q.cz) * q.s > 0 ? 1 : -1 : free(1) <= free(-1) ? 1 : -1;
    body(p, solid ? min(h, 5.2) : min(h, 5), wall, TILE, detail);
    localFrame(q.cx + q.c * s * L / 2, q.cz + q.s * s * L / 2, q.a - s * PI / 2, () => {
      const w = min(W, 13), e = solid ? 5.3 : 6, r = w * .3;
      if (solid) hall(0, 0, w, L, e, r, wall, detail); else hall(0, 0, w * .8, L * .8, e, r, wall, detail);
      box(0, 0, .1, min(w, 7.5), e + .3, .3, wall); for (const g of [-1, 1]) box(g * min(w, 7.5) / 2, 0, .2, .5, e + .4, .4, trim);
      arch(0, 0, .3, 2.7, 4.1, trim); arch(0, 0, .34, 1.9, 3.4, WOOD);
      for (let i = 0; i < 10; i++) { const b = i * PI / 5, c = b + PI / 5; tri([0, e, .32], [.75 * cos(b), e + .75 * sin(b), .32], [.75 * cos(c), e + .75 * sin(c), .32], 0x2f4858) }
      const y = e + r * .55;
      box(0, y, 0, 3.2, 3.8, .8, wall); box(0, y + 3.8, 0, 3.6, .3, 1.1, trim); for (const f of [-1, 1]) { arch(0, y + .8, f * .43, 1.3, 2.4, DARK); } bell(0, y + 1.5, .5, .34);
      tri([-1.8, y + 4.1, .5], [1.8, y + 4.1, .5], [0, y + 5.2, .5], wall); tri([-1.8, y + 4.1, -.5], [1.8, y + 4.1, -.5], [0, y + 5.2, -.5], wall, .8); for (const g of [-1, 1]) quad([g * 1.9, y + 4.1, .55], [g * 1.9, y + 4.1, -.55], [0, y + 5.3, -.55], [0, y + 5.3, .55], trim);
      finial(0, y + 5.2, 0);
      if (tall) { const X = w / 2 + 1.6; box(X, 0, -3, 3.2, tall, 3.2, wall); box(X, tall, -3, 3.8, .35, 3.8, trim); for (const f of [-1, 1]) arch(X, tall - 4, -3 + f * 1.63, 1.2, 3, DARK); cap(X, tall + .35, -3, 2, 3.4, TILE, 4, 1); finial(X, tall + 3.7, -3) }
    })
  })
}
chapel(150, -5113, 0xf4efe3, 0xc9ab72, 15, [165, -5080]);
chapel(4316, -8884, 0xf6f2e6, 0xc97a4a);
chapel(5159, -9112, 0xf6f2e6, 0xc7a76a);
chapel(4799, -5718, 0xf4eee0, 0x8fa3a8, 0, [4793, -5693]);
chapel(1552, -8496, 0xf6f2e6, 0x8d6a4c);
chapel(5808, -5215, 0xefe6d6, 0xa9673f, 17);

// ------------------------------------------------------------------- bullrings
function bullring(X, Z, R, r, H, wall, trim) {
  const parts = buildings.filter(([, p]) => { const x = p[0], z = p[1]; return abs(hypot(x - X, z - Z) - R) < 9 || insideRing(X + R * .85, Z, p) && hypot(x - X, z - Z) < R + 12 });
  const ring = parts.sort((a, b) => b[1].length - a[1].length)[0];
  if (!ring || hypot(ring[1][0] - X, ring[1][1] - Z) > R + 12) return;
  models.set(ring[1], (h, p, detail) => {
    const base = elevation(p[0], p[1]), y0 = elevation(X, Z) - base, n = detail ? 40 : 20, at = (i, q, y) => [X + q * cos(i * 2 * PI / n), y, Z + q * sin(i * 2 * PI / n)];
    for (let i = 0; i < n; i++) {
      const a = (i + .5) * 2 * PI / n, f = .8 + .24 * sin(a + .8), g = 1.6 - f * .75, foot = min(y0, elevation(X + R * cos(a), Z + R * sin(a)) - base) - .8;
      quad(at(i, R, foot), at(i + 1, R, foot), at(i + 1, R, y0 + H), at(i, R, y0 + H), wall, f);
      quad(at(i, R + .3, y0 + H - .5), at(i + 1, R + .3, y0 + H - .5), at(i + 1, R + .3, y0 + H), at(i, R + .3, y0 + H), trim, f);
      quad(at(i, R + .3, y0 + H), at(i + 1, R + .3, y0 + H), at(i + 1, R - 4, y0 + H + 1), at(i, R - 4, y0 + H + 1), TILE, f);
      // Two storeys of arches, and doors at the four quarters.
      const m = [-sin(a), cos(a)], c = [cos(a), sin(a)], w = R * PI / n * .5, gate = i % (n / 4) === 0;
      for (const [y, t] of [[0, H * .42], [H * .52, H * .36]]) {
        const P = (s, v) => [X + c[0] * (R + .06) + m[0] * s, y0 + y + v, Z + c[1] * (R + .06) + m[1] * s], k = y ? DARK : gate ? 0x8c2f24 : 0x4d4238;
        quad(P(-w, 0), P(w, 0), P(w, t - w), P(-w, t - w), k); for (let j = 0; j < 4; j++) { const b = j * PI / 4, e = b + PI / 4; tri(P(0, t - w), P(w * cos(b), t - w + w * sin(b)), P(w * cos(e), t - w + w * sin(e)), k) }
      }
      // Stands in five steps down to the barrier.
      for (let j = 0; j < 5; j++) {
        const o = R - (R - r) * j / 5, q = R - (R - r) * (j + 1) / 5, y = y0 + 1.3 + (H - 2) * (1 - (j + 1) / 5);
        quad(at(i, o, y), at(i + 1, o, y), at(i + 1, q, y), at(i, q, y), j % 2 ? 0xc9c0ae : 0xd8d0be, 1.05); quad(at(i, q, y), at(i + 1, q, y), at(i + 1, q, y - (H - 2) / 5), at(i, q, y - (H - 2) / 5), 0xa89e8c, g)
      }
      quad(at(i, r - 1.2, y0), at(i + 1, r - 1.2, y0), at(i + 1, r - 1.2, y0 + 1.35), at(i, r - 1.2, y0 + 1.35), 0xa8322a, g)
    }
    disc(X, y0 + .12, Z, r - 1.2, r - 1.2, 0xd9b26a, n); const E = r - 5, k = 24;
    for (let i = 0; i < k; i++) { const a = i * 2 * PI / k, b = a + 2 * PI / k; quad([X + E * cos(a), y0 + .15, Z + E * sin(a)], [X + E * cos(b), y0 + .15, Z + E * sin(b)], [X + (E - .2) * cos(b), y0 + .15, Z + (E - .2) * sin(b)], [X + (E - .2) * cos(a), y0 + .15, Z + (E - .2) * sin(a)], 0xf3efe4) }
  });
  for (const [, p] of parts) if (p !== ring[1] && hypot(p[0] - X, p[1] - Z) < R) models.set(p, () => {})
}
bullring(4509, -8795, 32, 20, 8, 0xf3ead6, 0xc98f3a);
bullring(-4380, -5435, 36, 22, 10, 0xe9d3ad, 0x9c4a34);

// ---------------------------------------------------------------- old watchtowers
function watchtower(x, z, h, w) {
  const hit = find(x, z);
  if (!hit) return;
  models.set(hit[1], (H, p, detail, style) => {
    const { box: q } = planOf(H, p, style);
    localFrame(q.cx, q.cz, q.a, () => {
      const r = w / 2, a = [[-r, r], [r, r], [r, -r], [-r, -r]], b = a.map(([u, v]) => [u * .86, v * .86]);
      prism(a, 0, .5, 0x9c8b6b); prism(a, .4, h, 0xb7a27c, b); box(0, h + .3, 0, w * .92, .4, w * .92, 0xa8946f);
      for (const s of [-1, 0, 1]) for (const e of [-1, 1]) { box(s * w * .36, h + .7, e * w * .4, w * .16, .9, .45, 0xb7a27c); box(e * w * .4, h + .7, s * w * .36, .45, .9, w * .16, 0xb7a27c) }
      box(0, h * .55, r * .93, .9, 1.7, .1, DARK); box(0, h * .5, r * .95, 1.3, .2, .3, 0x9c8b6b);
      if (detail && !low) for (let i = 0; i < 26; i++) { const s = luck(i, 3) - .5, y = .8 + luck(3, i) * (h - 2), t = 1 - .14 * y / h; box(s * w * .8, y, r * t + .01, .7, .35, .05, i % 2 ? 0xa08d69 : 0xc6b48e); box(r * t + .01, y, s * w * .8, .05, .35, .7, i % 2 ? 0xa08d69 : 0xc6b48e) }
    })
  })
}
watchtower(780, -5035, 12, 6.4);
watchtower(2762, -5779, 11, 5.6);

// -------------------------------------------------------- market of Los Barrios
{
  const hit = find(-4663, -5740);
  if (hit) models.set(hit[1], (h, p, detail) => {
    const n = p.length / 2, x = p.reduce((t, v, i) => i % 2 ? t : t + v / n, 0), z = p.reduce((t, v, i) => i % 2 ? t + v / n : t, 0);
    body(p, 5, 0xefe2c6, 0x9b5a3c, false);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = [p[2 * i], p[2 * i + 1]], B = [p[2 * j], p[2 * j + 1]], g = (q, t) => [x + (q[0] - x) * t, z + (q[1] - z) * t], f = .85 + .2 * sin(i * 2 * PI / n);
      const [a, b, c, d, e, k] = [g(A, 1.2), g(B, 1.2), g(A, .32), g(B, .32), g(A, 1.01), g(B, 1.01)], m = t => [e[0] + (k[0] - e[0]) * t, e[1] + (k[1] - e[1]) * t];
      quad([a[0], 4.6, a[1]], [b[0], 4.6, b[1]], [d[0], 8, d[1]], [c[0], 8, c[1]], i % 2 ? 0x6f7f86 : 0x7d8d93, f); quad([c[0], 8, c[1]], [d[0], 8, d[1]], [d[0], 9.2, d[1]], [c[0], 9.2, c[1]], 0x9fc0c8, f); tri([c[0], 9.2, c[1]], [d[0], 9.2, d[1]], [x, 11, z], 0x6f7f86, f);
      const u = m(.18), v = m(.82); quad([u[0], 0, u[1]], [v[0], 0, v[1]], [v[0], 3.6, v[1]], [u[0], 3.6, u[1]], i % 2 ? 0x35484e : 0x7f8a8a, 1); cylinder(a[0] * .98 + x * .02, a[1] * .98 + z * .02, 0, .14, 4.7, 0xd9d2c2, 6)
    }
  })
}

// ------------------------------------------------ textured pieces, seen from afar
const panel = (map, extra = '') => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...atm, map: { value: map } },
  vertexShader: `varying vec2 q;varying vec3 w,fine;
    void main(){q=uv;w=position;vec3 rel=fine=w-cameraPosition;rel.y-=dot(rel.xz,rel.xz)/14300000.;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,
  fragmentShader: `uniform sampler2D map;varying vec2 q;varying vec3 w,fine;${atmGLSL}
    void main(){vec4 t=texture2D(map,q);if(t.a<.5)discard;vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));vec3 v=cameraPosition-w;if(dot(N,v)<0.)N=-N;
      float d=length(v);vec3 c=t.rgb*t.rgb;c*=skyLightRaw(max(0.,dot(N,sunVec)))*1.15;${extra}
      gl_FragColor=vec4(mix(sqrt(max(c,vec3(0.))),hazeTint*vec3(.9,.93,.94),.78*(1.-exp(-d*.00016))),1.);}`
});
function sheet(w, h, draw) {
  const s = document.createElement('canvas'); s.width = w; s.height = h; draw(s.getContext('2d'));
  const map = new T.CanvasTexture(s); map.wrapS = T.RepeatWrapping; map.anisotropy = 4; return map
}
function raiseSheet(pos, uv, mat) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere();
  const m = new T.Mesh(g, mat); m.layers.enable(1); scene.add(m); return m
}
// Torres de Hercules: the letters are the structure, floors show between them.
{
  const map = sheet(1024, 1024, c => {
    c.fillStyle = '#2c3d49'; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#354854' : '#26343f'; c.fillRect(0, i * 51.2, 1024, 40); c.fillStyle = '#8fa0a6'; c.fillRect(0, i * 51.2 + 40, 1024, 6) }
    c.fillStyle = '#f2f0ea'; c.strokeStyle = '#f2f0ea'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9;
    ['NON PLVS', 'VLTRA NON', 'PLVS VLTRA', 'NON PLVS'].forEach((row, j) => { const s = row.replace(' ', ''), n = s.length; for (let i = 0; i < n; i++) { c.save(); c.translate((i + .5) * 1024 / n, 128 + j * 256); c.font = 'bold 300px Arial, sans-serif'; const w = c.measureText(s[i]).width; c.scale(1024 / n / w * 1.06, 1.17); c.fillText(s[i], 0, 14); c.restore() } });
    for (let j = 0; j <= 4; j++) c.fillRect(0, j * 256 - 8, 1024, 16)
  });
  const pos = [], uv = [];
  for (const [x, z] of [[985, -6209.5], [964, -6186.5]]) {
    const hit = find(x, z), y = elevation(x, z) - .5, n = 28, R = 12.6, P = (i, r, h) => [x + r * cos(i * 2 * PI / n), y + h, z + r * sin(i * 2 * PI / n)];
    if (hit) models.set(hit[1], (h, p, detail) => { const b = elevation(p[0], p[1]), o = y - b; for (const [h, r, k] of [[.01, 13.4, 0xd8d6cf], [100, 13.1, 0xe5e3dc]]) { cylinder(x, z, o + h, r, 1.2, k, detail ? 28 : 14) } });
    const quadUV = (a, b, c, d, u, U, v, V) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u, v, U, v, U, V, u, v, U, V, u, V) };
    for (let i = 0; i < n; i++) {
      quadUV(P(i, R, 0), P(i + 1, R, 0), P(i + 1, R, 100), P(i, R, 100), -i * 2 / n, -(i + 1) * 2 / n, 0, 1);
      quadUV(P(i, R, 100), P(i + 1, R, 100), P(i + 1, 2, 100.4), P(i, 2, 100.4), .001, .002, .001, .002);
      quadUV(P(i, 3.4, 100), P(i + 1, 3.4, 100), P(i + 1, 3.4, 104), P(i, 3.4, 104), .001, .002, .999, 1);
      quadUV(P(i, .35, 104), P(i + 1, .35, 104), P(i + 1, .1, 126), P(i, .1, 126), .001, .002, .999, 1)
    }
  }
  raiseSheet(pos, uv, panel(map, 'c+=vec3(1.,.72,.38)*lampK*(1.-t.g)*.35*step(.5,fract(sin(floor(w.y/5.)*7.1+floor(q.x*24.))*437.5));'));
  const mid = find(974, -6199); if (mid) models.set(mid[1], (h, p, detail) => body(p, 96, 0x6f8894, 0x6f7c80, detail && false))
}

// ------------------------------------------------------------- public buildings
// Whatever the map says about its walls, a town hall is not a block of flats:
// tall framed windows on every side, a cornice, a parapet and a portal on the
// front. Their plans are real, their elevations approximate.
// A front that has to look on to its square: the longest wall on that side.
const FACES = new Map();
function frontOf(p, plan) {
  const to = FACES.get(p);
  if (!to) return plan.main || plan.edges.find(e => e.d > 4);
  const { cx, cz } = plan.box, d = hypot(to[0] - cx, to[1] - cz);
  return plan.edges.filter(e => e.nx || e.nz).sort((a, b) => b.d * (b.nx * (to[0] - cx) + b.nz * (to[1] - cz)) / d - a.d * (a.nx * (to[0] - cx) + a.nz * (to[1] - cz)) / d)[0] || plan.main
}
const COATS = [[0xf5efe1, 0xc9a566], [0xe9d3a4, 0xf4efe2], [0xf4f1e8, 0xa8684a], [0xe6d9c6, 0x8a9298], [0xdcb99a, 0xf4efe2]];
function civic(h, p, detail, style) {
  const plan = planOf(h, p, style), n = p.length / 2, H = max(4.4, min(h, 13)), floors = max(1, Math.round(H / 4)), F = (H - .5) / floors, [wall, trim] = COATS[floor(luck(p[0], p[1]) * COATS.length)], main = frontOf(p, plan);
  let t = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; t += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1] }
  const g = Math.sign(t), base = elevation(p[0], p[1]);
  for (let i = 0; i < n; i++) {
    const x = p[2 * i], z = p[2 * i + 1], j = (i + 1) % n, X = p[2 * j], Z = p[2 * j + 1], d = hypot(X - x, Z - z);
    if (d < .05) continue;
    const u = (X - x) / d, v = (Z - z) / d, f = .84 + .2 * (v - u * .65) * g, at = (s, y, r) => [x + u * s + v * g * r, y, z + v * s - u * g * r], foot = min(0, elevation(X, Z) - base, elevation(x, z) - base) - .8;
    const panel = (s, S, y, Y, r, k, q = f) => quad(at(s, y, r), at(S, y, r), at(S, Y, r), at(s, Y, r), k, q);
    const band = (y, Y, r, k) => { panel(-r, d + r, y, Y, r, k); quad(at(-r, Y, 0), at(d + r, Y, 0), at(d + r, Y, r), at(-r, Y, r), k, 1.1); quad(at(-r, y, 0), at(d + r, y, 0), at(d + r, y, r), at(-r, y, r), k, .6) };
    panel(0, d, foot, H, 0, wall); panel(0, d, H, H + .9, 0, wall); quad(at(0, H, -.3), at(d, H, -.3), at(d, H + .9, -.3), at(0, H + .9, -.3), wall, f * .8); quad(at(0, H + .9, .06), at(d, H + .9, .06), at(d, H + .9, -.3), at(0, H + .9, -.3), trim);
    // Downhill sides get further storeys below the first, down to the street.
    const low0 = -floor(max(0, .6 - foot - .8) / F), ground = low0 * F; panel(0, d, foot, ground + .75, .05, trim); band(H - .15, H + .15, .32, trim);
    if (d < 2.4) continue;
    if (detail) { for (const s of [0, d - .5]) panel(s, s + .5, ground + .75, H - .15, .07, trim); for (let k = low0 + 1; k < floors; k++) band(k * F + .01, k * F + .2, .12, trim) }
    const front = main && abs((x + X) / 2 - main.mx) + abs((z + Z) / 2 - main.mz) < .4, bays = max(1, floor((d - 1) / 3.3)), step = d / bays;
    for (let b = 0; b < bays; b++) for (let k = low0; k < floors; k++) {
      const s = (b + .5) * step, y = k * F + (k > low0 ? .75 : 1.05), Y = min(k * F + F - .75, y + 2.3), door = front && k === low0 && b === bays >> 1;
      if (door) {
        const G = max(ground, min(elevation(x, z), elevation(X, Z)) - base);
        panel(s - 1.6, s + 1.6, G, G + 3.05, .12, trim); panel(s - 1.1, s + 1.1, G, G + 2.75, .16, 0x4a3326, 1); if (detail) { panel(s - .03, s + .03, G, G + 2.75, .18, 0x20160f, 1); for (const q of [-1.75, 1.75]) { const c = at(s + q, 0, .42); cylinder(c[0], c[2], G, .19, 3.05, trim, 8) } }
        const c = at(s, 0, .4); box(c[0], G + 3.05, c[2], 4.3, .28, 1, trim, atan2(v, u)); const q = at(s, 0, .75); box(q[0], G - .1, q[2], 4.6, .26, 1.5, 0xc4bba8, atan2(v, u)); continue
      }
      panel(s - .82, s + .82, y - .18, Y + .2, .07, trim); panel(s - .6, s + .6, y, Y, .1, 0x2b3b46, 1.1);
      if (detail) { panel(s - .035, s + .035, y, Y, .12, 0xe9e4d6, 1); panel(s - .6, s + .6, (y + Y) / 2 + .3, (y + Y) / 2 + .37, .12, 0xe9e4d6, 1); if (!low) quad(at(s - .95, y - .18, .24), at(s + .95, y - .18, .24), at(s + .95, y - .18, 0), at(s - .95, y - .18, 0), trim, 1.15) }
    }
  }
  polygon(p, H, 0xb9a48c)
}

// ---------------------------------------------------- names on public buildings
{
  const NAMES = [[-4771, -6162, 'CASINO'], [-4760, -6176, 'AYUNTAMIENTO DE LOS BARRIOS'], [-4647, -5983, 'BIBLIOTECA MUNICIPAL'], [-4764, -6249, 'MUSEO DE HISTORIA NATURAL'], [-4627, -5863, 'POLICÍA LOCAL'], [-4827, -5878, 'CENTRO DE SALUD'], [-4889, -5905, 'APEADERO DE AUTOBUSES'], [-4157, -6146, 'POLIDEPORTIVO SAMUEL AGUILAR'],
    [-4372, -5836, 'COLEGIO'], [-4439, -5543, 'COLEGIO'], [-1872, -4868, 'ESTACIÓN DE LOS BARRIOS'], [244, -5046, 'POLIDEPORTIVO LAS MARISMAS'], [890, -4993, 'COLEGIO'], [709, -4876, 'PUESTO DE COSTAS'], [2348, -5754, 'CONSULTORIO DE GUADARRANQUE'], [2256, -5985, 'ALCALDÍA DE GUADARRANQUE'],
    [4906, -5805, 'COLEGIO'], [4870, -5717, 'CENTRO DE SALUD'], [4816, -5902, 'CENTRO CÍVICO'], [4748, -5650, 'EDIFICIO MUNICIPAL'], [4347, -8907, 'AYUNTAMIENTO DE SAN ROQUE', [4400, -8907]], [4418, -8933, 'CUARTEL DIEGO SALINAS', [4418, -8890]], [4419, -8888, 'EDIFICIO DIEGO SALINAS', [4419, -8930]], [4392, -8973, 'POLICÍA LOCAL'], [4150, -8809, 'CENTRO DE SALUD'], [4272, -8807, 'PISCINA MUNICIPAL'], [4349, -8812, 'COLEGIO CARTEIA'], [4624, -8720, 'PABELLÓN MUNICIPAL'],
    [4581, -8833, 'EDIFICIO ALAMEDA'], [4646, -8840, 'TEATRO JUAN LUIS GALIARDO'], [4836, -8853, 'MUSEO MUNICIPAL'], [4934, -9193, 'MERCADO DE ABASTOS'], [4991, -8882, 'PALACIO DE LOS GOBERNADORES'], [5053, -8831, 'CENTRO DE ARTE'], [1078, -8818, 'ALCALDÍA DE LA ESTACIÓN'], [1593, -8458, 'CONSULTORIO DE TARAGUILLA'], [708, -7052, 'BOMBEROS'], [1344, -8763, 'COLEGIO']];
  const rows = 40, map = sheet(1024, rows * 48, c => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    NAMES.forEach(([, , t], i) => { c.fillStyle = '#ece6d6'; c.fillRect(0, i * 48 + 1, 1024, 46); c.strokeStyle = '#2d4a57'; c.lineWidth = 3; c.strokeRect(5, i * 48 + 5, 1014, 38); c.fillStyle = '#2d4a57'; c.font = '600 30px "Trebuchet MS", Arial, sans-serif'; c.letterSpacing = '4px'; c.save(); c.translate(512, i * 48 + 25); c.scale(min(1.5, 960 / c.measureText(t).width), 1); c.fillText(t, 0, 0); c.restore() })
  });
  const pos = [], uv = [];
  NAMES.forEach(([x, z, t, to], i) => {
    const hit = find(x, z) || buildings.filter(([, p]) => hypot(p[0] - x, p[1] - z) < 30).sort((a, b) => hypot(a[1][0] - x, a[1][1] - z) - hypot(b[1][0] - x, b[1][1] - z))[0];
    if (!hit || models.has(hit[1])) return;
    if (!/POLIDEPORTIVO|PABELL|PISCINA|MERCADO/.test(t)) models.set(hit[1], civic);
    if (to) FACES.set(hit[1], to);
    const plan = planOf(...hit), e = frontOf(hit[1], plan); if (!e?.nx && !e?.nz) return;
    const w = min(e.d * .8, .32 * t.length + 1.2), h = w / 21.3 * 1.5, g = max(elevation(e.x, e.z), elevation(e.X, e.Z)), y = min(plan.level + hit[0] - h - .25, g + 3.4), v = (r, s, k) => [e.mx + e.nx * r + e.u * s * w / 2, y + k * h, e.mz + e.nz * r + e.v * s * w / 2];
    // Left to right as read from the street.
    const d = e.nx * e.v - e.nz * e.u > 0 ? 1 : -1, V = 1 - i / rows, U = 1 - (i + 1) / rows, r = .5;
    pos.push(...v(r, d, 0), ...v(r, -d, 0), ...v(r, -d, 1), ...v(r, d, 0), ...v(r, -d, 1), ...v(r, d, 1)); uv.push(0, U, 1, U, 1, V, 0, U, 1, V, 0, V);
    add(e.mx, e.mz, detail => { if (detail) for (const s of [-.4, .4]) { const q = v(r / 2, s * 2, 0), a = atan2(e.v, e.u); box(q[0], y - elevation(e.mx, e.mz) + h * .5, q[2], .06, .06, r, 0x555c5c, a) } })
    // Three flags over the door of a town hall.
    if (/AYUNTAMIENTO|ALCALD/.test(t)) for (const s of [-1, 0, 1]) { const q = v(.2, s * .5, 0), b = v(1.7, s * .5, 0); site(q[0], q[2], () => { const Y = y + 1.4, k = [0xc8452f, 0x2f7d46, 0x2c5fae][s + 1], o = [0xe8c33c, 0xf4f2ea, 0xe8c33c][s + 1]; quad([q[0], Y, q[2]], [b[0], Y + 1, b[2]], [b[0], Y + 1.06, b[2]], [q[0], Y + .06, q[2]], 0xd8d8d0); for (let j = 0; j < 3; j++) quad([b[0], Y + 1 - j * .42, b[2]], [q[0] * .45 + b[0] * .55, Y + .55 - j * .42, q[2] * .45 + b[2] * .55], [q[0] * .45 + b[0] * .55, Y + .13 - j * .42, q[2] * .45 + b[2] * .55], [b[0], Y + .58 - j * .42, b[2]], j === 1 ? o : k) }) }
  });
  if (pos.length) raiseSheet(pos, uv, panel(map))
}

const plain = hub.building;
hub.building = (h, p, detail, style) => { const own = models.get(p); if (own) own(h, p, detail, style); else plain(h, p, detail, style) };

// -------------------------------------------------- the riverside of Palmones
{
  const bank = [[62, -5049], [118, -5036], [190, -5009], [262, -4987], [332, -4962], [402, -4940], [470, -4923], [540, -4905], [612, -4889], [660, -4873], [716, -4853]];
  const along = (step, fn) => { let left = 0; for (let i = 1; i < bank.length; i++) { const [x, z] = bank[i - 1], [X, Z] = bank[i], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d; let t = left; for (; t < d; t += step) fn(x + u * t, z + v * t, u, v, i * 1000 + t); left = t - d } };
  const back = 10, line = bank.flatMap(([x, z]) => [x + .27 * back, z - .96 * back]);
  paint([50, -5070, 730, -4850], 7, c => { const p = pathOf(line, false); c.lineCap = 'butt'; c.lineJoin = 'round'; for (const [w, k] of [[5.6, '#8f8577'], [5, '#beb3a4'], [.5, '#a5644a']]) { c.lineWidth = w; c.strokeStyle = k; c.stroke(p) } });
  // Posts and rails over the water, lamps and palms behind.
  along(2.4, (x, z, u, v) => {
    const o = 7, a = [x + v * o, z - u * o], b = [a[0] + u * 2.4, a[1] + v * 2.4];
    if (elevation(...a) < .6 || blockedAt(...a, .4) || roadGap(...a) < .4) return;
    localObstacle([...a, ...b], 'guardrail');
    site(...a, detail => { const y = elevation(...a), Y = elevation(...b); box(a[0], y - .3, a[1], .1, 1.35, .1, 0xe9e6dc); for (const h of detail ? [.5, .98] : [.98]) quad([a[0], y + h, a[1]], [b[0], Y + h, b[1]], [b[0], Y + h + .07, b[1]], [a[0], y + h + .07, a[1]], 0x3d6f86) })
  });
  let k = 0;
  along(9, (x, z, u, v) => { const o = 14, X = x + v * o, Z = z - u * o; k++; if (!open(X, Z, .8, .8) || !spaced(X, Z, 4)) return; if (k % 3 === 0) lamp(X, Z); else if (k % 3 === 1) tree(X, Z, 'palm', luck(X, Z)); else bench(X, Z, atan2(v, u)) });
  // Loose stone from the rail down to the water.
  along(1.5, (x, z, u, v, i) => { for (const o of [.4, 1.9, 3.4, 4.9]) { const q = luck(i, o), s = o + q - .5, X = x + v * s, Z = z - u * s; if (elevation(X, Z) > 1.3 || roadGap(X, Z) < 1 || blockedAt(X, Z, .5)) continue; add(X, Z, detail => { if (detail || o > 1 && o < 4) boulder(X, Z, .55 + .4 * luck(o, i)) }) } });
  // Small boats on their moorings and two landing stages.
  const HULL = [0x2f7f92, 0xf2efe6, 0xb5442f, 0x3f7f5a, 0xe0a93a, 0x5b7f9a, 0xe9e2cf];
  along(23, (x, z, u, v, i) => { const q = luck(i, 3), o = -(9 + 22 * q), X = x + v * o, Z = z - u * o; if (elevation(X, Z) > -.5) return; const a = atan2(v, u) + PI / 2 + .5 * (q - .5), L = 4.2 + 2 * luck(3, i); solidBox(X, Z, 1.7, L, a, 'wall'); site(X, Z, detail => localFrame(X, Z, a, () => taller.boat(L, 1.8, .8, HULL[floor(luck(i, 9) * 7)], 0x3a3f40, i % 3 === 0 ? 1 : 0, detail, -.28))) });
  for (const [x, z, X, Z] of [[93, -5011, 99, -5044], [413, -4918, 420, -4944], [433, -4912, 440, -4938]]) {
    const d = hypot(X - x, Z - z), a = atan2(X - x, -(Z - z));
    site((x + X) / 2, (z + Z) / 2, detail => { for (let i = 0; i < d; i += detail ? .5 : 4) box(x + (X - x) * (i + .2) / d, .62, z + (Z - z) * (i + .2) / d, 1.9, .1, detail ? .42 : 4, i % 1 ? 0xa98a62 : 0x97784f, a); for (let i = 1; i < d; i += 5) for (const s of [-.85, .85]) cylinder(x + (X - x) * i / d + s * cos(a), z + (Z - z) * i / d + s * sin(a), -2.4, .11, 3.9, 0x6d5337, 6) })
  }
  // The salt marsh: glasswort in rust and olive, bare mud by the creeks, reeds
  // and white waders.
  const marsh = [-250, -5080, -150, -5098, -90, -5088, 40, -4980, 180, -4890, 390, -4830, 560, -4765, 630, -4735, 470, -4660, 380, -4560, 150, -4508, -40, -4520, -190, -4500, -205, -4600, -245, -4790, -245, -4985];
  // Opaque greens and muds only: a wash over the bare ground reads as paving.
  for (const pass of [0, 1]) for (let i = 0; i < (pass ? 4200 : 2300); i++) {
    const x = -255 + 890 * luck(i, 1), z = -5095 + 605 * luck(1, i), r = (pass ? .9 : 7) + (pass ? 3.4 : 9) * luck(i, 7), k = pass ? ['#7f8158', '#93926a', '#8d8258', '#8f7c5c', '#74774f', '#867f55'][i % 6] : '#87865d';
    if (insideRing(x, z, marsh)) paint([x - r * 1.7, z - r * 1.7, x + r * 1.7, z + r * 1.7], 8 + pass, c => { c.fillStyle = k; c.beginPath(); c.ellipse(x, z, r * 1.7, r, luck(i, i) * 3, 0, 2 * PI); c.fill() })
  }
  paint([-290, -5125, 670, -4470], 10, c => {
    c.lineCap = c.lineJoin = 'round';
    for (let j = 0; j < 7; j++) for (const [w, k] of [[5.4, '#8f7c5c'], [2.8, '#5d7f86']]) {
      let X = [-215, -60, 90, 150, 330, 470, 20][j], Z = [-4900, -5040, -4950, -4540, -4590, -4800, -4560][j], A = [.3, 1.9, 2.1, -1.2, -1.7, 2.6, -2][j]; c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(X, Z);
      for (let i = 0; i < 26; i++) { A += (luck(i, j) - .5) * 1.3; X += 7 * cos(A); Z += 7 * sin(A); if (!insideRing(X, Z, marsh)) break; c.lineTo(X, Z) } c.stroke()
    }
  });
  const mud = (x, z) => insideRing(x, z, marsh) && elevation(x, z) > .25 && elevation(x, z) < 1.6;
  for (let i = 0; i < (low ? 220 : 520); i++) { const x = -250 + 880 * luck(i, 21), z = -5095 + 600 * luck(21, i); if (mud(x, z)) add(x, z, detail => { if (detail || i % 3 === 0) cane(x, z, .9 + 1.1 * luck(i, 5), 0, detail) }) }
  // Low cushions of glasswort, green in summer and red by the autumn.
  for (let i = 0; i < (low ? 300 : 900); i++) { const x = -250 + 880 * luck(i, 41), z = -5095 + 600 * luck(41, i); if (mud(x, z)) add(x, z, detail => { const r = .5 + .7 * luck(i, 8), h = .28 + .3 * luck(8, i), k = [0x7d8449, 0x8c5a43, 0x6c7742][i % 3], n = detail ? 7 : 4; for (let e = 0; e < n; e++) { const a = e * 2 * PI / n, b = a + 2 * PI / n; tri([x + r * cos(a), .02, z + r * sin(a)], [x + r * cos(b), .02, z + r * sin(b)], [x + .2 * r, h, z], k, .85 + .25 * sin(a)) } }) }
  for (let i = 0; i < 46; i++) { const f = floor(i / 6), x = -190 + 760 * luck(f, 31) + 26 * (luck(i, 2) - .5), z = -5040 + 480 * luck(31, f) + 22 * (luck(2, i) - .5); if (mud(x, z)) add(x, z, detail => localFrame(x, z, luck(i, 4) * 6.28, () => { const w = 0xf6f4ee; for (const s of [-.06, .06]) box(s, .01, 0, .025, .5, .025, 0x33363a); box(0, .46, 0, .22, .24, .5, w); if (detail) { box(0, .66, .24, .07, .42, .07, w); box(0, 1.02, .3, .1, .1, .2, w); box(0, 1.05, .5, .04, .04, .24, 0x33363a) } })) }
}

// ---------------------------------------------- the small harbour of Puente Mayorga
for (const z of [-5507, -5480]) {
  const x0 = 4604, x1 = 4658, HULL = [0xf2efe6, 0x2f7f92, 0xe9e2cf, 0xb5442f, 0x33516b];
  if (elevation((x0 + x1) / 2, z) > -.3) continue;
  site((x0 + x1) / 2, z, detail => { for (let x = x0; x < x1; x += detail ? 1 : 9) box(x + (detail ? .5 : 4.5), .35, z, detail ? .92 : 9, .22, 2, floor(x) % 2 ? 0xa58a66 : 0x9a7f5c); for (let x = x0; x <= x1; x += 9) cylinder(x, z + 1.15, -3, .16, 5.2, 0x7b7f7e, 6) });
  for (let x = x0 + 2; x < x1; x += 3.6) for (const s of [-1, 1]) {
    const q = luck(x, z + s); if (q > .72 || elevation(x, z + s * 5) > -.4) continue;
    const L = 5 + q * 3, Z = z + s * (1.6 + L / 2); solidBox(x, Z, 2, L, 0, 'wall');
    site(x, Z, detail => localFrame(x, Z, s < 0 ? PI : 0, () => taller.boat(L, 2.1, 1, HULL[floor(q * 7) % 5], 0x3a3f40, q < .3 ? 1 : 0, detail, -.3)))
  }
}

const under = hub.groundDetails;
hub.groundDetails = (c, x, z, detail) => { under(c, x, z, detail); paintLayers(c, x, z, detail, true) };

export { arch, bell, body, cap, chapel, finial, find, hall, models, panel, prism, raiseSheet, sheet };
