import { hub, register } from '../core/hub.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { PI, abs, areas, atan2, buildings, cos, floor, hypot, index, key, max, min, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, col, cylinder, disc, polygon, quad, tri } from '../scene/world.js';
import { partySkin } from '../scene/barrios.js';
import { cane, grove, palm, shrub, tuft } from '../scene/vegetation.js';
import { urbanData } from '../data/urban.js';
register({ get rinconcillo() { return rinconcillo }, get paintRinconcillo() { return paintRinconcillo }, set paintRinconcillo(v) { paintRinconcillo = v }, get finishRinconcillo() { return finishRinconcillo }, set finishRinconcillo(v) { finishRinconcillo = v }, get rinconcilloBuilding() { return rinconcilloBuilding }, set rinconcilloBuilding(v) { rinconcilloBuilding = v } });

// El Rinconcillo and La Concha, from the north port access to the mouth of the
// Palmones. Positions in the city grid, metres east and south. Footprints are
// cadastral, streets and points of interest come from OpenStreetMap, and the
// shore was sampled from the IGN orthophoto (PNOA). Facades, walls and street
// character follow on-site views of Calle Cabo Salou and its neighbours. All
// geometry and textures are drawn here: no runtime map requests, no imagery
// from any source and no change to the IGN relief.
const rinconcillo = (() => {
  // A private generator, so the district never consumes the shared sequence
  // that places the rest of the city's trees and parked cars.
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const hashed = (x, z) => generator(floor(x * 7.3) * 7919 ^ floor(z * 5.1));
  const choose = (r, list) => list[floor(r() * list.length)];

  // Cell work is stored in world coordinates: unlike add(), nothing is lifted
  // after drawing.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // ---------------------------------------------------------------- the shore
  // Profiles sampled from PNOA. Each row gives south, inland limit of sand and
  // the waterline. The city polygon is a much coarser low tide.
  const transects = [
    [-4740,748,752],[-4700,722,770],[-4660,692,802],[-4610,579,741],
    [-4560,529,666],[-4500,452,602],[-4450,370,558],[-4390,309,509],
    [-4310,251,444],[-4230,219,377],[-4150,181,316],[-4080,175,264],
    [-4040,188,237],[-4010,176,214],[-3970,151,186],[-3932,137,161],
    [-3892,109,136],[-3856,92,114],[-3810,65,87],[-3770,37,61],
    [-3720,7,30],[-3681,-26,5],[-3620,-54,-34],[-3580,-91,-58],
    [-3540,-112,-79],[-3500,-132,-100],[-3470,-142,-115],[-3440,-164,-133],
    [-3380,-196,-164],[-3348,-213,-180],[-3319,-227,-194],[-3289,-251,-207],
    [-3255,-268,-225],[-3223,-286,-242],[-3176,-308,-266],[-3132,-328,-285],
    [-3080,-353,-306],[-3040,-375,-321],[-3000,-402,-336],[-2970,-414,-346],
    [-2934,-436,-360],[-2887,-452,-373],[-2840,-475,-385],[-2790,-483,-395],
    [-2760,-491,-401],[-2716,-493,-407],[-2655,-488,-415],[-2600,-485,-424],
    [-2550,-496,-437],[-2510,-528,-445],[-2480,-509,-449],[-2440,-488,-453],
    [-2400,-489,-458],[-2345,-504,-463],[-2300,-529,-466],[-2230,-537,-470],
    [-2190,-518,-470],[-2175,-499,-457],[-2158,-471,-412],[-2147,-413,-404]
  ];
  const north = transects[0][0], south = transects.at(-1)[0];
  function shoreAt(z) {
    let i = 1;
    while (i < transects.length - 1 && transects[i][0] < z) i++;
    const [z0, b0, t0] = transects[i - 1], [z1, b1, t1] = transects[i];
    const q = max(0, min(1, (z - z0) / (z1 - z0)));
    return { bank: b0 + (b1 - b0) * q, line: t0 + (t1 - t0) * q + .65 * sin(z * .134) + .29 * sin(z * .37) }
  }

  // The relief comes up through the shallows as a row of six-metre teeth. Its
  // nodes past the waterline go under, so the shore follows the sampled curve.
  if (elevations) for (let z = -4734; z < -2726; z += 6) {
    const { line } = shoreAt(z), row = (z + 9240) / 6 * gridWidth;
    // Tilt the facet across the line so it meets the tide just there.
    const last = floor(line / 6) * 6, dry = row + (last + 10560) / 6, t = max(.12, (line - last) / 6);
    elevations[dry] = max(1, min(elevations[dry], Math.round(26 * t)));
    const fall = elevations[dry] * (1 - t) / t;
    for (let x = last + 6; x < line + 60; x += 6) {
      const k = row + (x + 10560) / 6;
      elevations[k] = min(elevations[k], -Math.round(max(2, fall) + (x - last - 6) * .9))
    }
  }

  // ------------------------------------------------------------------ streets
  function segmentDistance(x, z, ax, az, bx, bz) {
    const u = bx - ax, v = bz - az;
    const t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
    return hypot(x - ax - u * t, z - az - v * t)
  }
  // Metres from the point to the edge of the nearest carriageway.
  function roadGap(x, z) {
    let best = 60;
    const k = key(x, z, 48);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const s of index.get(k + i * 10000 + j) || [])
          best = min(best, segmentDistance(x, z, s.x, s.z, s.X, s.Z) - s.w / 2);
    return best
  }
  const walks = urbanData.paths.filter(([, p]) => p[0] > -950 && p[0] < 300 && p[1] < -2100 && p[1] > -4100);
  // Placement tests only need the nearest two metres of footpath.
  const pathsByCell=new Map();
  for (const [,p] of walks) for (let i=2;i<p.length;i+=2) {
    const ax=p[i-2], az=p[i-1], bx=p[i], bz=p[i+1];
    for (let u=floor((min(ax,bx)-2)/30);u<=floor((max(ax,bx)+2)/30);u++)
      for (let v=floor((min(az,bz)-2)/30);v<=floor((max(az,bz)+2)/30);v++) {
        const k=u*10000+v;
        if (!pathsByCell.has(k)) pathsByCell.set(k,[]);
        pathsByCell.get(k).push(ax,az,bx,bz)
      }
  }
  function walkGap(x, z) {
    let best=2;
    const paths=pathsByCell.get(key(x,z,30));
    if (paths) for (let i=0;i<paths.length;i+=4)
      best=min(best,segmentDistance(x,z,paths[i],paths[i+1],paths[i+2],paths[i+3]));
    return best
  }

  // --------------------------------------------------------------- footprints
  const individual = new Set();
  const houses = [], houseGrid = new Map(), gridStep = 30;
  const inDistrict = (x, z) => x > -900 && x < 265 && z > -4065 && z < -2140;
  for (const [h, p, style] of buildings) {
    if (!inDistrict(p[0], p[1]) || style === 3) continue;
    let area = 0, cx = 0, cz = 0, longest = 0, a = 0;
    const n = p.length / 2;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      area += p[i] * p[j + 1] - p[j] * p[i + 1];
      cx += p[i] / n;
      cz += p[i + 1] / n;
      const d = hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
      if (d > longest) {
        longest = d;
        a = atan2(p[j + 1] - p[i + 1], p[j] - p[i])
      }
    }
    // Oriented bounds along the longest wall, for pitched roofs.
    const ca = cos(a), sa = sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      const u = (p[i] - cx) * ca + (p[i + 1] - cz) * sa, v = -(p[i] - cx) * sa + (p[i + 1] - cz) * ca;
      u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v)
    }
    let level = -Infinity, foot = Infinity;
    for (let i = 0; i < p.length; i += 2) {
      const e = elevation(p[i], p[i + 1]);
      level = max(level, e);
      foot = min(foot, e)
    }
    const floors = max(1, Math.round((h - .6) / 3.05));
    const house = {
      h, p, style, cx, cz, a, u0, u1, v0, v1, n, floors, level, foot,
      sign: Math.sign(area), area: abs(area / 2), special: null, signs: []
    };
    houses.push(house);
    individual.add(p);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      left = min(left, p[i]); right = max(right, p[i]);
      top = min(top, p[i + 1]); bottom = max(bottom, p[i + 1])
    }
    for (let i = floor(left / gridStep); i <= floor(right / gridStep); i++)
      for (let j = floor(top / gridStep); j <= floor(bottom / gridStep); j++) {
        const id = i * 10000 + j;
        if (!houseGrid.has(id)) houseGrid.set(id, []);
        houseGrid.get(id).push(house)
      }
  }
  function houseAt(x, z, except) {
    for (const h of houseGrid.get(floor(x / gridStep) * 10000 + floor(z / gridStep)) || [])
      if (h !== except && insideRing(x, z, h.p)) return h;
    return null
  }
  // Each wall with its outward normal and the role it plays.
  function edgesOf(h) {
    if (h.edges) return h.edges;
    const list = [];
    for (let i = 0; i < h.p.length; i += 2) {
      const j = (i + 2) % h.p.length;
      const x = h.p[i], z = h.p[i + 1], X = h.p[j], Z = h.p[j + 1], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d, nx = v * h.sign, nz = -u * h.sign;
      const mx = (x + X) / 2, mz = (z + Z) / 2;
      const party = houseAt(mx + nx * .45, mz + nz * .45, h);
      let street = false;
      if (!party && d > 1.6) {
        const near = roadGap(mx + nx * 2, mz + nz * 2);
        street = near < 11 && near < roadGap(mx - nx, mz - nz)
      }
      // Order the ends so that a viewer outside reads from left to right.
      const flip = u * nz - v * nx < 0;
      list.push({
        ax: flip ? X : x, az: flip ? Z : z, bx: flip ? x : X, bz: flip ? z : Z,
        d, nx, nz, mx, mz, party, street
      })
    }
    return h.edges = list
  }

  // ------------------------------------------------------------- texture sheet
  const FENCE = 64;
  function sheet() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2048;
    const c = canvas.getContext('2d');
    const r = generator(907);
    const fill = (x, y, w, h, k) => {
      c.fillStyle = k;
      c.fillRect(x, y, w, h)
    };
    const speckle = (n, ink, w = 2, h = 2) => {
      c.fillStyle = ink;
      for (let i = 0; i < n; i++) c.fillRect(r() * 256, r() * 256, 1 + r() * w, 1 + r() * h)
    };
    const glass = (x, y, w, h) => {
      const g = c.createLinearGradient(x, y, x + w * .4, y + h);
      g.addColorStop(0, '#5d7486');
      g.addColorStop(.45, '#2a363f');
      g.addColorStop(1, '#161c21');
      fill(x, y, w, h, g);
      fill(x + w * .08, y + h * .55, w * .84, h * .08, '#aab8bd22')
    };
    const slats = (x, y, w, h, a, b, step = 13) => {
      fill(x, y, w, h, a);
      for (let t = y; t < y + h - 2; t += step) fill(x, t + step - 4, w, 4, b)
    };
    const art = [];
    // 0: lime render, soiled along the foot and streaked below the eaves.
    art[0] = () => {
      fill(0, 0, 256, 256, '#f7f6f2');
      speckle(2600, '#7b73650c', 3, 3);
      speckle(2600, '#ffffff38', 3, 2);
      for (let i = 0; i < 16; i++) fill(r() * 256, r() * 190, 1 + r() * 3, 20 + r() * 66, '#8c816b09')
    };
    // 1: window behind an iron grille with a wooden persiana half lowered.
    art[1] = () => {
      fill(0, 0, 256, 256, '#e9e6dc');
      fill(14, 14, 228, 228, '#705038');
      glass(30, 30, 196, 196);
      slats(30, 30, 196, 88, '#8d6846', '#5a3f29');
      fill(124, 30, 8, 196, '#705038');
      c.strokeStyle = '#22262a';
      c.lineWidth = 6;
      for (let x = 24; x <= 232; x += 34.6) {
        c.beginPath(); c.moveTo(x, 6); c.lineTo(x, 250); c.stroke()
      }
      for (const y of [44, 132, 214]) fill(6, y, 244, 6, '#22262a')
    };
    // 2: white aluminium window under a cream roller blind.
    art[2] = () => {
      fill(0, 0, 256, 256, '#f2f1ec');
      fill(12, 8, 232, 34, '#d8d5cc');
      glass(22, 44, 212, 190);
      slats(22, 44, 212, 92, '#e3dac4', '#b9ae95', 12);
      for (const x of [22, 126, 228]) fill(x, 44, 7, 190, '#eef0ee');
      fill(8, 236, 240, 16, '#cfcbc1')
    };
    // 3: green wooden shutters, one leaf closed.
    art[3] = () => {
      fill(0, 0, 256, 256, '#eeeae0');
      glass(56, 20, 144, 216);
      fill(124, 20, 8, 216, '#e9e7df');
      for (const x of [8, 198]) slats(x, 16, 50, 224, '#3d6a55', '#264638', 16);
      slats(130, 20, 70, 216, '#417059', '#284a3b', 16);
      fill(48, 238, 160, 12, '#c8c0ae')
    };
    // 4: panelled wooden front door.
    art[4] = () => {
      fill(0, 0, 256, 256, '#e5ddc9');
      fill(16, 8, 224, 248, '#7a5233');
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 5; j++) {
          fill(30 + i * 68, 20 + j * 47, 60, 40, '#94663f');
          fill(38 + i * 68, 27 + j * 47, 44, 26, '#6b462b')
        }
      fill(204, 130, 14, 14, '#d5b262')
    };
    // 5: white wrought-iron door with obscured glass.
    art[5] = () => {
      fill(0, 0, 256, 256, '#dcd7ca');
      fill(20, 8, 216, 248, '#eeede8');
      glass(48, 28, 160, 150);
      c.strokeStyle = '#f4f3ee';
      c.lineWidth = 6;
      for (let x = 60; x < 205; x += 29) {
        c.beginPath(); c.moveTo(x, 28); c.lineTo(x, 178); c.stroke()
      }
      for (let y = 54; y < 170; y += 48) {
        c.beginPath(); c.arc(128, y, 26, 0, 7); c.stroke()
      }
      fill(44, 196, 168, 46, '#d2d0c8');
      fill(194, 184, 16, 8, '#55585a')
    };
    // 6: dark timber portón for cars.
    art[6] = () => {
      fill(0, 0, 256, 256, '#322c28');
      for (let x = 4; x < 256; x += 21) {
        fill(x, 4, 17, 248, '#463b33');
        fill(x, 4, 3, 248, '#5b4d42')
      }
      for (const y of [46, 196]) fill(0, y, 256, 10, '#1d1c1c');
      fill(126, 0, 4, 256, '#14120f')
    };
    // 7: white sectional garage door.
    art[7] = () => {
      slats(0, 0, 256, 256, '#e8e7e1', '#b7b6b0', 26);
      for (let x = 30; x < 230; x += 56) fill(x, 34, 40, 18, '#38454e');
      fill(112, 178, 32, 7, '#666a6c')
    };
    // 8: apartment window with a blue blind, as in the blocks by the beach.
    art[8] = () => {
      fill(0, 0, 256, 256, '#f4f4f0');
      fill(8, 12, 240, 232, '#2a4d88');
      glass(20, 24, 216, 208);
      slats(20, 24, 216, 122, '#3762a4', '#21406f', 15);
      fill(124, 24, 8, 208, '#2a4d88')
    };
    // 9: balcony door in aluminium with a light blind.
    art[9] = () => {
      fill(0, 0, 256, 256, '#e7e5de');
      glass(14, 10, 228, 244);
      slats(14, 10, 228, 74, '#e6dfcc', '#bdb39c', 12);
      for (const x of [14, 126, 234]) fill(x, 10, 8, 244, '#d9dbd8')
    };
    // 10 and 11: terracotta and white lattice blocks.
    const lattice = (back, gap) => {
      fill(0, 0, 256, 256, back);
      c.fillStyle = gap;
      for (let i = -1; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 64 + 32 + (j % 2) * 32, y = j * 64 + 32;
          c.beginPath();
          c.moveTo(x, y - 27); c.lineTo(x + 27, y); c.lineTo(x, y + 27); c.lineTo(x - 27, y);
          c.fill()
        }
    };
    art[10] = () => lattice('#bf6a48', '#4a2b22');
    art[11] = () => lattice('#f0eee6', '#6f6c66');
    // 12: railing cut out of the wall (sampled as cell 64).
    art[12] = () => {
      for (let x = 6; x < 256; x += 32) fill(x, 8, 9, 248, '#2d3234');
      fill(0, 18, 256, 13, '#2d3234');
      fill(0, 222, 256, 13, '#2d3234')
    };
    // 13: Arab roof tiles in rows.
    art[13] = () => {
      fill(0, 0, 256, 256, '#c9c2bd');
      for (let x = 0; x < 256; x += 32) {
        const g = c.createLinearGradient(x, 0, x + 32, 0);
        g.addColorStop(0, '#5c534e');
        g.addColorStop(.3, '#f5efe9');
        g.addColorStop(.62, '#e1d8d0');
        g.addColorStop(1, '#4e4642');
        fill(x, 0, 32, 256, g);
        for (let y = (x / 32 % 2) * 12; y < 256; y += 64) {
          fill(x + 3, y + 56, 26, 8, '#372a24aa');
          fill(x + 4, y + 50, 24, 5, '#fff6ee99')
        }
      }
      speckle(500, '#3d332b2a', 4, 4)
    };
    // 14: stone cladding for plinths.
    art[14] = () => {
      fill(0, 0, 256, 256, '#8d8579');
      for (let y = 0; y < 256; y += 42)
        for (let x = (y / 42 % 2) * -30; x < 256; x += 62) {
          fill(x + 3, y + 3, 56, 36, choose(r, ['#c3b59a', '#b3a58c', '#cfc2a6', '#a89a83']));
          fill(x + 3, y + 3, 56, 4, '#ffffff33')
        }
    };
    // 15: facing brick.
    art[15] = () => {
      fill(0, 0, 256, 256, '#d9d0c1');
      for (let y = 0; y < 256; y += 32)
        for (let x = (y / 32 % 2) * -32; x < 256; x += 64)
          fill(x + 3, y + 3, 58, 26, choose(r, ['#b4633f', '#a75838', '#c0714a']))
    };
    // 16: painted concrete blockwork.
    art[16] = () => {
      fill(0, 0, 256, 256, '#f4f2ec');
      speckle(1700, '#6e654f18', 3, 3);
      c.strokeStyle = '#8a7f6640';
      c.lineWidth = 3;
      for (let y = 0; y <= 256; y += 51.2) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke();
        for (let x = (Math.round(y / 51.2) % 2) * 50; x < 256; x += 100) {
          c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 51.2); c.stroke()
        }
      }
    };
    // 17: weathered boardwalk planks, laid across the walking direction.
    art[17] = () => {
      fill(0, 0, 256, 256, '#59493a');
      for (let y = 0; y < 256; y += 32) {
        fill(0, y + 2, 256, 27, choose(r, ['#a98d6b', '#9b8062', '#b69a77', '#8f775d']));
        for (let i = 0; i < 14; i++) fill(r() * 256, y + 3 + r() * 24, 14 + r() * 50, 1, '#4c3a2a55');
        for (const x of [20, 236]) fill(x, y + 13, 5, 5, '#38302a')
      }
    };
    // 18: shop window.
    art[18] = () => {
      fill(0, 0, 256, 256, '#3b3f40');
      glass(10, 10, 236, 236);
      for (const x of [10, 88, 166, 240]) fill(x, 10, 6, 236, '#c9ccca');
      fill(10, 190, 236, 6, '#c9ccca');
      for (let i = 0; i < 40; i++) fill(20 + r() * 210, 196 + r() * 34, 9 + r() * 14, 12 + r() * 18, choose(r, ['#c9a064', '#8a9c85', '#b9695a', '#d8d2c2']))
    };
    // 19: the blue service doors in the ochre wall of Cabo Salou.
    art[19] = () => {
      fill(0, 0, 256, 256, '#f3f1ea');
      fill(22, 10, 212, 246, '#2c4a92');
      fill(40, 26, 176, 100, '#35569f');
      fill(40, 140, 176, 100, '#35569f');
      fill(190, 128, 18, 8, '#c5c8cc')
    };
    // 20: round window with a wheel grille.
    art[20] = () => {
      fill(0, 0, 256, 256, '#f7f6f2');
      c.fillStyle = '#2a343b';
      c.beginPath(); c.arc(128, 128, 112, 0, 7); c.fill();
      c.strokeStyle = '#3b332c';
      c.lineWidth = 16;
      c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke();
      c.lineWidth = 8;
      for (let a = 0; a < PI; a += PI / 4) {
        c.beginPath();
        c.moveTo(128 - 110 * cos(a), 128 - 110 * sin(a));
        c.lineTo(128 + 110 * cos(a), 128 + 110 * sin(a));
        c.stroke()
      }
    };
    // 21: solar collectors.
    art[21] = () => {
      fill(0, 0, 256, 256, '#b9bec2');
      for (let x = 6; x < 250; x += 62)
        for (let y = 6; y < 250; y += 62) fill(x, y, 56, 56, '#1d2d4c');
      c.strokeStyle = '#6f86a866';
      c.lineWidth = 2;
      for (let x = 0; x < 256; x += 20) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke()
      }
    };
    // 22: azotea paving.
    art[22] = () => {
      fill(0, 0, 256, 256, '#e8e2da');
      for (let x = 0; x < 256; x += 32) fill(x, 0, 2, 256, '#7a6d6040');
      for (let y = 0; y < 256; y += 32) fill(0, y, 256, 2, '#7a6d6040');
      speckle(900, '#4a3d3028', 6, 6)
    };
    // 23: striped awning canvas.
    art[23] = () => {
      fill(0, 0, 256, 256, '#f3f0e6');
      for (let x = 0; x < 256; x += 64) fill(x, 0, 32, 256, '#3c6f9c')
    };
    // Signs for invented businesses. A board is about five
    // times wider than tall, so lettering is drawn flattened in the square cell.
    const board = (id, text, ink, back, over) => {
      art[id] = () => {
        fill(0, 0, 256, 256, back);
        c.save();
        c.scale(1, 4.6);
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = 'bold 30px Arial';
        c.fillText(text, 128, over ? 36 : 29, 240);
        if (over) {
          c.font = '14px Arial';
          c.fillText(over, 128, 12, 230)
        }
        c.restore();
        fill(0, 0, 256, 7, ink + '88');
        fill(0, 249, 256, 7, ink + '88')
      }
    };
    board(24, 'LA RESACA', '#fff0c2', '#1f6a78', 'CHIRINGUITO');
    board(25, 'EL CABESTANTE', '#f3d9a0', '#5a2f3a');
    board(26, '✚ FARMACIA ✚', '#ffffff', '#16784a');
    board(27, 'OBRADOR TAMIZ', '#f6ead0', '#7a4a2a');
    board(28, 'MIGA Y MIEL', '#4a2f1a', '#e9b85a', 'PANADERÍA');
    board(29, 'EL RECODO', '#f7e6b8', '#3f5a34');
    board(30, 'BAR JARAMAGO', '#2c2a20', '#d9c43f');
    board(31, 'BAR TRASMALLO', '#e8f0ea', '#1c4a55');
    board(32, 'CAFÉ BARLOA', '#5a2a1c', '#e6cfae');
    board(33, 'CAFÉ HINOJO', '#f4f0dc', '#6a7f3c');
    board(34, 'EL PAVO REAL', '#ffd98a', '#2a4a6a', 'ASADOR');
    board(35, 'LA ZARANDA', '#f8e8d8', '#9a4a5a');
    board(36, 'DESPENSA LEBECHE', '#f0c25a', '#174a58');
    board(37, 'ABASTOS GARUM', '#f7eed8', '#a94c36');
    board(38, 'HOTEL ESTORNINO', '#f7eed8', '#43586a');
    board(39, 'CALIMA', '#f2f0e8', '#7a3a2a', 'HOTEL');
    board(40, 'LA GAMUZA AZUL', '#bfe0ea', '#22304a', 'PUB');
    board(41, 'CENTRO DE SALUD', '#0b5d3b', '#f3f5f0', 'EL RINCONCILLO');
    board(42, 'NTRA. SRA. DE LOS MILAGROS', '#3f2c1a', '#efe6d0', 'COLEGIO');
    // 43: ceramic street names, four to a cell.
    art[43] = () => {
      ['C. CABO SALOU', 'C. CABO FINISTERRE', 'C. CABO MACHICHACO', 'PLAZA VIRGEN DEL MAR'].forEach((t, i) => {
        fill(0, i * 64, 256, 64, '#f4f1e4');
        c.strokeStyle = '#2c55a0';
        c.lineWidth = 5;
        c.strokeRect(5, i * 64 + 5, 246, 54);
        c.fillStyle = '#1e3f86';
        c.font = 'bold 26px Arial';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(t, 128, i * 64 + 33, 228)
      })
    };
    // 44 and 45: information boards on the beach and at the river.
    const notice = (id, title, lines, back) => {
      art[id] = () => {
        fill(0, 0, 256, 256, '#f5f4ee');
        fill(0, 0, 256, 74, back);
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = 'bold 27px Arial';
        c.fillText(title, 128, 39, 240);
        c.fillStyle = '#23343c';
        c.font = '21px Arial';
        lines.forEach((t, i) => c.fillText(t, 128, 106 + i * 34, 236))
      }
    };
    notice(44, 'PLAYA DE EL RINCONCILLO', ['Algeciras', 'Duchas y aseos', 'Pasarela accesible', 'Respeta la playa'], '#1b6a9c');
    notice(45, 'PARAJE NATURAL', ['Marismas del río Palmones', 'Respeta las dunas', 'Aves protegidas'], '#4c7040');
    art.forEach((draw, id) => {
      c.save();
      c.translate(id % 8 * 256, floor(id / 8) * 256);
      c.beginPath();
      c.rect(0, 0, 256, 256);
      c.clip();
      draw();
      c.restore()
    });
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 4;
    return tex
  }

  const skin = new T.MeshBasicMaterial({ map: sheet(), vertexColors: true, side: T.DoubleSide, alphaTest: .45 });
  skin.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float cell=floor(vMapUv.x/128.);
      float slot=cell>63.5?12.:cell;
      vec2 frac=fract(vMapUv);
      vec2 at=(vec2(mod(slot,8.),floor(slot/8.))+.006+.988*frac)/8.;
      diffuseColor*=textureGrad(map,at,dFdx(vMapUv)/8.,dFdy(vMapUv)/8.);
    `)
  };

  // Geometry drawn with the sheet, collected per streamed cell.
  let points = [], tints = [], coords = [];
  function quadUV(a, b, c, d, cell, hex, U = 1, V = 1, f = 1, v0 = 0) {
    // a, b along the foot and c, d above them; texture top follows c, d.
    points.push(...a, ...b, ...c, ...a, ...c, ...d);
    const k = col(hex);
    const lo = v0 + V - .0015, hi = v0 + .0015, l = cell * 128 + .0015, r = cell * 128 + U - .0015;
    coords.push(l, lo, r, lo, r, hi, l, lo, r, hi, l, hi);
    for (let i = 0; i < 6; i++) tints.push(k.r * f, k.g * f, k.b * f)
  }
  // A rectangle on a vertical plane between two plan points.
  function panel(ax, az, bx, bz, y0, y1, cell, hex, U = 1, V = 1, f = 1, v0 = 0) {
    quadUV([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], cell, hex, U, V, f, v0)
  }
  // A rectangle of width w centred t metres along a wall, standing just proud of it.
  function opening(e, t, w, y0, y1, cell, out = .03, hex = 0xffffff, U = 1, V = 1) {
    const u = (e.bx - e.ax) / e.d, v = (e.bz - e.az) / e.d;
    const x = e.ax + u * t + e.nx * out, z = e.az + v * t + e.nz * out;
    panel(x - u * w / 2, z - v * w / 2, x + u * w / 2, z + v * w / 2, y0, y1, cell, hex, U, V)
  }
  const along = (e, t, out = 0) => {
    const u = (e.bx - e.ax) / e.d, v = (e.bz - e.az) / e.d;
    return [e.ax + u * t + e.nx * out, e.az + v * t + e.nz * out]
  };
  const faceAngle = e => atan2(e.bz - e.az, e.bx - e.ax);
  function roofFace(a, b, c, d, hex, f = 1) {
    const w = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const s = hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    quadUV(a, b, c, d, 13, hex, max(.5, w / 1.6), max(.4, s / 1.8), f)
  }
  function flatRoof(p, y, cell, hex) {
    const ring = [];
    for (let i = 0; i < p.length; i += 2) ring.push(new T.Vector2(p[i], p[i + 1]));
    const k = col(hex);
    for (const face of T.ShapeUtils.triangulateShape(ring, []))
      for (const i of face) {
        points.push(p[i * 2], y, p[i * 2 + 1]);
        // Offset the planar coordinates so they stay inside one atlas address.
        coords.push(cell * 128 + (p[i * 2] - p[0]) / 3 + 40, (p[i * 2 + 1] - p[1]) / 3 + 40);
        tints.push(k.r, k.g, k.b)
      }
  }

  // Small solid prop helpers shared by terraces and street furniture.
  function strut(x, y, z, X, Y, Z, w, k) {
    const d = hypot(X - x, Z - z);
    const u = d ? (Z - z) / d * w / 2 : w / 2, v = d ? (x - X) / d * w / 2 : 0;
    quad([x - u, y, z - v], [x + u, y, z + v], [X + u, Y, Z + v], [X - u, Y, Z - v], k);
    if (d) quad([x, y - w / 2, z], [X, Y - w / 2, Z], [X, Y + w / 2, Z], [x, y + w / 2, z], k, .8);
    else quad([x, y, z - w / 2], [x, y, z + w / 2], [X, Y, Z + w / 2], [X, Y, Z - w / 2], k, .8)
  }
  function parasol(x, z, hex, r = 1.15, h = 2.25) {
    const g = elevation(x, z);
    cylinder(x, z, g - .1, .035, h + .1, 0xd8d6cf, 6);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, b = a + PI / 4;
      tri([x, g + h + .42, z], [x + r * cos(a), g + h, z + r * sin(a)], [x + r * cos(b), g + h, z + r * sin(b)], hex, i % 2 ? 1 : .84)
    }
  }
  function table(x, z) {
    const g = elevation(x, z);
    cylinder(x, z, g, .04, .72, 0x6f7476, 5);
    disc(x, g + .74, z, .42, .42, 0xd9d8d2, 9);
    for (const side of [-1, 1]) {
      box(x + side * .68, g + .42, z, .42, .05, .42, 0x386f8c);
      box(x + side * .88, g + .47, z, .06, .45, .42, 0x386f8c);
      for (const a of [-.16, .16])
        for (const b of [-.16, .16]) box(x + side * .68 + a, g, z + b, .035, .43, .035, 0xb9bec0)
    }
  }

  // ------------------------------------------------------------------- houses
  const renders = [0xf8f5ec, 0xf8f5ec, 0xe8bd76, 0xf4f1ea, 0xe6b880, 0xf6efdc, 0xe9b98c, 0xf1e3bf,
    0xefd58c, 0xedc0a6, 0xe2b46a, 0xf6f3ec, 0xf8f5ec, 0xe5a884, 0xc27058, 0xf2dcb4];
  // One roof in twelve is of blue glazed tile.
  const tiles = [0xc96a48, 0xb75a3f, 0xd57f57, 0xa95440, 0xc2714f, 0xc96a48, 0xb75a3f, 0x8a6a58, 0xa95440, 0xc2714f, 0xbd6a4c, 0x4a6ea8];
  const porto = h => h.cx > -250 && h.cx < -128 && h.cz > -3492 && h.cz < -3340;

  function wallBand(e, y0, y1, cell, hex, out = 0, scale = 3, f = 1) {
    panel(e.ax + e.nx * out, e.az + e.nz * out, e.bx + e.nx * out, e.bz + e.nz * out, y0, y1, cell, hex,
      max(.2, e.d / scale), max(.2, (y1 - y0) / scale), f)
  }

  function hipRoof(h, top, hex, detail) {
    const o = .42, ca = cos(h.a), sa = sin(h.a);
    const W = (u, v, y) => [h.cx + u * ca - v * sa, y, h.cz + u * sa + v * ca];
    const u0 = h.u0 - o, u1 = h.u1 + o, v0 = h.v0 - o, v1 = h.v1 + o;
    const lengthwise = u1 - u0 >= v1 - v0;
    const half = min(u1 - u0, v1 - v0) / 2;
    const rise = min(2.1, half * .42), eave = top - .05, ridge = top + rise;
    const a = lengthwise ? W(u0 + half, (v0 + v1) / 2, ridge) : W((u0 + u1) / 2, v0 + half, ridge);
    const b = lengthwise ? W(u1 - half, (v0 + v1) / 2, ridge) : W((u0 + u1) / 2, v1 - half, ridge);
    const A = W(u0, v0, eave), B = W(u1, v0, eave), C = W(u1, v1, eave), D = W(u0, v1, eave);
    if (lengthwise) {
      roofFace(A, B, b, a, hex, 1.05);
      roofFace(C, D, a, b, hex, .93);
      roofFace(D, A, a, a, hex, .98);
      roofFace(B, C, b, b, hex, .9)
    } else {
      roofFace(A, B, a, a, hex, 1.02);
      roofFace(B, C, b, a, hex, .9);
      roofFace(C, D, b, b, hex, .95);
      roofFace(D, A, a, b, hex, 1.05)
    }
    // Eaves boards, then the ridge tiles.
    const corners = [A, B, C, D];
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4];
      panel(p[0], p[2], q[0], q[2], eave - .16, eave, 0, 0xe4d3a8, max(.2, hypot(q[0] - p[0], q[2] - p[2]) / 3), .2)
    }
    flatRoof(h.p, top - .02, 0, 0xc9b9a2);
    if (detail && !low) {
      const d = hypot(b[0] - a[0], b[2] - a[2]);
      if (d > .4) box((a[0] + b[0]) / 2, ridge - .03, (a[2] + b[2]) / 2, d + .25, .13, .26, 0xa4553b,
        atan2(b[2] - a[2], b[0] - a[0]))
    }
  }

  function awning(e, t, w, y, k) {
    const [x, z] = along(e, t, .05), [X, Z] = along(e, t, .9);
    const u = (e.bx - e.ax) / e.d * w / 2, v = (e.bz - e.az) / e.d * w / 2;
    quadUV([X - u, y - .42, Z - v], [X + u, y - .42, Z + v], [x + u, y, z + v], [x - u, y, z - v], 23, k, w / 1.4, 1)
  }

  function acUnit(e, t, y) {
    const [x, z] = along(e, t, .19);
    box(x, y, z, .82, .55, .34, 0xd9d8d2, faceAngle(e));
    const [X, Z] = along(e, t, .37);
    box(X, y + .1, Z, .34, .34, .02, 0x777b7d, faceAngle(e))
  }

  function lantern(e, t, y) {
    const [x, z] = along(e, t, .17);
    box(x, y, z, .18, .32, .18, 0x25292a, faceAngle(e));
    box(x, y + .05, z, .13, .2, .2, 0xf6dfa4, faceAngle(e))
  }

  function house(h, detail) {
    const r = hashed(h.cx, h.cz);
    const e = edgesOf(h);
    const block = h.area > 420 || h.floors >= 3;
    const coast = porto(h);
    const tint = coast ? 0xf7f6f0 : block ? choose(r, [0xf6f2e8, 0xf6f2e8, 0xf1e6cc, 0xeeeae2]) : choose(r, renders);
    const trim = coast ? 0x243f86 : choose(r, [0xe8c67a, 0xc96f4e, 0xf7f4ec, 0xf7f4ec, 0xf7f4ec, 0xefe3cc, 0x8c5138, 0xb9694a, 0x6f8fc4]);
    const roofTile = choose(r, tiles);
    const floor0 = h.level, storey = h.floors === 1 ? 3.15 : 3.08;
    const top = floor0 + h.floors * storey + .12, foot = h.foot - .5;
    const fill = h.area / max(1, (h.u1 - h.u0) * (h.v1 - h.v0));
    const special = h.special;
    const pitched = !block && !coast && fill > .83 && h.n <= 8 && h.area > 42 && h.area < 330 &&
      r() < (h.floors === 1 ? .6 : .46) && !special;
    const parapet = pitched ? 0 : h.area < 30 ? .25 : block ? 1 : .86;
    const plinth = !block && r() < .34 ? choose(r, [14, 16]) : 0;
    const plinthTint = plinth === 14 ? 0xffffff : choose(r, [0xc9b07c, 0xb98a6a, 0x9c9a92]);
    const windowCell = coast ? 8 : block ? choose(r, [2, 2, 9, 8]) : choose(r, [1, 1, 2, 2, 2, 2, 2, 1, 3]);
    // The longest street wall carries the front door.
    let front = null;
    for (const s of e) if (s.street && s.d > 2.4 && (!front || s.d > front.d)) front = s;
    if (!front) for (const s of e) if (!s.party && s.d > 2.4 && (!front || s.d > front.d)) front = s;

    // Fronts that carry a signboard keep balconies and air conditioners clear of it.
    const signed = h.signs.map(sign => shopWall(e, sign));
    for (const s of e) {
      const hidden = s.party && s.party.level + s.party.floors * 3.1 >= top + parapet - .2;
      if (hidden) continue;
      wallBand(s, foot, top + parapet, 0, tint);
      if (plinth && s.street) wallBand(s, foot, floor0 + .72, plinth, plinthTint, .022, 1.6);
      else if (!s.party) wallBand(s, foot, floor0 + .5, 0, plinthTint, .02, 3, .94);
      if (parapet > .5) {
        // Coping, inner face of the parapet and a tiled brow over street fronts.
        wallBand(s, top + parapet, top + parapet + .07, 0, trim, .05);
        wallBand(s, top - .05, top + parapet, 0, 0xd9d4c8, -.18);
        const [x, z] = along(s, 0, .06), [X, Z] = along(s, s.d, .06), [U, W] = along(s, s.d, -.2), [u, w] = along(s, 0, -.2);
        quadUV([x, top + parapet + .07, z], [X, top + parapet + .07, Z], [U, top + parapet + .075, W],
          [u, top + parapet + .075, w], 0, trim, max(.2, s.d / 3), .15);
        if (s.street && !block && !coast && floor(h.cz) % 3 === 0) {
          const [a, b] = along(s, -.1, .34), [c1, d1] = along(s, s.d + .1, .34), [m, n] = along(s, s.d + .1, -.02), [o, q] = along(s, -.1, -.02);
          roofFace([a, top + .34, b], [c1, top + .34, d1], [m, top + parapet + .09, n], [o, top + parapet + .09, q], roofTile, 1.03)
        }
      }
      if (coast || block && h.area > 420) {
        wallBand(s, top - .02, top + .5, 0, coast ? trim : 0xd9b070, .045);
        if (h.floors > 1) wallBand(s, floor0 + storey - .08, floor0 + storey + .14, 0, 0xe8e5dc, .05)
      } else if (h.floors > 1 && !s.party && r() < .45) wallBand(s, floor0 + storey - .1, floor0 + storey + .08, 0, trim, .045);
      if (s.party && s.d > 2.4) {
        // Above a lower neighbour the party wall shows its own patches and pipes.
        const from = s.party.level + s.party.floors * 3.1;
        if (top - from > 2) partySkin(s, max(foot, from - .3), top + .1, tint, h.floors, detail)
      }
      if (s.party || s.d < 1.9) continue;

      const spacing = block ? 3.3 : 3.05;
      const bays = max(1, floor(s.d / spacing));
      const step = s.d / bays;
      const doorBay = s === front ? floor(r() * bays) : -1;
      const garageBay = s === front && !block && bays > 1 && r() < .62 ? (doorBay + 1) % bays : -1;
      const blind = !s.street && r() < .1;
      for (let level = 0; level < h.floors; level++) {
        const y = floor0 + level * storey;
        for (let k = 0; k < bays; k++) {
          const t = step * (k + .5);
          if (level === 0 && k === doorBay) {
            const w = min(1.12, step - .5), cell = block ? 5 : choose(r, [4, 4, 5]);
            opening(s, t, w + .22, y - .02, y + 2.42, 0, .028, trim);
            opening(s, t, w, y + .02, y + 2.3, cell, .045);
            if (!detail) continue;
            const [x, z] = along(s, t, .2);
            box(x, y - .3, z, w + .4, .32, .4, 0xb06a52, faceAngle(s));
            if (!block && r() < .55) {
              const [a, b] = along(s, t - w * .85, .62), [c1, d1] = along(s, t + w * .85, .62);
              const [m, n] = along(s, t + w * .85, .03), [o, q] = along(s, t - w * .85, .03);
              roofFace([a, y + 2.5, b], [c1, y + 2.5, d1], [m, y + 2.86, n], [o, y + 2.86, q], roofTile, 1.05)
            }
            if (!low && r() < .6) lantern(s, t + w / 2 + .34 < s.d ? t + w / 2 + .3 : t - w / 2 - .3, y + 1.9);
            continue
          }
          if (level === 0 && k === garageBay && step > 2.7) {
            const w = min(2.7, step - .35);
            opening(s, t, w + .24, y - .25, y + 2.5, 0, .028, 0xd8cdb4);
            opening(s, t, w, y - .2, y + 2.36, choose(r, [6, 6, 7]), .048);
            continue
          }
          if (h.area < 45) continue;
          if (blind || !s.street && r() < .34) {
            // Bathrooms and larders: a small high window, or nothing.
            if ((k * 3 + level + floor(h.cx)) % 4 === 0) {
              opening(s, t, .74, y + 1.5, y + 2.24, 0, .028, 0xd8cfbb);
              opening(s, t, .56, y + 1.58, y + 2.16, windowCell === 3 ? 2 : windowCell, .048)
            }
            continue
          }
          if (level > 0 && block && (k + level) % 2 === 0 && s.d > 6 && s.street && !(level === 1 && signed.includes(s))) {
            // Balcony with a slab and an open railing.
            const w = min(2.4, step - .4);
            opening(s, t, min(1.7, w), y + .08, y + 2.32, 9, .04);
            const [x, z] = along(s, t, .42);
            box(x, y - .1, z, w, .16, .84, 0xe8e4da, faceAngle(s));
            const [a, b] = along(s, t - w / 2, .82), [c1, d1] = along(s, t + w / 2, .82);
            panel(a, b, c1, d1, y + .06, y + 1.04, FENCE, 0xffffff, w / .9, 1);
            for (const side of [-1, 1]) {
              const [m, n] = along(s, t + side * w / 2, .02), [o, q] = along(s, t + side * w / 2, .82);
              panel(m, n, o, q, y + .06, y + 1.04, FENCE, 0xffffff, 1, 1)
            }
            continue
          }
          const round = !block && level === 0 && !s.street && r() < .07;
          const w = round ? .72 : min(step - .5, windowCell === 8 ? 1.5 : block ? 1.45 : 1.12);
          const sill = y + (round ? 1.55 : level ? .95 : 1.02), head = sill + (round ? .72 : 1.22);
          if (!round) opening(s, t, w + .2, sill - .1, head + .09, 0, .028, block && !coast ? 0xe2dccb : trim === 0xf7f4ec ? 0xd8cfbb : trim);
          opening(s, t, w, sill, head, round ? 20 : windowCell, .048, round ? tint : 0xffffff);
          if (!detail || low) continue;
          const [x, z] = along(s, t, .1);
          if (!round) box(x, sill - .13, z, w + .24, .07, .18, 0xe9e2d0, faceAngle(s));
          if (s.street && !block && level === 0 && windowCell !== 3 && r() < .55) {
            // The bellied iron reja stands out from the wall.
            const [a, b] = along(s, t - w / 2 - .05, .19), [c1, d1] = along(s, t + w / 2 + .05, .19);
            panel(a, b, c1, d1, sill - .08, head + .06, FENCE, 0xffffff, w / .66, 1)
          } else if (s.street && !signed.includes(s) && r() < .09) awning(s, t, w + .5, head + .42, choose(r, [0xffffff, 0xf2b7a4, 0xd9e7b7]))
        }
      }
      if (!detail || low) continue;
      if (r() < .22 && s.d > 4 && !signed.includes(s)) acUnit(s, .8 + r() * (s.d - 1.6), floor0 + (h.floors - 1) * storey + 2.35);
      if (s.street && r() < .5) {
        const [x, z] = along(s, .2, .08);
        box(x, floor0, z, .09, top - floor0, .09, 0xc9c6bd)
      }
    }

    // Roof.
    if (pitched) hipRoof(h, top, roofTile, detail);
    else {
      flatRoof(h.p, top, 22, block ? choose(r, [0xc9a191, 0xbdb7ac, 0xd9d4c8]) : choose(r, [0xc98b70, 0xbf8068, 0xcfc7b8, 0xd8d0c0]));
      if (detail && h.area > 45) {
        const inside = () => {
          for (let i = 0; i < 9; i++) {
            const u = h.u0 + r() * (h.u1 - h.u0), v = h.v0 + r() * (h.v1 - h.v0);
            const x = h.cx + u * cos(h.a) - v * sin(h.a), z = h.cz + u * sin(h.a) + v * cos(h.a);
            if ([[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([dx, dz]) => insideRing(x + dx, z + dz, h.p))) return [x, z]
          }
          return null
        };
        const spot = inside();
        if (spot && r() < .46) {
          // Stair castillete on the azotea.
          box(spot[0], top, spot[1], 2, 2.1, 1.8, tint, h.a);
          box(spot[0], top + 2.1, spot[1], 2.2, .12, 2, trim, h.a)
        }
        if (!low) {
          const antenna = inside();
          if (antenna && r() < .7) {
            box(antenna[0], top, antenna[1], .05, 2.3, .05, 0x6b7072);
            for (let i = 0; i < 4; i++) box(antenna[0], top + 1.6 + i * .2, antenna[1], .7 - i * .11, .025, .025, 0x8a9092, h.a)
          }
          const heater = inside();
          if (heater && r() < .3) {
            const [x, z] = heater, c1 = cos(h.a), s1 = sin(h.a);
            const P = (u, v, y) => [x + u * c1 - v * s1, y, z + u * s1 + v * c1];
            quadUV(P(-.7, .55, top + .15), P(.7, .55, top + .15), P(.7, -.4, top + .85), P(-.7, -.4, top + .85), 21, 0xffffff);
            const tank = P(0, -.6, 0);
            cylinder(tank[0], tank[2], top + .75, .24, .42, 0xd5d8da, 8)
          }
          const stack = inside();
          if (stack && r() < .5) {
            box(stack[0], top, stack[1], .5, .95, .5, tint, h.a);
            box(stack[0], top + .95, stack[1], .68, .1, .68, roofTile, h.a)
          }
        }
      }
    }
    if (special === 'solar') {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j += 2) {
          const x = h.cx + i * 2.6, z = h.cz + j * 1.7;
          if (!insideRing(x, z, h.p)) continue;
          quadUV([x - 1.1, top + .12, z + .7], [x + 1.1, top + .12, z + .7], [x + 1.1, top + .75, z - .7],
            [x - 1.1, top + .75, z - .7], 21, 0xffffff)
        }
    }
    for (const sign of h.signs) signBoard(e, sign, detail, floor0, top + parapet, h.floors)
  }

  // ------------------------------------------------------------ establishments
  // [name, x, z, sheet cell, kind]. Positions follow OpenStreetMap; businesses are invented.
  const places = [
    ['El Cabestante', 126, -3948, 25, 'bar'],
    ['La Gamuza Azul', -705, -3057, 40, 'bar'],
    ['El Recodo', -536, -2932, 29, 'bar'],
    ['Bar Jaramago', -552, -2905, 30, 'bar'],
    ['Bar Trasmallo', -726, -3031, 31, 'bar'],
    ['Café Barloa', -620, -3030, 32, 'bar'],
    ['Café Hinojo', -734, -3013, 33, 'bar'],
    ['Asador El Pavo Real', -809, -3037, 34, 'shop'],
    ['Farmacia de la Playa', -570, -3028, 26, 'pharmacy'],
    ['Obrador Tamiz', -598, -3029, 27, 'shop'],
    ['Miga y Miel', -768, -3035, 28, 'shop'],
    ['La Zaranda', -381, -3377, 35, 'bar'],
    ['Despensa Lebeche', -266, -3586, 36, 'shop'],
    ['Abastos Garum', -880, -2796, 37, 'store'],
    ['Centro de Salud', -708, -3247, 41, 'public'],
    ['Colegio Nuestra Señora de los Milagros', -576, -3058, 42, 'public'],
    ['Hotel Estornino', -240, -3338, 38, 'hotel'],
    ['Hotel Calima', -590, -2650, 39, 'hotel']
  ];
  function footprintDistance(h, x, z) {
    if (insideRing(x, z, h.p)) return 0;
    let d = Infinity;
    for (let i = 0; i < h.p.length; i += 2) {
      const j = (i + 2) % h.p.length;
      d = min(d, segmentDistance(x, z, h.p[i], h.p[i + 1], h.p[j], h.p[j + 1]))
    }
    return d
  }
  for (const [name, x, z, cell, kind] of places) {
    let best = null, d = 34;
    for (const h of houses) {
      if (abs(h.cx - x) > 90 || abs(h.cz - z) > 90 || h.area < 30) continue;
      const q = footprintDistance(h, x, z) - min(5, Math.sqrt(h.area) * .2);
      if (q < d) {
        d = q;
        best = h
      }
    }
    if (!best) continue;
    best.signs.push({ name, x, z, cell, kind });
    if (name === 'El Cabestante') best.special = 'solar'
  }

  // The outward wall nearest the mapped point, preferring one on a street.
  function shopWall(e, sign) {
    let wall = null, best = Infinity;
    for (const s of e) {
      if (s.party || s.d < 2.4) continue;
      const q = hypot(s.mx - sign.x, s.mz - sign.z) - (s.street ? 12 : 0) - min(6, s.d * .4);
      if (q < best) {
        best = q;
        wall = s
      }
    }
    return wall
  }

  function signBoard(e, sign, detail, floor0, roof, floors) {
    const wall = shopWall(e, sign);
    if (!wall) return;
    const w = min(wall.d - .3, sign.kind === 'store' || sign.kind === 'hotel' ? 9 : 4.8);
    const t = wall.d / 2;
    const h = min(.95, max(.45, w * .19));
    const y = floors > 1 ? floor0 + 2.62 : min(roof - .1, floor0 + 3.4) - h;
    opening(wall, t, w, y, y + h, sign.cell, .14);
    const trade = sign.kind === 'shop' || sign.kind === 'bar' || sign.kind === 'pharmacy';
    if (trade) opening(wall, t, min(w, 3.6), floor0 + .05, floor0 + 2.42, 18, .07);
    if (!detail) return;
    if (sign.kind === 'pharmacy') {
      // The projecting cross hangs clear above the board.
      const at = min(wall.d - .4, t + w / 2), top = y + h + .5;
      const [x, z] = along(wall, at, .6), [a, b] = along(wall, at, .05);
      strut(a, top + .38, b, x, top + .38, z, .05, 0x55595b);
      box(x, top - .1, z, .62, .2, .1, 0x19b45f, faceAngle(wall) + PI / 2);
      box(x, top - .31, z, .2, .62, .1, 0x19b45f, faceAngle(wall) + PI / 2)
    }
    if (sign.kind === 'bar' || sign.kind === 'shop')
      awning(wall, t, w, floor0 + 2.58, choose(hashed(sign.x, sign.z), [0xffffff, 0xf1c9a8, 0xc9dcb4]))
  }

  // Terraces stand between a bar and the carriageway, never on it.
  const seats = [];
  for (const h of houses) for (const sign of h.signs) {
    if (sign.kind !== 'bar') continue;
    const wall = shopWall(edgesOf(h), sign);
    if (!wall) continue;
    const mine = [];
    for (let t = 1.2; t < wall.d - 1 && mine.length < 3; t += 2.4) {
      const [x, z] = along(wall, t, 1.55);
      if (roadGap(x, z) > 1.05 && !houseAt(x, z)) mine.push([x, z])
    }
    for (const [x, z] of mine) {
      seats.push([x, z]);
      solidCircle(x, z, .45);
      site(x, z, detail => {
        if (!detail) return;
        table(x, z);
        parasol(x, z, 0xf3efe2, 1.05)
      })
    }
  }
  const terraceAt = (x, z) => seats.some(([a, b]) => hypot(a - x, b - z) < 2);

  // ------------------------------------------------------------- garden walls
  // Whitewashed tapias line the lanes between the carriageway and the houses.
  const lots = [
    [[-284.6,-3559, -323.8,-3494, -298.8,-3488.5, -263.4,-3549], 'sand'],
    [[-255.6,-3532.7, -284,-3483, -252,-3471, -247,-3475, -229,-3524], 'sand'],
    [[-270.7,-3327, -279,-3297, -261,-3291, -250.6,-3321], 'asphalt'],
    [[-170.6,-3676, -181,-3640, -88.5,-3612, -78,-3648], 'sand'],
    [[93.6,-3979, 77,-3941, 122,-3931, 111,-3944], 'sand'],
    [[-506,-3030, -507,-2949, -467,-2943, -460,-2992, -468,-3008, -483,-3025], 'asphalt'],
    [[-686,-2437, -694.5,-2418, -620,-2384, -611,-2405], 'asphalt']
  ];
  const plaza = [-310,-3225, -293,-3217, -313,-3176, -327.5,-3183];
  const pools = [
    [-232,-3421, -226,-3427, -210,-3423, -206,-3412, -213,-3406, -228,-3409],
    [-549,-2853, -540,-2857, -531,-2852, -533,-2844, -541,-2847, -548,-2843],
    [-558,-2803, -549,-2807, -542,-2801, -546,-2794, -551,-2798, -557,-2796],
    [-561,-2723, -553,-2727, -548,-2720, -552,-2713, -560,-2715]
  ].filter(p => {
    for (let i = 0; i < p.length; i += 2) if (houseAt(p[i], p[i + 1]) || roadGap(p[i], p[i + 1]) < .8) return false;
    return true
  });
  const chiringuito = [-89.2,-3572, -105.8,-3579.6, -107.1,-3577, -106.1,-3576.2, -105.8,-3573.3, -107.6,-3571.1, -110.2,-3570.8, -110.6,-3570, -94,-3561.7];
  const inAny = (x, z, list) => list.some(p => insideRing(x, z, p));
  const inLot = (x, z) => lots.some(([p]) => insideRing(x, z, p));
  const salou = segments.filter(s => s.name === 'Calle Cabo Salou');
  const salouEnd = [-143.2, -3491.6];
  // Boardwalks from the houses, lots and lanes down to the water.
  const boardwalks = [
    [-135,-3503, -124,-3498, -112,-3494],
    [-274,-3250, -255,-3241, -238,-3233],
    [-294,-3206, -277,-3197, -262,-3189],
    [-329,-3146, -320,-3140, -300,-3130],
    [-352,-3113, -336,-3106, -316,-3096],
    [-421,-2971, -396,-2956, -373,-2941, -362,-2934],
    [-465,-2874, -431,-2864, -398,-2854],
    [-485,-2759, -447,-2754, -422,-2750],
    [-516,-2188, -499,-2211, -488,-2222]
  ];
  function boardGap(x, z) {
    let best = 60;
    for (const p of boardwalks)
      for (let i = 2; i < p.length; i += 2) best = min(best, segmentDistance(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]));
    return best
  }

  function wallSpot(x, z) {
    if (houseAt(x, z) || roadGap(x, z) < .12 || walkGap(x, z) < 1.3 || boardGap(x, z) < 1.8) return false;
    if (terraceAt(x, z) || inAny(x, z, pools) || insideRing(x, z, plaza) || insideRing(x, z, chiringuito)) return false;
    if (inLot(x, z)) return false;
    if (z > north && z < south && x > shoreAt(z).bank - 1) return false;
    return elevation(x, z) > .5
  }

  // One run of garden wall from A to B, styled by the plot it encloses.
  function tapia(ax, az, bx, bz, style, seedValue) {
    const d = hypot(bx - ax, bz - az);
    if (d < .5) return;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, a = atan2(bz - az, bx - ax);
    solidBox(mx, mz, d, .24, a);
    const nx = -(bz - az) / d * .11, nz = (bx - ax) / d * .11;
    site(mx, mz, detail => {
      const r = generator(seedValue);
      const steps = max(1, Math.ceil(d / 3));
      for (let i = 0; i < steps; i++) {
        const x = ax + (bx - ax) * i / steps, z = az + (bz - az) * i / steps;
        const X = ax + (bx - ax) * (i + 1) / steps, Z = az + (bz - az) * (i + 1) / steps;
        const g = elevation(x, z), G = elevation(X, Z), L = d / steps;
        const face = (h0, h1, cell, hex, out, scale = 2) => {
          for (const side of [1, -1]) {
            const u = nx * side * out, v = nz * side * out;
            quadUV([x + u, g + h0, z + v], [X + u, G + h0, Z + v], [X + u, G + h1, Z + v], [x + u, g + h1, z + v],
              cell, hex, max(.2, L / scale), max(.15, (h1 - h0) / scale))
          }
        };
        const cap = (h, hex, cell = 0) => {
          quadUV([x + nx * 1.5, g + h, z + nz * 1.5], [X + nx * 1.5, G + h, Z + nz * 1.5],
            [X - nx * 1.5, G + h + .03, Z - nz * 1.5], [x - nx * 1.5, g + h + .03, z - nz * 1.5], cell, hex, max(.3, L / 1.5), .3);
          if (detail) face(h - .07, h, 0, hex, 1.5)
        };
        if (style === 0) {          // whitewash with a terracotta lattice
          face(-.4, 1.02, 0, 0xf8f6f0, 1);
          face(1.02, 1.62, 10, 0xffffff, .8, .62);
          face(1.62, 1.74, 0, 0xf8f6f0, 1);
          cap(1.74, 0xd07250, 13)
        } else if (style === 1) {   // tall whitewashed wall
          face(-.4, 1.98, 0, 0xf6f4ee, 1);
          cap(1.98, 0xd07a55, 13)
        } else if (style === 2) {   // low wall and iron railing
          face(-.4, .82, 0, 0xf6f2e6, 1);
          cap(.82, 0xd9b877);
          face(.85, 1.8, FENCE, 0xffffff, .2, .9)
        } else if (style === 3) {   // cream render with white lattice
          face(-.4, 1.15, 0, 0xf0ddae, 1);
          face(1.15, 1.7, 11, 0xffffff, .8, .56);
          cap(1.74, 0xe9e4d6)
        } else if (style === 4) {   // stone plinth, white wall, railing
          face(-.4, .62, 14, 0xffffff, 1.06, 1.4);
          face(.62, 1.18, 0, 0xf8f6f0, 1);
          cap(1.18, 0xc96a48, 13);
          face(1.2, 1.85, FENCE, 0xffffff, .2, .9)
        } else if (style === 7) {   // bare concrete blocks
          face(-.4, 2.02, 16, 0xc3beb4, 1, 1.6);
          cap(2.02, 0xb5b0a6)
        } else if (style === 8) {   // tall render in the colour of the house
          face(-.4, .7, 14, 0xffffff, 1.06, 1.4);
          face(.7, 2, 0, seedValue % 3 ? 0xe9bd84 : 0xc27058, 1);
          cap(2, 0xc96a48, 13)
        } else if (style === 9) {   // split blocks, ochre
          face(-.4, 1.95, 16, 0xe3c590, 1, 1.6);
          cap(1.95, 0xd2b27c)
        } else if (style === 5) {   // the tall ochre blockwork of Cabo Salou
          face(-.4, 2.85, 16, 0xdda942, 1, 2);
          cap(2.86, 0xc89434)
        } else {                    // the low ochre wall closing the lane
          face(-.4, .86, 16, 0xe0ab48, 1.2, 1.6);
          cap(.86, 0xc99338);
          face(.9, 1.32, FENCE, 0xffffff, .2, .9)
        }
        if (style === 5 && i % 3 === 1) {
          for (const side of [1, -1]) {
            const u = nx * side * 1.12, v = nz * side * 1.12;
            panel(x + u + (X - x) * .2, z + v + (Z - z) * .2, x + u + (X - x) * .62, z + v + (Z - z) * .62,
              g + .02, g + 2.12, 19, 0xffffff)
          }
        }
      }
      if (detail && style < 5 && !low && r() < .24) {
        // Greenery spilling over the top.
        const t = r(), x = ax + (bx - ax) * t + nx * 2, z = az + (bz - az) * t + nz * 2;
        if (roadGap(x, z) > .3) shrub(x, elevation(x, z) + 1.45, z, .6, .68)
      }
    })
  }

  function gate(ax, az, bx, bz, cell) {
    const d = hypot(bx - ax, bz - az), a = atan2(bz - az, bx - ax);
    solidBox((ax + bx) / 2, (az + bz) / 2, d, .24, a);
    const nx = -(bz - az) / d * .03, nz = (bx - ax) / d * .03;
    site((ax + bx) / 2, (az + bz) / 2, detail => {
      const g = elevation((ax + bx) / 2, (az + bz) / 2);
      for (const side of [1, -1])
        panel(ax + nx * side, az + nz * side, bx + nx * side, bz + nz * side, g - .05, g + 1.9, cell, 0xffffff);
      for (const [x, z] of [[ax, az], [bx, bz]]) {
        const h = elevation(x, z), post = .18;
        for (const [u, v, U, V] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
          panel(x + u * post, z + v * post, x + U * post, z + V * post, h - .4, h + 2.12, 15, 0xffffff, .3, 1.6);
        if (detail) box(x, h + 2.12, z, .48, .12, .48, 0xb8603f, a)
      }
    })
  }

  // Lay walls along both sides of the local lanes.
  const laid = new Map();
  function claimed(x, z) {
    const i = floor(x / 3), j = floor(z / 3);
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++)
        for (const [a, b] of laid.get((i + u) * 10000 + j + v) || []) if (hypot(a - x, b - z) < 1.1) return true;
    return false
  }
  function claim(x, z) {
    const id = floor(x / 3) * 10000 + floor(z / 3);
    if (!laid.has(id)) laid.set(id, []);
    laid.get(id).push([x, z])
  }
  // Recesses where neighbours park off the carriageway: [x0, x1, side].
  const recesses = [[-236, -214, -1]];
  function lane(s) {
    const d = s.d;
    if (d < 4 || s.w < 5) return;
    const u = (s.X - s.x) / d, v = (s.Z - s.z) / d;
    const isSalou = s.name === 'Calle Cabo Salou';
    for (const side of [-1, 1]) {
      const nx = -v * side, nz = u * side;
      let run = [];
      const flush = () => {
        if (run.length > 1) {
          let start = 0;
          while (start < run.length - 1) {
            const first = run[start];
            const r = hashed(floor(first[0] / 11), floor(first[1] / 11) + side);
            const end = min(run.length - 1, start + 3 + floor(r() * 5));
            const last = run[end];
            const ochre = isSalou && side > 0;
            const style = isSalou ? ochre ? 5 : 0 : choose(r, [0, 1, 1, 7, 3, 4, 1, 2, 8, 9]);
            let from = first;
            if (!ochre && end - start >= 3 && r() < .72) {
              from = run[start + 2];
              gate(first[0], first[1], from[0], from[1], choose(r, [6, 6, 7, 5]))
            }
            tapia(from[0], from[1], last[0], last[1], style, floor(first[0] * 31 + first[1]));
            start = end
          }
          for (const [x, z] of run) claim(x, z)
        }
        run = []
      };
      const steps = max(1, Math.round(d / 1.5));
      for (let i = 0; i <= steps; i++) {
        const t = d * i / steps;
        const px = s.x + u * t, pz = s.z + v * t;
        let offset = s.w / 2 + (s.w >= 9 ? 2.3 : .42);
        if (isSalou && recesses.some(([x0, x1, q]) => q === side && px > x0 && px < x1)) offset = s.w / 2 + 2.25;
        const x = px + nx * offset, z = pz + nz * offset;
        let ok = inDistrict(x, z) && wallSpot(x, z) && !claimed(x, z);
        // Walls only where there is a plot behind them.
        if (ok && !(isSalou && px > -262)) ok = [2, 5, 8, 11].some(k => houseAt(x + nx * k, z + nz * k));
        if (ok) {
          const previous = run.at(-1);
          if (previous && hypot(previous[0] - x, previous[1] - z) > 2.4) flush();
          run.push([x, z])
        } else flush()
      }
      flush()
    }
  }
  salou.forEach(lane);
  for (const s of segments)
    if (inDistrict(s.x, s.z) && s.name !== 'Calle Cabo Salou' && !/Acceso Norte/.test(s.name)) lane(s);

  // The end of Cabo Salou: the lane squeezes between whitewash and then meets
  // a low ochre wall with the bay and the Rock beyond.
  if (salou.length) {
    const last = salou.at(-1);
    const u = (last.X - last.x) / last.d, v = (last.Z - last.z) / last.d;
    const P = (t, o) => [salouEnd[0] + u * t - v * o, salouEnd[1] + v * t + u * o];
    // A gap in the middle lets people through to the boardwalk.
    for (const [a, b] of [[-3.7, -.85], [.85, 3.7]]) tapia(...P(3.4, a), ...P(3.4, b), 6, 77)
  }

  // ---------------------------------------------------------------- furniture
  const clearSpot = (x, z, m = .25) => !houseAt(x, z) && roadGap(x, z) > m && elevation(x, z) > .2;
  const posts = [];
  function prop(x, z, radius, draw, always = false) {
    posts.push([x, z]);
    if (radius) solidCircle(x, z, radius);
    site(x, z, detail => {
      if (detail || always) draw(elevation(x, z), detail)
    })
  }

  // Curved street lamps, as along Cabo Salou.
  {
    let odd = 0;
    const placed = [];
    for (const s of segments) {
      if (!inDistrict(s.x, s.z) || s.d < 14 || s.w < 5 || /Acceso Norte/.test(s.name)) continue;
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
      for (let t = 9; t < s.d - 4; t += 29) {
        const side = odd++ % 2 ? 1 : -1;
        const x = s.x + u * t - v * side * (s.w / 2 + .2), z = s.z + v * t + u * side * (s.w / 2 + .2);
        if (!clearSpot(x, z, .08) || placed.some(([a, b]) => hypot(a - x, b - z) < 16)) continue;
        placed.push([x, z]);
        const a = atan2(-u * side, v * side);
        prop(x, z, .11, g => {
          cylinder(x, z, g - .2, .075, 5.7, 0x8d9396, 7);
          let px = x, pz = z, py = g + 5.45;
          for (let i = 1; i <= 4; i++) {
            const q = i / 4 * PI / 2;
            const X = x + cos(a) * 1.05 * (1 - cos(q)), Z = z + sin(a) * 1.05 * (1 - cos(q)), Y = g + 5.45 + sin(q) * .75;
            strut(px, py, pz, X, Y, Z, .09, 0x8d9396);
            px = X; py = Y; pz = Z
          }
          box(px + cos(a) * .24, py - .11, pz + sin(a) * .24, .6, .15, .26, 0xc7cbcb, a);
          box(px + cos(a) * .28, py - .15, pz + sin(a) * .28, .34, .05, .18, 0xfaf0c4, a)
        }, true)
      }
    }
  }
  // Timber poles with sagging cables on the older lanes.
  for (const s of segments) {
    if (!inDistrict(s.x, s.z) || s.w > 6.6 || s.d < 22) continue;
    if (!/Cabo (Santa Pola|Prior|Machichaco|de Creus|Salines|Mayor)/.test(s.name)) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
    let previous = null;
    for (let t = 3; t < s.d; t += 24) {
      const x = s.x + u * t + v * (s.w / 2 + .2), z = s.z + v * t - u * (s.w / 2 + .2);
      if (!clearSpot(x, z, .08)) { previous = null; continue }
      const link = previous;
      previous = [x, z];
      prop(x, z, .14, g => {
        cylinder(x, z, g - .2, .11, 7.1, 0x6e5941, 7);
        box(x, g + 6.55, z, 1.1, .09, .09, 0x5c4a37, atan2(u, -v));
        if (!link || low) return;
        const [a, b] = link, G = elevation(a, b);
        for (const offset of [-.4, .4]) {
          const ox = -v * offset, oz = u * offset;
          let px = a + ox, pz = b + oz, py = G + 6.66;
          for (let i = 1; i <= 6; i++) {
            const q = i / 6, X = a + (x - a) * q + ox, Z = b + (z - b) * q + oz;
            const Y = G + (g - G) * q + 6.66 - .5 * sin(q * PI);
            strut(px, py, pz, X, Y, Z, .018, 0x26282a);
            px = X; py = Y; pz = Z
          }
        }
      })
    }
  }
  // Recycling containers, showers, toilets and other mapped fittings.
  function clearNear(x, z, m) {
    for (let i = 0; i < 40; i++) {
      const r = i * .14, a = i * 2.4, X = x + r * cos(a), Z = z + r * sin(a);
      if (clearSpot(X, Z, m)) return [X, Z]
    }
    return null
  }
  for (const [x, z, k] of [[-100,-3861,0],[77,-3952,1],[-280,-3516,0],[-278,-3521,2],[-626,-3305,1],
    [-639,-3232,0],[-737,-3054,2],[-849,-3027,0]]) {
    const at = clearNear(x, z, .85);
    if (!at) continue;
    const [X, Z] = at;
    prop(X, Z, .72, g => {
      const tone = [0x3f7a45, 0xd5b127, 0x2d66a5][k];
      box(X, g + .16, Z, 1.34, .96, 1.02, tone, .4);
      blob(X, g + 1.1, Z, .72, .28, .54, tone, 8);
      box(X, g, Z, 1.2, .18, .9, 0x2b2d2e, .4)
    })
  }
  for (const [x, z] of [[-452,-2862],[-293,-3202],[-349,-3109],[-482,-2768]]) {
    const at = clearNear(x, z, .9);
    if (!at) continue;
    const [X, Z] = at;
    prop(X, Z, .28, g => {
      cylinder(X, Z, g - .1, .95, .17, 0xbdb8ab, 14);
      cylinder(X, Z, g, .07, 2.45, 0x9aa3a8, 8);
      for (const a of [0, PI]) {
        strut(X, g + 2.3, Z, X + .42 * cos(a), g + 2.36, Z, .07, 0x9aa3a8);
        cylinder(X + .42 * cos(a), Z, g + 2.24, .11, .07, 0x6c7478, 8)
      }
      box(X, g + .9, Z, .2, .14, .2, 0x2d6fa0)
    })
  }
  // Public toilets.
  solidBox(-454, -2859, 3, 2.2, .1);
  site(-454, -2859, () => {
    const g = elevation(-454, -2859);
    box(-454, g - .2, -2859, 3, 2.7, 2.2, 0xeeeeea, .1);
    box(-454, g + 2.5, -2859, 3.3, .14, 2.5, 0x2b6e9c, .1);
    panel(-454.9, -2857.85, -454.1, -2857.77, g, g + 2.1, 19, 0xffffff);
    panel(-453.6, -2857.72, -452.8, -2857.64, g, g + 2.1, 19, 0xffffff)
  });
  // Bus shelter on Cabo Finisterre.
  {
    const at = clearNear(-114, -3823, 1.9);
    if (at) {
      const [x, z] = at;
      solidBox(x, z - .6, 3.1, .3, 0);
      site(x, z, detail => {
        const g = elevation(x, z);
        for (const u of [-1.5, 1.5]) for (const v of [-.62, .62]) box(x + u, g - .1, z + v, .08, 2.55, .08, 0x40525a);
        box(x, g + 2.45, z, 3.4, .1, 1.6, 0x2c6a8e);
        panel(x - 1.5, z - .62, x + 1.5, z - .62, g + .45, g + 2.2, 18, 0xd9e6ea);
        if (detail) box(x, g + .5, z - .35, 2.4, .08, .4, 0x8b6b45)
      })
    }
  }
  // Ceramic street names on the walls nearest each lane end.
  for (const [row, x, z] of [[0,-253,-3538], [1,-102,-3812], [2,-196,-3530], [3,-311,-3214]]) {
    let wall = null, best = 30;
    for (const h of houses) {
      if (abs(h.cx - x) > 40 || abs(h.cz - z) > 40) continue;
      for (const s of edgesOf(h))
        if (s.street && s.d > 2 && hypot(s.mx - x, s.mz - z) < best) {
          best = hypot(s.mx - x, s.mz - z);
          wall = s
        }
    }
    if (wall) site(wall.mx, wall.mz, () => {
      const g = elevation(wall.mx, wall.mz);
      const u = (wall.bx - wall.ax) / wall.d * .55, v = (wall.bz - wall.az) / wall.d * .55;
      const [X, Z] = along(wall, min(wall.d - .7, max(.7, wall.d / 2)), .09);
      panel(X - u, Z - v, X + u, Z + v, g + 2.5, g + 2.78, 43, 0xffffff, 1, .25, 1, row * .25)
    })
  }
  // Taxi rank, bicycle stands and the outdoor gym machines.
  if (clearSpot(-472, -3040, .2)) prop(-472, -3040, .1, g => {
    cylinder(-472, -3040, g - .1, .05, 2.6, 0x777d80, 7);
    box(-472, g + 2.2, -3040, .5, .38, .06, 0x1f5fae);
    box(-472, g + 2.27, -3040, .32, .2, .09, 0xf3f4ee)
  });
  solidBox(-456, -2925, 3.6, .9, 0);
  site(-456, -2925, detail => {
    if (!detail) return;
    const g = elevation(-456, -2925);
    for (let i = 0; i < 5; i++) {
      const x = -457.6 + i * .8;
      strut(x, g - .05, -2925.4, x, g + .75, -2925.4, .05, 0x7d858a);
      strut(x, g + .75, -2925.4, x, g + .75, -2924.6, .05, 0x7d858a);
      strut(x, g + .75, -2924.6, x, g - .05, -2924.6, .05, 0x7d858a)
    }
  });
  for (const [x, z] of [[-591,-2247], [-433,-2852]]) {
    for (let i = 0; i < 4; i++) {
      const px = x + (i % 2) * 2.4, pz = z + floor(i / 2) * 2.6;
      if (!clearSpot(px, pz)) continue;
      prop(px, pz, .18, g => {
        cylinder(px, pz, g - .1, .07, 1.35, 0x2e7a5a, 7);
        strut(px - .5, g + 1.2, pz, px + .5, g + 1.2, pz, .08, 0xe0b23a);
        if (i % 2) disc(px, g + 1.3, pz, .4, .4, 0x2e7a5a, 12);
        else strut(px, g + .2, pz, px + .55, g + .85, pz + .2, .09, 0xe0b23a)
      })
    }
  }

  // ---------------------------------------------------------------- the beach
  function bin(x, z, k = 0x3f5f45) {
    prop(x, z, .3, g => {
      cylinder(x, z, g - .05, .27, .9, k, 10);
      cylinder(x, z, g + .85, .31, .09, 0x2c3330, 10);
      disc(x, g + .945, z, .19, .19, 0x161817, 8)
    })
  }
  // Boardwalks conform to the sand, with posts and rope on both sides.
  boardwalks.forEach((p, walk) => {
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], d = hypot(bx - ax, bz - az);
      const u = (bx - ax) / d, v = (bz - az) / d, w = .95;
      for (let t = 0; t < d; t += 2) {
        const e = min(d, t + 2);
        const x = ax + u * t, z = az + v * t, X = ax + u * e, Z = az + v * e;
        if (houseAt(x, z) || houseAt(X, Z)) continue;
        site(x, z, detail => {
          const P = (px, pz) => [px, elevation(px, pz) + .1, pz];
          const blue = walk === 5 && i === 2;
          quadUV(P(x + v * w, z - u * w), P(x - v * w, z + u * w), P(X - v * w, Z + u * w), P(X + v * w, Z - u * w),
            blue ? 0 : 17, blue ? 0x2f6fb0 : 0xffffff, 1, (e - t) / 1.6);
          if (!detail) return;
          for (const side of [-1, 1]) {
            const px = x - v * side * (w + .06), pz = z + u * side * (w + .06);
            const qx = X - v * side * (w + .06), qz = Z + u * side * (w + .06);
            if (roadGap(px, pz) < .1) continue;
            const g = elevation(px, pz), G = elevation(qx, qz);
            box(px, g - .2, pz, .12, .85, .12, 0x7b6249, atan2(v, u));
            strut(px, g + .55, pz, (px + qx) / 2, (g + G) / 2 + .44, (pz + qz) / 2, .035, 0xc7b28a);
            strut((px + qx) / 2, (g + G) / 2 + .44, (pz + qz) / 2, qx, G + .55, qz, .035, 0xc7b28a)
          }
        })
      }
    }
    const [x, z, X, Z] = p;
    const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    if (clearSpot(x - v * 2, z + u * 2, .6)) bin(x - v * 2, z + u * 2, walk % 2 ? 0x3f5f45 : 0x8a6a45);
    if (walk % 3 === 0) {
      const px = x + v * 2.1, pz = z - u * 2.1;
      if (clearSpot(px, pz, .6)) {
        solidBox(px, pz, 1.3, .2, 0);
        prop(px, pz, 0, g => {
          for (const s of [-.55, .55]) box(px + s, g - .1, pz, .08, 2.1, .08, 0x5d6b70);
          for (const off of [-.05, .05]) panel(px - .62, pz + off, px + .62, pz + off, g + .85, g + 1.95, 44, 0xffffff)
        })
      }
    }
  });
  // Lifeguard chairs.
  for (const [x, z] of [[-378,-2939], [-442,-2668]]) {
    solidBox(x, z, 1.7, 1.7, 0);
    site(x, z, () => {
      const g = elevation(x, z);
      for (const u of [-.75, .75]) for (const v of [-.75, .75])
        strut(x + u, g - .1, z + v, x + u * .55, g + 2.2, z + v * .55, .1, 0xf1efe6);
      box(x, g + 2.15, z, 1.3, .1, 1.3, 0xe7c23a);
      box(x - .55, g + 2.25, z, .1, .9, 1.2, 0xe7c23a);
      for (let i = 1; i < 6; i++) box(x + .8 - i * .03, g + i * .36, z, .08, .05, .6, 0xf1efe6);
      box(x - .55, g + 2.25, z + .6, .06, 2.2, .06, 0xdadbd6);
      tri([x - .55, g + 4.42, z + .6], [x + .15, g + 4.2, z + .6], [x - .55, g + 3.98, z + .6], 0xe3a61f)
    })
  }
  // Beach volleyball nets.
  for (const [x, z] of [[-452,-2830], [-462,-2806]]) {
    if (!clearSpot(x, z)) continue;
    for (const u of [-4.3, 4.3]) solidCircle(x + u, z, .1);
    solidBox(x, z, 8.6, .1, 0);
    site(x, z, detail => {
      const g = elevation(x, z);
      for (const u of [-4.3, 4.3]) box(x + u, elevation(x + u, z) - .2, z, .09, 2.7, .09, 0x505a60);
      for (let y = 1.55; y <= 2.43; y += .22) box(x, g + y, z, 8.6, .012, .012, 0xf3f4ef);
      if (detail) for (let u = -4; u <= 4; u += .5) box(x + u, g + 1.55, z, .01, .9, .01, 0xe6e8e2)
    })
  }
  // Parasols and towels on the central sands, well clear of the water.
  {
    const r = generator(3121);
    const cloth = [0xd8483c, 0x2f7fb5, 0xefc33c, 0x3f9a6a, 0xf2efe6, 0xe0813a, 0x6a5aa8];
    for (let i = 0; i < 120; i++) {
      const z = -3360 + r() * 700;
      const { bank, line } = shoreAt(z);
      const x = bank + 6 + r() * max(2, line - bank - 14);
      const tone = choose(r, cloth), towel = choose(r, cloth), a = r() * 6.3, shade = r() < .62;
      if (x > line - 7 || !clearSpot(x, z, 2) || boardGap(x, z) < 3 || elevation(x, z) < .25) continue;
      if (shade) solidCircle(x, z, .12);
      site(x, z, detail => {
        if (!detail) return;
        if (shade) parasol(x, z, tone, .98, 1.72);
        for (const s of [-.62, .7]) {
          const X = x + s * cos(a), Z = z + s * sin(a), c1 = cos(a + .25), s1 = sin(a + .25);
          const P = (u, v, lift = .075) => {
            const px = X + u * c1 - v * s1, pz = Z + u * s1 + v * c1;
            return [px, elevation(px, pz) + lift, pz]
          };
          quad(P(-.42, -.9), P(.42, -.9), P(.42, .9), P(-.42, .9), s < 0 ? towel : tone);
          quad(P(-.42, -.15, .085), P(.42, -.15, .085), P(.42, .05, .085), P(-.42, .05, .085), 0xf4f1e6)
        }
      })
    }
  }
  // The low retaining wall where the houses give straight onto the sand.
  for (let z = -3640; z < -3000; z += 4) {
    const a = [shoreAt(z).bank - .4, z], b = [shoreAt(z + 4).bank - .4, z + 4];
    const open = p => !houseAt(...p) && roadGap(...p) > .7 && boardGap(...p) > 2.2 && walkGap(...p) > 1.4 &&
      !insideRing(p[0], p[1], chiringuito) && elevation(...p) > .2;
    const m = [(a[0] + b[0]) / 2, z + 2];
    if (!open(a) || !open(b) || !open(m)) continue;
    const d = hypot(b[0] - a[0], 4);
    solidBox(m[0], m[1], d, .34, atan2(4, b[0] - a[0]));
    site(m[0], m[1], () => {
      const g = elevation(...a), G = elevation(...b);
      for (const off of [-.17, .17])
        quadUV([a[0] + off, g - .4, a[1]], [b[0] + off, G - .4, b[1]], [b[0] + off, G + .74, b[1]], [a[0] + off, g + .74, a[1]], 16, 0xe6c983, d / 2, .6);
      quadUV([a[0] - .22, g + .75, a[1]], [b[0] - .22, G + .75, b[1]], [b[0] + .22, G + .75, b[1]], [a[0] + .22, g + .75, a[1]], 0, 0xd9b96f, d / 2, .2)
    })
  }
  // Promenade of La Concha: benches, lamps, palms and bins beside the path.
  {
    const route = [-475.1,-2887.8, -489,-2815, -494,-2760, -492,-2700, -493,-2640, -505,-2585, -522,-2545, -538.4,-2532.2];
    let carry = 0, n = 0;
    for (let i = 2; i < route.length; i += 2) {
      const ax = route[i - 2], az = route[i - 1], bx = route[i], bz = route[i + 1], d = hypot(bx - ax, bz - az);
      const u = (bx - ax) / d, v = (bz - az) / d;
      let t = carry;
      for (; t < d; t += 11, n++) {
        const side = n % 2 ? 1 : -1;
        const x = ax + u * t - v * 3.4 * side, z = az + v * t + u * 3.4 * side;
        if (!clearSpot(x, z, .7) || walkGap(x, z) < 1.8 || boardGap(x, z) < 2) continue;
        if (n % 3 === 0) {
          const h = 6.4 + n % 4 * .5;
          solidCircle(x, z, .27);
          add(x, z, () => palm(x, z, h))
        } else if (n % 3 === 1) {
          const a = atan2(v, u);
          solidBox(x, z, 1.8, .55, a);
          site(x, z, detail => {
            if (!detail) return;
            const g = elevation(x, z);
            for (let k = 0; k < 3; k++) box(x - v * (k - 1) * .15, g + .45, z + u * (k - 1) * .15, 1.8, .045, .12, 0x9a7146, a);
            box(x - v * .27 * side, g + .62, z + u * .27 * side, 1.8, .34, .05, 0x9a7146, a);
            for (const q of [-.75, .75]) box(x + u * q, g - .05, z + v * q, .08, .51, .5, 0x42494b, a)
          })
        } else if (n % 6 === 2) bin(x, z);
        else prop(x, z, .1, g => {
          cylinder(x, z, g - .1, .06, 3.7, 0x355a52, 7);
          cylinder(x, z, g + 3.55, .2, .32, 0xf4e7b8, 8);
          cylinder(x, z, g + 3.86, .24, .08, 0x2c4a44, 8)
        }, true)
      }
      carry = t - d
    }
  }
  // Plaza Virgen del Mar: a paved square by the beach with white parasols.
  {
    const W = (s, t) => {
      const a = [-310 + 17 * s, -3225 + 8 * s], b = [-327.5 + 14.5 * s, -3183 + 7 * s];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    };
    for (let i = 0; i < 4; i++) {
      const [x, z] = W(.36 + (i % 2) * .34, .2 + i * .2);
      if (!clearSpot(x, z, .8)) continue;
      prop(x, z, .5, () => {
        table(x, z);
        parasol(x, z, 0xf6f4ea, 1.5, 2.35)
      })
    }
    for (let i = 0; i < 5; i++) {
      const [x, z] = W(.06, .08 + i * .21);
      if (!clearSpot(x, z, .8)) continue;
      if (i % 2 === 0) {
        solidCircle(x, z, .27);
        add(x, z, () => palm(x, z, 6.2 + i * .25))
      } else prop(x, z, .7, g => {
        box(x, g - .1, z, 1.3, .55, .7, 0xeee9da, 1.1);
        shrub(x, g + .42, z, .55, .6)
      })
    }
  }
  // Beach bar: a timber and white beach bar with its terrace.
  {
    const ring = chiringuito;
    let level = 0;
    for (let i = 0; i < ring.length; i += 2) level = max(level, elevation(ring[i], ring[i + 1]));
    localObstacle(ring);
    const terrace = [[-86.5,-3567.5], [-83.5,-3573.5], [-99,-3556], [-93,-3584]].filter(([x, z]) => clearSpot(x, z, .9));
    for (const [x, z] of terrace) solidCircle(x, z, .5);
    site(-99, -3570, detail => {
      const F = level + .18;
      for (let i = 0; i < ring.length; i += 2) {
        const j = (i + 2) % ring.length;
        const x = ring[i], z = ring[i + 1], X = ring[j], Z = ring[j + 1], d = hypot(X - x, Z - z);
        panel(x, z, X, Z, min(elevation(x, z), elevation(X, Z)) - .5, F, 17, 0xc9b49a, d / 1.6, .4);
        panel(x, z, X, Z, F, F + 1.05, 16, 0xf5f2e9, d / 2, .5);
        panel(x, z, X, Z, F + 1.05, F + 2.55, 18, 0xffffff, max(1, Math.round(d / 2.6)), 1);
        panel(x, z, X, Z, F + 2.55, F + 3.05, 17, 0xd9c3a0, d / 1.6, .35)
      }
      flatRoof(ring, F + 3.06, 17, 0xb89a74);
      // Signboards on three walls, just under the eaves.
      for (const i of [0, 16]) {
        const j = (i + 2) % ring.length;
        const d = hypot(ring[j] - ring[i], ring[j + 1] - ring[i + 1]);
        const u = (ring[j] - ring[i]) / d, v = (ring[j + 1] - ring[i + 1]) / d;
        const mx = (ring[i] + ring[j]) / 2, mz = (ring[i + 1] + ring[j + 1]) / 2;
        let nx = v, nz = -u;
        if (insideRing(mx + nx * .2, mz + nz * .2, ring)) { nx = -nx; nz = -nz }
        const w = min(3.6, d - .4), turn = u * nz - v * nx < 0 ? -1 : 1;
        const x = mx + nx * .08, z = mz + nz * .08;
        panel(x - u * turn * w / 2, z - v * turn * w / 2, x + u * turn * w / 2, z + v * turn * w / 2, F + 2.42, F + 3.12, 24, 0xffffff)
      }
      if (detail) for (const [x, z] of terrace) {
        table(x, z);
        parasol(x, z, 0x2e7894, 1.3)
      }
    })
  }
  // Swimming pools of the beach apartments.
  for (const p of pools) {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; z += p[i + 1] * 2 / p.length }
    localObstacle(p);
    site(x, z, () => {
      let level = 0;
      for (let i = 0; i < p.length; i += 2) level = max(level, elevation(p[i], p[i + 1]));
      const y = level + .2;
      polygon(p, y - .06, 0x45c3d4);
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length;
        const ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1];
        const grow = (px, pz) => [px + (px - x) * .09, pz + (pz - z) * .09];
        const [cx, cz] = grow(ax, az), [dx, dz] = grow(bx, bz);
        quad([ax, y + .03, az], [bx, y + .03, bz], [dx, y + .03, dz], [cx, y + .03, cz], 0xf1eee4);
        quad([cx, elevation(cx, cz) - .3, cz], [dx, elevation(dx, dz) - .3, dz], [dx, y + .03, dz], [cx, y + .03, cz], 0xded7c6)
      }
    })
  }

  // ---------------------------------------------------------------- the dunes
  const noise = (x, z) => sin(x * .071 + sin(z * .043) * 2) * sin(z * .093 + sin(x * .057)) +
    .45 * sin(x * .23 + z * .11) * sin(z * .19 - x * .07);
  // Boulders and weed along the shore of La Concha.
  {
    const r = generator(551);
    for (let i = 0; i < 170; i++) {
      const z = -2430 + r() * 250;
      const { line } = shoreAt(z);
      const x = line - 4 + r() * 9, s = .25 + r() * r() * .95;
      const tone = choose(r, [0x4a4438, 0x5b5345, 0x3b3a30, 0x67604f]);
      if (s > .55) solidCircle(x, z, s * .72);
      site(x, z, detail => {
        if (!detail && s < .7) return;
        blob(x, max(-.1, elevation(x, z)) + s * .12, z, s, s * .52, s * .82, tone, 6)
      })
    }
  }
  // Marram and scrub from the back of the beach to the river mouth.
  {
    const used = new Set();
    for (let z = north; z < -2700; z += 30) {
      const { bank, line } = shoreAt(z);
      for (let x = bank - 6; x < line; x += 30) {
        used.add(key(x, z));
        used.add(key(x, z + 29))
      }
    }
    for (const id of used) {
      const i = Math.round(id / 10000), j = id - i * 10000, x0 = i * 120, z0 = j * 120;
      site(x0 + 60, z0 + 60, detail => {
        const r = generator(id);
        const total = detail ? low ? 420 : 900 : 110;
        for (let n = 0; n < total; n++) {
          const x = x0 + r() * 120, z = z0 + r() * 120, roll = r(), size = r();
          if (z < north || z > -2700) continue;
          const { bank, line } = shoreAt(z);
          const dunes = z < -3975;
          if (x < bank - (dunes ? 0 : 1) || x > line - (dunes ? 17 : 24)) continue;
          const patch = noise(x, z);
          if (patch < (dunes ? -.05 : .38)) continue;
          const g = elevation(x, z);
          if (g < .25 || houseAt(x, z) || roadGap(x, z) < 1.5 || walkGap(x, z) < 1.7 || boardGap(x, z) < 2) continue;
          if (dunes && roll < .2 && patch > .25) shrub(x, g - .08, z, .7 + size * .9, .55 + size * .75, detail);
          else if (!detail) tuft(x, g - .05, z, .65 + size * .5);
          else tuft(x, g - .05, z, .26 + size * size * (dunes ? .65 : .38))
        }
      })
    }
  }
  // Signs at the edge of the protected marsh, the bird hide and an old bunker.
  for (const [x, z] of [[150,-4052], [-282,-4356]]) {
    solidBox(x, z, 1.6, .2, 0);
    prop(x, z, 0, g => {
      for (const s of [-.7, .7]) box(x + s, g - .1, z, .1, 2, .1, 0x6e5941);
      for (const off of [-.05, .05]) panel(x - .75, z + off, x + .75, z + off, g + .9, g + 1.95, 45, 0xffffff)
    })
  }
  solidBox(-296, -4362, 4.2, 2.6, .3);
  site(-296, -4362, () => {
    const g = elevation(-296, -4362);
    const P = (u, v) => [-296 + u * cos(.3) - v * sin(.3), -4362 + u * sin(.3) + v * cos(.3)];
    for (const [a, b] of [[[-2.1,-1.3],[2.1,-1.3]], [[2.1,-1.3],[2.1,1.3]], [[2.1,1.3],[-2.1,1.3]], [[-2.1,1.3],[-2.1,-1.3]]]) {
      const [x, z] = P(...a), [X, Z] = P(...b), d = hypot(X - x, Z - z);
      panel(x, z, X, Z, g - .4, g + 1.45, 17, 0xb89870, d / 1.6, 1.1);
      panel(x, z, X, Z, g + 1.8, g + 2.35, 17, 0xa88a66, d / 1.6, .35)
    }
    box(-296, g + 2.35, -4362, 4.7, .16, 3.1, 0x6f5a42, .3)
  });
  solidCircle(217, -4034, 2.6);
  site(217, -4034, () => {
    const g = elevation(217, -4034);
    cylinder(217, -4034, g - .6, 2.5, 1.9, 0x9b968a, 9);
    blob(217, g + 1.25, -4034, 2.6, .55, 2.6, 0x8f8a7e, 9);
    for (const a of [.3, 1.4, 2.5]) box(217 + 2.45 * cos(a), g + .65, -4034 + 2.45 * sin(a), .2, .28, 1.1, 0x1b1d1c, a)
  });
  // The park behind La Concha: playground ringed by palms and a small amphitheatre.
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6, x = -555 + 19.5 * cos(a), z = -2330 + 19.5 * sin(a);
    if (!clearSpot(x, z, 1) || walkGap(x, z) < 1.2) continue;
    solidCircle(x, z, .27);
    add(x, z, () => palm(x, z, 5.6 + i % 3 * .7))
  }
  if (clearSpot(-555, -2330, 4)) {
    solidCircle(-555, -2330, 3.4);
    site(-555, -2330, () => {
      const g = elevation(-555, -2330);
      for (const [u, v] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) box(-555 + u, g - .1, -2330 + v, .16, 2.7, .16, 0x2f7fb5);
      box(-555, g + 1.35, -2330, 3.4, .14, 3.4, 0xe3b53b);
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + PI / 4;
        tri([-555, g + 3.5, -2330], [-555 + 2.5 * cos(a), g + 2.55, -2330 + 2.5 * sin(a)], [-555 + 2.5 * cos(a + PI / 2), g + 2.55, -2330 + 2.5 * sin(a + PI / 2)], 0xd8483c, i % 2 ? 1 : .8)
      }
      quad([-556, g + 1.45, -2328.4], [-554, g + 1.45, -2328.4], [-554, g + .05, -2326.8], [-556, g + .05, -2326.8], 0xcfd4d6)
    })
  }
  for (let row = 0; row < 4; row++) {
    const radius = 8 + row * 1.7;
    for (let i = 0; i < 14; i++) {
      const a = .15 + i * .2, x = -580 + radius * cos(a), z = -2250 + radius * sin(a);
      if (!clearSpot(x, z, 1) || walkGap(x, z) < 1) continue;
      solidBox(x, z, radius * .2, .75, a + PI / 2);
      site(x, z, () => box(x, elevation(x, z) - .3, z, radius * .2, .55 + row * .26, .75, 0xd9d0bc, a + PI / 2))
    }
  }

  // ------------------------------------------------------------------ houses
  for (const h of houses) {
    // The beach bar footprint is drawn as the beach bar above.
    if (insideRing(h.cx, h.cz, chiringuito)) continue;
    site(h.p[0], h.p[1], detail => house(h, detail))
  }

  // Gardens: palms and small trees in free corners of the plots.
  {
    const r = generator(20731);
    for (const h of houses) {
      if (r() > .34) continue;
      const a = r() * 6.3, d = Math.sqrt(h.area / PI) + 2.4 + r() * 2, kind = r();
      const x = h.cx + d * cos(a), z = h.cz + d * sin(a);
      if (houseAt(x, z) || roadGap(x, z) < 2.2 || walkGap(x, z) < 1.5 || boardGap(x, z) < 2) continue;
      if (inAny(x, z, pools) || insideRing(x, z, plaza) || insideRing(x, z, chiringuito) || inLot(x, z)) continue;
      if (z > north && z < south && x > shoreAt(z).bank - 3) continue;
      if (claimed(x, z) || terraceAt(x, z)) continue;
      solidCircle(x, z, .24);
      add(x, z, detail => {
        if (kind < .34) palm(x, z, 4.4 + kind * 9);
        else grove(x, z, true, 0, detail)
      })
    }
  }

  // ----------------------------------------------------------- sand and water
  // Fine sand laid exactly on the terrain triangles. Metres inland from the
  // waterline drive the wet band, foam and wrack in the shader.
  const sand = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false });
  sand.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 beach;\nvarying vec3 vBeach;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vBeach=beach;');
    shader.fragmentShader = `
      varying vec3 vBeach;
      float sandHash(vec2 p){return fract(sin(dot(mod(p,289.),vec2(127.1,311.7)))*43758.5453);}
      float sandNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(sandHash(i),sandHash(i+vec2(1.,0.)),f.x),mix(sandHash(i+vec2(0.,1.)),sandHash(i+vec2(1.,1.)),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 w=vStreetPos.xz;
      float shore=vBeach.x, reach=vBeach.y, veg=vBeach.z;
      float fine=1.-smoothstep(.03,.18,length(fwidth(w)));
      float broad=sandNoise(w*.071), mid=sandNoise(w*.47);
      float wob=(sandNoise(vec2(w.y*.13,7.3))-.5)*3.+(mid-.5)*1.4;
      vec3 tone=mix(vec3(.60,.44,.235),vec3(.71,.55,.32),broad);
      // Footprints and raked furrows on the dry sand.
      float tread=smoothstep(.56,.8,sandNoise(w*2.3))-smoothstep(.62,.9,sandNoise(w*2.3+vec2(.23,.19)));
      tone*=1.+tread*.3*fine*(1.-veg*.5);
      tone*=1.+(sandNoise(w*11.)-.5)*.27*fine+(mid-.5)*.12;
      float damp=1.-smoothstep(reach*.45,reach,shore+wob);
      float soaked=1.-smoothstep(.3,reach*.55,shore+wob*.7);
      tone=mix(tone,vec3(.40,.285,.15),damp);
      tone=mix(tone,vec3(.265,.20,.12),soaked);
      float ripple=sin(shore*5.2+sandNoise(w*.6)*7.);
      tone*=1.+ripple*.07*damp*(1.-soaked)*fine;
      // The wrack line: weed, shells and pebbles left by the tide.
      float wrack=1.-smoothstep(.25,1.5,abs(shore+wob-reach-1.8));
      tone=mix(tone,vec3(.115,.09,.055),wrack*step(.66,sandNoise(w*3.7))*.82);
      tone=mix(tone,vec3(.86,.8,.66),wrack*step(.86,sandHash(floor(w*9.)))*fine);
      // Dune soil darkens between the plants.
      tone=mix(tone,vec3(.36,.29,.14),veg*smoothstep(.38,.72,sandNoise(w*.16)));
      tone=mix(tone,vec3(.17,.19,.075),veg*smoothstep(.6,.86,sandNoise(w*.31+4.)));
      // Beyond the waterline the flat keeps pools and runnels of sky-lit water.
      float flats=smoothstep(2.,9.,-shore);
      float pool=smoothstep(.52,.66,sandNoise(w*vec2(.19,.055))*.75+sandNoise(w*.61)*.25);
      tone*=1.+flats*(sandNoise(w*vec2(1.3,.3))-.5)*.3;
      tone=mix(tone,vec3(.34,.43,.45),flats*pool*.82);
      float surf=(1.-smoothstep(.06,.38,abs(shore+(sandNoise(w*.9)-.5)*.8)))*smoothstep(.3,.62,sandNoise(w*vec2(1.4,.5)));
      tone=mix(tone,vec3(.88,.9,.89),surf*.7);
      diffuseColor.rgb*=tone;
    `)
  };
  const water = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
  water.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float shore;\nvarying float vShore;\nvarying vec3 vSea;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vShore=shore; vSea=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = `
      varying float vShore;
      varying vec3 vSea;
      float seaHash(vec2 p){return fract(sin(dot(mod(p,289.),vec2(127.1,311.7)))*43758.5453);}
      float seaNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(seaHash(i),seaHash(i+vec2(1.,0.)),f.x),mix(seaHash(i+vec2(0.,1.)),seaHash(i+vec2(1.,1.)),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      float depth=-vShore;
      float ripple=seaNoise(vSea.xz*vec2(.9,.23))-.5+.5*(seaNoise(vSea.xz*.11)-.5);
      vec3 tone=mix(vec3(.34,.40,.27),vec3(.045,.30,.34),smoothstep(0.,7.,depth+ripple*4.));
      tone=mix(tone,vec3(.012,.11,.19),smoothstep(8.,30.,depth+ripple*9.));
      float alpha=(1.-smoothstep(15.,34.,depth+ripple*8.))*(.52+.3*smoothstep(0.,4.,depth));
      tone*=1.+ripple*.22;
      // Broken lines of foam from the last two little waves.
      float lap=max(1.-smoothstep(.05,.42,abs(depth+ripple*.9-.3)),(1.-smoothstep(.05,.34,abs(depth+ripple*1.8-3.6)))*.5);
      lap*=smoothstep(.24,.6,seaNoise(vSea.xz*vec2(1.6,.7)));
      tone=mix(tone,vec3(.84,.89,.88),lap);
      alpha=max(alpha*smoothstep(-.4,.5,depth),lap*.9);
      diffuseColor=vec4(tone,alpha);
    `)
  };
  // Only for the plain sheet: the sea with waves has its own shallows, and
  // this flat strip would show through every trough.
  hub.on('sea', flat => { water.visible = flat });
  // How far up the sand the water has been. La Concha is a flat that drains
  // slowly, so it stays damp a long way in.
  const reachAt = z => z > -2720 && z < -2300 ? 17 : z > -2850 && z <= -2720 ? 7 + 10 * (z + 2850) / 130 : 7;

  function sandPatch(x0, z0, detail) {
    const x1 = x0 + 120, z1 = z0 + 120;
    const position = [], shade = [], attribute = [], faces = [], seen = new Map();
    // Nodes aligned with the six-metre terrain grid, so every triangle lies flat on it.
    const step = detail && z1 > -4040 ? low ? 3 : 2 : 6;
    const vertex = (x, z) => {
      const id = x + ',' + z;
      let n = seen.get(id);
      if (n !== undefined) return n;
      const { bank, line } = shoreAt(z);
      // Meet the inland edge without leaving a saw-tooth.
      const X = max(x, bank + .5 * sin(z * .31));
      n = position.length / 3;
      const shore = line - X;
      // The relief dips under the tide in six-metre facets before the
      // waterline: keep the sand just clear of the sea up to the line.
      position.push(X, max(elevation(X, z) + .045, shore > 0 ? min(.3, .03 + shore * .035) : -1), z);
      const veg = z < -3975 ? max(0, min(1, (shore - 14) / 20)) :
        z < -2700 ? max(0, min(1, (noise(X, z) - .3) * 1.6)) * max(0, min(1, (shore - 26) / 10)) : 0;
      const relief = max(0, min(1, (shore - 4) / 9));
      const f = .97 + relief * max(-.15, min(.13, .024 * (elevation(X + 6, z + 6) - elevation(X - 6, z - 6))));
      shade.push(f, f, f);
      attribute.push(shore, reachAt(z), veg);
      seen.set(id, n);
      return n
    };
    const k0 = Math.ceil((x0 + 10560) / step), k1 = Math.ceil((x1 + 10560) / step);
    const m0 = Math.ceil((z0 + 5640) / step), m1 = Math.ceil((z1 + 5640) / step);
    for (let m = m0; m < m1; m++) {
      const z = -5640 + m * step, Z = z + step;
      if (Z < north || z > south) continue;
      const a = shoreAt(z), b = shoreAt(Z);
      for (let k = k0; k < k1; k++) {
        const x = -10560 + k * step, X = x + step;
        // Seaward of the waterline the sand carries on wherever the relief is
        // still dry: the low-tide flat of La Concha.
        if (X <= min(a.bank, b.bank) || x >= max(a.line, b.line) + 95) continue;
        // It also runs on under the water as far as that can be seen through.
        if (x > max(a.line, b.line) + 14 && max(elevation(x, z), elevation(X, z), elevation(x, Z), elevation(X, Z)) < -.12) continue;
        const mx = x + step / 2, mz = z + step / 2;
        if (houseAt(mx, mz) || roadGap(mx, mz) < .1) continue;
        const p = vertex(x, z), q = vertex(X, z), s = vertex(x, Z), t = vertex(X, Z);
        faces.push(p, s, q, s, t, q)
      }
    }
    if (!faces.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
    g.setAttribute('beach', new T.Float32BufferAttribute(attribute, 3));
    g.setIndex(faces);
    return new T.Mesh(g, sand)
  }

  function shallows(x0, z0) {
    const position = [], shore = [];
    const rows = [-1.6, 0, 3, 8, 16, 34];
    // Strips stay in the cell that holds their part of the waterline.
    for (let z = z0; z < z0 + 120; z += 4) {
      if (z < north || z >= south) continue;
      const Z = min(z + 4, south);
      const a = shoreAt(z).line, b = shoreAt(Z).line;
      if (a < x0 || a >= x0 + 120) continue;
      for (let i = 1; i < rows.length; i++) {
        const u = rows[i - 1], v = rows[i];
        position.push(a + u, .022, z, b + u, .022, Z, b + v, .022, Z, a + u, .022, z, b + v, .022, Z, a + v, .022, z);
        shore.push(-u, -u, -v, -u, -v, -v)
      }
    }
    if (!position.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('shore', new T.Float32BufferAttribute(shore, 1));
    const m = new T.Mesh(g, water);
    m.renderOrder = 2;
    return m
  }

  // Each cell that holds beach builds its own sand and shallows when streamed.
  const pending = [];
  {
    const used = new Map();
    const mark = (x, z) => used.set(key(x, z), [floor(x / 120) * 120, floor(z / 120) * 120]);
    for (let z = north; z < south; z += 10) {
      const { bank, line } = shoreAt(z);
      for (let x = bank - 1; x < line + 1; x += 10) mark(x, z), mark(x, min(south - .1, z + 9.9));
      for (let x = line; x < line + 95 && elevation(x, z) > -.12; x += 10) mark(x, z), mark(x, min(south - .1, z + 9.9));
      mark(line, z);
      mark(line + 1, z)
    }
    for (const [x0, z0] of used.values()) site(x0 + 60, z0 + 60, detail => pending.push([x0, z0, detail]))
  }

  // ------------------------------------------------------------ cell assembly
  let lit = false;
  function flush(parent) {
    if (!lit) {
      lit = true;
      hub.lightMaterial(skin, 'architecture');
      hub.lightMaterial(sand, 'ground');
      // The relief drops to the sea in six-metre facets; light the wet sand as level.
      const lightSand = sand.onBeforeCompile;
      sand.onBeforeCompile = function(shader, renderer) {
        lightSand.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          'vec3 normalW=normalize(cross(dFdx(vFine),dFdy(vFine)));',
          'vec3 normalW=normalize(cross(dFdx(vFine),dFdy(vFine)));\n normalW=normalize(mix(vec3(0.,1.,0.),normalW*sign(normalW.y),smoothstep(3.,15.,vBeach.x)));')
      }
    }
    if (points.length) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
      parent.add(new T.Mesh(g, skin));
      points = [];
      tints = [];
      coords = []
    }
    for (const [x0, z0, detail] of pending) {
      const ground = sandPatch(x0, z0, detail);
      if (ground) parent.add(ground);
      const sea = shallows(x0, z0);
      if (sea) parent.add(sea)
    }
    water.visible = hub.sea3.swell.flat;
    pending.length = 0
  }
  const baseFlush = hub.flushFronts;
  hub.flushFronts = parent => {
    baseFlush(parent);
    flush(parent)
  };

  // ------------------------------------------------------------- ground paint
  const passes = new Map();
  function groundPass(x, z, X, Z, draw, over = false) {
    for (let i = floor(x / 120); i <= floor(X / 120); i++)
      for (let j = floor(z / 120); j <= floor(Z / 120); j++) {
        const k = i * 10000 + j;
        if (!passes.has(k)) passes.set(k, [[], []]);
        passes.get(k)[+over].push(draw)
      }
  }
  function drawPass(c, x, z, detail, layer) {
    const tile = passes.get(key(x, z));
    if (!tile) return;
    for (const paint of tile[layer]) {
      c.save();
      paint(c, detail, x, z);
      c.restore()
    }
  }
  const trace = (c, p) => {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath()
  };
  const stroke = (c, s) => {
    c.beginPath();
    c.moveTo(s.x, s.z);
    c.lineTo(s.X, s.Z);
    c.stroke()
  };
  // Everything unbuilt keeps the land cover of landcover.js, so the plots, the
  // marsh and the verges grow the same grass and scrub as the rest of the city.
  // Only the water is touched up: a muddy margin, darker water in the middle
  // and cane along the banks.
  const ponds = areas.filter(([kind, p]) => kind === 'water' && p[0] > -4200 && p[0] < 800 && p[1] > -5000 && p[1] < -1000).map(a => a[1]);
  for (const p of ponds) {
    const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2);
    const bounds = [min(...xs) - 4, min(...zs) - 4, max(...xs) + 4, max(...zs) + 4];
    // Banks shared with the next reach of the same stream are open water.
    const banks = [];
    let area = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, d = hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
      area += (p[i] * p[j + 1] - p[j] * p[i + 1]) / 2;
      if (d < .5) continue;
      const mx = (p[i] + p[j]) / 2, mz = (p[i + 1] + p[j + 1]) / 2, u = (p[j] - p[i]) / d, v = (p[j + 1] - p[i + 1]) / d;
      if (ponds.some(q => q !== p && (insideRing(mx - v, mz + u, q) || insideRing(mx + v, mz - u, q)))) continue;
      banks.push({ x: p[i], z: p[i + 1], X: p[j], Z: p[j + 1], d, u, v })
    }
    const edge = (c, w, tone) => {
      c.beginPath();
      for (const b of banks) { c.moveTo(b.x, b.z); c.lineTo(b.X, b.Z) }
      c.lineWidth = w;
      c.strokeStyle = tone;
      c.stroke()
    };
    groundPass(...bounds, c => {
      c.lineCap = 'round';
      edge(c, 2.6, '#9a845f')
    });
    groundPass(...bounds, c => {
      c.lineCap = 'round';
      trace(c, p);
      c.fillStyle = '#3d6470';
      c.fill();
      c.clip();
      edge(c, 7, '#426a72');
      edge(c, 3, '#4d7273');
      edge(c, 1, '#7c7a5e')
    });
    const r = generator(floor(p[0] * 13 + p[1])), out = Math.sign(area);
    if (abs(area) > 260) for (const b of banks)
      for (let t = 1 + r() * 4; t < b.d; t += 2.2 + r() * 5) {
        const o = .5 + r() * 1.6, size = r(), x = b.x + b.u * t + b.v * o * out, z = b.z + b.v * t - b.u * o * out;
        if (insideRing(x, z, p) || elevation(x, z) < .25 || roadGap(x, z) < 1.6 || ponds.some(q => insideRing(x, z, q))) continue;
        site(x, z, detail => { if (detail || size > .6) cane(x, z, 1.7 + size * 1.7, elevation(x, z), detail) })
      }
  }
  // Paved patios and doorsteps around each house.
  for (const h of houses) {
    const garden = hashed(h.cx + 3, h.cz)() < .4;
    const reach = max(h.u1 - h.u0, h.v1 - h.v0) / 2 + 9;
    groundPass(h.cx - reach, h.cz - reach, h.cx + reach, h.cz + reach, c => {
      trace(c, h.p);
      c.lineJoin = 'round';
      if (!garden) {
        c.lineWidth = 4.2;
        c.strokeStyle = h.area % 2 < 1 ? '#c5b7a0' : '#bdb8ad';
        c.stroke()
      }
      c.lineWidth = 1.5;
      c.strokeStyle = '#c4beb1';
      c.stroke()
    })
  }
  // Concrete lanes.
  for (const s of segments) {
    if (!inDistrict(s.x, s.z) && !inDistrict(s.X, s.Z)) continue;
    const bounds = [min(s.x, s.X) - 9, min(s.z, s.Z) - 9, max(s.x, s.X) + 9, max(s.z, s.Z) + 9];
    if (!/Cabo (Salou|Machichaco)/.test(s.name)) continue;
    groundPass(...bounds, (c, detail) => {
      // Worn pale concrete with a central joint, patches and drain covers.
      c.lineCap = 'round';
      c.lineWidth = s.w;
      c.strokeStyle = '#e5ded0';
      stroke(c, s);
      c.lineWidth = .07;
      c.strokeStyle = '#8f8a80';
      stroke(c, s);
      if (!detail) return;
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
      for (let t = 4; t < s.d; t += 9) {
        c.fillStyle = '#b8b2a455';
        c.beginPath();
        c.ellipse(s.x + u * t - v * sin(t) * 2, s.z + v * t + u * sin(t) * 2, 1.4, .8, t, 0, 2 * PI);
        c.fill();
        c.fillStyle = '#6d6a63';
        c.beginPath();
        c.arc(s.x + u * (t + 3), s.z + v * (t + 3), .34, 0, 2 * PI);
        c.fill()
      }
    }, true)
  }
  // Sand under the fine beach mesh, so distant ground and seams agree.
  const beachRing = [];
  for (const [z, bank] of transects) beachRing.push(bank, z);
  for (let i = transects.length - 1; i >= 0; i--) {
    const [z, , line] = transects[i];
    beachRing.push(line + (z > -2720 ? 85 : 16), z)
  }
  groundPass(-560, north, 830, south, c => {
    trace(c, beachRing);
    c.fillStyle = '#ecd5a6';
    c.fill()
  });
  // Car parks, the plaza and the terraces around the pools.
  for (const [p, kind] of lots) {
    const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2);
    groundPass(min(...xs), min(...zs), max(...xs), max(...zs), c => {
      trace(c, p);
      c.fillStyle = kind === 'asphalt' ? '#66676a' : '#bda887';
      c.fill();
      c.lineWidth = .3;
      c.strokeStyle = '#c9c3b4';
      c.stroke();
      if (kind !== 'asphalt') return;
      c.lineWidth = .11;
      c.strokeStyle = '#e4e1d6';
      for (const [x, z, X, Z] of bayLines(p)) {
        if (!insideRing(x, z, p) || !insideRing(X, Z, p)) continue;
        c.beginPath();
        c.moveTo(x, z);
        c.lineTo(X, Z);
        c.stroke()
      }
    })
  }
  groundPass(-330, -3228, -290, -3174, (c, detail) => {
    trace(c, plaza);
    c.fillStyle = '#eee8da';
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = '#b9a98c';
    c.lineWidth = .06;
    for (let t = -60; t < 60; t += detail ? 1.2 : 4) {
      c.beginPath();
      c.moveTo(-340, -3200 + t);
      c.lineTo(-280, -3174 + t);
      c.stroke();
      c.beginPath();
      c.moveTo(-310 + t * .55, -3240);
      c.lineTo(-340 + t * .55, -3170);
      c.stroke()
    }
    c.restore();
    c.lineWidth = .5;
    c.strokeStyle = '#b4765a';
    trace(c, plaza);
    c.stroke()
  });
  for (const p of pools) groundPass(p[0] - 20, p[1] - 20, p[0] + 30, p[1] + 25, c => {
    trace(c, p);
    c.lineJoin = 'round';
    c.lineWidth = 7;
    c.strokeStyle = '#ece5d5';
    c.stroke()
  });
  // Footpaths through the dunes and the playground of the southern park.
  const trails = [
    [146,-4058, 188,-4103, 236,-4152, 262,-4224, 318,-4288, 372,-4352, 430,-4432, 512,-4506, 585,-4574, 668,-4643],
    [180,-4045, 222,-4085, 264,-4140],
    [-594,-2267, -572,-2300, -555,-2330, -531,-2372, -520,-2440, -538,-2532]
  ];
  for (const p of trails)
    for (let i = 2; i < p.length; i += 2) {
      const s = { x: p[i - 2], z: p[i - 1], X: p[i], Z: p[i + 1] };
      groundPass(min(s.x, s.X) - 3, min(s.z, s.Z) - 3, max(s.x, s.X) + 3, max(s.z, s.Z) + 3, c => {
        c.lineCap = 'round';
        c.lineWidth = 1.7;
        c.strokeStyle = '#eddfbc';
        stroke(c, s)
      })
    }
  groundPass(-575, -2350, -535, -2310, c => {
    c.fillStyle = '#c8765a';
    c.beginPath();
    c.arc(-555, -2330, 17, 0, 2 * PI);
    c.fill();
    c.fillStyle = '#e8d29a';
    c.beginPath();
    c.arc(-555, -2330, 9, 0, 2 * PI);
    c.fill()
  });

  // The unbuilt plots that PNOA shows beside Avenida de la Mediana.
  // [outline, cover, plants per 1000 m2]
  const plots = [
    [[-605,-3418, -520,-3410, -495,-3372, -497,-3342, -596,-3352], 'trees', 3.2],
    [[-640,-3420, -600,-3418, -598,-3362, -635,-3360], 'scrub', 7],
    [[-637,-3450, -582,-3449, -582,-3425, -634,-3423], 'scrub', 2.5],
    [[-539,-3334, -488,-3327, -486,-3294, -539,-3296], 'scrub', 3],
    [[-539,-3290, -497,-3286, -495,-3243, -539,-3246], 'reeds', 55]
  ];
  plots.forEach(([p, cover, density], n) => {
    const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2);
    const x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs);
    const r = generator(6600 + n);
    const total = Math.round((x1 - x0) * (z1 - z0) / 1000 * density);
    for (let i = 0; i < total; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), size = r();
      if (!insideRing(x, z, p) || houseAt(x, z) || roadGap(x, z) < 2.6 || walkGap(x, z) < 1.3) continue;
      if (cover === 'trees') {
        solidCircle(x, z, .3);
        add(x, z, detail => grove(x, z, size > .25, 0, detail))
      } else site(x, z, detail => {
        const g = elevation(x, z);
        if (cover === 'reeds') {
          if (!detail && i % 4) return;
          const h = 2.1 + size * 1.5;
          for (let k = 0; k < (detail && !low ? 5 : 3); k++) {
            const a = k * 1.9 + i, u = cos(a) * .55, v = sin(a) * .55;
            tri([x + u - v * .35, g - .1, z + v + u * .35], [x + u + v * .35, g - .1, z + v - u * .35], [x + u * 1.7, g + h * (.8 + k * .06), z + v * 1.7], k % 2 ? 0x71843f : 0x8d9a52)
          }
        } else if (detail) shrub(x, g - .08, z, .5 + size * .8, .4 + size * .6, detail)
      })
    }
  });

  // Parking signs beside the car parks.
  for (const [x, z] of [[-268,-3552], [-478,-3036], [-276,-3330]]) {
    const at = clearNear(x, z, .35);
    if (!at) continue;
    const [X, Z] = at;
    prop(X, Z, .1, g => {
      cylinder(X, Z, g - .1, .045, 2.5, 0x8a9194, 7);
      box(X, g + 1.95, Z, .56, .56, .05, 0x1f63b4);
      box(X - .09, g + 2.02, Z, .08, .4, .08, 0xffffff);
      box(X + .02, g + 2.34, Z, .2, .08, .08, 0xffffff);
      box(X + .02, g + 2.16, Z, .2, .08, .08, 0xffffff);
      box(X + .12, g + 2.22, Z, .08, .18, .08, 0xffffff)
    })
  }

  // ------------------------------------------------------------------ parking
  // Rows follow the longest side of each mapped car park.
  function rows(p) {
    let longest = 0, a = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, d = hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
      if (d > longest) { longest = d; a = atan2(p[j + 1] - p[i + 1], p[j] - p[i]) }
    }
    const ca = cos(a), sa = sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      const u = p[i] * ca + p[i + 1] * sa, v = -p[i] * sa + p[i + 1] * ca;
      u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v)
    }
    const list = [];
    let row = 0;
    for (let v = v0 + 2.7; v < v1 - 2.3; v += row++ % 2 ? 10 : 4.9) list.push(v);
    return { ca, sa, u0, u1, list }
  }
  function bayLines(p) {
    const { ca, sa, u0, u1, list } = rows(p), out = [];
    for (const v of list)
      for (let u = u0 + .35; u < u1; u += 2.7)
        out.push([u * ca - (v - 2.4) * sa, u * sa + (v - 2.4) * ca, u * ca - (v + 2.4) * sa, u * sa + (v + 2.4) * ca]);
    return out
  }
  function parking(place) {
    const r = generator(8802);
    const paints = [0xd7d9d4, 0x859195, 0x234467, 0xefece6, 0x8f1819, 0x2d323d, 0xb2b9bc, 0xd7d8d1, 0x46494f, 0x5893a8, 0xe3e1dd, 0x9f9e96];
    for (const [p] of lots) {
      const { ca, sa, u0, u1, list } = rows(p);
      for (const v of list)
        for (let u = u0 + 1.7; u < u1 - 1.4; u += 2.7) {
          const x = u * ca - v * sa, z = u * sa + v * ca;
          const yaw = atan2(-sa, -ca) + (r() < .5 ? PI : 0);
          const tone = choose(r, paints);
          if (r() > .52) continue;
          const corners = [[-1.1, -2.4], [1.1, -2.4], [1.1, 2.4], [-1.1, 2.4]];
          if (!corners.every(([du, dv]) => {
            const X = x + du * ca - dv * sa, Z = z + du * sa + dv * ca;
            return insideRing(X, Z, p) && !houseAt(X, Z) && roadGap(X, Z) > .35
          })) continue;
          place(x, z, yaw, tone)
        }
    }
    // Neighbours' cars, two wheels up on the verge, along the side streets.
    const verge = generator(4417), taken = [];
    for (const s of segments) {
      if (!inDistrict(s.x, s.z) || s.w < 5 || s.w > 7 || s.d < 13 || /Acceso Norte|Cabo (Salou|Machichaco)/.test(s.name)) continue;
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
      for (const side of [-1, 1])
        for (let t = 6; t < s.d - 6; t += 6.1) {
          const roll = verge(), tone = choose(verge, paints), turned = verge() < .5;
          if (roll > .4) continue;
          const o = side * (s.w / 2 + 1.02), x = s.x + u * t - v * o, z = s.z + v * t + u * o;
          const spots = [[-2.2, -.8], [-2.2, .9], [0, .9], [2.2, .9], [2.2, -.8]].map(([a, b]) => [x + u * a - v * b * side, z + v * a + u * b * side]);
          if (!spots.every(([X, Z]) => !houseAt(X, Z) && roadGap(X, Z) > .05 && walkGap(X, Z) > 1.6 && boardGap(X, Z) > 2 && !claimed(X, Z) &&
            !inLot(X, Z) && !inAny(X, Z, pools) && !insideRing(X, Z, plaza) && !(Z > north && Z < south && X > shoreAt(Z).bank - 2))) continue;
          if (posts.some(([a, b]) => abs(a - x) < 3 && abs(b - z) < 3) || taken.some(([a, b]) => hypot(a - x, b - z) < 5.6)) continue;
          if (abs(elevation(spots[0][0], spots[0][1]) - elevation(spots[3][0], spots[3][1])) > .7) continue;
          taken.push([x, z]);
          place(x, z, atan2(u, -v) + (turned ? PI : 0), tone)
        }
    }
    // Neighbours' cars in the recess off Cabo Salou.
    for (const s of salou) {
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
      for (let t = 2; t < s.d - 2; t += 5.4) {
        const px = s.x + u * t, pz = s.z + v * t;
        for (const [x0, x1, side] of recesses) {
          if (px < x0 + 1.5 || px > x1 - 1.5) continue;
          const x = px - v * side * (s.w / 2 + 1.12), z = pz + u * side * (s.w / 2 + 1.12);
          if (!houseAt(x, z)) place(x, z, atan2(u, -v), choose(r, paints))
        }
      }
    }
  }

  return { drawPass, individual, parking, shoreAt, houses, edgesOf, shopWall }
})();
function paintRinconcillo(c, x, z, detail) { rinconcillo.drawPass(c, x, z, detail, 0) }
function finishRinconcillo(c, x, z, detail) { rinconcillo.drawPass(c, x, z, detail, 1) }
function rinconcilloBuilding(p) { return rinconcillo.individual.has(p) }

export { rinconcillo, paintRinconcillo, finishRinconcillo, rinconcilloBuilding };
