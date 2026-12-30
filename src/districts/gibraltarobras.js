import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, max, min, sin } from '../core/network.js';
import { floorObstacle, solids } from '../core/roam.js';
import { passages } from '../core/roadworks.js';
import { hub } from '../core/hub.js';
import { arch, edgesOf, frame, group, pane, prism, replace, ringOf } from '../scene/fixtures.js';
import { face } from '../scene/monument.js';
import { placards } from '../scene/placards.js';

// Single buildings of Gibraltar drawn one by one on their OpenStreetMap
// outlines, after Google Street View (December 2026, by eye): the glazed
// terminal with Kingsway under it, both cathedrals, King's Chapel, the barracks
// of Casemates and the rockfall gallery of Dudley Ward Way. Measures are
// estimates; what no street shows, backs and roofs above all, is approximate.
const signs = placards();
const CREAM = 0xefe9dc, OCHRE = 0xe3d5b2, WHITE = 0xf2efe7, STONE = 0xcdc2aa, GLASS = 0x24323a, IRON = 0x1d2325;
const groundOf = q => Math.min(...q.map(([x, z]) => elevation(x, z)));
// The part of a ring on one side of a line of constant z.
function sliceZ(q, z, above) {
  const inside = p => above ? p[1] >= z : p[1] <= z, out = [];
  q.forEach((p, i) => {
    const n = q[(i + 1) % q.length];
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(n)) { const t = (z - p[1]) / (n[1] - p[1]); out.push([p[0] + (n[0] - p[0]) * t, z]) }
  });
  return out
}
// Points of a pointed or a horseshoe opening of width w from y to Y.
function shape(e, t, w, y, Y, r, kind) {
  const p = (s, h) => [e.x + e.u * s + e.nx * r, h, e.z + e.v * s + e.nz * r], q = [];
  if (kind === 'gothic') {
    const spring = Y - w * .87;
    q.push(p(t - w / 2, y), p(t + w / 2, y));
    for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 3; q.push(p(t - w / 2 + w * cos(a), spring + w * sin(a))) }
    for (let i = 4; i >= 0; i--) { const a = i / 5 * PI / 3; q.push(p(t + w / 2 - w * cos(a), spring + w * sin(a))) }
  } else {
    const R = w / 2, c = Y - R, n = R * .8;
    q.push(p(t - n, y), p(t + n, y));
    for (let i = 0; i <= 14; i++) { const a = -.64 + i / 14 * (PI + 1.28); q.push(p(t + R * cos(a), c + R * sin(a))) }
  }
  return q
}
// face() fans from the first point: a horseshoe has to fan from its middle.
function opening(e, t, w, y, Y, k, r, kind, glow = 0) {
  const q = shape(e, t, w, y, Y, r, kind), m = [e.x + e.u * t + e.nx * r, (y + Y) / 2, e.z + e.v * t + e.nz * r];
  q.forEach((p, i) => face([m, p, q[(i + 1) % q.length]], k, glow))
}
// Glazing bars over a pane.
function bars(e, t, w, y, Y, k, r, nu, nv, b = .05) {
  for (let i = 1; i < nu; i++) pane(e, t - w / 2 + w * i / nu - b / 2, t - w / 2 + w * i / nu + b / 2, y, Y, k, r);
  for (let j = 1; j < nv; j++) pane(e, t - w / 2, t + w / 2, y + (Y - y) * j / nv - b / 2, y + (Y - y) * j / nv + b / 2, k, r)
}

// ---- the terminal ----
// The road between the frontier and the tunnel runs under its upper floor:
// the solid outline gives way to one body on each side of the two carriageways.
group(3000, () => {
  const p = replace(8357.7, -2705.3, 13), q = ringOf(p), y = 2.7, top = 15.2, clear = 8.6;
  for (const list of solids.values()) for (let i = list.length - 1; i >= 0; i--) if (list[i].p === p) list.splice(i, 1);
  const south = sliceZ(q, -2701.6, true), north = sliceZ(q, -2725.4, false), middle = sliceZ(sliceZ(q, -2701.6, false), -2725.4, true);
  const glazed = (ring, from, skip) => {
    prism(ring, from, top - .9, 0x3f6273, 0xcfcac0);
    for (const e of edgesOf(ring)) {
      if (e.d < 1.5 || skip?.(e)) continue;
      const n = max(1, Math.round(e.d / 2.7));
      for (let i = 0; i < n; i++) for (let h = from + .6, j = 0; h < top - 1.4; h += 3.05, j++) {
        const k = [0x557b8c, 0x4f7586, 0x5b8292, 0x527889][(i * 7 + j * 3) % 4];
        pane(e, e.d * i / n + .07, e.d * (i + 1) / n - .07, h, min(top - 1.1, h + 2.9), k, .05, (i * 5 + j) % 9 === 0 ? .35 : 0)
      }
      pane(e, 0, e.d, from, from + .55, 0xb9b3a5, .09);
      for (let t = 5.4; t < e.d - 3; t += 10.8) { const f = frame(e.x + e.u * t + e.nx * 1.5, e.z + e.v * t + e.nz * 1.5, 0, from); f.tube(0, 0, -.2, .2, .2, top - from - .8, 0xe6e3db, 8) }
    }
  };
  glazed(south, y); glazed(north, y); glazed(middle, clear);
  // Pale thin roof that runs past the glass all round.
  prism(q, top - .95, top, 0xe3ddcf, 0xd9d4c8, 3.2);
  prism(q, top - 1, top - .95, 0xb8b1a2, 0xb8b1a2, 3.1);
  for (const f of [middle]) prism(f, clear - .5, clear, 0xcac4b6, 0x8d8a82, .1);
  for (const ring of [south, north]) floorObstacle(ring.flat(), top);
  // Piers between the two carriageways.
  for (const x of [8432, 8446, 8460, 8472]) { const f = frame(x, -2713.6, 0, y - .5); f.tube(0, 0, 0, .42, .42, clear - y + .3, 0xd9d5ca, 10) }
  const name = signs.board('GIBRALTAR INTERNATIONAL AIRPORT', { back: '#3a5f72', ink: '#ffffff', edge: null, face: '600 27px Verdana, sans-serif' });
  signs.hang(name, 8360.2, top - 4.4, -2652, 27, 1.9, PI / 2)
});

// ---- Cathedral of the Holy Trinity ----
// Moorish revival of 1825-1832: cream walls, ochre trims, horseshoe openings.
group(1100, () => {
  const p = replace(7714.6, -911, 11.5), q = ringOf(p), y = groundOf(q), Y = y + 11.2;
  prism(q, y - 1, Y, CREAM, 0xbdb6a6);
  prism(q, y - 1, y + .9, OCHRE, null, .08); prism(q, Y - 1.5, Y - 1.15, OCHRE, null, .16); prism(q, Y - .4, Y, OCHRE, null, .22);
  for (const e of edgesOf(q)) {
    for (const t of [.03, e.d - .68]) if (e.d > 3) pane(e, t, t + .65, y + .9, Y - 1.5, OCHRE, .07);
    if (e.d < 5) continue;
    const door = e.d < 12 ? [e.d / 2] : [], n = door.length ? 0 : Math.floor(e.d / 4.6);
    for (const t of door) {
      opening(e, t, 4.6, y, y + 6.9, OCHRE, .1, 'horseshoe'); opening(e, t, 3.5, y, y + 6.2, 0x1d5fc4, .16, 'horseshoe');
      for (let i = 0; i < 4; i++) pane(e, t - 1.3 + i * .68, t - .8 + i * .68, y + .35, y + 1.5, 0x174fa8, .19);
      for (let i = 0; i < 4; i++) pane(e, t - 1.3 + i * .68, t - .8 + i * .68, y + 1.75, y + 3.3, 0x174fa8, .19);
      opening(e, t, 2.7, y + 3.9, y + 5.9, GLASS, .19, 'horseshoe', .3); bars(e, t, 2.5, y + 3.9, y + 5.5, 0x1d5fc4, .22, 4, 2, .1)
    }
    for (let i = 0; i < n; i++) {
      const t = e.d * (i + .5) / n;
      opening(e, t, 2.3, y + 2.5, y + 8.2, OCHRE, .08, 'horseshoe'); opening(e, t, 1.6, y + 2.8, y + 7.8, GLASS, .13, 'horseshoe', .2);
      bars(e, t, 1.25, y + 2.8, y + 7.5, 0xf4f1e8, .16, 4, 9, .05);
      for (let k = 0; k < 9; k++) { const a = k / 8 * PI, r = 1.32, f = (s, R) => [e.x + e.u * (t + R * cos(s)) + e.nx * .12, y + 7.05 + R * sin(s), e.z + e.v * (t + R * cos(s)) + e.nz * .12]; if (k % 2) face([f(a - .16, .86), f(a + .16, .86), f(a + .16, r), f(a - .16, r)], 0xf1e6cc) }
    }
  }
  // Low lantern storey over the crossing.
  const c = [[7728, -910], [7743, -910], [7743, -919.5], [7728, -919.5]];
  prism(c, Y, Y + 2.6, CREAM, 0xb7b0a0); prism(c, Y + 2.3, Y + 2.6, OCHRE, null, .15)
});

// ---- King's Chapel ----
group(900, () => {
  const p = replace(7806.6, -816.8, 9.5), q = ringOf(p), y = groundOf(q), Y = y + 9;
  prism(q, y - 1, Y, WHITE, null); prism(q, y - 1, y + .8, IRON, null, .06); prism(q, Y - .3, Y, 0xddd8ca, null, .16);
  // Gabled roof along the short way of the plan, between the two long sides.
  const [a, b, c, d] = q, mid = (m, n) => [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2], M = mid(a, b), N = mid(c, d), h = Y + 3.6, at = (s, t) => [s[0], t, s[1]];
  face([at(a, Y), at(M, h), at(N, h), at(d, Y)], 0x8e8a83); face([at(b, Y), at(M, h), at(N, h), at(c, Y)], 0x9a968e);
  face([at(a, Y), at(b, Y), at(M, h)], WHITE); face([at(c, Y), at(d, Y), at(N, h)], WHITE);
  for (const e of edgesOf(q)) {
    const n = max(1, Math.floor(e.d / 4.8));
    for (let i = 0; i < n; i++) {
      const t = e.d * (i + .5) / n;
      opening(e, t, 2.9, y + 2.6, y + 8.3, 0xd9c79a, .07, 'gothic'); opening(e, t, 2.2, y + 2.9, y + 7.8, 0x1f2a30, .12, 'gothic', .25);
      for (const s of [-.37, .37]) pane(e, t + s - .06, t + s + .06, y + 2.9, y + 6.4, 0xd9c79a, .16);
      if (i) { pane(e, e.d * i / n - .5, e.d * i / n + .5, y, y + 5.4, 0x9d9a92, .5); pane(e, e.d * i / n - .3, e.d * i / n + .3, y + 5.4, Y - .3, 0xd9c79a, .3) }
    }
  }
});

// ---- Grand Casemates ----
// Bomb-proof barracks of 1817: two floors of vaults, a shop in each arch.
group(1400, () => {
  const p = replace(7932.9, -1659.4, 11), q = ringOf(p), y = groundOf(q), Y = y + 10.4;
  prism(q, y - 1.5, Y, STONE, 0xa79f8d); prism(q, y + 5.3, y + 5.65, 0xe0d8c4, null, .18); prism(q, Y - .5, Y, 0xe0d8c4, null, .22);
  const awnings = [0x2b4a86, 0x24406f, 0x7e2330, 0x2b4a86, 0x2f6a4c, 0xe5dcc4];
  for (const e of edgesOf(q)) {
    const n = max(1, Math.round(e.d / 5.7));
    for (let i = 0; i < n; i++) {
      const t = e.d * (i + .5) / n, w = min(3.9, e.d / n - 1.4);
      arch(e, t, w + .9, y - .2, y + 5.1, 0xe3dbc8, .06); arch(e, t, w, y - .2, y + 4.7, 0x26292b, .1, (i * 3) % 5 ? .45 : 0);
      pane(e, t - w / 2, t + w / 2, y + 2.75, y + 3.4, awnings[(i * 5 + 2) % 6], .14);
      if (e.d > 60) {
        const at = (s, h, r) => [e.x + e.u * (t + s) + e.nx * r, y + h, e.z + e.v * (t + s) + e.nz * r];
        face([at(-w / 2 - .3, 3.1, .15), at(w / 2 + .3, 3.1, .15), at(w / 2 + .3, 2.5, 1.7), at(-w / 2 - .3, 2.5, 1.7)], awnings[(i * 5 + 2) % 6]);
        face([at(-w / 2 - .3, 2.5, 1.7), at(w / 2 + .3, 2.5, 1.7), at(w / 2 + .3, 2.25, 1.7), at(-w / 2 - .3, 2.25, 1.7)], awnings[(i * 5 + 2) % 6])
      }
      for (const s of [-1.15, 1.15]) { arch(e, t + s, 1.35, y + 6.5, y + 9, 0xe3dbc8, .06); arch(e, t + s, 1, y + 6.65, y + 8.8, GLASS, .1, .2) }
    }
  }
});

// ---- the rockfall gallery of Dudley Ward Way ----
// Open to the sea between pale piers for the hundred metres before the tunnel.
const dudley = [...passages.values()].find(t => t.name === 'Dudley Ward Way');
if (dudley) group(1600, () => {
  const w = dudley.half + .5, run = dudley.nodes.filter(p => p.s >= 26 && p.s <= dudley.start + .1);
  // The sea is on the side where the ground is lower.
  const sea = run.reduce((s, p) => s + elevation(p.x + p.u * 14, p.z + p.v * 14) - elevation(p.x - p.u * 14, p.z - p.v * 14), 0) < 0 ? 1 : -1;
  const at = (p, r, h) => [p.x + p.u * r, p.y + h, p.z + p.v * r], C = 0xcfc3ab, L = 0xdcd2bd;
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i];
    face([at(a, -w, 5.4), at(b, -w, 5.4), at(b, w, 5.4), at(a, w, 5.4)], 0x8f8b82);
    face([at(a, -w, 7.3), at(b, -w, 7.3), at(b, w, 7.3), at(a, w, 7.3)], 0xa49a86);
    for (const r of [-w, w]) face([at(a, r, 5.4), at(b, r, 5.4), at(b, r, 7.3), at(a, r, 7.3)], C);
    face([at(a, -sea * w, -.3), at(b, -sea * w, -.3), at(b, -sea * w, 5.4), at(a, -sea * w, 5.4)], i % 2 ? L : C);
    if (i % 2) { const f = frame(...[a.x + a.u * sea * w, a.z + a.v * sea * w], atan2(b.z - a.z, b.x - a.x), a.y - 1); f.box(0, 0, 0, 1.1, 6.4, .8, L) }
  }
  const p = run[0];
  face([at(p, -w - .7, 5.2), at(p, w + .7, 5.2), at(p, w + .7, 7.7), at(p, -w - .7, 7.7)], L);
  for (const r of [-w - .35, w + .35]) face([at(p, r - .35, -.5), at(p, r + .35, -.5), at(p, r + .35, 5.2), at(p, r - .35, 5.2)], L)
});
signs.finish();
const free = hub.keepClear;
hub.keepClear = (x, z) => x > 8340 && x < 8520 && z > -2790 && z < -2590 || free?.(x, z);

// ---- the terraces of Sandy Bay ----
// From the road only a row of white boarded gables with half a red roof each;
// towards the beach, storeys of balconies down the slope.
{
  const line = [[8894, -288], [8874, -252], [8863, -220], [8832, -110], [8824, -63]], DEEP = 17, BOARD = 0xf3f2ec, TILE = 0xc07462;
  replace(8909, -280, 15.8);
  const place = s => {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i], d = Math.hypot(X - x, Z - z);
      if (s <= d || i === line.length - 1) return [x + (X - x) * s / d, z + (Z - z) * s / d, atan2(Z - z, X - x)];
      s -= d
    }
  };
  group(2200, () => {
    for (let k = 0; k < 16; k++) {
      const [x, z, a] = place(8 + k * 14.9), g = elevation(x, z), f = frame(x, z, a, g), w = 14.6;
      let low = g;
      for (const u of [-6, 0, 6]) { const [X, , Z] = f.at(u, -DEEP); low = min(low, elevation(X, Z)) }
      // Body of the flats under the level of the road, and its slabs and glass.
      f.box(0, -DEEP / 2 - .6, low - g - 2, w + .4, g - low + 2.05, DEEP, 0xe9e2d0);
      for (let t = -2.9; t > low - g - .5; t -= 2.95) {
        f.box(0, -DEEP - 1.1, t, w, 2.3, 1, 0x39464c); f.box(0, -DEEP - 1.6, t + 2.3, w + .3, .35, 2.4, BOARD); f.box(0, -DEEP - 2.7, t + .05, w * .9, .95, .1, k % 3 ? 0xe4ded0 : 0xd9cdb4); f.box(-w / 2 + .1, -DEEP - 1.6, t, .2, 2.4, 2.2, BOARD)
      }
      // The house at the level of the road.
      const W = 10.8, u = -W / 2, U = W / 2, v = -1.2, m = -6.4, V = -11, e = 3.1, r = 5.3;
      const wall = (q, c = BOARD) => { f.face(q, c); f.face([...q].reverse(), c) };
      wall([[u, v, 0], [U, v, 0], [U, v, e], [u, v, e]]); wall([[u, V, 0], [U, V, 0], [U, V, e + .6], [u, V, e + .6]]);
      for (const s of [u, U]) wall([[s, v, 0], [s, V, 0], [s, V, e + .6], [s, m, r + .7], [s, m, r - .2], [s, v, e]], 0xe9e8e1);
      wall([[u - .25, v + .5, e - .22], [U + .25, v + .5, e - .22], [U + .25, m - .15, r + .04], [u - .25, m - .15, r + .04]], TILE);
      wall([[u - .1, m, r - .1], [U + .1, m, r - .1], [U + .1, m, r + .8], [u - .1, m, r + .8]]);
      wall([[u - .2, m + .1, r + .82], [U + .2, m + .1, r + .82], [U + .2, V - .3, e + .55], [u - .2, V - .3, e + .55]], TILE);
      for (let i = 1; i < 6; i++) f.face([[u, v + .02, e * i / 6], [U, v + .02, e * i / 6], [U, v + .02, e * i / 6 + .04], [u, v + .02, e * i / 6 + .04]], 0xcfcdc4);
      for (const p of [-2.6, 1.4]) { f.box(p, v + .03, 2.05, 2.1, .62, .08, 0x2b3438); f.box(p, v + .05, 2.02, 2.24, .07, .12, 0xffffff) }
      f.box(U + 1.9, -3, 0, 3.6, 1, .16, 0xf0ede4); f.box(U + 1.9, -3, 1, 3.7, .07, .26, 0xb4553f)
    }
  })
}

// ---- petrol stations and the porch of the terminal ----
// The map gives each as one solid outline; they are roofs on posts, open to cars.
function porch(x, z, reach, { high, deep, fascia, stripe, roof = 0xdcdad2, post = 0xe4e2da, posts, hut }) {
  group(reach, () => {
    const p = replace(x, z, high), q = ringOf(p), y = groundOf(q), Y = y + high;
    for (const list of solids.values()) for (let i = list.length - 1; i >= 0; i--) if (list[i].p === p) list.splice(i, 1);
    prism(q, Y - deep, Y, fascia, roof);
    prism(q, Y - deep - .06, Y - deep, 0xe9e8e2, 0xe9e8e2, -.05);
    if (stripe) for (const e of edgesOf(q)) pane(e, 0, e.d, Y - deep * .42, Y - deep * .14, stripe, .05);
    for (const [px, pz, pump] of posts) {
      const g = elevation(px, pz), f = frame(px, pz, 0, g);
      f.tube(0, 0, -.2, .2, .2, Y - deep - g + .3, post, 8);
      if (pump) for (const v of [-1.5, 1.5]) { f.box(0, v, 0, 1.2, 2.2, .16, 0xc9c6bc); f.box(0, v, .16, .62, .95, 1.75, 0xeceae4); f.box(0, v, 1.2, .66, .8, .5, 0x23292c) }
      floorObstacle([px - .5, pz - .5, px + .5, pz - .5, px + .5, pz + .5, px - .5, pz + .5], g + 2)
    }
    if (hut) {
      const g = groundOf(hut), top = min(g + 3.4, Y - deep);
      prism(hut, g - .5, top, 0xe8e5dc, 0xbab6aa);
      for (const e of edgesOf(hut)) if (e.d > 3) { pane(e, .5, e.d - .5, g + .5, g + 2.6, GLASS, .05, .25); pane(e, 0, e.d, g + 2.75, g + 3.2, fascia, .06) }
      floorObstacle(hut.flat(), top)
    }
  })
}
porch(8492, -2692.8, 1100, { high: 6.2, deep: .9, fascia: 0xddd2ba, posts: [[8484, -2687], [8495, -2687], [8488.5, -2674], [8489.5, -2661], [8490.5, -2650]] });
porch(8539.1, -2681.2, 900, { high: 5.6, deep: 1, fascia: 0xc8262c, stripe: 0xf2f0ea, post: 0xb8282c, posts: [[8550, -2679, 1], [8566, -2675, 1], [8582, -2671, 1]], hut: [[8597, -2667], [8609, -2670], [8607.5, -2675], [8595.5, -2672]] });
porch(8172.2, -2185.8, 900, { high: 5.8, deep: 1, fascia: 0xcf3a2c, stripe: 0xf2f0ea, posts: [[8146, -2170, 1], [8157, -2160, 1], [8163, -2145, 1]], hut: [[8150, -2180], [8163, -2181], [8163, -2175], [8150, -2174]] });
porch(7301.7, -1594.8, 900, { high: 5.4, deep: .9, fascia: 0x46544f, stripe: 0xdfe3df, posts: [[7307, -1602, 1], [7319, -1602, 1], [7307, -1612, 1], [7319, -1612, 1]] });
