import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, solidBox, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, cells, polygon, quad } from '../scene/world.js';
import { front } from '../scene/facades.js';
import { blockedAt, boulder, clearOfRoads, palmetto, shrub, stonePine, wildOlive } from '../scene/vegetation.js';
import { parked, parkingColors } from '../scene/streets.js';
register({ get estacionhospital() { return estacionhospital } });

// Estación de ferrocarril de Algeciras (Adif / Renfe, terminus of the
// Bobadilla-Algeciras line) and Hospital Universitario Punta de Europa
// (Avenida del Hospital, Carretera de Getares).
//
// Station. caridad.js already draws the head house, its clock tower and the
// platform canopy (OSM way 22732991, plus the mapped canopy and car-park roofs).
// This file adds what lies behind and in front of it: the yard, with five
// tracks fanning into the single line that leaves to the west, three platforms,
// buffer stops, a parked diesel unit, signals, platform furniture, the throat
// of the yard and the forecourt with its bus shelters and taxi stop. Axes of
// the roofs mapped in OpenStreetMap fix the track layout (the roofs along the
// line at the western end of the head house are the canopies of platforms 1
// and 2 and the car-park roof south of them). The line is not electrified, so
// there is no catenary. Spanish Wikipedia, 'Estación de Algeciras' (opened
// 1890, terminus, three platforms), gives the layout; the track count, the
// island platform, signals and street furniture are interpretations.
//
// Hospital. The footprints of the hospital blocks come from OpenStreetMap
// and the cadastre in city.js, with the mapped heights (6.7 m to 28.1 m).
// They are redrawn here as an institutional complex (cream render, ribbon
// windows, SAS-blue crown, roof plant and photovoltaic arrays, which the
// hospital has on its roofs and car-park shelters per the Junta de Andalucía
// energy-efficiency programme) instead of generic housing. The main
// entrance canopy, the emergency ambulance bay, car parks with solar shelters,
// the helipad and the hospital signage are added. Their exact positions are
// interpretations; no photograph or texture is bundled. Collision of the
// blocks comes from the mapped footprints in roam.js.
const estacionhospital = (() => {
  const G = (x, z) => elevation(x, z);

  // Geometry drawn in absolute world coordinates; add() would move it.
  const mine = [];
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn);
    mine.push(fn)
  }
  const gen = s => () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  };

  // ============================================================ STATION ==
  // S runs west along the yard from the buffer stops, W south across it.
  const TH = .12, C = cos(TH), SN = sin(TH);
  const O = [-833, 380], U = [-C, -SN], V = [-SN, C], AR = atan2(U[1], U[0]);
  const P = (s, w) => [O[0] + U[0] * s + V[0] * w, O[1] + U[1] * s + V[1] * w];
  const GL = (s, w) => G(...P(s, w));
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const MERGE = 12, LINE_END = 410, GAUGE = .834;
  // Tracks: lateral position, where it eases into the single line, where it starts.
  const TRACKS = [
    { w: -9, a: 200, b: 320, s0: -3 },
    { w: 8, a: 170, b: 230, s0: -3 },
    { w: 22.4, a: 170, b: 240, s0: -3 },
    { w: 39.5, a: 240, b: 380, s0: -4 },
    { w: -14, a: 165, b: 205, s0: 60, to: -9 }
  ];
  const wAt = (T, s) => T.w + ((T.to ?? MERGE) - T.w) * ease((s - T.a) / (T.b - T.a));
  const trackLine = (T, off = 0, step = 6) => {
    const out = [];
    for (let s = T.s0; s < LINE_END + step; s += step) out.push([min(s, LINE_END), wAt(T, min(s, LINE_END)) + off]);
    return out
  };
  // Platforms: s0, s1, w0, w1, canopy already modelled over 1 and 2.
  const PLATFORMS = [
    { s0: -4, s1: 195, w0: -4.5, w1: 3.5 },
    { s0: 7, s1: 100, w0: 26.3, w1: 35 },
    { s0: 2, s1: 110, w0: 12.5, w1: 18.5 }
  ];
  const PH = .32;

  // ------------------------------------------------------- yard painting --
  function paintYard(c, detail) {
    c.save();
    c.transform(U[0], U[1], V[0], V[1], O[0], O[1]);
    c.fillStyle = '#8c867b';
    c.fillRect(-2, -12.5, 180, 55.5);
    c.lineJoin = 'round';
    for (const T of TRACKS) {
      const line = trackLine(T);
      const trace = off => {
        c.beginPath();
        for (const [s, w] of line) c.lineTo(s, w + off);
      };
      c.lineCap = 'butt';
      c.strokeStyle = '#78726a';
      c.lineWidth = 4.9;
      trace(0); c.stroke();
      c.strokeStyle = '#8f8a80';
      c.lineWidth = 3.9;
      trace(0); c.stroke();
      c.setLineDash([.3, .5]);
      c.strokeStyle = '#4e483f';
      c.lineWidth = 2.75;
      trace(0); c.stroke();
      c.setLineDash([]);
      for (const off of [-GAUGE, GAUGE]) {
        c.strokeStyle = '#2f2c29';
        c.lineWidth = .22;
        trace(off); c.stroke();
        c.strokeStyle = '#9a9288';
        c.lineWidth = .11;
        trace(off); c.stroke()
      }
    }
    // Weeds and oil staining between the sleepers.
    if (detail) {
      const rnd = gen(77);
      c.fillStyle = '#6f7a4c55';
      for (let i = 0; i < 160; i++) c.fillRect(rnd() * 170, -12 + rnd() * 54, .6 + rnd() * 2.6, .4 + rnd() * .9)
    }
    c.restore()
  }

  // Platform slabs: 20 m pieces whose top follows the ground at +0.32 m.
  function platform(pl, k, detail) {
    const body = 0xb8b6ad, edge = 0xd9d6cb, yellow = 0xe0c24a;
    for (let s = pl.s0; s < pl.s1 - .01; s += 20) {
      const s1 = min(s + 20, pl.s1), m = [(s + s1) / 2, (pl.w0 + pl.w1) / 2];
      site(...P(...m), () => {
        const v = (S, W, up = PH) => { const p = P(S, W); return [p[0], GL(S, W) + up, p[1]] };
        const foot = (S, W) => { const p = P(S, W); return [p[0], GL(S, W) - .35, p[1]] };
        quad(v(s, pl.w0), v(s1, pl.w0), v(s1, pl.w1), v(s, pl.w1), body, 1.02);
        for (const [A, B, f] of [[[s, pl.w0], [s1, pl.w0], .82], [[s, pl.w1], [s1, pl.w1], .74]])
          quad(foot(...A), foot(...B), v(...B), v(...A), edge, f);
        if (s === pl.s0) quad(foot(s, pl.w0), foot(s, pl.w1), v(s, pl.w1), v(s, pl.w0), edge, .9);
        if (s1 === pl.s1) quad(foot(s1, pl.w0), foot(s1, pl.w1), v(s1, pl.w1), v(s1, pl.w0), edge, .9);
        // Yellow safety line 0.8 m from each edge, and the paler tactile strip.
        for (const w of [pl.w0 + .8, pl.w1 - .8]) {
          quad(v(s, w - .09, PH + .012), v(s1, w - .09, PH + .012), v(s1, w + .09, PH + .012), v(s, w + .09, PH + .012), yellow);
          const t = w < (pl.w0 + pl.w1) / 2 ? -.5 : .5;
          quad(v(s, w + t - .3, PH + .008), v(s1, w + t - .3, PH + .008), v(s1, w + t + .3, PH + .008), v(s, w + t + .3, PH + .008), 0xa19e94)
        }
        if (detail) for (let q = s + 2; q < s1; q += 5) {
          quad(v(q, pl.w0 + .2, PH + .006), v(q + .05, pl.w0 + .2, PH + .006), v(q + .05, pl.w1 - .2, PH + .006), v(q, pl.w1 - .2, PH + .006), 0x9d9b92)
        }
      })
    }
    // Benches, bins and, on the uncovered island, lamp posts.
    const mid = (pl.w0 + pl.w1) / 2;
    for (let s = pl.s0 + 12 + 4 * k; s < pl.s1 - 6; s += 18) {
      const p = P(s, mid);
      site(...p, () => {
        const g = GL(s, mid) + PH;
        box(...[p[0], g + .42, p[1]], 1.8, .07, .5, 0x7a5a3a, AR);
        box(...[p[0], g + .48, p[1]], 1.8, .45, .05, 0x7a5a3a, AR);
        for (const t of [-.7, .7]) { const q = P(s + t, mid); box(q[0], g, q[1], .06, .42, .45, 0x343a3d, AR) }
        const b = P(s + 2.4, mid + .3);
        box(b[0], g, b[1], .45, .8, .45, 0x2b6a42, AR)
      })
    }
    if (k === 2) for (let s = pl.s0 + 6; s < pl.s1; s += 20) {
      const p = P(s, mid);
      site(...p, () => {
        const g = GL(s, mid) + PH;
        box(p[0], g, p[1], .16, 5.6, .16, 0x5d676b);
        const h = P(s - .5, mid);
        box(h[0], g + 5.5, h[1], 1.4, .14, .4, 0xdfe0d8, AR)
      })
    }
  }
  PLATFORMS.forEach((pl, k) => platform(pl, k, true));

  // Buffer stops: concrete base, two legs and a red headstock.
  function buffer(s, w, dir = 1) {
    const p = P(s, w);
    site(...p, () => {
      const g = GL(s, w);
      box(p[0], g, p[1], 1.2, .35, 2.6, 0x8a8780, AR);
      for (const t of [-.75, .75]) {
        const q = P(s + dir * .1, w + t);
        box(q[0], g + .1, q[1], 1.3, .85, .24, 0x3c3f42, AR)
      }
      const h = P(s + dir * .75, w);
      box(h[0], g + .55, h[1], .32, .55, 2.9, 0xb3261e, AR);
      const l = P(s + dir * .75, w);
      box(l[0], g + 1.1, l[1], .34, .12, 3, 0xf0ece0, AR)
    })
  }
  for (const T of TRACKS) buffer(T.s0 - .6, T.w, -1);
  for (const T of TRACKS) if (T.s0 > 0) { /* siding: buffer faces the other way */ }

  // A two-car diesel unit standing against platform 1.
  function train(s0, w) {
    const len = 24, aw = 2.93;
    const unit = (a, k) => {
      const cs = a + len / 2, p = P(cs, w);
      site(...p, () => {
        const g = GL(cs, w);
        box(p[0], g + .6, p[1], len, 3.2, 2.9, 0xe6e8e7, AR);
        box(p[0], g + 1.0, p[1], len + .04, .85, aw, 0x7a2d6e, AR);
        box(p[0], g + 2.15, p[1], len - 1.8, .95, aw + .03, 0x1f2c34, AR);
        box(p[0], g + 3.8, p[1], len - 2, .35, 2.4, 0x9ca2a3, AR);
        for (const t of [-7, 7]) {
          const q = P(cs + t, w);
          box(q[0], g + .2, q[1], 3.4, .9, 2.3, 0x1d1f21, AR);
          const r = P(cs + t * .55, w);
          box(r[0], g + 3.95, r[1], 3.2, .55, 1.9, 0x7a8083, AR)
        }
        for (const t of [-.5, .5]) {
          const d = P(cs + t * (len - 4.4), w);
          box(d[0], g + .65, d[1], 1.6, 2.7, aw + .06, 0xcfd3d2, AR)
        }
        if (k === 0) {
          const f = P(a + .02, w);
          box(f[0], g + 1.9, f[1], .08, 1.25, 2.4, 0x141d23, AR)
        }
      })
    };
    unit(s0, 0);
    unit(s0 + len + .4, 1);
    const mid = P(s0 + len + .2, w);
    solidBox(mid[0], mid[1], len * 2 + .4, 3.1, AR)
  }
  train(3.5, 8);

  // Colour-light signals on the approach, a points cabin and a fence.
  [[132, -6.2, 1], [138, 10.4, 0], [150, 24.6, 1], [160, 42, 0], [225, -11.6, 1], [236, 15.2, 0]].forEach(([s, w, red]) => {
    const p = P(s, w);
    site(...p, () => {
      const g = GL(s, w);
      box(p[0], g, p[1], .14, 4.1, .14, 0x50565a);
      box(p[0], g + 3.3, p[1], .38, .95, .3, 0x1a1c1e, AR);
      box(p[0] + U[0] * .2, g + 3.95, p[1] + U[1] * .2, .1, .1, .1, red ? 0xd83a2e : 0x45c86a, AR);
      box(p[0] + U[0] * .2, g + 3.55, p[1] + U[1] * .2, .1, .1, .1, red ? 0x6b2d28 : 0xd3a52b, AR)
    })
  });
  {
    const p = P(215, -8.2);
    site(...p, () => {
      const g = GL(215, -8.2);
      box(p[0], g, p[1], 5, 2.9, 3.1, 0xe0ddd2, AR);
      box(p[0], g + 2.9, p[1], 5.4, .22, 3.5, 0x77736b, AR);
      box(p[0], g + .9, p[1], 1.2, 1.5, 3.14, 0x3c4a52, AR)
    });
    solidBox(p[0], p[1], 5.2, 3.3, AR)
  }

  // ----------------------------------------------------------- the hill --
  // Open ground south of the yard: thickets of wild olive and mastic with a few
  // stone pines on the crest, gathered in clumps so that the slope keeps its
  // clearings. Positions are approximate.
  {
    const r = gen(8123), hill = [[-1085, 455], [-1040, 445], [-960, 425], [-880, 428], [-845, 470], [-862, 500], [-905, 540],
      [-930, 585], [-975, 592], [-1010, 555], [-1060, 515]].flat();
    const east = [[-838, 505], [-800, 520], [-790, 560], [-808, 592], [-862, 606], [-908, 590], [-880, 545]].flat();
    const fits = (x, z, d) => (insideRing(x, z, hill) || insideRing(x, z, east)) && clearOfRoads(x, z, d) && !blockedAt(x, z, 2);
    for (let i = 0; i < 46; i++) {
      const cx = -1085 + 300 * r(), cz = 425 + 182 * r();
      if (!fits(cx, cz, 9)) continue;
      const n = 4 + floor(r() * 6), pines = r() < .3;
      for (let k = 0; k < n; k++) {
        const a = r() * 2 * PI, d = 2 + 8 * r(), x = cx + d * cos(a), z = cz + d * sin(a), q = r(), s = r();
        if (!fits(x, z, 5)) continue;
        site(x, z, detail => {
          const y = G(x, z);
          if (q < .34) (pines ? stonePine : wildOlive)(x, z, pines ? 6.5 + 3 * s : 2.8 + 1.8 * s, y, detail);
          else if (q < .82) shrub(x, y, z, .8 + .8 * s, .8 + .9 * s, detail);
          else if (q < .93) palmetto(x, y, z, .7 + .5 * s, detail);
          else boulder(x, y, z, .5 + .7 * s, detail)
        })
      }
    }
  }

  // ----------------------------------------------------------- forecourt --
  // The front of the head house faces east. Planters, benches, bollards,
  // bus shelters, a taxi stop and the station totem stand on the paving.
  const hallX = z => -795.6 + (z - 373.6) * .0531;
  const pole = (x, z, h, c = 0x4e5559, a = 0) => box(x, G(x, z), z, .13, h, .13, c, a);
  function bench(x, z, ang) {
    const g = G(x, z);
    box(x, g + .42, z, .5, .07, 1.8, 0x7a5a3a, ang);
    const o = [-sin(ang) * .22, cos(ang) * .22];
    box(x + cos(ang) * -.22, g + .5, z + sin(ang) * -.22 * 0, .06, .45, 1.8, 0x7a5a3a, ang);
    for (const t of [-.7, .7]) box(x + sin(ang) * t * 0, g, z + t * cos(ang), .45, .42, .06, 0x343a3d, ang)
  }
  function shelter(x, z, ang) {
    const g = G(x, z);
    box(x, g + 2.55, z, 2.3, .13, 5.4, 0x5b7788, ang);
    for (const t of [-2.55, 2.55]) {
      const q = [x - sin(ang) * 0, z + t * cos(ang)];
      box(q[0], g, q[1], .1, 2.55, .1, 0x474f53, ang)
    }
    box(x + cos(ang) * 1, g + .3, z, .06, 2.2, 5.3, 0xa7c2cc, ang);
    box(x + cos(ang) * .75, g + .45, z, .5, .07, 4.2, 0x6e7478, ang);
    box(x - cos(ang) * 0.6, g, z + 2.7 * cos(ang), .08, 2.9, .08, 0x1f5faa, ang)
  }
  function lamp(x, z, h = 6.4) {
    const g = G(x, z);
    box(x, g, z, .14, h, .14, 0x4a5256);
    box(x - .4, g + h - .1, z, 1, .13, .32, 0xd9dcd4)
  }
  site(-770, 404, () => {
    // Planters and bollards in front of the head house.
    for (let z = 378; z <= 412; z += 8.5) {
      const x = hallX(z) + 4.1, g = G(x, z);
      box(x, g, z, 1.3, .7, 1.8, 0xb7b3a8, 0);
      box(x, g + .7, z, 1.1, .5, 1.6, 0x4a7a38, 0)
    }
    for (let z = 376; z <= 414; z += 2.4) {
      const x = hallX(z) + 8.2;
      box(x, G(x, z), z, .22, .85, .22, 0x41464a, 0)
    }
    for (const z of [382, 391, 399, 408]) bench(hallX(z) + 6.1, z, 0);
    for (const z of [380, 396, 412]) lamp(hallX(z) + 7.6, z);
    // Station totem with the Adif green and the Renfe purple.
    const tx = -778, tz = 403.5, tg = G(tx, tz);
    box(tx, tg, tz, .6, 5.3, 1.9, 0xefede6, 0);
    box(tx, tg + 5.3, tz, .66, .32, 1.96, 0x0f7c5f, 0);
    box(tx, tg + 4.4, tz, .66, .5, 1.96, 0x7a2d6e, 0);
    box(tx + .31, tg + 3.2, tz, .02, 1.1, 1.5, 0x1f2a30, 0);
    // Taxi stop on the north leg of the drop-off loop.
    pole(-758, 384.6, 3.2, 0x4e5559);
    box(-758, G(-758, 384.6) + 3.2, 384.6, .06, .55, .55, 0x2b63ad, 0);
    // Bus stops on the loop.
    shelter(-756.5, 381.6, 0);
    shelter(-766, 422.6, 0);
  });
  // The forecourt car-hire and coach bay lines are painted in caridad.js.

  // ================================================================ HOSPITAL ==
  const HOSP = [[-438.9, 2124.6], [-397.2, 2114.2], [-419.7, 2147.1], [-377.2, 2077.5], [-312.1, 2094],
    [-400, 2109.1], [-348.8, 2104.5], [-359, 2106.9], [-361.5, 2115.2], [-373.1, 2119], [-384.7, 2140.9],
    [-371.2, 2126.3], [-374.2, 2114.5], [-436.7, 2124.1], [-426.3, 2136.9],
    // Outpatients and service wings: flat grey roofs in the orthophoto.
    [-253.5, 2092.3], [-286.5, 2160.2], [-378, 2183.5], [-352.5, 2191.9]];
  // Two long footprints west of the ring road are the solar roofs of the car park.
  const SHEDS = buildings.filter(([, p]) => abs(p[0] + 487.6) < .1 && abs(p[1] - 2071.2) < .1 || abs(p[0] + 462) < .1 && abs(p[1] - 2201.2) < .1).map(b => b[1]);
  const isHospital = p => HOSP.some(q => abs(p[0] - q[0]) < .05 && abs(p[1] - q[1]) < .05);
  const SAS = 0x2c66ad;
  const arrays = [];

  const ringAngle = p => {
    let best = 0, ang = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, d = hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
      if (d > best) { best = d; ang = atan2(p[j + 1] - p[i + 1], p[j] - p[i]) }
    }
    return ang
  };

  // Called inside add(): y values are relative to the ground at p[0], p[1] and
  // y = 0 means a foundation that reaches the terrain.
  function hospital(h, p, detail) {
    const roofTone = [0xb4b6b3, 0xaeb1b0, 0xbcbdb8][floor(abs(p[0] * 7 + p[1]) % 3)];
    const tall = h > 14;
    polygon(p, h, roofTone);
    let sign = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      sign += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    const n = Math.sign(sign);
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1], d = hypot(X - x, Z - z);
      if (d < .3) continue;
      const u = (X - x) / d, v = (Z - z) / d, light = .84 + .22 * (v - u * .65) * n;
      const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
      const band = (y, H, k, r = 0, f = light) => quad(pt(0, y, r), pt(d, y, r), pt(d, y + H, r), pt(0, y + H, r), k, f);
      if (d < 2.2) { band(0, h, 0xe6e1d6); continue }
      band(0, 1.1, 0x8d9193);
      const top = h - (tall ? 1.5 : .9), floors = max(1, Math.round((top - 1.1) / 3.4)), cols = max(1, Math.round(d / 3.5));
      front(pt(0, 1.1), pt(d, 1.1), pt(d, top), pt(0, top), 49, cols, floors, light, n > 0);
      band(top, h - top - .15, tall ? SAS : 0xe9e5da, .03, 1);
      band(h - .17, .3, 0xf1eee6, .14, 1);
      quad(pt(0, h - .17, .14), pt(d, h - .17, .14), pt(d, h - .17), pt(0, h - .17), 0xb7b2a6);
      if (detail && !low && !tall && d > 9) {
        // Ground-floor glazing of the public frontages and the grey ventilation louvres.
        const k = max(1, Math.round(d / 8));
        for (let q = 0; q < k; q++) {
          const a = d * (q + .12) / k, b = d * (q + .45) / k, c = d * (q + .6) / k, e = d * (q + .9) / k;
          front(pt(a, 1.1, .04), pt(b, 1.1, .04), pt(b, 3.6, .04), pt(a, 3.6, .04), 61, 3, 1, light, n > 0);
          quad(pt(c, 1.2, .05), pt(e, 1.2, .05), pt(e, 2.7, .05), pt(c, 2.7, .05), 0x6d7478, light)
        }
      }
    }
    // Roof plant and, on the low blocks, photovoltaic arrays.
    const flat = p.slice(), a = ringAngle(p);
    let cx = 0, cz = 0;
    for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1] }
    cx /= p.length / 2; cz /= p.length / 2;
    if (!low) {
      const rnd = gen(floor(abs(p[0] * 31 + p[1] * 17)));
      for (let k = 0; k < (tall ? 3 : 5); k++) {
        const X = cx + (rnd() - .5) * 18, Z = cz + (rnd() - .5) * 14;
        if (insideRing(X, Z, flat) && insideRing(X + 2, Z + 2, flat) && insideRing(X - 2, Z - 2, flat))
          box(X, h, Z, 2.2 + rnd() * 2, .9 + rnd() * .9, 1.6 + rnd() * 1.4, [0xc9ccc9, 0x9fa4a6, 0xd7d6cf][k % 3], a)
      }
      if (tall && insideRing(cx, cz, flat)) {
        box(cx, h, cz, 5.2, 3, 4.6, 0xd8d6cf, a);
        box(cx, h + 3, cz, 5.4, .22, 4.8, 0x8f9496, a)
      }
      if (!tall && h < 9) {
        const ca = cos(a), sa = sin(a);
        for (let w = -40; w < 40; w += 3.4) for (let s = -60; s < 60; s += 9.2) {
          const c0 = [cx + ca * s - sa * w, cz + sa * s + ca * w];
          const pts = [[0, 0], [8.4, 0], [8.4, 2.2], [0, 2.2]].map(([S, W]) => [c0[0] + ca * S - sa * W, c0[1] + sa * S + ca * W]);
          if (!pts.every(([X, Z]) => insideRing(X, Z, flat) && insideRing(X + sa * 1.2, Z - ca * 1.2, flat))) continue;
          const lo = h + .35, hi = h + .8;
          quad([pts[0][0], lo, pts[0][1]], [pts[1][0], lo, pts[1][1]], [pts[2][0], hi, pts[2][1]], [pts[3][0], hi, pts[3][1]],
            0x1b2c4e, 1.02 + .08 * sin(s * 3 + w));
        }
      }
    }
  }

  for (const p of SHEDS) {
    for (const [k, list] of solids) if (list.some(o => o.p === p)) solids.set(k, list.filter(o => o.p !== p));
    const i = 0;             // the long side comes first in both
    const j = (i + 2) % p.length, L = hypot(p[j] - p[i], p[j + 1] - p[i + 1]), u = (p[j] - p[i]) / L, v = (p[j + 1] - p[i + 1]) / L;
    const m = (i + 4) % p.length, wide = hypot(p[m] - p[j], p[m + 1] - p[j + 1]), n = Math.sign((p[m] - p[j]) * -v + (p[m + 1] - p[j + 1]) * u);
    const at = (t, w) => [p[i] + u * t - v * n * w, p[i + 1] + v * t + u * n * w], a = atan2(v, u), bays = floor(L / 15);
    for (let b = 0; b < bays; b++) {
      const t0 = b * L / bays, t1 = t0 + L / bays, c = at((t0 + t1) / 2, wide / 2);
      site(...c, detail => {
        const g = G(...c), q = (t, w, y) => { const e = at(t, w); return [e[0], g + y, e[1]] };
        const top = [q(t0 + .15, 0, 2.9), q(t1 - .15, 0, 2.9), q(t1 - .15, wide, 3.7), q(t0 + .15, wide, 3.7)];
        quad(...top, 0x1b2e52, 1.05);
        quad(...top.map(e => [e[0], e[1] - .14, e[2]]), 0x8b9194, .8);
        for (const t of [t0 + 2, t1 - 2]) { const e = at(t, wide / 2); box(e[0], G(...e), e[1], .28, 3.2, .28, 0xd5d8d6, a) }
        if (detail) for (let t = t0 + 2.5; t < t1; t += 2.5) quad(q(t, 0, 2.93), q(t + .08, 0, 2.93), q(t + .08, wide, 3.73), q(t, wide, 3.73), 0x8fa0b0, 1)
      });
      for (const t of [t0 + 2, t1 - 2]) { const e = at(t, wide / 2); solidBox(e[0], e[1], .4, .4, a, 'post') }
      for (let t = t0 + 1.25; t < t1 - 1; t += 2.5) for (const w of wide > 9 ? [2.6, wide - 2.6] : [wide / 2]) {
        const e = at(t, w), r = abs(sin(e[0] * 12.9898 + e[1] * 78.233) * 43758.5453) % 1;
        if (abs(t - t0 - 2) > 1.3 && abs(t - t1 + 2) > 1.3 && r < .72) parked(e[0], e[1], a + PI / 2 * (r < .36 ? 1 : -1), parkingColors[floor(r * 1000) % parkingColors.length])
      }
    }
  }
  const original = hub.building;
  hub.building = (h, p, detail, style) => SHEDS.includes(p) ? undefined : isHospital(p) ? hospital(h, p, detail) : original(h, p, detail, style);

  // ---- Hospital grounds: entrance, emergency bay, helipad, car parks, signs.
  const hsign = (x, z, ang) => site(x, z, () => {
    const g = G(x, z);
    box(x, g, z, .1, 3.0, .1, 0x4e5559);
    box(x, g + 2.9, z, 1.15, 1.15, .06, SAS, ang);
    const c = cos(ang), s = sin(ang), o = .045;
    for (const t of [-.26, .26]) box(x + c * t - s * o, g + 3.12, z + s * t + c * o, .1, .64, .02, 0xf4f4f0, ang);
    box(x - s * o, g + 3.42, z + c * o, .64, .1, .02, 0xf4f4f0, ang)
  });

  // The main entrance faces the ring road to the south, in front of the bay on
  // the blocks mapped as way 'Hospital' (south tip of the central block).
  const EN = { x: -415, z: 2153, a: -.24 };
  site(EN.x, EN.z, () => {
    const g = G(EN.x, EN.z), c = cos(EN.a), s = sin(EN.a);
    const roof = g + 4.9;
    box(EN.x, roof, EN.z, 22, .5, 8.6, 0xf2f0ea, EN.a);
    box(EN.x - s * 4.4, roof, EN.z + c * 4.4, 22.2, .5, .16, SAS, EN.a);
    for (const [u, v] of [[-9.5, 3.4], [-3.2, 3.4], [3.2, 3.4], [9.5, 3.4]])
      box(EN.x + c * u - s * v, g, EN.z + s * u + c * v, .5, 4.9, .5, 0xdadad4, EN.a);
    box(EN.x + s * 3.2, g + .02, EN.z - c * 3.2, 20, .06, 5.4, 0x7c7e7f, EN.a);
    for (let u = -9; u <= 9; u += 3) {
      box(EN.x + c * u - s * 6.6, g, EN.z + s * u + c * 6.6, .22, .85, .22, 0x41464a);
    }
  });
  hsign(-441, 2172, 0.22);
  hsign(-318, 2145, -.22);
  hsign(-455, 2152, -.2);
  hsign(-280, 2128, 2.9);
  hsign(-96, 2057, 2.9);
  hsign(-300, 2186, 0);

  // Emergency ambulance bay on the west face of the central block.
  const UR = { x: -439.5, z: 2097.5, a: 1.27 };
  site(UR.x, UR.z, () => {
    const g = G(UR.x, UR.z), c = cos(UR.a), s = sin(UR.a);
    box(UR.x, g + 3.9, UR.z, 14, .4, 6, 0xf0eee8, UR.a);
    box(UR.x - s * 3, g + 3.9, UR.z + c * 3, 14.1, .4, .12, 0xc4332a, UR.a);
    for (const u of [-6.5, 0, 6.5]) box(UR.x + c * u + s * 2.6, g, UR.z + s * u - c * 2.6, .4, 3.9, .4, 0xdadad4, UR.a);
    for (const [u, k] of [[-3.4, 0], [3.2, 1]]) {
      const X = UR.x + c * u + s * 1.4, Z = UR.z + s * u - c * 1.4;
      box(X, g + .45, Z, 5.4, 1.65, 2.05, 0xf4f4f1, UR.a);
      box(X, g + 2.1, Z, 3.6, .6, 1.95, 0xf4f4f1, UR.a);
      box(X, g + .8, Z, 5.45, .38, 2.07, 0xc4332a, UR.a);
      box(X, g + 2.7, Z, .4, .14, 1.6, 0x2a62d8, UR.a);
      box(X, g + .2, Z, 4.4, .45, 1.8, 0x202325, UR.a)
    }
  });
  hsign(-429.5, 2146, 1.9);

  // Helipad on the open ground by the Carretera de Getares, as in the orthophoto.
  const HP = { x: -147, z: 2146, r: 21 };
  site(HP.x, HP.z, () => {
    const g = G(HP.x, HP.z);
    for (let i = 0; i < 10; i++) {
      const a = i * PI / 5, x = HP.x + cos(a) * (HP.r + .4), z = HP.z + sin(a) * (HP.r + .4);
      box(x, g, z, .22, .35, .22, i % 2 ? 0xf0d34a : 0xf4f4f0)
    }
    const wx = HP.x + HP.r + 5, wz = HP.z - HP.r;
    box(wx, G(wx, wz), wz, .1, 5.2, .1, 0xbdbfbb);
    for (let i = 0; i < 4; i++) {
      const y = G(wx, wz) + 5.1 - i * .3, w = .75 - i * .1;
      box(wx + .45 + i * .25 - .25, y - .26, wz, .5, .26, w, i % 2 ? 0xf4f4f0 : 0xe2601f)
    }
  });
  hsign(-178, 2103, 2.9);

  // ---- Car parks with solar shelters.
  const lots = [];
  const lot = (x, z, a, bays, tag) => {
    // One row of bays 5 m deep along an aisle: v 0-5, aisle 5-8.5.
    const L = { x, z, a, bays, c: cos(a), s: sin(a), tag };
    L.pt = (u, v) => [x + L.c * u - L.s * v, z + L.s * u + L.c * v];
    lots.push(L);
    const rnd = gen(Math.round(abs(x * 3 + z)));
    const flat = [];
    for (const [u, v] of [[0, -.5], [bays * 2.5, -.5], [bays * 2.5, 9], [0, 9]]) flat.push(...L.pt(u, v));
    L.flat = flat;
    for (let i = 0; i < bays; i++) for (const row of [0]) {
      if (rnd() < .27) continue;
      const q = L.pt((i + .5) * 2.5, 2.4);
      const hit = nearest(q[0], q[1]);
      if (hit && hit.dist < hit.s.w * .5 + 2.2) continue;
      parked(q[0], q[1], a + (row ? -PI / 2 : PI / 2), parkingColors[floor(rnd() * parkingColors.length)])
    }
    // Shelters over each pair of bays: four posts, a tilted solar roof.
    for (let i = 0; i < bays; i += 2) for (const row of [0]) {
      const q = L.pt((i + 1) * 2.5, row ? 13.5 : 2.5);
      site(q[0], q[1], () => {
        const g = G(q[0], q[1]);
        const tilt = row ? -1 : 1;
        const hi = g + 3.2, lo = g + 2.6;
        const corners = [[-2.5, -2.6], [2.5, -2.6], [2.5, 2.6], [-2.5, 2.6]].map(([du, dv]) => {
          const p = L.pt((i + 1) * 2.5 + du, (row ? 13.5 : 2.5) + dv);
          return [p[0], (dv * tilt > 0 ? hi : lo) + (dv * tilt > 0 ? .0 : 0), p[1]]
        });
        quad(...corners, 0x1b2e52, 1.05);
        quad(...corners.map(c => [c[0], c[1] - .12, c[2]]), 0x6c7174, .8);
        for (const [du, dv] of [[-2.4, -2.5], [2.4, -2.5], [-2.4, 2.5], [2.4, 2.5]]) {
          const p = L.pt((i + 1) * 2.5 + du, (row ? 13.5 : 2.5) + dv);
          if (rnd() < .5 || (du > 0)) box(p[0], g, p[1], .2, dv * tilt > 0 ? 3.15 : 2.55, .2, 0xcfd2cf)
        }
      })
    }
  };
  lot(-443, 2016, -.27, 18, 'north');

  function paintLot(c, L, detail) {
    c.save();
    c.transform(L.c, L.s, -L.s, L.c, L.x, L.z);
    c.fillStyle = '#5b5e61';
    c.fillRect(-1, -.8, L.bays * 2.5 + 2, 10.2);
    c.fillStyle = '#ece6d5';
    for (let i = 0; i <= L.bays; i++) {
      c.fillRect(i * 2.5 - .05, 0, .1, 5)
    }
    c.fillRect(0, 4.95, L.bays * 2.5, .08);
    if (detail) {
      c.fillStyle = '#5ea3d2';
      c.fillRect(1.5, 1.2, 2.2, 3);
    }
    c.restore()
  }

  function paintHospital(c, detail) {
    for (const L of lots) paintLot(c, L, detail);
    // Helipad: grey apron, white ring, yellow H.
    c.save();
    c.lineWidth = 6; c.strokeStyle = '#a9a69d';
    c.beginPath(); c.moveTo(-173, 2101); c.lineTo(-158, 2128); c.stroke();
    c.translate(HP.x, HP.z);
    c.fillStyle = '#b3b0a7';
    c.beginPath(); c.arc(0, 0, HP.r + 4, 0, 2 * PI); c.fill();
    c.fillStyle = '#7d8182';
    c.beginPath(); c.arc(0, 0, HP.r + 1.2, 0, 2 * PI); c.fill();
    c.strokeStyle = '#f3f1ea';
    c.lineWidth = .8;
    c.beginPath(); c.arc(0, 0, HP.r - .6, 0, 2 * PI); c.stroke();
    c.fillStyle = '#f0d34a';
    c.fillStyle = '#f3f1ea'; c.fillRect(-1.6, -4.6, 3.2, 9.2); c.fillRect(-4.6, -1.6, 9.2, 3.2);
    c.fillStyle = '#c4332a';
    c.fillRect(-1.2, -1.4, .5, 2.8); c.fillRect(.7, -1.4, .5, 2.8); c.fillRect(-1, -.25, 2, .5);
    // Asphalt under the solar roofs.
    c.restore(); c.save();
    c.fillStyle = '#606366';
    for (const p of SHEDS) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill() }
    c.restore();
    // Drop-off aprons under the entrance and emergency canopies.
    c.save();
    c.translate(EN.x, EN.z);
    c.rotate(EN.a);
    c.fillStyle = '#7d7e7e';
    c.fillRect(-11, -4.4, 22, 10.5);
    c.fillStyle = '#e8e4d6';
    for (let i = -10; i <= 10; i += 2.5) c.fillRect(i, 4.2, .1, 1.9);
    c.restore();
    c.save();
    c.translate(UR.x, UR.z);
    c.rotate(UR.a);
    c.fillStyle = '#74777a';
    c.fillRect(-8, -3.2, 16, 8);
    c.fillStyle = '#c4332a';
    c.fillRect(-7.9, 4.2, 15.8, .25);
    c.restore()
  }

  // ----------------------------------------------------------- ground hook --
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x < -790 && x + 120 > -1270 && z < 480 && z + 120 > 330) paintYard(c, detail);
    if (x < -110 && x + 120 > -520 && z < 2230 && z + 120 > 1990) paintHospital(c, detail)
  };

  return { P, O, TRACKS, lots, mine, hospital, original, HOSP }
})();

export { estacionhospital };
