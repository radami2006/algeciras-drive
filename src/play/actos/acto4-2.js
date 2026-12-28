// What H23 to H25 need in the game: sets (addSet), steps (addStep), props (addThings)
// and the looks of people (addLooks). The data is in story/acto4-2.js.
import { addLooks } from '../staging.js';
import { POSES } from '../cinema.js';
import { addThings } from '../platos/util.js';
import './acto4-2-pasos.js';
import './acto4-2-barrio.js';
import './acto4-2-mar.js';

// In the order of cinema.js: arms, lean, nod, how far down.
Object.assign(POSES, {
  esposado: [[.46, -.17, .72, 0], [.46, -.17, .72, 0], -.08, -.16], sitEsposado: [[.55, -.17, .95, 0], [.55, -.17, .95, 0], -.04, -.08, .43],
  alumbra: [[1.38, -.04, .3, 0], [.04, .1, .22, .9], .02, .06], bombea: [[.72, .06, 1.15, 0], [.6, .02, 1.0, 0], .02], enarbola: [[.95, .12, 1.15, 0], [.35, .2, .6, 0], -.1, -.05],
  sitCristal: [[1.1, -.1, 1.7, 0], [.7, .02, 1.5, 0], .3, .5, .43], baja: [[.35, .12, .2, 0], [.04, .1, .22, 0], -.08, -.3]
});

addLooks({
  // The night of the quay: Encarna in her dressing gown, Loli without her shopping.
  EncarnaNoche: {kind: 'office', skin: 0xd3a07c, top: 0xb7879a, bottom: 0xb7879a, hair: 0x9b958d, face: 3, tall: .93, wide: 1.1, idle: true},
  LoliBarrio: {kind: 'phone', skin: 0xcf9470, top: 0x2f3238, bottom: 0x23262d, hair: 0x5b3522, face: 3, tall: .92, wide: 1.06, idle: true},
  'Uno de los hombres': {colour: '#b8a58a', kind: 'jacket', skin: 0xc88d68, top: 0x3a3f4a, bottom: 0x2b3036, hair: 0x241813, face: 7, tall: 1.02, wide: 1.02},
  Sombra1: {kind: 'jacket', skin: 0xb97f58, top: 0x23262d, bottom: 0x2b3036, hair: 0x15110f, face: 5, tall: 1.05, wide: 1.1},
  Sombra2: {kind: 'jacket', skin: 0xcb9068, top: 0x4a4238, bottom: 0x23262d, hair: 0x241813, face: 1, tall: .99, wide: 1},
  Sombra3: {kind: 'jacket', skin: 0xa9704c, top: 0x2f3b46, bottom: 0x33363c, hair: 0x15110f, face: 7, tall: 1.01, wide: 1.06},
  Sombra4: {kind: 'flatcap', skin: 0xbf8259, top: 0x33363c, bottom: 0x23262d, hair: 0x8a857c, face: 7, tall: .98, wide: 1.08},
  // The family of Quini.
  Rosa: {colour: '#c9a3b4', kind: 'phone', skin: 0xd0966e, top: 0x7a4a5a, bottom: 0x39435a, hair: 0x3a241a, face: 4, tall: .94, wide: .98, idle: true},
  'La niña': {kind: 'nerea', skin: 0xd6a07a, top: 0xc85a5a, bottom: 0x3f5a86, hair: 0x3a241a, face: 4, tall: .68, wide: .82, idle: true},
  // Two years later, with a beard; many years later, grey and in a good jumper. Who comes in then, and Chano out of the water.
  SaúlBarba: {kind: 'jacket', skin: 0xd49a72, top: 0x44566a, bottom: 0x2b3036, hair: 0x1d1512, face: 5, tall: 1.02, wide: 1.02, idle: true},
  SaúlCanas: {kind: 'jacket', skin: 0xc98f6a, top: 0x6a3f42, bottom: 0x2f3138, hair: 0x8d8780, face: 7, tall: 1.01, wide: 1.04, idle: true},
  NereaBlanca: {kind: 'nerea', skin: 0xcf9470, top: 0xe9e2d2, bottom: 0x39435a, hair: 0x2b1a15, face: 0, tall: .97, wide: .96, idle: true},
  ChanoMojado: {kind: 'jacket', skin: 0xb98a70, top: 0x35262d, bottom: 0x23262d, hair: 0x8e8a84, face: 2, tall: .98, wide: 1.01},
  Chico: {colour: '#c9d8e0', kind: 'student', skin: 0xc88d68, top: 0x8a5a3c, bottom: 0x2f3a4a, hair: 0x2b1a15, face: 1, tall: .99, wide: .93, idle: true},
  // Those of the second car, on the hill.
  Batidor1: {kind: 'jacket', skin: 0xb97f58, top: 0x2b3036, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 1.04, wide: 1.06},
  Batidor2: {kind: 'jacket', skin: 0xcb9068, top: 0x54604a, bottom: 0x2f3a4a, hair: 0x241813, face: 1, tall: 1, wide: 1.02}
});

// Letters cut in stone, three by five.
const LETRA = {A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], I: [7, 2, 2, 2, 7], L: [4, 4, 4, 4, 7], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], V: [5, 5, 5, 5, 2], 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6], 5: [7, 4, 6, 1, 6], 9: [7, 5, 7, 1, 6], '-': [0, 0, 7, 0, 0], ' ': [0, 0, 0, 0, 0]};
const grabado = (texto, y, k) => [...texto].flatMap((c, i) => LETRA[c].flatMap((fila, j) => {
  // Whole strokes instead of dots.
  const x = (i * 4 - texto.length * 2 + .5) * k, on = [4, 2, 1].map(b => !!(fila & b)), out = []; for (let n = 0; n < 3; n++) if (on[n]) { let m = n; while (on[m + 1]) m++; out.push([x + (n + m) / 2 * k, y - j * k, .062, (m - n + 1) * k, k, .006, 0x3a3d40]); n = m } return out
}));
const lapida = (...lineas) => [[0, .06, .12, 1.3, .12, .7, 0xb9b4a8], [0, .62, 0, 1.12, 1.05, .12, 0xe6e2d8], [0, 1.17, 0, .9, .1, .12, 0xe6e2d8], ...lineas.flatMap(([t, y, k]) => grabado(t, y, k))];

addThings({
  lapidaDani: () => lapida(['DANIEL', .98, .024], ['BAREA RIOS', .78, .021], ['1993-2015', .54, .021]),
  lapidaNicolas: () => lapida(['NICOLAS', .92, .024], ['VELA', .7, .024]),
  // Dani's red engine, on its bed, and the two wires that start it.
  motorRojo: () => [[0, .06, 0, .7, .1, .95, 0x5a4632], [0, .34, 0, .42, .46, .74, 0xb23a2c], [0, .6, 0, .3, .1, .62, 0xc4503c], [0, .3, -.44, .34, .34, .1, 0x2b3036], [0, .3, -.5, .22, .22, .05, 0x9aa0a4], [.27, .4, .05, .1, .09, .6, 0x5a4a42], [-.26, .3, .1, .08, .2, .3, 0x9aa0a4], ...[-.21, -.07, .07, .21].map(z => [0, .68, z, .09, .07, .07, 0x23272b]), [.16, .68, .28, .08, .1, .08, 0xd8a62a]],
  cables: () => [[-.06, 0, 0, .012, .012, .34, 0xc0392b], [.06, .01, .02, .012, .012, .3, 0x23272b], [0, .01, -.16, .13, .012, .012, 0xc0392b], [0, .02, -.13, .025, .025, .03, 0xe8c25a]],
  relojPuesto: () => [[0, 0, 0, .075, .035, .05, 0x2b3036], [0, .022, 0, .042, .012, .042, 0xc7ccd0], [0, .029, 0, .032, .003, .032, 0xe9e4d6], [0, .031, .006, .004, .002, .016, 0x15181b]],
  // A line in loops, hanging from the hand.
  rollo: () => [0, 1, 2].flatMap(k => Array.from({length: 14}, (_, i) => { const a = i * Math.PI / 7 + k * .2, r = .105 + k * .008; return [(k - 1) * .022, r * 1.3 * Math.cos(a), r * Math.sin(a), .02, .052, .05, i % 2 ? 0xc9b27e : 0xb99f69] })),
  nudo: () => [...Array.from({length: 26}, (_, i) => { const a = i * Math.PI / 13; return [.285 * Math.cos(a), 0, .285 * Math.sin(a), .055, .05, .055, i % 2 ? 0xc9b27e : 0xb99f69] }), [.36, 0, .1, .16, .1, .12, 0xc9b27e], [.36, .05, -.04, .1, .08, .16, 0xb99f69], [.62, -.12, .06, .5, .05, .05, 0xc9b27e]],
  bufanda: () => [[0, 0, 0, .19, .07, .2, 0x7a3b3f], [0, .03, 0, .16, .05, .17, 0x8c474a], [.05, -.18, .12, .09, .32, .04, 0x7a3b3f], [.05, -.33, .12, .09, .04, .04, 0xe0d2b8]],
  ramita: () => [[0, 0, 0, .5, .02, .02, 0x5a4632], [.1, .02, .08, .2, .02, .1, 0x5d7248], [-.1, .02, -.08, .2, .02, .1, 0x4d6240], [.24, .01, -.04, .16, .02, .09, 0x5d7248]],
  chaqueta: () => [[0, 0, 0, .56, .1, .34, 0x3f7a52], [0, -.2, .17, .54, .42, .06, 0x3f7a52], [-.3, -.18, 0, .1, .4, .24, 0x376b48], [.3, -.18, 0, .1, .4, .24, 0x376b48]],
  soga: () => Array.from({length: 12}, (_, i) => { const t = i / 11; return [.1 + 2.5 * t, -.55 * Math.sin(Math.PI * t) - .5 * t, 0, .26, .035, .035, i % 2 ? 0xc9b27e : 0xb99f69] }),
  // The searchlight on the roof of the wheelhouse.
  foco: () => [[0, 0, 0, .26, .26, .22, 0x2b3036], [.13, 0, 0, .03, .22, .18, 0xfff6d8]],
  flores: () => [[0, .14, 0, .03, .28, .03, 0x4d6240], [.05, .12, .02, .02, .24, .02, 0x4d6240], [-.05, .12, .02, .02, .24, .02, 0x4d6240], [0, .3, 0, .09, .07, .09, 0xf0e6da], [.08, .27, .03, .08, .07, .08, 0xd9607a], [-.08, .27, .03, .08, .07, .08, 0xe8b23a], [.02, .27, .09, .08, .07, .08, 0xf0e6da], [0, .1, .02, .11, .1, .09, 0xd8cfb4]],
  hamburguesa: () => [[0, 0, 0, .13, .03, .13, 0xc98f4a], [0, .022, 0, .14, .018, .14, 0x5a3322], [0, .036, 0, .145, .01, .145, 0xe8b23a], [0, .05, 0, .14, .018, .14, 0x5a3322], [0, .064, 0, .15, .01, .15, 0x6b8f3f], [0, .09, 0, .13, .04, .13, 0xd09a52], [0, .115, 0, .09, .015, .09, 0xd8a560]],
  // The doll of the van, that beats the drum with a little motor.
  munecoBombo: () => [[0, .04, 0, .5, .08, .5, 0x2b3036], [-.09, .28, 0, .11, .4, .13, 0x23262d], [.09, .28, 0, .11, .4, .13, 0x23262d], [0, .68, 0, .36, .44, .24, 0x3f7a52], [0, 1.05, 0, .25, .28, .25, 0xe0b088], [0, 1.22, 0, .28, .1, .28, 0x6a2f2c], [-.06, 1.08, -.13, .035, .035, .01, 0x15181b], [.06, 1.08, -.13, .035, .035, .01, 0x15181b], [0, .99, -.13, .1, .025, .01, 0xb23a2c], [0, .62, -.3, .5, .42, .22, 0xefe8d4], [0, .62, -.3, .42, .5, .22, 0xefe8d4], [0, .62, -.3, .52, .44, .05, 0xb23a2c], [-.27, .72, -.16, .1, .1, .34, 0x3f7a52], [.27, .8, -.16, .1, .1, .34, 0x3f7a52], [.27, .9, -.36, .04, .22, .04, 0xc9b27e], [.27, 1.02, -.38, .1, .1, .1, 0xefe8d4]],
  // The box of croquettes, with its lid; and the oldest page of the notebook, in the hand of a child.
  taper: () => [[0, .035, 0, .24, .07, .17, 0xdfe6e4], [0, .04, 0, .22, .05, .15, 0xc98a42], [0, .076, 0, .25, .014, .18, 0x3f7fb0]],
  hojaVieja: () => [[0, .004, 0, .215, .007, .155, 0x2f4a3a], [-.052, .012, 0, .1, .012, .146, 0xe2d3a8], [.052, .012, 0, .1, .012, .146, 0xe6d8b0], ...Array.from({length: 13}, (_, i) => [(i % 2 ? .05 : -.054) + Math.sin(i * 3) * .008, .0185, -.06 + (i >> 1) * .02 + Math.sin(i * 5) * .002, .05 + .02 * Math.sin(i * 2.3), .001, .0035, i % 5 ? 0x35558f : 0x9a3a30]), [.05, .0185, .058, .014, .001, .014, 0x9a3a30]],
  cajaZapatos: () => [[0, .06, 0, .34, .12, .2, 0xb8674a], [0, .125, .01, .355, .03, .215, 0xe6ddc8], [.18, .06, 0, .005, .06, .1, 0xf4ecdb]],
  // Handcuffs, across the two wrists.
  esposas: () => [[-.07, 0, 0, .075, .02, .085, 0xb8bec4], [.07, 0, 0, .075, .02, .085, 0xb8bec4], [-.07, 0, 0, .05, .024, .06, 0x2b3036], [.07, 0, 0, .05, .024, .06, 0x2b3036], [0, 0, 0, .07, .012, .014, 0x9aa0a4]],
  llaveInglesa: () => [[0, .13, 0, .035, .36, .016, 0xaab2b6], [0, .33, 0, .1, .07, .022, 0xc4cacb], [-.03, .38, 0, .035, .06, .022, 0xc4cacb], [.04, .385, 0, .03, .07, .022, 0xc4cacb]]
});
