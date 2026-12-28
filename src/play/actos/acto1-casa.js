import { T } from '../../scene/world.js';
import { roomLight } from '../../scene/people.js';
import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { boxes } from '../platos/util.js';

// The two homes of the story: the kitchen of the Bareas and Encarna's dining
// room. Metres, floor at 0; yaw 0 looks to -z. Later acts film here too.
const { PI, sin, cos, max, abs } = Math;

// A photograph drawn by hand. who: [[x, tall, shirt, hair, skin, long hair], ...]
const photo = (back, who) => (g, w, h) => {
  back(g, w, h);
  for (const [x, k, shirt, hair, skin, long] of who) {
    const X = w * x, r = h * .115 * k, y = h * (1 - .56 * k);
    g.fillStyle = shirt; g.beginPath(); g.ellipse(X, h * 1.02, r * 2.15, h * .4 * k, 0, 0, 7); g.fill();
    if (long) { g.fillStyle = hair; g.beginPath(); g.ellipse(X, y + r * .7, r * 1.35, r * 1.9, 0, 0, 7); g.fill() }
    g.fillStyle = skin; g.fillRect(X - r * .38, y + r * .5, r * .76, r); g.beginPath(); g.ellipse(X, y, r * .86, r * 1.05, 0, 0, 7); g.fill();
    g.fillStyle = hair; g.beginPath(); g.ellipse(X, y - r * .5, r * .98, r * .72, 0, PI, 0); g.fill(); g.fillRect(X - r * .98, y - r * .55, r * 1.96, r * .2);
    g.fillStyle = '#2a1a14'; for (const s of [-1, 1]) { g.beginPath(); g.arc(X + s * r * .34, y - r * .02, r * .1, 0, 7); g.fill() }
    // A laugh, with teeth.
    g.fillStyle = '#5a2320'; g.beginPath(); g.arc(X, y + r * .36, r * .42, 0, PI); g.fill(); g.fillStyle = '#f6efe2'; g.fillRect(X - r * .36, y + r * .36, r * .72, r * .14)
  }
};
const harbour = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h * .6); s.addColorStop(0, '#8fc0d6'); s.addColorStop(1, '#e8dcc0'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3f7f92'; g.fillRect(0, h * .55, w, h); g.fillStyle = '#6d7f78'; g.beginPath(); g.moveTo(w * .55, h * .55); g.lineTo(w * .7, h * .4); g.lineTo(w * .84, h * .43); g.lineTo(w, h * .55); g.fill();
  g.fillStyle = '#e9e4d4'; g.beginPath(); g.moveTo(0, h * .56); g.lineTo(w * .4, h * .56); g.lineTo(w * .34, h * .68); g.lineTo(0, h * .68); g.fill(); g.fillStyle = '#2f5f7a'; g.fillRect(0, h * .64, w * .35, h * .04); g.fillStyle = '#d8d2c0'; g.fillRect(w * .06, h * .42, w * .14, h * .14)
};
const garage = (g, w, h) => { g.fillStyle = '#b8ab90'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d8a86'; g.fillRect(0, 0, w, h * .3); g.fillStyle = '#a8332a'; g.fillRect(w * .02, h * .38, w * .2, h * .3); g.fillStyle = '#3b4146'; for (let i = 0; i < 6; i++) g.fillRect(w * (.3 + i * .11), h * .08, w * .03, h * (.12 + .05 * (i % 3))) };
const frame = (t, x, y, w, h, what, wood = 0x5a3a22) => { t.box('madera', x, y - h / 2 - .035, .012, w + .07, h + .07, .024, wood, { skip: '' }); t.sign(x, y, .026, w, h, what, { px: 220, lit: false }) };
// The people of a room take their light from it. on: how much brighter it is
// with the big lamp lit; by day it hardly shows.
function dimmer(t, room) {
  const light = t.light, { folk } = roomLight; let sky = null;
  t.light = force => {
    sky ??= room.kit.scene.children.find(o => o.isHemisphereLight);
    light(true); const k = 1 + (room.on || 0) * (1 - t.day);
    sky.intensity *= k; folk.value.multiplyScalar(k)
  }
}

// ---- the kitchen of the Bareas, calle de la Trucha -----------------------
// Kitchen: x -2.3..2.3, z -4.2..0. Stove, sink and window along z = -4.2; the table in the middle.
//   Curro at the table   {x: -1.22, z: -1.9, a: Math.PI / 2, pose: 'sitTable'}    the table top is .75 high
//   facing him           {x: .62, z: -1.9, a: -Math.PI / 2, pose: 'sitTable'};   and {x: -.3, z: -1.13, a: 0, pose: 'sitTable'}
//   behind the table     {x: -.2, z: -2.62, a: Math.PI}    standing; what lies on the table before them, [-.2, .75, -2.1]
//   the fruit bowl       [.12, .75, -1.85]; an envelope under it at {x: .02, z: -1.74, y: .752}
//   the sink             {x: -1.2, z: -3.3, a: 0}          tap at [-1.2, 1.1, -4]
//   the stove            {x: .3, z: -3.3, a: 0}            its little hood light is the only one with luz: 'campana'
//   by the wall of Dani  {x: -1.7, z: -.95, a: -Math.PI / 2}    his photograph is at [-2.27, 1.6, -.95]
//   the passage          {x: -1.3, z: .7, a: 0}            to the street door; the opening is x -1.75..-.85 at z = 0
// Saúl's bedroom: x 2.45..5.1, z -4.2..0, through the door at x = 2.38, z -1.75..-.9.
//   his door             {x: 1.75, z: -1.32, a: Math.PI / 2} from the kitchen, {x: 3, z: -1.32, a: -Math.PI / 2} from inside
//   in bed               {x: 4.4, z: -3.02, y: .03, a: Math.PI, pose: 'sitLie'} with cama: 'dentro'; his head is at [4.4, .62, -3.62]
//   on the edge          {x: 3.95, z: -2.75, a: -Math.PI / 2, pose: 'sit'}
//   the desk             {x: 4.2, z: -.95, a: Math.PI}     eleven years of notebooks at [4.2, 1.55, -.12]
// stage: {luz: 'grande' | 'campana' | 'nada'}, {puerta: 'abierta' | 'cerrada'} his door,
//   {cama: 'hecha' | 'dentro'}, {mesa: false} the table without the fruit bowl.
addSet({
  id: 'cocina',
  build(kit) {
    this.kit = kit;
    const t = this.t = workshop(kit, { rumbo: PI / 2, ambient: 1.5, night: .36, ground: 0x75685a, warm: 0xffdfb0 });
    const W = 2.3, N = -4.2, H = 2.6, wall = 0xe6d9b8, wood = 0x8a5f3a, dark = 0x5a3a22, cream = 0xe9e2cd, green = 0x4f7a6a;
    t.sunlit(-W, W, N, 0);
    t.slab('terrazo', -W, 5.1, N, 0, 0, 0xc4b295); t.slab('yeso', -W, 5.1, N, 1.7, H, 0xe9e2d0, true); t.slab('terrazo', -1.95, -.65, 0, 1.7, 0, 0xb8a78a);
    t.walls('yeso', -W, W, N, 0, H, wall, { gaps: [['s', 3.15, 4.05, 2.1], ['e', 2.45, 3.3, 2.08]], plinth: 0x9a8a70 });
    // The passage and the door of the street.
    t.walls('yeso', -1.95, -.65, .14, 1.7, H, 0xcdbf9e, { sides: 'swe' });
    t.at(-1.3, 0, 1.7, PI, () => t.door(.9, 2.05, { col: 0x3f5a4c, frame: dark }));
    for (const x of [-1.8, -.8]) t.box('madera', x, 0, .07, .1, 2.12, .2, cream); t.box('madera', -1.3, 2.1, .07, 1.1, .1, .2, cream);
    t.at(-.65, 0, .85, -PI / 2, () => { t.box('madera', 0, 1.62, .02, .7, .09, .03, wood); for (const [x, k] of [[-.22, 0x33475c], [.05, 0x6a5a3a], [.26, 0x2f5f4a]]) { t.rod('metal', [x, 1.66, .03], [x, 1.62, .1], .008, 0x8d9392); t.box('tela', x, .95, .09, .2, .7, .1, k) } });
    // Along the back wall: sink under the window, stove with its hood, fridge.
    t.at(0, 0, N, 0, () => {
      t.box('azulejo', -.4, .9, .012, 3.8, .62, .02, 0xeae6d6);
      for (let i = 0; i < 19; i++) t.box('liso', -2.2 + i * .2, 1.24, .024, .1, .04, .006, i % 2 ? 0x2f6f7a : 0xc98a3a);
      t.counter(-1.15, .3, 2.3, { h: .9, d: .58, front: cream, top: 0xb8a888, m: 'madera' }); t.counter(1.08, .3, .92, { h: .9, d: .58, front: cream, top: 0xb8a888, m: 'madera' });
      for (const x of [-2, -1.42, -.86, -.3, .86, 1.32]) { t.box('madera', x, .14, .595, .5, .66, .015, 0xdcd3ba); t.box('metal', x + .17, .62, .61, .1, .02, .02, 0x8d9392) }
      t.window(-1.2, 1.2, .95, .95, { frame: cream, bars: [1, 0] });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.box('tela', -1.2 + s * (.36 + i * .06), 1.26, .16 + (i % 2) * .02, .06, .84, .015, i % 2 ? 0xe8d8b0 : 0xd9a05a); t.box('metal', -1.2, 2.12, .17, 1.2, .02, .02, dark);
      t.box('metal', -1.2, .87, .32, .6, .035, .4, 0xaab2b6); t.box('liso', -1.2, .892, .32, .5, .015, .32, 0x6d7478); t.rod('metal', [-1.2, .9, .1], [-1.2, 1.12, .1], .014, 0xc6cbcd); t.rod('metal', [-1.2, 1.12, .1], [-1.2, 1.1, .26], .012, 0xc6cbcd);
      // Rack with the washing-up, and the mugs on their hooks.
      t.box('metal', -.55, .92, .3, .42, .02, .3, 0x8d9392); for (let i = 0; i < 5; i++) t.box('liso', -.7 + i * .07, .94, .3, .012, .2, .2, i % 2 ? 0xe8e4da : 0xd9e2dc);
      t.box('madera', -.35, 1.62, .1, .62, .04, .16, wood); for (let i = 0; i < 4; i++) t.lathe('liso', -.58 + i * .15, 1.5, .1, [[.03, 0], [.038, .01], [.038, .085], [.032, .085]], [0xe8e4da, 0x4f7a8a, 0xc98a3a, 0xe8e4da][i], 10);
      // Stove: coffee pot, and the hood with its lamp.
      t.block('metal', .3, 0, .3, .6, .9, .58, 0xe4e4de); t.box('liso', .3, .22, .595, .5, .42, .015, 0x23282b); t.box('metal', .3, .68, .61, .46, .025, .025, 0xb8bec4); t.box('liso', .3, .9, .3, .58, .015, .54, 0x23282b);
      for (const [x, z] of [[.16, .18], [.44, .18], [.16, .42], [.44, .42]]) t.lathe('metal', x, .915, z, [[.075, 0], [.075, .012], [.03, .018], [0, .018]], 0x3b4146, 12);
      t.lathe('metal', .16, .935, .42, [[.055, 0], [.05, .07], [.04, .085], [.055, .16], [.02, .18], [0, .19]], 0xb8bec4, 8); t.box('liso', .235, .99, .42, .02, .09, .025, 0x1d2226);
      t.box('metal', .3, 1.62, .24, .62, .12, .46, 0xc6cbcd, { skip: '' }); t.box('metal', .3, 1.74, .14, .3, .86, .26, 0xc6cbcd); t.box('luz', .3, 1.608, .28, .34, .014, .1, 0xffe2a8, { skip: '' });
      t.lamp(.3, 1.45, .42, 0xffcf8a, 2.1, 5.2);
      for (const x of [1.0, 1.38]) { t.box('madera', x, 1.5, .17, .37, .72, .32, cream, { skip: '' }); t.box('metal', x - .1, 1.56, .34, .02, .1, .02, 0x8d9392) }
      for (const [x, k, h] of [[.78, 0xc0392b, .17], [.92, 0xe8e4da, .14], [1.05, 0x4f7a6a, .12]]) t.lathe('liso', x, .92, .16, [[.05, 0], [.052, h], [.03, h + .02], [0, h + .03]], k, 10);
      t.block('metal', 1.94, 0, .34, .66, 1.72, .62, 0xe4e6e2); t.box('liso', 1.94, 1.16, .655, .66, .012, .01, 0x9aa0a4); for (const [y, h] of [[1.25, .3], [.6, .45]]) t.box('metal', 1.68, y, .67, .025, h, .03, 0x9aa0a4);
      for (const [x, y, k] of [[2.05, 1.45, 0xd9702e], [2.15, 1.02, 0x2f7d6b], [1.86, 1.0, 0xc0392b]]) t.box('liso', x, y, .655, .035, .035, .012, k); t.sign(2.06, .93, .662, .17, .22, (g, w, h) => { g.fillStyle = '#f4efe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a6a74'; for (let i = 0; i < 8; i++) g.fillRect(w * .1, h * (.1 + i * .11), w * (.5 + .3 * abs(sin(i * 3))), h * .03) }, { px: 90, lit: false })
    });
    t.clock(.72, 2.12, N + .02, .15);
    // The table, with its oilcloth.
    t.table(-.3, -1.9, 1.3, .8, { col: wood, leg: dark });
    t.box('tela', -.3, .748, -1.9, 1.32, .006, .82, 0xd8c08a, { skip: '' }); for (const s of [-1, 1]) t.box('tela', -.3, .62, -1.9 + s * .412, 1.32, .13, .006, 0xc9ac72, { skip: '' });
    for (let i = 0; i < 7; i++) t.box('liso', -.86 + i * .187, .7535, -1.9, .02, .001, .8, 0xb8683a); for (let i = 0; i < 4; i++) t.box('liso', -.3, .7538, -2.2 + i * .2, 1.3, .001, .02, 0xb8683a);
    t.chair(-1.32, -1.9, PI / 2, { col: green, wood }); t.chair(.72, -1.9, -PI / 2, { col: green, wood }); t.chair(-.3, -1.03, PI, { col: green, wood });
    { // Bowl and fruit, apart: other scenes may want the table clear.
      const g = this.frutero = new T.Group(); g.position.set(.12, .754, -1.85); kit.scene.add(g);
      const m = (geo, c, x, y, z) => { const o = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide })); o.position.set(x, y, z); g.add(o) };
      m(new T.LatheGeometry([[.07, 0], [.07, .015], [.1, .03], [.165, .1]].map(p => new T.Vector2(...p)), 20), 0x4f7a8a, 0, 0, 0);
      for (const [x, z, c, r] of [[-.06, .03, 0xe08a2a, .048], [.05, .05, 0xe08a2a, .047], [.02, -.06, 0xb8332a, .045], [-.07, -.05, 0x9ab04a, .044], [0, 0, 0xe08a2a, .048]]) m(new T.SphereGeometry(r, 12, 9), c, x, .085 + (x || z ? 0 : .055), z)
    }
    // Dani, on the wall; and a calendar, a radio and the cables of a boat.
    t.at(-W, 0, -.95, PI / 2, () => { frame(t, 0, 1.6, .34, .44, photo(harbour, [[.52, 1.05, '#c8542f', '#1d1512', '#cb8f68']])); t.box('madera', 0, 1.24, .07, .4, .025, .13, wood); t.lathe('liso', .12, 1.265, .07, [[.022, 0], [.026, .05], [.02, .05]], 0x9c3527, 8); t.box('luz', .12, 1.31, .07, .008, .02, .008, 0xffc46a) });
    t.at(-W, 0, -2.9, PI / 2, () => { t.box('madera', 0, 1.32, .1, .9, .03, .2, wood); t.box('liso', -.22, 1.35, .1, .28, .17, .1, 0x5a3a2c); t.lathe('metal', -.29, 1.43, .155, [[.05, 0], [0, .001]], 0xc9a24a, 12); t.lathe('tela', .2, 1.35, .1, [[.04, 0], [.1, 0], [.11, .03], [.1, .06], [.04, .06]], 0xc9b27e, 14); frame(t, 0, 1.86, .3, .4, (g, w, h) => { g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f7a'; g.fillRect(0, 0, w, h * .4); g.fillStyle = '#e9d6a0'; g.font = `700 ${h * .09}px Verdana`; g.textAlign = 'center'; g.fillText('COFRADÍA', w / 2, h * .18); g.font = `${h * .065}px Verdana`; g.fillText('de Pescadores', w / 2, h * .29); g.fillStyle = '#444'; for (let i = 0; i < 30; i++) g.fillRect(w * (.09 + (i % 7) * .125), h * (.48 + (i / 7 | 0) * .1), w * .06, h * .045) }, cream) });
    // The lamp of the ceiling.
    this.globo = new T.Mesh(new T.SphereGeometry(.15, 16, 10), new T.MeshBasicMaterial({ color: 0xffe9bd })); this.globo.position.set(-.3, 2.06, -1.9); kit.scene.add(this.globo); t.rod('metal', [-.3, 2.2, -1.9], [-.3, H, -1.9], .01, dark);
    t.lamp(-.3, 1.95, -1.9, 0xffdca0, 2.6, 6); this.techo = t.lights.at(-1);
    // ---- his bedroom ----
    const blue = 0xa9bcc0;
    t.walls('yeso', 2.46, 5.1, N, 0, H, blue, { gaps: [['w', .9, 1.75, 2.08]], plinth: 0x7d8f92 });
    t.at(5.1, 0, -1.95, -PI / 2, () => t.window(0, 1.05, 1.0, 1.05, { frame: cream, bars: [1, 0] }));
    t.box('madera', 4.4, 0, -3.15, .98, .3, 1.95, wood); t.box('madera', 4.4, 0, -4.13, 1.0, .85, .05, dark); t.box('tela', 4.4, .3, -3.14, .94, .15, 1.86, 0xe4e0d4); t.box('tela', 4.4, .45, -3.88, .6, .1, .32, 0xf2efe6); t.solid(4.4, -3.15, .98, 1.95, 0, .45);
    const cover = inside => {
      const g = new T.PlaneGeometry(1.06, 1.5, 14, 14).rotateX(-PI / 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), side = max(0, abs(x) - .46), body = inside ? .2 * Math.exp(-((x / .24) ** 4)) * (z > .1 ? max(.45, 1 - (z - .1) * .9) : 1) : 0; P.setY(i, .468 + body - side * 3.2 + .012 * sin(x * 21 + z * 9) * cos(z * 13)) }
      g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x4a6a78, side: T.DoubleSide })); m.position.set(4.4, 0, -2.96); kit.scene.add(m); return m
    };
    this.dentro = cover(true); this.hecha = cover(false);
    t.block('madera', 3.62, 0, -3.92, .42, .5, .4, wood); t.lathe('metal', 3.52, .5, -3.98, [[.06, 0], [.015, .02], [.012, .22]], 0x59646a, 10); t.lathe('luz', 3.52, .72, -3.98, [[.09, 0], [.05, .13]], 0xffd9a0, 12); t.lamp(3.6, .95, -3.8, 0xffcf8a, 1.1, 3.6);
    t.at(4.2, 0, 0, PI, () => {
      t.table(0, .32, 1.3, .55, { col: wood, leg: dark }); t.box('madera', 0, 1.36, .12, 1.2, .03, .2, wood);
      // One notebook for every year, all of the same make.
      for (let i = 0; i < 11; i++) t.box('liso', -.4 + i * .052, 1.39, .12, .036, .19 + .012 * (i * 7 % 3), .13, [0x2f4a3a, 0x3a5646, 0x2a3f4a, 0x2f4a3a][i % 4]);
      t.box('liso', .3, .75, .3, .22, .012, .15, 0xefe8d4); t.box('liso', -.35, .75, .22, .3, .03, .22, 0x2b3036); t.box('liso', -.35, .78, .13, .3, .2, .02, 0x2b3036);
      // The chart of the Bay, with its arrows of wind.
      t.sign(0, 2.02, .02, .95, .62, (g, w, h) => { g.fillStyle = '#dfe9e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9c9a0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .62, 0); g.lineTo(w * .5, h * .18); g.lineTo(w * .3, h * .24); g.lineTo(w * .24, h * .55); g.lineTo(w * .34, h * .86); g.lineTo(w * .2, h); g.lineTo(0, h); g.fill(); g.beginPath(); g.moveTo(w * .62, 0); g.lineTo(w, 0); g.lineTo(w * .76, h * .3); g.lineTo(w * .74, h * .62); g.lineTo(w * .7, h * .62); g.lineTo(w * .68, h * .2); g.fill(); g.strokeStyle = '#a8332a'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = w * (.42 + (i % 3) * .1), y = h * (.35 + (i / 3 | 0) * .2); g.beginPath(); g.moveTo(x + 14, y - 4); g.lineTo(x, y); g.lineTo(x + 6, y + 4); g.stroke() } }, { px: 256, lit: false })
    });
    t.chair(4.2, -.85, 0, { col: 0x4a6a78, wood }); t.block('madera', 2.78, 0, -3.8, .6, 1.95, .72, 0x9a7650); t.box('metal', 3.085, .95, -3.76, .02, .14, .02, 0xc6cbcd);
    // His door, shut or open into the bedroom.
    const leaf = [[0, 1.02, 0, .84, 2.04, .045, 0xe2d8c0], [0, 1.5, .026, .56, .7, .01, 0xd2c6a8], [0, .55, .026, .56, .6, .01, 0xd2c6a8], [0, 1.5, -.026, .56, .7, .01, 0xd2c6a8], [0, .55, -.026, .56, .6, .01, 0xd2c6a8], [-.34, 1.0, .05, .1, .02, .03, 0xc9a24a], [-.34, 1.0, -.05, .1, .02, .03, 0xc9a24a]];
    this.cerrada = boxes(kit.scene, leaf, { x: 2.4, z: -1.325, a: PI / 2 }); this.abierta = boxes(kit.scene, leaf, { x: 2.88, z: -1.8, a: PI });
    for (const z of [-1.8, -.85]) t.box('madera', 2.38, 0, z, .22, 2.12, .09, cream); t.box('madera', 2.38, 2.08, -1.325, .22, .09, 1.04, cream);
    dimmer(t, this); t.done(); this.stage({})
  },
  stage({ luz = 'grande', puerta = 'abierta', cama = 'hecha', mesa = true }) {
    this.on = luz === 'grande' ? 1.05 : luz === 'nada' ? -.35 : 0; this.techo.userData.power = luz === 'grande' ? 2.6 : 0; this.t.lights[0].userData.power = luz === 'nada' ? 0 : 2.1;
    this.globo.material.color.set(luz === 'grande' ? 0xffe9bd : 0x8f8a7c);
    this.cerrada.visible = puerta === 'cerrada'; this.abierta.visible = puerta !== 'cerrada'; this.dentro.visible = cama === 'dentro'; this.hecha.visible = cama !== 'dentro'; this.frutero.visible = mesa;
    this.t.light(true)
  }
});

// ---- Encarna's dining room, by the Avenida de España --------------------
// x -2.6..2.6, z -4.4..0. The table is too small for five; the sideboard is along x = 2.6, the kitchen
// opens at the back (z = -4.4) and the front door is at x = -2.6, z -1.0..-.1.
//   the head of the table   Encarna {x: .1, z: -3.05, a: Math.PI, pose: 'sitTable'}, her back to the kitchen
//   on the left             Curro {x: -.92, z: -2.2, a: Math.PI / 2, pose: 'sitTable'}
//   on the right            Nerea {x: 1.12, z: -2.45, a: -Math.PI / 2, pose: 'sitTable'}, Grillo {x: 1.12, z: -1.85, a: -Math.PI / 2, pose: 'sitTable'}
//   the near end            Saúl {x: .1, z: -1.22, a: 0, pose: 'sitTable'}
//   plates                  Curro [-.42, .76, -2.2], Encarna [.1, .76, -2.62], Nerea [.6, .76, -2.45], Grillo [.6, .76, -1.85], Saúl [.1, .76, -1.68]
//   the sideboard           {x: 1.75, z: -.75, a: Math.PI / 2}; the photograph of Dani and Nerea is at [2.3, 1.13, -.75]
//   the front door          {x: -2.05, z: -.55, a: -Math.PI / 2}; outside, {x: -3.2, z: -.55}
//   the way to the kitchen  {x: -1.2, z: -3.9, a: 0}
// stage: {platos: 'llenos' | 'medias' | 'nada'}, {puerta: 'cerrada' | 'abierta'}, {foto: false}.
addSet({
  id: 'comedor',
  build(kit) {
    this.kit = kit;
    const t = this.t = workshop(kit, { rumbo: PI, ambient: 1.7, night: .62, ground: 0x8a7258, warm: 0xffe2b8 });
    const W = 2.6, N = -4.4, H = 2.65, wall = 0xdfc9a2, wood = 0x7a4a2a, dark = 0x55321c, cream = 0xeee6d2;
    t.sunlit(-W, W, N, 0);
    t.slab('barro', -W, W, N, 0, 0, 0xc07a52); t.slab('yeso', -W, W, N - 1.8, 0, H, 0xf0e8d6, true); t.slab('damero', -2.1, -.1, N - 1.8, N, 0, 0xd0c4a8); t.slab('terrazo', -4, -W, -1.7, .6, 0, 0xb8ab94);
    t.walls('yeso', -W, W, N, 0, H, wall, { gaps: [['n', .85, 1.75, 2.1], ['w', .1, 1.0, 2.1]], plinth: 0x8a6a48 });
    // The kitchen through its opening, steaming; and the landing.
    t.walls('azulejo', -2.1, -.1, N - 1.8, N - .14, H, 0xe6ead9, { sides: 'nwe' }); t.at(-1.1, 0, N - 1.8, 0, () => { t.counter(0, .3, 1.9, { h: .9, d: .56, front: 0xd9cba6, top: 0xe9e5dc }); t.lathe('metal', -.2, .92, .3, [[.16, 0], [.16, .2], [.17, .2], [.1, .23], [0, .25]], 0xb8332a, 16); t.lathe('metal', .3, .92, .3, [[.11, 0], [.12, .1], [0, .11]], 0xb8bec4, 14); t.light4(0, 2.3, .4, .8, .12) });
    t.walls('yeso', -4, -W - .14, -1.7, .6, H, 0xc9bda6, { sides: 'nws' });
    for (const z of [-1.06, -.04]) t.box('madera', -W - .06, 0, z, .24, 2.14, .1, dark); t.box('madera', -W - .06, 2.1, -.55, .24, .1, 1.12, dark);
    const leaf = [[0, 1.03, 0, .9, 2.06, .05, 0x6b4228], [0, 1.5, .03, .6, .7, .012, 0x7d5232], [0, .55, .03, .6, .6, .012, 0x7d5232], [-.36, 1.02, .06, .1, .025, .04, 0xc9a24a]];
    this.cerrada = boxes(kit.scene, leaf, { x: -W, z: -.55, a: PI / 2 }); this.abierta = boxes(kit.scene, leaf, { x: -W + .48, z: -1.12, a: PI });
    // Window on the avenue, with its curtains and a geranium.
    t.at(-W, 0, -2.75, PI / 2, () => { t.window(0, .95, 1.5, 1.25, { frame: cream, bars: [1, 0] }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) t.box('tela', s * (.52 + i * .07), .85, .16 + (i % 2) * .025, .07, 1.45, .015, i % 2 ? 0xf2ead6 : 0xe6dabc); t.box('madera', 0, 2.3, .18, 1.9, .04, .04, dark); t.lathe('liso', .1, .95, .14, [[.06, 0], [.08, .12], [.07, .12]], 0xb5653f, 10); for (let i = 0; i < 9; i++) t.lathe('liso', .1 + .09 * cos(i * 2.4), 1.09 + .05 * (i % 3), .14 + .05 * sin(i * 2.4), [[0, 0], [.035, .03], [0, .06]], i % 3 ? 0x3f7a45 : 0xc0392b, 6) });
    // The table, laid for more than fit.
    t.table(.1, -2.12, 1.4, 1.35, { col: wood, leg: dark }); t.box('tela', .1, .752, -2.12, 1.44, .006, 1.39, 0xf2ece0, { skip: '' }); for (const s of [-1, 1]) { t.box('tela', .1, .55, -2.12 + s * .697, 1.44, .2, .006, 0xe8e0cf, { skip: '' }); t.box('tela', .1 + s * .722, .55, -2.12, .006, .2, 1.39, 0xe8e0cf, { skip: '' }) }
    for (const s of [-1, 1]) { t.box('liso', .1 + s * .62, .7585, -2.12, .03, .001, 1.3, 0xc0564a); t.box('liso', .1, .7587, -2.12 + s * .6, 1.3, .001, .03, 0xc0564a) }
    for (const [x, z, a] of [[-1.02, -2.2, PI / 2], [.1, -3.15, 0], [1.22, -2.45, -PI / 2], [1.22, -1.85, -PI / 2], [.1, -1.12, PI]]) t.chair(x, z, a, { col: x === .1 && z > -2 ? 0x4a6a78 : 0x9a5a3a, wood });
    const seats = [[-.4, -2.2], [.1, -2.62], [.62, -2.45], [.62, -1.85], [.1, -1.68]];
    for (const [x, z] of seats) { t.lathe('liso', x, .758, z, [[.06, 0], [.125, .012], [.12, .016], [.06, .007], [0, .007]], 0xf6f2e8, 20); const g = [x + (x > .3 ? -.17 : x < 0 ? .17 : .19), z + (x === .1 ? 0 : .12)]; t.lathe('cristal', g[0], .758, g[1], [[.03, 0], [.034, .1]], 0xd9eef0, 10); t.lathe('liso', g[0], .76, g[1], [[.028, 0], [.031, .06], [0, .061]], x > .3 ? 0xc98a2a : 0x7a1f2a, 10) }
    t.lathe('liso', .1, .758, -2.14, [[.1, 0], [.19, .06], [.2, .06], [.16, .02], [0, .02]], 0x4f7a8a, 20);
    const food = k => seats.flatMap(([x, z], i) => { const r = k === 'medias' ? .55 + .1 * (i % 3) : 1; return [[x + .01, .775, z, .12 * r, .025, .1 * r, 0xd9a03a], [x - .03, .79, z + .02, .06 * r, .02, .05, 0xb8332a], [x + .035, .79, z - .025, .05, .02, .05 * r, 0x4f7a45]] }).concat([[.1, .8, -2.14, .24, .05, .22, 0xd9a03a], [.05, .83, -2.1, .06, .02, .07, 0xb8332a], [.16, .83, -2.2, .07, .02, .05, 0x4f7a45]]);
    this.llenos = boxes(kit.scene, food('llenos')); this.medias = boxes(kit.scene, food('medias'));
    for (const [x, z] of seats) { const q = x === .1 ? [.15, 0] : [0, .15]; t.box('metal', x + q[0], .76, z + q[1] * (x > .1 ? -1 : 1), q[0] ? .02 : .17, .006, q[0] ? .17 : .02, 0xc6cbcd) }
    t.box('madera', -.12, .758, -1.78, .3, .02, .16, wood); t.lathe('liso', -.12, .778, -1.78, [[.05, 0], [.06, .03], [0, .06]], 0xc98f4a, 8); t.lathe('liso', .34, .758, -2.02, [[.045, 0], [.045, .16], [.015, .22], [.015, .28], [0, .28]], 0x2f5a3a, 12);
    // Sideboard: the good plates, and the photograph.
    t.at(W, 0, -.95, -PI / 2, () => {
      t.block('madera', 0, 0, .26, 1.7, .92, .48, wood); t.box('madera', 0, .92, .27, 1.76, .03, .52, dark); for (let i = 0; i < 3; i++) { t.box('madera', -.56 + i * .56, .1, .505, .5, .5, .015, 0x8a5733); t.box('madera', -.56 + i * .56, .66, .505, .5, .2, .015, 0x8a5733); t.lathe('metal', -.56 + i * .56, .76, .52, [[0, -.015], [.015, 0], [0, .015]], 0xc9a24a, 6) }
      t.box('tela', 0, .952, .27, 1.2, .004, .34, 0xf4efe4, { skip: '' });
      for (let i = 0; i < 3; i++) t.lathe('liso', -.62 + i * .01, .955 + i * .012, .3, [[.09, 0], [.13, .014], [0, .016]], i % 2 ? 0xe8e4da : 0x7f9fb4, 16);
      t.lathe('liso', .62, .95, .28, [[.05, 0], [.075, .1], [.035, .2], [.05, .23]], 0x4f7a8a, 14); for (let i = 0; i < 6; i++) t.lathe('liso', .62 + .06 * cos(i), 1.2 + .05 * (i % 3), .28 + .06 * sin(i), [[0, 0], [.035, .02], [0, .05]], i % 2 ? 0xf0e6d0 : 0xd98a9a, 7);
      t.at(0, 1.75, 0, 0, () => frame(t, 0, 0, .8, .42, (g, w, h) => { harbour(g, w, h) }, dark))
    });
    { // The photograph stands by itself: Dani with grease on his shirt, and Nerea at nineteen.
      const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d');
      photo(garage, [[.36, 1.02, '#c8542f', '#1d1512', '#cb8f68'], [.67, .94, '#dba32c', '#2b1a15', '#cf9470', 1]])(g, 320, 240); g.fillStyle = '#2a2420'; for (const [x, y, r] of [[.27, .8, 13], [.41, .9, 17], [.35, .72, 7]]) { g.globalAlpha = .55; g.beginPath(); g.ellipse(320 * x, 240 * y, r, r * .6, .5, 0, 7); g.fill() } g.globalAlpha = 1;
      const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
      const q = this.foto = new T.Group(), f = new T.Mesh(new T.BoxGeometry(.31, .24, .02), new T.MeshLambertMaterial({ color: 0xb48a3c })), p = new T.Mesh(new T.PlaneGeometry(.27, .2), new T.MeshLambertMaterial({ map })); p.position.z = .011; q.add(f, p); q.position.set(2.28, 1.075, -.75); q.rotation.set(-.12, -PI / 2 + .1, 0, 'YXZ'); kit.scene.add(q)
    }
    // Television with the sound off, in its corner, and a sofa that has to be climbed over.
    t.at(1.95, 0, N + .28, 0, () => { t.block('madera', 0, 0, 0, 1.0, .55, .45, wood); t.box('liso', 0, .6, -.02, .92, .55, .05, 0x1d2226); t.box('liso', 0, .55, -.02, .3, .05, .16, 0x1d2226) });
    t.board(1.95, 1.0, N + .32, .86, .49, (g, w, h, q) => { const k = (q * 4 | 0) % 4; g.fillStyle = ['#7fb7d6', '#d9b23a', '#4f8a5a', '#c98a9a'][k]; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c9a8'; g.beginPath(); g.arc(w * .35, h * .42, h * .16, 0, 7); g.fill(); g.fillStyle = '#7a2f3a'; g.fillRect(w * .22, h * .58, w * .26, h * .42); g.fillStyle = '#ffffffc0'; g.fillRect(w * .56, h * .2, w * .36, h * .5); g.fillStyle = '#c0392b'; g.fillRect(0, h * .86, w, h * .14) }, 192, .2);
    t.at(-.2, 0, -.42, PI, () => { t.box('tela', 0, .12, 0, 1.6, .3, .6, 0x6b5a48); t.box('tela', 0, .42, -.22, 1.6, .4, .18, 0x75634f); t.solid(0, 0, 1.6, .7, 0, .8) });
    t.at(0, 0, N, 0, () => { t.sign(.35, 1.75, .02, .5, .62, (g, w, h) => { g.fillStyle = '#e9ddc2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f7a'; g.beginPath(); g.arc(w / 2, h * .42, w * .33, 0, 7); g.fill(); g.fillStyle = '#e9d6a0'; g.beginPath(); g.arc(w / 2, h * .34, w * .11, 0, 7); g.fill(); g.beginPath(); g.moveTo(w * .5, h * .4); g.lineTo(w * .74, h * .74); g.lineTo(w * .26, h * .74); g.fill() }, { lit: false, px: 160 }) });
    t.globe(.1, 1.98, -2.12, H, .17, 0xffe6b8); t.lamp(.1, 1.85, -2.12, 0xffdca0, 2.4, 6); t.lamp(1.4, 1.6, -.6, 0xffcf8a, 1.0, 4);
    t.done(); this.stage({})
  },
  stage({ platos = 'llenos', puerta = 'cerrada', foto = true }) { this.llenos.visible = platos === 'llenos'; this.medias.visible = platos === 'medias'; this.cerrada.visible = puerta === 'cerrada'; this.abierta.visible = puerta !== 'cerrada'; this.foto.visible = foto }
});
