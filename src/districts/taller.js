import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, col, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { grove, oleander, palm } from '../scene/vegetation.js';
import { seat, waterfrontLabel } from '../scene/waterfront.js';
register({ get taller() { return taller } });

// Nerea's boatyard on the dock road of El Saladillo, where the story starts and
// ends, and the row of net stores across the road. The map has no building
// here: the yard, the workshop and the stores are inventions of this game, on
// the empty ground between the roundabout, the road and the west quay. Their
// type follows the small yards of the fishing docks of the bay. The levelled
// ground is made in core/shores.js. The goal of the missions is on the road at
// (-137, 1290), so the forecourt opens there.
const taller = (() => {
  // A panel of the neighbourhood sheet (scene/barrios.js); same order as there.
  const SKIN = { wall: 0, vents: 2, door: 8, barred: 9, shutter: 10, tiles: 11, terrace: 49, deck: 51, cloth: 58, lamps: 63 };
  function skin(a, b, c, d, id, cols, rows, tint = 0xffffff, light = 1) {
    const first = hub.frontTint.length, u = (112 + id) * 128;
    hub.frontQuad(a, b, c, d, hub.solidFaces, u, u + cols, rows, 0, light * .84, light);
    const k = col(tint), t = hub.frontTint;
    for (let i = first; i < t.length; i += 3) { t[i] *= k.r; t[i + 1] *= k.g; t[i + 2] *= k.b }
  }
  const lime = 0xf6f3ea, petrol = 0x1f5a68, mustard = 0xe0a93a, dark = 0x23292b, steel = 0x59646a, timber = 0x8a6238, concrete = 0xb7b4aa;

  // ----------------------------------------------------------- workshop --
  const X = -166, Z = 1264, D = 7, U0 = -12, U1 = -3.6, U2 = 12, EAVES = 5.3, RIDGE = 7.2, HOME = 6.9;
  const DOORS = [[-2.3, 3.1], [5, 10.4]], HEAD = 4.15, mid = (U1 + U2) / 2;
  const ring = (u0, v0, u1, v1) => [X + u0, Z + v0, X + u1, Z + v0, X + u1, Z + v1, X + u0, Z + v1];
  localObstacle(ring(U0, -D, U1, D), 'building', HOME);
  for (const r of [[U1, -D, U2, -D + .3], [U2 - .3, -D, U2, D], [U1, D - .3, DOORS[0][0], D], [DOORS[0][1], D - .3, DOORS[1][0], D], [DOORS[1][1], D - .3, U2, D]])
    localObstacle(ring(...r), 'building', EAVES);
  // Bench, compressor, shelves and the boat inside.
  for (const [u, v, w, d] of [[.3, -6, 5.4, 1.1], [-2.9, -3.6, .9, 1.7], [7.9, -1.6, 2.2, 5.6], [11.3, -1, .8, 8]]) solidBox(X + u, Z + v, w, d);
  // The wall in front of the viewer who stands outside: t runs to the right.
  const wall = { s: (t, y) => [t, y, D], n: (t, y) => [-t, y, -D], e: (t, y) => [U2, y, -t], w: (t, y) => [U0, y, t] };
  const pane = (p, a, b, y0, y1, id, cols, rows, tint, light) => skin(p(a, y0), p(b, y0), p(b, y1), p(a, y1), id, cols, rows, tint, light);

  function dwelling(detail) {
    // Three bays of a whitewashed house: Nerea lives over the office.
    const w = (U1 - U0) / 3;
    for (let k = 0; k < 3; k++) {
      const a = U0 + k * w;
      pane(wall.s, a, a + w, .04, 3.35, k === 1 ? SKIN.door : SKIN.barred, 1, 1, 0xffffff, 1);
      pane(wall.s, a, a + w, 3.35, HOME, SKIN.shutter, 1, 1, 0xffffff, 1)
    }
    for (let k = 0; k < 4; k++) {
      const a = -D + k * 3.5, b = a + 3.5;
      pane(wall.w, a, b, .04, 3.35, k === 1 ? SKIN.tiles : SKIN.barred, 1, 1, 0xffffff, .82);
      pane(wall.w, a, b, 3.35, HOME, k % 2 ? SKIN.shutter : SKIN.tiles, 1, 1, 0xffffff, .82)
    }
    pane(wall.n, -U1, -U0, .04, HOME, SKIN.vents, 2, 2, lime, .72);
    // The part that rises over the workshop.
    quad([U1, EAVES - .5, D], [U1, EAVES - .5, -D], [U1, HOME, -D], [U1, HOME, D], lime, .9);
    for (const [u, v, W, d] of [[(U0 + U1) / 2, D, U1 - U0, .1], [(U0 + U1) / 2, -D, U1 - U0, .1], [U0, 0, .1, 2 * D], [U1, 0, .1, 2 * D]]) box(u, 0, v, W, .02, d, 0x8d857a);
    skin([U0, HOME, D], [U1, HOME, D], [U1, HOME, -D], [U0, HOME, -D], SKIN.terrace, 2, 3, 0xcba58e, 1);
    for (const [u, v, W, d] of [[(U0 + U1) / 2, D - .1, U1 - U0 + .16, .22], [(U0 + U1) / 2, -D + .1, U1 - U0, .22], [U0 + .1, 0, .22, 2 * D], [U1 - .1, 0, .22, 2 * D]]) {
      box(u, HOME - .12, v, W, .95, d, lime);
      box(u, HOME + .83, v, W + .08, .07, d + .1, petrol)
    }
    // Balcony over the door, with its awning.
    const m = (U0 + U1) / 2;
    box(m, 3.3, D + .55, 3.9, .16, 1.15, lime);
    hub.front([m - 1.9, 3.46, D + 1.08], [m + 1.9, 3.46, D + 1.08], [m + 1.9, 4.4, D + 1.08], [m - 1.9, 4.4, D + 1.08], 64, 2, 1, 1);
    for (const s of [-1, 1]) hub.front([m + s * 1.9, 3.46, D], [m + s * 1.9, 3.46, D + 1.08], [m + s * 1.9, 4.4, D + 1.08], [m + s * 1.9, 4.4, D], 64, 1, 1, 1);
    quad([m - 1.9, 6.35, D + .05], [m + 1.9, 6.35, D + .05], [m + 1.9, 5.75, D + 1.25], [m - 1.9, 5.75, D + 1.25], mustard, 1);
    quad([m - 1.9, 5.75, D + 1.25], [m + 1.9, 5.75, D + 1.25], [m + 1.9, 5.55, D + 1.25], [m - 1.9, 5.55, D + 1.25], mustard, .8);
    if (!detail) return;
    // On the roof: stair head, tank, washing, a chair that looks at the bay.
    box(-10, HOME, -4.6, 2.7, 2.3, 3, lime);
    box(-10, HOME + 2.3, -4.6, 2.95, .14, 3.25, petrol);
    box(-10, HOME, -3.07, .85, 2, .06, petrol);
    cylinder(-5.3, -5, HOME + .3, .62, 1.3, 0x2f6f96, 9);
    box(-5.3, HOME, -5, 1.3, .3, 1.3, 0x8b8880);
    for (const u of [-10.6, -5.2]) box(u, HOME, .6, .07, 1.95, .07, 0x6b6f6e);
    for (const u of [-10, -7.7]) skin([u, HOME + 1, .6], [u + 2.2, HOME + 1, .6], [u + 2.2, HOME + 1.86, .6], [u, HOME + 1.86, .6], SKIN.cloth, 1, 1);
    box(-7.9, HOME + 1.87, .6, 5.4, .03, .03, 0x4a4d4c);
    box(-5.2, HOME + .42, 4.6, .55, .05, .55, petrol); box(-5.46, HOME + .45, 4.6, .05, .55, .55, petrol);
    for (const [u, v] of [[-11.2, 5.9], [-10.1, 6.1], [-4.5, 5.9]]) { cylinder(u, v, HOME, .24, .42, 0xb3603f, 7); blob(u, HOME + .7, v, .42, .42, .42, 0x4c7a3b, 6) }
    box(-4.4, HOME, -1.6, .06, 3, .06, 0x74797a);
    for (const y of [2, 2.45, 2.9]) box(-4.4, HOME + y, -1.6, 1.3 - (y - 2) * .6, .04, .04, 0x8d9293)
  }

  function shed(detail) {
    // Front: three piers and the lintel that carries the name, then the gable.
    const edges = [U1, ...DOORS.flat(), U2];
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i], b = edges[i + 1], c = (a + b) / 2;
      box(c, 0, D - .15, b - a, .9, .34, petrol);
      box(c, .9, D - .15, b - a, HEAD - .9, .3, lime)
    }
    box(mid, HEAD, D - .15, U2 - U1, EAVES - HEAD, .34, petrol);
    box(mid, HEAD - .1, D - .1, U2 - U1, .12, .5, mustard);
    const gable = (v, k) => tri([U1, EAVES, v], [U2, EAVES, v], [mid, RIDGE, v], lime, k);
    gable(D, 1); gable(-D, .7);
    // A round vent and a hoist beam under the ridge.
    for (let i = 0; i < 10; i++) { const a = i * PI / 5, b = a + PI / 5; tri([mid, 6.15, D + .03], [mid + .45 * cos(a), 6.15 + .45 * sin(a), D + .03], [mid + .45 * cos(b), 6.15 + .45 * sin(b), D + .03], dark) }
    pane(wall.e, -D, D, .9, EAVES, SKIN.wall, 4, 1, 0xf3ead6, .9);
    pane(wall.n, -U2, -U1, 0.02, EAVES, SKIN.vents, 4, 2, 0xf3ead6, .72);
    quad([U2 + .02, -.3, D], [U2 + .02, -.3, -D], [U2 + .02, .9, -D], [U2 + .02, .9, D], petrol, .9);
    for (const v of [-4.6, 0, 4.6]) {
      box(U2, 3.55, v, .12, 1.15, 2.4, lime);
      box(U2 + .03, 3.65, v, .1, .95, 2.2, 0x2b3a46);
      if (detail) for (const q of [-.55, .55]) box(U2 + .06, 3.65, v + q, .08, .95, .06, lime)
    }
    // Roof: two metal slopes with rooflights.
    const O = .45, e = EAVES - .06, V = D + .5;
    for (const [u, k] of [[U1 + .02, 1.05], [U2 + O, .92]]) {
      skin([u, e, V], [u, e, -V], [mid, RIDGE + .08, -V], [mid, RIDGE + .08, V], SKIN.deck, 3, 1.5, 0xb9cdd0, k);
      // Its dark underside.
      quad([u, e - .08, D - .3], [u, e - .08, -D + .3], [mid, RIDGE - .04, -D + .3], [mid, RIDGE - .04, D - .3], 0x474c4d, .8)
    }
    box(mid, RIDGE, 0, .5, .16, 2 * V, 0x8fa5a8);
    // Inside: floor, lining, beams and lamps.
    quad([U1, .05, D], [U2, .05, D], [U2, .05, -D], [U1, .05, -D], 0x98958c, 1.1);
    const lining = (a, b, k) => {
      quad([a[0], .05, a[1]], [b[0], .05, b[1]], [b[0], 1.3, b[1]], [a[0], 1.3, a[1]], 0x3d747c, k);
      quad([a[0], 1.3, a[1]], [b[0], 1.3, b[1]], [b[0], EAVES, b[1]], [a[0], EAVES, a[1]], 0xd8d1bf, k)
    };
    lining([U1 + .05, -D + .32], [U2 - .32, -D + .32], 1.15);
    lining([U1 + .05, D], [U1 + .05, -D + .3], .95);
    lining([U2 - .32, -D + .3], [U2 - .32, D], .9);
    tri([U1, EAVES, -D + .33], [U2, EAVES, -D + .33], [mid, RIDGE, -D + .33], 0xd8d1bf, .95);
    for (const v of [-4, 0, 4]) { box(mid, EAVES - .3, v, U2 - U1 - .4, .22, .16, 0x7a8a8c); box(mid, EAVES, v, .14, RIDGE - EAVES - .1, .14, 0x7a8a8c) }
    for (const u of [.4, 7.7]) for (const v of [-2.4, 2.4]) {
      const y = EAVES - .36;
      skin([u - .7, y, v - .12], [u + .7, y, v - .12], [u + .7, y, v + .12], [u - .7, y, v + .12], SKIN.lamps, 1, 1, 0xffffff, 1.5)
    }
    // Roller of the second door, half down.
    const [a2, b2] = DOORS[1];
    for (let y = HEAD - 1.05, i = 0; y < HEAD; y += .175, i++) box((a2 + b2) / 2, y, D - .22, b2 - a2, .175, .05, i & 1 ? 0x567f84 : 0x6b949a);
    workbench(detail);
    // A small boat waits for its engine in the second bay.
    localFrame(7.9, -1.6, 0, () => { boat(5.2, 1.95, .75, 0x2f7f92, 0xb5442f, 0, detail); trolley(5.2) });
    if (!detail) return;
    box(3.6, 0, D - 3, .16, 2.9, .16, mustard); box(3.6, 2.8, D - 2.2, .14, .14, 1.9, mustard); box(3.6, 1.75, D - 1.4, .05, 1.05, .05, dark);
    outboard(3.6, .75, D - 1.4, 0x20303a);
  }
  // Wall of tools, bench, compressor and shelves.
  function workbench(detail) {
    box(.3, .8, -6, 5.4, .1, 1.05, timber);
    for (const u of [-2.2, .3, 2.8]) box(u, .05, -6, .12, .75, .9, steel);
    box(.3, .05, -6.2, 5, .3, .6, 0x4d5659);
    box(.3, 1.35, -6.6, 5.2, 1.7, .06, 0x7f5a36);
    // The compressor.
    box(-2.9, .25, -3.6, .7, .62, 1.6, 0xb5442f); box(-2.9, .87, -3.5, .5, .45, .7, 0x3a4144); box(-2.9, 0.06, -3.6, .8, .2, 1.2, dark);
    for (const v of [-4.4, -1, 2.4]) for (const y of [.5, 1.35, 2.2]) box(11.35, y, v, .6, .06, 3.1, steel);
    for (const v of [-5.9, -2.8, .4, 3.9]) for (const s of [-.26, .26]) box(11.35 + s, .05, v, .07, 2.6, .07, steel);
    if (!detail) return;
    const tones = [0xb5442f, 0xc9c7bd, 0x2f6f8f, 0x23292b, 0xe0a93a, 0x8d9290];
    for (let i = 0; i < 19; i++) box(-1.95 + (i % 10) * .5, 1.55 + floor(i / 10) * .8, -6.54, .06 + (i % 3) * .05, .32 + (i * 7 % 5) * .07, .05, tones[i % 6]);
    for (const [u, h, k] of [[-1.7, .3, 2], [-.8, .22, 0], [.2, .34, 5], [1.6, .2, 4], [2.4, .42, 3]]) box(u, .9, -5.95, .34, h, .3, tones[k]);
    for (let i = 0; i < 21; i++) { const y = [.56, 1.41, 2.26][i % 3]; box(11.33, y, -5.6 + i * .47, .36, .22 + (i * 5 % 4) * .07, .32, tones[(i * 5 + 1) % 6]) }
    outboard(2.2, 1, -6, 0xe8e6dd)
  }

  // -------------------------------------------------------------- boats --
  // Hull with the bow to -v, keel on the ground of its frame. Kinds: 0 open
  // skiff, 1 fishing boat with a wheelhouse, 2 motor cruiser, 3 sailing yacht.
  function boat(L, B, H, paint, under, kind, detail, base = .62) {
    const S = low || !detail ? [[-.5, .04, .02, 1.3], [-.3, .74, .4, 1.1], [.1, 1, .82, 1], [.5, .84, .7, 1.03]] :
      [[-.5, .04, .02, 1.32], [-.42, .42, .16, 1.22], [-.3, .74, .42, 1.12], [-.1, .97, .74, 1.02], [.15, 1, .84, 1], [.38, .94, .8, 1], [.5, .84, .7, 1.04]];
    let prev;
    for (const [t, w, c, h] of S) {
      const v = t * L, W = w * B / 2, C = c * B / 2, top = base + H * h, chine = base + H * .42, keel = base + (t < -.35 ? H * .5 * (-t - .35) / .15 : 0);
      const row = [[-W, top, v], [-C, chine, v + (t < -.4 ? .3 : 0)], [0, keel, v + (t < -.4 ? .6 : 0)], [C, chine, v + (t < -.4 ? .3 : 0)], [W, top, v]];
      if (prev) {
        for (let j = 0; j < 4; j++) quad(prev[j], row[j], row[j + 1], prev[j + 1], j === 0 || j === 3 ? paint : under, [.86, .7, .78, 1][j]);
        const drop = kind ? .1 : H * .42;
        quad([prev[0][0] * .94, prev[0][1] - drop, prev[0][2]], [prev[4][0] * .94, prev[4][1] - drop, prev[4][2]], [row[4][0] * .94, row[4][1] - drop, row[4][2]], [row[0][0] * .94, row[0][1] - drop, row[0][2]], kind ? 0xd9d3c3 : 0xb79b6c, 1);
        // The gunwale.
        for (const j of [0, 4]) quad([prev[j][0], prev[j][1] + .07, prev[j][2]], [row[j][0], row[j][1] + .07, row[j][2]], [row[j][0] * .9, row[j][1] + .07, row[j][2]], [prev[j][0] * .9, prev[j][1] + .07, prev[j][2]], kind === 1 ? 0xe9e4d5 : 0xf4f1e8, 1.05)
      }
      prev = row
    }
    quad(prev[0], prev[4], prev[3], prev[1], paint, .9); tri(prev[1], prev[2], prev[3], under, .8);
    const deck = base + H;
    if (!kind) { for (const t of [-.12, .2]) box(0, deck - .24, t * L, B * .86, .05, .28, timber); return }
    if (kind === 1) {
      box(0, deck, L * .16, B * .5, 1.55, L * .2, 0xf4f1e8); box(0, deck + 1.55, L * .15, B * .6, .1, L * .25, paint);
      box(0, deck + .8, L * .16, B * .52, .5, L * .16, 0x2b3a46);
      box(0, deck, -L * .16, .1, 2.6, .1, 0xd8cfba); box(0, deck, -L * .1, B * .4, .42, L * .16, 0xcfc6b0)
    } else if (kind === 2) {
      box(0, deck, -L * .04, B * .7, .62, L * .4, 0xf6f5f0); box(0, deck + .58, .02 * L, B * .6, .5, L * .24, 0x24333d); box(0, deck + 1.06, .03 * L, B * .64, .07, L * .27, 0xf6f5f0);
      box(0, deck - .3, L * .53, .5, .9, .35, dark)
    } else {
      box(0, deck, -L * .03, B * .52, .42, L * .42, 0xf6f5f0); box(0, .12, L * .04, .16, base, L * .26, under);
      cylinder(0, -L * .08, deck, .07, L * 1.15, 0xd3d7d8, 6); box(0, deck + 1.1, L * .16, .14, .2, L * .44, 0x2c5a78)
    }
    if (detail && kind === 1) for (const s of [-1, 1]) for (const t of [-.2, .05, .3]) box(s * B * .5, base + H * .55, t * L, .16, .5, .3, 0x1f2426)
  }
  function stands(L, B) {
    for (const t of [-.25, .05, .33]) box(0, 0.01, t * L, .9, .62, .26, timber);
    for (const s of [-1, 1]) for (const t of [-.18, .28]) { box(s * B * .44, .01, t * L, .08, 1.05, .08, mustard); box(s * B * .44, .01, t * L, .5, .06, .5, mustard) }
  }
  function trolley(L) {
    for (const s of [-1, 1]) box(s * .55, .4, 0, .1, .12, L * .9, steel);
    for (const t of [-.3, .3]) { box(0, .42, t * L, 1.3, .1, .14, steel); for (const s of [-1, 1]) box(s * .75, .02, t * L, .16, .5, .5, dark) }
    for (const t of [-.2, .2]) box(0, .5, t * L, 1.1, .14, .16, timber)
  }
  function outboard(u, y, v, k) { box(u, y + .5, v, .34, .46, .5, k); box(u, y - .05, v, .13, .6, .18, 0x9aa1a1); box(u, y - .15, v + .06, .08, .14, .4, 0x9aa1a1) }

  add(X, Z, detail => localFrame(X, Z, 0, () => { dwelling(detail); shed(detail) }));
  waterfrontLabel(X, Z, 0, mid, 4.76, D + .05, 9.4, .98, 'TALLER LUQUE', '#f0c25a', '900', null);
  waterfrontLabel(X, Z, 0, (U0 + U1) / 2, 3.02, D + .06, 2.5, .36, 'OFICINA', '#f6f3ea', 'bold', '#1f5a68');
  waterfrontLabel(X + U2, Z, -PI / 2, 0, 2.35, .06, 11, 1.5, 'MOTORES MARINOS', '#1f5a68', '900', null);

  // --------------------------------------------------------- the yard --
  const YARD = [[-221, 1198], [-136.6, 1198], [-136.6, 1257], [-181, 1257], [-181, 1286], [-196, 1286], [-207, 1266], [-215, 1240]];
  const FORE = [[-181, 1256], [-136.6, 1256], [-136.6, 1284], [-146, 1290], [-168, 1309], [-181, 1296]];
  // [x, z, turn, length, beam, height, topsides, bottom, kind]
  const FLEET = [[-211, 1208, .06, 8.6, 2.9, 1.5, 0xf2efe6, 0x2f5f7a, 1], [-201.5, 1207, -.04, 7.4, 2.5, 1.3, 0x2f7f92, 0xa8402c, 1], [-192, 1208, .03, 9.2, 2.9, 1.5, 0xf6f5f0, 0x20405c, 3],
    [-182.5, 1207, 3.1, 6.4, 2.3, 1.1, 0xf6f5f0, 0x33383a, 2], [-173, 1208, .05, 7.8, 2.7, 1.4, 0xb5442f, 0x2b5f4a, 1],
    [-206, 1229, 3.18, 7, 2.5, 1.3, 0x3f7f5a, 0xa8402c, 1], [-196, 1230, .02, 7.6, 2.6, 1.3, 0xf2efe6, 0x8c3f31, 2], [-186.5, 1230, 3.12, 8.4, 2.8, 1.45, 0xe0a93a, 0x2f5f7a, 1], [-177, 1229, -.05, 8.8, 2.8, 1.5, 0xe9ecec, 0xa8402c, 3]];
  FLEET.forEach(([x, z, a, L, B, H, paint, under, kind]) => {
    solidBox(x, z, B * .9, L * .92, a, 'post');
    add(x, z, detail => localFrame(x, z, a, () => { boat(L, B, H, paint, under, kind, detail); stands(L, B) }))
  });
  // Blue travelling hoist beside the quay with a boat in its slings.
  const HX = -157, HZ = 1222;
  for (const u of [-3, 3]) for (const v of [-3.4, 3.4]) solidBox(HX + u, HZ + v, .7, 1, 0, 'post');
  add(HX, HZ, detail => localFrame(HX, HZ, 0, () => {
    const blue = 0x2c6a9a;
    for (const u of [-3, 3]) {
      for (const v of [-3.4, 3.4]) { box(u, .8, v, .34, 5.4, .34, blue); cylinder(u, v, 0.02, .55, .9, dark, 8) }
      box(u, 6, 0, .42, .5, 7.6, blue); box(u, 1.1, 0, .3, .3, 6.6, blue)
    }
    for (const v of [-3.4, 3.4]) box(0, 6.1, v, 6.2, .45, .4, blue);
    box(3.5, 1.4, 1.6, .7, 1.1, 1.3, mustard);
    boat(7.2, 2.5, 1.3, 0xf2efe6, 0x2f5f7a, 1, detail, 1.7);
    for (const v of [-1.5, 1.7]) for (const s of [-1, 1]) quad([s * 1.33, 1.95, v], [s * 1.33, 1.95, v + .3], [s * 2.6, 6.05, v + .3], [s * 2.6, 6.05, v], 0xd8d3c4, .9);
    for (const v of [-1.5, 1.7]) box(0, 1.62, v + .15, 2.5, .08, .3, 0xd8d3c4)
  }));
  solidBox(HX, HZ, 2.2, 6.6, 0, 'post');

  // Stores, drums, pallets, nets and a stack of tyres.
  const crate = (x, z, a, k) => { solidBox(x, z, 6.06, 2.44, a, 'post'); add(x, z, detail => localFrame(x, z, a, () => {
    box(0, 0, 0, 6.06, 2.59, 2.44, k);
    if (detail) { for (let u = -2.8; u < 3; u += .4) for (const s of [-1, 1]) box(u, .15, s * 1.23, .16, 2.3, .06, k); for (const s of [-.55, .55]) box(3.05, .15, s, .05, 2.3, .06, 0xd9d3c3) }
  })) };
  crate(-203, 1254, 1.2, petrol); crate(-209.5, 1250, 1.2, 0xa9502f);
  const heap = (x, z, kind) => { solidCircle(x, z, 1.05, 'wall'); add(x, z, detail => {
    if (kind === 'net') for (const [u, v, r, k] of [[0, 0, 1.3, 0x2f6b62], [.9, .4, .9, 0x2f5f7a], [-.7, .6, .8, 0x3f7f5a]]) blob(x + u, .15, z + v, r, r * .62, r, k, 7);
    else if (kind === 'drums') for (const [u, v, k] of [[-.4, -.4, 0x2f6f8f], [.45, -.3, 0xb5442f], [0, .45, 0x2b2f31]]) { cylinder(x + u, z + v, 0, .29, .88, k, 9); if (detail) cylinder(x + u, z + v, .42, .305, .05, 0xc9c7bd, 9) }
    else if (kind === 'tyres') for (const [u, v, n] of [[-.5, 0, 4], [.45, .15, 3], [0, -.8, 2]]) for (let i = 0; i < n; i++) { cylinder(x + u, z + v, i * .24 + .005, .4, .21, 0x1f2325, 10); }
    else { for (let i = 0; i < 4; i++) box(x, .02 + i * .16, z, 1.2, .1, 1, timber, i * .05); box(x, .66, z, 1, .5, .8, 0xc9c0aa) }
    if (kind === 'net' && detail) for (let i = 0; i < 9; i++) blob(x + 1.2 * cos(i * 2.4), .55 + .2 * sin(i * 3), z + .9 * sin(i * 2.4), .14, .14, .14, i % 3 ? 0xe07a2f : 0xf0e6cc, 5)
  }) };
  for (const [x, z, k] of [[-186, 1246, 'net'], [-190.5, 1249, 'net'], [-195, 1262, 'drums'], [-183.5, 1253, 'pallets'], [-150.5, 1252, 'tyres'], [-148, 1240, 'net'], [-199, 1268, 'pallets'], [-151, 1267, 'drums'], [-151, 1203, 'pallets']]) heap(x, z, k);

  // By the office: a bench, engines for sale, the radio table, a drinks machine.
  add(X - 8, Z + 9.4, detail => {
    const x = X - 8, z = Z + 9.4;
    box(x - 3.3, 0, z - 1.75, .95, 1.85, .7, 0xb5442f); box(x - 3.3, .5, z - 1.38, .7, 1.1, .05, 0xdfe9ea);
    box(x + 3, .55, z - 1.4, 1.9, .08, .5, timber); for (const u of [2.2, 3.8]) box(x + u, 0, z - 1.4, .1, .95, .4, steel);
    for (const [u, k] of [[2.4, 0xe8e6dd], [3, 0x20303a], [3.6, 0x2f6f8f]]) outboard(x + u, .72, z - 1.2, k);
    if (!detail) return;
    cylinder(x - 1.6, z + .6, 0, .06, .7, 0xe9e6dc, 5); cylinder(x - 1.6, z + .6, .7, .5, .05, 0xf3f0e6, 10);
    for (const [u, v] of [[-2.5, .6], [-.7, .75]]) { box(x + u, .42, z + v, .5, .05, .5, 0xf3f0e6); box(x + u + (u < -1.6 ? -.24 : .24), .45, z + v, .05, .5, .5, 0xf3f0e6); for (const s of [-.2, .2]) box(x + u + s, 0, z + v, .05, .42, .42, 0xf3f0e6) }
  });
  solidBox(X - 11.3, Z + 7.65, .95, .7, 0, 'post'); solidBox(X - 5, Z + 8, 1.9, .5, 0, 'wall');
  // The anchor of the family on its plinth, and the board that faces the roundabout.
  const AX = -187.5, AZ = 1296;
  solidBox(AX, AZ, 3.4, 1.1, .8, 'wall');
  add(AX, AZ, detail => localFrame(AX, AZ, .8, () => {
    box(0, 0, 0, 3.4, .45, 1, lime); box(0, .45, 0, 3.4, .06, 1.08, petrol);
    for (const u of [-1.5, 1.5]) box(u, .5, 0, .12, 2.7, .12, steel);
    box(0, 1.75, 0, 3.4, 1.35, .1, petrol); box(0, 3.1, 0, 3.5, .08, .16, mustard);
    if (!detail) return;
    box(0, .5, .1, .1, 1.05, .1, dark); box(0, 1.38, .1, .55, .08, .08, dark);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(s * (.12 + i * .17), .52 + i * i * .06, .1, .2, .1, .1, dark)
  }));
  waterfrontLabel(AX, AZ, .8, 0, 2.62, .07, 3, .62, 'TALLER LUQUE', '#f0c25a', '900', null);
  waterfrontLabel(AX, AZ, .8, 0, 2.05, .07, 3, .4, 'varadero · motores · pintura', '#f6f3ea', 'bold', null);

  // Block wall with railings round the yard, open to the quay.
  function site(x, z, fn) { const k = key(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(fn) }
  function fence(pts) {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = hypot(x1 - x0, z1 - z0), n = max(1, Math.round(L / 6)), a = atan2(z1 - z0, x1 - x0);
      solidBox((x0 + x1) / 2, (z0 + z1) / 2, L, .3, a, 'post');
      for (let k = 0; k < n; k++) {
        const p = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], A = p(k / n), B = p((k + 1) / n), ya = elevation(...A), yb = elevation(...B);
        site((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, () => {
          const s = -sin(a) * .1, c = cos(a) * .1;
          for (const q of [-1, 1]) quad([A[0] + s * q, ya - .4, A[1] + c * q], [B[0] + s * q, yb - .4, B[1] + c * q], [B[0] + s * q, yb + .75, B[1] + c * q], [A[0] + s * q, ya + .75, A[1] + c * q], 0xe6e0d0, q > 0 ? .95 : .8);
          quad([A[0] - s, ya + .75, A[1] - c], [B[0] - s, yb + .75, B[1] - c], [B[0] + s, yb + .75, B[1] + c], [A[0] + s, ya + .75, A[1] + c], petrol, 1.1);
          hub.front([A[0], ya + .75, A[1]], [B[0], yb + .75, B[1]], [B[0], yb + 2, B[1]], [A[0], ya + 2, A[1]], 64, 3, 1, .8);
          box(A[0], ya - .3, A[1], .26, 2.45, .26, 0xe6e0d0, a)
        })
      }
    }
  }
  fence([[-141, 1196.5], [-222, 1196.5], [-216.5, 1240], [-208.5, 1266], [-198, 1287], [-183, 1290]]);
  // Yard lamps.
  const lamp = (x, z, a) => { solidCircle(x, z, .16, 'post'); add(x, z, () => {
    cylinder(x, z, 0, .1, 6.4, steel, 6); box(x + cos(a) * .7, 6.3, z + sin(a) * .7, 1.6, .08, .1, steel, a); box(x + cos(a) * 1.4, 6.2, z + sin(a) * 1.4, .6, .12, .28, 0xe8e6da, a)
  }) };
  for (const [x, z, a] of [[-190, 1218.5, 0], [-166, 1218.5, PI], [-182.6, 1270, 0], [-150, 1280, 2.6]]) lamp(x, z, a);

  // ------------------------------------------------ across the dock road --
  // The road leaves the yard towards the south-east: s metres along it, r to
  // the right of its axis (away from the water).
  const RA = atan2(1377 - 1290, 75 + 141), ru = cos(RA), rv = sin(RA);
  const road = (s, r) => [-141 + ru * s - rv * r, 1290 + rv * s + ru * r];
  // Ten net stores, each door in the colour of its boat.
  const [SX, SZ] = road(86, 11.6), SA = RA + PI, UNITS = 10, W = 4;
  localObstacle([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [SX + cos(SA) * i * UNITS * W / 2 - sin(SA) * j * 2.3, SZ + sin(SA) * i * UNITS * W / 2 + cos(SA) * j * 2.3]), 'building', 3.1);
  const doorTones = [0x2f6f8f, 0xb5442f, 0x3f7f5a, 0xe0a93a, 0x1f5a68, 0xf2efe6, 0x8c4a2f, 0x5b7f9a, 0x6b7f3a, 0xa8402c];
  add(SX, SZ, detail => localFrame(SX, SZ, SA, () => {
    const half = UNITS * W / 2, v = 2.3, lo = 2.75, hi = 3.35;
    const run = (a, b, y0, y1, V, id, cols, light, tint = 0xffffff) => skin([a, y0, V], [b, y0, V], [b, y1, V], [a, y1, V], id, cols, 1, tint, light);
    run(-half, half, .02, hi, v, SKIN.wall, 12, 1, lime);
    run(half, -half, .02, lo, -v, SKIN.vents, 12, .74, lime);
    for (const s of [-1, 1]) quad([s * half, -.3, -v], [s * half, -.3, v], [s * half, hi, v], [s * half, lo, -v], lime, .85);
    skin([-half - .3, hi + .02, v + .45], [half + .3, hi + .02, v + .45], [half + .3, lo - .02, -v - .3], [-half - .3, lo - .02, -v - .3], SKIN.deck, 9, 1, 0xd98f62, 1);
    quad([-half - .3, hi - .13, v + .45], [half + .3, hi - .13, v + .45], [half + .3, hi + .02, v + .45], [-half - .3, hi + .02, v + .45], petrol, 1);
    for (let i = 0; i < UNITS; i++) {
      const u = -half + (i + .5) * W, k = doorTones[i];
      box(u, 0.02, v, 2.3, 2.45, .12, 0xd9d3c3); box(u, .03, v + .04, 2, 2.28, .1, k);
      if (!detail) continue;
      for (const t of [-.5, 0, .5]) box(u + t, .04, v + .095, .035, 2.26, .02, dark);
      box(u + .16, 1.05, v + .11, .07, .22, .05, 0xd8cfba);
      box(u - half * 0 + 1.55, 2.2, v + .02, .34, .3, .05, petrol); box(u + W / 2, 0.02, v + .03, .12, hi - .15, .1, 0xe9e4d5)
    }
    // What the crews leave outside: pots, boxes, nets on a rail, a chair.
    if (!detail) return;
    for (const [i, t] of [[0, -1.6], [3, 1.6], [6, -1.6], [8, 1.5]]) {
      const u = -half + (i + .5) * W + t;
      for (let j = 0; j < 3; j++) box(u, .01 + j * .27, v + .6, .62, .24, .42, j & 1 ? 0x2f6f8f : 0xd8d3c4, j * .12)
    }
    for (const i of [1.5, 5.5]) { const u = -half + i * W; blob(u, .3, v + .8, .85, .42, .6, 0x2f6b62, 7); for (let j = 0; j < 5; j++) blob(u - .6 + j * .3, .68, v + .85, .12, .12, .12, 0xe07a2f, 5) }
    for (const i of [4.5, 7.5]) { const u = -half + i * W; for (const s of [-1, 1]) box(u + s * .55, 0, v + .9, .05, .62, .05, timber); for (let j = 0; j < 4; j++) box(u - .45 + j * .3, 0.02, v + 1, .24, .5, .5, 0x9b8458, .2 * j) }
  }));
  waterfrontLabel(SX, SZ, SA, 0, 3.0, 2.42, 7.5, .42, 'CUARTOS DE ARMADORES', '#f6f3ea', 'bold', '#1f5a68');
  // Skiffs on their trailers beside the stores, nets drying on rails behind.
  [[34, 10.6, 5.4, 0xf2efe6, 0], [40.5, 10.8, 6, 0x2f7f92, 2], [47, 10.6, 5.2, 0xb5442f, 0], [53.5, 10.9, 6.2, 0xf6f5f0, 2]].forEach(([s, r, L, paint, kind]) => {
    const [x, z] = road(s, r), a = RA + .05 * (s % 3 - 1);
    solidBox(x, z, 2, L, a, 'post');
    add(x, z, detail => localFrame(x, z, a, () => { boat(L, 2, .9, paint, 0x33383a, kind, detail); trolley(L); box(0, .42, -L * .62, .1, .1, 1.6, steel) }))
  });
  for (let i = 0; i < 4; i++) {
    const [x, z] = road(70 + i * 11, 20);
    add(x, z, detail => localFrame(x, z, RA, () => {
      for (const u of [-3.5, 0, 3.5]) box(u, 0, 0, .1, 1.5, .1, timber);
      box(0, 1.42, 0, 7.3, .08, .08, timber);
      const k = [0x2f6b62, 0x2f5f7a, 0x8c4a2f, 0x3f7f5a][i];
      for (let j = 0; j < (detail ? 9 : 4); j++) { const w = 6.6 / (detail ? 9 : 4), u = -3.3 + j * w; for (const s of [-1, 1]) quad([u, 1.5, 0], [u + w, 1.5, 0], [u + w, .28 + .16 * sin(j * 2 + i), s * .42], [u, .28 + .16 * sin(j * 2 - 2 + i), s * .42], k, s > 0 ? 1 : .8) }
    }));
    solidBox(x, z, 7.2, .5, RA, 'wall')
  }
  for (let s = 118; s < 222; s += 21) {
    const [x, z] = road(s, 8.4 + 1.5 * sin(s));
    solidCircle(x, z, .3);
    add(x, z, detail => grove(x, z, s % 2 === 0, 0, detail))
  }
  for (const s of [30, 64, 108, 150, 192]) { const [x, z] = road(s, 5.9); lamp(x, z, atan2(-ru, rv)) }
  for (const [x, z] of [[-226, 1208], [-225, 1222], [-222.5, 1236], [-218, 1250]]) add(x, z, detail => oleander(x, z, 1.7, 0, detail));
  for (const s of [57.5, 61, 113.5]) { const [x, z] = road(s, 9); add(x, z, detail => { if (s === 61) seat(x, z, SA); else oleander(x, z, 1.4, 0, detail) }) }
  for (const [x, z] of [[-184.5, 1262], [-184.5, 1277]]) { solidCircle(x, z, .3); add(x, z, () => palm(x, z, 6.2)) }

  // No wild plants or field walls in the entrance or on the quay.
  const free = hub.keepClear;
  hub.keepClear = (x, z) => x > -200 && x < -137 && z > 1283 && z < 1312 || x >= -137 && x < -122 && z > 1000 && z < 1290 || !!free?.(x, z);

  // -------------------------------------------------------- ground paint --
  const APRON = [road(26, 6.5), road(112, 6.5), road(112, 17), road(26, 17)];
  const trace = (c, p) => { c.beginPath(); p.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); c.closePath() };
  const stains = [[-164, 1279, 1.5], [-158.5, 1282, 1.1], [-171, 1283, 1.7], [-189, 1219, 1.6], [-200, 1218, 1.2], [-157, 1236, 1.9], [-176, 1246, 1.4], [-165, 1249, 1.2], [-148, 1275, 1.2]];
  const before = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    before(c, x, z, detail);
    if (x > -20 || x + 120 < -230 || z > 1380 || z + 120 < 1190) return;
    c.save();
    c.fillStyle = '#a4a4a2'; trace(c, YARD); c.fill();
    c.fillStyle = '#a9a9a7'; trace(c, APRON); c.fill();
    c.fillStyle = '#b9b9b7'; trace(c, FORE); c.fill();
    if (detail) {
      c.save(); c.beginPath();
      for (const p of [YARD, FORE]) { p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.closePath() }
      c.clip();
      c.strokeStyle = '#80807e80'; c.lineWidth = .08;
      for (let a = -222; a < -139; a += 5) { c.beginPath(); c.moveTo(a, 1196); c.lineTo(a, 1312); c.stroke() }
      for (let b = 1197; b < 1312; b += 5) { c.beginPath(); c.moveTo(-223, b); c.lineTo(-139, b); c.stroke() }
      for (const [a, b, r] of stains) { const g = c.createRadialGradient(a, b, .1, a, b, r); g.addColorStop(0, '#2a2a2a70'); g.addColorStop(.6, '#3a3a3a38'); g.addColorStop(1, '#3a3a3a00'); c.fillStyle = g; c.fillRect(a - r, b - r, 2 * r, 2 * r) }
      // Keep clear in front of the two doors.
      c.strokeStyle = '#d9a23a'; c.lineWidth = .14;
      for (const [a, b] of DOORS) c.strokeRect(X + a, Z + D + .4, b - a, 4.6);
      c.restore()
    }
    c.restore()
  };
  return { x: X, z: Z, boat, trolley }
})();

export { taller };
