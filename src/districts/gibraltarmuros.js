import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { atan2, hypot, max, min } from '../core/network.js';
import { insideBuilding, localObstacle } from '../core/roam.js';
import { box, polygon, quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { roadGap, site } from './campo.js';
import { LINEAS, PUERTAS } from '../data/gibraltarmuros.js';
register({ get gibraltarmuros() { return gibraltarmuros } });

// Walls, retaining walls, fences, hedges, pools and stairs of Gibraltar on
// their OpenStreetMap lines ((c) OpenStreetMap contributors, ODbL 1.0). The map
// gives no heights: retaining walls follow the ground they hold, the others and
// the materials are approximate, after Google Street View (December 2026).
// Every line is one ribbon: neighbouring pieces share their ends.
const num = (s, i, n) => parseInt(s.slice(i, i + n), 36), STEP = 4;
const gates = [];
for (let i = 0; i < PUERTAS.length; i += 6) gates.push([6800 + num(PUERTAS, i, 3) / 4, -2900 + num(PUERTAS, i + 3, 3) / 4]);
const gate = (x, z) => gates.some(g => Math.abs(g[0] - x) < 2.3 && Math.abs(g[1] - z) < 2.3);
const counts = { pieces: 0, metres: 0, steps: 0, pools: 0 };
const STONE = [0xf0e4cc, 0xe2d8c4, 0xfff4dc], PLASTER = [0xefe6d2, 0xf4efe2, 0xe0cfa8, 0xd8d2c4], FENCE = 0x59635f;

function sample(line, step) {
  const out = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [x, z] = line[i], [X, Z] = line[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / step));
    for (let j = i ? 1 : 0; j <= n; j++) out.push([x + (X - x) * j / n, z + (Z - z) * j / n])
  }
  return out
}
// Ground on both sides of every point, along the bisector.
function profile(points, reach) {
  return points.map(([x, z], i) => {
    const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d;
    const g = [-reach, 0, reach].map(r => elevation(x + nx * r, z + nz * r));
    return { x, z, nx, nz, low: min(...g), high: max(...g), mid: g[1] }
  })
}
const mean = (list, k, i, r) => { let s = 0, n = 0; for (let j = max(0, i - r); j <= min(list.length - 1, i + r); j++) { s += list[j][k]; n++ } return s / n };

// The carriageways of the game are wider than the real ones: a wall that would
// stand on one moves aside, all along and to the same side.
function aside(points) {
  const n = points.length, normal = i => { const a = points[max(0, i - 1)], b = points[min(n - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d] };
  const tight = points.map(p => roadGap(...p) < .45);
  if (!tight.includes(true)) return points;
  let side = 0;
  points.forEach(([x, z], i) => { if (tight[i]) { const [u, v] = normal(i); side += roadGap(x + u * 2.5, z + v * 2.5) - roadGap(x - u * 2.5, z - v * 2.5) } });
  side = side < 0 ? -1 : 1;
  const push = points.map(([x, z], i) => { if (!tight[i]) return 0; const [u, v] = normal(i); for (let r = .4; r <= 4.4; r += .4) if (roadGap(x + u * side * r, z + v * side * r) >= .45) return r; return 0 });
  return points.map(([x, z], i) => { const [u, v] = normal(i), r = max(push[i], ((push[i - 1] ?? push[i]) + push[i] + (push[i + 1] ?? push[i])) / 3) * side; return [x + u * r, z + v * r] })
}
function ribbon(kind, line, q) {
  const pts = profile(aside(sample(line, STEP)), kind === 'r' ? 2.6 : .4), T = kind === 'r' ? .45 : kind === 'h' ? .7 : .28;
  const H = kind === 'r' ? .95 : kind === 'w' ? 1.5 + .8 * (q * 7 % 1) : kind === 'h' ? 1.3 : 1.5;
  // Tops run smooth over the bumps of the relief and never sink into it.
  for (let i = 0; i < pts.length; i++) pts[i].top = max(mean(pts, 'high', i, 2), pts[i].high - .25) + H;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, d = hypot(b.x - a.x, b.z - a.z);
    if (d < .3 || min(a.low, b.low) < .2 || gate(x, z) || min(roadGap(a.x, a.z), roadGap(x, z), roadGap(b.x, b.z)) < .3 || insideBuilding(x, z, a.mid + .5)) continue;
    localObstacle([a.x, a.z, b.x, b.z], 'wall');
    counts.pieces++; counts.metres += d;
    site(x, z, detail => {
      const at = (p, r, y) => [p.x + p.nx * r, y, p.z + p.nz * r], t = T / 2, A = min(a.low, a.mid) - .5, B = min(b.low, b.mid) - .5;
      if (kind === 'f' || kind === 'n') {
        const la = a.top - H, lb = b.top - H, k = q < .4 ? 0xc9c0ae : 0xa9a69c;
        for (const r of [-t, t]) quad(at(a, r, A), at(b, r, B), at(b, r, lb + .3), at(a, r, la + .3), k, r < 0 ? 1 : .86);
        quad(at(a, -t, la + .3), at(b, -t, lb + .3), at(b, t, lb + .3), at(a, t, la + .3), k, 1.05);
        hub.front(at(a, 0, la + .34), at(b, 0, lb + .34), at(b, 0, b.top), at(a, 0, a.top), 64, kind === 'n' ? 5 : 3, 1, .8);
        if (detail) box(a.x, la, a.z, .08, H + .06, .08, FENCE, atan2(b.z - a.z, b.x - a.x));
        return
      }
      const cols = d / 2.6, up = (a.top - A + b.top - B) / 5.2;
      if (kind === 'h') { for (const r of [-t, t]) sheet(at(a, r, A), at(b, r, B), at(b, r, b.top), at(a, r, a.top), ID.hedge, max(1, d / 2), 1, 0xffffff, r < 0 ? 1 : .8); sheet(at(a, -t, a.top), at(b, -t, b.top), at(b, t, b.top), at(a, t, a.top), ID.hedge, max(1, d / 2), .4, 0xffffff, 1.1); return }
      const stone = kind === 'r' ? q < .8 : q < .45, k = stone ? STONE[Math.floor(q * 60) % 3] : PLASTER[Math.floor(q * 60) % 4];
      for (const r of [-t, t]) {
        if (stone) sheet(at(a, r, A), at(b, r, B), at(b, r, b.top), at(a, r, a.top), ID.rubble, max(.5, cols), max(.4, up), k, r < 0 ? 1 : .84);
        else quad(at(a, r, A), at(b, r, B), at(b, r, b.top), at(a, r, a.top), k, r < 0 ? 1 : .84)
      }
      const c = t + (stone ? 0 : .05), e = stone ? .02 : .1, cap = stone ? 0xb9ac94 : 0xd9d3c6;
      quad(at(a, -c, a.top + e), at(b, -c, b.top + e), at(b, c, b.top + e), at(a, c, a.top + e), cap, 1.05);
      if (!stone) for (const r of [-c, c]) quad(at(a, r, a.top - .04), at(b, r, b.top - .04), at(b, r, b.top + e), at(a, r, a.top + e), cap, .92);
      const ends = [i === 0 && a, i + 2 === pts.length && b];
      for (const p of ends) if (p) quad(at(p, -t, min(A, B)), at(p, t, min(A, B)), at(p, t, p.top), at(p, -t, p.top), k, .9)
    })
  }
}

// Stairs: level treads that climb with the slope, between two low kerbs.
function stairs(line, q) {
  const pts = profile(sample(line, 1.1), .1), w = 1.15 + .5 * q;
  for (let i = 0; i + 1 < pts.length; i += 4) {
    const run = pts.slice(i, i + 5).filter(p => p.mid > .3 && roadGap(p.x, p.z) > .2 && !insideBuilding(p.x, p.z, p.mid + .5));
    if (run.length < 2 || run.length < min(5, pts.length - i)) continue;
    counts.steps += run.length - 1;
    const m = run[run.length >> 1];
    site(m.x, m.z, detail => {
      for (let j = 0; j + 1 < run.length; j++) {
        const a = run[j], b = run[j + 1], at = (p, r, y) => [p.x + p.nx * r, y, p.z + p.nz * r], side = [-w, w], n = detail ? 3 : 1;
        const cross = p => max(p.mid, elevation(p.x + p.nx * w, p.z + p.nz * w), elevation(p.x - p.nx * w, p.z - p.nz * w)) + .05;
        const Ya = a.y ??= cross(a), Yb = b.y ??= cross(b);
        for (let s = 0; s < n; s++) {
          const f = s / n, g = (s + 1) / n, mix = t => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: a.nx, nz: a.nz }), A = mix(f), B = mix(g), ya = Ya + (Yb - Ya) * f, yb = Ya + (Yb - Ya) * g, y = max(ya, yb), low = min(ya, yb), end = yb > ya ? A : B;
          quad(at(A, -w, y), at(B, -w, y), at(B, w, y), at(A, w, y), 0xc4b9a4, 1);
          if (y - low > .02) quad(at(end, -w, low), at(end, w, low), at(end, w, y), at(end, -w, y), 0x9d927e, .82)
        }
        if (detail) for (const r of side) { const o = r + Math.sign(r) * .18, h = .16; quad(at(a, r, Ya + h), at(b, r, Yb + h), at(b, o, Yb + h), at(a, o, Ya + h), 0xb3a892, 1.05); for (const v of [r, o]) quad(at(a, v, Ya - .6), at(b, v, Yb - .6), at(b, v, Yb + h), at(a, v, Ya + h), 0xa79c86, .85) }
      }
    })
  }
}
// Pools: pale coping and still water a hand below it.
function pool(line) {
  const ring = line.slice(0, -1), n = ring.length;
  let x = 0, z = 0;
  for (const p of ring) { x += p[0] / n; z += p[1] / n }
  if (n < 3 || insideBuilding(x, z, elevation(x, z) + .5) || roadGap(x, z) < 2) return;
  localObstacle(ring.flat(), 'wall');
  counts.pools++;
  site(x, z, () => {
    const y = max(...ring.map(p => elevation(...p)), elevation(x, z)) + .16, out = ring.map(p => { const d = hypot(p[0] - x, p[1] - z) || 1; return [p[0] + (p[0] - x) / d * .55, p[1] + (p[1] - z) / d * .55] });
    polygon(ring.flat(), y - .1, 0x4fb3c8);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ring[i], b = ring[j], A = out[i], B = out[j];
      quad([a[0], y, a[1]], [b[0], y, b[1]], [B[0], y, B[1]], [A[0], y, A[1]], 0xe9e2d2, 1.05);
      quad([A[0], y - 1.2, A[1]], [B[0], y - 1.2, B[1]], [B[0], y, B[1]], [A[0], y, A[1]], 0xcfc6b4, .9)
    }
  })
}
for (const row of LINEAS.trim().split('\n')) {
  let x = num(row, 1, 3), z = num(row, 4, 3);
  const line = [[6800 + x / 4, -2900 + z / 4]], q = (x * 7 + z * 13) % 97 / 97;
  for (let i = 7; i < row.length; i += 4) { x += num(row, i, 2) - 648; z += num(row, i + 2, 2) - 648; line.push([6800 + x / 4, -2900 + z / 4]) }
  if (row[0] === 's') stairs(line, q); else if (row[0] === 'p') pool(line); else ribbon(row[0], line, q)
}
const gibraltarmuros = { counts };
export { gibraltarmuros };
