import { PI, cos, hypot, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { hub } from '../core/hub.js';
import { localObstacle, solidBox, solidCircle, solids, solidLists } from '../core/roam.js';
import { add, box, cylinder } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { palm, shrub, tuft } from '../scene/vegetation.js';
import { shade } from '../scene/shadetrees.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { beam, raise } from '../scene/monument.js';
import { edgesOf, frame, group, lit, pane, prism, replace, ringOf } from '../scene/fixtures.js';
import { bench, lamp, luck, paint, pathOf, roadGap } from './campo.js';

// Control tower and offices of the Harbour Master (Capitanía Marítima and
// Salvamento Marítimo) in the Saladillo, and the two roundabouts at its feet.
// Heights of the floors, the roof, the radar and the core follow the section
// published in "Arquitectura" 314 (COAM, 1998), p. 38, architect Luis del Rey:
// https://www.coam.org/media/Default%20Files/fundacion/biblioteca/revista-arquitectura-100/1993-2000/docs/revista-articulos/revista-arquitectura-1998-n314-pag34-39.pdf
// The look of the cabin was checked by eye on a press photograph of 2026
// (andaluciainformacion.es). Plan: OpenStreetMap way 672084705 and PNOA.
// The fronts of the low building, the crest and the aerials are approximate.
const CONCRETE = lit(0xbfb092), PALE = lit(0xcfc0a2), SHADE = lit(0x968a72), GLASS = lit(0x26343d), STEEL = lit(0x9ba3a8), GRATE = lit(0x5d666c), WHITE = lit(0xe9e8e2);
const AT = [-199.9, 738.4, .072], ground = elevation(-199.9, 745);
const F = frame(...AT, ground);

// ------------------------------------------------------------ old drawings
const drop = p => { for (const list of solidLists(p)) for (let i = list.length; i--;) if (list[i].p === p) list.splice(i, 1) };
const shaft = replace(-206.2, 750), offices = replace(-205.1, 745.2, 9.6), hall = replace(-190.4, 793.6, 3.4);
// People and cars pass between the four columns.
if (shaft) drop(shaft);
if (offices) drop(offices);
const solid = (u, v, w, d, rise) => {
  const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => { const [x, , z] = F.at(u + i * w / 2, v + j * d / 2); return [x, z] });
  const o = localObstacle(p, 'building', rise);
  if (o) o.rise = rise
};

// ------------------------------------------------------------------ tower
const HALF = 4.75, COLUMN = .82;
const FLOORS = [[40.85, 6.1], [44.4, 6.95], [47.95, 7.75]], ROOF = 55.26, ROOF_HALF = 8.5, TOP = 51.5;
const CORE = { u: -2.5, v: 6.2, w: 5.2, d: 3.6 };
for (const u of [-HALF, HALF]) for (const v of [-HALF, HALF]) {
  F.tube(u, v, -.6, COLUMN, COLUMN, 41.2, PALE, 16);
  const [x, , z] = F.at(u, v);
  solidCircle(x, z, COLUMN)
}
// Ring beams that tie the columns.
for (const t of [12.6, 21.9, 31.2]) for (const s of [-HALF, HALF]) {
  F.box(0, s, t, HALF * 2 - 1.2, 1.35, .75, CONCRETE);
  F.box(s, 0, t, .75, 1.35, HALF * 2 - 1.2, CONCRETE)
}
// Core of the stairs and lifts, with the joints of the formwork.
F.box(CORE.u, CORE.v, -.6, CORE.w, ROOF + .8, CORE.d, CONCRETE);
for (const v of [9.25, 11.55]) F.tube(-3.9, v, -.6, 1.28, 1.28, (v < 10 ? 58.7 : 57.4) + .6, v < 10 ? PALE : CONCRETE, 18, SHADE);
F.box(-1.2, 9.7, -.6, 2.6, 41.4, 3.2, SHADE);
{
  // The slab above the roof: upright to the south, sloping to the north.
  const q = [[1.9, ROOF], [5.3, 66.9], [8.1, 66.9], [8.1, ROOF]], U = [-5.1, -1.5];
  for (const u of U) F.face(q.map(([v, t]) => [u, v, t]), u < -3 ? PALE : CONCRETE);
  q.forEach(([v, t], i) => { const [V, S] = q[(i + 1) % 4]; if (i !== 3) F.face([[U[0], v, t], [U[1], v, t], [U[1], V, S], [U[0], V, S]], i ? PALE : SHADE) })
}
// Three floors, each wider than the one below, and the great flat roof.
FLOORS.forEach(([y, r], i) => {
  const next = i < 2 ? FLOORS[i + 1][0] : TOP + .3;
  F.box(0, 0, y, 2 * r, .62, 2 * r, PALE);
  // Glazing, set back and leaning a little outwards.
  const g = r - .75, G = g + .28, t = y + .62;
  for (let k = 0; k < 4; k++) {
    const turn = ([u, v]) => k === 0 ? [u, v] : k === 1 ? [-v, u] : k === 2 ? [-u, -v] : [v, -u];
    const p = (u, v, h) => [...turn([u, v]), h];
    F.face([p(-g, -g, t), p(g, -g, t), p(G, -G, next), p(-G, -G, next)], GLASS)
  }
});
F.box(0, 0, TOP + .3, 14.8, .5, 14.8, SHADE);
F.box(0, 0, TOP + .8, 13.6, 2.2, 13.6, GLASS);
F.box(0, 0, TOP + 2.9, 2 * ROOF_HALF, .86, 2 * ROOF_HALF, PALE);
F.box(0, 0, ROOF - .02, 2 * ROOF_HALF - .8, .1, 2 * ROOF_HALF - .8, lit(0xd3cec2));
// Plant on the roof, the radar on its lattice mast and the aerial of the core.
F.box(2.6, 1.4, ROOF, 2.4, 1.3, 1.7, lit(0xd9d9d3)); F.box(4.6, -2.4, ROOF, 1.5, .9, 1.5, lit(0xc4c6c2)); F.box(1.6, 4.2, ROOF, 1.9, 1, 1.2, lit(0xd9d9d3));
F.box(.3, -4.9, 60.7, 4.6, .42, .4, WHITE); F.box(.3, -4.9, 60.1, .7, .6, .7, lit(0x8a9094));
F.tube(-3.3, 6.7, 66.9, .17, .1, 11.3, lit(0xdfe0dc), 6);
F.box(-3.3, 6.7, 78.2, .32, .4, .32, lit(0xd8342a), 1);
for (const s of [-1, 1]) F.box(s * (ROOF_HALF - .3), -ROOF_HALF + .3, ROOF + .1, .3, .36, .3, lit(0xd8342a), 1);
// Lit rooms behind the smoked glass: the watch is kept all night.
for (const [y, r, list] of [[41.6, 5.36, [-3, 1.4]], [45.2, 6.2, [2.6, -.6]], [52.6, 6.86, [-4.4, -1.4, 1.6, 4.6]]]) for (const u of list) {
  F.face([[u - 1.1, -r - .16, y + .3], [u + 1.1, -r - .16, y + .3], [u + 1.1, -r - .24, y + 1.7], [u - 1.1, -r - .24, y + 1.7]], lit(0x7d7862), 1);
  F.face([[-r - .16, u - 1.1, y + .3], [-r - .16, u + 1.1, y + .3], [-r - .24, u + 1.1, y + 1.7], [-r - .24, u - 1.1, y + 1.7]], lit(0x7d7862), 1)
}

// ------------------------------------------------------------- low building
// Three storeys that go down towards the south, with ribbon windows.
const ringA = [[-205.6, 751], [-202.4, 750.3], [-195.9, 750.7], [-196.5, 759.3], [-193.5, 759.5], [-194.4, 771.8], [-192.1, 772], [-192.2, 774.4], [-194.6, 774.2], [-194.8, 777.5], [-189.2, 777.9], [-190.4, 793.6], [-205.5, 792.5]];
const cut = (z0, z1) => { const p = []; ringA.forEach((a, i) => { const b = ringA[(i + 1) % ringA.length], ina = a[1] >= z0 && a[1] <= z1; if (ina) p.push(a); for (const z of (b[1] > a[1] ? [z0, z1] : [z1, z0])) if ((a[1] - z) * (b[1] - z) < 0) p.push([a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z]) }); return p };
const PARTS = [[cut(749, 777.7), 9.6], [cut(777.7, 794), 6.4], [hall ? ringOf(hall) : [], 3.35]];
for (const [q, h] of PARTS) if (q.length > 3) {
  prism(q, ground - .6, ground + h, PALE, lit(0xb6ae9f));
  prism(q, ground + h, ground + h + .55, CONCRETE, null, .06);
  if (h > 3.4) { const o = localObstacle(q.flat(), 'building', h); if (o) o.rise = h }
}
// Stair block with round windows, and the skylight on the roof.
F.box(-.6, 24.6, 9.6, 8.6, 3.2, 5.4, CONCRETE); F.box(-1.2, 31.6, 9.6, 6.2, 1, 2.6, lit(0xd6dadb));
// Below the tower the ground floor stands free: a hall behind the core.
F.box(.2, 9.6, -.4, 9.8, 3.6, 4.6, PALE); F.box(.2, 7.2, 3.2, 10, 6.4, 9, CONCRETE);
F.box(.2, 2.62, 4.3, 8.6, 1.4, .16, GLASS); F.box(.2, 2.62, 7.4, 8.6, 1.4, .16, GLASS);
solid(.2, 9.6, 9.8, 4.6, 9.6); solid(CORE.u, CORE.v, CORE.w, CORE.d, 60);
// Round stair at the south-west corner.
F.tube(-1.6, 69.6, -.4, 1.5, 1.5, 4.9, CONCRETE, 16, SHADE);
raise();

// --------------------------------------------------------- detail near by
group(620, () => {
  // Coffered undersides of the floors and of the roof.
  const ribs = (r, y, step, inner) => {
    for (let s = -r + step / 2; s < r; s += step) if (Math.abs(s) < r) { F.box(s, 0, y, .14, .42, 2 * r - .2, inner); F.box(0, s, y, 2 * r - .2, .42, .14, inner) }
  };
  ribs(6, 40.45, 1.2, lit(0xa9a294)); ribs(6.8, 44.1, 1.36, lit(0x9e978a)); ribs(7.6, 47.65, 1.5, lit(0x9e978a)); ribs(8.3, 53.95, 1.38, lit(0xa9a294));
  // Galleries of steel grating with their railings and raking struts.
  for (const [y, r, out] of [[41.55, 6.1, 1.15], [45.1, 6.95, 1.1], [51.75, 7.4, 1.35]]) {
    const R = r + out;
    for (const s of [-1, 1]) {
      F.box(0, s * (r + out / 2), y - .1, 2 * R, .1, out, GRATE); F.box(s * (r + out / 2), 0, y - .1, out, .1, 2 * r, GRATE);
      for (const h of [.38, .74, 1.1]) { F.box(0, s * R, y + h, 2 * R, .06, .06, STEEL); F.box(s * R, 0, y + h, .06, .06, 2 * R, STEEL) }
      const n = Math.round(2 * R / 1.7);
      for (let i = 0; i <= n; i++) {
        const t = -R + 2 * R * i / n;
        F.box(t, s * R, y - .1, .07, 1.24, .07, STEEL); if (i && i < n) F.box(s * R, t, y - .1, .07, 1.24, .07, STEEL);
        if (Math.abs(t) < r) for (const [a, b] of [[[t, s * R, y - .1], [t, s * r, y - .8]], [[s * R, t, y - .1], [s * r, t, y - .8]]]) beam(F.at(...a), F.at(...b), .09, STEEL)
      }
    }
  }
  // Mullions of the glazing.
  for (const [y, Y, r] of [[41.47, 44.4, 5.35], [45.02, 47.95, 6.2], [48.57, 51.8, 7], [52.3, 54.4, 6.8]]) for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) {
    const lean = Y < 54 ? .3 : .06, t = i * r / 4.05;
    for (const [a, b] of [[[t, s * (r + .06), y], [t, s * (r + lean), Y]], [[s * (r + .06), t, y], [s * (r + lean), t, Y]]]) beam(F.at(...a), F.at(...b), .1, lit(0xcfd2cf))
  }
  // Rail and dishes on top of the slab, hoops on the two drums.
  for (const [u, v, w, d] of [[-3.3, 5.35, 3.6, .06], [-3.3, 8.05, 3.6, .06], [-5.05, 6.7, .06, 2.7], [-1.55, 6.7, .06, 2.7]]) for (const h of [.4, .8, 1.15]) F.box(u, v, 66.9 + h, w, .06, d, WHITE);
  for (const u of [-5.05, -1.55]) for (const v of [5.35, 6.7, 8.05]) F.box(u, v, 66.9, .07, 1.2, .07, WHITE);
  for (const [v, t] of [[9.25, 58.7], [11.55, 57.4]]) for (let i = 0; i < 12; i++) {
    const p = k => F.at(-3.9 + 1.15 * cos(k * PI / 6), v + 1.15 * sin(k * PI / 6), t + .85);
    beam(p(i), p(i + 1), .06, STEEL); if (i % 2) F.box(-3.9 + 1.15 * cos(i * PI / 6), v + 1.15 * sin(i * PI / 6), t, .05, .85, .05, STEEL)
  }
  for (const [u, v, h] of [[-4.6, 5.6, 3.4], [-2, 7.8, 4.6], [-4.4, 7.8, 2.6]]) F.tube(u, v, 66.9, .05, .03, h, lit(0xd4d6d2), 5);
  for (const h of [71.5, 74, 76]) F.box(-3.3, 6.7, h, 1.1 - (h - 71) * .1, .06, .06, lit(0xd4d6d2));
  // Lattice mast of the radar.
  for (const [a, b] of [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]]) beam(F.at(.3 + a, -4.9 + b, ROOF), F.at(.3 + a * .5, -4.9 + b * .5, 60.1), .1, lit(0x8a9094));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const y = ROOF + i * 1.2, q = .6 - i * .07; beam(F.at(.3 - s * q, -4.9 - q, y), F.at(.3 + s * q, -4.9 - q, y + 1.2), .06, lit(0x8a9094)); beam(F.at(.3 - q, -4.9 - s * q, y), F.at(.3 - q, -4.9 + s * q, y + 1.2), .06, lit(0x8a9094)) }
  // Round crest on the west side of the slab: a pale disc with an anchor.
  const round = (v, t, r, k, out, n = 20) => F.face(Array.from({ length: n }, (_, i) => [-5.1 - out, v + r * cos(i * 2 * PI / n), t + r * sin(i * 2 * PI / n)]), k);
  round(5.7, 60.7, 1.95, lit(0xe4dfc8), .05); round(5.7, 60.7, 1.68, lit(0xf1eee2), .08);
  for (const [v, t, w, h, k] of [[5.7, 60.6, .16, 2, lit(0x274a78)], [5.7, 61.2, .95, .16, lit(0x274a78)], [5.7, 59.72, 1.3, .16, lit(0x274a78)], [5.12, 59.95, .16, .5, lit(0x274a78)], [6.28, 59.95, .16, .5, lit(0x274a78)], [5.7, 61.75, .5, .26, lit(0xc9a23a)]])
    F.face([[-5.22, v - w / 2, t - h / 2], [-5.22, v + w / 2, t - h / 2], [-5.22, v + w / 2, t + h / 2], [-5.22, v - w / 2, t + h / 2]], k);
  // Joints of the concrete lifts.
  for (let t = 4; t < 55; t += 3.6) F.box(CORE.u, CORE.v, t, CORE.w + .05, .07, CORE.d + .05, SHADE);

  // Offices: ribbons of dark glass in white frames.
  for (const [q, h] of PARTS) if (q.length > 3) for (const e of edgesOf(q)) for (let y = ground; y < ground + h - 1; y += 3.2) {
    if (e.d < 2.4) continue;
    const a = .7, b = e.d - .7, low = y === ground, s = y + (low ? 1 : .95), S = y + (low ? 2.35 : 2.5);
    pane(e, a - .08, b + .08, s - .1, S + .1, WHITE, .05); pane(e, a, b, s, S, GLASS, .09);
    const n = Math.max(1, Math.round((b - a) / 1.45));
    for (let i = 1; i < n; i++) pane(e, a + (b - a) * i / n - .035, a + (b - a) * i / n + .035, s, S, WHITE, .12);
    for (let i = 0; i < n; i++) if (luck(e.x + i * 3, y) < .1) pane(e, a + (b - a) * i / n + .08, a + (b - a) * (i + 1) / n - .08, s + .06, S - .06, lit(0x8b8a72), .11, 1)
  }
  for (const s of [-1, 1]) for (const v of [22.9, 24.6, 26.3]) {
    const u = -.6 + s * 4.36;
    for (const [r, k, o] of [[.62, WHITE, 0], [.5, GLASS, .04]]) F.face(Array.from({ length: 14 }, (_, i) => [u + s * o, v + r * cos(i * PI / 7), 11.2 + r * sin(i * PI / 7)]), k)
  }
  for (const [u, v] of [[-1, 40], [2.4, 46], [-2, 50]]) F.box(u, v, v < 41 ? 6.4 : 6.4, 1.6, .9, 1.1, lit(0xd0d1cb));
  // Way in on the west side, with its canopy.
  F.box(-6.1, 18.5, 2.75, 1.9, .2, 5, WHITE); F.box(-5.35, 18.5, 0, .14, 2.6, 3.4, GLASS); for (const v of [16.4, 20.6]) F.box(-6.9, v, 0, .12, 2.8, .12, STEEL)
});
{
  const [x, , z] = F.at(0, 0), a = AT[2] + PI / 2;
  waterfrontLabel(x, z, a, 18.5, 3.75, 5.6, 4.6, .62, 'CAPITANÍA MARÍTIMA', '#23415f', 'bold');
}

// -------------------------------------------------------------- the ground
const LAWN = '#7d9554', EARTH = '#a5937a', PATH = '#c3bdb1', TAR = '#6f6f6f';
const rect = (x, z, X, Z, s = .074) => [x, z, X, z + (X - x) * s, X - (Z - z) * s, Z + (X - x) * s, x - (Z - z) * s, Z];
const ISLES = [[-251.4, 680.9, 10.4], [-169.9, 688, 9.9]];
paint([-262, 664, -150, 830], 8, c => {
  const fill = (p, k) => { c.fillStyle = k; c.fill(pathOf(p)) };
  fill(rect(-209.8, 698.5, -188.6, 728), PATH); fill(rect(-238.5, 699.5, -218.4, 716), PATH);
  fill(rect(-209.6, 711.4, -191.2, 726), LAWN);
  fill(rect(-206.4, 704.4, -191.6, 710.8), LAWN); fill(rect(-240, 710.6, -228.6, 716.4), LAWN);
  // Car park round the offices, with the hatched strip for emergencies.
  fill(rect(-216.4, 727.5, -207.6, 822), TAR); fill(rect(-190.4, 727.5, -180, 822), TAR); fill(rect(-207.6, 727.8, -190.4, 752), PATH);
  c.save();
  const H = pathOf(rect(-190.6, 739.6, -185.4, 777)); c.clip(H); c.strokeStyle = '#d6b23c'; c.lineWidth = .16; c.beginPath();
  for (let z = 730; z < 785; z += 1.7) { c.moveTo(-193, z); c.lineTo(-183, z + 10); c.moveTo(-183, z); c.lineTo(-193, z + 10) }
  c.stroke(); c.restore(); c.strokeStyle = '#d6b23c'; c.lineWidth = .18; c.stroke(H);
  c.strokeStyle = '#e4e2d8'; c.lineWidth = .11; c.beginPath();
  for (let i = 0; i < 15; i++) { const z = 752 + i * 2.6, x = -205.9 - (z - 752) * .004; c.moveTo(x - 5, z - .3); c.lineTo(x, z) }
  c.stroke();
  // Lawns of the training centre next door.
  fill(rect(-238.6, 734.6, -231, 745), LAWN); fill(rect(-227.4, 734.6, -218.2, 746), LAWN); fill([-219.5, 747, -217.2, 747.5, -214.8, 765, -216, 766.5, -220.6, 764], LAWN); fill(rect(-223.6, 792.6, -217, 808), LAWN);
  // Islands: dry grass and trodden earth to the west, earth and trees east.
  const [A, B] = ISLES, dab = (x, z, r, s, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, z, r, r * s, .5, 0, 2 * PI); c.fill() };
  dab(A[0], A[1], A[2], 1, '#a99a72'); dab(A[0] - 5, A[1] - 1, 4.2, 1.5, '#8d9560'); dab(A[0] + 5.2, A[1] + .6, 3.8, 1.6, '#8d9560'); dab(A[0], A[1] + .8, 2.6, 1.3, '#9c8468');
  dab(B[0], B[1], B[2], 1, '#a08a6d'); for (let i = 0; i < 22; i++) dab(B[0] + 7.6 * cos(i * 2.4) * Math.sqrt(i / 22), B[1] + 7.6 * sin(i * 2.4) * Math.sqrt(i / 22), 1 + luck(i, 2), .7, '#8a7a5c');
  // Planted median between both.
  fill([-220.8, 686.2, -221.2, 691.2, -186.9, 693.1, -187.7, 687], '#9b856a')
});

for (const [x, z, r] of ISLES) {
  localObstacle(Array.from({ length: 48 }, (_, i) => i % 2 ? z + r * sin((i - 1) * PI / 24) : x + r * cos(i * PI / 24)), 'kerb');
  for (let k = 0; k < 24; k++) {
    const a = (k + .5) * PI / 12, X = x + r * cos(a), Z = z + r * sin(a);
    add(X, Z, () => { box(X, -.1, Z, r * PI / 12 + .03, .27, .3, 0xd2cec2, a + PI / 2) })
  }
}
// West island: three standing stones round a small plinth, low tufts.
{
  const [x, z] = ISLES[0];
  solidBox(x, z, 1.5, 1.5, .2);
  add(x, z, detail => {
    localFrame(x, z, .2, () => { box(0, 0, 0, 1.5, .5, 1.5, 0xb9b1a2); box(0, .5, 0, .8, 1.5, .5, 0x9c9486); box(0, 2, 0, .55, .3, .36, 0x857d70) });
    for (const [u, v] of [[.2, -4.2], [-2.9, 3.4], [3.4, 3]]) { box(x + u, -.05, z + v, .9, .55, .7, 0xa39a8a, u); if (detail) tuft(x + u + .7, 0, z + v, .4) }
    if (detail) for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 8.9 * Math.sqrt((i + 1) / 27); tuft(x + q * cos(a), -.03, z + q * sin(a), .2 + .25 * luck(i, 4)) }
  })
}
for (const [x, z, r] of [[-172.2, 681.8, 2.7], [-165, 684.4, 3.1], [-175.4, 687.2, 3.1], [-168.6, 693.3, 3.3]]) shade(x, z, r, 4.6 + r * .3, { leaf: 0, tint: .8, clear: .26 });
{
  const [x, z] = ISLES[1];
  add(x, z, detail => { for (let i = 0; i < 18; i++) { const a = i * PI / 9, q = 8.7 - (i % 3) * .7; shrub(x + q * cos(a), -.05, z + q * sin(a), .55, .5 + .2 * luck(i, 1), detail) } })
}
// Hedge and small trees of the median; big trees by the car park to the north.
for (let i = 0; i < 17; i++) {
  const x = -219.5 + i * 1.95, z = 688.9 + i * .07;
  if (roadGap(x, z) < .5) continue;
  add(x, z, detail => { shrub(x, -.05, z - 1.1, 1, .8 + .5 * luck(i, 6), detail); shrub(x + .8, -.05, z + 1.2, .9, .7 + .4 * luck(i, 8), detail) })
}
for (const [x, z, r] of [[-216.2, 688.4, 1.9], [-211.4, 688.8, 2.1], [-205.8, 688, 2.7], [-200.3, 688.8, 2]]) shade(x, z, r, 3.4 + r * .5, { leaf: 0, tint: .86, clear: .22 });
for (const [x, z, r, h] of [[-229.5, 669, 4.6, 9], [-223.6, 671.6, 4.2, 8.4], [-215.9, 673, 4.1, 8.2], [-201.4, 701.7, 4.3, 6.6], [-205.6, 713.8, 2.9, 5.2], [-198, 714.7, 1.7, 3.8], [-192.1, 722.3, 1.6, 3.6]])
  if (roadGap(x, z) > .7) shade(x, z, r, h, { leaf: h > 8 ? 0 : 1, tint: .86 });
for (const [x, z, h] of [[-237.3, 707.8, 7], [-232.6, 706.1, 7.6], [-229.2, 703.9, 6.6], [-233.7, 709.4, 6.2], [-235.3, 736.7, 5.8], [-223.9, 737.8, 6.2], [-220.4, 760.8, 6], [-220.3, 800.6, 5.6]]) {
  if (roadGap(x, z) < .6) continue;
  solidCircle(x, z, .28); add(x, z, () => palm(x, z, h))
}
// White tensile canopies with a hedge round them.
const awning = (x, z, n) => {
  for (let i = 0; i < n; i++) {
    const X = x + (i - (n - 1) / 2) * 3.62, Z = z + (i - (n - 1) / 2) * .27;
    solidCircle(X, Z, .12);
    add(X, Z, detail => localFrame(X, Z, .074, () => {
      cylinder(0, 0, 0, .07, 2.6, 0xdadbd6, 6);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [a * 1.5, 2.62, b * 1.65], q = [-b * 1.5, 2.62, a * 1.65];
        hub.tri(p, q, [0, 3.05, 0], 0xf3f1ea, .94 + .08 * a)
      }
      if (detail) box(0, .44, 0, 1.6, .07, .5, 0x9f6242)
    }))
  }
  for (const s of [-1, 1]) for (let i = 0; i < n * 3; i++) {
    const X = x + (i - (n * 3 - 1) / 2) * 1.24, Z = z + s * 2.7 + (X - x) * .074;
    add(X, Z, detail => shrub(X, -.05, Z, .75, .8, detail))
  }
};
awning(-198.9, 707.5, 4); awning(-233.8, 713, 3);
for (const [x, z] of [[-210.4, 700.4], [-189.2, 702], [-209.5, 735], [-188.6, 731], [-208.8, 760], [-207.6, 790]]) if (roadGap(x, z) > .5) lamp(x, z);
bench(-208.8, 718, PI / 2 + .07); bench(-190.2, 717, -PI / 2 + .07);

const clearBefore = hub.keepClear;
hub.keepClear = (x, z) => x > -242 && x < -178 && z > 697 && z < 824 || ISLES.some(([X, Z, r]) => hypot(x - X, z - Z) < r + 1) || !!clearBefore?.(x, z);
