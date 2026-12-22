import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, nearest, sin } from '../core/network.js';
import { insideRing, localObstacle } from '../core/roam.js';
import { add, box, col, cylinder, polygon, quad, tri } from '../scene/world.js';
import { barrios, terrace } from '../scene/barrios.js';
import { palm } from '../scene/vegetation.js';
import { front } from '../scene/facades.js';
register({ get reinacristina() { return reinacristina } });

// Hotel Reina Cristina (Paseo de la Conferencia, Algeciras, 36.1233 N 5.4444 W).
//
// Built in 1901 for the Algeciras Gibraltar Railway Company to a design by
// Thomas Edward Collcutt, in an English colonial style with Andalusian
// touches, it housed the delegations of the 1906 Algeciras Conference. It was
// rebuilt after the 1928 fire and reopened in 1932. The long white house with
// terracotta hipped roofs stands inside a loop of the Paseo de la Conferencia
// and is surrounded by mature gardens with palms, lawns and gravel walks.
// The outline comes from the OpenStreetMap/cadastre footprint in city.js
// (the main block, the north wing and the entrance porch) and the loop road
// of the Paseo. Walls, roofs, verandas, the fountain, the low garden wall with
// gates and the palms follow public descriptions and photographs of the hotel
// (Wikipedia; Wikimedia Commons) used only as references; no photograph or
// texture is bundled. Heights, window rhythm, dormers and the garden layout are
// interpretations. Villa Smith stands in the Parque de las Acacias, 150 m to
// the north, and is not modelled here.
const reinacristina = (() => {
  const HOTEL = [-453.4, 727.3, -426.1, 734.6, -425.2, 736.6, -423.2, 737.1, -421.5, 736.3, -422.2, 738.9, -418.1, 740,
    -418.6, 741.9, -416.7, 742.4, -419.1, 750.9, -430.3, 747.9, -431, 750.7, -430, 751, -431.4, 756.1, -432.4, 755.9,
    -443, 795, -444.2, 796, -443.7, 798.9, -430.5, 802.4, -428.6, 800.3, -428.9, 798.8, -419.1, 762.5, -418.4, 762.7,
    -419.5, 766.7, -418.3, 767, -411.5, 768.8, -410.4, 764.9, -393.9, 769.4, -391.7, 777.6, -392.7, 778.9, -392.1, 780.9,
    -390, 782.3, -388.8, 781.9, -387.6, 780.1, -378, 777.3, -383.5, 759, -380.5, 747.4, -367, 733.5, -369.1, 731.3, -370,
    732.1, -374.1, 727.7, -373.2, 726.9, -375.8, 724.3, -385.3, 733.3, -423.7, 723, -423.5, 722, -450, 714.8];
  const NORTH = [-402.6, 698.3, -410.3, 695.8, -411.2, 698.7, -417.8, 696.6, -424.7, 718.7, -410.2, 722.8];
  const PORCH = [-419.1, 750.9, -416.7, 742.4, -418.6, 741.9, -418.1, 740, -422.2, 738.9, -425, 749.3];

  // The generic blocks for these footprints are replaced here. roam.js keeps
  // their footprints as solid obstacles because it reads them from city.js.
  const hit = (p, q) => abs(p[0] - q[0]) < .05 && abs(p[1] - q[1]) < .05;
  const generic = hub.building;
  hub.building = (h, p, detail, style) => {
    if (hit(p, HOTEL) || hit(p, NORTH) || hit(p, PORCH)) return;
    return generic(h, p, detail, style)
  };

  const hash = (a, b) => abs(sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
  const ringSign = p => {
    let s = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      s += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    return Math.sign(s)
  };
  // Drop vertices that make edges shorter than a few metres, so the roof
  // outline stays a clean hip. The walls keep every surveyed corner.
  function simplify(p, min = 3.2) {
    let pts = [];
    for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]);
    for (let again = true; again && pts.length > 4;) {
      again = false;
      let best = Infinity, at = -1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], d = hypot(b[0] - a[0], b[1] - a[1]);
        if (d < min && d < best) { best = d; at = i }
      }
      if (at >= 0) {
        const a = pts[at], b = pts[(at + 1) % pts.length];
        pts.splice((at + 1) % pts.length, 1);
        pts[pts.indexOf(a)] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        again = true
      }
    }
    return pts
  }
  // Offset a ring: positive moves outwards. The miter is limited.
  function offset(pts, n, t) {
    return pts.map((q, i) => {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
      const d1 = hypot(q[0] - a[0], q[1] - a[1]) || 1, d2 = hypot(b[0] - q[0], b[1] - q[1]) || 1;
      const o1 = [(q[1] - a[1]) / d1 * n, -(q[0] - a[0]) / d1 * n], o2 = [(b[1] - q[1]) / d2 * n, -(b[0] - q[0]) / d2 * n];
      const k = t / max(.5, 1 + o1[0] * o2[0] + o1[1] * o2[1]);
      return [q[0] + (o1[0] + o2[0]) * k, q[1] + (o1[1] + o2[1]) * k]
    })
  }

  // ---------------------------------------------------------- garden --
  // The garden lies inside the loop of the Paseo road. The low wall follows
  // the road at a fixed set-back.
  const LOOP = [[-453, 764], [-456, 776], [-456, 790], [-455, 801], [-452, 810], [-446, 819], [-435, 828], [-417, 836],
    [-390, 843], [-377, 844], [-364, 844], [-353, 840], [-342, 833]];
  const WALL = offset(LOOP, -1, 5.4).map(p => p.slice());
  // Make WALL's offset face the hotel: the loop runs anticlockwise on screen,
  // so ask for the side that is closer to the hotel centre.
  const CENTRE = [-405, 760];
  (() => {
    const a = offset(LOOP, 1, 5.4), b = offset(LOOP, -1, 5.4);
    const dist = r => r.reduce((s, q) => s + hypot(q[0] - CENTRE[0], q[1] - CENTRE[1]), 0);
    WALL.splice(0, WALL.length, ...(dist(a) < dist(b) ? a : b))
  })();
  const LAWN = [...WALL, [-347, 800], [-349, 772], [-368, 750], [-402, 753], [-426, 752], [-440, 758]];
  const lawnRing = LAWN.flat();
  const FOUNT = [-398, 816];

  // The wall, pillars and wrought-iron rail. Gate pillars flank the north-west
  // drive and the middle of the west side.
  const GATE_W = 5;      // wall index of the west gate
  const segs = [];
  for (let i = 0; i < WALL.length - 1; i++) {
    const [x0, z0] = WALL[i], [x1, z1] = WALL[i + 1], d = hypot(x1 - x0, z1 - z0);
    const n = max(1, Math.round(d / 5.5));
    for (let k = 0; k < n; k++) segs.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n,
      x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n, i])
  }
  const white = 0xece6d6, cream = 0xe6dcc3, CLAY = 0xc99078, timber = 0x4f6f56;

  segs.forEach(([x, z, X, Z, i], s) => {
    const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    // Pillar at the start of each bay.
    add(x, z, () => {
      const pt = (t, y, r = 0) => [x + u * t - v * r, y, z + v * t + u * r];
      const gate = i === GATE_W && s % 1 === 0 && hit([x, z], WALL[GATE_W]);
      const ph = gate ? 3.1 : 2.15;
      for (const [t, w] of [[0, .62]]) {
        box(x, 0, z, w, ph, w, white, atan2(v, u));
        box(x, ph, z, w + .16, .14, w + .16, cream, atan2(v, u));
        box(x, ph + .14, z, .38, .38, .38, 0xd8d0bd, atan2(v, u))
      }
      // Low plinth wall and an iron rail above, same height on both faces.
      quad(pt(.3, 0, -.14), pt(d - .3, 0, -.14), pt(d - .3, .85, -.14), pt(.3, .85, -.14), white, .95);
      quad(pt(.3, 0, .14), pt(d - .3, 0, .14), pt(d - .3, .85, .14), pt(.3, .85, .14), white, .8);
      quad(pt(.3, .85, -.14), pt(d - .3, .85, -.14), pt(d - .3, .85, .14), pt(.3, .85, .14), cream);
      front(pt(.3, .85, 0), pt(d - .3, .85, 0), pt(d - .3, gate ? 2.7 : 1.75, 0), pt(.3, gate ? 2.7 : 1.75, 0), 64,
        max(1, d / 2.2), 1, 1)
    });
    localObstacle([x, z, X, Z], 'wall')
  });
  // Last pillar.
  add(WALL.at(-1)[0], WALL.at(-1)[1], () => {
    box(WALL.at(-1)[0], 0, WALL.at(-1)[1], .62, 2.15, .62, white);
    box(WALL.at(-1)[0], 2.15, WALL.at(-1)[1], .78, .14, .78, cream)
  });

  // Clay tiles from the sheet of the quarters, laid down the slope from c-d to a-b.
  function tileQuad(a, b, c, d, tint, f) {
    const u = (barrios.FIRST + 48) * 128, first = hub.frontTint.length;
    const w = hypot(b[0] - a[0], b[2] - a[2]), h = hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    hub.frontQuad(a, b, c, d, hub.solidFaces, u, u + max(.3, min(66, w / 2.6)), max(.4, h / 4), 0, f * .86, f);
    const k = col(tint), t = hub.frontTint;
    for (let i = first; i < t.length; i += 3) { t[i] *= k.r; t[i + 1] *= k.g; t[i + 2] *= k.b }
  }

  // ------------------------------------------------- the main buildings --
  const EAVE = 10.5, RISE = 3.1, INSET = 3.4;
  function house(ring, key, { eave = EAVE, rise = RISE, inset = INSET, verandas = false, floors = 3, dormers = true } = {}) {
    const n = ringSign(ring), out = [];
    add(ring[0], ring[1], detail => {
      const lowLevel = elevation(ring[0], ring[1]);
      for (let i = 0; i < ring.length; i += 2) {
        const j = (i + 2) % ring.length;
        const x = ring[i], z = ring[i + 1], X = ring[j], Z = ring[j + 1], d = hypot(X - x, Z - z);
        if (d < .05) continue;
        const u = (X - x) / d, v = (Z - z) / d, light = .86 + .2 * (v - u * .65) * n;
        const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
        const band = (y, H, k, r = 0, f = 1) => quad(pt(0, y, r), pt(d, y, r), pt(d, y + H, r), pt(0, y + H, r), k, f * light);
        if (d < 1.4) { band(0, eave, cream); continue }
        const cols = max(1, Math.round(d / 3.3)), ground = 4.1;
        // Ground floor: tall sash windows. Upper floors: a second and third
        // storey of shuttered windows.
        band(0, .45, 0xb9ae98);
        front(pt(0, .45), pt(d, .45), pt(d, ground), pt(0, ground), 45 + (floor(abs(x + 3 * z)) % 2), cols, 1, light, n > 0);
        front(pt(0, ground), pt(d, ground), pt(d, eave - .2), pt(0, eave - .2), 44 + (floor(abs(x + z)) % 3), cols, floors - 1,
          light, n > 0);
        // Plinth, string course between the storeys and the cornice.
        band(.4, .1, 0xc9bfa9, .08);
        band(ground - .12, .24, white, .1);
        band(eave - .3, .32, white, .22);
        quad(pt(0, eave - .3), pt(d, eave - .3), pt(d, eave - .3, .22), pt(0, eave - .3, .22), 0x9a8f7b);
        if (detail && d > 6) {
          // White painted quoins at the corner and pilasters between the bays.
          for (const t of [0, d - .5]) quad(pt(t, 0, .06), pt(t + .5, 0, .06), pt(t + .5, eave - .3, .06), pt(t, eave - .3, .06), white, light);
        }
        out.push({ x, z, X, Z, d, u, v, pt, light, i });
      }
      // Hipped roof over the simplified outline, with a slight overhang.
      const ps = simplify(ring), eaves = offset(ps, n, .6), top = offset(ps, n, -inset);
      for (let a = 0; a < ps.length; a++) {
        const b = (a + 1) % ps.length, e0 = eaves[a], e1 = eaves[b], t0 = top[a], t1 = top[b];
        const dx = ps[b][0] - ps[a][0], dz = ps[b][1] - ps[a][1], dl = hypot(dx, dz) || 1;
        const f = .84 + .24 * ((dz / dl) - (dx / dl) * .65) * n;
        tileQuad([e0[0], eave - .1, e0[1]], [e1[0], eave - .1, e1[1]], [t1[0], eave + rise, t1[1]], [t0[0], eave + rise, t0[1]], CLAY, f);
        // Roof edge board and the shadow line under it.
        quad([e0[0], eave - .1, e0[1]], [e1[0], eave - .1, e1[1]], [e1[0], eave - .38, e1[1]], [e0[0], eave - .38, e0[1]], 0xd8cfba, f)
      }
      terrace(top.flat(), eave + rise, 0xc08a70);
      // A flat ridge cap just above the inner ring.
      for (let a = 0; a < top.length; a++) {
        const b = (a + 1) % top.length;
        quad([top[a][0], eave + rise, top[a][1]], [top[b][0], eave + rise, top[b][1]], [top[b][0], eave + rise + .28, top[b][1]],
          [top[a][0], eave + rise + .28, top[a][1]], 0xa9674c, .85)
      }
      // Dormers on the long, street-facing edges, and chimneys.
      if (dormers) for (const F of out.filter(o => o.i >= 0 && o.d > 9)) {
        const count = floor(F.d / 7);
        for (let k = 0; k < count; k++) {
          const t = F.d * (k + .5) / count, q = 1.1, y = eave - .1 + rise * q / inset;
          const c = F.pt(t, y, -q), w = .85;
          const a = F.pt(t - w, y, -q), b = F.pt(t + w, y, -q);
          const a2 = F.pt(t - w, y + 1.35, -q - .1), b2 = F.pt(t + w, y + 1.35, -q - .1);
          front(a, b, b2, a2, 44, 1, 1, F.light, n > 0);
          const ra = F.pt(t - w - .15, y + 1.35, -q - .1), rb = F.pt(t + w + .15, y + 1.35, -q - .1), rc = F.pt(t, y + 2.05, -q - .1);
          tri(ra, rb, rc, white, F.light);
          // cheeks of the dormer
          for (const s of [-w, w]) quad(F.pt(t + s, y, -q), F.pt(t + s, y + 1.35, -q - .1), F.pt(t + s, y + 1.35, -q - 1.4),
            F.pt(t + s, y, -q - 1.4), 0xcfc6b0, .8);
          quad(F.pt(t - w - .15, y + 1.35, -q - .1), F.pt(t + w + .15, y + 1.35, -q - .1), F.pt(t + w + .15, y + 1.7, -q - 1.5),
            F.pt(t - w - .15, y + 1.7, -q - 1.5), 0xa05a42, F.light * .9);
          void c
        }
      }
      if (detail && out.length) {
        // Four brick chimneys on the ridge ring.
        for (let c = 0; c < min(5, top.length); c++) {
          const q = top[(c * 2 + 1) % top.length];
          box(q[0], eave + rise - .1, q[1], 1.1, 3, 1.1, 0xb46a4d);
          box(q[0], eave + rise + 2.9, q[1], 1.3, .22, 1.3, 0xd7cfbb);
          for (const o of [-.3, .3]) box(q[0] + o, eave + rise + 3.12, q[1], .3, .4, .3, 0x7a3f2d)
        }
      }
      // Timber verandas on the garden sides: posts, a rail and a lean-to roof.
      if (verandas) for (const F of out) {
        if (F.d < 9) continue;
        const mid = F.pt(F.d / 2, 0, 5.5);
        if (!insideRing(mid[0], mid[2], lawnRing)) continue;
        const depth = 2.6, bays = max(2, Math.round(F.d / 3.4));
        const yR = 3.5;
        for (let b = 0; b <= bays; b++) {
          const t = F.d * b / bays, p = F.pt(t, 0, depth);
          for (const [dx, dz] of [[-.07, -.07], [.07, -.07], [.07, .07], [-.07, .07]].map(([m, k]) => [m, k]))
            void dx, dz;
          box(p[0], 0, p[2], .17, yR - .05, .17, white, atan2(F.v, F.u))
        }
        // Balustrade between the posts and the lean-to roof.
        front(F.pt(0, .45, depth), F.pt(F.d, .45, depth), F.pt(F.d, 1.35, depth), F.pt(0, 1.35, depth), 64, bays * 1.5, 1, F.light);
        tileQuad(F.pt(-.1, yR, depth + .2), F.pt(F.d + .1, yR, depth + .2), F.pt(F.d + .1, yR + .55, 0), F.pt(-.1, yR + .55, 0), CLAY, F.light);
        quad(F.pt(-.1, yR, depth + .2), F.pt(F.d + .1, yR, depth + .2), F.pt(F.d + .1, yR - .28, depth + .2),
          F.pt(-.1, yR - .28, depth + .2), white, F.light);
        quad(F.pt(0, .06, depth), F.pt(F.d, .06, depth), F.pt(F.d, .06, 0), F.pt(0, .06, 0), 0xb8ad97)
      }
    });
    void key
  }

  house(HOTEL, 'hotel', { verandas: true });
  house(NORTH, 'north', { eave: 9.4, rise: 2.6, inset: 3, dormers: false });

  // The entrance porch: a white portico with slim columns, flat roof and
  // balustrade, in front of the west door.
  add(PORCH[0], PORCH[1], detail => {
    const n = ringSign(PORCH);
    const H = 3.7;
    for (let i = 0; i < PORCH.length; i += 2) {
      const j = (i + 2) % PORCH.length, x = PORCH[i], z = PORCH[i + 1], X = PORCH[j], Z = PORCH[j + 1], d = hypot(X - x, Z - z);
      if (d < .4) continue;
      const u = (X - x) / d, v = (Z - z) / d, light = .86 + .2 * (v - u * .65) * n;
      const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
      quad(pt(0, H, .5), pt(d, H, .5), pt(d, H + .4, .5), pt(0, H + .4, .5), white, light);
      quad(pt(0, H - .35, .3), pt(d, H - .35, .3), pt(d, H, .5), pt(0, H, .5), 0xcfc7b3, light * .85);
      if (d > 3) {
        const m = max(2, Math.round(d / 2.6));
        for (let k = 0; k <= m; k++) {
          const p = pt(d * k / m, 0, .25);
          box(p[0], 0, p[2], .3, H - .3, .3, white, atan2(v, u))
        }
        front(pt(0, H + .4, .5), pt(d, H + .4, .5), pt(d, H + 1.2, .5), pt(0, H + 1.2, .5), 64, m * 1.4, 1, light)
      }
    }
    terrace(PORCH, H + .4, 0xd8cfbd);
    polygon(PORCH, .12, 0xcfc8b5)
  });

  // ------------------------------------------------------- garden props --
  // Fountain: a stone basin on three tiers with a small jet.
  add(FOUNT[0], FOUNT[1], () => {
    const [x, z] = FOUNT;
    cylinder(x, z, 0, 3.4, .72, 0xd7ceb6, 20);
    cylinder(x, z, .72, 3.0, .05, 0x6d9fae, 20);
    cylinder(x, z, 0, .55, 1.5, 0xd7ceb6, 10);
    cylinder(x, z, 1.5, 1.5, .26, 0xd7ceb6, 14);
    cylinder(x, z, 1.76, 1.25, .04, 0x78a8b6, 14);
    cylinder(x, z, 1.5, .18, 1.6, 0xd7ceb6, 8);
    cylinder(x, z, 3.1, .55, .18, 0xd7ceb6, 10)
  });
  // Palms and ornamental trees in the lawn, a few metres inside the wall.
  const taken = [];
  const plant = (x, z, h, r = 3) => {
    if (!insideRing(x, z, lawnRing) || insideRing(x, z, HOTEL) || taken.some(([X, Z, R]) => hypot(x - X, z - Z) < r + R)) return;
    if (hypot(x - FOUNT[0], z - FOUNT[1]) < 7) return;
    if ((nearest(x, z)?.dist ?? 99) < 3.5) return;
    taken.push([x, z, r]);
    add(x, z, () => palm(x, z, h))
  };
  for (let i = 0; i < WALL.length; i++) {
    const a = WALL[i], b = WALL[min(WALL.length - 1, i + 1)];
    const d = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d;
    // inward normal points to the hotel
    let nx = v, nz = -u;
    if (hypot(a[0] + nx - CENTRE[0], a[1] + nz - CENTRE[1]) > hypot(a[0] - nx - CENTRE[0], a[1] - nz - CENTRE[1])) { nx = -nx; nz = -nz }
    for (const k of [.25, .75]) {
      const t = d * k, x = a[0] + u * t + nx * (3.6 + 1.6 * hash(i, k)), z = a[1] + v * t + nz * (3.6 + 1.6 * hash(k, i));
      plant(x, z, 8 + 4 * hash(i, 7 * k), 3.2)
    }
  }
  for (const [x, z, h] of [[-437, 770, 11], [-440, 790, 9.5], [-424, 812, 12], [-372, 798, 10], [-360, 818, 11.5],
    [-414, 788, 8.4], [-404, 800, 7.6], [-378, 810, 9], [-352, 790, 10.2], [-364, 770, 9.4], [-390, 830, 8.6]]) plant(x, z, h, 2.6);
  // Low clipped hedges framing the fountain, in four arcs.
  add(FOUNT[0], FOUNT[1], detail => {
    const [x, z] = FOUNT, r = 9.4;
    for (let k = 0; k < 16; k++) {
      if (k % 4 === 0) continue;
      const a0 = k * PI / 8, a1 = (k + 1) * PI / 8;
      const A = [x + r * cos(a0), z + r * sin(a0)], B = [x + r * cos(a1), z + r * sin(a1)];
      const dx = B[0] - A[0], dz = B[1] - A[1], l = hypot(dx, dz), c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      box(c[0], 0, c[1], l + .05, .75, .75, 0x4f7437, atan2(dz, dx))
    }
    if (detail) for (let k = 0; k < 8; k++) {
      const a = (k + .5) * PI / 4, px = x + 12.5 * cos(a), pz = z + 12.5 * sin(a);
      if (!insideRing(px, pz, lawnRing)) continue;
      box(px, 0, pz, 1.7, .5, .6, 0xd2c9b3, a + PI / 2)
    }
  });

  // ------------------------------------------------------------ ground --
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > -330 || x + 120 < -470 || z > 850 || z + 120 < 730) return;
    c.save();
    // Lawn, with the gravel loop and paths drawn over it.
    c.fillStyle = '#7f9a57';
    c.beginPath();
    LAWN.forEach(([X, Z], i) => i ? c.lineTo(X, Z) : c.moveTo(X, Z));
    c.closePath();
    c.fill();
    c.fillStyle = '#738f4d';
    for (let Z = floor(740 / 3) * 3; Z < 850; Z += 3) for (let X = -460; X < -335; X += 3) {
      if ((floor(X / 3) + floor(Z / 3)) % 2 || !insideRing(X + 1.5, Z + 1.5, lawnRing) || insideRing(X + 1.5, Z + 1.5, HOTEL)) continue;
      c.fillRect(X, Z, 3.04, 3.04)
    }
    c.lineCap = c.lineJoin = 'round';
    const path = (pts, w, col) => {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      pts.forEach(([X, Z], i) => i ? c.lineTo(X, Z) : c.moveTo(X, Z)); c.stroke()
    };
    const walks = [
      [[-440, 758], [-444, 772], [-445, 792], [-440, 808], [-428, 820], [-410, 828], [-392, 832], [-372, 830], [-356, 822], [-350, 805]],
      [[-411, 770], [-406, 786], [-399, 805]],
      [[-381, 778], [-376, 795], [-368, 812]],
      [[-425, 804], [-416, 812], [-404, 814]],
      [[-445, 772], [-451, 770]]
    ];
    for (const w of walks) { path(w, 3.1, '#b7a37e'); path(w, 2.6, '#d3c29a') }
    // The ring round the fountain.
    c.strokeStyle = '#b7a37e'; c.lineWidth = 3.1;
    c.beginPath(); c.arc(FOUNT[0], FOUNT[1], 7.2, 0, PI * 2); c.stroke();
    c.strokeStyle = '#d3c29a'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(FOUNT[0], FOUNT[1], 7.2, 0, PI * 2); c.stroke();
    // Paved apron and forecourt in front of the porch.
    c.fillStyle = '#c8bda7';
    c.beginPath();
    for (const [X, Z] of [[-425, 737], [-414, 737], [-414, 752], [-428, 752], [-433, 746]]) c.lineTo(X, Z);
    c.closePath(); c.fill();
    // Terrace walk along the garden front of the house.
    path([[-428, 804], [-420, 796], [-412, 790]], 2.2, '#cfc3a8');
    c.restore()
  };

  return { HOTEL, WALL, LAWN, FOUNT }
})();

export { reinacristina };
