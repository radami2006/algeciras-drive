import { addRoom } from '../../play/rooms.js';
import { hub } from '../../core/hub.js';
import { workshop, notice } from './piezas.js';
import { portal } from './portales.js';

// Hospital Punta de Europa: admissions, waiting room, a corridor of surgeries
// and a ward, in the low block (6.7 m) behind the canopy of the forecourt.
// Approximate: everything inside, and the glazed porch, which the front lacked.
const { PI, sin, floor } = Math;
const W = 9, H = 3.2, A = -12, E = -34, K = 1.5;
portal(-402.4, 2141.2, .24, .97, { tone: 0x1f66b0 });
const turn = h => 'A' + String(floor(h * 12) % 90 + 10);

addRoom({
  id: 'hospital', name: 'el Hospital Punta de Europa',
  door: { x: -402.05, z: 2142.6 }, start: { x: 0, z: -1.6, yaw: 0 }, exit: { x: 0, z: -1, r: 1.25 },
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: -.243, ambient: 2.05, night: .74, ground: 0xc4c8c4, warm: 0xf6f8ff });
    const wall = 0xf0f2ec, green = 0x3f8f6b, sky = 0x5fa3c7, wood = 0xc79f6d;
    t.sunlit(-W, W, E, 0);
    t.slab('liso', -W, W, E, 0, 0, 0xd9dfda); t.slab('techo', -W, W, E, 0, H, 0xf6f7f3, true);
    // Lines on the floor that lead to each service.
    for (const [x, c, z] of [[-.5, 0x2f7fb8, -33], [0, 0x3f9a63, -26], [.5, 0xe0a030, -19]]) t.slab('liso', x - .06, x + .06, z, -2, .006, c);
    t.walls('yeso', -W, W, A, 0, H, wall, { gaps: [['s', W - 1.5, W + 1.5, 2.6], ['n', W - K, W + K, H]], plinth: 0x9fb0aa });
    t.at(0, 0, 0, PI, () => {
      t.door(2.8, 2.5, { glass: true, frame: 0x9fa9aa }); t.solid(0, -.1, 3, .3); t.sign(0, 2.86, .04, 1.4, .24, 'SALIDA', { back: '#0f7a43', ink: '#fff', px: 130 });
      for (const s of [-1, 1]) t.window(s * 5.2, .9, 6.2, 2, { frame: 0xdfe4e2, bars: [3, 0] })
    });
    for (const s of [-1, 1]) t.at(s * W, 0, A / 2, -s * PI / 2, () => { t.box('liso', 0, .85, .02, 12, .14, .04, green); if (s > 0) for (const x of [-3.4, 0, 3.4]) t.window(x, 1.2, 2, 1.6, { frame: 0xdfe4e2, bars: [1, 0] }) });
    // ---- admissions ----
    t.at(-W, 0, -7, PI / 2, () => {
      t.box('liso', 0, 2.45, 1, 8.2, .75, 2, 0xf7f8f5, { skip: '' }); t.sign(0, 2.82, 2.015, 4, .46, 'ADMISIÓN · CITAS', { back: '#f7f8f5', ink: '#1f6b4a', px: 256 }); t.light4(0, 2.44, 1.2, 7, .3);
      t.panel('madera', -4.1, 4.1, 0, 2.45, .03, wood); t.counter(0, 2, 7.8, { front: 0xf4f5f0, m: 'liso', band: green, h: 1.05 }); t.box('madera', 0, .3, 2.34, 7.8, .3, .02, wood);
      for (const [i, x] of [-2.6, 0, 2.6].entries()) { t.screen(x + .5, 1.05, 1.95, PI + .3); t.chair(x, .95, 0, { col: green }); t.sign(x, 2.25, 1.9, .5, .3, String(i + 1), { back: '#1f6b4a', ink: '#fff', px: 60 }); t.rod('metal', [x, 2.4, 1.88], [x, 2.46, 1.88], .01, 0x888888, 3); t.box('liso', x - .5, 1.06, 2, .3, .04, .22, 0xffffff) }
      for (const x of [-1.3, 1.3]) t.quad('cristal', [x, 1.06, 2.3], [x, 1.06, 1.7], [x, 1.8, 1.7], [x, 1.8, 2.3], 0xbfe0d2);
      for (let i = 0; i < 12; i++) t.box('liso', -3.6 + i * .16, 1.4, .16, .1, .34, .22, [0xe0a030, 0x2f7fb8, 0xc8452f, 0x3f9a63][i % 4]); t.box('madera', -2.7, 1.36, .15, 2.2, .04, .3, 0xa9794c); t.solid(0, .1, 8, .2)
    });
    // Turn machine and called number.
    t.at(-2.9, 0, -2.6, .5, () => { t.shade(0, 0, .8, .8); t.box('liso', 0, 0, 0, .42, 1.2, .3, green); t.box('luz', 0, 1, .16, .3, .16, .01, 0xdff4ff); t.box('liso', 0, .82, .16, .16, .03, .04, 0x222222); t.solid(0, 0, .42, .3, 0, 1.2) });
    t.at(4.9, 0, A, 0, () => { t.box('liso', 0, 1.75, .06, 2.6, 1.2, .1, 0x22292c, { skip: '' }); t.board(0, 2.35, .12, 2.5, 1.1, (g, w, h, q) => { g.fillStyle = '#0d2a22'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fd8bd'; g.font = `700 ${h * .13}px Verdana`; g.fillText('TURNO', w * .06, h * .2); g.fillText('MESA', w * .68, h * .2); for (let i = 0; i < 3; i++) { g.fillStyle = i ? '#8fb3a4' : '#ffe27a'; g.font = `800 ${h * (i ? .17 : .3)}px Verdana`; g.fillText(turn(q - i / 12), w * .06, h * [.52, .74, .94][i]); g.fillText(String((floor(q * 12) - i + 30) % 3 + 1), w * .74, h * [.52, .74, .94][i]) } }, 256, 1 / 13) });
    kit.spot(-2.7, -3.3, 1.1, 'Coger turno', () => { const h = hub.clock?.hour ?? 12; notice('Tu número: A' + String(floor(h * 12 + 23) % 90 + 10) + ' · Van por el ' + turn(h)) });
    // ---- waiting ----
    for (const z of [-3.2, -5.6, -8]) for (const s of [-1, 1]) t.seats(5.4, z + s * .4, 8, { col: s > 0 ? sky : 0x4a8fb3, yaw: s > 0 ? 0 : PI });
    t.table(8.1, -10.6, .9, .6, { h: .45, col: wood }); for (let i = 0; i < 4; i++) t.at(8.1 + (i - 1.5) * .16, .45 + i * .012, -10.6, i * .5, () => t.box('liso', 0, 0, 0, .22, .012, .3, [0xc8452f, 0xe0a030, 0x2f7fb8, 0xf4f1e8][i]));
    t.plant(8.3, -.8, { h: 1.7, pot: 0xf4f5f0 }); t.plant(-8.3, -1, { h: 1.7, pot: 0xf4f5f0 }); t.bin(1.9, -.7, 0x9fb0aa);
    t.at(-5.4, 0, A, 0, () => { t.sign(0, 1.75, .03, 2.6, 1.5, (g, w, h) => { g.fillStyle = '#f7f8f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6b4a'; g.fillRect(0, 0, w, h * .15); g.fillStyle = '#fff'; g.font = `800 ${h * .09}px Verdana`; g.fillText('DIRECTORIO', w * .04, h * .11); [['0', 'Urgencias · Admisión · Consultas', '#e0a030'], ['1', 'Laboratorio · Rayos', '#3f9a63'], ['2', 'Maternidad · Pediatría', '#c8628a'], ['3', 'Quirófanos · UCI', '#2f7fb8'], ['4', 'Medicina interna', '#7a62a8'], ['5', 'Cirugía · Traumatología', '#c8452f']].forEach(([a, b, c], i) => { const y = h * (.2 + i * .13); g.fillStyle = c; g.fillRect(w * .04, y, w * .09, h * .11); g.fillStyle = '#fff'; g.font = `800 ${h * .08}px Verdana`; g.fillText(a, w * .065, y + h * .085); g.fillStyle = '#26332e'; g.font = `600 ${h * .066}px Verdana`; g.fillText(b, w * .17, y + h * .08) }) }, { px: 280 }) });
    t.at(2.2, 0, A, 0, () => t.clock(.2, 2.5, .03, .24));
    // ---- corridor, with the surgeries behind their doors ----
    const side = (s, gaps) => { let z = A; for (const [a, b] of [...gaps, [E, E]]) { t.at(s * K, 0, (z + a) / 2, -s * PI / 2, () => { const l = (z - a) / 2; t.panel('yeso', -l, l, 0, H, 0, wall); t.box('madera', 0, .82, .05, l * 2, .12, .06, wood); t.box('liso', 0, .1, .012, l * 2, .72, .02, 0xb9d8c8); t.box('liso', 0, 0, .02, l * 2, .1, .03, 0x7f938b); t.solid(0, -.12, l * 2, .24) }); if (b < a) { t.at(s * K, 0, (a + b) / 2, -s * PI / 2, () => t.panel('yeso', (b - a) / 2, (a - b) / 2, 2.25, H, 0, wall, { low: 1 })); for (const q of [a, b]) t.box('metal', s * (K + .1), 0, q, .24, 2.3, .06, 0x9fa9aa) } z = b } };
    side(-1, []); side(1, [[-24, -25.6]]);
    t.at(0, 0, E, 0, () => { t.panel('yeso', -K, K, 0, H, 0, wall); t.window(0, 1, 1.8, 1.7, { frame: 0xdfe4e2, bars: [1, 0] }); t.solid(0, -.1, 3, .3) });
    const NAMES = ['Consulta 1', 'Consulta 2', 'Rayos X', 'Curas', 'Consulta 3', 'Farmacia', 'Extracciones'];
    [[-1, -14.4], [-1, -18.2], [-1, -22], [-1, -25.8], [1, -14.4], [1, -18.2], [-1, -30]].forEach(([s, z], i) => t.at(s * K, 0, z, -s * PI / 2, () => { t.box('madera', 0, 0, .02, 1.1, 2.15, .05, [0x7fb8a0, 0x6fa8c8][i % 2]); for (const q of [-.6, .6]) t.box('metal', q, 0, .03, .09, 2.2, .08, 0xc4cacb); t.box('metal', 0, 2.15, .03, 1.29, .08, .08, 0xc4cacb); t.box('cielo', .25, 1.35, .045, .3, .5, .01, 0xdfeef0); t.box('metal', -.4, 1, .07, .14, .03, .05, 0xd9dcd8); t.sign(.95, 1.72, .03, .46, .22, NAMES[i], { back: '#1f6b4a', ink: '#fff', px: 100 }) }));
    for (const [z, s] of [[-16.3, -1], [-20.2, 1], [-28, -1]]) t.at(s * K, 0, z, -s * PI / 2, () => { t.box('liso', 0, 1.35, .06, .14, .24, .1, 0xf7f8f5); t.box('liso', 0, 1.3, .08, .1, .06, .1, sky); t.sign(0, 1.85, .03, .5, .34, 'Silencio,\npor favor', { back: '#e3f0ea', ink: '#1f6b4a', px: 80 }) });
    t.at(1.02, 0, -21.8, PI / 2, () => { t.shade(0, 0, 2.3, 1); for (const a of [-.8, .8]) for (const b of [-.25, .25]) { t.lathe('liso', a, 0, b, [[.07, .02], [.08, .08], [.07, .15]], 0x2b3036, 8); t.rod('metal', [a, .14, b], [a * .9, .6, b], .018, 0xb9c0c0, 4) } t.box('metal', 0, .58, 0, 1.95, .06, .62, 0xc4cacb); t.box('tela', 0, .64, 0, 1.9, .12, .6, 0x4a8fb3); t.box('tela', -.7, .76, 0, .4, .08, .5, 0xffffff); for (const b of [-.33, .33]) t.box('metal', .1, .86, b, 1.1, .03, .02, 0xc4cacb); t.solid(0, 0, 2, .7, 0, 1) });
    t.at(0, 0, 0, 0, () => { t.sign(0, 2.8, A - .4, 2.6, .34, '← CONSULTAS     SALA 1 →', { back: '#1f6b4a', ink: '#fff', px: 256 }); t.at(0, 0, A - .45, PI, () => t.sign(0, 2.8, 0, 2.6, .34, '↑ SALIDA · ADMISIÓN', { back: '#1f6b4a', ink: '#fff', px: 256 })) });
    // ---- ward ----
    const wx0 = K + .22, wz0 = -33, wz1 = -21;
    t.walls('yeso', wx0, W, wz0, wz1, H, wall, { sides: 'nse' });
    t.at(wx0, 0, 0, PI / 2, () => { for (const [a, b] of [[21, 24], [25.6, 33]]) { t.panel('yeso', a, b, 0, H, 0, wall); } t.panel('yeso', 24, 25.6, 2.25, H, 0, wall, { low: 1 }) });
    t.at(W, 0, (wz0 + wz1) / 2, -PI / 2, () => {
      t.box('liso', 0, 1.2, .03, 12, .3, .06, 0xb9d8c8); for (const x of [-3, 1, 5]) t.window(x - 1, 1.65, 1.5, 1.2, { frame: 0xdfe4e2, bars: [1, 0] });
      for (const [i, x] of [-4.2, -.4, 3.4].entries()) t.at(x, 0, 1.25, 0, () => {
        t.shade(0, 0, 1.4, 2.5); for (const a of [-.4, .4]) for (const b of [-.85, .85]) t.lathe('liso', a, 0, b, [[.05, .02], [.06, .07], [.05, .13]], 0x2b3036, 8); t.box('metal', 0, .3, 0, .95, .14, 2, 0xc4cacb); t.box('tela', 0, .44, 0, .92, .18, 1.98, 0xffffff);
        t.box('tela', 0, .62, .3, .96, .05, 1.35, [0x8fc0d8, 0xa9d8c0, 0x8fc0d8][i]); t.box('tela', 0, .62, -.7, .6, .12, .36, 0xfdfdf8); for (const b of [-1.02, 1.02]) t.box('madera', 0, .3, b, .96, b < 0 ? .8 : .55, .05, wood);
        t.solid(0, 0, .96, 2.05, 0, .9); t.box('madera', .95, 0, -.75, .45, .7, .42, 0xf4f5f0); t.lathe('cristal', .95, .7, -.75, [[.04, 0], [.045, .13]], 0xffffff, 8); t.solid(.95, -.75, .45, .42, 0, .7);
        t.rod('metal', [-.8, 0, -.7], [-.8, 1.9, -.7], .014, 0xc4cacb, 5); t.box('metal', -.8, .02, -.7, .45, .03, .45, 0xc4cacb); t.rod('metal', [-.95, 1.88, -.7], [-.65, 1.88, -.7], .01, 0xc4cacb, 4); t.box('cristal', -.94, 1.5, -.7, .13, .28, .05, 0xffffff); t.box('liso', -.8, 1.15, -.66, .2, .26, .12, 0x59799a); t.box('luz', -.8, 1.24, -.595, .14, .1, .005, 0x7fe0b0);
        t.rod('metal', [1.55, 2.5, -1.2], [1.55, 2.5, 1.1], .012, 0xc4cacb, 4); for (const f of [false, true]) t.sheet('tela', (a, b) => [1.55 + .05 * sin(a * 40), .35 + 2.15 * b, -1.2 + a * (i === 1 ? 1.7 : .8)], 24, 1, 0xa9d8c0, { flip: f })
      })
    });
    t.at(wx0 + 1.5, 0, wz0, 0, () => { t.box('liso', 0, 0, .3, 1.4, .85, .5, 0xf4f5f0); t.box('metal', 0, .85, .3, 1.44, .04, .54, 0xc4cacb); t.lathe('metal', .3, .8, .32, [[0, .06], [.2, .09], [.22, .1]], 0x9fa9aa, 12); t.solid(0, .3, 1.4, .5, 0, .9) });
    kit.spot(4.3, -27.4, 1.6, 'Leer la hoja de enfermería', () => notice('Cama 2: evoluciona bien · Pide pescado frito · Denegado'));
    for (const z of [-2.5, -5.5, -8.5]) for (const x of [-6, -2, 2, 6]) t.light4(x, H, z, 1.15, .55, 0xf8fbff); for (let z = -14; z > -34; z -= 3.2) t.light4(0, H, z, .55, 1.15, 0xf8fbff); for (const z of [-23, -27, -31]) t.light4(5, H, z, 1.15, .55, 0xf8fbff);
    t.lamp(0, 1.9, -6, 0xf8fbff, 10, 14); t.lamp(0, 1.9, -20, 0xf8fbff, 7, 12); t.lamp(5, 1.9, -27, 0xf8fbff, 7, 10);
    // ---- people ----
    t.person('nurse', -8, -7, PI / 2); t.person('nurse', -8, -4.4, PI / 2); t.person('flatcap', -5.8, -6.9, -PI / 2);
    t.person('elder', 4.2, -2.78, PI, { sit: .44 }); t.person('phone', 6.5, -2.78, PI, { sit: .44 }); t.person('dockworker', 5.4, -5.98, 0, { sit: .44 }); t.person('student', 7.1, -7.58, PI, { sit: .44 }); t.person('office', 3.6, -7.58, PI, { sit: .44 });
    t.person('nurse', 0, -14, 0, { walk: [[-.7, -13, 2], [-.7, -32, 5], [-.7, -25, 1]], speed: 1.25 }); t.person('nurse', 5.2, -31.6, 2.2); t.person('traveller', 5.4, -23.6, PI / 2);
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
