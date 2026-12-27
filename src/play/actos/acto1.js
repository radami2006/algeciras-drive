// What only act 1 needs in the game: its sets (addSet), its steps (addStep), its
// props (addThings) and the looks of its people (addLooks). Its data is in
// story/acto1.js. No other act touches this file.
import { addLooks } from '../staging.js';
import { addThings } from '../platos/util.js';
import './acto1-casa.js';
import './acto1-pasos.js';

addThings({
  // A second-hand fridge, standing on its trolley.
  nevera: () => [[0, .84, 0, .58, 1.56, .56, 0xe9ebe6], [0, 1.18, -.285, .58, .012, .01, 0x9aa0a4], [-.22, 1.32, -.3, .025, .26, .03, 0x8d9392], [-.22, .9, -.3, .025, .4, .03, 0x8d9392], [0, .02, .05, .62, .04, .62, 0x59646a], [0, .7, .31, .5, 1.3, .03, 0x59646a], [0, .75, 0, .6, .05, .58, 0x2f5f7a]]
});
addLooks({
  Señora: {kind: 'office', skin: 0xd3a07c, top: 0xa8566a, bottom: 0x39435a, hair: 0xc9a27a, face: 3, tall: .92, wide: 1.1, idle: true},
  Hombre: {colour: '#b8c4c9', kind: 'jacket', skin: 0xb97f58, top: 0x2f5f7a, bottom: 0x3a3d42, hair: 0x5a5048, face: 7, tall: 1.03, wide: 1.16, idle: true},
  Peón4: {kind: 'dockworker', skin: 0xc88d68, top: 0x3a4a5c, bottom: 0x3a3d42, hair: 0x241813, face: 6, tall: 1, wide: 1.02},
  Peón5: {kind: 'flatcap', skin: 0xb97f58, top: 0x5a4a3a, bottom: 0x2f3a4a, hair: 0x8a857c, face: 2, tall: .97, wide: 1.06}
});
// The people round the list, twelve of them drawn more than once.
addLooks(Object.fromEntries(Array.from({length: 12}, (_, i) => ['Estibador' + (i + 1), {kind: ['dockworker', 'jacket', 'dockworker', 'flatcap'][i % 4], skin: [0xb97f58, 0xd3a07c, 0xc88d68, 0xa9704c, 0xcb9068][i % 5],
  top: [0xa8552f, 0x4b5a4a, 0x33475c, 0x4a4238, 0x6a5a3a, 0x3a4a5c, 0x7a3a2c][i % 7], bottom: [0x3a3d42, 0x27384e, 0x2f4a70][i % 3], hair: [0x15110f, 0x8a857c, 0x241813, 0x3a241a][i % 4], face: [5, 7, 1, 6, 2][i % 5], tall: .96 + .02 * (i % 5), wide: 1 + .02 * (i % 4)}])));
