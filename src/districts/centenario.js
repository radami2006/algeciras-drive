import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, areas, atan2, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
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
// The Centenario was laid out by M. Caffarena, V. Cobos, B. Gómez and A.
// García for the centenary of the 1906 Conference of Algeciras: roughly
// 10 ha of woodland and lawn over the ruins of Fuerte de San García (blown up
// by the British in 1811), with concrete lookouts, a lookout tower, a rest
// area and a children's area at the entrance (Wikipedia "Parque del
// Centenario", ArchDaily "Algeciras Centennial Park"). OSM has no polygon for
// the headland, so the paths, fort outline, tower, lookouts and bunkers are
// interpreted from those descriptions and the terrain, and the furniture
// follows the usual municipal kit. The Bajadilla park, islands and medians use
// the OSM land-cover polygons and roundabout rings of city.js. The Río de la
// Miel appears in the extract only far to the north-west, so it is not
// redrawn here. Everything is merged into the ordinary streaming cells and
// the ground canvas; nothing runs per frame.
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
    if (!here.length && !(x + 120 > 420 && x < 800 && z + 120 > 2370 && z < 2715)) return;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    // Dry grass and scrub over the headland, mottled so it does not read flat.
    if (x + 120 > 420 && x < 800 && z + 120 > 2370 && z < 2715) {
      c.save();
      c.beginPath();
      HEAD.forEach(([X, Z], i) => i ? c.lineTo(X, Z) : c.moveTo(X, Z));
      c.closePath(); c.clip();
      c.fillStyle = '#8f9a63'; c.fillRect(x, z, 120, 120);
      for (let i = 0; i < (detail ? 420 : 150); i++) {
        const X = x + 120 * hash(i, x * 3 + z), Z = z + 120 * hash(z * 5 + x, i);
        c.fillStyle = ['#7f9358', '#86995b', '#738a52', '#9a9d66'][i & 3];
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
    (hub.fountainSounds ||= []).push({x,z});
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
  const MAIN = [[512, 2392], [545, 2420], [575, 2470], [590, 2520], [600, 2560], [640, 2600], [690, 2635], [745, 2660]];
  const LOOP = [[590, 2520], [640, 2500], [685, 2530], [705, 2580], [690, 2635]];
  const FORTP = [[580, 2500], [545, 2525], [525, 2565], [560, 2590], [600, 2560]];
  const SOUTH = [[600, 2560], [600, 2640], [635, 2672]];
  const PLAZA = [528, 2398];
  const PATHS = [MAIN, LOOP, FORTP, SOUTH];
  const SPOTS = [[550, 2540, 16], [610, 2552, 6], [500, 2445, 14], [552, 2394, 8], [PLAZA[0], PLAZA[1], 12]];
  const HEAD = [[430, 2380], [700, 2380], [760, 2540], [790, 2690], [650, 2705], [420, 2620]];
  for (const p of PATHS) paintPath(p, p === MAIN ? 4.2 : 3);
  paintDisc(PLAZA[0], PLAZA[1], 13, '#d9d0bd', '#a99c78');
  paintDisc(PLAZA[0], PLAZA[1], 6.6, '#c9c0aa', '#e6dfcf');
  paintPoly([[516, 2362], [560, 2372], [568, 2410], [520, 2412]], '#8da566');
  paintDisc(550, 2542, 20, '#8da566');
  paintDisc(610, 2552, 8, '#cfc9b9', '#a99c78');
  for (const [x, z] of [[715, 2560], [690, 2470], [635, 2672]]) paintDisc(x, z, 5.5, '#cfc9b9', '#a99c78');

  // Fort of San García: low coursed rubble round an irregular bastion.
  const FORT = [[-14, -9], [-3, -15], [8, -13], [18, 0], [10, 13], [-3, 15], [-13, 10], [-17, 1]]
    .map(([u, v]) => [550 + u, 2542 + v]);
  FORT.forEach((q, i) => {
    const n = FORT[(i + 1) % FORT.length], len = dist(q, n), a = atan2(n[1] - q[1], n[0] - q[0]);
    if (i === 6) return;           // breach on the west side
    const pieces = Math.ceil(len / 4.5);
    for (let k = 0; k < pieces; k++) {
      const t0 = k / pieces, t1 = (k + 1) / pieces, cx = q[0] + (n[0] - q[0]) * (t0 + t1) / 2,
        cz = q[1] + (n[1] - q[1]) * (t0 + t1) / 2, l = len / pieces;
      const h = .7 + 1.2 * hash(cx, cz), tone = [0xb4a784, 0xa99c7c, 0xbdb292][floor(hash(cz, cx) * 3)];
      if (hash(cx + 3, cz) < .12) continue;
      add(cx, cz, () => {
        box(cx, 0, cz, l + .15, h, 1.5, tone, a);
        box(cx, h, cz, l * .6, .35, 1.2, 0x9b8f72, a)
      });
      solidBox(cx, cz, l + .15, 1.5, a, 'wall')
    }
  });
  // Bunkers of the coastal battery.
  for (const [x, z, a] of [[522, 2580, .4], [628, 2512, -.6]]) {
    add(x, z, () => {
      box(x, 0, z, 6.4, 2.4, 3.8, 0x9d9b92, a);
      box(x, 2.4, z, 6.8, .25, 4.2, 0x85847d, a);
      localFrame(x, z, a, () => box(0, .9, 1.92, 4.2, .45, .1, 0x2a2d2e))
    });
    solidBox(x, z, 6.6, 4, a, 'wall')
  }
  // Lookout tower, a concrete shaft with a deep viewing deck.
  add(610, 2552, () => {
    box(610, 0, 2552, 5, 1.2, 5, conc);
    box(610, 1.2, 2552, 2.8, 12, 2.8, 0xaaa8a0);
    box(610, 13, 2552, 7, .4, 7, darkc);
    for (const [s, t, w, d] of [[0, -3.3, 7, .16], [0, 3.3, 7, .16], [-3.3, 0, .16, 7], [3.3, 0, .16, 7]])
      box(610 + s, 13.4, 2552 + t, w, 1.1, d, 0xd0cec6);
    box(610, 1.2, 2552 + 1.43, 1.2, 2.2, .06, 0x2a2d2e)
  });
  solidBox(610, 2552, 5, 5, 0, 'wall');
  // Concrete lookouts on the headland edge, the rail on the seaward side.
  for (const [x, z, a] of [[715, 2560, 0], [690, 2470, -.6], [635, 2672, 1.57]]) {
    add(x, z, () => localFrame(x, z, a, () => {
      box(0, 0, 0, 7, .35, 5, conc);
      for (const [s, t, w, d] of [[3.4, 0, .1, 5], [0, -2.4, 7, .1], [0, 2.4, 7, .1]]) box(s, .35, t, w, 1.0, d, 0x6a7478);
      box(3.4, 1.3, 0, .16, .08, 5, 0x6a7478)
    }));
    for (const [s, t, w, d] of [[3.4, 0, .2, 5], [0, -2.4, 7, .2], [0, 2.4, 7, .2]]) {
      const c = cos(a), n = sin(a);
      solidBox(x + s * c - t * n, z + s * n + t * c, w, d, a, 'wall')
    }
  }
  // Entrance: fountain, kiosk and children's area.
  fountain(PLAZA[0], PLAZA[1], 3.4);
  kiosk(550, 2392, -.1);
  playground(500, 2445, .5);
  drinking(540, 2412); drinking(612, 2574); drinking(612, 2584);
  // Lamps and benches along the main walk.
  for (let t = 14, L = lenOf(MAIN); t < L; t += 26) {
    const [x, z, a] = along(MAIN, t);
    lamp(x + 2.9 * -sin(a), z + 2.9 * cos(a));
    if (t % 52 < 26) bench(x - 2.9 * -sin(a), z - 2.9 * cos(a), a + PI / 2)
  }
  for (let t = 8, L = lenOf(LOOP); t < L; t += 34) {
    const [x, z, a] = along(LOOP, t);
    bench(x + 2.2 * -sin(a), z + 2.2 * cos(a), a + PI / 2)
  }
  // Woodland and lawn trees.
  {
    const placed = [];
    for (let x = 436; x < 780; x += 13)
      for (let z = 2384; z < 2704; z += 13) {
        const X = x + 9 * hash(x, z), Z = z + 9 * hash(z, x);
        if (!insideRing(X, Z, HEAD.flat()) || G(X, Z) < 7 || segDist(X, Z, MAIN) < 3.4 ||
          PATHS.some(p => segDist(X, Z, p) < 2.6) || SPOTS.some(([sx, sz, r]) => hypot(X - sx, Z - sz) < r) ||
          [[715, 2560], [690, 2470], [635, 2672]].some(([sx, sz]) => hypot(X - sx, Z - sz) < 7) ||
          !offRoad(X, Z, 7) || solidAt(X, Z, 3) || hash(X, Z) < .22) continue;
        placed.push([X, Z])
      }
    for (const [X, Z] of placed) {
      const r = hash(X + 1, Z);
      if (r < .26) add(X, Z, () => palm(X, Z, 6.5 + 2.4 * hash(Z, X)));
      else add(X, Z, detail => {
        const first = frontTint.length;
        grove(X, Z, r > .8, 0, detail);
        foliageTint(first, .82, .98, .84)
      })
    }
    // Avenue palms either side of the main walk.
    for (let t = 20, L = lenOf(MAIN); t < L - 10; t += 15) {
      const [x, z, a] = along(MAIN, t);
      for (const s of [-1, 1]) {
        const X = x + s * 6.3 * -sin(a), Z = z + s * 6.3 * cos(a);
        if (G(X, Z) > 7 && !solidAt(X, Z, 2) && offRoad(X, Z, 7)) add(X, Z, () => palm(X, Z, 7 + 1.8 * hash(X, Z)))
      }
    }
    // Low planting round the fort and the plaza.
    for (let i = 0; i < 14; i++) {
      const a = i * .449, X = 550 + 23 * cos(a), Z = 2542 + 23 * sin(a);
      if (G(X, Z) > 7 && PATHS.every(p => segDist(X, Z, p) > 3)) add(X, Z, detail => { if (detail) shrub(X, 0, Z, 1.1, .9) })
    }
  }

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
  // Roundabout and junction loop of the N-350 / Calle Segismundo Moret, as in
  // city.js. The island is the ring minus the carriageway.
  island(-307, 320, 3.6, 1);
  island(-271, 325, 12, 3);

  return { park: !!park }
})();

export { centenario };
