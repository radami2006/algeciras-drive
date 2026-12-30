import { register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { box, cylinder, polygon, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { planOf } from '../scene/barrios.js';
import { arch, find, models } from './campohitos.js';
register({ get losbarrioshitos() { return losbarrioshitos } });

// Los Barrios: public buildings and the bullring, one by one. Plans from
// OpenStreetMap, heights from the LiDAR of the PNOA (Instituto Geografico
// Nacional, CC BY 4.0), fronts by eye from Google Street View (images of 2014
// to 2025), for reference only. The number of windows and the sides that no
// street sees are approximate.
const TILE = 0x9d5d42, GLASS = 0x2b3b46, IRON = 0x23282a, STONE = 0xcdb68c, WOOD = 0x55392a;
const counts = { models: 0, missing: [] };
const own = (x, z, draw) => { const hit = find(x, z); if (!hit) { counts.missing.push([x, z]); return } models.set(hit[1], draw); counts.models++ };

// The ring moved inwards by k; corners keep to the bisector.
function inset(p, k) {
  const n = p.length / 2, q = []; let t = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; t += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1] }
  const g = Math.sign(t), inward = i => { const j = (i + 1) % n, X = p[2 * j] - p[2 * i], Z = p[2 * j + 1] - p[2 * i + 1], d = hypot(X, Z) || 1; return [-Z / d * g, X / d * g] };
  for (let i = 0; i < n; i++) { const a = inward((i + n - 1) % n), b = inward(i), m = max(.4, 1 + a[0] * b[0] + a[1] * b[1]); q.push(p[2 * i] + (a[0] + b[0]) / m * k, p[2 * i + 1] + (a[1] + b[1]) / m * k) }
  return q
}
// Roof of tiles that rises from the eaves to a flat top.
function tiled(p, H, k, rise, color = TILE, over = .45) {
  const a = inset(p, -over), b = inset(p, k), n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = a[2 * i], z = a[2 * i + 1], X = a[2 * j], Z = a[2 * j + 1], d = hypot(X - x, Z - z) || 1, f = .84 + .2 * ((Z - z) / d * .5 - (X - x) / d * .4);
    quad([x, H, z], [X, H, Z], [b[2 * j], H + rise, b[2 * j + 1]], [b[2 * i], H + rise, b[2 * i + 1]], color, f);
    quad([x, H - .16, z], [X, H - .16, Z], [X, H, Z], [x, H, z], 0xe6dcc6, f); quad([x, H - .16, z], [X, H - .16, Z], [p[2 * j], H - .16, p[2 * j + 1]], [p[2 * i], H - .16, p[2 * i + 1]], 0xcfc6b2, .7)
  }
  polygon(b, H + rise, color)
}
// Walls in one piece from corner to corner, with windows by bays and floors.
// H, floors, wall, trim; base: colour and height of the plinth; bay; win: 'arch',
// 'band' or plain; frame: colour round the windows; corner: stone at the corners;
// rail: balconies above the first floor of the sides over 8 m; roof: 'tile' or a
// colour; more(at, edge, detail, f): what only one side has.
function raise(o) {
  return (h, p, detail, style) => {
    const plan = planOf(h, p, style), base = elevation(p[0], p[1]), H = o.H ?? h, F = H / o.floors;
    plan.edges.forEach((e, k) => {
      if (e.kind === 'none') return;
      const { x, z, X, Z, d, u, v, nx, nz } = e, f = .84 + .2 * (nz * .8 - nx * .5), at = (s, y, r) => [x + u * s + nx * r, y, z + v * s + nz * r];
      const foot = min(0, elevation(x, z) - base, elevation(X, Z) - base) - .8, street = max(elevation(x, z), elevation(X, Z)) - base;
      const panel = (s, S, y, Y, r, c, q = f) => quad(at(s, y, r), at(S, y, r), at(S, Y, r), at(s, Y, r), c, q);
      panel(0, d, foot, H, 0, o.wall);
      if (e.kind === 'hidden' || e.kind === 'party' && e.from > H - 2) return;
      if (o.base) panel(0, d, foot, street + (o.high ?? 1), .04, o.base);
      if (detail && o.lines) for (let j = 1; j < o.floors; j++) panel(0, d, j * F - .1, j * F + .1, .08, o.lines);
      if (detail && o.corner) for (const s of [0, d - .55]) for (let y = 0; y < H - .5; y += .62) panel(s + (floor(y / .62) % 2 ? 0 : s ? .16 : 0), s + (floor(y / .62) % 2 ? .55 : s ? .55 : .39), y, y + .56, .06, o.corner);
      const cut = o.more?.(at, e, detail, f, panel, H);
      if (d < 2.6 || o.win === 'none' || cut === true) return;
      const bay = o.bay ?? 3.3, n = max(1, floor((d - .8) / bay)), step = d / n;
      for (let j = 0; j < o.floors; j++) {
        const y = j * F, tall = o.tall?.[j] ?? 1.5, sill = y + (o.sill?.[j] ?? 1), wide = o.wide?.[j] ?? 1.1;
        if (sill + tall < street + .5) continue;
        if (o.win === 'band') { panel(.6, d - .6, sill, sill + tall, .05, GLASS, 1.1); if (detail) for (let s = .6; s < d - .5; s += 1.5) panel(s - .05, s + .05, sill, sill + tall, .08, 0xe9e6dc); continue }
        for (let i = 0; i < n; i++) {
          const s = (i + .5) * step;
          if (cut && s > cut[0] && s < cut[1] && y < cut[2]) continue;
          const w = wide / 2, round = o.win === 'arch' && (!o.square || !o.square.includes(j)), rise = round ? w : 0, fan = (r, R, c) => { for (let q = 0; q < 6; q++) { const a = q * PI / 6, b = a + PI / 6; tri(at(s, sill + tall - w, r), at(s + R * cos(a), sill + tall - w + R * sin(a), r), at(s + R * cos(b), sill + tall - w + R * sin(b), r), c, f) } };
          if (o.frame) { panel(s - w - .16, s + w + .16, sill - .16, sill + tall - rise + (round ? 0 : .18), .05, o.frame); if (round) fan(.05, w + .16, o.frame) }
          panel(s - w, s + w, sill, sill + tall - rise, .08, GLASS, 1.1); if (round) fan(.08, w, GLASS);
          if (!detail) continue;
          panel(s - .03, s + .03, sill, sill + tall - (round ? .1 : 0), .1, 0xe9e6dc); panel(s - w, s + w, sill + tall * .55, sill + tall * .55 + .05, .1, 0xe9e6dc);
          if (o.rail && j && d > 8) {
            const g = y + .12, W = w + .3; quad(at(s - W, g, 0), at(s + W, g, 0), at(s + W, g, .6), at(s - W, g, .6), 0xd8cfba); panel(s - W, s + W, g - .14, g, .6, 0xd8cfba);
            panel(s - W, s + W, g + .95, g + 1.02, .6, IRON); for (let q = -W; q <= W; q += low ? .5 : .22) panel(s + q, s + q + .03, g, g + 1, .6, IRON)
          }
        }
      }
    });
    if (o.roof === 'tile') tiled(p, H, o.deep ?? 2.6, o.rise ?? 1, o.tone); else {
      const b = inset(p, .25), n = p.length / 2;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad([p[2 * i], H, p[2 * i + 1]], [p[2 * j], H, p[2 * j + 1]], [b[2 * j], H, b[2 * j + 1]], [b[2 * i], H, b[2 * i + 1]], o.trim ?? 0xd8d0c0, 1.05); quad([b[2 * i], H - .7, b[2 * i + 1]], [b[2 * j], H - .7, b[2 * j + 1]], [b[2 * j], H, b[2 * j + 1]], [b[2 * i], H, b[2 * i + 1]], o.wall, .8) }
      polygon(b, H - .7, o.roof ?? 0xb7a594)
    }
    o.top?.(p, H, detail, plan)
  }
}
const WHITE = 0xf6f3ea;

// --------------------------------------------------------------- ayuntamiento
// Three white floors with frames and corners of stone, iron balconies and a
// carved portal between columns in the middle of the front.
own(-4790, -6186, raise({
  H: 9.7, floors: 3, wall: WHITE, base: 0xc2ab84, high: .8, frame: STONE, corner: STONE, lines: 0xd9c7a2, rail: true, bay: 3.1, tall: [1.9, 2.1, 1.7], sill: [.9, .25, .6], wide: [1.1, 1.1, 1], roof: 'tile', deep: 3.4, rise: 1.5,
  more: (at, e, detail, f, panel) => {
    if (!(e.nx > .7 && e.d > 15)) return;
    const s = e.d / 2, C = 0xbda276;
    panel(s - 2.5, s + 2.5, -.2, 9.5, .14, STONE); panel(s - 1.15, s + 1.15, -.2, 2.9, .2, WOOD); panel(s - .02, s + .02, 0, 2.9, .22, 0x2a1b12);
    for (const q of [-1.9, 1.9]) for (const [y, H] of [[0, 3.3], [3.9, 2.9]]) { const c = at(s + q, 0, .5); cylinder(c[0], c[2], y, .2, H, C, detail ? 9 : 5) }
    for (const [y, r] of [[3.3, .8], [6.8, .7]]) { panel(s - 2.6, s + 2.6, y, y + .5, r, C); quad(at(s - 2.6, y + .5, 0), at(s + 2.6, y + .5, 0), at(s + 2.6, y + .5, r), at(s - 2.6, y + .5, r), C, 1.1); quad(at(s - 2.6, y, 0), at(s + 2.6, y, 0), at(s + 2.6, y, r), at(s - 2.6, y, r), C, .65) }
    panel(s - .8, s + .8, 4, 6.4, .2, GLASS, 1.1); panel(s - .75, s + .75, 7.5, 9, .2, 0xa98d60); panel(s - .4, s + .4, 7.7, 8.8, .24, 0xe0d2ae);
    if (detail) for (let q = -1.6; q <= 1.6; q += .2) panel(s + q, s + q + .03, 3.9, 4.8, .78, IRON);
    // Flags on slanting poles.
    [[0xc8452f, 0xe8c33c], [0x2f7d46, 0xf4f2ea], [0x2c5fae, 0xe8c33c]].forEach(([k, c], i) => { const q = s + (i - 1) * .9, a = at(q, 5, .8), b = at(q, 6.5, 1.9); quad(a, b, [b[0], b[1] + .06, b[2]], [a[0], a[1] + .06, a[2]], 0xd8d8d0); for (let j = 0; j < 3; j++) { const y = 6.4 - j * .42; quad(at(q, y, 1.85), at(q + .5, y - .5, 1.2), at(q + .5, y - .92, 1.2), at(q, y - .42, 1.85), j === 1 ? c : k) } });
    return [s - 2.6, s + 2.6, 99]
  }
}));
// Its courtyard, under a pyramid of glass.
own(-4763, -6172, (h, p) => {
  const q = [[-4768, -6184], [-4760.4, -6180.6], [-4763.4, -6173], [-4771, -6176.4]], y = 11, c = [-4765.8, 13.6, -6178.6];
  q.forEach((a, i) => { const b = q[(i + 1) % 4]; quad([a[0], 9.6, a[1]], [b[0], 9.6, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], WHITE, .9); tri([a[0], y, a[1]], [b[0], y, b[1]], c, 0xb9cdd2, [.85, 1.05, 1.1, .9][i]) })
});
// The bar beside it: a row of arched windows over the terrace, tiled eaves.
own(-4771, -6162, raise({ H: 6.7, floors: 2, wall: WHITE, base: 0x3a3d40, high: .5, win: 'arch', square: [0], bay: 2.7, wide: [1.6, 1.25], tall: [2, 1.7], sill: [.6, .9], roof: 'tile', deep: 3.4, rise: 1.3,
  more: (at, e, detail, f) => { if (e.nx < .5) return; quad(at(0, 3.5, 0), at(e.d, 3.5, 0), at(e.d, 3, 1.1), at(0, 3, 1.1), TILE, 1); quad(at(0, 2.95, 1.1), at(e.d, 2.95, 1.1), at(e.d, 3, 1.1), at(0, 3, 1.1), 0xe6dcc6) } }));
own(-4736, -6172, raise({ H: 9.7, floors: 3, wall: WHITE, base: 0xd8b8a0, high: .8, frame: 0xdf9c84, lines: 0xdf9c84, rail: true, bay: 3.4, tall: [2, 2, 1.6], sill: [.7, .25, .8], roof: 'tile', deep: 2.8, rise: 1.1 }));

// ----------------------------------------- avenida Jose Chamizo and Hercules
// Local police: arched windows in pairs over big glazed ones, a chequered band
// of blue tiles between them and blue pilasters.
own(-4627, -5863, raise({ H: 7, floors: 2, wall: 0xf7f2df, base: 0xd8a46c, high: .6, win: 'arch', square: [0], bay: 2.6, wide: [2, 1.05], tall: [2, 1.9], sill: [.8, .9], roof: 0xa9705c, trim: 0xf2ead2,
  more: (at, e, detail, f, panel) => {
    if (e.kind === 'party' || e.d < 6) return;
    const B = 0x3f62b4; panel(0, e.d, 3.35, 3.85, .03, 0xf7f6f0);
    const n = detail ? floor(e.d / .5) : 0; for (let i = 0; i < n; i++) panel(i * .5, i * .5 + .25, i % 2 ? 3.35 : 3.6, i % 2 ? 3.6 : 3.85, .05, B), panel(i * .5 + .25, i * .5 + .5, i % 2 ? 3.6 : 3.35, i % 2 ? 3.85 : 3.6, .05, 0x7f9ad6);
    for (const s of [0, e.d - .5]) panel(s, s + .5, 0, 7, .09, B)
  } }));
// Two kiosks and the corner house of the plaza.
own(-4724, -5853, raise({ H: 3.1, floors: 1, wall: WHITE, base: 0x9c4a38, high: 1, bay: 1.5, wide: [1.3], tall: [1.05], sill: [1.25], frame: 0xffffff, roof: 'tile', deep: 3.2, rise: 1.7, tone: 0x8f553c }));
own(-4728.6, -5845, raise({ H: 2.9, floors: 1, wall: 0xf0e6cc, base: 0x9c4a38, bay: 2, wide: [1.5], tall: [1.1], sill: [1.1], roof: 'tile', deep: 1.9, rise: 1.2 }));
own(-4739, -5900, raise({ H: 6.7, floors: 2, wall: WHITE, base: 0xa85f44, high: .9, frame: 0xffffff, corner: 0xa85f44, rail: true, bay: 3, tall: [2, 2], sill: [.6, .25], roof: 'tile', deep: 3, rise: 1.4 }));

// --------------------------------------------------------- schools and pavilions
own(-4438, -5530, raise({ H: 12.4, floors: 3, wall: 0xc9a078, base: 0xf3f1ea, high: 3.6, bay: 4.2, wide: [3, 3, 3], tall: [1.4, 1.3, 1.3], sill: [1.3, 1.3, 1.3], frame: 0xf3f1ea, roof: 'tile', deep: 4, rise: 1.7 }));
own(-4400, -5820, raise({ H: 6.7, floors: 2, wall: WHITE, base: 0x9a9c9a, high: 1.1, lines: 0xa7a9a6, bay: 3.8, wide: [2.6, 2.6], tall: [1.4, 1.4], roof: 0xb4aea4 }));
own(-4260, -6395, raise({ H: 6.7, floors: 2, wall: WHITE, base: 0x8d9896, high: .8, win: 'band', tall: [1.3, 1.3], sill: [1.3, 1.2], roof: 0x9b9d9d }));

// A big hall: low wall of one colour, the rest of another, a shallow roof of
// sheet with bands of skylights across it.
const shed = o => (h, p, detail, style) => {
  const base = elevation(p[0], p[1]), H = o.H ?? h, { edges, box: q } = planOf(h, p, style);
  for (const { x, z, X, Z, d, u, v, nx, nz, kind } of edges) {
    if (kind === 'none') continue;
    const f = .84 + .2 * (nz * .8 - nx * .5), at = (s, y, r) => [x + u * s + nx * r, y, z + v * s + nz * r], foot = min(0, elevation(x, z) - base, elevation(X, Z) - base) - .8, panel = (s, S, y, Y, r, c) => quad(at(s, y, r), at(S, y, r), at(S, Y, r), at(s, Y, r), c, f);
    panel(0, d, foot, H, 0, o.wall); if (o.low) panel(0, d, foot, o.at, .05, o.low); panel(-.1, d + .1, H - .35, H + .25, .12, o.edge ?? 0xe8e6de);
    if (d < 8) continue;
    if (detail) for (let s = 6; s < d - 2; s += 6) panel(s - .2, s + .2, foot, H - .35, .1, o.rib ?? o.wall);
    if (o.glass) panel(1.5, d - 1.5, H - o.glass - .8, H - .8, .06, 0x5d7480);
    if (d > 25) { panel(d / 2 - 1.8, d / 2 + 1.8, 0, 2.7, .1, 0x3f4a4c); panel(d / 2 - 2.6, d / 2 + 2.6, 2.7, 2.95, 1.2, o.rib ?? 0xd8d4c8) }
  }
  polygon(p, H + .15, o.roof);
  if (o.sky) localFrame(q.cx, q.cz, q.a, () => { const n = floor(q.len / 4.6), t = q.len / n; for (let i = 0; i < n; i++) { const x = -q.len / 2 + (i + .5) * t; quad([x - .55, H + .2, -q.dep / 2 + .8], [x + .55, H + .2, -q.dep / 2 + .8], [x + .55, H + .2, q.dep / 2 - .8], [x - .55, H + .2, q.dep / 2 - .8], o.sky) } })
};
own(-4155, -6146, shed({ H: 11.4, wall: 0xe3cda4, low: 0x7d8274, at: 4.6, roof: 0xeceae4, sky: 0xb79c74, rib: 0xd3ba8e, edge: 0xf2efe6 }));
own(-4259, -6237, shed({ H: 9.7, wall: 0xe8e4d8, low: 0x8e8f88, at: 2.4, roof: 0xe2dfd8, glass: 1.4 }));
own(-4100, -6345, shed({ H: 9.7, wall: 0xf0eee8, roof: 0xe9e7e2, rib: 0xd6d8d8, sky: 0xd4d9da }));
own(-4175, -6180, (h, p, detail) => {
  // Stand of the football ground: five steps under a blue sheet.
  const [ax, az, , , , , bx, bz] = p, L = hypot(p[4] - p[2], p[5] - p[3]);
  const mx = (p[0] + p[2] + p[4] + p[6]) / 4, mz = (p[1] + p[3] + p[5] + p[7]) / 4;
  localFrame(mx, mz, atan2(p[5] - p[3], p[4] - p[2]), () => {
    // The pitch is on the +z side of this frame.
    for (let i = 0; i < 5; i++) box(0, -.4, 2.6 - i * 1.15, L, .9 + i * .42, 1.2, i % 2 ? 0xd3cec2 : 0xc2bcb0);
    box(0, 0, -3, L, 5, .25, 0xe9e5da); quad([-L / 2, 4.6, 3.4], [L / 2, 4.6, 3.4], [L / 2, 5.4, -3.2], [-L / 2, 5.4, -3.2], 0x86a3b2);
    for (let i = 0; i <= 6; i++) box((i / 6 - .5) * (L - 1), 0, .8, .16, 4.9, .16, 0xe9e5da)
  })
});
own(-4304, -6171, raise({ H: 3.2, floors: 1, wall: 0xe0a24c, base: 0xa89474, high: 1, bay: 2.6, wide: [1.4], tall: [1.3], sill: [1.2], roof: 'tile', deep: 3.2, rise: 1.5 }));

// -------------------------------------------------------------------- La Montera
// Covered bullring (2004): a drum with a band of pale sheet and a grey roof
// open in the middle; on the side of the avenue an ochre front in an arc, with
// tall white arches, between two square towers.
{
  const X = -4375, Z = -5434.5, R = 38, OCHRE = 0xdc9c42, TRIM = 0xf5f0e4, SHEET = 0xd9d8d2, ROOF = 0xb4b3ad;
  own(X, Z, (h, p, detail) => {
    const base = elevation(p[0], p[1]), y0 = elevation(X - 30, Z) - base, n = detail ? 64 : 32;
    const P = (a, r, y) => [X + r * cos(a), y, Z + r * sin(a)], E = (a, k, y) => { const u = cos(a), v = sin(a), e = 1 / Math.sqrt((u / 18.6) ** 2 + (v / 14) ** 2) * k; return P(a, e, y) };
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n, b = a + 2 * PI / n, m = (a + b) / 2, f = .82 + .22 * (sin(m) * .8 - cos(m) * .5), foot = min(y0, elevation(X + R * cos(m), Z + R * sin(m)) - base) - 1;
      const band = (r, y, q, Y, c, g = f) => quad(P(a, r, y0 + y), P(b, r, y0 + y), P(b, q, y0 + Y), P(a, q, y0 + Y), c, g);
      quad(P(a, R, foot), P(b, R, foot), P(b, R, y0 + 8.4), P(a, R, y0 + 8.4), OCHRE, f);
      band(R + .15, 8.2, R + .15, 8.6, TRIM); band(R + .1, 8.6, R + .1, 13.6, i % 2 ? SHEET : 0xcdccc6); band(R + .7, 13.5, R + .7, 13.9, 0xeceae4);
      if (detail && (m < 2.3 || m > 3.95)) {
        const w = .032, k = r => (q, y) => P(m + q, r, y0 + y), g = k(R + .06), o = k(R + .1);
        quad(g(-w, 3.8), g(w, 3.8), g(w, 6.4), g(-w, 6.4), TRIM, f); quad(o(-w * .72, 4.1), o(w * .72, 4.1), o(w * .72, 6.1), o(-w * .72, 6.1), 0x7e3328);
        if (i % 4 === 0) { quad(o(-w, 0), o(w, 0), o(w, 2.7), o(-w, 2.7), 0x8c2f24, f) }
        if (i % 2) quad(o(-.012 - PI / n, foot - y0), o(.012 - PI / n, foot - y0), o(.012 - PI / n, 8.2), o(-.012 - PI / n, 8.2), TRIM, f)
      }
      // Roof up to the oval, its inner edge and the shade below it.
      const A = P(a, R + .7, y0 + 13.9), B = P(b, R + .7, y0 + 13.9), C = E(b, 1, y0 + 18.6), D = E(a, 1, y0 + 18.6);
      quad(A, B, C, D, ROOF, .9 + .16 * sin(m + .6)); quad(D, C, E(b, 1, y0 + 17.6), E(a, 1, y0 + 17.6), 0x6f7272, .9);
      quad(P(a, R - .4, y0 + 13), P(b, R - .4, y0 + 13), E(b, 1.001, y0 + 17.6), E(a, 1.001, y0 + 17.6), 0x5a5c5c, .8);
      for (let j = 0; j < 6; j++) { const r = R - 1 - j * 2.7, q = r - 2.7, y = 9 - j * 1.45; band(r, y, q, y, j % 2 ? 0xb9b2a4 : 0xc9c2b3, .95); band(q, y - 1.45, q, y, 0x9a3b2e, .9) }
      tri(P(a, 20, y0 + .2), P(b, 20, y0 + .2), [X, y0 + .2, Z], 0x5c8048)
    }
    // The front, from tower to tower.
    const from = 2.44, to = 3.84, k = detail ? 28 : 14, Q = 46.2, bays = 9, H = 8.8, dA = (to - from) / bays;
    for (let i = 0; i < k; i++) {
      const a = from + (to - from) * i / k, b = from + (to - from) * (i + 1) / k, m = (a + b) / 2, f = .82 + .22 * (sin(m) * .8 - cos(m) * .5), foot = min(y0, elevation(X + Q * cos(m), Z + Q * sin(m)) - base) - 1;
      quad(P(a, Q, foot), P(b, Q, foot), P(b, Q, y0 + H), P(a, Q, y0 + H), OCHRE, f); quad(P(a, Q + .3, y0 + H - .5), P(b, Q + .3, y0 + H - .5), P(b, Q + .3, y0 + H), P(a, Q + .3, y0 + H), TRIM, f);
      quad(P(a, Q + .6, y0 + H), P(b, Q + .6, y0 + H), P(b, Q - 5, y0 + H + 1.7), P(a, Q - 5, y0 + H + 1.7), TILE, .95); quad(P(a, Q - 5, y0 + H + 1.7), P(b, Q - 5, y0 + H + 1.7), P(b, R, y0 + H + .4), P(a, R, y0 + H + .4), 0x74777a, .9)
    }
    for (let i = 0; i < bays; i++) {
      const c = from + (i + .5) * dA; if (i === bays >> 1) continue;
      localFrame(X + (Q + .05) * cos(c), Z + (Q + .05) * sin(c), c - PI / 2, () => {
        const big = i === 2 || i === bays - 3 ? 1 : 0, w = big ? 5 : 4.2, t = big ? 7.4 : 6.1;
        for (const s of [-1, 1]) box(s * dA * Q / 2, y0 - 1, 0, .75, H + .8, .5, TRIM);
        arch(0, y0 - .3, .1, w, t, TRIM); arch(0, y0 - .3, .16, w - .9, t - .5, 0x4a4b49); arch(0, y0 + t - (w - .9) / 2 - .75, .2, w - 1.3, (w - 1.3) / 2 + .1, 0x9fb3b8);
        if (detail) { box(0, y0 - .3, .2, w - .9, t - w / 2 - .1, .02, 0x33312e); for (const s of [-.9, .9]) box(s, y0 - .3, .24, .3, t - w / 2, .16, TRIM); box(0, y0 + t - w / 2 - .5, .24, w - .8, .35, .16, TRIM) }
      })
    }
    // Portal: ochre between white pilasters, over the eaves.
    localFrame(X - 47.4, Z - .4, PI / 2, () => {
      box(0, y0 - 1, -1, 8, 12.4, 2.4, OCHRE); for (const s of [-1, 1]) for (const q of [3.75, 2.2]) box(s * q, y0 - 1, .25, q > 3 ? .8 : .5, 12.4, .5, TRIM);
      box(0, y0 + 11.3, -1, 8.8, .5, 3, TRIM); tri([-4.2, y0 + 11.8, .4], [4.2, y0 + 11.8, .4], [0, y0 + 12.9, .4], TRIM); tri([-4.2, y0 + 11.8, -2.4], [4.2, y0 + 11.8, -2.4], [0, y0 + 12.9, .4], TILE);
      arch(0, y0 - .2, .24, 3.5, 4.4, TRIM); arch(0, y0 - .2, .3, 2.7, 3.8, 0x2d2622); box(0, y0 + 5.2, .2, 3.4, 2.6, .1, TRIM); box(0, y0 + 5.5, .26, 2.6, 1.9, .1, 0x4f9a63); box(0, y0 + 5.5, .33, .9, 1.9, .06, 0xe9e2c8); box(0, y0 + 8.6, .2, 3.2, 1.4, .1, 0xf0c98a)
    });
    for (const [x, z] of [[-4407.2, -5463], [-4406, -5404.2]]) localFrame(x, z, PI / 4, () => {
      const g = min(y0, elevation(x, z) - base) - 1, T = y0 + 10.4;
      box(0, g, 0, 9.8, T - g, 9.8, OCHRE); for (const s of [-1, 1]) for (const e of [-1, 1]) box(s * 4.7, g, e * 4.7, .8, T - g, .8, TRIM); box(0, T - .5, 0, 10.4, .5, 10.4, TRIM);
      const r = 5.7, c = [[-r, -r], [r, -r], [r, r], [-r, r]]; c.forEach(([u, v], i) => { const [U, V] = c[(i + 1) % 4]; tri([u, T, v], [U, T, V], [0, T + 3.2, 0], TILE, [.8, 1, 1.05, .9][i]) });
      for (const s of [-1, 1]) { arch(0, y0, s * 4.96, 2.8, 5, TRIM); arch(0, y0, s * 5.0, 2.1, 4.4, 0x3b3633); for (const q of [-2.4, 0, 2.4]) { box(q, y0 + 6.6, s * 4.92, 1.2, 1.6, .06, TRIM); box(q, y0 + 6.75, s * 4.96, .8, 1.3, .06, 0x7e3328); box(s * 4.92, y0 + 6.6, q, .06, 1.6, 1.2, TRIM); box(s * 4.96, y0 + 6.75, q, .06, 1.3, .8, 0x7e3328) } }
    })
  })
}

const losbarrioshitos = { counts };
export { inset, raise, shed, tiled, losbarrioshitos };
