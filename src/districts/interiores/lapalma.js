import { addRoom } from '../../play/rooms.js';
import { T } from '../../scene/world.js';
import { workshop, notice } from './piezas.js';

// Nuestra Señora de la Palma, Plaza Alta. Inside: a central nave under a barrel
// vault on thick Tuscan columns, four bays, middle and outer naves on pillars,
// a transept that does not stand out and a dome on pendentives, in the measures
// of the body built in centrohistorico.js (21.6 x 34 m, central nave 7.6 m).
//   https://www.juntadeandalucia.es/boja/2018/150/BOJA18-150-00011-13422-01_00140720.pdf
//   https://www.andalucia.org/en/algeciras-cultural-tourism-iglesia-parroquial-de-nuestra-senora-de-la-palma
//   https://en.wikipedia.org/wiki/Church_of_Nuestra_Se%C3%B1ora_de_la_Palma,_Algeciras
// Approximate: every height, the altarpieces, the images, the choir and all furniture.
const RUMBO = -1.738, A = 3.8, B = 7.3, C = 10.8, BAY = 5.05, X0 = -20.2, X1 = -27.8, END = -34, SPRING = 9.6;
const { PI, cos, sin, sqrt, max, abs } = Math;
const white = 0xf4efe3, stone = 0xd9c39a, gold = 0xc0923a, wood = 0x6b3f22;

addRoom({
  id: 'lapalma', name: 'la iglesia de La Palma',
  door: { x: -682.3, z: -110.3 }, start: { x: 0, z: -1.7, yaw: 0 }, exit: { x: 0, z: -1.2, r: 1.25 },
  floor: (x, z) => abs(x) < A && z < -28.2 ? .48 : abs(x) < A && z < -27.9 ? .32 : abs(x) < A && z < -27.6 ? .16 : 0,
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: RUMBO, ambient: 2.1, night: .42, ground: 0xc9b594 });
    t.sunlit(-C, C, END, 0);
    t.slab('damero', -C, C, END, 0, 0, 0xe9dfcd);
    // ---- shell ----
    t.walls('yeso', -C, C, END, 0, 7.2, white, { gaps: [['s', C - 1.35, C + 1.35, 4]], plinth: stone });
    t.at(0, 0, 0, PI, () => {
      t.panel('yeso', -B, B, 7.2, 14, .01, white, { low: 1 });
      t.at(0, 0, -.5, 0, () => t.door(2.6, 3.9, { col: 0x54331c, frame: 0x8a6b45 }));
      for (const s of [-1, 1]) t.box('yeso', s * 1.4, 0, -.2, .1, 4, .5, white);
      t.solid(0, -.55, 3, .3);
    });
    // Arcades: columns of the central nave, square pillars of the middle ones.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = -(i + .5) * BAY;
        t.at(s * A, 0, z, PI / 2, () => t.arch('yeso', -2.05, 2.05, 5.2, SPRING, .74, white, { base: 5.2, wall: [-BAY / 2, BAY / 2], trim: stone }));
        t.at(s * B, 0, z, PI / 2, () => t.arch('yeso', -2.05, 2.05, 4.3, 8.4, .6, white, { base: 4.3, wall: [-BAY / 2, BAY / 2], trim: stone }));
        // Transverse ribs and vaults of the aisles.
        t.barrel('yeso', s < 0 ? -B : A, s < 0 ? -A : B, z - BAY / 2, z + BAY / 2, 6.6, 1.7, white, 10);
        t.barrel('yeso', s < 0 ? -C : B, s < 0 ? -B : C, z - BAY / 2, z + BAY / 2, 5.6, 1.6, white, 10);
        if (i) t.at(s * (A + B) / 2, 0, -i * BAY, 0, () => t.arch('yeso', -1.6, 1.6, 6.5, 8.35, .34, white, { base: 6.5, wall: [-1.75, 1.75], ry: 1.55 }));
        // Clerestory over the arcade, and the windows of the outer wall.
        t.at(s * (A - .375), 0, z, -s * PI / 2, () => t.window(0, 8.1, 1.15, 1.25, { frame: stone, bars: [1, 1], deep: .08 }));
        t.at(s * C, 0, z, -s * PI / 2, () => { t.window(0, 3.9, .95, 1.7, { frame: stone, bars: [1, 2] }); });
      }
      for (let i = 0; i <= 4; i++) {
        const z = -i * BAY - (i ? 0 : .3);
        if (i && i < 4) t.column(s * A, z, .44, 5.2, 0xe7d9bd, { base: stone, n: 18 });
        else { t.block('piedra', s * A, 0, z, .95, 5.05, .95, 0xe6d3ad); t.box('liso', s * A, 5.0, z, 1.15, .2, 1.15, stone) }
        t.block('yeso', s * B, 0, z, .74, 4.2, .74, white); t.box('liso', s * B, 0, z, .86, .3, .86, stone); t.box('liso', s * B, 4.12, z, .9, .18, .9, stone); t.shade(s * B, z, 1.7, 1.7)
      }
      // Cornice along the nave.
      t.box('liso', s * (A - .42), SPRING - .1, X0 / 2, .3, .12, -X0, stone); t.box('liso', s * (A - .36), SPRING - .24, X0 / 2, .16, .14, -X0, 0xe7d6b2)
    }
    t.barrel('yeso', -A, A, X0, 0, SPRING, A, white, 18);
    for (let i = 1; i < 4; i++) t.at(0, 0, -i * BAY, 0, () => t.arch('yeso', -3.62, 3.62, SPRING, SPRING + A + .02, .5, stone, { base: SPRING, wall: [-3.62, 3.62], n: 18, ry: 3.62 }));
    // ---- crossing ----
    const cz = (X0 + X1) / 2;
    for (const s of [-1, 1]) {
      for (const z of [X0, X1]) if (z === X1) { t.block('piedra', s * A, 0, z, .95, SPRING - .1, .95, 0xe6d3ad); t.box('liso', s * A, SPRING - .2, z, 1.15, .22, 1.15, stone) } else t.box('piedra', s * A, 5.1, z, .95, SPRING - 5.2, .95, 0xe6d3ad);
      // Arms of the transept.
      t.at(s * B, 0, cz, -s * PI / 2, () => {
        t.barrel('yeso', -A, A, 0, B - A, SPRING, A, white, 16);
        t.panel('yeso', -A, A, 7, SPRING + A, 0, white, { low: 1 });
        t.window(0, 9, 1.8, 2.4, { frame: stone, bars: [2, 3], pane: 'vidriera' });
        for (const k of [-1, 1]) t.at(k * A, 0, (B - A) / 2, -k * PI / 2, () => t.panel('yeso', -(B - A) / 2, (B - A) / 2, 6.6, SPRING, 0, white, { low: 1 }))
      });
      t.slab('yeso', s < 0 ? -C : B, s < 0 ? -B : C, X1, X0, 7.2, white, true);
      t.at(s * B, 0, cz, -s * PI / 2, () => t.arch('yeso', -2.6, 2.6, 4, 7.1, .5, white, { base: 0, wall: [-A, A], ry: 2.4, trim: stone }));
      for (const k of [-1, 1]) t.solid(s * B, cz + k * 3.2, .5, 1.2);
      // Sacristies flank the chancel.
      t.at(s * (A + C) / 2, 0, X1 - .02, 0, () => { t.panel('yeso', -3.5, 3.5, 0, 8.4, 0, white); t.solid(0, -.3, 7, .6, 0, 7) });
      t.at(s * A, 0, (X1 + END) / 2, -s * PI / 2, () => { t.panel('yeso', -3.1, 3.1, 0, SPRING, 0, white); t.solid(0, -.2, 6.2, .3, 0, 7); t.window(0, 5, 1.2, 2.4, { frame: stone, bars: [1, 3], pane: 'vidriera' }) })
    }
    for (const s of [-1, 1]) for (const k of [-1, 1]) t.sheet('yeso', (a, b) => {
      const q = a * PI / 2, c = cos(q), d = sin(q), D = A / max(c, d), r = A + (D - A) * b;
      return [s * r * c, SPRING + sqrt(max(0, 2 * A * A - r * r)), cz + k * r * d]
    }, 10, 5, white, { flip: s * k > 0, shade: (a, b) => 1 - .16 * b });
    const drum = SPRING + A;
    t.lathe('liso', 0, drum - .1, cz, [[A - .02, 0], [A - .2, .06], [A - .2, .2], [A - .02, .28]].reverse().map(([r, y]) => [r, y]), stone, 32);
    t.sheet('yeso', (a, b) => [A * cos(a * 2 * PI), drum + .1 + 2.3 * b, cz + A * sin(a * 2 * PI)], 32, 1, white, { flip: false });
    t.sheet('yeso', (a, b) => [A * cos(a * 2 * PI) * cos(b * PI / 2), drum + 2.4 + 3.5 * sin(b * PI / 2), cz + A * sin(a * 2 * PI) * cos(b * PI / 2)], 32, 8, white, { shade: (a, b) => .8 + .2 * b });
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4 + PI / 8, r = A * .985;
      t.at(r * cos(a), 0, cz + r * sin(a), -a - PI / 2, () => t.window(0, drum + .6, .9, 1.5, { frame: stone, bars: [1, 1], deep: .06 }));
      const q = i * PI / 4, P = b => [(A - .06) * cos(q) * cos(b), drum + 2.4 + 3.44 * sin(b), cz + (A - .06) * sin(q) * cos(b)];
      for (let k = 0; k < 6; k++) t.rod('liso', P(k * PI / 12.5), P((k + 1) * PI / 12.5), .07, stone, 4)
    }
    t.lathe('liso', 0, drum + 5.6, cz, [[.7, 0], [.55, .2], [0, .2]].reverse(), gold, 12);
    // ---- chancel ----
    t.barrel('yeso', -A, A, END, X1, SPRING, A, white, 18);
    t.at(0, 0, END, 0, () => t.panel('yeso', -A, A, 0, SPRING + A, .01, white));
    for (let i = 0; i < 3; i++) { const z0 = -27.6 - i * .3; t.box('marmol', 0, i * .16, (z0 + END) / 2, A * 2 - .9 * !i, .16, z0 - END, 0xe9dcc6, { foot: .6 }) }
    t.slab('tela', -.9, .9, -31.4, -28.25, .487, 0x8f2a2a);
    t.at(0, .48, -31.2, 0, () => {
      t.shade(0, 0, 3.4, 1.6); t.box('marmol', 0, 0, 0, 2.3, .92, .8, 0xefe6d6); t.box('marmol', 0, .92, 0, 2.7, .1, 1.05, 0xf7f1e4); t.box('tela', 0, 1.021, 0, 1.1, .008, 1.1, 0xf8f6ee); t.box('tela', 0, .55, .535, 1.1, .47, .01, 0xf8f6ee); t.box('liso', 0, .66, .545, .05, .25, .01, gold); t.box('liso', 0, .78, .545, .17, .05, .01, gold);
      for (const s of [-1.15, -.95, .95, 1.15]) { t.lathe('metal', s, 1.02, 0, [[.06, 0], [.02, .04], [.02, .22], [.05, .24]], gold, 8); t.lathe('liso', s, 1.26, 0, [[.022, 0], [.022, .26], [0, .26]], 0xf7f0da, 6); t.lathe('luz', s, 1.53, 0, [[0, 0], [.018, .03], [0, .09]], 0xffd989, 5) }
      t.solid(0, 0, 2.7, 1, 0, 1)
    });
    // Main altarpiece: bench, four fluted columns, three niches and an attic.
    t.at(0, .48, END + .02, 0, () => {
      const red = 0x7c2b22;
      t.solid(0, .4, 7, .9);
      t.box('madera', 0, 0, .35, 6.6, 1.5, .7, red); t.box('madera', 0, 1.5, .3, 6.8, .16, .8, gold);
      t.box('madera', 0, 1.66, .15, 6.4, 4.6, .3, 0x9a6d2c);
      for (const s of [-3, -1.25, 1.25, 3]) {
        t.box('liso', s, 1.66, .5, .46, .3, .46, gold); t.lathe('metal', s, 1.96, .5, [[.19, 0], [.17, .2], [.17, 1.2], [.19, 1.25], [.17, 1.3], [.15, 3.4], [.24, 3.75]], gold, 12); t.box('liso', s, 5.7, .45, .5, .16, .5, gold);
        for (let k = 0; k < 4; k++) t.lathe('liso', s, 2.3 + k * .75, .5, [[.17, 0], [.2, .1], [.17, .2]], k % 2 ? red : 0xe2bd62, 10)
      }
      t.box('madera', 0, 5.86, .32, 6.9, .22, .74, gold); t.box('madera', 0, 6.08, .3, 7, .1, .84, 0xe0b95c);
      t.box('madera', 0, 6.18, .2, 2.9, 2, .4, 0x9a6d2c); for (const s of [-1.35, 1.35]) t.lathe('metal', s, 6.2, .5, [[.13, 0], [.11, .1], [.1, 1.7], [.16, 1.95]], gold, 10);
      t.box('madera', 0, 8.15, .3, 3.2, .16, .7, gold);
      for (const s of [-1, 1]) t.sheet('metal', (a, b) => [s * (1.65 + 1.5 * a), 6.2 + 1.5 * (1 - a) * (1 - a) * b, .4], 10, 1, 0xd2a548, { flip: s < 0 });
      for (let k = 0; k < 9; k++) { const a = PI * k / 8; t.rod('metal', [cos(a) * .5, 8.4 + sin(a) * .5, .3], [cos(a) * (k % 2 ? .8 : 1.05), 8.4 + sin(a) * (k % 2 ? .8 : 1.05), .3], .03, 0xe2bd62, 4) }
      const niche = (x, w, y, h, back) => { t.box('liso', x, y, .31, w, h - w / 2, .02, back); t.lathe('liso', x, y + h - w / 2, .31, [], back); for (let k = 0; k < 10; k++) { const a = k * PI / 10, b = (k + 1) * PI / 10, r = w / 2, c = y + h - w / 2; t.quad('liso', [x, c, .32], [x + r * cos(a), c + r * sin(a), .32], [x + r * cos(b), c + r * sin(b), .32], [x, c, .32], back); t.rod('metal', [x + r * cos(a), c + r * sin(a), .34], [x + r * cos(b), c + r * sin(b), .34], .045, 0xe2bd62, 4) } for (const s of [-1, 1]) t.rod('metal', [x + s * w / 2, y, .34], [x + s * w / 2, y + h - w / 2, .34], .045, 0xe2bd62, 4) };
      niche(0, 1.8, 1.7, 3.8, 0x274a78); niche(-2.12, 1.15, 2.1, 2.8, 0x5c1f1c); niche(2.12, 1.15, 2.1, 2.8, 0x5c1f1c); niche(0, 1.3, 6.3, 1.75, 0x5c1f1c);
      image(t, 0, 2.05, .62, 1.35, 0x2f5fa8, 0xf4ead2, true); image(t, -2.12, 2.15, .55, 1.05, 0x6b4a2a, 0x3f5a3a); image(t, 2.12, 2.15, .55, 1.05, 0x8a2f2a, 0xc9a24a);
      t.rod('madera', [0, 6.5, .4], [0, 7.8, .4], .05, 0x3b2415, 5); t.rod('madera', [-.4, 7.4, .4], [.4, 7.4, .4], .05, 0x3b2415, 5)
    });
    for (const s of [-1, 1]) { t.plant(s * 3, -29.2, { y: .48, h: 1.1, leaf: 0x55803f }); t.at(s * 2.7, .48, -30.6, -s * 1.1, () => { t.box('madera', 0, .4, 0, .7, .1, .6, wood); t.box('tela', 0, .5, 0, .6, .05, .5, 0x8f2a2a); t.box('madera', 0, 0, -.28, .7, 1.4, .08, wood); for (const k of [-.32, .32]) t.box('madera', k, 0, 0, .06, .72, .6, wood) }) }
    t.at(2.1, .48, -28.7, 0, () => { t.box('marmol', 0, 0, 0, .5, 1.05, .35, 0xe6d9c2); t.box('madera', 0, 1.05, 0, .6, .05, .45, wood); t.solid(0, 0, .5, .4, 0, 1.1) });
    // Pulpit against the crossing pillar.
    t.at(-3.1, 0, -20.9, 0, () => { t.lathe('madera', 0, 0, 0, [[.12, 0], [.12, 1.3], [.62, 1.8], [.68, 1.86], [.68, 2.85], [.74, 2.9], [.74, 2.98]], wood, 8); t.lathe('madera', 0, 4.1, 0, [[0, 0], [.86, .01], [.8, .16], [.1, .6], [0, .62]], wood, 8); t.solid(0, 0, .5, .5) });
    // ---- side altars and chapels ----
    const altar = (x, z, yaw, robe, cape, back) => t.at(x, 0, z, yaw, () => {
      t.shade(0, .5, 3, 1.4); t.box('marmol', 0, 0, .4, 2.1, 1, .7, 0xe7dbc6); t.box('madera', 0, 1, .2, 2.5, .3, .4, gold); t.box('madera', 0, 1.3, .1, 2.3, 2.3, .2, 0x8f632b); t.box('liso', 0, 1.45, .21, 1.1, 1.9, .02, back);
      for (const s of [-.85, .85]) t.lathe('metal', s, 1.3, .3, [[.1, 0], [.08, .1], [.08, 1.9], [.14, 2.1]], gold, 8);
      t.box('madera', 0, 3.4, .2, 2.6, .18, .5, gold); t.sheet('madera', (a, b) => [-1.1 + 2.2 * a, 3.58 + .75 * sin(a * PI) * b, .3], 8, 1, 0xb98a3a);
      image(t, 0, 1.4, .42, .9, robe, cape); t.solid(0, .35, 2.4, .8);
      for (const s of [-.8, .8]) t.lathe('liso', s, 1, .55, [[.09, 0], [.12, .16], [.08, .18]], 0xe9e4d6, 8), t.lathe('liso', s, 1.2, .55, [[0, 0], [.2, .1], [.16, .24], [0, .3]], 0xe8d9df, 7)
    });
    altar(-C, -BAY * 1.5, PI / 2, 0x6a4a86, 0x2c2340, 0x274a78); altar(C, -BAY * 1.5, -PI / 2, 0x7a5a34, 0xd9c9a0, 0x5c1f1c); altar(-C, -BAY * 3.5, PI / 2, 0x8a2f2a, 0xf0e3c4, 0x2f5a4a); altar(C, -BAY * 3.5, -PI / 2, 0x2f5fa8, 0xf4ead2, 0x6e2a24);
    altar(-(A + B) / 2, X1, 0, 0xf4ead2, 0x2f5fa8, 0x7a2a2a); altar((A + B) / 2, X1, 0, 0x3f5a3a, 0x8b6b3a, 0x274a78);
    // Confessionals.
    for (const s of [-1, 1]) t.at(s * C, 0, -BAY * 2.5, -s * PI / 2, () => {
      t.shade(0, .6, 3, 1.8); t.solid(0, .55, 2.5, 1.1);
      t.box('madera', 0, 0, .55, 1, 2.35, 1.1, wood); t.box('tela', 0, .75, 1.11, .74, 1.35, .02, 0x5f2030); t.box('madera', 0, .1, 1.12, .74, .6, .04, 0x7d4c2a);
      for (const k of [-.85, .85]) { t.box('madera', k, 0, .3, .7, 2, .6, wood); t.box('madera', k, .1, .8, .6, .14, .4, 0x7d4c2a) }
      t.box('madera', 0, 2.35, .55, 1.25, .14, 1.25, 0x7d4c2a); t.sheet('madera', (a, b) => [-.55 + 1.1 * a, 2.49 + .35 * sin(a * PI) * b, 1.1], 8, 1, wood)
    });
    // Baptismal font in the first bay of the outer nave.
    t.at(-(B + C) / 2, 0, -BAY * .55, 0, () => { t.shade(0, 0, 1.9, 1.9); t.lathe('marmol', 0, 0, 0, [[.45, 0], [.42, .12], [.17, .22], [.15, .7], [.5, .92], [.56, 1.05], [.5, 1.07], [.4, .95], [0, .93]], 0xefe5d2, 16); t.lathe('liso', 0, .98, 0, [[.46, 0], [0, .01]], 0x86aebc, 16); t.solid(0, 0, .9, .9, 0, 1) });
    for (const s of [-1, 1]) t.at(s * 1.95, 0, -.35, PI, () => { t.lathe('marmol', 0, 0, .1, [[.14, 0], [.1, .1], [.08, .85], [.24, 1], [.26, 1.06], [.16, 1.0]], 0xefe5d2, 12); t.solid(0, 0, .4, .4, 0, 1) });
    // Choir over the door with its organ.
    t.box('madera', 0, 4.75, -2.1, A * 2 - .8, .3, 4.2, 0x8a5c34, { skip: '' });
    for (let i = 0; i < 7; i++) t.box('madera', -3 + i, 4.6, -2.1, .16, .16, 4.2, 0x5f3a20);
    t.rail([[-3.35, 5.05, -4.1], [3.35, 5.05, -4.1]], { block: false, col: wood, hand: wood, gap: .2 });
    t.box('madera', 0, 5.05, -1, 3.8, 1.3, 1, wood); t.box('madera', 0, 6.35, -.8, 4.2, .14, 1.1, gold);
    for (let i = 0; i < 17; i++) { const x = (i - 8) * .22, h = 1.6 + .9 * abs(cos(i * PI / 8)); t.lathe('metal', x, 6.5, -1.1, [[.03, 0], [.085, .2], [.085, h], [0, h]], 0xc9ccc8, 8) }
    // Paintings of the stations between the windows.
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = -((i >> 1) + 1) * BAY + (i > 5 ? 1.2 : 0); t.at(s * C, 0, z, -s * PI / 2, () => { t.box('madera', 0, 1.7, .03, .72, .92, .05, gold); t.sign(0, 2.16, .06, .58, .78, (g, w, h) => { g.fillStyle = ['#5a4632', '#4a5560', '#63483a', '#4f5a46'][i % 4]; g.fillRect(0, 0, w, h); g.fillStyle = '#d9b98a'; g.fillRect(0, h * .72, w, h * .28); g.fillStyle = '#2f2118'; g.save(); g.translate(w * .55, h * .4); g.rotate(.2 + i * .13); g.fillRect(-w * .05, -h * .32, w * .1, h * .7); g.fillRect(-w * .3, -h * .16, w * .6, h * .08); g.restore(); g.fillStyle = ['#a33', '#e8dcc0', '#456', '#b8863a'][i % 4]; g.beginPath(); g.ellipse(w * .4, h * .72, w * .13, h * .2, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * .4, h * .48, w * .07, 0, 7); g.fill() }, { px: 64, lit: false }) }) }
    // ---- pews ----
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) t.at(s * 1.85, 0, -5.9 - i * 1.2, PI, () => t.bench(0, 0, 2.35, { pew: true, wood: 0x80512d }));
    for (const z of [-BAY, -BAY * 2, -BAY * 3]) t.chandelier(0, 6.6, z, SPRING + 3.6, .85, 10);
    t.chandelier(0, 7.6, cz, drum + 5.6, 1.25, 14);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.globe(s * (A + B) / 2, 4.9, -(i + .5) * BAY, 8.3, .15);
    t.lamp(0, 6, -9, 0xffd9a0, 26, 22); t.lamp(0, 5.5, -29.4, 0xffcf8a, 34, 16);
    // ---- votive candles ----
    t.at(5.55, 0, -21.1, 0, () => {
      t.shade(0, 0, 1.9, 1); t.box('metal', 0, 0, 0, 1.5, .06, .6, 0x3b342b); for (const s of [-.7, .7]) t.box('metal', s, 0, 0, .05, .9, .05, 0x3b342b);
      for (let r = 0; r < 3; r++) { t.box('metal', 0, .8 + r * .12, .2 - r * .2, 1.5, .03, .18, 0x4a4238); for (let i = 0; i < 9; i++) t.lathe('liso', -.64 + i * .16, .83 + r * .12, .2 - r * .2, [[.035, 0], [.035, .09], [0, .09]], i % 3 ? 0xb03028 : 0xf3e9d2, 7) }
      t.box('metal', .95, .55, 0, .22, .4, .22, 0x2f3a42); t.sign(.95, .8, .112, .18, .1, 'LIMOSNA', { px: 90 }); t.box('metal', .95, 0, 0, .05, .55, .05, 0x2f3a42);
      t.solid(0, 0, 1.6, .7, 0, 1.2);
      const flames = new T.InstancedMesh(new T.OctahedronGeometry(.022).scale(1, 2, 1), new T.MeshBasicMaterial({ color: 0xffc860 }), 27), m = new T.Matrix4(); flames.count = 0; flames.frustumCulled = false; kit.scene.add(flames);
      const light = i => { const r = i % 3, k = i * 7 % 9, p = t.point(-.64 + k * .16, .965 + r * .12, .2 - r * .2); flames.setMatrixAt(flames.count++, m.makeTranslation(p.x, p.y, p.z)); flames.instanceMatrix.needsUpdate = true };
      const free = Array.from({ length: 27 }, (_, i) => i); for (let i = 0; i < 9; i++) light(free.splice(i * 2, 1)[0]);
      const p = t.point(0, 0, 1);
      kit.spot(p.x, p.z, 1.3, () => free.length ? 'Encender una vela' : '', () => { light(free.shift()); notice('Una llama más ante la Virgen') })
    });
    t.at(-5.5, 0, -.02, PI, () => { t.box('madera', 0, 1.05, .03, 1.5, 1.05, .05, wood); t.sign(0, 1.58, .06, 1.36, .92, (g, w, h) => { g.fillStyle = '#c9a878'; g.fillRect(0, 0, w, h); const N = [['HORARIO DE MISAS', 'Laborables 20:00', 'Domingos 11:00', '12:30 y 20:00'], ['COLECTA', 'Ropa de abrigo', 'y alimentos'], ['CORO', 'Ensayo los', 'jueves 19:00']]; N.forEach((l, i) => { const x = [.04, .52, .52][i] * w, y = [.08, .08, .54][i] * h; g.fillStyle = ['#fff', '#fdf3c7', '#dcebf5'][i]; g.fillRect(x, y, w * .44, h * [.84, .4, .38][i]); g.fillStyle = '#31261b'; l.forEach((q, k) => { g.font = `${k ? 500 : 800} ${h * .068}px Verdana`; g.fillText(q, x + 6, y + h * (.11 + k * .11)) }) }) }, { px: 300 }) });
    kit.spot(-5.5, -1.1, 1.2, 'Leer el tablón', () => notice('Misas: laborables 20:00 · Domingos 11:00, 12:30 y 20:00'));
    // ---- people ----
    t.person('elder', -1.4, -9.48, 0, { sit: .45 }); t.person('office', 2.2, -7.08, 0, { sit: .45 }); t.person('flatcap', 1.3, -13.08, 0, { sit: .45 });
    t.person('jacket', 6.6, -19.6, -.4); t.person('traveller', -5.5, -4, 0, { walk: [[-5.5, -18, 5], [-5.5, -4, 3]], speed: .7 });
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});

// A robed image: skirt, bust, head, and for the Virgin a crown and the palm.
function image(t, x, y, z, h, robe, cape, virgin) {
  t.lathe('liso', x, y - .12, z, [[.34 * h, 0], [.34 * h, .12]], 0xd9b25a, 12);
  t.lathe('liso', x, y, z, [[.33 * h, 0], [.27 * h, .3 * h], [.17 * h, .62 * h], [.19 * h, .78 * h], [.07 * h, .86 * h]], robe, 12);
  t.sheet('liso', (a, b) => { const q = (-.15 + 1.3 * a) * Math.PI, r = (.36 - .17 * b) * h; return [x - r * Math.cos(q), y + .9 * h * b, z - r * Math.sin(q) * .9] }, 10, 3, cape, { flip: true });
  t.lathe('liso', x, y + .86 * h, z, [[0, 0], [.075 * h, .05 * h], [.08 * h, .12 * h], [.05 * h, .19 * h], [0, .2 * h]], 0xe2b895, 10);
  if (virgin) {
    t.lathe('metal', x, y + 1.05 * h, z, [[.075 * h, 0], [.1 * h, .12 * h], [.05 * h, .15 * h], [0, .2 * h]], 0xe8c15a, 10);
    for (let k = 0; k < 12; k++) { const a = k * PI / 6; t.rod('luz', [x + .2 * h * cos(a), y + .98 * h + .2 * h * sin(a), z - .1], [x + .29 * h * cos(a), y + .98 * h + .29 * h * sin(a), z - .1], .01, 0xffdf8c, 4) }
    t.rod('liso', [x + .2 * h, y + .35 * h, z + .2 * h], [x + .3 * h, y + 1 * h, z + .12 * h], .018, 0x4f8a45, 4);
    for (let k = 0; k < 6; k++) t.rod('liso', [x + (.24 + k * .012) * h, y + (.6 + k * .07) * h, z + .16 * h], [x + (.36 + k * .01) * h, y + (.72 + k * .07) * h, z + .14 * h], .012, 0x5f9a4c, 3)
  }
}
export { image };
