import { addRoom } from '../../play/rooms.js';
import { hub } from '../../core/hub.js';
import { workshop, notice, ramp, random } from './piezas.js';
import { portal } from './portales.js';

// Estación Marítima of the port of Algeciras: ticket hall at double height
// behind a blue curtain wall, gallery to the boarding bridges and a glazed side
// over the quay. Two floors as in estacionmaritima.js.
//   https://www.apba.es (general descriptions of the passenger terminal)
// Approximate: plan, finishes and furniture. Every ferry company is invented;
// Ceuta and Tánger Med are the real destinations, the hours are not.
const { PI, sin, cos, floor, abs } = Math;
const W = 17, D = 22, H = 8.6, UP = 4.2;
const LINES = [['NAVIERA LEVANTE', '#0b5a73', '#ffffff'], ['ESTRECHO EXPRÉS', '#c8452f', '#fff6e6'], ['LÍNEAS CALPE', '#1f7a5a', '#f7ffe9'], ['FERRIES AL-BAHR', '#263a6b', '#ffd98a']];
const two = n => String(floor(n)).padStart(2, '0');

// Between two columns of the glazed front of scene/landmarks.js, which had no door.
portal(-21.7, 2.75, -.8016, .5978, { w: 3.4, h: 2.8, tone: 0x0f5a73 });

addRoom({
  id: 'maritima', name: 'la Estación Marítima',
  door: { x: -22.9, z: 3.65 }, start: { x: 0, z: -1.8, yaw: 0 }, exit: { x: 0, z: -1.1, r: 1.3 },
  floor: (x, z, y) => x > 12 && x < 14.2 && z < -7.4 && z > -14.9 ? z < -14.2 ? UP : ramp(z, -7.4, -14.2, 0, UP) : y > 3 && z < -14.2 ? UP : 0,
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: .93, ambient: 2.15, night: .62, ground: 0xcfd0cb });
    const white = 0xeef0ee, teal = 0x0f5a73, steel = 0xb8bfc1;
    t.sunlit(-W, W, -D, 0);
    t.slab('terrazo', -W, W, -D, 0, 0, 0xdcdad2); t.slab('techo', -W, W, -D, 0, H, 0xf2f2ee, true);
    t.walls('yeso', -W, W, -D, 0, H, white, { sides: 'we', plinth: 0x59666b });
    // ---- curtain walls: the street behind, the quay ahead ----
    const curtain = (z, yaw, gap, y0) => t.at(0, 0, z, yaw, () => {
      for (let i = 0; i <= 17; i++) { const x = -W + i * 2; if (abs(x) < gap) continue; t.box('metal', x, y0, 0, .1, H - y0, .16, 0xdfe4e4) }
      for (const y of [3, UP, 6.4]) t.box('metal', 0, y, 0, W * 2, .1, .14, 0xdfe4e4);
      t.quad('cristal', [-W, y0, 0], [W, y0, 0], [W, H, 0], [-W, H, 0], 0x7fb0c8);
      for (let i = 0; i < 8; i++) { const x = -W + 2 + i * 4.25; t.windows.push([[x - 1.6, y0 + .2], [x + 1.6, y0 + .2], [x + 1.6, H - .3], [x - 1.6, H - .3]].map(([a, b]) => t.point(a, b, 0)).concat(t.point(0, 0, 1).sub(t.point(0, 0, 0)))) }
    });
    curtain(0, PI, 1.6, 0); curtain(-D, 0, 0, 0); t.solid(-W / 2 - .9, .1, W - 1.8, .3); t.solid(W / 2 + .9, .1, W - 1.8, .3); t.solid(0, .4, 3.6, .3); t.solid(0, -D - .1, W * 2, .3);
    t.at(0, 0, 0, PI, () => { t.door(3.2, 2.7, { glass: true, frame: 0x8f999c }); t.sign(0, 3.02, .15, 1.6, .3, 'SALIDA · EXIT · خروج', { back: '#0f7a43', ink: '#fff', px: 220 }) });
    // The street: pavement, a line of taxis and the blocks across.
    t.quad('fuera', [40, -.05, 40], [-40, -.05, 40], [-40, -.05, .05], [40, -.05, .05], 0x8d8d88); t.slab('fuera', -40, 40, .2, 5, -.03, 0xc9c4b6);
    for (const x of [-9, -3.5, 5]) t.at(x, 0, 8, 0, () => { t.box('fuera', 0, .3, 0, 4.4, .65, 1.8, 0xf4f4f0); t.box('fuera', -.2, .95, 0, 2.4, .55, 1.6, 0x2f4450); t.box('fuera', -.2, 1.5, 0, 2.2, .06, 1.5, 0xf4f4f0); t.box('fuera', -.2, 1.56, 0, .4, .14, .2, 0x3aa35a); for (const s of [-1.4, 1.4]) t.box('fuera', s, 0, -.9, .62, .62, .1, 0x1d1f20) });
    for (let i = 0; i < 7; i++) { const x = -30 + i * 10, h = 9 + (i * 5 % 4) * 3; t.box('fuera', x, 0, 34, 9, h, 6, [0xe6dcc4, 0xd9b38f, 0xf0ebdc, 0xc9d0cc][i % 4], { foot: 1 }); for (let r = 0; r < h / 3 - 1; r++) for (let c = 0; c < 4; c++) t.box('fuera', x - 3.2 + c * 2.1, 1.3 + r * 3, 30.98, 1, 1.4, .05, 0x4a6272, { foot: 1 }) }
    t.quad('cielo', [60, -3, 50], [-60, -3, 50], [-60, 40, 50], [60, 40, 50], 0xffffff);
    // ---- the quay: apron, water, a ferry alongside, cranes and the Rock ----
    t.slab('fuera', -45, 45, -D - 13, -D - .05, -.1, 0xb9b6aa);
    for (let i = 0; i < 9; i++) t.lathe('fuera', -36 + i * 9, -.1, -D - 12, [[.3, 0], [.25, .45], [.4, .5], [0, .62]], 0x2c3033, 8);
    t.quad('fuera', [-75, -2, -D - 13], [75, -2, -D - 13], [75, -2, -78], [-75, -2, -78], 0x3f7f98, null, [.75, .75, 1.15, 1.15]);
    t.backdrop = (g, w, h) => {
      const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#8fc3ea'); k.addColorStop(.8, '#e6eef0'); g.fillStyle = k; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8d9aa6'; g.beginPath(); g.moveTo(w * .5, h); for (const [x, y] of [[.5, .8], [.56, .62], [.6, .34], [.63, .24], [.66, .3], [.7, .27], [.75, .36], [.8, .5], [.86, .72], [.92, .84], [1, .88]]) g.lineTo(x * w, y * h); g.lineTo(w, h); g.fill();
      g.fillStyle = '#7d9a86'; g.beginPath(); g.moveTo(w * .5, h); for (const [x, y] of [[.52, .86], [.6, .62], [.68, .58], [.78, .68], [.88, .86]]) g.lineTo(x * w, y * h); g.lineTo(w * .95, h); g.fill();
      g.fillStyle = '#a9b6b8'; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 16; i++) g.lineTo(i / 32 * w, h * (.84 - .05 * sin(i * 1.7) - .03 * sin(i * .6))); g.lineTo(w * .52, h); g.fill();
      g.fillStyle = '#e8e2d2'; for (let i = 0; i < 90; i++) g.fillRect(w * (.52 + .42 * ((i * 37 % 90) / 90)), h * (.9 + .05 * (i % 3) / 3), 3, 4)
    };
    t.quad('fondo', [-75, -2.5, -78], [75, -2.5, -78], [75, 28, -78], [-75, 28, -78], 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    t.at(-6, -2, -D - 21, 0, () => {
      const hull = 0xf3f3ee, blue = 0x0b5a73, dark = 0x20323b;
      t.box('fuera', 0, 0, 0, 50, 2, 13, blue, { foot: .8 }); t.box('fuera', 0, 2, 0, 52, 5.2, 13.4, hull, { foot: 1 }); t.box('fuera', 0, 4.4, 6.72, 52, .5, .06, 0xd98a2b, { foot: 1 });
      t.quad('fuera', [26, 2, 6.7], [36, 5, 0], [36, 7.2, 0], [26, 7.2, 6.7], hull); t.quad('fuera', [25, 0, 6.5], [33, 2, 0], [36, 5, 0], [26, 2, 6.7], blue);
      t.box('fuera', -1, 7.2, 0, 46, 3, 11.4, hull, { foot: 1 }); t.box('fuera', 1, 10.2, 0, 34, 2.8, 10, hull, { foot: 1 }); t.box('fuera', 17, 13, 0, 7, 2.6, 11.5, hull, { foot: 1 }); t.box('fuera', 20.55, 13.9, 0, .1, 1.1, 11, dark, { foot: 1 }); t.box('fuera', 17, 13.9, 5.78, 6.6, 1.1, .06, dark, { foot: 1 });
      for (let i = 0; i < 26; i++) { t.box('fuera', -22 + i * 1.7, 8.3, 5.74, 1.1, .9, .06, dark, { foot: 1 }); if (i < 19) t.box('fuera', -14.5 + i * 1.7, 11.2, 5.04, 1.1, .9, .06, dark, { foot: 1 }) }
      t.box('fuera', -8, 13, 0, 6, 4.4, 5, blue, { foot: 1 }); t.box('fuera', -8, 15, 2.53, 6, .8, .05, 0xd98a2b, { foot: 1 });
      t.at(-6, 5.8, 6.76, 0, () => t.sign(0, 0, 0, 20, 1.3, 'NAVIERA LEVANTE', { back: '#f3f3ee', ink: '#0b5a73', px: 250 }));
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) t.box('fuera', 4 + i * 4, 10.4, s * 5.6, 3, 1, 1.2, 0xe0702a, { foot: 1 })
    });
    for (const x of [-52, -40, 46]) { const z = -72; for (const s of [-3, 3]) t.box('fuera', x + s, -2, z, 1, 24, 1, 0x3f6a94, { foot: 1 }); t.box('fuera', x, 20, z, 8, 1.6, 2, 0x3f6a94, { foot: 1 }); t.box('fuera', x + 5, 21.5, z, 30, 1, 1.6, 0x3f6a94, { foot: 1 }); t.rod('fuera', [x, 30, z], [x + 19, 22, z], .3, 0x3f6a94, 4); t.box('fuera', x, 21, z, 1.2, 9, 1, 0x3f6a94, { foot: 1 }) }
    // ---- columns and gallery ----
    for (const x of [-11, -4, 4, 11]) for (const z of [-5.2, -13.4]) { t.shade(x, z, 1.7, 1.7); t.lathe('liso', x, 0, z, [[.34, 0], [.34, .2], [.29, .22], [.29, H]], 0xe3e6e4, 18); t.lathe('liso', x, 0, z, [[.35, 0], [.35, .2]], teal, 18); t.solid(x, z, .55, .55) }
    t.box('yeso', 0, UP - .42, (-14.2 - D) / 2, W * 2, .4, D - 14.2, 0xe9ebe8, { skip: '+y' }); t.slab('terrazo', -W, W, -D, -14.2, UP, 0xd6d8d2);
    t.box('liso', 0, UP - .5, -14.16, W * 2, .56, .1, teal, { skip: '' });
    t.rail([[-W, UP, -14.25], [11.9, UP, -14.25]], { glass: true, col: steel, hand: 0xc8cecf }); t.rail([[14.3, UP, -14.25], [W, UP, -14.25]], { glass: true, col: steel, hand: 0xc8cecf });
    // Stair with an escalator beside it.
    t.at(13.1, 0, -7.4, 0, () => { t.steps(0, 0, 2.1, 24, UP / 24, 6.8 / 24, { m: 'terrazo', col: 0xc9cbc6 }); for (const s of [-1.1, 1.1]) { t.quad('liso', [s, -.12, 0], [s, UP - .3, -6.8], [s, UP + .06, -6.8], [s, .24, 0], teal); t.quad('liso', [s, .24, 0], [s, UP + .06, -6.8], [s, UP - .3, -6.8], [s, -.12, 0], teal); t.rail([[s, .1, 0], [s, UP, -6.8]], { glass: true, col: steel, hand: 0xc8cecf }) } });
    t.quad('yeso', [14.2, 0, -14.2], [12, 0, -14.2], [12, UP - .5, -14.2], [14.2, UP - .5, -14.2], 0xc9ccca);
    for (let k = 0; k < 5; k++) t.solid(13.1, -10.2 - k, 2.2, 1, 0, UP * (2.3 + k) / 6.8 - .5);
    t.at(15.6, 0, -7.4, 0, () => {
      t.solid(0, -3.4, 1.4, 7.6, 0, 3);
      for (let i = 0; i < 26; i++) t.box('metal', 0, i * UP / 26 - .1, -(i + .5) * 6.8 / 26, .9, .2, 6.8 / 26, i % 2 ? 0x4a5256 : 0x565f63);
      for (const s of [-.56, .56]) { t.quad('metal', [s, -.1, .5], [s, UP - .1, -6.8], [s, UP + .85, -6.8], [s, .95, .3], 0xaab1b3); t.quad('metal', [s, .95, .3], [s, UP + .85, -6.8], [s, UP - .1, -6.8], [s, -.1, .5], 0xaab1b3); t.rod('liso', [s, 1, .35], [s, UP + .92, -6.8], .05, 0x1f2325, 6); t.rod('liso', [s, UP + .92, -6.8], [s, UP + .92, -7.8], .05, 0x1f2325, 6) }
      t.box('luz', 0, .02, .5, .9, .01, .1, 0x7fe09a)
    });
    // ---- ticket counters along the west wall ----
    t.at(-W, 0, -8.2, PI / 2, () => {
      t.box('liso', 0, 2.85, .75, 12.6, .7, 1.5, teal, { skip: '' }); t.light4(0, 2.83, 1.1, 11.6, .25);
      LINES.forEach(([name, back, ink], i) => {
        const x = -4.65 + i * 3.1, k = Number('0x' + back.slice(1));
        t.sign(x, 3.2, 1.515, 2.9, .56, name, { back, ink, px: 250 });
        t.panel('yeso', x - 1.5, x + 1.5, 0, 2.85, .05, k, { low: .9 }); t.sign(x, 1.9, .08, 1.6, 1, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#9fd0ef'); q.addColorStop(.55, '#e8f3f4'); q.addColorStop(.56, '#2f7a98'); q.addColorStop(1, '#174a66'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = back; g.beginPath(); g.moveTo(w * .15, h * .56); g.lineTo(w * .85, h * .56); g.lineTo(w * .76, h * .72); g.lineTo(w * .2, h * .72); g.fill(); g.fillStyle = '#fff'; g.fillRect(w * .25, h * .42, w * .45, h * .14); g.fillStyle = '#ffffff'; g.font = `800 ${h * .15}px Verdana`; g.textAlign = 'center'; g.fillText(['CEUTA', 'TÁNGER MED', 'CEUTA', 'TÁNGER MED'][i], w / 2, h * .93) }, { px: 150 });
        t.counter(x, 1.55, 2.8, { front: 0xe8ebea, m: 'liso', band: k, d: .6 });
        t.quad('cristal', [x - 1.3, 1.1, 1.7], [x + 1.3, 1.1, 1.7], [x + 1.3, 1.95, 1.7], [x - 1.3, 1.95, 1.7], 0xcfe6ea); t.screen(x - .6, 1.05, 1.45, PI + .3); t.box('liso', x + .7, 1.05, 1.45, .3, .02, .22, 0xffffff);
        t.box('liso', x + 1.52, 0, 1, .08, 2.85, 1.3, 0xdfe4e3)
      });
      t.solid(0, .5, 12.6, 1);
      // Queue posts.
      for (const x of [-3.1, 0, 3.1]) for (const z of [2.9, 4.6]) { t.lathe('metal', x, 0, z, [[.16, 0], [.03, .04], [.03, .95], [.05, .97], [0, 1]], 0xc9cdcc, 8); if (z < 3) { t.quad('liso', [x, .84, z], [x, .84, z + 1.7], [x, .9, z + 1.7], [x, .9, z], teal); t.quad('liso', [x, .84, z + 1.7], [x, .84, z], [x, .9, z], [x, .9, z + 1.7], teal) } t.solid(x, z, .1, .1, 0, 1) }
    });
    // ---- departures ----
    const runs = [['Ceuta', 0, .5], ['Tánger Med', 1, .75], ['Ceuta', 2, 1.4], ['Tánger Med', 3, 2.25], ['Ceuta', 0, 3], ['Tánger Med', 1, 3.75]];
    const next = (h, k) => { const [to, line, gap] = runs[k], b = floor(h * 2) / 2 + gap; return [to, LINES[line][0], b % 24, b - h] };
    this.next = () => next(hub.clock?.hour ?? 12, 0);
    const paint = (g, w, h, hour) => {
      g.fillStyle = '#0c1c26'; g.fillRect(0, 0, w, h); g.fillStyle = '#123a4c'; g.fillRect(0, 0, w, h * .16);
      g.font = `700 ${h * .09}px Verdana`; g.fillStyle = '#fff'; g.fillText('SALIDAS · DEPARTURES', w * .03, h * .115); g.fillText(two(hour) + ':' + two(hour % 1 * 60), w * .86, h * .115);
      runs.forEach((_, k) => { const [to, line, at, left] = next(hour, k), y = h * (.28 + k * .125); g.font = `600 ${h * .078}px Verdana`; g.fillStyle = '#ffd36a'; g.fillText(two(at) + ':' + two(at % 1 * 60), w * .03, y); g.fillStyle = '#fff'; g.fillText(to, w * .17, y); g.fillStyle = '#a9c4cf'; g.fillText(line, w * .4, y); g.fillStyle = left < .6 ? '#7fe09a' : '#c9d3d6'; g.fillText(left < .6 ? 'Embarque ' + (k % 3 + 1) : 'En hora', w * .75, y) })
    };
    t.at(0, 0, -13.9, 0, () => { t.box('liso', 0, UP + 1.45, 0, 5.4, 2, .16, 0x22292c, { skip: '' }); for (const s of [-2, 2]) t.rod('metal', [s, UP + 3.4, 0], [s, H, 0], .03, steel); t.board(0, UP + 2.45, .09, 5.2, 1.85, paint, 512); t.at(0, 0, 0, PI, () => t.sign(0, UP + 2.45, .09, 4, .9, 'EMBARQUE\nBOARDING', { back: '#22292c', ink: '#ffd36a', px: 220 })) });
    // Hanging signs.
    const hang = (x, y, z, w, text, back = '#0f5a73') => { t.box('liso', x, y - .22, z, w, .44, .08, 0x0f5a73, { skip: '' }); t.sign(x, y, z + .045, w - .06, .38, text, { back, ink: '#fff', px: 250 }); t.at(x, y, z - .045, PI, () => t.sign(0, 0, 0, w - .06, .38, text, { back, ink: '#fff', px: 250 })); for (const s of [-.4, .4]) t.rod('metal', [x + s * w, y + .2, z], [x + s * w, H, z], .012, steel, 3) };
    hang(9, 4.6, -6.4, 3.6, '↑ EMBARQUE · BOARDING'); hang(-9, 4.6, -3.6, 3.6, '← BILLETES · TICKETS'); hang(-3, UP + 2.7, -17.4, 3.4, 'PASARELAS 1 – 3', '#263a6b');
    // ---- waiting ----
    for (const x of [-7.4, 0, 7.4]) for (const z of [-8.3, -10.6]) t.seats(x, z, 6, { col: 0x1f6f8a, yaw: z < -9 ? PI : 0 });
    for (const x of [-9, -2, 5]) t.seats(x, -19.6, 7, { y: UP, yaw: PI, col: 0x1f6f8a });
    for (const [x, z] of [[-3.6, -9.4], [3.6, -9.4], [-15.9, -1], [9.6, -1.1]]) t.plant(x, z, { h: 1.9, pot: 0x59666b });
    for (const [x, z, y] of [[-2.7, -1.3, 0], [10.4, -13.4, 0], [9.5, -20.8, UP]]) t.bin(x, z, 0x59666b, y);
    // Kiosk, vending machine, lockers and luggage.
    t.at(W, 0, -3.4, -PI / 2, () => {
      t.box('madera', 0, 0, .5, 4.4, 2.6, 1, 0x7a4f2c); t.sign(0, 2.95, 1.05, 4.2, .56, 'CAFÉ LA BOYA', { back: '#7a2f22', ink: '#ffe7b8', px: 230 }); t.box('liso', 0, 2.62, .5, 4.4, .66, 1.06, 0x7a2f22, { skip: '' }); t.box('luz', 0, 1.1, 1.01, 3.9, 1.35, .01, 0xf6d9a0);
      for (const y of [1.45, 1.85]) for (let i = 0; i < 15; i++) t.lathe('liso', -1.7 + i * .24, y, 1.06, [[.045, 0], [.045, .16], [.02, .2], [.02, .24]], [0xb3261c, 0x2f7a45, 0xe0b52c, 0x2f4a8c][i * 7 % 4], 6);
      t.counter(0, 2.3, 4, { front: 0x7a4f2c, band: 0xe0b52c }); t.box('metal', -1.2, 1.05, 2.25, .7, .45, .45, 0xc9cdcc); t.lathe('cristal', .8, 1.06, 2.3, [[.3, 0], [.3, .14], [0, .28]], 0xffffff, 12); for (let k = 0; k < 5; k++) t.lathe('liso', .8 + .14 * cos(k * 1.26), 1.06, 2.3 + .14 * sin(k * 1.26), [[.07, 0], [.05, .06], [0, .07]], 0xc98a45, 8);
      t.solid(0, .5, 4.4, 1);
      t.at(-4.6, 0, 0, 0, () => { t.box('liso', 0, 0, .42, 1, 1.9, .8, 0xb3261c); t.box('luz', -.12, .75, .825, .62, 1, .01, 0xe9f3f6); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) t.box('liso', -.36 + j * .12, .8 + i * .24, .84, .07, .15, .02, [0xe0702a, 0x2f7a45, 0x2f4a8c, 0xe0b52c][(i + j) % 4]); t.solid(0, .4, 1, .85) })
    });
    const bag = (x, z, y, col, h = .62) => { t.shade(x, z, .7, .55, y); t.box('liso', x, y + .06, z, .42, h, .24, col); for (const s of [-.12, .12]) t.rod('metal', [x + s, y + h, z], [x + s, y + h + .35, z], .008, 0x999999, 3); t.rod('liso', [x - .12, y + h + .35, z], [x + .12, y + h + .35, z], .015, 0x222222, 4); for (let k = 0; k < 3; k++) t.box('liso', x, y + .16 + k * h * .26, z + .122, .4, .02, .012, 0x2a2a2a) };
    for (const [x, z, y, c, h] of [[-6.4, -7.5, 0, 0xb0372a], [-5.9, -7.6, 0, 0x2f4858, .5], [1.6, -7.6, 0, 0xd9a02b], [8.6, -11.4, 0, 0x4b6b4a], [-9.6, -18.9, UP, 0x5a3f70], [5.8, -18.9, UP, 0x2f6fa8]]) bag(x, z, y, c, h);
    // Gates to the boarding bridges on the gallery.
    for (const [i, x] of [-13.5, -10.5].entries()) t.at(x, UP, -20.9, 0, () => { t.box('metal', -.7, 0, 0, .25, 1.05, 1.2, 0xc9cdcc); t.box('luz', -.7, 1.055, .3, .18, .01, .3, i ? 0xe0503a : 0x6fe08a); t.solid(-.7, 0, .3, 1.2, 0, 1.05); t.sign(0, 2.6, 0, 1.9, .5, 'EMBARQUE ' + (i + 1), { back: '#0f5a73', ink: '#ffffff', px: 180 }); t.box('liso', 0, 2.33, -.05, 2, .56, .08, teal, { skip: '' }); for (const s of [-1, 1]) t.box('metal', s, 0, -.05, .08, 2.9, .08, steel) });
    for (let x = -14; x <= 14; x += 4) for (const z of [-3, -8, -12.4, -18]) t.light4(x, H, z, 1.8, .22);
    for (let x = -12; x <= 12; x += 6) t.light4(x, UP - .42, -18, 1.8, .22);
    t.lamp(0, 6, -9, 0xf4f3ff, 34, 26);
    t.at(W, 0, -11, -PI / 2, () => { t.extinguisher(3.6, 0); });
    t.at(-W, 0, -1.4, PI / 2, () => t.clock(0, 4.6, .02, .5));
    t.at(-W, UP, -18, PI / 2, () => t.sign(0, 1.9, .03, 3.6, 1.6, (g, w, h) => { g.fillStyle = '#bfe0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4d6a8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w * .82, h * .2); g.lineTo(w * .62, h * .3); g.lineTo(w * .5, h * .18); g.lineTo(w * .42, h * .34); g.lineTo(w * .2, h * .52); g.lineTo(0, h * .3); g.fill(); g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.lineTo(w, h * .7); g.lineTo(w * .68, h * .66); g.lineTo(w * .62, h * .78); g.lineTo(w * .4, h * .74); g.lineTo(w * .1, h * .86); g.lineTo(0, h * .84); g.fill(); g.strokeStyle = '#c8452f'; g.lineWidth = 2; g.setLineDash([6, 4]); for (const [x, y] of [[.68, .68], [.42, .76]]) { g.beginPath(); g.moveTo(w * .46, h * .24); g.lineTo(w * x, h * y); g.stroke() } g.fillStyle = '#22313a'; g.font = `700 ${h * .08}px Verdana`; g.fillText('Algeciras', w * .3, h * .15); g.fillText('Ceuta', w * .7, h * .8); g.fillText('Tánger Med', w * .2, h * .9); g.fillText('Tarifa', w * .05, h * .44) }, { px: 280 }));
    kit.spot(0, -12.6, 2.2, 'Mirar las salidas', () => { const [to, line, at, left] = this.next(); notice(`${two(at)}:${two(at % 1 * 60)} · ${to} · ${line} · Quedan ${Math.max(1, Math.round(left * 60))} min`) });
    kit.spot(-13.4, -8.2, 1.7, 'Preguntar en taquilla', () => notice('Con levante fuerte se suspenden los rápidos: el barco grande sale siempre'));
    // ---- people ----
    t.person('office', -16.1, -9.75, PI / 2); t.person('nurse', -16.1, -3.55, PI / 2, { top: 0xc8452f }); t.person('traveller', -13.3, -6.2, -PI / 2); t.person('jacket', -11.9, -5.9, -PI / 2);
    t.person('hijabjeans', -8.3, -8.2, PI, { sit: .44 }); t.person('flatcap', -7.1, -8.2, PI, { sit: .44 }); t.person('student', .9, -8.2, PI, { sit: .44 }); t.person('phone', 6.5, -10.7, 0, { sit: .44 }); t.person('dockworker', 8.2, -10.7, 0, { sit: .44 }); t.person('student', -1.7, -19.5, 0, { y: UP, sit: .44 });
    t.person('traveller', 3, -3, 0, { walk: [[-9, -3.2, 3], [9.8, -3.2, 2], [11, -6.2, 6], [9.8, -3.2, 0]] }); t.person('traveller', 4, -16.4, 0, { y: UP, walk: [[10, -16.2, 3], [-12, -16.2, 5]] }); t.person('jogger', 15.9, -4.2, PI / 2, { top: 0x7a2f22 });
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
