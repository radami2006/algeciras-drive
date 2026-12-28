// What only act 1 needs in the game: its sets (addSet), its steps (addStep), its
// props (addThings) and the looks of its people (addLooks). Its data is in
// story/acto1.js. No other act touches this file.
import { addLooks } from '../staging.js';
import { addThings } from '../platos/util.js';
import './acto1-casa.js';
import './acto1-pasos.js';
import './acto1-mar.js';
import './acto1-tierra.js';
import './acto1-rescate.js';
import './acto1-marisma.js';
import './acto1-puerto.js';

addThings({
  // Breakfast, a life jacket, field glasses, and what there is on a quay with a bar.
  churro: () => [[0, .02, 0, .024, .024, .15, 0xd69a4a], [0, .027, 0, .014, .006, .14, 0xf0dcb0]],
  churros: () => [[0, .05, 0, .13, .1, .2, 0xe9e2cf], [-.03, .11, -.03, .035, .1, .035, 0xd69a4a], [.03, .12, .02, .035, .12, .035, 0xc98a3a], [0, .1, .06, .035, .08, .035, 0xd69a4a]],
  chaleco: () => [[-.12, -.14, 0, .2, .52, .07, 0xe2602a], [.12, -.14, 0, .2, .52, .07, 0xe2602a], [0, -.17, .02, .06, .44, .03, 0x23262d], [0, -.12, -.038, .45, .045, .008, 0xe9e2cf], [0, -.28, -.038, .45, .045, .008, 0xe9e2cf], [-.12, .14, .01, .08, .06, .07, 0xe2602a], [.12, .14, .01, .08, .06, .07, 0xe2602a]],
  prismaticos: () => [[-.035, .03, 0, .05, .05, .15, 0x1d2226], [.035, .03, 0, .05, .05, .15, 0x1d2226], [0, .035, .01, .04, .03, .05, 0x2b3036]],
  sombrilla: () => [[0, 1.1, 0, .05, 2.2, .05, 0xe8e4da], [0, .05, 0, .5, .1, .5, 0x8d8f88], [0, 2.08, 0, 2.1, .07, 2.1, 0xc8502f], [0, 2.17, 0, 1.4, .12, 1.4, 0xe9e2cf], [0, 2.28, 0, .7, .12, .7, 0xc8502f]],
  mesita: () => [[0, .71, 0, .72, .04, .72, 0xe8e4da], [0, .36, 0, .06, .7, .06, 0x9aa0a4], [0, .02, 0, .44, .04, .44, 0x9aa0a4]],
  // On a watchmaker's counter: the eyeglass, a watch taken apart, and a notebook lying open, full of small lines.
  lupa: () => [[0, .02, 0, .036, .04, .036, 0x15181b], [0, .042, 0, .03, .005, .03, 0x9cc6d0]],
  maquina: () => [[0, .004, 0, .11, .008, .11, 0xe9e2cf], [-.015, .012, 0, .042, .01, .042, 0xc9a24a], [-.015, .019, .004, .018, .005, .018, 0xb8bec4], [.032, .01, .02, .012, .005, .012, 0xc9a24a], [.034, .01, -.014, .009, .005, .009, 0xb8bec4], [.02, .01, -.036, .007, .004, .007, 0x9aa0a4], [.075, .008, 0, .006, .006, .1, 0x9aa0a4]],
  abierta: () => [[0, .004, 0, .215, .007, .155, 0x2f4a3a], [-.052, .012, 0, .1, .012, .146, 0xefe8d4], [.052, .012, 0, .1, .012, .146, 0xefe8d4], ...Array.from({length: 18}, (_, i) => [(i < 9 ? -.052 : .052) - .004 * (i % 3), .0188, -.058 + (i % 9) * .0145, .078 - .008 * (i % 3), .0006, .003, i % 5 ? 0x4a5a78 : 0x8a3f38])],
  // Sunday: a market stall with its awning, the trolley full of shopping, a fork.
  puesto: () => [[0, .42, 0, 1.7, .84, .8, 0x6b8a5a], [0, .87, 0, 1.8, .06, .9, 0xe9e2cf], ...[-.6, -.2, .2, .6].map((x, i) => [x, .96, 0, .36, .14, .7, 0xa9794a]), ...Array.from({length: 24}, (_, i) => [-.72 + (i % 8) * .205, 1.05 + .02 * (i % 3), -.22 + (i / 8 | 0) * .22, .13, .1, .13, [0xc8402f, 0xd98a2f, 0x6f9a3a, 0xc8402f, 0xe0b83a, 0x8a4a6a, 0x5f8a3a, 0xd9602f][i % 8]]),
    [-.86, 1.2, -.4, .05, 2.4, .05, 0x8d9392], [.86, 1.2, -.4, .05, 2.4, .05, 0x8d9392], [-.86, 1.2, .4, .05, 2.4, .05, 0x8d9392], [.86, 1.2, .4, .05, 2.4, .05, 0x8d9392], ...Array.from({length: 7}, (_, i) => [-.84 + i * .28, 2.42, 0, .28, .06, 1.3, i % 2 ? 0xf0ebdd : 0x2f7a5a])],
  carrito: () => [[0, .5, 0, .36, .66, .28, 0x8a2f3a], [0, .5, -.142, .37, .05, .004, 0xe9d9b0], [0, .34, -.142, .37, .03, .004, 0x2f4a3a], [0, .68, -.142, .37, .03, .004, 0x2f4a3a], [0, .86, 0, .38, .07, .3, 0x6b2530], [-.14, .8, .16, .02, 1.2, .02, 0x9aa0a4], [.14, .8, .16, .02, 1.2, .02, 0x9aa0a4], [0, 1.4, .16, .32, .03, .03, 0x23262d], [-.18, .08, .1, .03, .16, .16, 0x23262d], [.18, .08, .1, .03, .16, .16, 0x23262d], [.08, .95, .02, .06, .3, .06, 0xd9a45a], [-.02, .96, -.03, .06, .32, .06, 0xc9924a], [-.1, .93, .03, .12, .1, .1, 0x5f8a3a]],
  tenedor: () => [[0, .004, .03, .014, .006, .12, 0xc6cbcd], [-.008, .004, -.055, .004, .005, .05, 0xc6cbcd], [0, .004, -.055, .004, .005, .05, 0xc6cbcd], [.008, .004, -.055, .004, .005, .05, 0xc6cbcd], [0, .004, -.032, .022, .005, .012, 0xc6cbcd]],
  // Aboard: a bucket, and the new switch with its key in it.
  cubo: () => [[0, .14, 0, .26, .28, .26, 0x2f5f7a], [0, .275, 0, .23, .01, .23, 0x16303c], [0, .3, 0, .28, .02, .28, 0x3a7496]],
  contacto: () => [[0, 0, 0, .12, .12, .02, 0xc4cacb], [0, 0, .014, .045, .045, .014, 0x23262d], [0, 0, .035, .008, .03, .034, 0xc9a24a]],
  noray: () => [[0, .2, 0, .36, .4, .36, 0x23272b], [0, .44, 0, .52, .1, .52, 0x2b3036]],
  // A coil of rope, its turns drawn as short pieces.
  cabo: () => [0, 1, 2].flatMap(k => Array.from({length: 14}, (_, i) => { const a = i * Math.PI / 7 + k * .2, r = .17 - k * .025; return [r * Math.cos(a), .02 + k * .035, r * Math.sin(a), .075, .035, .075, i % 2 ? 0xc9b27e : 0xb99f69] })),
  // An open-ended spanner, and the goggles.
  fija: () => [[0, .01, 0, .022, .012, .2, 0xb8bec4], [.014, .01, -.115, .014, .013, .04, 0xb8bec4], [-.014, .01, -.115, .014, .013, .04, 0xb8bec4], [0, .01, .11, .04, .013, .04, 0xb8bec4]],
  gafas: () => [[0, .03, 0, .16, .07, .05, 0x24313a], [-.04, .03, -.027, .06, .05, .004, 0x8fc4d0], [.04, .03, -.027, .06, .05, .004, 0x8fc4d0]],
  // A second-hand fridge, standing on its trolley.
  nevera: () => [[0, .84, 0, .58, 1.56, .56, 0xe9ebe6], [0, 1.18, -.285, .58, .012, .01, 0x9aa0a4], [-.22, 1.32, -.3, .025, .26, .03, 0x8d9392], [-.22, .9, -.3, .025, .4, .03, 0x8d9392], [0, .02, .05, .62, .04, .62, 0x59646a], [0, .7, .31, .5, 1.3, .03, 0x59646a], [0, .75, 0, .6, .05, .58, 0x2f5f7a]]
});
addLooks({
  // Grillo seen from the water, in the shirt of the chirigota.
  GrilloMar: {kind: 'jacket', skin: 0xcb9068, top: 0xb8c22e, bottom: 0x23262d, hair: 0x241813, face: 6, tall: .95, wide: .93},
  Señora: {kind: 'office', skin: 0xd3a07c, top: 0xa8566a, bottom: 0x39435a, hair: 0xc9a27a, face: 3, tall: .92, wide: 1.1, idle: true},
  Hombre: {colour: '#b8c4c9', kind: 'jacket', skin: 0xb97f58, top: 0x2f5f7a, bottom: 0x3a3d42, hair: 0x5a5048, face: 7, tall: 1.03, wide: 1.16, idle: true},
  Peón4: {kind: 'dockworker', skin: 0xc88d68, top: 0x3a4a5c, bottom: 0x3a3d42, hair: 0x241813, face: 6, tall: 1, wide: 1.02},
  Peón6: {kind: 'jacket', skin: 0xc88d68, top: 0x23272b, bottom: 0x2b3036, hair: 0x15110f, face: 5, tall: 1.04, wide: 1.1},
  Peón5: {kind: 'flatcap', skin: 0xb97f58, top: 0x5a4a3a, bottom: 0x2f3a4a, hair: 0x8a857c, face: 2, tall: .97, wide: 1.06}
});
// The people round the list, twelve of them drawn more than once.
addLooks(Object.fromEntries(Array.from({length: 12}, (_, i) => ['Estibador' + (i + 1), {kind: ['dockworker', 'jacket', 'dockworker', 'flatcap'][i % 4], skin: [0xb97f58, 0xd3a07c, 0xc88d68, 0xa9704c, 0xcb9068][i % 5],
  top: [0xa8552f, 0x4b5a4a, 0x33475c, 0x4a4238, 0x6a5a3a, 0x3a4a5c, 0x7a3a2c][i % 7], bottom: [0x3a3d42, 0x27384e, 0x2f4a70][i % 3], hair: [0x15110f, 0x8a857c, 0x241813, 0x3a241a][i % 4], face: [5, 7, 1, 6, 2][i % 5], tall: .96 + .02 * (i % 5), wide: 1 + .02 * (i % 4)}])));
