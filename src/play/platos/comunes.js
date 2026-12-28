import { hub } from '../../core/hub.js';
import { T } from '../../scene/world.js';
import { addSet } from '../rooms.js';
import { workshop, random } from '../../districts/interiores/piezas.js';
import { boxes, thing } from './util.js';

// Sets that more than one act films in. Metres, floor at 0; yaw 0 looks to -z.
// Marks where people stand or sit are written beside each one.
const { PI, sin, cos, max, abs, floor } = Math;

// ---- the watchmaker's in La Línea --------------------------------------
// Shop: x -2.4..2.4, z -4.6..0, street door at z = 0. Counter along z = -2.45.
//   customer          {x: 0, z: -1.6, a: 0}
//   Chano seated      {x: -.3, z: -3.45, y: .16, a: Math.PI, pose: 'sitTable'}   he works at the counter
//   the showcase      on the counter, to the right: [1.15, 1.2, -2.45]; stand at {x: 1.1, z: -1.65, a: 0}
// Back room: x -2.4..2.4, z -8.6..-4.8, through the curtain at x = 1.5.
//   the two chairs    {x: -.75, z: -6.7, a: Math.PI / 2, pose: 'sitTable'} and {x: .75, z: -6.7, a: -Math.PI / 2, pose: 'sitTable'}; the table top is .75 high
//   the canary        [-1.9, 1.55, -8.1]; stand at {x: -1.55, z: -7.5, a: -.4}
// stage: {llave: false} the key with the green cork is gone and leaves its mark in
//   the dust; {persiana: true} the shutter is down.
addSet({
  id: 'relojeria',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.45, night: .62, ground: 0x7d6248, warm: 0xffe2b4 });
    const W = 2.4, H = 2.9, wood = 0x6b4228, dark = 0x4a2c1a, wall = 0xd9c9a4, green = 0x2f5140;
    t.sunlit(-W, W, -4.6, 0);
    t.slab('damero', -W, W, -4.6, 0, 0, 0xc9b898); t.slab('madera', -W, W, -8.6, -4.6, 0, 0x8a6440); t.slab('yeso', -W, W, -8.6, 0, H, 0xe4dac2, true);
    t.walls('yeso', -W, W, -4.6, 0, H, wall, { gaps: [['s', W - .55, W + .55, 2.2], ['n', 3.4, 4.4, 2.1]], plinth: dark });
    t.walls('yeso', -W, W, -8.6, -4.72, H, 0xcfc4a6, { gaps: [['s', .4, 1.4, 2.1]], plinth: dark });
    // Panelling up to the waist.
    for (const s of [-1, 1]) t.at(s * W, 0, -2.3, -s * PI / 2, () => { t.box('madera', 0, 0, .015, 4.6, .98, .03, wood); t.box('madera', 0, .98, .03, 4.6, .05, .06, dark) });
    // The front: glazed door, and a window full of clocks at each side.
    t.at(0, 0, 0, PI, () => {
      t.door(1.05, 2.15, { glass: true, frame: dark }); t.solid(0, -.1, 1.3, .3);
      for (const s of [-1, 1]) { t.window(s * 1.55, 1.0, 1.35, 1.25, { frame: dark, bars: [0, 0] }); t.block('madera', s * 1.55, 0, .24, 1.45, .98, .42, wood) }
    });
    // Counter with its lamp, vice and tray; and the showcase.
    t.counter(-.35, -2.45, 2.7, { front: wood, top: dark, d: .62, h: 1.0 });
    t.counter(1.55, -2.45, 1.0, { front: wood, top: dark, d: .62, h: 1.0 });
    t.box('liso', -.35, 1.01, -2.5, .9, .012, .4, green);
    for (let i = 0; i < 9; i++) t.lathe('metal', -.68 + (i % 5) * .13, 1.022, -2.42 - (i > 4) * .14, [[.022, 0], [.022, .01], [0, .012]], i % 3 ? 0xc9a24a : 0xb8bec4, 9);
    t.rod('metal', [-1.35, 1, -2.6], [-1.25, 1.38, -2.62], .013, 0x2b3036); t.rod('metal', [-1.25, 1.38, -2.62], [-.85, 1.46, -2.58], .013, 0x2b3036);
    t.lathe('metal', -.82, 1.38, -2.58, [[.1, 0], [.04, .09], [0, .1]], green, 12); t.lathe('luz', -.82, 1.385, -2.58, [[.0, -.03], [.06, 0], [0, .02]], 0xfff0c8, 8);
    t.lamp(-.7, 1.42, -2.45, 0xffd9a0, 1.5, 3.4);
    const cx = 1.15, cz = -2.45;
    t.box('metal', cx, 1.01, cz, .8, .03, .44, 0x8a6b3a); t.box('tela', cx, 1.04, cz, .74, .035, .38, 0x5a1f28, { foot: 1 });
    for (const [x0, z0, x1, z1] of [[-.4, .22, .4, .22], [.4, .22, .4, -.22], [.4, -.22, -.4, -.22], [-.4, -.22, -.4, .22]]) t.quad('cristal', [cx + x0, 1.04, cz + z0], [cx + x1, 1.04, cz + z1], [cx + x1, 1.3, cz + z1], [cx + x0, 1.3, cz + z0], 0xd9eef0);
    for (const x of [-.4, .4]) for (const z of [-.22, .22]) t.box('metal', cx + x, 1.04, cz + z, .015, .27, .015, 0x8a6b3a);
    for (const z of [-.22, .22]) t.box('metal', cx, 1.3, cz + z, .815, .015, .015, 0x8a6b3a);
    for (const [x, z] of [[-.27, -.09], [-.27, .09], [-.12, .1], [.13, .1], [.27, .09], [.27, -.09]]) { t.lathe('metal', cx + x, 1.077, cz + z, [[.042, 0], [.042, .014], [.034, .018]], 0xc9a24a, 14); t.lathe('liso', cx + x, 1.094, cz + z, [[.034, 0], [0, .001]], 0xf6f0de, 12); t.lathe('metal', cx + x, 1.08, cz + z - .053, [[.01, 0], [.01, .01], [0, .012]], 0xc9a24a, 6) }
    this.llave = thing(kit.scene, 'llave', { x: cx, y: 1.077, z: cz - .05, a: 1.35 });
    this.hueco = boxes(kit.scene, [[0, .0006, .03, .045, .0012, .12, 0x7d3640], [0, .0006, -.085, .06, .0012, .09, 0x7d3640]], { x: cx, y: 1.076, z: cz - .05, a: 1.35 });
    // Behind the counter: a high stool, the board of drawers and the clocks.
    t.lathe('madera', -.3, 0, -3.45, [[.19, 0], [.03, .05], [.03, .54], [.18, .56], [.18, .61], [0, .62]], dark, 12);
    t.box('madera', -.9, 0, -4.42, 2.6, 1.15, .32, wood); t.solid(-.9, -4.42, 2.6, .32, 0, 1.15);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { t.box('madera', -2.04 + i * .325, .1 + j * .26, -4.25, .295, .23, .02, 0x7d5232); t.box('metal', -2.04 + i * .325, .2 + j * .26, -4.236, .05, .02, .02, 0xc9a24a) }
    clocks(t, kit, this);
    t.sign(1.75, 2.35, -4.56, .95, .3, 'PERALTA\nRelojero', { back: '#2f5140', ink: '#e9d6a0', px: 200, lit: false });
    // Curtain to the back room.
    for (let i = 0; i < 9; i++) t.box('tela', .98 + i * .058, .03, -4.66 + (i % 2) * .03, .062, 2.05, .02, i % 2 ? 0x6b2a2f : 0x7d343a);
    t.box('metal', 1.5, 2.1, -4.62, 1.1, .025, .025, 0xb48a3c);
    // ---- back room ----
    t.table(0, -6.7, .95, .8, { col: 0x8a5a36, leg: dark });
    t.chair(-.85, -6.7, PI / 2, { col: 0x5a3a26, wood: dark }); t.chair(.85, -6.7, -PI / 2, { col: 0x5a3a26, wood: dark });
    t.globe(0, 1.95, -6.7, H, .15, 0xffdf9f); t.lamp(0, 1.85, -6.7, 0xffcf8f, 1.9, 5);
    t.block('metal', 1.95, 0, -8.2, .7, 1.05, .6, 0x3b4a45); t.lathe('metal', 1.95, .62, -7.88, [[.07, 0], [.07, .02], [0, .03]], 0xc4cacb, 12);
    t.at(1.95, .62, -7.87, 0, () => { for (const a of [0, 1, 2]) t.rod('metal', [-.12 * cos(a * PI / 3), -.12 * sin(a * PI / 3), 0], [.12 * cos(a * PI / 3), .12 * sin(a * PI / 3), 0], .012, 0xc4cacb) });
    t.block('madera', -2.12, 0, -6.2, .5, 1.9, 1.4, wood); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) t.box('liso', -1.93, .28 + j * .42, -6.78 + i * .19, .2, .16 + .1 * ((i * 7 + j * 3) % 4) / 3, .13, [0x8a2f2a, 0x2f4a6a, 0xd8c79a, 0x4a5a3a, 0x6b4a6a][(i + j * 2) % 5]);
    t.box('madera', 1.0, 0, -8.32, 1.0, .85, .45, wood); t.solid(1.0, -8.32, 1.0, .45, 0, .85); t.lathe('metal', .8, .85, -8.3, [[.1, 0], [.11, .1], [.05, .17], [0, .18]], 0xb8bec4, 10); for (const x of [1.05, 1.18]) t.cyl('liso', x, .85, -8.25, .035, .08, 0xe8e4da, 8);
    // The canary, on its stand.
    t.lathe('madera', -1.9, 0, -8.1, [[.2, 0], [.03, .05], [.025, 1.3], [.18, 1.32], [0, 1.33]], dark, 10);
    for (let i = 0; i < 14; i++) { const a = i * PI / 7; t.rod('metal', [-1.9 + .17 * cos(a), 1.33, -8.1 + .17 * sin(a)], [-1.9 + .17 * cos(a), 1.7, -8.1 + .17 * sin(a)], .004, 0xc9a24a, 4); t.rod('metal', [-1.9 + .17 * cos(a), 1.7, -8.1 + .17 * sin(a)], [-1.9, 1.84, -8.1], .004, 0xc9a24a, 4) }
    t.rod('madera', [-2.05, 1.48, -8.1], [-1.75, 1.48, -8.1], .008, 0x9a7a4a, 5);
    const bird = boxes(kit.scene, [[0, .035, 0, .045, .05, .075, 0xf0c83a], [0, .075, -.035, .036, .036, .036, 0xf4d24a], [0, .07, -.06, .01, .01, .02, 0xd9702e], [0, .03, .055, .02, .012, .05, 0xd9b030]], { x: -1.9, y: 1.485, z: -8.1 });
    t.animate.push((dt, time) => { const k = floor(time * .8), r = sin(k * 12.9898) * 43758.5 % 1; bird.rotation.y = r * 2.4; bird.position.x = -1.9 + r * .09; bird.position.y = 1.485 + max(0, sin(time * .8 % 1 * PI) - .8) * .1 });
    t.at(-W, 0, -7.4, PI / 2, () => t.sign(.1, 1.8, .02, .42, .56, (g, w, h) => { g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5140'; g.fillRect(0, 0, w, h * .42); g.fillStyle = '#e9d6a0'; g.font = `700 ${h * .11}px Verdana`; g.textAlign = 'center'; g.fillText('PERALTA', w / 2, h * .25); g.fillStyle = '#444'; for (let i = 0; i < 30; i++) g.fillRect(w * (.1 + (i % 7) * .12), h * (.5 + (i / 7 | 0) * .095), w * .05, h * .035) }, { lit: false, px: 160 }));
    // Shutter of the street, down when the shop is shut.
    this.persiana = boxes(kit.scene, Array.from({ length: 24 }, (_, i) => [0, .05 + i * .105, 0, 4.6, .095, .03, i % 2 ? 0x8b9296 : 0x7d8488]), { z: -.2 });
    t.done(); this.stage({})
  },
  stage({ llave = true, persiana = false }) { this.llave.visible = llave; this.hueco.visible = !llave; this.persiana.visible = persiana }
});
// A hundred clocks, all at the same hour: faces and hands in three draw calls.
function clocks(t, kit, room) {
  const list = [], rnd = random(77), rims = [0x4a2c1a, 0xc9a24a, 0x2b3036, 0x7d5232, 0xb8bec4, 0x2f5140, 0x6b2a2f];
  const fill = (yaw, ox, oz, x0, x1, y0, y1, but = () => false) => {
    for (let y = y0; y < y1;) {
      let tall = 0;
      for (let x = x0; x < x1;) {
        const r = .075 + .085 * rnd() ** 1.6; tall = max(tall, r);
        const X = x + r, Y = y + r + (rnd() - .5) * .03;
        if (X + r < x1 && !but(X, Y, r)) list.push({ x: X, y: Y, r, yaw, ox, oz, rim: rims[rnd() * rims.length | 0] });
        x += r * 2 + .035
      }
      y += tall * 2 + .03
    }
  };
  fill(0, 0, -4.59, -2.3, .85, 1.28, 2.75);
  fill(PI / 2, -2.4, -2.3, -2.2, 2.1, 1.12, 2.7); fill(-PI / 2, 2.4, -2.3, -2.2, 2.1, 1.12, 2.7);
  room.relojes = list.length;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#f7f1e1'; g.fillRect(0, 0, 128, 128); g.translate(64, 64); g.fillStyle = '#2a2420';
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * PI / 30); g.fillRect(-(i % 5 ? .5 : 1.8), -60, i % 5 ? 1 : 3.6, i % 5 ? 4 : 11); g.restore() }
  g.font = '700 17px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [n, x, y] of [['XII', 0, -38], ['III', 37, 0], ['VI', 0, 38], ['IX', -37, 0]]) g.fillText(n, x, y);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const face = new T.InstancedMesh(new T.CircleGeometry(.9, 24), new T.MeshLambertMaterial({ map }), list.length);
  const rim = new T.InstancedMesh(new T.CylinderGeometry(1, 1.04, .32, 24).rotateX(PI / 2), new T.MeshLambertMaterial({}), list.length);
  const hand = (l, w) => { const g = new T.PlaneGeometry(w, l).translate(0, l / 2 - .08, 0); return new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0x1c1614 }), list.length) };
  const hour = hand(.52, .09), minute = hand(.78, .055), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), p = new T.Vector3(), s = new T.Vector3(), k = new T.Color();
  const place = (o, z, turn) => { p.set(o.x, o.y, z).applyAxisAngle(s.set(0, 1, 0), o.yaw); p.x += o.ox; p.z += o.oz; return m.compose(p, q.setFromEuler(e.set(0, o.yaw, turn)), s.setScalar(o.r)) };
  list.forEach((o, i) => { rim.setMatrixAt(i, place(o, o.r * .16, 0)); rim.setColorAt(i, k.set(o.rim)); face.setMatrixAt(i, place(o, o.r * .33, 0)) });
  for (const o of [face, rim, hour, minute]) { o.frustumCulled = false; kit.scene.add(o) }
  let was = -1;
  t.animate.push(() => {
    const h = hub.clock?.hour ?? 12; if (abs(h - was) < .004) return; was = h;
    list.forEach((o, i) => { hour.setMatrixAt(i, place(o, o.r * .35, -(h % 12) / 12 * 2 * PI)); minute.setMatrixAt(i, place(o, o.r * .37, -(h % 1) * 2 * PI)) });
    hour.instanceMatrix.needsUpdate = minute.instanceMatrix.needsUpdate = true
  })
}

// ---- Nerea's workshop, on the quay of El Saladillo ---------------------
// x -5.2..5.2, z -8.6..0; the big door on the quay is the side z = 0, open.
//   under the hull     {x: 1.6, z: -4.3, a: 0, pose: 'overhead'}     the hull is over x .4..3.2, z -6.8..-2.2
//   by the tarp        {x: -2.9, z: -6.4, a: 0}                  Dani's engine is at [-2.9, .9, -7.6]
//   the bench          {x: -4.1, z: -3.6, a: -Math.PI / 2}       top at .92
//   the table          chairs at {x: -1.55, z: -2.3, a: Math.PI / 2}, {x: .15, z: -2.3, a: -Math.PI / 2} and
//                      {x: -.7, z: -3.05, a: Math.PI}, pose 'sitTable'; top at .75
//   the doorway        {x: 0, z: -.5, a: 0}
// stage: {motor: 'lona' | 'resbala' | 'abierto' | 'montado'}, {casco: false} without the
//   hull, {puerta: 'cerrada'} the big door shut.
addSet({
  id: 'taller',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI / 2, ambient: 1.55, night: .42, ground: 0x6f7470, warm: 0xffe8c8 });
    const W = 5.2, B = -8.6, H = 4.4, wall = 0xe0d6c2, steel = 0x59646a, red = 0xa8332a, wood = 0x8a6440;
    t.sunlit(-W, W, B, 0);
    t.slab('hormigon', -W, W, B, 0, 0, 0x8f938c); t.slab('chapa', -W, W, B, 0, H, 0xaab0ac, true);
    t.walls('ladrillo', -W, W, B, 0, H, wall, { gaps: [['s', W - 2, W + 2, 3.5]] });
    for (const z of [-2.2, -4.4, -6.6]) { t.box('metal', 0, H - .32, z, W * 2, .28, .14, steel); for (const s of [-1, 1]) t.box('metal', s * (W - .1), 0, z, .18, H, .18, steel) }
    // Outside: the quay, the water and the far side of the harbour.
    t.slab('hormigon', -14, 14, 0, 6, -.02, 0xa9a698);
    t.quad('fuera', [-40, -.6, 6], [-40, -.6, 60], [40, -.6, 60], [40, -.6, 6], 0x3f7383);
    t.quad('fuera', [40, -.6, 58], [-40, -.6, 58], [-40, 5, 58], [40, 5, 58], 0x8f9c96); t.quad('cielo', [60, 4, 60], [-60, 4, 60], [-60, 40, 60], [60, 40, 60], 0xffffff);
    for (let i = 0; i < 9; i++) { const x = -18 + i * 4.6, z = 11 + (i % 3) * 5; t.box('fuera', x, -.5, z, 1.7, .9, 4.6, [0xe9ebe4, 0x2f5f7a, 0xe9ebe4, 0xa8332a][i % 4]); t.box('fuera', x, .4, z - .4, 1.1, .9, 1.4, 0xd8dcd6); t.rod('fuera', [x, .4, z], [x, 5 + i % 3, z], .05, 0xc6cbcd, 5) }
    for (const x of [-3.2, 3.2]) t.lathe('metal', x, 0, 5.2, [[.2, 0], [.14, .1], [.14, .34], [.24, .4], [.2, .5], [0, .52]], 0x2b3036, 12);
    // The hull on its stands: a small boat seen from below.
    this.casco = new T.Group(); kit.scene.add(this.casco);
    {
      const g = new T.SphereGeometry(1, 24, 12, 0, PI * 2, PI / 2, PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), y = P.getY(i); P.setXYZ(i, P.getX(i) * 1.18 * (1 - .25 * max(0, -z) ** 2), y * .85 + max(0, -z) ** 3 * .35 * -y, z * 2.35) } g.computeVertexNormals();
      const low = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x2f5f7a })); low.position.set(1.8, 2.15, -4.5);
      const top = new T.Mesh(new T.CylinderGeometry(1.2, 1.17, .5, 28, 1, true), new T.MeshLambertMaterial({ color: 0xe9ebe4, side: T.DoubleSide })); top.scale.z = 1.98; top.position.set(1.8, 2.38, -4.5);
      this.casco.add(low, top);
      this.casco.add(boxes(new T.Group(), [...[-5.9, -3.1].flatMap(z => [[1.8, .44, z, .3, 1.74, .3, 0x7a5a38]]), [1.8, 1.38, -4.5, .1, .14, 3.6, 0x24495e], ...[-1, 1].flatMap(s => [-5.7, -3.4].flatMap(z => [[1.8 + s * 1.05, .54, z, .08, 1.92, .08, 0xb8543a], [1.8 + s * 1.05, -.39, z, .5, .06, .5, 0xb8543a], [1.8 + s * .98, 1.52, z, .3, .06, .3, 0x7a5a38]]))]));
      this.casco.position.y = .42; kit.wall(1.8, -4.5, 1.9, 3.9, 1.72, 1.4)
    }
    // Bench with a vice, drawers and the board of tools.
    t.at(-W, 0, -3.9, PI / 2, () => {
      t.block('madera', 0, .84, .42, 4.2, .08, .72, wood, { skip: '' }); for (const x of [-1.95, -.65, .65, 1.95]) t.box('metal', x, 0, .42, .1, .84, .6, steel);
      t.box('metal', 1.3, .1, .42, 1.1, .72, .58, red); for (let j = 0; j < 4; j++) { t.box('metal', 1.3, .14 + j * .17, .72, 1.02, .15, .02, 0xc04a3c); t.box('metal', 1.3, .2 + j * .17, .735, .4, .025, .02, 0xd5d8d8) }
      t.box('metal', -1.2, .92, .6, .16, .16, .24, 0x2f5f7a); t.box('metal', -1.2, 1.0, .78, .2, .12, .06, 0x2f5f7a); t.rod('metal', [-1.32, .98, .86], [-1.08, .98, .86], .01, 0xc6cbcd);
      t.box('madera', -.3, 1.25, .04, 3.4, 1.25, .03, 0xb08a5a);
      for (let i = 0; i < 15; i++) { const x = -1.85 + i * .22, l = .18 + .3 * abs(sin(i * 1.7)); t.box('metal', x, 2.35 - l, .07, .035, l, .015, i % 4 ? 0xaab2b6 : 0x3b4146); t.box(i % 3 ? 'metal' : 'liso', x, 2.35 - l - .1, .07, i % 3 ? .07 : .04, .1, .02, i % 3 ? 0xaab2b6 : [red, 0xd9b23a, 0x2f5f7a][i % 5 % 3]) }
      for (let i = 0; i < 6; i++) t.cyl('liso', -.6 + i * .17, .92, .3, .05, .12 + .05 * (i % 3), [0x2f7f8f, 0xd9702e, 0x8d9392, red, 0xe9ebe4, 0x3b4146][i], 10);
      // The radio, always on.
      t.box('liso', .55, .92, .32, .34, .2, .12, 0x2b3036); t.lathe('metal', .46, 1.02, .39, [[.07, 0], [0, .001]], 0x59646a, 12); t.box('luz', .64, 1.03, .383, .1, .05, .004, 0x9fd8a8); t.rod('metal', [.7, 1.12, .32], [.95, 1.5, .3], .004, 0xc6cbcd, 4)
    });
    // Outboards on a rack, drums, ropes and a pin-up of tides.
    t.at(W, 0, -5.6, -PI / 2, () => {
      t.box('madera', 0, .8, .35, 3.6, .1, .12, wood); for (const x of [-1.7, 0, 1.7]) t.box('madera', x, 0, .35, .1, .8, .5, wood); t.solid(0, .4, 3.7, .8, 0, 1.4);
      for (const [x, k] of [[-1.2, 0x25292c], [-.1, 0xe9ebe4], [1.1, 0x2f5f7a]]) { t.box('liso', x, .9, .45, .34, .42, .5, k); t.box('liso', x, 1.32, .45, .28, .06, .42, k); t.box('metal', x, .2, .5, .13, .7, .26, 0x8d9392); t.box('metal', x, .1, .52, .1, .12, .4, 0x8d9392) }
      t.sign(0, 2.35, .02, 1.5, .95, (g, w, h) => { g.fillStyle = '#eee7d3'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f7a'; g.fillRect(0, 0, w, h * .2); g.fillStyle = '#fff'; g.font = `700 ${h * .13}px Verdana`; g.textAlign = 'center'; g.fillText('TABLA DE MAREAS', w / 2, h * .15); g.strokeStyle = '#a8332a'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 60; i++) g.lineTo(w * (.05 + i * .015), h * (.6 + .22 * sin(i * .42) * cos(i * .05))); g.stroke() }, { lit: false })
    });
    for (const [x, z, k] of [[4.5, -1.1, 0x2f5f7a], [4.5, -1.8, red]]) { t.lathe('metal', x, 0, z, [[.29, 0], [.3, .28], [.29, .3], [.3, .58], [.29, .6], [.29, .86], [0, .87]], k, 16); t.solid(x, z, .6, .6, 0, .9) }
    for (let i = 0; i < 3; i++) t.lathe('tela', -4.7, .02 + i * .07, -.9, [[.12, 0], [.34, 0], [.36, .035], [.34, .07], [.12, .07]], 0xc9b27e, 16);
    t.table(-.7, -2.3, 1.2, .85, { col: 0x9a7a54, leg: steel });
    t.chair(-1.65, -2.3, PI / 2, { col: 0x2f5f7a }); t.chair(.25, -2.3, -PI / 2, { col: 0x2f5f7a }); t.chair(-.7, -3.15, 0, { col: red });
    // Striplights, and the lamp of the bench.
    for (const x of [-2.6, 2.4]) { t.box('luz', x, H - .5, -4, .12, .06, 2.2, 0xf4f8ff); t.box('metal', x, H - .44, -4, .22, .05, 2.3, 0xd5d8d8); t.lamp(x, H - .8, -4, 0xfff1d8, 3.2, 8) }
    // Dani's engine, against the back wall.
    const at = { x: -2.9, z: -7.6 }, E = 0xa8332a;
    t.solid(at.x, at.z, 1.5, 1.1, 0, 1.4);
    const cradle = [[0, .12, 0, 1.3, .1, .9, 0x6b4a2c], [-.55, .28, 0, .1, .24, .8, 0x6b4a2c], [.55, .28, 0, .1, .24, .8, 0x6b4a2c]];
    const engine = [[0, .68, 0, .95, .52, .5, E], [0, .99, 0, .8, .12, .4, E], [-.3, 1.1, 0, .14, .12, .3, 0x8d9392], [0, 1.1, 0, .14, .12, .3, 0x8d9392], [.3, 1.1, 0, .14, .12, .3, 0x8d9392], [.58, .68, 0, .18, .44, .44, 0x3b4146], [0, .74, .28, .7, .09, .08, 0x59646a], [-.35, .55, .28, .16, .2, .1, 0x2b3036], [-.6, .72, 0, .2, .2, .2, 0x59646a], [.15, .52, .3, .22, .14, .12, 0x59646a], [.67, .68, 0, .03, .32, .32, 0x8d9392]];
    this.cuna = boxes(kit.scene, cradle, at);
    this.motor = boxes(kit.scene, engine, at);
    // The lock where a key is missing.
    this.panel = boxes(kit.scene, [[.0, .9, .3, .2, .13, .03, 0x2b3036], [0, .9, .318, .04, .04, .01, 0xc9a24a], [.06, .9, .318, .018, .018, .01, 0x3fa060]], at);
    this.piezas = boxes(kit.scene, [[-.3, .55, 0, .4, .28, .44, E], [.55, .2, .7, .5, .1, .3, E], [-.5, .06, .85, .24, .12, .2, 0x8d9392], [0, .06, .95, .12, .12, .12, 0x8d9392], [.2, .05, .8, .1, .1, .1, 0x59646a], [.95, .1, .4, .2, .2, .2, 0x3b4146], [-.9, .04, .6, .3, .05, .2, 0x59646a], [.1, .55, -.05, .3, .2, .36, 0x59646a]], at);
    const tarp = drop => {
      const g = new T.PlaneGeometry(1.75, 1.45, 14, 12).rotateX(-PI / 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), z = P.getZ(i), ex = max(0, abs(x) - .52), ez = max(0, abs(z) - .32), low = max(ex / .355, ez / .405);
        P.setXYZ(i, x - Math.sign(x) * ex * .62 + (drop ? .3 : 0) * (1 - low * .4), 1.19 - low * 1.0 - .02 * sin(x * 9) * cos(z * 7) - (drop && x < -.2 ? .1 : 0), z - Math.sign(z) * ez * .5 + .035 * sin(x * 16) * low)
      }
      g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x3f6f96, side: T.DoubleSide })); m.position.set(at.x, 0, at.z); m.frustumCulled = false; kit.scene.add(m); return m
    };
    this.lona = tarp(false); this.resbala = tarp(true);
    this.puerta = boxes(kit.scene, [[-1, 1.75, 0, 1.98, 3.5, .06, 0x4f6a72], [1, 1.75, 0, 1.98, 3.5, .06, 0x4f6a72], ...[.5, 1.75, 3].flatMap(y => [[-1, y, -.045, 1.9, .08, .03, 0x3d5259], [1, y, -.045, 1.9, .08, .03, 0x3d5259]])], { z: -.05 });
    t.done(); this.stage({})
  },
  stage({ motor = 'lona', casco = true, puerta = 'abierta' }) {
    this.lona.visible = motor === 'lona'; this.resbala.visible = motor === 'resbala'; this.motor.visible = motor !== 'abierto'; this.panel.visible = motor === 'montado' || motor === 'abierto'; this.piezas.visible = motor === 'abierto';
    this.casco.visible = casco; this.puerta.visible = puerta === 'cerrada'
  }
});

// ---- inside a car or a van ---------------------------------------------
// The driver is on the left (-x); the car looks to -z.
//   driver   {x: -.4, z: 0, a: 0, pose: 'sitDrive'}     beside    {x: .4, z: 0, a: 0, pose: 'sit'}
//   behind   {x: -.4, z: 1.05, a: 0, pose: 'sit'}, {x: .4, z: 1.05, a: 0, pose: 'sit'} (not with a load)
// Cameras that work: from the bonnet looking back cam [0, 1.35, -1.75] look [0, 1.15, 0]; from each door
//   cam [±1.5, 1.25, -.35] look [∓.3, 1.15, 0]; from behind cam [0, 1.3, .75] look [0, 1.1, -2].
// stage: {marcha: metres a second (0, stopped)}, {carga: 'garrafas' | 'latas'} behind,
//   {coche: true} a good car instead of a van, {lluvia: true}, {fuera: 'calle' | 'campo' | 'mar'}.
addSet({
  id: 'cabina',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.35, night: .34, ground: 0x4a4f52, warm: 0xc9d6ff });
    const dark = 0x2b3036, grey = 0x4a5054, rnd = random(41);
    t.slab('tela', -.92, .92, -1.0, 2.6, 0, 0x33383c); t.slab('tela', -.88, .88, -.6, 2.6, 1.62, 0xb9b6a8, true);
    // Dashboard, wheel, and the frame of the windscreen.
    t.box('liso', 0, .5, -.86, 1.8, .34, .36, dark, { skip: '' }); t.box('liso', 0, .84, -.92, 1.8, .03, .5, 0x1f2326); t.box('liso', -.4, .86, -.84, .42, .1, .2, 0x1f2326); t.box('luz', -.4, .885, -.735, .3, .05, .004, 0x9fc4a8);
    t.box('liso', 0, .62, -.675, .26, .16, .01, 0x16191b); t.box('luz', 0, .7, -.668, .16, .035, .004, 0xe0a050); t.box('liso', 0, .1, -.62, .2, .45, .3, grey); t.rod('metal', [.02, .5, -.5], [.03, .68, -.44], .012, 0x8d9392); t.lathe('liso', .03, .68, -.44, [[0, 0], [.026, .02], [0, .05]], 0x16191b, 8);
    t.at(-.4, .86, -.5, 0, () => { const p = i => [.19 * cos(i * PI / 9), .17 * sin(i * PI / 9), -.08 * sin(i * PI / 9)]; for (let i = 0; i < 18; i++) t.rod('liso', p(i), p(i + 1), .013, 0x16191b, 6); for (const i of [0, 9, 13.5]) t.rod('liso', [0, 0, -.03], p(i), .012, 0x23282b, 5); t.rod('liso', [0, 0, -.02], [0, -.06, -.3], .025, 0x16191b, 6) });
    for (const s of [-1, 1]) {
      t.rod('liso', [s * .84, .84, -1.0], [s * .8, 1.62, -.55], .035, grey, 6); t.rod('liso', [s * .86, .86, .42], [s * .84, 1.62, .4], .035, grey, 6);
      t.box('liso', s * .9, .1, -.15, .06, .74, 1.4, 0x3b4146, { skip: '' }); t.box('liso', s * .86, .62, -.1, .05, .05, .5, dark); t.box('metal', s * .86, .74, -.35, .02, .02, .14, 0xc6cbcd);
      t.box('liso', s * .9, .1, 1.55, .06, .74, 2.0, 0x3b4146, { skip: '' }); t.box('liso', s * 1.06, .9, -.72, .2, .16, .06, dark, { skip: '' })
    }
    t.box('liso', 0, 1.58, -.56, 1.66, .06, .1, grey, { skip: '' }); t.box('liso', 0, 1.42, -.62, .24, .07, .02, 0x16191b, { skip: '' }); t.box('luz', 0, 1.43, -.605, .22, .05, .004, 0x5a6a74);
    const seat = (x, z, k) => { t.box('tela', x, .16, z + .02, .52, .27, .5, k, { skip: '' }); t.box('tela', x, .42, z + .27, .5, .68, .13, k, { skip: '' }); t.box('tela', x, 1.14, z + .3, .26, .2, .09, k, { skip: '' }) };
    seat(-.4, 0, 0x3d4a55); seat(.4, 0, 0x3d4a55);
    // Outside: road, verge and sky. What goes by is moved in stage().
    t.quad('cielo', [-60, -1, -70], [60, -1, -70], [60, 40, -70], [-60, 40, -70], 0xffffff); t.quad('cielo', [60, -1, 70], [-60, -1, 70], [-60, 40, 70], [60, 40, 70], 0xffffff);
    for (const s of [-1, 1]) t.quad('cielo', [s * 60, -1, s * -70], [s * 60, -1, s * 70], [s * 60, 40, s * 70], [s * 60, 40, s * -70], 0xffffff);
    t.quad('fuera', [-60, -.52, 70], [60, -.52, 70], [60, -.52, -70], [-60, -.52, -70], 0x55584f); t.quad('fuera', [-3.4, -.5, 70], [4.6, -.5, 70], [4.6, -.5, -70], [-3.4, -.5, -70], 0x3a3d40);
    const L = 84, moving = [], group = (list, o) => { const m = boxes(kit.scene, list, { glow: true, ...o }); moving.push(m); return m };
    const strip = (n, make) => Array.from({ length: n }, (_, i) => make(-L / 2 + (i + .5) * L / n, i)).flat();
    // Everything that repeats is drawn twice, one length apart, and slides by.
    const twice = list => [...list, ...list.map(([x, y, z, ...r]) => [x, y, z - L, ...r])];
    this.rayas = group(twice(strip(14, z => [[.6, -.49, z, .12, .01, 2.6, 0xc9c9be]])));
    this.farolas = group(twice(strip(4, z => [[5.6, 2.2, z, .12, 5.4, .12, 0x59646a], [4.7, 4.9, z, 1.9, .08, .1, 0x59646a]])));
    this.luces = group(twice(strip(4, z => [[3.9, 4.82, z, .5, .07, .2, 0xffd9a0]])));
    this.casas = group(twice(strip(9, (z, i) => [-1, 1].flatMap(s => { const h = 5 + 6 * rnd(), k = [0xc9bfa6, 0xb8a98c, 0xa9b0ac, 0xd0c8b8, 0xa58f78][rnd() * 5 | 0], x = s * (11 + 2 * rnd()) + .6; return [[x, h / 2 - .5, z, 5, h, 8.6, k], ...Array.from({ length: 6 }, (_, q) => [x - s * 2.52, 1.2 + (q / 3 | 0) * 2.6, z - 2.6 + q % 3 * 2.6, .04, 1.3, 1.1, 0x3b4650])] }))));
    this.ventanas = group(twice(strip(9, z => [-1, 1].filter(() => rnd() < .8).map(s => [s * 8.35 + .6, 1.2 + (rnd() * 2 | 0) * 2.6, z - 2.6 + (rnd() * 3 | 0) * 2.6, .1, 1.25, 1.05, 0xffd28a]))));
    this.campo = group(twice(strip(26, (z, i) => { const s = i % 2 ? 1 : -1, x = s * (7 + 9 * rnd()) + .6, h = 1.4 + 2.4 * rnd(); return [[x, h * .35 - .5, z, .16, h * .7, .16, 0x5a4632], [x, h * .85 - .5, z, 1.2 + h * .4, h * .6, 1.2 + h * .4, 0x4c6340], [-s * (6.4 + 5 * rnd()), -.3, z + 1, 1.3, .5, .9, 0x6b7348]] })));
    this.mar = boxes(kit.scene, [[-34, -.45, 0, 58, .1, 140, 0x2f6272], [-5.4, -.2, 0, .3, .6, 140, 0xc9c4b4]], { glow: true });
    this.lluvia = new T.InstancedMesh(new T.BoxGeometry(.008, .34, .008), new T.MeshBasicMaterial({ color: 0xc4d6e0, transparent: true, opacity: .45 }), 240); this.lluvia.frustumCulled = false; kit.scene.add(this.lluvia);
    const drops = Array.from({ length: 240 }, () => { const a = rnd() * 2 * PI, r = 1.5 + rnd() * 6; return [cos(a) * r, rnd() * 4, sin(a) * r] }), m4 = new T.Matrix4();
    this.garrafas = boxes(kit.scene, Array.from({ length: 24 }, (_, i) => { const x = -.66 + (i % 6) * .265, y = .18 + (i / 6 | 0) * .37, z = 1.15; return [[x, y, z, .24, .32, .3, i % 5 ? 0x2f5f9a : 0xb23a2c], [x, y + .175, z, .09, .04, .09, 0x24303a]] }).flat().concat([[0, .75, 1.6, 1.6, 1.4, .5, 0x27507f]]));
    this.latas = boxes(kit.scene, Array.from({ length: 70 }, (_, i) => [-.75 + rnd() * 1.5, .35 + rnd() * .55, .75 + rnd() * .8, .075, .12, .075, [0xb8bec4, 0xc0392b, 0xd8a62a, 0x2f7d6b][i % 4]]).concat([[0, .2, 1.1, 1.6, .36, .7, 0x3d4a55]]));
    this.atras = boxes(kit.scene, [-.4, .4].flatMap(x => [[x, .3, 1.07, .72, .27, .5, 0x3d4a55], [x, .76, 1.34, .7, .68, .13, 0x3d4a55]]));
    let gone = 0, shake = 0;
    const night = new T.Color(), base = new T.Color(1, 1, 1);
    t.animate.push((dt, time) => {
      const v = this.marcha || 0; gone = (gone + v * dt) % L; for (const m of moving) m.position.z = gone;
      const d = t.day; night.setRGB(.13, .16, .24).lerp(base, d); for (const m of [this.rayas, this.farolas, this.casas, this.campo, this.mar]) m.material.color.copy(night);
      this.luces.visible = this.farolas.visible && d < .5; this.ventanas.visible = this.casas.visible && d < .5;
      // The lamps of the street sweep over the faces.
      const near = ((gone % 21) + 21) % 21, k = this.farolas.visible && d < .5 ? max(0, 1 - abs(near - 10.5) / 5) : 0; lamp.userData.power = .35 + 1.5 * k + this.luz; lamp.intensity = lamp.userData.power * (d < .5 ? 1 : .2);
      shake += dt * v; kit.scene.position.y = v ? .006 * sin(shake * .9) + .004 * sin(shake * 2.3) : 0;
      if (this.lluvia.visible) { drops.forEach((q, i) => { q[1] -= 9 * dt; if (q[1] < -.4) q[1] += 4.4; this.lluvia.setMatrixAt(i, m4.setPosition(q[0], q[1], q[2])) }); this.lluvia.instanceMatrix.needsUpdate = true }
    });
    t.lamp(.9, 1.5, -1.1, 0xffd2a0, .5, 4); const lamp = t.lights.at(-1);
    t.done(); this.stage({})
  },
  stage({ marcha = 0, carga = null, lluvia = false, fuera = 'calle', luz = 0 }) {
    this.luz = luz;
    this.marcha = marcha; this.garrafas.visible = carga === 'garrafas'; this.latas.visible = carga === 'latas'; this.atras.visible = !carga; this.lluvia.visible = lluvia;
    this.casas.visible = fuera === 'calle'; this.farolas.visible = fuera !== 'campo'; this.campo.visible = fuera === 'campo'; this.mar.visible = fuera === 'mar'
  }
});
