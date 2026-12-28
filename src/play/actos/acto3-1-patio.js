import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { addThings, boxes } from '../platos/util.js';

// ---- the courtyard of Samira's house, in the medina of Tangier -----------
// x -4.2..4.2, z -8..0, open to the sky. The street door is in the side z = 0, at
// x = 2.6; an arcade of three arches stands at z = -6 with a passage behind it, and
// the stairs up go by the side x = 4.2. Metres, floor at 0.
//   Samira on the divan      {x: -2.5, z: -3.5, a: Math.PI / 2, pose: 'sit'}
//   the guest she looks at   {x: -1.5, z: -2.45, a: 0, pose: 'sit'}       a hand's reach from her
//   the other guest          {x: -.45, z: -3.5, a: -Math.PI / 2, pose: 'sit'}
//   coming in                {x: 2.6, z: -.7, a: 0}
//   by the fountain          {x: 1.0, z: -3.2, a: Math.PI / 2}            its rim is .55 high, middle at [2.1, 0, -3.2]
//   under the arcade         {x: -1.4, z: -6.8, a: Math.PI} or {x: 1.4, z: -6.8, a: Math.PI}
//   standing by the table    {x: -1.5, z: -4.45, a: Math.PI}
// The tray of the table is .52 high, middle at [-1.5, .52, -3.5], and .5 across from the middle.
// Cameras that work: from above cam [3.4, 4.6, -.6] look [-1.4, .6, -4]; under the arches
//   cam [1.6, 1.5, -7.4] look [-1.4, 1, -3.2]; low by the fountain cam [3.4, .9, -4.6] look [-1.5, 1, -3.3].
// stage: {te: false} the tray without the tea; {puerta: 'abierta'} the street door open;
//   {maleta: true} a travelling bag by the door. The lamps light by themselves at night.
const { PI, sin, cos } = Math;

// The teapot is held by its handle; the glasses stand on their base.
addThings({
  tetera: () => [[0, -.05, -.1, .13, .12, .13, 0xc9ced2], [0, .025, -.1, .09, .03, .09, 0xb4babf], [0, .055, -.1, .025, .03, .025, 0xc9ced2], [0, -.115, -.1, .1, .02, .1, 0xaab0b5], [0, -.02, -.2, .025, .025, .09, 0xc9ced2], [0, .01, -.25, .02, .05, .02, 0xc9ced2], [0, 0, 0, .025, .1, .02, 0x8d6a3a]],
  vasoTe: () => [[0, .04, 0, .052, .08, .052, 0xb98a3a], [0, .085, 0, .054, .014, .054, 0xd9b23c], [0, .062, 0, .056, .006, .056, 0x2f7d5b], [.008, .094, .004, .02, .008, .03, 0x3f7a45]],
  chorro: () => [[0, -.2, 0, .008, .42, .008, 0xb98a3a]],
  charco: () => [[0, .003, 0, .24, .004, .16, 0xa87a30], [.1, .003, .08, .12, .004, .1, 0xa87a30], [-.1, .004, -.05, .1, .004, .09, 0xb98a3a]]
});

addSet({
  id: 'patio',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.7, night: .42, ground: 0xb79c78, warm: 0xffdba6 });
    const W = 4.2, B = -8, H = 3.3, top = 6.6, lime = 0xf3eee0, stone = 0xe0cba4, wood = 0x5a3820, green = 0x2f6b58, brass = 0xc49b48;
    t.sunlit(-W, W, B, 0);
    t.slab('barro', -W, W, B, 0, 0, 0xc98a62); t.slab('sevilla', -3.2, 3.2, -5.4, -.9, .004, 0xffffff); t.slab('barro', -2.95, 2.95, -5.15, -1.15, .008, 0xd6a27c);
    // Walls: tile up to the chest, lime above, and a band of carved plaster.
    t.walls('yeso', -W, W, B, 0, top, lime, { gaps: [['s', W - 3.15, W - 2.05, 2.25]] });
    const tile = (x, z, yaw, l) => t.at(x, 0, z, yaw, () => {
      t.box('sevilla', 0, 0, .025, l, 1.25, .05, 0xffffff, { skip: '-z-y' }); t.box('liso', 0, 1.25, .035, l, .07, .07, green);
      t.box('yeso', 0, 2.78, .03, l, .34, .05, stone, { skip: '-z' }); for (let i = 0; i < l / .34 - 1; i++) t.box('liso', -l / 2 + .34 + i * .34, 2.83, .06, .13, .24, .02, i % 2 ? 0xcdb384 : 0xf0dfba)
    });
    tile(-W, -4, PI / 2, 8); tile(W, -4, -PI / 2, 8); tile(0, B, 0, 8.4); tile(-1.55, 0, PI, 5.3); tile(3.68, 0, PI, 1.05);
    // The arcade: three arches on thin columns, and the gallery over it.
    t.at(0, 0, -6, 0, () => {
      for (const x of [-2.75, 0, 2.75]) t.arch('yeso', x - 1.2, x + 1.2, 1.95, H, .3, lime, { trim: stone, ry: 1.0, wall: [x - 1.375, x + 1.375], base: 1.95 });
      for (const x of [-1.375, 1.375]) t.column(x, 0, .13, 1.98, 0xf4f0e6, { base: 0xe6dcc6 });
      for (const s of [-1, 1]) { t.box('yeso', s * 4.13, 0, 0, .2, 1.98, .3, lime); t.solid(s * 4.13, 0, .2, .3, 0, 2) }
      t.box('madera', 0, H, .1, 8.4, .16, .7, wood, { skip: '' });
      for (let i = 0; i < 15; i++) t.box('madera', -3.95 + i * .565, H - .13, .32, .09, .13, .36, 0x4a2c1a, { skip: '' })
    });
    t.slab('madera', -W, W, B, -5.85, H - .02, 0x7a5232, true); t.slab('barro', -W, W, B, -5.6, H + .17, 0xb98062);
    t.rail([[-W, H + .16, -5.7], [W, H + .16, -5.7]], { col: 0x4a2c1a, hand: wood, h: .95, gap: .2, block: false });
    // Doors and shutters: ground floor under the arches, first floor behind the rail.
    for (const x of [-2.75, 2.75]) t.at(x, 0, B, 0, () => { t.door(1.1, 2.2, { col: 0x3f6f7a, frame: wood }); t.box('liso', 0, 2.38, .06, 1.35, .1, .06, stone) });
    t.at(0, 0, B, 0, () => { t.box('madera', 0, .1, .2, 1.7, .9, .4, wood); t.solid(0, .2, 1.7, .4, 0, 1); t.lathe('metal', -.5, 1, .2, [[.12, 0], [.14, .12], [.05, .26], [.07, .34], [0, .35]], brass, 12); t.lathe('liso', .45, 1, .2, [[.1, 0], [.17, .12], [.15, .3], [.07, .36], [.09, .42]], 0x2f5f9a, 12) });
    for (const x of [-2.6, 0, 2.6]) t.at(x, H + .17, B, 0, () => { for (const s of [-1, 1]) t.box('madera', s * .33, 0, .05, .62, 2.05, .07, 0x3f6f7a); t.box('yeso', 0, 2.05, .05, 1.5, .12, .08, stone) });
    for (const [s, z] of [[-1, -1.8], [-1, -4.4], [1, -2.6]]) t.at(s * W, 3.9, z, -s * PI / 2, () => { t.box('liso', 0, 0, .02, .95, 1.45, .04, 0x2a3336); for (let i = 0; i < 6; i++) t.box('madera', -.4 + i * .16, 0, .09, .025, 1.45, .025, wood); for (let j = 0; j < 7; j++) t.box('madera', 0, .06 + j * .22, .09, .95, .025, .025, wood); t.box('yeso', 0, 1.45, .05, 1.2, .1, .1, stone); t.box('yeso', 0, -.1, .07, 1.2, .1, .14, stone) });
    t.box('barro', 0, top, .1, 8.8, .12, .5, 0x3f7a5c, { skip: '' }); t.box('barro', 0, top, B - .1, 8.8, .12, .5, 0x3f7a5c, { skip: '' }); for (const s of [-1, 1]) t.box('barro', s * (W + .1), top, -4, .5, .12, 8, 0x3f7a5c, { skip: '' });
    // Stairs by the east wall, going up under the arcade.
    t.at(3.72, 0, -5.4, 0, () => { for (let i = 0; i < 4; i++) t.box('barro', 0, 0, -i * .28, .95, .19 * (i + 1), .28, 0xc98a62); t.solid(0, -.42, .95, 1.12, 0, .8) });
    // The street door: old wood with nails, and its porch.
    t.at(2.6, 0, 0, PI, () => {
      t.box('yeso', 0, 2.25, .06, 1.6, .2, .12, stone); for (const s of [-1, 1]) t.box('yeso', s * .68, 0, .06, .2, 2.25, .12, stone);
      t.solid(0, -.15, 1.1, .25, 0, 2.2); t.quad('fuera', [-.55, 0, -.4], [.55, 0, -.4], [.55, 2.25, -.4], [-.55, 2.25, -.4], 0xd8cdb4)
    });
    const leaf = s => [[s * .27, 1.12, 0, .53, 2.24, .07, 0x4a6b5c], ...Array.from({ length: 12 }, (_, i) => [s * (.12 + (i % 2) * .3), .25 + (i >> 1) * .36, -.045, .035, .035, .03, brass])];
    this.puerta = boxes(kit.scene, [...leaf(-1), ...leaf(1), [-.1, 1.15, -.07, .05, .14, .05, brass]], { x: 2.6, z: -.04 });
    this.abierta = boxes(kit.scene, [...leaf(1)], { x: 2.05, z: -.06, a: 1.75 });
    // The fountain: eight sides, a cup in the middle, water that moves.
    t.lathe('sevilla', 2.1, 0, -3.2, [[.98, 0], [.98, .5]], 0xffffff, 8); t.lathe('marmol', 2.1, .5, -3.2, [[1.03, 0], [1.03, .06], [.82, .06], [.82, -.12]], 0xf1ece0, 8);
    t.lathe('marmol', 2.1, .2, -3.2, [[.12, 0], [.08, .3], [.09, .62], [.36, .74], [.38, .79], [.3, .77], [0, .74]], 0xf1ece0, 16);
    t.solid(2.1, -3.2, 1.9, 1.9, 0, .56); t.shade(2.1, -3.2, 2.7, 2.7);
    const agua = boxes(kit.scene, [[0, 0, 0, 1.5, .01, .62, 0x4f8f92], [0, 0, 0, .62, .01, 1.5, 0x4f8f92], [0, 0, 0, 1.18, .009, 1.18, 0x4f8f92]], { x: 2.1, y: .41, z: -3.2 });
    const gotas = boxes(kit.scene, Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, r = .05 + .32 * ((i * 7) % 22) / 22; return [r * cos(a), .62 - r * r * 3.6, r * sin(a), .012, .05, .012, 0xd8eef0] }), { x: 2.1, y: .52, z: -3.2 });
    t.animate.push((dt, time) => { agua.position.y = .41 + .006 * sin(time * 2.3); gotas.rotation.y = time * 1.3; gotas.scale.y = 1 + .06 * sin(time * 9) });
    // The divan along the wall, with cushions; two stools with leather seats; the tray.
    t.box('madera', -3.0, 0, -3.5, 1.05, .16, 3.5, wood); t.box('tela', -3.0, .16, -3.5, 1.0, .27, 3.4, 0x8a3a2f, { skip: '' }); t.solid(-3.05, -3.5, 1, 3.5, 0, .42);
    for (let i = 0; i < 5; i++) t.box('tela', -3.42, .43, -4.85 + i * .675, .2, .44, .6, [0xc9953a, 0x2f6b6a, 0xd8c8a0, 0x7a3a5a, 0xc9953a][i], { skip: '' });
    for (const [x, z] of [[-1.5, -2.45], [-.45, -3.5]]) { t.shade(x, z, .9, .9); t.lathe('tela', x, 0, z, [[.27, 0], [.33, .1], [.33, .34], [.27, .44], [0, .45]], 0x9a5a34, 16); t.lathe('liso', x, .2, z, [[.336, 0], [.336, .03]], 0xe0c58a, 16) }
    t.shade(-1.5, -3.5, 1.4, 1.4); for (const a of [.4, 1.97, 3.54, 5.11]) t.rod('madera', [-1.5 + .34 * cos(a), 0, -3.5 + .34 * sin(a)], [-1.5 - .2 * cos(a), .5, -3.5 - .2 * sin(a)], .018, wood, 6);
    t.lathe('metal', -1.5, .49, -3.5, [[0, 0], [.48, .005], [.5, .04], [.47, .035], [.46, .025], [0, .025]], brass, 28);
    this.te = boxes(kit.scene, [[.18, .05, -.14, .1, .1, .1, 0xd8d4c6], [.18, .105, -.14, .03, .02, .03, brass], [-.22, .02, .2, .2, .03, .16, 0xf2efe6], ...[[-.27, .16], [-.2, .24], [-.17, .17], [-.24, .22]].map(([x, z]) => [x, .05, z, .06, .035, .05, 0xc98a3a])], { x: -1.5, y: .515, z: -3.5 });
    // Pots, an orange tree, and lanterns under the arches.
    t.plant(-3.6, -.75, { h: 1.5, pot: 0x2f5f9a }); t.plant(3.7, -.8, { h: 1.3 }); t.plant(-3.65, -5.35, { h: 1.7 });
    t.lathe('liso', .55, 0, -5.0, [[.24, 0], [.34, .4], [.36, .46], [.3, .44], [0, .42]], 0xb5653f, 12); t.solid(.55, -5, .6, .6, 0, .5); t.rod('madera', [.55, .4, -5], [.5, 1.75, -5], .035, 0x6b5236, 7);
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .12 + .36 * ((i * 5) % 15) / 15, y = 1.75 + .55 * ((i * 4) % 15) / 15; t.lathe('liso', .5 + r * cos(a), y, -5 + r * sin(a), [[0, -.2], [.21, -.05], [.2, .1], [0, .2]], i % 3 ? 0x3c6b3a : 0x4c7d42, 7); if (i % 2) t.lathe('liso', .5 + (r + .14) * cos(a + .3), y - .1, -5 + (r + .14) * sin(a + .3), [[0, -.05], [.05, 0], [0, .05]], 0xe08a2a, 7) }
    for (const x of [-2.75, 0, 2.75]) { t.rod('metal', [x, 2.35, -6.9], [x, H, -6.9], .008, 0x3b2a18, 4); t.lathe('metal', x, 2.0, -6.9, [[.04, 0], [.12, .06], [.12, .26], [.05, .36], [0, .4]], brass, 6); t.lathe('luz', x, 2.07, -6.9, [[.123, 0], [.123, .17]], 0xffd48a, 6) }
    t.at(-W, 2.05, -3.5, PI / 2, () => { t.box('metal', 0, .1, .12, .03, .03, .24, brass); t.lathe('metal', 0, -.18, .26, [[.03, 0], [.1, .05], [.1, .24], [0, .34]], brass, 6); t.lathe('luz', 0, -.12, .26, [[.103, 0], [.103, .15]], 0xffd48a, 6) });
    t.lamp(-3.4, 1.95, -3.5, 0xffc987, 2.2, 6); t.lamp(0, 1.9, -6.6, 0xffc987, 2.4, 6.5); t.lamp(2.4, 2.3, -1.2, 0xffc987, 1.1, 5);
    this.maleta = boxes(kit.scene, [[0, .2, 0, .5, .34, .26, 0x4a3a2a], [0, .4, 0, .2, .06, .04, 0x2b2018], [0, .2, .135, .4, .05, .01, 0x8a6a3a]], { x: 1.55, z: -.55 });
    t.done(); this.stage({})
  },
  stage({ te = true, puerta = 'cerrada', maleta = false }) { this.te.visible = te; this.puerta.visible = puerta !== 'abierta'; this.abierta.visible = puerta === 'abierta'; this.maleta.visible = maleta }
});
