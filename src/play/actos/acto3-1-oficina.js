import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { addThings, boxes } from '../platos/util.js';

// ---- the office on Main Street, Gibraltar, and its corridor --------------
// Office: x -2.6..2.6, z -4.2..0. A partition of glass at z = 0, with the way in at
// x 1.3..2.2, and beyond it the corridor: x -4.6..2.6, z 0..1.9. The window on the
// street is behind the desk, in the side z = -4.2. Metres, floor at 0.
//   Tessa at her desk      {x: -.4, z: -3.3, a: Math.PI, pose: 'sitTable'}
//   the visitor's chair    {x: -.4, z: -1.75, a: 0, pose: 'sitTable'}
//   beside the visitor     {x: .75, z: -1.6, a: -.5}
//   the way in             {x: 1.75, z: -.5, a: 0}; from the corridor {x: 1.75, z: 1, a: 0}
//   the copier             {x: 1.5, z: -3.1, a: Math.PI / 2}          its lid is .98 high, at [2.2, .98, -3.1]
//   the filing cabinets    {x: -1.75, z: -1.5, a: -Math.PI / 2}
//   asleep in the corridor {x: -1.4, z: 1.45, a: 0, pose: 'sitSlump'}; chairs at x -2, -1.4 and -.8
//   hidden in the corridor {x: -3.6, z: 1, a: Math.PI / 2}            behind the plant
//   the stairs door        {x: -4.1, z: .95, a: Math.PI / 2}
// The desk top is .75 high, from x -1.3 to .5 and from z -2.9 to -2.1. Papers at [-.4, .755, -2.4].
// Tessa's bag hangs by her side, on the floor at {x: .75, z: -3.35}.
// Cameras that work: from the window cam [-2.2, 1.7, -3.9] look [0, 1.1, -1.4]; from the corridor, through
//   the glass, cam [-2.2, 1.6, 1.6] look [-.2, 1, -2.6]; over the copier cam [2.3, 1.9, -3.7] look [-.8, 1, -1.8].
// stage: {papeles: 'monton' | 'firmado' | false} the pile with its yellow stickers, signed and squared, or gone;
//   {estor: true} the blind down; {luz: false} only the lamp of the desk; {cajon: true} a cabinet drawer open.
const { PI } = Math;

// A sheet to sign, with its sticker; a pen; and the bag she takes home.
addThings({
  hoja: () => [[0, .003, 0, .21, .004, .297, 0xf7f5ee], ...Array.from({ length: 7 }, (_, i) => [-.01, .006, -.11 + i * .026, .15 - .03 * (i % 3), .001, .006, 0x8a8f92]), [.11, .008, .1, .05, .002, .022, 0xf2cf3a]],
  boli: () => [[0, 0, 0, .009, .009, .13, 0x23407a], [0, 0, -.07, .005, .005, .02, 0xc9ced2]],
  copias: () => [[0, .012, 0, .21, .024, .297, 0xf4f1e8], [0, .026, -.1, .04, .004, .06, 0x2b3036]],
  bolso: () => [[0, .15, 0, .4, .3, .14, 0x8a4a32], [0, .3, 0, .4, .02, .15, 0x6b3522], [-.12, .39, 0, .02, .18, .02, 0x6b3522], [.12, .39, 0, .02, .18, .02, 0x6b3522], [0, .48, 0, .26, .02, .02, 0x6b3522]]
});

addSet({
  id: 'oficinaGib',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI / 2, ambient: 1.75, night: .34, ground: 0x8f9290, warm: 0xffe6c4 });
    const W = 2.6, B = -4.2, H = 2.65, C = 1.9, X = -4.6, white = 0xf1f0ea, grey = 0xc8cdcc, dark = 0x2b3338, oak = 0xc79a66, blue = 0x24507e;
    t.sunlit(-W, W, B, 0);
    t.slab('tela', -W, W, B, 0, 0, 0x7d8a90); t.slab('terrazo', X, W, 0, C, 0, 0xd8d5cc); t.slab('techo', X, W, B, C, H, 0xf2f1ec, true);
    t.walls('yeso', -W, W, B, 0, H, white, { sides: 'we', plinth: grey }); t.walls('yeso', X, W, 0, C, H, 0xe6e4da, { sides: 'se', plinth: grey }); t.walls('yeso', X, W, 0, C, H, 0xe6e4da, { sides: 'w', gaps: [['w', .5, 1.4, 2.1]], plinth: grey });
    t.at(X, 0, 0, 0, () => { t.panel('yeso', 0, -W - X, 0, H, 0, 0xe6e4da); t.solid((-W - X) / 2, -.12, -W - X, .2) });
    // The side of the street: a low wall, a wide window and the fronts across the way.
    t.panel('yeso', -W, W, 0, .95, B, white, { low: .85, top: 1, edge: .3 }); t.solid(0, B - .1, W * 2, .2, 0, .95); t.panel('yeso', -W, W, 2.35, H, B, white, { low: 1, top: .9, edge: .1 });
    for (const x of [-W + .04, -.9, .9, W - .04]) t.box('metal', x, .95, B, .06, 1.4, .07, dark, { skip: '' }); for (const y of [.93, 2.33]) t.box('metal', 0, y, B, W * 2, .05, .09, dark, { skip: '' });
    t.box('liso', 0, .95, B + .12, W * 2, .03, .24, 0xe2e0d8, { skip: '' });
    t.quad('cielo', [-30, 5, B - 14], [30, 5, B - 14], [30, 26, B - 14], [-30, 26, B - 14], 0xffffff);
    for (let i = 0; i < 6; i++) {
      const x = -10 + i * 3.9, k = [0xe8d3a6, 0xd9a58c, 0xf0ead8, 0xc9d6d0, 0xe9c98f, 0xe4ded0][i];
      t.box('fuera', x, -5, B - 9, 3.85, 11 + (i * 5) % 3, 3, k, { skip: '' });
      for (let j = 0; j < 4; j++) for (const s of [-.9, .9]) { t.box('fuera', x + s, -2.3 + j * 2.6, B - 7.48, .85, 1.5, .06, 0x2f3d44); for (const q of [-1, 1]) t.box('fuera', x + s + q * .6, -2.35 + j * 2.6, B - 7.46, .3, 1.6, .07, [0x3f7a5c, 0x7a3a34, 0x2f5f7a][i % 3]); t.box('fuera', x + s, -2.5 + j * 2.6, B - 7.4, 1.3, .08, .3, 0xf4f1e8) }
      t.box('fuera', x, -5 + 11 + (i * 5) % 3, B - 8.9, 3.95, .25, 3.3, 0xf4f1e8, { skip: '' })
    }
    for (let i = 0; i < 9; i++) t.box('fuera', -8 + i * 2, 1.55 - .25 * Math.abs(Math.sin(i * 1.3)), B - 4.2, .5, .32, .02, i % 2 ? 0xc0151c : 0xf4f2ea, { skip: '' });
    // The partition: solid to the knee, glass above, with the name of the firm.
    t.box('liso', -.65, 0, 0, 3.9, .42, .07, grey); t.solid(-.65, 0, 3.9, .07, 0, .42); t.box('liso', 2.42, 0, 0, .36, H, .08, white); t.solid(2.42, 0, .36, .08);
    t.quad('cristal', [-W, .42, 0], [1.3, .42, 0], [1.3, 2.3, 0], [-W, 2.3, 0], 0xcfe4ea); t.box('liso', 0, 2.3, 0, W * 2, H - 2.3, .08, white, { skip: '' });
    for (const x of [-W + .03, -1.3, 0, 1.3, 2.23]) t.box('metal', x, 0, 0, .05, 2.3, .08, dark); t.box('metal', -.65, .4, 0, 3.9, .04, .09, dark, { skip: '' });
    t.box('liso', -.65, 1.02, 0, 3.86, .07, .012, 0xf4f4f0, { skip: '' }); t.box('liso', -.65, 1.14, 0, 3.86, .02, .012, blue, { skip: '' });
    // The door, always open against the wall of the office.
    t.at(2.2, 0, -.03, -PI / 2 + .12, () => { t.quad('cristal', [-.86, .1, 0], [0, .1, 0], [0, 2.2, 0], [-.86, 2.2, 0], 0xcfe4ea); for (const x of [-.86, -.02]) t.box('metal', x, 0, 0, .05, 2.25, .05, dark); for (const y of [0, 2.2]) t.box('metal', -.44, y, 0, .86, .08, .05, dark, { skip: '' }); t.box('metal', -.76, 1, .05, .03, .3, .03, 0xd5d8d8) });
    // Tessa's desk: oak and white, her screen aside, the lamp, the mug.
    t.table(-.4, -2.5, 1.8, .8, { col: oak, leg: 0xe8e8e4 }); t.box('liso', -1.02, .1, -2.65, .42, .6, .45, 0xf4f4f0); for (let i = 0; i < 3; i++) t.box('metal', -1.02, .25 + i * .19, -2.885, .14, .015, .02, 0x8d9392);
    t.screen(-1.02, .75, -2.55, PI + .55, 0x9cc4d8); t.box('liso', -.72, .75, -2.75, .38, .02, .13, 0xe4e6e6);
    t.lathe('metal', .34, .75, -2.72, [[.09, 0], [.012, .02], [.012, .4]], dark, 10); t.lathe('metal', .27, 1.1, -2.66, [[.1, 0], [.05, .09], [0, .1]], dark, 12); t.lathe('luz', .27, 1.105, -2.66, [[0, -.015], [.06, 0], [0, .01]], 0xfff0cc, 8);
    t.cyl('liso', .3, .75, -2.28, .04, .095, 0xc0151c, 10); t.lathe('liso', .12, .75, -2.76, [[.035, 0], [.04, .1]], 0xf4f1e8, 8); for (const x of [.1, .125, .14]) t.rod('liso', [x, .78, -2.76], [x + .01, .92, -2.77 + (x - .12)], .005, [0x23407a, 0xc0281c, 0x23262d][(x * 60 | 0) % 3], 4);
    t.chair(-.4, -3.42, 0, { col: 0x24507e }); t.chair(-.4, -1.62, PI, { col: 0x3a3f46 }); t.chair(.95, -1.05, PI + .5, { col: 0x3a3f46 });
    // Filing cabinets, each drawer with its label; the copier; a shelf with companies in rows.
    for (let i = 0; i < 3; i++) t.at(-W, 0, -2.35 + i * .56, PI / 2, () => { t.block('metal', 0, 0, .3, .52, 1.32, .6, 0xdadedd); for (let j = 0; j < 4; j++) { t.box('metal', 0, .05 + j * .31, .605, .47, .29, .015, 0xe9ecea); t.box('metal', 0, .22 + j * .31, .62, .16, .02, .02, dark); t.box('liso', 0, .27 + j * .31, .615, .12, .04, .005, 0xfaf8ee) } });
    this.cajon = boxes(kit.scene, [[0, 0, .28, .46, .27, .56, 0xe9ecea], [0, 0, .57, .47, .29, .02, 0xf2f4f2], ...Array.from({ length: 9 }, (_, i) => [0, .05, .06 + i * .055, .4, .26, .012, i % 3 ? 0xd8c08a : 0x8fb0bc])], { x: -2.0, y: 1.12, z: -1.79, a: PI / 2 });
    t.plant(-2.25, -3.75, { h: 1.1, pot: 0xe4e4de });
    t.at(W, 0, -3.1, -PI / 2, () => { t.block('liso', 0, 0, .36, .72, .92, .62, 0xe4e6e4); t.box('liso', 0, .92, .36, .74, .07, .64, 0x59646a); t.box('luz', .22, .93, .7, .16, .03, .01, 0x8fd0a8); for (let j = 0; j < 3; j++) t.box('liso', 0, .1 + j * .22, .675, .64, .19, .015, 0xd2d6d4); t.box('liso', -.45, .6, .4, .2, .02, .3, 0xd2d6d4) });
    t.at(W, 0, -1.5, -PI / 2, () => { for (const y of [1.35, 1.72, 2.09]) t.box('madera', 0, y, .14, 1.5, .03, .28, oak, { skip: '' }); for (let j = 0; j < 2; j++) for (let i = 0; i < 15; i++) if ((i + j * 4) % 7) t.box('liso', -.68 + i * .096, 1.38 + j * .37, .14, .075, .29, .23, [0x24507e, 0xc0151c, 0xe8e6da, 0x2f6b58, 0x59646a][(i * 3 + j) % 5], { skip: '' }) });
    t.at(-W, 0, -3.35, PI / 2, () => t.sign(0, 1.75, .02, .62, .8, (g, w, h) => { g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#24507e'; g.fillRect(0, 0, w, h * .2); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${h * .11}px Verdana`; g.fillText('FEBRUARY', w / 2, h * .14, w * .9); g.fillStyle = '#2b3338'; g.font = `600 ${h * .075}px Verdana`; for (let d = 1; d <= 28; d++) { const c = (d - 1) % 7, r = (d - 1) / 7 | 0; g.fillText(d, w * (.12 + c * .127), h * (.36 + r * .16)) } }, { px: 180, lit: false }));
    // The corridor: three chairs, a plant to hide behind, the plates of a hundred firms.
    t.seats(-1.4, 1.62, 3, { yaw: PI, pitch: .6, col: 0x59646a }); t.plant(-3.05, 1.45, { h: 1.8, pot: 0x3a3f46 }); t.table(-.15, 1.55, .5, .45, { h: .42, col: oak }); t.box('liso', -.15, .42, 1.55, .22, .012, .3, 0xd8e2e4);
    t.at(.95, 0, C, PI, () => { t.box('madera', 0, .95, .015, 1.4, 1.15, .03, 0x6b4a2c); for (let i = 0; i < 24; i++) t.sign(-.5 + (i % 4) * .333, 1.94 - (i / 4 | 0) * .17, .035, .3, .13, ['TARIFA HULLS LTD', 'BLUE MOLE LTD', 'ROSIA CHARTER', 'LEVANTER CO.', 'CAMP BAY LTD', 'STRAIT HOLDINGS'][i % 6], { px: 110, back: '#c9a55a', ink: '#2b2416', lit: false }) });
    t.at(X, 0, 1.0, PI / 2, () => { t.door(.86, 2.05, { col: 0x59646a, frame: 0x3a3f46 }); t.sign(0, 2.32, .04, .62, .16, 'STAIRS  ·  EXIT', { back: '#1f7a4a', ink: '#ffffff', px: 160 }) });
    // Light: flat panels, and the lamp of the desk.
    for (const [x, z] of [[-1.2, -2], [1.2, -2]]) t.light4(x, H, z, .6, 1.2, 0xffffff); for (const x of [-3.4, -.6]) t.light4(x, H, .95, 1.2, .3, 0xfff4e0);
    t.lamp(0, 2.3, -2, 0xfff4e4, 2.2, 6); t.lamp(-1.4, 2.3, .95, 0xffe8c8, 1.5, 5); t.lamp(.27, 1.3, -2.5, 0xffd9a0, 1.5, 3);
    this.estor = boxes(kit.scene, Array.from({ length: 20 }, (_, i) => [0, .98 + i * .068, 0, W * 2 - .1, .058, .012, i % 2 ? 0xdfe3e2 : 0xcfd4d3]), { z: B + .07 });
    const pile = (n, neat) => Array.from({ length: n }, (_, i) => [neat ? 0 : .012 * Math.sin(i * 2.1), .004 + i * .0065, neat ? 0 : .01 * Math.cos(i * 1.7), .21, .006, .297, i % 2 ? 0xf7f5ee : 0xece9de]);
    this.monton = boxes(kit.scene, [...pile(13, false), ...Array.from({ length: 13 }, (_, i) => [.118, .006 + i * .0065, -.12 + (i * 5 % 13) * .019, .035, .003, .018, 0xf2cf3a])], { x: -.05, y: .752, z: -2.5, a: .12 });
    this.firmado = boxes(kit.scene, pile(13, true), { x: .05, y: .752, z: -2.4, a: .05 });
    t.done(); this.stage({})
  },
  stage({ papeles = 'monton', estor = false, luz = true, cajon = false }) {
    this.monton.visible = papeles === 'monton'; this.firmado.visible = papeles === 'firmado'; this.estor.visible = estor; this.cajon.visible = cajon;
    this.t.lights[0].userData.power = luz ? 2.2 : 0; this.t.lights[1].userData.power = luz ? 1.5 : .35
  }
});
