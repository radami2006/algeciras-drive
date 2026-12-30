import { reddish, roofTone } from '../core/roofs.js';
import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { inTanger, PI, abs, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideBuilding, insideRing, localObstacle } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { adjusted, inGibraltar, paradeAt } from './precincts.js';
import { surfaces } from './photography.js';
import { T, cells, colors, meshIndices, polygon, pos, quad, tri } from './world.js';
import { palm, shrub } from './vegetation.js';
register({ get barrios() { return barrios } });

// Neighbourhood architecture. Every cadastral footprint keeps its outline and
// height; its position, storeys, area and neighbours choose one of ten families
// of building, and each wall is read as street front, rear, party wall, blind
// gable or hidden. Doors, windows and dirt live in one sheet of 8 x 23 panels.
// The character of each quarter is an interpretation of its period and building
// type. No particular house is copied, and no photograph or map tile is used.
// Shops, murals and the stadium name are inventions of this game.
const FIRST = 112, ROWS = 24;
const ID = {
  render: 0, patch: 1, vents: 2, ghost: 3, rear: 4, gallery: 5, foam: 6, kitchen: 7,
  pesca: 8, chalet: 12, bloque: 16, ladrillo: 20, reciente: 24, adosado: 28, obra: 32, nave: 36,
  civic: 40, panel: 42, hedge: 45, seats: 46, name: 47,
  tile: 48, azotea: 49, bitumen: 50, deck: 51, shop: 52, cloth: 58, boards: 59,
  stand: 60, gate: 61, concrete: 62, lamps: 63, mural: 64, souk: 80, pub: 88, mural2: 96, uralita: 112, citara: 113, advert: 114, piece: 118, slit: 124,
  georgian: 128, regency: 132, estate: 136, tower: 140, yard: 144, barrack: 146, rubble: 147, high: 148,
  // Tangier, across the Strait.
  souk2: 125, medina: 152, ville: 156, douar: 160, deco: 164,
  // Estates of the north: districts/coloresnorte.js.
  azules: 168, verdes: 169, rojos: 170, franjaAzul: 171, franjaRoja: 172, cocheras: 173, celosia: 174, ventanuco: 175,
  // Fronts tiled from top to bottom, in La Piñera and El Saladillo.
  azulejo: 176,
  // Avenida Virgen del Carmen: districts/virgendelcarmen.js. A window without
  // its wall, a glazed gallery, the back of a terrace, a plain window, a strip.
  hueco: 179, galeria: 180, fondo: 181, lisa: 182, corrida: 183,
  // Clipped hedges, plain and variegated, and the bush of a planter.
  seto: 184, setoclaro: 185, setopardo: 186,
  // Gibraltar, districts/gibraltarcasas.js: a sash between pale louvres, and a bare one.
  persiana: 190, guillotina: 191
};
// Window rectangle of every panel in its 256 px space.
const panes = Array.from({ length: ROWS * 8 }, () => new T.Vector4());

const hash = (a, b = 0, c = 0) => {
  let h = Math.imul(floor(a * 10) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(floor(b * 10) + 0x632be5ab, 0x85ebca77) ^ Math.imul(c + 11, 0xc2b2ae3d);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296
};
const choose = (r, list) => list[min(list.length - 1, floor(r * list.length))];

// --------------------------------------------------------------------- sheet
let sheetCanvas = null;
function barrioAtlas() {
  const unit = lite ? .5 : 1, canvas = document.createElement('canvas');
  canvas.width = 2048 * unit;
  canvas.height = 256 * ROWS * unit;
  // Drawn by the processor: on a graphics card short of memory Chrome drops part
  // of a canvas this big, and whole panels and roofs came out black.
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.scale(unit, unit);
  let s = 7331, id = 0;
  const r = () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
  const fill = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
  const fade = (x, y, w, h, a, b, side = false) => {
    const g = c.createLinearGradient(x, y, x + (side ? w : 0), y + (side ? 0 : h));
    g.addColorStop(0, a); g.addColorStop(1, b);
    fill(x, y, w, h, g)
  };
  const shape = (pts, k) => {
    c.fillStyle = k; c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath(); c.fill()
  };
  const curve = (pts, k, w) => {
    c.strokeStyle = k; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    c.moveTo(...pts[0]);
    for (let i = 1; i + 1 < pts.length; i++)
      c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    c.lineTo(...pts[pts.length - 1]); c.stroke()
  };
  const oval = (x, y, w, h, k, a = 0) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, w, h, a, 0, 7); c.fill() };
  // Light render: the tint of the building gives it its colour.
  const plaster = (k = '#f3f0e8', wear = 1) => {
    fill(0, 0, 256, 256, k);
    c.save(); c.globalAlpha = .4; c.globalCompositeOperation = 'multiply';
    c.drawImage(surfaces.masonry[0], 0, 0, 256, 256);
    c.restore();
    for (let i = 0; i < 9 * wear; i++) fade(20 + r() * 210, r() * 90, 2 + r() * 9, 50 + r() * 110, '#5e52401f', '#5e524000')
  };
  const brick = (k = ['#a9583c', '#b7664a', '#9b4e36', '#bd7052']) => {
    fill(0, 0, 256, 256, '#cbb9a4');
    for (let y = 0; y < 256; y += 8)
      for (let x = -(y / 8 % 2) * 11; x < 256; x += 22.26) fill(x, y, 21, 6.6, choose(r(), k))
  };
  const glass = (x, y, w, h) => {
    fade(x, y, w, h, '#0e161d', '#2b3a46');
    shape([[x + w * .15, y + h], [x + w * .5, y], [x + w * .68, y], [x + w * .33, y + h]], '#9fc0d418');
    fade(x, y, w, min(20, h), '#04070ac0', '#04070a00')
  };
  // A window with reveal, frame, sill and `leaves` sashes.
  const win = (x, y, w, h, frame = '#e8e8e2', leaves = 2, sill = true) => {
    panes[id].set(x, y, w, h);
    fill(x - 6, y - 6, w + 12, h + 12, '#4d443a66');
    fill(x - 3, y - 3, w + 6, h + 6, frame);
    glass(x, y, w, h);
    for (let i = 1; i < leaves; i++) {
      fill(x + w * i / leaves - 3, y, 7, h, '#20262a');
      fill(x + w * i / leaves - 2, y, 4, h, frame)
    }
    if (!sill) return;
    fill(x - 11, y + h + 3, w + 22, 7, '#f4f0e6');
    fill(x - 9, y + h + 10, w + 18, 6, '#4c433850')
  };
  const bars = (x, y, w, h, k = '#23282a', step = 13) => {
    for (let t = x; t <= x + w; t += step) fill(t, y, 3, h, k);
    for (const t of [y + 6, y + h * .5, y + h - 9]) fill(x - 3, t, w + 6, 4, k)
  };
  const slats = (x, y, w, h, a, b, step = 9) => {
    fill(x, y, w, h, a);
    for (let t = y; t < y + h; t += step) fill(x, t + step - 3, w, 3, b)
  };
  const plinth = (y, k) => {
    fill(0, y, 256, 256 - y, k);
    fill(0, y - 3, 256, 3, '#ffffff60');
    fill(0, y, 256, 2, '#0000001f');
    fade(0, 216, 256, 40, '#2d241a00', '#2d241a5c')
  };
  const door = (x, y, w, k, dark, style = 0) => {
    const H = 256 - y;
    fill(x - 9, y - 9, w + 18, H + 9, '#efe9da');
    fill(x - 2, y - 2, w + 4, H + 2, '#241d18');
    fill(x, y, w, H, k);
    if (style === 0) for (const dx of [.07, .54]) for (const [t, q] of [[.05, .36], [.47, .46]]) {
      fill(x + w * dx, y + H * t, w * .39, H * q, dark);
      fill(x + w * dx + 3, y + H * t + 3, w * .39 - 5, 3, '#ffffff22')
    } else if (style === 1) {
      glass(x + w * .12, y + 12, w * .33, 118);
      glass(x + w * .56, y + 12, w * .33, 118);
      bars(x + w * .12, y + 12, w * .78, 118, '#d8d6cc', 15)
    } else for (let t = x + 8; t < x + w; t += 12) fill(t, y, 2, H, dark);
    fill(x + w * .5 - 2, y, 3, H, dark);
    fill(x + w * .5 + 6, y + H * .52, 5, 15, '#dcb865');
    fill(x - 12, 249, w + 24, 7, '#b5ada0')
  };
  const roller = (x, y, w, k, line) => {
    fill(x - 6, y - 6, w + 12, 262 - y, '#5b554d');
    slats(x, y, w, 256 - y, k, line, 10);
    fill(x + w / 2 - 16, 238, 32, 6, '#33363a')
  };
  const write = (t, x, y, w, size, k, face = '700', family = 'Verdana, "DejaVu Sans", sans-serif') => {
    c.fillStyle = k; c.font = `${face} ${size}px ${family}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(t, x, y, w)
  };
  const ac = (x, y) => {
    fill(x + 3, y + 5, 50, 38, '#00000038'); fill(x, y, 50, 36, '#dcdcd4'); fill(x, y, 50, 3, '#ffffff');
    oval(x + 19, y + 18, 14, 14, '#7e8481'); oval(x + 19, y + 18, 5, 5, '#3b403f');
    fill(x + 38, y + 6, 8, 24, '#a8aca7');
    for (const t of [5, 40]) fill(x + t, y + 36, 5, 8, '#5b5f5e');
    fade(x + 22, y + 38, 6, 64, '#5a4a3650', '#5a4a3600')
  };
  const laundry = (y, n) => {
    fill(12, y, 232, 2, '#3c3f3e');
    for (let i = 0, x = 18; i < n; i++) {
      const w = 17 + r() * 22, h = 26 + r() * 32;
      if (x + w > 240) break;
      fill(x, y + 1, w, h, choose(r(), ['#e9e4d5', '#1f5a68', '#d29a34', '#a94c36', '#8fa9ad', '#f3f1ea']));
      fade(x, y + 1, w, h, '#ffffff22', '#1b1a1a3a');
      x += w + 4 + r() * 8
    }
  };
  const mosaic = (x, y, w, h, ks, step = 8) => {
    for (let a = x; a < x + w; a += step) for (let b = y; b < y + h; b += step) fill(a, b, step - 1, step - 1, choose(r(), ks))
  };
  const art = {};

  // Party walls: seamless at the borders, so any two bays join.
  // The edge of each floor slab shows through the render as a stained line.
  const slab = () => { fill(0, 0, 256, 7, '#d3cab8'); fill(0, 7, 256, 3, '#6b5f4e55'); fade(0, 10, 256, 26, '#6b5f4e30', '#6b5f4e00') };
  art[0] = () => { plaster('#e6dfd0', 1.6); slab() };
  art[1] = () => {
    plaster('#e6dfd0', 1.4);
    // Render lost in flakes: two broken lobes and a few chips, a pale lip of
    // the coat beneath, and brick dusted with the lime that came off.
    const lobe = (x, y, w, h, g, seed) => Array.from({ length: 34 }, (_, i) => {
      const a = i * 2 * PI / 34, q = 1 + .2 * sin(i * 1.3 + seed) + .16 * sin(i * 2.9 + seed * 2) + .15 * (hash(i, seed, 3) - .5);
      return [x + (w * q + g) * cos(a), y + (h * q + g) * sin(a)]
    });
    const lobes = [[112, 116, 40, 25, 1], [150, 143, 27, 19, 5], [86, 158, 9, 6, 2], [188, 112, 7, 9, 7], [172, 176, 5, 4, 4]];
    for (const [g, k] of [[6, '#cfc4b0'], [2.5, '#b9ab94']]) for (const [x, y, w, h, q] of lobes) shape(lobe(x, y, w, h, g, q), k);
    c.save();
    c.beginPath();
    for (const [x, y, w, h, q] of lobes) { lobe(x, y, w, h, 0, q).forEach(([X, Y], i) => c[i ? 'lineTo' : 'moveTo'](X, Y)); c.closePath() }
    c.clip();
    fill(0, 0, 256, 256, '#b99c83');
    for (let y = 60; y < 200; y += 8) for (let x = 56 - (y / 4 % 4) * 4; x < 206; x += 19) fill(x, y, 17.4, 6.4, choose(r(), ['#b5836a', '#ab775e', '#bd8f77', '#b08871']));
    for (let i = 0; i < 9; i++) oval(70 + r() * 120, 95 + r() * 80, 6 + r() * 14, 3 + r() * 7, '#d8cbb750');
    fade(56, 84, 160, 34, '#4a352a48', '#4a352a00');
    c.restore();
    fade(104, 146, 26, 80, '#8d7c6530', '#8d7c6500')
  };
  art[2] = () => {
    plaster('#e6dfd0', 1.2);
    shape([[30, 96], [120, 86], [134, 180], [44, 190]], '#cfc6b4');
    for (const [x, y] of [[74, 56], [180, 134]]) {
      fill(x, y, 34, 30, '#c9c4b8'); slats(x + 4, y + 4, 26, 22, '#8c8d87', '#3f4341', 6);
      fade(x + 4, y + 31, 24, 80, '#44382a58', '#44382a00')
    }
    fill(222, 0, 9, 256, '#a5a69e'); fill(222, 0, 2, 256, '#dedfd7'); fill(231, 0, 5, 256, '#00000030');
    for (const y of [40, 170]) fill(219, y, 15, 6, '#6f736f');
    curve([[8, 210], [80, 214], [150, 205], [222, 214]], '#33302c', 3);
    slab(); fill(222, 0, 9, 40, '#a5a69e'); fill(222, 0, 2, 40, '#dedfd7')
  };
  // The rooms of a demolished neighbour, still painted on the wall.
  art[3] = () => {
    fill(0, 0, 256, 256, '#d9cfbc');
    fill(0, 0, 128, 246, '#9fb7ae'); fill(128, 0, 128, 246, '#d6a98b');
    mosaic(140, 118, 104, 126, ['#dfe6e4', '#cfdcdc', '#e8ebe6'], 13);
    for (let i = 0; i < 14; i++) shape([[r() * 240, r() * 220], [20 + r() * 236, r() * 220], [r() * 256, 30 + r() * 200]], '#e3dac65a');
    shape([[8, 246], [8, 226], [30, 226], [30, 196], [54, 196], [54, 166], [78, 166], [78, 136], [102, 136], [102, 106], [118, 106], [118, 122], [28, 246]], '#8d7a66');
    fill(0, 242, 256, 14, '#8a5a42');
    for (let x = 6; x < 256; x += 34) fill(x, 240, 15, 16, '#463328');
    fill(124, 0, 8, 246, '#b56d4d'); fill(196, 0, 24, 118, '#4b4038');
    fade(180, 60, 56, 90, '#1c171450', '#1c171400')
  };
  art[4] = () => { plaster(); win(94, 62, 70, 82, '#d5d6d0'); fill(24, 0, 7, 256, '#9c9d96'); fill(31, 0, 4, 256, '#00000028') };
  art[5] = () => {
    plaster(); fill(22, 40, 212, 190, '#3a332c');
    fade(28, 46, 200, 178, '#1d1b19', '#4a4238'); laundry(66, 7);
    for (let x = 24; x < 232; x += 23) for (let y = 142; y < 226; y += 21) {
      fill(x, y, 21, 19, '#e4dccb');
      shape([[x + 10, y + 3], [x + 18, y + 9], [x + 10, y + 16], [x + 3, y + 9]], '#5b5146')
    }
    fill(16, 230, 224, 8, '#efe9db')
  };
  art[6] = () => {
    // Sprayed insulation, bleached and mostly painted over.
    plaster('#c9b698', 2);
    for (let x = 0; x < 256; x += 64) fill(x, 0, 2, 256, '#7d6c5440');
    for (let i = 0; i < 60; i++) oval(r() * 256, r() * 256, 8 + r() * 22, 4 + r() * 9, r() < .6 ? '#ddd2bd38' : '#ad926c2c');
    fill(0, 250, 256, 6, '#7d6c5448')
  };
  art[7] = () => {
    plaster(); win(40, 74, 92, 70, '#c9cac3'); ac(172, 102);
    curve([[196, 102], [194, 60], [214, 40], [214, 0]], '#e9e7de', 5); fill(150, 40, 22, 18, '#8c8d87')
  };

  // 1. Whitewashed houses of the fishing quarters.
  const lime = () => {
    fill(0, 0, 256, 256, '#fbfaf5');
    for (let i = 0; i < 26; i++) oval(r() * 256, r() * 256, 14 + r() * 40, 8 + r() * 24, r() < .5 ? '#ffffff70' : '#b8b09c16')
  };
  // Grey and stone-coloured plinths, roller blinds and white or black ironwork,
  // as in the streets of La Bajadilla, La Granja and El Saladillo.
  const blind = (x, y, w, h, k = '#e9e6dc', line = '#c2beb2') => slats(x, y, w, h, k, line, 7);
  art[8] = () => {
    lime(); plinth(206, '#b3aa9b'); fill(74, 30, 108, 226, '#d9d1c1'); fill(68, 24, 120, 9, '#efe9da');
    door(92, 44, 72, '#6e4527', '#492b17', 2)
  };
  art[9] = () => { lime(); plinth(206, '#b3aa9b'); win(82, 74, 92, 104, '#ecebe4'); blind(82, 74, 92, 38); bars(76, 62, 104, 122, '#f1f0ea'); fill(66, 184, 124, 9, '#cfc7b8') };
  art[10] = () => {
    lime(); fill(82, 64, 92, 114, '#e3dbca'); win(94, 76, 68, 90, '#ecebe4'); blind(94, 76, 68, 46);
    fill(78, 178, 100, 8, '#cfc7b8')
  };
  art[11] = () => {
    lime(); win(104, 88, 48, 56, '#ecebe4', 1); bars(100, 82, 56, 68, '#33383a', 11); ac(176, 104);
    curve([[0, 40], [90, 46], [200, 41], [256, 40]], '#4a4743', 2)
  };
  // 2. Detached chalets, with a rubble plinth and roller blinds.
  const stone = () => {
    plaster('#fbf6ea', .3);
    for (let y = 200, j = 0; y < 256; y += 19, j++) for (let x = -(j % 2) * 20; x < 256; x += 38)
      fill(x + 1, y + 1, 35, 16, choose(r(), ['#b19a78', '#c2ad8b', '#9e8868']))
  };
  art[12] = () => { stone(); fill(58, 34, 140, 222, '#c2ad8b'); oval(128, 66, 58, 44, '#4f3524'); door(76, 72, 104, '#7a4d2e', '#532f1a') };
  art[13] = () => { stone(); fill(54, 40, 148, 160, '#efe4cc'); win(70, 56, 116, 130, '#f1efe8'); blind(70, 56, 116, 44) };
  art[14] = () => {
    plaster('#fbf6ea', .3); fill(74, 48, 108, 132, '#efe4cc'); win(88, 62, 80, 104, '#f1efe8'); blind(88, 62, 80, 52);
    fill(34, 40, 188, 9, '#b8643f'); fill(34, 49, 188, 4, '#4c433850')
  };
  art[15] = () => {
    stone(); fill(22, 48, 212, 208, '#c2ad8b'); fill(32, 58, 192, 198, '#6d4429');
    for (let y = 62; y < 256; y += 33) for (let x = 36; x < 220; x += 47) fill(x, y, 42, 27, '#83543a');
    fill(22, 30, 212, 12, '#b8643f')
  };
  // 3. Rendered blocks of the sixties and seventies.
  const gres = ['#94806a', '#857160', '#a08c75'];
  art[16] = () => {
    plaster('#f1ede2', 1.5); mosaic(0, 192, 256, 64, gres);
    fill(48, 22, 160, 22, '#cfcabd'); fill(48, 44, 160, 5, '#4c433860');
    door(64, 58, 128, '#a9adab', '#5f6668', 1);
    fill(214, 104, 20, 38, '#c4c6c2');
    for (let y = 109; y < 138; y += 7) fill(218, y, 12, 3, '#4c5254')
  };
  art[17] = () => { plaster('#f1ede2', 1.5); mosaic(0, 192, 256, 64, gres); win(56, 66, 144, 92, '#c8cbc7', 3); bars(50, 58, 156, 106, '#e6e4dc', 12) };
  art[18] = () => { plaster('#f1ede2', 1.5); win(46, 62, 118, 98, '#d3d5d0'); ac(186, 116); fill(0, 0, 256, 7, '#cdc6b6'); fill(0, 7, 256, 3, '#4c433845') };
  art[19] = () => {
    plaster('#f1ede2', 1); fill(0, 0, 256, 10, '#cdc6b6'); win(14, 24, 228, 132, '#d3d5d0', 4, false);
    fill(8, 160, 240, 80, '#cdbfa8');
    for (let x = 12; x < 246; x += 16) fill(x, 160, 2, 80, '#a39580');
    fill(4, 156, 248, 7, '#e9e6dc')
  };
  // 4. Brick estates with pale lintels and floor bands.
  const band = () => { brick(); fill(0, 0, 256, 15, '#e6e0d2'); fill(0, 15, 256, 4, '#3d251a66') };
  art[20] = () => { brick(); fill(0, 214, 256, 42, '#c9c1b2'); fill(42, 16, 172, 240, '#e6e0d2'); door(62, 48, 132, '#3d5d54', '#263e38', 1) };
  art[21] = () => { brick(); fill(0, 214, 256, 42, '#c9c1b2'); fill(52, 48, 152, 16, '#e6e0d2'); win(60, 66, 136, 90, '#7b5b43', 3); bars(56, 62, 144, 98) };
  art[22] = () => { band(); fill(62, 46, 132, 12, '#e6e0d2'); win(70, 60, 116, 104, '#efeee8') };
  art[23] = () => {
    band(); fill(12, 18, 232, 160, '#4f3429'); win(36, 32, 184, 138, '#efeee8', 3, false);
    for (let v = 176, j = 0; v < 252; v += 8, j++) for (let x = 8 - (j % 2) * 11; x < 248; x += 22) fill(x, v, 21, 6.6, choose(r(), ['#9b4e36', '#b7664a', '#a9583c']));
    fill(6, 170, 244, 9, '#e6e0d2')
  };
  // 5. Recent developments: smooth white, slate bands and glass balustrades.
  const cladding = () => {
    fill(0, 0, 256, 256, '#777b7c');
    for (let y = 0; y < 256; y += 64) fill(0, y, 256, 2, '#4d5254');
    for (let x = 0; x < 256; x += 128) fill(x, 0, 2, 256, '#4d5254')
  };
  art[24] = () => {
    cladding(); fill(34, 20, 188, 236, '#2d3336'); glass(44, 44, 168, 212);
    for (const x of [44, 126, 206]) fill(x, 44, 5, 212, '#a7adac');
    fill(20, 20, 216, 18, '#d8dad6'); fill(138, 140, 4, 54, '#dfe2df')
  };
  art[25] = () => {
    cladding(); slats(16, 30, 224, 34, '#a7adac', '#53595b', 7); fill(16, 92, 224, 164, '#c9ccc8');
    for (let y = 100; y < 256; y += 24) fill(16, y, 224, 2, '#8c9290')
  };
  art[26] = () => {
    fill(0, 0, 256, 256, '#fbfbf8'); fill(0, 0, 256, 5, '#c4c6c2'); fill(20, 34, 54, 172, '#5c6467');
    for (let y = 40; y < 204; y += 9) fill(24, y, 46, 2, '#7d8587');
    win(78, 38, 146, 164, '#40474a', 2, false)
  };
  art[27] = () => {
    fill(0, 0, 256, 256, '#fbfbf8'); fill(0, 0, 256, 18, '#dedfda'); fade(8, 18, 240, 232, '#6f7475', '#c5c8c4');
    win(28, 34, 200, 206, '#40474a', 3, false)
  };
  // 6. Terraced houses of the eighties and nineties.
  const ochre = () => { plaster('#f8efdc', .5); plinth(196, '#c9ab7f') };
  art[28] = () => {
    ochre(); door(80, 58, 96, '#5f3d29', '#3c2416');
    for (let x = 50; x < 206; x += 14) { fill(x, 22, 12, 22, '#b4583a'); fill(x + 3, 22, 3, 22, '#d98a68') }
    fill(46, 44, 164, 6, '#7c3f2a'); mosaic(204, 100, 26, 26, ['#e8dcb8', '#3c6d7a'], 13)
  };
  art[29] = () => { ochre(); roller(28, 46, 200, '#d9d5c8', '#a6a294'); fill(20, 30, 216, 9, '#e6d3ae') };
  art[30] = () => { plaster('#f8efdc', .5); fill(56, 48, 144, 136, '#e6d3ae'); win(72, 62, 112, 104, '#f5f4ee'); fill(52, 40, 152, 9, '#fffaf0') };
  art[31] = () => {
    plaster('#f8efdc', .5); fill(62, 24, 132, 232, '#e6d3ae'); win(78, 40, 100, 204, '#f5f4ee', 2, false);
    for (let x = 48; x < 212; x += 13) fill(x, 160, 4, 88, '#f7f6f1');
    for (const y of [158, 206, 244]) fill(44, y, 170, 6, '#f7f6f1')
  };
  // 7. Houses built by their owners, floor by floor, with a tiled dado.
  const azulejo = () => {
    plaster('#f6eedc', 1.2); fill(0, 130, 256, 126, '#d7d2c1');
    for (let v = 130, j = 0; v < 256; v += 21, j++) for (let i = 0; i < 13; i++) {
      const x = i * 21;
      fill(x + 1, v + 1, 19, 19, '#e8e2cf');
      shape([[x + 10, v + 3], [x + 17, v + 10], [x + 10, v + 17], [x + 3, v + 10]], (i + j) % 2 ? '#9a6a4c' : '#c98b47')
    }
  };
  art[32] = () => { azulejo(); door(86, 44, 86, '#c7cbc8', '#7c8382', 1); fill(70, 24, 118, 10, '#c5bba6') };
  art[33] = () => { azulejo(); roller(30, 52, 196, '#9b9f9c', '#6f7472'); write('VADO', 128, 34, 60, 15, '#a63c2c') };
  art[34] = () => {
    plaster('#f6eedc', 1.2); win(62, 64, 132, 96, '#c7cbc8');
    mosaic(50, 178, 156, 26, ['#9a6a4c', '#e8e2cf', '#c98b47'], 13);
    curve([[0, 34], [90, 42], [180, 36], [256, 34]], '#2f2c29', 3)
  };
  art[35] = () => {
    fill(0, 0, 256, 256, '#a79a87');
    for (let y = 0, j = 0; y < 256; y += 17, j++) for (let x = -(j % 2) * 20; x < 256; x += 40) {
      fill(x, y, 38, 14, choose(r(), ['#bd7452', '#b26a49', '#c98363']));
      for (let k = 4; k < 34; k += 11) fill(x + k, y + 4, 7, 6, '#8a4b34')
    }
    fill(0, 0, 256, 16, '#b6b0a4'); win(78, 74, 100, 88, '#c7cbc8'); fill(64, 54, 128, 14, '#b6b0a4')
  };
  // 8. Industrial sheds.
  const metal = () => {
    fill(0, 0, 256, 256, '#e9ebe6');
    for (let x = 0; x < 256; x += 16) { fill(x, 0, 5, 256, '#ffffff38'); fill(x + 9, 0, 4, 256, '#00000026') }
    for (let i = 0; i < 12; i++) fade(r() * 250, 150 * r(), 4 + r() * 6, 90, '#8a4a2a44', '#8a4a2a00')
  };
  art[36] = () => {
    metal(); fill(20, 40, 216, 216, '#3f484b'); slats(28, 48, 200, 208, '#6d8a90', '#4a666c', 13); fill(150, 150, 46, 106, '#4a666c');
    for (let x = 20; x < 230; x += 24) shape([[x, 256], [x + 12, 256], [x + 24, 244], [x + 12, 244]], '#d29a34')
  };
  art[37] = () => { metal(); fill(0, 196, 256, 60, '#a7a59c'); win(12, 42, 232, 46, '#dfe2de', 4, false) };
  art[38] = () => {
    fill(0, 0, 256, 256, '#c5c1b6');
    for (let y = 0, j = 0; y < 256; y += 26, j++) for (let x = -(j % 2) * 26; x < 256; x += 52) fill(x + 1, y + 1, 50, 24, choose(r(), ['#d2cec3', '#cac6ba', '#d8d4ca']));
    win(142, 52, 88, 50, '#8d928f'); door(38, 84, 64, '#4d6a70', '#30474c', 2)
  };
  art[39] = () => {
    brick(['#9c5a44', '#8d4f3b', '#a7664e']); fill(0, 0, 256, 22, '#d9d0bf'); fill(0, 0, 20, 256, '#c9bda9');
    win(66, 54, 148, 122, '#46524f', 4); for (const y of [92, 132]) fill(66, y, 148, 4, '#46524f')
  };
  // 9. Schools and public halls. 10. Prefabricated slab towers.
  art[40] = () => {
    plaster('#f7f3e6', .5); fill(0, 196, 256, 60, '#357078'); fill(20, 18, 216, 20, '#d29a34'); glass(28, 46, 200, 210);
    for (const x of [28, 92, 160, 224]) fill(x, 46, 6, 210, '#eef0ec')
  };
  art[41] = () => { plaster('#f7f3e6', .5); fill(0, 24, 256, 12, '#d29a34'); win(6, 48, 244, 112, '#eef0ec', 4); fill(0, 184, 256, 8, '#357078') };
  const precast = () => {
    fill(0, 0, 256, 256, '#ddd9cf');
    for (let i = 0; i < 900; i++) fill(r() * 256, r() * 256, 3, 2, r() < .5 ? '#ffffff50' : '#6b645822')
  };
  art[42] = () => { precast(); fill(0, 0, 256, 5, '#6b6458'); fill(0, 0, 5, 256, '#6b6458'); fill(24, 40, 208, 132, '#aebcb9'); win(40, 54, 176, 100, '#eef0ec', 3) };
  art[43] = () => {
    precast(); fill(0, 0, 256, 12, '#b5b0a4'); fade(12, 12, 232, 238, '#3b3833', '#837d72');
    win(28, 30, 130, 200, '#eef0ec', 2, false); laundry(58, 3);
    fill(6, 164, 244, 84, '#c9744a'); fill(6, 160, 244, 6, '#efece3')
  };
  art[44] = () => {
    fill(0, 0, 256, 256, '#b7b2a6'); for (let x = 0; x < 256; x += 32) fill(x, 0, 3, 256, '#8d887d');
    fill(0, 0, 256, 14, '#ddd9cf'); slats(40, 60, 176, 70, '#8c9290', '#4c5254', 10); fill(0, 220, 256, 36, '#6b6458')
  };
  art[45] = () => {
    fill(0, 0, 256, 256, '#34502b');
    for (let i = 0; i < 1500; i++) oval(r() * 256, r() * 256, 3 + r() * 6, 2 + r() * 4, choose(r(), ['#466a35', '#2a4324', '#5b7f42', '#3a5a2e']));
    for (let i = 0; i < 24; i++) oval(r() * 256, r() * 256, 4, 4, '#c24d74')
  };
  // A row of seats and the name board of the stadium.
  art[46] = () => {
    fill(0, 0, 256, 256, '#a7a39a');
    for (let x = 4; x < 250; x += 51.2) {
      fill(x, 40, 42, 150, '#f4f4f0'); fade(x, 40, 42, 150, '#ffffff30', '#00000040');
      fill(x + 4, 190, 34, 40, '#d5d5d0'); fill(x + 16, 60, 10, 5, '#00000040')
    }
    fill(0, 236, 256, 20, '#6f6b63')
  };
  art[47] = () => {
    fill(0, 0, 256, 256, '#174a58');
    c.save(); c.scale(1, 5.5); write('ESTADIO LA MAREA', 128, 24, 226, 23, '#f0c25a', '800', 'Georgia, serif'); c.restore();
    for (const y of [18, 230]) curve(Array.from({ length: 18 }, (_, i) => [i * 15, y + (i % 2 ? 12 : -4)]), '#7fb0ad', 6)
  };
  // Roofs.
  art[48] = () => {
    for (let x = 0; x < 256; x += 32) { fade(x, 0, 17, 256, '#a87a66', '#ffe9da', true); fade(x + 17, 0, 15, 256, '#ffe9da', '#8a5c4a', true) }
    for (let y = 0; y < 256; y += 42.7) { fill(0, y, 256, 5, '#4a2a2070'); fill(0, y + 5, 256, 3, '#ffffff30') }
    for (let i = 0; i < 30; i++) fill(floor(r() * 8) * 32 + 4, floor(r() * 6) * 42.7 + 6, 24, 35, r() < .5 ? '#5a4a3a38' : '#ffffff28')
  };
  art[49] = () => {
    fill(0, 0, 256, 256, '#efe6da');
    for (let y = 0; y < 256; y += 21.33) for (let x = 0; x < 256; x += 21.33) fill(x + 1, y + 1, 19, 19, choose(r(), ['#e3d5c5', '#dccbb9', '#e9ddcf', '#d5c3b0']));
    for (let i = 0; i < 9; i++) oval(r() * 256, r() * 256, 20 + r() * 34, 14 + r() * 20, '#4f43351c')
  };
  art[50] = () => {
    fill(0, 0, 256, 256, '#d9d8d2');
    for (let x = 0; x < 256; x += 64) { fill(x, 0, 4, 256, '#a9a8a2'); fill(x + 4, 0, 2, 256, '#ffffff60') }
    for (let i = 0; i < 700; i++) fill(r() * 256, r() * 256, 3, 2, r() < .5 ? '#ffffff60' : '#5a584f30');
    fill(70, 90, 56, 40, '#c6c5bf'); oval(190, 190, 34, 22, '#8b887d30')
  };
  art[51] = () => {
    fill(0, 0, 256, 256, '#e2e4df');
    for (let x = 0; x < 256; x += 21.33) { fill(x, 0, 6, 256, '#ffffff70'); fill(x + 7, 0, 4, 256, '#00000030') }
    fill(0, 124, 256, 4, '#00000030');
    for (let i = 0; i < 9; i++) fade(r() * 250, r() * 120, 8, 120, '#8f4f2c50', '#8f4f2c00')
  };
  // Corner shops. Names, lettering and colours belong to this game.
  const shop = (n, name, ink, back, trim, goods) => {
    art[n] = () => {
      fill(0, 0, 256, 256, trim); fill(8, 8, 240, 54, back); fill(8, 56, 240, 4, ink);
      write(name, 128, 33, 220, 27, ink, n % 2 ? '800' : 'italic 700', n % 2 ? 'Verdana, sans-serif' : 'Georgia, serif');
      glass(14, 70, 228, 152); fade(14, 70, 228, 60, '#f3d79a55', '#f3d79a00');
      goods();
      for (const x of [14, 96, 172, 238]) fill(x, 68, 5, 156, trim);
      glass(178, 74, 58, 182); fill(184, 150, 4, 34, '#d8d3c4');
      fill(14, 222, 162, 34, trim); fill(20, 228, 150, 22, '#00000022')
    }
  };
  const crates = ks => () => {
    for (let y = 128; y < 222; y += 32) for (let x = 20; x < 160; x += 25) {
      fill(x, y + 14, 22, 14, '#8a6238');
      for (let k = 0; k < 4; k++) oval(x + 4 + k * 5, y + 12, 4, 4, choose(r(), ks))
    }
  };
  const shelves = ks => () => {
    for (let y = 124; y < 200; y += 31) {
      fill(18, y + 24, 154, 3, '#c9c0aa');
      for (let x = 20; x < 168; x += 11) { const h = 10 + r() * 13; fill(x, y + 24 - h, 8, h, choose(r(), ks)) }
    }
  };
  shop(52, 'Bar La Veleta', '#f6e3b0', '#174a58', '#6b4630', () => {
    fill(20, 170, 150, 50, '#6b4630');
    for (const x of [44, 84, 124]) { fill(x, 70, 2, 34, '#20262a'); oval(x + 1, 108, 9, 6, '#ffe2a0') }
  });
  shop(53, 'FRUTAS TARAY', '#f7f2dc', '#4f7a3a', '#d9d2bd', crates(['#c9452f', '#e2a02e', '#6f9a3c', '#d8cf5a']));
  shop(54, 'Peluquería Bucle', '#7a2f52', '#f1dfe4', '#e8e4dc', () => {
    for (const x of [40, 98, 146]) { oval(x, 134, 17, 24, '#8fa9b5'); fill(x - 12, 172, 24, 44, '#5b3044') }
  });
  shop(55, 'FERRETERÍA NUDO', '#23282a', '#e0a93a', '#55595a', shelves(['#8d9290', '#c4553a', '#30586a', '#d8d3c4']));
  shop(56, 'Horno Retama', '#5b3418', '#f0dcae', '#8a5a36', crates(['#c98b47', '#a9672f', '#e0b36c']));
  shop(86, 'Bazar La Calima', '#fff4d8', '#7a3b63', '#dcd6ca', shelves(['#c9452f', '#e8b23a', '#2f8f8b', '#e8e2cf', '#7a5a9a']));
  shop(87, 'ASADOR PICACHO', '#f7eed8', '#a3432a', '#d8c9a8', () => {
    for (const y of [112, 146, 180]) { fill(22, y + 9, 140, 2, '#8d9290'); for (let x = 34; x < 160; x += 26) oval(x, y + 9, 11, 9, '#b8702c') }
  });
  shop(94, 'Estanco Nº 0', '#f4d9a0', '#5a2322', '#8f8a80', shelves(['#e8e2cf', '#b3352c', '#30586a', '#d8d3c4']));
  shop(95, 'MÓVILES GARUM', '#ffffff', '#245a86', '#e3e6e6', () => {
    for (let y = 110; y < 210; y += 34) for (let x = 24; x < 160; x += 20) { fill(x, y, 12, 22, '#20272c'); fill(x + 2, y + 3, 8, 15, choose(r(), ['#6fb0c4', '#c9d8dc', '#e0a93a'])) }
  });
  // Across the Strait, in the languages of Tangier.
  shop(80, 'Café Rih · مقهى الريح', '#f4ecd6', '#1f6b5e', '#d9cfb8', () => {
    fill(20, 170, 150, 50, '#5b3a26');
    for (const x of [44, 84, 124]) { fill(x, 70, 2, 34, '#20262a'); oval(x + 1, 108, 9, 6, '#ffe2a0') }
  });
  shop(81, 'ÉPICERIE NOUR · بقالة', '#fff4d8', '#a83a2a', '#e6dcc6', shelves(['#c9452f', '#d29a34', '#2f7f6a', '#e8e2cf', '#30586a']));
  shop(82, 'Babouches Selma', '#5b3418', '#efc65a', '#c9a878', crates(['#e8c23a', '#b3352c', '#f1efe6', '#2f7f8f']));
  shop(83, 'PHARMACIE DÉTROIT', '#ffffff', '#1c8a55', '#eef1ee', shelves(['#ffffff', '#cfe6da', '#7fb0ad', '#f2d32b']));
  shop(84, 'Épices · توابل', '#7a2f1f', '#f0dcae', '#b98a4c', crates(['#c9452f', '#e2a02e', '#8a5a2a', '#d8cf5a', '#6f9a3c']));
  shop(85, 'TÉLÉBOUTIQUE ZAHRA', '#f4ecdb', '#1d4f86', '#dfe4e6', shelves(['#22282c', '#8d9290', '#30586a']));
  const cafe = () => {
    fill(14, 176, 164, 46, '#6b4630');
    for (const x of [44, 84, 124]) { fill(x, 70, 2, 30, '#20262a'); oval(x + 1, 106, 10, 7, '#ffe2a0') }
    for (const x of [34, 74, 114, 150]) { fill(x, 150, 9, 20, '#d8c27a'); oval(x + 4, 150, 5, 2, '#8fae5a') }
  };
  shop(125, 'مقهى المرسى · CAFÉ MARSA', '#f7efd8', '#7a3b22', '#e6dcc6', cafe);
  shop(126, 'Pâtisserie Yasmine · حلويات', '#6b2f3c', '#f6e3c0', '#cbb48c', crates(['#d99a4a', '#e9c98a', '#b9743a', '#f1e3c4']));
  shop(127, 'مكتبة الأفق · LIBRAIRIE OFOK', '#ffffff', '#235a7a', '#dfe4e2', shelves(['#a83a2a', '#1f5a68', '#d29a34', '#e9e4d5', '#3d5a34']));

  // ---- Tangier ----
  // Lime houses of the medina: studded doors under a horseshoe arch, small
  // grilled windows high on the wall, hoods of green glazed tile.
  const horseshoe = (x, y, w, h, k) => {
    // Round arch a little wider than its jambs, springing at y + w * .62.
    c.fillStyle = k; c.beginPath();
    c.arc(x + w / 2, y + w * .5, w * .5, PI * .84, PI * 2.16);
    c.lineTo(x + w * .93, y + h); c.lineTo(x + w * .07, y + h); c.closePath(); c.fill()
  };
  const hood = (x, y, w) => {
    fill(x - 4, y + 18, w + 8, 6, '#6b4a30');
    for (let t = 0; t < w; t += 12) { fade(x + t, y, 12, 19, '#1f6a52', '#3f9a78', true); oval(x + t + 6, y + 19, 6, 4, '#2c7d60') }
    fade(x - 2, y + 24, w + 4, 12, '#2d241a50', '#2d241a00')
  };
  const grille = (x, y, w, h, k = '#23282a') => {
    fill(x, y, w, 3, k); fill(x, y + h - 3, w, 3, k); fill(x, y + h * .5, w, 3, k);
    for (let t = x; t <= x + w - 2; t += w / 5) fill(t, y, 3, h, k);
    c.strokeStyle = k; c.lineWidth = 2.5;
    for (let t = x + w * .1; t < x + w; t += w / 5) for (const v of [y + h * .25, y + h * .75]) { c.beginPath(); c.arc(t + 2, v, w * .065, 0, 7); c.stroke() }
  };
  const chaux = (dado, k) => { lime(); fade(0, 0, 256, 60, '#c9bfa81e', '#c9bfa800'); if (dado) { fill(0, 186, 256, 70, k); for (let i = 0; i < 12; i++) oval(r() * 256, 190 + r() * 60, 12 + r() * 30, 5 + r() * 12, '#ffffff16'); fade(0, 222, 256, 34, '#2d241a00', '#2d241a40') } };
  art[ID.medina] = () => {
    chaux(true, '#9fc4d6');
    horseshoe(58, 20, 140, 236, '#e2c98f'); horseshoe(70, 34, 116, 222, '#f1e6cc'); horseshoe(80, 46, 96, 210, '#1d1611'); horseshoe(83, 49, 90, 207, '#7b4c2a');
    fill(126, 52, 4, 204, '#3f2412');
    for (let y = 104; y < 250; y += 18) for (let x = 92; x < 170; x += 14) if (abs(x - 128) > 4) oval(x, y, 3, 3, '#e0bd6a');
    for (const x of [112, 144]) { c.strokeStyle = '#e0bd6a'; c.lineWidth = 4; c.beginPath(); c.arc(x, 156, 8, 0, 7); c.stroke() }
    for (let i = 0; i <= 14; i++) { const a = PI + PI * i / 14; oval(128 + 63 * cos(a), 91 + 63 * sin(a), 4.5, 4.5, i % 2 ? '#1f6a52' : '#f8f4e8') }
    fill(58, 249, 140, 7, '#b5ada0')
  };
  art[ID.medina + 1] = () => { chaux(true, '#9fc4d6'); win(98, 62, 60, 74, '#6b4a30', 1, false); grille(92, 56, 72, 86) };
  art[ID.medina + 2] = () => { chaux(); hood(70, 44, 116); win(92, 84, 72, 92, '#2f6d8c', 2); grille(88, 80, 80, 100, '#2b3a42') };
  art[ID.medina + 3] = () => {
    chaux();
    // A closed wooden balcony with turned lattice.
    fill(58, 58, 140, 150, '#5a3a22'); fill(66, 70, 124, 124, '#2a1a10');
    for (let y = 70; y < 194; y += 9) for (let x = 66; x < 190; x += 9) { fill(x, y, 7, 2, '#8a5c36'); fill(x + 2, y, 2, 9, '#8a5c36') }
    fill(58, 128, 140, 8, '#6f472a'); fill(124, 66, 8, 134, '#6f472a'); fill(50, 48, 156, 12, '#4a2f1b'); hood(52, 28, 152);
    shape([[58, 208], [198, 208], [180, 224], [76, 224]], '#4a2f1b'); fade(66, 224, 124, 22, '#2d241a48', '#2d241a00')
  };
  // Blocks of the new town: pale render, louvred shutters, claustra screens.
  // Whitewash, colder than the Spanish render: the light of the bay warms it.
  const chalk = wear => { plaster('#ffffff', wear); fill(0, 0, 256, 256, '#f1f5fcb0') };
  const enduit = (band = true) => { chalk(.7); if (band) { fill(0, 0, 256, 9, '#fffdf6'); fill(0, 9, 256, 4, '#8f846f55') } };
  const persienne = (x, y, w, h, k, dark) => { fill(x - 2, y - 2, w + 4, h + 4, '#2d241a40'); slats(x, y, w, h, k, dark, 7); fill(x, y, 4, h, k); fill(x + w - 4, y, 4, h, k); fill(x, y + h * .5 - 3, w, 6, k) };
  art[ID.ville] = () => {
    enduit(false); fill(0, 214, 256, 42, '#cfc6b2');
    fill(38, 26, 180, 230, '#e9e0cb'); fill(48, 36, 160, 220, '#f8f3e6'); door(70, 82, 116, '#2f3a3c', '#1d2628', 1);
    fill(62, 46, 132, 28, '#1f3036'); for (let i = 0; i < 9; i++) curve([[128, 74], [128 + (i - 4) * 9, 60], [128 + (i - 4) * 17, 46]], '#c9b27a', 2.5);
    fill(14, 112, 16, 34, '#b9b2a2'); for (let y = 116; y < 142; y += 6) fill(17, y, 10, 3, '#4c5254')
  };
  art[ID.ville + 1] = () => { enduit(false); fill(0, 214, 256, 42, '#cfc6b2'); win(58, 70, 140, 96, '#f6f3ea', 3); grille(50, 62, 156, 112, '#e9e4d6') };
  art[ID.ville + 2] = () => {
    enduit(); win(84, 52, 88, 128, '#f6f3ea', 2);
    persienne(38, 50, 42, 132, '#5f8f84', '#3c665d'); persienne(176, 50, 42, 132, '#5f8f84', '#3c665d'); fill(32, 36, 192, 8, '#fffdf6'); fill(32, 44, 192, 4, '#8f846f55')
  };
  art[ID.ville + 3] = () => {
    enduit(); win(22, 34, 130, 214, '#f6f3ea', 3, false);
    // Claustra: a screen of pierced blocks beside the terrace door.
    fill(166, 24, 76, 226, '#ddd3bf');
    for (let y = 28; y < 246; y += 25) for (let x = 170; x < 238; x += 24) { fill(x, y, 21, 22, '#3a3a36'); c.strokeStyle = '#f3ecdc'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 11); c.lineTo(x + 10, y); c.lineTo(x + 21, y + 11); c.lineTo(x + 10, y + 22); c.closePath(); c.stroke() }
    fill(0, 246, 256, 10, '#e4dbc8')
  };
  // Family houses of the outer quarters: iron doors, moulded window heads.
  const zellige = (x, y, w, h) => { for (let a = 0; a < w; a += 14) for (let b = 0; b < h; b += 14) { fill(x + a, y + b, 13, 13, '#f3efe2'); shape([[x + a + 6.5, y + b], [x + a + 13, y + b + 6.5], [x + a + 6.5, y + b + 13], [x + a, y + b + 6.5]], (a + b) / 14 % 2 ? '#2f6f8a' : '#2c8a66') } };
  const ferronnerie = (x, y, w, h, k, lead) => {
    fill(x, y, w, h, k); c.strokeStyle = lead; c.lineWidth = 3;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 2; a++) { const X = x + w * (a + .5) / 2, Y = y + h * (b + .5) / 4, q = min(w / 4, h / 8) - 4; c.strokeRect(X - q, Y - q, 2 * q, 2 * q); c.beginPath(); c.moveTo(X, Y - q); c.lineTo(X + q, Y); c.lineTo(X, Y + q); c.lineTo(X - q, Y); c.closePath(); c.stroke() }
    fill(x + w / 2 - 1, y, 3, h, '#1b1a1a80')
  };
  art[ID.douar] = () => { chalk(.9); fill(0, 226, 256, 30, '#a9a08c'); zellige(58, 44, 140, 212); fill(76, 62, 104, 194, '#1b1a1a'); ferronnerie(79, 65, 98, 191, '#7a4a2c', '#d9b46a'); fill(44, 28, 168, 12, '#e9dfc8') };
  art[ID.douar + 1] = () => { chalk(.9); roller(30, 48, 196, ['#5f8f9a', '#8fa8a2', '#5d7f6c'][floor(r() * 3)], '#3f5f68'); fill(20, 34, 216, 12, '#e9dfc8') };
  art[ID.douar + 2] = () => {
    chalk(.9); fill(0, 0, 256, 6, '#e9dfc8'); fill(0, 6, 256, 3, '#8f846f55');
    c.fillStyle = '#e9d9b6'; c.beginPath(); c.arc(128, 74, 66, PI, 0); c.lineTo(194, 186); c.lineTo(62, 186); c.closePath(); c.fill();
    win(78, 74, 100, 104, '#efe9da', 2); grille(74, 70, 108, 112, '#f3efe4')
  };
  art[ID.douar + 3] = () => { chalk(.9); fill(0, 0, 256, 6, '#e9dfc8'); win(24, 50, 104, 198, '#7a4a2c', 2, false); fill(150, 70, 74, 74, '#d9cdb2'); for (let y = 74; y < 140; y += 17) for (let x = 154; x < 220; x += 17) oval(x + 7, y + 7, 6, 6, '#3a3a36'); laundry(150, 3) };
  // Art deco and "paquebot" fronts of the boulevard: smooth cream render,
  // three horizontal lines, wide windows with thin steel frames.
  const paquebot = () => { chalk(.5); for (const y of [186, 198, 210]) { fill(0, y, 256, 5, '#e2d4b4'); fill(0, y + 5, 256, 2, '#8f846f66') } };
  art[ID.deco] = () => {
    chalk(.5); fill(0, 220, 256, 36, '#4a4f4e'); fill(34, 14, 188, 242, '#e2d4b4');
    for (const t of [0, 10, 20]) { fill(44 + t, 24 + t, 168 - 2 * t, 232 - t, t === 10 ? '#cdbb94' : '#f4ead0') }
    fill(74, 54, 108, 202, '#17201f'); glass(80, 60, 96, 196);
    for (const x of [80, 103, 126, 149, 172]) fill(x, 60, 4, 196, '#b99a55');
    for (let i = 0; i < 7; i++) curve([[128, 128], [128 + (i - 3) * 9, 94], [128 + (i - 3) * 15, 62]], '#b99a55', 3); fill(80, 126, 96, 6, '#b99a55')
  };
  art[ID.deco + 1] = () => { chalk(.5); fill(0, 220, 256, 36, '#4a4f4e'); win(20, 58, 216, 124, '#8d9290', 5, false); fill(12, 42, 232, 10, '#e2d4b4'); fill(12, 188, 232, 8, '#e2d4b4') };
  art[ID.deco + 2] = () => { paquebot(); win(26, 54, 204, 108, '#8f9d98', 4, false); fill(14, 34, 228, 12, '#f4ead0'); fill(14, 46, 228, 5, '#8f846f66'); fill(20, 168, 216, 8, '#fffaf0') };
  art[ID.deco + 3] = () => { plaster('#f1ece0', .5); win(40, 30, 176, 218, '#8f9d98', 4, false); fill(0, 0, 30, 256, '#fdf8ea'); fill(226, 0, 30, 256, '#fdf8ea'); fill(30, 0, 4, 256, '#8f846f55'); fill(222, 0, 4, 256, '#8f846f55') };
  // And over the border, in English.
  shop(88, 'The Tipsy Macaque', '#f0d9a0', '#123b2c', '#1f4d3a', () => {
    fill(20, 176, 150, 44, '#4a2c1a');
    for (const x of [40, 84, 128]) { oval(x, 104, 10, 12, '#ffdf9a'); fill(x - 1, 70, 2, 22, '#23282a') }
  });
  shop(89, 'LEVANTER SPIRITS', '#ffffff', '#7b1f2b', '#e9e4d8', shelves(['#7a4a1f', '#c98b2f', '#2f6a4a', '#e8dfc4', '#30586a']));
  shop(90, 'Pargeter & Vane', '#e8d9a8', '#1c2c4a', '#26385a', shelves(['#e8e2cf', '#8d9290', '#b3352c', '#d8d3c4']));
  shop(91, 'EUROPA CHIPPY', '#1d3f73', '#f7f4ea', '#8fb3c9', crates(['#e8c23a', '#d8a93a', '#f1efe6', '#c98b47']));
  shop(92, 'Casemate Books', '#f4ecd6', '#6b2a1c', '#7c3424', shelves(['#a83a2a', '#1f5a68', '#d29a34', '#e9e4d5', '#3d5a34']));
  shop(93, 'ROCK ELECTRONICS', '#ffffff', '#c23a2c', '#e6e8e8', shelves(['#22282c', '#8d9290', '#30586a', '#e8ecec']));
  shop(57, 'ULTRAMARINOS SAÍN', '#f4ecd6', '#8c3b2b', '#e0d6c0', shelves(['#c9452f', '#d29a34', '#30586a', '#e8e2cf', '#5e8f80']));
  art[58] = () => {
    ['#e9e4d5', '#1f5a68', '#d29a34', '#f3f1ea', '#a94c36', '#8fa9ad'].forEach((k, i) => {
      fill(i * 43, 0, 43, 256, k); fade(i * 43, 0, 12, 256, '#00000038', '#00000000', true)
    })
  };
  art[59] = () => ['ASTILLERO TINTA Y SAL', 'CAFÉ MAREJADA', 'RADIO ESCOLLERA', 'TALLERES CUADERNA'].forEach((t, i) => {
    fill(i % 2 * 128, floor(i / 2) * 128, 128, 128, ['#174a58', '#d29a34', '#8c3b2b', '#efe9da'][i]);
    c.save(); c.translate(i % 2 * 128, floor(i / 2) * 128); c.scale(1, 3);
    write(t, 64, 21, 116, 13, ['#f0c25a', '#23282a', '#f7eed8', '#174a58'][i], '800'); c.restore()
  });
  art[60] = () => {
    fill(0, 0, 256, 256, '#e4ded0');
    for (let y = 0; y < 256; y += 51) fill(0, y, 256, 2, '#9c9484');
    fade(0, 0, 26, 256, '#b5ad9c', '#d8d1c0', true); fill(26, 0, 6, 256, '#00000030');
    win(66, 46, 156, 60, '#174a58', 3); fill(32, 176, 224, 12, '#174a58'); fill(32, 192, 224, 5, '#d29a34')
  };
  art[61] = () => {
    fill(0, 0, 256, 256, '#174a58'); fill(16, 58, 224, 198, '#15191b'); slats(16, 58, 224, 46, '#7f9291', '#4f6362', 8);
    for (let x = 22; x < 240; x += 14) fill(x, 104, 4, 152, '#9fb3b0');
    fill(124, 104, 8, 152, '#d9e0dd'); write('ACCESO', 128, 32, 180, 30, '#f0c25a', '800')
  };
  art[62] = () => { plaster('#cbc6ba', 2); for (let y = 0; y < 256; y += 85) fill(0, y, 256, 2, '#7d776b66') };
  art[63] = () => {
    fill(0, 0, 256, 256, '#50585b');
    for (let y = 32; y < 256; y += 64) for (let x = 32; x < 256; x += 64) { oval(x, y, 27, 27, '#c9cdc9'); oval(x, y, 22, 22, '#fdf6d8') }
  };

  // Over the border: Genoese shutters, sash windows and Regency ironwork of the
  // old town, housing estates of the sixties to the nineties, glass towers on
  // the reclaimed land, and the vaulted barracks. After the descriptions of the
  // Gibraltar Heritage Trust (gibraltarheritagetrust.org.gi, Old Town).
  const stucco = (wear = .5) => { plaster('#fbf7ee', wear); fill(0, 0, 256, 6, '#ffffff'); fill(0, 6, 256, 3, '#5a4c3c30') };
  const sash = (x, y, w, h) => {
    win(x, y, w, h, '#f7f6f0', 2);
    fill(x, y + h * .5 - 3, w, 6, '#f7f6f0');
    for (const t of [.25, .75]) fill(x, y + h * t - 1, w, 3, '#f7f6f0')
  };
  // Louvred leaf with the hinged flap people lean out of.
  const leaf = (x, y, w, h, a, b, out) => {
    fill(x - 2, y - 2, w + 4, h + 4, '#2a2a2455'); slats(x, y, w, h, a, b, 7);
    for (const t of [0, .56, .97]) fill(x, y + h * t, w, 6, a);
    fill(x, y, 3, h, b); fill(x + w - 3, y, 3, h, b);
    if (out) shape([[x + 2, y + h * .58], [x + w - 2, y + h * .58], [x + w + 4, y + h * .95], [x - 4, y + h * .95]], a)
  };
  const ironwork = (x, y, w, h) => {
    fill(x, y, w, 5, '#1f2628'); fill(x, y + h - 6, w, 6, '#1f2628');
    for (let t = x + 4; t < x + w; t += 14) { fill(t, y, 3, h, '#1f2628'); oval(t + 8, y + h * .5, 4, 8, '#1f2628') }
  };
  for (const [first, a, b, pub] of [[128, '#2f6b4a', '#1d4630', '#5a1f24'], [132, '#5f8fae', '#3d6782', '#23344e']]) {
    art[first] = () => {
      stucco(); fill(0, 214, 256, 42, '#cfc7b6'); fill(58, 30, 140, 226, '#efe8d8');
      shape([[70, 92], [82, 56], [128, 40], [174, 56], [186, 92]], '#1a242b');
      for (const x of [92, 126, 160]) fill(x, 46, 4, 46, '#f7f6f0');
      door(80, 100, 96, pub, '#00000040'); fill(70, 92, 116, 8, '#ffffff')
    };
    art[first + 1] = () => { stucco(); fill(0, 214, 256, 42, '#cfc7b6'); sash(84, 66, 88, 116); bars(80, 62, 96, 124, '#23282a', 15); fill(70, 52, 116, 8, '#ffffff') };
    art[first + 2] = () => { stucco(); sash(92, 58, 72, 124); leaf(46, 56, 40, 128, a, b); leaf(170, 56, 40, 128, a, b, true); fill(84, 44, 88, 7, '#ffffff') };
    art[first + 3] = () => {
      stucco(); win(88, 44, 80, 200, '#f7f6f0', 2, false); fill(88, 96, 80, 4, '#f7f6f0');
      leaf(40, 42, 42, 204, a, b, true); leaf(174, 42, 42, 204, a, b); fill(80, 30, 96, 8, '#ffffff')
    }
  }
  const estate = () => { plaster('#f7f4ec', .35); fill(0, 0, 256, 12, '#e3ded2'); fill(0, 12, 256, 3, '#4c433838') };
  art[136] = () => {
    estate(); fill(40, 26, 176, 230, '#d8d2c4'); fill(30, 14, 196, 18, '#8d9290'); glass(56, 44, 144, 212);
    for (const x of [56, 124, 194]) fill(x, 44, 7, 212, '#e9e9e2'); fill(56, 128, 144, 6, '#e9e9e2')
  };
  art[137] = () => { estate(); fill(0, 206, 256, 50, '#b9b4a8'); win(50, 70, 156, 96, '#f4f4ef', 3) };
  art[138] = () => { estate(); win(40, 58, 84, 110, '#f4f4ef', 2); win(160, 74, 54, 72, '#f4f4ef', 1); fill(242, 0, 7, 256, '#c9c5b8') };
  art[139] = () => { estate(); fade(10, 18, 236, 232, '#77716a', '#b9b2a4'); win(30, 34, 196, 206, '#f4f4ef', 3, false) };
  const curtain = () => { fill(0, 0, 256, 256, '#fafaf7'); fill(0, 0, 256, 16, '#ffffff'); fill(0, 16, 256, 4, '#8b949866') };
  art[140] = () => {
    fill(0, 0, 256, 256, '#d6d2c8'); fill(12, 16, 232, 240, '#3a4347'); glass(20, 26, 216, 230);
    for (const x of [20, 74, 128, 182, 231]) fill(x, 26, 5, 230, '#c9d0d0'); fill(0, 0, 256, 18, '#e9ebe8'); fill(126, 140, 4, 60, '#e6e9e6')
  };
  art[141] = () => { fill(0, 0, 256, 256, '#d6d2c8'); for (let y = 0; y < 256; y += 42) fill(0, y, 256, 2, '#8f8a7e'); for (let x = 0; x < 256; x += 85) fill(x, 0, 2, 256, '#a8a395'); win(26, 60, 204, 130, '#5b6568', 3) };
  art[142] = () => { curtain(); win(18, 30, 220, 178, '#dfe4e4', 3, false); fill(18, 210, 220, 26, '#8fb0ba') };
  art[143] = () => { curtain(); fade(6, 20, 244, 236, '#5e6c72', '#c3ccce'); win(18, 28, 220, 222, '#dfe4e4', 2, false) };
  // Backs of the old town: small sashes, iron pipes and patched limewash.
  art[144] = () => { stucco(1.4); sash(104, 72, 52, 80); fill(28, 0, 8, 256, '#7d8a82'); fill(36, 0, 4, 256, '#00000028'); for (const y of [54, 190]) fill(25, y, 14, 6, '#56605a') };
  art[145] = () => { stucco(1.8); for (let i = 0; i < 6; i++) oval(r() * 256, r() * 256, 20 + r() * 40, 10 + r() * 22, '#b8a88a22'); fill(160, 60, 26, 26, '#8d9290'); slats(163, 63, 20, 20, '#8d9290', '#4c5254', 6) };
  const ashlar = (tones = ['#cbbd9f', '#bfae8c', '#d6c9ae', '#b5a585', '#c6b796']) => {
    fill(0, 0, 256, 256, '#8f8267');
    for (let y = 0, j = 0; y < 256; y += 21.33, j++) for (let x = -(j % 2) * 24; x < 256; x += 32 + (j * 7 % 3) * 5.33) {
      fill(x + 1, y + 1, 30 + (j * 7 % 3) * 5.33, 19.4, choose(r(), tones)); fill(x + 1, y + 1, 30, 2, '#ffffff2a')
    }
    for (let i = 0; i < 16; i++) oval(r() * 256, r() * 256, 8 + r() * 26, 6 + r() * 16, r() < .5 ? '#5a4c3420' : '#efe6cf28')
  };
  art[146] = () => {
    plaster('#f3e4c0', .4); fill(0, 236, 256, 20, '#b5a585');
    fill(46, 118, 164, 138, '#cbbd9f'); c.fillStyle = '#cbbd9f'; c.beginPath(); c.arc(128, 122, 82, PI, 0); c.fill();
    fill(62, 122, 132, 134, '#3a2b20'); c.fillStyle = '#3a2b20'; c.beginPath(); c.arc(128, 124, 66, PI, 0); c.fill();
    glass(74, 128, 108, 128); fill(124, 70, 7, 186, '#2f4b3a'); fill(62, 124, 132, 7, '#2f4b3a'); for (const x of [70, 180]) fill(x, 128, 6, 128, '#2f4b3a')
  };
  art[147] = () => ashlar();
  // Shop fronts that only the high street has.
  shop(148, 'The Halfpenny Arms', '#f0d9a0', '#4a1f24', '#3a171b', () => {
    fill(20, 168, 150, 52, '#5b2f22'); for (const x of [44, 84, 124]) { fill(x, 70, 2, 24, '#20262a'); oval(x + 1, 100, 10, 9, '#ffe2a0') }
  });
  shop(149, 'WATCHTOWER JEWELS', '#e8d9a8', '#17191c', '#2a2d31', shelves(['#e0c060', '#f1efe6', '#b9c3c6', '#c9a24a']));
  shop(150, 'Miss Tansy · Tea', '#3d5a34', '#f3efe2', '#a9c0a4', crates(['#f1efe6', '#d98a4b', '#e0b36c', '#c94f62']));
  shop(151, 'STRAITS TOBACCO', '#f7f2dc', '#1f4a7a', '#e6e2d6', shelves(['#b3352c', '#f1efe6', '#d29a34', '#1f4a7a']));

  // More finishes for walls without a street: corrugated fibre cement, bare
  // brick between concrete slabs, faded advertisements, painted pieces and a
  // column of bathroom windows. Every brand and signature is invented.
  art[112] = () => {
    fill(0, 0, 256, 256, '#cfd0c9');
    for (let x = 0; x < 256; x += 16) { fade(x, 0, 8, 256, '#8f938f', '#e6e7e1', true); fade(x + 8, 0, 8, 256, '#e6e7e1', '#a2a6a1', true) }
    for (const y of [0, 128]) { fill(0, y, 256, 5, '#5e625f70'); fill(0, y + 5, 256, 3, '#ffffff50') }
    for (let i = 0; i < 16; i++) fade(floor(r() * 16) * 16, r() * 150, 14, 60 + r() * 90, '#6a6048' + (r() < .4 ? '55' : '30'), '#6a604800');
    for (let x = 8; x < 256; x += 64) for (const y of [14, 142]) oval(x, y, 3, 3, '#7a4a30')
  };
  art[113] = () => {
    brick(['#b3714f', '#a86446', '#bd7f5c', '#9d5a3e']);
    for (let i = 0; i < 26; i++) oval(r() * 256, r() * 256, 8 + r() * 26, 4 + r() * 8, r() < .5 ? '#cbbfae38' : '#3d271c26');
    fill(0, 0, 256, 24, '#b9b3a6'); fill(0, 24, 256, 4, '#33221966'); fill(0, 0, 18, 256, '#b9b3a6'); fill(18, 28, 3, 228, '#33221950');
    for (let i = 0; i < 5; i++) fade(30 + r() * 210, 24, 5 + r() * 8, 70 + r() * 90, '#e4ddd050', '#e4ddd000')
  };
  const advert = (n, back, draw) => {
    art[n] = () => {
      fill(0, 0, 256, 256, back); draw();
      // Forty summers of sun and levante.
      for (let i = 0; i < 46; i++) fade(r() * 256, r() * 200, 3 + r() * 14, 40 + r() * 90, '#e6dfd0' + (r() < .5 ? '60' : '38'), '#e6dfd000');
      for (let i = 0; i < 10; i++) { const x = r() * 240, y = r() * 230; shape([[x, y], [x + 8 + r() * 26, y + 3], [x + 6 + r() * 22, y + 9 + r() * 20], [x - 4, y + 7 + r() * 14]], '#e0d8c8') }
      fill(0, 0, 256, 2, '#6b5f4e50'); fill(0, 254, 256, 2, '#6b5f4e50')
    }
  };
  advert(114, '#8f3d2c', () => {
    fill(12, 12, 232, 232, '#7c3224'); write('ANÍS', 128, 58, 200, 56, '#ecd9a8', '700', 'Georgia, serif');
    write('EL VIGÍA', 128, 116, 210, 46, '#ecd9a8', 'italic 700', 'Georgia, serif'); fill(40, 146, 176, 4, '#ecd9a8');
    write('dulce y seco', 128, 172, 200, 24, '#d9b978', '400', 'Georgia, serif');
    shape([[108, 236], [108, 206], [118, 194], [138, 194], [148, 206], [148, 236]], '#d9b978')
  });
  advert(115, '#2f5f78', () => {
    fill(0, 176, 256, 80, '#d8c288'); oval(196, 92, 40, 40, '#e0b34f');
    write('Muebles', 96, 46, 170, 34, '#f0e6cf', '400', 'Georgia, serif'); write('LA BALLENERA', 128, 214, 236, 32, '#2a4654', '800');
    shape([[24, 150], [24, 104], [44, 90], [120, 90], [138, 104], [138, 150]], '#c4604a'); fill(16, 128, 130, 26, '#a84c38')
  });
  advert(116, '#d9b64c', () => {
    write('TRANSPORTES', 128, 40, 220, 28, '#2d3f3c', '800'); write('CAMARINAL', 128, 86, 226, 42, '#8c3526', '800');
    fill(40, 138, 104, 58, '#2f6a66'); shape([[150, 196], [150, 152], [186, 152], [208, 174], [208, 196]], '#8c3526');
    for (const x of [66, 120, 184]) { oval(x, 198, 15, 15, '#252a29'); oval(x, 198, 6, 6, '#c9c3b2') }
    write('mudanzas · portes', 128, 236, 220, 18, '#2d3f3c', '700')
  });
  advert(117, '#e4dcc6', () => {
    for (let x = 0; x < 256; x += 32) fill(x, 0, 16, 74, '#5f8f86');
    write('Helados', 128, 118, 220, 48, '#b0462f', 'italic 700', 'Georgia, serif'); write('POLO SUR', 128, 172, 220, 44, '#2f5f78', '800');
    shape([[108, 200], [148, 200], [128, 250]], '#c99a56'); oval(128, 200, 22, 15, '#e7a9a0')
  });
  // Painted pieces two and a half metres high, over a coat of roller paint.
  const piece = (n, word, back, body, edge, glow) => {
    art[n] = () => {
      fill(0, 0, 256, 256, back);
      for (let i = 0; i < 9; i++) oval(r() * 256, 60 + r() * 150, 24 + r() * 34, 18 + r() * 30, glow + '55');
      const w = 236 / word.length;
      for (const [k, W, dx, dy] of [[edge, 44, 9, 9], [edge, 32, 0, 0], [body, 0, 0, 0]]) [...word].forEach((l, i) => {
        c.save(); c.translate(12 + w * (i + .5) + dx, 134 + (i % 2 ? 9 : -9) + dy); c.rotate((i % 3 - 1) * .1); c.scale(w / 84, 1.75);
        c.font = '900 116px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        if (W) { c.strokeStyle = k; c.lineWidth = W; c.strokeText(l, 0, 0) } else { c.fillStyle = k; c.fillText(l, 0, 0) }
        c.restore()
      });
      for (let i = 0; i < 5; i++) { const x = 20 + r() * 216; fade(x, 150, 4, 60 + r() * 40, body, body + '00') }
      for (let i = 0; i < 26; i++) oval(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4, glow)
    }
  };
  piece(118, 'NUDO', '#8fa9a4', '#e8b23a', '#1f2a30', '#f3eddb');
  piece(119, 'MARO', '#c9bfae', '#2f8f8b', '#20242a', '#e58a63');
  piece(120, 'KALIMA', '#d9cbb0', '#c4513a', '#27313a', '#f0c25a');
  piece(121, 'BITA', '#5d6f74', '#e9e4d5', '#1b2126', '#d9704a');
  piece(122, 'LEVA', '#b8b2a4', '#7a5a9a', '#23202c', '#8fd0c4');
  piece(123, 'SALITRE', '#a9b7b4', '#30586a', '#f1ede0', '#d29a34');
  art[124] = () => {
    plaster('#e6dfd0', 1.5); slab();
    win(100, 74, 52, 62, '#c9cac3', 1); bars(98, 72, 56, 66, '#4a4d4c', 14);
    fill(172, 92, 18, 18, '#8c8d87'); fade(174, 111, 14, 70, '#44382a50', '#44382a00'); fill(30, 0, 8, 256, '#a5a69e'); fill(38, 0, 4, 256, '#0000002c');
    for (const y of [60, 200]) fill(27, y, 14, 6, '#6f736f'); curve([[34, 180], [70, 182], [90, 170], [126, 172]], '#9c9d96', 6)
  };

  // Murals, 2 x 2 panels each, drawn for this town.
  const murals = [
    () => { // An octopus juggling harbour lanterns.
      fill(0, 0, 512, 512, '#174a58');
      for (let i = 0; i < 9; i++) curve([[0, 40 + i * 56], [130, 14 + i * 56], [260, 66 + i * 56], [390, 14 + i * 56], [512, 46 + i * 56]], '#2b6b78', 7);
      [[60, 90], [40, 260], [86, 440], [200, 480], [320, 480], [430, 440], [474, 250], [450, 90]].forEach(([x, y], i) => {
        const m = [(256 + x) / 2 + (i % 2 ? 44 : -44), (290 + y) / 2 + 50], e = [x + (i < 4 ? 34 : -34), y + 40];
        curve([[256, 270], m, e, [x, y]], '#d9704a', 34); curve([[256, 276], m, e, [x, y]], '#f0a07a', 9);
        fill(x - 15, y - 30, 30, 36, '#f0c25a');
        for (const t of [-36, 6]) fill(x - 19, y + t, 38, 7, '#23282a')
      });
      oval(256, 196, 92, 116, '#d9704a'); oval(232, 160, 40, 60, '#e58a63');
      for (const x of [222, 290]) { oval(x, 238, 19, 23, '#f7f1df'); oval(x, 242, 9, 13, '#23282a') }
    },
    () => { // The levante wind carrying the washing away.
      fade(0, 0, 512, 512, '#e8b65a', '#e9dcc0');
      for (let i = 0; i < 7; i++) {
        const y = 70 + i * 62;
        curve([[-20, y], [120, y - 46], [250, y + 22], [390, y - 50], [452, y - 20], [430, y + 16], [398, y - 4]], i % 2 ? '#1f6a78' : '#f7f1df', 15)
      }
      [[70, 120, '#a94c36'], [190, 214, '#174a58'], [310, 110, '#f7f1df'], [392, 300, '#a94c36'], [130, 356, '#f7f1df'], [276, 390, '#1f6a78']].forEach(([x, y, k], i) => {
        c.save(); c.translate(x, y); c.rotate(-.4 + i * .17);
        shape([[-34, -30], [-16, -36], [0, -26], [16, -36], [34, -30], [50, 0], [32, 10], [28, 42], [-28, 42], [-32, 10], [-50, 0]], k);
        c.restore()
      })
    },
    () => { // A shoal folded like paper.
      fill(0, 0, 512, 512, '#f0e8d4'); oval(256, 256, 214, 214, '#a94c36');
      for (let i = 0; i < 26; i++) {
        const x = 70 + (i * 149) % 390, y = 60 + floor(i / 4) * 66 + (i % 3) * 14, q = .8 + (i % 4) * .16, k = ['#174a58', '#d29a34', '#8fb4b0', '#f7f1df'][i % 4];
        shape([[x - 46 * q, y], [x, y - 20 * q], [x + 34 * q, y]], k);
        shape([[x - 46 * q, y], [x, y + 20 * q], [x + 34 * q, y]], '#23282a');
        shape([[x + 28 * q, y], [x + 54 * q, y - 18 * q], [x + 54 * q, y + 18 * q]], k);
        oval(x - 24 * q, y - 4, 4, 4, '#f7f1df')
      }
    },
    () => { // Prickly pears in front of a low sun.
      fade(0, 0, 512, 512, '#2b6b78', '#e58a63'); oval(330, 250, 110, 110, '#f0c25a');
      for (let y = 270; y < 372; y += 24) fill(200, y, 260, 9, '#e58a63');
      shape([[0, 400], [140, 350], [300, 410], [512, 340], [512, 512], [0, 512]], '#a94c36');
      [[150, 420, 52, 84, 0], [92, 318, 42, 66, -.5], [196, 312, 44, 70, .4], [60, 226, 30, 50, -.7], [140, 226, 34, 54, .1], [246, 226, 32, 52, .6], [410, 446, 46, 70, .2], [452, 366, 32, 50, .5], [378, 366, 30, 48, -.4]].forEach(([x, y, w, h, a], i) => {
        oval(x, y, w, h, i % 2 ? '#4f7a3a' : '#5f8f49', a);
        for (let k = 0; k < 7; k++) oval(x + (k % 3 - 1) * w * .45, y + (floor(k / 3) - 1) * h * .45, 3, 3, '#e8e2cf');
        oval(x + w * .3, y - h * .94, 9, 13, '#c9452f')
      })
    },
    () => { // A cat asleep along the roofs, under a paper moon.
      fade(0, 0, 512, 512, '#1c2c44', '#3d5f78'); oval(372, 116, 66, 66, '#f0e3bd'); oval(350, 100, 12, 10, '#ddcba0'); oval(392, 138, 16, 12, '#ddcba0');
      for (let i = 0; i < 34; i++) oval(r() * 512, r() * 250, 2 + r() * 2, 2 + r() * 2, '#f0e3bd');
      oval(236, 320, 158, 66, '#d98a4b'); oval(380, 306, 58, 50, '#d98a4b');
      shape([[338, 280], [342, 234], [376, 262]], '#d98a4b'); shape([[392, 260], [426, 236], [428, 286]], '#d98a4b');
      curve([[90, 330], [30, 330], [34, 392], [110, 396], [210, 388]], '#d98a4b', 30);
      for (let i = 0; i < 6; i++) curve([[150 + i * 34, 262], [160 + i * 34, 300], [150 + i * 34, 336]], '#a95f2e', 13);
      curve([[350, 308], [360, 316], [370, 308]], '#3a2416', 5); curve([[390, 308], [400, 316], [410, 308]], '#3a2416', 5); oval(381, 324, 7, 5, '#3a2416');
      [['#e9e4d5', 0, 90], ['#c4604a', 90, 70], ['#e0c489', 160, 110], ['#8fb4b0', 270, 84], ['#e9e4d5', 354, 158]].forEach(([k, x, w], i) => {
        const y = 392 + (i % 2) * 26; fill(x, y, w, 120, k); shape([[x - 6, y], [x + w / 2, y - 30], [x + w + 6, y]], '#a94c36');
        for (let j = 14; j + 16 < w; j += 30) fill(x + j, y + 34, 16, 24, (i + j) % 3 ? '#26333e' : '#f0c25a')
      })
    },
    () => { // Port cranes that turned into giraffes.
      fade(0, 0, 512, 512, '#f1dcae', '#e9a27c'); oval(256, 210, 90, 90, '#f7efd8');
      for (let i = 0; i < 6; i++) curve(Array.from({ length: 9 }, (_, k) => [k * 66 - 8, 440 + i * 14 + (k % 2 ? 9 : -9)]), i % 2 ? '#2f6f86' : '#1f5266', 13);
      [[120, 1, '#c9502f'], [392, -1, '#1f5a68']].forEach(([x, q, k]) => {
        for (const d of [-44, -14, 22, 52]) fill(x + d, 300, 13, 140, k);
        shape([[x - 52, 306], [x - 50, 246], [x + 62, 246], [x + 66, 306]], k);
        shape([[x + q * 26, 262], [x + q * 60, 262], [x + q * 106, 92], [x + q * 80, 92]], k);
        shape([[x + q * 74, 98], [x + q * 80, 62], [x + q * 112, 60], [x + q * 158, 92], [x + q * 150, 112], [x + q * 104, 108]], k);
        fill(x + q * 86 - 3, 40, 6, 26, k); fill(x + q * 104 - 3, 40, 6, 26, k); oval(x + q * 112, 80, 5, 5, '#f7efd8');
        for (let i = 0; i < 9; i++) { const a = i / 9; shape([[x - 40 + i * 11, 262 + i % 3 * 14], [x - 28 + i * 11, 258 + i % 3 * 14], [x - 30 + i * 11, 272 + i % 3 * 14]], '#f7efd8'); fill(x + q * (46 + 48 * a) - 6, 240 - a * 130, 12, 8, '#f7efd8') }
      })
    },
    () => { // Kites over striped awnings.
      fill(0, 0, 512, 512, '#7fb6ba');
      for (let i = 0; i < 8; i++) shape([[i * 64, 512], [i * 64, 410], [i * 64 + 32, 386], [i * 64 + 64, 410], [i * 64 + 64, 512]], i % 2 ? '#f1ead6' : '#c4604a');
      [[110, 110, 74, .3, '#e0a93a', '#a94c36'], [310, 90, 58, -.35, '#f1ead6', '#174a58'], [420, 230, 66, .2, '#a94c36', '#f0c25a'], [226, 262, 52, -.15, '#174a58', '#8fd0c4']].forEach(([x, y, q, a, k, j]) => {
        curve([[x, y + q], [x + 40, y + q + 50], [x - 20, y + q + 96], [x + 26, 400]], '#f7f1df', 4);
        for (let i = 1; i < 4; i++) shape([[x + 12 - i * 6, y + q + i * 26], [x + 34 - i * 6, y + q - 8 + i * 26], [x + 34 - i * 6, y + q + 10 + i * 26]], i % 2 ? k : j);
        c.save(); c.translate(x, y); c.rotate(a);
        shape([[0, -q], [q * .72, 0], [0, q], [-q * .72, 0]], k); shape([[0, -q], [q * .72, 0], [0, 0]], j); shape([[0, q], [-q * .72, 0], [0, 0]], j);
        c.restore()
      })
    },
    () => { // A trawler head-on, breaking a wave of tiles.
      for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 32) fill(x, y, 31, 31, y < 300 ? choose(r(), ['#e9dfc4', '#e4d7b6', '#eee6cf']) : choose(r(), ['#2f6f86', '#3a8296', '#255a70', '#5fa3ac']));
      shape([[256, 470], [104, 300], [88, 206], [424, 206], [408, 300]], '#c4513a'); shape([[256, 470], [256, 206], [424, 206], [408, 300]], '#a23f2c');
      fill(84, 196, 344, 16, '#f1ead6'); fill(176, 104, 160, 92, '#f1ead6'); fill(190, 122, 132, 34, '#23323c'); fill(164, 92, 184, 14, '#174a58');
      fill(251, 20, 10, 74, '#23323c'); shape([[261, 24], [318, 38], [261, 54]], '#e0a93a');
      for (const x of [176, 336]) { oval(x, 258, 26, 18, '#f1ead6'); oval(x, 258, 11, 14, '#23323c') }
      for (let i = 0; i < 7; i++) for (const q of [-1, 1]) curve([[256 + q * 18, 486 - i * 8], [256 + q * (90 + i * 16), 440 - i * 18], [256 + q * (150 + i * 18), 462 - i * 12]], '#f7f4e8', 7)
    }
  ];
  // 22. The estates of the north. White render that takes the colour of the
  // block, and windows joined up and down by a painted panel, or by a band.
  const smooth = () => { fill(0, 0, 256, 256, '#fbf9f2'); fade(0, 0, 256, 256, '#8a7d6a00', '#8a7d6a14') };
  const column = (k, dark) => () => {
    smooth(); fill(56, 0, 144, 256, k); fill(56, 0, 3, 256, dark); fill(197, 0, 3, 256, dark);
    win(66, 62, 124, 100, '#eeece4'); slats(66, 62, 124, 34, '#f3f1ea', '#c9c5b9', 7)
  };
  art[168] = column('#5b7db2', '#3f5a86');
  art[169] = column('#8b9d62', '#66764a');
  art[170] = column('#c0705a', '#96503e');
  const strip = (k, dark) => () => {
    smooth(); fill(0, 58, 256, 112, k); fill(0, 58, 256, 4, dark); fill(0, 168, 256, 4, dark);
    win(60, 64, 136, 98, '#eeece4'); slats(60, 64, 136, 38, '#f3f1ea', '#c9c5b9', 7)
  };
  // On the blue towers the band runs under the windows instead.
  art[171] = () => {
    smooth(); fill(0, 0, 256, 54, '#8fb2de'); fill(0, 172, 256, 84, '#8fb2de'); fill(0, 52, 256, 3, '#6f90bb'); fill(0, 171, 256, 3, '#6f90bb');
    win(60, 64, 136, 98, '#eeece4'); slats(60, 64, 136, 38, '#f3f1ea', '#c9c5b9', 7)
  };
  art[172] = strip('#be6553', '#924638');
  // Lock-ups under a block, below a course of open brickwork.
  art[173] = () => {
    smooth(); fill(0, 0, 256, 38, '#a75f45');
    for (let x = 4; x < 256; x += 21) for (let y = 5; y < 34; y += 11) fill(x, y, 13, 7, '#41291f');
    fill(26, 74, 204, 182, '#6d7f93'); slats(32, 80, 192, 176, '#8fa3b8', '#6f8398', 12); fill(126, 80, 4, 176, '#5b6c7e')
  };
  // Concrete lattice of a staircase.
  art[174] = () => {
    smooth(); fill(28, 0, 200, 256, '#5a5048');
    for (let x = 28; x < 228; x += 25) for (let y = 0; y < 256; y += 32) { fill(x, y, 25, 5, '#cfc6b6'); fill(x, y, 5, 32, '#cfc6b6'); fill(x + 10, y + 5, 5, 27, '#b5ab9a') }
  };
  // The blind end of a block: one small window to each floor.
  art[175] = () => { smooth(); win(100, 72, 56, 66, '#eeece4', 1) };
  // 23. Glazed tiles over the whole front, as wide as two hands.
  const glazed = () => {
    fill(0, 0, 256, 256, '#f6f4ec');
    for (let y = 0, j = 0; y < 256; y += 16, j++) for (let x = -16 * (j % 2); x < 256; x += 32) {
      fill(x + 1, y + 1, 30, 14, ['#fdfcf7', '#efede4', '#e6e3d9', '#f5f3eb'][floor(r() * 4)]); fill(x + 1, y + 1, 30, 2, '#ffffffa0')
    }
  };
  art[176] = () => { glazed(); fill(66, 56, 124, 122, '#f2efe6'); win(76, 66, 104, 100, '#eeece4'); slats(76, 66, 104, 44, '#f3f1ea', '#c9c5b9', 7); fill(62, 176, 132, 8, '#e4dfd2') };
  art[177] = () => { glazed(); fill(70, 64, 116, 116, '#f2efe6'); win(80, 74, 96, 96, '#eeece4'); slats(80, 74, 96, 36, '#f3f1ea', '#c9c5b9', 7); bars(74, 66, 108, 112, '#2f3436') };
  art[178] = () => { glazed(); win(48, 62, 160, 194, '#eeece4', 2) };
  art[179] = () => { fill(0, 0, 256, 256, '#eeece4'); win(12, 12, 232, 232, '#eeece4', 2, false) };
  art[180] = () => {
    smooth(); fill(0, 0, 256, 14, '#d9d6cb'); win(6, 18, 244, 142, '#f2f1ea', 5, false);
    fill(0, 164, 256, 92, '#efeee7'); for (let x = 0; x < 256; x += 51) fill(x, 168, 3, 84, '#c9c8bf'); fill(0, 162, 256, 5, '#c9c8bf')
  };
  art[181] = () => { smooth(); fill(0, 0, 256, 20, '#8a857a'); win(24, 44, 132, 212, '#eeece4', 2, false); fill(182, 84, 54, 74, '#eeece4'); glass(187, 89, 44, 64) };
  art[182] = () => { smooth(); win(62, 66, 132, 106, '#eeece4', 2) };
  art[183] = () => { smooth(); win(0, 70, 256, 96, '#9a9c98', 3, false); fill(0, 168, 256, 7, '#d3d0c6') };
  const clipped = (base, ks) => () => {
    fill(0, 0, 256, 256, base);
    for (let i = 0; i < 2600; i++) { const k = choose(r(), ks); c.fillStyle = k; c.save(); c.translate(r() * 256, r() * 256); c.rotate(r() * 6.3); c.fillRect(-5, -1.7, 10, 3.4); c.restore() }
  };
  art[184] = clipped('#2c3f1e', ['#3d5a2a', '#4d6f35', '#5f8440', '#35502a', '#70964c']);
  art[185] = clipped('#4c5a2c', ['#7d8f4a', '#a3b063', '#c3ca86', '#66793b', '#d8dba6']);
  art[186] = clipped('#3a2a20', ['#5a4030', '#74543e', '#49352a', '#8a674c']);
  art[190] = () => { stucco(.3); sash(92, 58, 72, 124); leaf(46, 56, 40, 128, '#d9d6cb', '#a9a698'); leaf(170, 56, 40, 128, '#d9d6cb', '#a9a698', true); fill(84, 44, 88, 7, '#ffffff') };
  art[191] = () => { stucco(.3); fill(80, 46, 96, 148, '#fffdf6'); sash(88, 54, 80, 128); fill(76, 184, 104, 9, '#f4f0e6'); fill(76, 193, 104, 3, '#00000030') };
  for (id = 0; id < ROWS * 8; id++) {
    if (!art[id]) continue;
    c.save(); c.translate(id % 8 * 256, floor(id / 8) * 256);
    c.beginPath(); c.rect(0, 0, 256, 256); c.clip();
    art[id]();
    c.restore()
  }
  murals.forEach((paint, i) => {
    c.save(); c.translate(i % 4 * 512, i < 4 ? 2048 : 3072);
    c.beginPath(); c.rect(0, 0, 512, 512); c.clip();
    paint();
    for (let k = 0; k < 90; k++) fade(r() * 512, r() * 400, 3 + r() * 8, 90, '#e9e2d02a', '#e9e2d000');
    c.restore()
  });
  sheetCanvas = canvas;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = lite ? 1 : 4;
  return tex
}

// Shader branch for cells from 112. It mixes party and rear bays, lowers the
// blinds, reflects the sky and lights the rooms with the clock of daylight.js.
const barrioGLSL = `
      if(cell>=${FIRST}.){
        float id=cell-${FIRST}.;
        vec3 die=fract(vec3(bay,floor(vMapUv.y),bay*.37+id)*vec3(.1031,.1137,.0973));
        die+=dot(die,die.yzx+33.33);
        die=fract((die.xxy+die.yzz)*die.zyx);
        float column=fract(sin(bay*12.9898+id*3.1)*43758.5453);
        if(id<3.){
          // Down-pipes and bathroom windows keep to their own column.
          id=column<.17?2.:column>.85?124.:die.x<.93?0.:1.;
          if(id<2. && die.y>.5)p.x=1.-p.x;
          float streak=.5+.5*sin(vMapUv.x*7.+sin(vMapUv.x*2.3)*4.);
          diffuseColor.rgb*=1.-.3*streak*streak*exp(-vMapUv.y*.55);
        }else if(id==4.)id=column<.42?4.:column<.78?7.:5.;
        else if(id==144.)id=column<.62?144.:145.;
        vec2 scale=vec2(.125,${(1 / ROWS).toFixed(9)});
        base=textureGrad(barrioSheet,(vec2(mod(id,8.),floor(id/8.))+.006+.988*p)*scale,dx*scale*.988,dy*scale*.988).rgb;
        vec4 hole=panes[int(id+.5)];
        if(hole.w>0.){
          vec2 q=(p*256.-hole.xy)/hole.zw;
          if(min(q.x,q.y)>0. && max(q.x,q.y)<1.){
            // Glass, frames and blinds do not take the colour of the wall.
            diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.34)));
            float blind=id>=24.&&id<28.?step(.7,die.x)*die.y:floor(die.x*die.x*24.)/23.;
            if((id>=36.&&id<42.)||id==60.||(id>=128.&&id<152.))blind=0.;
            float dark=1.-smoothstep(.1,.2,max(base.r,base.g));
            if(q.y<blind){
              float slat=mix(smoothstep(.03,.32,fract(q.y*hole.w/5.)),.82,smoothstep(.003,.018,blur));
              base=mix(vec3(.3,.28,.25),die.z<.24?vec3(.44,.31,.2):vec3(.82,.81,.75),slat);
              if(blind-q.y<.03)base*=.5;
              dark*=.35;
            }else if(dark>.5){
              vec3 R=reflect(viewDir,normal);
              float fresnel=pow(1.-abs(dot(normal,viewDir)),3.);
              float edge=min(q.x,1.-q.x);
              if(edge<die.y*(id>=128.&&id<152.?.3:.4) && !eco)base=mix(base,vec3(.55,.5,.41)*(.7+.3*sin(q.x*90.)),.55);
              base=mix(base,reflectedStreet(R),(.07+.2*die.z+.36*fresnel)*smoothstep(-.16,.33,R.y));
            }
            if(lampK>.02){
              // Once glass and frame share a pixel, the whole opening shines.
              vec2 rim=min(q,1.-q)*hole.zw/256./max(blur,.001);
              dark=mix(dark,(q.y<blind?.35:.8)*min(1.,min(rim.x,rim.y)+.3),smoothstep(.012,.05,blur));
              float on=step(fract(die.y*7.3+die.x),litK);
              vec3 bulb=die.z<.66?vec3(1.,.62,.27):die.z<.92?vec3(1.,.83,.58):vec3(.42,.62,1.);
              barrioGlow=bulb*on*dark*lampK*(.5+.45*die.x)*(.65+.35*q.y);
            }
          }
        }else if((id>=52. && id<58. || id>=80. && id<96. || id>=125. && id<128. || id>=148. && id<152.) && p.y>.27 && p.y<.88 && lampK>.02){
          barrioGlow=vec3(1.,.78,.46)*step(die.x,shopK)*lampK*(.12+.8*base);
        }else if(id==63.)barrioGlow=vec3(1.,.95,.8)*base*lampK*1.6;
      }else `;

// ------------------------------------------------------------ neighbourhoods
// Weights of [pesca, chalet, bloque, ladrillo, reciente, adosado, obra] for low
// (up to two storeys) and taller buildings, by quarter. The first match wins.
// Tangier and Gibraltar have panels, colours and roofs of their own.
const BRITISH = ['georgian', 'regency', 'estate', 'tower', 'garrison'];
ID.garrison = ID.rubble; ID.palace = ID.civic;
const FAMILIES = ['pesca', 'chalet', 'bloque', 'ladrillo', 'reciente', 'adosado', 'obra', 'nave', 'civic', 'panel'];
const QUARTERS = [
  ['Getares', -1500, 2700, 700, 4400, [1, 11, 0, 0, 4, 5, 0], [0, 1, 1, 2, 9, 3, 0]],
  ['Costa sur', -900, 4400, 2600, 7600, [3, 12, 0, 0, 2, 2, 1], [0, 3, 1, 0, 6, 2, 0]],
  ['Pelayo', -7600, 4400, -900, 7600, [7, 4, 0, 0, 0, 2, 6], [1, 1, 3, 2, 1, 1, 4]],
  ['San García', -350, 1450, 1400, 2700, [1, 7, 0, 1, 3, 8, 0], [0, 1, 2, 4, 8, 3, 0]],
  ['El Saladillo', -900, 900, -350, 2150, [10, 0, 1, 1, 0, 3, 6], [1, 0, 9, 5, 2, 0, 2]],
  ['La Piñera', -1500, 850, -900, 2150, [3, 0, 3, 3, 0, 2, 6], [0, 0, 10, 7, 1, 0, 1]],
  ['La Juliana', -900, 2150, -350, 2700, [2, 3, 0, 1, 2, 9, 1], [0, 0, 3, 4, 6, 3, 0]],
  ['La Reconquista', -1140, -1015, -850, -640, [3, 0, 2, 3, 1, 0, 1], [0, 0, 5, 9, 2, 0, 0]],
  ['Bajadilla', -2100, -950, -900, 850, [7, 0, 1, 1, 0, 1, 10], [1, 0, 8, 5, 2, 0, 5]],
  ['El Cobre', -4600, 0, -1500, 2700, [8, 2, 0, 1, 1, 3, 7], [1, 0, 6, 5, 2, 1, 4]],
  ['Costa norte', -1600, -4400, 700, -2650, [5, 6, 0, 0, 2, 8, 2], [0, 0, 3, 3, 9, 3, 0]],
  ['Las Flores', -3200, -2650, -1450, -950, [2, 4, 0, 3, 2, 9, 2], [0, 0, 4, 9, 5, 2, 0]],
  ['Ensanche norte', -1450, -2650, -300, -950, [2, 2, 2, 3, 2, 4, 2], [0, 0, 6, 7, 7, 0, 0]],
  ['La Atunara', 8960, -5700, 10500, -4250, [13, 0, 0, 0, 0, 1, 5], [3, 0, 5, 2, 2, 1, 4]],
  ['La Línea', 6900, -6500, 10500, -2760, [8, 0, 1, 1, 1, 3, 4], [1, 0, 6, 5, 4, 0, 2]],
  ['Afueras', -1e5, -1e5, 1e5, 1e5, [5, 6, 0, 0, 1, 2, 5], [1, 1, 5, 4, 3, 1, 3]]
];
const draw = (weights, r) => {
  let t = r * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) if ((t -= weights[i]) < 0) return i;
  return 0
};
// La Reconquista reaches into this square, but its blocks are those of an estate.
const inCentre = (x, z) => x > -1000 && x < -250 && z > -950 && z < 700 && !(x < -850 && z < -640);

// Bay width, wall tints, trim colour, cornice depth and roof of each family.
const STYLE = {
  pesca: { bay: 3.1, walls: [0xffffff, 0xffffff, 0xfdf8e8, 0xf2f7f7, 0xfff3da], trim: 0xf6f3ea, cornice: .1, roof: 'mixed' },
  chalet: { bay: 3.7, walls: [0xfffaf0, 0xf6e2be, 0xffffff, 0xf0cdaa, 0xf3e8d2], trim: 0xf6ecd8, cornice: .3, roof: 'tile' },
  bloque: { bay: 3.4, walls: [0xe9d7b4, 0xd8c9b2, 0xc9d3cd, 0xe6bf9c, 0xe8e2d2, 0xb9c7cc], trim: 0xd9d2c3, cornice: .22, roof: 'flat' },
  ladrillo: { bay: 3.4, walls: [0xffffff, 0xf0dccb, 0xe0c0ab, 0xfff0d8], trim: 0xe6e0d2, cornice: .16, roof: 'flat' },
  reciente: { bay: 3.8, walls: [0xffffff, 0xeef0ee, 0xf3e6d2, 0xd9dfe0], trim: 0xf4f4f0, cornice: .05, roof: 'flat' },
  adosado: { bay: 3.4, walls: [0xffffff, 0xffe9bd, 0xf7cfa8, 0xf6dcc6, 0xe7ead4], trim: 0xfff7e6, cornice: .24, roof: 'tile' },
  obra: { bay: 3.3, walls: [0xffffff, 0xcfe0d2, 0xf3cf9c, 0xd5dfe6, 0xf0c3b0, 0xf4e6a8], trim: 0xd9d2c3, cornice: .12, roof: 'flat' },
  medina: { bay: 3.2, walls: [0xffffff, 0xfffdf4, 0xf7fbff, 0xffffff, 0xdcebf5, 0xfbeecb, 0xf4dcc8], trim: 0xf4f6f4, cornice: .06, roof: 'flat' },
  ville: { bay: 3.5, walls: [0xffffff, 0xfffaf0, 0xf7f2e4, 0xffffff, 0xf3e6cd, 0xe9eef0], trim: 0xfaf9f4, cornice: .18, roof: 'flat' },
  douar: { bay: 3.4, walls: [0xffffff, 0xf6efdf, 0xf0dcc0, 0xffffff, 0xf1cdb4, 0xdfe9ec, 0xf5e7b8], trim: 0xeeeade, cornice: .1, roof: 'flat' },
  deco: { bay: 3.9, walls: [0xffffff, 0xfff6e0, 0xfbeed2, 0xffffff, 0xf4f1e6], trim: 0xfffaee, cornice: .34, roof: 'flat' },
  georgian: { bay: 3.1, walls: [0xf6d9a8, 0xf3bfa6, 0xfff4dc, 0xf7e7a9, 0xe9c9b4, 0xffffff, 0xf4e2c4], trim: 0xffffff, cornice: .3, roof: 'mixed' },
  regency: { bay: 3.3, walls: [0xffe6bd, 0xf7c9ac, 0xd3e3ec, 0xffffff, 0xfbefc0, 0xe3ecd8, 0xf2d3c9], trim: 0xffffff, cornice: .36, roof: 'mixed' },
  estate: { bay: 3.6, walls: [0xffffff, 0xf6e4c4, 0xf2d6c0, 0xe4eaea, 0xf5edd6, 0xe9dcc8], trim: 0xf4f2ea, cornice: .12, roof: 'flat', panels: [0xb9cdd6, 0xe3b48f, 0xf4f2ea, 0xcfd9c0, 0xd9a08a] },
  tower: { bay: 4, walls: [0xffffff, 0xf7e6c6, 0xeaeff0, 0xf3d2bb, 0xf7f3ea, 0xf1dfae, 0xdfe9e2], trim: 0xffffff, cornice: .1, roof: 'flat' },
  garrison: { bay: 4.6, walls: [0xffffff, 0xf4ead4], trim: 0xcbbd9f, cornice: .2, roof: 'flat' },
  nave: { bay: 5.4, walls: [0xffffff, 0xc4d2d4, 0xe3d9bf, 0xb7c9bd], trim: 0x5b6b70, cornice: .06, roof: 'deck' },
  civic: { bay: 4.2, walls: [0xffffff, 0xfbe9c6, 0xe6eeea], trim: 0xf4f0e2, cornice: .3, roof: 'flat' },
  panel: { bay: 3.6, walls: [0xffffff, 0xf2e6d2, 0xdfe6e4], trim: 0xc9c4b7, cornice: .08, roof: 'flat' }
};

// ------------------------------------------------- reading of each footprint
let grid = null;
const plans = new Map();
const signOf = p => {
  let s = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    s += p[i] * p[j + 1] - p[j] * p[i + 1]
  }
  return s
};
function survey() {
  grid = new Map();
  for (const [h, p] of buildings) {
    let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      x = min(x, p[i]); X = max(X, p[i]);
      z = min(z, p[i + 1]); Z = max(Z, p[i + 1])
    }
    const item = { h, p, x, z, X, Z, top: null };
    for (let i = floor(x / 30); i <= floor(X / 30); i++) for (let j = floor(z / 30); j <= floor(Z / 30); j++) {
      const k = i * 10000 + j;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(item)
    }
  }
}
// Roof of another building over a point; -Infinity in the open.
function neighbourTop(x, z, own) {
  let best = -Infinity;
  for (const b of grid.get(floor(x / 30) * 10000 + floor(z / 30)) || []) {
    if (b.p === own || hub.cleared?.has(b.p) || x < b.x || x > b.X || z < b.z || z > b.Z || !insideRing(x, z, b.p)) continue;
    best = max(best, b.top ??= elevation(b.p[0], b.p[1]) + b.h)
  }
  return best
}

// Rectangle around a footprint, along its longest wall.
function frameOf(p) {
  let best = 0, a = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, d = hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
    if (d > best) { best = d; a = Math.atan2(p[j + 1] - p[i + 1], p[j] - p[i]) }
  }
  const c = cos(a), s = sin(a);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const u = p[i] * c + p[i + 1] * s, v = p[i + 1] * c - p[i] * s;
    u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v)
  }
  let len = u1 - u0, dep = v1 - v0;
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2, cx = u * c - v * s, cz = u * s + v * c;
  if (len < dep) { [len, dep] = [dep, len]; a += PI / 2 }
  return { cx, cz, a, len, dep, c: cos(a), s: sin(a) }
}

// Estates where the red roofs seen from the air are tiles in the street too;
// elsewhere a red roof may be a flat one paved with clay.
const TILED = [[-1600, 1450, 1400, 4500], [-2350, -4000, -250, -2650], [-2700, -1720, -2000, -900]];
const inEstate = box => TILED.some(q => box.cx > q[0] && box.cz > q[1] && box.cx < q[2] && box.cz < q[3]);
const warmth = p => { const k = roofTone(p); return k === undefined ? 0 : (k >> 16) - (k & 255) };

function planOf(h, p, style) {
  let plan = plans.get(p);
  if (plan) return plan;
  h = adjusted.get(p) ?? h;
  if (!grid) survey();
  const twice = signOf(p), n = Math.sign(twice), area = abs(twice) / 2, box = frameOf(p), level = elevation(p[0], p[1]);
  const floors = max(1, Math.round((h - .6) / 3.05)), edges = [];
  let attached = 0, streets = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1], d = hypot(X - x, Z - z);
    const e = { i, x, z, X, Z, d, kind: 'rear', from: -Infinity, gap: Infinity };
    edges.push(e);
    if (d < .05) { e.kind = 'none'; continue }
    const u = (X - x) / d, v = (Z - z) / d, nx = v * n, nz = -u * n, mx = (x + X) / 2, mz = (z + Z) / 2;
    Object.assign(e, { u, v, nx, nz, mx, mz });
    let covered = 0, lowest = Infinity;
    const steps = d > 12 ? 7 : 5;
    for (let k = 0; k < steps; k++) {
      const t = d * (k + .5) / steps, top = neighbourTop(x + u * t + nx * .55, z + v * t + nz * .55, p);
      lowest = min(lowest, top);
      if (top > -Infinity) covered++
    }
    if (covered >= steps * .5) {
      e.kind = 'party';
      e.from = lowest === -Infinity ? -Infinity : lowest - level;
      if (e.from >= h - .25) e.kind = 'hidden';
      attached++;
      continue
    }
    // A pedestrian street is a street front too.
    const walk = paradeAt(mx, mz);
    if (walk && ((walk.x - mx) * nx + (walk.z - mz) * nz) / (walk.d || 1) > .5 && neighbourTop(mx + nx * 2, mz + nz * 2, p) === -Infinity) { e.kind = 'front'; e.gap = max(.5, walk.d - walk.w); e.parade = walk.name; streets++; continue }
    const road = nearest(mx, mz);
    if (!road) continue;
    const dx = road.x - mx, dz = road.z - mz, facing = (dx * nx + dz * nz) / (road.dist || 1);
    e.gap = road.dist - road.s.w / 2;
    if (facing > .5 && e.gap < 17 && neighbourTop(mx + dx * .5, mz + dz * .5, p) === -Infinity) { e.kind = 'front'; streets++ }
  }
  if (!streets) {
    let best = null;
    for (const e of edges) if (e.kind === 'rear' && (!best || e.d > best.d)) best = e;
    if (best) best.kind = 'front'
  }
  let main = null;
  for (const e of edges) if (e.kind === 'front' && (!main || e.d > main.d)) main = e;
  const own = hash(p[0], p[1]), detached = attached === 0;
  let family;
  if (style === 3) family = 'nave';
  else if (inTanger(p[1])) {
    // The boulevard and the streets around the Place de France keep the
    // fronts of the international years.
    const boulevard = hypot(max(0, abs(p[0] - 1480) - 330), max(0, abs(p[1] - 16680) - 210)) < 60;
    // Sheds of the harbour.
    const docks = p[0] > 1700 && p[0] < 2240 && p[1] > 15380 && p[1] < 15800 && !(p[0] < 1830 && p[1] > 15560);
    family = docks ? 'nave' : style === 1 || p[0] > 960 && p[0] < 1700 && p[1] > 15560 && p[1] < 16240 ? 'medina' : boulevard && floors > 2 && own < .72 ? 'deco' :
      floors >= 5 ? (own < (floors > 8 ? .16 : .1) ? 'reciente' : 'ville') : floors === 4 ? (own < .5 ? 'ville' : 'douar') : own < .1 ? 'reciente' : 'douar'
  }
  else if (inGibraltar(box.cx, box.cz)) {
    // The walled town, the slopes south of it and Catalan Bay are old; the
    // estates and towers stand on the isthmus and on reclaimed land.
    const { cx, cz } = box, old = cx > 7690 && cz > -1650 && cz < 1000 && cx < 8300 || cx > 8780 && cz > -1260 && cz < -850 || cz > 1700 && floors < 4;
    const marina = cx > 7560 && cx < 7860 && cz < -1780 && cz > -2060 || cx < 7420 && cz > -1600 && cz < -1300 || cx > 7520 && cx < 7700 && cz > -900 && cz < -350;
    const garrison = [[7883, -1679], [7831, -1698], [7705, -1640], [7634, -1655], [7699, -1520], [7850, -1763], [7879, -1721], [7648, -1075], [7986, -578], [8006, -545], [7782, -417], [8013, -1465], [8107, -1543]].some(([x, z]) => hypot(cx - x, cz - z) < 9) || [[7708, -686], [7779, -1726]].some(([x, z]) => hypot(p[0] - x, p[1] - z) < 2) || level > 105 && area < 900;
    family = garrison ? 'garrison' : floors >= 10 || cz < -2590 && area > 2500 || marina && floors >= 3 ? 'tower' : area > 900 && detached && floors < 5 && cz < -2050 ? 'nave' : old && floors < 7 ? (own < .55 ? 'georgian' : 'regency') : floors > 2 ? 'estate' : own < .5 ? 'georgian' : 'regency'
  }
  // A long tiled row in an estate is houses, not a public building.
  else if (floors <= 3 && area > 850 && detached && !(inEstate(box) && (p.length > 40 || box.dep < 34 && box.len > box.dep * 1.7) && warmth(p) > 12)) family = 'civic';
  else if (floors >= 9 && own < .62) family = 'panel';
  else {
    const q = QUARTERS.find(q => box.cx >= q[1] && box.cz >= q[2] && box.cx < q[3] && box.cz < q[4]);
    // Houses of one block were mostly built together; the rest break the row.
    const block = hash(floor(box.cx / 52), floor(box.cz / 52), 5);
    family = FAMILIES[draw(q[floors > 2 ? 6 : 5], own < .66 ? block : hash(p[1], p[0], 9))];
    if (family === 'chalet' && !detached) family = 'adosado';
    if (family === 'chalet' && area < 45) family = 'pesca'
  }
  // The blind ends of a free-standing block.
  if (floors >= 4 && detached && !BRITISH.includes(family) && family !== 'reciente' && family !== 'civic')
    for (const e of edges) if (e.kind !== 'none' && e !== main && e.d > 6 && e.d < 15 && e.d < box.len * .62) e.kind = 'gable';
  plan = { n, area, box, floors, edges, main, own, detached, family, level, tint: 0xffffff };
  plans.set(p, plan);
  return plan
}

// ------------------------------------------------------------------- drawing
const inks = new Map();
const ink = k => {
  if (!inks.has(k)) inks.set(k, new T.Color(k));
  return inks.get(k)
};
// A panel of the neighbourhood sheet. a, b run along the foot; c, d above them.
function sheet(a, b, c, d, id, cols, rows, tint, light, flip = false, seed = 0) {
  const u = (FIRST + id) * 128 + floor(seed * 60) % 60, first = hub.frontTint.length;
  cols = min(cols, 66);
  hub.frontQuad(a, b, c, d, hub.solidFaces, flip ? u + cols : u, flip ? u : u + cols, rows, 0, light * .84, light);
  const k = ink(tint), t = hub.frontTint;
  for (let i = first; i < t.length; i += 3) { t[i] *= k.r; t[i + 1] *= k.g; t[i + 2] *= k.b }
}
// A footprint covered with one roofing panel every `size` metres.
function roofSheet(p, y, id, tint, size, box) {
  const pts = [], k = ink(tint);
  const F = hub.fronts, U = hub.frontUV, C = hub.frontTint, S = hub.solidFaces, first = F.length / 3;
  for (let i = 0; i < p.length; i += 2) {
    const dx = p[i] - box.cx, dz = p[i + 1] - box.cz;
    pts.push(new T.Vector2(p[i], p[i + 1]));
    F.push(p[i], y, p[i + 1]);
    U.push((FIRST + id) * 128 + 60 + max(-59, min(59, (dx * box.c + dz * box.s) / size)), 60 + (dz * box.c - dx * box.s) / size);
    C.push(k.r, k.g, k.b)
  }
  for (const f of T.ShapeUtils.triangulateShape(pts, [])) S.push(first + f[0], first + f[1], first + f[2])
}
// Measured colour of a roof as a tint for the sheet it is drawn with, or
// nothing where the building was not measured. The sheets darken what they
// tint, and the haze of the photograph washes the reds.
function measured(p, id) {
  const k = roofTone(p);
  if (k === undefined) return;
  const c = [k >> 16, k >> 8 & 255, k & 255], m = (c[0] + c[1] + c[2]) / 3, gain = GAIN[id], sat = reddish(k) ? 1.25 : 1;
  return c.reduce((s, v) => s * 256 + max(0, min(255, Math.round((m + (v - m) * sat) * gain))), 0)
}
const GAIN = { [ID.azotea]: 1.12, [ID.bitumen]: 1.12, [ID.deck]: 1.12 };
// The older blocks of the centre share the roofs of the quarters.
function centreRoof(p, h, box, tint, deck) {
  const k = roofTone(p), id = deck ? ID.deck : k === undefined || reddish(k) ? ID.azotea : ID.bitumen;
  roofSheet(p, h, id, measured(p, id) ?? tint, deck ? 6 : 4.2, box)
}
// The same for a ring drawn by a district, laid along its longest side.
function terrace(p, y, tint) {
  let best = 0, c = 1, s = 0, cx = 0, cz = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, u = p[j] - p[i], v = p[j + 1] - p[i + 1], d = hypot(u, v);
    cx += p[i] * 2 / p.length; cz += p[i + 1] * 2 / p.length;
    if (d > best) { best = d; c = u / d; s = v / d }
  }
  roofSheet(p, y, ID.azotea, measured(p, ID.azotea) ?? tint, 4.2, { cx, cz, c, s })
}
// Box standing on a wall, `out` metres deep. pt comes from the wall loop.
function lump(pt, t, y, w, h, out, k, light, back = 0) {
  const a = t - w / 2, b = t + w / 2;
  quad(pt(a, y, out), pt(b, y, out), pt(b, y + h, out), pt(a, y + h, out), k, light);
  quad(pt(a, y, back), pt(a, y, out), pt(a, y + h, out), pt(a, y + h, back), k, light * .8);
  quad(pt(b, y, back), pt(b, y, out), pt(b, y + h, out), pt(b, y + h, back), k, light * .72);
  quad(pt(a, y + h, back), pt(b, y + h, back), pt(b, y + h, out), pt(a, y + h, out), k, light * 1.1);
  if (y > 2) quad(pt(a, y, back), pt(b, y, back), pt(b, y, out), pt(a, y, out), k, light * .6)
}
// Upright box aligned with a frame; `at` is the centre of its foot.
function prism(at, w, h, d, k, box) {
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [
    at[0] + i * w / 2 * box.c - j * d / 2 * box.s, at[2] + i * w / 2 * box.s + j * d / 2 * box.c]);
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4];
    quad([a[0], at[1], a[1]], [b[0], at[1], b[1]], [b[0], at[1] + h, b[1]], [a[0], at[1] + h, a[1]], k, [.72, .86, 1, .64][i])
  }
  quad(...q.map(a => [a[0], at[1] + h, a[1]]), k, 1.1)
}

// Everything on a wall that is not a street front, from y0 to the roof.
function backWall(e, plan, pt, y0, h, detail, light) {
  const H = h - .15 - y0, own = hash(e.mx, e.mz, 3), wall = plan.tint;
  if (H < .3) return;
  const south = inTanger(e.mz);
  if (south) light = min(1.12, light * 1.14);
  const flip = plan.n > 0, cols = max(1, Math.round(e.d / 3.4)), rows = max(1, Math.round(H / 3.05));
  const at = (t0, t1, a, b, id, C, R, tint, r = 0) =>
    sheet(pt(t0, a, r), pt(t1, a, r), pt(t1, b, r), pt(t0, b, r), id, C, R, tint, light, flip, own);
  if (BRITISH.includes(plan.family)) {
    // No roller paint, murals or washing lines on this side of the runway.
    const id = plan.family === 'garrison' ? ID.rubble : plan.family === 'estate' ? ID.estate + 2 : plan.family === 'tower' ? ID.tower + 2 : e.kind === 'party' ? ID.yard + 1 : ID.yard;
    at(0, e.d, y0, h - .15, e.kind === 'party' && id !== ID.rubble ? ID.yard + 1 : id, cols, rows, id === ID.rubble ? 0xffffff : wall);
    return
  }
  if (plan.look?.side !== undefined && e.kind !== 'party' && e.d > 2.4) {
    // An estate block: smooth ends in one colour, and its own windows behind.
    const k = plan.look.side ?? wall;
    if (e.d > 16) { at(0, e.d, y0, h - .15, plan.look.win, cols, rows, wall); return }
    quad(pt(0, y0), pt(e.d, y0), pt(e.d, h - .15), pt(0, h - .15), k, light);
    if (e.d > 5) for (const t of e.d > 11 ? [e.d * .3, e.d * .7] : [e.d / 2]) at(t - 1.6, t + 1.6, y0, h - .15, ID.ventanuco, 1, rows, k, .02);
    return
  }
  if (e.kind === 'rear' && e.d > 2.4) {
    at(0, e.d, y0, h - .15, !south ? ID.rear : plan.family === 'deco' ? ID.ville + 2 : ID[plan.family] >= ID.medina ? ID[plan.family] + 2 : ID.rear, cols, rows, wall);
    if (!detail) return;
    const tag = own * 7919 % 1;
    if (!south && e.d > 6 && tag < .1) at(.7, min(e.d - .7, 5.6), y0 + .7, y0 + 2.6, ID.piece + floor(tag * 6130) % 6, 1, 1, 0xffffff, .02);
    if (low) return;
    const step = H / rows, w = e.d / cols;
    // A few washing lines and condensers stand clear of the wall.
    for (let j = plan.floors > 2 ? 1 : 0; j < rows; j++) for (let k = 0; k < cols; k++) {
      const q = hash(e.mx + k * 3, e.mz + j * 5, 7), t = (k + .5) * w, y = y0 + j * step;
      if (q < .1) {
        const W = min(2.2, w * .8), Y = y + step * .3;
        sheet(pt(t - W / 2, Y - .75, .55), pt(t + W / 2, Y - .75, .55), pt(t + W / 2, Y, .55), pt(t - W / 2, Y, .55), ID.cloth, 1, 1, 0xffffff, light);
        for (const s of [-1, 1]) quad(pt(t + s * W / 2, Y, 0), pt(t + s * W / 2, Y + .04, 0), pt(t + s * W / 2, Y + .04, .6), pt(t + s * W / 2, Y, .6), 0x4a4d4c)
      } else if (q > .92) lump(pt, t + w * .3, y + step * .3, .85, .6, .36, 0xd9d9d1, light)
    }
    return
  }
  // Party walls and blind gables.
  const free = !south && e.d > 7.5 && H > 8, luck = own * 7919 % 1, mural = free && e.d > 8 && H > 8.5 && luck < (e.kind === 'gable' ? .13 : .07);
  const low3 = e.from > -1e9 && H < 20;
  const id = south ? (own > .93 && plan.family === 'douar' ? ID.citara : ID.render) : own < .26 && low3 ? ID.ghost : own > .972 ? ID.foam : own > .83 ? ID.uralita : own > .74 ? ID.citara : ID.render;
  if (mural) {
    // Neighbouring squares of the town never share a design.
    const size = min(e.d - 1, H - 1.4, 14), t = (e.d - size) / 2, Y = y0 + min(1.2, H - size - .2), s = size / 2;
    const m = ((floor(e.mx / 110) * 3 + floor(e.mz / 110) * 5) % 8 + 8) % 8, first = m < 4 ? ID.mural + m * 2 : ID.mural2 + (m - 4) * 2;
    at(0, e.d, y0, h - .15, ID.render, cols, rows, wall);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x0 = t + (flip ? 1 - a : a) * s, yy = Y + (1 - b) * s;
      at(x0, x0 + s, yy, yy + s, first + a + b * 8, 1, 1, 0xffffff, .03)
    }
  } else if (id === ID.ghost) {
    // The trace covers the storeys of a normal house, with plain wall above.
    const top = min(h - .15, y0 + 6.1);
    at(0, e.d, y0, top, ID.ghost, max(1, Math.round(e.d / 5)), max(1, Math.round((top - y0) / 3.05)), 0xffffff);
    if (top < h - .4) at(0, e.d, top, h - .15, ID.render, cols, max(1, Math.round((h - top) / 3.05)), wall)
  } else at(0, e.d, y0, h - .15, id, cols, rows, id === ID.foam ? choose(own * 97 % 1, [0xffffff, 0xd8c9b8, 0xc9d0cc]) : id === ID.uralita ? choose(own * 97 % 1, [0xffffff, 0xdfe6e0, 0xe8dcc8]) : id === ID.citara ? 0xffffff : wall);
  if (detail && !mural && !south) {
    const w = min(5.4, e.d - 1.6);
    // A faded trade advertisement high on the wall.
    if (free && e.kind !== 'gable' && luck > .8) {
      const t = e.d * (.5 + (luck - .9) * 2.2), T = max(w / 2 + .5, min(e.d - w / 2 - .5, t)), Y = h - 1.1 - w * .66;
      at(T - w / 2, T + w / 2, Y, Y + w * .66, ID.advert + floor(luck * 991) % 4, 1, 1, 0xffffff, .02)
    }
    // A painted piece where the wall reaches the ground.
    if (e.from < -1e9 && e.d > 5 && luck > .12 && luck < .42) {
      const W = min(5.6, e.d - 1.2), t = .6 + (e.d - 1.2 - W) * (luck * 37 % 1), Y = y0 + .75;
      at(t, t + W, Y, Y + 2.05, ID.piece + floor(luck * 613) % 6, 1, 1, 0xffffff, .02)
    }
  }
  if (e.kind === 'gable' && !mural && e.d > 7) {
    const t = e.d / 2;
    at(t - 1.4, t + 1.4, y0 + 3.3, h - .3, ID.kitchen, 1, max(1, plan.floors - 1), wall, .02)
  }
  if (detail && !low && e.d > 4) lump(pt, own < .5 ? .5 : e.d - .5, y0, .13, H, .14, 0x9c9d96, light)
}

// The same finish for walls that another district draws in absolute heights.
// e: { ax, az, bx, bz, d, nx, nz }, the outward normal included.
function partySkin(e, y0, top, tint, floors, detail) {
  const u = (e.bx - e.ax) / e.d, v = (e.bz - e.az) / e.d, n = Math.sign(e.nx * v - e.nz * u) || 1;
  const pt = (t, y, r = 0) => [e.ax + u * t + e.nx * (r + .03), y, e.az + v * t + e.nz * (r + .03)];
  const wall = { d: e.d, mx: (e.ax + e.bx) / 2, mz: (e.az + e.bz) / 2, kind: 'party', from: 0 };
  backWall(wall, { n, tint, floors }, pt, y0, top, detail, .86 + .1 * v * n)
}

const roofTints = [0xc99a80, 0xb98a72, 0xcfa88c, 0xa87c6a, 0xc79c84];
// Two tiled slopes over a plan of any shape, with the ridge along its box: the
// outline is cut along the ridge and each half lies on its own plane. The walls
// go on up to the tiles, which gives the stepped gables of the terraced rows.
function slopedRoof(plan, p, y, wall, ratio) {
  const { cx, cz, c, s, dep } = plan.box, rise = min(2, dep * .17) * (ratio < .42 ? .25 : ratio < .65 ? .5 : 1), D = dep / 2, tint = choose(plan.own * 17 % 1, roofTints), k = ink(tint);
  const F = hub.fronts, U = hub.frontUV, C = hub.frontTint, S = hub.solidFaces;
  const V = []; for (let i = 0; i < p.length; i += 2) { const dx = p[i] - cx, dz = p[i + 1] - cz; V.push([dx * c + dz * s, dz * c - dx * s]) }
  const at = ([u, v], top = y + rise * (1 - abs(v) / D)) => [cx + u * c - v * s, top, cz + u * s + v * c];
  for (const side of [1, -1]) {
    const half = [];
    V.forEach((a, i) => {
      const b = V[(i + 1) % V.length], A = a[1] * side, B = b[1] * side;
      if (A >= 0) half.push(a);
      if (A * B < 0) { const t = A / (A - B); half.push([a[0] + (b[0] - a[0]) * t, 0]) }
    });
    if (half.length < 3) continue;
    half.forEach((a, i) => {
      const b = half[(i + 1) % half.length];
      if (abs(a[1]) + abs(b[1]) < .05 || abs(a[1]) > D - .1 && abs(b[1]) > D - .1) return;
      quad(at(a, y - .02), at(b, y - .02), at(b), at(a), wall, .92)
    });
    const first = F.length / 3;
    for (const a of half) {
      F.push(...at(a)); C.push(k.r, k.g, k.b);
      U.push((FIRST + ID.tile) * 128 + 60 + max(-59, min(59, a[0] / 2.6)), 60 + (D - abs(a[1])) / 3)
    }
    for (const f of T.ShapeUtils.triangulateShape(half.map(a => new T.Vector2(a[0], a[1])), [])) S.push(first + f[0], first + f[1], first + f[2])
  }
}
function pitchedRoof(plan, y, wall) {
  const { cx, cz, len, dep, c, s } = plan.box, out = plan.detached ? .45 : .04, own = plan.own;
  const rise = min(2, dep * .2), hip = plan.detached && own * 10 % 1 < .55 ? min(len * .3, dep * .45) : 0;
  const L = len / 2 + out, D = dep / 2 + out, e = y - out * .3, A = L - hip, R = y + rise;
  const W = (u, v, yy) => [cx + u * c - v * s, yy, cz + u * s + v * c];
  const tint = choose(own * 17 % 1, roofTints);
  sheet(W(-L, -D, e), W(L, -D, e), W(A, 0, R), W(-A, 0, R), ID.tile, len / 2.6, dep / 4, tint, 1.12);
  sheet(W(L, D, e), W(-L, D, e), W(-A, 0, R), W(A, 0, R), ID.tile, len / 2.6, dep / 4, tint, 1.02);
  for (const q of [-1, 1]) {
    if (hip) sheet(W(q * L, -D, e), W(q * L, D, e), W(q * A, .01, R), W(q * A, -.01, R), ID.tile, dep / 2.6, dep / 4, tint, 1.06);
    else tri(W(q * len / 2, -dep / 2, y - .1), W(q * len / 2, dep / 2, y - .1), W(q * len / 2, 0, R - .06), wall, .95)
  }
  return W
}

// Aimed at the geostationary satellites, some forty degrees above the horizon.
function dish([x, y, z], R) {
  const f = [.52, .62, .58], e = [.74, 0, -.67], g = [-.42, .78, -.46], Y = y + .75, rim = [];
  quad([x - .03, y, z], [x + .03, y, z], [x + .03, Y, z], [x - .03, Y, z], 0x6b6f6e);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; rim.push([0, 1, 2].map(k => [x, Y, z][k] + R * (cos(a) * e[k] + sin(a) * g[k]) + .1 * f[k])) }
  for (let i = 0; i < 8; i++) { const a = rim[i], b = rim[(i + 1) % 8]; tri([x, Y, z], a, b, 0xe6e4dc, 1.05); tri([x - .02, Y - .02, z - .02], b, a, 0xb9b8b0, .8) }
  const n = [x + f[0] * R, Y + f[1] * R, z + f[2] * R];
  tri(rim[6], [rim[6][0] + .05, rim[6][1], rim[6][2]], n, 0x55595a)
}
// Sheet and tint of a flat roof.
function flatTone(p, { own, family, floors }, st) {
  const deck = st.roof === 'deck', tone = own * 7 % 1;
  // Roof terraces of Tangier are limewashed or left in grey screed.
  const south = inTanger(p[1]), tone0 = roofTone(p),
    id = deck ? ID.deck : (tone0 === undefined ? own * 23 % 1 < (south ? .22 : floors > 3 ? .3 : .68) : reddish(tone0)) ? ID.azotea : ID.bitumen;
  return [id, measured(p, id) ?? choose(tone, south && !deck ? (family === 'medina' ? [0xffffff, 0xf2efe6, 0xffffff, 0xe3ded2, 0xdfe6e8] : [0xf4f1e8, 0xd9d6cc, 0xe9e4d6, 0xc9c6bd]) : deck ? [0xe8eae5, 0xc2cdca, 0xdcd3bd] :
    id === ID.azotea ? [0xcba58e, 0xd6b89e, 0xf4efe4, 0xbd9883] : [0xcfcdc5, 0xa9aba7, 0xe6e4dc, 0xb7c4bd])]
}
function flatRoof(p, plan, h, detail, st) {
  const { box, own, family, floors, area } = plan;
  const W = (u, v, y) => [box.cx + u * box.c - v * box.s, y, box.cz + u * box.s + v * box.c];
  const deck = st.roof === 'deck', south = inTanger(p[1]), [id, tint] = flatTone(p, plan, st);
  roofSheet(p, h, id, tint, deck ? 6 : 4.2, box);
  if (deck) {
    if (detail && area > 300) for (let u = -box.len / 2 + 6; u < box.len / 2 - 4; u += 9) {
      const q = W(u, 0, h);
      if (insideRing(q[0], q[2], p)) prism(q, 1.3, .7, 1.3, 0xaeb4b0, box)
    }
    return
  }
  if (!detail) return;
  // Stair heads, tanks, washing lines and aerials wherever the plan has room.
  const n = max(1, min(4, floor(box.len / 17)));
  const clear = (a, b, m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => {
    const q = W(a + i * m, b + j * m, 0);
    return insideRing(q[0], q[2], p)
  });
  for (let k = 0; k < n; k++) {
    const u = box.len * ((k + .5) / n - .5), r = hash(p[0], p[1], 20 + k);
    const head = floors > 1 && area > 55 && clear(u, 0, 1.7);
    if (head) {
      const q = W(u, 0, h);
      prism(q, 2.7, 2.35, 2.9, plan.tint, box);
      prism([q[0], h + 2.35, q[2]], 3, .14, 3.2, st.trim, box);
      if (!low) {
        const f = (x, y) => W(u + x, -1.47, h + y);
        quad(f(-.4, .05), f(.4, .05), f(.4, 2), f(-.4, 2), choose(r, [0x2f6272, 0x7b8482, 0x6b4630]))
      }
    }
    if (clear(u + 3.2, .6, .8)) {
      const q = W(u + 3.2, .6, h), drum = r < .4 ? 0x2f6f96 : r < .75 ? 0xe7e6df : 0xa3a39c;
      if (low) prism(q, 1.1, 1.3, 1.1, drum, box);
      else {
        prism(q, 1.3, .3, 1.3, 0x8b8880, box);
        for (let i = 0; i < 8; i++) {
          const a = i * PI / 4, b = a + PI / 4, A = [q[0] + .58 * cos(a), q[2] + .58 * sin(a)], B = [q[0] + .58 * cos(b), q[2] + .58 * sin(b)];
          quad([A[0], h + .3, A[1]], [B[0], h + .3, B[1]], [B[0], h + 1.55, B[1]], [A[0], h + 1.55, A[1]], drum, .8 + .2 * cos(a - 1));
          tri([A[0], h + 1.55, A[1]], [B[0], h + 1.55, B[1]], [q[0], h + 1.7, q[2]], drum, 1.1)
        }
      }
    }
    if (low) continue;
    if (family !== 'reciente' && !BRITISH.includes(family) && clear(u - 3.4, 0, 1.5)) {
      for (const v of [-1.5, 1.5]) prism(W(u - 3.4, v, h), .07, 1.9, .07, 0x6b6f6e, box);
      if (r > .35) sheet(W(u - 3.4, -1.4, h + .9), W(u - 3.4, 1.4, h + .9), W(u - 3.4, 1.4, h + 1.8), W(u - 3.4, -1.4, h + 1.8), ID.cloth, 1, 1, 0xffffff, 1);
      quad(W(u - 3.4, -1.5, h + 1.8), W(u - 3.4, 1.5, h + 1.8), W(u - 3.4, 1.5, h + 1.83), W(u - 3.4, -1.5, h + 1.83), 0x4a4d4c)
    }
    // Satellite dishes, all turned to the south-east.
    if (south && detail) for (let j = 0; j < (floors > 2 ? 3 : 1 + (r > .5)); j++) {
      const a = u - 1.6 + j * 2.1, b = (j % 2 ? -1 : 1) * box.dep * .3;
      if (clear(a, b, .7)) dish(W(a, b, h), .42 + .16 * (r * (j + 3) % 1))
    }
    if (clear(u + 1, -1, .3)) {
      const q = W(u + 1, -1, h + (head ? 2.4 : 0));
      prism(q, .06, 2.7, .06, 0x74797a, box);
      for (const y of [1.8, 2.2, 2.6]) prism([q[0], q[1] + y, q[2]], 1.1 - (y - 1.8) * .6, .04, .04, 0x8d9293, box)
    }
  }
}

// Balcony between a and b of a wall: slab, front and ends.
function balcony(pt, a, b, y, out, family, light, st) {
  const top = y + .16, k = st.trim;
  quad(pt(a, y, out), pt(b, y, out), pt(b, top, out), pt(a, top, out), k, light);
  quad(pt(a, y), pt(b, y), pt(b, y, out), pt(a, y, out), k, light * .62);
  quad(pt(a, top), pt(b, top), pt(b, top, out), pt(a, top, out), 0xc9b9a4, light);
  if (family === 'ladrillo' || family === 'panel' || st.rail !== undefined) {
    const w = st.rail ?? (family === 'panel' ? 0xc9744a : 0xa9583c), H = top + .9;
    quad(pt(a, top, out), pt(b, top, out), pt(b, H, out), pt(a, H, out), w, light);
    for (const t of [a, b]) quad(pt(t, y), pt(t, y, out), pt(t, H, out), pt(t, H), w, light * .8);
    return
  }
  if (family === 'estate') {
    // Solid fronts, one colour to each block.
    const w = st.panels[floor(st.own * 97) % st.panels.length], H = top + .95;
    quad(pt(a, top, out), pt(b, top, out), pt(b, H, out), pt(a, H, out), w, light);
    for (const t of [a, b]) quad(pt(t, y), pt(t, y, out), pt(t, H, out), pt(t, H), w, light * .8);
    return
  }
  if (family === 'deco') {
    // Solid parapet with a tube rail, like the deck of a liner.
    for (const [q, H, o] of [[top, .62, out], [top + .74, .06, out], [top + .9, .06, out]]) {
      quad(pt(a, q, o), pt(b, q, o), pt(b, q + H, o), pt(a, q + H, o), H > .1 ? k : 0x8f9d98, light);
      for (const t of [a, b]) quad(pt(t, q), pt(t, q, o), pt(t, q + H, o), pt(t, q + H), H > .1 ? k : 0x8f9d98, light * .8)
    }
    return
  }
  if (family === 'reciente' || family === 'tower') {
    quad(pt(a, top, out), pt(b, top, out), pt(b, top + .9, out), pt(a, top + .9, out), 0x9dbcbf, light);
    quad(pt(a, top + .9, out + .02), pt(b, top + .9, out + .02), pt(b, top + .96, out + .02), pt(a, top + .96, out + .02), 0xe3e6e3, light)
  } else hub.front(pt(a, top, out), pt(b, top, out), pt(b, top + .93, out), pt(a, top + .93, out), 64, max(1, Math.round((b - a) / 1.9)), 1, light);
  if (!low) for (const t of [a, b]) hub.front(pt(t, top), pt(t, top, out), pt(t, top + .93, out), pt(t, top + .93), 64, 1, 1, light)
}

const corner = [52, 53, 54, 55, 56, 57, ID.souk + 6, ID.souk + 7, ID.pub + 6, ID.pub + 7]; // the shops of this shore
const awnings = [0x174a58, 0x4f7a3a, 0xc98aa0, 0xe0a93a, 0xa9672f, 0x8c3b2b];
// Merlons and embrasures on the works of the garrison.
function parapet(plan, h) {
  for (const e of plan.edges) {
    if (e.kind === 'none' || e.kind === 'hidden' || e.d < .5) continue;
    const pt = (t, y, r = 0) => [e.x + e.u * t - e.nx * r, y, e.z + e.v * t - e.nz * r], n = max(1, Math.round(e.d / 5));
    for (let i = 0; i < n; i++) {
      const a = e.d * i / n, b = e.d * (i + (n > 1 ? .78 : 1)) / n;
      quad(pt(a, h), pt(b, h), pt(b, h + 1), pt(a, h + 1), 0xcbbd9f, .95);
      quad(pt(a, h, 1.1), pt(b, h, 1.1), pt(b, h + 1, 1.1), pt(a, h + 1, 1.1), 0xcbbd9f, .7);
      quad(pt(a, h + 1), pt(b, h + 1), pt(b, h + 1, 1.1), pt(a, h + 1, 1.1), 0xd6c9ae, 1.08);
      for (const t of [a, b]) quad(pt(t, h), pt(t, h, 1.1), pt(t, h + 1, 1.1), pt(t, h + 1), 0xb5a585, .8)
    }
  }
}
// The blocks of the old towns are single footprints that hold many houses.
// Their street walls are cut into plots, each with its own door and colour.
function plots(plan, e) {
  if (e.kind === 'party' || e.kind === 'hidden' || e.kind === 'none' || e.d < 16) return [e];
  const list = [];
  for (let t = 0, k = 0; t < e.d - .1; k++) {
    const luck = hash(e.x + k * 7, e.z, 31), left = e.d - t;
    let d = 8.5 + luck * 7;
    if (left < d + 7) d = left;
    const own = hash(e.z + k * 5, e.x, 37), x = e.x + e.u * t, z = e.z + e.v * t;
    list.push({ ...e, x, z, X: x + e.u * d, Z: z + e.v * d, d, mx: x + e.u * d / 2, mz: z + e.v * d / 2, i: e.i + k * 3, plot: true, own });
    t += d
  }
  return list
}
const toldos = [0x1f6b5e, 0xa83a2a, 0xe4d9bd, 0x2f6d8c, 0xc98b2f];
// A row of rattan chairs that look at the street, behind small round tables.
function cafeTerrace(pt, street, a, b, out) {
  const y = street((a + b) / 2) + .02;
  for (let t = a + .7; t < b - .5; t += 1.5) {
    const top = pt(t, y + .72, out - .5), r = .32;
    for (let i = 0; i < 6; i++) { const p = i * PI / 3, q = p + PI / 3; tri(top, [top[0] + r * cos(p), top[1], top[2] + r * sin(p)], [top[0] + r * cos(q), top[1], top[2] + r * sin(q)], 0xd9d5c8, 1.05) }
    quad(pt(t - .04, y, out - .5), pt(t + .04, y, out - .5), pt(t + .04, y + .72, out - .5), pt(t - .04, y + .72, out - .5), 0x2a2f31);
    for (const q of [-.42, .42]) {
      lump(pt, t + q, y + .4, .44, .07, out - .95, 0xb98d52, 1, out - 1.38);
      lump(pt, t + q, y + .47, .44, .5, out - 1.36, 0xa3773f, .95, out - 1.41);
      for (const s of [-.19, .19]) quad(pt(t + q + s - .02, y, out - .97), pt(t + q + s + .02, y, out - .97), pt(t + q + s + .02, y + .4, out - .97), pt(t + q + s - .02, y + .4, out - .97), 0x6b4a2c)
    }
  }
}
function balconyLife(pt, t, w, y, step, q, light) {
  const W = min(2.3, w * .72);
  if (q < .2) sheet(pt(t - W / 2, y + .35, 1.12), pt(t + W / 2, y + .35, 1.12), pt(t + W / 2, y + 1.12, 1.12), pt(t - W / 2, y + 1.12, 1.12), ID.cloth, 1, 1, 0xffffff, light);
  else if (q < .42) {
    const k = toldos[floor(q * 100) % 5], Y = y + step * .92;
    quad(pt(t - W / 2, Y, .03), pt(t + W / 2, Y, .03), pt(t + W / 2, Y - .55, 1.1), pt(t - W / 2, Y - .55, 1.1), k, light * 1.05)
  } else if (q > .9) dish(pt(t + W * .4, y + .75, 1), .36)
}
// Tiled pitches on simple plans, roof terraces on the rest.
function roofKind(p, plan, st) {
  const { floors, family, own } = plan, nave = family === 'nave';
  const box = plan.box, ratio = plan.area / (box.len * box.dep || 1);
  const real = roofTone(p), tiled = floors < 5 && (real === undefined || reddish(real) || plan.look?.roof === 'tile') && (st.roof === 'tile' || st.roof === 'mixed' && own * 19 % 1 < (real === undefined ? .5 : .75)) &&
    box.dep > 3.5 && box.dep < 17 && ratio > (plan.detached ? .78 : .94);
  if (tiled) return 'pitched';
  // Rows and plans with angles have their tiles too.
  const estate = inEstate(box);
  const clay = plan.look?.roof === 'tile' || real !== undefined && (reddish(real) && st.roof === 'tile' || estate && floors < 4 && (real >> 16) - (real & 255) > (plan.area > 300 ? 12 : 15)) || real === undefined && estate && floors < 4 && st.roof === 'tile';
  return clay && floors < 5 && !nave && family !== 'civic' && box.dep > 3.5 && (estate ? box.dep < 34 || p.length > 40 : box.dep < 24 && ratio > .42) ? 'sloped' : 'flat'
}
function house(h, p, detail, style) {
  h = adjusted.get(p) ?? h;
  // plan.look: walls, trim and panels that a district gives to one house.
  const plan = planOf(h, p, style), look = plan.look, st = look ? { ...STYLE[plan.family], ...look } : STYLE[plan.family], { n, floors, family, own, main, level } = plan;
  st.own = own;
  const tint = plan.tint = choose(own * 31 % 1, st.walls), flip = n > 0, terraced = family === 'georgian' || family === 'regency';
  const south = inTanger(p[1]);
  const nave = family === 'nave', civic = family === 'civic', panel = family === 'panel';
  // A house that stands alone has its own windows all round.
  const british = BRITISH.includes(family), garrison = family === 'garrison';
  const windowed = plan.detached && !nave && (floors <= 3 || family === 'reciente' || panel || british);
  for (const e of terraced && detail ? plan.edges.flatMap(e => plots(plan, e)) : plan.edges) {
    if (e.kind === 'none') continue;
    const { x, z, d, u, v } = e, light = .8 + .24 * (v - u * .65) * n, own = e.own ?? plan.own;
    const wall = e.plot ? choose(own * 31 % 1, st.walls) : tint, base = e.plot && own * 7 % 1 < .5 ? ID.regency : ID[family], first = e === main || e.plot;
    const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
    const street = t => elevation(x + u * t, z + v * t) - level;
    const foot = min(street(0), street(d)) - .6;
    const flat = (a, b, y0, y1, id, C, R, tint = wall) => sheet(pt(a, y0), pt(b, y0), pt(b, y1), pt(a, y1), id, C, R, tint, light, flip, own);
    if (e.kind === 'hidden') { quad(pt(0, foot), pt(d, foot), pt(d, h - .15), pt(0, h - .15), 0xcfc6b4, light); continue }
    if (d < 2.1) {
      flat(0, d, foot, h, family === 'ladrillo' ? ID.concrete : garrison ? ID.rubble : british ? ID.yard + 1 : ID.render, d / 3.4, h / 3.05);
      continue
    }
    if (e.kind === 'party' || e.kind === 'gable' || e.kind === 'rear' && !windowed && !nave) {
      const y0 = e.from > -1e9 ? max(foot, e.from - .4) : foot;
      if (y0 > foot) quad(pt(0, foot), pt(d, foot), pt(d, y0), pt(0, y0), 0xcfc6b4, light);
      backWall(e, plan, pt, y0, h, detail, light)
    } else {
      const cols = max(1, Math.round(d / st.bay)), w = d / cols;
      // On a sloping street every plot steps with the pavement.
      const lift = e.plot ? (street(0) + street(d)) / 2 : 0;
      const ground = e.plot ? min(h - .18, max(-6, lift) + 3.4) : nave ? (h > 6.4 ? 5.2 : h - .2) : min(h - .18, family === 'reciente' || civic || family === 'tower' ? 3.6 : 3.25);
      const doorBay = floor(cols * (cols > 3 ? .5 : own < .5 ? 0 : .99));
      const trade = e.kind === 'front' && !nave && !civic && family !== 'chalet' && family !== 'adosado' && (own * 13 % 1 < (look?.trade ?? (british ? (family === 'estate' ? .1 : .3) : floors > 2 ? .5 : .07)) || e.parade && own * 13 % 1 < .9) && !garrison;
      const pieces = detail ? cols : 1;
      for (let k = 0; k < pieces; k++) {
        const a = d * k / pieces, b = d * (k + 1) / pieces, C = cols / pieces, sa = street(a), sb = street(b);
        const sill = min(ground - 1.6, .11 + (sa + sb) / 2), r = hash(p[0] + k, p[1] + e.i, 2);
        let id = base + 1;
        if (garrison) id = e.kind === 'front' && plan.area > 2500 && e.d > 60 ? ID.barrack : ID.rubble;
        else if (nave) id = first && detail && (k === doorBay || cols > 5 && k % 4 === 1) ? base : [37, 37, 38, 39][floor(own * 4)];
        else if (civic) id = e === main && k === doorBay && detail ? base : base + 1;
        else if (panel) id = e.kind === 'front' && k % 5 === 2 && detail ? ID.bloque : ID.panel + 2;
        else if (first && detail && (floors > 2 && !e.plot ? k % 6 === min(cols - 1, 2) : k === doorBay)) id = base;
        else if (trade && r < (e.parade ? .86 : .6) && detail) {
          const n = floor(own * 600) + e.i + k;
          id = south ? [80, 125, 81, 126, 83, 125, 84, 127, 85, 82][n % 10] : inGibraltar(p[0], p[1]) ? (n % 10 < 6 ? ID.pub + n % 10 : ID.high + n % 10 - 6) : corner[n % corner.length]
        }
        else if (family === 'chalet') id = e.kind === 'front' && cols > 3 && k === 0 && detail ? base + 3 : base + 1;
        else if (family === 'obra' || family === 'douar' || family === 'adosado') id = e === main && cols > 1 && detail && r < .6 ? base + 1 : look?.low ?? base + 2;
        else if (look?.low) id = look.low;
        const isShop = id >= ID.shop && id < ID.cloth || id >= ID.souk && id < ID.pub + 8 || id >= ID.souk2 && id < ID.souk2 + 3 || id >= ID.high && id < ID.high + 4;
        quad(pt(a, min(sa, sill) - .6), pt(b, min(sb, sill) - .6), pt(b, sill), pt(a, sill),
          family === 'reciente' ? 0x5b5f60 : family === 'chalet' ? 0xa08a6c : 0x8d857a, light);
        flat(a, b, sill, ground, id, C, 1, isShop || id === 32 || id === 33 || id === ID.douar + 1 ? 0xffffff : wall);
        if (!detail || nave || low) continue;
        if (isShop && !(british && r > .22)) {
          const Y = ground - .72, k2 = south ? toldos[id % 5] : awnings[(id - (id < ID.souk ? ID.shop : id < ID.pub ? ID.souk : id < ID.high ? ID.pub : ID.high)) % 6];
          quad(pt(a + .1, Y, .02), pt(b - .1, Y, .02), pt(b - .1, Y - .4, 1.05), pt(a + .1, Y - .4, 1.05), k2, 1.05);
          quad(pt(a + .1, Y - .4, 1.05), pt(b - .1, Y - .4, 1.05), pt(b - .1, Y - .58, 1.05), pt(a + .1, Y - .58, 1.05), k2, .9);
          if (south && (id === ID.souk || id === ID.souk2) && e.gap > 2.6) cafeTerrace(pt, street, a, b, min(3.4, e.gap - .7))
        } else if (id === base && ['bloque', 'ville', 'deco', 'regency', 'estate', 'tower', 'ladrillo', 'reciente'].includes(family))
          lump(pt, (a + b) / 2, ground - .5, min(2.8, w * .9), .14, 1.1, st.trim, light);
        else if (id === base && family === 'chalet') {
          // Tiled porch on two posts.
          for (const s of [-1, 1]) lump(pt, (a + b) / 2 + s * w * .44, min(sa, sb) - .3, .24, ground - min(sa, sb) + .05, 1.7, 0xf3ead8, light, 1.46);
          sheet(pt(a - .1, ground - .3, 1.95), pt(b + .1, ground - .3, 1.95), pt(b + .1, ground + .35, .02), pt(a - .1, ground + .35, .02), ID.tile, w / 2.6, .6, 0xc99a80, 1.05)
        }
      }
      if (nave ? h > 6.4 : floors > 1) {
        const top = h - .15, rows = nave ? max(1, Math.round((top - ground) / 5)) : e.plot ? max(1, Math.round((top - ground) / 3.05)) : floors - 1, step = (top - ground) / rows;
        const win = garrison ? (e.kind === 'front' && plan.area > 2500 && e.d > 60 ? ID.georgian + 1 : ID.rubble) : nave ? 37 : civic ? base + 1 : panel ? base : look?.win ?? base + 2, alt = panel ? base + 1 : look?.alt ?? base + 3, groups = [];
        if (nave || civic || garrison || cols < 2 || family === 'obra' || family === 'douar' && (floors < 3 || own * 41 % 1 < .06) || e.kind === 'rear' && floors < 4)
          groups.push([0, cols, (family === 'obra' || family === 'douar') && own * 41 % 1 < (south ? .015 : .22) ? 35 : win]);
        else {
          // Window and terrace columns alternate with a rhythm of each building.
          const rhythm = 2 + floor(own * 53 % 3), shift = floor(own * 11 % 2);
          for (let k = 0; k < cols; k++) {
            const id = (k + shift) % rhythm === rhythm - 1 ? alt : win, last = groups[groups.length - 1];
            if (last && last[2] === id) last[1] = k + 1;
            else groups.push([k, k + 1, id])
          }
        }
        for (const [k0, k1, id] of groups) {
          flat(k0 * w, k1 * w, ground, top, id, k1 - k0, rows);
          if (!detail || id !== alt || look?.plain || nave || civic || garrison || family === 'pesca' || family === 'medina' || family === 'obra') continue;
          for (let j = 0; j < rows; j++)
            balcony(pt, k0 * w + .12, k1 * w - .12, ground + j * step + .02, family === 'reciente' || family === 'tower' ? 1.35 : family === 'douar' ? .8 : family === 'adosado' || family === 'georgian' || family === 'regency' ? .75 : 1.05, family, light, st);
          // Washing, awnings and dishes on the balconies of Tangier.
          if (south && !low) for (let k = k0; k < k1; k++) for (let j = 0; j < rows; j++) balconyLife(pt, (k + .5) * w, w, ground + j * step, step, hash(e.mx + k, e.mz + j, 9), light)
        }
        // Owner-built upper floors oversail the ground floor.
        if (detail && !low && family === 'obra' && e.kind === 'front') lump(pt, d / 2, ground - .06, d, .2, .5, st.trim, light)
      }
    }
    // Cornices differ in depth and colour; flat roofs continue as a parapet.
    const y = h - .2, r = .02 + st.cornice;
    quad(pt(0, y, r), pt(d, y, r), pt(d, h + .06, r), pt(0, h + .06, r), st.trim, light);
    if (detail && !low && st.cornice > .08) {
      quad(pt(0, y), pt(d, y), pt(d, y, r), pt(0, y, r), st.trim, light * .6);
      quad(pt(0, h + .06), pt(d, h + .06), pt(d, h + .06, r), pt(0, h + .06, r), st.trim, light)
    }
  }
  roofing(h, p, detail, plan, st, tint)
}
function roofing(h, p, detail, plan, st, tint) {
  const { family, own } = plan, nave = family === 'nave';
  const box = plan.box, ratio = plan.area / (box.len * box.dep || 1), roof = roofKind(p, plan, st);
  plan.tiled = roof !== 'flat';
  if (roof === 'pitched') {
    polygon(p, h - .02, 0xb9694c);
    const W = pitchedRoof(plan, h, tint), rise = min(2, box.dep * .2);
    if (detail && !low) {
      const f = W(box.len * .22, box.dep * .18, h + .2);
      prism(f, .6, rise + .7, .6, st.trim, box);
      prism([f[0], f[1] + rise + .7, f[2]], .75, .12, .75, 0x9a5138, box)
    }
    return
  }
  if (roof === 'sloped') { slopedRoof(plan, p, h, tint, ratio); return }
  flatRoof(p, plan, h, detail, st);
  if (nave) return;
  if (family === 'garrison') { parapet(plan, h); return }
  const railing = own * 29 % 1 < (family === 'reciente' ? .55 : .14);
  for (const e of plan.edges) {
    if (e.kind === 'none' || e.kind === 'hidden' || e.d < .3) continue;
    const pt = (t, y) => [e.x + e.u * t, y, e.z + e.v * t], top = h + (railing ? .35 : .85);
    quad(pt(0, h), pt(e.d, h), pt(e.d, top), pt(0, top), family === 'ladrillo' ? 0xb0634a : tint, .92);
    if (detail && railing && e.d > 1) hub.front(pt(0, top), pt(e.d, top), pt(e.d, top + .7), pt(0, top + .7), 64, max(1, Math.round(e.d / 1.9)), 1, 1)
  }
}

// The roof alone, for districts that raise the walls themselves.
function roofOnly(h, p, detail, style, wall, look) {
  const plan = planOf(h, p, style);
  plan.look = { ...plan.look, roof: look.roof };
  roofing(h, p, detail, plan, { ...STYLE[plan.family], ...look }, wall)
}

// --------------------------------------------------------------- from afar
// Colours of the wall and the roof of a house as they are seen from so far
// that panorama.js draws it as a plain volume. Read from the same plan and the
// same sheet as the house itself, windows apart: that volume has its own.
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
let means = null;
function sheetMeans() {
  const n = 8, c = document.createElement('canvas');
  c.width = 8 * n; c.height = ROWS * n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheetCanvas, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  means = Array.from({ length: ROWS * 8 }, (_, id) => {
    const list = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = ((floor(id / 8) * n + y) * c.width + id % 8 * n + x) * 4;
      list.push([lin(d[i] / 255), lin(d[i + 1] / 255), lin(d[i + 2] / 255)])
    }
    const mean = l => [0, 1, 2].map(k => l.reduce((a, q) => a + q[k], 0) / l.length);
    // The lighter half of a panel is its wall; the rest, glass and shadow.
    const all = mean(list), light = list.sort((a, b) => b[1] - a[1]).slice(n, n * n / 2);
    return { all, wall: mean(light) }
  })
}
const STUCCO = [0xf6efe0, 0xe2c482, 0xeee2cc, 0xb9674a, 0xf4f0e9, 0xb9674a, 0xe7d2ac, 0xddd8cf]; // facades.js
let turns = null; // house of the centre -> its turn within the cell, which gives its colour
function centreColor(p) {
  if (!turns) {
    turns = new Map();
    const count = new Map();
    for (const [, q] of buildings) { const k = key(q[0], q[1]), i = count.get(k) || 0; count.set(k, i + 1); if (inCentre(q[0], q[1])) turns.set(q, i) }
  }
  const seed = key(p[0], p[1]) * 179 + (turns.get(p) || 0) * 2171;
  return STUCCO[floor((Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296 * 8)]
}
function farTones(h, p, style) {
  if (!means) sheetMeans();
  const known = plans.has(p), plan = planOf(h, p, style), look = plan.look, st = look ? { ...STYLE[plan.family], ...look } : STYLE[plan.family], { family, own } = plan;
  const mix = (tint, mean, gain) => {
    const k = ink(tint), out = [k.r * mean[0], k.g * mean[1], k.b * mean[2]];
    return out.reduce((s, v) => s * 256 + min(255, Math.round((v * gain) ** (1 / 2.2) * 255)), 0)
  };
  let wall, roof;
  if (inCentre(p[0], p[1]) && !look) wall = mix(centreColor(p), [.8, .8, .8], .8);
  else {
    const base = ID[family], id = family === 'garrison' ? ID.rubble : family === 'nave' ? 37 : family === 'civic' ? base + 1 : family === 'panel' ? base : look?.win ?? base + 2;
    wall = mix(choose(own * 31 % 1, st.walls), means[id].wall, .8)
  }
  if (roofKind(p, plan, st) !== 'flat') roof = mix(choose(own * 17 % 1, roofTints), means[ID.tile].all, 1.05);
  else { const [id, tint] = flatTone(p, plan, st); roof = mix(tint, means[id].all, 1) }
  if (!known) plans.delete(p);
  return [wall, roof]
}
hub.farTones = farTones;

// ------------------------------------------------------------------- gardens
// Geometry in absolute heights, streamed with the cell of its middle point.
function site(x, z, fn) {
  const k = key(x, z);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(fn)
}
const HOME = [-162, 2500]; // The playable house keeps its own garden.
function gardens() {
  for (const [h, p, style] of buildings) {
    if (style || p[1] < 1400 || p[0] < -1500 || h > 10 || hypot(p[0] - HOME[0], p[1] - HOME[1]) < 60) continue;
    const plan = planOf(h, p, style);
    if (plan.family !== 'chalet') continue;
    for (const e of plan.edges) if (e.kind === 'front' && e.d >= 5) garden(plan, e)
  }
}
function garden(plan, e) {
  const out = min(e.gap - 2.1, 5.2), { own, box } = plan;
  if (out < 1.9) return;
  const at = (t, r = out) => [e.x + e.u * t + e.nx * r, e.z + e.v * t + e.nz * r];
  const open = ([x, z]) => {
    const road = nearest(x, z);
    return !(road && road.dist < road.s.w / 2 + 1.7) && !insideBuilding(x, z, elevation(x, z) + .5)
  };
  const steps = floor(e.d / 2) + 1, gateT = e.d * (own < .5 ? .25 : .75);
  for (let k = 0; k <= steps; k++) if (!open(at(e.d * k / steps)) || !open(at(e.d * k / steps, out * .5))) return;
  const kind = floor(own * 47) % 3, tone = kind === 1 ? 0xb0634a : choose(own * 31 % 1, STYLE.chalet.walls), H = kind === 2 ? .55 : 1.05;
  // Whoever knows the real walls draws them instead (districts/tapias.js).
  (hub.yards ||= []).push({ a: at(0), b: at(e.d), c: at(0, .1), d: at(e.d, .1), s: gateT - .8, S: gateT + .8, L: e.d, nx: -e.nx, nz: -e.nz, own, tone });
  for (const [a, b] of [[at(0, .1), at(0)], [at(0), at(gateT - .8)], [at(gateT + .8), at(e.d)], [at(e.d), at(e.d, .1)]]) {
    const L = hypot(b[0] - a[0], b[1] - a[1]);
    if (L < .6) continue;
    const nx = -(b[1] - a[1]) / L * .1, nz = (b[0] - a[0]) / L * .1;
    localObstacle([a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, b[0] - nx, b[1] - nz, a[0] - nx, a[1] - nz], 'wall');
    site((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, detail => {
      if (hub.yardsDrawn) return;
      const y = elevation(...a), Y = elevation(...b);
      const A = (s, up) => [a[0] + nx * s, y + up, a[1] + nz * s], B = (s, up) => [b[0] + nx * s, Y + up, b[1] + nz * s];
      for (const s of [-1, 1]) quad(A(s, -.4), B(s, -.4), B(s, H), A(s, H), tone, s > 0 ? .95 : .82);
      quad(A(-1.4, H), B(-1.4, H), B(1.4, H), A(1.4, H), 0xe9ddc6);
      if (kind === 2) hub.front(A(0, H), B(0, H), B(0, H + .75), A(0, H + .75), 64, max(1, Math.round(L / 1.8)), 1, 1);
      else if (kind === 0 && detail) {
        // A clipped hedge behind the wall, on the garden side.
        const g = (a[0] - plan.box.cx) * nx + (a[1] - plan.box.cz) * nz > 0 ? -1 : 1;
        sheet(A(g * 2, 0), B(g * 2, 0), B(g * 2, H + .55), A(g * 2, H + .55), ID.hedge, L / 1.7, 1, 0xffffff, .95);
        sheet(A(g * 7, 0), B(g * 7, 0), B(g * 7, H + .55), A(g * 7, H + .55), ID.hedge, L / 1.7, 1, 0xffffff, .8);
        sheet(A(g * 2, H + .55), B(g * 2, H + .55), B(g * 7, H + .55), A(g * 7, H + .55), ID.hedge, L / 1.7, .3, 0xffffff, 1.1)
      }
    })
  }
  const gate = at(gateT);
  site(...gate, detail => {
    if (!detail || hub.yardsDrawn) return;
    const y = elevation(...gate), g = (t, up) => { const q = at(gateT + t); return [q[0], y + up, q[1]] };
    for (const t of [-.8, .8]) prism(g(t, -.3), .3, 1.75, .3, tone, box);
    quad(g(-.66, .1), g(.66, .1), g(.66, 1.25), g(-.66, 1.25), choose(own * 5 % 1, [0x2f6272, 0x5f3d29, 0x4e7059]))
  });
  if (out < 3) return;
  const [tx, tz] = at(e.d * (own < .5 ? .75 : .25), out * .55);
  site(tx, tz, detail => {
    const first = hub.fronts.length, start = pos.length, y = elevation(tx, tz);
    if (own * 61 % 1 < .3) palm(tx, tz, 5.5);
    else if (detail) shrub(tx, .05, tz, .85, 1.3, detail);
    for (let i = first + 1; i < hub.fronts.length; i += 3) hub.fronts[i] += y;
    for (let i = start + 1; i < pos.length; i += 3) pos[i] += y
  })
}

// ------------------------------------------------------------------- stadium
// The football ground at El Mirador, on the mapped pitch. Its form is an
// invention: two seated stands under steel roofs and open terraces behind the
// goals. "La Marea" is a made-up name.
const FIELD = { x: -2257.1, z: -3674.2, a: .11 };
function stadium(detail) {
  const c = cos(FIELD.a), s = sin(FIELD.a), g = elevation(FIELD.x, FIELD.z), box = { c, s };
  const W = (u, v, y) => [FIELD.x + u * c - v * s, g + y, FIELD.z + u * s + v * c];
  const petrol = 0x2f7f92, mustard = 0xe0a93a, white = 0xf2f0e8, steel = 0xaeb8b8, wall = 0xcbc6ba, L = 54;
  const post = (u, v, y, w, h, d, k) => prism(W(u, v, y), w, h, d, k, box);
  // Upright panel from (u0, v0) to (u1, v1); lettering reads from outside when
  // the run goes left to right for the viewer.
  const up = (u0, v0, u1, v1, y0, y1, id, C, R, tint = 0xffffff, light = 1) =>
    sheet(W(u0, v0, y0), W(u1, v1, y0), W(u1, v1, y1), W(u0, v0, y1), id, C, R, tint, light);
  for (const q of [-1, 1]) {
    const rows = low ? 7 : 15, run = 14.4 / rows, rise = 6.6 / rows, U = r => q * (43 + r), sectors = detail ? 6 : 1;
    for (let k = 0; k < sectors; k++) {
      const gap = detail ? .7 : 0, v0 = -L + 2 * L * k / sectors + gap, v1 = -L + 2 * L * (k + 1) / sectors - gap;
      for (let i = 0; i < rows; i++) {
        const y = 1.2 + i * rise, a = U(i * run), b = U((i + 1) * run);
        const tint = (k + (i > rows * .6 ? 1 : 0)) % 3 === 1 ? mustard : (k + i) % 7 === 3 ? white : petrol;
        quad(W(a, v0, y), W(a, v1, y), W(b, v1, y), W(b, v0, y), 0xb9b4a8);
        sheet(W(b - q * .3, v0, y), W(b - q * .3, v1, y), W(b - q * .02, v1, y + rise + .32), W(b - q * .02, v0, y + rise + .32), ID.seats, min(60, (v1 - v0) / 2.6), 1, tint, 1)
      }
    }
    // Stairs between the sectors.
    if (detail) for (let k = 0; k <= 6; k++) {
      const v = -L + 2 * L * k / 6, n = low ? 7 : 30, w = .7;
      for (let i = 0; i < n; i++) {
        const a = U(14.4 * i / n), b = U(14.4 * (i + 1) / n), y = 1.2 + 6.6 * i / n, Y = y + 6.6 / n;
        quad(W(a, v - w, y), W(a, v + w, y), W(a, v + w, Y), W(a, v - w, Y), 0x8d887d, .8);
        quad(W(a, v - w, Y), W(a, v + w, Y), W(b, v + w, Y), W(b, v - w, Y), 0xd2ccbe, 1.05)
      }
    }
    // Boards along the pitch, facing it.
    up(q * 43, -q * L, q * 43, q * L, 0, 1.25, ID.boards, 14, 1);
    if (detail) for (const v of [-27, 0, 27]) {
      // Concrete passages with a dark mouth open between the seats.
      post(q * 49.6, v, 1.2, 4.6, 4.4, 3, wall);
      quad(W(q * 47.28, v - 1.1, 2.9), W(q * 47.28, v + 1.1, 2.9), W(q * 47.28, v + 1.1, 5.2), W(q * 47.28, v - 1.1, 5.2), 0x23282a)
    }
    // Outer front, gates and the solid ends of the rake.
    const back = q * 58.2, e = q * (L + 1);
    up(back, e, back, -e, -.5, 10.6, ID.stand, 22, 2, 0xffffff, q < 0 ? .95 : 1.05);
    for (const v of [-36, -12, 12, 36]) up(back + q * .12, v + q * 3, back + q * .12, v - q * 3, -.2, 4.6, ID.gate, 1, 1);
    up(back + q * .2, q * 14, back + q * .2, -q * 14, 6.4, 10.3, ID.name, 1, 1, 0xffffff, 1.05);
    for (const v of [-L - 1, L + 1]) {
      quad(W(q * 43, v, -.5), W(back, v, -.5), W(back, v, 8.4), W(q * 43, v, 1.3), wall, .9);
      quad(W(back - q * 3, v, 7), W(back, v, 7), W(back, v, 10.6), W(back - q * 3, v, 10.6), wall, .9)
    }
    // Cantilevered roof on raking steel frames.
    const o = q * 59.4, i0 = q * 42.5, M = L + 2, bays = detail ? 12 : 6;
    sheet(W(o, -M, 11.4), W(o, M, 11.4), W(i0, M, 13.6), W(i0, -M, 13.6), ID.deck, 26, 3, 0xdfe5e2, 1.08);
    quad(W(i0, -M, 12.9), W(i0, M, 12.9), W(i0, M, 13.72), W(i0, -M, 13.72), petrol, 1.1);
    quad(W(o, -M, 10.9), W(o, M, 10.9), W(o, M, 11.5), W(o, -M, 11.5), petrol, .9);
    for (let i = 0; i <= bays; i++) {
      const v = -L + 2 * L * i / bays;
      const beam = (a, b, t) => quad(W(q * a[0], v, a[1]), W(q * b[0], v, b[1]), W(q * b[0], v, b[1] + t), W(q * a[0], v, a[1] + t), steel, .85);
      post(q * 58.5, v, .01, .5, 12, .4, steel);
      beam([58.5, 10.9], [43.4, 12.9], .5);
      if (detail) {
        beam([58.5, 8.4], [51, 11.7], .3); beam([58.5, 14.6], [47, 13.2], .16);
        post(q * 58.5, v, 11.6, .3, 3.1, .3, steel)
      }
    }
  }
  // Open terraces behind the goals.
  for (const q of [-1, 1]) {
    const n = low ? 4 : 8, v = q * 70.1;
    for (let i = 0; i < n; i++) {
      const a = q * (61.5 + 8.6 * i / n), b = q * (61.5 + 8.6 * (i + 1) / n), y = .7 + 3.4 * i / n, y0 = i ? y - 3.4 / n : -.5;
      quad(W(-38, a, y0), W(38, a, y0), W(38, a, y), W(-38, a, y), i ? 0x9a958a : petrol, .9);
      quad(W(-38, a, y), W(38, a, y), W(38, b, y), W(-38, b, y), i % 2 ? 0xc6c0b2 : 0xd5cfc1, 1.02)
    }
    up(-q * 38, v, q * 38, v, -.5, 5.2, ID.stand, 15, 1);
    for (const u of [-38, 38]) quad(W(u, q * 61.5, -.5), W(u, v, -.5), W(u, v, 5), W(u, q * 61.5, .7), wall, .9);
    for (const u of [-26, 26]) up(u - q * 3, v + q * .1, u + q * 3, v + q * .1, -.2, 4, ID.gate, 1, 1);
    if (detail) for (const t of [2, 5]) {
      const r = q * (61.5 + 8.6 * t / 8), y = .9 + 3.4 * t / 8;
      hub.front(W(-30, r, y), W(30, r, y), W(30, r, y + 1), W(-30, r, y + 1), 64, 24, 1, 1)
    }
    // Closed corners join the terraces and the stands.
    for (const w of [-1, 1]) up(w * 38, v, w * 58.2, q * 55, -.5, 5.2, ID.concrete, 7, 2, 0xe9e3d6);
    if (q > 0) {
      for (const u of [-6, 6]) post(u, v - .6, 3, .4, 5, .4, steel);
      post(0, v - .6, 7, 15, 4.4, .7, 0x23282a);
      up(6.8, v - 1, -6.8, v - 1, 7.5, 10.9, ID.name, 1, 1, 0xffffff, 1.1)
    }
    const G = q * 54.1;
    for (const u of [-3.66, 3.66]) post(u, G, .02, .13, 2.44, .13, 0xffffff);
    post(0, G, 2.44, 7.45, .13, .13, 0xffffff);
    if (detail && !low) hub.front(W(-3.66, G + q * 1.7, .05), W(3.66, G + q * 1.7, .05), W(3.66, G + q * .7, 2.44), W(-3.66, G + q * .7, 2.44), 64, 6, 1, 1.2)
  }
  // Floodlight masts in the four corners, turned towards the pitch.
  for (const q of [-1, 1]) for (const w of [-1, 1]) {
    const u = q * 52, v = w * 64, H = 31;
    for (const [i, j] of [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]]) {
      quad(W(u + i - .1, v + j, -.5), W(u + i + .1, v + j, -.5), W(u + i * .35 + .1, v + j * .35, H), W(u + i * .35 - .1, v + j * .35, H), steel, .85);
      quad(W(u + i, v + j - .1, -.5), W(u + i, v + j + .1, -.5), W(u + i * .35, v + j * .35 + .1, H), W(u + i * .35, v + j * .35 - .1, H), steel, .7)
    }
    if (detail) for (let y = 0; y < H - 2; y += 3.4) {
      const e = .9 * (1 - y / H * .65), f = .9 * (1 - (y + 3.4) / H * .65);
      for (const t of [-1, 1]) {
        quad(W(u - e, v + t * e, y), W(u - e, v + t * e, y + .13), W(u + f, v + t * f, y + 3.53), W(u + f, v + t * f, y + 3.4), 0x8f9b9b);
        quad(W(u + t * e, v - e, y), W(u + t * e, v - e, y + .13), W(u + t * f, v + f, y + 3.53), W(u + t * f, v + f, y + 3.4), 0x8f9b9b)
      }
    }
    const k = hypot(u, v), a = -v / k * 3.6, b = u / k * 3.6, iu = -u / k, iv = -v / k;
    sheet(W(u + a + iu * .9, v + b + iv * .9, H - 1), W(u - a + iu * .9, v - b + iv * .9, H - 1), W(u - a, v - b, H + 3.4), W(u + a, v + b, H + 3.4), ID.lamps, 2, 1, 0xffffff, 1.15);
    quad(W(u + a + iu * .7, v + b + iv * .7, H - 1.1), W(u - a + iu * .7, v - b + iv * .7, H - 1.1), W(u - a - iu * .2, v - b - iv * .2, H + 3.5), W(u + a - iu * .2, v + b - iv * .2, H + 3.5), 0x50585b)
  }
  for (const v of [-10, 10]) {
    post(41, v, .01, .15, 2.1, 7, 0x9dbcbf); post(40.4, v, 2.1, 1.7, .12, 7.2, petrol);
    if (detail) post(40.7, v, .02, .5, .5, 6.4, mustard)
  }
  if (!detail) return;
  // Pitch markings lie on the relief.
  const line = (u0, v0, u1, v1) => {
    const D = hypot(u1 - u0, v1 - v0), n = max(1, Math.round(D / 6)), du = -(v1 - v0) / D * .07, dv = (u1 - u0) / D * .07;
    const at = (t, k) => { const q = W(u0 + (u1 - u0) * t + du * k, v0 + (v1 - v0) * t + dv * k, 0); q[1] = elevation(q[0], q[2]) + .05; return q };
    for (let i = 0; i < n; i++) quad(at(i / n, -1), at((i + 1) / n, -1), at((i + 1) / n, 1), at(i / n, 1), 0xf4f4ee, 1.1)
  };
  for (const [a, b, A, B] of [[-34, -54, 34, -54], [34, -54, 34, 54], [34, 54, -34, 54], [-34, 54, -34, -54], [-34, 0, 34, 0]]) line(a, b, A, B);
  for (const q of [-1, 1]) for (const [w, d] of [[20.15, 16.5], [9.16, 5.5]]) {
    line(-w, q * 54, -w, q * (54 - d)); line(-w, q * (54 - d), w, q * (54 - d)); line(w, q * (54 - d), w, q * 54)
  }
  for (let i = 0; i < 24; i++) line(9.15 * cos(i * PI / 12), 9.15 * sin(i * PI / 12), 9.15 * cos((i + 1) * PI / 12), 9.15 * sin((i + 1) * PI / 12))
}
function openStadium() {
  // world.js still places the older massing of fourteen plain boxes here. It is
  // recognised by its size and taken back; without that block nothing changes.
  const list = cells.get(key(-2262, -3674)) || [];
  for (let i = 0; i < list.length; i++) {
    const old = list[i];
    list[i] = detail => {
      const start = pos.length, at = colors.length, faces = meshIndices.length;
      old(detail);
      if (pos.length - start === 840 && abs(pos[start] + 2320) < 30 && abs(pos[start + 2] + 3674) < 90) {
        pos.length = start; colors.length = at; meshIndices.length = faces
      }
    }
  }
  site(FIELD.x, FIELD.z, stadium);
  // Perimeter fence with openings in front of the gates.
  const c = cos(FIELD.a), s = sin(FIELD.a), at = (u, v) => [FIELD.x + u * c - v * s, FIELD.z + u * s + v * c];
  const ring = [[-66, -78], [66, -78], [66, 78], [-66, 78]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = ring[i], [A, B] = ring[(i + 1) % 4], n = Math.round(hypot(A - a, B - b) / 6);
    for (let k = 0; k < n; k++) {
      if (k % 6 === 3) continue;
      const p = at(a + (A - a) * k / n, b + (B - b) * k / n), q = at(a + (A - a) * (k + 1) / n, b + (B - b) * (k + 1) / n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const road = nearest(...m);
      if (road && road.dist < road.s.w / 2 + 3.4) continue;
      const nx = (q[1] - p[1]) / 60, nz = (p[0] - q[0]) / 60;
      localObstacle([p[0] - nx, p[1] - nz, q[0] - nx, q[1] - nz, q[0] + nx, q[1] + nz, p[0] + nx, p[1] + nz], 'wall');
      site(...m, () => {
        const y = elevation(...p), Y = elevation(...q);
        const P = (w, up) => [p[0] + nx * w, y + up, p[1] + nz * w], Q = (w, up) => [q[0] + nx * w, Y + up, q[1] + nz * w];
        for (const w of [-1, 1]) quad(P(w, -.4), Q(w, -.4), Q(w, .7), P(w, .7), 0xdcd5c5, w > 0 ? .95 : .85);
        quad(P(-1, .7), Q(-1, .7), Q(1, .7), P(1, .7), 0x2f7f92);
        hub.front(P(0, .7), Q(0, .7), Q(0, 2.3), P(0, 2.3), 64, 3, 1, 1)
      })
    }
  }
}
gardens();
openStadium();

// ------------------------------------------------------------- invented signs
// waterfront.js letters its boards while loading. Its trade names are painted
// over once, found by board size, with the names and lettering of this game.
const BOARDS = {
  '18.86,2.81': ['LAS SALINAS', '#174a58', '900', 'Verdana, sans-serif'],
  '14.4,2.93': ['LONJA GRANDE', '#a94c36', '900', 'Verdana, sans-serif'],
  '15.76,3.1': ['ALMAZARÁN', '#174a58', '700', 'Georgia, serif'],
  '7,1.61': ['ALMAZARÁN', '#f0c25a', '700', 'Georgia, serif', '#174a58'],
  '4.83,1.04': ['ALMAZARÁN', '#f0c25a', '700', 'Georgia, serif', '#174a58'],
  '14,2.3': ['ALMAZARÁN', '#174a58', '700', 'Georgia, serif'],
  '13.26,0.78': ['CENTRO MÉDICO  ·  TRESMAREAS', '#1f5a68', '700', 'Verdana, sans-serif']
};
let renamed = false;
function nameSigns() {
  if (renamed || !hub.waterfrontSigns) return;
  renamed = true;
  for (const { label } of hub.waterfrontSigns) {
    const q = label.geometry.parameters, map = label.material.map, canvas = map?.image;
    const board = BOARDS[+q?.width?.toFixed(2) + ',' + +q?.height?.toFixed(2)];
    if (!board || !canvas?.getContext) continue;
    const [text, color, weight, face, back] = board, c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    c.shadowColor = 'transparent';
    c.clearRect(0, 0, w, h);
    if (back) { c.fillStyle = back; c.fillRect(0, 0, w, h) }
    c.fillStyle = color;
    c.font = `${weight} ${h * .66}px ${face}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h * .5, w * .94);
    // The store signs itself with a dashed waterline.
    if (face[0] === 'G') for (let i = 0; i < 5; i++) c.fillRect(w * (.3 + i * .08), h * .9, w * .05, h * .035);
    map.needsUpdate = true
  }
}

const barrios = { FIRST, FAMILIES, STYLE, planOf, plans, house };
export { ID, roofOnly, sheet, centreRoof, terrace, barrioAtlas, barrioGLSL, panes, planOf, house, inCentre, backWall, partySkin, nameSigns, barrios };
