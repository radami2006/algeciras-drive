import { workshop } from '../../districts/interiores/piezas.js';
import { addSet } from '../rooms.js';
import { boxes } from '../platos/util.js';

// H19: the warehouse of La Atunara, by the beach.
const { PI, sin, abs } = Math;
// x -7..7, z -10..0. The big door is at the front (z = 0), open to the sand and the sea, from x = -2.4 to 2.4.
//   the table of papers      top at .76, centre [-2.2, .76, -5.4]; behind it {x: -2.2, z: -6.2, a: Math.PI}, in front {x: -1.7, z: -4.6, a: 0}
//   the drum Grillo sits on  {x: 2.6, z: -4.4, y: .2, a: -Math.PI / 2, pose: 'sit'}
//   the door                 {x: 0, z: -.5, a: Math.PI}, looking at the sky and the sea
//   the pegs of the vests    {x: 6.2, z: -3.4, a: Math.PI / 2}
// stage: {chaleco: false} one of the two vests is gone from its peg.
addSet({
  id: 'nave',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI, ambient: .95, night: 1, ground: 0x4d5054, warm: 0xffdca6 });
    const W = 7, B = -10, H = 5, wall = 0x9da39c, steel = 0x5b646a, dark = 0x24292d, wood = 0x8a6440;
    t.slab('cemento', -W, W, B, 0, 0, 0x7f817c); t.slab('metal', -W, W, B, 0, H, 0x6a7274, true);
    t.walls('chapa', -W, W, B, 0, H, wall, { sides: 'nsew', gaps: [['s', 4.6, 9.4, 3.6]] });
    for (let z = -8.4; z < 0; z += 2.7) { t.box('metal', 0, H - .45, z, 13.8, .22, .16, steel); for (const s of [-1, 1]) t.box('metal', s * 6.85, 0, z, .2, H, .2, steel) }
    // The rolled shutter over the door, and what one sees through it: sand, two boats drawn up, black sea, a line of lights.
    t.box('metal', 0, 3.6, .02, 5, .5, .4, steel); for (const s of [-1, 1]) t.box('metal', s * 2.5, 0, .02, .14, 3.7, .24, steel);
    t.slab('tela', -60, 60, 0, 21, -.02, 0x8d7f63); t.slab('liso', -150, 150, 21, 58, -.05, 0x22394a);
    for (let i = 0; i < 9; i++) t.box('liso', -22 + (i * 17 % 44), -.04, 21.5 + i * 1.7, 9 + i % 4 * 3, .02, .16, 0x6d8593);
    t.box('luz', 0, -1, 60, 130, 46, .2, 0x0b1420); for (const s of [-1, 1]) t.box('luz', s * 60, -1, 30, .2, 46, 60, 0x0b1420); t.box('luz', 0, 0, 59, 300, .5, .2, 0x1d2c3a);
    for (let i = 0; i < 26; i++) t.box('luz', -38 + i * 3 + sin(i * 5), .5 + .5 * abs(sin(i * 1.7)), 58.8, .16, .12, .05, i % 4 ? 0xffd9a0 : 0xcfe4ff);
    for (let i = 0; i < 70; i++) t.box('luz', -44 + (i * 47 % 89), 5 + (i * 31 % 26), 59.7, .07, .07, .05, 0xcfd8e6);
    for (const [x, z, a, c] of [[-4.6, 15, .3, 0x4a5358], [3.8, 16.5, -.2, 0x7d8f96]]) t.at(x, -.3, z, a, () => { t.box('liso', 0, .1, 0, 1.9, .7, 6.0, c); t.box('liso', 0, .1, 3.3, 1.2, .6, 1.4, c); t.box('liso', 0, .8, -.6, .8, .7, .7, 0x3a4148); t.box('liso', 0, .4, -3.3, .5, 1.1, .5, 0x15181b) });
    // The table, a lamp over it, the papers and the cash box with nothing in it.
    t.table(-2.2, -5.4, 2.2, 1.0, { h: .76, col: wood, leg: dark }); t.chair(-3.8, -5.6, PI / 2, { col: 0x5c4a3a });
    for (const [x, z, a, c] of [[-2.9, -5.3, .2, 0xf4f1e8], [-2.55, -5.6, -.15, 0xefe8d4], [-2.1, -5.25, .06, 0xf4f1e8], [-2.0, -5.65, -.3, 0xe4ecec], [-1.75, -5.35, .35, 0xf4f1e8]]) t.at(x, .765, z, a, () => { t.box('liso', 0, 0, 0, .21, .006, .3, c); for (let i = 0; i < 6; i++) t.box('liso', -.02, .006, -.1 + i * .035, .14, .001, .006, 0x5b6670) });
    t.at(-1.35, .76, -5.6, -.25, () => { t.box('metal', 0, 0, 0, .34, .1, .25, 0x2f5a46); t.box('liso', 0, .1, 0, .3, .002, .21, 0x14201a, { skip: '' }); t.box('metal', 0, .1, -.14, .34, .24, .02, 0x2f5a46) });
    t.box('metal', -2.2, 2.35, -5.4, .7, .1, .3, dark); t.box('luz', -2.2, 2.34, -5.4, .6, .012, .22, 0xfff0cc); t.box('metal', -2.2, 2.45, -5.4, .02, 2.1, .02, dark);
    // Drums, crates under a tarpaulin, ropes, an outboard on its stand, a boat on a trailer at the back.
    const drum = (x, z, c) => { t.cyl('metal', x, 0, z, .29, .62, c, 18); t.solid(x, z, .6, .6, .66) };
    drum(2.6, -4.4, 0x2f5f7a); drum(3.5, -3.3, 0x7a3a2c); drum(3.9, -4.0, 0x2f5f7a);
    for (const [x, y, z, w, h, d] of [[-5.7, 0, -8.8, 1.6, 1.0, 1.3], [-5.5, 1.0, -8.8, 1.2, .7, 1.1], [-4.1, 0, -9.0, 1.2, .8, 1.2]]) t.block('tela', x, y, z, w, h, d, 0x3f4a44);
    t.at(3.6, 0, -8.0, PI / 2 - .1, () => { t.box('metal', 0, .28, 0, .12, .1, 4.8, steel); for (const s of [-1, 1]) t.box('liso', s * .95, 0, .5, .2, .62, .62, 0x15181b); t.box('liso', 0, .5, 0, 1.9, .55, 4.4, 0x3b4146); t.box('liso', 0, 1.05, 0, 1.5, .04, 4.0, 0x70787c); t.box('liso', 0, .5, -2.5, 1.2, .5, .9, 0x3b4146); t.box('liso', 0, 1.05, .2, .7, .6, .6, 0x24292d); t.solid(0, 0, 2.1, 5.4, 1.4) });
    for (const [x, z] of [[-6.2, -3.2], [5.9, -6.2]]) { t.cyl('tela', x, 0, z, .36, .16, 0xc9b27e, 16); t.cyl('tela', x, .16, z, .29, .12, 0xb99f69, 16) }
    // Pegs with the vests, a calendar, a tide table, the door of the office.
    t.box('madera', 6.86, 1.75, -3.4, .05, .1, 1.6, wood); t.at(-6.9, 1.7, -5.2, PI / 2, () => { t.sign(0, 0, .02, .9, .5, 'MAREAS · AGOSTO', { back: '#e9e3d2', ink: '#24384a', px: 220, lit: false }); t.sign(0, -.6, .02, .9, .32, 'CERRAD CON LLAVE', { back: '#c7b23e', ink: '#20242a', px: 220, lit: false }) });
    const vest = z => boxes(kit.scene, [[0, 1.42, z, .12, .5, .4, 0xe2602a], [-.065, 1.42, z, .01, .5, .05, 0x24292d], [-.065, 1.5, z, .012, .05, .4, 0xd9dcd2], [0, 1.72, z - .12, .09, .14, .08, 0xe2602a], [0, 1.72, z + .12, .09, .14, .08, 0xe2602a]], { x: 6.76 });
    this.uno = vest(-3.0); this.dos = vest(-3.8);
    t.lamp(-2.2, 2.2, -5.4, 0xffdca6, 2.6, 7); t.lamp(4.2, 4.2, -4, 0xeaf0ff, 1.1, 9); t.lamp(0, 3.2, 1.6, 0x9fb8d8, .9, 8);
    t.done(); this.stage({})
  },
  stage({ chaleco = true }) { this.dos.visible = chaleco }
});
