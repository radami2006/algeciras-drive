import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, col, cylinder, disc, polygon, quad, tri } from '../scene/world.js';
import { fanPalm, grove, palm, shrub } from '../scene/vegetation.js';
import { terrace as roofDeck } from '../scene/barrios.js';
import { front } from '../scene/facades.js';
import { cross, localFrame } from '../scene/landmarks.js';
import { seat } from '../scene/waterfront.js';
import { urbanData } from '../data/urban.js';
import { roadWidth } from '../scene/markings.js';
import { lightMaterial } from '../scene/daylight.js';
import { nearby, rowOf } from './muestras.js';
register({ get centro() { return centro } });

// Centro histórico: Plaza Alta, Calle Ancha (Regino Martínez), Alfonso XI,
// Calle Sevilla, Plaza de San Isidro and the streets between them.
// Limits: west of the Avenida Virgen del Carmen west kerb, south of Blas
// Infante and z = -280, north of z = 40 (Mercado Torroja and Plaza de la Palma
// belong to caridad.js), east of x = -1150.
// Footprints: Catastro INSPIRE (city.js) and OpenStreetMap: Plaza Alta way
// 269921096, fountain 268417897, La Palma 268417896, Capilla de Europa
// 270006376, Ayuntamiento 269500686, Plaza de la Merced 268572227, Plaza de la
// Constitución Española 550960692, San Isidro 238986960, Plaza de San Isidro
// 268417902 with its round garden 1428078043, Centro de Interpretación Paco
// de Lucía 1333799066 / 269859022. Shops stand at OSM nodes, with invented names.
// Descriptions: es.wikipedia "Plaza Alta (Algeciras)", "Iglesia de Nuestra
// Señora de la Palma", "Capilla de Nuestra Señora de Europa", "Casa
// consistorial de Algeciras"; EFE (20-12-2024) on the Paco de Lucía centre.
// All geometry and the texture sheet are drawn locally. No photograph,
// trace or texture from any source is included.
const centro = (() => {
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const hash = (x, z, k = 0) => {
    const s = sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
    return s - floor(s)
  };
  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const G = (x, z) => elevation(x, z);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ringOf = p => {
    const r = [];
    for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]);
    return r
  };
  function area(r) {
    let s = 0;
    for (let i = 0; i < r.length; i++) {
      const [a, b] = r[i], [c, d] = r[(i + 1) % r.length];
      s += a * d - c * b
    }
    return s / 2
  }
  // Each edge of a ring with its outward normal, as in building().
  function edges(r) {
    const n = Math.sign(area(r)), out = [];
    for (let i = 0; i < r.length; i++) {
      const [x, z] = r[i], [X, Z] = r[(i + 1) % r.length], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d;
      out.push({
        i, x, z, X, Z, d, u, v, nx: v * n, nz: -u * n,
        light: .8 + .24 * (v - u * .65) * n,
        pt: (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r]
      })
    }
    return out
  }
  function segDist(px, pz, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1;
    const t = max(0, min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
    return hypot(px - a[0] - dx * t, pz - a[1] - dz * t)
  }
  function lineDist(x, z, line) {
    let d = Infinity;
    for (let i = 1; i < line.length; i++) d = min(d, segDist(x, z, line[i - 1], line[i]));
    return d
  }
  // Keep scenery off the carriageways and their kerbs.
  function clear(p, margin) {
    let [x, z] = p;
    for (let k = 0; k < 3; k++) {
      const n = nearest(x, z);
      if (!n) break;
      const need = roadWidth(n.s) / 2 + margin;
      if (n.dist >= need) break;
      const ux = (x - n.x) / (n.dist || 1), uz = (z - n.z) / (n.dist || 1);
      x = n.x + ux * need;
      z = n.z + uz * need
    }
    return [x, z]
  }
  const onRoad = (x, z, pad = 0) => {
    const n = nearest(x, z);
    return n && n.dist < roadWidth(n.s) / 2 + pad
  };

  // ------------------------------------------------------------- zone --
  const avenue = routes.find(r => r.name === 'Avenida Virgen del Carmen' &&
    r.parts.some(s => abs(s.x + 523.5) < .2 && abs(s.z + 219.2) < .2));
  function avenueX(z) {
    for (const s of avenue?.parts || []) {
      if ((s.z - z) * (s.Z - z) <= 0 && s.z !== s.Z) return s.x + (s.X - s.x) * (z - s.z) / (s.Z - s.z)
    }
    return z < -100 ? -522 : -447
  }
  // North edge follows the south kerb of Blas Infante, then z = -280.
  const NORTH = [[-1150, -238], [-1100, -229], [-990, -282], [-480, -282]];
  function northZ(x) {
    for (let i = 1; i < NORTH.length; i++) {
      const [a, b] = NORTH[i - 1], [c, d] = NORTH[i];
      if (x >= a && x <= c) return b + (d - b) * (x - a) / (c - a)
    }
    return -280
  }
  const inZone = (x, z) => x > -1150 && z < 40 && z > northZ(x) && x < avenueX(z) - 5.5;

  // ------------------------------------------- local texture sheet --
  // One 2048 x 3584 px sheet: 48 cells of 256 px, 64 fascias of 512 x 64 px,
  // 16 more cells and 32 fascias for the shops that no map names. One extra
  // draw call per streamed cell.
  const SHEET = 2048, SHEET_H = 3584;
  const CELL = {
    winOpen: 0, winHalf: 1, winShut: 2, oldOpen: 3, oldShut: 4, doorAlu: 5, doorOld: 6, doorShut: 7,
    cierre: 8, portal: 9, portalAlu: 10, shop: 11, cafe: 12, shutter: 13, bank: 14, pharmacy: 15,
    reja: 16, garage: 17, triana: 18, cenefa: 19, bench: 20, border: 21, ashlar: 22, brick: 23,
    tile: 24, clock: 25, churchDoor: 26, belfry: 27, awnGreen: 28, awnRed: 29, awnBeige: 30, shop2: 31,
    escudo: 32, niche: 33, shop3: 34, oculus: 35, louvre: 36, glassBlock: 37, slate: 38, shop4: 39,
    stucco: 40, grime: 41, concrete: 42, zocalo: 43, water: 44, bell: 45, marble: 46, frog: 47,
    ayStone: 48, ayBrick: 49, ayWindow: 50, ayUpper: 51, ayArch: 52, ayDoor: 53, chapelStone: 54, crismon: 55,
    chapelDoor: 56, pacoGlass: 57, pacoWall: 58, hedge: 59, fountainTile: 60, casa: 61, statue: 62, paving: 63
  };
  const fasciaTop = i => (i < 64 ? 1536 : 2048) + floor(i / 4) * 64;
  const cellTop = id => id < 48 ? floor(id / 8) * 256 : 2560 + floor((id - 48) / 8) * 256;
  const sheet = document.createElement('canvas');
  sheet.width = SHEET;
  sheet.height = SHEET_H;
  const S = sheet.getContext('2d');
  const shopSigns = [];
  {
    const rnd = generator(1755), pk = a => a[floor(rnd() * a.length)];
    const fill = (x, y, w, h, c) => {
      S.fillStyle = c;
      S.fillRect(x, y, w, h)
    };
    const fade = (x, y, w, h, a, b, side = false) => {
      const g = S.createLinearGradient(x, y, x + (side ? w : 0), y + (side ? 0 : h));
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      fill(x, y, w, h, g)
    };
    const glass = (x, y, w, h, curtain = true) => {
      fade(x, y, w, h, '#16202a', '#4d6470');
      fade(x, y, w * .5, h, '#9fb4bf2a', '#ffffff00', true);
      if (curtain) {
        for (let k = 0; k < 2; k++) {
          const cw = w * (.14 + .2 * rnd()), cx = k ? x + w - cw : x;
          fill(cx, y + 2, cw, h - 2, '#d9d2c2b0');
          for (let j = 0; j < cw; j += 5) fill(cx + j, y + 2, 2, h - 2, '#a89f8e40')
        }
      }
      fade(x, y, w, 18, '#05070ab0', '#05070a00')
    };
    // Roller blind (persiana enrollable) lowered to fraction f.
    const blind = (x, y, w, h, f, color = '#d8d2c4') => {
      const H = h * f;
      fill(x, y, w, H, color);
      for (let j = 0; j < H; j += 5) fill(x, y + j, w, 1.6, '#00000022');
      if (f < 1) fill(x, y + H, w, 3, '#2a2a2a');
      // cajón de persiana
      fill(x - 4, y - 16, w + 8, 16, '#e9e5da');
      fill(x - 4, y - 2, w + 8, 2, '#9a958a')
    };
    const surround = (x, y, w, h, color = '#f3efe6', shade = '#00000030') => {
      fill(x - 16, y - 14, w + 32, h + 26, color);
      fill(x - 16, y + h + 6, w + 32, 6, shade);
      fill(x - 4, y - 4, w + 8, h + 8, '#5d564c')
    };
    const alu = (x, y, w, h, f) => {
      surround(x, y, w, h);
      glass(x, y, w, h);
      fill(x + w / 2 - 3, y, 6, h, '#d8dad6');
      fill(x, y, w, 5, '#d8dad6');
      fill(x, y + h - 5, w, 5, '#cfd1cc');
      fill(x, y, 5, h, '#d8dad6');
      fill(x + w - 5, y, 5, h, '#d8dad6');
      if (f) blind(x, y, w, h, f)
    };
    const wood = (x, y, w, h, closed, color = '#3f6b4e') => {
      surround(x, y, w, h, '#f6f1e4');
      glass(x, y, w, h, false);
      fill(x + w / 2 - 3, y, 6, h, '#e9e2d0');
      for (let j = y + h / 3; j < y + h; j += h / 3) fill(x, j, w, 4, '#e9e2d0');
      const leaf = (lx, lw) => {
        fill(lx, y, lw, h, color);
        for (let j = y + 6; j < y + h - 4; j += 7) fill(lx + 4, j, lw - 8, 3, '#00000038');
        fill(lx, y, lw, 4, '#ffffff22');
        fill(lx + lw / 2 - 1, y, 2, h, '#00000030')
      };
      if (closed) {
        leaf(x, w / 2);
        leaf(x + w / 2, w / 2)
      } else {
        leaf(x - w * .42 - 10, w * .42);
        leaf(x + w + 10, w * .42)
      }
    };
    const tiles = (ox, oy, motif) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = ox + i * 64, y = oy + j * 64;
          fill(x, y, 64, 64, '#f4efe2');
          S.save();
          S.translate(x + 32, y + 32);
          motif(i, j);
          S.restore();
          fill(x, y, 64, 1.5, '#b9b2a0');
          fill(x, y, 1.5, 64, '#b9b2a0')
        }
    };
    const star = (r, n, color, rot = 0) => {
      S.fillStyle = color;
      S.beginPath();
      for (let k = 0; k < n * 2; k++) {
        const a = rot + k * PI / n, rr = k % 2 ? r * .45 : r;
        S.lineTo(rr * cos(a), rr * sin(a))
      }
      S.closePath();
      S.fill()
    };
    const at = id => [(id % 8) * 256, cellTop(id)];
    const draw = (id, fn) => {
      const [x, y] = at(id);
      S.save();
      S.translate(x, y);
      S.beginPath();
      S.rect(0, 0, 256, 256);
      S.clip();
      fill(0, 0, 256, 256, '#f2eee5');
      fn();
      // fine grime
      for (let j = 0; j < 500; j++) fill(rnd() * 256, rnd() * 256, rnd() * 3, 1, '#3c342818');
      S.restore()
    };
    // Window cells span the opening and its white surround; the wall colour
    // is geometry around them. The opening fills x 40..216, y 30..226.
    draw(CELL.winOpen, () => alu(40, 34, 176, 188, .12));
    draw(CELL.winHalf, () => alu(40, 34, 176, 188, .55));
    draw(CELL.winShut, () => alu(40, 34, 176, 188, .97));
    draw(CELL.oldOpen, () => wood(70, 30, 116, 196, false));
    draw(CELL.oldShut, () => wood(70, 30, 116, 196, true, '#5d4430'));
    draw(CELL.doorAlu, () => alu(48, 22, 160, 234, .3));
    draw(CELL.doorOld, () => wood(70, 18, 116, 238, false, '#6a4a32'));
    draw(CELL.doorShut, () => alu(48, 22, 160, 234, .96));
    draw(CELL.cierre, () => {
      fill(0, 0, 256, 256, '#f3f1ea');
      glass(10, 10, 236, 236);
      for (let x = 10; x <= 246; x += 59) fill(x - 3, 10, 6, 236, '#f6f5f0');
      for (const y of [10, 70, 246]) fill(10, y - 3, 236, 6, '#f6f5f0');
      blind(14, 74, 228, 168, .35, '#ece7da')
    });
    draw(CELL.portal, () => {
      fill(0, 0, 256, 256, '#d9c9a8');
      fill(30, 6, 196, 250, '#c2ad86');
      fill(50, 24, 156, 232, '#3a2a1f');
      S.fillStyle = '#5a3e2b';
      for (const x of [56, 130]) for (const y of [92, 170]) S.fillRect(x, y, 70, 70);
      fill(54, 28, 148, 56, '#1f2a30');
      for (let x = 60; x < 200; x += 18) fill(x, 28, 3, 56, '#c9b98f');
      fill(126, 150, 4, 12, '#d8b65a')
    });
    draw(CELL.portalAlu, () => {
      fill(0, 0, 256, 256, '#cfc8bc');
      fill(46, 10, 164, 246, '#9a9387');
      fill(56, 20, 144, 236, '#5f6466');
      glass(66, 30, 124, 150, false);
      for (let y = 40; y < 180; y += 22) fill(66, y, 124, 3, '#b7bcbc');
      fill(176, 190, 10, 30, '#26292a');
      fill(210, 120, 22, 34, '#8e9392');
      for (let k = 0; k < 6; k++) fill(214, 124 + k * 5, 14, 3, '#404444')
    });
    const shopfront = (kind) => () => {
      fill(0, 0, 256, 256, '#2d2f2e');
      glass(10, 12, 236, 236, false);
      if (kind === 'cafe') {
        for (const x of [48, 128, 208]) {
          const g = S.createRadialGradient(x, 60, 2, x, 60, 34);
          g.addColorStop(0, '#ffe6a6b0');
          g.addColorStop(1, '#ffb96000');
          fill(x - 34, 26, 68, 68, g);
          fill(x - 8, 56, 16, 6, '#fff0c0')
        }
        fill(10, 210, 236, 38, '#4a3a2e');
        // Back bar with bottles, the counter with its stools and one table.
        for (const y of [92, 122]) {
          for (let x = 20; x < 158; x += 8) fill(x, y - 12 - rnd() * 8, 5, 20, pk(['#3f6b4a', '#8a4a24', '#c79a3a', '#d8d2c2', '#6e2a28']) + 'd0');
          fill(16, y + 8, 146, 4, '#6b4a30')
        }
        fill(16, 158, 150, 60, '#6b452c');
        for (let x = 20; x < 164; x += 18) fill(x, 166, 14, 46, '#7d5335');
        fill(12, 152, 158, 8, '#c9a072');
        fill(40, 136, 22, 16, '#b9bfc0');
        fill(96, 140, 34, 12, '#e6dcc4');
        for (const x of [30, 72, 114]) { fill(x, 188, 20, 5, '#2b221c'); fill(x + 8, 193, 3, 34, '#2b221c') }
        fill(180, 40, 66, 208, '#1d2226a0');
        fill(180, 40, 4, 208, '#8d6b48');
        fill(186, 128, 4, 40, '#d9c08a');
        fill(200, 78, 32, 44, '#20352c');
        for (let j = 0; j < 6; j++) fill(204, 84 + j * 6, 14 + rnd() * 10, 2, '#e8e4d4');
        for (const [x, w] of [[-20, 40], [130, 22]]) {
          S.fillStyle = '#cfe2ea1e';
          S.beginPath();
          S.moveTo(x + 90, 12); S.lineTo(x + 90 + w, 12); S.lineTo(x + w, 248); S.lineTo(x, 248);
          S.fill()
        }
      } else if (kind === 'bank') {
        fill(10, 12, 236, 236, '#7d96a0');
        glass(14, 16, 228, 228, false);
        fill(160, 90, 60, 90, '#2a3236');
        fill(170, 100, 40, 28, '#8fd0e8');
        fill(172, 140, 36, 6, '#151a1c')
      } else if (kind === 'pharmacy') {
        fill(10, 12, 236, 236, '#e8ecea');
        glass(20, 30, 216, 210, false);
        for (let y = 80; y < 236; y += 40) fill(24, y, 208, 4, '#cdd6d3');
        for (let y = 50; y < 230; y += 40) for (let x = 28; x < 228; x += 14) fill(x, y, 10, 26, pk(['#f2f2f2', '#a8d3c4', '#e0b5b5', '#bcd0e8']))
      } else {
        // A lit interior seen through the glass, with the door on the right.
        fade(10, 12, 236, 236, '#4d463d', '#8b7f6d');
        fill(10, 206, 236, 42, '#6c5f50');
        fade(10, 12, 236, 44, '#1b1a1a', '#1b1a1a00');
        for (const x of [40, 92, 144, 210]) {
          const g = S.createRadialGradient(x, 24, 1, x, 24, 40);
          g.addColorStop(0, '#fff0c8a0');
          g.addColorStop(1, '#fff0c800');
          fill(x - 40, 14, 80, 60, g);
          fill(x - 5, 18, 10, 3, '#fff6dc')
        }
        const wares = ['#c75b39', '#d5b04a', '#5f8f86', '#3c5874', '#efe8d8', '#8a4a5e', '#7b8b58', '#c9a77c'];
        if (kind === 'shop2') {
          // Fashion: a rail at the back and three dressed figures in front.
          fill(18, 92, 150, 3, '#c9c4ba');
          for (let x = 22; x < 164; x += 8) fill(x, 95, 6, 34 + rnd() * 20, pk(wares) + 'c0');
          for (let k = 0; k < 3; k++) {
            const x = 42 + k * 50, c = pk(wares), d = pk(['#23262d', '#4a3f35', '#c9bda8', '#2f4358']);
            fill(x - 1, 196, 3, 34, '#3b3a38');
            S.fillStyle = d;
            S.beginPath();
            S.moveTo(x - 10, 158); S.lineTo(x + 10, 158); S.lineTo(x + (k % 2 ? 17 : 9), 210); S.lineTo(x - (k % 2 ? 17 : 9), 210);
            S.fill();
            S.fillStyle = c;
            S.beginPath();
            S.moveTo(x - 5, 112);
            S.quadraticCurveTo(x - 17, 114, x - 18, 126); S.lineTo(x - 19, 156); S.lineTo(x - 12, 157); S.lineTo(x - 11, 134);
            S.lineTo(x - 11, 164); S.lineTo(x + 11, 164); S.lineTo(x + 11, 134); S.lineTo(x + 12, 157); S.lineTo(x + 19, 156);
            S.lineTo(x + 18, 126); S.quadraticCurveTo(x + 17, 114, x + 5, 112);
            S.fill();
            S.fillStyle = '#e4d8c6';
            S.beginPath();
            S.ellipse(x, 101, 6.5, 9, 0, 0, PI * 2);
            S.fill();
            fill(x - 2, 108, 4, 6, '#e4d8c6')
          }
          fill(14, 228, 152, 14, '#d9d0bf');
          fill(14, 228, 152, 3, '#f3ecdf')
        } else if (kind === 'shop3') {
          // Books and gifts: shelves to the ceiling and a low table.
          for (let row = 0; row < 4; row++) {
            const y = 88 + row * 36;
            for (let x = 18; x < 164;) {
              const w = 4 + rnd() * 9, h = 14 + rnd() * 14;
              fill(x, y - h, w - 1, h, pk(wares));
              x += w
            }
            fill(14, y, 154, 4, '#3f2f22')
          }
          for (const x of [14, 90, 165]) fill(x, 58, 4, 150, '#3f2f22');
          fill(26, 214, 128, 26, '#5b4230');
          for (let x = 32; x < 146; x += 16) fill(x, 204, 12, 10, pk(wares))
        } else if (kind === 'shop4') {
          // Service office: posters on the glass, a desk and two screens.
          fill(20, 168, 140, 44, '#c9c2b4');
          fill(20, 164, 140, 5, '#8d6b48');
          for (const x of [44, 104]) {
            fill(x, 142, 30, 20, '#1d2429');
            fill(x + 2, 144, 26, 15, '#7fb2c6');
            fill(x + 13, 162, 4, 4, '#1d2429')
          }
          for (let k = 0; k < 4; k++) {
            const x = 18 + k * 37, y = 66 + (k % 2) * 6;
            fill(x, y, 31, 44, '#f4f1e8');
            fill(x + 3, y + 3, 25, 23, pk(wares));
            for (let j = 0; j < 3; j++) fill(x + 3, y + 30 + j * 4, 25 - j * 6, 2, '#8b8f90')
          }
        } else {
          // General store: stacked shelves behind baskets of goods.
          for (let row = 0; row < 3; row++) {
            const y = 98 + row * 34;
            for (let x = 18; x < 160; x += 13) fill(x, y - 20 - rnd() * 5, 10, 22, pk(wares));
            fill(14, y, 154, 5, '#cfc6b4')
          }
          for (let k = 0; k < 4; k++) {
            fill(18 + k * 38, 206, 32, 30, '#7a5636');
            for (let j = 0; j < 6; j++) fill(20 + k * 38 + (j % 3) * 10, 198 + floor(j / 3) * 5, 8, 8, wares[(k * 2 + 1) % 8])
          }
        }
        // Door leaf.
        fill(174, 40, 72, 208, '#2b3338b0');
        fill(174, 40, 72, 5, '#c4c8c4');
        fill(174, 40, 4, 208, '#c4c8c4');
        fill(182, 130, 4, 44, '#e8e4d8');
        fill(196, 84, 30, 20, '#f1ede2');
        fill(200, 89, 22, 3, '#a2543a');
        fill(200, 95, 16, 2, '#7b7f80');
        // The street and the sky on the glass.
        S.save();
        S.beginPath();
        S.rect(10, 12, 236, 236);
        S.clip();
        for (const [x, w, c] of [[-30, 46, '#cfe2ea20'], [40, 16, '#cfe2ea2a'], [150, 60, '#cfe2ea1c']]) {
          S.fillStyle = c;
          S.beginPath();
          S.moveTo(x + 90, 12); S.lineTo(x + 90 + w, 12); S.lineTo(x + w, 248); S.lineTo(x, 248);
          S.fill()
        }
        fade(10, 12, 236, 236, '#a9c3cf38', '#2b343a40');
        S.restore()
      }
      fill(0, 0, 256, 12, '#3a3c3b');
      for (const x of kind === 'bank' || kind === 'pharmacy' ? [10, 126, 242] : [10, 172, 244]) fill(x - 2, 12, 5, 244, '#b9bbb6');
      fill(10, 238, 236, 18, '#4b4d4b')
    };
    draw(CELL.shop, shopfront('shop'));
    draw(CELL.shop2, shopfront('shop2'));
    draw(CELL.shop3, shopfront('shop3'));
    draw(CELL.shop4, shopfront('shop4'));
    draw(CELL.cafe, shopfront('cafe'));
    draw(CELL.bank, shopfront('bank'));
    draw(CELL.pharmacy, shopfront('pharmacy'));
    draw(CELL.shutter, () => {
      fill(0, 0, 256, 256, '#a9aba7');
      for (let y = 0; y < 256; y += 9) {
        fill(0, y, 256, 4, '#c3c5c1');
        fill(0, y + 7, 256, 2, '#7d807d')
      }
      fill(0, 240, 256, 16, '#5d605d');
      fill(116, 236, 24, 10, '#2c2e2d')
    });
    draw(CELL.reja, () => {
      wood(70, 34, 116, 180, false, '#3f6b4e');
      for (let x = 66; x <= 190; x += 15) fill(x, 26, 4, 200, '#222624');
      for (const y of [30, 120, 220]) fill(62, y, 132, 5, '#222624')
    });
    draw(CELL.garage, () => {
      fill(0, 0, 256, 256, '#d8d4ca');
      fill(10, 10, 236, 246, '#b8b6ae');
      for (let y = 14; y < 256; y += 20) fill(14, y, 228, 14, '#cfccc4')
    });
    // Seville tiles (Cerámica Santa Ana / Triana style motifs, drawn here).
    draw(CELL.triana, () => tiles(0, 0, (i, j) => {
      star(30, 8, '#1f4f8f', PI / 8);
      star(22, 8, '#e3a92c', 0);
      S.fillStyle = '#f6f0dc';
      S.beginPath();
      S.arc(0, 0, 9, 0, PI * 2);
      S.fill();
      S.fillStyle = '#2d6b4d';
      S.beginPath();
      S.arc(0, 0, 4, 0, PI * 2);
      S.fill();
      for (const [a, b] of [[-32, -32], [32, -32], [-32, 32], [32, 32]]) {
        S.fillStyle = '#1f4f8f';
        S.beginPath();
        S.arc(a, b, 9, 0, PI * 2);
        S.fill()
      }
    }));
    draw(CELL.cenefa, () => tiles(0, 0, (i, j) => {
      S.fillStyle = '#e1a42d';
      S.fillRect(-32, -32, 64, 64);
      S.fillStyle = '#1f4f8f';
      S.rotate(PI / 4);
      S.fillRect(-20, -20, 40, 40);
      S.rotate(-PI / 4);
      S.fillStyle = '#f5efdd';
      S.beginPath();
      S.arc(0, 0, 12, 0, PI * 2);
      S.fill();
      S.fillStyle = '#2f7552';
      for (let k = 0; k < 4; k++) {
        S.rotate(PI / 2);
        S.beginPath();
        S.ellipse(0, -7, 3.5, 7, 0, 0, PI * 2);
        S.fill()
      }
    }));
    // Bench panel: waves, a sun and stars, a pattern of our own.
    draw(CELL.bench, () => {
      fill(0, 0, 256, 256, '#f5f1e6');
      S.fillStyle = '#e0a52e';
      S.beginPath();
      S.arc(128, 128, 40, 0, PI * 2);
      S.fill();
      for (let k = 0; k < 16; k++) {
        S.save();
        S.translate(128, 128);
        S.rotate(k * PI / 8);
        S.fillStyle = k % 2 ? '#e0a52e' : '#b5522f';
        S.beginPath();
        S.moveTo(-7, -48);
        S.lineTo(0, k % 2 ? -66 : -78);
        S.lineTo(7, -48);
        S.fill();
        S.restore()
      }
      for (let row = 0; row < 4; row++) {
        S.strokeStyle = ['#1f4f8f', '#2f7f86', '#4c93b8', '#1f4f8f'][row];
        S.lineWidth = 11;
        S.beginPath();
        for (let x = -8; x <= 264; x += 4) S.lineTo(x, 152 + row * 22 + 8 * sin(x / 128 * PI * 4 + row * 1.6));
        S.stroke()
      }
      for (const [x, y] of [[42, 58], [214, 58]]) for (let k = 0; k < 2; k++) {
        S.save();
        S.translate(x, y);
        S.rotate(k * PI / 4);
        fill(-13, -13, 26, 26, '#2f7f4f');
        S.restore()
      }
      for (const y of [0, 238]) {
        fill(0, y, 256, 18, '#1f4f8f');
        for (let x = 8; x < 256; x += 32) fill(x, y + 5, 16, 8, '#e8c45a')
      }
    });
    draw(CELL.border, () => {
      fill(0, 0, 256, 256, '#1f4f8f');
      for (let x = 0; x < 256; x += 64) {
        fill(x + 6, 6, 52, 244, '#f2ead6');
        S.save();
        S.translate(x + 32, 128);
        star(22, 4, '#e3a92c', PI / 4);
        S.restore()
      }
    });
    draw(CELL.ashlar, () => {
      fill(0, 0, 256, 256, '#cfb58c');
      for (let y = 0; y < 256; y += 32)
        for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) {
          fill(x + 1, y + 1, 62, 30, pk(['#d3b98f', '#c9ad82', '#d8c098', '#c4a77d']));
          fill(x + 1, y + 1, 62, 3, '#e6d3b0')
        }
      for (let j = 0; j < 3000; j++) fill(rnd() * 256, rnd() * 256, 2, 2, rnd() < .5 ? '#a98e6a33' : '#f1e3c433')
    });
    draw(CELL.brick, () => {
      fill(0, 0, 256, 256, '#e8ddca');
      for (let y = 0; y < 256; y += 16)
        for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32)
          fill(x + 1.5, y + 1.5, 29, 13, pk(['#a8533a', '#b25e43', '#9b4a34', '#ad5a3e']))
    });
    draw(CELL.tile, () => {
      for (let x = 0; x < 256; x += 32) {
        fade(x, 0, 32, 256, '#b8613f', '#c87650', true);
        fill(x, 0, 4, 256, '#7a3d27');
        for (let y = 0; y < 256; y += 40) fill(x, y, 32, 5, '#8a462d80')
      }
    });
    draw(CELL.clock, () => {
      fill(0, 0, 256, 256, '#efe9dc');
      S.fillStyle = '#fbf8f0';
      S.beginPath();
      S.arc(128, 128, 116, 0, PI * 2);
      S.fill();
      S.strokeStyle = '#2b2a28';
      S.lineWidth = 6;
      S.stroke();
      S.font = 'bold 26px Georgia';
      S.textAlign = 'center';
      S.textBaseline = 'middle';
      S.fillStyle = '#2b2a28';
      const n = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (let k = 0; k < 12; k++) S.fillText(n[k], 128 + 90 * sin(k * PI / 6), 128 - 90 * cos(k * PI / 6));
      S.lineWidth = 7;
      S.beginPath();
      S.moveTo(128, 128);
      S.lineTo(128 + 50 * sin(1.2), 128 - 50 * cos(1.2));
      S.moveTo(128, 128);
      S.lineTo(128 + 78 * sin(4.4), 128 - 78 * cos(4.4));
      S.stroke()
    });
    draw(CELL.churchDoor, () => {
      fill(0, 0, 256, 256, '#4a3222');
      for (let x = 0; x < 256; x += 64) fill(x, 0, 4, 256, '#2c1d14');
      for (let x = 16; x < 256; x += 32) for (let y = 16; y < 256; y += 32) fill(x, y, 5, 5, '#a58650');
      fill(126, 0, 4, 256, '#241710')
    });
    draw(CELL.belfry, () => {
      fill(0, 0, 256, 256, '#1c1f22');
      fill(0, 0, 256, 40, '#2c2f31');
      const g = S.createRadialGradient(128, 150, 10, 128, 150, 90);
      g.addColorStop(0, '#a47b3c');
      g.addColorStop(1, '#5a4021');
      S.fillStyle = g;
      S.beginPath();
      S.moveTo(78, 210);
      S.quadraticCurveTo(80, 90, 128, 84);
      S.quadraticCurveTo(176, 90, 178, 210);
      S.closePath();
      S.fill();
      fill(70, 206, 116, 10, '#6e5128')
    });
    const awning = (id, a, b) => draw(id, () => {
      for (let x = 0; x < 256; x += 32) {
        fill(x, 0, 16, 256, a);
        fill(x + 16, 0, 16, 256, b)
      }
      fade(0, 0, 256, 256, '#ffffff10', '#00000030');
      for (let x = 0; x < 256; x += 32) {
        S.fillStyle = (x / 32) % 2 ? b : a;
        S.beginPath();
        S.arc(x + 16, 246, 16, 0, PI);
        S.fill()
      }
    });
    awning(CELL.awnGreen, '#1f5d43', '#efe8d6');
    awning(CELL.awnRed, '#9a2a26', '#f1ead8');
    awning(CELL.awnBeige, '#a77d48', '#e8dcc0');
    draw(CELL.escudo, () => {
      // Arms of the city: castle over the sea, crowned, on an oval cartouche.
      fill(0, 0, 256, 256, '#d7c39b');
      S.fillStyle = '#c9a24b';
      S.beginPath();
      S.ellipse(128, 140, 92, 108, 0, 0, PI * 2);
      S.fill();
      S.fillStyle = '#2f5d9a';
      S.beginPath();
      S.ellipse(128, 140, 76, 92, 0, 0, PI * 2);
      S.fill();
      fill(70, 100, 116, 80, '#e8d9b4');
      for (let x = 70; x < 186; x += 23) fill(x, 88, 13, 14, '#e8d9b4');
      fill(116, 140, 24, 40, '#3a2c22');
      for (let y = 190; y < 228; y += 12) fill(56, y, 144, 5, '#e9eef2');
      S.fillStyle = '#d9a73a';
      S.beginPath();
      S.moveTo(80, 44);
      S.lineTo(176, 44);
      S.lineTo(168, 20);
      S.lineTo(150, 34);
      S.lineTo(128, 10);
      S.lineTo(106, 34);
      S.lineTo(88, 20);
      S.closePath();
      S.fill()
    });
    draw(CELL.niche, () => {
      fill(0, 0, 256, 256, '#cdb48b');
      S.fillStyle = '#3b3632';
      S.beginPath();
      S.moveTo(64, 256);
      S.lineTo(64, 100);
      S.arc(128, 100, 64, PI, 0);
      S.lineTo(192, 256);
      S.fill();
      S.fillStyle = '#efe7d4';
      S.beginPath();
      S.moveTo(104, 240);
      S.lineTo(112, 120);
      S.quadraticCurveTo(128, 80, 144, 120);
      S.lineTo(152, 240);
      S.fill();
      S.fillStyle = '#e3c25a';
      S.beginPath();
      S.arc(128, 96, 18, 0, PI * 2);
      S.fill();
      S.fillStyle = '#f4e9d1';
      S.beginPath();
      S.arc(128, 100, 11, 0, PI * 2);
      S.fill()
    });
    draw(CELL.oculus, () => {
      fill(0, 0, 256, 256, '#cdb48b');
      S.fillStyle = '#e4d2ae';
      S.beginPath();
      S.ellipse(128, 128, 120, 92, 0, 0, PI * 2);
      S.fill();
      S.fillStyle = '#2d3a44';
      S.beginPath();
      S.ellipse(128, 128, 88, 64, 0, 0, PI * 2);
      S.fill();
      S.strokeStyle = '#7c6a4f';
      S.lineWidth = 5;
      for (let k = 0; k < 8; k++) {
        S.beginPath();
        S.moveTo(128, 128);
        S.lineTo(128 + 88 * cos(k * PI / 4), 128 + 64 * sin(k * PI / 4));
        S.stroke()
      }
    });
    draw(CELL.louvre, () => {
      fill(0, 0, 256, 256, '#7b8183');
      for (let y = 0; y < 256; y += 14) {
        fill(0, y, 256, 8, '#a7adae');
        fill(0, y + 8, 256, 2, '#4b5052')
      }
    });
    draw(CELL.glassBlock, () => {
      fill(0, 0, 256, 256, '#3a4b52');
      glass(6, 6, 244, 244, false);
      for (let x = 6; x < 256; x += 61) fill(x - 3, 0, 6, 256, '#3d3f40');
      for (let y = 6; y < 256; y += 61) fill(0, y - 3, 256, 6, '#3d3f40')
    });
    draw(CELL.slate, () => {
      fill(0, 0, 256, 256, '#e2ddd2');
      for (let y = 0; y < 256; y += 64)
        for (let x = (y / 64) % 2 ? -32 : 0; x < 256; x += 64) {
          fill(x + 1, y + 1, 62, 62, pk(['#d8d1c3', '#cfc7b8', '#e1dbcf', '#d4ccbd']));
          fill(x + 1, y + 1, 62, 2, '#efeae0')
        }
    });
    // Lime render: white base so the vertex colour gives the wall its tint.
    const render = (dirty) => () => {
      fill(0, 0, 256, 256, '#f4f4f2');
      for (let j = 0; j < 2600; j++) fill(rnd() * 256, rnd() * 256, 1 + rnd() * 5, 1 + rnd() * 3,
        rnd() < .5 ? '#d8d6d02c' : '#ffffff40');
      for (let k = 0; k < 7; k++) {
        const x = rnd() * 256, w = 3 + rnd() * 10;
        fade(x, 0, w, 120 + rnd() * 136, '#8a826e1c', '#8a826e00')
      }
      if (dirty) {
        fade(0, 150, 256, 106, '#5c554a00', '#4b453b5a');
        for (let j = 0; j < 400; j++) fill(rnd() * 256, 200 + rnd() * 56, 2 + rnd() * 4, 1 + rnd() * 2, '#3d382f30')
      }
    };
    draw(CELL.stucco, render(false));
    draw(CELL.grime, render(true));
    draw(CELL.concrete, () => {
      fill(0, 0, 256, 256, '#b3ada3');
      for (let j = 0; j < 9000; j++) fill(rnd() * 256, rnd() * 256, 1.5, 1.5, rnd() < .5 ? '#8f897f40' : '#d2cdc340');
      for (let x = 0; x < 256; x += 32) fill(x, 0, 2, 256, '#8a847a50')
    });
    draw(CELL.zocalo, () => tiles(0, 0, (i, j) => {
      S.fillStyle = (i + j) % 2 ? '#2a5d8f' : '#2f7552';
      S.fillRect(-26, -26, 52, 52);
      star(18, 4, '#f2ead6', PI / 4);
      S.fillStyle = '#e1a42d';
      S.beginPath();
      S.arc(0, 0, 6, 0, PI * 2);
      S.fill()
    }));
    draw(CELL.water, () => {
      fade(0, 0, 256, 256, '#3f7d86', '#5d9ea3');
      for (let j = 0; j < 160; j++) fill(rnd() * 256, rnd() * 256, 10 + rnd() * 30, 1.5, '#cfe9ea50')
    });
    draw(CELL.bell, () => {
      fill(0, 0, 256, 256, '#efe9dc');
      S.fillStyle = '#20252a';
      S.beginPath();
      S.moveTo(40, 256);
      S.lineTo(40, 110);
      S.arc(128, 110, 88, PI, 0);
      S.lineTo(216, 256);
      S.fill();
      S.fillStyle = '#9b7a3e';
      S.beginPath();
      S.moveTo(92, 210);
      S.quadraticCurveTo(94, 108, 128, 104);
      S.quadraticCurveTo(162, 108, 164, 210);
      S.closePath();
      S.fill()
    });
    draw(CELL.marble, () => {
      fill(0, 0, 256, 256, '#ece6da');
      for (let k = 0; k < 14; k++) {
        S.strokeStyle = '#bdb4a346';
        S.lineWidth = 1 + rnd() * 2;
        S.beginPath();
        S.moveTo(rnd() * 256, 0);
        S.bezierCurveTo(rnd() * 256, 90, rnd() * 256, 170, rnd() * 256, 256);
        S.stroke()
      }
    });
    draw(CELL.frog, () => {
      fill(0, 0, 256, 256, '#3a7a3c');
      for (let j = 0; j < 300; j++) fill(rnd() * 256, rnd() * 256, 4, 4, rnd() < .5 ? '#2c5e2e60' : '#6fae5a60')
    });
    // --- Casa consistorial, Capilla de Europa, Paco de Lucía centre, fountain
    const blocks = (w, h, tones, joint, light) => {
      fill(0, 0, 256, 256, joint);
      for (let y = 0; y < 256; y += h)
        for (let x = (y / h) % 2 ? -w / 2 : 0; x < 256; x += w) {
          fill(x + 1, y + 1, w - 2, h - 2, pk(tones));
          fill(x + 1, y + 1, w - 2, 3, light)
        }
      for (let j = 0; j < 2200; j++) fill(rnd() * 256, rnd() * 256, 2, 2, rnd() < .5 ? '#6e5a3a26' : '#f4e8c930')
    };
    draw(CELL.ayStone, () => blocks(128, 64, ['#d1b07d', '#c9a672', '#d8b987', '#c39f6c'], '#a98d62', '#e7d2a8'));
    draw(CELL.ayBrick, () => {
      fill(0, 0, 256, 256, '#e2b9a4');
      for (let y = 0; y < 256; y += 16)
        for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32)
          fill(x + 1.5, y + 1.5, 29, 13, pk(['#c96f64', '#c2655c', '#cf7a6d', '#bd6258']))
    });
    const arch = (x, y, w, h, c, rise = w / 2) => {
      S.fillStyle = c;
      S.beginPath();
      S.moveTo(x, y + h);
      S.lineTo(x, y + rise);
      S.ellipse(x + w / 2, y + rise, w / 2, rise, 0, PI, 0);
      S.lineTo(x + w, y + h);
      S.closePath();
      S.fill()
    };
    draw(CELL.ayWindow, () => {
      fill(0, 0, 256, 256, '#d1b07d');
      arch(12, 8, 232, 248, '#e0c595', 52);
      arch(30, 26, 196, 230, '#39434a', 42);
      fade(36, 70, 90, 180, '#9fb4bf38', '#ffffff00', true);
      for (let x = 38; x < 226; x += 23) fill(x, 30, 5, 226, '#16191a');
      for (let y = 66; y < 256; y += 48) fill(30, y, 196, 5, '#16191a')
    });
    draw(CELL.ayUpper, () => {
      fill(0, 0, 256, 256, '#dcc08e');
      fill(18, 16, 220, 228, '#4a3326');
      for (const x of [30, 134]) {
        glass(x, 28, 92, 204, false);
        S.strokeStyle = '#d9dcd655';
        S.lineWidth = 2;
        for (let k = -6; k < 12; k++) {
          S.beginPath();
          S.moveTo(x, 28 + k * 26);
          S.lineTo(x + 92, 120 + k * 26);
          S.stroke()
        }
        fill(x, 100, 92, 7, '#4a3326')
      }
      fill(122, 16, 12, 228, '#4a3326')
    });
    draw(CELL.ayArch, () => {
      fill(0, 0, 256, 256, '#d1b07d');
      arch(6, 0, 244, 256, '#4a3326', 110);
      arch(18, 12, 220, 244, '#6f8590', 100);
      fade(18, 60, 110, 196, '#dbe6ea55', '#ffffff00', true);
      for (let x = 18; x <= 238; x += 55) fill(x - 4, 20, 8, 236, '#4a3326');
      for (const y of [112, 182, 248]) fill(18, y - 4, 220, 8, '#4a3326')
    });
    draw(CELL.ayDoor, () => {
      fill(0, 0, 256, 256, '#d1b07d');
      arch(0, 0, 256, 256, '#e2c99b', 82);
      arch(26, 26, 204, 230, '#6b4527', 66);
      fill(125, 30, 6, 226, '#3c2414');
      for (const x of [78, 178]) {
        fill(x - 38, 196, 76, 48, '#59371e');
        S.fillStyle = '#4a2c16';
        S.beginPath();
        S.ellipse(x, 140, 32, 40, 0, 0, PI * 2);
        S.fill();
        S.fillStyle = '#7d542f';
        S.beginPath();
        S.ellipse(x, 140, 22, 29, 0, 0, PI * 2);
        S.fill();
        fill(x - 34, 66, 68, 20, '#59371e')
      }
    });
    draw(CELL.chapelStone, () => blocks(86, 43, ['#8f7b5c', '#7d6b50', '#9c8765', '#6f604a', '#a28a62'], '#544837', '#b7a37e'));
    draw(CELL.crismon, () => {
      blocks(86, 43, ['#8f7b5c', '#7d6b50', '#9c8765'], '#544837', '#b7a37e');
      S.strokeStyle = '#4c4031';
      S.lineWidth = 9;
      for (const r of [116, 94]) {
        S.beginPath();
        S.arc(128, 128, r, 0, PI * 2);
        S.stroke()
      }
      S.lineWidth = 12;
      S.beginPath();
      S.moveTo(128, 48);
      S.lineTo(128, 212);
      S.moveTo(70, 88);
      S.lineTo(186, 188);
      S.moveTo(186, 88);
      S.lineTo(70, 188);
      S.stroke();
      S.beginPath();
      S.arc(151, 72, 25, -PI / 2, PI / 2);
      S.stroke()
    });
    draw(CELL.chapelDoor, () => {
      blocks(86, 43, ['#8f7b5c', '#7d6b50', '#9c8765'], '#544837', '#b7a37e');
      arch(8, 0, 240, 256, '#b09670', 74);
      arch(34, 26, 188, 230, '#2c2119', 56);
      fill(126, 40, 4, 216, '#15100c');
      for (let x = 56; x < 214; x += 34) for (let y = 90; y < 250; y += 38) fill(x, y, 6, 6, '#7d6437')
    });
    draw(CELL.pacoGlass, () => {
      fill(0, 0, 256, 256, '#3c4347');
      glass(8, 8, 240, 240, false);
      // A plain flamenco guitar in outline; the real windows carry photographs.
      S.save();
      S.translate(128, 132);
      S.rotate(-.7);
      S.fillStyle = '#e9e7e1d8';
      S.beginPath();
      S.ellipse(0, 58, 57, 52, 0, 0, PI * 2);
      S.fill();
      S.beginPath();
      S.ellipse(0, -8, 43, 40, 0, 0, PI * 2);
      S.fill();
      fill(-10, -148, 20, 120, '#e9e7e1d8');
      fill(-17, -178, 34, 40, '#e9e7e1d8');
      S.fillStyle = '#2b3135';
      S.beginPath();
      S.arc(0, 24, 20, 0, PI * 2);
      S.fill();
      fill(-26, 82, 52, 9, '#2b3135');
      S.restore()
    });
    draw(CELL.pacoWall, () => {
      fill(0, 0, 256, 256, '#f3f1ec');
      S.strokeStyle = '#c9c6bd';
      S.lineWidth = 8;
      S.strokeRect(34, 60, 188, 136);
      S.strokeStyle = '#ffffff';
      S.lineWidth = 4;
      S.strokeRect(42, 68, 172, 120);
      for (const [x, y] of [[20, 80], [214, 80], [20, 160], [214, 160]]) fill(x, y, 22, 16, '#dedbd2')
    });
    draw(CELL.hedge, () => {
      fill(0, 0, 256, 256, '#2f5227');
      for (let j = 0; j < 2400; j++) {
        S.fillStyle = pk(['#1d3818', '#3d6a2d', '#527f36', '#264621', '#6b9142']);
        S.beginPath();
        S.ellipse(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 1.5 + rnd() * 3, rnd() * PI, 0, PI * 2);
        S.fill()
      }
    });
    draw(CELL.fountainTile, () => {
      fill(0, 0, 256, 256, '#6d5a2a');
      fill(10, 10, 236, 236, '#d0a43a');
      fill(26, 26, 204, 204, '#2f5946');
      fill(40, 40, 176, 176, '#c99a35');
      S.fillStyle = '#31506f';
      S.beginPath();
      S.ellipse(128, 128, 66, 80, 0, 0, PI * 2);
      S.fill();
      S.fillStyle = '#e8d9a4';
      S.beginPath();
      S.ellipse(128, 128, 48, 62, 0, 0, PI * 2);
      S.fill();
      S.save();
      S.translate(128, 128);
      star(42, 8, '#8a3f1f', 0);
      star(24, 8, '#e3a92c', PI / 8);
      S.restore();
      for (const [x, y] of [[50, 50], [206, 50], [50, 206], [206, 206]]) {
        S.save();
        S.translate(x, y);
        star(26, 6, '#2b4d77', PI / 6);
        S.restore()
      }
    });
    draw(CELL.casa, () => {
      fill(0, 0, 256, 256, '#d1b07d');
      S.font = 'bold 27px Georgia';
      S.textAlign = 'center';
      S.textBaseline = 'middle';
      S.save();
      S.translate(128, 128);
      S.scale(1, 5.2);
      S.fillStyle = '#6f5938';
      S.fillText('CASA CONSISTORIAL', 0, 0, 244);
      S.restore()
    });
    draw(CELL.statue, () => {
      blocks(86, 43, ['#8f7b5c', '#7d6b50', '#9c8765'], '#544837', '#b7a37e');
      arch(20, 4, 216, 252, '#a58b64', 96);
      arch(52, 38, 152, 218, '#332b21', 74);
      S.fillStyle = '#d9d3c4';
      S.beginPath();
      S.moveTo(100, 246);
      S.lineTo(110, 122);
      S.quadraticCurveTo(128, 104, 146, 122);
      S.lineTo(156, 246);
      S.fill();
      S.beginPath();
      S.arc(128, 100, 16, 0, PI * 2);
      S.fill();
      fill(160, 92, 6, 130, '#b9ab8c')
    });
    draw(CELL.paving, () => {
      fill(0, 0, 256, 256, '#b98a70');
      for (let y = 0; y < 256; y += 32)
        for (let x = 0; x < 256; x += 32) fill(x + 1, y + 1, 30, 30, pk(['#a9745f', '#b27d66', '#9f6e5b']))
    });
  }
  // Fascias at the businesses mapped in OpenStreetMap (node ids), all with
  // invented names. Kind decides the colours and the window behind.
  const SHOPS = [
    // Plaza Alta
    [-661.9, -165.6, 'Bar La Farola', 'cafe', 2749805160],
    [-649.5, -170.8, 'La Esquina Dorada', 'cafe', 2749920208],
    [-682.4, -157.5, 'Lino y Lona', 'fashion', 2749920215],
    [-686.8, -155.8, 'Botón de Nácar', 'fashion', 2749920220],
    [-610.6, -125.3, 'Óptica Catalejo', 'optician', 2751039464],
    [-602.2, -102.8, 'Pisos Dársena', 'office', 2751039486],
    [-668.1, -82.4, 'Banco Bahía Sur', 'bankRed', 2751039497],
    [-613.4, -139.5, 'Estudio Marea Alta', 'office', 7519796876],
    [-613.4, -84.5, 'Postas del Sur', 'post', 3072245357],
    // Calle Ancha (Regino Martínez) and General Primo de Rivera
    [-733.6, -141.5, 'Suerte y Sal', 'lottery', 2751039415],
    [-732.3, -148.6, 'Hilo Móvil', 'phone', 2751039449],
    [-742.7, -134.9, 'Cachivaches', 'gifts', 9706353517],
    [-742.5, -156.9, 'Banco Peñón Azul', 'bankBlue', 2736471004],
    [-762.5, -135.0, 'Librería Papel Mojado', 'books', 14076138996],
    [-768.7, -243.8, 'Modas Siroco', 'tailor', 2736470971],
    [-774.5, -240.4, 'Caja del Estrecho', 'bankGreen', 2736470978],
    [-763.7, -235.4, 'Café Bitácora', 'cafe', 2736470999],
    [-759.1, -200.9, 'Horno La Espiga', 'bakery', 5029301019],
    [-787.0, -273.8, 'Churrería La Rueda', 'cafe', 5029301008],
    [-740.5, -129.0, 'Asesoría Timonel', 'office', 2751039440],
    [-741.5, -110.9, 'Juzgado de Menores', 'court', 2751039447],
    // San Antonio and Calle Sevilla
    [-828.3, -212.2, 'Zapatos Andarín', 'fashion', 2736470986],
    [-835.7, -210.3, 'Sombreros Barlovento', 'fashion', 2736470991],
    [-827.1, -184.4, 'Taberna Alga', 'cafe', 4392897590],
    [-826.5, -233.8, 'Ayuntamiento · Edificio Escuela', 'municipal', 10940232765],
    // Alfonso XI, Plaza de la Merced, Trafalgar
    [-677.2, -237.3, 'Súper Rompeolas', 'grocer', 2749920204],
    [-669.4, -183.2, 'La Alacena', 'cafe', 10102014779],
    [-668.8, -214.2, 'Bar Bajamar', 'cafe', 10102014780],
    [-694.1, -246.6, 'El Tapeo', 'cafe', 14038947513],
    [-710.2, -260.9, 'Café Candilejas', 'cafe', 2749805169],
    [-708.8, -256.0, 'Seguros Faro Viejo', 'office', 2749805168],
    [-687.4, -270.6, 'Peques', 'fashion', 2769109144],
    [-670.9, -274.7, 'Telas Alborada', 'fashion', 2749805159],
    [-575.7, -107.9, 'La Lumbre', 'cafe', 2824927928],
    // Plaza Neda
    [-884.9, -255.2, 'La Buena Racha', 'cafe', 4347097392],
    [-862.2, -253.5, 'Pasta y Mar', 'cafe', 11550897600],
    [-851.0, -259.0, 'El Bocado', 'cafe', 2736470964],
    [-890.2, -267.2, 'Bar Diecisiete', 'cafe', 2736427073],
    [-887.7, -263.6, 'Banco Peñón Azul', 'bankBlue', 2736427088],
    [-897.7, -231.0, 'Copa y Plato', 'cafe', 6125275686],
    // Towards the avenue and General Castaños
    [-588.4, -18.3, 'Banco Marisma', 'bankSea', 2769109111],
    [-565.2, -28.8, 'Caja Almadraba', 'bankTeal', 2769109082],
    [-565.5, -16.0, 'Pan de Levante', 'bakery', 2769051951],
    [-587.4, -60.0, 'Banco Bahía Sur', 'bankRed', 14038947506],
    [-607.0, -20.8, 'La Villa Chica', 'cafe', 11786621666],
    [-537.3, -11.6, 'Escuela Superior de Bellas Artes', 'municipal', 2769051969],
    [-527.9, 2.2, 'Farmacia', 'pharmacy', 2769084929],
    [-567.0, 18.5, 'Patas y Pétalos', 'shop', 2769051918],
    [-588.9, 23.7, 'Joyería Alborán', 'jewel', 2769051919],
    [-647.3, 15.1, 'Móviles Antena', 'shop', 9015424129],
    // San Isidro and Ruiz Zorrilla
    [-926.4, -94.5, 'Bar El Brocal', 'cafe', 13128717996],
    [-1082.9, -139.6, 'Policlínica Buen Aire', 'clinic', 13630145624],
    [-1089.2, -42.8, 'Postas del Sur', 'post', 676942573]
  ];
  // Street-name tiles at a few corners (names from OSM ways).
  const PLAQUES = ['PLAZA ALTA', 'CALLE REGINO MARTÍNEZ', 'CALLE ALFONSO XI', 'PLAZA DE SAN ISIDRO', 'CALLE SEVILLA',
    'GENERAL PRIMO DE RIVERA', 'PLAZA DE LA MERCED', 'CALLE SAN ANTONIO', 'CALLE RUIZ ZORRILLA'];
  const EXTRA = [['CENTRO DE INTERPRETACIÓN PACO DE LUCÍA', 'paco']];
  const LIVERY = {
    cafe: ['#5b3a26', '#f6e7c8', 'italic bold', CELL.cafe, CELL.awnBeige],
    fashion: ['#151515', '#f4f2ee', 'bold', CELL.shop2, null],
    tailor: ['#5c4632', '#f3e6cf', 'bold', CELL.shop2, null],
    optician: ['#123d6b', '#ffffff', 'bold', CELL.shop4, null],
    office: ['#e9e6dd', '#28415c', 'bold', CELL.shop4, null],
    bankRed: ['#7c2233', '#f7ead0', 'bold', CELL.bank, null],
    bankBlue: ['#23405e', '#f2d58a', 'bold', CELL.bank, null],
    bankGreen: ['#5a6b2e', '#fbf3da', 'bold', CELL.bank, null],
    bankSea: ['#2e6d78', '#fdf6e4', 'bold', CELL.bank, null],
    bankTeal: ['#8a5a2a', '#fff3dc', 'bold', CELL.bank, null],
    post: ['#c46a2d', '#fff4e0', 'bold', CELL.shop4, null],
    lottery: ['#5b3f73', '#ffe9b0', 'bold', CELL.shop4, null],
    phone: ['#2b2f3a', '#8fd6c4', 'bold', CELL.shop4, null],
    gifts: ['#d9a441', '#3a2a18', 'bold', CELL.shop3, null],
    books: ['#2f4d3c', '#f3ead2', 'bold', CELL.shop3, CELL.awnGreen],
    bakery: ['#7a4a26', '#fff2d6', 'bold', CELL.cafe, CELL.awnRed],
    court: ['#e8e3d6', '#2a2a2a', 'bold', CELL.portalAlu, null],
    municipal: ['#e6ded0', '#1e3f73', 'bold', CELL.portalAlu, null],
    grocer: ['#2f7a6b', '#fff1cf', 'bold', CELL.shop3, null],
    pharmacy: ['#1b8a4a', '#ffffff', 'bold', CELL.pharmacy, null],
    clinic: ['#e8eef0', '#1a6a8a', 'bold', CELL.shop4, null],
    paco: ['#262626', '#f2efe8', 'bold', CELL.glassBlock, null],
    plaque: ['#f6f3ea', '#1f4f8f', 'bold', CELL.shop, null],
    jewel: ['#2a2a2a', '#d8b867', 'italic bold', CELL.shop4, null],
    shop: ['#2f5b7c', '#ffffff', 'bold', CELL.shop, null]
  };
  {
    const names = [...new Set([...SHOPS.map(s => s[2] + '|' + s[3]), ...EXTRA.map(s => s[0] + '|' + s[1]), ...PLAQUES.map(s => s + '|plaque')])];
    names.forEach((n, i) => {
      if (i >= 64) return;
      const [text, kind] = n.split('|'), [back, ink, face] = LIVERY[kind];
      const x = (i % 4) * 512, y = fasciaTop(i);
      S.fillStyle = back;
      S.fillRect(x, y, 512, 64);
      S.fillStyle = '#00000030';
      S.fillRect(x, y + 58, 512, 6);
      S.fillStyle = '#ffffff22';
      S.fillRect(x, y, 512, 4);
      S.font = face + ' 40px Arial';
      S.textAlign = 'center';
      S.textBaseline = 'middle';
      S.fillStyle = ink;
      if (kind === 'pharmacy') {
        S.fillStyle = '#ffffff';
        S.fillRect(x + 22, y + 22, 36, 20);
        S.fillRect(x + 30, y + 14, 20, 36);
        S.fillStyle = ink
      }
      if (kind === 'plaque') {
        // Glazed street-name tile: white field, blue border, blue capitals.
        S.fillStyle = '#f6f3ea';
        S.fillRect(x, y, 512, 64);
        S.strokeStyle = '#1f4f8f';
        S.lineWidth = 6;
        S.strokeRect(x + 6, y + 6, 500, 52);
        S.font = 'bold 34px Georgia';
        S.fillStyle = '#1f4f8f'
      }
      S.fillText(text, x + 256, y + 34, 470);
      shopSigns.push(n)
    })
  }
  // Invented names for the other shops, grouped by what the window shows.
  const HIGH_STREET = {
    [CELL.shop]: ['Casa Tarajal', 'El Baúl de Lola', 'Bazar Bocana', 'Todo Hogar Rizo', 'Mercería La Bobina', 'Droguería Marisma', 'Ferretería Pestillo'],
    [CELL.shop2]: ['Modas Azahar', 'Trajes Bonanza', 'Vestidos Coral', 'Peletería Duna', 'Lencería Nube', 'Uniformes Ancla', 'Ropa Vaivén'],
    [CELL.shop3]: ['Regalos Caracola', 'Papelería Tintero', 'Juguetes Peonza', 'Libros La Gaviota', 'Cerámica Aljibe', 'Perfumes Jazmín'],
    [CELL.shop4]: ['Viajes Rumbo Sur', 'Gestoría Compás', 'Seguros La Boya', 'Pisos Media Luna', 'Relojería Minutero', 'Foto Destello'],
    [CELL.cafe]: ['Café Marejada', 'Bar Tío Curro', 'Tapas El Noray', 'Bodega Mosto', 'Heladería Brisa', 'Cervecería Tajo']
  };
  const nameless = {};
  {
    const styles = [['#17191b', '#f2eee4'], ['#5b2a26', '#f6e3c2'], ['#1f3f4a', '#f4efe0'], ['#e9e3d4', '#2b2f33'], ['#33452f', '#f3e8c9'],
      ['#efe9dc', '#7a2f28'], ['#26364f', '#e9d6a0'], ['#8a5a2c', '#fff3dc']];
    let i = 64;
    for (const [cell, names] of Object.entries(HIGH_STREET)) nameless[cell] = names.map(name => {
      const [back, ink] = styles[(i * 5 + floor(i / 8)) % 8], x = (i % 4) * 512, y = fasciaTop(i);
      S.fillStyle = back;
      S.fillRect(x, y, 512, 64);
      S.fillStyle = '#ffffff20';
      S.fillRect(x, y, 512, 3);
      S.fillStyle = '#00000038';
      S.fillRect(x, y + 58, 512, 6);
      S.font = (i % 3 ? 'bold' : 'italic bold') + ' 38px ' + (i % 2 ? 'Georgia' : 'Arial');
      S.textAlign = 'center';
      S.textBaseline = 'middle';
      S.fillStyle = ink;
      S.fillText(name, x + 256, y + 33, 460);
      return i++
    })
  }
  const signIndex = (text, kind) => shopSigns.indexOf(text + '|' + kind);
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  const sheetMaterial = lightMaterial(new T.MeshBasicMaterial({
    map: texture,
    vertexColors: true,
    side: T.DoubleSide
  }), 'architecture');
  let tpos = [], tuv = [], tcol = [];
  // a, b: lower corners; c, d: upper corners. cell < 40 is a 256 px tile,
  // cell >= 100 is fascia number cell - 100. f is the colour multiplier.
  function tq(a, b, c, d, cell, f = 1, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
    let x0, x1, y0, y1;
    if (cell >= 100) {
      const i = cell - 100;
      x0 = (i % 4) * 512 + 2;
      x1 = x0 + 508;
      y0 = fasciaTop(i) + 2;
      y1 = y0 + 60;
    } else {
      // A range beyond one cell repeats the tile instead of sampling its neighbours.
      if (u1 > 1.001 || v1 > 1.001) {
        const nu = Math.ceil(u1 - .001), nv = Math.ceil(v1 - .001);
        const P = (s, t) => [0, 1, 2].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t);
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            const s0 = i / u1, s1 = min(1, (i + 1) / u1), t0 = j / v1, t1 = min(1, (j + 1) / v1);
            tq(P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1), cell, f, 0, (s1 - s0) * u1, 0, (t1 - t0) * v1)
          }
        return
      }
      x0 = (cell % 8) * 256 + 2;
      x1 = x0 + 252;
      y0 = cellTop(cell) + 2;
      y1 = y0 + 252
    }
    const U = t => (x0 + (x1 - x0) * (u0 + (u1 - u0) * t)) / SHEET,
      V = t => (y1 - (y1 - y0) * (v0 + (v1 - v0) * t)) / SHEET_H;
    tpos.push(...a, ...b, ...c, ...a, ...c, ...d);
    tuv.push(U(0), V(0), U(1), V(0), U(1), V(1), U(0), V(0), U(1), V(1), U(0), V(1));
    if (typeof f === 'number') for (let i = 0; i < 6; i++) tcol.push(f, f, f);
    else for (let i = 0; i < 6; i++) tcol.push(f[0], f[1], f[2])
  }
  // Repeat a tile across a quad in whole and partial tiles.
  function tiled(a, b, c, d, cell, f, size) {
    const w = hypot(b[0] - a[0], b[2] - a[2]), h = max(abs(d[1] - a[1]), .01);
    const nu = max(1, w / size), nv = max(1, h / size);
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const s0 = i / nu, s1 = min(1, (i + 1) / nu), t0 = j / nv, t1 = min(1, (j + 1) / nv);
        const P = (s, t) => [a[0] + (b[0] - a[0]) * s + (d[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s + (d[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * s + (d[2] - a[2]) * t];
        tq(P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1), cell, f, 0, (s1 - s0) * nu, 0, (t1 - t0) * nv)
      }
  }
  const tint = (hex, f = 1) => {
    const c = col(hex);
    return [c.r * f, c.g * f, c.b * f]
  };
  // A frame that also moves the textured quads.
  function frame(x, z, a, draw) {
    const first = tpos.length;
    localFrame(x, z, a, draw);
    for (let i = first; i < tpos.length; i += 3) {
      const X = tpos[i], Z = tpos[i + 2];
      tpos[i] = x + X * cos(a) - Z * sin(a);
      tpos[i + 2] = z + X * sin(a) + Z * cos(a)
    }
  }
  // Textured panel facing local +z in a frame, like panel() in landmarks.js.
  function tp(x, y, z, w, h, cell, f = 1) {
    tq([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], cell, f)
  }
  const baseFlush = hub.flushFronts;
  hub.flushFronts = parent => {
    baseFlush(parent);
    if (!tpos.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(tpos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(tuv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(tcol, 3));
    parent.add(new T.Mesh(g, sheetMaterial));
    tpos = [];
    tuv = [];
    tcol = []
  };

  // ------------------------------------------------ singular footprints --
  const SINGULAR = [[-937.5, -57.3], [-719.3, -198.7], [-1064.2, -189.9], [-1093.2, -206.6]];
  const singular = p => SINGULAR.some(([a, b]) => abs(p[0] - a) < .05 && abs(p[1] - b) < .05);
  const PLAZA = [[-693.4, -148.9], [-694.5, -152.4], [-691.2, -152.9], [-683.9, -155.8], [-669.9, -161.2],
    [-660.2, -164.5], [-655.6, -166.5], [-651.4, -168.4], [-636.8, -172.3], [-634.9, -166.2], [-618.8, -112.8],
    [-616.1, -102.8], [-672.3, -84.8], [-673.8, -86.4], [-675.7, -88.5], [-677.2, -95.4], [-681.9, -99.4],
    [-685.5, -120.7], [-687.1, -125.2], [-688.3, -128.4]];
  const PLAZA_FLAT = PLAZA.flat();
  const inPlaza = (x, z) => insideRing(x, z, PLAZA_FLAT);

  // ------------------------------------------- traditional buildings --
  const homes = [];
  const probeIndex = new Map();
  const centreOf = p => {
    let cx = 0, cz = 0;
    for (let i = 0; i < p.length; i += 2) {
      cx += p[i] * 2 / p.length;
      cz += p[i + 1] * 2 / p.length
    }
    return [cx, cz]
  };
  // One house of this kind. look: changes that another old town makes to it.
  function enrol([h, p, style], look) {
    const [cx, cz] = centreOf(p);
    const rec = { h: rowOf(p)?.height ?? h, p, style, cx, cz, ring: ringOf(p), skip: singular(p), look };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of rec.ring) {
      x0 = min(x0, x);
      x1 = max(x1, x);
      z0 = min(z0, z);
      z1 = max(z1, z)
    }
    for (let i = floor(x0 / 16); i <= floor(x1 / 16); i++)
      for (let j = floor(z0 / 16); j <= floor(z1 / 16); j++) {
        const k = i * 10000 + j;
        if (!probeIndex.has(k)) probeIndex.set(k, []);
        probeIndex.get(k).push(rec)
      }
    return rec
  }
  for (const b of buildings) if (inZone(...centreOf(b[1]))) homes.push(enrol(b));
  const covered = (x, z, self) => (probeIndex.get(floor(x / 16) * 10000 + floor(z / 16)) || [])
    .some(r => r !== self && insideRing(x, z, r.p));
  // Shopping streets: the pedestrian ways of the centre, Alfonso XI and the
  // Plaza Alta frontages.
  const walkways = [];
  for (const [kind, pts] of urbanData.paths) {
    if (kind !== 1) continue;
    const line = ringOf(pts);
    if (line.some(([x, z]) => inZone(x, z))) walkways.push(line)
  }
  const shoppingRoads = routes.filter(r => ['Alfonso XI', 'Trafalgar', 'Calle Coronel Ceballos', 'Plaza Alta',
    'Calle Murillo', 'General Castaños', 'Cánovas del Castillo', 'Sevilla'].includes(r.name));
  function shopping(x, z) {
    if (walkways.some(l => lineDist(x, z, l) < 8)) return true;
    if (lineDist(x, z, PLAZA) < 6) return true;
    const n = nearest(x, z);
    return n && n.dist < 10 && shoppingRoads.includes(n.s.route)
  }
  const WALLS = [0xf4f1ea, 0xf4f1ea, 0xf2eee6, 0xf6f3ec, 0xefe3c8, 0xece0c4, 0xe9cf8f, 0xe8d39f, 0xe7b59b,
    0xdcb27a, 0xe3e1dc, 0xd2dfe2, 0xdbe4cc, 0xf0e6d6, 0xe9d8b8, 0xf5efe0];
  const PLINTHS = [0x8f8a80, 0x77726a, 0xa7a196, 0xb56b4f, 0x3f5b71, 0x3b5d45, 0x9b8f7d];
  const ROOFS = [0xc9bdae, 0xb98f78, 0xd5d0c6, 0xbfa48c, 0xa88b78];
  const TRIMS = [0xf6f3ec, 0xf6f3ec, 0xe2d2b0, 0xd7c49d, 0xece8de];

  function prepare(rec) {
    if (rec.edges) return;
    const { h, p, style, cx, cz } = rec;
    const r = k => hash(cx, cz, k);
    rec.floors = max(1, Math.round((h - .6) / 3.05));
    rec.old = style === 1 || (rec.floors <= 3 && r(1) < .3);
    rec.modern = !rec.old && (rec.floors >= 4 || r(2) < .25);
    rec.wall = WALLS[floor(r(3) * WALLS.length)];
    if (rec.modern && r(4) < .14) rec.wall = 0xd8cdbb;
    rec.plinth = rec.old ? PLINTHS[floor(r(5) * PLINTHS.length)] : PLINTHS[floor(r(5) * 3)];
    rec.trim = TRIMS[floor(r(6) * TRIMS.length)];
    rec.roof = ROOFS[floor(r(7) * ROOFS.length)];
    rec.tiled = rec.old && rec.floors <= 3 && r(8) < .55;
    rec.terraces = rec.modern && r(9) < .4;
    rec.cierres = rec.old && rec.floors >= 2 && r(10) < .4;
    // Houses noted from the street keep their own colours; the rest follow them.
    const row = rowOf(p), like = row || nearby(p, h > 10.4);
    if (like) {
      rec.wall = like.kind === 'ladrillo' ? 0xb5704f : like.wall;
      rec.trim = like.trim
    }
    if (row) {
      rec.old = row.kind === 'pesca' || row.kind === 'adosado';
      rec.modern = !rec.old;
      rec.tiled = row.more.includes('t');
      rec.terraces = rec.modern && !row.more.includes('x');
      rec.cierres = rec.old && row.more.includes('c')
    }
    rec.look?.(rec, row);
    rec.level = G(p[0], p[1]);
    rec.edges = edges(rec.ring);
    let longest = null;
    for (const e of rec.edges) {
      const m = e.pt(e.d / 2, 0, 3.2);
      e.front = e.d >= 2.4 && !covered(m[0], m[2], rec);
      e.mid = e.pt(e.d / 2, 0);
      e.shopping = e.front && (rec.trade ?? shopping)(e.mid[0], e.mid[2]);
      e.bays = max(1, Math.round(e.d / (rec.old ? 3 : 3.3)));
      e.shops = [];
      if (e.front && (!longest || e.d > longest.d)) longest = e
    }
    rec.entrance = longest;
  }
  const terraces = [];
  // Each mapped business takes the ground-floor bay nearest to it.
  for (const s of SHOPS) {
    const [x, z] = s;
    let best = null;
    for (const rec of probeIndex.get(floor(x / 16) * 10000 + floor(z / 16)) || []) {
      if (rec.skip) continue;
      prepare(rec);
      for (const e of rec.edges) {
        if (!e.front) continue;
        const d = segDist(x, z, [e.x, e.z], [e.X, e.Z]);
        if (d < 12 && (!best || d < best.d)) best = { d, e }
      }
    }
    if (!best) continue;
    const e = best.e, t = max(0, min(e.d - .01, (x - e.x) * e.u + (z - e.z) * e.v));
    let k = min(e.bays - 1, floor(t / (e.d / e.bays)));
    while (e.shops.some(q => q.k === k) && k < e.bays - 1) k++;
    if (!e.shops.some(q => q.k === k)) {
      e.shops.push({ k, text: s[2], kind: s[3] });
      if (s[3] === 'cafe' || s[3] === 'bakery') terraces.push({ e, m: (k + .5) * e.d / e.bays, name: s[2], seed: s[4] % 97 })
    }
  }

  // Box helper on an edge frame: t along the edge, r outwards.
  function slab(e, t0, t1, y, th, r0, r1, color, f = 1) {
    const { pt } = e;
    quad(pt(t0, y + th, r0), pt(t1, y + th, r0), pt(t1, y + th, r1), pt(t0, y + th, r1), color, 1.1 * f);
    quad(pt(t0, y, r1), pt(t1, y, r1), pt(t1, y + th, r1), pt(t0, y + th, r1), color, e.light * f);
    quad(pt(t0, y, r0), pt(t1, y, r0), pt(t1, y, r1), pt(t0, y, r1), color, .62 * f);
    if (r1 - r0 > .2) {
      quad(pt(t0, y, r0), pt(t0, y, r1), pt(t0, y + th, r1), pt(t0, y + th, r0), color, .8 * f);
      quad(pt(t1, y, r1), pt(t1, y, r0), pt(t1, y + th, r0), pt(t1, y + th, r1), color, .8 * f)
    }
  }
  const panelOn = (e, t0, t1, y0, y1, r, cell, f = 1) =>
    tq(e.pt(t0, y0, r), e.pt(t1, y0, r), e.pt(t1, y1, r), e.pt(t0, y1, r), cell, f * e.light);
  const railOn = (e, t0, t1, y0, y1, r) => front(e.pt(t0, y0, r), e.pt(t1, y0, r), e.pt(t1, y1, r), e.pt(t0, y1, r), 64,
    max(1, Math.round((t1 - t0) / 1.1)), 1, e.light);

  // A party wall that stands clear of its neighbour gets a few light-well
  // windows and bands at the floors, instead of a blank face.
  function gable(rec, e, top) {
    let y0 = -Infinity;
    for (const k of [.15, .5, .85]) {
      const p = e.pt(e.d * k, 0, 1), n = (probeIndex.get(floor(p[0] / 16) * 10000 + floor(p[2] / 16)) || []).find(r => r !== rec && insideRing(p[0], p[2], r.p));
      y0 = max(y0, n ? G(n.p[0], n.p[1]) + n.h + .7 : G(p[0], p[2]))
    }
    const rows = floor((top - .3 - y0) / 3.05);
    if (rows < 1 || e.d < 3.4) return;
    const base = top - .3 - rows * 3.05, cols = max(1, Math.round(e.d / 3.8)), w = e.d / cols;
    for (let j = 0; j < rows; j++) {
      if (j % 2 === 0) slab(e, 0, e.d, base + j * 3.05 - .06, .12, 0, .06, rec.trim);
      for (let k = 0; k < cols; k++) {
        const q = hash(rec.cx + k * 4.1, rec.cz + e.i), v = hash(rec.cx + k, rec.cz + j * 3.3, e.i + 20);
        if (q > .6 && cols > 1) continue;
        const m = (k + .5) * w, y = base + j * 3.05 + 1.05;
        panelOn(e, m - .5, m + .5, y, y + 1.35, .04, [CELL.winOpen, CELL.winHalf, CELL.winShut][floor(v * 3)]);
        if (!low) slab(e, m - .6, m + .6, y - .1, .08, 0, .12, rec.trim)
      }
    }
  }

  // A painted band round an opening.
  function surround(e, m, w, y0, y1, color) {
    const { pt } = e;
    quad(pt(m - w / 2 - .17, y0, .025), pt(m + w / 2 + .17, y0, .025), pt(m + w / 2 + .17, y1 + .17, .025), pt(m - w / 2 - .17, y1 + .17, .025), color, e.light)
  }

  function house(rec, detail) {
    prepare(rec);
    const { h, p, floors, edges: list, level, wall, trim, plinth } = rec;
    const fine = detail && !low;
    const top = level + h, parapet = rec.roofed ? 0 : rec.tiled ? .15 : .55;
    const gf = level + (floors === 1 ? h - .35 : min(h - .2, rec.old ? 3.9 : 3.6));
    const st = floors > 1 ? (top - .4 - gf) / (floors - 1) : 0;
    const rnd = generator(floor(rec.cx * 31 + rec.cz * 17));
    if (!rec.roofed) roofDeck(p, top, rec.tiled ? 0xc08a70 : rec.roof);
    for (const e of list) {
      const g0 = G(e.x, e.z), g1 = G(e.X, e.Z), { pt, d } = e;
      if (!e.front || !detail) {
        const y = min(g0, g1) - .6;
        if (detail) tq(pt(0, y), pt(d, y), pt(d, top + parapet), pt(0, top + parapet), CELL.stucco, tint(wall, e.light * (e.front ? 1 : .93)), 0,
          max(1, Math.round(d / 7)), 0, max(1, Math.round((top + parapet - y) / 7)));
        else quad(pt(0, y), pt(d, y), pt(d, top + parapet), pt(0, top + parapet), wall, e.light * (e.front ? 1 : .93));
        if (!e.front) {
          if (detail) gable(rec, e, top);
          continue
        }
      } else {
        // Rendered wall in bay columns: grimy ground storey, clean render above.
        const n = e.bays, c = tint(wall, e.light);
        for (let k = 0; k < n; k++) {
          const t0 = d * k / n, t1 = d * (k + 1) / n;
          const ga = G(e.x + e.u * t0, e.z + e.v * t0), gb = G(e.x + e.u * t1, e.z + e.v * t1);
          tq(pt(t0, min(ga - .6, gf - .05)), pt(t1, min(gb - .6, gf - .05)), pt(t1, gf), pt(t0, gf), CELL.grime, c);
          for (let y = gf; y < top + parapet - .01; y += max(2.6, st || 3)) {
            const Y = min(top + parapet, y + max(2.6, st || 3));
            tq(pt(t0, y), pt(t1, y), pt(t1, Y), pt(t0, Y), CELL.stucco, c, (k % 3) / 3, (k % 3 + 1) / 3, 0, 1)
          }
        }
      }
      // Top cornice, coping and the plinth along the pavement.
      if (detail) {
        slab(e, 0, d, top - .42, .2, 0, rec.old ? .28 : .16, trim);
        if (!rec.tiled && !rec.roofed) quad(pt(0, top + parapet, .02), pt(d, top + parapet, .02), pt(d, top + parapet, -.25),
          pt(0, top + parapet, -.25), trim, 1.12)
      }
      // Last row of tiles, out over the wall.
      if (rec.clay) { tq(pt(0, top - .04, .4), pt(d, top - .04, .4), pt(d, top + .16, -.1), pt(0, top + .16, -.1), CELL.tile, .9, 0, max(1, d / 3), 0, .25); quad(pt(0, top - .2, .4), pt(d, top - .2, .4), pt(d, top - .04, .4), pt(0, top - .04, .4), 0xcfa283, e.light) }
      if (rec.tiled && !rec.roofed) {
        // Front pitch of the Arab-tile roof with a short eave.
        tq(pt(0, top - .05, .42), pt(d, top - .05, .42), pt(d, top + 1.05, -2.1), pt(0, top + 1.05, -2.1), CELL.tile, .9);
        if (detail) quad(pt(0, top - .2, .42), pt(d, top - .2, .42), pt(d, top - .05, .42), pt(0, top - .05, .42), trim, e.light)
      }
      if (fine && rec.old)
        for (let j = 1; j < floors; j++) slab(e, 0, d, gf + (j - 1) * st - .12, .16, 0, .07, trim);
      const bays = e.bays, bw = d / bays;
      for (let k = 0; k < bays; k++) {
        const a = k * bw, b = a + bw, m = a + bw / 2;
        const ga = G(...[e.x + e.u * a, e.z + e.v * a]), gb = G(e.x + e.u * b, e.z + e.v * b);
        const street = min(ga, gb), high = max(ga, gb);
        // plinth (zócalo)
        const named = e.shops.find(q => q.k === k);
        const isEntrance = e === rec.entrance && k === floor(bays / 2) && floors > 1;
        const r0 = hash(rec.cx + k, rec.cz + e.i, 11);
        let kind = named ? 'named' : isEntrance ? 'portal' : e.shopping && floors >= 1 ?
          (r0 < .52 ? 'shop' : r0 < .64 ? 'cafe' : r0 < .84 ? 'shutter' : 'window') :
          (rec.old ? (r0 < .55 ? 'reja' : r0 < .7 ? 'door' : 'blank') : (r0 < .6 ? 'window' : r0 < .7 ? 'garage' : 'blank'));
        const clearance = gf - high;
        if (clearance < 2.3) kind = clearance > 1.4 ? 'window' : 'blank';
        if (kind !== 'shop' && kind !== 'cafe' && kind !== 'named' && kind !== 'shutter' && kind !== 'garage')
          quad(pt(a, ga - .6, .03), pt(b, gb - .6, .03), pt(b, gb + .72, .03), pt(a, ga + .72, .03), plinth, e.light);
        if (bw < 1.7) continue;
        const ow = min(bw - .5, 2.9);
        if (kind === 'shop' || kind === 'cafe' || kind === 'named' || kind === 'shutter') {
          const y0 = street + .02, y1 = min(gf - .55, street + 3);
          let cell = kind === 'cafe' ? CELL.cafe : kind === 'shutter' ? CELL.shutter :
            [CELL.shop, CELL.shop2, CELL.shop3, CELL.shop4][floor(r0 * 97) % 4];
          let sign = -1, awning = null, fascia = [0x2d2f2e, 0x4b3a2c, 0x26323a, 0x5a5f5c][floor(r0 * 31) % 4];
          if (named) {
            const l = LIVERY[named.kind];
            cell = l[3];
            awning = l[4];
            sign = signIndex(named.text, named.kind)
          } else if (kind !== 'shutter' || r0 > .74) {
            const list = nameless[kind === 'shutter' ? CELL.shop : cell];
            // Neighbours along a street never share a name.
            const [sx, , sz] = e.pt(m, 0);
            sign = list[(Math.round((sx * .8 + sz * 1.2) / 3.1) + (e.nx > 0 ? 1 : 0) + 7000) % list.length]
          }
          if (!named && kind === 'cafe' && r0 > .58) awning = r0 > .61 ? CELL.awnGreen : CELL.awnRed;
          // Marble or tiled stall riser at the slope's low end.
          quad(pt(a + .1, street - .6, .04), pt(b - .1, street - .6, .04), pt(b - .1, y0, .04), pt(a + .1, y0, .04), 0x9a958c, e.light);
          panelOn(e, m - ow / 2, m + ow / 2, y0, y1, .05, cell);
          if (sign >= 0) panelOn(e, a + .15, b - .15, y1 + .04, y1 + .5, .09, 100 + sign);
          else quad(pt(m - ow / 2 - .1, y1, .06), pt(m + ow / 2 + .1, y1, .06), pt(m + ow / 2 + .1, y1 + .38, .06),
            pt(m - ow / 2 - .1, y1 + .38, .06), fascia, e.light);
          if (detail && awning !== null) {
            const Y = y1 - .05;
            tq(pt(a + .2, Y - .55, 1.25), pt(b - .2, Y - .55, 1.25), pt(b - .2, Y + .1, .08), pt(a + .2, Y + .1, .08), awning, 1);
            tq(pt(a + .2, Y - .82, 1.25), pt(b - .2, Y - .82, 1.25), pt(b - .2, Y - .55, 1.25), pt(a + .2, Y - .55, 1.25), awning, .9 * e.light, 0, 1, .8, 1)
          }
          if (fine && kind === 'shutter') quad(pt(m - ow / 2, y1 - .2, .12), pt(m + ow / 2, y1 - .2, .12), pt(m + ow / 2, y1, .12),
            pt(m - ow / 2, y1, .12), 0x8e908c, e.light)
        } else if (kind === 'portal') {
          const w = min(bw - .6, 1.7), y0 = street + .02;
          if (rec.frames) surround(e, m, w, y0, min(gf - .3, y0 + 2.75), rec.trim);
          panelOn(e, m - w / 2, m + w / 2, y0, min(gf - .3, y0 + 2.75), .04, rec.old ? CELL.portal : CELL.portalAlu);
          if (detail) slab(e, m - w / 2 - .25, m + w / 2 + .25, street - .3, .3, 0, .45, 0xc9c3b6)
        } else if (kind === 'reja' || kind === 'window') {
          const w = 1.2, y0 = max(high + .85, gf - 2.65), y1 = min(gf - .35, y0 + 1.7);
          if (y1 - y0 > .8) {
            if (rec.frames) surround(e, m, w, y0, y1, rec.trim);
            panelOn(e, m - w / 2, m + w / 2, y0, y1, .04, kind === 'reja' ? CELL.reja :
              [CELL.winOpen, CELL.winHalf, CELL.winShut][floor(r0 * 53) % 3]);
            if (fine) slab(e, m - w / 2 - .1, m + w / 2 + .1, y0 - .1, .08, 0, .14, trim)
          }
        } else if (kind === 'door') {
          if (rec.frames) surround(e, m, 1.1, street + .02, min(gf - .3, street + 2.3), rec.trim);
          panelOn(e, m - .55, m + .55, street + .02, min(gf - .3, street + 2.3), .04, CELL.doorOld)
        } else if (kind === 'garage') {
          panelOn(e, m - min(1.4, ow / 2), m + min(1.4, ow / 2), street + .02, min(gf - .3, street + 2.4), .04, CELL.garage)
        }
      }
      // Upper storeys.
      if (floors < 2) continue;
      const terrace = rec.terraces && d > 7 && e.d === rec.entrance?.d;
      for (let j = 1; j < floors; j++) {
        const y = gf + (j - 1) * st;
        if (terrace && j % 2 === 1 && detail) {
          slab(e, .3, d - .3, y - .02, .16, 0, 1.05, 0xe4ddd0);
          if (detail) railOn(e, .3, d - .3, y + .14, y + 1.08, 1.04)
        }
        for (let k = 0; k < bays; k++) {
          const a = k * bw, m = a + bw / 2;
          if (bw < 1.4) continue;
          const r1 = hash(rec.cx + k * 3.1, rec.cz + j * 7.7, e.i);
          const ww = min(1.25, bw - .45);
          const blindCell = rec.old ? (r1 < .55 ? CELL.oldOpen : CELL.oldShut) :
            [CELL.winOpen, CELL.winHalf, CELL.winHalf, CELL.winShut][floor(r1 * 4)];
          const balcony = terrace ? j % 2 === 1 : rec.old ? (j === 1 ? r1 < .85 : r1 < .45) : r1 < .35;
          if (rec.cierres && j === 1 && r1 > .62 && bw > 2.1) {
            // Cierre: a glazed bay on a stone slab with a small cornice.
            const w = min(1.7, bw - .4), dep = .55, y0 = y + .1, y1 = y + min(2.45, st - .25);
            if (detail) {
              slab(e, m - w / 2 - .12, m + w / 2 + .12, y0 - .16, .16, 0, dep + .12, trim);
              slab(e, m - w / 2 - .12, m + w / 2 + .12, y1, .14, 0, dep + .14, trim);
              tq(e.pt(m - w / 2, y0, 0), e.pt(m - w / 2, y0, dep), e.pt(m - w / 2, y1, dep), e.pt(m - w / 2, y1, 0), CELL.cierre, .85);
              tq(e.pt(m + w / 2, y0, dep), e.pt(m + w / 2, y0, 0), e.pt(m + w / 2, y1, 0), e.pt(m + w / 2, y1, dep), CELL.cierre, .85)
            }
            panelOn(e, m - w / 2, m + w / 2, y0, y1, detail ? dep : .04, CELL.cierre);
            continue
          }
          if (balcony) {
            const w = min(1.15, bw - .5), y0 = y + .08, y1 = y + min(2.3, st - .3);
            if (rec.frames) surround(e, m, w, y0, y1, rec.trim);
            panelOn(e, m - w / 2, m + w / 2, y0, y1, .04, rec.old ? CELL.doorOld :
              (r1 < .1 ? CELL.doorShut : CELL.doorAlu));
            if (detail && !terrace) {
              const bwid = min(bw - .25, w + .6), dep = rec.old ? .42 : .6;
              slab(e, m - bwid / 2, m + bwid / 2, y - .02, .13, 0, dep, rec.old ? 0x9a9080 : 0xe4ddd0);
              railOn(e, m - bwid / 2, m + bwid / 2, y + .11, y + 1.02, dep - .02);
              if (fine) {
                front(e.pt(m - bwid / 2, y + .11, 0), e.pt(m - bwid / 2, y + .11, dep - .02), e.pt(m - bwid / 2, y + 1.02, dep - .02),
                  e.pt(m - bwid / 2, y + 1.02, 0), 64, 1, 1, e.light);
                front(e.pt(m + bwid / 2, y + .11, 0), e.pt(m + bwid / 2, y + .11, dep - .02), e.pt(m + bwid / 2, y + 1.02, dep - .02),
                  e.pt(m + bwid / 2, y + 1.02, 0), 64, 1, 1, e.light);
                // Geraniums in pots on some old balconies.
                if (rec.old && r1 < .3)
                  for (const s of [-.3, .3]) {
                    const [px, , pz] = e.pt(m + s, 0, dep - .2);
                    box(px, y + .11, pz, .22, .2, .22, 0xa4513a);
                    blob(px, y + .42, pz, .2, .16, .2, r1 < .15 ? 0x3e7d3a : 0x5b8a3c, 5);
                    if (r1 < .2) blob(px, y + .5, pz, .1, .07, .1, 0xc8283a, 4)
                  }
              }
            }
          } else {
            const y0 = y + .95, y1 = y + min(2.4, st - .35);
            if (rec.frames) surround(e, m, ww, y0, y1, rec.trim);
            panelOn(e, m - ww / 2, m + ww / 2, y0, y1, .04, blindCell);
            if (fine) {
              slab(e, m - ww / 2 - .12, m + ww / 2 + .12, y0 - .12, .08, 0, .16, trim);
              if (!rec.old && r1 > .9) {
                // Split air conditioner under the window.
                const [px, , pz] = e.pt(m + .1, 0, .2);
                localFrame(px, pz, atan2(e.v, e.u), () => box(0, y0 - .85, 0, .78, .52, .26, 0xe8e8e4))
              }
            }
          }
        }
      }
    }
    // Rooftops: lift and stair housings, water tanks and aerials.
    if (!detail) return;
    if (!rec.tiled && !rec.roofed && floors >= 3 && rec.entrance) {
      const e = rec.entrance, [x, , z] = e.pt(e.d * .5, 0, -3.2);
      if (insideRing(x, z, p)) {
        const a = atan2(e.v, e.u);
        box(x, top, z, 2.6, 2.4, 2.4, wall, a);
        box(x, top + 2.4, z, 2.8, .12, 2.6, trim, a);
        if (rnd() < .6) cylinder(x + 1.6 * cos(a), z + 1.6 * sin(a), top, .55, 1.1, 0xeeeeea, 9);
        if (rnd() < .5) {
          cylinder(x - cos(a), z - sin(a), top + 2.5, .03, 3, 0x6a6d6c, 4);
          box(x - cos(a), top + 4.7, z - sin(a), 1.2, .03, .03, 0x6a6d6c, a)
        }
        if (fine && rnd() < .4) {
          const [sx, , sz] = e.pt(e.d * .25, 0, -1.6);
          if (insideRing(sx, sz, p)) box(sx, top, sz, 1.6, .9, .8, 0x5f7283, a + .5)
        }
      }
    }
  }
  for (const rec of homes) if (!rec.skip) site(rec.cx, rec.cz, detail => hub.ownFronts?.has(rec.p) || house(rec, detail));
  const homesByP = new Set(homes.map(r => r.p));
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (homesByP.has(p)) return;
    return cadastral(h, p, detail, style)
  };

  // ======================================================== Plaza Alta ==
  // Frame of the 1930 layout (Emilio Morillas): u east along the north row,
  // v south. The fountain (OSM 268417897) is the origin. The strip between
  // u = -26 and the church front is the raised atrium of La Palma.
  const PA = [-649.2, -129.6], PA_A = -.33, PCA = cos(PA_A), PSA = sin(PA_A);
  const PW = (u, v) => [PA[0] + u * PCA - v * PSA, PA[1] + u * PSA + v * PCA];
  const PL = (x, z) => [(x - PA[0]) * PCA + (z - PA[1]) * PSA, -(x - PA[0]) * PSA + (z - PA[1]) * PCA];
  const FY = G(...PA);
  const BENCHES = [];
  for (let k = 0; k < 8; k++) {
    const t = PI / 8 + k * PI / 4;
    BENCHES.push([15 * cos(t), 21.5 * sin(t)])
  }
  const PALMS = [[-9, -26, 'w'], [9, -26, 'w'], [-9, 25.2, 'w'], [9, 25.2, 'w'], [17.6, -11, 'p'], [17, 11, 'p'],
    [-20, -8.5, 'p'], [-20, 11, 'p'], [-23.6, -25.6, 'w'], [-23.6, 24.6, 'w']];
  // The balustrade leaves a lane all round, wide enough for a car, between it
  // and the frontages (at v = -36 and 36.5) or the edge of the carriageway.
  // The side of the church stays open.
  const RAIL_N = -29.2, RAIL_S = 28.2, RAIL_E0 = 20.9, RAIL_E1 = 19.1, RAIL_W = -26;
  const TILED = [[-17, RAIL_N + 1.7, 0], [17, RAIL_N + 1.7, 0], [-17, RAIL_S - 1.7, PI], [16.4, RAIL_S - 1.7, PI], [19, -16, PI / 2], [18, 16, PI / 2]];
  // Balustrade runs (local), with openings at the corners and mid-sides.
  const BAL = [[[RAIL_W, RAIL_N], [RAIL_E0, RAIL_N]], [[RAIL_E0, RAIL_N], [RAIL_E1, RAIL_S]], [[RAIL_E1, RAIL_S], [RAIL_W, RAIL_S]]];
  const OPEN = [[0, RAIL_N, 2.6], [20, 0, 2.6], [0, RAIL_S, 2.6], [RAIL_E0, RAIL_N, 3.2], [RAIL_E1, RAIL_S, 3.2]];
  const opening = (u, v) => OPEN.some(([a, b, r]) => hypot(u - a, v - b) < r);

  function paintPlaza(c, detail) {
    c.save();
    c.beginPath();
    for (const [x, z] of PLAZA) c.lineTo(x, z);
    c.closePath();
    // Granite slabs in the lane round the square, brick inside.
    c.fillStyle = '#c6bfb1';
    c.fill();
    c.clip();
    c.translate(...PA);
    c.rotate(PA_A);
    if (detail) {
      c.strokeStyle = '#aea69780';
      c.lineWidth = .05;
      c.beginPath();
      for (let u = -40; u < 30; u += .9) {
        c.moveTo(u, -40);
        c.lineTo(u, 40)
      }
      for (let v = -40; v < 40; v += .9) {
        c.moveTo(-40, v);
        c.lineTo(30, v)
      }
      c.stroke()
    }
    const inner = () => {
      c.beginPath();
      c.moveTo(RAIL_W, RAIL_N);
      c.lineTo(RAIL_E0, RAIL_N);
      c.lineTo(RAIL_E1, RAIL_S);
      c.lineTo(RAIL_W, RAIL_S);
      c.closePath()
    };
    inner();
    c.fillStyle = '#cfa98d';
    c.fill();
    c.strokeStyle = '#a59c8c';
    c.lineWidth = 1.1;
    c.stroke();
    // Atrium of La Palma in pale stone.
    c.fillStyle = '#d9cfbd';
    c.fillRect(-60, -40, 33.5, 80);
    c.fillStyle = '#efe7d6';
    c.fillRect(-26.9, -40, .9, 80);
    c.save();
    inner();
    c.clip();
    if (detail) {
      c.strokeStyle = '#b8907480';
      c.lineWidth = .04;
      c.beginPath();
      for (let u = -26; u < 30; u += .6) {
        c.moveTo(u, -40);
        c.lineTo(u, 40)
      }
      for (let v = -40; v < 40; v += .6) {
        c.moveTo(-26, v);
        c.lineTo(30, v)
      }
      c.stroke()
    }
    // Eight radial bands of white stone from the fountain to the openings.
    c.strokeStyle = '#eadfca';
    c.lineWidth = 1.5;
    c.beginPath();
    for (const [u, v] of [[0, RAIL_N], [21, 0], [0, RAIL_S], [RAIL_E0, RAIL_N], [RAIL_E1, RAIL_S], [RAIL_W, 0], [RAIL_W, RAIL_N], [RAIL_W, RAIL_S]]) {
      c.moveTo(0, 0);
      c.lineTo(u, v)
    }
    c.stroke();
    // Border band inside the balustrade.
    c.strokeStyle = '#a9826b';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(RAIL_W, RAIL_N + 1.1);
    c.lineTo(RAIL_E0 - 1.2, RAIL_N + 1.1);
    c.lineTo(RAIL_E1 - 1.1, RAIL_S - 1.1);
    c.lineTo(RAIL_W, RAIL_S - 1.1);
    c.stroke();
    for (const [r, col] of [[9, '#eadfca'], [8.1, '#b58c73'], [7.3, '#d9cbb3']]) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, r, 0, PI * 2);
      c.fill()
    }
    for (const [u, v] of BENCHES) {
      c.fillStyle = '#eadfca';
      c.beginPath();
      c.arc(u, v, 3.3, 0, PI * 2);
      c.fill();
      c.fillStyle = '#b58c73';
      c.beginPath();
      c.arc(u, v, 2.7, 0, PI * 2);
      c.fill()
    }
    for (const [u, v] of PALMS) {
      c.fillStyle = '#6a5a44';
      c.beginPath();
      c.arc(u, v, .9, 0, PI * 2);
      c.fill()
    }
    c.restore();
    c.restore()
  }
  // Ground paint for the centre: plazas and the pavement of the pedestrian streets.
  const MERCED = [[-711.4, -267.9], [-694.7, -272.2], [-694.3, -270.5], [-691.8, -258.4], [-706.9, -255.6], [-708.1, -255.3]];
  const ISIDRO = [[-940.0, -80.1], [-936.9, -72.0], [-934.1, -64.8], [-912.3, -73.1], [-915.3, -80.7], [-918.2, -88.4]];
  const CONSTITUCION = [[-732.1, -113.2], [-719.6, -115.0], [-715.5, -90.9], [-727.6, -89.3], [-729.7, -89.0]];
  const fillRing = (c, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, z] of r) c.lineTo(x, z);
    c.closePath();
    c.fill()
  };
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > -440 || x + 120 < -1160 || z > 60 || z + 120 < -300) return;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    // Granite-grey slabs with a central drainage line on the walkways.
    for (const line of walkways) {
      c.beginPath();
      for (const [a, b] of line) c.lineTo(a, b);
      c.strokeStyle = '#c3bdb2';
      c.lineWidth = 8.5;
      c.stroke();
      c.strokeStyle = '#b1aa9e';
      c.lineWidth = .12;
      c.stroke()
    }
    fillRing(c, MERCED, '#cdbfa8');
    fillRing(c, CONSTITUCION, '#d6ccba');
    fillRing(c, ISIDRO, '#d1c2a4');
    c.fillStyle = '#b39a7a';
    c.beginPath();
    c.arc(-926.1, -76.3, 3.3, 0, PI * 2);
    c.fill();
    c.restore();
    if (x < -580 && x + 120 > -700 && z < -80 && z + 120 > -175) paintPlaza(c, detail)
  };

  // Octagonal lantern with a dark cap, shared by the fountain and the lamps.
  const IRON = 0x1e2524;
  function lantern(x, y, z, s = 1) {
    cylinder(x, z, y, .1 * s, .1 * s, IRON, 6);
    cylinder(x, z, y + .1 * s, .2 * s, .5 * s, 0xf3e8bd, 6);
    cylinder(x, z, y + .6 * s, .26 * s, .07 * s, IRON, 6);
    cylinder(x, z, y + .67 * s, .15 * s, .13 * s, IRON, 6);
    cylinder(x, z, y + .8 * s, .035 * s, .2 * s, IRON, 4)
  }
  // Seville-tile fountain of 1930: a square tiled tower with five lanterns in
  // an octagonal basin, ringed by a clipped hedge and a low iron railing.
  function fountain(detail) {
    const [x, z] = PA, y = FY;
    const oct = (r, h, i) => [x + r * cos(i * PI / 4 + PA_A + PI / 8), h, z + r * sin(i * PI / 4 + PA_A + PI / 8)];
    for (let i = 0; i < 8; i++) {
      const j = i + 1, f = .84 + .2 * cos(i * PI / 4 - .4);
      // basin wall, rim and water
      quad(oct(4.7, y - .5, i), oct(4.7, y - .5, j), oct(4.7, y + .52, j), oct(4.7, y + .52, i), 0xd9cfb6, f);
      quad(oct(4.15, y + .52, i), oct(4.15, y + .52, j), oct(4.7, y + .52, j), oct(4.7, y + .52, i), 0xe8dfc8, 1.1);
      quad(oct(4.15, y + .3, i), oct(4.15, y + .3, j), oct(4.15, y + .52, j), oct(4.15, y + .52, i), 0x9d937c, f);
      tq([x, y + .4, z], oct(4.15, y + .4, i), oct(4.15, y + .4, j), [x, y + .4, z], CELL.water, 1);
      // hedge
      tq(oct(6.55, y - .3, i), oct(6.55, y - .3, j), oct(6.55, y + .72, j), oct(6.55, y + .72, i), CELL.hedge, f, 0, 4, 0, 1);
      tq(oct(5.15, y + .72, i), oct(5.15, y + .72, j), oct(6.55, y + .72, j), oct(6.55, y + .72, i), CELL.hedge, 1.15, 0, 4, 0, 1);
      tq(oct(5.15, y - .3, j), oct(5.15, y - .3, i), oct(5.15, y + .72, i), oct(5.15, y + .72, j), CELL.hedge, f * .85, 0, 3, 0, 1);
      quad(oct(4.7, y + .06, i), oct(4.7, y + .06, j), oct(5.15, y + .06, j), oct(5.15, y + .06, i), 0x6a5a44, 1);
      // railing
      if (detail) {
        for (const h of [.14, .78])
          quad(oct(6.95, y + h, i), oct(6.95, y + h, j), oct(6.95, y + h + .05, j), oct(6.95, y + h + .05, i), IRON, 1);
        const A = oct(6.95, 0, i), B = oct(6.95, 0, j), n = low ? 6 : 14;
        for (let k = 0; k < n; k++) {
          const t = k / n, post = k === 0;
          box(A[0] + (B[0] - A[0]) * t, y - .2, A[2] + (B[2] - A[2]) * t, post ? .08 : .025, post ? 1.15 : 1.02, post ? .08 : .025, IRON)
        }
      }
    }
    // Tower in three diminishing stages, each faced with painted tile.
    let h = y - .2;
    for (const [w, H, cap] of [[2.7, 1.5, 0x4f4526], [2.05, 2.35, 0x5d5130], [1.5, 1.35, 0x4f4526]]) {
      frame(x, z, PA_A, () => {
        box(0, h, 0, w, H, w, 0x6d5a2a);
        for (let q = 0; q < 4; q++) {
          const c = cos(q * PI / 2), s = sin(q * PI / 2), r = w / 2 + .012, e = w / 2 - .06;
          tq([c * -e - s * r, h + .08, s * -e + c * r], [c * e - s * r, h + .08, s * e + c * r],
            [c * e - s * r, h + H - .08, s * e + c * r], [c * -e - s * r, h + H - .08, s * -e + c * r],
            CELL.fountainTile, [1, .82, .9, 1.02][q])
        }
        box(0, h + H, 0, w + .34, .2, w + .34, cap);
        box(0, h + H + .2, 0, w + .16, .1, w + .16, 0xb8933c)
      });
      h += H + .3
    }
    cylinder(x, z, h, .3, .35, 0x4f4526, 8);
    lantern(x, h + .35, z, 1.25);
    for (let q = 0; q < 4; q++) {
      const t = PA_A + q * PI / 2 + PI / 4, c = cos(t), s = sin(t);
      box(x + c * 1.45, y + 4.15, z + s * 1.45, 1.25, .07, .07, IRON, t);
      if (detail) box(x + c * 1.3, y + 3.85, z + s * 1.3, .8, .05, .05, IRON, t);
      lantern(x + c * 2.02, y + 4.2, z + s * 2.02);
      // green ceramic frogs spouting into the basin
      if (detail) blob(x + c * 3.95, y + .68, z + s * 3.95, .2, .17, .2, 0x3f7d3a, 6)
    }
    if (detail) {
      const jet = 0xd6e9ec;
      for (let q = 0; q < 4; q++) {
        const t = PA_A + q * PI / 2 + PI / 4, c = cos(t), s = sin(t);
        const P = (r, h, o) => [x + c * r - s * o, h, z + s * r + c * o];
        for (let k = 0; k < 5; k++) {
          const a = k / 5, b = (k + 1) / 5, H = u => y + .7 + 1.7 * u * (1 - u) - .28 * u;
          quad(P(3.85 - 2 * a, H(a), -.035), P(3.85 - 2 * a, H(a), .035), P(3.85 - 2 * b, H(b), .035), P(3.85 - 2 * b, H(b), -.035), jet, 1.1)
        }
      }
    }
  }
  site(...PA, detail => fountain(detail));
  solidCircle(...PA, 7.05);

  // Round tiled benches: four carry a five-lantern lamp on a tiled pedestal,
  // four circle a clipped orange tree.
  function roundBench(u, v, lamp, detail) {
    const [x, z] = PW(u, v), y = G(x, z) - .02, n = detail ? 20 : 10;
    const at = (r, h, i) => [x + r * cos(i * 2 * PI / n), h, z + r * sin(i * 2 * PI / n)];
    const R = lamp ? 1.65 : 1.85, r = lamp ? .72 : 1.05;
    for (let i = 0; i < n; i++) {
      const f = .84 + .2 * cos(i * 2 * PI / n - .8);
      tq(at(R, y - .3, i), at(R, y - .3, i + 1), at(R, y + .42, i + 1), at(R, y + .42, i), CELL.triana, f, 0, 1, 0, .45);
      quad(at(r, y + .44, i), at(r, y + .44, i + 1), at(R + .07, y + .44, i + 1), at(R + .07, y + .44, i), 0xe0b552, 1.06);
      quad(at(R + .07, y + .36, i), at(R + .07, y + .36, i + 1), at(R + .07, y + .44, i + 1), at(R + .07, y + .44, i), 0x2a5b94, f);
      tq(at(r, y + .44, i), at(r, y + .44, i + 1), at(r, y + 1.02, i + 1), at(r, y + 1.02, i), lamp ? CELL.fountainTile : CELL.cenefa, f, 0, 1, 0, 1);
      quad(at(r - .15, y + 1.02, i), at(r - .15, y + 1.02, i + 1), at(r + .07, y + 1.02, i + 1), at(r + .07, y + 1.02, i), 0x2a5b94, 1.1)
    }
    disc(x, y + .98, z, r - .12, r - .12, lamp ? 0x4f4526 : 0x6a5a44, n);
    if (!lamp) return;
    frame(x, z, PA_A, () => {
      box(0, y + .9, 0, .72, 1.05, .72, 0x6d5a2a);
      for (let q = 0; q < 4; q++) {
        const c = cos(q * PI / 2), s = sin(q * PI / 2), R = .372, e = .33;
        tq([c * -e - s * R, y + 1.05, s * -e + c * R], [c * e - s * R, y + 1.05, s * e + c * R],
          [c * e - s * R, y + 1.85, s * e + c * R], [c * -e - s * R, y + 1.85, s * -e + c * R], CELL.fountainTile, [1, .82, .9, 1.02][q])
      }
      box(0, y + 1.95, 0, .9, .14, .9, 0x4f4526)
    });
    cylinder(x, z, y + 2.09, .09, 2.75, IRON, 8);
    lantern(x, y + 4.84, z);
    for (let k = 0; k < 4; k++) {
      const t = PA_A + k * PI / 2;
      box(x + .38 * cos(t), y + 4.05, z + .38 * sin(t), .78, .06, .06, IRON, t);
      lantern(x + .75 * cos(t), y + 4.1, z + .75 * sin(t), .88)
    }
  }
  BENCHES.forEach(([u, v], k) => {
    const [x, z] = PW(u, v), lamp = k % 2 === 1;
    site(x, z, detail => roundBench(u, v, lamp, detail));
    if (!lamp) add(x, z, detail => grove(x, z, true, .95, detail));
    solidCircle(x, z, lamp ? 1.75 : 1.95)
  });

  // Turned baluster: a square profile in four stages, blue at the neck.
  function baluster(x, y, z, a) {
    const c = cos(a), s = sin(a), at = (r, h, k) => {
      const u = [-r, r, r, -r][k & 3], v = [-r, -r, r, r][k & 3];
      return [x + u * c - v * s, y + h, z + u * s + v * c]
    };
    for (const [r0, h0, r1, h1, tone] of [[.05, 0, .095, .2, 0xf4efe4], [.095, .2, .05, .4, 0xf4efe4], [.05, .4, .06, .6, 0x2a5b94]])
      for (let k = 0; k < 4; k++) quad(at(r0, h0, k), at(r0, h0, k + 1), at(r1, h1, k + 1), at(r1, h1, k), tone, [.7, .85, 1, .8][k])
  }

  // Ceramic balustrade: tiled piers, glazed balusters and a tiled coping.
  function balustrade(detail) {
    for (const [A, B] of BAL) {
      const L = hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 2.7);
      const du = (B[0] - A[0]) / L, dv = (B[1] - A[1]) / L;
      const toW = (s, o) => PW(A[0] + du * s - dv * o, A[1] + dv * s + du * o);
      for (let k = 0; k <= n; k++) {
        const s = k * L / n, [u, v] = [A[0] + du * s, A[1] + dv * s];
        const pierOpen = opening(u, v) && opening(A[0] + du * (s + .8), A[1] + dv * (s + .8)) && opening(A[0] + du * (s - .8), A[1] + dv * (s - .8));
        const [x, z] = toW(s, 0), y = G(x, z);
        const ang = atan2(...(() => { const [x2, z2] = toW(s + 1, 0); return [z2 - z, x2 - x] })());
        if (!pierOpen) {
          box(x, y - .4, z, .5, 1.5, .5, 0xf1ece0, ang);
          box(x, y + 1.1, z, .6, .1, .6, 0x2a5b94, ang);
          if (detail) {
            frame(x, z, ang, () => {
              for (let q = 0; q < 4; q++) localFrame(0, 0, q * PI / 2, () => tp(0, y + .2, .255, .42, .72, CELL.triana))
            });
            blob(x, y + 1.36, z, .17, .17, .17, 0xe0b552, 7)
          }
        }
        if (k === n) continue;
        const s1 = (k + 1) * L / n, mid = (s + s1) / 2, um = A[0] + du * mid, vm = A[1] + dv * mid;
        if (opening(um, vm)) continue;
        const [x0, z0] = toW(s + .25, 0), [x1, z1] = toW(s1 - .25, 0);
        const y0 = G(x0, z0), y1 = G(x1, z1);
        const nx = -(z1 - z0) / hypot(x1 - x0, z1 - z0) * .16, nz = (x1 - x0) / hypot(x1 - x0, z1 - z0) * .16;
        for (const sd of [1, -1]) {
          quad([x0 + nx * sd, y0 - .4, z0 + nz * sd], [x1 + nx * sd, y1 - .4, z1 + nz * sd], [x1 + nx * sd, y1 + .22, z1 + nz * sd],
            [x0 + nx * sd, y0 + .22, z0 + nz * sd], 0xece5d5, sd > 0 ? .95 : .82);
          tq([x0 + nx * sd * 1.15, y0 + .82, z0 + nz * sd * 1.15], [x1 + nx * sd * 1.15, y1 + .82, z1 + nz * sd * 1.15],
            [x1 + nx * sd * 1.15, y1 + .98, z1 + nz * sd * 1.15], [x0 + nx * sd * 1.15, y0 + .98, z0 + nz * sd * 1.15], CELL.cenefa, .95, 0, 2, 0, .25)
        }
        quad([x0 + nx * 1.2, y0 + .98, z0 + nz * 1.2], [x1 + nx * 1.2, y1 + .98, z1 + nz * 1.2], [x1 - nx * 1.2, y1 + .98, z1 - nz * 1.2],
          [x0 - nx * 1.2, y0 + .98, z0 - nz * 1.2], 0xf1ece0, 1.1);
        const count = detail ? 6 : 0;
        for (let b = 0; b < count; b++) {
          const t = (b + .5) / count, bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t, by = y0 + (y1 - y0) * t;
          if (low) box(bx, by + .22, bz, .14, .6, .14, 0xf4efe4, ang);
          else {
            baluster(bx, by + .22, bz, ang)
          }
        }
      }
    }
  }
  site(...PW(0, 0), detail => balustrade(detail));
  for (const [A, B] of BAL) {
    // Pier collisions follow the drawing loop above.
    const L = hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 2.7);
    for (let k = 0; k <= n; k++) {
      const u = A[0] + (B[0] - A[0]) * k / n, v = A[1] + (B[1] - A[1]) * k / n;
      if (!opening(u, v)) solidCircle(...PW(u, v), .32);
      if (k === n) continue;
      const s0 = k * L / n + .25, s1 = (k + 1) * L / n - .25, du = (B[0] - A[0]) / L, dv = (B[1] - A[1]) / L;
      if (opening(A[0] + du * (s0 + s1) / 2, A[1] + dv * (s0 + s1) / 2)) continue;
      localObstacle([...PW(A[0] + du * s0, A[1] + dv * s0), ...PW(A[0] + du * s1, A[1] + dv * s1)])
    }
  }

  // Tiled benches against the balustrade, facing the fountain.
  function tiledBench(u, v, r) {
    const [x, z] = PW(u, v), y = G(x, z);
    frame(x, z, PA_A + r, () => {
      box(0, y - .3, 0, 3.4, .75, .62, 0xf1ece0);
      tp(0, y - .02, .315, 3.3, .42, CELL.cenefa);
      box(0, y + .44, -.02, 3.5, .06, .7, 0xe0b552);
      box(0, y + .44, -.3, 3.4, .78, .16, 0xf1ece0);
      tp(-.85, y + .52, -.215, 1.6, .62, CELL.bench);
      tp(.85, y + .52, -.215, 1.6, .62, CELL.bench);
      for (const s of [-1, 1]) {
        box(s * 1.75, y - .3, -.1, .2, 1.5, .8, 0xf1ece0);
        box(s * 1.75, y + 1.2, -.1, .26, .08, .86, 0x2a5b94)
      }
      box(0, y + 1.22, -.3, 3.3, .08, .24, 0x2a5b94);
      tq([1.65, y + .5, -.385], [-1.65, y + .5, -.385], [-1.65, y + 1.18, -.385], [1.65, y + 1.18, -.385], CELL.cenefa, .9, 0, 4, 0, 1)
    })
  }
  for (const [u, v, r] of TILED) {
    const [x, z] = PW(u, v);
    site(x, z, () => tiledBench(u, v, r));
    solidBox(x, z, 3.6, .9, PA_A + r)
  }
  for (const [u, v, k] of PALMS) {
    const [x, z] = PW(u, v), seed = floor(u * 31 + v * 7);
    add(x, z, detail => {
      const rnd = generator(seed);
      if (k === 'w') fanPalm(x, z, 13 + 3 * rnd(), rnd() * 6.28, 1.05);
      else palm(x, z, 6.4 + .8 * rnd());
      if (detail) box(x, -.1, z, 1.7, .14, 1.7, 0x8c7f6c, PA_A)
    });
    solidCircle(x, z, .45)
  }
  // Ruta de Paco de Lucía information panel (OSM 5321030509).
  add(-689, -145.3, detail => localFrame(-689, -145.3, PA_A + PI / 2, () => {
    box(0, -.1, 0, .9, .1, .5, 0x8a8f8f);
    for (const s of [-.38, .38]) box(s, 0, 0, .06, 1.1, .06, 0x2f3436);
    box(0, .85, 0, 1, .7, .06, 0x2f3436);
    if (detail) box(0, .9, .035, .9, .6, .01, 0xd8cba8)
  }));
  solidBox(-689, -145.3, 1, .5, PA_A + PI / 2);

  // ============================================ Nuestra Señora de la Palma ==
  // 1723-1738, tower 1791-1829 (Isidro Casaus), 150 ft. Five naves under Arab
  // tile, whitewashed walls with ashlar and brick, portal between curved
  // buttresses, niche of the Virgin and an oval oculus. Frame: origin at the
  // middle of the front (OSM 268417896), +x towards the north end, +z out to
  // the square. The 1962 parish halls by Pedro Pérez-Blanco fill the south.
  const LP = [-683.7, -110.05, -1.738];
  const PALMA_RING = [[-719.6, -115.0], [-685.5, -120.7], [-681.9, -99.4], [-677.2, -95.4], [-677.5, -92.3], [-726, -69.2],
    [-727.6, -89.3], [-715.5, -90.9]];
  const white = 0xf6f2e8, ashlar = 0xcdb48b, darkAshlar = 0xb69c74, brick = 0xa9573d;
  // Pitched roof between two lines along z, from eave height e to ridge r.
  function pitch(x0, x1, xr, z0, z1, e, r, color) {
    quad([x0, e, z0], [x0, e, z1], [xr, r, z1], [xr, r, z0], color, x0 < xr ? .86 : 1.04);
    if (x1 !== xr) quad([x1, e, z1], [x1, e, z0], [xr, r, z0], [xr, r, z1], color, x1 > xr ? 1.04 : .86)
  }
  function tileRoof(x0, x1, xr, z0, z1, e, r) {
    tq([x0, e, z0], [x0, e, z1], [xr, r, z1], [xr, r, z0], CELL.tile, .86, 0, 12, 0, 3);
    if (x1 !== xr) tq([x1, e, z1], [x1, e, z0], [xr, r, z0], [xr, r, z1], CELL.tile, 1.02, 0, 12, 0, 3)
  }
  function palma(detail) {
    const F = G(LP[0], LP[1]) + .05;
    const fine = detail && !low;
    frame(LP[0], LP[1], LP[2], () => {
      const Y = y => F + y;
      // Bodies of the naves, set into the rising ground behind.
      box(0, F - 1.5, -17.3, 21.6, 1.5 + 8.2, 34.6, white);
      box(0, F - 1.5, -17.6, 14.6, 1.5 + 10.8, 34, white);
      box(0, F - 1.5, -17.8, 7.6, 1.5 + 13.6, 33.6, white);
      // Arab-tile roofs: outer naves, middle naves, central nave.
      for (const s of [-1, 1]) {
        tileRoof(s * 10.95, s * 7.3, s * 7.3, -.2, -34.7, Y(8.1), Y(9.4));
        tileRoof(s * 7.45, s * 3.8, s * 3.8, -.4, -34.3, Y(10.7), Y(12.4))
      }
      tileRoof(-3.95, 3.95, 0, -.6, -34, Y(13.5), Y(16.2));
      tileRoof(3.95, -3.95, 0, -.6, -34, Y(13.5), Y(16.2));
      // Crossing: octagonal drum and tiled cap over the dome on pendentives.
      const cz = -24;
      for (let i = 0; i < 8; i++) {
        const a0 = i * PI / 4 + PI / 8, a1 = a0 + PI / 4, r = 4.3;
        const A = [r * cos(a0), 0, cz + r * sin(a0)], B = [r * cos(a1), 0, cz + r * sin(a1)];
        quad([A[0], Y(13.4), A[2]], [B[0], Y(13.4), B[2]], [B[0], Y(17.2), B[2]], [A[0], Y(17.2), A[2]], white, .85 + .2 * cos(a0 - .6));
        tq([A[0] * 1.06, Y(17.15), A[2] + (A[2] - cz) * .06], [B[0] * 1.06, Y(17.15), B[2] + (B[2] - cz) * .06],
          [0, Y(20.3), cz], [0, Y(20.3), cz], CELL.tile, .85 + .2 * cos(a0 - .6), 0, 3, 0, 1);
        if (detail) {
          const m = [(A[0] + B[0]) / 2 * 1.005, (A[2] + B[2]) / 2], o = [(m[0]) / r, (m[1] - cz) / r];
          tq([m[0] - o[1] * .45, Y(14.6), m[1] + o[0] * .45], [m[0] + o[1] * .45, Y(14.6), m[1] - o[0] * .45],
            [m[0] + o[1] * .45, Y(16.2), m[1] - o[0] * .45], [m[0] - o[1] * .45, Y(16.2), m[1] + o[0] * .45], CELL.belfry, 1)
        }
      }
      cylinder(0, cz, Y(17.1), 4.5, .14, ashlar, 8);
      cylinder(0, cz, Y(20.2), .45, .9, white, 8);
      blob(0, Y(21.4), cz, .35, .4, .35, white, 7);
      cross(0, cz, Y(21.7));
      // Front: lateral bodies, curved buttresses and the central frontispiece.
      for (const s of [-1, 1]) {
        box(s * 8.2, F - .6, .05, 5.2, 9.9, .5, white);
        box(s * 8.2, Y(9.2), .15, 5.4, .3, .7, ashlar);
        if (detail) {
          // ventanucos
          tp(s * 8.2, Y(5.4), .32, .7, 1.1, CELL.belfry);
          box(s * 8.2, Y(5.25), .3, 1.1, .16, .2, ashlar);
          tp(s * 8.2, Y(1.2), .32, 1.1, 2.2, CELL.reja, .9)
        }
        // Buttress with a quarter-round top.
        const bx = s * 5.1;
        box(bx, F - .6, .35, 1.1, 10.4, 1.4, white);
        for (let k = 0; k < 6; k++) {
          const a0 = k * PI / 12, a1 = (k + 1) * PI / 12, R = 1.4;
          const za = .35 - .7 + R * cos(a0), zb = .35 - .7 + R * cos(a1);
          const ya = Y(9.8) + R * sin(a0), yb = Y(9.8) + R * sin(a1);
          quad([bx - .55, ya, za], [bx + .55, ya, za], [bx + .55, yb, zb], [bx - .55, yb, zb], white, 1.05);
          quad([bx - .55, ya, za], [bx - .55, yb, zb], [bx - .55, Y(9.8), -.35], [bx - .55, Y(9.8), -.35], white, .85);
          quad([bx + .55, yb, zb], [bx + .55, ya, za], [bx + .55, Y(9.8), -.35], [bx + .55, Y(9.8), -.35], white, .85)
        }
        box(bx, Y(11.15), -.35, 1.1, 2.2, .3, white)
      }
      box(0, F - .6, .1, 9.1, 15.9, .5, white);
      // Stepped, curved crest of the frontispiece.
      for (let k = 0; k < 10; k++) {
        const a = -4.55 + 9.1 * k / 10, b = a + .91, h = t => 1.6 * Math.pow(cos(t / 4.55 * PI / 2), .8);
        quad([a, Y(15.3), .35], [b, Y(15.3), .35], [b, Y(15.3) + h(b), .35], [a, Y(15.3) + h(a), .35], white, 1);
        quad([a, Y(15.3) + h(a), .35], [b, Y(15.3) + h(b), .35], [b, Y(15.3) + h(b) + .22, .45], [a, Y(15.3) + h(a) + .22, .45], ashlar, 1.1)
      }
      box(0, Y(16.9), .25, 1, 1.1, .4, ashlar);
      cross(0, .25, Y(17.9));
      box(0, Y(15), .28, 9.5, .32, .7, ashlar);
      // Oval oculus in ashlar.
      tp(0, Y(12.2), .36, 2.6, 2.1, CELL.oculus);
      // Classical portal: pilasters on bases with pinnacles, radial lintel,
      // entablature, then the brick-pilastered niche of the Virgin.
      tp(0, Y(0), .36, 4.6, 6.6, CELL.ashlar, .95);
      tp(0, F + .02, .42, 2.5, 4.4, CELL.churchDoor);
      for (const s of [-1, 1]) {
        box(s * 1.85, F - .2, .55, 1.05, .9, .6, darkAshlar);
        box(s * 1.85, Y(.7), .55, .78, 5.4, .45, ashlar);
        box(s * 1.85, Y(6.1), .55, 1, .3, .62, darkAshlar);
        blob(s * 1.85, Y(6.85), .55, .22, .5, .22, ashlar, 6);
        // dovelas of the lintel
        for (let k = 0; k < 4; k++) box(s * (.3 + k * .32), Y(4.4) + k * .04, .48, .3, .7, .2, k % 2 ? ashlar : darkAshlar, s * k * .06)
      }
      box(0, Y(4.4), .5, .5, .85, .3, darkAshlar);
      box(0, Y(5.3), .55, 4.8, .55, .55, ashlar);
      box(0, Y(5.85), .6, 5.1, .22, .7, darkAshlar);
      tp(0, Y(6.2), .4, 2.2, 3.4, CELL.brick);
      tp(0, Y(6.5), .45, 1.3, 2.6, CELL.niche);
      for (const s of [-1, 1]) box(s * .95, Y(6.2), .45, .3, 3.3, .2, brick);
      box(0, Y(9.6), .45, 2.6, .25, .5, ashlar);
      // Steps of the atrium.
      box(0, F - .5, 1.6, 6.5, .62, 1.2, 0xd1c7b4);
      box(0, F - .5, 2.4, 7.3, .46, 1, 0xd8cebb);

      // ------------------------------------------------------- tower --
      const tx = -15.1, tz = .1, w = 7.6;
      box(tx, F - .8, tz, w, 5.3, w, ashlar);
      if (detail) for (let s = 0; s < 4; s++) frame(tx, tz, s * PI / 2, () => {
        tp(0, F - .3, w / 2 + .01, w, 4.8, CELL.ashlar, .95)
      });
      box(tx, Y(4.5), tz, w + .3, .35, w + .3, darkAshlar);
      box(tx, Y(4.85), tz, w - .3, 19, w - .3, white);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(tx + a * (w / 2 - .5), Y(4.85), tz + b * (w / 2 - .5), 1.05, 19, 1.05, ashlar);
      for (const y of [13.6, 23.5]) {
        box(tx, Y(y), tz, w + .2, .35, w + .2, ashlar);
        box(tx, Y(y + .35), tz, w - .1, .2, w - .1, darkAshlar)
      }
      // Three whitewashed bays on each face: windows and a balcony.
      for (let s = 0; s < 4; s++) frame(tx, tz, s * PI / 2, () => {
        const o = w / 2 - .14 + .01;
        if (s !== 3) {
          tp(0, Y(7.6), o, 1.1, 2.2, CELL.oldShut, .9);
          box(0, Y(7.45), o, 1.5, .15, .3, ashlar);
          tp(0, Y(15.2), o, 1.2, 2.6, CELL.doorOld, .9);
          if (detail) {
            box(0, Y(15.05), o + .3, 1.9, .16, .65, ashlar);
            front([-.9, Y(15.2), o + .6], [.9, Y(15.2), o + .6], [.9, Y(16.15), o + .6], [-.9, Y(16.15), o + .6], 64, 2, 1, 1)
          }
          // Clock dials (three, Graham movement).
          tp(0, Y(20.2), o + .02, 2.1, 2.1, CELL.clock)
        }
        tp(0, Y(10.6), o, .9, 1.6, CELL.belfry, .9)
      });
      // Belfry: chamfered body with arched openings and windows on the
      // chamfers, cornice, dome and bulbous lantern.
      const bw = w - .9, ch = 1.4;
      const oct = [];
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2;
        const p = (u, v) => [tx + u * cos(a) - v * sin(a), tz + u * sin(a) + v * cos(a)];
        oct.push(p(-bw / 2 + ch, bw / 2), p(bw / 2 - ch, bw / 2))
      }
      const by0 = Y(23.9), by1 = Y(30.6);
      for (let i = 0; i < 8; i++) {
        const A = oct[i], B = oct[(i + 1) % 8], main = i % 2 === 0;
        quad([A[0], by0, A[1]], [B[0], by0, B[1]], [B[0], by1, B[1]], [A[0], by1, A[1]], main ? white : ashlar, .82 + .22 * cos(i * PI / 4 - .6));
        const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L = hypot(B[0] - A[0], B[1] - A[1]);
        const dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, nx = dz, nz = -dx;
        const o = (t, y, r) => [M[0] + dx * t + nx * r, y, M[1] + dz * t + nz * r];
        const sgn = ((M[0] - tx) * nx + (M[1] - tz) * nz) > 0 ? 1 : -1;
        if (main) tq(o(-1.1, by0 + 1, .02 * sgn), o(1.1, by0 + 1, .02 * sgn), o(1.1, by0 + 5.2, .02 * sgn), o(-1.1, by0 + 5.2, .02 * sgn), CELL.bell, 1);
        else if (detail) tq(o(-.32, by0 + 2.6, .02 * sgn), o(.32, by0 + 2.6, .02 * sgn), o(.32, by0 + 3.8, .02 * sgn), o(-.32, by0 + 3.8, .02 * sgn), CELL.belfry, 1)
      }
      polygon(oct.flat(), by1, ashlar);
      cylinder(tx, tz, by1, bw / 2 + .35, .35, ashlar, 8);
      cylinder(tx, tz, by1 + .35, bw / 2 - .1, .5, white, 8);
      // Ribbed dome.
      let prev = null;
      for (let j = 0; j <= 5; j++) {
        const t = j / 5, r = (bw / 2 - .25) * cos(t * PI / 2) + .3, y = by1 + .85 + 3.3 * sin(t * PI / 2);
        const row = [];
        for (let i = 0; i < 8; i++) row.push([tx + r * cos(i * PI / 4 + PI / 8), y, tz + r * sin(i * PI / 4 + PI / 8)]);
        if (prev) for (let i = 0; i < 8; i++) quad(prev[i], prev[(i + 1) % 8], row[(i + 1) % 8], row[i], i % 2 ? 0xe9e1cf : 0xd9ccb1,
          .8 + .25 * cos(i * PI / 4 - .8));
        prev = row
      }
      const ly = by1 + 4.1;
      cylinder(tx, tz, ly, .85, 2.2, white, 8);
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + PI / 4;
        tq([tx + .87 * cos(a - .3), ly + .5, tz + .87 * sin(a - .3)], [tx + .87 * cos(a + .3), ly + .5, tz + .87 * sin(a + .3)],
          [tx + .87 * cos(a + .3), ly + 1.7, tz + .87 * sin(a + .3)], [tx + .87 * cos(a - .3), ly + 1.7, tz + .87 * sin(a - .3)], CELL.belfry, 1)
      }
      cylinder(tx, tz, ly + 2.2, 1.05, .22, ashlar, 8);
      blob(tx, ly + 3.15, tz, .85, .95, .85, 0xd9ccb1, 8);
      blob(tx, ly + 4.2, tz, .3, .35, .3, ashlar, 6);
      cylinder(tx, tz, ly + 4.4, .06, .5, 0x3a3631, 5);
      cross(tx, tz, ly + 4.8);

      // ------------------------------------------------ parish halls --
      // Raw concrete and brick planes stepping along Doctor Ventura Morón.
      const hall = [[-11.2, -3.9], [-19, -3.9], [-19, 3.2], [-33.2, -48.5], [-13.2, -46.7], [-13.6, -34.5],
        [-11.2, -34.5]];
      const hy = Y(8.6);
      for (const e of edges(hall)) {
        const n = max(1, Math.round(e.d / 4.2));
        for (let k = 0; k < n; k++) {
          const a = e.d * k / n, b = e.d * (k + 1) / n, conc = k % 2 === 0;
          tq(e.pt(a, F - 2, 0), e.pt(b, F - 2, 0), e.pt(b, hy, 0), e.pt(a, hy, 0), conc ? CELL.concrete : CELL.brick,
            e.light, 0, 1, 0, 2);
          if (detail && conc && e.d > 8) tq(e.pt(a + .6, Y(3.6), .04), e.pt(b - .6, Y(3.6), .04), e.pt(b - .6, Y(4.8), .04),
            e.pt(a + .6, Y(4.8), .04), CELL.glassBlock, e.light)
        }
        quad(e.pt(0, hy, .2), e.pt(e.d, hy, .2), e.pt(e.d, hy + .5, .2), e.pt(0, hy + .5, .2), 0xb3ada3, e.light)
      }
      // Paved deck with lanterns over the halls and the plant by the tower.
      roofDeck(hall.flat(), hy + .3, 0xc9bca9);
      for (let k = 0; k < 4; k++) {
        const z = -10.5 - k * 9.6, x = -16.4 - k * 1.1;
        box(x, hy + .3, z, 2.6, .75, 4.6, 0xb7b1a6);
        box(x, hy + 1.05, z, 2.3, .14, 4.3, 0x6f8c98);
        if (detail) for (const s of [-1.1, 0, 1.1]) box(x, hy + 1.18, z + s, 2.34, .05, .07, 0xd4d2ca)
      }
      if (detail) for (const [x, z] of [[-22.6, -40], [-25.2, -37.4]]) box(x, hy + .3, z, 1.5, 1.1, 1.1, 0xc4c6c2)
    })
  }
  site(LP[0], LP[1], detail => palma(detail));
  localObstacle(PALMA_RING.flat());

  // Textured rectangle facing local +z at depth r, from (x0, y0) to (x1, y1).
  const face = (x0, x1, y0, y1, r, cell, f = 1, u1 = 1, v1 = 1) =>
    tq([x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r], cell, f, 0, u1, 0, v1);

  // ================================== Capilla de Nuestra Señora de Europa ==
  // 1690, rebuilt 1769, BIC 1981. One long nave (OSM 270006376); two-storey
  // stone front with a niche, a chrismon and a white bell gable; the white
  // north wall has ochre pilasters, oval windows and the 1985 side door.
  // Frame: origin at the middle of the front, +z west to the square, -x north.
  const CE = [-606.85, -107.9, 1.335];
  const CAPILLA_RING = [-607.5, -110.6, -606.2, -105.2, -585, -111.3, -586.8, -116.2];
  function capilla(detail) {
    const F = G(CE[0], CE[1]) + .02, Y = y => F + y;
    const stone = 0x8d7858, cap = 0xa89170, ochre = 0xc09a64, lime = 0xf7f4ea;
    frame(CE[0], CE[1], CE[2], () => {
      box(0, F - 2, -10.9, 5.4, 10.3, 21.2, lime);
      tileRoof(-2.95, 0, 0, -.6, -21.6, Y(8.25), Y(9.75));
      tileRoof(2.95, 0, 0, -.6, -21.6, Y(8.25), Y(9.75));
      tri([-2.7, Y(8.3), -21.5], [2.7, Y(8.3), -21.5], [0, Y(9.75), -21.5], lime, .85);
      // North wall.
      for (let k = 0; k <= 5; k++) {
        const z = -.9 - k * 4;
        box(-2.76, F - .5, z, .22, 8.6, .55, ochre);
        if (detail && k < 5) {
          tq([-2.72, Y(5.5), z - 2.6], [-2.72, Y(5.5), z - 1.4], [-2.72, Y(7.3), z - 1.4], [-2.72, Y(7.3), z - 2.6], CELL.oculus, .95);
          if (k === 2) tq([-2.72, Y(0), z - 2.7], [-2.72, Y(0), z - 1.3], [-2.72, Y(3.3), z - 1.3], [-2.72, Y(3.3), z - 2.7], CELL.doorOld, .9)
        }
      }
      box(-2.78, Y(8.0), -10.9, .3, .3, 21.2, ochre);
      // Stone front, first body.
      box(0, F - .6, -.05, 5.7, 10.1, .5, stone);
      face(-2.85, 2.85, F - .1, Y(9.5), .21, CELL.chapelStone, 1, 2, 3);
      face(-1.55, 1.55, F, Y(4.25), .24, CELL.chapelDoor);
      for (const s of [-1, 1]) {
        box(s * 2.25, F - .4, .42, 1.05, 1.5, .62, cap);
        box(s * 2.25, Y(1.1), .38, .78, 3.55, .5, stone);
        box(s * 2.25, Y(4.6), .48, 1.15, .42, .78, cap);
        if (detail) cylinder(s * 2.25, .6, Y(1.1), .2, 3.5, cap, 8);
        // Upper body: paired Ionic columns at each corner.
        for (const x of [2.5, 1.98]) {
          cylinder(s * x, .46, Y(5.35), .155, 3.4, cap, detail && !low ? 10 : 6);
          if (detail) box(s * x, Y(8.72), .46, .42, .22, .42, cap)
        }
      }
      box(0, Y(4.98), .3, 5.95, .34, .7, cap);
      box(0, Y(8.95), .32, 6.05, .55, .82, cap);
      face(-.98, .98, Y(4.55), Y(6.9), .3, CELL.statue);
      face(-.78, .78, Y(7.05), Y(8.6), .26, CELL.crismon);
      // White attic, pinnacles and the bell gable outlined in ochre.
      box(0, Y(9.5), -.05, 5.75, 1.2, .55, lime);
      for (const s of [-1, 1]) {
        box(s * 2.45, Y(10.7), -.05, .62, .7, .55, lime);
        blob(s * 2.45, Y(11.65), -.05, .15, .3, .15, 0x4a4036, 6);
        box(s * 2.45, Y(11.9), -.05, .05, .45, .05, 0x4a4036)
      }
      const curve = t => 1.02 + 1.08 * Math.pow(1 - t, 1.9);
      for (const s of [-1, 1])
        for (let k = 0; k < 7; k++) {
          const t = k / 7, u = (k + 1) / 7, h = 10.7 + 2.55 * t, H = 10.7 + 2.55 * u;
          quad([s * .5, Y(h), .12], [s * curve(t), Y(h), .12], [s * curve(u), Y(H), .12], [s * .5, Y(H), .12], lime, 1);
          quad([s * curve(t), Y(h), .14], [s * (curve(t) + .1), Y(h), .14], [s * (curve(u) + .1), Y(H), .14], [s * curve(u), Y(H), .14], ochre, 1);
          quad([s * .5, Y(h), -.2], [s * curve(t), Y(h), -.2], [s * curve(u), Y(H), -.2], [s * .5, Y(H), -.2], lime, .85);
          quad([s * curve(t), Y(h), -.2], [s * curve(t), Y(h), .12], [s * curve(u), Y(H), .12], [s * curve(u), Y(H), -.2], lime, .9)
        }
      box(0, Y(12.95), -.04, 1.05, .5, .34, lime);
      box(0, Y(11.2), -.04, .5, .8, .42, 0x55452a);
      box(0, Y(12.0), -.04, .95, .1, .12, 0x3b3a36);
      box(0, Y(13.25), -.04, 2.25, .22, .42, ochre);
      box(0, Y(13.47), -.04, 1.55, 1.0, .34, lime);
      face(-.28, .28, Y(13.6), Y(14.2), .145, CELL.oculus);
      for (const s of [-1, 1]) blob(s * .9, Y(13.7), -.04, .11, .24, .11, ochre, 5);
      blob(0, Y(14.65), -.04, .42, .3, .2, lime, 7);
      box(0, Y(14.9), -.04, .06, 1.05, .06, 0x2f2d2a);
      box(0, Y(15.5), -.04, .55, .06, .06, 0x2f2d2a)
    })
  }
  site(CE[0], CE[1], detail => capilla(detail));
  localObstacle(CAPILLA_RING);

  // ======================================================= Ayuntamiento ==
  // Casa consistorial, Alfonso XI 12, by Amadeo Rodríguez (1892-97): sandstone
  // with red brick panels, two storeys, clock over the arched window, balcony
  // with three flags and a crested parapet. OSM 269500686.
  const AY = [-684.7, -222.2, -1.963];
  const AY_RING = homes.find(r => abs(r.p[0] + 719.3) < .05 && abs(r.p[1] + 198.7) < .05);
  function ayuntamiento(detail) {
    const F = G(AY[0] + .9, AY[1] - .4) + .03, Y = y => F + y;
    const stone = 0xcfae7b, dark = 0xa98c60, light = 0xe0c595;
    // Side and rear walls follow the cadastral footprint.
    if (AY_RING) {
      for (const e of edges(AY_RING.ring)) {
        if (hypot(e.x + 681.6, e.z + 214.7) < .2) continue;
        tq(e.pt(0, F - 2.5, 0), e.pt(e.d, F - 2.5, 0), e.pt(e.d, Y(9.7), 0), e.pt(0, Y(9.7), 0), CELL.ayStone, e.light, 0, max(1, e.d / 4), 0, 6)
      }
      roofDeck(AY_RING.p, Y(9.7), 0xc99a80)
    }
    frame(AY[0], AY[1], AY[2], () => {
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -8.12 : 2.9, x1 = s < 0 ? -2.9 : 8.12, m = (x0 + x1) / 2;
        face(x0, x1, F - 1.6, Y(10), .02, CELL.ayStone, 1, 2, 4);
        face(x0 + .75, x1 - .75, Y(1.05), Y(4.55), .06, CELL.ayBrick, 1, 3, 3);
        face(x0 + .75, x1 - .75, Y(5.3), Y(9.15), .06, CELL.ayBrick, 1, 3, 3);
        // alternating quoins of brick and stone
        if (detail) for (const q of [x0 + .4, x1 - .4])
          for (let y = 1.05, k = 0; y < 9; y += .72, k++)
            if ((y < 4.3 || y > 5.2) && k % 2) face(q - .32, q + .32, Y(y), Y(y + .7), .065, CELL.ayBrick, 1, 1, 1);
        face(m - 1.25, m + 1.25, Y(1.0), Y(4.25), .1, CELL.ayWindow);
        face(m - 1.0, m + 1.0, Y(5.75), Y(8.3), .1, CELL.ayUpper);
        box(m, Y(8.3), .18, 2.75, .25, .36, light);
        box(m, Y(5.55), .15, 2.4, .18, .3, light);
        box(m, Y(4.25), .12, 2.8, .2, .24, light);
        // parapet with shell finials
        box((x0 + x1) / 2, Y(10), -.1, x1 - x0, .65, .4, stone);
        for (let k = 0; k < 4; k++) blob(x0 + (k + .5) * (x1 - x0) / 4, Y(10.82), -.1, .42, .3, .16, light, 7)
      }
      box(0, F - 1.6, -.05, 16.3, 2.5, .26, dark);
      box(0, Y(4.7), .2, 16.4, .38, .46, light);
      box(0, Y(9.35), .22, 16.5, .65, .52, light);
      // Central body.
      box(0, F - 1.6, .02, 5.8, 13.2, .6, stone);
      face(-2.9, 2.9, F - .6, Y(11.6), .325, CELL.ayStone, 1.03, 2, 4);
      face(-1.75, 1.75, F, Y(4.55), .35, CELL.ayDoor);
      box(0, Y(4.75), .75, 5.2, .32, 1.15, light);
      if (detail) for (const x of [-1.9, -.65, .65, 1.9]) box(x, Y(4.35), .6, .3, .42, .6, dark);
      box(0, Y(5.07), 1.2, 4.9, .12, .2, light);
      box(0, Y(5.19), 1.2, 4.8, .66, .14, stone);
      box(0, Y(5.85), 1.2, 5.0, .14, .26, light);
      face(-1.85, 1.85, Y(5.35), Y(9.35), .35, CELL.ayArch);
      disc(0, Y(9.2), .36, .01, .01, stone);
      face(-.58, .58, Y(8.75), Y(9.91), .44, CELL.clock);
      face(-2.3, 2.3, Y(10.05), Y(10.85), .35, CELL.casa, 1, 1, 1);
      box(0, Y(10.95), .15, 6.2, .32, .9, light);
      box(0, Y(11.6), .05, 2.7, 1.2, .55, stone);
      box(0, Y(12.75), .05, 3.05, .22, .75, light);
      face(-.55, .55, Y(11.7), Y(12.65), .335, CELL.escudo);
      blob(0, Y(13.2), .05, 1.05, .55, .28, light, 9);
      for (const s of [-1, 1]) blob(s * 2.2, Y(11.6), .05, .72, .32, .18, light, 7);
      // Flags of Andalucía, Spain and Algeciras.
      const flags = [[0x1d8a3b, 0xf5f5f0, 0x1d8a3b], [0xb3201f, 0xf2c230, 0xb3201f], [0x2455a4, 0xf2c230, 0x2455a4]];
      flags.forEach((c, i) => {
        const x = (i - 1) * 1.45, P = t => [x, Y(5.9 + t * .93), 1.3 + t * .37];
        quad([x - .025, Y(5.9), 1.3], [x + .025, Y(5.9), 1.3], [x + .025, P(3.2)[1], P(3.2)[2]], [x - .025, P(3.2)[1], P(3.2)[2]], 0xd8d8d2, 1);
        for (let k = 0; k < 3; k++) {
          const a = P(3.1 - k * .42), b = P(3.1 - (k + 1) * .42);
          quad([x + .03, b[1], b[2]], [x + .85, b[1] - .55, b[2] + .1], [x + .85, a[1] - .55, a[2] + .1], [x + .03, a[1], a[2]], c[k], .95)
        }
      });
      // Wall lanterns and the two clipped trees in pots by the door.
      for (const s of [-1, 1]) {
        box(s * 2.45, Y(3.35), .55, .06, .06, .5, IRON);
        lantern(s * 2.45, Y(2.85), .82, .8);
        cylinder(s * 2.3, .95, F - .1, .42, .65, 0xb8684a, 10);
        cylinder(s * 2.3, .95, F + .55, .05, .7, 0x6a5a44, 5);
        tq([s * 2.3 - .48, Y(1.1), .95], [s * 2.3 + .48, Y(1.1), .95], [s * 2.3 + .48, Y(2.45), .95], [s * 2.3 - .48, Y(2.45), .95], CELL.hedge, 1);
        blob(s * 2.3, Y(1.78), .95, .52, .72, .52, 0x35602a, 8)
      }
    })
  }
  site(AY[0], AY[1], detail => ayuntamiento(detail));
  for (const s of [-2.3, 2.3]) solidCircle(AY[0] + s * cos(AY[2]) - .95 * sin(AY[2]), AY[1] + s * sin(AY[2]) + .95 * cos(AY[2]), .45);

  // ================================================== Capilla de San Isidro ==
  // Begun 1787, a single nave under Arab tile, consecrated 1934. White rough
  // render outlined in ochre, bell gable and clock; OSM 238986960.
  // Frame: origin at the middle of the east front, +x north to the square.
  const SI = [-915.3, -61.95, -1.965];
  function sanIsidro(detail) {
    const F = G(SI[0], SI[1]) + .02, Y = y => F + y;
    const low0 = min(G(-937.5, -57.3), G(-934.7, -49.6), G(-913.7, -58.1), G(-916.9, -65.8)) - .8;
    const lime = 0xf7f4ec, ochre = 0xe59a2f, stone = 0x9d998c;
    frame(SI[0], SI[1], SI[2], () => {
      box(0, low0, -11.2, 8.25, Y(7.5) - low0, 22.3, lime);
      tileRoof(-4.5, 0, 0, -.45, -22.6, Y(7.45), Y(9.35));
      tileRoof(4.5, 0, 0, -.45, -22.6, Y(7.45), Y(9.35));
      tri([-4.15, Y(7.5), -22.35], [4.15, Y(7.5), -22.35], [0, Y(9.35), -22.35], lime, .84);
      // East front with a stepped gable and the bell.
      box(0, F - .6, -.1, 8.4, 8.2, .4, lime);
      const gable = x => 7.6 + 2.05 * Math.pow(cos(x / 4.2 * PI / 2), 1.5);
      for (let k = 0; k < 12; k++) {
        const x0 = -4.2 + k * .7, x1 = x0 + .7;
        quad([x0, Y(7.55), .11], [x1, Y(7.55), .11], [x1, Y(gable(x1)), .11], [x0, Y(gable(x0)), .11], lime, 1);
        quad([x0, Y(gable(x0)), .13], [x1, Y(gable(x1)), .13], [x1, Y(gable(x1) + .22), .13], [x0, Y(gable(x0) + .22), .13], ochre, 1);
        quad([x0, Y(gable(x0) + .22), .13], [x1, Y(gable(x1) + .22), .13], [x1, Y(gable(x1) + .22), -.3], [x0, Y(gable(x0) + .22), -.3], ochre, 1.1);
        quad([x0, Y(7.55), -.3], [x1, Y(7.55), -.3], [x1, Y(gable(x1)), -.3], [x0, Y(gable(x0)), -.3], lime, .84)
      }
      for (const x of [-4.02, 4.02]) box(x, F - .4, .14, .38, 8.05, .14, ochre);
      box(0, Y(3.95), .16, 8.4, .26, .2, ochre);
      box(0, Y(7.3), .16, 8.4, .24, .2, ochre);
      box(0, F - .6, .14, 8.45, 1.25, .14, stone);
      face(-.9, .9, F + .02, Y(3.15), .14, CELL.ayDoor, .95);
      face(-.6, .6, Y(4.75), Y(6.4), .14, CELL.bell);
      face(-.42, .42, Y(7.75), Y(8.59), .15, CELL.clock);
      for (const s of [-1, 1]) {
        face(s * 2.35 - .5, s * 2.35 + .5, Y(1.35), Y(2.75), .14, CELL.niche);
        box(s * 1.55, Y(3.35), .45, .06, .06, .6, IRON);
        lantern(s * 1.55, Y(2.85), .75, .8)
      }
      box(0, Y(9.6), -.05, 1.6, 2.25, .5, ochre);
      box(0, Y(11.85), -.05, 1.9, .22, .65, ochre);
      face(-.52, .52, Y(10.0), Y(11.55), .22, CELL.bell);
      box(0, Y(12.07), -.05, .06, 1.1, .06, 0x2f2d2a);
      box(0, Y(12.75), -.05, .5, .06, .06, 0x2f2d2a);
      // North wall on the square: grilled windows below, arched lights above.
      const side = (z, y0, y1, w, cell) => tq([4.15, Y(y0), z + w / 2], [4.15, Y(y0), z - w / 2], [4.15, Y(y1), z - w / 2], [4.15, Y(y1), z + w / 2], cell, .97);
      box(4.17, low0, -11.2, .12, Y(.6) - low0, 22.3, stone);
      for (const z of [-5.2, -11.2, -17.2]) {
        side(z, 1.3, 3.3, 1.35, CELL.reja);
        if (detail) side(z, 5.1, 6.75, 1.15, CELL.bell)
      }
      if (detail) for (const z of [-7, -15]) tq([-4.15, Y(4.7), z - .6], [-4.15, Y(4.7), z + .6], [-4.15, Y(6.4), z + .6], [-4.15, Y(6.4), z - .6], CELL.bell, .85)
    })
  }
  site(SI[0], SI[1], detail => sanIsidro(detail));

  // Plaza de San Isidro: orange trees in brick kerbs, cast-iron benches, lamp
  // standards and the iron cross in its round fenced garden (OSM 1428078043).
  function isidroSquare(detail) {
    const x = -926.1, z = -76.35, y = G(x, z), n = 16;
    const at = (r, h, i) => [x + r * cos(i * 2 * PI / n), h, z + r * sin(i * 2 * PI / n)];
    for (let i = 0; i < n; i++) {
      tq(at(2.75, y - .6, i), at(2.75, y - .6, i + 1), at(2.75, y + .32, i + 1), at(2.75, y + .32, i), CELL.brick, .95);
      quad(at(2.55, y + .32, i), at(2.55, y + .32, i + 1), at(2.8, y + .32, i + 1), at(2.8, y + .32, i), 0xb0654a, 1.08);
      if (!detail) continue;
      const [px, , pz] = at(2.67, 0, i);
      box(px, y + .32, pz, .025, .7, .025, IRON);
      quad(at(2.67, y + .95, i), at(2.67, y + .95, i + 1), at(2.67, y + 1.0, i + 1), at(2.67, y + 1.0, i), IRON, 1)
    }
    disc(x, y + .28, z, 2.6, 2.6, 0x5d7a3a, n);
    box(x, y, z, 1.0, 2.0, 1.0, 0xb0654a, .38);
    frame(x, z, .38, () => face(-.5, .5, y, y + 2, .512, CELL.brick, 1, 1, 2));
    box(x, y + 2, z, 1.25, .18, 1.25, 0xd9cfb6, .38);
    box(x, y + 2.18, z, .09, 2.75, .09, IRON, .38);
    box(x, y + 4.0, z, 1.6, .09, .09, IRON, .38);
    if (detail) for (const s of [-1, 1]) for (const h of [3.55, 4.45]) box(x + s * .4 * cos(.38), y + h, z + s * .4 * sin(.38), .55, .045, .045, IRON, .38);
    if (detail) for (let k = 0; k < 4; k++) shrub(x + 1.75 * cos(k * PI / 2 + .6), y + .3, z + 1.75 * sin(k * PI / 2 + .6), .75, .75, detail)
  }
  site(-926.1, -76.35, detail => isidroSquare(detail));
  solidCircle(-926.1, -76.35, 2.85);
  const ISIDRO_TREES = [[-934.8, -76.6], [-931.8, -70.4], [-919.6, -74.6], [-917.6, -81.4], [-931.5, -81.4], [-921.8, -84.6]];
  for (const [x, z] of ISIDRO_TREES) {
    if (onRoad(x, z, .4)) continue;
    add(x, z, detail => {
      box(x, -.25, z, 1.5, .5, 1.5, 0xb0654a, .38);
      grove(x, z, true, .1, detail)
    });
    solidBox(x, z, 1.5, 1.5, .38)
  }

  // ================================ Centro de Interpretación Paco de Lucía ==
  // Former Local Police headquarters, Ruiz Zorrilla; opened 20-12-2024. White
  // render with moulded panels and large dark-framed glazing.
  const PACO_STRIP = [[-1064.2, -189.9], [-1070.4, -227], [-1074.9, -224.4], [-1069, -189.2]];
  function pacoBlock(rec, detail) {
    const ring = rec.ring;
    let base = Infinity, hi = -Infinity;
    for (const [x, z] of ring) {
      base = min(base, G(x, z));
      hi = max(hi, G(x, z))
    }
    const top = max(base + 7.4, hi + 4.4);
    roofDeck(rec.p, top, 0xe2dccf);
    for (const e of edges(ring)) {
      const n = max(1, Math.round(e.d / 4.1)), w = e.d / n;
      for (let k = 0; k < n; k++) {
        const t0 = k * w, t1 = t0 + w, m = t0 + w / 2;
        const g = max(G(...lerp([e.x, e.z], [e.X, e.Z], t0 / e.d)), G(...lerp([e.x, e.z], [e.X, e.Z], t1 / e.d)));
        tq(e.pt(t0, base - .6), e.pt(t1, base - .6), e.pt(t1, top + .5), e.pt(t0, top + .5), CELL.stucco, e.light);
        if (!detail || w < 2.2) continue;
        const pw = min(1.45, w / 2 - .35);
        if (top - g > 3.3) panelOn(e, m - pw, m + pw, g + .55, min(top - .3, g + 3.25), .05, e.nx > .5 ? CELL.pacoGlass : CELL.glassBlock);
        if (top - g > 6.4) panelOn(e, m - pw, m + pw, g + 3.65, g + 5.9, .04, CELL.pacoWall)
      }
      if (detail) slab(e, 0, e.d, top + .28, .26, 0, .2, 0xe9e6de);
      if (e.nx > .5 && e.d > 25) {
        const m = e.d / 2, g = max(G(e.x, e.z), G(e.X, e.Z));
        panelOn(e, m - 4.4, m + 4.4, top - 1.5, top - .35, .09, 100 + signIndex(EXTRA[0][0], 'paco'))
      }
    }
  }
  for (const rec of homes)
    if (rec.skip && rec.cx < -1055 && rec.cz < -185) site(rec.cx, rec.cz, detail => pacoBlock(rec, detail));

  // ============================================================ street life ==
  const used = [];
  const free = (x, z, r, pad = 0) => !onRoad(x, z, pad) && !(probeIndex.get(floor(x / 16) * 10000 + floor(z / 16)) || [])
    .some(h => insideRing(x, z, h.p)) && !used.some(([a, b, q]) => hypot(a - x, b - z) < q + r);
  const claim = (x, z, r) => used.push([x, z, r]);
  // Fernandino lamp standards (cast-iron column, dark lantern) along the
  // pedestrian streets, on alternating sides.
  function lamp(x, z, a) {
    add(x, z, detail => localFrame(x, z, a, () => {
      cylinder(0, 0, 0, .21, .5, IRON, 8);
      cylinder(0, 0, .5, .09, 3.4, IRON, 8);
      cylinder(0, 0, 3.9, .14, .18, IRON, 8);
      cylinder(0, 0, 4.07, .24, .5, 0xf3e8bd, 6);
      cylinder(0, 0, 4.57, .32, .07, IRON, 6);
      cylinder(0, 0, 4.64, .17, .22, IRON, 6);
      if (detail) {
        cylinder(0, 0, .95, .13, .12, IRON, 8);
        blob(0, 4.95, 0, .09, .13, .09, IRON, 5)
      }
    }));
    solidCircle(x, z, .2)
  }
  const bin = (x, z) => {
    add(x, z, detail => {
      cylinder(x, z, 0, .24, .8, 0x4d5a50, 8);
      cylinder(x, z, .8, .26, .07, 0x2e3532, 8)
    });
    solidCircle(x, z, .3)
  };
  let lampSide = 1;
  for (const line of walkways) {
    let carry = 5;
    for (let i = 1; i < line.length; i++) {
      const [x0, z0] = line[i - 1], [x1, z1] = line[i], d = hypot(x1 - x0, z1 - z0);
      if (d < .1) continue;
      const ux = (x1 - x0) / d, uz = (z1 - z0) / d;
      for (let t = carry; t < d; t += 21) {
        const px = x0 + ux * t - uz * 3.2 * lampSide, pz = z0 + uz * t + ux * 3.2 * lampSide;
        lampSide = -lampSide;
        if (!inZone(px, pz) || inPlaza(px, pz) || !free(px, pz, 4, .4)) continue;
        claim(px, pz, 4);
        lamp(px, pz, atan2(uz, ux));
        const bx = x0 + ux * (t + 9) + uz * 3.3 * lampSide, bz = z0 + uz * (t + 9) - ux * 3.3 * lampSide;
        if (free(bx, bz, 2, .4) && inZone(bx, bz) && !inPlaza(bx, bz)) {
          claim(bx, bz, 2);
          if (hash(bx, bz) < .6) bin(bx, bz);
          else {
            add(bx, bz, detail => seat(bx, bz, atan2(uz, ux) + (lampSide > 0 ? PI : 0)));
            solidBox(bx, bz, 2.6, .7, atan2(uz, ux))
          }
        }
      }
      carry = ((carry + 21 * Math.ceil(max(0, d - carry) / 21)) - d) % 21 || 21;
      carry = max(1, carry)
    }
  }
  // Round tables, chairs and parasols in front of the mapped cafés.
  function terrace(x, z, a, n, seed) {
    (hub.cafes ||= []).push({x,z});
    add(x, z, detail => {
      const rnd = generator(seed + 7);
      for (let k = 0; k < n; k++) {
        const tx = x + cos(a) * (k * 1.9 - (n - 1) * .95), tz = z + sin(a) * (k * 1.9 - (n - 1) * .95);
        cylinder(tx, tz, 0, .05, .72, 0x363a38, 5);
        cylinder(tx, tz, .72, .42, .04, 0xe8e0cf, 10);
        cylinder(tx, tz, 0, .22, .03, 0x363a38, 6);
        const ch = [0x6b4a2f, 0x2f4e3a, 0x7a2f2c, 0x363a38][floor(rnd() * 4)];
        for (let q = 0; q < (detail ? 3 : 2); q++) {
          const t = a + PI / 2 + q * 2.1 + rnd() * .3, cx = tx + .62 * cos(t), cz = tz + .62 * sin(t);
          box(cx, .43, cz, .38, .04, .38, ch, t);
          box(cx - .17 * cos(t), .46, cz - .17 * sin(t), .04, .42, .36, ch, t);
          for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(cx + .15 * i * cos(t) - .15 * j * sin(t), 0, cz + .15 * i * sin(t) + .15 * j * cos(t), .03, .43, .03, 0x2a2c2b)
        }
        if (k % 2 === 0) {
          const c = [0xe9dcc0, 0x9a2a26, 0x1f5d43, 0xd9c9a0][floor(rnd() * 4)];
          cylinder(tx + .55, tz, 0, .03, 2.3, 0x4a4d4c, 4);
          for (let q = 0; q < 8; q++) {
            const t0 = q * PI / 4, t1 = t0 + PI / 4, R = 1.35;
            tri([tx + .55, 2.7, tz], [tx + .55 + R * cos(t0), 2.28, tz + R * sin(t0)], [tx + .55 + R * cos(t1), 2.28, tz + R * sin(t1)], c, q % 2 ? 1 : .9)
          }
        }
      }
    });
    for (let k = 0; k < n; k++) solidCircle(x + cos(a) * (k * 1.9 - (n - 1) * .95), z + sin(a) * (k * 1.9 - (n - 1) * .95), .85)
  }
  for (const T of terraces) {
    const { e } = T, w = min(e.d - .6, 3.8), n = w > 3 ? 2 : 1;
    const [x, , z] = e.pt(T.m, 0, 2.6);
    if (!free(x, z, 1.6, 1.1) || !inZone(x, z)) continue;
    claim(x, z, 2.2);
    terrace(x, z, atan2(e.v, e.u), n, T.seed)
  }
  // Street-name tiles at the corners of the main streets.
  const PLAQUE_AT = [[-660, -168, 0], [-745, -158, 1], [-669, -196, 2], [-914, -90, 3], [-841, -233, 4], [-738, -121, 5],
    [-700, -262, 6], [-826, -200, 7], [-1062, -200, 8]];
  for (const [x, z, i] of PLAQUE_AT) {
    let best = null;
    for (const rec of probeIndex.get(floor(x / 16) * 10000 + floor(z / 16)) || []) {
      if (rec.skip) continue;
      prepare(rec);
      for (const e of rec.edges) {
        if (!e.front || e.d < 3) continue;
        const d = segDist(x, z, [e.x, e.z], [e.X, e.Z]);
        if (d < 14 && (!best || d < best.d)) best = { d, e }
      }
    }
    if (!best) continue;
    const e = best.e, t = max(.8, min(e.d - .8, (x - e.x) * e.u + (z - e.z) * e.v)), idx = signIndex(PLAQUES[i], 'plaque');
    if (idx < 0) continue;
    site(...e.pt(t, 0, 0).filter((_, k) => k !== 1), () => {
      const y = G(e.x + e.u * t, e.z + e.v * t) + 3.15;
      tq(e.pt(t - .55, y, .06), e.pt(t + .55, y, .06), e.pt(t + .55, y + .3, .06), e.pt(t - .55, y + .3, .06), 100 + idx, e.light)
    })
  }
  // Contact shadow along the base of every frontage.
  const baseDetails = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseDetails(c, x, z, detail);
    if (!detail || x > -440 || x + 120 < -1160 || z > 60 || z + 120 < -300) return;
    c.save();
    c.lineJoin = 'round';
    c.strokeStyle = '#1b1710';
    c.globalAlpha = .13;
    for (const h of homes) {
      if (h.cx < x - 40 || h.cx > x + 160 || h.cz < z - 40 || h.cz > z + 160) continue;
      c.beginPath();
      for (const [a, b] of h.ring) c.lineTo(a, b);
      c.closePath();
      c.lineWidth = 1.1;
      c.stroke();
      c.lineWidth = .45;
      c.globalAlpha = .1;
      c.stroke();
      c.globalAlpha = .13
    }
    c.restore()
  };

  return { enrol, house, centreOf, inZone, inPlaza, homes, prepare, hash, walkways, covered, onRoad, free, claim, terrace, PW, PA_A }
})();

export { centro };
