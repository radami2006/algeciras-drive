import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, nearest, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, blob, box, cylinder, quad } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, grove, shrub } from '../scene/vegetation.js';
register({ get centrobarrios() { return centrobarrios } });

// The empty plots of the plain streets of the centre, put to use by the people
// who live round them: small squares with orange trees and a table for
// dominoes, yards with washing and pots, and a dirt pitch. The plots are those
// that the street and cadastre data leave free; what stands in them is
// invented and placed by eye.
const centrobarrios = (() => {
  const G = elevation;
  // [x, z, reach, kind]. Each one lies square to the nearest street.
  const PLOTS = [
    [-1144, 150, 16, 'pitch'],
    [-1024, 90, 15, 'square'],
    [-952, 201, 13, 'square'],
    [-1142, -604, 14, 'square', true],
    [-882, -279, 11, 'square'],
    [-634, 756, 14, 'square'],
    [-442, 704, 12, 'yard'],
    [-930, -768, 9, 'yard'],
    [-514, 144, 9, 'square'],
    [-486, 84, 8, 'square'],
    [-868, 194, 8, 'yard'],
    [-894, 170, 7, 'yard'],
    [-966, -102, 7, 'square'],
    [-800, 134, 9, 'square'],
    [-888, 304, 7, 'yard'],
    [-860, 322, 7, 'yard'],
    [-578, 272, 7, 'square'],
    [-636, 172, 6, 'yard'],
    [-948, 98, 6, 'yard'],
    [-998, -404, 8, 'yard']
  ];
  const GROUND = { square: ['#c9b79a', '#9b8f7d'], yard: ['#b9b2a4', '#98907f'], pitch: ['#bda47d', '#e9e2cf'] };
  const CLOTH = [0xf4f1ea, 0x5f8fae, 0xd9a13b, 0xb7533c, 0x8fae8b, 0xe7d3c0, 0x3f5f7a, 0xf0f0ec];
  const luck = (a, b = 0) => { const v = sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - floor(v) };
  const roadGap = (x, z) => { const n = nearest(x, z); return n ? n.dist - n.s.w / 2 : 99 };
  const ok = (x, z, r) => G(x, z) > .6 && roadGap(x, z) > r + 2 && !blockedAt(x, z, r);

  const plots = [];
  for (const [x, z, R, kind, bare] of PLOTS) {
    if (!ok(x, z, 1.2)) continue;
    // The plot reaches as far as the walls and pavements round it allow.
    const n = 64, reach = [], s = nearest(x, z)?.s, a = s ? atan2(s.Z - s.z, s.X - s.x) : 0;
    for (let i = 0; i < n; i++) {
      const t = i * 2 * PI / n;
      const far = min(R / max(.01, abs(cos(t - a))), R * .72 / max(.01, abs(sin(t - a))));
      let r = 1;
      while (r < far && ok(x + cos(t) * (r + .5), z + sin(t) * (r + .5), .55)) r += .5;
      reach.push(r)
    }
    // Round off the spikes between two houses.
    const ring = reach.map((r, i) => min(r, max(reach[(i + 1) % n], reach[(i + n - 1) % n]) + .8))
      .flatMap((r, i) => [x + cos(i * 2 * PI / n) * r, z + sin(i * 2 * PI / n) * r]);
    plots.push({ x, z, R: R * 1.24, kind, a, ring, bare, used: [] })
  }

  // ---------------------------------------------------------------- props --
  const place = (p, u, v) => [p.x + u * cos(p.a) - v * sin(p.a), p.z + u * sin(p.a) + v * cos(p.a)];
  function fits(p, x, z, r) {
    if (!insideRing(x, z, p.ring) || !ok(x, z, r) || p.used.some(([a, b, q]) => hypot(a - x, b - z) < q + r)) return false;
    p.used.push([x, z, r]);
    return true
  }
  // Around the middle, at a share of the way out: the first spot with room.
  function spot(p, share, r, seed) {
    for (let k = 0; k < 26; k++) {
      const i = floor(luck(seed + k, p.x) * p.ring.length / 2), f = share + (luck(seed, k) - .5) * .25;
      const x = p.x + (p.ring[i * 2] - p.x) * f, z = p.z + (p.ring[i * 2 + 1] - p.z) * f;
      if (fits(p, x, z, r)) return [x, z, atan2(p.z - z, p.x - x) - PI / 2]
    }
    return null
  }
  function tree(p, x, z) {
    // The square of the Reconquista keeps its own planting: shrubs there.
    const own = p.bare;
    solidCircle(x, z, .55);
    add(x, z, detail => {
      box(x, 0, z, 1.5, .34, 1.5, 0xa9573d, p.a);
      box(x, .3, z, 1.2, .06, 1.2, 0x6a5a44, p.a);
      if (own) shrub(x, .55, z, .75, .8, detail);
      else grove(x, z, true, .1, detail)
    })
  }
  function bench(x, z, a) {
    solidBox(x, z, 1.9, .6, a, 'post');
    add(x, z, detail => localFrame(x, z, a, () => {
      for (const s of [-.75, .75]) box(s, 0, 0, .1, .44, .5, 0x2c3a38);
      box(0, .42, .04, 1.9, .06, .46, 0x8a5f38);
      if (detail) {
        for (const h of [.6, .76]) box(0, h, -.24, 1.9, .11, .05, 0x8a5f38);
        for (const s of [-.75, .75]) box(s, .44, -.21, .06, .44, .05, 0x2c3a38)
      }
    }))
  }
  // A concrete table with its four stools, a game half played.
  function table(x, z, a) {
    solidCircle(x, z, .55);
    add(x, z, detail => {
      cylinder(x, z, 0, .16, .7, 0xb9b3a6, 8);
      cylinder(x, z, .7, .62, .08, 0xcfc8b9, detail ? 12 : 6);
      for (let q = 0; q < 4; q++) cylinder(x + cos(a + q * PI / 2) * 1.05, z + sin(a + q * PI / 2) * 1.05, 0, .2, .45, 0xa9a294, 7);
      if (detail && !low) for (let i = 0; i < 9; i++) box(x + (luck(i, x) - .5) * .7, .79, z + (luck(i, z) - .5) * .7, .1, .02, .05, 0xf6f3e8, i)
    });
  }
  // Washing on two posts.
  function washing(x, z, a) {
    const L = 4.4;
    for (const s of [-1, 1]) solidCircle(x + s * L / 2 * cos(a), z + s * L / 2 * sin(a), .09);
    add(x, z, detail => localFrame(x, z, a, () => {
      for (const s of [-L / 2, L / 2]) {
        box(s, 0, 0, .08, 2.1, .08, 0x6f7f7a);
        box(s, 2.02, 0, .06, .06, 1.1, 0x6f7f7a)
      }
      for (const [w, v] of [[-.5, 1], [0, 2], [.5, 3]]) {
        quad([-L / 2, 2.06, w], [L / 2, 2.06, w], [L / 2, 2.04, w], [-L / 2, 2.04, w], 0xd8d8d2);
        if (!detail && v !== 2) continue;
        for (let s = -L / 2 + .2, i = 0; s < L / 2 - .4; i++) {
          const r = luck(i * 7 + v, x), W = .3 + .5 * r, H = .45 + .6 * luck(i, z + v), e = min(L / 2 - .1, s + W);
          if (luck(i + v, z) > .2) quad([s, 2.05 - H, w + .06], [e, 2.05 - H, w + .06], [e, 2.05, w], [s, 2.05, w], CLOTH[floor(r * 7.99)], 1);
          s = e + .1
        }
      }
    }))
  }
  function pots(x, z, a) {
    add(x, z, detail => {
      for (let i = 0; i < 4; i++) {
        const px = x + (i - 1.5) * .55 * cos(a), pz = z + (i - 1.5) * .55 * sin(a), r = luck(i, x);
        cylinder(px, pz, 0, .2, .36, [0x2a5f9e, 0xb0583a, 0xf1ece0][floor(r * 3)], 7);
        blob(px, .56, pz, .27, .26, .27, 0x4b7f3a, 5);
        if (detail && r > .3) blob(px, .76, pz, .15, .09, .15, [0xc8283a, 0xe86a8a, 0xf2c230][floor(r * 7) % 3], 4)
      }
    });
    solidBox(x, z, 2.2, .45, a, 'post')
  }
  // Goal: tubes only, the net is long gone.
  function goal(x, z, a) {
    for (const s of [-1.5, 1.5]) solidCircle(x + s * cos(a), z + s * sin(a), .07);
    add(x, z, () => localFrame(x, z, a, () => {
      for (const s of [-1.5, 1.5]) box(s, 0, 0, .1, 2.05, .1, 0xf4f1ea);
      box(0, 2, 0, 3.1, .1, .1, 0xf4f1ea)
    }))
  }
  const count = {};
  const put = (p, n, share, r, seed, fn, name) => {
    for (let i = 0; i < n; i++) {
      const s = spot(p, share, r, seed + i * 17);
      if (s) { fn(...s); count[name] = (count[name] || 0) + 1 }
    }
  };
  for (const p of plots) {
    const big = p.R > 12;
    if (p.kind === 'pitch') {
      p.L = 25; p.W = 15;
      p.used.push(...[-8, 0, 8].map(u => [...place(p, u, 0), 7.6]));
      for (const s of [-1, 1]) {
        const [x, z] = place(p, s * p.L / 2, 0);
        goal(x, z, p.a + PI / 2)
      }
      put(p, 4, .93, .9, 3, bench, 'bancos');
      put(p, 4, .97, 1.3, 9, (x, z) => tree(p, x, z), 'árboles');
      continue
    }
    if (p.kind === 'square') {
      put(p, big ? 5 : 3, .72, 1.2, 5, (x, z) => tree(p, x, z), 'árboles');
      put(p, big ? 2 : 1, .2, 1.5, 31, table, 'mesas');
      put(p, big ? 4 : 2, .6, 1.1, 47, bench, 'bancos');
      put(p, 2, .86, 1.2, 71, pots, 'macetas');
      if (big && !p.bare) put(p, 1, .75, 2.5, 83, washing, 'tendederos')
    } else {
      put(p, big ? 3 : 1, .4, 2.5, 11, washing, 'tendederos');
      put(p, 2, .85, 1.2, 23, pots, 'macetas');
      put(p, 1, .6, 1.1, 41, bench, 'bancos');
      put(p, big ? 3 : 1, .7, 1.2, 59, (x, z) => tree(p, x, z), 'árboles')
    }
  }

  // --------------------------------------------------------------- ground --
  function paint(c, p, detail) {
    const [fill, edge] = GROUND[p.kind];
    c.beginPath();
    for (let i = 0; i < p.ring.length; i += 2) c.lineTo(p.ring[i], p.ring[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.save();
    c.clip();
    if (p.kind !== 'pitch') { c.lineWidth = .5; c.strokeStyle = edge; c.stroke() }
    c.translate(p.x, p.z);
    c.rotate(p.a);
    if (p.kind === 'pitch') {
      c.fillStyle = '#a58e6755';
      for (const [u, v, r] of [[-10, 0, 3], [10, 0, 3], [0, 0, 4]]) { c.beginPath(); c.ellipse(u, v, r, r * .7, 0, 0, 2 * PI); c.fill() }
      c.strokeStyle = '#eee7d4b0';
      c.lineWidth = .1;
      c.strokeRect(-p.L / 2, -p.W / 2, p.L, p.W);
      c.beginPath(); c.moveTo(0, -p.W / 2); c.lineTo(0, p.W / 2); c.stroke();
      c.beginPath(); c.arc(0, 0, 2.4, 0, 2 * PI); c.stroke()
    } else if (detail) {
      const s = p.kind === 'square' ? 1.2 : 2.4;
      c.strokeStyle = '#7d73623c';
      c.lineWidth = .05;
      c.beginPath();
      for (let u = -p.R; u <= p.R; u += s) { c.moveTo(u, -p.R); c.lineTo(u, p.R); c.moveTo(-p.R, u); c.lineTo(p.R, u) }
      c.stroke()
    }
    c.restore()
  }
  const under = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    under(c, x, z, detail);
    for (const p of plots)
      if (p.x + p.R > x && p.x - p.R < x + 120 && p.z + p.R > z && p.z - p.R < z + 120) paint(c, p, detail)
  };
  return { plots, count }
})();

export { centrobarrios };
