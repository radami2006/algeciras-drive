import { addRoom } from '../../play/rooms.js';
import { workshop, notice, ramp } from './piezas.js';

// Casa consistorial of Algeciras, Alfonso XI 12 (Amadeo Rodríguez, 1892-97):
// entrance hall, stair and, behind the arched window over the door, the hall
// where the council meets. Front of 16.2 m and two storeys as in centrohistorico.js.
//   https://www.andalucia.org/en/algeciras-cultural-tourism-casa-consistorial-de-algeciras
//   https://en.wikipedia.org/wiki/Algeciras_Town_Hall
// Approximate: the stair, the tiles, every room behind the front and the
// furniture; no public plan was found. The arms of the city are left out on purpose.
const { PI, sin, cos, abs } = Math;
const W = 8, UP = 5, Z0 = -7.2, FOOT = -9.2, REST = -13.4, BACK = -15.4, H = 9.6;

addRoom({
  id: 'ayuntamiento', name: 'el Ayuntamiento',
  door: { x: -683.3, z: -222.8 }, start: { x: 0, z: -1.7, yaw: 0 }, exit: { x: 0, z: -1.1, r: 1.25 },
  floor(x, z, y) {
    const a = abs(x), high = y > 3.6;
    if (z > FOOT) return high ? UP : 0;
    if (z < REST && a < 4.8) return y > 1.6 ? UP / 2 : 0;
    if (a < 1.65 && y < 3.4) return ramp(z, FOOT, REST, 0, UP / 2);
    if (a > 1.8 && a < 4.8 && y > 1.6) return ramp(z, REST, FOOT, UP / 2, UP);
    return high ? UP : 0
  },
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: -1.963, ambient: 2.1, night: .5, ground: 0xc7b595 });
    const cream = 0xf3e8cf, stone = 0xd9c094, oak = 0x6a4024, red = 0x8b2430, gold = 0xc09a4a;
    t.sunlit(-W, W, Z0, -.1, UP);
    // ---- entrance hall ----
    t.slab('damero', -3, 3, Z0, 0, 0, 0xf0e4cc); t.slab('marmol', -W, W, BACK, Z0, 0, 0xeadfca);
    t.walls('yeso', -3, 3, Z0, 0, UP - .3, cream, { sides: 'swe', gaps: [['s', 1.5, 4.5, 3.9]] });
    for (const s of [-1, 1]) t.at(s * 3, 0, Z0 / 2, -s * PI / 2, () => {
      t.box('sevilla', 0, 0, .02, 7.2, 1.35, .05, 0xffffff, { foot: .85 }); t.box('liso', 0, 1.35, .03, 7.2, .08, .08, 0x1f4f8c); t.box('sevilla', 0, 1.43, .015, 7.2, .2, .03, 0xffe9b8);
      for (const k of [-1, 1]) t.at(k * 1.8, 0, .02, 0, () => { t.at(0, 0, .02, 0, () => t.door(1.2, 2.5, { col: oak })); t.sign(0, 2.86, .08, 1.1, .2, k * s > 0 ? 'REGISTRO' : s > 0 ? 'PADRÓN' : 'INFORMACIÓN', { back: '#3b2415', ink: '#f0d59a', px: 150 }) });
      t.box('madera', 0, .1, .28, 1.5, .4, .4, oak); t.solid(0, .28, 1.5, .4, 0, .6)
    });
    t.at(0, 0, -.15, PI, () => { t.door(2.8, 3.1, { col: 0x5a3418, frame: 0x7b6240 }); t.sheet('cielo', (a, b) => [-1.4 * cos(a * PI) * b, 3.28 + .6 * sin(a * PI) * b, .04], 12, 1, 0xffffff, { flip: true }); for (let i = 1; i < 8; i++) t.rod('metal', [0, 3.28, .06], [-1.4 * cos(i * PI / 8), 3.28 + .6 * sin(i * PI / 8), .06], .015, 0x2b2622, 4); t.solid(0, -.1, 3, .3) });
    for (let i = 0; i < 6; i++) t.box('madera', 0, UP - .5, -.6 - i * 1.2, 6, .2, .18, 0x7a5230, { skip: '' }); t.slab('yeso', -3, 3, Z0, 0, UP - .3, cream, true);
    t.chandelier(0, 3.5, -3.6, UP - .3, .55, 6);
    // Arch between hall and stair, with the wall that closes the offices.
    t.at(0, 0, Z0, 0, () => { t.arch('yeso', -1.9, 1.9, 2.5, UP - .3, .4, cream, { wall: [-3, 3], ry: 1.55, trim: stone }); for (const s of [-1, 1]) { t.solid(s * 2.45, 0, 1.1, .4, 0, 4); t.box('piedra', s * 1.98, 0, 0, .18, 2.5, .5, stone); t.box('liso', s * 1.98, 2.45, 0, .3, .12, .56, stone) } });
    for (const s of [-1, 1]) t.at(s * 5.5, 0, Z0, PI, () => { t.panel('yeso', -2.5, 2.5, 0, UP - .3, .02, cream); t.box('sevilla', 0, 0, .04, 5, 1.35, .04, 0xffffff); t.box('liso', 0, 1.35, .05, 5, .08, .07, 0x1f4f8c); t.solid(0, -.1, 5, .3, 0, 4); t.at(-.2 * s, 0, .05, 0, () => t.door(1.3, 2.5, { col: oak })); });
    // ---- stair hall ----
    t.walls('yeso', -W, W, BACK, Z0, H, cream, { sides: 'nwe', plinth: stone });
    const rise = UP / 2 / 14, run = (FOOT - REST) / 14;
    t.steps(0, FOOT, 3.3, 14, rise, run, { col: 0xf1e8d6, solid: true });
    for (let i = 0; i < 14; i++) { t.box('tela', 0, (i + 1) * rise, FOOT - (i + .5) * run, 1.7, .012, run, red); t.box('tela', 0, i * rise, FOOT - i * run + .008, 1.7, rise, .012, red); t.rod('metal', [-.9, i * rise + .02, FOOT - i * run + .02], [.9, i * rise + .02, FOOT - i * run + .02], .01, gold, 4) }
    t.box('marmol', 0, 0, (REST + BACK) / 2, 9.6, UP / 2, REST - BACK, 0xefe6d4);
    t.solid(-3.3, REST - .2, 3, .3, 0, 1.9); t.solid(3.3, REST - .2, 3, .3, 0, 1.9);
    for (const s of [-1, 1]) {
      t.solid(s * 4.95, (REST + BACK) / 2, .2, 2.2, 0, 4);
      for (let i = 0; i < 14; i++) t.box('marmol', s * 3.3, 0, REST + (i + .5) * run, 3, UP / 2 + (i + 1) * rise, run, 0xf1e8d6, { foot: .8 });
      for (let i = 0; i < 7; i++) t.solid(s * 3.3, REST + (i + .5) * run * 2, 2.9, run * 2, 0, UP / 2 + (2 * i) * rise - .1);
      t.solid(s * 1.72, (FOOT + REST) / 2, .12, FOOT - REST, 0, 1);
      t.rail([[s * 1.7, 0, FOOT], [s * 1.7, UP / 2, REST]], { col: 0x26282a, hand: oak });
      t.rail([[s * 1.86, UP / 2, REST], [s * 1.86, UP, FOOT]], { col: 0x26282a, hand: oak }); t.rail([[s * 4.8, UP / 2, BACK], [s * 4.8, UP / 2, REST], [s * 4.8, UP, FOOT]], { col: 0x26282a, hand: oak });
      t.rail([[s * W, UP, FOOT], [s * 4.8, UP, FOOT]], { col: 0x26282a, hand: oak });
      t.box('marmol', s * 1.7, 0, FOOT + .12, .34, 1.15, .34, 0xe2d2b2); t.lathe('metal', s * 1.7, 1.15, FOOT + .12, [[.12, 0], [.05, .1], [.05, .7], [.12, .8]], 0x3b2f20, 8); t.lathe('luz', s * 1.7, 1.95, FOOT + .12, [[0, 0], [.16, .12], [.16, .24], [0, .38]], 0xffe3ae, 10);
      t.at(s * W, UP, -11.6, -s * PI / 2, () => { t.window(0, 1, 1.4, 2.4, { frame: stone, bars: [1, 2], sun: false }) });
      // Portraits without a sitter anyone would know, and benches below.
      t.at(s * W, 0, -11.4, -s * PI / 2, () => { t.bench(0, .35, 2, { wood: oak }); t.box('madera', 0, 1.6, .04, 1.1, 1.5, .06, gold); t.sign(0, 2.35, .08, .92, 1.3, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#6a5438'); k.addColorStop(1, '#2c2117'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = s > 0 ? '#1d2430' : '#3a2230'; g.beginPath(); g.ellipse(w / 2, h, w * .42, h * .42, 0, 0, 7); g.fill(); g.fillStyle = '#e9e2d2'; g.beginPath(); g.moveTo(w * .42, h * .6); g.lineTo(w * .58, h * .6); g.lineTo(w / 2, h * .78); g.fill(); g.fillStyle = '#cfa27c'; g.beginPath(); g.ellipse(w / 2, h * .42, w * .14, h * .15, 0, 0, 7); g.fill(); g.fillStyle = s > 0 ? '#8d8a84' : '#3a2418'; g.beginPath(); g.ellipse(w / 2, h * .32, w * .16, h * .09, 0, 0, 7); g.fill() }, { px: 90, lit: false }) });
      t.plant(s * 7.3, -8.1, { h: 1.7, pot: 0x1f4f8c });
    }
    t.at(0, UP / 2, BACK, 0, () => { t.window(0, 1.5, 2.6, 3.6, { frame: stone, bars: [2, 3], pane: 'vidriera', sun: false }); t.box('madera', 0, 0, .3, 1.8, .85, .45, oak); t.solid(0, .3, 1.8, .45, 0, 1); t.lathe('liso', 0, .85, .3, [[.1, 0], [.2, .2], [.1, .38], [.13, .45]], 0x1f4f8c, 12); for (let k = 0; k < 14; k++) { const a = k * 2.4; t.rod('liso', [0, 1.25, .3], [cos(a) * .28, 1.6 + .1 * (k % 3), .3 + sin(a) * .22], .008, 0x4f8a45, 3); t.lathe('liso', cos(a) * .28, 1.58 + .1 * (k % 3), .3 + sin(a) * .22, [[0, 0], [.06, .04], [0, .09]], k % 2 ? 0xf4efe2 : 0xd9443a, 6) } });
    // Glazed ceiling of the stair.
    t.slab('yeso', -W, W, BACK, Z0, H, cream, true); t.slab('cielo', -3.4, 3.4, -13.6, -9, H - .02, 0xffffff, true);
    for (let i = 0; i <= 8; i++) t.box('liso', -3.4 + i * .85, H - .1, -11.3, .06, .08, 4.6, gold, { skip: '' }); for (let i = 0; i <= 5; i++) t.box('liso', 0, H - .1, -13.6 + i * .92, 6.8, .08, .06, gold, { skip: '' });
    // Landing of the first floor.
    t.box('yeso', 0, UP - .32, (Z0 + FOOT) / 2, W * 2, .3, Z0 - FOOT, cream, { skip: '+y' }); t.slab('marmol', -W, W, FOOT, Z0, UP, 0xeadfca);
    t.at(0, UP - .16, FOOT - .02, PI, () => { for (const [a, b] of [[-1.86, 1.86], [-W, -4.8], [4.8, W]]) t.quad('liso', [a, -.16, 0], [b, -.16, 0], [b, .16, 0], [a, .16, 0], stone) });
    t.rail([[-1.86, UP, FOOT], [1.86, UP, FOOT]], { col: 0x26282a, hand: oak });
    t.chandelier(0, 7, -11.3, H, .95, 10);
    // ---- council chamber ----
    t.at(0, UP, 0, 0, () => {
      const h = H - UP;
      t.slab('madera', -W, W, Z0, 0, 0, 0xb27a48); t.slab('yeso', -W, W, Z0, 0, h, 0xf6eedb, true);
      t.walls('tela', -W, W, Z0, 0, h, 0xa94a48, { gaps: [['n', 7, 9, 2.7]] });
      t.at(0, 0, Z0 - .03, PI, () => { t.panel('yeso', -W, -1, 0, h, 0, cream); t.panel('yeso', 1, W, 0, h, 0, cream); t.panel('yeso', -1, 1, 2.7, h, 0, cream, { low: 1 }); t.sign(0, 3, .03, 2.4, .3, 'SALÓN DE PLENOS', { back: '#3b2415', ink: '#f0d59a', px: 220 }) });
      for (const s of [-1, 1]) { t.box('madera', s * 1.06, 0, Z0, .14, 2.8, .3, oak); t.at(s * 1, 0, Z0 + .05, -s * 1.35, () => t.box('madera', -s * .48, 0, 0, .96, 2.65, .06, 0x7d4c2a)) } t.box('madera', 0, 2.7, Z0, 2.3, .14, .3, oak);
      for (const [x, z, y, l] of [[0, 0, PI, 16], [-W, Z0 / 2, PI / 2, 7.2], [W, Z0 / 2, -PI / 2, 7.2]]) t.at(x, 0, z, y, () => { t.box('madera', 0, 0, .03, l, 1, .06, oak); t.box('madera', 0, 1, .04, l, .07, .1, 0x7d4c2a); for (let i = 0; i < l / 1.2 - 1; i++) t.box('madera', -l / 2 + .8 + i * 1.2, .16, .065, .9, .66, .02, 0x7d4c2a) });
      for (const s of [-1, 1]) { t.box('madera', s * 4.6, 0, Z0 + .04, 6.7, 1, .06, oak); t.box('madera', s * 4.6, 1, Z0 + .05, 6.7, .07, .1, 0x7d4c2a) }
      t.box('liso', 0, h - .22, -.12, 16, .2, .22, gold); t.box('liso', 0, h - .22, Z0 + .12, 16, .2, .22, gold); for (const s of [-1, 1]) t.box('liso', s * (W - .12), h - .22, Z0 / 2, .22, .2, 7.2, gold);
      // The arched window over the door and one on each side, as in the front.
      t.at(0, 0, 0, PI, () => {
        t.window(0, .5, 3, 2.2, { frame: 0xf1e8d4, bars: [2, 1] }); t.sheet('cielo', (a, b) => [-1.5 * cos(a * PI) * b, 2.7 + 1.15 * sin(a * PI) * b, .012], 14, 1, 0xffffff, { flip: true });
        for (let i = 0; i < 14; i++) t.rod('liso', [-1.5 * cos(i * PI / 14), 2.7 + 1.15 * sin(i * PI / 14), .05], [-1.5 * cos((i + 1) * PI / 14), 2.7 + 1.15 * sin((i + 1) * PI / 14), .05], .05, 0xf1e8d4, 5); for (let i = 1; i < 6; i++) t.rod('liso', [0, 2.7, .04], [-1.5 * cos(i * PI / 6), 2.7 + 1.15 * sin(i * PI / 6), .04], .022, 0xf1e8d4, 4);
        for (const s of [-1, 1]) { t.window(s * 5.5, 1.25, 1.7, 2.2, { frame: 0xf1e8d4, bars: [1, 2] }); for (const [c, w] of [[5.5 * s, 1.2], [0, 1.95]]) for (const k of [-1, 1]) t.sheet('tela', (a, b) => [c + k * (w + (a - .5) * .55), .1 + 3.4 * b, .16 + .05 * sin(a * 22)], 12, 1, red); t.rod('metal', [5.5 * s - 1.6, 3.55, .18], [5.5 * s + 1.6, 3.55, .18], .03, gold, 6) }
      });
      // Presidency on its dais, against the east wall; benches facing each other.
      t.at(W, 0, Z0 / 2, -PI / 2, () => {
        t.box('madera', 0, 0, .95, 5, .01, 1.7, 0x9a6538); t.box('madera', 0, 0, 1.6, 4.4, .98, .55, oak); t.box('madera', 0, .98, 1.6, 4.6, .06, .7, 0x7d4c2a); for (const x of [-1.4, 0, 1.4]) { t.box('madera', x, .2, 1.89, 1.1, .6, .03, 0x8d5a33); t.box('liso', x, 1.04, 1.55, .26, .02, .32, 0xf4f1e6); t.rod('metal', [x + .3, 1.04, 1.6], [x + .3, 1.38, 1.75], .008, 0x222222, 4); t.lathe('liso', x + .3, 1.37, 1.75, [[.02, 0], [.02, .06], [0, .07]], 0x222222, 6); t.chair(x, .85, 0, { col: red, wood: oak }) }
        t.solid(0, 1.6, 4.6, .7, 0, 1.05); t.box('tela', 0, 1.1, .05, 3, 2.7, .04, red); t.box('liso', 0, 3.75, .1, 3.2, .1, .16, gold);
        // Flags of Andalusia, Spain and Europe.
        [[[0x1f7a45, 1], [0xf4f2ea, 1], [0x1f7a45, 1]], [[0xb8262a, 1], [0xf0c032, 2], [0xb8262a, 1]], [[0x23408f, 3]]].forEach((bands, i) => { const x = -2.3 + i * .32; t.rod('metal', [x, 0, .35], [x, 2.5, .35], .015, gold, 5); t.lathe('metal', x, 2.5, .35, [[.03, 0], [0, .12]], gold, 6); let y = 2.4; for (const [c, k] of bands) { const l = 1.25 * k / bands.reduce((q, b) => q + b[1], 0); for (const f of [false, true]) t.sheet('tela', (a, b) => [x + .02 + .28 * a, y - l + l * b - .22 * a, .38 + .05 * sin(a * 9)], 6, 1, c, { flip: f }); y -= l } })
      });
      for (const s of [-1, 1]) for (const r of [0, 1]) t.at(-.6, 0, Z0 / 2 + s * (1.35 + r * 1.15), s > 0 ? PI : 0, () => { t.shade(0, 0, 8, 1); t.box('madera', 0, 0, .1, 7.2, .74, .06, oak); t.box('madera', 0, .74, -.08, 7.4, .05, .5, 0x7d4c2a); t.solid(0, -.05, 7.4, .5, 0, .8); for (let i = 0; i < 6; i++) { const x = -3 + i * 1.2; t.box('madera', x, .14, .135, .95, .46, .02, 0x8d5a33); t.chair(x, -.62, 0, { col: red, wood: oak }); t.box('liso', x + .1, .79, -.05, .22, .008, .3, 0xf4f1e6); t.rod('metal', [x - .3, .79, 0], [x - .3, 1.08, -.12], .007, 0x222222, 3); t.lathe('liso', x - .3, 1.07, -.12, [[.016, 0], [0, .05]], 0x222222, 5) } });
      for (const r of [0, 1]) for (const z of [-2.2, -5]) t.at(-5.6 - r * .95, 0, z, PI / 2, () => { for (const x of [-.6, 0, .6]) t.chair(x, 0, 0, { col: 0x7a2a30, wood: oak }); t.solid(0, 0, 1.7, .5, 0, .9) });
      t.at(-W, 0, Z0 / 2, PI / 2, () => { t.box('madera', 0, 1.35, .06, 3.6, 2, .07, gold); t.sign(0, 2.35, .1, 3.36, 1.78, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#e8c89a'); k.addColorStop(.5, '#d9dcd0'); k.addColorStop(.52, '#5a8a94'); k.addColorStop(1, '#2f5a68'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#7f8a8c'; g.beginPath(); g.moveTo(w * .55, h * .53); g.lineTo(w * .66, h * .22); g.lineTo(w * .74, h * .26); g.lineTo(w * .92, h * .53); g.fill(); g.fillStyle = '#f0e6d0'; for (let i = 0; i < 7; i++) g.fillRect(w * (.03 + i * .06), h * (.44 - .04 * (i % 3)), w * .05, h * .16); g.fillStyle = '#4a2f1c'; for (const [x, y, s] of [[.3, .75, 1], [.6, .68, .7], [.75, .82, 1.1]]) { g.beginPath(); g.moveTo(w * (x - .07 * s), h * y); g.lineTo(w * (x + .07 * s), h * y); g.lineTo(w * (x + .05 * s), h * (y + .05)); g.lineTo(w * (x - .05 * s), h * (y + .05)); g.fill(); g.fillStyle = '#f7f0de'; g.beginPath(); g.moveTo(w * x, h * (y - .01)); g.lineTo(w * x, h * (y - .24 * s)); g.lineTo(w * (x + .07 * s), h * (y - .04)); g.fill(); g.fillStyle = '#4a2f1c' } }, { px: 256, lit: false }) });
      t.chandelier(-1, 3, Z0 / 2, h, .9, 10); t.chandelier(4, 3, Z0 / 2, h, .7, 8); t.chandelier(-5.6, 3, Z0 / 2, h, .7, 8);
      kit.spot(4.6, Z0 / 2 + 2.6, 1.7, 'Leer el orden del día', () => notice('Pleno del jueves: arreglo de farolas, feria de junio y ruegos y preguntas'));
      kit.spot(4.6, Z0 / 2 - 2.6, 1.7, 'Leer el orden del día', () => notice('Pleno del jueves: arreglo de farolas, feria de junio y ruegos y preguntas'))
    });
    t.lamp(0, 3.4, -5, 0xffdcA8, 9, 10); t.lamp(0, 7.6, -11, 0xffdca8, 22, 14); t.lamp(0, 8.4, -3.6, 0xffdca8, 20, 13);
    // Reception table and notice board in the hall.
    t.at(W, 0, -8.6, -PI / 2, () => { t.box('madera', 0, 1.1, .04, 1.8, 1.15, .06, oak); t.sign(0, 1.675, .08, 1.64, 1, (g, w, h) => { g.fillStyle = '#40604f'; g.fillRect(0, 0, w, h); [['EDICTOS', '#fff'], ['BANDO: agua de riego', '#fdf3c7'], ['Oposiciones', '#fff'], ['Fiestas y verbenas', '#f6d2c4'], ['Vado permanente', '#e3eef5'], ['Empadrónate', '#fff']].forEach(([q, c], i) => { const x = w * (.03 + (i % 3) * .325), y = h * (.05 + (i / 3 | 0) * .48); g.fillStyle = c; g.fillRect(x, y, w * .3, h * .42); g.fillStyle = '#222'; g.font = `800 ${h * .055}px Verdana`; g.fillText(q, x + 4, y + h * .08, w * .28); g.fillStyle = '#999'; for (let k = 0; k < 6; k++) g.fillRect(x + 4, y + h * (.14 + k * .04), w * (.24 - .05 * (k % 3)), 2) }) }, { px: 256 }) });
    kit.spot(6.9, -8.6, 1.1, 'Leer los edictos', () => notice('Bando: se ruega a los vecinos no regar las macetas sobre los viandantes'));
    t.at(W, 0, -14, -PI / 2, () => t.clock(0, 3.2, .03, .34, { rim: 0x3b2415 }));
    // ---- people ----
    t.person('agente', 2.4, -1.2, -PI / 2, { top: 0x24314f, bottom: 0x182036 }); t.person('office', -5.5, -12, PI / 2); t.person('phone', -6.9, -11.4, PI / 2, { sit: .44 });
    t.person('jacket', 5.8, -8.2, 0, { y: UP, walk: [[6.6, -8.2, 4], [-6.6, -8.2, 6]], speed: .8 }); t.person('office', 7.1, Z0 / 2, -PI / 2, { y: UP, sit: .44 });
    t.person('flatcap', -1.2, Z0 / 2 + 1.98, 0, { y: UP, sit: .44 }); t.person('traveller', 1.2, Z0 / 2 - 1.98, PI, { y: UP, sit: .44 });
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
