import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { boxes } from '../platos/util.js';

// ---- the visiting room of the prison ------------------------------------
// The glass is the plane z = 0. Visitors sit at z > 0 and look to -z; the
// prisoners at z < 0 and look to +z. x -3.4..3.4; z -4.2..4.4. Metres, floor at 0.
//   visitor seated     {x: 0, z: .82, a: 0, pose: 'sitPhone'}
//   prisoner seated    {x: 0, z: -.82, a: Math.PI, pose: 'sitPhone'}
//   who comes along    {x: .75, z: 1.75, a: -.3}      standing behind the visitor
//   the officer        {x: -1.5, z: -3.1, a: Math.PI}  by the prisoners' door, looking at the glass
//   visitors' door     walk to [2.5, 3.9]; prisoners' door [-2.5, -3.9]
// The shelf is .8 high; the glass goes from there up to 2.1 and cameras can cross it.
// Cameras that work: over a shoulder; along the glass cam [1.9, 1.5, 1.5] look [0, 1.15, -.3];
//   the two at once, from the end of the row, cam [3.0, 1.55, .1] look [0, 1.1, 0];
//   what the visitor sees, cam [0, 1.25, .5] look [0, 1.15, -.8].
// The handsets are things: {kind: 'auricular', held: 'Curro'}.
// stage: {visita: true, preso: true}: the handset of each side hangs on its hook
//   (false, somebody has it); {mano: true} the print of a hand left on the glass.
const { PI } = Math;
addSet({
  id: 'locutorio',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.5, night: .7, ground: 0x7d8480, warm: 0xeef4ea });
    const W = 3.4, N = -4.2, S = 4.4, H = 2.75, wall = 0xd5d9cb, green = 0x6f8a7c, steel = 0x8b9296, dark = 0x3b4448;
    t.sunlit(-W, W, 0, S);
    t.slab('terrazo', -W, W, N, S, 0, 0xb9bbb0); t.slab('techo', -W, W, N, S, H, 0xe6e8e0, true);
    t.walls('yeso', -W, W, N, S, H, wall, { gaps: [['s', W - 2.95, W - 2.05, 2.1], ['n', .45, 1.35, 2.1]], plinth: dark });
    // Painted green up to the shoulder, as everything the State paints.
    for (const s of [-1, 1]) t.at(s * W, 0, .1, -s * PI / 2, () => { t.box('liso', 0, 0, .012, 8.6, 1.25, .02, green); t.box('liso', 0, 1.25, .016, 8.6, .04, .03, dark) });
    t.at(0, 0, N, 0, () => { t.box('liso', .7, 0, .012, 5.3, 1.25, .02, green); t.box('liso', .7, 1.25, .016, 5.3, .04, .03, dark) });
    t.at(0, 0, S, PI, () => { t.box('liso', .7, 0, .012, 5.3, 1.25, .02, green); t.box('liso', .7, 1.25, .016, 5.3, .04, .03, dark) });
    // Doors of sheet metal, each with its peephole.
    const door = (x, z, yaw) => t.at(x, 0, z, yaw, () => { t.box('metal', 0, 0, -.02, .9, 2.1, .05, 0x55666a); t.box('metal', 0, 1.5, .01, .22, .16, .02, 0x1d2226); t.box('metal', .34, 1, .02, .05, .14, .05, 0xc4cacb); for (const y of [.5, 1.2]) t.box('metal', 0, y, .01, .8, .03, .015, 0x45565a); t.solid(0, 0, .9, .1) });
    door(2.5, S, PI); door(-2.5, N, 0);
    t.at(2.5, 0, S, PI, () => t.sign(0, 2.32, .03, .9, .2, 'SALIDA', { back: '#2f5140', ink: '#f4f1e8', px: 110 }));
    // The wall of the glass: below the shelf, over the lintel, and at both ends.
    t.box('liso', 0, 0, 0, W * 2, .8, .1, 0xc6cabb); t.solid(0, 0, W * 2, .12, 0, .8); t.box('liso', 0, 2.1, 0, W * 2, H - 2.1, .12, 0xc6cabb, { skip: '' }); t.solid(0, 0, W * 2, .12, 2.1, H - 2.1);
    for (const s of [-1, 1]) t.box('liso', s * (W - .15), 0, 0, .3, H, .12, 0xc6cabb);
    t.box('madera', 0, .78, 0, W * 2 - .6, .04, .72, 0xa08a66, { skip: '' }); t.box('metal', 0, .775, .365, W * 2 - .6, .05, .015, steel, { skip: '' }); t.box('metal', 0, .775, -.365, W * 2 - .6, .05, .015, steel, { skip: '' });
    t.quad('cristal', [-W + .3, .82, 0], [W - .3, .82, 0], [W - .3, 2.1, 0], [-W + .3, 2.1, 0], 0xcfe4e2);
    for (const y of [.82, 2.06]) t.box('metal', 0, y, 0, W * 2 - .6, .04, .07, steel, { skip: '' });
    // Booths a metre and a half apart: posts in the glass and low screens.
    const at = [-2.35, -.78, .78, 2.35];
    for (const x of at) { t.box('metal', x, .82, 0, .05, 1.28, .07, steel); for (const s of [-1, 1]) { t.box('liso', x, .82, s * .2, .03, .62, .36, 0xb7bdb0, { skip: '' }); t.box('metal', x, 1.44, s * .2, .035, .02, .37, steel, { skip: '' }) } }
    // Wire in the glass, hardly seen, and what the hands of years have left on it.
    for (let i = 0; i < 3; i++) t.quad('cristal', [-.62 + i * .02, .95 + i * .06, .004 * (i + 1)], [.6 - i * .05, .95 + i * .04, .004 * (i + 1)], [.5 - i * .1, 1.32 - i * .05, .004 * (i + 1)], [-.5 + i * .1, 1.36 - i * .04, .004 * (i + 1)], 0xf2f6f2);
    // The telephones: box and hook on the right of whoever sits, one on each side.
    const seat = (x, s) => {
      const z = s * .82; t.lathe('metal', x, 0, z + s * .02, [[.17, 0], [.03, .03], [.03, .4], [.17, .42]], steel, 14); t.lathe('liso', x, .42, z + s * .02, [[.18, 0], [.185, .035], [0, .045]], 0x3f5a52, 16);
      t.box('metal', x + s * .5, 1.0, s * .07, .12, .24, .06, dark); t.box('metal', x + s * .5, 1.2, s * .1, .07, .02, .05, 0xc4cacb); t.box('liso', x + s * .5, 1.05, s * .102, .07, .07, .004, 0xd9dcd8);
      const c = [[.5, .98, .1], [.47, .87, .16], [.38, .845, .2], [.3, .87, .24]].map(([a, b, d]) => [x + s * a, b, s * d]); for (let i = 0; i < 3; i++) t.rod('metal', c[i], c[i + 1], .008, 0xa4acae, 5)
    };
    for (const x of [-1.56, 0, 1.56]) for (const s of [-1, 1]) seat(x, s);
    const set = (x, s) => boxes(kit.scene, [[0, 0, 0, .045, .21, .04, 0x1d2226], [0, .095, -.025, .055, .05, .05, 0x1d2226], [0, -.095, -.025, .055, .05, .05, 0x1d2226]], { x: x + s * .5, y: 1.13, z: s * .145, a: s > 0 ? 0 : PI });
    this.visita = set(0, 1); this.preso = set(0, -1); for (const x of [-1.56, 1.56]) for (const s of [-1, 1]) set(x, s);
    // An open hand on the glass, from the inside.
    this.mano = boxes(kit.scene, [[0, 0, 0, .075, .08, .002, 0xeaf2ee], ...[-.032, -.011, .011, .032].map((x, i) => [x, .075 + (i % 3 ? .012 : 0), 0, .014, .075, .002, 0xeaf2ee]), [.055, .01, 0, .04, .016, .002, 0xeaf2ee]], { x: .12, y: 1.28, z: -.006 });
    this.mano.material.transparent = true; this.mano.material.opacity = .28; this.mano.material.depthWrite = false;
    // Numbers of the booths, rules on the wall, the clock and the camera.
    [-1.56, 0, 1.56].forEach((x, i) => { for (const s of [1, -1]) t.at(x, 0, s * .065, s > 0 ? 0 : PI, () => t.sign(0, 2.32, .004, .24, .24, String(i + 4), { back: '#3f5a52', ink: '#f4f1e8', px: 60, lit: false })) });
    t.at(-W, 0, 2.2, PI / 2, () => t.sign(0, 1.75, .03, .8, .72, (g, w, h) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f5a52'; g.fillRect(0, 0, w, h * .17); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${h * .1}px Verdana`; g.fillText('COMUNICACIONES', w / 2, h * .12, w * .9); g.fillStyle = '#22313a'; g.textAlign = 'left'; g.font = `600 ${h * .07}px Verdana`; ['· 40 minutos por visita', '· Dos personas por cabina', '· No golpear el cristal', '· Las conversaciones', '  pueden ser escuchadas', '· Espere a que le abran'].forEach((l, i) => g.fillText(l, w * .06, h * (.29 + i * .115), w * .9)) }, { px: 220, lit: false }));
    t.at(W, 0, -2.4, -PI / 2, () => { t.lathe('metal', 0, 0, 0, [[0, 0]], steel, 3); t.window(0, 1.7, 1.2, .6, { frame: steel, bars: [7, 0], sun: false }) });
    t.at(-W, 0, -1.9, PI / 2, () => t.sign(0, 1.85, .03, .7, .3, 'SILENCIO', { back: '#e9e4d2', ink: '#8a2f2a', px: 130, lit: false }));
    t.box('metal', W - .22, 2.45, N + .3, .1, .09, .2, 0xd9dcd8, { skip: '' }); t.box('metal', W - .22, 2.45, S - .3, .1, .09, .2, 0xd9dcd8, { skip: '' });
    t.seats(-1.1, S - .45, 4, { col: 0x4b6a5e, yaw: PI, pitch: .58 }); t.bin(3.0, 3.2, dark);
    for (const z of [-2.1, 2.1]) for (const x of [-1.5, 1.5]) t.light4(x, H, z, 1.15, .28, 0xf0f8ee);
    t.lamp(0, 2.35, 1.7, 0xf0f6ea, 4.6, 7); t.lamp(0, 2.35, -1.7, 0xe6f2ea, 4.2, 7);
    // Another visit, which goes on with its own business.
    t.person('elder', -1.56, .84, 0, { sit: .44, armR: [.6, .38, 2.5, 0], armL: [.62, -.05, 1.2, 0] }); t.person('jogger', -1.56, -.84, PI, { sit: .44, armR: [.6, .38, 2.5, 0], armL: [.62, -.05, 1.2, 0] });
    t.done(); this.stage({})
  },
  stage({ visita = true, preso = true, mano = false }) { this.visita.visible = visita; this.preso.visible = preso; this.mano.visible = mano }
});
