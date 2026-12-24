import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideBuilding, insideRing, localObstacle, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T } from '../scene/world.js';
import { gunPicture } from '../scene/gunmodels.js';
import { luck, open, roadGap } from './campo.js';
import { panel, raiseSheet, sheet } from './campohitos.js';
import { GREY, along, block, claim, clear, dim, face, lampAt, nave, pipe, settle, tube, yard } from './naves.js';

// Where Algeciras does its shopping: the two shopping centres beside the A-7,
// the supermarkets on their own plots and the ones on the ground floor of a
// block of flats. Positions come from the Overture Maps census and the plots
// from the cadastre; every name, colour and shop front is invented.
const BRANDS = {
  armeria: ['ARMERÍA EL LEVANTAZO', '#1d2a22', '#e6c27a', 0x1d2a22], armas: ['ARMERÍA TÍO CURRO', '#3a2016', '#f0d9a6', 0x3a2016], tiro: ['CAZA Y TIRO LA PERDIZ', '#23351f', '#efe6cf', 0x23351f],
  hiper: ['HIPER ROMPEOLAS', '#1b4e9b', '#ffffff', 0x1b4e9b], express: ['Rompeolas Express', '#ffffff', '#1b4e9b', 0x1b4e9b],
  marisma: ['Marisma', '#0d6b5c', '#ffe9b8', 0x0d6b5c], baldo: ['BALDO', '#f2b705', '#20242a', 0xf2b705], nortea: ['nortea', '#46306f', '#ffffff', 0x46306f],
  cesta: ['La Cesta', '#d4551f', '#ffffff', 0xd4551f], capazo: ['Autoservicio El Capazo', '#d8232a', '#ffffff', 0xd8232a], gavia: ['Supermercado La Gavia', '#2f6b3a', '#ffffff', 0x2f6b3a],
  noche: ['24 H · La Esquina', '#15161c', '#5fe08a', 0x15161c], burger: ['Burger Poniente', '#7a1f1c', '#ffd76a', 0x7a1f1c], pollo: ['Pollo Gallardo', '#f4efe2', '#c22b20', 0xc22b20],
  estrecho: ['PUERTA DEL ESTRECHO', '#f4f1e8', '#b3292f', 0xb3292f], palomas: ['LAS PALOMAS', '#f4f1e8', '#1f5f7a', 0x1f5f7a], cine: ['CINES ESTRECHO', '#15161c', '#f5c542', 0x15161c],
  zarpa: ['Zarpa Moda', '#20242a', '#ffffff', 0x20242a], levantera: ['Deportes Levantera', '#1d6c8f', '#ffffff', 0x1d6c8f], faro: ['Electro Faro', '#c22b20', '#ffffff', 0xc22b20], hogar: ['Hogar Bahía', '#e9dcc0', '#5a3b22', 0x8a6a48], timon: ['Juguetes Timón', '#f2b705', '#a3271d', 0xf2b705], amarre: ['Zapatos Amarre', '#5a3b22', '#f4e6c4', 0x5a3b22]
};
const KEYS = Object.keys(BRANDS), ROWS = KEYS.length + 6, H = 96, points = [], uvs = [];
const atlas = sheet(1024, ROWS * H, c => {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  KEYS.forEach((k, i) => { const [name, back, ink] = BRANDS[k]; c.fillStyle = back; c.fillRect(0, i * H, 1024, H); c.fillStyle = ink; c.font = '800 70px Arial, sans-serif'; c.save(); c.translate(512, i * H + H / 2 + 3); const m = c.measureText(name).width; c.scale(min(1.5, 940 / m), 1); c.fillText(name, 0, 0); c.restore(); c.fillRect(0, (i + 1) * H - 6, 1024, 3) });
  // Two shop fronts: tills behind glass, and a front papered with offers.
  for (let f = 0; f < 2; f++) {
    const y = (KEYS.length + f * 2) * H, h = 2 * H; c.fillStyle = '#4b5a5e'; c.fillRect(0, y, 1024, h);
    for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#b9a06a', '#a8553f', '#6f8f6a', '#c9c2ae', '#4f7390', '#c98a3a'][floor(luck(i + f * 40, j) * 6)]; c.fillRect(i * 40 + 3, y + 40 + j * 34, 30, 22) }
    c.fillStyle = '#e9e6da'; c.fillRect(0, y + 8, 1024, 14); c.fillStyle = '#1e2a30aa'; c.fillRect(0, y + 28, 1024, h - 28);
    for (let i = 0; i < 8; i++) { const x = i * 128; c.fillStyle = '#d9dcd8'; c.fillRect(x, y, 7, h); c.fillRect(x, y + h - 10, 128, 10); c.fillRect(x, y, 128, 6);
      if (i === 3 || i === 4) { c.fillStyle = '#9fc0c9'; c.fillRect(x + 10, y + 22, 114, h - 34); c.fillStyle = '#d9dcd8'; c.fillRect(x + 62, y + 20, 5, h - 30) }
      else if (f || luck(i, 5) < .45) { c.fillStyle = ['#f3efe0', '#f2d14a', '#d8462f'][floor(luck(i, f + 3) * 3)]; c.fillRect(x + 22, y + 46, 84, 100); c.fillStyle = '#23262a'; c.font = '800 34px Arial, sans-serif'; c.fillText(['1,99', '0,85', '2,45', '3,20'][floor(luck(f + 9, i) * 4)] + '€', x + 64, y + 82); c.font = '700 17px Arial, sans-serif'; c.fillText(['TOMATE', 'ACEITE', 'LECHE', 'PAN', 'CAFÉ', 'ATÚN'][floor(luck(i + 2, f) * 6)], x + 64, y + 122) } }
  }
  // The gun shops' window: racks on a wooden wall behind bars, door in the middle.
  const y = (KEYS.length + 4) * H, h = 2 * H; c.fillStyle = '#6b4a2e'; c.fillRect(0, y, 1024, h);
  for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? '#5d3f27' : '#73502f'; c.fillRect(i * 32, y, 30, h) }
  [[3, 24, 24], [4, 24, 78], [5, 24, 132], [4, 210, 24], [2, 224, 78], [3, 210, 132], [5, 640, 24], [2, 660, 78], [4, 640, 132], [3, 826, 24], [1, 850, 74], [5, 826, 132]].forEach(([g, x, t]) => { c.fillStyle = '#2c1d12'; c.fillRect(x - 6, y + t + 44, 176, 5); const pic = gunPicture(g, 0, { w: 164, h: 46, raw: true }); c.drawImage(pic, x, y + t) });
  c.fillStyle = '#12262b40'; c.fillRect(0, y, 1024, h); c.fillStyle = '#16211c'; c.fillRect(410, y, 204, h); c.fillStyle = '#8fb0b4'; c.fillRect(424, y + 12, 82, h - 24); c.fillRect(518, y + 12, 82, h - 24); c.fillStyle = '#e6c27a'; c.fillRect(496, y + 90, 6, 30); c.fillRect(522, y + 90, 6, 30);
  c.fillStyle = '#e6c27a'; c.font = '700 20px Arial, sans-serif'; c.fillText('ABIERTO', 465, y + 60); c.fillStyle = '#1b2623'; for (let x = 0; x < 1024; x += 26) if (x < 404 || x > 612) c.fillRect(x, y, 3, h); c.fillRect(0, y, 1024, 8); c.fillRect(0, y + h - 10, 1024, 10); c.fillRect(0, y + 92, 410, 3); c.fillRect(614, y + 92, 410, 3)
});
// A sheet of the atlas facing (nx, nz), centred on x, z with its foot at y.
function put(x, y, z, nx, nz, w, h, row, rows = 1, u = 0, U = 1) {
  const a = nz * w / 2, b = -nx * w / 2, V = 1 - (row + rows) / ROWS, W = 1 - row / ROWS;
  points.push(x - a, y, z - b, x + a, y, z + b, x + a, y + h, z + b, x - a, y, z - b, x + a, y + h, z + b, x - a, y + h, z - b); uvs.push(u, V, U, V, U, W, u, V, U, W, u, W)
}
const sign = (x, y, z, nx, nz, w, k) => put(x, y, z, nx, nz, w, w * .125, KEYS.indexOf(k));
const glass = (x, y, z, nx, nz, w, h, f = 0) => { const n = max(1, Math.round(w / 15)); for (let i = 0; i < n; i++) { const s = (i + .5) / n * w - w / 2; put(x + nz * s, y, z - nx * s, nx, nz, w / n, h, KEYS.length + (f > 1 ? 4 : (f + i) % 2 * 2), 2) } };

function edgesOf(p) {
  const out = [], g = dim(p).turn;
  for (let i = 0; i < p.length; i += 2) { const x = p[i], z = p[i + 1], X = p[(i + 2) % p.length], Z = p[(i + 3) % p.length], d = hypot(X - x, Z - z); if (d < .3) continue; const u = (X - x) / d, v = (Z - z) / d; out.push({ x, z, X, Z, d, a: atan2(v, u), nx: v * g, nz: -u * g, mx: (x + X) / 2, mz: (z + Z) / 2, at: (s, r = 0) => [x + u * s + v * g * r, z + v * s - u * g * r] }) }
  return out
}
const toward = (e, [x, z]) => { const d = hypot(x - e.mx, z - e.mz) || 1; return (e.nx * (x - e.mx) + e.nz * (z - e.mz)) / d };
const at = (x, z, r = 16) => { let best = null, near = r; for (const b of buildings) { const c = dim(b[1]), d = hypot(c.x - x, c.z - z); if (d < near && c.area > 120) { near = d; best = b[1] } } if (!best) console.warn('No shop at', x, z); return best };
function roofKit(p, y, panels = true) { // plant and rows of solar panels
  const c = dim(p), a = along(p), u = cos(a), v = sin(a), P = (s, t) => [c.x + u * s - v * t, c.z + v * s + u * t], inside = (s, t, r) => [[-r, -2], [r, -2], [r, 2], [-r, 2], [0, 0]].every(([i, j]) => insideRing(...P(s + i, t + j), p)), R = Math.sqrt(c.area) * 1.6;
  for (let t = -floor(R / 4) * 4, k = 0; t < R; t += 4, k++) for (let s = -floor(R / 11) * 11; s < R; s += 11) {
    if (!inside(s, t, 5.6)) continue; const q = luck(s + c.x, t + c.z);
    if (q > .93) { const e = P(s, t); block(e[0], y, e[1], 4.4, 1.8, 2.4, 0xc3c7c4, a); block(e[0], y + 1.8, e[1], 1.6, .3, 1.6, 0x4a5356, a) }
    else if (panels && q < .62) { const A = P(s - 5, t - .9), B = P(s + 5, t - .9), C = P(s + 5, t + .9), D = P(s - 5, t + .9); face([[A[0], y + .3, A[1]], [B[0], y + .3, B[1]], [C[0], y + .95, C[1]], [D[0], y + .95, D[1]]], 0x26344e) }
  }
}
function totem(x, z, a, brands, h = 9) {
  if (!open(x, z, 1.2, .8)) return;
  const y = elevation(x, z), n = brands.length; for (const s of [-1.6, 1.6]) pipe([x + cos(a) * s, y - .5, z + sin(a) * s], [x + cos(a) * s, y + h, z + sin(a) * s], .14, 0x6f7678);
  brands.forEach((k, i) => { const q = y + h - .9 - i * 1; block(x, q, z, 5.4, .8, .4, BRANDS[k][3], a); for (const e of [-1, 1]) sign(x - sin(a) * .22 * e, q + .06, z + cos(a) * .22 * e, -sin(a) * e, cos(a) * e, 5.3, k) }); if (n) lampAt(x, y + h + .3, z); solidBox(x, z, 3.6, .5, a, 'wall')
}
// A supermarket on its own plot. The longest side that looks at `to` is the front.
function store(p, k, to, { h = 6.2, wall = 0xdcd8cc, pole, solar = true, deck = false, f = 0, extra } = {}) {
  if (!p) return;
  claim(p, h + .5); const c = BRANDS[k][3], { top, level } = nave(p, h, { wall, roof: deck ? 0x77787a : 0xc9cbc7, trim: c, skin: 0, plinth: 0x9a978e, bay: 0, panes: false, doors: false }), all = edgesOf(p);
  const front = all.filter(e => e.d > 6 && toward(e, to) > .3).sort((a, b) => b.d * toward(b, to) - a.d * toward(a, to))[0] || all.sort((a, b) => b.d - a.d)[0];
  for (const e of all) if (e.d > 3) { const m = e.at(e.d / 2, .07); block(m[0], top - 1.3, m[1], e.d, 1.2, .14, c, e.a) }
  const w = min(front.d * .86, 48), s0 = front.d / 2, g = max(...[-.3, 0, .3].map(t => elevation(...front.at(s0 + w * t, 1.5)))) + .05, m = front.at(s0, .16), q = front.at(s0, 1.3), b = front.at(s0, .24);
  block(...[front.at(s0, .06)].flatMap(e => [e[0], g - 1.4, e[1]]), w + .6, 4.8, .12, 0x5d6668, front.a); glass(m[0], g, m[1], front.nx, front.nz, w, 3.1, f); block(q[0], g + 3.4, q[1], w + 1.4, .35, 2.6, c, front.a);
  const W = min(front.d * .7, 15, (top - g - 3.8) / .125 * 1.35); sign(b[0], top - .25 - W * .125, b[1], front.nx, front.nz, W, k);
  for (let s = -w / 2 + 3; s < w / 2; s += 7) { const l = front.at(s0 + s, 1.6); lampAt(l[0], g + 3.3, l[1]) }
  // The way in for the lorries, on the longest side at the back.
  const back = all.filter(e => e !== front && toward(e, to) < .2 && e.d > 9).sort((a, b) => b.d - a.d)[0];
  if (back) for (const s of [.3, .55]) { const e = back.at(back.d * s, .08), y = max(level, elevation(...back.at(back.d * s, 3))); block(e[0], y, e[1], 3.4, 3.6, .14, 0x8c9291, back.a); block(e[0], y + 3.7, e[1], 4, .3, .9, 0x4a5356, back.a) }
  // Trolleys under a clear shelter.
  for (const s of [.18, .82, .5]) { const e = front.at(front.d * s, 8); if (!open(e[0], e[1], 2.4, 1)) continue; const y = elevation(...e), a = front.a, P = (i, j) => [e[0] + cos(a) * i - sin(a) * j, e[1] + sin(a) * i + cos(a) * j]; for (const i of [-3, 3]) for (const j of [-1.1, 1.1]) { const t = P(i, j); pipe([t[0], y, t[1]], [t[0], y + 2.3, t[1]], .06, 0x9aa19f) } block(e[0], y + 2.3, e[1], 6.6, .12, 2.8, c, a); for (let i = -2.4; i < 2.6; i += .55) { const t = P(i, 0); block(t[0], y + .35, t[1], .1, .6, 1.3, 0xb9c0be, a) } solidBox(e[0], e[1], 6.4, 2.4, a, 'wall'); break }
  roofKit(p, top + .02, solar && !deck);
  if (deck) for (let i = 0; i < 40; i++) { const { x, z } = dim(p), a = along(p), s = (i % 10 - 4.5) * 2.6, t = (floor(i / 10) - 1.5) * 9, X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t; if (insideRing(X, Z, p)) block(X, top + .03, Z, .1, .02, 4.8, 0xe6e3d8, a) }
  if (pole) totem(...pole, [k]); if (extra) extra(front, top, g)
}
// Windows set in rows on a wall: [height, how tall, how wide], every `step` m.
function windows(e, level, rows, step, { from = 0, to = e.d, sill = 0xc9c3b4, blind = 0xd9ceb4, skip } = {}) {
  const n = floor((to - from - .6) / step), m = (to - from - n * step) / 2; if (n < 1) return;
  for (const [y, h, w, bars] of rows) for (let i = 0; i < n; i++) {
    const s = from + m + (i + .5) * step; if (skip && skip(s, y)) continue;
    const q = luck(e.x + i, e.z + y), lit = q < .3, P = (a, b, r) => { const p = e.at(a, r); return [p[0], level + b, p[1]] }, pane = (a, A, b, B, r, c, g = 0) => face([P(s + a, y + b, r), P(s + A, y + b, r), P(s + A, y + B, r), P(s + a, y + B, r)], c, g), d = q > .72 ? h : q > .5 ? h * .4 : 0;
    pane(-w / 2 - .12, w / 2 + .12, -.12, h + .12, .05, sill); pane(-w / 2, w / 2, 0, h, .08, lit ? 0x8f8b76 : 0x2c3a43, lit ? .8 : 0);
    if (d) pane(-w / 2, w / 2, h - d, h, .1, blind); else pane(-.03, .03, 0, h, .1, sill); if (bars) for (let b = -w / 2 + .15; b < w / 2; b += .22) pane(b, b + .04, 0, h, .13, 0x23282b)
  }
}
// A building that the cadastre extract leaves out: outline, collision and front.
function missing(p, h, look = {}, rows = 3.1) {
  buildings.push([h, p, 1]); localObstacle(p, 'building', h).rise = h; claim(p, h);
  const { level: L, top } = nave(p, h, { wall: 0xe9e2d2, roof: 0xa29d92, trim: 0xcfc8b8, plinth: null, skin: 0, bay: 0, panes: false, doors: false, ...look });
  if (rows) for (const e of edgesOf(p)) if (e.d > 4) windows(e, L, Array.from({ length: max(1, floor(h / rows)) }, (_, i) => [1.05 + (look.from || 0) + i * rows, 1.4, 1.7, 0]).filter(r => r[0] + 1.7 < h), 3.3);
  return { level: L, top }
}
// A shop on the ground floor of whatever stands nearest to the street there.
const used = [];
function premises(x, z, k, w = 9) {
  let best = null, score = 60;
  for (const [h, p] of buildings) { if (h < 5 || hypot(p[0] - x, p[1] - z) > 90) continue; for (const e of edgesOf(p)) {
    if (e.d < 6.5) continue; const t = max(4, min(e.d - 4, (x - e.x) * (e.X - e.x) / e.d + (z - e.z) * (e.Z - e.z) / e.d)), m = e.at(t, 2.4), gap = roadGap(...m); if (gap < .2 || gap > 13) continue;
    const s = hypot(m[0] - x, m[1] - z) + gap * 1.5; if (s < score && !insideBuilding(m[0], m[1], elevation(...m)) && !used.some(q => hypot(q[0] - m[0], q[1] - m[1]) < 14)) { score = s; best = { e, t, m } } } }
  if (!best) { console.warn('No ground floor at', x, z); return }
  const { e, t, m } = best, W = min(w, e.d - .6), s = max(W / 2, min(e.d - W / 2, t)), ys = [-W / 2, 0, W / 2].map(q => elevation(...e.at(s + q, .8))), y = max(...ys) + .04, c = BRANDS[k][3]; used.push([...m, e.nx, e.nz]);
  const o = e.at(s, .2), f = e.at(s, .42), b = e.at(s, 1.12), n = e.at(s, .56); block(o[0], min(...ys) - .5, o[1], W + .3, y + 3.75 - min(...ys) + .5, .4, 0x565f61, e.a); glass(f[0], y, f[1], e.nx, e.nz, W, 2.65, ['armeria', 'armas', 'tiro'].includes(k) ? 2 : floor(luck(x, z) * 2)); block(n[0], y + 2.65, n[1], W + .4, 1.12, 1.08, c, e.a); const S = min(W, 8.6); sign(b[0], y + 2.68, b[1], e.nx, e.nz, S, k);
  for (const q of [-.3, .3]) { const l = e.at(s + W * q, .7); lampAt(l[0], y + 2.45, l[1]) }
  return { x: m[0], z: m[1], nx: e.nx, nz: e.nz }
}

// ------------------------------------------------------- the shopping centres
{ // Beside the southern exit, a long curved building with its car park in front.
  const p = at(-2060, -545, 60) || at(-2060, -520, 90), to = [-1955, -440];
  if (p) {
    claim(p, 13); const { top, level } = nave(p, 12, { wall: 0xe2d8c4, roof: 0xd6d2c6, trim: 0xb3292f, skin: 0, plinth: 0x9a8f80, bay: 0, panes: false, doors: false }), all = edgesOf(p).filter(e => e.d > 3 && toward(e, to) > .1);
    const shops = ['zarpa', 'levantera', 'marisma', 'faro', 'burger', 'timon', 'hogar', 'amarre', 'cesta']; let n = 0, run = 0;
    for (const e of all) { const m = e.at(e.d / 2, .1), g = max(level - 2, elevation(...e.at(e.d / 2, 3))) + .05, f = e.at(e.d / 2, .2), q = e.at(e.d / 2, 1.2);
      block(m[0], g - 1, m[1], e.d, 6.4, .16, 0x5b6466, e.a); glass(f[0], g, f[1], e.nx, e.nz, e.d, 4.2, n); block(q[0], g + 4.4, q[1], e.d + .6, .4, 2.6, 0xf1ece0, e.a); block(m[0], g + 9.2, m[1], e.d, .5, .3, 0xb3292f, e.a);
      for (let s = 4; s < e.d; s += 9) { const l = e.at(s, 1.8); lampAt(l[0], g + 4.3, l[1]) }
      run += e.d; if (e.d > 8 && run > 16) { run = 0; const k = shops[n++ % shops.length], b = e.at(e.d / 2, .3), W = min(e.d * .84, 12); sign(b[0], g + 5.6, b[1], e.nx, e.nz, W, k) } }
    const main = [...all].sort((a, b) => b.d - a.d)[0], b = main.at(main.d / 2, .6), a = main.a;
    block(b[0], top - 3, b[1], 40, 6.2, 1, 0xf4f1e8, a); { const f = main.at(main.d / 2, 1.14); sign(f[0], top - 2.3, f[1], main.nx, main.nz, 38, 'estrecho') }
    const g = max(level - 2, elevation(...main.at(main.d / 2, 4))); for (const s of [-12, 12]) { const c = main.at(main.d / 2 + s, 6.5); if (open(c[0], c[1], .7, .5)) { tube(c[0], g - .5, c[1], .5, .5, 9, 0xb3292f, 12); solidBox(c[0], c[1], 1, 1, 0, 'post') } } { const c = main.at(main.d / 2, 3.4); block(c[0], g + 8.4, c[1], 30, .6, 7, 0xb3292f, a); for (const s of [-9, 0, 9]) { const l = main.at(main.d / 2 + s, 5); lampAt(l[0], g + 8.3, l[1]) } }
    // The cinema: a dark box over the western end.
    { const x = -2163, z = -466; if (insideRing(x, z, p)) { block(x, top, z, 58, 7, 34, 0x35363c, -.42); const q = [x - sin(-.42) * 17.2, z + cos(-.42) * 17.2]; sign(q[0], top + 1.6, q[1], -sin(-.42), cos(-.42), 30, 'cine') } }
    roofKit(p, top + .02); for (const [x, z, t] of [[-1935, -500, 1.1], [-1990, -455, .6], [-2050, -400, .5], [-1925, -560, 1.2]]) totem(x, z, t, ['estrecho', 'marisma', 'cine', 'burger', 'levantera'], 14)
  }
}
{ // The hypermarket on the hill of Las Palomas, with shades over the cars.
  const p = at(-1800, -1550, 60), to = [-1850, -1380];
  store(p, 'hiper', to, { h: 9.4, wall: 0xe9e6dc, pole: [-1905, -1380, .4], extra: (front, top, g) => { for (const [f, k] of [[.16, 'faro'], [.3, 'zarpa'], [.72, 'hogar'], [.86, 'amarre']]) { const b = front.at(front.d * f, .3); sign(b[0], g + 3.9, b[1], front.nx, front.nz, min(8, front.d * .13), k) } } });
  totem(-1960, -1440, 1.2, ['palomas', 'hiper', 'faro', 'hogar'], 13)
}

// Shades over the bays: the cadastre lists them as buildings.
function shade(p) {
  const { x, z } = dim(p), a = along(p), u = cos(a), v = sin(a), S = [], Q = []; for (let i = 0; i < p.length; i += 2) { S.push((p[i] - x) * u + (p[i + 1] - z) * v); Q.push((p[i + 1] - z) * u - (p[i] - x) * v) }
  const s0 = min(...S), s1 = max(...S), t0 = min(...Q), t1 = max(...Q), t = (t0 + t1) / 2, P = (s, q) => [x + u * s - v * q, z + v * s + u * q]; clear(p); yard(p, '#6b6b6b', 1.5);
  let y = -Infinity; for (let s = s0; s <= s1; s += 4) y = max(y, elevation(...P(s, t)));
  for (let s = s0 + 2; s < s1; s += 6.5) { const q = P(s, t); if (!insideRing(...q, p)) continue; const g = elevation(...q); pipe([q[0], g - .4, q[1]], [q[0], y + 2.8, q[1]], .13, 0xd9dcd8); for (const e of [t0 + .5, t1 - .5]) { const r = P(s, e); pipe([q[0], y + 2.2, q[1]], [r[0], y + 2.85, r[1]], .07, 0xd9dcd8) } solidBox(q[0], q[1], .3, .3, a, 'wall') }
  const ring = []; for (let i = 0; i < p.length; i += 2) ring.push(new T.Vector2(p[i], p[i + 1])); for (const f of T.ShapeUtils.triangulateShape(ring, [])) for (const k of [2.85, 3.03]) face(f.map(i => [ring[i].x, y + k, ring[i].y]), k > 3 ? 0xe4e6e1 : 0xb9bdb9);
  for (const e of edgesOf(p)) block(e.mx, y + 2.8, e.mz, e.d, .28, .08, 0xf4f4ef, e.a); for (let s = s0 + 5; s < s1 - 3; s += 13) { const q = P(s, t); lampAt(q[0], y + 2.3, q[1]) }
}
for (const [x0, z0, x1, z1] of [[-2035, -1560, -1660, -1340], [-1400, 1960, -1235, 2052], [-1345, -1962, -1275, -1890], [-205, 1585, -170, 1603]])
  for (const [, p] of [...buildings]) { const c = dim(p); if (c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1 && c.area > 60 && c.area < 1200 && !insideRing(-1242, 1954, p)) shade(p) }

// ------------------------------------------------ supermarkets on their plots
store(at(-1372, 2010), 'nortea', [-1330, 1940], { pole: [-1330, 1990, .2] });
store(at(-1290, 2072, 26), 'baldo', [-1270, 2000], { pole: [-1225, 2032, 1.1], f: 1 });
store(at(-1242, 1954), 'burger', [-1240, 1990], { h: 5, wall: 0xc9b79a, solar: false, pole: [-1262, 1975, .3] });
store(at(-1162, 2014), 'pollo', [-1190, 2000], { h: 5, wall: 0xf0ece0, solar: false });
store(at(-192, 1619), 'gavia', [-190, 1590], { pole: [-150, 1597, .4] });
store(at(-97, 1735), 'marisma', [-60, 1700], { h: 6.6, pole: [-72, 1700, 1.1] });
store(at(-1040, -1172, 20), 'marisma', [-1085, -1190], { h: 7.4 });
store(at(-1178, 1228, 22), 'marisma', [-1130, 1235], { h: 6.4, deck: true });
store(at(-1905, -707, 25), 'nortea', [-1860, -690], { h: 6.2, wall: 0xe6e3da });
store(at(-1322, -1885, 25), 'baldo', [-1300, -1920], { pole: [-1287, -1903, 1.1], f: 1 });
store(at(-1263, -2723, 25), 'cesta', [-1240, -2660], { h: 6 });

// The block of Alamillos (OpenStreetMap way 283080092): three floors of flats in
// an L round a court, under a tiled roof, with the supermarket below.
{
  const p = [-912.9,-2817,-862,-2810.1,-873.1,-2765.8,-888.5,-2770.6,-880.9,-2794.7,-916.6,-2799.5], { top } = missing(p, 10.6, { wall: 0xe6cfa6, roof: 0x8d8579, trim: 0xf1ece0, from: 3.4 });
  for (const e of edgesOf(p)) if (e.d > 6) { const A = e.at(-.5, .7), B = e.at(e.d + .5, .7), C = e.at(e.d - 4, -4), D = e.at(4, -4); face([[A[0], top + .1, A[1]], [B[0], top + .1, B[1]], [C[0], top + 2.4, C[1]], [D[0], top + 2.4, D[1]]], 0x9a5a40); face([[A[0], top + .05, A[1]], [B[0], top + .05, B[1]], [C[0], top + .02, C[1]], [D[0], top + .02, D[1]]], 0xd9d2c2) }
}
// --------------------------------------------- shops under a block of flats
for (const [x, z, k, w] of [
  [-597, -217, 'express'], [-756, -827, 'express'], [-1046, -309, 'cesta', 12], [-995, 1132, 'cesta'], [-1225, -1373, 'cesta'], [-1509, -714, 'cesta', 11],
  [-2727, -1150, 'capazo'], [-1455, -331, 'capazo'], [-2038, -2003, 'capazo'], [-37, 1983, 'capazo'], [-2635, 1585, 'gavia'], [-880, -678, 'gavia'], [-999, -2028, 'gavia'], [-852, -1802, 'cesta', 11], [-1066, -73, 'cesta'], [-868, -2800, 'marisma', 13],
  [-1995, 74, 'noche', 7], [-1234, 1737, 'noche', 7], [-818, -335, 'burger'], [-1442, -1187, 'pollo'], [-329, 1277, 'pollo']]) premises(x, z, k, w);

// The gun shops (play/gunshops.js opens the counter at each door).
hub.gunshops ||= [];
for (const [x, z, k] of [[-700, -120, 'armeria'], [-1385, -1010, 'armas'], [-330, 1200, 'tiro'], [-1240, 1650, 'armeria'], [-1290, -2820, 'armas'], [8190, -3900, 'tiro'], [5040, -8850, 'armeria'], [-4680, -6050, 'armas']]) { const d = premises(x, z, k, 9); if (d) hub.gunshops.push({ name: { armeria: 'Armería El Levantazo', armas: 'Armería Tío Curro', tiro: 'Caza y Tiro La Perdiz' }[k], x: d.x, z: d.z }) }

raiseSheet(points, uvs, panel(atlas, low ? '' : 'c+=t.rgb*t.rgb*lampK*.55;'));
settle();

export { BRANDS, missing, windows, at, edgesOf, toward, used };
