// What H20 to H22 need in the game: sets (addSet), steps (addStep), props (addThings)
// and the looks of people (addLooks). The data is in story/acto4-1.js.
import { addLooks } from '../staging.js';
import { POSES } from '../cinema.js';
import { addThings } from '../platos/util.js';
import './acto4-1-barrio.js';

const { PI, sin, cos } = Math;

// In the order of cinema.js. A hand at somebody's collar, a drum held in both arms,
// and bent double against a wall.
Object.assign(POSES, {
  cuello: [[1.12, -.16, .82, 0], [1.12, -.16, .82, 0], -.06, -.1],
  abrazaBombo: [[.92, .12, .78, 0], [.92, .12, .78, 0], .05, -.06],
  pared: [[1.5, .05, .12, 0], [.75, -.2, 1.5, 0], -.72, -.42, .08],
  manosJuntas: [[.42, -.24, .62, 0], [.42, -.24, .62, 0], -.05, -.3]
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
  trapoAceite: () => [[0, .012, 0, .24, .02, .2, 0x8a7a5a], [.04, .028, -.02, .16, .016, .14, 0x6f6248]]
});
