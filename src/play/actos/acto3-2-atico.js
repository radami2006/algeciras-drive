import { hub } from '../../core/hub.js';
import { T } from '../../scene/world.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { addSet } from '../rooms.js';
import { boxes } from '../platos/util.js';

// H18: the penthouse nobody has unpacked, and Saúl's light suit.
const { PI, sin, cos, max, abs } = Math;

// ---- Saúl's penthouse, over the bay ------------------------------------
// x -4.6..4.6, z -6..0; behind the glass (z = -6) the terrace, to z = -8.8, and the bay with the Rock.
//   before the mirror      {x: -3.0, z: -3.3, a: -Math.PI / 2}      the mirror is at [-4.5, 1.25, -3.3]
//   whoever ties his tie   {x: -3.72, z: -3.18, a: Math.PI / 2 - .12, pose: 'corbata'}
//   the table of papers    top at .75, centre [.9, .75, -3.2]; stand at {x: .9, z: -2.4, a: 0} (and across, {x: .9, z: -4.0, a: Math.PI})
//   the sofa               {x: 3.35, z: -1.75, y: -.02, a: -Math.PI / 2, pose: 'sit'}
//   the terrace            {x: 0, z: -7.6, a: 0}; its rail is at z = -8.6
// stage: {carpeta: true} the folder open, with its yellow tabs.
addSet({
  id: 'atico',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.9, night: .5, ground: 0xb9ab94, warm: 0xfff0d2 });
    const W = 4.6, B = -6, H = 2.75, wall = 0xf0ece2, wood = 0xb48a5e, steel = 0x3b4146, card = 0xb98d56;
    t.sunlit(-W, W, B, 0);
    t.slab('madera', -W, W, B, 0, 0, 0xc2a07a); t.slab('yeso', -W, W, B, 0, H, 0xf4f1ea, true);
    t.walls('yeso', -W, W, B, 0, H, wall, { sides: 'swe', gaps: [['w', .5, 1.5, 2.1]] });
    // The glass front: a sliding door open in the middle.
    for (const x of [-4.55, -1.5, 1.5, 4.55]) t.box('metal', x, 0, B, .07, H, .07, steel); t.box('metal', 0, H - .1, B, 9.2, .1, .08, steel); t.box('metal', 0, 0, B, 9.2, .03, .1, steel);
    for (const x of [-3.02, 3.02]) t.box('cristal', x, .04, B, 2.95, H - .14, .02, 0xcfe4ea); t.solid(-3.02, B, 3.0, .1); t.solid(3.02, B, 3.0, .1);
    // The terrace, with a parapet of glass, two loungers still in their plastic and a plant.
    t.slab('terrazo', -W, W, -8.8, B, -.02, 0xcfc6b4); t.box('cristal', 0, .05, -8.62, 9.2, .95, .02, 0xcfe4ea); t.box('metal', 0, 1.0, -8.62, 9.2, .05, .07, steel); for (let x = -4.5; x <= 4.5; x += 1.5) t.box('metal', x, 0, -8.62, .05, 1, .05, steel);
    for (const x of [-3.2, -2.1]) { t.box('tela', x, .28, -7.4, .62, .08, 1.7, 0xe9e5da); t.box('madera', x, 0, -7.4, .6, .26, 1.6, wood) } t.plant(3.9, -7.9, { h: 1.7, pot: 0xe4ddcc });
    // The city below, the bay, the cranes and the Rock across.
    t.quad('fuera', [-60, -16, -14], [60, -16, -14], [60, -16, -34], [-60, -16, -34], 0xb7a78f);
    for (let i = 0; i < 16; i++) { const x = -34 + i * 4.6, h = 4 + 5 * abs(sin(i * 2.3)); t.box('fuera', x, -16, -24 - (i % 3) * 4, 4.0, h, 5, [0xe4dccb, 0xd8c7ac, 0xeee9dd, 0xcbb293][i % 4]); for (let k = 0; k < 3; k++) t.box('fuera', x - 1.2 + k * 1.2, -16 + h * .55, -21.45 - (i % 3) * 4, .5, .7, .05, 0x5f7580) }
    t.quad('fuera', [-160, -16, -36], [160, -16, -36], [160, -6, -190], [-160, -6, -190], 0x4f8fa8);
    for (const [x, k] of [[-46, 1], [-38, 1.1], [-29, .95]]) { t.box('fuera', x, -13, -62, .7, 11 * k, .7, 0x3f6f9a); t.box('fuera', x + 3, -13, -62, .7, 11 * k, .7, 0x3f6f9a); t.box('fuera', x + 5, -3 * k, -62, 17, .8, .8, 0x3f6f9a) } t.box('fuera', -38, -14, -60, 40, 2.6, 4, 0xa8432f);
    { const P = [[8, -8], [16, -4.5], [22, 3], [27, 6.4], [31, 5.0], [36, 6.8], [41, 5.6], [46, 1.5], [52, -4.5], [60, -8]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; t.quad('fuera', [a, -9.5, -170], [c, -9.5, -170], [c, d * 1.6, -170], [a, b * 1.6, -170], i < 4 ? 0x9aa79a : 0x85958c) } }
    t.quad('cielo', [-180, -8, -195], [180, -8, -195], [180, 110, -195], [-180, 110, -195], 0xffffff);
    for (const [x, z, k] of [[-14, -70, 1], [3, -95, .8], [18, -80, .9]]) { t.box('fuera', x, -14.6, z, 3.6 * k, .6, 1.1 * k, 0xf4f1e8); t.box('fuera', x, -14, z, 1.3 * k, .8 * k, .8 * k, [0x3f6f9a, 0xa8432f, 0x3f7a52][x & 1]) }
    // The mirror, on the floor against the wall: nobody has hung it.
    t.at(-W, 0, -3.3, PI / 2, () => { t.box('madera', 0, .1, .07, 1.12, 2.0, .05, 0x7a5a38); t.box('luz', 0, .16, .1, 1.0, 1.88, .005, 0xc9d8da); t.box('luz', -.2, .3, .104, .14, 1.6, .002, 0xdfeaea); t.box('luz', .06, .3, .104, .05, 1.6, .002, 0xdfeaea) });
    // The table, a lamp still with its label, the folder.
    t.table(.9, -3.2, 1.7, .9, { col: 0xd9c4a0, leg: steel }); t.chair(1.9, -3.2, -PI / 2, { col: 0xe4ddcc });
    // The sofa in its plastic, and what has come from the shop.
    t.block('tela', 3.75, 0, -1.8, .95, .43, 2.2, 0xe4ddcc); t.box('tela', 4.18, .43, -1.8, .2, .42, 2.2, 0xd8cfbb); for (const z of [-2.85, -.75]) t.box('tela', 3.75, .43, z, .95, .2, .14, 0xd8cfbb);
    const crate = (x, y, z, w, h, d, text, k = card) => { t.block('liso', x, y, z, w, h, d, k); t.box('liso', x, y + h - .002, z, .07, .006, d + .004, 0xe4d6ad, { skip: '' }); t.at(x, y, z + d / 2, 0, () => t.sign(0, h * .5, .004, w * .62, h * .34, text, { back: '#f1ead8', ink: '#2b3036', px: 200, lit: false })) };
    crate(-1.9, 0, -.55, .75, .55, .6, 'COCINA'); crate(-1.15, 0, -.5, .62, .48, .5, 'FRÁGIL', 0xc79c62); crate(-1.85, .55, -.55, .6, .42, .5, 'SÁBANAS'); crate(2.6, 0, -5.3, .7, .6, .6, 'TELEVISOR', 0xae844e); crate(3.4, 0, -5.35, .6, .5, .5, 'SAÚL', 0xb98d56);
    t.box('liso', 4.0, 0, -4.4, .1, 1.1, 1.7, 0x2b3036); t.box('tela', 3.35, .43, -1.2, .4, .012, .5, 0x2f6a48);
    t.box('madera', -4.35, 0, -.55, .4, 1.0, .75, wood); t.lathe('liso', -4.35, 1.0, -.6, [[.1, 0], [.14, .16], [.06, .3], [.08, .36]], 0x2f5f7a, 14);
    this.cerrada = boxes(kit.scene, [[0, .014, 0, .27, .028, .36, 0x23303c], [.09, .029, -.02, .05, .002, .02, 0xb48a3c]], { x: .75, y: .75, z: -3.1, a: .12 });
    this.abierta = boxes(kit.scene, [[-.14, .012, 0, .27, .024, .36, 0x23303c], [.14, .006, 0, .27, .012, .36, 0x23303c], [-.14, .028, 0, .25, .01, .34, 0xf6f3ea], [.14, .02, 0, .25, .018, .34, 0xf6f3ea], ...Array.from({ length: 13 }, (_, i) => [.14 + (i % 2) * .004, .031, -.13 + i * .021, .16, .001, .004, 0x59646a]), ...[-.12, -.05, .02, .09].map((z, i) => [.275, .024 - i * .002, z, .05, .003, .028, 0xf2c91d])], { x: .82, y: .75, z: -3.1, a: .06 });
    t.lamp(1.2, 2.3, -3, 0xfff0d2, .9, 7); t.lamp(-3, 2.3, -3, 0xfff0d2, .8, 6);
    t.done(); this.stage({})
  },
  stage({ carpeta = false }) { this.abierta.visible = carpeta; this.cerrada.visible = !carpeta }
});

// ---- the light suit ----
// Saúl wears it all through a mission, or a scene, with `traje: true`: it is painted over his own clothes.
const suits = new Map();
function suit(map) {
  if (suits.has(map)) return suits.get(map);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.drawImage(map.image, 0, 0);
  const cloth = '#d8cbb0', dark = '#b3a385', line = '#8f8064', folds = (x, y, w, h, n) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = 'rgba(120,104,76,.35)'; g.lineWidth = 1.5; for (let i = 0; i < n; i++) { const X = x + (i * 37 % w), Y = y + (i * 23 % h); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 8, Y + 3 * sin(i), X + 15, Y + 4 * cos(i * 2)); g.stroke() } g.restore() };
  // Jacket: 80 is the middle of the chest.
  g.fillStyle = cloth; g.fillRect(0, 96, 160, 96); folds(0, 118, 160, 42, 13);
  g.fillStyle = '#f6f4ee'; g.beginPath(); g.moveTo(66, 96); g.lineTo(94, 96); g.lineTo(80, 143); g.fill();
  g.fillStyle = '#24543f'; g.beginPath(); g.moveTo(77.4, 97); g.lineTo(82.6, 97); g.lineTo(83.6, 131); g.lineTo(80, 139); g.lineTo(76.4, 131); g.fill(); g.fillStyle = '#1c4231'; g.fillRect(77, 97, 6, 4);
  for (const s of [-1, 1]) { g.fillStyle = '#cbbc9d'; g.beginPath(); g.moveTo(80 + s * 14, 96); g.lineTo(80 + s * 23, 112); g.lineTo(80 + s * 17, 115); g.lineTo(80 + s * 20, 119); g.lineTo(80, 146); g.lineTo(80 + s * 1, 142); g.fill(); g.strokeStyle = line; g.lineWidth = 1; g.stroke() }
  g.strokeStyle = line; g.lineWidth = 1.2; g.beginPath(); g.moveTo(80, 144); g.lineTo(81, 160); g.stroke(); g.fillStyle = '#6d5f45'; g.fillRect(77.6, 147, 2.4, 2.4);
  g.fillStyle = dark; g.fillRect(0, 160, 160, 2); g.fillStyle = '#f6f4ee'; g.fillRect(97, 124, 10, 2.4);
  // Sleeves with a line of cuff, trousers with a crease, brown shoes.
  g.fillStyle = cloth; g.fillRect(160, 96, 96, 32); folds(160, 98, 96, 24, 8); g.fillStyle = '#f6f4ee'; g.fillRect(160, 125, 96, 3);
  g.fillStyle = '#cfc1a4'; g.fillRect(0, 192, 160, 64); folds(0, 196, 160, 56, 9); g.fillStyle = 'rgba(120,104,76,.5)'; g.fillRect(80, 192, 1.4, 64); g.fillRect(20, 192, 1, 64);
  g.fillStyle = '#6b4228'; g.fillRect(160, 160, 96, 60); g.fillStyle = 'rgba(255,230,200,.2)'; g.fillRect(160, 166, 96, 5); g.fillStyle = '#2b1c12'; g.fillRect(160, 213, 96, 8);
  const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; suits.set(map, t); return t
}
function wear(mesh, on) {
  const u = mesh?.material?.uniforms?.map; if (!u) return;
  mesh.userData.own ??= u.value; const want = on ? suit(mesh.userData.own) : mesh.userData.own; if (u.value !== want) u.value = want
}
function dressed() {
  const f = hub.cinema?.film; if (f) wear(f.cast?.get('Saúl')?.mesh, !!f.sc.traje);
  const d = hub.driver?.userData?.figure; if (d && hub.hero === 'saul') wear(d, !!hub.story?.mission?.traje)
}
(function look() { requestAnimationFrame(look); dressed() })();
