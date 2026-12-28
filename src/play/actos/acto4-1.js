// What H20 to H22 need in the game: sets (addSet), steps (addStep), props (addThings)
// and the looks of people (addLooks). The data is in story/acto4-1.js.
import { addLooks } from '../staging.js';
import { POSES } from '../cinema.js';
import { addThings } from '../platos/util.js';
import './acto4-1-barrio.js';
import './acto4-1-canal16.js';
import './acto4-1-estrecho.js';
import './acto4-1-tanger.js';

const { PI, sin, cos } = Math;
const REPOSO = [.04, .07, .2, 0];

// In the order of cinema.js. A hand at somebody's collar, a drum held in both arms,
// and bent double against a wall.
Object.assign(POSES, {
  cuello: [[1.12, -.16, .82, 0], [1.12, -.16, .82, 0], -.06, -.1],
  abrazaBombo: [[.92, .12, .78, 0], [.92, .12, .78, 0], .05, -.06],
  pared: [[1.5, .05, .12, 0], [.75, -.2, 1.5, 0], -.72, -.42, .08],
  manosJuntas: [[.42, -.24, .62, 0], [.42, -.24, .62, 0], -.05, -.3],
  // Round a table: holding on to its edge, folded over it, the face in both hands, a finger on
  // the button, a hand across to somebody, and the hand taken back.
  sitAgarra: [[.7, .1, .82, 0], [.7, .1, .82, 0], -.1, -.12, .43],
  sitDobla: [[1.25, .06, 1.35, 0], [1.25, .06, 1.35, 0], -.78, -.62, .43],
  sitCara: [[1.12, -.12, 2.02, 0, .62], [1.12, -.12, 2.02, 0, .62], -.3, -.5, .43],
  sitPulsa: [[1.02, -.12, .5, 0], [.62, -.05, 1.32, 0], -.24, -.2, .43],
  sitMano: [[1.5, .02, .12, 0], [.62, -.05, 1.32, 0], -.34, .1, .43],
  sitRetira: [[.42, .04, 1.0, 0], [.42, .04, 1.0, 0], -.1, -.06, .43],
  // A bag held against the chest with both arms, standing and seated.
  abrazaBolso: [[.72, -.34, 1.5, 0], [.72, -.34, 1.5, 0], -.04, .02],
  sitAbraza: [[.72, -.34, 1.5, 0], [.72, -.34, 1.5, 0], -.04, 0, .43],
  // On both knees by a grave, one hand on the earth, or writing on the thigh; a hand held up from
  // a boat, somebody down on the edge of the quay, and something small against the mouth.
  arrodillado: [[1.42, -.05, .06, 0], [.42, .02, .75, 0], -.68, -.22, .55], arrodilladoMira: [[1.0, -.05, .1, 0], [.42, .02, .75, 0], -.4, .22, .52],
  escribe: [[.72, -.2, 1.05, 0], [.62, -.16, 1.2, 0], -.32, -.42, .5],
  alza: [[2.05, .02, .3, 0], REPOSO, .05, .3], agachada: [[.75, -.05, .3, 0], [.6, .05, .9, 0], -.5, -.2, .5],
  besaReloj: [[1.12, -.16, 2.2, 0], [.5, -.3, 1.7, 0], -.22, -.3, .5]
});

addLooks({
  // The chirigota in plain clothes: the caja, who speaks, and those who do not know what to do with their hands.
  Chiqui: {colour: '#c4d2a0', kind: 'jacket', skin: 0xcb9068, top: 0x2b3036, bottom: 0x23262d, hair: 0x3a241a, face: 1, tall: .97, wide: 1.08, idle: true},
  Chirigota1: {kind: 'jacket', skin: 0xb97f58, top: 0x33363c, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 0.95, wide: 0.96, idle: true},
  Chirigota2: {kind: 'student', skin: 0xd3a07c, top: 0x3a3230, bottom: 0x2b3036, hair: 0x3a241a, face: 1, tall: 0.975, wide: 0.995, idle: true},
  Chirigota3: {kind: 'jacket', skin: 0xc88d68, top: 0x2f3b46, bottom: 0x2f3a4a, hair: 0x8a857c, face: 7, tall: 1.0, wide: 1.03, idle: true},
  Chirigota4: {kind: 'flatcap', skin: 0xcb9068, top: 0x4a4238, bottom: 0x23262d, hair: 0x241813, face: 2, tall: 1.025, wide: 1.065, idle: true},
  Chirigota5: {kind: 'jacket', skin: 0xa9704c, top: 0x23262d, bottom: 0x2b3036, hair: 0x15110f, face: 6, tall: 1.05, wide: 1.1, idle: true},
  Chirigota6: {kind: 'dockworker', skin: 0xb97f58, top: 0x3d3a44, bottom: 0x2f3a4a, hair: 0x3a241a, face: 1, tall: 0.95, wide: 0.96, idle: true},
  Chirigota7: {kind: 'jacket', skin: 0xd3a07c, top: 0x2b3a34, bottom: 0x23262d, hair: 0x8a857c, face: 7, tall: 0.975, wide: 0.995, idle: true},
  Chirigota8: {kind: 'student', skin: 0xc88d68, top: 0x33363c, bottom: 0x2b3036, hair: 0x241813, face: 5, tall: 1.0, wide: 1.03, idle: true},
  Chirigota9: {kind: 'jacket', skin: 0xcb9068, top: 0x3a3230, bottom: 0x2f3a4a, hair: 0x15110f, face: 6, tall: 1.025, wide: 1.065, idle: true},
  // The same people in the clothes they have for a burial (as).
  LoliLuto: {kind: 'office', skin: 0xcf9470, top: 0x2a2c31, bottom: 0x1f2126, hair: 0x5b3522, face: 3, tall: .92, wide: 1.1, idle: true},
  EncarnaLuto: {kind: 'office', skin: 0xd3a07c, top: 0x34323c, bottom: 0x23262d, hair: 0x9b958d, face: 3, tall: .93, wide: 1.08, idle: true},
  ToñiLuto: {kind: 'student', skin: 0xc88d68, top: 0x2f3b46, bottom: 0x23262d, hair: 0x3a241a, face: 4, tall: .98, wide: 1, idle: true},
  // The sergeant out of uniform, and those Medrano sends to empty the office.
  QuirogaPaisano: {kind: 'office', skin: 0xcf9470, top: 0x3f4f5a, bottom: 0x2b3036, hair: 0x3a241a, face: 0, tall: .97, wide: .97, idle: true},
  LimpiaPuerta: {kind: 'jacket', skin: 0xc88d68, top: 0x23262d, bottom: 0x2b3036, hair: 0x15110f, face: 5, tall: 1.03, wide: 1.1},
  LimpiaRonda: {kind: 'jacket', skin: 0xb97f58, top: 0x3a3d42, bottom: 0x23262d, hair: 0x3a241a, face: 1, tall: 1, wide: 1.02},
  LimpiaEsquina: {kind: 'flatcap', skin: 0xcb9068, top: 0x2f3b46, bottom: 0x23262d, hair: 0x8a857c, face: 7, tall: .99, wide: 1.06},
  // Samira before dawn, and with her head covered for the wind; those who watch her, on foot and afloat; and
  // the people of her shipyard.
  SamiraBata: {kind: 'lalla', skin: 0xb98560, top: 0x7d4a52, bottom: 0x7d4a52, hair: 0x1d1512, face: 4, tall: .97, wide: 1, idle: true},
  SamiraPañuelo: {kind: 'hijabjeans', skin: 0xb98560, top: 0x2f5f6a, bottom: 0x2b3036, hair: 0x2c2632, face: 4, tall: .97, wide: 1, idle: true},
  RoviraMuelle: {kind: 'jacket', skin: 0xcb9068, top: 0x2f3338, bottom: 0x2b3036, hair: 0x3a241a, face: 1, tall: 1.02, wide: 1.06},
  RoviraAvenida: {kind: 'jacket', skin: 0xb97f58, top: 0x3a3d42, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 1, wide: 1},
  RoviraPuerta: {kind: 'flatcap', skin: 0xc88d68, top: 0x4a4238, bottom: 0x2b3036, hair: 0x241813, face: 2, tall: .98, wide: 1.05},
  RoviraLancha1: {kind: 'dockworker', skin: 0xcb9068, top: 0x23262d, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 1.02, wide: 1.06},
  RoviraLancha2: {kind: 'jacket', skin: 0xb97f58, top: 0x2f3338, bottom: 0x23262d, hair: 0x3a241a, face: 1, tall: 1, wide: 1.02},
  RoviraLancha3: {kind: 'jacket', skin: 0xc88d68, top: 0x3a3d42, bottom: 0x2b3036, hair: 0x241813, face: 6, tall: .99, wide: 1.04},
  RoviraLancha4: {kind: 'dockworker', skin: 0xd3a07c, top: 0x2b3036, bottom: 0x23262d, hair: 0x8a857c, face: 7, tall: 1.03, wide: 1.08},
  Idrís: {colour: '#d8b98a', kind: 'flatcap', skin: 0x9a6a48, top: 0x6b5a48, bottom: 0x3a3d42, hair: 0xb8b4ad, face: 7, tall: 1.01, wide: 1.1},
  Calafate1: {kind: 'dockworker', skin: 0x9a6a48, top: 0x5f6a72, bottom: 0x39435a, hair: 0x15110f, face: 5, tall: 1.03, wide: 1.06},
  Calafate2: {kind: 'student', skin: 0xb97f58, top: 0x8a7a58, bottom: 0x2f3a4a, hair: 0x15110f, face: 6, tall: .98, wide: 1},
  // Loli's sister and mother, and the neighbours of her street.
  TíaLoli: {kind: 'office', skin: 0xc88d68, top: 0x2b2d33, bottom: 0x23262d, hair: 0x6b4a32, face: 4, tall: .95, wide: 1.06, idle: true},
  AbuelaLoli: {kind: 'elder', skin: 0xcf9f7c, top: 0x23252a, bottom: 0x23262d, hair: 0xc9c4ba, face: 3, tall: .88, wide: 1.04, idle: true},
  VecinaPortal: {kind: 'office', skin: 0xd3a07c, top: 0x5f6a72, bottom: 0x39435a, hair: 0x8a7a68, face: 3, tall: .93, wide: 1.1, idle: true},
  VecinoPortal: {kind: 'elder', skin: 0xc88d68, top: 0x5a5a50, bottom: 0x3a3d42, hair: 0xb8b4ad, face: 7, tall: .97, wide: 1.02, idle: true}
});

addThings({
  // A wreath on its stand: a ring of flowers and a ribbon.
  corona: () => [...Array.from({ length: 20 }, (_, i) => { const a = i * PI / 10; return [.42 * cos(a), .78 + .42 * sin(a), .03 * (i % 3), .17, .17, .14, [0xf1ece0, 0xc8402f, 0xf1ece0, 0x3f6a3a][i % 4]] }),
    ...Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6 + .2; return [.55 * cos(a), .78 + .55 * sin(a), -.03, .13, .13, .08, 0x35603a] }),
    [.12, .5, .1, .1, .62, .012, 0x5b3f78], [-.1, .55, .1, .1, .5, .012, 0x5b3f78], [-.28, .4, -.16, .03, .8, .03, 0x4a3a28], [.28, .4, -.16, .03, .8, .03, 0x4a3a28]],
  // The drum standing on the ground, with its two sticks across.
  bomboSuelo: () => [...Array.from({ length: 10 }, (_, i) => { const y = .03 + i * .06, r = y - .3, w = 2 * Math.sqrt(Math.max(.004, .3 * .3 - r * r)); return [[0, y, 0, w, .062, .3, 0xb23a2c], [0, y, 0, w * .9, .062, .33, 0xefe8d4], [0, y, 0, w + .02, .062, .05, 0xd8a62a]] }).flat(),
    [0, .62, .02, .42, .024, .024, 0xa9794a], [.03, .64, -.03, .4, .024, .024, 0xa9794a], [.24, .62, .02, .07, .07, .07, 0xe9e2cf], [-.2, .64, -.03, .07, .07, .07, 0xe9e2cf]],
  azucarero: () => [[0, .035, 0, .08, .07, .08, 0xe8e4da], [0, .072, 0, .064, .006, .064, 0xfbfaf6]],
  cucharilla: () => [[0, .0, 0, .008, .006, .12, 0xc6cbcd], [0, 0, -.066, .024, .008, .032, 0xc6cbcd]],
  cafetera: () => [[0, .06, 0, .11, .12, .11, 0xb8bec4], [0, .13, 0, .08, .03, .08, 0x9aa0a4], [0, .19, 0, .1, .09, .1, 0xb8bec4], [.075, .17, 0, .03, .12, .025, 0x1d2226], [0, .245, 0, .03, .03, .03, 0x1d2226]],
  // The little machine, off and on; the bag of Tessa held by the chest, her stapler and her shoe.
  grabadora: () => [[0, .014, 0, .07, .028, .135, 0x23282c], [0, .029, .03, .054, .003, .05, 0x59646a], [0, .03, -.035, .05, .003, .036, 0x2f3d38], [-.016, .033, .055, .014, .006, .012, 0x8d9392], [.016, .033, .055, .014, .006, .012, 0x8d9392]],
  grabadoraViva: () => [[0, .014, 0, .07, .028, .135, 0x23282c], [0, .029, .03, .054, .003, .05, 0x59646a], [0, .031, -.035, .05, .003, .036, 0x9fe0b0], ...Array.from({length: 7}, (_, i) => [-.018 + i * .006, .033, -.035, .003, .002, .008 + .016 * Math.abs(sin(i * 2.1)), 0x23402f]), [0, .032, .002, .009, .005, .009, 0xff3b2a], [-.016, .031, .055, .014, .003, .012, 0x8d9392], [.016, .033, .055, .014, .006, .012, 0x8d9392]],
  bolsoLleno: () => [[0, .0, -.13, .42, .32, .17, 0x8a4a32], [0, .165, -.13, .4, .02, .17, 0x6b3522], ...Array.from({length: 6}, (_, i) => [-.13 + i * .05, .2 + .015 * (i % 3), -.13 + .02 * (i % 2), .01, .1, .14, i % 2 ? 0xf4f1e8 : 0xe2ddcc])],
  grapadora: () => [[0, .012, 0, .035, .02, .15, 0x23262d], [0, .045, .01, .03, .022, .14, 0xc0281c]],
  zapatoTessa: () => [[0, .035, -.06, .075, .03, .13, 0xb0402f], [0, .06, .05, .07, .05, .1, 0xb0402f], [0, .035, .085, .02, .07, .02, 0x5a2018], [0, .045, -.1, .06, .03, .06, 0xb0402f]],
  // A short end of rope, with a knot that never comes out right.
  caboCorto: () => [...Array.from({length: 11}, (_, i) => [-.13 + i * .026, .011, .035 * sin(i * .75), .03, .02, .02, i % 2 ? 0xc9b27e : 0xb99f69]), [.02, .024, .012, .05, .034, .045, 0xb99f69], [.035, .034, -.01, .03, .02, .05, 0xc9b27e]],
  papelTessa: () => [[0, .003, 0, .21, .005, .297, 0xf7f5ee], ...Array.from({length: 9}, (_, i) => [-.01, .007, -.12 + i * .026, .16 - .04 * (i % 3), .001, .006, 0x8a8f92]), [.03, .008, .125, .07, .002, .012, 0x23407a]],
  trapoAceite: () => [[0, .012, 0, .24, .02, .2, 0x8a7a5a], [.04, .028, -.02, .16, .016, .14, 0x6f6248]]
});
