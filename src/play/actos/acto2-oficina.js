import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { boxes } from '../platos/util.js';

// ---- the office of Cotán's yard, in Cortijo Real -------------------------
// x -2.6..2.6, z -4.4..0; the street door in the side z = 0, at x = 1.6. The window
// on the side x = -2.6 looks at the yard. Metres, floor at 0.
//   Cotán at his desk    {x: -.6, z: -3.25, a: Math.PI, pose: 'sitTable'}
//   the visitor's chair  {x: -.6, z: -1.65, a: 0, pose: 'sitTable'}
//   the doorway          {x: 1.6, z: -.6, a: -.5}
//   by the window        {x: -1.95, z: -2.4, a: -Math.PI / 2}
// The desk top is .76 high: [-.6, .76, -2.45]. The coffees go at [-.6, .76, -2.75] and [-.6, .76, -2.15].
// stage: {tiros: true} after the shooting: glass on the floor, the chair on its side,
//   the drawer open and the lamp out.
const { PI } = Math;
addSet({
  id: 'compraventa',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI / 2, ambient: 1.05, night: .3, ground: 0x6a5f50, warm: 0xffdcae });
    const W = 2.6, B = -4.4, H = 2.6, wall = 0xcfc6ae, wood = 0x7a5a3a, steel = 0x7f8a8e, dark = 0x2b3036;
    t.slab('terrazo', -W, W, B, 0, 0, 0xa9a08c); t.slab('techo', -W, W, B, 0, H, 0xdcd8cc, true);
    t.walls('yeso', -W, W, B, 0, H, wall, { gaps: [['s', W - 2.1, W - 1.1, 2.1]], sides: 'nse', plinth: dark });
    t.walls('yeso', -W, W, B, 0, 1.0, wall, { sides: 'w', plinth: dark });
    t.box('yeso', -W - .05, 2.1, B / 2, .1, H - 2.1, -B, wall, { skip: '' }); t.box('yeso', -W - .05, 1, B + .35, .1, 1.1, .7, wall, { skip: '' }); t.box('yeso', -W - .05, 1, -.35, .1, 1.1, .7, wall, { skip: '' });
    // The window and, beyond, the rows of cars under the lamps of the yard.
    for (const z of [B + .7, B / 2, -.7]) t.box('metal', -W, 1, z, .07, 1.1, .05, steel); for (const y of [1, 2.06]) t.box('metal', -W, y, B / 2, .07, .05, 3, steel, { skip: '' });
    t.quad('fuera', [-W - 40, -.05, 30], [-W, -.05, 30], [-W, -.05, -30], [-W - 40, -.05, -30], 0x2a2d30); t.quad('fuera', [-W - 40, -.1, -30], [-W - 40, -.1, 30], [-W - 40, 14, 30], [-W - 40, 14, -30], 0x0f1a2a);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
      const x = -W - 6 - r * 6.5, z = -11 + i * 2.9, k = [0x3a5068, 0x6b3a34, 0x7a7d80, 0x2b3036, 0x59624a, 0x8a8472][(i * 5 + r * 3) % 6];
      t.box('fuera', x, .25, z, 4.1, .55, 1.65, k); t.box('fuera', x - .25, .8, z, 2.1, .5, 1.45, 0x1a2026); t.box('fuera', x + .95, .86, z, .04, .26, .5, 0xd8cfa0)
    }
    for (const z of [-9, 3]) { t.rod('fuera', [-W - 9, 0, z], [-W - 9, 5.4, z], .06, 0x59646a, 5); t.box('fuera', -W - 9, 5.4, z, .6, .1, .3, 0xffe2a8) }
    // Desk, two chairs, the good lamp.
    t.table(-.6, -2.45, 1.7, .95, { h: .76, col: wood, leg: 0x4a3524 }); t.box('madera', -1.2, .1, -2.5, .42, .62, .8, wood); t.box('liso', -.6, .762, -2.45, .62, .006, .9, 0x2f4a3f);
    t.chair(-.6, -3.4, 0, { col: 0x3a2a22, wood: 0x4a3524 }); this.silla = null;
    t.lathe('metal', .02, .76, -2.72, [[.09, 0], [.012, .02], [.012, .33]], 0xb48a3c, 10); t.lathe('liso', .02, 1.05, -2.72, [[.14, 0], [.08, .13], [0, .14]], 0x2f5140, 14); t.lathe('luz', .02, 1.055, -2.72, [[0, -.02], [.06, 0], [0, .01]], 0xfff0c8, 8);
    t.box('liso', -1.15, .76, -2.75, .22, .05, .3, 0xe9e2cf); t.box('liso', -1.12, .81, -2.7, .22, .03, .3, 0xb8c6cc); t.box('liso', -.1, .76, -2.2, .1, .03, .16, 0x2b3036);
    // Keys on their board, each with its tag; a filing cabinet and the coffee pot.
    t.at(-.5, 0, B, 0, () => { t.box('madera', 0, 1.2, .03, 1.7, 1, .04, 0x9a7a4c); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { if ((i * 3 + j * 5) % 7 === 0) continue; t.box('metal', -.75 + i * .214, 2.08 - j * .24, .06, .012, .03, .03, 0xc9a24a); t.box('metal', -.75 + i * .214, 1.98 - j * .24, .062, .022, .09, .01, 0xb8bec4); t.box('liso', -.735 + i * .214, 1.95 - j * .24, .066, .04, .06, .008, [0xc0392b, 0x2f5f9a, 0xd8a62a][(i + j) % 3]) } });
    t.block('metal', 1.35, 0, B + .32, .5, 1.3, .6, steel); for (let i = 0; i < 4; i++) { t.box('metal', 1.35, .06 + i * .31, B + .625, .45, .28, .015, 0x929da1); t.box('metal', 1.35, .2 + i * .31, B + .64, .14, .02, .02, dark) }
    t.block('madera', 2.2, 0, B + 1.6, .6, .85, 1.1, wood); t.box('metal', 2.2, .85, B + 1.5, .3, .32, .34, dark); t.lathe('cristal', 2.05, .87, B + 1.95, [[.07, 0], [.08, .1], [.05, .15]], 0x5a3820, 12); for (const z of [1.2, 1.3]) t.cyl('liso', 2.05, .85, B + z, .035, .08, 0xf2efe6, 8);
    t.at(W, 0, -1.3, -PI / 2, () => t.sign(0, 1.65, .02, .7, .95, (g, w, h) => { g.fillStyle = '#efe8d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a2f28'; g.fillRect(0, 0, w, h * .16); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${h * .1}px Verdana`; g.fillText('ENERO 2027', w / 2, h * .115, w * .9); g.fillStyle = '#2b3036'; g.font = `600 ${h * .07}px Verdana`; for (let d = 1; d <= 31; d++) { const c = (d + 3) % 7, r = (d + 3) / 7 | 0; g.fillText(d, w * (.1 + c * .133), h * (.3 + r * .13)); if (d === 8) { g.strokeStyle = '#c0281c'; g.lineWidth = h * .014; g.beginPath(); g.arc(w * (.1 + c * .133), h * (.275 + r * .13), h * .05, 0, 7); g.stroke() } } }, { px: 200, lit: false }));
    // The photograph he keeps turned to the wall side of the desk: a launch, two men.
    t.box('madera', -.95, .76, -2.2, .16, .2, .02, 0x4a3524); t.box('liso', -.95, .775, -2.212, .13, .17, .004, 0x8fb0bc);
    t.at(1.6, 0, 0, PI, () => { t.door(1, 2.1, { glass: true, frame: steel }); t.solid(0, -.1, 1, .25) });
    t.solid(-W - .05, B / 2, .1, -B, 0, 1);
    this.entera = boxes(kit.scene, [[0, .45, 0, .46, .05, .46, 0x3a2a22], [0, .72, .21, .44, .46, .05, 0x3a2a22], ...[-1, 1].flatMap(a => [-1, 1].map(b => [a * .19, .22, b * .19, .04, .44, .04, 0x4a3524]))], { x: -.6, z: -1.5 });
    this.caida = boxes(kit.scene, [[.45, .23, 0, .05, .46, .46, 0x3a2a22], [.72, .23, .21, .46, .44, .05, 0x3a2a22], ...[-1, 1].flatMap(a => [-1, 1].map(b => [.22, .23 + a * .19, b * .19, .44, .04, .04, 0x4a3524]))], { x: -.2, z: -1.2, a: .5 });
    this.vidrios = boxes(kit.scene, Array.from({ length: 34 }, (_, i) => [-2.4 + 1.5 * ((i * 37) % 34) / 34, .006, -3.7 + 3 * ((i * 53) % 34) / 34, .05 + .05 * (i % 3), .006, .04 + .03 * (i % 4), 0xbcd6da]));
    this.agujeros = boxes(kit.scene, [[2.585, 1.5, -2.9], [2.585, 1.72, -2.3], [2.585, 1.3, -.6], [2.585, 1.95, -3.3]].map(([x, y, z]) => [x, y, z, .02, .05, .05, 0x1d2226]));
    t.lamp(.02, 1.35, -2.6, 0xffcf8f, 2.4, 5); t.lamp(-2.2, 2.1, -2.2, 0xaab8d8, .8, 5);
    t.done(); this.stage({})
  },
  stage({ tiros = false }) { this.entera.visible = !tiros; this.caida.visible = this.vidrios.visible = this.agujeros.visible = tiros; this.t.lights[0].userData.power = tiros ? .9 : 2.4 }
});
