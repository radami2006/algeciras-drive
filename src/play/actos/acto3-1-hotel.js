import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { T } from '../../scene/world.js';
import { addThings, boxes } from '../platos/util.js';
import { POSES } from '../cinema.js';
import { addLooks } from '../staging.js';

// ---- the hotel Mar de Fondo at night: the kitchen, the terrace behind it and the car park ----
// Kitchen: x -6..6, z -7..0, with a wide opening to the terrace at x 1.4..4.4 in the side z = 0.
// Terrace: x -6..6, z 0..5, floor at 0; its stairs go down at x 6..8.4, z 1.2..3.8, to the car park, 1.2 lower.
//   round the steel table    its middle is [-1.4, .92, -3.4], 3.6 long and 1.1 wide; people at z -4.35 (a: PI) and z -2.45 (a: 0)
//   by the stoves            {x: 1.5, z: -5.9, a: 0}
//   on the terrace, by the rail  {x: 5.3, z: 2.2, a: Math.PI / 2} and {x: 5.3, z: 3.1, a: Math.PI / 2}
//   down the stairs          walk [[6.2, 2.5], [8.6, 2.5]]
//   the van                  its middle is at x 12.6, z 2.5; the side with the hatch is x 11.5; the bow is over the hatch
// Cameras that work: cam [5.4, 2.1, -.8] look [-1.4, 1.1, -3.6]; from the terrace cam [4.4, 1.8, 4.4] look [12, .2, 2.4];
//   from beyond the van cam [16, 1.2, 6] look [6, .8, 2.4].
const { PI, sin, cos } = Math;

addThings({
  copa: () => [[0, .004, 0, .07, .008, .07, 0xdfe8ea], [0, .05, 0, .012, .09, .012, 0xdfe8ea], [0, .125, 0, .07, .07, .07, 0xc9a24a], [0, .17, 0, .072, .02, .072, 0xeaf2f2]],
  sarten: () => [[0, .03, 0, .3, .05, .3, 0x2b3033], [0, .06, 0, .24, .02, .24, 0xd8a83a], [0, .04, .3, .04, .03, .32, 0x1b1e21]]
});
Object.assign(POSES, {
  baileA: [[1.9, .35, .9, 0], [1.2, .55, 1.3, 0], .04],
  baileB: [[1.2, .55, 1.3, 0], [1.9, .35, .9, 0], -.04],
  brinda: [[1.2, .32, 1.05, 0], [.04, .1, .25, 0], .04],
  brazos: [[2.75, .3, .25, 0], [2.75, .3, .25, 0], .06],
  aplauso: [[1.15, -.12, .95, 0], [1.15, -.12, .95, 0], .02],
  abrazo: [[1.35, -.05, .55, 0], [1.2, -.1, .7, 0], -.12],
  // Both hands on something low, like the bonnet of a car.
  apoyado: [[.75, .12, .2, 0], [.75, .12, .2, 0], -.3, .1]
});

addLooks({
  Cocinero1: {kind: 'jacket', skin: 0xb97f58, top: 0xf2f2ec, bottom: 0x2b3036, hair: 0x15100d, face: 6, tall: 1.03, wide: 1.14, idle: true},
  Cocinero2: {kind: 'jacket', skin: 0xd8a680, top: 0xf2f2ec, bottom: 0x4a4f52, hair: 0x3a2a1e, face: 3, tall: .95, wide: 1.02, idle: true}
});
addSet({
  id: 'hotelMar',
  floor: (x, z) => x < 6.1 ? 0 : x < 8.5 && z > 1 && z < 4 ? -Math.ceil((x - 6.1) / .3) * .15 : -1.2,
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI, ambient: 1.6, night: .62, ground: 0x8a9092, warm: 0xffe9cc });
    const W = 6, B = -7, H = 3, steel = 0xb9c1c4, dark = 0x3a4246, white = 0xf1f2ee, wood = 0x8a5a34;
    kit.camera.far = 400; kit.camera.updateProjectionMatrix();
    t.sunlit(-W, W, B, 0);
    t.slab('damero', -W, W, B, 0, 0, 0xd8d4c8); t.slab('techo', -W, W, B, .1, H, 0xf0f1ec, true);
    t.walls('azulejo', -W, W, B, 0, 2, white, { sides: 'nwe' }); t.walls('yeso', -W, W, B, 0, H, 0xf3f1ea, { sides: 'nwe', y: 0 });
    for (const [x0, x1] of [[-W, 1.4], [4.4, W]]) { t.box('yeso', (x0 + x1) / 2, 0, 0, x1 - x0, H, .16, white, { skip: '' }); t.solid((x0 + x1) / 2, 0, x1 - x0, .2) } t.box('yeso', 2.9, 2.35, 0, 3, H - 2.35, .16, white, { skip: '' });
    for (const x of [1.42, 4.38]) t.box('metal', x, 0, 0, .06, 2.35, .2, dark); t.box('metal', 2.9, 2.32, 0, 3, .06, .2, dark, { skip: '' });
    // The stoves along the back, under their hood, with pans on the fire.
    t.box('metal', 1.6, 0, -6.55, 4.6, .9, .8, steel); t.solid(1.6, -6.55, 4.6, .8, 0, .95); t.box('metal', 1.6, .9, -6.55, 4.6, .04, .82, 0x2b3033); for (let i = 0; i < 6; i++) { t.box('liso', -.4 + i * .8, .32, -6.14, .66, .42, .02, 0x2b3033); t.box('metal', -.4 + i * .8, .78, -6.12, .5, .03, .04, dark) }
    for (let i = 0; i < 5; i++) { const x = -.2 + i * .9; t.lathe('metal', x, .94, -6.55, i % 2 ? [[.2, 0], [.22, .28], [.2, .28], [.19, .03], [0, .03]] : [[.19, 0], [.24, .07], [.22, .07], [.18, .02], [0, .02]], i % 2 ? steel : 0x2b3033, 16); if (!(i % 2)) t.rod('metal', [x + .2, 1, -6.45], [x + .5, 1.03, -6.25], .015, 0x1b1e21, 5) }
    t.box('metal', 1.6, 2.05, -6.4, 4.9, .5, 1.2, steel, { skip: '' }); t.box('metal', 1.6, 2.5, -6.6, 1.2, .5, .7, steel, { skip: '' }); t.box('luz', 1.6, 2.03, -6.2, 3.6, .015, .1, 0xfff2d0, { skip: '' });
    // Cold rooms, the wash-up and the pass.
    for (const x of [-5.1, -3.9]) t.at(x, 0, -6.6, 0, () => { t.block('metal', 0, 0, 0, 1.14, 2.05, .8, steel); t.box('liso', -.02, .1, .41, 1.02, 1.85, .02, 0xccd3d5); t.box('metal', .4, 1, .45, .04, .35, .05, dark) }); t.sign(-4.5, 2.25, -6.95, .9, .2, 'CÁMARA', { back: '#24507e', ink: '#ffffff' });
    t.block('metal', -5.55, 0, -3.2, .8, .9, 4, steel); t.box('liso', -5.55, .905, -3.9, .5, .01, .9, 0x6d7478); t.rod('metal', [-5.8, .9, -3.9], [-5.8, 1.4, -3.9], .02, steel, 6); t.rod('metal', [-5.8, 1.4, -3.9], [-5.5, 1.4, -3.9], .02, steel, 6);
    for (let i = 0; i < 12; i++) t.lathe('liso', -5.6, .91 + i * .022, -2.1, [[.12, 0], [.14, .018], [0, .02]], 0xf4f2ea, 14); for (let i = 0; i < 9; i++) t.lathe('liso', -5.5, .91 + i * .022, -1.7, [[.12, 0], [.14, .018], [0, .02]], 0xf4f2ea, 14);
    // The long table in the middle, with what is left of a feast.
    t.box('metal', -1.4, .86, -3.4, 3.6, .06, 1.1, steel, { skip: '' }); t.box('metal', -1.4, .25, -3.4, 3.4, .04, .95, steel, { skip: '' }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.box('metal', -1.4 + a * 1.7, 0, -3.4 + b * .46, .06, .88, .06, dark); t.solid(-1.4, -3.4, 3.6, 1.1, 0, .92); t.shade(-1.4, -3.4, 4.2, 1.9);
    for (const [x, z, c, r] of [[-2.7, -3.5, 0xd9803a, .2], [-1.9, -3.25, 0xd8b04a, .24], [-1.0, -3.55, 0xb8452f, .22], [-.2, -3.3, 0x7a9a4a, .2]]) { t.lathe('liso', x, .92, z, [[r, 0], [r + .05, .025], [0, .02]], 0xf4f2ea, 18); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r * .75 * Math.sqrt(i / 9); t.box('liso', x + d * cos(a), .94, z + d * sin(a), .09, .05, .06, c, { skip: '' }) } }
    for (const [x, z] of [[-2.3, -3.05], [-1.45, -3.7], [-.6, -3.05], [.15, -3.7]]) { t.lathe('cristal', x, .92, z, [[.03, 0], [.035, .2], [.012, .27], [.013, .31], [0, .31]], 0x3f6b3a, 10) } for (const [x, z] of [[-2.9, -3.05], [-1.7, -3.05], [-.35, -3.75]]) t.lathe('liso', x, .92, z, [[.12, 0], [.16, .08], [.14, .08], [0, .03]], 0xc79a5a, 10);
    // Pans hanging from a rail, and the slips of orders that nobody came for.
    t.rod('metal', [-3, 2.35, -3.4], [.2, 2.35, -3.4], .02, dark, 6); for (const x of [-3, .2]) t.rod('metal', [x, 2.35, -3.4], [x, H, -3.4], .015, dark, 5); for (let i = 0; i < 7; i++) { const x = -2.8 + i * .46; t.rod('metal', [x, 2.35, -3.4], [x, 2.08, -3.4], .008, dark, 4); t.box('metal', x, 1.82, -3.4, .26 - .02 * (i % 3), .28, .04, i % 2 ? 0x9a6a3a : steel, { skip: '' }) }
    for (let i = 0; i < 5; i++) t.box('liso', 4.9 + i * .16, 1.55, -.095, .1, .2, .005, i % 2 ? 0xf6f2e0 : 0xf0e2e6, { skip: '' }); t.clock(5.92, 2.3, -4, .2);
    for (const [x, z] of [[-3, -4.8], [0, -4.8], [-3, -2], [3, -3.4]]) t.light4(x, H, z, 1.2, .3);
    t.lamp(-1.4, 2.6, -3.4, 0xfff0d2, 3, 9); t.lamp(2.6, 2.4, 1.8, 0xffcf8c, 2.2, 8);
    t.box('yeso', 6.06, 0, -3.5, .1, H, 7, white, { skip: '' });
    // The terrace: boards, a rail over the car park, tables with the chairs up, and a string of bulbs.
    t.slab('madera', -W, W, .1, 5, -.002, 0xa87a4c); t.box('yeso', 0, -1.4, 5.06, 12.2, 1.4, .12, white); t.box('yeso', 6.05, -1.4, .55, .12, 1.4, 1.1, white, { skip: '' }); t.box('yeso', 6.05, -1.4, 4.5, .12, 1.4, 1.1, white, { skip: '' });
    t.rail([[-W, 0, 5], [6, 0, 5], [6, 0, 3.9]], { col: dark, hand: wood }); t.rail([[6, 0, 1.1], [6, 0, .1]], { col: dark, hand: wood });
    for (let i = 0; i < 8; i++) t.box('hormigon', 6.25 + i * .3, -1.35, 2.5, .3, 1.35 - .15 * (i + 1), 2.7, 0xb8b2a4, { skip: '' }); for (const z of [1.15, 3.85]) t.rod('metal', [6.1, .9, z], [8.4, -.25, z], .025, dark, 6);
    for (const [x, z] of [[-3.6, 3], [-.4, 3.2]]) { t.table(x, z, 1, 1); t.chair(x - .1, z + .1, .3, { y: .76, col: 0x7a8f92 }) } for (let i = 0; i < 13; i++) { const x = -5.6 + i * .95, y = 2.75 - .28 * sin((i % 6.5) / 6.5 * PI); t.lathe('luz', x, y, 4.8, [[0, -.05], [.045, 0], [0, .06]], 0xffdf9a, 8); if (i) t.rod('metal', [x - .95, 2.78 - .28 * sin(((i - 1) % 6.5) / 6.5 * PI), 4.8], [x, y + .04, 4.8], .006, 0x1b1e21, 3) } for (const x of [-5.9, 5.9]) t.rod('metal', [x, 0, 4.85], [x, 2.85, 4.85], .035, dark, 6);
    t.at(0, 0, .09, 0, () => { t.sign(-2.4, 2.45, .02, 4.4, .5, 'HOTEL MAR DE FONDO', { back: '#12303c', ink: '#f2d9a0' }) });
    // The car park, a white line here and there, a lamp post, and the sea beyond.
    t.slab('hormigon', 6, 34, -14, 24, -1.2, 0x5a5f61); t.slab('hormigon', -30, 6, 5.1, 24, -1.2, 0x5a5f61); for (let i = 0; i < 5; i++) t.box('liso', 12.6, -1.198, -5.4 + i * 3.2 + 1.5, 5, .004, .1, 0xd8d8d0, { skip: '-y' });
    t.rod('metal', [16.6, -1.2, 6.6], [16.6, 3.8, 6.6], .07, dark, 8); t.rod('metal', [16.6, 3.8, 6.6], [15.4, 3.9, 6], .05, dark, 6); t.box('luz', 15.3, 3.84, 5.95, .5, .06, .22, 0xffe2a8, { skip: '' }); t.lamp(14.6, 3.2, 4.6, 0xffd9a0, 4.4, 13);
    for (let i = 0; i < 26; i++) t.box('hormigon', 34.2, -1.2, -13 + i * 1.5, .3, .8, 1.2, 0xc9c4b6); t.box('liso', 90, -3, 0, 110, .1, 200, 0x16323e, { skip: '' }); for (let i = 0; i < 40; i++) t.box('luz', 130 + (i * 7) % 20, -1.4 + (i * 5) % 7 * .6, -70 + i * 3.6, .3, .35, .5, i % 3 ? 0xffcf8c : 0xfff0d2, { skip: '' });
    t.at(21, -1.2, -5, 0, () => { for (const [x, c] of [[0, 0x2b3b4a], [4, 0x6b2f2a]]) { t.box('liso', x, .3, 0, 1.8, .62, 4.2, c, { skip: '' }); t.box('liso', x, .9, .2, 1.6, .5, 2.2, 0x1b2226, { skip: '' }); for (const a of [-.8, .8]) for (const b of [-1.3, 1.3]) { t.box('liso', x + a, 0, b, .22, .6, .6, 0x15181b, { skip: '' }) } } });
    // The old white van, side on, with a hatch, a hood on its roof, and a bow put on badly.
    t.at(12.6, -1.2, 2.5, 0, () => {
      const w = 0xeceae2, rust = 0xa8714a, tyre = 0x17191b;
      t.box('liso', 0, .42, .35, 2.0, 1.75, 4.1, w, { skip: '' }); t.box('liso', 0, .42, -2.15, 1.94, .85, 1, w, { skip: '' }); t.box('liso', 0, 1.27, -1.9, 1.86, .8, .55, 0x24323a, { skip: '' }); t.box('liso', 0, 2.05, -1.75, 1.9, .12, .7, w, { skip: '' });
      t.box('liso', 0, .4, 0, 2.03, .14, 5.0, 0x4a4f52, { skip: '' }); t.box('liso', 0, .5, -2.68, 1.7, .22, .06, 0x3a3f42, { skip: '' }); for (const s of [-1, 1]) { t.box('luz', s * .72, .8, -2.67, .26, .2, .03, 0xd8d8c8, { skip: '' }); t.box('liso', s * 1.004, .62, 1.3, .01, .14, .7, rust, { skip: '' }); for (const z of [-1.7, 1.5]) { t.rod('liso', [s * .74, .34, z], [s * .98, .34, z], .34, tyre, 18); for (let i = 0; i < 6; i++) { const a = i * PI / 6; for (const [e, r, c] of [[.978, .33, tyre], [.985, .2, 0xb0b4b4]]) t.quad('liso', ...[0, 1, 2, 3].map(k => { const b = a + (k > 1 ? PI : 0) + (k % 2 ? .27 : -.27); return [s * e, .34 + r * sin(b), z - r * cos(b) * s] }), c) } } }
      // The hatch, shut, its shelf folded, and the smooth place over it where the name will go.
      t.box('liso', -1.015, 1.12, .5, .02, .78, 1.7, 0xd6d3c8, { skip: '' }); t.box('metal', -1.05, 1.08, .5, .06, .05, 1.8, steel, { skip: '' }); for (const z of [-.2, 1.2]) t.box('metal', -1.04, 1.5, z, .03, .12, .05, dark, { skip: '' }); t.box('metal', .2, 2.17, .9, .7, .3, .7, steel, { skip: '' }); t.lathe('metal', .2, 2.47, .9, [[.16, 0], [.16, .3], [.26, .36], [.2, .46], [0, .46]], steel, 12)
    });
    t.solid(12.6, 2.4, 2, 5.1, -1.2, 2.2); t.shade(12.6, 2.4, 2.9, 6, -1.195);
    const red = 0xc8322b; this.lazo = boxes(kit.scene, [[0, 0, 0, .03, 1.72, .16, red], [0, .35, 0, .03, .16, 4.05, red], [-.04, .37, -.27, .08, .26, .46, red], [-.04, .33, .27, .08, .3, .4, red], [-.07, .35, 0, .09, .15, .15, 0xa8241e], [-.03, .02, -.2, .04, .5, .11, red], [-.03, -.06, .22, .04, .62, .11, red]], { x: 11.56, y: .11, z: 2.85, a: 0 }); this.lazo.rotation.x = .09;
    t.done()
  },
  stage() {}
});
