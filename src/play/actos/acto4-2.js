// What H23 to H25 need in the game: sets (addSet), steps (addStep), props (addThings)
// and the looks of people (addLooks). The data is in story/acto4-2.js.
import { addLooks } from '../staging.js';
import { POSES } from '../cinema.js';
import { addThings } from '../platos/util.js';
import './acto4-2-pasos.js';
import './acto4-2-barrio.js';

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
  // Those of the second car, on the hill.
  Batidor1: {kind: 'jacket', skin: 0xb97f58, top: 0x2b3036, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 1.04, wide: 1.06},
  Batidor2: {kind: 'jacket', skin: 0xcb9068, top: 0x54604a, bottom: 0x2f3a4a, hair: 0x241813, face: 1, tall: 1, wide: 1.02}
});

addThings({
  // The box of croquettes, with its lid; and the oldest page of the notebook, in the hand of a child.
  taper: () => [[0, .035, 0, .24, .07, .17, 0xdfe6e4], [0, .04, 0, .22, .05, .15, 0xc98a42], [0, .076, 0, .25, .014, .18, 0x3f7fb0]],
  hojaVieja: () => [[0, .004, 0, .215, .007, .155, 0x2f4a3a], [-.052, .012, 0, .1, .012, .146, 0xe2d3a8], [.052, .012, 0, .1, .012, .146, 0xe6d8b0], ...Array.from({length: 13}, (_, i) => [(i % 2 ? .05 : -.054) + Math.sin(i * 3) * .008, .0185, -.06 + (i >> 1) * .02 + Math.sin(i * 5) * .002, .05 + .02 * Math.sin(i * 2.3), .001, .0035, i % 5 ? 0x35558f : 0x9a3a30]), [.05, .0185, .058, .014, .001, .014, 0x9a3a30]],
  cajaZapatos: () => [[0, .06, 0, .34, .12, .2, 0xb8674a], [0, .125, .01, .355, .03, .215, 0xe6ddc8], [.18, .06, 0, .005, .06, .1, 0xf4ecdb]],
  // Handcuffs, across the two wrists.
  esposas: () => [[-.07, 0, 0, .075, .02, .085, 0xb8bec4], [.07, 0, 0, .075, .02, .085, 0xb8bec4], [-.07, 0, 0, .05, .024, .06, 0x2b3036], [.07, 0, 0, .05, .024, .06, 0x2b3036], [0, 0, 0, .07, .012, .014, 0x9aa0a4]],
  llaveInglesa: () => [[0, .13, 0, .035, .36, .016, 0xaab2b6], [0, .33, 0, .1, .07, .022, 0xc4cacb], [-.03, .38, 0, .035, .06, .022, 0xc4cacb], [.04, .385, 0, .03, .07, .022, 0xc4cacb]]
});
