import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { floorAt, floorObstacle, insideRing, rampObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, cylinder, quad, scene, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { lightMaterial } from '../scene/daylight.js';
import { centro } from './centrohistorico.js';
register({ get centrovivo() { return centrovivo } });

// Street life in the old town: bunting over Calle Ancha, laundry and flower
// pots, stalls and terraces in Plaza Alta, a small stage, a bandstand in the
// park, a scaffold up to a rooftop and pigeons that take off when approached.
// Everything here is invented and placed by eye on the mapped streets; only
// the footprints and the street lines come from the city data.
const centrovivo = (() => {
  const G = elevation;
  const { homes, prepare, hash, walkways, covered, onRoad, free, claim, terrace, PW, PA_A } = centro;
  const FLAGS = [0xc9542f, 0xe0b04a, 0xf4efe2, 0x2c6470, 0x7fa7a4];
  const CLOTH = [0xf4f1ea, 0x5f8fae, 0xd9a13b, 0xb7533c, 0x8fae8b, 0xe7d3c0, 0x3f5f7a];
  // Drawn in absolute world coordinates.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const groundOf = (e, t, r = 0) => {
    const p = e.pt(t, 0, r);
    return G(p[0], p[2])
  };

  // ---------------------------------------------- bunting over Calle Ancha --
  function wallAt(x, z, dx, dz) {
    for (let t = 1; t < 7.5; t += .2) if (covered(x + dx * t, z + dz * t)) return t;
    return null
  }
  const garlands = [];
  for (const line of walkways) for (let i = 1; i < line.length; i++) {
    const [x0, z0] = line[i - 1], [x1, z1] = line[i], d = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / d, uz = (z1 - z0) / d;
    for (let t = 3; t < d; t += 4) {
      const x = x0 + ux * t, z = z0 + uz * t;
      if (x < -800 || x > -725 || z > -105 || z < -275 || garlands.some(g => hypot(g.x - x, g.z - z) < 12)) continue;
      const a = wallAt(x, z, -uz, ux), b = wallAt(x, z, uz, -ux);
      if (!a || !b || a + b < 4) continue;
      garlands.push({ x, z, A: [x - uz * a, z + ux * a], B: [x + uz * b, z - ux * b] })
    }
  }
  garlands.forEach(({ x, z, A, B }, n) => site(x, z, detail => {
    if (!detail) return;
    const L = hypot(B[0] - A[0], B[1] - A[1]), y0 = G(...A) + 5.5, y1 = G(...B) + 5.5, count = max(6, Math.round(L / .55));
    const P = t => [A[0] + (B[0] - A[0]) * t, y0 + (y1 - y0) * t - .9 * 4 * t * (1 - t), A[1] + (B[1] - A[1]) * t];
    for (let i = 0; i < count; i++) {
      const p = P(i / count), q = P((i + 1) / count), m = P((i + .5) / count);
      quad(p, q, [q[0], q[1] - .025, q[2]], [p[0], p[1] - .025, p[2]], 0x3a3f40);
      const sway = .07 * sin(i * 2.1 + n);
      tri([p[0], p[1] - .02, p[2]], [q[0], q[1] - .02, q[2]], [m[0] + sway, m[1] - .42, m[2] + sway], FLAGS[(i + n) % FLAGS.length], 1.05)
    }
  }));

  // ------------------------------------------- laundry and pots on the walls --
  const stats = { garlands: garlands.length, laundry: 0, pots: 0 };
  const scaffolds = [];
  for (const rec of homes) {
    if (rec.skip) continue;
    prepare(rec);
    const top = rec.level + rec.h, gf = rec.level + (rec.floors === 1 ? rec.h - .35 : min(rec.h - .2, rec.old ? 3.9 : 3.6));
    const st = rec.floors > 1 ? (top - .4 - gf) / (rec.floors - 1) : 0;
    for (const e of rec.edges) {
      if (!e.front || e.d < 3.2) continue;
      const bw = e.d / e.bays, a = atan2(e.v, e.u);
      // A line on two brackets, clear of the balcony rails.
      if (rec.floors >= 3 && !e.shopping) for (let j = 1; j < rec.floors; j++) for (let k = 0; k < e.bays; k++) {
        const r = hash(rec.cx + k * 5.3, rec.cz + j * 2.9, e.i + 40);
        if (r > .07 || bw < 2.2) continue;
        stats.laundry++;
        const m = (k + .5) * bw, y = gf + (j - 1) * st + .98, w = min(1.9, bw - .4);
        site(e.mid[0], e.mid[2], detail => {
          if (!detail) return;
          for (const s of [-1, 1]) {
            const p = e.pt(m + s * w / 2, y, 0), q = e.pt(m + s * w / 2, y, .86);
            quad(p, q, [q[0], y - .04, q[2]], [p[0], y - .04, p[2]], 0x6b7072)
          }
          for (const off of [.7, .84]) {
            quad(e.pt(m - w / 2, y, off), e.pt(m + w / 2, y, off), e.pt(m + w / 2, y - .015, off), e.pt(m - w / 2, y - .015, off), 0xd8d8d2);
            let s = m - w / 2 + .1, n = off > .8 ? 0 : 3;
            while (s < m + w / 2 - .25) {
              const v = hash(s * 7.7 + n, r * 91, n), cw = .24 + .34 * v, ch = .38 + .5 * hash(s, r * 17, n + 3), c = CLOTH[floor(v * 6.99)];
              const E = min(m + w / 2 - .06, s + cw);
              quad(e.pt(s, y - ch, off + .05), e.pt(E, y - ch * .96, off + .05), e.pt(E, y, off), e.pt(s, y, off), c, e.light);
              s = E + .07;
              n++
            }
          }
        })
      }
      // Blue flower pots on blank ground-floor bays of the old houses.
      if (rec.old && !e.shopping) for (let k = 0; k < e.bays; k++) {
        const r0 = hash(rec.cx + k, rec.cz + e.i, 11);
        if (r0 < .7 || bw < 1.7 || e === rec.entrance && k === floor(e.bays / 2) && rec.floors > 1 || e.shops.some(q => q.k === k)) continue;
        const g = max(groundOf(e, k * bw), groundOf(e, (k + 1) * bw));
        if (gf - g < 2.9) continue;
        stats.pots++;
        site(e.mid[0], e.mid[2], detail => {
          if (!detail) return;
          for (let row = 0; row < 2; row++) for (let c = 0; c < 3; c++) {
            const p = e.pt((k + .5) * bw + (c - 1) * .52 + (row ? .2 : 0), 0, .13), y = g + 1.35 + row * .62, v = hash(p[0], p[2], row + 60);
            cylinder(p[0], p[2], y, .1, .17, v < .7 ? 0x2a5f9e : 0xb0583a, 6);
            blob(p[0], y + .24, p[2], .17, .12, .15, 0x4b7f3a, 5);
            if (v < .75) blob(p[0] + .05 * cos(a), y + .32, p[2] + .05 * sin(a), .09, .06, .09, [0xc8283a, 0xe86a8a, 0xf0e8ee][floor(v * 4) % 3], 4)
          }
        })
      }
      // Candidate walls for the scaffold: a flat roof of two or three storeys.
      if (!rec.tiled && !rec.terraces && rec.floors >= 2 && rec.h > 5.5 && rec.h < 11 && e.d > 9.2) {
        const five = [0, 1, 2, 3, 4].map(i => e.pt(e.d / 2 - 4.4 + i * 2.2, 0, 1.4));
        if (top - groundOf(e, e.d / 2 - 3.8, 1) > 6 && five.every(p => !covered(p[0], p[2]) && !onRoad(p[0], p[2], 1) && free(p[0], p[2], .9)))
          scaffolds.push({ rec, e, top, far: hypot(e.mid[0] + 745, e.mid[2] + 170) })
      }
    }
  }

  // ------------------------------------------------- scaffold to a rooftop --
  // Stacked flights in one lane, each running back over the one below.
  const works = scaffolds.sort((a, b) => a.far - b.far)[0];
  if (works) {
    const { rec, e, top } = works, m = e.d / 2, L = 7.6, r0 = .78, r1 = 1.9;
    const g = groundOf(e, m - L / 2, 1), low0 = min(g, groundOf(e, m + L / 2, 1));
    const flights = max(2, Math.round((top - g) / 2.5)), rise = (top + .05 - g) / flights;
    const at = (s, r) => { const p = e.pt(m + s, 0, r); return [p[0], p[2]] };
    for (let i = 0; i < flights; i++) {
      const s = i % 2 ? 1 : -1, p = at(s * L / 2 * .8, 1.3), q = at(-s * L / 2 * .8, 1.3);
      rampObstacle([...at(-L / 2, .02), ...at(L / 2, .02), ...at(L / 2, r1), ...at(-L / 2, r1)],
        { x0: p[0], z0: p[1], x1: q[0], z1: q[1], y0: g + i * rise, y1: g + (i + 1) * rise });
      claim(...at(-s * L / 4, 1), 2.4)
    }
    for (const s of [-L / 2 - .12, L / 2 + .12]) solidCircle(...at(s, r1), .07);
    site(...at(0, 1), detail => {
      const steel = 0x8d9496, plank = 0xa97b4a, a = atan2(e.v, e.u);
      const bar = (s, r, y, W, H, D, c) => { const [x, z] = at(s, r); box(x, y, z, W, H, D, c, a) };
      for (const s of [-L / 2 - .1, -L / 6, L / 6, L / 2 + .1]) for (const r of [r0, r1]) bar(s, r, low0 - .4, .07, top - low0 + 1.6, .07, steel);
      for (let i = 0; i < flights; i++) {
        const y = g + i * rise, s = i % 2 ? 1 : -1, n = detail ? low ? 10 : 20 : 1;
        const Y = t => y + rise * max(0, min(1, (t - .1) / .8)), S = t => s * L / 2 * (1 - 2 * t);
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, P = (t, r, o) => { const [x, z] = at(S(t), r); return [x, Y(t) + o, z] };
          quad(P(t0, r0, -.02), P(t1, r0, -.02), P(t1, r1, -.02), P(t0, r1, -.02), plank, k % 2 ? 1.05 : .92);
          quad(P(t0, r1, -.14), P(t1, r1, -.14), P(t1, r1, -.02), P(t0, r1, -.02), 0x7d5830, .9);
          if (detail) for (const h of [.5, .98]) quad(P(t0, r1 + .03, h), P(t1, r1 + .03, h), P(t1, r1 + .03, h + .05), P(t0, r1 + .03, h + .05), 0xd9a13b, 1)
        }
      }
      // Landing across to the roof edge.
      bar((flights % 2 ? 1 : -1) * L * .4, r0 / 2 - .1, top - .01, 1.5, .06, r0 + .3, plank);
      if (!detail) return;
      // A strip of green netting over the top flight, and the works notice.
      for (const s of [-L / 2 - .1, L / 6 + .02]) {
        const p = at(s, r1 + .05), q = at(s + L / 3, r1 + .05), y = top - 2.2;
        quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 3.1, q[1]], [p[0], y + 3.1, p[1]], 0x4f7d62, e.light)
      }
      bar(-L / 2 + .9, r1 + .06, g + 1.25, 1.3, .8, .04, 0xe0b04a);
      bar(-L / 2 + .9, r1 + .09, g + 1.38, 1.05, .1, .03, 0x2f3436);
      bar(-L / 2 + .9, r1 + .09, g + 1.62, .8, .1, .03, 0x2f3436);
      // The roof has been taken over as a lookout: deck chairs, a rug and pots.
      const R = (s, r, h, W, H, D, c) => { const [x, z] = at(s, r); if (insideRing(x, z, rec.p)) box(x, top + h, z, W, H, D, c, a) };
      R(-1.2, -3, .02, 3, .03, 2.1, 0xb7533c);
      R(-1.2, -3, .05, 2.5, .02, 1.6, 0xe7d3c0);
      for (const s of [-1.9, -.5]) {
        R(s, -3.1, .3, .62, .06, 1, 0x2c6470);
        R(s, -3.65, .34, .62, .75, .07, 0x2c6470);
        for (const o of [-.27, .27]) R(s + o, -3.1, 0, .05, .32, 1, 0x8a5f38)
      }
      R(-1.2, -2.9, 0, .5, .42, .5, 0x8a5f38);
      for (const s of [1.2, 2, 2.8]) {
        const [x, z] = at(s, -1.4);
        if (!insideRing(x, z, rec.p)) continue;
        cylinder(x, z, top, .2, .36, 0xb0583a, 8);
        blob(x, top + .62, z, .32, .3, .32, 0x4b7f3a, 6)
      }
    })
  }

  // --------------------------------------------------- stalls in Plaza Alta --
  function stall(u, v, turn, kind, cloth) {
    const [x, z] = PW(u, v), a = PA_A + turn;
    claim(x, z, 2);
    add(x, z, detail => localFrame(x, z, a, () => {
      box(0, .02, 0, 2.7, .86, 1.1, 0x8a5f38);
      for (const s of [-1.3, 1.3]) for (const r of [-.75, .85]) box(s, .02, r, .07, r > 0 ? 2.25 : 2.65, .07, 0xf1ead8);
      for (let i = 0; i < 6; i++) {
        const s0 = -1.5 + i * .5, s1 = s0 + .5, c = i % 2 ? 0xf6f0e0 : cloth;
        quad([s0, 2.2, 1.1], [s1, 2.2, 1.1], [s1, 2.72, -.95], [s0, 2.72, -.95], c, 1.05);
        quad([s0, 1.95, 1.1], [s1, 1.95, 1.1], [s1, 2.2, 1.1], [s0, 2.2, 1.1], c, .92)
      }
      if (!detail) return;
      const n = low ? 5 : 9;
      if (kind === 'flowers') {
        for (let i = 0; i < n; i++) for (const r of [0, 1]) {
          const s = -1.15 + 2.3 * i / (n - 1), c = [0xe04a7a, 0xf2c230, 0xffffff, 0xe8632f, 0x9a6fc0][(i * 2 + r) % 5];
          cylinder(s, r ? .85 : .1, r ? .02 : .88, .11, .26, r ? 0x54706a : 0x9fb0ac, 6);
          blob(s, r ? .48 : 1.36, r ? .85 : .1, .17, .17, .17, c, 5);
          blob(s, r ? .32 : 1.2, r ? .85 : .1, .16, .1, .16, 0x3f7238, 5)
        }
      } else if (kind === 'books') {
        for (let i = 0; i < 22; i++) box(-1.2 + i * .11, .88, -.15, .09, .24 + .08 * hash(i, u), .2, CLOTH[floor(hash(i, v) * 7)]);
        for (let i = 0; i < 8; i++) box(-1.1 + i * .31, .88, .3, .22, .05 + .1 * hash(i, 3), .3, CLOTH[floor(hash(i, 9) * 7)], .1)
      } else {
        // Glazed pottery in the colours of the square's tiles.
        for (let i = 0; i < n; i++) {
          const s = -1.15 + 2.3 * i / (n - 1), c = [0x2a5b94, 0xe0b552, 0xf4efe4, 0x2f7f4f][i % 4], R = .1 + .05 * hash(i, u);
          cylinder(s, .1, .88, R * .6, .05, c, 7);
          blob(s, 1.03, .1, R, .14, R, c, 7);
          cylinder(s, .1, 1.13, R * .5, .09, 0xf4efe4, 7)
        }
        for (const s of [-1, 1]) blob(s * 1.7, .36, .5, .28, .36, .28, 0xb0583a, 8)
      }
      // Stallholder behind the table.
      box(.35, .02, -.72, .4, 1.4, .24, [0x2c6470, 0xb7533c, 0xd9a13b][floor(hash(u, v) * 3)]);
      blob(.35, 1.6, -.72, .12, .15, .13, 0xb97f58, 6);
      blob(.35, 1.67, -.74, .13, .12, .14, 0x3a2a20, 6)
    }));
    solidBox(x, z, 2.8, 1.3, a)
  }
  stall(14.6, -23.6, 0, 'flowers', 0xb7533c);
  stall(-15.5, -23.6, 0, 'books', 0x2c6470);
  stall(-15.5, 22.4, PI, 'pottery', 0x2a5b94);
  for (const [u, v, a, s] of [[13.6, 22, 0, 3], [-20.6, 0, PI / 2, 5]]) {
    const [x, z] = PW(u, v);
    claim(x, z, 2.6);
    terrace(x, z, PA_A + a, 3, s)
  }

  // A low stage facing the fountain, clear of the lane before the church, with its stand, amplifiers and lights.
  {
    const [x, z] = PW(-23.6, -16.6), a = PA_A - PI / 2, y = G(x, z) + .5;
    const at = (u, w) => [x + u * cos(a) - w * sin(a), z + u * sin(a) + w * cos(a)];
    claim(x, z, 3.4);
    site(x, z, detail => {
      const put = (u, w, h, W, H, D, c) => { const [X, Z] = at(u, w); box(X, y + h, Z, W, H, D, c, a) };
      put(0, 0, -.9, 5.6, .82, 3.4, 0x2c4a52);
      put(0, 0, -.08, 5.7, .08, 3.5, 0x9a6d42);
      for (let i = 0; i < 3; i++) put(3 + i * .3, 0, -.9, .3, .9 - (i + 1) * .13, 1.4, 0x7d5830);
      if (!detail) return;
      for (const s of [-2.3, 2.3]) {
        put(s, .9, 0, .55, .95, .5, 0x25292b);
        put(s, 1.16, .1, .42, .75, .03, 0x4a5052);
        put(s, -1.5, 0, .07, 3.1, .07, 0x6b7072)
      }
      put(0, -1.5, 3.05, 4.7, .07, .07, 0x6b7072);
      for (let i = 0; i < 9; i++) {
        const [X, Z] = at(-2.1 + i * .525, -1.5);
        blob(X, y + 2.92, Z, .09, .1, .09, [0xffdf9a, 0xf2a65a, 0xf6f0e0][i % 3], 5)
      }
      put(0, .75, 0, .32, .03, .32, 0x25292b);
      put(0, .75, 0, .035, 1.45, .035, 0x25292b);
      put(-.9, -.2, 0, .42, .46, .42, 0x8a5f38);
      put(.9, -.3, 0, .5, .5, .34, 0x8a5f38);
      const [gx, gz] = at(-.9, .35);
      blob(gx, y + .34, gz, .2, .26, .09, 0xc07a35, 8);
      put(-.9, .35, .55, .07, .68, .05, 0x4a2f1c)
    });
    const ring = (u0, u1, w0, w1) => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].flatMap(p => at(...p));
    floorObstacle(ring(-2.85, 2.85, -1.75, 1.75), y);
    const p = at(3.9, 0), q = at(2.9, 0);
    rampObstacle(ring(2.8, 3.95, -.75, .75), { x0: p[0], z0: p[1], x1: q[0], z1: q[1], y0: G(...p), y1: y });
    for (const s of [-2.3, 2.3]) solidBox(...at(s, .9), .6, .55, a)
  }

  // ------------------------------------------------- bandstand in the park --
  // On the round plaza at the north-east of the park (cristina.js, PB).
  {
    const x = -797.4, z = -551.2, R = 3.3, a0 = .12, step = PI / 4;
    let y = -Infinity;
    for (let i = 0; i < 8; i++) y = max(y, G(x + R * cos(i * step), z + R * sin(i * step)));
    y += .75;
    const at = (r, h, i) => [x + r * cos(a0 + i * step), y + h, z + r * sin(a0 + i * step)];
    site(x, z, detail => {
      const iron = 0x25564f, cream = 0xf1ead8, brass = 0xc79a3c;
      for (let i = 0; i < 8; i++) {
        const f = .85 + .2 * cos(i * step - .8);
        quad(at(R, -1.6, i), at(R, -1.6, i + 1), at(R, -.1, i + 1), at(R, -.1, i), i % 2 ? 0xb7533c : 0xc4694c, f);
        quad(at(R + .12, -.1, i), at(R + .12, -.1, i + 1), at(R + .12, .02, i + 1), at(R + .12, .02, i), cream, f);
        tri([x, y + .02, z], at(R + .12, .02, i), at(R + .12, .02, i + 1), 0xd8c3a0, i % 2 ? 1.05 : .97);
        const p = at(R - .15, 0, i);
        cylinder(p[0], p[2], y, .07, 2.9, iron, 6);
        cylinder(p[0], p[2], y + 2.6, .14, .14, brass, 6);
        // Two-tier roof with a scalloped valance.
        quad(at(R + .45, 2.85, i), at(R + .45, 2.85, i + 1), at(1.1, 3.85, i + 1), at(1.1, 3.85, i), i % 2 ? 0x2c6470 : 0xe6dfcd, 1);
        quad(at(1.1, 3.85, i), at(1.1, 3.85, i + 1), at(1.1, 4.15, i + 1), at(1.1, 4.15, i), cream, f);
        tri(at(1.3, 4.15, i), at(1.3, 4.15, i + 1), [x, y + 5, z], i % 2 ? 0x2c6470 : 0xe6dfcd, 1);
        const n = detail ? 5 : 1, U = at(R + .45, 2.85, i), V = at(R + .45, 2.85, i + 1);
        const L = (t, h) => [U[0] + (V[0] - U[0]) * t, U[1] + h, U[2] + (V[2] - U[2]) * t];
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n;
          quad(L(t0, 0), L(t1, 0), L(t1, -.16), L(t0, -.16), cream, f);
          tri(L(t0, -.16), L(t1, -.16), L((t0 + t1) / 2, -.36), k % 2 ? 0x2c6470 : cream, f)
        }
        if (i === 1) continue;
        const A = at(R - .12, 0, i), B = at(R - .12, 0, i + 1), l = hypot(B[0] - A[0], B[2] - A[2]), t = atan2(B[2] - A[2], B[0] - A[0]);
        for (const h of [.12, .88]) box((A[0] + B[0]) / 2, y + h, (A[2] + B[2]) / 2, l, .06, .06, iron, t);
        if (detail) for (let k = 1; k < 9; k++) box(A[0] + (B[0] - A[0]) * k / 9, y + .12, A[2] + (B[2] - A[2]) * k / 9, .03, .78, .03, iron, t)
      }
      cylinder(x, z, y + 4.9, .05, .8, brass, 6);
      blob(x, y + 5.8, z, .14, .18, .14, brass, 6);
      // Steps on the open side.
      const t = a0 + 1.5 * step, l = R * cos(step / 2);
      for (let k = 0; k < 5; k++) box(x + cos(t) * (l + .16 + k * .3), y - 1.6, z + sin(t) * (l + .16 + k * .3), 2, 1.6 - (k + 1) * .14, .31, 0xd3c6ad, t + PI / 2)
    });
    const ring = [];
    for (let i = 0; i < 8; i++) {
      const p = at(R, 0, i);
      ring.push(p[0], p[2]);
      if (i === 1) continue;
      const b = at(R - .12, 0, i), c = at(R - .12, 0, i + 1);
      solidBox((b[0] + c[0]) / 2, (b[2] + c[2]) / 2, hypot(c[0] - b[0], c[2] - b[2]) - .1, .1, atan2(c[2] - b[2], c[0] - b[0]))
    }
    floorObstacle(ring, y + .02);
    const t = a0 + 1.5 * step, l = R * cos(step / 2), P = (s, r) => [x + cos(t) * r - sin(t) * s, z + sin(t) * r + cos(t) * s];
    const p = P(0, l + 1.65), q = P(0, l + .05);
    rampObstacle([...P(-1, l - .2), ...P(1, l - .2), ...P(1, l + 1.7), ...P(-1, l + 1.7)], { x0: p[0], z0: p[1], x1: q[0], z1: q[1], y0: G(...p), y1: y + .02 })
  }

  // -------------------------------------------------------------- pigeons --
  // One flock moves to the nearest spot. Two instanced draws; the birds are
  // stepped only when the scene is being drawn, and wake it while flying.
  const SPOTS = [[...PW(-6, -14), 6], [...PW(-24, 10), 4], [-520, 121, 6], [-702, -262, 4], [-926, -84, 4], [-790, -500, 6]];
  const N = 34;
  function part(tris) {
    const p = [], c = [];
    for (const [a, b, d, k] of tris) {
      p.push(...a, ...b, ...d);
      const q = new T.Color(k);
      for (let i = 0; i < 3; i++) c.push(q.r, q.g, q.b)
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return g
  }
  const grey = 0x9aa3b0, dark = 0x59616e, neck = 0x3d6b62, bill = 0xd9a13b;
  const hoop = (z, y, r) => Array.from({ length: 5 }, (_, i) => [r * cos(i * 2 * PI / 5), y + r * sin(i * 2 * PI / 5), z]);
  const hull = [hoop(-.13, .13, .03), hoop(0, .12, .065), hoop(.1, .15, .045), hoop(.14, .22, .032), hoop(.19, .23, .012)], body = [];
  hull.slice(1).forEach((B, j) => B.forEach((p, i) => {
    const A = hull[j], n = (i + 1) % 5, k = j === 2 ? neck : j === 3 ? dark : grey;
    body.push([A[i], A[n], B[n], k], [A[i], B[n], p, k])
  }));
  body.push([[-.05, .12, -.12], [.05, .12, -.12], [0, .11, -.25], dark], [[-.008, .225, .19], [.008, .225, .19], [0, .215, .23], bill],
    [[-.03, 0, .02], [-.02, .08, 0], [-.04, .08, 0], bill], [[.03, 0, .02], [.02, .08, 0], [.04, .08, 0], bill]);
  const wing = [];
  for (const s of [-1, 1]) wing.push([[s * .04, 0, .08], [s * .04, 0, -.09], [s * .2, .12, -.03], grey],
    [[s * .04, 0, .08], [s * .2, .12, -.03], [s * .22, .13, .05], grey], [[s * .2, .12, -.03], [s * .22, .13, .05], [s * .36, .2, -.08], dark]);
  // Instances need their matrix in the shadow lookup, so they carry their own light.
  const feather = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  lightMaterial(feather, 'birds');
  const lit = feather.onBeforeCompile;
  feather.onBeforeCompile = function(shader, renderer) {
    lit.call(this, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('vStreetPos=(modelMatrix*vec4(position,1.)).xyz;', 'vStreetPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
  };
  const bodies = new T.InstancedMesh(part(body), feather, N), wings = new T.InstancedMesh(part(wing), feather, N);
  const birds = Array.from({ length: N }, (_, i) => ({ i, x: 0, y: -900, z: 0, a: 0, home: null, fly: 0 }));
  const rig = new T.Object3D();
  let spot = null, clock = 0;
  function settle(b, s) {
    const r = s[2] * Math.sqrt(hash(b.i, s[0])), t = hash(b.i, s[1], 5) * 2 * PI;
    b.home = [s[0] + r * cos(t), s[1] + r * sin(t)]
  }
  function flock() {
    const now = performance.now() / 1000, dt = min(.1, max(0, now - clock));
    if (dt < .004) return;
    clock = now;
    const eye = hub.walker || (hub.flight ? hub.camera.position : { x: hub.x, z: hub.z });
    let near = null, best = 150;
    for (const s of SPOTS) {
      const d = hypot(s[0] - eye.x, s[1] - eye.z);
      if (d < best) { best = d; near = s }
    }
    if (near && near !== spot) {
      spot = near;
      for (const b of birds) {
        settle(b, spot);
        [b.x, b.z] = b.home;
        b.y = floorAt(b.x, b.z, G(b.x, b.z));
        b.a = b.i * 2.4;
        b.fly = 0
      }
    }
    let flying = false;
    if (near) for (const b of birds) {
      const ground = floorAt(b.x, b.z, G(b.x, b.z)), d = hypot(b.x - eye.x, b.z - eye.z);
      const scare = hub.walker ? hub.walker.moving ? 3.6 : 1.5 : abs(hub.speed || 0) > 2 ? 9 : 4;
      let flap = 0, tilt = 0;
      if (!b.fly && d < scare && !hub.flight) {
        b.fly = .01;
        b.out = atan2(b.z - eye.z, b.x - eye.x) + (hash(b.i, now) - .5);
        b.from = [b.x, b.z];
        b.turn = hash(b.i, now, 2) < .5 ? -1 : 1;
        settle(b, [spot[0] + 3 * cos(now), spot[1] + 3 * sin(now), spot[2]])
      }
      if (b.fly) {
        // Out in a rising curve, round and down again to a new place.
        flying = true;
        b.fly += dt / (5 + 2 * hash(b.i, 1));
        const t = min(1, b.fly), w = 15 * sin(PI * t), u = b.out + b.turn * t * 3, k = t * t * (3 - 2 * t);
        const X = b.from[0] + (b.home[0] - b.from[0]) * k + w * cos(u), Z = b.from[1] + (b.home[1] - b.from[1]) * k + w * sin(u);
        if (hypot(X - b.x, Z - b.z) > .001) b.a = atan2(X - b.x, Z - b.z);
        b.x = X;
        b.z = Z;
        b.y = ground + (6 + 4 * hash(b.i, 3)) * Math.pow(sin(PI * t), .7);
        flap = sin(now * 26 + b.i) * 1.5;
        tilt = -.35 * cos(PI * t);
        if (t >= 1) { b.fly = 0; b.y = ground }
      } else {
        // Peck, look round and take a few steps.
        const mood = sin(now * .35 + b.i * 2.3);
        if (mood > .2) tilt = .5 + .3 * sin(now * 7 + b.i * 1.7);
        else if (mood < -.4) {
          b.a += dt * sin(now * .9 + b.i) * 1.4;
          const X = b.x + sin(b.a) * dt * .3, Z = b.z + cos(b.a) * dt * .3;
          if (hypot(X - spot[0], Z - spot[1]) < spot[2] + 2) { b.x = X; b.z = Z }
          else b.a += PI * dt
        }
        b.y = ground
      }
      rig.rotation.set(tilt, b.a, 0, 'YXZ');
      rig.position.set(b.x, b.y, b.z);
      rig.scale.setScalar(1.15);
      rig.updateMatrix();
      bodies.setMatrixAt(b.i, rig.matrix);
      rig.position.y += b.fly ? .14 : .17;
      if (b.fly) rig.scale.set(1.15, 1.15 * flap, 1.15);
      else rig.scale.set(.39, -.63, 1.38);
      rig.updateMatrix();
      wings.setMatrixAt(b.i, rig.matrix)
    }
    if (!near && spot) {
      // Away from every spot: shrink the flock to nothing.
      spot = null;
      rig.scale.setScalar(0);
      rig.updateMatrix();
      for (const b of birds) {
        bodies.setMatrixAt(b.i, rig.matrix);
        wings.setMatrixAt(b.i, rig.matrix)
      }
    }
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    if (flying) hub.invalidate?.()
  }
  for (const m of [bodies, wings]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m)
  }
  rig.scale.setScalar(0);
  rig.updateMatrix();
  for (let i = 0; i < N; i++) {
    bodies.setMatrixAt(i, rig.matrix);
    wings.setMatrixAt(i, rig.matrix)
  }
  // Runs once per drawn frame, after the birds of that frame.
  wings.onAfterRender = flock;

  return { stats, works, birds, garlands }
})();

export { centrovivo };
