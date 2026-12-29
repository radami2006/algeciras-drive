import { register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { localObstacle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { quad, tri } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { blockedAt } from '../scene/vegetation.js';
import { paint, pathOf, roadGap, site, tree } from './campo.js';
register({ get acueducto() { return acueducto } });

// The two stretches of the aqueduct of Algeciras that still stand.
// El Cobre (1841-45): one arcade of low round arches with battered buttresses,
// across a garden between two streets, and a plain wall where it starts. The
// line is OpenStreetMap way 277031385. La Bajadilla (1777-83): the arch over
// calle Vicente de Paul and the tall piers by avenida Agua Marina, node
// 4585956888. History, dates, stone and brick, square piers and a height of up
// to 20 m: https://es.wikipedia.org/wiki/Acueducto_de_Algeciras
// The look was checked by eye in Google Street View (C. Arcos del Cobre, C.
// Escritora Rosario Cepeda, C. Vicente de Paul and Av. Agua Marina). No source
// gives the span, the width of the piers or the number of arches: those are
// approximate, and the piers were moved where the streets of the game pass.
const STONE = 0xc9b7a6, SAND = 0xf2dfcb, BRICK = 0xa9684a, COPE = 0xb7a082;
const luck = (a, b = 0) => { const v = sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - floor(v) };

// A straight stretch: s runs along it, o across, y is a world height.
function frame(x, z, X, Z) {
  const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
  return { d, at: (s, o, y) => [x + u * s - v * o, y, z + v * s + u * o] }
}
const ground = (F, s, o = 0) => { const p = F.at(s, o, 0); return elevation(p[0], p[2]) };
const solid = (F, s, S, o, O) => localObstacle([[s, o], [S, o], [S, O], [s, O]].flatMap(([a, b]) => { const p = F.at(a, b, 0); return [p[0], p[2]] }), 'wall').height = 9;
const face = (F, a, b, o, y, Y, k, light) => sheet(F.at(a, o, y), F.at(b, o, y), F.at(b, o, Y), F.at(a, o, Y), ID.rubble, max(1, (b - a) / 2.2), max(.5, (Y - y) / 2.2), k, light);
const end = (F, s, o, O, y, Y, k, light) => sheet(F.at(s, o, y), F.at(s, O, y), F.at(s, O, Y), F.at(s, o, Y), ID.rubble, max(1, abs(O - o) / 2.2), max(.5, (Y - y) / 2.2), k, light);

// Pier from s to S up to the crown line; the buttress leans on both faces.
function pier(F, s, S, T, top, lean, k) {
  const base = min(ground(F, s), ground(F, S)) - .5, w = T / 2, out = lean ? T * (.9 + .5 * luck(s, top)) : 0;
  solid(F, s, S, -w - out, w + out);
  site(...F.at((s + S) / 2, 0, 0).filter((_, i) => i !== 1), detail => {
    for (const q of [-1, 1]) face(F, s, S, q * w, base, top, k, q > 0 ? 1 : .84);
    end(F, s, -w, w, base, top, k, .74); end(F, S, -w, w, base, top, k, .92);
    if (lean) for (const q of [-1, 1]) {
      const Y = top - .9, A = q * w, B = q * (w + out), g = q > 0 ? 1.04 : .86;
      sheet(F.at(s, B, base), F.at(S, B, base), F.at(S, A, Y), F.at(s, A, Y), ID.rubble, max(1, (S - s) / 2.2), (Y - base) / 2.2, k, g);
      for (const t of [s, S]) tri(F.at(t, A, base), F.at(t, B, base), F.at(t, A, Y), 0x9c7f62, t === s ? .74 : .9)
    }
    else if (detail) {
      // A square footing, wider than the pier.
      const y = max(ground(F, s), ground(F, S)) + .45, e = .22;
      for (const q of [-1, 1]) quad(F.at(s - e, q * (w + e), base), F.at(S + e, q * (w + e), base), F.at(S + e, q * (w + e), y), F.at(s - e, q * (w + e), y), 0xa58c70, .92);
      for (const t of [s - e, S + e]) quad(F.at(t, -w - e, base), F.at(t, w + e, base), F.at(t, w + e, y), F.at(t, -w - e, y), 0xa58c70, .8);
      quad(F.at(s - e, -w - e, y), F.at(S + e, -w - e, y), F.at(S + e, w + e, y), F.at(s - e, w + e, y), 0xb59c80, 1.05)
    }
  })
}

// The wall over an opening from s to S, with its ring of brick.
function arch(F, s, S, T, topAt, k) {
  const w = T / 2, m = (s + S) / 2, r = (S - s) / 2, crown = topAt(m) - 1.05, spring = max(crown - r, max(ground(F, s), ground(F, S)) + 1.6), rise = crown - spring;
  site(...F.at(m, 0, 0).filter((_, i) => i !== 1), detail => {
    const n = detail && !low ? 16 : 8, P = (a, g = 0) => [m - (r + g) * cos(a), spring + (rise + g) * sin(a)];
    for (let i = 0; i < n; i++) {
      const [a, y] = P(PI * i / n), [b, Y] = P(PI * (i + 1) / n), t = topAt(a), u = topAt(b);
      for (const q of [-1, 1]) sheet(F.at(a, q * w, y), F.at(b, q * w, Y), F.at(b, q * w, u), F.at(a, q * w, t), ID.rubble, max(.5, (b - a) / 2.2), max(.5, (t - y) / 2.2), k, q > 0 ? 1 : .84);
      quad(F.at(a, -w, y), F.at(b, -w, Y), F.at(b, w, Y), F.at(a, w, y), BRICK, .62 + .2 * i / n);
      if (!detail) continue;
      const [c, d] = P(PI * i / n, .46), [e, f] = P(PI * (i + 1) / n, .46);
      for (const q of [-1, 1]) quad(F.at(a, q * (w + .04), y), F.at(b, q * (w + .04), Y), F.at(e, q * (w + .04), f), F.at(c, q * (w + .04), d), i % 2 ? BRICK : 0xb87a58, q > 0 ? 1 : .84)
    }
    // The imposts, a course of flat brick at the springing.
    if (detail) for (const [a, b] of [[s - .5, s + .1], [S - .1, S + .5]]) for (const q of [-1, 1]) quad(F.at(a, q * (w + .1), spring - .22), F.at(b, q * (w + .1), spring - .22), F.at(b, q * (w + .1), spring), F.at(a, q * (w + .1), spring), 0xb87a58, .95)
  })
}
// The coping: two worn kerbs and the dry channel between them.
function cope(F, s, S, T, topAt) {
  const w = T / 2;
  for (let a = s; a < S - .01; a += 4) {
    const b = min(S, a + 4), y = topAt(a), Y = topAt(b);
    site(...F.at((a + b) / 2, 0, 0).filter((_, i) => i !== 1), detail => {
      quad(F.at(a, -w, y), F.at(b, -w, Y), F.at(b, w, Y), F.at(a, w, y), 0x8d7a63, 1.02);
      if (!detail) return;
      for (const q of [-1, 1]) {
        const o = q * w, i = q * (w - .34), h = .18 + .12 * luck(a, q);
        quad(F.at(a, o, y), F.at(b, o, Y), F.at(b, o, Y + h), F.at(a, o, y + h), COPE, q > 0 ? 1 : .86);
        quad(F.at(a, i, y), F.at(b, i, Y), F.at(b, i, Y + h), F.at(a, i, y + h), COPE, .7);
        quad(F.at(a, o, y + h), F.at(b, o, Y + h), F.at(b, i, Y + h), F.at(a, i, y + h), COPE, 1.1)
      }
    })
  }
}

// ---------------------------------------------------------------- El Cobre
const LINE = [-2977, 1197, -2954, 1268, -2978, 1344, -2996, 1399, -3014, 1453, -3017.5, 1463.5];
const counts = { arches: 0, piers: 0 };
{
  // The water ran almost level; the ground falls away under it.
  const T = 1.5, legs = [];
  let D = 0;
  for (let i = 2; i < LINE.length; i += 2) { const F = frame(LINE[i - 2], LINE[i - 1], LINE[i], LINE[i + 1]); legs.push([F, D]); D += F.d }
  const level = d => 72 - .0035 * d;
  // The wall of the first stretch, broken down to the height of a person.
  { const [F] = legs[0];
    for (let s = 0; s < F.d - 1; s += 5) {
      const S = min(F.d, s + 5), h = 1.25 + .7 * luck(s, 3), y = min(ground(F, s), ground(F, S)) - .5, a = ground(F, s) + h, b = ground(F, S) + h;
      const m = F.at((s + S) / 2, 0, 0);
      if (roadGap(m[0], m[2]) < 3) continue;
      solid(F, s, S, -.4, .4);
      site(m[0], m[2], () => {
        for (const q of [-.4, .4]) sheet(F.at(s, q, y), F.at(S, q, y), F.at(S, q, b), F.at(s, q, a), ID.rubble, 2.2, 1, STONE, q > 0 ? 1 : .84);
        quad(F.at(s, -.4, a), F.at(S, -.4, b), F.at(S, .4, b), F.at(s, .4, a), COPE, 1.05);
        for (const t of [s, S]) quad(F.at(t, -.4, y), F.at(t, .4, y), F.at(t, .4, t === s ? a : b), F.at(t, -.4, t === s ? a : b), 0x9c7f62, .8)
      })
    } }
  let k = 0;
  for (const [F, from] of legs.slice(1)) {
    const top = s => level(from + s), W = 1.7, free = s => { for (const o of [-1.6, 0, 1.6]) for (const t of [s, s + W]) { const p = F.at(t, o, 0); if (roadGap(p[0], p[2]) < .5) return false } return true };
    const stand = [];
    // A pier every eight metres, or as near as the streets allow.
    for (let s = 0; s < F.d - W;) {
      if (!stand.length) { while (s < F.d - W && !free(s)) s += .5; stand.push(s); s += 8.2; continue }
      let best = null;
      for (const e of [0, -.6, .6, -1.2, 1.2, 2, 2.8, 3.6, 4.6, 5.6, 6.6, 8, 9.5]) if (s + e < F.d - W + .1 && free(s + e)) { best = s + e; break }
      if (best === null) break;
      stand.push(best); s = best + 8.2
    }
    stand.forEach((s, i) => {
      const lean = k++ % 3 === 1, S = s + W, next = stand[i + 1];
      pier(F, s, S, T, top(s), lean, STONE); counts.piers++;
      if (next) { arch(F, S, next, T, top, STONE); counts.arches++ }
    });
    if (stand.length > 1) cope(F, stand[0], stand.at(-1) + W, T, top);
    // Stubs that tie one leg to the next round the corner.
    F.first = stand[0]; F.last = stand.at(-1) + W; F.top = top
  }
  for (let i = 1; i < legs.length - 1; i++) {
    const A = legs[i][0], B = legs[i + 1][0], p = A.at(A.last, 0, 0), q = B.at(B.first, 0, 0), d = hypot(q[0] - p[0], q[2] - p[2]);
    if (d < .3 || d > 15) continue;
    const F = frame(p[0], p[2], q[0], q[2]), top = () => A.top(A.last);
    if (d > 3) { arch(F, 0, d, T, top, STONE); counts.arches++ }
    else site(p[0], p[2], () => { for (const o of [-T / 2, T / 2]) face(F, 0, d, o, ground(F, d / 2) - .5, top(), STONE, o > 0 ? 1 : .84) });
    cope(F, 0, d, T, top)
  }
  // The garden round it: lawn, a black rail on both streets, palms.
  const side = o => legs.slice(1).flatMap(([F]) => [F.at(2, o, 0), F.at(F.d - 2, o, 0)]);
  const lawn = [...side(17), ...side(-8.6).reverse()].flatMap(p => [p[0], p[2]]);
  paint([-3040, 1262, -2938, 1470], 2, c => { const q = pathOf(lawn); c.fillStyle = '#728f4c'; c.fill(q); c.strokeStyle = '#b8ab93'; c.lineWidth = .4; c.stroke(q) });
  const rails = [];
  for (const [F] of legs.slice(1)) for (const o of [-8.4, 16.6]) for (let s = 2; s < F.d - 3; s += 2.5) {
    const A = F.at(s, o, 0), B = F.at(s + 2.5, o, 0);
    if (floor(s / 2.5) % 9 === 4 || min(roadGap(A[0], A[2]), roadGap(B[0], B[2])) < 1.8 || blockedAt(A[0], A[2], .5) || blockedAt(B[0], B[2], .5)) continue;
    rails.push([A, B])
  }
  for (const [A, B] of rails) {
    localObstacle([A[0], A[2], B[0], B[2], B[0] + .06, B[2] + .06, A[0] + .06, A[2] + .06], 'wall');
    site(A[0], A[2], detail => {
      if (!detail) return;
      const y = elevation(A[0], A[2]), Y = elevation(B[0], B[2]), at = (t, h) => [A[0] + (B[0] - A[0]) * t, y + (Y - y) * t + h, A[2] + (B[2] - A[2]) * t];
      for (const h of [.18, .9]) quad(at(0, h), at(1, h), at(1, h + .05), at(0, h + .05), 0x202526);
      const n = low ? 3 : 14, e = low ? .012 : .005;
      for (let i = 0; i < n; i++) quad(at(i / n, 0), at(i / n + e, 0), at(i / n + e, .92), at(i / n, .92), 0x202526)
    })
  }
  for (const [F] of legs.slice(1)) for (const q of [-1, 1]) for (let s = 7 + 5 * q; s < F.d - 4; s += 17) {
    const p = F.at(s, q * 5.6, 0), r = luck(s, q);
    if (roadGap(p[0], p[2]) > 2.5 && !blockedAt(p[0], p[2], 1.2)) tree(p[0], p[2], r < .55 ? 'palm' : r < .8 ? 'shade' : 'orange', r)
  }
}

// ------------------------------------------------------------ La Bajadilla
{
  // Over calle Vicente de Paul, between the houses of both sides.
  const F = frame(-1483.6, 53, -1482.6, 62.6), top = () => elevation(-1483, 58) + 6.9, s = 1.3, S = F.d - .9;
  arch(F, s, S, 1.7, top, SAND); counts.arches++;
  for (const [a, b] of [[0, s], [S, F.d]]) site(-1483, 58, () => {
    for (const q of [-.85, .85]) face(F, a, b, q, ground(F, a) - .5, top(), SAND, q > 0 ? 1 : .84);
    end(F, a ? a : b, -.85, .85, ground(F, a) - .5, top(), SAND, .8)
  });
  cope(F, 0, F.d, 1.7, top);
  // The piers at the foot of the hill, up to the same water level.
  const G = frame(-1501.6, 78.6, -1523.6, 100.6), water = 22.6;
  pier(G, 0, 1.5, 1.6, water, false, SAND); pier(G, 6.6, 9, 2, water, true, SAND); counts.piers += 3;
  arch(G, 1.5, 6.6, 1.6, () => water, SAND); counts.arches++;
  cope(G, 0, 9, 1.6, () => water);
  pier(G, 26.4, 27.9, 1.5, water - 2.4, false, SAND);
  // The steel that props the arch since the restoration.
  site(-1504, 81, detail => {
    if (!detail) return;
    const y = water - 5.4;
    for (const o of [-.5, .5]) for (const h of [0, .7]) quad(G.at(1.5, o, y + h), G.at(6.6, o, y + h), G.at(6.6, o, y + h + .12), G.at(1.5, o, y + h + .12), 0x8a4a3a);
    for (let i = 0; i < 6; i++) for (const o of [-.5, .5]) quad(G.at(1.5 + i * .85, o, y + (i % 2 ? .7 : 0)), G.at(2.35 + i * .85, o, y + (i % 2 ? 0 : .7)), G.at(2.35 + i * .85, o, y + (i % 2 ? .1 : .8)), G.at(1.5 + i * .85, o, y + (i % 2 ? .8 : .1)), 0x8a4a3a)
  })
}

const acueducto = { LINE, counts };
export { acueducto };
