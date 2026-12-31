import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, areas, cos, floor, hypot, key, max, min, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { T, box, colors, cylinder, pos, quad, tri } from '../scene/world.js';
import { agave, blockedAt, oleander, palmetto, shrub } from '../scene/vegetation.js';
import { landAt } from '../scene/landcover.js';
import { roadWidth } from '../scene/markings.js';
import { ID, barrios, planOf, sheet } from '../scene/barrios.js';
import { urbanData } from '../data/urban.js';
import { luck, open, paint, pathOf, roadGap, site, tables, tree } from './campo.js';
import { models, panel, raiseSheet, sheet as canvasSheet } from './campohitos.js';
register({ get barriadasnorte() { return barriadasnorte } });

// The everyday quarters of the north of the town: La Reconquista, La Granja,
// Las Colinas, Las Flores, San Bernabe, El Mirador, Las Palomas, Huerta de las
// Pilas and the lanes behind El Rinconcillo. Streets, footprints and heights
// come from the map. What stands between them (paved courts with trees,
// benches and playgrounds, garden walls, awnings, shop names, scrub on the
// banks) is an interpretation by type of quarter: no real court, wall or shop
// is copied, and every name is invented.
const barriadasnorte = (() => {
  const inNorth = (x, z) => x > -3200 && x < 300 && z > -4800 && z < -950;
  // Drawn piece by piece in rinconcillo.js, principe.js, reconquista.js,
  // italia.js, avenidacarmen.js, mirador.js and the car park of Las Palomas.
  const made = (x, z) => x > -720 && z > -1210 || x > -935 && z < -2480 || x > -800 && z > -2190 && z < -1330 || x > -1140 && x < -930 && z > -1015 ||
    x > -2070 && x < -1700 && z > -1640 && z < -1330 || !!hub.principe?.inZone?.(x, z);
  // Plots kept free for the sports hall, the football ground and the buildings
  // that the cadastre leaves out.
  const KEPT = [[-1062, -1455, -930, -1316], [-1982, -2032, -1884, -1944], [-1302, -2670, -1246, -2619], [-1468, -2886, -1401, -2838], [-1192, -1872, -1116, -1815], [-2276, -1391, -2204, -1278], [-2395, -1503, -2353, -1462], [-918, -2819, -860, -2764]];
  const kept = (x, z) => KEPT.some(b => x > b[0] && z > b[1] && x < b[2] && z < b[3]);
  const mine = (x, z) => inNorth(x, z) && !made(x, z) && !kept(x, z) && !hub.keepClear?.(x, z);
  const pick = (r, list) => list[min(list.length - 1, floor(r * list.length))];
  const off = (x, z, ax, az, bx, bz) => {
    const u = bx - ax, v = bz - az, t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
    return hypot(x - ax - u * t, z - az - v * t)
  };

  // --------------------------------------------------- what is already there
  const homes = [], walls = new Map(), rings = new Map(), CELL = 24;
  const file = (map, x0, z0, x1, z1, item) => {
    for (let i = floor(x0 / CELL); i <= floor(x1 / CELL); i++) for (let j = floor(z0 / CELL); j <= floor(z1 / CELL); j++) {
      const k = i * 10000 + j;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(item)
    }
  };
  const around = function* (map, x, z) {
    const a = floor(x / CELL), b = floor(z / CELL);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) yield* map.get((a + i) * 10000 + b + j) || []
  };
  // The walls and paths do not change any more: keep the nine cells joined.
  const joined = new Map([[walls, new Map()]]);
  const beside = (map, x, z) => {
    const memo = joined.get(map), k = floor(x / CELL) * 10000 + floor(z / CELL);
    let list = memo.get(k);
    if (!list) memo.set(k, list = [...new Set(around(map, x, z))]);
    return list
  };
  for (const [h, p, style] of buildings) {
    if (!inNorth(p[0], p[1])) continue;
    let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
    const b = { h, p, x, z, X, Z, tall: style !== 3 && h > 8.6, home: style !== 3 && h <= 10 };
    homes.push(b);
    file(rings, x, z, X, Z, b);
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) file(walls, min(p[i], p[j]), min(p[i + 1], p[j + 1]), max(p[i], p[j]), max(p[i + 1], p[j + 1]), [p[j], p[j + 1], p[i], p[i + 1], b])
  }
  const homeAt = (x, z) => {
    for (const b of rings.get(floor(x / CELL) * 10000 + floor(z / CELL)) || []) if (x > b.x && x < b.X && z > b.z && z < b.Z && insideRing(x, z, b.p)) return b;
    return null
  };
  const legs = new Map();
  joined.set(legs, new Map());
  for (const [, p] of urbanData.paths) for (let i = 2; i < p.length; i += 2)
    if (inNorth(p[i], p[i + 1])) file(legs, min(p[i], p[i - 2]), min(p[i + 1], p[i - 1]), max(p[i], p[i - 2]), max(p[i + 1], p[i - 1]), [p[i - 2], p[i - 1], p[i], p[i + 1]]);
  const wayGap = (x, z) => { let best = 20; for (const l of beside(legs, x, z)) best = min(best, off(x, z, ...l)); return best };
  const greens = areas.filter(([k, p]) => /^(park|pitch|garden|beach|scrub)$/.test(k) && inNorth(p[0], p[1])).map(([, p]) => {
    const g = { p, x: Infinity, z: Infinity, X: -Infinity, Z: -Infinity };
    for (let i = 0; i < p.length; i += 2) { g.x = min(g.x, p[i]); g.X = max(g.X, p[i]); g.z = min(g.z, p[i + 1]); g.Z = max(g.Z, p[i + 1]) }
    return g
  });
  const inGreen = (x, z) => greens.some(g => x >= g.x && x <= g.X && z >= g.z && z <= g.Z && insideRing(x, z, g.p));

  // ------------------------------------------------------------------ paving
  // Each quarter was paved by one contract: tile, border and joints differ.
  const PAVING = [['#b6ab9b', '#9c8f80'], ['#aba69c', '#8b867d'], ['#b9a48f', '#9a7f6b'], ['#a9aca6', '#888d88'], ['#bcae95', '#a18c6e']];
  const quarter = (x, z) => x < -1960 ? (z < -2500 ? 4 : 1) : z > -1290 && x < -1130 || x < -1130 && z > -1560 ? 2 : z > -1810 ? 0 : z > -2180 && x > -1350 ? 3 : z > -2180 ? 2 : 4;
  const tiles = PAVING.map(([a, b], n) => {
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const c = s.getContext('2d'); c.fillStyle = a; c.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = luck(i + n * 5, j) < .5 ? '#ffffff14' : '#0000000d'; c.fillRect(i * 16, j * 16, 16, 16) }
    c.fillStyle = b; c.globalAlpha = .55;
    for (let i = 0; i < 4; i++) { c.fillRect(i * 16, 0, 1.4, 64); c.fillRect(0, i * 16, 64, 1.4) }
    c.globalAlpha = .7; c.fillRect(0, 0, 64, 4);
    return s
  });
  const inks = [];
  const tileInk = (c, n) => { if (!inks[n]) { inks[n] = c.createPattern(tiles[n], 'repeat'); inks[n].setTransform(new DOMMatrix().scale(1 / 13)) } return inks[n] };
  for (const b of homes) {
    const x = (b.x + b.X) / 2, z = (b.z + b.Z) / 2;
    if (made(x, z) || !b.tall && !b.home) continue;
    const w = b.tall ? 6.6 : 1.3, path = pathOf(b.p), n = quarter(x, z);
    paint([b.x - w, b.z - w, b.X + w, b.Z + w], b.tall ? 1.1 : 1.2, c => { c.strokeStyle = b.tall ? tileInk(c, n) : PAVING[n][0]; c.lineJoin = 'round'; c.lineWidth = w * 2; c.stroke(path) })
  }

  // ----------------------------------------------------------------- pockets
  const t0 = performance.now(), places = [], lap = [];
  const counts = { squares: 0, courts: 0, corners: 0, banks: 0, walls: 0, signs: 0, terraces: 0 };
  const ring = (P, l, w) => [P(-l, -w), P(l, -w), P(l, w), P(-l, w)].flat();
  const bounds = p => { let b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 2) b = [min(b[0], p[i]), min(b[1], p[i + 1]), max(b[2], p[i]), max(b[3], p[i + 1])]; return b };
  const patch = (p, order, ink, border, w = .3) => { const path = pathOf(p); paint(bounds(p), order, c => { c.fillStyle = typeof ink === 'number' ? tileInk(c, ink) : ink; c.fill(path); if (border) { c.strokeStyle = border; c.lineWidth = w; c.stroke(path) } }) };
  const well = (x, z, a) => patch(ring((s, t) => [x + cos(a) * s - sin(a) * t, z + sin(a) * s + cos(a) * t], .62, .62), 5, '#6f5a43', '#8f887b', .16);
  const cast = (x, z, w, d, a) => paint([x - 2, z - 2, x + 2, z + 2], 5.2, c => { c.save(); c.translate(x, z); c.rotate(a); c.fillStyle = '#6f675b55'; c.fillRect(-w / 2, -d / 2, w, d); c.restore() });
  const fits = (x, z, r, gap = 2.8) => open(x, z, r, gap) && wayGap(x, z) > r + 1.2;
  const planted = (x, z, kind, a) => { if (!fits(x, z, .7)) return false; well(x, z, a); tree(x, z, kind, luck(x, z)); return true };

  // Slatted bench on two concrete feet.
  function bench(x, z, a, k) {
    if (!fits(x, z, .8)) return;
    solidBox(x, z, 2, .7, a); cast(x, z, 2, .8, a);
    site(x, z, detail => {
      if (!detail) return;
      const y = elevation(x, z), c = cos(a), s = sin(a), P = (u, v) => [x + c * u - s * v, z + s * u + c * v];
      for (const u of [-.7, .7]) { const q = P(u, 0); box(q[0], y - .1, q[1], .14, .52, .5, 0x9c9a92, a) }
      for (const v of [-.16, .02, .2]) { const q = P(0, v); box(q[0], y + .43, q[1], 1.9, .05, .14, k, a) }
      for (const h of [.62, .8]) { const q = P(0, -.27); box(q[0], y + h, q[1], 1.9, .13, .04, k, a) }
    })
  }
  function lamp(x, z) {
    if (!fits(x, z, .3)) return;
    solidCircle(x, z, .1);
    site(x, z, detail => {
      const y = elevation(x, z);
      cylinder(x, z, y - .2, .055, 3.9, 0x36433f, detail && !low ? 7 : 4); cylinder(x, z, y + 3.7, .19, .32, 0xf3e8bd, detail && !low ? 8 : 5); cylinder(x, z, y + 4.02, .27, .07, 0x2b3633, 7)
    })
  }
  function bin(x, z) {
    if (!fits(x, z, .35)) return;
    solidCircle(x, z, .22);
    site(x, z, detail => { if (detail) { const y = elevation(x, z); cylinder(x, z, y, .21, .78, 0x3f5f45, 8); cylinder(x, z, y + .78, .23, .06, 0x2b3633, 8) } })
  }
  // Four panels and a top, clipped square.
  function hedge(P, l, w, h, tint = 0xffffff) {
    const m = P(0, 0), q = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([s, t]) => P(s, t));
    if (!fits(...m, max(.6, w)) || q.some(e => !fits(...e, .3))) return;
    localObstacle(q.flat(), 'wall').rise = h;
    site(...m, () => {
      const y = q.map(e => elevation(...e));
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, A = q[i], B = q[j]; sheet([A[0], y[i] - .1, A[1]], [B[0], y[j] - .1, B[1]], [B[0], y[j] + h, B[1]], [A[0], y[i] + h, A[1]], ID.hedge, max(1, hypot(B[0] - A[0], B[1] - A[1]) / 1.7), 1, tint, [.8, .95, 1, .85][i]) }
      sheet(...q.map((e, i) => [e[0], y[i] + h, e[1]]), ID.hedge, l * 1.2, max(.3, w), tint, 1.12)
    })
  }
  // Two poles with four lines and the wash of the day.
  function dryer(x, z, a, q) {
    const P = (s, t) => [x + cos(a) * s - sin(a) * t, z + sin(a) * s + cos(a) * t], A = P(-2.2, 0), B = P(2.2, 0);
    if (![A, [x, z], B].every(e => fits(...e, .7))) return false;
    for (const e of [A, B]) solidCircle(...e, .08);
    site(x, z, detail => {
      const y = elevation(x, z);
      for (const e of [A, B]) { box(e[0], elevation(...e) - .2, e[1], .07, y - elevation(...e) + 2.25, .07, 0x7f8a88, a); box(e[0], y + 1.96, e[1], .06, .06, 1.3, 0x7f8a88, a) }
      if (!detail) return;
      for (const t of [-.55, .55]) { const U = P(-2.2, t), V = P(2.2, t); quad([U[0], y + 1.98, U[1]], [V[0], y + 1.98, V[1]], [V[0], y + 2, V[1]], [U[0], y + 2, U[1]], 0x4a4d4c) }
      for (const [t, s0] of q < .5 ? [[-.55, -2]] : [[-.55, -1.9], [.55, -.4]]) { const U = P(s0, t), V = P(s0 + 2.2, t); sheet([U[0], y + 1.1, U[1]], [V[0], y + 1.1, V[1]], [V[0], y + 1.98, V[1]], [U[0], y + 1.98, U[1]], ID.cloth, 1, 1, 0xffffff, 1) }
    });
    return true
  }
  // Slide tower, a pair of swings and two spring rockers on rubber paving.
  function playground(P, a, n) {
    const m = P(0, 0), [k, j] = [[0x2f7f8c, 0xd9a23a], [0xb8452f, 0x2f6d8c], [0x4f7a3a, 0xe0a93a]][n % 3];
    patch(ring(P, 5.4, 3.6), 5, ['#a86a4c', '#4f7f8c', '#8a6f52'][n % 3], '#8f887b', .2);
    { const q = P(1.6, .6); paint([q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2], 5.1, c => { c.fillStyle = '#d3a24a'; c.beginPath(); c.arc(...q, 1.5, 0, 7); c.fill() }) }
    solidBox(...P(-2.4, 0), 3, 1.6, a, 'wall'); solidBox(...P(2.8, -1.2), 3.4, .4, a, 'wall');
    site(...m, detail => {
      const g = elevation(...m), W = (s, y, t) => { const q = P(s, t); return [q[0], g + y, q[1]] }, B = (s, y, t, w, h, d, c) => { const q = P(s, t); box(q[0], g + y, q[1], w, h, d, c, a) };
      for (const s of [-3.4, -2.2]) for (const t of [-.6, .6]) B(s, -.3, t, .11, 3, .11, k);
      B(-2.8, 1.25, 0, 1.4, .1, 1.4, j);
      for (const t of [-1, 1]) quad(W(-3.6, 2.6, t * .8), W(-2, 2.6, t * .8), W(-2, 3.3, 0), W(-3.6, 3.3, 0), j, t > 0 ? 1.05 : .85);
      quad(W(-2.15, 1.32, -.3), W(-2.15, 1.32, .3), W(.1, .16, .3), W(.1, .16, -.3), 0xc9cfcd, 1.1);
      for (const s of [1.3, 4.3]) { const e = s < 2 ? -.5 : .5; for (const t of [-1.8, -.6]) quad(W(s + e, -.2, t), W(s + e + .09, -.2, t), W(s + .09, 2.3, -1.2), W(s, 2.3, -1.2), k) }
      B(2.8, 2.25, -1.2, 3.1, .09, .09, k);
      if (!detail) return;
      for (const t of [-.3, .3]) quad(W(-2.15, 1.32, t), W(.1, .16, t), W(.1, .36, t), W(-2.15, 1.55, t), j);
      for (const s of [2.1, 3.4]) { for (const e of [-.2, .2]) B(s + e, .5, -1.2, .025, 1.75, .025, 0x5b6260); B(s, .46, -1.2, .46, .05, .2, 0x22282a) }
      for (const [s, c] of [[.9, j], [2.4, k]]) { B(s, 0, 2, .12, .34, .12, 0x5b6260); B(s, .34, 2, .75, .34, .2, c); B(s + .3, .66, 2, .2, .28, .18, c) }
    })
  }
  // Raised or flat bed with grass, a kerb and low planting.
  function bed(P, l, w, a, sort, q) {
    patch(ring(P, l, w), 4, ['#7f9159', '#8b9a62', '#7a8a55'][floor(q * 3)], '#a59d8f', .34);
    if (q < .45) for (const t of [-1, 1]) hedge((s, e) => P(s, t * (w - .5) + e), l - .7, .32, .62);
    const n = l > 5 ? [-.5, .5] : [0];
    n.forEach((s, i) => { const p = P(s * l, i % 2 ? .3 : -.2); if (fits(...p, .7)) tree(...p, i % 2 ? 'orange' : sort, luck(p[0], i)) });
    for (let i = 0; i < l; i++) { const p = P((luck(i, q * 91) * 1.6 - .8) * l, (luck(q * 53, i) * 1.4 - .7) * w), k = luck(p[0], p[1]); if (fits(...p, .5)) site(...p, detail => { if (!detail) return; const y = elevation(...p); k < .3 ? oleander(p[0], p[1], .8 + k, y, detail) : shrub(p[0], y + .02, p[1], .55 + k * .3, .5 + .4 * k, detail) }) }
  }
  function pocket(x, z, c, a) {
    const P = (s, t) => [x + cos(a) * s - sin(a) * t, z + sin(a) * s + cos(a) * t], q = luck(x, z), n = quarter(x, z), hs = [P(-c * .6, 0), P(c * .6, 0), P(0, -c * .6), P(0, c * .6)].map(e => elevation(...e));
    const fall = (max(...hs) - min(...hs)) / (c * 1.2), wood = pick(q * 7 % 1, [0x8a5a35, 0x6f7f55, 0x2f6272, 0x9a6a3a]), sort = ['plane', 'orange', 'plane', 'palm', 'pine'][n];
    if (fall > .17) {
      // Too steep to pave: a planted bank.
      counts.banks++;
      for (let i = 0; i < min(9, c); i++) { const e = P((luck(i, x) - .5) * c * 1.5, (luck(z, i) - .5) * c * 1.5), k = luck(e[0], e[1]); if (!fits(...e, .8, .8)) continue; if (k > .84) tree(...e, 'pine', k); else site(...e, detail => { if (!detail) return; const y = elevation(...e); k < .4 ? oleander(e[0], e[1], 1.1 + k, y, detail) : palmetto(e[0], y, e[1], .9 + .4 * k, detail) }) }
      return
    }
    if (c >= 10 && fall < .09) {
      const L = min(14, c * .82), W = min(11, c * .66);
      counts.squares++; places.push([x, z, c, a]);
      patch(ring(P, L, W), 3, n, PAVING[n][1], .5); patch(ring(P, L - 1.2, W - 1.2), 3.1, '#00000000', PAVING[n][1], .22);
      const play = q < .62;
      if (play) playground((s, t) => P(s - L * .38, t), a, floor(q * 97)); else bed((s, t) => P(s - L * .42, t), L * .4, W * .42, a, sort, q);
      bed((s, t) => P(s + L * .55, t), L * .3, W * .5, a, sort, q * 13 % 1);
      for (const s of [-.9, 0, .9]) for (const t of [-1, 1]) planted(...P(s * (L - 1), t * (W - 1.1)), sort, a);
      for (const s of [-.62, .02]) for (const t of [-1, 1]) bench(...P(s * L, t * (W - 1.4)), a + (t > 0 ? PI : 0), wood);
      for (const t of [-1, 1]) lamp(...P(t * L * .12, t * (W - .7))); bin(...P(L * .18, W - 1)); bin(...P(-L * .8, 1 - W));
      return
    }
    if (c >= 5.4) {
      counts.courts++; if (c > 7) places.push([x, z, c, a]);
      const L = c * .72, W = c * .42; bed(P, L, W, a, sort, q);
      bench(...P(-L * .4, W + .9), a, wood); if (q < .6) bench(...P(L * .4, -W - .9), a + PI, wood); lamp(...P(L * .1, W + 1)); if (q > .5) bin(...P(-L * .4 - 1.5, W + .9));
      return
    }
    counts.corners++;
    if (q < .34 && dryer(x, z, a, q * 3)) return;
    if (q < .72) planted(x, z, sort, a); else { bench(x, z, a, wood); planted(...P(1.9, 0), 'orange', a) }
  }
  {
    // Free ground within reach of a block, widest places first.
    const spots = [], seen = new Set();
    for (const b of homes) if (b.tall && !b.seen) for (let x = floor((b.x - 20) / 3) * 3; x <= b.X + 20; x += 3) for (let z = floor((b.z - 20) / 3) * 3; z <= b.Z + 20; z += 3) { const k = x * 10000 + z; if (!seen.has(k)) { seen.add(k); spots.push(x, z) } }
    const found = [];
    for (let i = 0; i < spots.length; i += 2) {
      const x = spots[i], z = spots[i + 1];
      if (!inNorth(x, z) || made(x, z) || kept(x, z)) continue;
      let c = 18, tall = 99, a = 0, near = 99, by = null;
      for (const w of beside(walls, x, z)) { const d = off(x, z, w[0], w[1], w[2], w[3]); if (d < near) { near = d; by = w } if (d < tall && w[4].tall) tall = d }
      if (by) a = atan2(by[3] - by[1], by[2] - by[0]);
      c = min(c, near - 1.7);
      // Most places fall here: ask the dear questions about the rest only.
      if (c < 2.4 || tall > 16 || hub.keepClear?.(x, z) || homeAt(x, z) || elevation(x, z) < 1) continue;
      c = min(c, roadGap(x, z) - 2.7, wayGap(x, z) + 1);
      if (c < 2.4 || blockedAt(x, z, 1) || inGreen(x, z)) continue;
      found.push([c, x, z, a])
    }
    found.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
    const chosen = new Map();
    for (let [c, x, z, a] of found) {
      let free = true;
      for (const [X, Z, C] of around(chosen, x, z)) if (hypot(X - x, Z - z) < C + min(c, 6) + (c < 5.4 ? 5 : .5)) { free = false; break }
      if (!free) continue;
      // Courts, fences and parks within the circle make the place smaller.
      const clash = R => { for (let i = 0; i < 8; i++) { const X = x + R * cos(i * PI / 4), Z = z + R * sin(i * PI / 4); if (blockedAt(X, Z, .8) || inGreen(X, Z) || kept(X, Z)) return true } return false };
      while (c > 4 && (clash(c * .85) || clash(c * .45))) c *= .72;
      const r = min(c, 14); file(chosen, x - r, z - r, x + r, z + r, [x, z, r]);
      pocket(x, z, c, a)
    }
  }

  lap.push(performance.now() - t0);
  // ------------------------------------------------------------ garden walls
  // The streets of houses had no plots: a wall on the building line, with a
  // gate to each home, a railing or a hedge according to its owner.
  const RENDER = [0xf8f5ec, 0xf8f5ec, 0xf8f5ec, 0xf1dfb6, 0xecc9a6, 0xe9c07c, 0xc27058, 0xf0e7d2];
  const BLOCKS = 0xd6d1c6; // bare concrete blocks, not rendered
  const base = (A, B, h, w, k, light = 1) => {
    // Render on both faces and a coping.
    const d = hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / d * w, nz = (B[0] - A[0]) / d * w, y = elevation(...A), Y = elevation(...B), F = (e, H, s, t = 1) => [e[0] + nx * s * t, H, e[1] + nz * s * t];
    for (const s of [-1, 1]) sheet(F(A, y - .5, s), F(B, Y - .5, s), F(B, Y + h, s), F(A, y + h, s), k === BLOCKS ? ID.concrete : ID.render, d / 3.4, h / 3, k, light * (s > 0 ? .97 : .84));
    return { F, y, Y, d }
  };
  function run(A, B, style, q) {
    const d = hypot(B[0] - A[0], B[1] - A[1]); if (d < .4) return;
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], k = pick(q, RENDER), H = [1.9, 1.05, .75, 1.2, 1.95, 1.9][style];
    counts.walls++;
    solidBox(...m, d, .3, atan2(B[1] - A[1], B[0] - A[0]), 'wall');
    site(...m, detail => {
      if (!detail) {
        // From another block a wall is one sheet.
        const y = elevation(...A), Y = elevation(...B), h = style === 2 || style === 3 ? 1.9 : H;
        quad([A[0], y - .4, A[1]], [B[0], Y - .4, B[1]], [B[0], Y + h, B[1]], [A[0], y + h, A[1]], h > H ? 0x4f6b3c : style === 4 ? 0xb98d6f : k, .9);
        return
      }
      const { F, y, Y } = base(A, B, H, .11, style === 4 ? 0xd2a07c : style === 5 ? BLOCKS : k), cap = style === 0 || style === 4 ? 0xb9694c : 0xe6dcc8;
      quad(F(A, y + H, -1.5), F(B, Y + H, -1.5), F(B, Y + H + .05, 1.5), F(A, y + H + .05, 1.5), cap, 1.05);
      if (detail) for (const s of [-1.5, 1.5]) quad(F(A, y + H - .07, s), F(B, Y + H - .07, s), F(B, Y + H + .03, s), F(A, y + H + .03, s), cap, .9);
      if (style === 1 || style === 2) hub.front(F(A, y + H, 0), F(B, Y + H, 0), F(B, Y + H + .8, 0), F(A, y + H + .8, 0), 64, max(1, Math.round(d / 1.8)), 1, 1);
      if (style === 2 || style === 3) for (const s of [2, 5]) sheet(F(A, y, s), F(B, Y, s), F(B, Y + 1.9, s), F(A, y + 1.9, s), ID.hedge, max(1, d / 1.7), 1, 0xffffff, s < 3 ? .95 : .8);
      if (style === 2 || style === 3) sheet(F(A, y + 1.9, 2), F(B, Y + 1.9, 2), F(B, Y + 1.9, 5), F(A, y + 1.9, 5), ID.hedge, max(1, d / 1.7), .3, 0xffffff, 1.1);
      // Bougainvillea over some of the plain walls.
      if (detail && !low && (style === 0 || style === 4) && q * 17 % 1 < .4 && d > 3) { const e = F([A[0] + (B[0] - A[0]) * .4, A[1] + (B[1] - A[1]) * .4], 0, 4); oleander(e[0], e[2], 1.5, elevation(e[0], e[2]) + .5, detail) }
    })
  }
  function gate(A, B, wide, q) {
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], a = atan2(B[1] - A[1], B[0] - A[0]), d = hypot(B[0] - A[0], B[1] - A[1]), k = pick(q * 5 % 1, [0x2f6272, 0x5f3d29, 0x4e7059, 0x2a3133, 0xdad8cf, 0x7d3b2c]), shut = wide || q < .7;
    if (shut) solidBox(...m, d, .16, a, 'wall');
    site(...m, detail => {
      if (detail) for (const e of [A, B]) { const y = elevation(...e); box(e[0], y - .4, e[1], .34, 2.4, .34, pick(q, RENDER), a); if (detail) box(e[0], y + 2, e[1], .46, .1, .46, 0xb9694c, a) }
      const y = elevation(...m), P = (s, h, r = 0) => [m[0] + cos(a) * s - sin(a) * r, y + h, m[1] + sin(a) * s + cos(a) * r];
      if (!shut) return;
      const w = d / 2 - .17; quad(P(-w, .08), P(w, .08), P(w, 1.8), P(-w, 1.8), k);
      if (detail) for (const r of [-.03, .03]) for (let s = -w + .18; s < w; s += .3) quad(P(s, .1, r), P(s + .05, .1, r), P(s + .05, 1.78, r), P(s, 1.78, r), k, .7)
    })
  }
  {
    const colinas = (x, z) => x > -3200 && x < -1450 && z > -2650 && z < -1700;
    const laid = new Map(), claimed = (x, z) => { for (const [X, Z] of around(laid, x, z)) if (hypot(X - x, Z - z) < 1.4) return true; return false };
    for (const s of segments) {
      if (s.d < 5 || s.w < 3.5 || s.w > 10.5 || s.route.structure || s.route.highwayRef || s.route.ring || !mine(s.x, s.z)) continue;
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, o = roadWidth(s) / 2 + 3.3;
      for (const side of [-1, 1]) {
        const nx = -v * side, nz = u * side, n = max(2, Math.round(s.d / 1.5));
        let line = [];
        const flush = () => {
          // In Las Colinas even a plot between two lamp posts has its wall.
          const least = line.length && colinas(...line[0]) ? 2 : 5;
          for (let i = 0; line.length > least && i < line.length - (least > 2 ? 2 : 1);) {
            const A = line[i], r = luck(floor(A[0] / 9), floor(A[1] / 9) + side), left = line.length - 1 - i, take = left < 11 ? left : 6 + floor(r * 4), q = luck(A[1], A[0]);
            const style = quarter(...A) === 1 ? pick(r, [0, 1, 1, 4, 5]) : pick(r, [0, 0, 0, 1, 2, 5, 3, 1, 4, 0]), E = line[i + take];
            // The pavement goes on to the foot of the wall.
            { const f = e => [e[0] - nx * 1.2, e[1] - nz * 1.2], [a, b] = [f(A), f(E)], n = quarter(...A); paint([min(a[0], b[0]) - 2, min(a[1], b[1]) - 2, max(a[0], b[0]) + 2, max(a[1], b[1]) + 2], 1.3, c => { c.strokeStyle = PAVING[n][0]; c.lineCap = 'butt'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke() }) }
            // Gate for the car on some plots, for people on the rest.
            const g = q < .5 && take > 4 ? 2 : 1, at = 1 + floor(q * 37 % 1 * max(1, take - g - 1)), G = line[min(i + take, i + at)], K = line[min(i + take, i + at + g)];
            run(A, G, style, r); if (K !== G) gate(G, K, g > 1, q); run(K, E, style, r);
            for (let j = i; j <= i + take; j++) file(laid, ...line[j], ...line[j], line[j]);
            i += take
          }
          line = []
        };
        for (let i = 0; i <= n; i++) {
          const t = s.d * i / n, x = s.x + u * t + nx * o, z = s.z + v * t + nz * o;
          let ok = mine(x, z) && elevation(x, z) > 1;
          if (ok) { let home = null; for (const k of [2, 4, 6.5, 9.5, 13, 16.5]) if (home = homeAt(x + nx * k, z + nz * k)) break; ok = !!home && home.home }
          // Not against a front that stands on the building line.
          if (ok) for (const w of beside(walls, x, z)) if (off(x, z, w[0], w[1], w[2], w[3]) < 1.3) { ok = false; break }
          ok &&= !claimed(x, z) && !blockedAt(x, z, .45) && wayGap(x, z) > 2 && roadGap(x, z) > 1.7 && !inGreen(x, z);
          if (ok) line.push([x, z]); else flush()
        }
        flush()
      }
    }
  }
  lap.push(performance.now() - t0);
  // Fruit trees and palms in the plots behind them.
  for (const b of homes) {
    if (!b.home) continue;
    const x = (b.x + b.X) / 2, z = (b.z + b.Z) / 2, q = luck(x, z); if (q > (lite ? .12 : .24) || !mine(x, z)) continue;
    const a = q * 97, r = hypot(b.X - b.x, b.Z - b.z) / 2 + 2.6, X = x + cos(a) * r, Z = z + sin(a) * r; if (!fits(X, Z, 1.5, 2.6) || homeAt(X, Z) || inGreen(X, Z)) continue;
    tree(X, Z, q < .07 ? 'palm' : q < .11 ? 'pine' : q < .2 ? 'orange' : 'plane', q * 3)
  }

  lap.push(performance.now() - t0);
  // ------------------------------------------------------------------- banks
  // Dwarf palm, oleander and agave on the open slopes beside the streets.
  for (let x = -3190, i = 0; x < 0; x += lite ? 19 : 12) for (let z = -4100; z < -950; z += lite ? 19 : 12, i++) {
    const q = luck(x, z), X = x + q * 9, Z = z + luck(z, x) * 9; if (q > .62 || !mine(X, Z)) continue;
    const land = landAt(X, Z); if (land.hard > .3 || land.garden > .4) continue;
    const gap = roadGap(X, Z); if (gap < 3 || gap > 48 || !fits(X, Z, 1.2, 2.4) || inGreen(X, Z)) continue;
    const fall = hypot(elevation(X + 5, Z) - elevation(X - 5, Z), elevation(X, Z + 5) - elevation(X, Z - 5)) / 10; if (fall < .1 && q > .2) continue;
    let near = 99; for (const w of beside(walls, X, Z)) near = min(near, off(X, Z, w[0], w[1], w[2], w[3])); if (near < 7) continue;
    site(X, Z, detail => { if (!detail) return; for (let k = 0; k < (low ? 1 : 2); k++) { const e = [X + 1.7 * cos(q * 40 + k * 2.2) * k, Z + 1.7 * sin(q * 40 + k * 2.2) * k], y = elevation(...e), t = q * 31 % 1; t < .45 ? palmetto(e[0], y, e[1], 1 + .5 * luck(k, X), detail) : t < .8 ? shrub(e[0], y, e[1], .9 + .4 * luck(k, Z), .9, detail) : t < .92 || k ? oleander(e[0], e[1], 1 + .4 * q, y, detail) : agave(e[0], y, e[1], 1.1, detail) } })
  }

  lap.push(performance.now() - t0);
  // ------------------------------------------------------------------ fronts
  const NAMES = ['ULTRAMARINOS PEPI', 'PANADERÍA LA ESPIGA', 'PELUQUERÍA ROCÍO', 'BAR LOS PRIMOS', 'FRUTERÍA EL HUERTO', 'FERRETERÍA TORNILLO', 'CARNICERÍA CURRO', 'CAFETERÍA AMANECER', 'MERCERÍA HILOS', 'BAZAR LUNA', 'PESCADERÍA LA BARQUILLA', 'CHURRERÍA MANOLI',
    'PAPELERÍA EL TINTERO', 'AUTOESCUELA GLORIETA', 'DROGUERÍA ANTONIA', 'BAR LA PEÑA', 'ZAPATERO · LLAVES', 'FLORES AZAHAR', 'CLÍNICA DENTAL NÁCAR', 'POLLOS EL CORRAL', 'BICIS LA CUESTA', 'KIOSCO SOLETE', 'ELECTRICIDAD CHISPA', 'ACADEMIA PIZARRA', 'LAVANDERÍA ESPUMA', 'ESTANCO · PRENSA', 'COSTURAS LOLI', 'TALLER HNOS. RUBIO'];
  const LOOK = [['#174a58', '#f4eedd'], ['#f1ead8', '#7a2f22'], ['#2f5f3a', '#f6f1e2'], ['#8c3b2b', '#f8e9c4'], ['#e3b23d', '#2a2523'], ['#f4f2ea', '#1f4f7a'], ['#3a3f42', '#e8c66a']];
  const points = [], uvs = [];
  // The plan of a wall as scene/barrios.js divides it into bays.
  const mix = (a, b = 0, c = 0) => {
    let h = Math.imul(floor(a * 10) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(floor(b * 10) + 0x632be5ab, 0x85ebca77) ^ Math.imul(c + 11, 0xc2b2ae3d);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296
  };
  const COMMON = { bloque: 1, ladrillo: 1, panel: 1, reciente: 1, adosado: 1, obra: 1, pesca: 1, chalet: 1 };
  const plainly = p => inNorth(p[0], p[1]) && !models.has(p) && !hub.principe?.inZone?.(p[0], p[1]) && !(p[0] > -1140 && p[0] < -930 && p[1] > -1015);
  // The ground floor is set out from the first corner of the plan. On a slope
  // that corner may lie below the street and the front door with it, so the
  // whole house is raised to its own pavement.
  const raised = new Map();
  function raise(p, plan) {
    if (raised.has(p)) return raised.get(p);
    let k = 0;
    if (COMMON[plan.family]) for (const e of plan.edges) if (e === plan.main || e.kind === 'front' && e.d > 4) { const s = (elevation(e.x, e.z) + elevation(e.X, e.Z)) / 2 - plan.level; if (s > .4) k = max(k, min(2.4, s)) }
    raised.set(p, k);
    if (k) { plan.level += k; for (const e of plan.edges) if (e.from > -1e9) { e.from -= k; if (e.kind === 'hidden') e.kind = 'party' } }
    return k
  }
  for (const { h, p, tall, X, Z } of homes) {
    if (!tall || !plainly(p) || X > -935 && Z < -2480) continue;
    const plan = planOf(h, p, 0); if (!COMMON[plan.family]) continue;
    const k = raise(p, plan), { own, family, floors, n } = plan; if (own * 13 % 1 >= .5 || family === 'chalet' || family === 'adosado') continue;
    for (const e of plan.edges) {
      if (e.kind !== 'front' || e.d < 2.4) continue;
      const cols = max(1, Math.round(e.d / barrios.STYLE[family].bay)), w = e.d / cols, y = plan.level + min(h - .18, family === 'reciente' ? 3.6 : 3.25);
      for (let i = 0; i < cols; i++) {
        if (e === plan.main && i % 6 === min(cols - 1, 2) || mix(p[0] + i, p[1] + e.i, 2) >= .6) continue;
        const q = mix(e.mx + i * 3, e.mz, 5), row = floor(q * NAMES.length), a = i * w + .12, b = (i + 1) * w - .12, r = .13, at = (t, Y) => [e.x + e.u * t + e.nx * r, Y, e.z + e.v * t + e.nz * r], A = at(n > 0 ? b : a, 0), B = at(n > 0 ? a : b, 0);
        if (elevation(e.mx, e.mz) > y - 2.2) continue;
        // Read left to right by whoever looks at the wall.
        const flip = (B[0] - A[0]) * -e.nz + (B[2] - A[2]) * e.nx > 0, L = flip ? B : A, R = flip ? A : B, V = 1 - (row + 1) / NAMES.length, W = 1 - row / NAMES.length;
        points.push(L[0], y - .6, L[2], R[0], y - .6, R[2], R[0], y - .06, R[2], L[0], y - .6, L[2], R[0], y - .06, R[2], L[0], y - .06, L[2]);
        uvs.push(0, V, 1, V, 1, W, 0, V, 1, W, 0, W);
        counts.signs++;
        // Tables outside the bars, where the pavement is wide.
        if (/BAR|CAFETER|CHURRER/.test(NAMES[row]) && e.gap > 6.5) {
          const t = (i + .5) * w, X = e.x + e.u * t + e.nx * 3, Z = e.z + e.v * t + e.nz * 3;
          if ([-2, 0, 2].every(k => fits(X + e.u * k, Z + e.v * k, 1.4))) { tables(X, Z, atan2(e.v, e.u), [0xa8452f, 0x2f6b4a, 0xe9e2cc, 0x1f5a68][row % 4]); counts.terraces++ }
        }
      }
    }
  }
  if (points.length) raiseSheet(points, uvs, panel(canvasSheet(512, NAMES.length * 72, c => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    NAMES.forEach((t, i) => {
      const [back, ink] = LOOK[i % LOOK.length], y = i * 72; c.fillStyle = back; c.fillRect(0, y, 512, 72); c.strokeStyle = ink; c.lineWidth = 2; if (i % 3 === 1) c.strokeRect(7, y + 7, 498, 58);
      c.fillStyle = ink; c.font = `${i % 2 ? 'italic 700' : '800'} 40px ${['Verdana', 'Georgia', 'Arial'][i % 3]}, sans-serif`; c.save(); c.translate(256, y + 38); c.scale(min(1.25, 470 / c.measureText(t).width), 1); c.fillText(t, 0, 0); c.restore();
      for (let k = 0; k < 14; k++) { c.fillStyle = '#3a2d2012'; c.fillRect(luck(i, k) * 512, y, 2 + luck(k, i) * 5, 72) }
    })
  })));

  // Awnings of one colour to a block, wash on the balconies and condensers.
  const AWNING = [0x2f6b4a, 0x1f5a68, 0xa8452f, 0xc98b2f, 0x3f5f8a, 0xe2d6b8];
  function dress(p, plan, h) {
    const { family, floors, own, n, main } = plan;
    if (floors < 3 || !/bloque|ladrillo|reciente|panel/.test(family)) return;
    const k = pick(own * 43 % 1, AWNING), out = family === 'reciente' ? 1.35 : 1.05;
    for (const e of plan.edges) {
      if (e.kind !== 'front' || e.d < 2.1) continue;
      const cols = max(1, Math.round(e.d / barrios.STYLE[family].bay)), w = e.d / cols, ground = min(h - .18, family === 'reciente' ? 3.6 : 3.25), rows = floors - 1, step = (h - .15 - ground) / rows, light = .8 + .24 * (e.v - e.u * .65) * n;
      const pt = (t, y, r = 0) => [e.x + e.u * t + e.v * n * r, y, e.z + e.v * t - e.u * n * r], rhythm = 2 + floor(own * 53 % 3), shift = floor(own * 11 % 2);
      for (let c = 0; c < cols; c++) {
        const terrace = cols > 1 && (c + shift) % rhythm === rhythm - 1;
        for (let j = 0; j < rows; j++) {
          const q = mix(e.mx + c * 3, e.mz + j * 5, 41), t = (c + .5) * w, y = ground + j * step, W = w * .42;
          if (terrace && q < .34) {
            const Y = y + step * .94, D = q < .2 ? .85 : .5, z = Y - D * .95;
            quad(pt(t - W, Y, .04), pt(t + W, Y, .04), pt(t + W, z, out + .15), pt(t - W, z, out + .15), k, light * 1.08);
            quad(pt(t - W, z, out + .15), pt(t + W, z, out + .15), pt(t + W, z - .2, out + .15), pt(t - W, z - .2, out + .15), k, light * .85)
          } else if (terrace && q < .5) sheet(pt(t - W * .8, y + .36, out + .07), pt(t + W * .8, y + .36, out + .07), pt(t + W * .8, y + 1.14, out + .07), pt(t - W * .8, y + 1.14, out + .07), ID.cloth, 1, 1, 0xffffff, light);
          else if (!terrace && q > .86) {
            const a = t + w * .3 - .4, b = a + .8, Y = y + .3, s = .34;
            quad(pt(a, Y, s), pt(b, Y, s), pt(b, Y + .56, s), pt(a, Y + .56, s), 0xdad9d1, light); quad(pt(a, Y + .56, 0), pt(b, Y + .56, 0), pt(b, Y + .56, s), pt(a, Y + .56, s), 0xe9e8e0, light);
            for (const d of [a, b]) quad(pt(d, Y, 0), pt(d, Y, s), pt(d, Y + .56, s), pt(d, Y + .56, 0), 0xb9b8b0, light)
          }
        }
      }
    }
  }
  const plain = hub.building;
  hub.building = (h, p, detail, style) => {
    if (style === 3 || !plainly(p)) return plain(h, p, detail, style);
    const plan = planOf(h, p, style), k = raise(p, plan), start = pos.length, first = hub.fronts.length;
    plain(h, p, detail, style);
    if (detail && !low && barrios.plans.get(p) === plan) dress(p, plan, h);
    if (!k) return;
    for (let i = start + 1; i < pos.length; i += 3) pos[i] += k;
    for (let i = first + 1; i < hub.fronts.length; i += 3) hub.fronts[i] += k
  };
  counts.ms = performance.now() - t0; counts.lap = lap;
  return { counts, raised, made, places }
})();

export { barriadasnorte };
