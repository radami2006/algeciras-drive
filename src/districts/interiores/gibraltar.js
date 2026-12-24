import { addRoom } from '../../play/rooms.js';
import { hub } from '../../core/hub.js';
import { workshop, notice } from './piezas.js';
import { portal } from './portales.js';

// Gibraltar International Airport: check-in hall under a waved ceiling, with
// the runway and the north face of the Rock behind the glass.
//   https://en.wikipedia.org/wiki/Gibraltar_International_Airport
// Approximate: plan, finishes and the porch outside. Airlines, flights and shops are invented.
const { PI, sin, cos, floor, abs } = Math;
const W = 15, D = -22, H = 7;
portal(8362.65, -2675.6, -.992, .12, { w: 6, h: 3.1, tone: 0x1c3f66 });
const two = n => String(floor(n)).padStart(2, '0');
const FLIGHTS = [['London', 'Calpe Air', 'CP 204', .6], ['Manchester', 'Rock Wings', 'RW 81', 1.5], ['Bristol', 'Strait Jet', 'SJ 330', 2.75], ['Casablanca', 'Calpe Air', 'CP 17', 4], ['Edinburgh', 'Rock Wings', 'RW 96', 5.25]];

addRoom({
  id: 'gibraltar', name: 'la terminal de Gibraltar',
  door: { x: 8361.2, z: -2675.4 }, start: { x: 0, z: -1.8, yaw: 0 }, exit: { x: 0, z: -1, r: 1.35 },
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI / 2 + .12, ambient: 2.1, night: .66, ground: 0xcfd3d4, warm: 0xf6f4ff });
    const navy = 0x1c3f66, white = 0xf1f3f1, steel = 0xb8c0c3, red = 0xb5262e;
    t.sunlit(-W, W, D, 0);
    t.slab('terrazo', -W, W, D, 0, 0, 0xd9dcdb);
    const roof = x => H + .55 * sin(x * .42);
    t.sheet('madera', (a, b) => { const x = -W + 2 * W * a; return [x, roof(x), D * b] }, 40, 2, 0xe3c9a0, { flip: true });
    for (let x = -W; x <= W; x += 2.5) for (let k = 0; k < 3; k++) t.box('luz', x, roof(x) - .06, -4 - k * 7, .12, .04, 4, 0xfffaf0);
    // ---- glass to the street and to the runway ----
    const glass = (z, yaw, gap) => t.at(0, 0, z, yaw, () => { for (let i = 0; i <= 12; i++) { const x = -W + i * 2.5; if (abs(x) >= gap) t.box('metal', x, 0, 0, .11, roof(yaw ? -x : x), .2, 0xe3e7e7) } for (const y of [3.1, 5]) t.box('metal', 0, y, 0, W * 2, .1, .14, 0xe3e7e7); t.quad('cristal', [-W, 0, 0], [W, 0, 0], [W, H, 0], [-W, H, 0], 0x9fc4d0); for (let i = 0; i < 6; i++) { const x = -W + 2.5 + i * 5; t.windows.push([[x - 2, .3], [x + 2, .3], [x + 2, 6.4], [x - 2, 6.4]].map(([a, b]) => t.point(a, b, 0)).concat(t.point(0, 0, 1).sub(t.point(0, 0, 0)))) } });
    glass(0, PI, 1.8); glass(D, 0, 0); for (const s of [-1, 1]) t.solid(s * (W / 2 + .9), .1, W - 1.8, .3); t.solid(0, .3, 3.8, .3); t.solid(0, D - .1, W * 2, .3);
    t.at(0, 0, 0, PI, () => { t.door(3.6, 3, { glass: true, frame: 0x8f999c }); t.sign(0, 3.4, .15, 2.4, .34, 'EXIT · FRONTIER · TAXIS', { back: '#f0c032', ink: '#1a1a1a', px: 220 }) });
    t.walls('yeso', -W, W, D, 0, H + .6, white, { sides: 'we', plinth: 0x59666b });
    // Street side: forecourt, taxis and palms.
    t.quad('fuera', [40, -.05, 30], [-40, -.05, 30], [-40, -.05, .1], [40, -.05, .1], 0xbab5a8); t.quad('fuera', [40, -.03, 13], [-40, -.03, 13], [-40, -.03, 6], [40, -.03, 6], 0x55585a);
    for (const x of [-8, 6]) t.at(x, 0, 8, 0, () => { t.box('fuera', 0, .3, 0, 4.4, .65, 1.8, 0x22262a); t.box('fuera', -.2, .95, 0, 2.6, .6, 1.6, 0x3a5462); t.box('fuera', -.2, 1.55, 0, 2.4, .06, 1.5, 0x22262a); t.box('fuera', -.2, 1.6, 0, .5, .16, .2, 0xf0c032); for (const s of [-1.4, 1.4]) t.box('fuera', s, 0, -.9, .62, .62, .1, 0x111111) });
    for (const x of [-15, -3, 12]) { t.rod('fuera', [x, 0, 17], [x, 6, 17], .18, 0x8a6f52, 7); for (let k = 0; k < 9; k++) { const a = k * PI * 2 / 9, e = [x + cos(a) * 2, 5.6, 17 + sin(a) * 2]; t.quad('fuera', [x, 6, 17], [x + cos(a + .25) * 1.1, 6.3, 17 + sin(a + .25) * 1.1], e, [x + cos(a - .25) * 1.1, 6.3, 17 + sin(a - .25) * 1.1], 0x4f8a45); t.quad('fuera', [x, 6, 17], [x + cos(a - .25) * 1.1, 6.3, 17 + sin(a - .25) * 1.1], e, [x + cos(a + .25) * 1.1, 6.3, 17 + sin(a + .25) * 1.1], 0x3f7438) } }
    // Runway side: apron, an airliner, the strip and the sheer north face.
    t.quad('fuera', [-90, -.1, D - .2], [90, -.1, D - .2], [90, -.1, -48], [-90, -.1, -48], 0xa9aaa4); t.quad('fuera', [-90, -.1, -48], [90, -.1, -48], [90, -.1, -54], [-90, -.1, -54], 0x7f9a55); t.quad('fuera', [-90, -.1, -54], [90, -.1, -54], [90, -.1, -78], [-90, -.1, -78], 0x4a4d50); for (let i = 0; i < 12; i++) t.box('fuera', -80 + i * 14, -.09, -66, 7, .02, .7, 0xf3f1e6);
    t.backdrop = (g, w, h) => {
      const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#7fb8e6'); k.addColorStop(1, '#e3edf0'); g.fillStyle = k; g.fillRect(0, 0, w, h);
      const P = [[.2, 1], [.24, .8], [.29, .55], [.33, .28], [.36, .12], [.39, .07], [.44, .1], [.5, .2], [.56, .24], [.62, .32], [.7, .5], [.78, .72], [.86, .9], [.9, 1]];
      g.fillStyle = '#b9b3a2'; g.beginPath(); P.forEach(([x, y]) => g.lineTo(x * w, y * h)); g.fill(); g.save(); g.clip();
      for (let i = 0; i < 260; i++) { const x = w * (.2 + .7 * ((i * 61 % 260) / 260)), y = h * ((i * 97 % 260) / 260); g.fillStyle = ['rgba(90,86,76,.35)', 'rgba(235,228,210,.4)', 'rgba(84,112,62,.55)'][x / w > .5 ? (i % 4 ? 2 : 0) : i % 2]; g.fillRect(x, y, 3 + i % 4, 6 + i % 11) }
      g.fillStyle = '#5f7d46'; g.fillRect(0, h * .86, w, h * .06); g.restore();
      for (let i = 0; i < 40; i++) { const x = w * i / 40, b = h * (.05 + .06 * (i * 7 % 5) / 4); g.fillStyle = ['#e9dfc8', '#d9b99a', '#f3efe4', '#b9c9cf'][i % 4]; g.fillRect(x, h - b, w / 40 + 1, b); g.fillStyle = '#5a6c78'; for (let q = 0; q < 3; q++) g.fillRect(x + 2 + q * 4, h - b + 3, 2, 2) }
    };
    t.quad('fondo', [-95, -.5, -95], [95, -.5, -95], [95, 46, -95], [-95, 46, -95], 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    t.at(5, 3.1, -38, 0, () => {
      const body = 0xf6f7f5; const tube = (x0, x1, r0, r1, y0 = 0, y1 = 0) => t.sheet('fuera', (a, b) => { const q = -a * 2 * PI, r = t.mix(r0, r1, b); return [t.mix(x0, x1, b), t.mix(y0, y1, b) + r * cos(q), r * sin(q)] }, 16, 1, body, { shade: a => .8 + .25 * cos(a * 2 * PI), flip: true });
      tube(-13, 11, 1.9, 1.9); tube(11, 14, 1.9, 1.3, 0, -.25); tube(14, 15.6, 1.3, .15, -.25, -.55); tube(-20, -13, .35, 1.9, .9, 0);
      for (let i = 0; i < 30; i++) t.box('fuera', -12 + i * .76, .35, 1.86, .3, .42, .06, 0x3a4c5a, { foot: 1 }); t.box('fuera', 0, -.35, 1.885, 24, .3, .05, 0xb5262e, { foot: 1 }); t.box('fuera', 13.4, .45, 1.15, 1.2, .5, .5, 0x2a3a46, { foot: 1 }); t.at(4, 1.25, 1.55, 0, () => { t.sign(0, 0, .12, 5, .55, 'CALPE AIR', { back: '#f6f7f5', ink: '#1c3f66', px: 180 }) });
      for (const f of [1, -1]) { const q = [[-19.5, 1, 0], [-15, 1.6, 0], [-18.4, 7, 0], [-20.8, 7, 0]].map(([x, y, z]) => [x, y, z + f * .08]); if (f < 0) q.reverse(); t.quad('fuera', ...q, navy) }
      t.quad('fuera', [-2, -.9, 1.5], [-8, -.6, 14], [-5.5, -.6, 14], [5, -.9, 1.5], 0xcfd4d6); t.quad('fuera', [-19, 1.1, .3], [-20.5, 1.2, 5.5], [-19, 1.2, 5.5], [-15.6, 1.1, .3], 0xcfd4d6); t.sheet('fuera', (a, b) => { const q = -a * 2 * PI; return [-1 + b * 3.6, -1.75 + .8 * cos(q), 5.5 + .8 * sin(q)] }, 12, 1, navy, { flip: true }); for (const [x, z] of [[-1.5, 2], [11, 0]]) { t.box('fuera', x, -3.2, z, .2, 1.7, .2, 0x8b9296); t.box('fuera', x, -3.2, z + .2, .9, .9, .35, 0x222426) }
    });
    // ---- check-in: six desks along the west wall ----
    t.at(-W, 0, -10.6, PI / 2, () => {
      t.box('liso', 0, 3, 1, 13.6, .9, .3, navy, { skip: '' }); t.light4(0, 2.98, 1.3, 13, .2); t.panel('liso', -6.8, 6.8, 0, 3.9, .05, 0xdfe5e8); t.solid(0, 0, 13.6, .4);
      for (let i = 0; i < 6; i++) { const x = -5.6 + i * 2.24, f = FLIGHTS[i / 2 | 0]; t.sign(x, 3.45, 1.165, 2.1, .7, f[1].toUpperCase() + '\n' + f[2] + ' ' + f[0], { back: ['#1c3f66', '#b5262e', '#2f7a5a'][i / 2 | 0], ink: '#fff', px: 170 }); t.counter(x - .3, 2, 1.35, { front: 0xe9edee, m: 'liso', band: [navy, red, 0x2f7a5a][i / 2 | 0] }); t.screen(x - .5, 1.05, 1.9, PI + .2); t.box('metal', x + .72, 0, 1.6, .62, .28, 2.2, 0x9fa9aa); t.box('liso', x + .72, .28, 1.6, .5, .03, 2.1, 0x2b3036); t.box('luz', x + 1.06, .75, 2.4, .02, .12, .2, 0x7fe09a); t.box('metal', x + 1.08, 0, 2.4, .05, .95, .3, 0xc4cacb); t.solid(x + .72, 1.6, .7, 2.2, 0, .9) }
      for (const x of [-5, -1.7, 1.7, 5]) for (const z of [3.7, 5.2, 6.7]) { t.lathe('metal', x, 0, z, [[.16, 0], [.03, .04], [.03, .95], [.05, .97], [0, 1]], 0x3a4246, 8); if (z < 6) { t.quad('liso', [x, .84, z], [x, .84, z + 1.5], [x, .9, z + 1.5], [x, .9, z], red); t.quad('liso', [x, .84, z + 1.5], [x, .84, z], [x, .9, z], [x, .9, z + 1.5], red) } t.solid(x, z, .1, .1, 0, 1) }
    });
    // ---- departures ----
    const at = (h, k) => { const b = floor(h * 2) / 2 + FLIGHTS[k][3]; return [b % 24, b - h] };
    this.at = at;
    t.at(0, 0, -11, 0, () => { t.box('liso', 0, 3.6, 0, 5, 2, .18, 0x1c2124, { skip: '' }); for (const s of [-2, 2]) t.rod('metal', [s, 5.6, 0], [s, 7.2, 0], .03, steel); const paint = (g, w, h, q) => { g.fillStyle = '#10181d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c032'; g.fillRect(0, 0, w, h * .17); g.fillStyle = '#111'; g.font = `800 ${h * .1}px Verdana`; g.fillText('DEPARTURES', w * .03, h * .125); g.fillText(two(q) + ':' + two(q % 1 * 60), w * .84, h * .125); FLIGHTS.forEach(([to, , code], k) => { const [b, left] = at(q, k), y = h * (.31 + k * .15); g.font = `600 ${h * .088}px Verdana`; g.fillStyle = '#ffe27a'; g.fillText(two(b) + ':' + two(b % 1 * 60), w * .03, y); g.fillStyle = '#fff'; g.fillText(code, w * .2, y); g.fillText(to, w * .38, y); g.fillStyle = left < .7 ? '#7fe09a' : '#aebbc2'; g.fillText(left < .7 ? 'Boarding' : left < 2 ? 'Check-in' : 'On time', w * .72, y) }) }; t.board(0, 4.6, .1, 4.8, 1.8, paint, 512); t.at(0, 0, 0, PI, () => t.sign(0, 4.6, .1, 4.4, .9, 'Welcome to Gibraltar', { back: '#1c2124', ink: '#ffffff', px: 256 })) });
    kit.spot(0, -9.2, 2, 'Mirar las salidas', () => { const h = hub.clock?.hour ?? 12; const [b, left] = at(h, 0); notice(`${two(b)}:${two(b % 1 * 60)} · Londres · Calpe Air · Quedan ${Math.max(1, Math.round(left * 60))} min`) });
    // ---- security, café, arrivals ----
    t.at(9.4, 0, -14.6, 0, () => {
      t.box('liso', 0, 2.75, -.6, 8.4, .6, .2, navy, { skip: '' }); t.sign(0, 3.05, -.48, 5, .44, 'SECURITY · ALL GATES 1 – 4', { back: '#1c3f66', ink: '#ffffff', px: 256 }); for (const x of [-4.1, 4.1]) t.box('metal', x, 0, -.6, .12, 2.75, .12, steel);
      for (const x of [-2, 2.1]) { for (const s of [-.5, .5]) { t.box('liso', x + s, 0, 0, .14, 2.2, .6, 0xdfe4e5); t.solid(x + s, 0, .14, .6, 0, 2.2) } t.box('liso', x, 2.2, 0, 1.14, .22, .6, 0xdfe4e5, { skip: '' }); t.box('luz', x, 2.28, .305, .3, .06, .005, 0x7fe09a); t.box('metal', x + 1.4, 0, 0, .8, .72, 3.6, 0x8b9296); t.box('liso', x + 1.4, .72, 0, .66, .03, 3.6, 0x22262a); t.box('liso', x + 1.4, .75, -.3, .86, .75, 1.3, 0xe9edee); t.box('liso', x + 1.4, .77, .36, .6, .5, .02, 0x15181a); for (const z of [.8, 1.35]) { t.box('liso', x + 1.4, .75, z, .5, .1, .36, 0x6a7a88); t.box('liso', x + 1.4, .82, z, .3, .1, .2, [red, 0x2f7a5a][+(z > 1)]) } t.solid(x + 1.4, 0, .85, 3.6, 0, 1.4) }
    });
    t.at(W, 0, -5.6, -PI / 2, () => {
      t.box('madera', 0, 0, .25, 6, 3.2, .5, 0x6a4a30); t.box('liso', 0, 3.2, .7, 6.2, .8, 1.4, red, { skip: '' }); t.sign(0, 3.6, 1.41, 5, .56, 'THE CROWN COLONY CAFÉ', { back: '#b5262e', ink: '#fff6e0', px: 256 }); t.counter(0, 1.9, 5, { front: 0x6a4a30, band: 0xf0c032 });
      t.sign(-1.2, 2.35, .52, 2.6, 1.1, (g, w, h) => { g.fillStyle = '#26302c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3efe0'; g.font = `700 ${h * .13}px Verdana`; ['Fish & chips      £9', 'Calentita           £3', 'Tea with milk     £2', 'Café con leche   £2'].forEach((q, i) => g.fillText(q, w * .06, h * (.2 + i * .22))) }, { px: 200 });
      for (const y of [1.3, 1.75, 2.2]) for (let i = 0; i < 8; i++) t.lathe('liso', .6 + i * .28, y, .58, [[.05, 0], [.06, .1], [.05, .1], [.045, .02]], [0xf6f4ee, red, navy][(i + floor(y * 3)) % 3], 8); t.box('metal', 1.6, 1.05, 1.8, .8, .45, .45, 0xc4cacb); for (let i = 0; i < 4; i++) t.lathe('liso', -1.6 + i * .3, 1.05, 1.95, [[.1, 0], [.08, .05], [0, .07]], 0xd9a860, 9); t.solid(0, .25, 6, .5)
    });
    for (const [x, z] of [[10, -3.2], [10, -7.8], [8.2, -5.5]]) { t.shade(x, z, 1.5, 1.5); t.lathe('metal', x, 0, z, [[.25, 0], [.03, .04], [.03, .72]], 0x7d8587, 10); t.lathe('madera', x, .72, z, [[.4, 0], [.4, .04], [0, .04]], 0xb98a5a, 16); t.solid(x, z, .6, .6, 0, .8); for (const a of [.9, 4]) t.chair(x + .72 * sin(a), z + .72 * cos(a), a + PI, { col: red }) }
    for (const z of [-15.4, -18]) for (const x of [-5, .4]) t.seats(x, z, 7, { col: navy, yaw: PI });
    // Red telephone box and letter box, as in the streets of the Rock.
    t.at(-3.6, 0, -1.4, PI, () => { t.shade(0, 0, 1.5, 1.5); for (const a of [-.42, .42]) for (const b of [-.42, .42]) t.box('liso', a, 0, b, .1, 2.2, .1, red); t.box('liso', 0, 0, 0, .94, .12, .94, red); t.box('liso', 0, 2.15, 0, .98, .3, .98, red, { skip: '' }); t.box('liso', 0, 2.45, 0, .84, .12, .84, red); for (let k = 0; k < 4; k++) t.at(0, 0, 0, k * PI / 2, () => { t.sign(0, 2.31, .495, .7, .13, 'TELEPHONE', { back: '#f6f2e4', ink: '#111', px: 110 }); t.quad('cristal', [-.38, .3, .44], [.38, .3, .44], [.38, 2.15, .44], [-.38, 2.15, .44], 0xcfe6ea); for (let i = 1; i < 6; i++) t.box('liso', 0, .2 + i * .33, .44, .76, .03, .03, red); for (const x of [-.24, .24]) t.box('liso', x, .12, .44, .03, 2.05, .03, red) }); t.box('liso', 0, 1.1, -.3, .3, .5, .16, 0x1c1f21); t.solid(0, 0, .95, .95) });
    kit.spot(-3.6, -2.6, .9, 'Descolgar el teléfono', () => notice('«The number you have dialled…» · Se traga la libra'));
    t.at(3.6, 0, -1.2, PI, () => { t.shade(0, 0, 1, 1); t.lathe('liso', 0, 0, 0, [[.27, 0], [.27, .12], [.23, .16], [.23, 1.3], [.29, 1.36], [.29, 1.44], [.2, 1.52], [0, 1.56]], red, 16); t.box('liso', 0, 1.1, .225, .24, .04, .02, 0x111111); t.sign(0, .85, .235, .2, .22, 'Collection\n17:30', { px: 60 }); t.solid(0, 0, .5, .5, 0, 1.5) });
    for (const [x, z] of [[-6.4, -1], [6.4, -1], [-14, -20.9], [14.2, -20.9]]) t.plant(x, z, { h: 2, pot: 0x59666b }); t.bin(5, -.9, 0x59666b);
    const bag = (x, z, col, h = .6) => { t.shade(x, z, .7, .5); t.box('liso', x, .06, z, .42, h, .24, col); for (const s of [-.12, .12]) t.rod('metal', [x + s, h, z], [x + s, h + .4, z], .008, 0x999999, 3); t.rod('liso', [x - .12, h + .4, z], [x + .12, h + .4, z], .015, 0x222222, 4) };
    for (const [x, z, c, h] of [[-8, -8.4, 0xe0a030], [-7.4, -12.2, 0x2f6b78, .5], [-3.4, -16.2, 0x9a5fa0], [2.4, -16.1, 0x2f4858], [1.8, -16.2, 0xc8452f, .45]]) bag(x, z, c, h);
    t.lamp(0, 5.4, -7, 0xfffaf0, 30, 22); t.lamp(6, 4.4, -16, 0xfffaf0, 18, 16);
    // ---- people ----
    t.person('office', -14.1, -5.3, PI / 2); t.person('nurse', -14.1, -9.8, PI / 2, { top: red, bottom: navy }); t.person('traveller', -8.4, -7.3, -PI / 2); t.person('jacket', -8.2, -10.9, -PI / 2); t.person('policia', 8.3, -15.9, PI);
    t.person('phone', -5.6, -15.3, 0, { sit: .44 }); t.person('student', 1, -15.3, 0, { sit: .44 }); t.person('flatcap', -1, -17.9, 0, { sit: .44 }); t.person('jogger', 13.9, -5, -PI / 2, { top: 0x6a4a30 });
    t.person('traveller', 2, -4, 0, { walk: [[6, -4, 2], [-6, -4.2, 4], [-1, -13.2, 5]] }); t.person('traveller', 6, -11, 0, { walk: [[7.4, -13, 6], [5.6, -9.4, 3]] });
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
