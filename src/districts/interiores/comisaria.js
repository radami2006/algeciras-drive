import { addRoom } from '../../play/rooms.js';
import { hub } from '../../core/hub.js';
import { workshop, notice } from './piezas.js';

// Police station of El Acebuchal: enquiry desk, squad room and cells, on one
// floor with the ceiling height of the two storeys of publicos.js (4.2 m each).
// Approximate: everything inside. No crests, no real names, no real notices.
const { PI, abs } = Math;
const W = 8, H = 3.3, A = -7, B = -17, C = -26;

addRoom({
  id: 'comisaria', name: 'la comisaría',
  door: { x: -1325, z: -3043.4 }, start: { x: 0, z: -1.6, yaw: 0 }, exit: { x: 0, z: -1, r: 1.25 },
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: -2.46, ambient: 1.95, night: .72, ground: 0xb4b5b0, warm: 0xf2f6ff });
    const wall = 0xe6e8e2, blue = 0x24406e, grey = 0x8b9296;
    t.sunlit(-W, W, B, 0);
    t.slab('terrazo', -W, W, C, 0, 0, 0xc9cac2); t.slab('techo', -W, W, C, 0, H, 0xf0f1ec, true);
    // ---- shell and partitions ----
    t.walls('yeso', -W, W, C, 0, H, wall, { gaps: [['s', W - 1.2, W + 1.2, 2.5]], plinth: 0x4a5358 });
    const part = (z, gaps) => { for (const [zz, yaw] of [[z + .06, 0], [z - .06, PI]]) t.at(0, 0, zz, yaw, () => { let s = -W; for (const [a, b] of (yaw ? gaps.map(([a, b]) => [-b, -a]).reverse() : gaps)) { t.panel('yeso', s, a, 0, H, 0, wall); t.box('liso', (s + a) / 2, 0, .012, a - s, 1.1, .02, 0xb9c5d2); t.box('liso', (s + a) / 2, 1.1, .016, a - s, .05, .03, blue); t.panel('yeso', a, b, 2.3, H, 0, wall, { low: 1 }); s = b } t.panel('yeso', s, W, 0, H, 0, wall); t.box('liso', (s + W) / 2, 0, .012, W - s, 1.1, .02, 0xb9c5d2); t.box('liso', (s + W) / 2, 1.1, .016, W - s, .05, .03, blue) }); let s = -W; for (const [a, b] of [...gaps, [W, W]]) { t.solid((s + a) / 2, z, a - s, .16); if (b > a) for (const x of [a, b]) t.box('metal', x, 0, z, .1, 2.35, .24, 0x59646a); s = b } };
    part(A, [[4.6, 6.2]]); part(B, [[-1, .4]]);
    for (const s of [-1, 1]) t.at(s * W, 0, A / 2, -s * PI / 2, () => { t.box('liso', 0, 0, .012, 7, 1.1, .02, 0xb9c5d2); t.box('liso', 0, 1.1, .016, 7, .05, .03, blue) });
    t.at(0, 0, 0, PI, () => { t.door(2.3, 2.4, { glass: true, frame: 0x59646a }); t.solid(0, -.1, 2.6, .3); for (const s of [-1, 1]) { t.window(s * 4.6, 1.5, 2.3, 1.2, { frame: grey, bars: [1, 0] }); for (let i = 0; i < 9; i++) t.box('metal', s * 4.6 - 1.05 + i * .26, 1.45, .05, .025, 1.3, .025, 0x59646a) } t.sign(0, 2.72, .03, 1.4, .24, 'SALIDA', { back: '#0f7a43', ink: '#fff', px: 140 }) });
    for (const z of [-9.6, -12, -14.4]) t.at(-W, 0, z, PI / 2, () => { t.window(0, 1.45, 1.6, 1.3, { frame: grey, bars: [1, 0] }); for (let i = 0; i < 7; i++) t.quad('liso', [-.8, 2.7 - i * .09, .07], [.8, 2.7 - i * .09, .07], [.8, 2.76 - i * .09, .1], [-.8, 2.76 - i * .09, .1], 0xdfe2dc) });
    // ---- enquiries ----
    t.at(-1.6, 0, -4.7, 0, () => {
      t.counter(0, 0, 6.6, { front: blue, m: 'liso', top: 0xd9dcd8, d: .7 }); t.box('liso', 0, 2.2, 0, 7, .5, .3, blue, { skip: '' }); t.sign(0, 2.45, .16, 5, .38, 'ATENCIÓN AL CIUDADANO', { back: '#24406e', ink: '#ffffff', px: 256 });
      t.quad('cristal', [-3.3, 1.08, .1], [3.3, 1.08, .1], [3.3, 2.2, .1], [-3.3, 2.2, .1], 0xbfd8dc); for (const x of [-3.3, -1.1, 1.1, 3.3]) t.box('metal', x, 1.05, .1, .05, 1.16, .05, 0xc4cacb);
      for (const x of [-2.2, 2.2]) { t.screen(x + .4, 1.06, -.15, PI - .3); t.box('liso', x - .3, 1.06, -.1, .4, .02, .3, 0xf4f3ee); t.box('metal', x, 1.06, .1, .5, .03, .2, 0x59646a); t.chair(x, -1, 0, { col: 0x2b3036 }) }
      t.box('liso', -.6, 1.06, -.15, .22, .07, .2, 0x2b3036); t.sign(0, 1.75, .115, .5, .3, 'INFORMACIÓN', { back: '#ffffff', ink: '#24406e', px: 90 });
    });
    t.at(-1.6 + 3.3, 0, -5.9, 0, () => { t.box('liso', .05, 0, 0, .08, 1.1, 2.2, wall); t.solid(.05, 0, .1, 2.2, 0, 1.1) });
    t.at(-W, 0, -5.1, PI / 2, () => { t.box('metal', -1, 0, .3, .9, 1.9, .5, 0x9aa3a6); for (let i = 0; i < 4; i++) { t.box('metal', -1, .1 + i * .46, .56, .8, .4, .02, 0xb4bcbe); t.box('metal', -1, .28 + i * .46, .58, .2, .03, .03, 0x4a5358) } t.solid(-1, .3, .9, .5) });
    t.seats(6.2, -1.1, 5, { col: blue, yaw: PI, pitch: .6 }); t.at(W, 0, -4, -PI / 2, () => t.seats(0, .5, 3, { col: blue, pitch: .6 })); t.seats(-5.4, -1, 5, { col: blue, yaw: PI, pitch: .6 });
    t.plant(-7.4, -2.4, { h: 1.6, pot: 0x59646a }); t.bin(3.6, -.7, 0x59646a);
    // Wanted board: a gull, a goat and a shopping trolley.
    t.at(2.9, 0, A + .08, 0, () => { t.box('madera', 0, 1.15, .03, 2.6, 1.4, .05, 0x7a5230); t.sign(0, 1.85, .06, 2.46, 1.26, (g, w, h) => {
      g.fillStyle = '#c4a070'; g.fillRect(0, 0, w, h);
      [['SE BUSCA', 'Gaviota', 'Roba bocadillos', '#f4efdf'], ['SE BUSCA', 'La cabra', 'Vista en la A-7', '#f7f2d8'], ['AVISO', 'Carritos', 'sin dueño', '#e3ecf4']].forEach(([a, b, c, k], i) => {
        const x = w * (.03 + i * .325), W = w * .3; g.fillStyle = k; g.fillRect(x, h * .06, W, h * .88); g.fillStyle = '#a3201c'; g.textAlign = 'center'; g.font = `800 ${h * .1}px Verdana`; g.fillText(a, x + W / 2, h * .18, W * .9);
        g.fillStyle = '#d6cfbd'; g.fillRect(x + W * .12, h * .24, W * .76, h * .42); g.fillStyle = ['#ffffff', '#6a5340', '#7d878c'][i];
        if (i === 0) { g.beginPath(); g.ellipse(x + W * .5, h * .48, W * .22, h * .08, 0, 0, 7); g.arc(x + W * .68, h * .39, W * .08, 0, 7); g.fill(); g.fillStyle = '#e0a030'; g.fillRect(x + W * .74, h * .38, W * .1, h * .025) }
        else if (i === 1) { g.fillRect(x + W * .3, h * .42, W * .36, h * .12); g.fillRect(x + W * .6, h * .34, W * .14, h * .12); for (const q of [.32, .4, .56, .62]) g.fillRect(x + W * q, h * .52, W * .03, h * .12); g.fillRect(x + W * .64, h * .28, W * .02, h * .08) }
        else { g.strokeStyle = '#59646a'; g.lineWidth = 3; g.strokeRect(x + W * .3, h * .36, W * .4, h * .16); for (const q of [.36, .62]) { g.beginPath(); g.arc(x + W * q, h * .6, 4, 0, 7); g.fill() } }
        g.fillStyle = '#222'; g.font = `700 ${h * .085}px Verdana`; g.fillText(b, x + W / 2, h * .77, W * .9); g.font = `500 ${h * .065}px Verdana`; g.fillText(c, x + W / 2, h * .88, W * .9)
      }) }, { px: 256 }) });
    kit.spot(2.9, A + 1.2, 1.2, 'Mirar los carteles', () => notice('Se busca gaviota. Reincidente. Roba bocadillos en la plaza Alta'));
    kit.spot(-1.6, -3.7, 1.4, 'Preguntar en el mostrador', () => notice(hub.police.stars ? 'No se mueva' : 'Coja asiento · Hoy el sistema va despacio'));
    // ---- squad room ----
    for (const [i, x] of [-5.4, -1.6, 2.2].entries()) for (const z of [-9.7, -13.4]) t.at(x, 0, z, 0, () => {
      t.table(0, 0, 1.7, .8, { col: 0xc9b08a }); t.box('metal', -.6, 0, .05, .4, .68, .6, 0x8b9296); t.screen(.1, .75, -.12, PI); t.box('liso', .1, .75, -.32 + .55, .42, .02, .14, 0x2b3036); t.box('liso', -.55, .75, .1, .3, .05 + .04 * i, .22, [0xe9dcae, 0xb9d0dc, 0xe3b9a8][i]); t.lathe('liso', .65, .75, .2, [[.035, 0], [.04, .09], [.032, .09], [.03, .02]], 0xf4f1e8, 8);
      t.chair(.1, .85, PI, { col: 0x2b3036 }); t.lathe('metal', .72, .75, -.2, [[.07, 0], [.012, .02], [.012, .32]], 0x2f7a5a, 6); t.lathe('luz', .66, 1.05, -.16, [[.09, 0], [.03, .06], [0, .07]], 0xffeebb, 8)
    });
    t.at(-3.4, 0, B + .08, 0, () => {
      t.box('liso', 0, .95, .03, 4, 1.8, .05, 0xd9dcd8); t.sign(0, 1.85, .06, 3.85, 1.66, (g, w, h) => {
        g.fillStyle = '#e9e4d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#a9d0de'; g.beginPath(); g.moveTo(w * .52, 0); g.quadraticCurveTo(w * .34, h * .3, w * .45, h * .52); g.quadraticCurveTo(w * .52, h * .75, w * .4, h); g.lineTo(w * .8, h); g.lineTo(w * .82, h * .45); g.quadraticCurveTo(w * .8, h * .1, w * .7, 0); g.fill();
        g.strokeStyle = '#d98a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * .2, h); g.quadraticCurveTo(w * .3, h * .5, w * .36, h * .2); g.lineTo(w * .5, 0); g.stroke(); g.strokeStyle = '#b9b3a0'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(w * .05, h * i / 14); g.lineTo(w * .4, h * (i + 2) / 15); g.stroke(); g.beginPath(); g.moveTo(w * (.04 + i * .025), 0); g.lineTo(w * (.02 + i * .027), h); g.stroke() }
        g.strokeStyle = '#b3261c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * .3, h * .3); g.lineTo(w * .37, h * .62); g.lineTo(w * .22, h * .74); g.lineTo(w * .86, h * .3); g.stroke(); g.fillStyle = '#b3261c'; for (const [x, y] of [[.3, .3], [.37, .62], [.22, .74], [.86, .3]]) { g.beginPath(); g.arc(w * x, h * y, 5, 0, 7); g.fill() } g.fillStyle = '#fff6b0'; for (const [x, y] of [[.05, .08], [.88, .55], [.6, .8]]) g.fillRect(w * x, h * y, w * .09, h * .14); g.fillStyle = '#24406e'; g.font = `800 ${h * .08}px Verdana`; g.fillText('LA BAHÍA', w * .53, h * .4) }, { px: 256 }) });
    kit.spot(-3.4, B + 1.3, 1.3, 'Mirar el plano', () => notice('Cuatro chinchetas y un hilo rojo: el puerto sale en todos los casos'));
    t.at(W, 0, -12, -PI / 2, () => { for (let i = 0; i < 6; i++) { t.box('metal', -3.4 + i * .8, 0, .27, .76, 1.95, .5, i % 2 ? 0x7f8d96 : 0x8b99a2); for (let k = 0; k < 3; k++) t.box('liso', -3.4 + i * .8, 1.55 + k * .08, .525, .4, .025, .01, 0x3a4448); t.sign(-3.4 + i * .8, 1.35, .53, .16, .1, String(i + 11), { px: 40 }) } t.solid(-1.4, .27, 4.8, .5); t.box('liso', 2.4, 0, .35, .9, .9, .6, 0xd9dcd8); t.box('liso', 2.4, .9, .35, .8, .28, .55, 0x3a4448); t.box('luz', 2.55, 1.19, .5, .2, .01, .1, 0x7fe09a); t.solid(2.4, .35, .9, .6, 0, 1) });
    t.at(5.4, 0, B + .08, 0, () => { t.box('madera', 0, 0, .3, 2.2, .9, .5, 0xa9794c); t.box('metal', -.6, .9, .3, .32, .42, .3, 0x2b3036); t.box('luz', -.6, 1.16, .455, .1, .03, .005, 0xff6a4a); t.lathe('cristal', -.6, .95, .4, [[.08, 0], [.09, .12], [.06, .16]], 0x5a3a20, 8); for (let i = 0; i < 4; i++) t.lathe('liso', .1 + i * .16, .9, .32, [[.04, 0], [.045, .1], [.038, .1], [.035, .02]], [0xf4f1e8, 0x24406e, 0xb3261c, 0xf4f1e8][i], 8); t.solid(0, .3, 2.2, .5, 0, 1); t.clock(0, 2.5, .02, .26) });
    kit.spot(5.2, B + 1.3, 1.2, 'Servirse un café', () => notice('Café de máquina: ahora entiendes las caras largas'));
    t.plant(7.4, A - .6, { h: 1.5, pot: 0x59646a }); t.at(0, 0, 0, 0, () => t.extinguisher(7.2, B + .08));
    t.sign(-.3, 2.62, B + .1, 1.2, .24, 'CALABOZOS', { back: '#24406e', ink: '#fff', px: 140 }); t.sign(5.4, 2.62, A + .1, 1.4, .24, 'SOLO PERSONAL', { back: '#a3201c', ink: '#fff', px: 150 });
    // ---- cells ----
    const bars = (x0, x1, z, y1 = H) => { const n = Math.round(abs(x1 - x0) / .13); for (let i = 0; i <= n; i++) t.rod('metal', [x0 + (x1 - x0) * i / n, 0, z], [x0 + (x1 - x0) * i / n, y1, z], .013, 0x4a5358, 5); for (const y of [.1, 1.1, 2.15]) t.box('metal', (x0 + x1) / 2, y, z, abs(x1 - x0), .06, .025, 0x4a5358) };
    const cell = B - 3.2;
    for (let i = 0; i < 4; i++) {
      const x0 = -W + i * 4, open = i === 2;
      if (i) { t.box('azulejo', x0, 0, (cell + C) / 2, .16, H, cell - C, 0xdfe3da); t.solid(x0, (cell + C) / 2, .16, cell - C) }
      bars(x0 + .08, x0 + 1.5, cell); bars(x0 + 2.5, x0 + 3.92, cell); t.solid(x0 + .75, cell, 1.5, .08); t.solid(x0 + 3.2, cell, 1.5, .08); t.box('metal', x0 + 2, 2.2, cell, 1.1, .08, .06, 0x4a5358); for (let k = 0; k < 9; k++) t.rod('metal', [x0 + 1.5 + k * .125, 2.2, cell], [x0 + 1.5 + k * .125, H, cell], .013, 0x4a5358, 5);
      t.at(x0 + 1.5, 0, cell, open ? -1.9 : 0, () => { for (let k = 0; k <= 8; k++) t.rod('metal', [k * .123, .05, 0], [k * .123, 2.15, 0], .013, 0x3a4246, 5); for (const y of [.06, 1.05, 2.1]) t.box('metal', .5, y, 0, 1, .06, .03, 0x3a4246); t.box('metal', .9, .95, .02, .14, .24, .06, 0x9aa3a6) });
      if (!open) t.solid(x0 + 2, cell, 1.1, .08);
      t.at(x0 + 2, 0, C, 0, () => {
        t.box('azulejo', 0, 0, .02, 3.84, 2.1, .03, 0xe6eae2); t.box('hormigon', -.7, 0, .55, 2.2, .45, .95, 0xb9bab2); t.box('tela', -.7, .45, .55, 2.05, .09, .8, 0x4b6a8a); t.box('tela', -1.45, .54, .55, .4, .08, .6, 0xe3e1d6); t.solid(-.7, .55, 2.2, .95, 0, .6);
        t.lathe('metal', 1.35, 0, .5, [[.16, 0], [.14, .2], [.22, .4], [.22, .44], [.15, .43], [.1, .25]], 0xc4cacb, 12); t.solid(1.35, .5, .45, .45, 0, .5); t.window(0, 2.45, 1, .5, { frame: grey, bars: [6, 0], sun: false });
        for (let k = 0; k < 9 + i * 3; k++) t.box('liso', .55 + (k % 5) * .06 + (k / 5 | 0) * .4, 1.5, .04, k % 5 === 4 ? .02 : .012, .14, .004, 0x55584f)
      })
    }
    t.at(W, 0, B - 1.6, -PI / 2, () => { t.table(0, .75, 1.3, .7, { col: 0x8b9296, m: 'liso' }); t.screen(0, .75, .8, PI); t.chair(0, .3, 0, { col: 0x2b3036 }); for (let i = 0; i < 6; i++) t.rod('metal', [-.5 + i * .09, 1.7, .05], [-.5 + i * .09, 1.55, .05], .012, i % 2 ? 0xd9b45a : 0xc4cacb, 4); t.box('madera', -.28, 1.7, .03, .7, .08, .04, 0x7a5230) });
    kit.spot(2, C + 2.4, 1.2, 'Tumbarse un momento', () => notice('El colchón cruje más que la conciencia'));
    for (const [x, z] of [[-4, -2.4], [3, -2.4], [6, -4.9], [-4, -9], [2.4, -9], [-4, -14], [2.4, -14], [-4, B - 1.6], [4, B - 1.6], [-6, -23], [-2, -23], [2, -23], [6, -23]]) t.light4(x, H, z, 1.15, .28, 0xf4f7ff);
    t.lamp(0, 1.9, -4, 0xf2f6ff, 8, 11); t.lamp(-1.5, 1.9, -12, 0xf2f6ff, 10, 13); t.lamp(0, 1.9, B - 2, 0xf2f6ff, 8, 11);
    // ---- people ----
    t.person('policia', -3.8, -5.75, PI); t.person('policia', .5, -5.7, PI); t.person('policia', -1.5, -12.5, 0, { sit: .44 }); t.person('policia', -5.3, -8.85, 0, { sit: .44 }); t.person('policia', 5.9, -9, 0, { walk: [[5.9, -8.6, 3], [5.9, -15.6, 5], [-.4, -15.6, 1], [-.4, -18.6, 5], [-6.8, -18.6, 2], [-.4, -18.6, 0], [-.4, -15.6, 0], [5.9, -15.6, 2]], speed: .9 });
    t.person('elder', 6.8, -.98, 0, { sit: .44 }); t.person('phone', -5.4, -.88, 0, { sit: .44 }); t.person('jogger', -6.8, C + .95, PI, { sit: .53 }); t.person('jacket', 6.9, -23, -.3);
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
