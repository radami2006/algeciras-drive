import { buildings, hypot, max, min } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { localObstacle, solidCircle } from '../core/roam.js';
import { box, cylinder, quad } from '../scene/world.js';
import { tube } from '../scene/waterfront.js';
import { crown } from '../scene/shadetrees.js';
import { insideRing } from '../core/roam.js';
import { hub } from '../core/hub.js';
import { camara } from './camara.js';
import { site } from './campo.js';
import { claim, letters, settle } from './naves.js';
import { terraces } from './terraces.js';

// The business centre of the Zona Franca de Cádiz, next to the Cámara on the
// north side (carretera del Cementerio). A white frame with dark mesh and glass
// in front of two paved courts at street level; between them a grass bank, and
// behind it a long building sunk to the level of the esplanade next door, with
// its roof as a terrace. Plan: PNOA orthophoto and cadastre. Front: Google
// Street View from the avenue (December 2026), used only as a reference.
// Heights by comparison with the IGN terrain model; the back is approximate.
const { O, U, D, FRONT, kerb, lerp, smooth, P, TS } = camara;
const WHITE = 0xe9e7e1, JOINT = 0xbdbab2, DARK = 0x25272a, MESH = 0x34363a, CORTEN = 0x5b2c22, GRASS = 0x748c42, GRAVEL = 0xa39786;
const COURT = 13.55, DECK = D + .28, S0 = -71.6, S1 = -41.4, FACE = 12, TOP = 22.4, SILL = 17.2, HEAD = 21.25;

for (const [x, z, h] of [[-644, -1474.5, 9], [-661.7, -1466.4, 9], [-585.7, -1483, 4]]) {
  const b = buildings.find(b => Math.abs(b[1][0] - x) < .06 && Math.abs(b[1][1] - z) < .06); if (b) claim(b[1], h)
}
settle();

const court = (s, w) => lerp(kerb(s), COURT, (FRONT - w) / 6);
const mound = (s, w) => lerp(kerb(s), D - .1, (FRONT - w) / 11.4);
const northBank = (s, w) => lerp(kerb(s), D, smooth((FRONT - w) / 15));
const land = terraces(O, U, [
  { s: [-74, -63.6], w: [8, FRONT], h: court, color: 0xaaa69c, joints: 2.4, step: 4 },
  { s: [-63.6, -50.2], w: [FACE, FRONT], h: mound, color: GRASS, grass: true },
  { s: [-50.2, S1], w: [8, FRONT], h: court, color: 0xaaa69c, joints: 2.4, step: 4 },
  { s: [-63.6, S1], w: [-67, FACE], h: DECK, color: GRAVEL },
  { s: [-75.4, -63.6], w: [-67, 8], h: DECK, color: GRAVEL },
  { s: [-82, -74], w: [-60, FRONT], h: northBank, color: 0x66793f, grass: true, step: 2.5 }
]);
const wall = (a, b, c, d, y0, y1, k, f = 1) => quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], k, f);
// A plain volume with a coping and a darker roof.
function volume(s0, s1, w0, w1, y0, y1, k = WHITE, roof = 0xa7a49d) {
  wall(s0, w1, s1, w1, y0, y1, k, 1); wall(s1, w1, s1, w0, y0, y1, k, .9); wall(s1, w0, s0, w0, y0, y1, k, .72); wall(s0, w0, s0, w1, y0, y1, k, .78);
  quad([s0, y1 - .3, w0], [s1, y1 - .3, w0], [s1, y1 - .3, w1], [s0, y1 - .3, w1], roof, 1)
}
// Dark panes with thin mullions on a wall that runs along s.
function panes(s0, s1, w, y0, y1, out, detail, step = 1.05, rows = 3) {
  wall(s0, w, s1, w, y0, y1, DARK, 1); if (!detail) return;
  const n = Math.round((s1 - s0) / step), e = out * .05;
  for (let i = 0; i <= n; i++) box(s0 + (s1 - s0) * i / n, y0, w + e, i % 3 ? .045 : .11, y1 - y0, .05, i % 3 ? 0x4b4e52 : 0x15171a);
  for (let j = 0; j <= rows; j++) box((s0 + s1) / 2, y0 + (y1 - y0) * j / rows - .03, w + e, s1 - s0, .06, .05, 0x4b4e52);
  // A few lit rooms and pale blinds behind the mesh.
  for (let i = 0; i < n; i += 4) if ((i * 7 + rows) % 3) wall(s0 + (i + .15) * step, w + out * .02, s0 + (i + 1.9) * step, w + out * .02, y0 + (y1 - y0) * .4, y1 - .15, i % 8 ? 0x52575b : 0x83817a, 1)
}
land.place(detail => {
  land.draw(detail);
  const { wall: raise } = land;
  // Rusted steel cheeks of the courts, and the stone edge of the bank.
  raise(S1, FRONT, S1, FACE, (s, w) => court(s, w) - .4, (s, w) => camara.land.surface(s + .3, w) + .12, CORTEN, 1, .08);
  raise(-74, FRONT, -74, 8, (s, w) => court(s, w) - .4, (s, w) => northBank(s, w) + .12, CORTEN, .9, .08);
  raise(-63.6, FRONT, -63.6, FACE, (s, w) => court(s, w) - .4, (s, w) => mound(s, w) + .12, CORTEN, 1, .08);
  raise(-50.2, FRONT, -50.2, FACE, (s, w) => court(s, w) - .4, (s, w) => mound(s, w) + .16, 0xc9c1b1, .95, .36);

  // The front: a frame round two floors, open below on the left.
  const back = FACE - .75;
  wall(S0, FACE, S1, FACE, HEAD, TOP, WHITE); wall(S0, FACE, -50.6, FACE, SILL, SILL + 1.35, WHITE);
  wall(S0, FACE, S0 + 1.2, FACE, SILL + 1.35, HEAD, WHITE); wall(S1 - 1.5, FACE, S1, FACE, COURT - .3, HEAD, WHITE);
  wall(-50.6, FACE, -49.9, FACE, D - .2, SILL + 1.35, WHITE);
  for (const [a, b, c, d, f] of [[S0 + 1.2, HEAD, S1 - 1.5, HEAD, .55], [S0, SILL, -50.6, SILL, .5], [S0 + 1.2, SILL + 1.35, -50.6, SILL + 1.35, 1.1]]) quad([a, b, FACE], [c, d, FACE], [c, d, back], [a, b, back], WHITE, f);
  for (const [s, y] of [[S0 + 1.2, SILL + 1.35], [S1 - 1.5, COURT - .2], [-49.9, COURT]]) wall(s, FACE, s, back, y, s === -49.9 ? SILL + 1.35 : HEAD, WHITE, .72);
  panes(S0 + 1.2, -50.2, back, SILL + 1.35, HEAD, 1, detail, 1.05, 2);
  panes(-49.9, S1 - 1.5, back, COURT - .1, HEAD, 1, detail, 1.05, 7);
  // Set back under the first floor: the glazed entrance, columns and plinth.
  panes(S0 + 2, -63.8, 8.4, COURT - .1, SILL - .4, 1, detail, 1.5, 1); wall(S0, 8.4, S0 + 2, 8.4, COURT - .3, SILL, 0xb4b1a8, .8);
  quad([S0, SILL, FACE], [-50.6, SILL, FACE], [-50.6, SILL, 8], [S0, SILL, 8], 0x8b8983, .7);
  panes(-63.4, -50.6, FACE - 2, D - .1, SILL, 1, detail, 1.5, 1);
  for (const s of [-70.6, -64.2]) box(s, COURT - .3, FACE - .6, .5, SILL - COURT + .3, .5, 0xd6d3ca);
  // Sides and roof.
  wall(S1, FACE, S1, -.2, COURT - .4, TOP, WHITE, .92); wall(S0, FACE, S0, 6, SILL, TOP, WHITE, .78); wall(S0, 8.4, S0, 6, COURT - .4, SILL, WHITE, .75); wall(S1, -.2, S0, -.2, DECK - .3, TOP, WHITE, .72);
  quad([S0, TOP - .3, -.2], [S1, TOP - .3, -.2], [S1, TOP - .3, FACE], [S0, TOP - .3, FACE], 0xb0ada5);
  if (detail) { for (let y = 15; y < TOP; y += 1.45) wall(S1 + .012, FACE, S1 + .012, -.2, y, y + .025, JOINT, .9); for (let w = 0; w < FACE; w += 2.4) wall(S1 + .012, w, S1 + .012, w + .025, COURT, TOP, JOINT, .9);
    for (let s = S0 + 3; s < S1; s += 3.4) wall(s, FACE + .012, s + .03, FACE + .012, HEAD, TOP, JOINT) }
  volume(-71, -59, 1.6, 10.4, TOP - .3, TOP + 1.45); volume(-48.6, -42.4, 2.4, 10.9, TOP - .3, TOP + 1.6);
  for (const h of detail ? [.35, .7, 1.05] : [1.05]) tube([[-59, TOP + h - .1, 11.4], [-48.6, TOP + h - .1, 11.4]], .022, 0xb4b6b4);
  for (let s = -59; s <= -48.5; s += 2.08) box(s, TOP - .3, 11.4, .05, 1.3, .05, 0xb4b6b4);

  // The long building behind, its fingers and the low skylights between them.
  volume(-75, -63.6, -66.6, 6, D - 3, 22); volume(-63.6, -50.5, -34.3, -22.5, D, TOP - .4); volume(-63.6, -50.5, -67, -55.6, D - 3, TOP - .4);
  for (const [a, b] of [[-5.8, -1.7], [-22.1, -18.2], [-38.8, -34.7], [-55.3, -51.2]]) volume(-63.4, -52.8, a, b, D, D + 2.7, 0xf1efea, 0xd5d3cc);
  panes(-63.55 + .4, -50.9, -22.45, D + .9, D + 2.6, 1, detail, 1.6, 1); panes(-63.2, -50.9, -55.55, D + .9, D + 2.6, 1, detail, 1.6, 1);
  for (const [a, b] of [[-17.8, -6], [-51, -39]]) { wall(-63.55, a, -63.55, b, D + .8, D + 2.7, DARK, .9); wall(-63.55, a, -63.55, b, D + 3.6, D + 5, DARK, .9) }
  for (const [a, b] of [[-33.6, -23.2], [-66.2, -56.4]]) { wall(-50.45, a, -50.45, b, D + .8, D + 2.8, DARK); wall(-50.45, a, -50.45, b, D + 3.7, D + 5.2, DARK) }
  wall(-75.02, -64, -75.02, 4, D + .9, D + 2.4, DARK, .8); wall(-75.02, -64, -75.02, 4, D + 3.7, D + 5, DARK, .8);
  if (detail) { for (let w = -64; w < 4; w += 3.4) for (const y of [D + .9, D + 3.7]) box(-75.05, y, w, .06, 1.5, .5, WHITE); for (let w = -10; w > -48; w -= 2.75) box(-73, 21.8, w, 3, .5, 1.1, 0xbccfd0) }
  // Edge of the terrace towards the shore: the storey below comes to light.
  const foot = (s, w) => min(D, elevation(...land.at(s, w - 1.5))) - .6;
  raise(-75, -67, S1, -67, foot, DECK + .5, WHITE, .75); raise(-75, -67, -75, -40, (s, w) => min(D, elevation(...land.at(s - 1.5, w))) - .6, D, WHITE, .75);
  wall(-62, -67.05, -43, -67.05, D - 2.7, D - .6, DARK, .9); if (detail) for (let s = -62; s < -42.9; s += 1.9) box(s, D - 2.7, -67.1, .08, 2.1, .06, 0x5b5e60);
  raise(S1, FACE - 12.4, S1, -67, D - .4, DECK + .3, 0xc9c4b8, .9, .25);
  // White palisade between the two plots, and the five flagpoles.
  for (let s = -40.8; s < -28.8; s += detail ? .24 : .72) box(s, D, 5.6, .07, 2.6, .05, 0xdfe1df);
  for (const y of [.3, 2.3]) box(-34.8, D + y, 5.6, 12, .07, .05, 0xdfe1df);
  for (let i = 0; i < 5; i++) { const s = -65 + i * 3.3, w = 13.4, y = land.surface(s, w); cylinder(s, w, y - .2, .045, TOP - .7 - y, 0xe8e8e4, 6) }
  // Agaves on top of the bank.
  for (let i = 0; i < (detail ? 26 : 0); i++) { const s = -62 + (i % 13), w = 12.7 + (i % 3) * .5, y = land.surface(s, w) - .05, a = i * 2.4; quad([s - .1, y, w], [s + .1, y, w], [s + Math.cos(a) * .6, y + .8, w + Math.sin(a) * .5], [s + Math.cos(a) * .6, y + .8, w + Math.sin(a) * .5], i % 2 ? 0x53703a : 0x6d8a4c) }
});
for (let s = -76; s < -40; s += 2.6) { const [x, z] = P(s, 26.6); if (s > -73 && s < -67) continue; solidCircle(x, z, .14); site(x, z, () => { const y = elevation(x, z); cylinder(x, z, y - .1, .08, 1.05, 0x55585a, 8); cylinder(x, z, y + .9, .088, .05, 0x8b8e8e, 8) }) }
const face = (s, w, y, text, wide, high, ink) => { const [x, z] = P(s, w); letters(text, x, y, z, -U[1], U[0], wide, high, ink) };
face(-65.6, FACE + .06, HEAD + .33, 'CENTRO DE NEGOCIOS', 7, .5, '#8f8b80'); face(-59, FACE + .06, HEAD + .26, 'NEXUS', 4.2, .72, '#77756e'); face(-54.6, FACE + .06, HEAD + .3, 'ALGECIRAS', 3.2, .55, '#2f86bd');
face(-45.5, 10.98, TOP + .55, 'ZONAFRANCA CÁDIZ', 5.2, .55, '#55534e');

// The bank and the edges of the courts stop whoever comes in from the street.
for (const line of [[-63.6, FRONT, -63.6, FACE], [-50.2, FRONT, -50.2, FACE], [-63.6, FRONT, -50.2, FRONT], [S1, FRONT, S1, FACE], [-74, FRONT, -74, 6], [-82, FRONT, -74, FRONT]]) localObstacle([...P(line[0], line[1]), ...P(line[2], line[3])], 'wall');
const others = hub.keepClear, RING = [-82, FRONT, S1, FRONT, S1, -67, -82, -67];
hub.keepClear = (x, z) => x > -690 && x < -560 && z > -1500 && z < -1425 && insideRing(...TS(x, z), RING) || !!others?.(x, z);
// Cypresses and a wattle on the north bank.
for (const [s, w, r, h, leaf] of [[-79, 19, 3, 5.6, 7], [-78, 9.5, 1.1, 6.4, 12], [-78.6, 7.4, 1.1, 6.8, 12], [-78, 5.2, 1.2, 6.6, 12], [-78.4, 2.6, 1.1, 6, 12], [-79, -1, 1.2, 6, 12]]) { const [x, z] = P(s, w); site(x, z, detail => crown(x, z, r, h, { leaf, y: land.surface(s, w), detail, clear: .12, tint: .85 })) }
