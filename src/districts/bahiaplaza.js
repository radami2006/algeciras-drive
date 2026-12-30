import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, buildings, cos, floor, hypot, min, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { luck, roadGap } from './campo.js';
import { CLAD, block, claim, face, nave, settle, tube } from './naves.js';
import { axes, cloth, floorOf, gallery, railing } from './laminas.js';
register({ get bahiaplaza() { return bahiaplaza } });

// The retail park beside the A-7 at Palmones: the shopping centre with its
// cinema behind brown slats, the grey block of the electronics store with the
// offices and the hotel on top, the sports store, the coloured row of shops,
// the leisure centre, the hamburger house and the petrol station.
// Plans: INSPIRE buildings of the Dirección General del Catastro and
// OpenStreetMap (ODbL), corrected on the PNOA orthophoto. Heights: normalised
// surface model of the PNOA-LiDAR (both of the IGN, CC BY 4.0). Fronts by eye
// from Google Street View, December 2026. Every trade name is invented, like
// those of comercios.js; what stands behind the slats, the back yards and the
// inside of the entrance are approximate.
const TURN = .61163, G = 5;
const f = axes(668.3, -6571.4, TURN, G), { bx, wall, slab, rod, P } = f;
// Ceiling lamps, flat enough not to show by day.
const lampAt = (x, y, z) => block(x, y - .1, z, .3, .31, .3, 0xf6e6c4, 0, 1);
const OCHRE = 0xc3b193, DARKROOF = 0x7a777c, WHITEROOF = 0xe4e1d8, STEEL = 0xa9aca8, SOOT = 0x47474a, GREY = 0x9a9d9e, CREAM = 0xcfc3ae, RED = 0xc32a33;
const own = [[668.3, -6571.4, 16], [660.3, -6419.5, 15.4], [654.3, -6397.2, 7.5], [667, -6481.2, 9.2], [534.7, -6575.7, 6.8], [649.9, -6655.9, 7], [603.3, -6629.1, 5], [532.4, -6458.3, 9.6], [505.6, -6480, 9], [469.3, -6410.7, 10], [618.6, -6638.8, 3]];
for (const [x, z, h] of own) { const b = buildings.find(([, p]) => p[0] === x && p[1] === z); if (b) claim(b[1], h); else console.warn('No outline at', x, z) }
for (const [x, z] of [[775.1, -6652.6], [769.5, -6663.8]]) { const b = buildings.find(([, p]) => p[0] === x && p[1] === z); if (b) claim(b[1], .1) }

// Paved from the motorway to calle Brújula, with lawns on the east side.
floorOf([459, -6523, 480, -6563, 521, -6608, 553, -6635, 578, -6645, 604, -6663, 651, -6675, 691, -6683, 730, -6700, 776, -6667, 813, -6640, 827, -6622, 826, -6593, 796, -6548, 765, -6505, 744, -6483, 701, -6428, 670, -6395, 641, -6378, 567, -6338, 480, -6303, 440, -6333, 380, -6378, 354, -6403, 420, -6473], '#a19e98');
for (const q of [[105, 3, 114, 3, 114, 60, 107, 60], [113, 82, 118, 82, 118, 108, 113, 108], [-22, -40, -18, -40, -18, 0, -22, 0]]) floorOf([0, 2, 4, 6].flatMap(i => P(q[i], q[i + 1])), '#8f9a66', false);
// Red bays by the gate of the store, terracotta and blue ones on the forecourt.
floorOf([[41, -72], [48, -72], [48, -30], [41, -30]].flatMap(q => P(...q)), '#b0776a'); floorOf([[-23, 3], [-7, 3], [-7, 72], [-23, 60]].flatMap(q => P(...q)), '#b5aa9c');

// -------------------------------------------------------------------- sheets
const kit = gallery(2048, 2304), S = {};
const swirl = (c, x, y, r, n, ink) => { c.fillStyle = ink; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; c.beginPath(); c.moveTo(x + r * .12 * cos(a), y + r * .12 * sin(a)); c.quadraticCurveTo(x + r * .6 * cos(a + .1), y + r * .6 * sin(a + .1), x + r * cos(a + .75), y + r * sin(a + .75)); c.quadraticCurveTo(x + r * .75 * cos(a + .55), y + r * .75 * sin(a + .55), x + r * .12 * cos(a + .9), y + r * .12 * sin(a + .9)); c.fill() } };
// The big red letters with a whirl between the two words.
S.marea = kit.card(1400, 230, (c, w, h) => {
  c.textBaseline = 'middle'; c.font = 'italic 900 200px Arial, sans-serif'; c.lineWidth = 7; c.strokeStyle = '#8f1720'; c.fillStyle = '#d8232f';
  for (const [t, x, k] of [['Marea', 300, 540], ['Mundo', 1085, 580]]) { c.save(); c.translate(x, h / 2 + 8); c.scale(k / c.measureText(t).width, 1); c.textAlign = 'center'; c.strokeText(t, 0, 0); c.fillText(t, 0, 0); c.restore() }
  swirl(c, 688, h / 2, 108, 11, '#d8232f')
});
S.mareaBoard = kit.card(700, 120, (c, w, h) => { c.fillStyle = '#c3202b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = 'italic 900 84px Arial, sans-serif'; c.fillText('Marea', 165, h / 2 + 4); c.fillText('Mundo', 535, h / 2 + 4); swirl(c, 345, h / 2, 48, 11, '#fff') });
S.cine = kit.card(620, 420, (c, w, h) => {
  c.fillStyle = '#efece4'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  // Beams of a projector fanning out, green over red.
  for (let i = 0; i < 6; i++) { c.lineWidth = 13; c.strokeStyle = i < 3 ? '#3f9a5e' : '#c7343a'; c.beginPath(); c.moveTo(330, 50 + i * 19); c.quadraticCurveTo(410, 60 + i * 19, 470 - i * 8, 20 + i * 27); c.stroke() }
  c.fillStyle = '#c7343a'; c.textAlign = 'center'; c.font = 'italic 900 100px Arial, sans-serif'; c.fillText('ORFEÓN', 300, 265); c.font = 'italic 900 82px Arial, sans-serif'; c.fillText('MULTICINES', 310, 345); c.fillStyle = '#5c5a57'; c.font = '500 34px Arial, sans-serif'; c.fillText('12 salas · sesión golfa', 310, 395)
});
S.bahia = kit.card(700, 170, (c, w, h) => {
  c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); ['#d8473f', '#e8a33a', '#4c9f6b', '#3f7fb4', '#9a5aa5', '#d9628f'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(90 + 44 * cos(i * PI / 3), h / 2 + 44 * sin(i * PI / 3), 25, 0, 7); c.fill() });
  c.fillStyle = '#c8344a'; c.textBaseline = 'middle'; c.font = '800 96px Arial, sans-serif'; c.fillText('Bahía', 180, h / 2 - 24); c.font = '700 58px Arial, sans-serif'; c.fillText('Grande', 440, h / 2 + 36)
});
S.amura = kit.name('AMURA|salón de juego', '#e9b520', '#1c2a55', { w: 460, h: 300, font: '900 120px Arial, sans-serif' });
S.amuraLong = kit.name('AMURA · SALONES DE JUEGO', '#e9b520', '#1c2a55', { w: 900, h: 80, font: '800 58px Arial, sans-serif' });
S.pizza = kit.card(420, 480, (c, w, h) => { c.fillStyle = '#a92a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9a045'; c.beginPath(); c.arc(210, 180, 150, 0, 7); c.fill(); for (let i = 0; i < 26; i++) { c.fillStyle = ['#c4442f', '#f0e2b4', '#4f7c3a'][i % 3]; const a = i * 2.4, r = 26 * Math.sqrt(i); c.beginPath(); c.arc(210 + r * cos(a), 180 + r * sin(a), 13, 0, 7); c.fill() } c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'italic 700 74px Georgia, serif'; c.fillText('La Tarantella', 210, 425, 390) });
S.ocio = kit.card(420, 480, (c, w, h) => { c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = ['#d8473f', '#e8a33a', '#4c9f6b', '#3f7fb4', '#9a5aa5'][i % 5]; c.beginPath(); c.arc(w * luck(i, 3), 130 * luck(i, 5), 6 + 12 * luck(i, 7), 0, 7); c.fill() } c.textAlign = 'center'; c.fillStyle = '#5b3a86'; c.font = '900 52px Arial, sans-serif'; c.fillText('LÁSER PALMAR', 210, 190); c.fillStyle = '#c23b59'; c.fillText('BOLERA BAHÍA', 210, 250); c.font = '700 26px Arial, sans-serif'; ['Umbral', 'Sardina Café', 'Jade', 'Levante Moda', 'Lucero', 'Tarantella', 'El Barbero', 'Cobalto', 'Nudo'].forEach((t, i) => { c.fillStyle = ['#1f3a6e', '#2f2f31', '#a92a2a'][i % 3]; c.fillText(t, 80 + i % 3 * 130, 310 + floor(i / 3) * 55, 120) }) });
const boards = [['CAIMÁN|outlet', '#f1efe9', '#2e5b3c'], ['pizzavela', '#c8313d', '#fff'], ['BURGER|PONIENTE', '#f1ede3', '#c4432b'], ['LUCERO|DINER', '#263463', '#fff'], ['La|Tarantella', '#a92a2a', '#fff'], ['MOBILIA', '#22335c', '#fff'], ['UMBRÍA|deportes', '#f1efe9', '#283f86'], ['Ávalos', '#a4353b', '#fff'], ['EL|BARBERO', '#eeebe2', '#2c2b2b'], ['NOTTING|PALMAR', '#b8323a', '#fff'], ['SARDINA|café', '#3b3f42', '#efe6cf'], ['CIEN|BOCADOS', '#2b4c57', '#f3ead2'], ['LEVANTE', '#f1efe9', '#4b4b4d'], ['CANTINA', '#e9e5da', '#2a4a55']].map(([t, b, i]) => kit.name(t, b, i, { w: 230, h: 230, font: '900 64px Arial, sans-serif', fill: .84 }));
S.triatlon = kit.name('TRIATLÓN', '#1c5fae', '#fff', { w: 700, h: 190, font: 'italic 900 150px Arial, sans-serif' });
S.outdoor = kit.card(480, 180, (c, w, h) => { c.fillStyle = '#d9b758'; c.fillRect(0, 0, 175, h); c.fillStyle = '#22252a'; c.font = '700 34px Arial, sans-serif'; c.fillText('Bajamos', 14, 70); c.fillText('la cuesta', 14, 110); c.fillStyle = '#9fb7c4'; c.fillRect(175, 0, 305, h); c.fillStyle = '#d5dde0'; c.beginPath(); c.moveTo(175, 130); c.lineTo(270, 40); c.lineTo(350, 110); c.lineTo(420, 60); c.lineTo(480, 120); c.lineTo(480, h); c.lineTo(175, h); c.fill(); c.fillStyle = '#54606a'; c.fillRect(330, 60, 34, 90); c.fillStyle = '#b5553c'; c.fillRect(322, 70, 22, 50); c.beginPath(); c.fillStyle = '#c69a7b'; c.arc(350, 48, 14, 0, 7); c.fill() });
const toy = ['#d8323c', '#e58a2c', '#3f8f4f', '#2f6fb5', '#7d4a9c'];
const toyName = (c, t, x, y, size, w) => { c.font = `900 ${size}px "Arial Rounded MT Bold", Arial, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; const m = c.measureText(t).width, k = w / m; let o = 0; [...t].forEach((l, i) => { c.save(); c.translate(x + o * k, y + (i % 2 ? 5 : -5)); c.scale(k, 1); c.fillStyle = toy[i % 5]; c.fillText(l, 0, 0); c.restore(); o += c.measureText(l).width }) };
S.timon = kit.card(620, 150, (c, w, h) => { c.fillStyle = '#efeee9'; c.fillRect(0, 0, w, h); toyName(c, 'TIMÓN JUGUETES', 20, h / 2, 100, w - 40) });
S.zapatos = kit.name('Amarre|zapatos', '#e8c21c', '#26221c', { w: 330, h: 150, font: '900 76px Arial, sans-serif' });
S.casa = kit.name('CASA CABO', '#3b9253', '#fff', { w: 330, h: 150, font: '900 90px Arial, sans-serif' });
S.sueno = kit.name('NORDIK|hogar', '#233f7c', '#fff', { w: 330, h: 150, font: '900 76px Arial, sans-serif' });
S.perla = kit.name('Mascotas Cala', '#c3323a', '#fff', { w: 330, h: 90, font: '800 56px Arial, sans-serif' });
S.prisma = kit.name('Z&A', '#4a4b50', '#e9e7e2', { w: 200, h: 200, font: '900 100px Georgia, serif' });
S.jade = kit.card(560, 190, (c, w, h) => { c.fillStyle = '#3f8f4a'; c.font = '900 84px Arial, sans-serif'; c.fillText('JADE', 20, 90); c.fillStyle = '#c03b34'; c.font = '800 56px Arial, sans-serif'; c.fillText('BUFET LIBRE', 235, 82, 320); c.fillStyle = '#5a5c5d'; c.font = '600 34px Arial, sans-serif'; c.fillText('pescado y carne', 22, 140) });
S.fauna = kit.card(620, 160, (c, w, h) => { c.fillStyle = '#f3efe8'; c.fillRect(0, 0, 360, h); c.fillStyle = '#c03035'; c.font = '800 44px Arial, sans-serif'; c.fillText('Grandes', 150, 66); c.fillText('ofertas', 150, 116); c.fillStyle = '#6e6b67'; c.beginPath(); c.ellipse(75, 95, 48, 38, 0, 0, 7); c.fill(); c.beginPath(); c.arc(75, 50, 28, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '900 120px Arial, sans-serif'; c.fillText('ANIMA', 385, 122, 230) });
S.mobilia = kit.name('MOBILIA · todo para el hogar', '#2456a0', '#fff', { w: 620, h: 90, font: '800 56px Arial, sans-serif' });
S.parrilla = kit.card(620, 100, (c, w, h) => { c.fillStyle = '#eceae4'; c.font = '900 92px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('A LA BRASA', 10, h / 2 + 4, 600) });
S.brasa = kit.name('PONIENTE', '#a33327', '#f2b73a', { w: 300, h: 100, font: '900 70px Arial, sans-serif' });
S.orbita = kit.card(700, 150, (c, w, h) => { c.fillStyle = '#26282c'; c.fillRect(0, 0, w, h); c.lineWidth = 15; for (const [r, k] of [[46, '#e2572b'], [30, '#f0f0ee']]) { c.strokeStyle = k; c.beginPath(); c.arc(120, h / 2, r, .5, 5); c.stroke() } c.fillStyle = '#f0f0ee'; c.font = 'italic 900 104px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('órbita', 185, h / 2, 330); c.fillStyle = '#3f8fd0'; c.font = '800 60px Arial, sans-serif'; c.fillText('MEGA', 530, h / 2 + 12) });
S.orbitaAds = kit.card(620, 230, (c, w, h) => { const p = [['#24468f', 'ZONA|RÁPIDA', '#fff'], ['#3f93c4', 'aro|gigante', '#fff'], ['#25365f', 'órbita', '#e2572b']]; p.forEach(([b, t, k], i) => { c.fillStyle = b; c.fillRect(i * 207, 0, 200, h); c.fillStyle = k; c.textAlign = 'center'; c.font = '900 46px Arial, sans-serif'; t.split('|').forEach((l, j, a) => c.fillText(l, i * 207 + 100, h / 2 + (j - (a.length - 1) / 2) * 54 + 14, 180)) }) });
S.hotel = kit.name('MH', '#e9e9e6', '#33466f', { w: 220, h: 200, font: '900 130px Arial, sans-serif', fill: .6, more: (c, w) => { c.fillStyle = '#33466f'; c.font = '600 24px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('HOTEL', w / 2, 186) } });
S.offices = kit.name('Oficinas Las Marismas|desde 330 €', '#2f63ae', '#fff', { w: 560, h: 150, font: '800 60px Arial, sans-serif' });
S.pantalla = kit.card(400, 170, (c, w, h) => { c.fillStyle = '#17191d'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8e8e6'; c.font = '700 26px Arial, sans-serif'; c.fillText('VISTA 8K', 20, 40); c.fillText('cine en el salón', 20, 140); const g = c.createLinearGradient(200, 0, 400, 170); g.addColorStop(0, '#d0503a'); g.addColorStop(1, '#3a6fb0'); c.fillStyle = g; c.fillRect(215, 28, 165, 95) });
S.liquida = kit.name('LIQUIDACIÓN', '#c3202b', '#fff', { w: 330, h: 80, font: '900 60px Arial, sans-serif' });
S.niebla = kit.name('Niebla', '#1f4c9a', '#fff', { w: 300, h: 80, font: 'italic 900 64px Arial, sans-serif' });
S.precios = kit.card(200, 440, (c, w, h) => { c.fillStyle = '#1f4c9a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'italic 900 110px Arial, sans-serif'; c.fillText('N', 100, 110); c.font = '700 34px Arial, sans-serif'; c.fillText('Niebla', 100, 155); ['Diésel 1,389', 'Sin 95 1,449', 'Sin 98 1,599', 'AdBlue 0,89'].forEach((t, i) => { c.fillStyle = '#f1efe9'; c.fillRect(14, 185 + i * 60, 172, 48); c.fillStyle = '#22252a'; c.font = '700 25px Arial, sans-serif'; c.fillText(t, 100, 218 + i * 60) }) });
S.motor = kit.name('LEVANTE MOTOR', '#e6b71d', '#26262a', { w: 560, h: 90, font: '900 64px Arial, sans-serif' });

// Brown slats on steel posts, with the ochre wall in the gaps.
const slats = cloth(1024, 512, 18, (c, w, h) => {
  for (let i = 0; i < 24; i++) {
    const y = i * h / 24;
    for (let k = 0; k < 6; k++) { const v = luck(i, k + 3); if (v > .93) continue; c.fillStyle = `rgb(${100 + 30 * luck(k, i)},${74 + 22 * luck(k, i)},${58 + 18 * luck(k, i)})`; c.fillRect(k * w / 6, y + 2, w / 6, h / 24 * .62); c.fillStyle = '#4a3428'; c.fillRect(k * w / 6, y + 2 + h / 24 * .5, w / 6, h / 24 * .14) }
  }
  c.fillStyle = '#6b5a4c'; for (let k = 0; k < 12; k++) c.fillRect(k * w / 12, 0, k % 2 ? 4 : 8, h)
});
// Glass fronts of shops: white frames, goods, some papered over.
const shops = cloth(2048, 256, 48, (c, w, h) => {
  c.fillStyle = '#30353a'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const x = i * 256, tone = ['#2f6e72', '#b8b4aa', '#8f3035', '#3b3f44', '#c9c5ba', '#5b4a3a', '#24406e', '#a7a39a'][i];
    c.fillStyle = tone; c.fillRect(x, 0, 256, 46); c.fillStyle = '#e9e6de'; c.font = '800 30px Arial, sans-serif'; c.textAlign = 'center'; if (i % 2 === 0) c.fillText(['Umbría', 'Ávalos', 'Caimán', 'Bahía Tabacos'][i / 2], x + 128, 35);
    for (let j = 0; j < 4; j++) {
      const q = luck(i, j + 11), X = x + 8 + j * 61; c.fillStyle = q < .2 ? '#e7e4dc' : '#3f5158'; c.fillRect(X, 56, 55, 190); if (q < .2) continue;
      for (let n = 0; n < 9; n++) { c.fillStyle = ['#c98a3a', '#b04a3a', '#d9d2bf', '#5f8a6a', '#4a6a92'][floor(luck(n + i, j) * 5)]; c.fillRect(X + 5 + 48 * luck(n, i + j), 110 + 110 * luck(j, n + i), 9, 16) }
      c.fillStyle = '#ffffff26'; c.beginPath(); c.moveTo(X, 246); c.lineTo(X + 30, 56); c.lineTo(X + 48, 56); c.lineTo(X + 18, 246); c.fill()
    }
    c.fillStyle = '#d5d3cc'; for (let j = 0; j <= 4; j++) c.fillRect(x + 3 + j * 61, 50, 5, 206)
  }
  c.fillStyle = '#8b8881'; c.fillRect(0, 246, w, 10)
}, 'c+=t.rgb*t.rgb*lampK*.6;');
// Grey block: precast concrete, a band of ribbed sheet, two rows of windows.
const block3 = cloth(1024, 1024, 15.5, (c, w, h) => {
  const Y = m => h * (1 - m / 15.4);
  c.fillStyle = '#b7aa95'; c.fillRect(0, Y(7.2), w, h - Y(7.2)); for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(${120 + 40 * luck(k, 1)},105,85,.10)`; c.fillRect(k * w / 6, Y(7.2), w / 6, h) } c.fillStyle = '#93876f'; for (let k = 0; k < 6; k++) c.fillRect(k * w / 6, Y(7.2), 3, h); c.fillStyle = '#a08c6b66'; for (const m of [1.8, 3.6, 5.4]) c.fillRect(0, Y(m), w, 2);
  for (let i = 0; i < 13; i++) { const y = Y(9.4) + i * (Y(7.2) - Y(9.4)) / 13; c.fillStyle = '#b6babb'; c.fillRect(0, y, w, 7); c.fillStyle = '#787d80'; c.fillRect(0, y + 7, w, 5) }
  c.fillStyle = '#8f9496'; c.fillRect(0, 0, w, Y(9.4)); c.fillStyle = '#7b8082'; for (let k = 0; k < 5; k++) c.fillRect(k * w / 5, 0, 2, Y(9.4)); c.fillRect(0, Y(12), w, 3);
  for (const [m, M] of [[9.9, 11.1], [12.9, 14.1]]) for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const x = k * w / 5 + 22 + j * 54; c.fillStyle = '#c9cdcc'; c.fillRect(x, Y(M), 52, Y(m) - Y(M)); c.fillStyle = luck(k + j, m) < .8 ? '#5a7da6' : '#8fa9bd'; c.fillRect(x + 3, Y(M) + 3, 46, Y(m) - Y(M) - 6) }
}, 'c+=vec3(1.,.8,.5)*lampK*step(.12,t.b-t.r)*.22;');
// Row of shops in charcoal sheet with coloured panes between round columns.
const row = cloth(2048, 512, 66, (c, w, h) => {
  const Y = m => h * (1 - m / 9.4), B = w / 8; c.fillStyle = '#5d5b5b'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a4949'; for (let y = 0; y < h; y += 9) c.fillRect(0, y, w, 3);
  for (let k = 0; k < 8; k++) {
    const x = k * B; c.fillStyle = '#3c3b3c'; c.fillRect(x + 30, Y(8.2), B - 60, Y(4.6) - Y(8.2));
    for (let j = 0; j < 4; j++) { c.fillStyle = ['#c9a72e', '#3f8b48', '#a93039', '#2c3f75', '#c77a2c', '#4b2d58'][floor(luck(k * 3 + j, 5) * 6)]; const X = x + 38 + j * (B - 76) / 4; c.fillRect(X, Y(8), (B - 76) / 4 - 5, Y(5.7) - Y(8)); c.fillStyle = '#00000026'; for (let i = 1; i < 4; i++) { c.fillRect(X, Y(8) + i * 30, (B - 76) / 4 - 5, 2) } c.fillRect(X + (B - 76) / 8, Y(8), 2, Y(5.7) - Y(8)) }
    c.fillStyle = '#4e4d4e'; c.fillRect(x + 24, Y(5.5), B - 48, Y(4.2) - Y(5.5)); c.fillStyle = '#33444c'; c.fillRect(x + 24, Y(3.4), B - 48, h); c.fillStyle = ['#a9323a', '#3f8b48', '#c9a72e', '#2c3f75'][k % 4]; c.fillRect(x + B * .3, Y(4.2), B * .4, Y(3.3) - Y(4.2)); for (let j = 0; j <= 4; j++) c.fillRect(x + 24 + j * (B - 52) / 4, Y(3.3), 5, h);
    for (let j = 0; j < 4; j++) { c.fillStyle = luck(k, j + 9) < .4 ? '#d9d4c6' : '#56707a'; c.fillRect(x + 34 + j * (B - 52) / 4, Y(2.7), 34, 40) }
  }
}, 'c+=t.rgb*t.rgb*lampK*.3;');
// Curtain wall of dark steel.
const glass = cloth(512, 512, 14, (c, w, h) => { c.fillStyle = '#2f3a40'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const q = luck(i, j + 21); c.fillStyle = q < .3 ? '#52656c' : q < .6 ? '#41535b' : q < .72 ? '#8a6f62' : '#384950'; c.fillRect(i * 64 + 4, j * 64 + 3, 57, 58) } c.fillStyle = '#a7aaa7'; for (let i = 0; i < 8; i += 2) c.fillRect(i * 64, 0, 5, h) }, 'c+=t.rgb*t.rgb*lampK*.8;');
const blue = cloth(512, 256, 18, (c, w, h) => { c.fillStyle = '#cfd2d2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { c.fillStyle = luck(i, j + 2) < .3 ? '#41668a' : '#2f506f'; c.fillRect(i * 64 + 3, j * 85 + 3, 58, 79) } }, 'c+=t.rgb*t.rgb*lampK*.5;');
const on = (card, s0, t0, s1, t1, y0, y1) => f.hangOn(kit, card, s0, t0, s1, t1, y0, y1), dress = (c, s0, t0, s1, t1, y0, y1, ...m) => f.hangOn(c, null, s0, t0, s1, t1, y0, y1, ...m);
const post = (s, t, y0, y1, c = STEEL, r = .16) => bx(s - r, t - r, s + r, t + r, y0, y1, c);

// ------------------------------------------------------- the shopping centre
{
  const foot = -2.2;
  // The two long bodies and the pale roof of the mall between them.
  bx(0, 4, 104, 55, foot, 16, OCHRE); bx(6, 64, 106, 107.5, foot, 16, OCHRE); bx(12, 54.8, 104.4, 64.2, foot, 14.6, 0xd8d3c7);
  slab(1, 5, 103, 54, 16.06, DARKROOF); slab(7, 65, 105, 106.5, 16.06, DARKROOF); slab(12, 55, 104.4, 64, 14.66, WHITEROOF); slab(90, 38, 103.5, 54.6, 16.12, WHITEROOF);
  for (const [s0, t0, s1, t1] of [[0, 4, 104, 4.4], [0, 54.6, 104, 55], [0, 4, .4, 55], [103.6, 4, 104, 55], [6, 64, 106, 64.4], [6, 107.1, 106, 107.5], [6, 64, 6.4, 107.5], [105.6, 64, 106, 107.5]]) bx(s0, t0, s1, t1, 16, 16.7, 0xd2b48a);
  for (let k = 0; k < 8; k++) { bx(9 + k * 4.4, 66.5, 11.4 + k * 4.4, 69.6, 16, 16.4, 0xe9e8e2); bx(70 + k * 3.9, 48.5, 72.4 + k * 3.9, 51.6, 16, 16.4, 0xe9e8e2) }
  for (const [s, t] of [[18, 42], [30, 27], [48, 27], [62, 27], [80, 27], [17, 92], [34, 92], [52, 92], [66, 82], [84, 90], [98, 88]]) { bx(s - 1.4, t - 1.4, s + 1.4, t + 1.4, 16, 17.4, 0xdedfda); bx(s - 1.5, t - 1.5, s + 1.5, t + 1.5, 17.4, 17.6, 0xf0f0ea) }
  // Screens of slats: [from, to], front shown to the left of the way.
  const screens = [[-6, 0, 104.4, 0], [104.4, 0, 104.4, 50], [-6, 27, 0, 27], [-6, 55, -6, 27], [0, 55, -6, 55], [-5.6, 112, -5.6, 76], [-5.6, 76, 6, 76], [108, 111.5, -5.6, 111.5], [112, 80, 112, 111.5], [106, 80, 112, 80], [0, 27, 0, 0]];
  for (const [s0, t0, s1, t1] of screens) {
    dress(slats, s0, t0, s1, t1, 5.2, 14.9);
    const d = hypot(s1 - s0, t1 - t0), n = Math.max(1, Math.round(d / 6.5)), ns = (t1 - t0) / d, nt = -(s1 - s0) / d;
    for (let i = 0; i <= n; i++) post(s0 + (s1 - s0) * i / n - ns * .22, t0 + (t1 - t0) * i / n - nt * .22, foot, 15.1);
    f.rod(s0, t0, 15, s1, t1, 15, .1, 0x6d5648); f.rod(s0, t0, 5.1, s1, t1, 5.1, .1, 0x6d5648)
  }
  // Galleries behind them with the machines of the air conditioning.
  bx(-6, 0, 104, 4, 4.6, 4.9, 0xb9b3a6); bx(0, 107.5, 108, 111.4, 4.6, 4.9, 0xa8a299); bx(-6, 27, 0, 55, 4.6, 4.9, 0xb9b3a6); bx(-5.5, 76, 6, 111.4, 4.6, 4.9, 0xb9b3a6); bx(106, 80, 112, 111.4, 4.6, 4.9, 0xa8a299);
  for (let s = 8; s < 104; s += 15.5) { bx(s, .8, s + 6, 3.4, 11.6, 14, 0xc9cac5); bx(s + 6, 1.4, s + 9, 2.6, 12.2, 13.2, 0xdad8cf); bx(s, 108.2, s + 6, 110.8, 11.6, 14.4, 0xc9cac5); bx(s + 6, 109, s + 9.5, 110.2, 12, 13.4, 0xdad8cf) }
  bx(-5.5, 76.2, 6, 111.4, 4.9, 12.2, OCHRE);
  // Shops of calle Cabotaje under the gallery, with their boards on the slats.
  dress(shops, 0, 3.9, 104, 3.9, -.4, 4.5); wall(0, 3.95, 104, 3.95, foot, -.4, 0x8d877b);
  boards.forEach((b, i) => { const s = 4 + i * 7.1 + luck(i, 2); on(b, s, -.35, s + 4.4, -.35, 5.8, 10 + .5 * (i % 3)); bx(s - .1, -.32, s + 4.5, -.12, 5.7, 10.1 + .5 * (i % 3), 0x5a5a58) });
  for (let s = 4; s < 104; s += 8) lampAt(...f.at(s, 1.5, 4.2));
  for (const [a, b] of [[14, 40], [46, 62], [68, 84]]) railing(f, a, -4.6, b, -4.6, -.7);
  // The end towards the car park: gaming room below, cinema boards above.
  bx(-5.5, 76.2, 5.9, 111, foot, 4.6, 0x3b3c40); dress(glass, -5.62, 111, -5.62, 77, -.4, 3.2); on(S.amuraLong, -5.7, 111, -5.7, 94, 3.1, 4.6); on(S.amuraLong, -5.7, 94, -5.7, 77, 3.1, 4.6);
  for (const [k, t0, t1, y0, y1] of [[S.pizza, 111.4, 104.6, 5.4, 13], [S.ocio, 103.6, 96.4, 5.2, 13.4], [S.cine, 95, 85.2, 7, 13.8], [S.amura, 83.6, 77.4, 6.6, 11]]) { on(k, -5.95, t0, -5.95, t1, y0, y1); bx(-5.92, t1 - .1, -5.7, t0 + .1, y0 - .1, y1 + .1, 0x62625f) }
  // And its back on to the avenue: a dark wall, more boards, the way in for goods.
  wall(108, 111, -5, 111, foot, 4.6, SOOT); for (let s = 4; s < 104; s += 9) bx(s, 110.9, s + 3, 111.1, foot + 1.6, 2.6, [0x5c5d5f, 0x6b3032, 0x5c5d5f, 0x33353a][floor(s / 9) % 4]);
  for (const [k, s0, s1, y0, y1] of [[S.amura, 12, 6, 6.4, 11], [boards[9], 19, 14.6, 6.8, 11.2], [S.niebla, 28, 20.5, 8, 10.4], [S.cine, 2, -5, 7.4, 13]]) { on(k, s0, 111.95, s1, 111.95, y0, y1); bx(s1 - .1, 111.7, s0 + .1, 111.92, y0 - .1, y1 + .1, 0x62625f) }
  // East ends: glazed ground floor behind a terrace.
  dress(glass, 104.05, 6, 104.05, 50, -1.2, 4.4, 0, .4); dress(glass, 106.05, 66, 106.05, 107, -1.2, 4.4, 0, .4); railing(f, 112, 81, 112, 111, -1.2); railing(f, 107.4, 8, 107.4, 48, -1.2);
  for (let k = 0; k < 14; k++) bx(107, 82 + k * .8, 110.6, 82.8 + k * .8, foot, -1 + k * .42, 0xa9a59a);
  // The entrance: a wall of glass at the end of the mall, between the two ends.
  dress(glass, 5.9, 76, 5.9, 55, -.4, 14.2); bx(5.6, 54.6, 12, 76.3, 14.2, 14.9, 0x6d6e6e); bx(4.4, 57, 5.8, 74.4, 3.2, 3.6, 0xe9e7e0);
  bx(4.8, 60, 5.4, 72, 3.6, 6.5, 0xf4f1ea); on(S.bahia, 4.7, 72, 4.7, 60, 3.65, 6.45); for (const t of [59.4, 62.6, 65.8, 69, 72.4]) bx(4.6, t - .5, 5.9, t + .5, foot, 3.2, 0xb9b4a8);
  bx(-5.8, 47.5, 4.4, 55.2, foot, 9.4, 0xb6b1a7); for (let y = 0; y < 9; y += .9) f.rod(-5.86, 55.26, y, -5.86, 47.5, y, .03, 0x8f8a80); for (let y = 0; y < 9; y += .9) f.rod(-5.86, 55.26, y, 4.4, 55.26, y, .03, 0x8f8a80);
  dress(shops, -5.6, 47, -5.6, 27.4, -.4, 4.5, 0, 1, .3); on(boards[12], -6.4, 45, -6.4, 41, 6, 10); bx(-5.5, 27.2, 0, 47.4, foot, 4.6, 0x4d4d50);
  for (const t of [58, 64, 70]) lampAt(...f.at(3, t, 3));
  // White steel funnels of the forecourt.
  for (const [x, z, k] of [[706.7, -6648, 0x3f8f52], [687.3, -6622.2, 0xd9d6cc], [658.2, -6595.4, 0xd9d6cc]]) {
    const g = elevation(x, z), F = axes(x, z, .4, g); solidCircle(x, z, .5); tube(x, g - .3, z, .5, .5, .5, 0xcfccc2, 10);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; F.rod(.25 * cos(a), .25 * sin(a), 0, .4 * cos(a), .4 * sin(a), 3.4, .05, 0xe8e6de); F.rod(.4 * cos(a), .4 * sin(a), 3.4, 1.9 * cos(a), 1.9 * sin(a), 5.6, .05, 0xe8e6de); const b = a + PI / 4; for (const [r, y] of [[1.9, 5.6], [2.1, 6.4]]) F.rod(r * cos(a), r * sin(a), y, r * cos(b), r * sin(b), y, .05, 0xe8e6de); F.rod(1.9 * cos(a), 1.9 * sin(a), 5.6, 2.1 * cos(a), 2.1 * sin(a), 6.4, .04, 0xe8e6de) }
    tube(x, g + 5.5, z, 1.7, 1.7, .12, k, 14)
  }
  // The stairs of the diner at the corner of calle Brújula.
  bx(82, -6.4, 98, -1.2, 2.6, 4.2, 0x2a3f78); for (const s of [82.3, 87.3, 92.5, 97.7]) for (const t of [-6.1, -1.5]) post(s, t, foot, 2.7, 0xdedfda, .1); for (let k = 0; k < 9; k++) bx(84 + k * .6, -5.4, 84.6 + k * .6, -2, foot, -1 + k * .22, 0xb1ada3); on(boards[3], 94, -6.5, 97.6, -6.5, 2.2, 4.6); railing(f, 82.3, -6.1, 97.7, -6.1, -.6)
}

// ------------------------------- electronics store, offices and hotel on top
{
  const g = -.6, foot = -2, A = 50, B = 102, S0 = -129.3, N = -19.5;
  bx(A, S0, B, N, foot, 15.3, 0x9da1a2); slab(A + .5, S0 + .5, B - .5, N - .5, 15.36, 0xb6b1a6);
  const y0 = g, y1 = g + 15.4;
  dress(block3, A - .05, -74.4, A - .05, S0, y0, y1); dress(block3, A - .05, N, A - .05, -74.4, y0, y1); dress(block3, B, N + .05, A, N + .05, y0, y1); dress(block3, B + .05, S0, B + .05, N, y0, y1); dress(block3, A, S0 - .05, B, S0 - .05, y0, y1);
  // Eaves, thin and white, all round.
  bx(A - 1, N - .4, B + 1, N + 1.1, 15.3, 15.7, 0xdfddd6); bx(B - .4, S0 - 1, B + 1.1, N + 1, 15.3, 15.7, 0xdfddd6); bx(A - 1.1, S0 - 1, A + .4, N + 1, 15.3, 15.7, 0xdfddd6); bx(A - 1, S0 - 1.1, B + 1, S0 + .4, 15.3, 15.7, 0xdfddd6);
  // Wells of the courts, plant and solar panels.
  for (const [s0, t0, s1, t1] of [[72, -72, 77, -42], [66, -112, 72, -84]]) { slab(s0, t0, s1, t1, 15.42, 0x54504e); for (const [a, b, c, d] of [[s0 - .3, t0 - .3, s1 + .3, t0], [s0 - .3, t1, s1 + .3, t1 + .3], [s0 - .3, t0, s0, t1], [s1, t0, s1 + .3, t1]]) bx(a, b, c, d, 15.3, 16.2, 0xc9c4b8) }
  for (let i = 0; i < 9; i++) f.wall(82, -62 + i * 3, 98, -62 + i * 3, 15.5, 16.3, 0x2b3a56); for (const [s, t] of [[60, -78], [64, -80], [84, -76], [90, -72], [58, -62]]) bx(s, t, s + 3.4, t + 2.6, 15.3, 17.2, 0xcfcfc9);
  // Red gate of the store and its shop windows.
  const w = A - 2.2; bx(w, -71.4, A, -69.6, foot, 15.9, RED); bx(w, -60, A, -58.2, foot, 15.9, RED); bx(w, -71.4, A, -58.2, 13.7, 15.9, RED); wall(A - .3, -58.2, A - .3, -69.6, foot, 13.7, 0x5c6a72); dress(glass, A - .35, -58.2, A - .35, -69.6, 5.2, 13.7); dress(shops, A - .4, -58.4, A - .4, -69.4, y0, 2.6, 0, .8); bx(A - 1.6, -69.6, A, -58.2, 2.8, 4.9, RED); on(S.mareaBoard, A - 1.7, -58.4, A - 1.7, -69.4, 2.9, 4.8);
  bx(A - .4, -57.6, A, N - .2, 6.4, 6.7, 0xd9d6cc); for (const [t0, t1, k, a, b] of [[-54, -47, S.pantalla, 1, 4], [-44, -37, S.pantalla, 1, 4], [-32.6, -28, S.liquida, 2.6, 3.9]]) on(k, A - .12, t1, A - .12, t0, a, b); bx(A - .2, -32.4, A, -28.2, y0, 2.5, 0xb03a3a); on(S.offices, A - .14, -27, A - .14, -42, 9.6, 13.4);
  // Letters over the roof and on calle Brújula.
  on(S.marea, A + .4, -21, A + .4, -44.6, 16, 19.9); for (let t = -44; t < -21; t += 4.6) { f.rod(A + .6, t, 15.3, A + .6, t, 19, .07, 0x8d9091); f.rod(A + .6, t, 18.6, A + 3, t, 15.4, .05, 0x8d9091) } on(S.marea, B + .4, -62, B + .4, -47, 3.6, 6.1);
  // Service doors along the street.
  for (const t of [-120, -114, -104, -92, -70, -40]) bx(B, t, B + .12, t + 1.8, y0 - .5, 1.9, 0x8c9396);
  // The stair of glass on calle Cabotaje, and the small barred windows.
  bx(70, N, 72, N + 2.2, foot, 16.6, 0xa7abac); bx(79, N, 81, N + 2.2, foot, 16.6, 0xa7abac); bx(70, N, 81, N + 2.2, 15.6, 16.6, 0xa7abac); dress(glass, 79, N + 1.6, 72, N + 1.6, y0, 15.6); bx(71.8, N, 79.2, N + 1.5, 15, 15.4, 0x6e7375);
  for (let s = 83; s < 100; s += 3.2) bx(s, N, s + 1.8, N + .1, 1.4, 2.7, 0x34383b); for (const s of [54, 57.6, 61.2]) bx(s, N, s + 1.8, N + .1, 1.4, 2.7, 0x34383b); on(S.liquida, 68, N + .15, 64, N + .15, 2.2, 3.4);
  // Hotel: two more floors over the south end, the lit cube, and white wings below.
  const roomy = (s0, t0, s1, t1, a, b) => { for (let y = a + .9; y < b - 1; y += 3) { const d = hypot(s1 - s0, t1 - t0), n = floor(d / 3.4); for (let i = 0; i < n; i++) { const q = (i + .3) / n, r = (i + .72) / n, L = (s, t) => [s0 + (s1 - s0) * s, t0 + (t1 - t0) * s]; const [a0, b0] = L(q), [a1, b1] = L(r); wall(a0, b0, a1, b1, y, y + 1.2, 0x5f86ab, luck(i, y) < .3 ? .7 : 0) } } };
  bx(62, -124, 82, -90, 15.3, 18.6, 0xc6cac9); for (const q of [[61.95, -90, 61.95, -124], [62, -124.05, 82, -124.05], [82.05, -124, 82.05, -90], [82, -89.95, 62, -89.95]]) roomy(...q, 15.3, 18.6); bx(61.4, -124.6, 82.6, -89.4, 18.6, 18.9, 0xe9e8e2);
  bx(62.4, -117.6, 67.4, -112.6, 18.9, 22.2, 0xecebe6); on(S.hotel, 62.3, -112.7, 62.3, -117.5, 19, 22.1); on(S.hotel, 62.5, -117.7, 67.3, -117.7, 19, 22.1); on(S.hotel, 67.5, -117.5, 67.5, -112.7, 19, 22.1);
  bx(A, -150.6, 68, S0, foot, 8, 0xd4d7d5); bx(68, -150.6, 90, S0, foot, 5.4, 0xdfe0dc); bx(70, -146, 86, S0, 5.4, 8.6, 0xd4d7d5); for (const y of [1.6, 3.6, 5.6]) for (const q of [[A, -150.65, 90, -150.65], [A - .05, S0, A - .05, -150.6]]) f.rod(q[0], q[1], y, q[2], q[3], y, .025, 0x9da2a1); for (const s of [72, 76.4, 80.8]) bx(s, -150.8, s + 3.4, -150.6, foot, 2.8, 0xb4bdb8); for (const s of [52, 56, 60]) bx(s, -150.7, s + 2.4, -150.6, 1.2, 2.2, 0x46525a);
  bx(74, -146.1, 82, -146, 6, 8, 0x5f86ab)
}

// ------------------------------------------------- toys and the coloured row
{
  const foot = -2, T0 = -74.4;
  bx(-51.4, -138, -16, T0, foot, 8.6, 0xe8e7e2); bx(-34, -149.6, -16, -138, foot, 8.6, 0xe8e7e2); slab(-51, -137.6, -16.2, T0 - .4, 8.66, 0x716e6e);
  // Blue stripes, the name in colours, the striped tent over the door.
  for (const y of [6.2, 7.1, 8]) { bx(-30.4, T0, -16.1, T0 + .12, y - .22, y + .22, 0x2f62ad); bx(-51.3, T0, -46, T0 + .12, y - .22, y + .22, 0x2f62ad) } on(S.timon, -31, T0 + .2, -45.4, T0 + .2, 5.4, 8.4); bx(-30, T0, -17, T0 + .1, 0, 4.4, 0x3568b0); dress(shops, -29.6, T0 + .16, -17.4, T0 + .16, -.2, 3.3, 0, .8, .4);
  for (let k = 0; k < 6; k++) bx(-28.4 + k * 1.6, T0, -26.8 + k * 1.6, T0 + 4, 3.5, 3.75, k % 2 ? 0xf1efe8 : 0xd98336); for (const s of [-28.2, -19]) post(s, T0 + 3.8, foot + 2, 3.5, 0xe9e7df, .08);
  for (let k = 0; k < 10; k++) bx(-50 + k * 3.3, -130 + 21 * luck(k, 2) * 2, -48.4 + k * 3.3, -128.4 + 21 * luck(k, 2) * 2, 8.6, 9, 0xcfc7a9);
  bx(-16, -149.8, 50, T0, foot, 9.2, 0x6f6e6e); slab(-15.6, -149.4, 49.6, T0 - .4, 9.26, 0xddd1be); for (let k = 1; k < 8; k++) slab(-15.6 + k * 8.2, -149, -15 + k * 8.2, T0 - .6, 9.3, 0xeae6da); for (const [s, t] of [[0, -98], [4, -100], [8, -103], [22, -122], [44, -142]]) bx(s, t, s + 3, t + 2.4, 9.2, 11, 0xd6d3ca);
  dress(row, 50, T0 + .06, -16, T0 + .06, -.4, 9); for (let k = 0; k <= 8; k++) { const [x, z] = P(-16 + k * 8.25, T0 + .3); tube(x, G - 1, z, .85, .85, 9.8, 0x8b8d8d, 12) }
  for (const [k, s] of [[S.zapatos, 44], [S.prisma, 34], [S.casa, 26], [S.perla, 15], [S.sueno, 6], [S.casa, -3]]) { const w = k === S.prisma ? 3 : 7; on(k, s + w / 2, T0 + 1.2, s - w / 2, T0 + 1.2, 9.2, k === S.perla ? 11.2 : 12.2); bx(s - w / 2, T0 + .9, s + w / 2, T0 + 1.15, 9.1, k === S.perla ? 11.3 : 12.3, 0x4a4a4b) }
  for (let s = -12; s < 50; s += 8.25) lampAt(...f.at(s, T0 + 1.2, 3.8)); for (let s = -14; s < 48; s += 2.6) { const [x, z] = P(s, T0 + 3); tube(x, G - .4, z, .07, .07, .9, 0x8c3330, 6) }
  // Backs on calle Almirante: ribbed sheet, round columns and roller doors.
  wall(-16, -149.9, 50, -149.9, 3.4, 9, 0x9da1a1, CLAD); wall(-16, -149.9, 50, -149.9, foot, 3.4, 0xb3a898); for (let k = 0; k <= 5; k++) { const [x, z] = P(-14 + k * 12.6, -149.8); tube(x, G - 1, z, .8, .8, 9.6, 0xb0b3b3, 12); if (k < 5) bx(-9 + k * 12.6, -150.1, -4 + k * 12.6, -149.8, foot, 3.2, [0x7f8686, 0x9a3a35, 0x7f8686][k % 3]) }
  // Three-sided sign on its mast.
  const [mx, mz] = P(-51.7, -147.9), g = elevation(mx, mz), M = axes(mx, mz, .61, g); tube(mx, g - .5, mz, .7, .6, 13, 0xeceae4, 12); solidCircle(mx, mz, .8);
  const tri = [0, 1, 2].map(i => [7 * cos(i * 2 * PI / 3 + .5), 7 * sin(i * 2 * PI / 3 + .5)]); for (let i = 0; i < 3; i++) { const A = tri[i], B = tri[(i + 1) % 3]; M.hangOn(kit, S.timon, B[0], B[1], A[0], A[1], 13.6, 17.4); M.wall(A[0], A[1], B[0], B[1], 13.5, 17.5, 0xe6e4dd); M.rod(0, 0, 10.5, A[0], A[1], 13.6, .14, 0xa56a45); M.rod(A[0] * .5, A[1] * .5, 12, B[0] * .5, B[1] * .5, 12, .08, 0xa56a45); M.rod(0, 0, 12.6, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 13.6, .1, 0xa56a45) }
}

// ------------------------------------------------------------- sports store
{
  const s0 = -112, s1 = -59, t0 = -148.4, t1 = -73.6, foot = -1.5; bx(s0, t0, s1, t1, foot, 7.4, 0xe9e8e4); slab(s0 + .4, t0 + .4, s1 - .4, t1 - .4, 7.46, 0xdcd0c0);
  for (let s = s0 + 6; s < s1; s += 6) { bx(s, t1, s + .08, t1 + .05, foot, 7.4, 0xc5c5c0); bx(s, t0 - .05, s + .08, t0, foot, 7.4, 0xc5c5c0) } for (let t = t0 + 6; t < t1; t += 6) { bx(s0 - .05, t, s0, t + .08, foot, 7.4, 0xc5c5c0); bx(s1, t, s1 + .05, t + .08, foot, 7.4, 0xc5c5c0) }
  // Red-brown crown on the corner of the doors, glass under it.
  bx(s0 - 1.8, t1 - 22, s0 + 20, t1 + 1.8, 4.2, 8.8, 0x9c3f31); bx(s0 + .5, t1 - 21, s0 + 19, t1 - .2, 4, 4.3, 0xd9d6cc); on(S.triatlon, s0 + 18.4, t1 + 1.95, s0 + 3.6, t1 + 1.95, 4.7, 8.5); on(S.triatlon, s0 - 1.95, t1 - 1, s0 - 1.95, t1 - 15, 4.7, 8.5); dress(glass, s0 + 19.6, t1 + .1, s0, t1 + .1, 0, 4.2, 0, .3); dress(glass, s0 - .1, t1, s0 - .1, t1 - 21, 0, 4.2, 0, .3);
  on(S.outdoor, s0 - .1, t0 + 24, s0 - .1, t0 + 14.6, 2.8, 6.4); on(S.outdoor, s0 + 8, t0 - .1, s0 + 19, t0 - .1, 2.6, 6.6); bx(s0 + 9, t0 - .1, s0 + 12, t0, .4, 1.6, 0x46525a); for (let i = 0; i < 6; i++) lampAt(...f.at(s0 + 3 + i * 3, t0 - 1, 7.8)); for (const [s, t] of [[-96, -112], [-86, -108], [-74, -106], [-98, -134], [-90, -96]]) bx(s, t, s + 3.4, t + 2.8, 7.4, 9, 0xd2d0c9);
  { const [x, z] = P(s0 + 3.4, t0 + 22); tube(x, G - 1, z, 3, 3, 9.4, 0xdcdcd6, 16) }
}

// -------------------------------------- household goods, buffet, pets; grill
{
  const s0 = -64, s1 = -25.6, t0 = 1.6, t1 = 57.4, foot = -1.4; bx(s0, t0, s1, t1, foot, 7.2, 0xb4b7b6); slab(s0 + .3, t0 + .3, s1 - .3, t1 - .3, 7.26, 0xe9e8e3); for (let k = 1; k < 6; k++) slab(s0 + 1, t0 + k * 9.4, s1 - 1, t0 + k * 9.4 + 1.2, 7.3, 0xf6f5f1);
  for (const [a, b, c, d] of [[s0 - .05, t1, s0 - .05, t0], [s1, t1 + .05, s0, t1 + .05], [s1 + .05, t0, s1 + .05, t1]]) wall(a, b, c, d, foot, 7.2, 0xa9adad, CLAD);
  // On calle Cabotaje: red sheet with pets, white with blue for the furniture.
  wall(-42, t0 - .06, s1, t0 - .06, 3.2, 7.9, 0xc63a3c, CLAD); on(S.fauna, -40.5, t0 - .16, -27.5, t0 - .16, 4.2, 7.4); dress(shops, -42, t0 - .1, s1, t0 - .1, -.6, 3.2); wall(s0, t0 - .06, -42, t0 - .06, foot, 7.2, 0xeceae6); on(S.mobilia, -62, t0 - .14, -46, t0 - .14, 4.6, 6.6); bx(-58, t0 - .2, -44, t0 - .08, foot, 3, 0x2f5ea8);
  on(S.jade, -27, t1 + .15, -39, t1 + .15, 3, 6.4); dress(shops, -27, t1 + .14, -41, t1 + .14, -.3, 2.8, 0, .8, .1); on(S.amura, -56, t1 + .15, -63, t1 + .15, 2.6, 6.6); for (const s of [-46, -50]) bx(s, t1, s + 2, t1 + .12, foot, 2.2, 0x8f9495);
  // Glazed pergola on the way to the entrance.
  for (let t = 36; t < 54; t += 4) { post(-20.4, t, foot, 3.6, 0xb6bab8, .08); f.rod(-20.4, t, 3.6, s1, t, 4.6, .07, 0xb6bab8) } face([f.at(-20.4, 36, 3.65), f.at(-20.4, 52, 3.65), f.at(s1, 52, 4.65), f.at(s1, 36, 4.65)], 0x8f9f93);
  const grill = buildings.find(([, p]) => p[0] === 603.3 && p[1] === -6629.1); if (grill) {
    const { top } = nave(grill[1], 4.6, { wall: 0xa3a09a, roof: 0xb9b3a8, trim: 0x35363a, skin: 0, plinth: null, bay: 0, panes: false, doors: false }), g = top - G;
    const K = axes(608.1, -6626, TURN, G); K.bx(-3.6, -8.6, 7.4, 1, -1, g + .5, 0x9b6a48); for (let k = 0; k < 22; k++) K.bx(-3.7, -8.5 + k * .44, 7.5, -8.4 + k * .44, -1, g + .5, 0x7d5236); K.bx(-1.5, -5, 3, -.8, g + .5, g + 2.6, 0x9b6a48);
    K.hangOn(kit, S.brasa, -.8, -8.72, 4.6, -8.72, g - 1.6, g + .2); K.hangOn(kit, S.brasa, 7.62, -7, 7.62, -1.6, g - 1.6, g + .2); K.bx(-6, 9.4, 8, 10.4, g - .2, g + 1.9, 0x8c8b88); K.hangOn(kit, S.parrilla, 7.6, 10.5, -5.6, 10.5, g, g + 1.8); K.bx(-6, 9.2, 8, 13, g - .9, g - .6, 0x55585a); K.hangOn(shops, null, 7, 10.3, -5.4, 10.3, 0, 3.2, 0, .8);
    // Dark parasols over the terrace.
    for (const [s, t] of [[-6, 15], [-1.4, 15.4], [3.4, 15.2], [8, 14.6]]) { const p = K.P(s, t); if (roadGap(...p) < 2) continue; const y = elevation(...p); tube(p[0], y, p[1], .05, .05, 2.6, 0x6d6e6e, 5); tube(p[0], y + 2.3, p[1], 2, .1, .7, 0x36373a, 8); solidCircle(p[0], p[1], .2); for (const [i, j] of [[-1, 0], [1, 0]]) block(p[0] + i, y, p[1] + j, .7, .74, .7, 0x6b4a35, TURN) }
  }
}

// ------------------------------------------- leisure centre and its neighbours
{
  const ring = [448.9, -6338.5, 466.5, -6325.8, 484.8, -6312.5, 554.5, -6354.1, 589.7, -6375, 616.2, -6390.8, 617.6, -6393.6, 531.9, -6455.4];
  const { top } = nave(ring, 9.4, { wall: 0xe6e5df, roof: 0xa9a8a4, trim: 0xf0efea, skin: 0, plinth: 0xb9b6ad, bay: 0, panes: false, doors: false, level: 5.6 });
  const edge = (x, z, X, Z) => { const d = hypot(X - x, Z - z), F = axes(x, z, Math.atan2(Z - z, X - x), 5.6); return [F, d] };
  { // Front to the car park: glass under a white brow, black gate with the name.
    const [F, d] = edge(484.8, -6312.5, 616.2, -6390.8); // its left side looks at the roof
    F.hangOn(blue, null, 8, -.15, d - 6, -.15, -.4, 6.4); F.bx(0, -.9, d, 0, 6.4, 9.9, 0xeceae5); F.bx(0, -1, d, -.9, 6.3, 6.5, 0xc9c8c3); F.bx(58, -2.6, 92, 0, -1, 5.6, 0x2b2d31); F.bx(60.5, -2.65, 89.5, -2.6, -.6, 3.3, 0x3f474d); F.hangOn(blue, null, 61, -2.75, 89, -2.75, -.4, 3.2); F.hangOn(kit, S.orbita, 65, -2.8, 85, -2.8, 3.4, 5.5); F.hangOn(kit, S.orbitaAds, 100, -1.05, 120, -1.05, 2.4, 9); F.bx(99.8, -1, 120.2, -.9, 2.3, 9.1, 0x5a5c5e); for (let s = 62; s < 90; s += 6) lampAt(...F.at(s, -3.2, 3.4));
    for (let k = 0; k < 13; k++) F.bx(d * .08 + k * 9, 14 + 34 * luck(k, 3), d * .08 + k * 9 + 3.4, 17 + 34 * luck(k, 3), 9.4, 11, 0xcfcec8)
  }
  { // Calle Almirante: panels from green to white.
    const [F, d] = edge(617.6, -6393.6, 531.9, -6455.4); for (let k = 0; k < 16; k++) { const q = min(1, Math.max(0, (k - 4) / 8)), mix = (a, b) => Math.round(a + (b - a) * q); F.wall(k * d / 16, -.1, (k + 1) * d / 16, -.1, .4, 9.3, mix(0x3f, 0xe4) << 16 | mix(0x9a, 0xe6) << 8 | mix(0x68, 0xe0)) } for (const y of [2.6, 4.8, 7]) F.rod(0, -.14, y, d, -.14, y, .03, 0xb9c4bb)
  }
  const at = (x, z) => buildings.find(([, p]) => p[0] === x && p[1] === z)?.[1], dark = at(505.6, -6480), cars = at(469.3, -6410.7);
  if (dark) { nave(dark, 8.6, { wall: 0x63676c, roof: 0xe3e2dd, trim: 0x44484d, skin: 0, plinth: null, windows: 3.6, bay: 0, panes: false, doors: false }) }
  if (cars) { nave(cars, 9.4, { wall: 0xdedcd3, roof: 0xd8ccb9, trim: 0xe6b71d, stripe: 0xe6b71d, skin: 0, bay: 0, panes: false, doors: false }); const [F, d] = edge(389.7, -6380.4, 432.1, -6437.8); F.hangOn(blue, null, 4, .15, d - 4, .15, 0, 5, 0, .6); const [H, e] = edge(432.1, -6437.8, 389.7, -6380.4); H.hangOn(kit, S.motor, 18, -.2, e - 18, -.2, 6.4, 9); H.hangOn(blue, null, 4, -.15, e - 4, -.15, 0, 5, 0, .6); const [K] = edge(469.3, -6410.7, 426.9, -6353.2); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) K.slab(8 + i * 8, -20 + j * 6, 14 + i * 8, -16 + j * 6, 9.5, 0x2c3a55) }
}

// --------------------------------------------------------------- petrol station
for (const [x, z, a, w, d] of [[771.3, -6658, TURN, 9.4, 7], [776.6, -6650.4, 0, 9.4, 7.2], [787.7, -6644.3, 0, 7.8, 6], [797.4, -6636.8, 0, 7.8, 5.8]]) {
  const g = elevation(x, z), F = axes(x, z, a, g); F.bx(-w / 2, -d / 2, w / 2, d / 2, 4.7, 5.6, 0x24519f); F.bx(-w / 2 - .03, -d / 2 - .03, w / 2 + .03, d / 2 + .03, 4.6, 4.78, 0xd3552f); F.bx(-w / 2 + .1, -d / 2 + .1, w / 2 - .1, d / 2 - .1, 4.5, 4.62, 0xeceae4); F.slab(-w / 2 + .1, -d / 2 + .1, w / 2 - .1, d / 2 - .1, 5.63, 0xd9d8d2);
  for (const s of [-w * .3, w * .3]) { F.bx(s - .22, -.22, s + .22, .22, -.3, 4.6, 0xbdbfbd); F.bx(s + .5, -.35, s + 1.4, .35, 0, 1.9, 0xe9e8e3); F.bx(s + .48, -.36, s + 1.42, .36, 1.2, 1.7, 0x24519f); lampAt(...F.at(s, 0, 4.4)) } F.hangOn(kit, S.niebla, -1.8, -d / 2 - .06, 1.8, -d / 2 - .06, 4.75, 5.55); F.bx(-w * .3 - .5, -.8, w * .3 + 1.7, .8, -.2, .14, 0xc9c5ba); solidBox(x + .3 * cos(a), z + .3 * sin(a), w * .6 + 2, .9, a, 'wall')
}
{ const x = 747.2, z = -6674.5, g = elevation(x, z), F = axes(x, z, TURN + .9, g); F.bx(-1.1, -.2, 1.1, .2, -.3, 6.3, 0x24519f); F.hangOn(kit, S.precios, -1, -.25, 1, -.25, .8, 6.1); F.hangOn(kit, S.precios, 1, .25, -1, .25, .8, 6.1); solidBox(x, z, 2.2, .5, TURN + .9, 'wall') }

for (const c of [kit, slats, shops, block3, row, glass, blue]) c.hang();
settle();
const bahiaplaza = { axes: f };
export { bahiaplaza };
