import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideBuilding, solidCircle } from '../core/roam.js';
import { roofTone } from '../core/roofs.js';
import { luck, roadGap, tree } from './campo.js';
import { models, panel, raiseSheet, sheet } from './campohitos.js';
import { block, claim, clear, dim, face, lampAt, nave, pipe, settle, taken, tube } from './naves.js';
import { gallery } from './laminas.js';
register({ get guadacorte() { return guadacorte } });

// The retail park of Guadacorte and the estates of sheds round it, between the
// A-7 and the steel works: hypermarket, builders' stores, furniture, the long
// mall and its neighbours, the glass offices of avenida de los Empresarios and
// some 230 sheds with their gates, block walls and corrugated sheet.
// Plans: cadastre, as in the rest of the map; three new buildings traced on the
// PNOA orthophoto (palmonesdatos.js). Heights: PNOA-LiDAR and storeys seen in
// the street. Colours and fronts by eye from Google Street View, December 2026.
// Which gate stands in which shed is drawn by lot among those of its street;
// every trade name is invented.
const pick = (list, a, b) => list[floor(luck(a, b) * list.length) % list.length];

// ---------------------------------------------------------- sheet of the fronts
// Sixty-four squares of ten metres by seven, one look each.
const CELL = 256, N = 8, OLD = [0, 1, 2], BLIND = 3, CAST = [4, 5], SHOP = 6, PLAIN = 7;
const X = m => m * 25.6, Y = m => CELL * (1 - m / 7.2);
const fronts = sheet(CELL * N, CELL * N, c => {
  const box = (s, y, S, T, k) => { c.fillStyle = k; c.fillRect(X(s), Y(T), X(S - s), Y(y) - Y(T)) };
  const ribs = (s, y, S, T, k, step = .28, dark = '#00000024') => { box(s, y, S, T, k); for (let e = s; e < S - .01; e += step) box(e, y, min(S, e + step * .3), T, dark) };
  const laid = (y, T, k) => { box(0, y, 10, T, k); c.fillStyle = '#0000001c'; for (let e = y; e < T; e += .22) c.fillRect(0, Y(e), CELL, 1.4); for (let e = y, i = 0; e < T; e += .22, i++) for (let s = i % 2 * .22; s < 10; s += .44) c.fillRect(X(s), Y(e + .22), 1, 5) };
  const gate = (s, S, T, k) => { box(s - .12, 0, S + .12, T + .15, '#4d4a47'); box(s, 0, S, T, k); c.fillStyle = '#0000002b'; for (let e = .2; e < T; e += .24) c.fillRect(X(s), Y(e), X(S - s), 1.6); box(s, 0, S, .12, '#2f2e2d') };
  const pane = (s, y, S, T, k = '#3a4a52') => { box(s, y, S, T, '#d6d4cc'); box(s + .07, y + .07, S - .07, T - .07, k); for (let e = s + 1; e < S - .3; e += 1) box(e, y, e + .07, T, '#d6d4cc') };
  const stains = (i, r) => { for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(70,55,40,${.03 + .05 * luck(k, i + r)})`; c.fillRect(CELL * luck(i, k + r), 0, 5 + 20 * luck(r, k), CELL) } for (let k = 0; k < 5; k++) box(10 * luck(k + i, r), 0, 10 * luck(k + i, r) + 1.6, .25 + .4 * luck(r, k + i), '#6a604f33') };
  const board = (s, y, S, T, k, ink, text) => { box(s, y, S, T, k); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${floor((T - y) * 21)}px Arial, sans-serif`; c.fillText(text, X((s + S) / 2), (Y(y) + Y(T)) / 2 + 1, X(S - s) - 8) };
  const SHEET = ['#d2cab4', '#dad8cf', '#cdc4ac', '#cfc8b6', '#d6d0be', '#dbd9d1', '#c9c1ac', '#b4b6b2'], WALL = ['#d3c7ad', '#e0dbcd', '#c5b698', '#aeada6', '#c9ab83', '#d9cfb8', '#dcd6c6', '#bb9474'], GATE = ['#84444a', '#3d689c', '#9b9d9b', '#7f423e', '#d6d5ce', '#5b7a66', '#4a6f9c', '#77797a'];
  const NAMES = ['TALLERES LA VELA', 'LONJA SUR', 'Metales Cota', 'CARPINTERÍA RÍO', 'FRÍO Y MAR', 'Náutica Sotavento', 'NEUMÁTICOS TOLDO', 'Suministros Quilla', 'Pinturas Marea', 'EMBALAJES LUNA'];
  for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) {
    c.save(); c.translate(i * CELL, r * CELL); c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip();
    const q = k => luck(i * 3.1 + k, r * 7.7 + k * 1.3);
    if (OLD.includes(r) || r === BLIND) {
      const wall = i + r * 8 === 18 ? '#6d8a66' : WALL[floor(q(1) * 8)], odd = i + r * 8, sheeting = odd === 5 ? '#456f9f' : odd === 12 ? '#8d5444' : SHEET[(i + r * 3) % 8], split = 3 + 1.1 * q(2), strip = pick(['#7c3238', '#7c3238', '#5e5a55', '#2f5f9e', '#8d8f8c'], i, r + 5);
      laid(0, split, wall); ribs(0, split, 10, 7.2, sheeting); box(0, split - .05, 10, split + .1, '#6d675c');
      if (r !== BLIND) {
        // A gate high enough for a lorry, a door and a strip of window beside it.
        const s = q(3) < .5 ? .8 : 4.6, S = s + 4 + .6 * q(4), T = q(5) < .5 ? 4.6 : split + 1.6, d = s < 2 ? 7 : 1.4; ribs(s - .5, split, S + .5, 7.2, q(6) < .55 ? strip : sheeting); gate(s, S, T, GATE[floor(q(7) * 8)]);
        if (q(8) < .75) { box(d, 0, d + 1, 2.15, '#54514d'); box(d + .06, 0, d + .94, 2.1, pick(['#7a4a3a', '#8f9291', '#355f86', '#d8d6ce'], i, r)) } if (q(9) < .7) { pane(d - .7, split + .5, d + 1.9, split + 1.5); for (let e = d - .6; e < d + 1.9; e += .3) box(e, split + .5, e + .04, split + 1.5, '#e4e2da') }
        if (q(10) < .62) { const [k, ink] = pick([['#f1efe8', '#1f4a86'], ['#1f4a86', '#ffffff'], ['#b52f30', '#ffffff'], ['#e9c13a', '#2a2a2a'], ['#f1efe8', '#8a2b2b']], r, i); board(s + .1, 5.5, min(9.9, s + 4.4), 6.6, k, ink, NAMES[floor(q(11) * NAMES.length)]) }
        if (q(12) < .4) { box(d + 1.3, 2.7, d + 2.2, 3.4, '#e6e5df'); c.strokeStyle = '#8b8d8c'; c.lineWidth = 2; c.beginPath(); c.arc(X(d + 1.75), Y(3.05), 7, 0, 7); c.stroke() }
      } else if (q(3) < .4) pane(2 + 4 * q(4), split - 1.6, 4 + 4 * q(4), split - .7);
      box(0, 6.95, 10, 7.2, strip); box(0, 0, .14, 6.95, '#8c8678'); stains(i, r)
    } else if (CAST.includes(r)) {
      // Precast concrete with a coloured blade round every way in.
      const k = pick(['#e0a52c', '#2458b0', '#2458b0', '#c23a78', '#5f9a4a', '#2f7fa8', '#d9d6cd', '#c9612e'], i, r + 2), g = pick(['#33589c', '#d9d8d2', '#33589c', '#8d9294'], r, i + 4), f = i % 2;
      box(0, 0, 10, 7.2, '#b5ae9f'); for (const e of [2.4, 4.8]) box(0, e, 10, e + .03, '#8f887a'); box(4.98, 0, 5.02, 7.2, '#8f887a');
      const s = f ? 1 : 3.6; box(s, 0, s + 5.4, 5.7, '#57544e'); box(s + .15, 4.6, s + 5.25, 5.55, '#d8d7d0'); for (let e = 0; e < 4; e++) box(s + .22 + e * 1.27, 4.68, s + 1.4 + e * 1.27, 5.47, q(e) < .3 ? '#a9bcc2' : '#4b6370');
      box(s + .15, 3.9, s + 5.25, 4.55, g); gate(s + .2 + 1.5 * !f, s + 3.8 + 1.5 * !f, 3.8, g); const d = f ? s + 4.05 : s + .15; pane(d, 0, d + 1.25, 3.7, '#40565f'); box(f ? s + 5.25 : s - .35, 0, f ? s + 5.7 : s + .1, 6, k);
      for (let e = .3; e < 5.4; e += .16) box(f ? 7.4 : .8, e, f ? 8.6 : 2.2, e + .07, '#7d7f7c'); if (q(8) < .7) { const [a, b] = pick([['#f2f0ea', '#2a5599'], ['#24467f', '#ffffff'], ['#f2f0ea', '#8a2b2b']], i, 9); board(s + .5, 5.95, s + 4.9, 6.9, a, b, NAMES[floor(q(11) * NAMES.length)]) }
      box(0, 7, 10, 7.2, '#8b8579'); stains(i, r)
    } else if (r === SHOP) {
      // Glazed shops of the mall under a white canopy.
      box(0, 0, 10, 7.2, '#e6e3da'); box(0, 0, 10, 3.5, '#2f3a3f'); for (let e = 0; e < 7; e++) { const k = q(e); box(e * 1.43 + .06, .1, e * 1.43 + 1.37, 3.4, k < .2 ? '#dedbd2' : k < .5 ? '#54676d' : '#435359'); if (k >= .2) for (let j = 0; j < 6; j++) box(e * 1.43 + .15 + luck(j, e + i) * .9, .4 + luck(e, j + i) * 1.6, e * 1.43 + .4 + luck(j, e + i) * .9, .8 + luck(e, j + i) * 1.6, ['#b98a4a', '#a8473a', '#d5cdb8', '#5c8767', '#4d6b90'][floor(luck(i + j, e) * 5)]) }
      box(0, 3.5, 10, 3.95, '#c9c6bc'); box(0, 3.45, 10, 3.55, '#7d7b75'); for (const e of [2.5, 5, 7.5]) box(e, 3.95, e + .03, 7.2, '#c9c5ba'); box(0, 6.95, 10, 7.2, '#b9b6ac'); stains(i, r)
    } else {
      // Plain claddings: 0 white panels, 1 perforated screen over grey, 2 dark
      // ribs, 3 builders' beige with its orange edge, 4 dark band over white,
      // 5 taupe boards, 6 cream roughcast, 7 sheet over blocks with a green band.
      if (i === 0) { box(0, 0, 10, 7.2, '#dfddd6'); for (let e = 1.2; e < 7; e += 1.2) box(0, e, 10, e + .03, '#bdbbb3'); for (const e of [3.3, 6.6]) box(e, 0, e + .03, 7.2, '#c4c2ba'); box(0, 0, 10, .4, '#a9a79f') }
      if (i === 1) { box(0, 0, 10, 7.2, '#c9cbd0'); for (let a = 0; a < 26; a++) for (let b = 0; b < 11; b++) { c.fillStyle = luck(a, b) < .5 ? '#8d93a0' : '#a5aab4'; c.save(); c.translate(X(a * .385 + (b % 2) * .19 + .1), Y(2.75 + b * .4)); c.rotate(PI / 4 * (b % 2 ? 1 : -1)); c.fillRect(-2.4, -1.1, 4.8, 2.2); c.restore() } ribs(0, 0, 10, 2.5, '#77777a', .4); box(0, 2.45, 10, 2.6, '#5d5d60') }
      if (i === 2) { box(0, 0, 10, 7.2, '#6b6663'); for (let e = 0; e < 7.2; e += .2) box(0, e, 10, e + .08, '#565250'); box(0, 7, 10, 7.2, '#4b4846') }
      if (i === 3) { box(0, 0, 10, 7.2, '#a59d8c'); for (const e of [2.2, 4.4]) box(0, e, 10, e + .03, '#8a8374'); box(5, 0, 5.03, 7.2, '#8a8374'); box(0, 6.6, 10, 7.2, '#dd5f2e'); box(0, 6.55, 10, 6.62, '#8d3c1d') }
      if (i === 4) { box(0, 0, 10, 7.2, '#d8d9d6'); ribs(0, 4.4, 10, 7.2, '#454c55', .5); box(1, 2.6, 9, 3.6, '#5a6d78'); for (let e = 1; e < 9; e += 1.6) box(e, 2.6, e + .08, 3.6, '#d8d9d6') }
      if (i === 5) { box(0, 0, 10, 7.2, '#857a69'); for (let e = .6; e < 7; e += .6) box(0, e, 10, e + .03, '#6c6253'); box(0, 7, 10, 7.2, '#5d5549') }
      if (i === 6) { box(0, 0, 10, 7.2, '#d8c49e'); for (let e = 0; e < 500; e++) { c.fillStyle = luck(e, 3) < .5 ? '#0000000e' : '#ffffff1c'; c.fillRect(CELL * luck(e, 1), CELL * luck(e, 2), 2, 3) } box(0, 0, 10, .7, '#b3a48a'); box(5, 0, 5.03, 7.2, '#b9a684') }
      if (i === 7) { laid(0, 2.8, '#b9b4a4'); ribs(0, 2.8, 10, 6.3, '#d5d7d3', .3); box(0, 6.2, 10, 7.2, '#3f8a4c'); box(0, 6.05, 10, 6.22, '#e9ebe6') }
      stains(i, r)
    }
    c.restore()
  }
  // Paint under this sun is paler than on the pot.
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#8080804d'; c.fillRect(0, 0, CELL * N, CELL * N)
});
const pos = [], uv = [];
// Squares along one side of a ring, facing outwards; `squares` picks column and row.
function side(a, b, turn, y0, y1, squares, out = .27, from = 0, to = 1) {
  if (turn > 0) [a, b, from, to] = [b, a, 1 - to, 1 - from];
  const L = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, d = L * (to - from), n = max(1, Math.round(d / 10)), w = d / n, e = min(1, w / 7);
  for (let k = 0; k < n; k++) {
    const [i, r] = squares(k, n), s = L * from + k * w, A = [a[0] + u * s - v * out, a[1] + v * s + u * out], B = [A[0] + u * w, A[1] + v * w], l = (i + .004) / N, R = (i + .004 + .992 * e) / N, t = 1 - (r + .004) / N, f = 1 - (r + .996) / N;
    pos.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]); uv.push(l, f, R, f, R, t, l, f, R, t, l, t)
  }
}
const sidesOf = p => { const n = p.length, l = []; for (let i = 0; i < n; i += 2) l.push([[p[i], p[i + 1]], [p[(i + 2) % n], p[(i + 3) % n]]]); return l };
const middle = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; z += p[i + 1] * 2 / p.length } return [x, z] };
const near = (x, z, r = 3) => buildings.find(([, p]) => { const m = middle(p); return hypot(m[0] - x, m[1] - z) < r })?.[1];
// Unit normal out of a side.
const outward = ([a, b], turn) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d * turn, -(b[0] - a[0]) / d * turn] };

// ---------------------------------------------------------------- whole sheds
// Body with its own roof tone, then one look per side: a function of the side,
// or nothing where the next shed leans on it.
function shed(p, h, look, more = {}) {
  claim(p, h);
  const area = dim(p).area, big = area > 2500, roof = roofTone(p) ?? 0xcfc8bb, { level, top } = nave(p, h, { wall: 0xc9c2b2, roof, trim: 0x77706a, skin: 0, plinth: null, bay: big ? 24 : 14, rise: big ? 2 : 1.3, panes: false, doors: false, ...more }), turn = dim(p).turn;
  sidesOf(p).forEach((q, i) => {
    const d = hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); if (d < 1) return;
    const o = outward(q, turn), m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; if (insideBuilding(m[0] + o[0] * 1.5, m[1] + o[1] * 1.5)) return;
    const s = look(q, d, o, m, i, area); if (s) side(q[0], q[1], turn, min(level, elevation(...m)) - .15, top + .15, s)
  });
  return { level, top, turn }
}
const plain = i => () => [i, PLAIN];
// Streets of small sheds: gates to the street, blind walls elsewhere.
const street = rows => (q, d, o, m, i, area) => {
  const open = d > 6 && (roadGap(m[0] + o[0] * 7, m[1] + o[1] * 7) < 9 || area > 3000 && d > 30), seed = q[0][0] + q[0][1];
  return k => open ? [floor(luck(k + seed, m[0]) * 8) % 8, rows[floor(luck(m[1], k + seed) * rows.length) % rows.length]] : [floor(luck(k, seed) * 8) % 8, BLIND]
};

// ----------------------------------------------------------------- the signs
const kit = gallery(2048, 1536), S = {};
const letters = (t, ink, w, h, font) => kit.name(t, null, ink, { w, h, font });
S.hiper = kit.name('HIPER ROMPEOLAS', null, '#1b4e9b', { w: 900, h: 120, font: '900 100px Arial, sans-serif' });
S.hola = kit.name('Bienvenidos', null, '#ffffff', { w: 420, h: 90, font: '700 70px Arial, sans-serif' });
S.obra = kit.name('OBRAZAL', '#434a52', '#eceae4', { w: 620, h: 150, font: '900 124px Arial, sans-serif' });
S.obraAd = kit.name('OBRAZAL|de todo para la obra', '#e0632f', '#ffffff', { w: 420, h: 300, font: '900 90px Arial, sans-serif' });
S.faro = letters('ROMERO & MARTÍN', '#4a5560', 760, 110, '900 96px Arial, sans-serif');
S.faroAd = kit.name('BRICOLAJE · CONSTRUCCIÓN · DECORACIÓN · JARDINERÍA', '#3f8a4c', '#eef1ea', { w: 1200, h: 50, font: '700 34px Arial, sans-serif' });
S.marisma = letters('MARISMA', '#2c8a50', 520, 110, '900 96px Arial, sans-serif');
S.baldo = kit.card(220, 220, (c, w, h) => { c.fillStyle = '#1f4c9a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c51c'; c.beginPath(); c.arc(110, 110, 98, 0, 7); c.fill(); c.lineWidth = 9; c.strokeStyle = '#c3272c'; c.stroke(); c.fillStyle = '#1f4c9a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 56px Arial, sans-serif'; c.fillText('BALDO', 110, 114, 170) });
S.ruta = kit.name('Rutamotor', '#1d4fa8', '#ffffff', { w: 520, h: 170, font: 'italic 900 100px Arial, sans-serif' });
S.vigia = kit.name('ÓPTICA VIGÍA', '#7a2230', '#ffffff', { w: 700, h: 110, font: '700 84px Arial, sans-serif' });
S.hogar = letters('Hogarama', '#d3232d', 700, 170, '900 150px Arial, sans-serif');
S.muebles = kit.card(620, 360, (c, w, h) => {
  c.fillStyle = '#c4252f'; c.fillRect(0, 0, w, h); c.fillStyle = '#a81e27'; for (let y = 40; y < h; y += 40) c.fillRect(0, y, w, 3); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineJoin = 'round';
  c.strokeRect(60, 110, 200, 60); c.strokeRect(80, 60, 160, 55); c.strokeRect(40, 100, 30, 80); c.strokeRect(250, 100, 30, 80); c.strokeRect(370, 60, 80, 110); c.beginPath(); c.arc(410, 120, 25, 0, 7); c.stroke(); c.beginPath(); c.moveTo(130, 230); c.lineTo(200, 230); c.lineTo(225, 280); c.lineTo(105, 280); c.closePath(); c.stroke(); c.strokeRect(145, 285, 40, 50); c.beginPath(); c.arc(420, 270, 42, .6, 5); c.arc(445, 262, 36, 4.6, .9, true); c.stroke()
});
S.rubros = kit.card(300, 360, (c, w, h) => { c.fillStyle = '#c4252f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'italic 800 40px Arial, sans-serif'; ['Muebles', 'Cocinas', 'Descanso', 'Decoración', 'Electro'].forEach((t, i) => c.fillText(t, 30, 60 + i * 64)) });
S.treinta = kit.name('TREINTA|outlet', null, '#f0eee8', { w: 420, h: 180, font: '800 110px Arial, sans-serif' });
S.sur = kit.name('EUROLEVANTE', '#efc52c', '#c9302a', { w: 620, h: 210, font: 'italic 900 120px Georgia, serif', more: (c, w) => { c.fillStyle = '#23408f'; c.font = '700 34px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('Bienvenido · Welcome', w / 2, 42) } });
S.loncha = kit.name('la loncha', '#c8262c', '#ffffff', { w: 420, h: 110, font: '900 90px Arial, sans-serif' });
S.moto = kit.name('FINAMOTOR', null, '#eceff0', { w: 420, h: 80, font: '800 64px Arial, sans-serif' });
S.torre = kit.name('SÚPER|TORRES', '#1f4fa8', '#ffffff', { w: 200, h: 200, font: '900 60px Arial, sans-serif' });
S.urgencias = letters('URGENCIAS', '#c23b45', 420, 60, '700 54px Arial, sans-serif');
S.leveche = letters('LEVECHE', '#3c4650', 460, 90, '700 84px Arial, sans-serif');
S.parque = kit.name('Parque comercial Guadacorte|todo lo que necesitas, aquí', '#3d3a37', '#eceae3', { w: 640, h: 170, font: '700 60px Arial, sans-serif' });
const mall = [['ACIERTO', '#1f5fb0', '#fff'], ['PATAS|y colas', '#3d3432', '#69b33f'], ['LEVANTE|moda', '#f1efe9', '#4b4b4d'], ['CASA CABO', '#3b9253', '#fff'], ['Zapatos|Amarre', '#5a3b22', '#f4e6c4'], ['LA COFA', '#c3323a', '#fff'], ['Sueño|del Sur', '#233f7c', '#fff'], ['TIMÓN', '#e9b520', '#a3271d'], ['órbita', '#26282c', '#e2572b'], ['BOGA|sport', '#efeee9', '#24519f']].map(([t, b, i]) => kit.name(t, b, i, { w: 300, h: 110, font: '900 70px Arial, sans-serif' }));
const lane = [['NAVE NUEVE', '#efeee9', '#33353a'], ['ANIMA', '#f1efe9', '#2c2b2b'], ['LUZ DE LEVA', '#3a3f45', '#e8e5dc'], ['Colchones Bruma', '#24467f', '#fff'], ['TU COCINA', '#efeee9', '#8a2b2b']].map(([t, b, i]) => kit.name(t, b, i, { w: 380, h: 90, font: '800 64px Arial, sans-serif' }));
// Hangs a sign on the side of the ring that passes nearest to a point.
function sign(card, p, x, z, w, y0, y1, out = .55) {
  const { turn } = dim(p); let best = null, bd = Infinity;
  for (const [a, b] of sidesOf(p)) { const d = hypot(b[0] - a[0], b[1] - a[1]); if (d < 3) continue; const u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, t = max(0, min(d, (x - a[0]) * u + (z - a[1]) * v)), e = hypot(a[0] + u * t - x, a[1] + v * t - z); if (e < bd) { bd = e; best = { a, d, u, v, t } } }
  const { a, d, u, v, t } = best, r = min(w, d) / 2, m = max(r, min(d - r, t)), o = [v * turn * out, -u * turn * out], P = s => [a[0] + u * s + o[0], a[1] + v * s + o[1]], [A, B] = turn > 0 ? [P(m + r), P(m - r)] : [P(m - r), P(m + r)]; y0 = max(y0, elevation(...P(m)) + .4);
  kit.put(card, A, B, y0, y1)
}
// A mast with a board on both faces, clear of the carriageways.
function mast(card, x, z, a, w, h, y, ink) {
  if (roadGap(x, z) < 1) return;
  const g = elevation(x, z), u = cos(a), v = sin(a), P = (s, t) => [x + u * s - v * t, z + v * s + u * t];
  tube(x, g - .4, z, .42, .3, y + .6, ink, 10); block(x, g + y - .15, z, w + .3, h + .3, .7, 0xdcdad2, a); solidCircle(x, z, .5, 'wall');
  kit.put(card, P(-w / 2, .4), P(w / 2, .4), g + y, g + y + h); kit.put(card, P(w / 2, -.4), P(-w / 2, -.4), g + y, g + y + h)
}

// ------------------------------------------------------------------ the shops
const at = (x, z, f, r) => { const p = near(x, z, r); if (p) f(p); else console.warn('Guadacorte: no outline at', x, z) };
// Hypermarket: perforated screens to the motorway, dark ribs to the car park and
// a blue porch at the corner between them.
at(-188.5, -5667.4, p => {
  const { level, top, turn } = shed(p, 7.6, (q, d, o, m) => plain(m[1] < -5697 && m[0] < -196 ? 1 : 2), { roof: 0x77746f, bay: 0 }), L = level;
  for (const [a, b] of [[[-157.2, -5694.8], [-182.1, -5725.6]], [[-85, -5556.3], [-95.3, -5576.5]]]) {
    const o = outward([a, b], turn), Q = (t, r) => [a[0] + (b[0] - a[0]) * t + o[0] * r, a[1] + (b[1] - a[1]) * t + o[1] * r];
    for (const [s, e, y, Y0, r, k] of [[0, 1, 4.6, 9.4, 1.6, 0x2457ad], [0, 1, 3.3, 4.6, 1.3, 0x6b4a3a], [0, .05, -.4, 3.3, 1.5, 0x2457ad], [.95, 1, -.4, 3.3, 1.5, 0x2457ad]]) { const c = [Q(s, 0), Q(s, r), Q(e, r), Q(e, 0)]; for (let i = 0; i < 3; i++) face([[c[i][0], L + y, c[i][1]], [c[i + 1][0], L + y, c[i + 1][1]], [c[i + 1][0], L + Y0, c[i + 1][1]], [c[i][0], L + Y0, c[i][1]]], k); face(c.map(e => [e[0], L + Y0, e[1]]), k); face(c.map(e => [e[0], L + y, e[1]]), k) }
    for (let y = 3.5; y < 4.6; y += .22) { const A = Q(0, 1.36), B = Q(1, 1.36); pipe([A[0], L + y, A[1]], [B[0], L + y, B[1]], .04, 0x9a6f55) }
    side(a, b, turn, L - .1, L + 3.3, k => [k % 8, SHOP], .3); sign(S.hola, p, ...Q(.3, 0), 9, L + 3.5, L + 4.6, 1.75); sign(S.hiper, p, ...Q(.5, 0), 22, L + 9.5, L + 12, .4);
    for (let t = .15; t < 1; t += .2) { const c = Q(t, .9); lampAt(c[0], L + 3.2, c[1]) }
  }
  sign(S.hiper, p, -276, -5721, 34, top - 3.4, top - .4)
});
// Shades of its car park, and those beside the two towers.
for (const [x, z] of [...buildings.map(b => middle(b[1])).filter(([x, z]) => { const t = (x + 180) / 155; return t > -.1 && t < 1.1 && Math.abs(z + 5785 - 200 * t) < 19 }), [951, -6254], [954, -6241], [959, -6229], [986, -6256], [921, -6227], [918, -6203], [939, -6164], [728, -6086], [860, -6145]]) {
  const p = near(x, z, 3.2); if (!p || taken.has(p) || p.length > 8 && x < 0) continue; clear(p);
  const m = middle(p), g = elevation(...m), roof = x < 0 ? 0xc9b998 : 0xd5d3ca, ring = sidesOf(p).map(q => q[0]), long = sidesOf(p).sort((a, b) => hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]))[0], d = hypot(long[1][0] - long[0][0], long[1][1] - long[0][1]), u = (long[1][0] - long[0][0]) / d, v = (long[1][1] - long[0][1]) / d;
  if (ring.length === 4) { face(ring.map(q => [q[0], g + 2.75, q[1]]), roof); face(ring.map(q => [q[0], g + 2.66, q[1]]), 0x9b958a) }
  for (const q of sidesOf(p)) face([[q[0][0], g + 2.6, q[0][1]], [q[1][0], g + 2.6, q[1][1]], [q[1][0], g + 2.82, q[1][1]], [q[0][0], g + 2.82, q[0][1]]], 0xe2dccd);
  for (let s = -d / 2 + 1.5; s < d / 2; s += 5) { const a = [m[0] + u * s, m[1] + v * s]; pipe([a[0], g - .3, a[1]], [a[0], g + 2.7, a[1]], .08, 0xb4b3ac); solidCircle(a[0], a[1], .15, 'wall') }
}
// Builders' merchant: beige panels under an orange edge, grey gate and board.
at(-45.5, -5496.2, p => { const { top } = shed(p, 8.4, () => plain(3), { roof: 0xe2ded3, bay: 0 }); sign(S.obra, p, 13, -5515, 26, top - 2.6, top + 2); sign(S.obra, p, -48, -5510, 18, top - 2.8, top + 1.4); sign(S.obraAd, p, 30, -5494, 8, top - 7, top - 1.6) }, 6);
// Do-it-yourself store: sheet over blocks with a green band, glass to the car park.
at(151.4, -5768.5, p => {
  const { level, top } = shed(p, 8, (q, d, o, m) => o[1] < -.4 && m[0] < 180 && d > 20 ? k => k % 6 === 2 ? [k % 8, SHOP] : [7, PLAIN] : plain(7), { roof: 0x6b6865, bay: 0 });
  sign(S.faro, p, 140, -5826, 24, top + .2, top + 3, .2); for (const [x, z] of [[163, -5742], [205, -5764], [105, -5743]]) sign(S.faroAd, p, x, z, 26, top - .95, top - .15, .4); lampAt(150, level + 4, -5836)
}, 5);
at(129.2, -5833.6, p => shed(p, 4, () => plain(7), { roof: 0xe6e4dc, bay: 0 }));
// Discount supermarket and the bazaar behind it.
at(71.8, -5697.3, p => { const { top } = shed(p, 6, () => plain(0), { roof: 0xe6e3da, bay: 0 }); sign(S.baldo, p, 45, -5711.5, 4.2, top - 3.4, top + .8); sign(S.baldo, p, 62, -5732, 4.2, top - 3.4, top + .8) }, 5);
at(89.9, -5734.9, p => { const { top } = shed(p, 8, () => plain(6), { roof: 0xc9c4ba, bay: 0 }); sign(S.sur, p, 68, -5767, 13, top - 4.6, top - .4); sign(S.sur, p, 108, -5736, 13, top - 4.6, top - .4) }, 5);
// Tyres, opticians and supermarket among the parking bays.
at(86.6, -5936.8, p => { const { top } = shed(p, 7.4, () => plain(2), { roof: 0x8e8983, bay: 0 }); for (const [x, z] of [[84, -5925], [102, -5921], [100, -5943]]) sign(S.ruta, p, x, z, 11, top - 3.2, top + .3) }, 5);
at(146.1, -6025.4, p => { const { top } = shed(p, 7.6, () => plain(6), { roof: 0x6c6a68, bay: 0 }); for (const [x, z] of [[153, -6031], [141, -6018]]) sign(S.vigia, p, x, z, 17, top - 3, top - .4) }, 5);
at(198.4, -6076.6, p => { const { top } = shed(p, 7.4, () => k => k % 3 === 1 ? [2, PLAIN] : [0, PLAIN], { roof: 0xc9c6bd, bay: 0 }); sign(S.marisma, p, 167, -6070, 13, top - 2.4, top - .2); sign(S.marisma, p, 178, -6048, 13, top - 2.4, top - .2) }, 5);
// Furniture: red corner with its pictures, letters on the roof, an outlet at
// the far end.
at(270, -6157.2, p => {
  const { level, top } = shed(p, 8.2, (q, d, o, m) => d > 70 && o[1] < 0 ? (k, n) => k > n * .55 && k % 4 === 1 ? [2, PLAIN] : [0, PLAIN] : m[1] < -6200 ? plain(5) : plain(0), { roof: 0xdedad0, bay: 0 }), q = sidesOf(p), corner = q.map(e => e[0]).sort((a, b) => a[0] - b[0])[0], far = q.map(e => e[0]).sort((a, b) => a[1] - b[1])[0], c = middle(p), toC = (e, t) => [e[0] + (c[0] - e[0]) * t, e[1] + (c[1] - e[1]) * t];
  // Along the front from the west corner, and round it.
  const u = [(far[0] - corner[0]), (far[1] - corner[1])], l = hypot(...u), F = t => [corner[0] + u[0] / l * t, corner[1] + u[1] / l * t];
  sign(S.rubros, p, ...F(7), 13, level + .6, top + .3); const w = [-u[1] / l, u[0] / l]; sign(S.muebles, p, corner[0] + w[0] * 9, corner[1] + w[1] * 9, 15, level + .6, top + .3); sign(S.hogar, p, ...F(38), 24, top + .2, top + 4.6, .1); sign(S.muebles, p, ...F(64), 12, level + 1.2, top - .4); sign(lane[2], p, ...F(88), 13, top - 2.6, top - .5);
  const e = toC(far, .06); sign(S.treinta, p, far[0] + w[0] * 8, far[1] + w[1] * 8, 12, top - 3.6, top - .4); lampAt(e[0], level + 5, e[1] - 1)
}, 8);
// The mall: glazed to the car park, blank to the street.
at(267.4, -5895.7, p => {
  const { level, top } = shed(p, 7.8, (q, d, o) => d > 100 && o[0] < 0 ? k => [k % 8, SHOP] : plain(0), { roof: 0xe6e3da, bay: 0 }), a = [303.2, -6022.7], b = [184.9, -5861.1];
  for (let k = 0; k < 17; k++) sign(k % 9 === 4 ? S.parque : mall[k % mall.length], p, a[0] + (b[0] - a[0]) * (k + .5) / 17, a[1] + (b[1] - a[1]) * (k + .5) / 17, 6.6 + 2 * luck(k, 4), top - 3, top - .3 + .9 * (k % 5 === 1)); for (let k = 0; k < 10; k++) lampAt(a[0] + (b[0] - a[0]) * (k + .5) / 10 - .9, level + 3.5, a[1] + (b[1] - a[1]) * (k + .5) / 10 - .7)
}, 5);
// Shops of the lane beyond the avenue, over a car park.
at(156.7, -5607.1, p => {
  const { top } = shed(p, 8, (q, d, o) => d > 80 && o[0] < 0 ? k => k % 3 ? [(k * 3) % 8, SHOP] : [k % 8, CAST[k % 2]] : street(OLD)(q, d, o, [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], 0, 5000));
  [S.loncha, ...lane, S.loncha].forEach((k, i) => sign(k, p, 98.9 + 83.5 * (i + .6) / 7.4, -5651.3 + 112.5 * (i + .6) / 7.4, 10, top - 2.8, top - .5))
}, 5);
at(599, -6187, p => { const { top } = shed(p, 8.6, () => plain(4), { roof: 0xdcd8cd, bay: 0 }); sign(S.moto, p, 595, -6204, 12, top - 2.2, top - .3); sign(S.moto, p, 614, -6161, 12, top - 2.2, top - .3) }, 9);
at(606.4, -6053.4, p => shed(p, 5, () => plain(4), { roof: 0xe2dfd6, bay: 0 }), 6);
at(901.5, -6179.2, p => { const { level, top } = shed(p, 9, () => plain(0), { roof: 0xe4e2da, bay: 0 }); sign(S.torre, p, 884, -6182, 5, top - 6, top - 1); sign(S.torre, p, 894, -6198, 5, top - 6, top - 1); lampAt(889, level + 5, -6197) }, 6);
at(854.9, -6110.7, p => shed(p, 8, () => plain(0), { roof: 0xe4e0d5 }), 5);

// ------------------------------------------------------------- the glass offices
const glass = sheet(1024, 1024, c => {
  // Seven storeys of blue glass between pale bands over a glazed ground floor.
  c.fillStyle = '#cfcabd'; c.fillRect(0, 0, 1024, 1024); const F = 1024 / 7.4;
  for (let j = 0; j < 7; j++) { const y = 1024 - (j + 1) * F + (j ? 0 : 0); for (let i = 0; i < 16; i++) { const q = luck(i, j + 3); c.fillStyle = !j ? q < .4 ? '#8fa9a6' : '#6d8a8c' : q < .14 ? '#1c3c80' : q < .55 ? '#2e5fb4' : '#3a6fc6'; c.fillRect(i * 64 + 2, y + F * .3, 60, F * .66); if (j && q < .2) { c.fillStyle = '#dfe6ee55'; c.fillRect(i * 64 + 8, y + F * .4, 48, F * .2) } } c.fillStyle = '#a9a497'; c.fillRect(0, y + F * .28, 1024, 3); c.fillRect(0, y + F * .97, 1024, 3) }
});
const gp = [], gu = [];
const pane = (A, B, y0, y1, u0, u1, v1 = 1) => { gp.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]); gu.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1) };
function offices(p, h, { span = 24, roof = 0xb9b5ab, v = 1 } = {}) {
  claim(p, h); const { turn } = dim(p), e = sidesOf(p).map(q => elevation(...q[0])), L = min(...e), T = max(...e) + h; let run = 0;
  for (const [a, b] of sidesOf(p)) { const [A, B] = turn > 0 ? [b, a] : [a, b], d = hypot(b[0] - a[0], b[1] - a[1]); pane(A, B, L - .3, T, run / span, (run + d) / span, v); run += d }
  nave(p, .4, { base: T - L, level: L, wall: 0xcfcabd, roof, trim: 0xe2dfd6, skin: 0, bay: 0, panes: false, doors: false }); return { L, T, turn }
}
at(742.9, -6119.1, p => offices(p, 26), 5); at(829.6, -6156.7, p => { const { L } = offices(p, 26); sign(S.urgencias, p, 862, -6168, 8, L + 3.4, L + 4.4, .3) }, 5);
// Red shafts at the ends, and the round stair between the two blocks.
for (const [x, z, w, d] of [[772.2, -6134, 7, 21], [796, -6143, 7, 21], [709, -6104, 5, 23], [863.5, -6171.5, 6, 21]]) block(x, elevation(x, z) - .5, z, w, 28.3, d + 1, 0xb8694b, .4247);
at(786.3, -6138.5, p => { claim(p, 23); const [x, z] = middle(p), g = elevation(x, z); tube(x, g - .5, z, 6.4, 6.4, 23, 0x8d8f8f, 24); for (let k = 0; k < 7; k++) { tube(x, g + 3.6 + k * 3.2, z, 7.4, 7.4, .35, 0xe4e1d8, 24); tube(x, g + 4.6 + k * 3.2, z, 7.4, 7.4, .08, 0x9ea19f, 24) } tube(x, g + 25.4, z, 8.6, 8.6, .9, 0xe6e3da, 28) }, 6);
// The oval office with its steel catwalks round every storey.
at(740.4, -6240, p => {
  const { L, T, turn } = offices(p, 19, { span: 26, roof: 0xd8d6cf, v: .72 });
  for (const q of sidesOf(p)) { const o = outward(q, turn), P = (e, r, y) => [e[0] + o[0] * r, L + y, e[1] + o[1] * r]; for (let k = 1; k < 5; k++) { face([P(q[0], 0, k * 3.75), P(q[1], 0, k * 3.75), P(q[1], 1.3, k * 3.75), P(q[0], 1.3, k * 3.75)], 0xaeb2b2); pipe(P(q[0], 1.3, k * 3.75 + 1), P(q[1], 1.3, k * 3.75 + 1), .05, 0xc9cccb) } pipe(P(q[0], 1.3, .1), P(q[0], 1.3, 18), .07, 0xc9cccb); face([P(q[0], .9, 17.6), P(q[1], .9, 17.6), P(q[1], .9, 20.2), P(q[0], .9, 20.2)], 0xe6e4dc); face([P(q[0], .9, 20.2), P(q[1], .9, 20.2), P(q[1], -1, 20.2), P(q[0], -1, 20.2)], 0xe6e4dc) }
  sign(S.leveche, p, 735, -6213, 13, T - 1.2, T + 1, 1.1)
}, 5);

// --------------------------------------------------------------- the estates
let count = 0;
const ZONES = [[-480, -5760, 62, -5270, OLD], [60, -6300, 570, -5520, OLD], [470, -6230, 1090, -5900, CAST], [530, -6010, 700, -5800, OLD]];
for (const [h, p, style] of [...buildings]) {
  const [x, z] = middle(p), zone = ZONES.find(q => x > q[0] && z > q[1] && x < q[2] && z < q[3]); if (!zone || taken.has(p) || models.has(p)) continue;
  // The blue sheds at the entrance of Palmones are in palmones.js.
  if (p[0] === -58.6 && p[1] === -5252.3) continue;
  const d = dim(p); if (style !== 3 && d.area < 260 || d.area < 60 || p.length > 60) continue;
  shed(p, max(5.4, min(12, h)), street(x > 530 && x < 690 && z > -6000 ? OLD : zone[4]), d.area < 420 ? { bay: 0 } : {}); count++
}

// ---------------------------------------------------------------------- masts
mast(S.obraAd, 171, -6046, .9, 8, 5.6, 13, 0xd9592b); mast(S.marisma, 214, -6124, .9, 7, 2, 13, 0xe6e4dc); mast(S.parque, 128, -5946, .9, 9, 2.6, 9, 0x4a4744); mast(S.hiper, -203, -5760, .6, 9, 1.8, 11, 0x2457ad); mast(S.sur, 57, -5640, .9, 8, 3, 12, 0xe6e4dc);

// Fan palms along avenida de los Empresarios.
for (const [x, z, X, Z, n] of [[708, -6158, 812, -6206, 12], [716, -6147, 820, -6194, 6]]) for (let i = 0; i < n; i++) { const a = x + (X - x) * i / (n - 1), b = z + (Z - z) * i / (n - 1); if (roadGap(a, b) > .8 && !insideBuilding(a, b)) tree(a, b, 'palm', luck(a, b)) }

raiseSheet(pos, uv, panel(fronts, 'c+=t.rgb*t.rgb*lampK*.16;')); raiseSheet(gp, gu, panel(glass, 'c+=vec3(1.,.82,.55)*lampK*step(.18,t.b-t.r)*.35*step(.62,fract(sin(floor(q.x*16.)*12.9+floor(q.y*7.4)*78.2)*437.5));'));
kit.hang(); settle();
const guadacorte = { count };
export { guadacorte };
