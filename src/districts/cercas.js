import { hub, register } from '../core/hub.js';
import { PI, abs, cos, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { localObstacle, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, quad } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { ID, sheet } from '../scene/barrios.js';
import { paint, pathOf, site } from './campo.js';
import { wall } from './deportes.js';
register({ get cercas() { return cercas } });

// Long walls and fences that close whole blocks, the roofless hall of the cork
// factory of calle Pablo Díaz and the pergola of the park of calle Sevilla.
// Lines traced on the PNOA orthophoto (IGN, CC BY 4.0); heights and materials by
// eye from Google Street View (December 2026).

// ---------------------------------------------------------------- walls
const LIME = 0xfaf8f2, OCHRE = 0xa98d5c, CREAM = 0xd8ccb2;
// Calle Vicente de Paul and its corner: old limewash, four metres high.
wall([[-1234, -58], [-1233, -19], [-1241, -15.6], [-1254, -10.2], [-1290, -2], [-1318, 1.4]], 3.9, LIME, { cap: 0x9b958a, thick: .4 });
// Centre of calle Fray Junípero Serra.
wall([[-634, 1343], [-629.6, 1366], [-626, 1388], [-623.4, 1406]], 2.2, LIME, { cap: 0xc9c4b8, thick: .3 });
// Empty plot of avenida Gesto por la Paz.
wall([[-1141, 1624], [-1163, 1621.4], [-1169, 1623.6], [-1173, 1629.6], [-1181, 1647], [-1190.6, 1664], [-1204.6, 1682.4], [-1168, 1696], [-1141, 1702.2]], 2.2, OCHRE, { thick: .25 });
// The house with the garden at the top of calle Pastora.
wall([[-780.5, 1833], [-780, 1820], [-778.5, 1806], [-770, 1799.8], [-781, 1792.6], [-800, 1792], [-813.5, 1833], [-780.5, 1833]], 1.05, 0xcfa14c, { mesh: .8, ink: 0xf2efe6, posts: 0xcfa14c, step: 2.4 });

// Steel bars between cream pillars, on a low wall.
function railings(pts) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x, z] = pts[i], [X, Z] = pts[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / 2.6)), a = Math.atan2(Z - z, X - x);
    localObstacle([x, z, X, Z], 'wall');
    for (let j = 0; j < n; j++) {
      const at = t => [x + (X - x) * (j + t) / n, z + (Z - z) * (j + t) / n], p = at(0), q = at(1), m = at(.5);
      site(...m, detail => {
        const y = elevation(...p), Y = elevation(...q), t = max(y, Y) + .45;
        box(m[0], min(y, Y) - .5, m[1], d / n, t - min(y, Y) + .5, .24, CREAM, a);
        box(p[0], t, p[1], .42, 1.75, .34, CREAM, a); box(p[0], t + 1.75, p[1], .5, .08, .42, 0xeee6d4, a);
        const bar = (r, R, h, H) => { const A = at(r), B = at(R); quad([A[0], t + h, A[1]], [B[0], t + h, B[1]], [B[0], t + H, B[1]], [A[0], t + H, A[1]], 0x4a3b34, 1) };
        for (const h of [.12, 1.5]) bar(.06, .94, h, h + .05);
        const s = detail && !low ? 18 : 6; for (let k = 1; k < s; k++) bar(k / s - .006, k / s + .006, .12, 1.62)
      })
    }
  }
}
railings([[-1019, 1369.6], [-1000, 1375], [-984, 1377.4], [-954, 1378], [-934, 1378.2], [-926.4, 1377.6], [-926, 1373.4], [-916.6, 1373], [-916.6, 1349]]);

// ------------------------------------------------ the old cork factory
const STONE = 0xd9d0c2, BRICK = 0xa98468, noise = (a, b) => { const v = sin(a * 12.99 + b * 78.2) * 43758.5; return v - Math.floor(v) };
{
  // Wall of the street: rubble between brick piers, grown over at the top.
  const line = [[-1400.8, 218.6], [-1427, 217.6], [-1455, 216.9], [-1460.2, 218], [-1462.6, 221]];
  for (let i = 0; i + 1 < line.length; i++) {
    const [x, z] = line[i], [X, Z] = line[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / 4.3)), a = Math.atan2(Z - z, X - x), nx = (Z - z) / d, nz = -(X - x) / d;
    localObstacle([x, z, X, Z], 'wall');
    for (let j = 0; j < n; j++) {
      const at = (t, y, r) => [x + (X - x) * (j + t) / n + nx * r, y, z + (Z - z) * (j + t) / n + nz * r], m = at(.5, 0, 0);
      site(m[0], m[2], detail => {
        const g = elevation(m[0], m[2]), y = g - .7, Y = g + 3.5;
        for (const r of [-.22, .22]) sheet(at(0, y, r), at(1, y, r), at(1, Y, r), at(0, Y, r), ID.rubble, 1.7, 1.7, STONE, r < 0 ? 1 : .85);
        const p = at(0, 0, 0); box(p[0], y, p[2], .75, 4.35, .6, BRICK, a);
        box(m[0], Y, m[2], d / n + .05, .16, .66, 0x8d7a62, a);
        if (detail) {
          box(m[0], g + 2.05, m[2], d / n, .1, .5, BRICK, a);
          for (let k = 0; k < 9; k++) { const q = at((k + noise(i, j + k)) / 9, 0, .1); box(q[0], Y + .12, q[2], .5, .1 + .16 * noise(k, j), .5, k % 2 ? 0x5f7040 : 0x75804c, a) }
          // Trade notices painted on the whitewash, all of them faded.
          if (i === 2 || i === 1 && j > 3) { const r = nz < 0 ? .25 : -.25, f = [ID.advert, ID.advert + 1, ID.advert + 2][(i + j) % 3]; sheet(at(.2, g + .7, r), at(.8, g + .7, r), at(.8, g + 2.7, r), at(.2, g + 2.7, r), f, 1, 1, 0xe8e2d4, 1) }
        }
      })
    }
  }
  // The hall: four walls with arched windows and no roof.
  const x = -1443, z = 227.8, a = .045, L = 31.4, W = 15.2, l = L / 2, w = W / 2;
  const P = (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
  solidBox(x, z - w, L, .6, a, 'building').rise = 7; solidBox(x, z + w, L, .6, a, 'building').rise = 7;
  for (const u of [-l, l]) solidBox(...P(u, 0), .6, W, a, 'building').rise = 9;
  paint([-1462, 218.6, -1401, 238.4], 6.2, c => { c.fillStyle = '#8f8474'; c.fill(pathOf([-1461, 219, -1401, 219, -1401.4, 238, -1460, 235])); for (let i = 0; i < 260; i++) { c.fillStyle = ['#a39684', '#7b7060', '#b3a894', '#6f7350'][i % 4]; const s = .3 + noise(i, 3) * 1.4; c.fillRect(-1460 + noise(i, 1) * 57, 220 + noise(i, 2) * 14, s, s * .7) } });
  site(x, z, detail => localFrame(x, z, a, () => {
    const g = min(...[[-l, -w], [l, w], [l, -w], [-l, w]].map(q => elevation(...P(...q)))), T = .5;
    // One wall seen from outside; (t, y) on it, `top` its broken crest.
    const face = (at, d, bays, top, sill, wide, rise) => {
      const n = bays, step = d / n, A = detail && !low ? 8 : 4;
      for (const [r, f] of [[0, 1], [T, .8]]) {
        const S = (t0, b0, t1, b1, T1, T0) => sheet(at(t0, b0, r), at(t1, b1, r), at(t1, T1, r), at(t0, T0, r), ID.rubble, (t1 - t0) / 2.6, max(.2, ((T1 + T0) - (b0 + b1)) / 5), STONE, f);
        for (let i = 0; i < n; i++) {
          const c = (i + .5) * step, L0 = i * step, L1 = L0 + step, h = wide / 2, y1 = sill + rise;
          S(L0, g - 1, c - h, g - 1, g + top(c - h), g + top(L0)); S(c + h, g - 1, L1, g - 1, g + top(L1), g + top(c + h)); S(c - h, g - 1, c + h, g - 1, g + sill, g + sill);
          for (let k = 0; k < A; k++) {
            const p = -PI * k / A + PI, q = -PI * (k + 1) / A + PI, t0 = c + h * cos(p), t1 = c + h * cos(q), Y0 = g + y1 + h * .8 * sin(p), Y1 = g + y1 + h * .8 * sin(q);
            S(t0, Y0, t1, Y1, g + top(t1), g + top(t0));
            // Brick arch and the depth of the opening.
            if (!r) { const e = 1.26; quad(at(t0, Y0, -.05), at(t1, Y1, -.05), at(c + h * e * cos(q), g + y1 + h * .8 * e * sin(q) + .05, -.05), at(c + h * e * cos(p), g + y1 + h * .8 * e * sin(p) + .05, -.05), BRICK, 1.05); quad(at(t0, Y0, 0), at(t1, Y1, 0), at(t1, Y1, T), at(t0, Y0, T), BRICK, .7) }
          }
          if (!r) {
            for (const s of [-1, 1]) { const t = c + s * h, o = c + s * h * 1.26; quad(at(t, g + sill, 0), at(t, g + y1, 0), at(t, g + y1, T), at(t, g + sill, T), BRICK, .72); quad(at(min(t, o), g + sill - .15, -.05), at(max(t, o), g + sill - .15, -.05), at(max(t, o), g + y1, -.05), at(min(t, o), g + y1, -.05), BRICK, 1) }
            quad(at(c - h, g + sill, 0), at(c + h, g + sill, 0), at(c + h, g + sill, T), at(c - h, g + sill, T), 0xb0a48c, 1);
            if (detail && !low) { for (let k = 1; k < 5; k++) { const t = c - h + wide * k / 5; quad(at(t, g + sill, .2), at(t + .04, g + sill, .2), at(t + .04, g + y1 + h * .6, .2), at(t, g + y1 + h * .6, .2), 0x5b4a40) } for (const y of [.7, 1.4]) quad(at(c - h, g + sill + y, .2), at(c + h, g + sill + y, .2), at(c + h, g + sill + y + .04, .2), at(c - h, g + sill + y + .04, .2), 0x5b4a40) }
          }
        }
        // The crest shows the thickness of the wall.
        if (!r) for (let k = 0; k < n * 4; k++) { const t0 = d * k / n / 4, t1 = d * (k + 1) / n / 4; quad(at(t0, g + top(t0), 0), at(t1, g + top(t1), 0), at(t1, g + top(t1), T), at(t0, g + top(t0), T), 0x9c8b70, 1.05) }
      }
      for (let i = 0; i <= n; i++) { const t = min(d - .35, max(.35, i * step)), Y = g + min(top(t), 7.3); quad(at(t - .35, g - 1, -.1), at(t + .35, g - 1, -.1), at(t + .35, Y, -.1), at(t - .35, Y, -.1), BRICK, 1); for (const s of [-.35, .35]) quad(at(t + s, g - 1, -.1), at(t + s, g - 1, 0), at(t + s, Y, 0), at(t + s, Y, -.1), BRICK, .8) }
    };
    const jag = (s, base, deep) => t => base - deep * noise(Math.floor(t / 1.9), s) * (.4 + .6 * noise(Math.floor(t / 1.9), s + 5));
    face((t, y, r) => [-l + t, y, -w + r], L, 7, jag(1, 7.1, 1.1), 3.5, 1.9, 1.2);
    face((t, y, r) => [l - t, y, w - r], L, 7, jag(2, 6.8, 2.3), 3.5, 1.9, 1.2);
    const gable = k => t => 7 + k * max(0, 1 - abs(t / W - .5) * 2);
    face((t, y, r) => [l - r, y, -w + t], W, 3, gable(3.6), 3.6, 1.8, 1.3);
    face((t, y, r) => [-l + r, y, w - t], W, 3, gable(3.2), 3.6, 1.8, 1.3);
    // Rubble and the fallen trusses.
    if (detail) for (let i = 0; i < 26; i++) { const u = (noise(i, 1) - .5) * (L - 5), v = (noise(i, 2) - .5) * (W - 4), s = .5 + 1.6 * noise(i, 3); box(u, g - .2, v, s, .3 + s * .35, s * .8, [0x9d8d74, 0x8a6a55, 0xb0a48e][i % 3], noise(i, 4) * 3) }
    if (detail) for (const u of [-9, -7.2, 3]) quad([u, g + .2, -w + 1], [u + .25, g + .2, -w + 1], [u + 2.6, g + 5.6, -w + .9], [u + 2.3, g + 5.6, -w + .9], 0x4d4038, .9)
  }));
  const before = hub.keepClear;
  hub.keepClear = (X, Z) => X > -1463 && X < -1400 && Z > 216 && Z < 239 || !!before?.(X, Z)
}

// ------------------------------------------------ pergola of the park
{
  const x = -1020.6, z = -1935, L = 21, W = 3.8, a = PI / 2 + .02, N = 7;
  const before = hub.keepClear; hub.keepClear = (X, Z) => abs(X - x) < W / 2 + 2.5 && abs(Z - z) < L / 2 + 2 || !!before?.(X, Z);
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const u = -L / 2 + .6 + (L - 1.2) * i / (N - 1), v = s * (W / 2 - .3); solidBox(x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a), .5, .5, a, 'wall') }
  site(x, z, detail => localFrame(x, z, a, () => {
    const g = max(elevation(x, z - L / 2), elevation(x, z + L / 2), elevation(x, z)) + .12, K = 0xd9d2c2;
    box(0, g - 1.2, 0, L + 1, 1.2, W + 1, 0xb9a88e);
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) box(-L / 2 + .6 + (L - 1.2) * i / (N - 1), g, s * (W / 2 - .3), .42, 2.5, .42, K);
    for (const s of [-1, 1]) box(0, g + 2.5, s * (W / 2 - .3), L, .22, .2, 0xcfd6c4);
    const n = detail ? 36 : 14; for (let i = 0; i < n; i++) box(-L / 2 + .2 + (L - .4) * i / (n - 1), g + 2.72, 0, .09, .16, W + .9, 0xdde2d2);
    if (detail) for (const u of [-6, 0, 6]) { box(u, g + .4, W / 2 - .75, 1.8, .08, .5, 0x7a5a3e); for (const e of [-.7, .7]) box(u + e, g, W / 2 - .75, .08, .4, .4, 0x55504a) }
  }))
}

const cercas = {};
export { cercas };
