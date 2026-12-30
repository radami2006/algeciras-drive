import { elevation } from '../core/terrain.js';
import { PI, floor, hypot, max, min, nearest } from '../core/network.js';
import { insideBuilding, localObstacle, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { blockedAt, fanPalm, grove, palm, shrub, stonePine } from '../scene/vegetation.js';
import { luck, paint, roadGap, site } from './campo.js';
import { PARK_PALMS } from './copaslinea.js';
import { DIGITS, POOLS, TREES, WALLS } from './lineaosm.js';

// The trees, garden walls, hedges and private pools of La Línea, each where
// OpenStreetMap has it (ODbL; see lineaosm.js). The kind of tree is a guess
// from its height and its street; the finish of each wall, by lot among those
// seen in Google Street View: whitewash, ochre, bare block, tiles on top.
const digit = new Map([...DIGITS].map((c, i) => [c, i]));
const counts = { trees: 0, walls: 0, metres: 0, pools: 0 };

// ---- trees ----
// Streets lined with palms, seen in Street View.
// The Levante promenade has fan palms.
const FANS = /Mediterráneo|Santa María/;
const PALMS = /Ejército|Príncipe de Asturias|Mediterráneo|Avenida de España|Paseo Marítimo|María Guerrero/;
for (const row of TREES.split('\n')) {
  const [i, j, ...kinds] = row.split(' ');
  for (const group of kinds) for (let k = 1; k < group.length; k += 2) {
    const x = i * 40 + digit.get(group[k]) / 2 + .25, z = j * 40 + digit.get(group[k + 1]) / 2 + .25, q = luck(x, z);
    let size = +group[0];
    if (roadGap(x, z) < .45 || elevation(x, z) < .4 || insideBuilding(x, z, elevation(x, z) + .5)) continue;
    const road = nearest(x, z), avenue = road && road.dist < 24 && PALMS.test(road.s.route?.name || road.s.name || '');
    const palmy = size === 5 || avenue && q < .62 || size > 0 && q < .1;
    const pine = !palmy && (size === 4 ? q > .35 : size === 3 && q > .8);
    counts.trees++;
    solidCircle(x, z, .28);
    add(x, z, detail => {
      if (palmy && road && FANS.test(road.s.route?.name || road.s.name || '')) fanPalm(x, z, 4.8 + q * 3, q * 40, .85);
      else if (palmy) palm(x, z, size === 5 || size === 0 ? 5.6 + q * 3 : 4.4 + size * 1.9);
      else if (pine) stonePine(x, z, 5.4 + size * 1.3, 0, detail);
      else grove(x, z, size < 2, 0, detail)
    })
  }
}

// Fan and date palms among the trees of the Princesa Sofía park.
for (const t of PARK_PALMS.split(' ')) {
  const [x, z, h] = t.split(',').map(Number), q = luck(x, z);
  if (roadGap(x, z) < .6 || blockedAt(x, z, .5)) continue;
  counts.trees++; solidCircle(x, z, .28);
  add(x, z, () => q < .5 ? fanPalm(x, z, h * .85, q * 40, .9) : palm(x, z, Math.min(7.2, h * .7)))
}

// ---- walls, fences and hedges ----
// One strip per line: its ends are shared and its top follows the mean ground,
// so that it never climbs in steps.
// The islands of the roundabouts have their own kerbs (lineaplazas.js, lineaglorietas.js).
const ISLES = [[8999, -3327, 16], [8200, -5207, 9], [7132, -3860, 27], [7460, -3597, 26], [8203, -3304, 14], [7789, -3170, 13], [8745, -2830, 17], [9270, -4813, 16], [6909, -4555, 15], [9035, -4913, 17], [8340, -3305, 9], [8371, -5224, 11], [7088, -4921, 11], [6910, -4706, 10], [7853, -5130, 10], [7646, -4996, 10]];
const WALL = [0xf4f1e8, 0xf4f1e8, 0xf4f1e8, 0xefe2c6, 0xe8c98c, 0xd9a07c, 0xc9c4b8, 0xb9b4a8];
for (const row of WALLS.split('\n')) {
  const [a, b, steps] = row.slice(1).split(' '), kind = row[0], p = [[a / 2, b / 2]];
  let x = +a, z = +b;
  for (let k = 0; k < steps.length; k += 2) p.push([(x += digit.get(steps[k]) - 44) / 2, (z += digit.get(steps[k + 1]) - 44) / 2]);
  // Cut into pieces of six metres at most, out of the streets.
  const run = [];
  for (let k = 1; k < p.length; k++) { const d = hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]), n = max(1, Math.round(d / 6)); for (let s = k > 1 ? 1 : 0; s <= n; s++) run.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * s / n, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * s / n]) }
  // Drawn in lineaplazas.js, or low planters in rose render, as on the square of the Constitution.
  const [cx, cz] = [0, 1].map(i => run.reduce((t, q) => t + q[i], 0) / run.length);
  if (ISLES.some(([x, z, r]) => hypot(cx - x, cz - z) < r * .5 || hypot(cx - x, cz - z) < r + 2 && run.every(q => hypot(q[0] - x, q[1] - z) < r + 2)) || cx > 7684 && cx < 7736 && cz > -3380 && cz < -3322) continue;
  const planter = cx > 8210 && cx < 8300 && cz > -3482 && cz < -3318;
  const own = run.map(q => elevation(...q)), y = own.map((_, k) => { let t = 0, m = 0; for (let s = max(0, k - 2); s <= min(own.length - 1, k + 2); s++) { t += own[s]; m++ } return t / m });
  const q = luck(...p[0]), tone = planter ? 0xb8655a : kind === 'f' ? 0x59636a : WALL[floor(q * WALL.length)], H = planter ? .55 : kind === 'h' ? 1.5 : kind === 'f' ? 1.9 : kind === 'r' ? 1 : 1.5 + luck(p[0][1], p[0][0]) * .8, tiled = !planter && kind === 'w' && q * 13 % 1 < .22, block = !planter && kind === 'w' && tone === 0xb9b4a8;
  counts.walls++;
  for (let k = 1; k < run.length; k++) {
    const A = run[k - 1], B = run[k], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, d = hypot(B[0] - A[0], B[1] - A[1]);
    if (d < .3 || [A, [mx, mz], B].some(c => roadGap(...c) < .35)) continue;
    const u = (B[0] - A[0]) / d, v = (B[1] - A[1]) / d, T = kind === 'h' ? .4 : .11, Y = [y[k - 1], y[k]];
    const at = (t, r, h) => [A[0] + (B[0] - A[0]) * t - v * r, Y[0] + (Y[1] - Y[0]) * t + h, A[1] + (B[1] - A[1]) * t + u * r];
    counts.metres += d;
    localObstacle([[A, T], [B, T], [B, -T], [A, -T]].flatMap(([c, r]) => [c[0] - v * r, c[1] + u * r]), 'wall').rise = H;
    site(mx, mz, detail => {
      if (kind === 'h') { const n = max(1, Math.round(d / 1.3)); for (let s = 0; s < n; s++) { const c = at((s + .5) / n, 0, 0); shrub(c[0], .02, c[2], .8, H, detail) } return }
      const wall = (r, h, g, c, f) => quad(at(0, r, h), at(1, r, h), at(1, r, g), at(0, r, g), c, f), top = (r, s, h, c) => quad(at(0, r, h), at(1, r, h), at(1, s, h), at(0, s, h), c, 1.08);
      const low0 = kind === 'f' ? .45 : H;
      for (const [r, f] of [[T, 1], [-T, .84]]) { wall(r, -.7, low0, kind === 'f' ? 0xcfc8b8 : tone, f); if (kind === 'r' || block) sheet(at(0, r * 1.05, -.6), at(1, r * 1.05, -.6), at(1, r * 1.05, H), at(0, r * 1.05, H), ID.rubble, d / 2.2, 1, 0xc9bba0, f) }
      top(T, -T, low0, kind === 'f' ? 0xcfc8b8 : tone);
      if (tiled) for (const r of [T + .13, -T - .13]) sheet(at(0, r, H - .03), at(1, r, H - .03), at(1, 0, H + .16), at(0, 0, H + .16), ID.tile, d / 2.2, .16, 0xd99478, r > 0 ? 1.1 : .9);
      if (kind === 'f') { const n = detail ? floor(d / (low ? .5 : .16)) : 0; for (let s = 0; s <= n; s++) { const t = s / max(1, n); quad(at(t, 0, .45), at(min(1, t + .03 / d), 0, .45), at(min(1, t + .03 / d), 0, H), at(t, 0, H), tone) } for (const h of [.6, H - .12]) wall(0, h, h + .05, tone, 1); if (!detail) wall(0, .5, H, 0x8b9396, .9) }
      else if (detail && k === 2 && kind === 'w' && d > 3.4) {
        // The way in: a metal gate against the wall.
        const c = [0x2f4a3c, 0x3a3f42, 0x6a3a26, 0xe9e7df][floor(q * 29 % 1 * 4)], e = 2.8 / d; for (const r of [T + .03, -T - .03]) { quad(at(.1, r, 0), at(.1 + e, r, 0), at(.1 + e, r, H + .1), at(.1, r, H + .1), c, r > 0 ? 1 : .85); for (let s = 0; s < 7; s++) quad(at(.1 + e * (s + .1) / 7, r * 1.15, .12), at(.1 + e * (s + .9) / 7, r * 1.15, .12), at(.1 + e * (s + .9) / 7, r * 1.15, H), at(.1 + e * (s + .1) / 7, r * 1.15, H), c, r > 0 ? 1.12 : .95) }
      }
    })
  }
}

// ---- pools behind the walls ----
for (let i = 0; i < POOLS.length; i += 9) {
  const x = parseInt(POOLS.slice(i, i + 3), 36) / 2 + 5900, z = parseInt(POOLS.slice(i + 3, i + 6), 36) / 2 - 9900, a = digit.get(POOLS[i + 6]) / 30 * PI - PI / 2, l = digit.get(POOLS[i + 7]) / 4, w = digit.get(POOLS[i + 8]) / 4, r = hypot(l, w) + 1;
  if (roadGap(x, z) < max(l, w) || l < 1 || insideBuilding(x, z, elevation(x, z) + .5)) continue;
  counts.pools++;
  const tone = ['#5fb4c9', '#6cbccb', '#58a8c4', '#79bfb9'][floor(luck(x, z) * 4)];
  paint([x - r, z - r, x + r, z + r], 6, c => {
    c.save(); c.translate(x, z); c.rotate(a);
    c.fillStyle = '#d6cebd'; c.fillRect(-l - .9, -w - .9, 2 * l + 1.8, 2 * w + 1.8); c.fillStyle = '#eeeae0'; c.fillRect(-l - .3, -w - .3, 2 * l + .6, 2 * w + .6); c.fillStyle = tone; c.fillRect(-l, -w, 2 * l, 2 * w);
    c.restore()
  })
}

export const lineaverde = { counts };
