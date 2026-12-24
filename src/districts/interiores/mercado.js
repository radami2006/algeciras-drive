import { addRoom } from '../../play/rooms.js';
import { workshop, notice, random } from './piezas.js';

// Mercado Ingeniero Torroja (Eduardo Torroja and Manuel Sánchez Arcas, 1935):
// a thin spherical shell on eight supports, cut by eight cylindrical visors,
// with an octagonal skylight of precast concrete triangles. The measures are
// those of the shell drawn in caridad.js, so inside and outside agree.
//   https://www.mercasa.es/wp-content/uploads/2022/05/10_Mercado_Ingeniero_Torroja_de_Algeciras.pdf
//   https://www.ietcc.csic.es/wp-content/uploads/2019/05/4-algeciras.pdf
//   https://www.andalucia.org/en/algeciras-cultural-tourism-mercado-de-abastos-ingeniero-torroja
// Approximate: rise of the visors, lattice of the skylight and the plan of stalls. Every trader is invented.
const { PI, cos, sin, tan, sqrt, max, min, hypot, floor } = Math;
const R = 44.1, RP = 23.81, SPRING = 4.75, WALL = 22, LIGHT = 5.2, HALF = RP * sin(PI / 8), E = PI / 4;
const cap = r => SPRING + sqrt(R * R - r * r) - sqrt(R * R - RP * RP);
const visor = s => SPRING + 1.6 * max(0, 1 - (s / HALF) ** 2);
// Inner face of the shell, and its bay angle measured from the middle of a side.
const bayOf = q => { const m = ((q + E / 2) % E + E) % E - E / 2; return m };
const shell = (r, q) => max(cap(min(r, RP)), visor(r * sin(bayOf(q))) );

const GOODS = {
  fruta: [0xd8432f, 0xe99a22, 0x6f9a35, 0xe9d24a, 0x8d3a5f, 0xf0c63a], verdura: [0x3f7a2c, 0xb8342a, 0xe07a28, 0x86a84a, 0x5a2f5c, 0xe9e4c8]
};
const STALLS = [
  ['FRUTAS LA MAREA', '#2f7a45', '#fff6d8', 'fruta'], ['PESCADOS BOQUERÓN AZUL', '#1b5f7c', '#ffffff', 'pescado'],
  ['ESPECIAS LUNA DE ZOCO', '#8a3f1c', '#ffe3a3', 'especias'], ['ACEITUNAS TÍA REMEDIOS', '#5b6b22', '#fff7d6', 'aceitunas'],
  ['PANADERÍA MIGA Y SAL', '#b5762b', '#fff7e6', 'pan'], ['CARNES LOS ALCORNOQUES', '#8f2730', '#fff0e4', 'carne'],
  ['FLORES LEVANTERA', '#b23e6c', '#fff3f7', 'flores'], ['VERDURAS HUERTA DEL PALMONES', '#3d6d2c', '#f7ffe4', 'verdura'],
  ['MARISCOS PROA NORTE', '#174a66', '#d9f4ff', 'pescado'], ['QUESOS SIERRA BAJA', '#c79a2a', '#3a2a12', 'queso']
];

// One stall, w wide, its counter towards +z and its keeper behind.
function stall(t, w, [name, back, ink, kind], seed) {
  const rnd = random(seed * 977 + 5), hue = Number('0x' + back.slice(1)), pick = a => a[floor(rnd() * a.length)];
  t.shade(0, 0, w + .6, 3.4);
  // Back and side partitions, tiled to head height.
  t.box('azulejo', 0, 0, -1.35, w, 2.5, .1, 0xf3f1ea); t.solid(0, -1.35, w, .12);
  for (const s of [-1, 1]) { t.box('azulejo', s * (w / 2 - .05), 0, -.75, .1, 1.5, 1.3, 0xf3f1ea); t.box('metal', s * (w / 2 - .06), 0, .42, .06, 2.62, .06, 0xb9bfbd) }
  t.box('liso', 0, 2.5, .42, w, .55, .08, hue); t.sign(0, 2.775, .465, w - .2, .46, name, { back, ink, px: 250 });
  // Striped awning.
  for (let i = 0, n = Math.round(w / .4); i < n; i++) { const a = -w / 2 + i * w / n, b = a + w / n, c = i % 2 ? 0xf6f1e4 : hue; t.quad('liso', [a, 2.5, 1], [b, 2.5, 1], [b, 3.05, .44], [a, 3.05, .44], c); t.quad('liso', [b, 2.49, 1], [a, 2.49, 1], [a, 3.04, .44], [b, 3.04, .44], c, null, [.7, .7, .6, .6]); t.quad('liso', [a, 2.36, 1.005], [b, 2.36, 1.005], [b, 2.5, 1], [a, 2.5, 1], c) }
  t.box('luz', 0, 2.44, .3, w - .5, .04, .05, 0xfff3d0);
  // Counter and its sloping display.
  t.box('azulejo', 0, .1, .1, w - .1, .72, .9, 0xffffff); t.box('liso', 0, 0, .1, w - .16, .1, .84, 0x4c5355); t.box('liso', 0, .5, .555, w - .1, .1, .02, hue);
  t.solid(0, .1, w, .95, 0, 1.1);
  const P = (x, d) => [x, .86 + d * .28, .56 - d * .92], flat = kind === 'pescado' || kind === 'carne' || kind === 'queso';
  t.quad(flat ? 'marmol' : 'madera', P(-w / 2 + .06, 0), P(w / 2 - .06, 0), P(w / 2 - .06, 1), P(-w / 2 + .06, 1), flat ? 0xf1f4f4 : 0x9a7446);
  t.box('marmol', 0, .8, .56, w - .06, .07, .05, 0xeef0ee);
  const cols = max(3, Math.round(w / .62)), cw = (w - .2) / cols, X = c => -w / 2 + .1 + (c + .5) * cw;
  const price = (x, d, k) => { const p = P(x, d); t.at(p[0], p[1] + .17, p[2] + .02, 0, () => { t.box('liso', 0, -.12, -.008, .012, .1, .008, 0x555555); t.sign(0, 0, 0, .19, .12, (g, W, H) => { g.fillStyle = '#fffbe2'; g.fillRect(0, 0, W, H); g.fillStyle = '#b3261c'; g.font = `800 ${H * .7}px Verdana`; g.textAlign = 'center'; g.fillText(k, W / 2, H * .77) }, { px: 40, lit: false }) }) };
  const crate = (x, d, col) => {
    const p = P(x, d + .16), a = cw - .07;
    t.at(p[0], p[1] - .02, p[2], 0, () => {
      for (const s of [-1, 1]) t.box('madera', 0, 0, s * .19, a, .12, .018, 0xc79a5e, { skip: '-y' }), t.box('madera', s * a / 2, 0, 0, .018, .12, .38, 0xc79a5e);
      const q = .05 + rnd() * .022, nx = floor(a / q / 2), nz = floor(.38 / q / 2);
      t.box('liso', 0, .02, 0, a - .02, .08, .36, col, { foot: .5, skip: '-y-x+x-z+z' });
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) t.lathe('liso', (i - (nx - 1) / 2) * q * 2 + rnd() * .01, .1 + rnd() * .03, (j - (nz - 1) / 2) * q * 2, [[q, 0], [q * .75, q * .7], [0, q]], col, 5, k => .75 + .35 * k)
    })
  };
  if (GOODS[kind]) for (let c = 0; c < cols; c++) { for (const d of [0, .5]) crate(X(c), d, pick(GOODS[kind])); price(X(c), .42, (1 + rnd() * 3).toFixed(2)) }
  else if (kind === 'pescado') {
    for (let i = 0; i < cols * 14; i++) { const p = P((rnd() - .5) * (w - .3), rnd() * .96); t.box('liso', p[0], p[1] - .01, p[2], .07 + rnd() * .06, .025, .07, rnd() < .5 ? 0xffffff : 0xd6e6ee, { skip: '-y' }) }
    for (let c = 0; c < cols; c++) {
      const col = pick([0xb7c4cc, 0x8ea2b0, 0xd98a74, 0xaab7a0]), red = rnd() < .28;
      for (let k = 0; k < (red ? 16 : 7); k++) {
        const p = P(X(c) + (red ? (rnd() - .5) * cw * .7 : 0), red ? .1 + rnd() * .8 : .08 + k * .13), l = red ? .07 : cw * .42, h = red ? .02 : .035;
        t.at(p[0], p[1] + .012, p[2], (rnd() - .5) * (red ? 3 : .3), () => { const u = [0, h, 0], a = [-l, 0, 0], b = [l * .62, 0, 0], f = [0, 0, h * 1.5], e = [0, 0, -h * 1.5], q = red ? 0xe0603f : col; t.quad('liso', a, f, u, u, q); t.quad('liso', f, b, u, u, q); t.quad('liso', b, e, u, u, q); t.quad('liso', e, a, u, u, q, null, [.8, .8, .8, .8]); t.quad('liso', [b[0], .01, 0], [l, .01, h * 1.6], [l * .9, .01, 0], [l, .01, -h * 1.6], q) })
      }
      price(X(c) + cw * .3, .5, (6 + rnd() * 14).toFixed(1))
    }
  } else if (kind === 'especias') for (let c = 0; c < cols; c++) for (const d of [.18, .7]) { const p = P(X(c), d), q = pick([0xd9921e, 0xa8331c, 0xe0b52c, 0x7d8a30, 0x7a4524, 0xc9b28a]); t.lathe('tela', p[0], p[1] - .05, p[2], [[.17, 0], [.2, .1], [.22, .15], [.18, .15]], 0xd9c7a0, 9); t.lathe('liso', p[0], p[1] + .09, p[2], [[.18, 0], [.1, .11], [0, .19]], q, 9) }
  else if (kind === 'aceitunas') for (let c = 0; c < cols; c++) for (const d of [.2, .72]) { const p = P(X(c), d), q = pick([0x5f6b25, 0x3b3a24, 0x8a8a35, 0xa44a2b, 0xd8c27a]); t.lathe('liso', p[0], p[1] - .04, p[2], [[.18, 0], [.2, .17], [.18, .17], [.17, .13]], 0xf2f0e8, 10); t.lathe('liso', p[0], p[1] + .08, p[2], [[.18, 0], [0, .035]], q, 8); for (let k = 0; k < 7; k++) t.lathe('liso', p[0] + cos(k * 2.4) * .025 * k, p[1] + .1, p[2] + sin(k * 2.4) * .025 * k, [[.022, 0], [0, .03]], q, 5) }
  else if (kind === 'pan') for (let c = 0; c < cols; c++) for (const d of [.1, .4, .7]) { const p = P(X(c), d); t.at(p[0], p[1], p[2], 0, () => { t.box('madera', 0, 0, 0, cw - .06, .03, .24, 0xb98a55); const long = rnd() < .5; for (let k = 0; k < (long ? 3 : 2); k++) t.at(long ? 0 : (k - .5) * cw * .42, .03, long ? (k - 1) * .075 : 0, 0, () => t.sheet('liso', (a, b) => { const l = long ? cw * .42 : cw * .19, q = b * PI, s = sin(a * PI) ** .5; return [(a - .5) * 2 * l, sin(q) * s * (long ? .055 : .1), cos(q) * s * (long ? .036 : .1)] }, 5, 4, pick([0xc98a45, 0xb87334, 0xe0b06c]))) }) }
  else if (kind === 'queso') for (let c = 0; c < cols; c++) for (const d of [.2, .7]) { const p = P(X(c), d), n = 1 + floor(rnd() * 3); for (let k = 0; k < n; k++) t.lathe('liso', p[0], p[1] - .03 + k * .1, p[2], [[.16, 0], [.17, .05], [.16, .095], [0, .095]], pick([0xe8c65a, 0xf1e3b4, 0xc98a3a, 0x8a6a3a]), 12) }
  else if (kind === 'carne') {
    for (let c = 0; c < cols; c++) for (const d of [.1, .38, .66]) { const p = P(X(c), d); t.box('liso', p[0], p[1] - .02, p[2], cw - .08, .03, .22, 0xf3f3f0); for (let k = 0; k < 3; k++) t.box('liso', p[0] + (k - 1) * cw * .27, p[1] + .01, p[2], cw * .22, .05, .17, pick([0xa93a3a, 0xc25a50, 0xd98f84, 0x8a2c2e])) }
    t.rod('metal', [-w / 2 + .1, 2.3, -.5], [w / 2 - .1, 2.3, -.5], .015, 0xc9cccc);
    for (let i = 0, n = floor(w / .3); i < n; i++) { const x = -w / 2 + .25 + i * .3; if (i % 3) t.lathe('liso', x, 1.55, -.5, [[0, 0], [.09, .1], [.1, .3], [.045, .55], [.03, .72], [0, .73]], 0x7c4326, 8); else for (const s of [-.05, .05]) t.rod('liso', [x + s, 1.75, -.5], [x, 2.28, -.5], .022, 0x8f2c22, 5) }
    t.quad('cristal', [-w / 2 + .1, .92, .56], [w / 2 - .1, .92, .56], [w / 2 - .1, 1.36, .3], [-w / 2 + .1, 1.36, .3], 0xcfe6ea)
  } else if (kind === 'flores') for (let i = 0; i < cols * 3; i++) {
    const p = i < cols * 2 ? P(X(i % cols), i < cols ? .16 : .66) : [X(i % cols), 0, .95], q = pick([0xe04a7a, 0xf2c230, 0xffffff, 0x9a5fc0, 0xe8632f, 0xc22a3a]);
    t.lathe('liso', p[0], p[1], p[2], [[.09, 0], [.13, .25], [.11, .25], [.1, .2], [0, .2]], 0x7f8d90, 8);
    for (let k = 0; k < 9; k++) { const a = k * 2.4, o = .03 + .015 * k, h = .42 + rnd() * .12, e = [p[0] + cos(a) * o, p[1] + h, p[2] + sin(a) * o]; t.rod('liso', [p[0] + cos(a) * o * .4, p[1] + .2, p[2] + sin(a) * o * .4], e, .006, 0x3f7a45, 3); t.lathe('liso', ...e, [[0, -.02], [.042, .02], [0, .05]], q, 5) }
  }
  // Scales, paper roll, knife rack and shelves behind.
  const sx = w / 2 - .45;
  t.box('metal', sx, 1.13, -.42, .3, .1, .26, 0xd5d9d8); t.lathe('metal', sx, 1.23, -.42, [[.04, 0], [.04, .05], [.17, .08], [.18, .1]], 0xe6e8e6, 12); t.box('metal', sx, 1.23, -.55, .06, .34, .03, 0xc9cdcc); t.box('luz', sx, 1.5, -.53, .2, .09, .02, 0x8fe0a0);
  for (const y of [1.55, 2]) { t.box('madera', 0, y, -1.2, w - .5, .035, .24, 0x9d7747); for (let i = 0, n = floor(w / .26); i < n; i++) if (rnd() < .75) { const x = -w / 2 + .4 + i * .24; if (x < w / 2 - .35) t.lathe('liso', x, y + .035, -1.2, [[.055, 0], [.06, .13], [.035, .18], [.035, .22], [0, .22]], pick([0xc9a24a, 0x7d2f22, 0x4f6b2f, 0xe7dfc8, 0x3a5a6a]), 7) } }
}

addRoom({
  id: 'mercado', name: 'el Mercado Torroja',
  door: { x: -492.6, z: 90.1 }, start: { x: 0, z: 20.2, yaw: 0 }, exit: { x: 0, z: 21, r: 1.35 },
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI + .323, ambient: 2.15, night: .42, ground: 0xd6d0c2 });
    t.sunlit(-20, 20, -20, 20);
    // ---- floor and shell ----
    t.sheet('terrazo', (a, b) => { const q = (1 - a) * 2 * PI, r = b * WALL / cos(bayOf(q)); return [r * sin(q), 0, r * cos(q)] }, 64, 6, 0xd9d5c8, { uv: (a, b, p) => [p[0] / 1.6, p[2] / 1.6] });
    const white = 0xf3f1ea;
    t.sheet('hormigon', (a, b) => { const q = a * 2 * PI, r = LIGHT / cos(bayOf(q)) * (1 - b) + b * WALL / cos(bayOf(q)); return [r * sin(q), shell(r, q), r * cos(q)] }, 128, 18, white,
      { uv: (a, b) => [a * 36, b * 5.2], shade: (a, b) => 1.02 - .2 * b * b });
    // Shadow gaps that mark the groins: ribs from each support, fading into the cap.
    for (let k = 0; k < 8; k++) {
      const yaw = k * E, q = yaw + E / 2;
      // Support, thicker towards the top, with its bracket under the shell.
      t.at(0, 0, 0, q, () => {
        t.shade(0, 22.9, 2.4, 2.4);
        t.box('hormigon', 0, 0, 23, .95, 4.75, 1.1, 0xe4e1d8); t.solid(0, 22.9, 1.2, 1.4);
        t.box('liso', 0, 0, 22.95, 1.05, .35, 1.2, 0x4f6a72)
      });
      t.at(0, 0, 0, yaw, () => t.at(0, 0, WALL, PI, () => {
        const L = HALF - .45, door = k % 2 === 0, H = 3.15;
        for (const s of [-1, 1]) {
          const a = door ? 1.75 : 0;
          t.panel('ladrillo', s < 0 ? -L : a, s < 0 ? -a : L, 0, H, 0, 0xa8604a, { top: 1 }); t.solid(s * (a + L) / 2, -.1, L - a, .3);
          t.box('azulejo', s * (a + L) / 2, 0, .02, L - a, 1.1, .04, 0xdfe9e6); t.box('liso', s * (a + L) / 2, 1.1, .03, L - a, .06, .07, 0x2c6470)
        }
        t.box('liso', 0, H, 0, L * 2 + .6, .5, .3, 0xeceae2, { skip: '' });
        // Fan of glass between the lintel and the shell.
        const top = x => shell(hypot(x, WALL), Math.atan2(x, WALL)) + .02, n = 22;
        for (let i = 0; i < n; i++) {
          const a = -L + i * 2 * L / n, b = a + 2 * L / n, y = H + .5;
          if (min(top(a), top(b)) > y) t.quad('cielo', [a, y, -.05], [b, y, -.05], [b, top(b), -.05], [a, top(a), -.05], 0xe6f1f4);
          t.box('liso', a, y, 0, .05, max(0, top(a) - y), .07, 0x54707a)
        }
        t.windows.push([[-L, H + .5], [L, H + .5], [L * .5, 5.7], [-L * .5, 5.7]].map(([x, y]) => t.point(x, y, 0)).concat(t.point(0, 0, 1).sub(t.point(0, 0, 0))));
        if (door) {
          // Folding leaves standing open, the street beyond in full light.
          t.quad('fuera', [-1.75, 0, -.9], [1.75, 0, -.9], [1.75, H, -.9], [-1.75, H, -.9], 0xe9e4d4); t.quad('fuera', [-1.75, 0, -.88], [1.75, 0, -.88], [1.75, 1.15, -.88], [-1.75, 1.15, -.88], 0xc9bfa8);
          t.quad('fuera', [-1.2, .9, -.87], [1.6, .9, -.87], [1.6, 2.3, -.87], [-1.2, 2.3, -.87], 0xd9c3a0); for (const x of [-.8, 0, .8, 1.3]) t.quad('fuera', [x - .14, 1.35, -.86], [x + .14, 1.35, -.86], [x + .14, 1.95, -.86], [x - .14, 1.95, -.86], 0x7fa0a8);
          for (const s of [-1, 1]) { t.box('liso', s * 1.78, 0, -.45, .1, H, .9, 0x2c6470); t.box('metal', s * 1.72, 1, .1, .05, 1, .05, 0xd9b45a) }
          t.solid(0, -.75, 3.6, .3); t.box('liso', 0, H - .55, -.4, 3.5, .06, .9, 0x2c6470);
          t.sign(0, H + .25, .16, 2.2, .34, k ? ['', '', 'CALLE CASTELAR', '', 'PLAZA', '', 'PLAZA NTRA. SRA. DE LA PALMA'][k] || 'SALIDA' : 'SALIDA', { back: '#2c6470', ink: '#fff', px: 220 })
        }
      }))
    }
    // ---- skylight ----
    const ring = (r, y, k) => { const q = k * E / 2, c = r / cos(bayOf(q)) * cos(E / 2); return [c * sin(q), y, c * cos(q)] };
    const y0 = cap(LIGHT), C = 0xe9e7df, beam = (a, b, r = .075) => t.rod('liso', a, b, r, C, 4);
    for (let i = 0; i < 16; i++) {
      const a = ring(LIGHT + .42, y0 - .25, i), b = ring(LIGHT + .42, y0 - .25, i + 1), a1 = ring(LIGHT + .42, y0 + .5, i), b1 = ring(LIGHT + .42, y0 + .5, i + 1);
      t.quad('liso', b, a, a1, b1, C); t.quad('liso', a, b, a1, b1, C); beam(a, b, .13)
    }
    // Three rings of triangles rising to the crown, glass above them.
    const lat = [[5.62, y0 + .3, 16, 0], [3.9, y0 + 1, 16, .5], [2.1, y0 + 1.5, 8, 0], [0, y0 + 1.75, 8, 0]].map(([r, y, n, o]) => (i => { const q = (i + o) * 2 * PI / n; return [r * sin(q), y, r * cos(q)] }));
    for (let i = 0; i < 16; i++) { beam(lat[0](i), lat[0](i + 1)); beam(lat[0](i), lat[1](i)); beam(lat[0](i + 1), lat[1](i)); beam(lat[1](i), lat[1](i + 1)) }
    for (let i = 0; i < 8; i++) { beam(lat[2](i), lat[2](i + 1)); beam(lat[2](i), lat[1](2 * i)); beam(lat[2](i), lat[1](2 * i - 1 + 16)); beam(lat[2](i), lat[1](2 * i + .5)); beam(lat[2](i), lat[3](0)) }
    t.sheet('cielo', (a, b) => [6 * b * sin(a * 2 * PI), y0 + 1.85 - 1.5 * b * b, 6 * b * cos(a * 2 * PI)], 24, 3, 0xffffff);
    t.windows.push([[-3.6, 3.6], [3.6, 3.6], [3.6, -3.6], [-3.6, -3.6]].map(([x, z]) => t.point(x, y0, z)).concat(t.point(0, -1, 0)));
    // ---- stalls: against the walls, an inner ring of islands and the bar ----
    const at = (yaw, r, face, f) => t.at(r * sin(yaw), 0, r * cos(yaw), yaw + (face ? 0 : PI), f);
    let n = 0;
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) at(k * E + s * .245, 19.7, false, () => stall(t, 4.2, STALLS[n % 10], ++n));
    for (let k = 0; k < 8; k++) at((k + .5) * E, 11.2, true, () => stall(t, 5.2, STALLS[(k * 3 + 4) % 10], ++n + 7));
    // Hanging lamps along both walks.
    for (let k = 0; k < 16; k++) { const q = (k + .5) * E / 2, x = 14.8 * sin(q), z = 14.8 * cos(q); t.rod('liso', [x, 4.3, z], [x, cap(14.8), z], .012, 0x50585a, 3); t.lathe('liso', x, 4.05, z, [[.3, 0], [.1, .22], [.04, .3]], 0x2c6470, 10); t.lathe('luz', x, 4.02, z, [[0, 0], [.2, .02], [.14, .08]], 0xffeec2, 8) }
    // Bar La Linterna under the skylight.
    for (let k = 0; k < 8; k++) at(k * E, 2.7, true, () => { if (k === 4) return; t.box('azulejo', 0, 0, 0, 2.35, 1.02, .4, 0x2f7d86); t.box('marmol', 0, 1.02, .04, 2.6, .06, .62, 0xf1efe8); t.box('liso', 0, .16, .3, 2.3, .04, .04, 0xd0a84a); t.solid(0, 0, 2.5, .6, 0, 1.1); if (k % 2) for (const s of [-.6, .3]) { t.lathe('metal', s, 0, .85, [[.17, 0], [.03, .04], [.03, .68], [.16, .7], [.17, .76], [0, .78]], 0xb7bcbb, 10); t.lathe('liso', s, .76, .85, [[.17, 0], [0, .03]], 0x9a3b2a, 10) } });
    for (let k = 0; k < 4; k++) { const q = (k + .5) * PI / 2; t.lathe('metal', 2.3 * sin(q), 1.08, 2.3 * cos(q), [[.05, 0], [.05, 1.62]], 0xd0a84a, 8) }
    t.lathe('liso', 0, 2.7, 0, [[0, 0], [3.1, .01], [3.1, .5], [2.2, .8], [0, .85]], 0x143c47, 8);
    for (let k = 0; k < 8; k++) at((k + .5) * E, 2.875, true, () => t.sign(0, 2.95, .02, 2.1, .36, 'BAR LA LINTERNA', { back: '#143c47', ink: '#ffd98a', px: 200 }));
    t.box('metal', 0, 0, 0, .9, 1.9, .9, 0xc9cdcb); t.box('metal', 0, 1.02, .52, .8, .45, .3, 0xb2302a); for (const s of [-.24, 0, .24]) t.rod('metal', [s, 1.2, .72], [s, 1.12, .84], .02, 0x222222); t.solid(0, 0, 1, 1);
    for (let i = 0; i < 26; i++) { const a = i * 2 * PI / 26; t.lathe('liso', .36 * cos(a), 1.9, .36 * sin(a), [[.035, 0], [.035, .2], [.012, .26], [.012, .32], [0, .32]], [0x4f6b2f, 0x7d2f22, 0xd9b45a, 0x2f4a5a][i % 4], 6) }
    for (const [x, y] of [[-.7, 0], [-.35, 0], [.1, 0], [.6, 0]]) t.lathe('liso', x, 1.08, 2.7, [[.05, 0], [.06, .01], [.03, .015], [.035, .07], [.03, .07]], 0xf6f4ee, 8);
    // Tables, crates and a porter's cart in the walks.
    for (const [x, z] of [[-5.6, 1.9], [5.8, -1.4], [-4.9, -3.9]]) { t.shade(x, z, 1.5, 1.5); t.lathe('metal', x, 0, z, [[.25, 0], [.04, .05], [.04, .7]], 0x7d8587, 10); t.lathe('marmol', x, .7, z, [[.38, 0], [.38, .04], [0, .04]], 0xf1efe8, 16); t.solid(x, z, .6, .6, 0, .8); for (const a of [.4, 2.5, 4.6]) t.chair(x + .7 * sin(a), z + .7 * cos(a), a + PI, { col: 0x2f7d86 }) }
    t.at(15.1, 0, 3.4, .6, () => { t.shade(0, 0, 1.6, 1.1); t.box('metal', 0, .25, 0, 1.2, .05, .7, 0x6f7678); for (const a of [-.45, .45]) for (const b of [-.3, .3]) t.lathe('liso', a, 0, b, [[.09, .03], [.12, .12], [.09, .22]], 0x2b2e30, 8); for (let i = 0; i < 3; i++) t.box('madera', (i % 2) * .1 - .05, .3 + i * .27, 0, .9, .25, .55, [0xc79a5e, 0xb98a50, 0xd2a96c][i]); t.rod('metal', [-.6, .3, 0], [-.75, 1.05, 0], .02, 0x6f7678); t.solid(0, 0, 1.3, .8, 0, 1.1) });
    for (const [x, z] of [[2.6, 17.2], [-15.6, -6.4]]) t.bin(x, z, 0x2f6b52);
    t.lamp(0, 6.5, 0, 0xffdfa8, 40, 30);
    t.clock(0, 5.05, -WALL + .12, .42);
    // ---- something to do ----
    const front = (yaw, r) => [r * sin(yaw), r * cos(yaw)];
    kit.spot(0, 4.3, 1.1, 'Pedir un café', () => notice('Cortado en vaso y a la barra · Invita la casa'));
    { const [x, z] = front(.245, 18.2); kit.spot(x, z, 1.1, 'Preguntar por la pesca', () => notice(['Boquerón de la bahía, recién traído', 'Hoy hay voraz de Tarifa', 'Con levante no salió ningún barco'][floor(Math.random() * 3)])) }
    { const [x, z] = front(-.245, 18.2); kit.spot(x, z, 1.1, 'Probar una fruta', () => notice('Dulce como la primera de la temporada')) }
    // ---- people ----
    const keeper = (yaw, r, face, kind) => { const c = face ? r - .75 : r + .75; t.person(kind, c * sin(yaw), c * cos(yaw), face ? PI - yaw : -yaw) };
    keeper(.245, 19.7, false, 'flatcap'); keeper(-.245, 19.7, false, 'office'); keeper(E * .5, 11.2, true, 'fisher'); keeper(E * 7.5, 11.2, true, 'nurse'); keeper(E * 2 + .245, 19.7, false, 'flatcap'); keeper(E * 6 - .245, 19.7, false, 'office');
    t.person('traveller', 1, 1.75, PI);
    t.person('trolley', -14, 6, 0, { walk: [[-14.3, 5, 2], [-14.3, -5, 5], [-9, -12, 2], [-14.3, -5, 0]], speed: .8 });
    t.person('office', 14, 0, 0, { walk: [[14.6, -5, 4], [14.6, 1.2, 2]], speed: .85 }); t.person('elder', 6, 15.2, -.5); t.person('phone', -4.2, 6.2, .8); t.person('student', 5.4, 13.6, 0, { walk: [[5.4, 13.8, 3], [0, 15.4, 0], [-5.4, 13.8, 5], [0, 15.4, 0]] });
    t.done()
  },
  enter() { this.t.enter() }, tick(dt, pos) { return this.t.tick(dt, pos) }
});
