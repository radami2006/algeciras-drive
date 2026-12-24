import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, areas, atan2, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, blob, box, cylinder, quad, tri } from '../scene/world.js';
import { grove, palm, shrub } from '../scene/vegetation.js';
import { frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { seat } from '../scene/waterfront.js';
import { foliageTint } from './paseo.js';
register({ get centenario() { return centenario } });

// Parque del Centenario (Punta de San García, 36.107 N 5.433 W, the headland
// at the south-west end of the bay) and the green spaces and roundabouts of
// La Bajadilla around the N-350 / Paseo de la Conferencia.
//
// The Centenario stands on the old military ground of Punta de San Garcia: dry
// scrub with earth tracks, the remains of Fuerte de San Garcia (blown up in
// 1811), pillboxes and concrete lookouts that frame the Rock. Tracks, thickets,
// ruins and lookouts follow the PNOA orthophoto; heights and the shape of the
// frames are approximate (https://en.wikipedia.org/wiki/Parque_del_Centenario,
// https://www.waymarking.com/waymarks/WM18ZC8). The park of La Bajadilla uses
// the land cover of city.js. Merged into the streaming cells and the ground
// canvas; nothing runs per frame.
const centenario = (() => {
  const G = elevation;
  const hash = (a, b = 0) => {
    let h = Math.imul(Math.round(a * 8) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(Math.round(b * 8) + 0x632be5ab, 0x85ebca77);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296
  };
  const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  const lenOf = p => p.slice(1).reduce((n, q, i) => n + dist(q, p[i]), 0);
  function along(p, t) {
    for (let i = 1; i < p.length; i++) {
      const d = dist(p[i], p[i - 1]);
      if (t <= d || i === p.length - 1) {
        const k = min(1, t / d), tx = (p[i][0] - p[i - 1][0]) / d, tz = (p[i][1] - p[i - 1][1]) / d;
        return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k, atan2(tz, tx)]
      }
      t -= d
    }
  }
  function segDist(x, z, p) {
    let m = 1e9;
    for (let i = 1; i < p.length; i++) {
      const u = p[i][0] - p[i - 1][0], v = p[i][1] - p[i - 1][1], l2 = u * u + v * v || 1;
      const t = max(0, min(1, ((x - p[i - 1][0]) * u + (z - p[i - 1][1]) * v) / l2));
      m = min(m, hypot(x - p[i - 1][0] - u * t, z - p[i - 1][1] - v * t))
    }
    return m
  }
  function solidAt(x, z, pad) {
    const list = solids.get(key(x, z, obstacleCell));
    if (!list) return false;
    for (const o of list) {
      if (o.type === 'limit') continue;
      if (o.type === 'water' ? false : x < o.left + 3 - pad || x > o.right - 3 + pad || z < o.top + 3 - pad || z > o.bottom - 3 + pad) continue;
      if ((o.type === 'building' || o.type === 'water') && insideRing(x, z, o.p)) return true;
      if (o.type === 'water') continue;
      const p = o.p;
      for (let j = 0; j < p.length; j += 2) {
        const k = (j + 2) % p.length, u = p[k] - p[j], v = p[k + 1] - p[j + 1], l2 = u * u + v * v || 1;
        const t = max(0, min(1, ((x - p[j]) * u + (z - p[j + 1]) * v) / l2));
        if (hypot(x - p[j] - u * t, z - p[j + 1] - v * t) < pad) return true
      }
    }
    return false
  }
  const offRoad = (x, z, d = 6.4) => (nearest(x, z)?.dist ?? 99) > d;

  // ---------------------------------------------------------- ground paint --
  const paint = [];
  const bbox = (pts, w) => {
    const xs = pts.map(q => q[0]), zs = pts.map(q => q[1]);
    return [min(...xs) - w, min(...zs) - w, max(...xs) + w, max(...zs) + w]
  };
  const paintPath = (poly, w, edge = '#a99c78', fill = '#d6c8a2') => paint.push({ k: 'path', poly, w, edge, fill, b: bbox(poly, w) });
  const paintDisc = (x, z, r, fill, edge) => paint.push({ k: 'disc', x, z, r, fill, edge, b: [x - r - 1, z - r - 1, x + r + 1, z + r + 1] });
  const paintPoly = (poly, fill) => paint.push({ k: 'poly', poly, fill, b: bbox(poly, 1) });
  const paintRect = (x, z, w, d, a, fill) => {
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
      [x + .5 * (u * w * cos(a) - v * d * sin(a)), z + .5 * (u * w * sin(a) + v * d * cos(a))]);
    paintPoly(pts, fill)
  };
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    const here = paint.filter(o => o.b[0] < x + 120 && o.b[2] > x && o.b[1] < z + 120 && o.b[3] > z);
    if (!here.length && !(x + 120 > 410 && x < 802 && z + 120 > 2288 && z < 2768)) return;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    // Dry grass and scrub over the headland, mottled so it does not read flat.
    if (x + 120 > 410 && x < 802 && z + 120 > 2288 && z < 2768) {
      c.save();
      c.beginPath();
      HEAD.forEach(([X, Z], i) => i ? c.lineTo(X, Z) : c.moveTo(X, Z));
      c.closePath(); c.clip();
      c.fillStyle = '#97825f'; c.fillRect(x, z, 120, 120);
      for (let i = 0; i < (detail ? 420 : 150); i++) {
        const X = x + 120 * hash(i, x * 3 + z), Z = z + 120 * hash(z * 5 + x, i);
        c.fillStyle = ['#87704f', '#a48e68', '#7d7650', '#8f7a58'][i & 3];
        c.beginPath(); c.ellipse(X, Z, 1.6 + 2.6 * hash(i, 7), .9 + 1.6 * hash(i, 9), hash(i, 3) * 3, 0, 2 * PI); c.fill()
      }
      c.restore()
    }
    for (const o of here) {
      if (o.k === 'poly') {
        c.fillStyle = o.fill; c.beginPath();
        o.poly.forEach(([X, Z], i) => i ? c.lineTo(X, Z) : c.moveTo(X, Z));
        c.fill()
      } else if (o.k === 'disc') {
        if (o.edge) { c.fillStyle = o.edge; c.beginPath(); c.arc(o.x, o.z, o.r + .4, 0, 2 * PI); c.fill() }
        c.fillStyle = o.fill; c.beginPath(); c.arc(o.x, o.z, o.r, 0, 2 * PI); c.fill()
      } else {
        for (const [w, col] of [[o.w + .7, o.edge], [o.w, o.fill]]) {
          c.lineWidth = w; c.strokeStyle = col; c.beginPath();
          o.poly.forEach(([X, Z], i) => i ? c.lineTo(X, Z) : c.moveTo(X, Z));
          c.stroke()
        }
      }
    }
    c.restore()
  };

  // ----------------------------------------------------------- furniture --
  const stone = 0xb7ab8d, conc = 0xb8b6ae, darkc = 0x8e8d87;
  function lamp(x, z) {
    add(x, z, () => {
      cylinder(x, z, 0, .1, .3, 0x4a4f4c, 8);
      cylinder(x, z, 0, .055, 4.2, 0x59605c, 6);
      blob(x, 4.35, z, .3, .24, .3, 0xf1eed9, 6)
    });
    solidCircle(x, z, .2)
  }
  function bench(x, z, a) {
    add(x, z, detail => { if (detail) seat(x, z, a) });
    solidBox(x, z, 2.5, .8, a)
  }
  function fountain(x, z, r) {
    add(x, z, () => {
      cylinder(x, z, 0, r, .62, 0xbdb7a8, 24);
      cylinder(x, z, .62, r - .4, .035, 0x62aeca, 24);
      cylinder(x, z, 0, .32, 1.55, 0xcfc9ba, 10);
      cylinder(x, z, 1.5, .95, .14, 0xcfc9ba, 14);
      cylinder(x, z, 1.64, .8, .03, 0x62aeca, 14);
      cylinder(x, z, 1.64, .05, 1.1, 0xcbe6f0, 6)
    });
    solidCircle(x, z, r)
  }
  function drinking(x, z) {
    add(x, z, () => { cylinder(x, z, 0, .16, 1, 0x7c8a83, 8); box(x, 1, z, .5, .1, .5, 0x62aeca) });
    solidCircle(x, z, .25)
  }
  function kiosk(x, z, a) {
    add(x, z, () => localFrame(x, z, a, () => {
      box(0, 0, 0, 4.2, 2.6, 3.2, 0xefe4cc);
      box(0, 2.6, 0, 5.4, .22, 4.4, 0x9a4b36);
      box(0, 1.0, 1.62, 3.1, 1.2, .08, 0x2c3a42);
      box(0, 2.25, 2.0, 3.6, .08, 1.0, 0x2f6f73, 0);
      box(0, 1.0, 1.9, 3.3, .08, .5, 0xcfc6b0);
      for (const s of [-1, 0, 1]) {
        const X = s * 3.6, Z = 4.1 + (s ? 0 : 1.2);
        cylinder(X, Z, 0, .05, 2.3, 0xe8e6e0, 6);
        cylinder(X, Z, 2.25, 1.4, .06, s ? 0x2f6f73 : 0xe8d8b0, 12);
        cylinder(X + .1, Z + .1, 0, .44, .74, 0x8a6a4a, 10)
      }
    }));
    solidBox(x, z, 4.4, 3.4, a)
  }
  function playground(x, z, a) {
    add(x, z, detail => localFrame(x, z, a, () => {
      // Swing set: two beams on A-frames with two seats.
      const red = 0xc0463a, yel = 0xe4b53b, blu = 0x3b79b0, steel = 0x8a9193;
      for (const s of [-1, 1]) for (const t of [-1, 1]) box(s * 2.6, 0, t * .9 - 6, .12, 2.6, .12, steel);
      box(0, 2.5, -6.9, 5.4, .12, .12, steel); box(0, 2.5, -5.1, 5.4, .12, .12, steel);
      for (const s of [-1, 1]) {
        box(s * 1.0 - .4, .5, -6, .02, 2, .02, 0x303030); box(s * 1.0 + .4, .5, -6, .02, 2, .02, 0x303030);
        box(s * 1.0, .45, -6, .9, .08, .3, blu)
      }
      // Tower with slide.
      for (const s of [-1, 1]) for (const t of [-1, 1]) box(s * 1.3, 0, t * 1.3 + 2, .16, 3.2, .16, red);
      box(0, 1.5, 2, 3, .14, 3, 0xc59b5a);
      for (let i = 0; i < 24; i++) {
        const b = i * PI / 12, c = (i + 1) * PI / 12;
        tri([0, 4.3, 2], [2.4 * cos(b), 3.1, 2 + 2.4 * sin(b)], [2.4 * cos(c), 3.1, 2 + 2.4 * sin(c)], i % 2 ? yel : red)
      }
      quad([-.5, 1.5, 3.5], [.5, 1.5, 3.5], [.5, .1, 7.6], [-.5, .1, 7.6], 0xcdd2d3);
      box(-.55, .2, 5.5, .08, 1.4, 4.2, yel, 0); box(.55, .2, 5.5, .08, 1.4, 4.2, yel, 0);
      // Spring riders and sandbox.
      for (let i = 0; i < 3; i++) {
        const X = 5 + i * 1.7;
        cylinder(X, -1, 0, .12, .5, 0x7d8586, 6);
        blob(X, .85, -1, .34, .36, .55, [yel, red, blu][i], 7)
      }
      box(-5, 0, 2, 3, .3, 3, 0xd8c796);
      if (detail) for (const s of [-1, 1]) box(8.7, 0, s * 2.5, .1, 1.1, .1, 0x55605c)
    }));
    solidBox(x, z, 5.4, 1.2, a, 'wall');
    solidBox(x, z, 3, 3, a + .0, 'wall');
    paintRect(x, z, 20, 16, a, '#9b4f3f');
    paintRect(x, z, 10, 8, a, '#4f7f4a')
  }

  // ------------------------------------------------------ Parque Centenario --
  // Tracks, thickets and ruins read off the PNOA orthophoto.
  const TRACKS = [
    [4, [413, 2495, 440, 2498, 470, 2504, 505, 2511, 530, 2519, 545, 2530, 558, 2543, 575, 2559, 590, 2573, 604, 2583, 638, 2588, 655, 2601, 680, 2618, 700, 2631, 715, 2637, 728, 2648]],
    [4, [470, 2504, 487, 2525, 510, 2556, 527, 2589, 548, 2602, 575, 2605, 605, 2615, 625, 2632, 645, 2656, 672, 2672, 690, 2678, 703, 2675, 717, 2662, 728, 2650, 729, 2628, 716, 2606, 696, 2588, 691, 2560, 690, 2540, 696, 2520, 689, 2492, 697, 2475, 702, 2455, 697, 2435, 684, 2408, 672, 2380, 664, 2345, 655, 2322, 640, 2327, 618, 2342, 590, 2350, 560, 2358, 536, 2364]],
    [4, [597, 2350, 596, 2372, 586, 2405, 574, 2435, 553, 2465, 540, 2486, 533, 2503, 536, 2520]],
    [2.4, [586, 2407, 612, 2408, 630, 2416, 645, 2425, 690, 2425]],
    [2.4, [702, 2678, 700, 2700, 688, 2715, 676, 2700, 674, 2675]],
    [1.8, [728, 2650, 735, 2663, 756, 2663, 768, 2672, 762, 2684, 753, 2697, 759, 2728]],
    [1.6, [645, 2327, 652, 2370, 656, 2425, 660, 2480, 680, 2520, 690, 2532]]
  ].map(([w, p]) => [w, Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]])]);
  const HEAD = [[440, 2500], [458, 2432], [520, 2380], [545, 2310], [640, 2290], [700, 2290], [745, 2400], [742, 2520], [800, 2640], [800, 2740], [740, 2765], [650, 2720], [570, 2640], [440, 2630], [412, 2560]];
  for (const [w, p] of TRACKS) paintPath(p, w, '#b09a72', '#d9c9a0');
  const onTrack = (x, z, r) => TRACKS.some(([w, p]) => segDist(x, z, p) < w / 2 + r);

  // Fort of San Garcia, blown up in 1811: the outline in the map is that of its
  // remains, so it is walls to the knee and not a building.
  const RUIN = [[734.5, 2644.4], [769.1, 2676.3]], ruins = buildings.filter(([, p]) => RUIN.some(([x, z]) => hypot(p[0] - x, p[1] - z) < .3)).map(b => b[1]);
  for (const [k, list] of solids) if (list.some(o => ruins.includes(o.p))) solids.set(k, list.filter(o => !ruins.includes(o.p)));
  const drawn = hub.building;
  hub.building = (h, p, detail, style) => ruins.includes(p) ? undefined : drawn(h, p, detail, style);
  for (const p of ruins) for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, u = p[j] - p[i], v = p[j + 1] - p[i + 1], len = hypot(u, v), a = atan2(v, u), n = Math.ceil(len / 3.4);
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n, x = p[i] + u * t, z = p[i + 1] + v * t, r = hash(x, z), h = .5 + 1.9 * r * r, tone = [0xa89a7c, 0x9b8d70, 0xb6a98a][floor(hash(z, x) * 3)];
      if (hash(x + 3, z) < .14) continue;
      add(x, z, detail => { box(x, 0, z, len / n + .1, h, 1.1, tone, a); if (detail) box(x + .3, h, z, len / n * .5, .3, .9, 0x8b7e63, a) });
      solidBox(x, z, len / n, 1.1, a, 'wall')
    }
  }
  // Rubble inside it.
  for (let i = 0; i < 26; i++) {
    const x = 712 + 62 * hash(i, 5), z = 2630 + 50 * hash(7, i);
    if (ruins.some(p => insideRing(x, z, p))) add(x, z, () => box(x, -.1, z, .7 + hash(i, 2), .5 * hash(i, 3) + .2, .6 + hash(i, 4), 0xa3967a, i))
  }

  // Two oval lookouts of white concrete over the bay and a third at the south
  // end: a floor, a low wall round the seaward half and a bench along it.
  for (const [x, z, a, l, w] of [[773, 2661.5, -.95, 4.6, 2.9], [774.5, 2677, .45, 4.6, 2.9], [767, 2737, .8, 4.4, 4]]) {
    const at = (t, k = 1) => { const u = l * k * cos(t), v = w * k * sin(t); return [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)] };
    // The half that looks at the sea.
    const sea = t => { const [X, Z] = at(t); return (X - x) * .85 + (Z - z) * .3 > -.8 };
    add(x, z, detail => {
      const g = G(x, z), n = detail ? 20 : 12;
      let top = 0;
      for (let i = 0; i < 8; i++) top = max(top, G(...at(i * PI / 4)) - g);
      const y = top + .12;
      for (let i = 0; i < n; i++) {
        const s = i * 2 * PI / n, e = s + 2 * PI / n, p = at(s), q = at(e), P = at(s, .9), Q = at(e, .9);
        tri([x, y, z], [p[0], y, p[1]], [q[0], y, q[1]], 0xd9d5c9, 1.05);
        quad([p[0], -2, p[1]], [q[0], -2, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0xc2beb2, .9);
        if (!sea((s + e) / 2)) continue;
        quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + .95, q[1]], [p[0], y + .95, p[1]], 0xe6e2d7, .95);
        quad([P[0], y, P[1]], [Q[0], y, Q[1]], [Q[0], y + .95, Q[1]], [P[0], y + .95, P[1]], 0xe6e2d7, .85);
        quad([p[0], y + .95, p[1]], [q[0], y + .95, q[1]], [Q[0], y + .95, Q[1]], [P[0], y + .95, P[1]], 0xf0ece1, 1.05)
      }
    });
    for (let i = 0; i < 12; i++) { const t = i * PI / 6 + PI / 12; if (sea(t)) solidBox(...at(t, .95), 1.9, .4, a + atan2(w * cos(t), -l * sin(t)), 'wall') }
  }
  // Frames of concrete through which the Rock is seen, on the way to them.
  for (const [x, z] of [[760, 2669], [752, 2690]]) {
    add(x, z, () => localFrame(x, z, 1.2, () => {
      for (const s of [-1, 1]) box(s * 2, -.3, 0, .5, 3.3, 1.2, 0xd2cec2);
      box(0, 2.6, 0, 4.5, .5, 1.2, 0xd2cec2); box(0, -.3, 0, 4.5, .8, 1.2, 0xc4c0b4)
    }));
    solidBox(x, z, 4.5, 1.2, 1.2, 'wall')
  }
  // Pillboxes of the 1940s: by the tracks and over the southern shore.
  for (const [x, z, a] of [[737, 2668, .2], [662, 2722, .75], [698, 2421, 1.3]]) {
    add(x, z, () => localFrame(x, z, a, () => {
      box(0, -1, 0, 6.4, 3.1, 4.2, 0x9d9b92); box(0, 2.1, 0, 6.9, .3, 4.7, 0x85847d);
      for (const s of [-1, 1]) box(0, .95, s * 2.12, 4, .4, .08, 0x25282a)
    }));
    solidBox(x, z, 6.6, 4.4, a, 'wall')
  }
  // Entrances: the gate at the end of Calle Delfin and that of the west, with a
  // board each; benches where the tracks look at the water.
  for (const [x, z, a] of [[532, 2360, -1.35], [420, 2491, 1.45]]) {
    add(x, z, () => localFrame(x, z, a, () => {
      for (const s of [-1.1, 1.1]) box(s, 0, 0, .14, 2.3, .14, 0x6e5236);
      box(0, 1, 0, 2.2, 1.15, .1, 0x3f6b4a); box(0, 1.1, .06, 1.9, .9, .02, 0xe9e2cc); box(0, 2.25, 0, 2.8, .12, .8, 0x7d5c3c)
    }));
    solidBox(x, z, 2.4, .5, a, 'wall')
  }
  for (const [x, z, a] of [[661, 2338, 2.1], [703, 2466, -1.5], [698, 2515, -1.5], [733, 2620, -1.2], [650, 2667, .7], [600, 2620, .4], [520, 2585, .9], [556, 2468, .9]]) bench(x, z, a);

  // Dry scrub: olives and mastic in the thickets of the orthophoto (x, z,
  // radius, how full), single bushes elsewhere, a few palms by the fort.
  const THICK = [[455, 2455, 26, .8], [470, 2425, 24, .7], [545, 2375, 26, .7], [570, 2320, 26, .8], [625, 2512, 30, .95], [655, 2520, 26, .95], [682, 2600, 13, .9], [560, 2560, 22, .5],
    [450, 2530, 30, .55], [480, 2560, 28, .5], [545, 2628, 30, .75], [640, 2668, 14, .8], [505, 2440, 16, .5], [675, 2470, 14, .5], [500, 2600, 22, .45]];
  const flatHead = HEAD.flat(), step = low ? 13 : 9;
  for (let x = 412; x < 800; x += step) for (let z = 2290; z < 2760; z += step) {
    const X = x + step * .8 * hash(x, z), Z = z + step * .8 * hash(z, x), r = hash(X + 1, Z), full = max(.07, ...THICK.map(([a, b, R, k]) => hypot(X - a, Z - b) < R ? k : 0));
    if (hash(X, Z) > full || !insideRing(X, Z, flatHead) || G(X, Z) < 5 || onTrack(X, Z, 2.2) || !offRoad(X, Z, 7) || solidAt(X, Z, 2) || hypot(X - 745, Z - 2660) < 34) continue;
    if (r < .42) add(X, Z, detail => { const first = frontTint.length; grove(X, Z, false, 0, detail); foliageTint(first, .74, .84, .68) });
    else add(X, Z, detail => shrub(X, 0, Z, 1.2 + 1.3 * r, .9 + r, detail))
  }
  for (const [x, z] of [[744, 2657], [741, 2670], [745, 2672]]) add(x, z, () => palm(x, z, 6 + 2 * hash(x, z)));

  // --------------------------------------------------------- La Bajadilla --
  // Park bounded by Calle Ortega y Gasset, Doctor Fleming and Paseo de la
  // Conferencia: ring walk, four cross paths, central fountain and a play area.
  const park = areas.find(([k, p]) => {
    if (k !== 'park') return false;
    const cx = p.filter((_, i) => !(i & 1)).reduce((s, v) => s + v, 0) / (p.length / 2);
    const cz = p.filter((_, i) => i & 1).reduce((s, v) => s + v, 0) / (p.length / 2);
    return hypot(cx + 390, cz - 585) < 60
  });
  if (park) {
    const p = park[1], n = p.length / 2;
    const cx = p.filter((_, i) => !(i & 1)).reduce((s, v) => s + v, 0) / n;
    const cz = p.filter((_, i) => i & 1).reduce((s, v) => s + v, 0) / n;
    const ring = Array.from({ length: 33 }, (_, i) => [cx + 24 * cos(i * PI / 16), cz + 18 * sin(i * PI / 16)]);
    const paths = [ring];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = [[cx + dx * 24, cz + dz * 18]];
      let X = q[0][0], Z = q[0][1];
      for (let s = 0; s < 80 && insideRing(X + dx * 4, Z + dz * 4, p); s++) { X += dx * 4; Z += dz * 4 }
      q.push([X, Z]);
      paths.push(q)
    }
    const diag = [[cx - 24 * .7, cz - 18 * .7], [cx - 60, cz - 55]];
    paths.push(diag);
    paths.forEach(q => paintPath(q, 3.2));
    paintDisc(cx, cz, 9, '#d9d0bd', '#a99c78');
    fountain(cx, cz, 3.2);
    playground(cx + 41, cz + 33, .2);
    kiosk(cx - 36, cz - 30, 1.2);
    const solidish = (x, z) => solidAt(x, z, 2.4) || !offRoad(x, z, 5.8);
    for (const [bx, bz, ba] of [[cx + 12, cz + 11, .6], [cx - 12, cz + 11, -.6], [cx + 12, cz - 11, -.6], [cx - 12, cz - 11, .6]])
      bench(bx, bz, ba);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6, X = cx + 26.5 * cos(a), Z = cz + 20.5 * sin(a);
      if (!solidish(X, Z)) lamp(X, Z)
    }
    for (let x = cx - 90; x < cx + 90; x += 11)
      for (let z = cz - 80; z < cz + 80; z += 11) {
        const X = x + 7 * hash(x, z), Z = z + 7 * hash(z, x);
        if (!insideRing(X, Z, p) || hypot(X - cx, Z - cz) < 13 || hash(X, Z) < .3 || solidish(X, Z) ||
          paths.some(q => segDist(X, Z, q) < 3) || hypot(X - cx - 41, Z - cz - 33) < 14 || hypot(X - cx + 36, Z - cz + 30) < 9) continue;
        const r = hash(Z, X);
        if (r < .24) add(X, Z, () => palm(X, Z, 7 + 2 * hash(X, Z)));
        else add(X, Z, detail => {
          const first = frontTint.length;
          grove(X, Z, r > .8, 0, detail);
          foliageTint(first, .84, .98, .86)
        })
      }
  }

  // Island of a roundabout: kerb, lawn, shrubs and palms.
  function island(x, z, r, palms) {
    paintDisc(x, z, r, '#8da566', '#b9b5a8');
    add(x, z, detail => {
      cylinder(x, z, 0, r, .2, 0xbab6aa, 20);
      cylinder(x, z, .2, r - .35, .06, 0x7f9a58, 20);
      if (detail && r > 6) for (let i = 0; i < 8; i++) {
        const a = i * PI / 4;
        shrub(x + (r - 2.2) * cos(a), .3, z + (r - 2.2) * sin(a), 1.2, .8)
      }
    });
    for (let i = 0; i < palms; i++) {
      const a = i * 2.4 + 1, d = palms > 1 ? r * .45 : 0, X = x + d * cos(a), Z = z + d * sin(a);
      add(X, Z, () => palm(X, Z, 7.5 + i))
    }
    solidCircle(x, z, r)
  }
  // Roundabout by the dock of the Rio de la Miel, as in city.js. The loop east of
  // it is a car park (roads/carparks.js), not another island.
  island(-307, 320, 3.6, 1);

  return { park: !!park }
})();

export { centenario };
