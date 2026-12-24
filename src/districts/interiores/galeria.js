import { addRoom } from '../../play/rooms.js';
import { workshop, notice, ramp, random } from './piezas.js';
import { portal } from './portales.js';

// Shopping centre of Plaza de Andalucía: a gallery at double height under the
// translucent roof that fuerzasarmadas.js draws over the block (9.7 m).
// Approximate: everything inside, and the glazed porch. Every shop is invented.
const { PI, sin, cos, abs, floor } = Math;
const W = 7.6, L = -38, UP = 4.3, H = 9, EDGE = 4.3, F0 = -9.5, F1 = -17;
portal(-1097.1, -311.8, -.998, -.06, { w: 5, tone: 0xc8452f });

const SHOPS = [
  ['LEVANTERA', 'ropa', '#1f2a33', '#ffffff'], ['PASO A PASO', 'zapatos', '#c8452f', '#fff6e6'], ['PÁGINA 13', 'libros', '#1f5a4a', '#ffe9b8'], ['TIC TAC', 'relojes', '#f1ede2', '#3a2a18'],
  ['HELADOS POLO SUR', 'helados', '#e88aa8', '#ffffff'], ['JUGUETES TROMPO', 'juguetes', '#e8b32c', '#23408f'], ['MARENGO', 'ropa', '#efe6d4', '#5a3a22'], ['CAMPO BASE', 'deporte', '#2f6b3a', '#ffffff'],
  ['AROMA NUEVE', 'perfume', '#6a4a86', '#f7ecff'], ['DISCOS LA AGUJA', 'libros', '#22242a', '#ffd36a'], ['ÓPTICA CLARO', 'relojes', '#e3f0f4', '#0f5a73'], ['MIL Y UN CALCETINES', 'ropa', '#d9652b', '#fff'],
  ['CASA TARAY', 'hogar', '#8a6a4a', '#fff3dc'], ['PIXEL Y MEDIO', 'pantallas', '#1c2a5a', '#7fe0ff'], ['GOLOSA', 'helados', '#c22a5a', '#fff'], ['BOTA NEGRA', 'zapatos', '#2a2422', '#e8c27a']
];
function shop(t, w, [name, kind, back, ink], seed, h) {
  const r = random(seed * 613 + 7), hue = Number('0x' + back.slice(1)), pick = a => a[floor(r() * a.length)], C = [0xc8452f, 0x2f6fa8, 0xe0a030, 0x3f8f6b, 0xf0ece0, 0x3a3f46, 0x9a5fa0, 0xd98aa0];
  const D = 3, top = 3;
  // Shell, open to the gallery through glass and a doorway on the left.
  t.at(0, 0, -D, 0, () => { t.panel('liso', -w / 2, w / 2, 0, h, 0, 0xf3efe6, { low: .85 }) });
  for (const s of [-1, 1]) t.at(s * w / 2, 0, -D / 2, -s * PI / 2, () => t.panel('liso', -D / 2, D / 2, 0, h, 0, 0xe9e4d8, { low: .85 }));
  t.slab('madera', -w / 2, w / 2, -D, 0, .01, 0xc9a878); t.slab('liso', -w / 2, w / 2, -D, 0, top + .1, 0xf6f3ea, true); t.light4(0, top + .08, -1.4, w - 1, .2);
  t.box('liso', 0, top, .02, w, h - top, .14, hue, { skip: '' }); t.sign(0, top + .42, .1, w * .8, .5, name, { back, ink, px: 220 });
  for (const s of [-1, 1]) t.box('liso', s * (w / 2 - .1), 0, .02, .2, top, .2, hue);
  const g0 = -w / 2 + 1.5, g1 = w / 2 - .2;
  t.quad('cristal', [g0, .3, 0], [g1, .3, 0], [g1, top, 0], [g0, top, 0], 0xcfe6ea); t.box('liso', (g0 + g1) / 2, 0, 0, g1 - g0, .3, .12, hue); t.box('metal', g0, 0, 0, .06, top, .06, 0xd9dcdc);
  t.solid((g0 + g1) / 2, 0, g1 - g0, .14, 0, 3); t.solid(-w / 2 + .75, -.35, 1.5, .1, 0, 3);
  // A folding grille half drawn: one looks in from the gallery.
  for (let i = 0; i < 7; i++) t.rod('metal', [-w / 2 + .25 + i * .06, 0, -.3], [-w / 2 + .25 + i * .06, top, -.3], .012, 0xb9c0c0, 4); t.box('madera', -w / 2 + .85, 0, -.5, .9, .95, .08, 0x9a6b40);
  const shelf = f => { for (const y of [.4, .95, 1.5, 2.05]) { t.box('madera', .2, y - .04, -D + .2, w - .8, .035, .36, 0xb98a5a); for (let x = -w / 2 + .75; x < w / 2 - .4; x += f(y, x) || .3); } };
  const doll = (x, z, top, low, skirt) => { t.lathe('liso', x, .3, z, [[.17, 0], [.16, .02], [0, .03]], 0x9aa3a5, 10); for (const s of [-.08, .08]) t.lathe('liso', x + s, .32, z, [[.05, 0], [.065, .4], [.09, .78]], skirt ? 0xe9dcc8 : low, 7); if (skirt) t.lathe('liso', x, .75, z, [[.27, 0], [.13, .42]], low, 10); t.lathe('liso', x, 1.05, z, [[.15, 0], [.12, .16], [.18, .42], [.15, .52], [.05, .56], [.045, .62]], top, 10); t.lathe('liso', x, 1.67, z, [[.04, 0], [.085, .06], [.09, .15], [0, .24]], 0xe9dcc8, 9); for (const s of [-1, 1]) { t.rod('liso', [x + s * .18, 1.52, z], [x + s * .27, 1.22, z + .02], .042, top, 6); t.rod('liso', [x + s * .27, 1.22, z + .02], [x + s * .22, .98, z + .12], .03, 0xe9dcc8, 5) } };
  if (kind === 'ropa' || kind === 'deporte') {
    for (let i = 0; i < 3; i++) doll(g0 + .5 + i * (g1 - g0 - .9) / 2, -.55, pick(C), pick(C), i % 2 && kind === 'ropa');
    for (const x of [-w / 4, w / 5]) { t.rod('metal', [x - .6, 1.5, -2], [x + .6, 1.5, -2], .015, 0x8b9296, 5); for (const s of [-.58, .58]) t.rod('metal', [x + s, 0, -2], [x + s, 1.5, -2], .015, 0x8b9296, 5); for (let i = 0; i < 11; i++) t.box('tela', x - .5 + i * .1, .75, -2, .05, .7, .42, pick(C), { foot: .7 }) }
    if (kind === 'deporte') for (let i = 0; i < 6; i++) t.lathe('liso', -w / 2 + .9 + i * .4, 2.1, -D + .25, [[0, 0], [.08, .03], [.12, .12], [.08, .21], [0, .24]], pick(C), 10)
  } else if (kind === 'zapatos') { shelf((y, x) => { for (const s of [0, .11]) { const c = pick([0x2a2422, 0x7a4a2a, 0xc8452f, 0xf0ece0, 0x2f4858]); t.box('liso', x + s, y, -D + .22, .085, .05, .26, c); t.box('liso', x + s, y + .05, -D + .15, .08, .06, .1, c) } return .42 }); for (let i = 0; i < 4; i++) { const x = g0 + .4 + i * .7; t.lathe('liso', x, .3, -.5, [[.14, 0], [.14, .25 + .2 * (i % 2)], [0, .25 + .2 * (i % 2)]], 0xf3efe6, 12); for (const s of [-.06, .06]) t.box('liso', x + s, .56 + .2 * (i % 2), -.5, .08, .09, .26, pick(C)) } t.bench(0, -1.7, 1.4, { wood: 0x9a6b40 }) }
  else if (kind === 'libros') { shelf((y, x) => { const a = .035 + r() * .04; t.box('liso', x, y, -D + .2, a, .28 + r() * .12, .24, pick(C)); return a + .006 }); t.box('madera', .5, 0, -1.5, 1.8, .8, .8, 0x9a6b40); for (let i = 0; i < 12; i++) t.box('liso', -.2 + (i % 4) * .42, .8 + (i / 4 | 0) * .035, -1.5, .3, .035, .4, pick(C)); for (let i = 0; i < 5; i++) t.at(g0 + .35 + i * .5, .3, -.4, 0, () => { t.box('madera', 0, 0, 0, .36, .35, .3, 0xb98a5a); t.quad('liso', [-.14, .37, .06], [.14, .37, .06], [.14, .74, -.08], [-.14, .74, -.08], pick(C)) }) }
  else if (kind === 'helados') { t.box('liso', .4, 0, -1.1, w - 1.6, 1, .8, hue); t.box('metal', .4, 1, -1.1, w - 1.5, .05, .86, 0xd9dcdc); for (let i = 0; i < 6; i++) for (const z of [-.95, -1.3]) t.lathe('liso', .4 - (w - 2.2) / 2 + i * (w - 2.2) / 5, 1.04, z, [[.13, 0], [.1, .07], [0, .11]], pick([0xf3d9b0, 0xe88aa8, 0x7a4a2a, 0xb9dcc0, 0xf6efe0, 0xe8c24a]), 9); t.quad('cristal', [-w / 2 + 1.2, 1.05, -.7], [w / 2 - .4, 1.05, -.7], [w / 2 - .4, 1.4, -.85], [-w / 2 + 1.2, 1.4, -.85], 0xffffff); t.lathe('liso', w / 2 - .6, 1.05, -.5, [[0, 0], [.13, .42]], 0xd9a05a, 10); t.lathe('liso', w / 2 - .6, 1.47, -.5, [[.13, 0], [.17, .1], [.12, .24], [0, .3]], 0xe88aa8, 10); shelf((y, x) => { t.lathe('liso', x, y, -D + .2, [[.07, 0], [.08, .15], [.05, .2], [0, .2]], pick(C), 8); return .22 }) }
  else if (kind === 'juguetes') { shelf((y, x) => { if (r() < .5) t.box('liso', x, y, -D + .2, .2, .16 + r() * .2, .2, pick(C)); else t.lathe('liso', x, y, -D + .2, [[0, 0], [.08, .04], [.1, .11], [.07, .19], [0, .22]], pick(C), 9); return .27 }); t.lathe('liso', g0 + .7, .3, -.7, [[.2, 0], [.26, .2], [.2, .45], [.1, .5]], 0xb07a45, 10); t.lathe('liso', g0 + .7, .78, -.7, [[.08, 0], [.19, .1], [.19, .24], [0, .36]], 0xb07a45, 10); for (const s of [-1, 1]) { t.lathe('liso', g0 + .7 + s * .15, 1.05, -.7, [[.03, 0], [.07, .05], [0, .12]], 0x8f5f33, 7); t.lathe('liso', g0 + .7 + s * .2, .3, -.5, [[.06, 0], [.09, .08], [0, .18]], 0x8f5f33, 7) } for (let i = 0; i < 5; i++) for (let k = 0; k <= 4 - i; k++) t.box('liso', g1 - 1.7 + k * .26 + i * .13, .3 + i * .24, -.6, .24, .23, .24, pick(C)) }
  else if (kind === 'pantallas') { for (let i = 0; i < 6; i++) { const x = -w / 2 + .9 + (i % 3) * 1.15, y = 1.1 + (i / 3 | 0) * .85; t.box('liso', x, y, -D + .08, 1.02, .66, .06, 0x1c1f21, { skip: '' }); t.box('luz', x, y + .03, -D + .115, .96, .6, .004, pick([0x2f8fd0, 0xe0703a, 0x3fae7a, 0x8a5fd0])); t.box('luz', x - .2, y + .12, -D + .12, .3, .16, .004, 0xf3f0d8) } t.box('madera', .5, 0, -1.4, 2, .85, .6, 0xe3e6e6); for (let i = 0; i < 7; i++) t.box('luz', -.3 + i * .27, .86, -1.35, .09, .012, .18, 0x7fd0f0); for (let i = 0; i < 3; i++) t.at(g0 + .5 + i * .85, .3, -.5, 0, () => t.screen(0, 0, 0, 0, pick([0x7fd0f0, 0xf0b04a, 0x7fe0a0]))) }
  else if (kind === 'hogar') { t.box('tela', .7, .01, -1.6, 2, .42, .85, 0x5f8a86); t.box('tela', .7, .42, -1.95, 2, .45, .2, 0x5f8a86); for (const s of [-1, 1]) t.box('tela', .7 + s, 0, -1.6, .2, .62, .85, 0x55807c); for (const [s, c] of [[-.6, 0xe0a030], [.5, 0xc8452f]]) t.box('tela', .7 + s, .44, -1.75, .4, .36, .14, c); t.rod('metal', [-.7, 0, -1.8], [-.7, 1.5, -1.8], .015, 0x8d7443, 5); t.lathe('luz', -.7, 1.45, -1.8, [[.22, 0], [.13, .28]], 0xffe2a8, 12); for (let i = 0; i < 4; i++) t.lathe('liso', g0 + .4 + i * .65, .3, -.5, [[.1, 0], [.18, .16], [.09, .36 + .1 * (i % 2)], [.12, .44 + .1 * (i % 2)]], pick(C), 12); t.sign(.7, 1.9, -D + .02, 1.2, .8, (g, a, b) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, a, b); g.fillStyle = '#c8653a'; g.beginPath(); g.arc(a * .65, b * .4, b * .2, 0, 7); g.fill(); g.fillStyle = '#2f6b78'; g.fillRect(0, b * .62, a, b * .38) }, { px: 90 }) }
  else { shelf((y, x) => { t.lathe(kind === 'perfume' ? 'cristal' : 'liso', x, y, -D + .2, kind === 'perfume' ? [[.05, 0], [.055, .12], [.02, .14], [.02, .18]] : [[.05, 0], [.07, .02], [.07, .16], [0, .17]], pick(C), 8); if (kind === 'perfume') t.lathe('liso', x, y, -D + .2, [[.04, 0], [.045, .09], [0, .09]], pick([0xe8c27a, 0xd98aa0, 0x9fb8d8]), 7); return .2 }); for (let i = 0; i < 5; i++) { const x = g0 + .35 + i * .55, y = .55 + .18 * (i % 2); t.lathe('liso', x, .3, -.45, [[.15, 0], [.15, y - .3], [0, y - .3]], 0xf6f3ea, 12); if (kind === 'relojes') { t.lathe('metal', x, y, -.45, [[.03, 0], [.03, .1]], 0xc49b48, 6); t.at(x, y + .19, -.45, 0, () => t.box('metal', 0, -.08, 0, .15, .16, .03, pick([0xc49b48, 0xc4cacb]))) } else t.lathe('liso', x, y, -.45, [[.07, 0], [.08, .16], [.02, .19], [.03, .25], [0, .26]], pick([0xe8c27a, 0xd98aa0, 0x9a7fc0]), 10) } }
}

addRoom({
  id: 'galeria', name: 'el centro comercial',
  door: { x: -1098.5, z: -311.9 }, start: { x: 0, z: -1.7, yaw: 0 }, exit: { x: 0, z: -1, r: 1.3 },
  floor(x, z, y) {
    if (abs(x - 1.15) < .95 && z < F0 && z > F1) return y > UP - .5 && z < F1 + .4 ? UP : ramp(z, F0, F1, 0, UP);
    return y > 3.2 && (abs(x) > EDGE - .1 || z < F1 && z > F1 - 3.4 || z < L + 5) ? UP : y > 3.2 ? UP - 1 : 0
  },
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 1.63, ambient: 2.05, night: .7, ground: 0xcfc8bb });
    const white = 0xf4f0e6, steel = 0xb4bcbe, rail = { glass: true, col: steel, hand: 0xc8cecf };
    t.sunlit(-EDGE, EDGE, L, 0);
    t.slab('marmol', -W, W, L, 0, 0, 0xeee4d2); for (let i = 0; i < 6; i++) t.slab('marmol', -1.6, 1.6, -5.2 - i * 6, -4.2 - i * 6, .006, 0xb9785a); for (const s of [-1, 1]) t.slab('marmol', s * 4 - .12, s * 4 + .12, L, 0, .006, 0x8a5a44);
    t.at(0, 0, 0, PI, () => { t.panel('yeso', -W, -1.6, 0, H, 0, white); t.panel('yeso', 1.6, W, 0, H, 0, white); t.panel('yeso', -1.6, 1.6, 2.7, H, 0, white, { low: 1 }); t.door(3.2, 2.7, { glass: true, frame: 0x8f999c }); t.solid(0, -.1, W * 2, .3); t.sign(0, 3.05, .05, 1.5, .28, 'SALIDA', { back: '#0f7a43', ink: '#fff', px: 130 }); t.sign(0, 6.2, .04, 6.4, 1.1, 'PLAZA DE ANDALUCÍA', { back: '#c8452f', ink: '#fff6e6', px: 256 }) });
    t.walls('yeso', -W, W, L, 0, H, white, { sides: 'n' });
    // ---- shops, eight a floor, and the galleries in front of the upper ones ----
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) for (const f of [0, 1]) {
        const z = -2.6 - i * 4.55; 
        t.at(s * W, f * UP, z, -s * PI / 2, () => shop(t, 4.55, SHOPS[(i * 2 + (s > 0) + f * 7) % 16], i * 4 + f * 2 + (s > 0) + 1, 3.95))
      }
      t.at(s * W, 0, 0, -s * PI / 2, () => { for (const [a, b] of [[0, .33], [36.72, -L]]) { const q = s > 0 ? [-b, -a] : [a, b]; t.panel('yeso', ...q, 0, H, 0, white); t.solid((q[0] + q[1]) / 2, -.1, b - a, .3, 0, H) } });
      t.box('yeso', s * (EDGE + W) / 2, UP - .36, L / 2, W - EDGE, .34, -L, white, { skip: '+y' }); t.slab('marmol', s < 0 ? -W : EDGE, s < 0 ? -EDGE : W, L, 0, UP, 0xeadfcb); t.box('liso', s * EDGE, UP - .42, L / 2, .1, .5, -L, 0xc8452f, { skip: '' });
      const open = [[0, F1], [F1 - 3.4, L + 5]]; for (const [a, b] of open) t.rail([[s * EDGE, UP, a], [s * EDGE, UP, b]], rail);
      for (const z of [-4.8, -9.35, -13.9, -23, -27.5]) { t.shade(s * 4.75, z, 1.4, 1.4); t.lathe('liso', s * 4.75, 0, z, [[.25, 0], [.25, .25], [.2, .28], [.2, H - .3]], 0xf7f4ec, 14); t.solid(s * 4.75, z, .42, .42, 0, 9) }
      for (let z = -3; z > L; z -= 4.55) { t.light4(s * 5.9, UP - .37, z, .3, 1.2); t.light4(s * 5.9, H - .75, z, .3, 1.2) }
      t.box('yeso', s * (EDGE + W) / 2, H - .72, L / 2, W - EDGE, .3, -L, white, { skip: '+y' })
    }
    for (const [a, b] of [[F1, F1 - 3.4], [L + 5, L]]) { t.box('yeso', 0, UP - .36, (a + b) / 2, EDGE * 2, .34, a - b, white, { skip: '+y' }); t.slab('marmol', -EDGE, EDGE, b, a, UP, 0xeadfcb) }
    t.rail([[-EDGE, UP, F1], [.15, UP, F1]], rail); t.rail([[2.15, UP, F1], [EDGE, UP, F1]], rail); t.rail([[-EDGE, UP, F1 - 3.4], [EDGE, UP, F1 - 3.4]], rail); t.rail([[-EDGE, UP, L + 5], [EDGE, UP, L + 5]], rail);
    for (const z of [F1, F1 - 3.4, L + 5]) t.box('liso', 0, UP - .42, z, EDGE * 2, .5, .1, 0xc8452f, { skip: '' });
    // ---- glazed roof ----
    const roof = a => [-EDGE * cos(a * PI), H - .75 + 1.5 * sin(a * PI)];
    t.sheet('cielo', (a, b) => [...roof(a), L * b], 12, 1, 0xf4fbff, { flip: true });
    t.sheet('liso', (a, b) => [EDGE * (a * 2 - 1), H - .75 + 1.5 * sin(Math.acos(1 - 2 * a)) * b, L], 14, 1, white);
    for (let i = 0; i <= 16; i++) { const z = L * i / 16; for (let k = 0; k < 8; k++) { const a = roof(k / 8), b = roof((k + 1) / 8); t.rod('liso', [a[0], a[1], z], [b[0], b[1], z], i % 4 ? .035 : .08, 0xe3e6e4, 4) } } for (let k = 1; k < 8; k++) { const a = roof(k / 8); t.rod('liso', [...a, 0], [...a, L], .03, 0xe3e6e4, 4) }
    for (let i = 0; i < 6; i++) t.windows.push([[-2.2, -3 - i * 6], [2.2, -3 - i * 6], [2.2, -7 - i * 6], [-2.2, -7 - i * 6]].map(([x, z]) => t.point(x, H + .5, z)).concat(t.point(0, -1, 0)));
    // ---- stair and escalator up to the bridge ----
    const n = 26, run = (F0 - F1) / n, D = F0 - F1;
    t.at(1.15, 0, F0, 0, () => { t.steps(0, 0, 1.8, n, UP / n, run, { m: 'marmol', col: 0xe9dcc6 }); for (const s of [-1, 1]) { t.rail([[s * .95, .05, 0], [s * .95, UP, -D]], rail); for (const f of [1, -1]) { const q = [[s * .95, -.1, 0], [s * .95, UP - .35, -D], [s * .95, UP + .05, -D], [s * .95, .22, 0]]; t.quad('liso', ...(f > 0 ? q : q.reverse()), 0xc8452f) } } t.quad('yeso', [-.95, -.1, 0], [.95, -.1, 0], [.95, UP - .3, -D], [-.95, UP - .3, -D], white); t.quad('yeso', [.95, -.1, 0], [-.95, -.1, 0], [-.95, UP - .3, -D], [.95, UP - .3, -D], white, null, [.6, .6, .7, .7]) });
    t.at(-1.15, 0, F0, 0, () => { for (let i = 0; i < n; i++) t.box('metal', 0, i * UP / n - .1, -(i + .5) * run, .9, .2, run, i % 2 ? 0x4a5256 : 0x565f63); for (const s of [-.56, .56]) for (const f of [1, -1]) { const q = [[s, -.15, .5], [s, UP - .15, -D], [s, UP + .85, -D], [s, .95, .3]]; t.quad('metal', ...(f > 0 ? q : q.reverse()), 0xaab1b3) } for (const s of [-.56, .56]) t.rod('liso', [s, 1, .35], [s, UP + .92, -D], .05, 0x1f2325, 6); t.solid(0, -D / 2 + .2, 1.2, D + .6, 0, 9) });
    for (let k = 0; k < 5; k++) t.solid(1.15, F0 - 2.6 - k * 1.02, 1.9, 1, 0, UP * (2 + k) / 7.5 - .5);
    // ---- the walk: fountain, benches, kiosk, directory ----
    t.at(0, 0, -25.4, 0, () => { t.shade(0, 0, 5, 5); t.lathe('marmol', 0, 0, 0, [[1.7, 0], [1.75, .42], [1.5, .42], [1.45, .3]], 0xe9dcc6, 20); t.lathe('liso', 0, .33, 0, [[1.46, 0], [0, .005]], 0x5fa8bc, 20); t.lathe('marmol', 0, .2, 0, [[.25, 0], [.14, .3], [.14, .8], [.75, 1], [.8, 1.08], [.6, 1.05], [0, 1.02]], 0xe9dcc6, 16); t.lathe('liso', 0, 1.24, 0, [[.62, 0], [0, .005]], 0x7fc0d0, 16); for (let i = 0; i < 12; i++) { const a = i * PI / 6; for (let k = 0; k < 4; k++) { const p = q => [cos(a) * (.1 + q * .6), 1.3 + 1.7 * q * (1 - q) * 1.4, sin(a) * (.1 + q * .6)]; t.rod('cristal', p(k / 4), p((k + 1) / 4), .015, 0xe8f8ff, 4) } } t.solid(0, 0, 3.2, 3.2, 0, .5) });
    for (const [x, z] of [[-2.6, -21.7], [2.6, -21.7], [-2.6, -29.2], [2.6, -29.2], [-2.9, -4.8], [2.9, -4.8]]) { t.bench(x, z, 1.7, { wood: 0x9a6b40 }); t.plant(x + Math.sign(x) * 1.15, z, { h: 2, pot: 0xc8452f }) }
    t.at(0, 0, -34.2, 0, () => { t.counter(0, 0, 3.4, { front: 0x2f6b78, band: 0xffd36a }); t.box('madera', 0, 0, -1.6, 3.6, 2.2, .4, 0x7a4f2c); for (const y of [1.2, 1.65]) for (let i = 0; i < 12; i++) t.lathe('liso', -1.5 + i * .27, y, -1.36, [[.045, 0], [.045, .16], [.018, .22], [.018, .27]], [0x3f6b2f, 0x7d2f22, 0xe0b52c][i % 3], 6); t.box('liso', 0, 2.5, -.4, 3.8, .5, 2.4, 0x2f6b78, { skip: '' }); t.sign(0, 2.75, .81, 3.4, .42, 'CAFETERÍA EL RECREO', { back: '#2f6b78', ink: '#ffd36a', px: 256 }); for (const s of [-1.8, 1.8]) t.box('metal', s, 0, .7, .06, 2.5, .06, steel); t.box('metal', 1, 1.05, -.1, .6, .42, .4, 0xc4cacb); t.solid(0, -1.6, 3.6, .4) });
    for (const x of [-2.7, 2.7]) { t.lathe('metal', x, 0, -32, [[.24, 0], [.03, .04], [.03, .7]], 0x7d8587, 10); t.lathe('madera', x, .7, -32, [[.36, 0], [.36, .04], [0, .04]], 0xb98a5a, 14); t.solid(x, -32, .5, .5, 0, .8); for (const a of [.7, 3.8]) t.chair(x + .65 * sin(a), -32 + .65 * cos(a), a + PI, { col: 0x2f6b78 }) }
    t.at(-3.1, 0, -7.6, .5, () => { t.shade(0, 0, 1, .7); t.box('metal', 0, 0, 0, .95, 2, .14, 0x2b3036); t.sign(0, 1.15, .075, .84, 1.5, (g, w, h) => { g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8452f'; g.fillRect(0, 0, w, h * .1); g.fillStyle = '#fff'; g.font = `800 ${h * .055}px Verdana`; g.fillText('ESTÁS AQUÍ', w * .06, h * .068); SHOPS.forEach(([n], i) => { const y = h * (.15 + i * .052); g.fillStyle = i < 8 ? '#c8452f' : '#2f6b78'; g.fillRect(w * .05, y - 6, 7, 7); g.fillStyle = '#333'; g.font = `600 ${h * .032}px Verdana`; g.fillText(n, w * .13, y, w * .6); g.fillText(i < 8 ? '0' : '1', w * .88, y) }) }, { px: 150 }); t.solid(0, 0, .95, .3, 0, 2) });
    kit.spot(-2.7, -6.7, 1.2, 'Mirar el directorio', () => notice('Dieciséis tiendas, dos plantas y ningún baño cerca'));
    kit.spot(0, -23.1, 1.1, 'Tirar una moneda', () => notice(['Deseo pedido · Que afloje el levante', 'Deseo pedido · Que no llegue otra multa', 'Rebotó en el borde · No cuenta'][floor(Math.random() * 3)]));
    kit.spot(0, -33, 1.1, 'Pedir un café', () => notice('Un manchado con churros · Hoy no cobran a quien sonríe'));
    t.lamp(0, 5.5, -8, 0xffe9c8, 26, 20); t.lamp(0, 5.5, -27, 0xffe9c8, 26, 20);
    // ---- people ----
    t.person('office', -.8, -34.9, PI); t.person('phone', 2.2, -21.6, PI, { sit: .44 }); t.person('dockworker', -2.9, -4.7, PI, { sit: .44 }); t.person('football', 2.1, -26.6, -1.2);
    t.person('student', 3.2, -8, 0, { walk: [[3.2, -3.4, 2], [3.4, -19.5, 4], [3.2, -28, 2], [3.4, -19.5, 0]] }); t.person('traveller', -3.3, -14, 0, { walk: [[-3.3, -10, 3], [-3.3, -28, 5]], speed: .9 });
    t.person('office', 6, -14, 0, { y: UP, walk: [[6, -4, 4], [6, -30, 4]], speed: .85 }); t.person('trolley', -6, -20, 0, { y: UP, walk: [[-6, -28, 5], [-6, -6, 3]], speed: .8 }); t.person('jacket', -1.6, F1 - .5, .1, { y: UP });
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
