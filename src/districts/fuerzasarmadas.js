import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, routes, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { surfaces } from '../scene/photography.js';
import { T, add, box, cells, col, cylinder, disc, pavement, quad, tri } from '../scene/world.js';
import { shrub } from '../scene/vegetation.js';
import { front } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { crossingNear, crossings, parked, parkingColors } from '../scene/streets.js';
import { seat } from '../scene/waterfront.js';
import { urbanData } from '../data/urban.js';
import { laneInk, roadWidth } from '../scene/markings.js';
import { nearby, rowOf } from './muestras.js';
register({ get fuerzasArmadas() { return fuerzasArmadas } });

// Avenida de las Fuerzas Armadas, the Escuela Politécnica Superior and the
// Blas Infante / Plaza de Andalucía axis. Building footprints and storeys come
// from the cadastre; streets, shop names, bus stops and public buildings from
// OpenStreetMap (avenue ways 1329705514 and 1495107819, Politécnica way
// 269838030, library way 263204365, IES Kursaal way 266297389, fire station
// way 238986976, shopping centre way 238986965, Plaza de Andalucía way
// 269850026, Plaza Menéndez Tolosa way 269615191). Roof colours, angle
// parking, courts and plaza layouts were read from the IGN PNOA orthophoto.
// All geometry and textures are drawn here; no photograph is included.
//
// The sector is bounded by Calle Maestre Santiago and z = -780 to the north,
// the east frontage of Fuerzas Armadas, the southern carriageway of Blas
// Infante, Sindicalista Luis Cobos and Ramón Puyol / Hotel Garrido to the west.
const fuerzasArmadas = (() => {
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }

  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const G = (x, z) => elevation(x, z);

  const ZONE = [-1268, -735, -1187, -780, -935, -780, -900, -650, -868, -565, -836, -470, -806, -352, -822, -338,
    -1085, -218, -1103, -222, -1106, -245, -1112, -300, -1109, -340, -1106, -400, -1110, -430, -1128, -452,
    -1148, -468, -1258, -484, -1264, -560, -1272, -690];
  const inZone = (x, z) => x > -1275 && x < -800 && z > -782 && z < -215 && insideRing(x, z, ZONE);

  // ----------------------------------------------------------- footprints --
  const owned = new Map(), near = new Map();

  function centre(p) {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) {
      x += p[i] * 2 / p.length;
      z += p[i + 1] * 2 / p.length
    }
    return [x, z]
  }
  for (const [h, p, style] of buildings) {
    if (p[0] < -1340 || p[0] > -740 || p[1] < -880 || p[1] > -150) continue;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      l = min(l, p[i]);
      r = max(r, p[i]);
      t = min(t, p[i + 1]);
      b = max(b, p[i + 1])
    }
    const [cx, cz] = centre(p);
    const info = { h, p, style, cx, cz, box: [l, t, r, b] };
    for (let i = floor(l / 24); i <= floor(r / 24); i++)
      for (let j = floor(t / 24); j <= floor(b / 24); j++) {
        const id = i * 10000 + j;
        if (!near.has(id)) near.set(id, []);
        near.get(id).push(info)
      }
    if (inZone(cx, cz)) owned.set(p, info)
  }

  function footAt(x, z, except) {
    for (const f of near.get(key(x, z, 24)) || []) {
      if (f === except || x < f.box[0] || x > f.box[2] || z < f.box[1] || z > f.box[3]) continue;
      if (insideRing(x, z, f.p)) return f
    }
    return null
  }

  function footDistance(x, z, reach = 8) {
    if (footAt(x, z)) return 0;
    let best = reach;
    const k = key(x, z, 24);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const f of near.get(k + i * 10000 + j) || []) {
          const p = f.p;
          for (let q = 0; q < p.length; q += 2) {
            const m = (q + 2) % p.length, dx = p[m] - p[q], dz = p[m + 1] - p[q + 1], l = dx * dx + dz * dz || 1;
            const s = max(0, min(1, ((x - p[q]) * dx + (z - p[q + 1]) * dz) / l));
            best = min(best, hypot(x - p[q] - dx * s, z - p[q + 1] - dz * s))
          }
        }
    return best
  }

  // Mapped crossings; streetlife.js only paints them after this file runs.
  const mappedCrossings = [];
  for (const type of ['crossing', 'light']) {
    const v = urbanData.points[type] || [];
    for (let i = 0; i < v.length; i += 2)
      if (v[i] > -1300 && v[i] < -780 && v[i + 1] > -830 && v[i + 1] < -180) mappedCrossings.push([v[i], v[i + 1]])
  }
  const nearCrossing = (x, z, d) => mappedCrossings.some(p => hypot(x - p[0], z - p[1]) < d);

  // Distance from the edge of the nearest carriageway.
  function roadGap(x, z) {
    const n = nearest(x, z);
    return n ? n.dist - roadWidth(n.s) / 2 : 99
  }

  // Edges of a footprint, ordered left to right as seen from outside.
  function edgesOf(p, inward = false) {
    let sum = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      sum += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    const n = Math.sign(sum) * (inward ? -1 : 1), out = [];
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      let x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1];
      const d = hypot(X - x, Z - z);
      if (d < .08) continue;
      const nx = (Z - z) / d * n, nz = -(X - x) / d * n;
      if (n > 0)[x, z, X, Z] = [X, Z, x, z];
      const u = (X - x) / d, v = (Z - z) / d;
      out.push({
        x, z, X, Z, d, u, v, nx, nz, light: .8 + .24 * (nx + .65 * nz),
        pt: (t, y, r = 0) => [x + u * t + nx * r, y, z + v * t + nz * r]
      })
    }
    return out
  }

  // --------------------------------------------- streets of this sector --
  // The extract gives each direction of both avenues a 9 m carriageway, which
  // merges them into an 18 m slab. Narrow them to the surveyed section before
  // streetlife.js lays the generic lane lines; markings are painted below.
  const AVENUE = 'Avenida de las Fuerzas Armadas', BLAS = 'Avenida de Blas Infante';
  const avenueWays = routes.filter(r => r.name === AVENUE && r.length > 300);
  const blasWays = routes.filter(r => r.name === BLAS && r.length > 200 &&
    r.parts.every(s => s.x < -815 && s.x > -1110));
  for (const [ways, w] of [[avenueWays, 6.6], [blasWays, 6.8]])
    for (const route of ways) {
      route.w = w;
      for (const s of route.parts) s.w = w
    }

  function wayX(route, z) {
    for (const s of route.parts)
      if (z >= min(s.z, s.Z) - .01 && z <= max(s.z, s.Z) + .01 && abs(s.Z - s.z) > .01)
        return s.x + (s.X - s.x) * (z - s.z) / (s.Z - s.z);
    return null
  }

  function wayZ(route, x) {
    for (const s of route.parts)
      if (x >= min(s.x, s.X) - .01 && x <= max(s.x, s.X) + .01 && abs(s.X - s.x) > .01)
        return s.z + (s.Z - s.z) * (x - s.x) / (s.X - s.x);
    return null
  }

  // A point on the axis of Fuerzas Armadas at latitude z, offset east.
  function avenue(z, off = 0) {
    const mid = q => {
      const xs = avenueWays.map(r => wayX(r, q)).filter(v => v !== null);
      return xs.length === 2 ? (xs[0] + xs[1]) / 2 : null
    };
    const x = mid(z), a = mid(z - 3) ?? x, b = mid(z + 3) ?? x;
    if (x === null) return null;
    const l = hypot(b - a, 6), u = (b - a) / l, v = 6 / l;
    return { x: x + v * off, z: z - u * off, u, v }
  }
  const AV_N = -780, AV_S = -366;

  // Angle parking read from the orthophoto: [side, north, south].
  const BAYS = [
    [1, -778, -746], [1, -724, -673], [1, -638, -606], [1, -574, -543], [1, -539, -489], [1, -470, -444],
    [1, -428, -381],
    [-1, -750, -738], [-1, -712, -669], [-1, -576, -530], [-1, -509, -480], [-1, -415, -385]
  ];
  const LANE = 6.3, BAY_OUT = 10.7, TILT = .96;

  function bayCars() {
    const cars = [], rnd = generator(1959);
    for (const [side, north, south] of BAYS) {
      for (let z = north + 2.1; z < south - 1.2; z += 3.02) {
        const p = avenue(z, side * 8.55);
        if (!p) continue;
        // Northbound cars nose in towards the east kerb, southbound to the west.
        const tx = -side * p.u, tz = -side * p.v, cx = side * p.v, cz = -side * p.u;
        const nx = cos(TILT) * tx + sin(TILT) * cx, nz = cos(TILT) * tz + sin(TILT) * cz;
        if (rnd() < .2) continue;
        if (footDistance(p.x, p.z) < 2.4 || roadGap(p.x, p.z) < 1.55 || nearCrossing(p.x, p.z, 5.2)) continue;
        cars.push([p.x, p.z, atan2(nx, -nz), parkingColors[floor(rnd() * parkingColors.length)]])
      }
    }
    return cars
  }

  // Kerbside parking on the residential streets.
  function kerbCars() {
    const cars = [], rnd = generator(311);
    const names = new Set(['Calle Juan XXIII', 'Calle de Salvador Allende', 'Calle de Rafael Argeles',
      'Calle de la Inmaculada Concepción', 'Calle de Gregorio Marañón', 'Calle Pedro Ponce', 'Calle Muñoz Seca',
      'Calle Luis Braile', 'Sindicalista Luis Cobos', 'Avenida de Ramón Puyol', 'Calle Maestre Santiago',
      'Los Castellanos', 'Agentes Comerciales']);
    for (const s of segments) {
      if (!names.has(s.name) || s.d < 11) continue;
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
      for (const side of [-1, 1])
        for (let t = 4.5; t < s.d - 4; t += 5.25) {
          const off = roadWidth(s) / 2 + 1.02;
          const x = s.x + u * t - v * off * side, z = s.z + v * t + u * off * side;
          if (rnd() < .42 || !inZone(x, z)) continue;
          let clear = true;
          for (const e of [-2, 0, 2]) {
            const X = x + u * e, Z = z + v * e;
            if (footDistance(X, Z) < 1.75 || roadGap(X, Z) < .9) clear = false
          }
          if (!clear || nearCrossing(x, z, 5.5)) continue;
          if (cars.some(c => hypot(c[0] - x, c[1] - z) < 4.9)) continue;
          cars.push([x, z, atan2(u * side, -v * side), parkingColors[floor(rnd() * parkingColors.length)]])
        }
    }
    return cars
  }

  // Car parks south of the Politécnica (OSM ways 267912813 and 267912814).
  const LOTS = [
    [[-1222, -652], [-1178, -662], [-1175, -634], [-1218, -630]],
    [[-1206, -632], [-1156, -646], [-1152, -626], [-1200, -614]]
  ];
  const LOT_ROWS = [[-1212, -648.5, -1183, -655], [-1210, -635.5, -1181, -642], [-1198, -624.5, -1158, -636.5]];

  function lotCars() {
    const cars = [], rnd = generator(1982);
    for (const [x, z, X, Z] of LOT_ROWS) {
      const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
      for (let t = 1.3; t < d; t += 2.6) {
        const px = x + u * t, pz = z + v * t;
        if (rnd() < .25 || footDistance(px, pz) < 2.6 || roadGap(px, pz) < 2) continue;
        cars.push([px, pz, atan2(v, u) + (rnd() < .5 ? PI : 0), parkingColors[floor(rnd() * parkingColors.length)]])
      }
    }
    return cars
  }

  // ------------------------------------------------------- texture atlas --
  // 2048 px sheet: 48 facade cells of 256 px, then 64 signs of 256 x 64 px.
  // Alpha is a material mask: 0.5 wall (tinted per building), 0.8 frames and
  // other fixed colours, 1.0 glass.
  const signs = [];

  function sign(text, bg = '#f3efe4', fg = '#2d2a26', style = 'bold') {
    const known = signs.findIndex(s => s.text === text && s.bg === bg);
    if (known >= 0) return known;
    if (signs.length >= 64) return -1;
    signs.push({ text, bg, fg, style });
    return signs.length - 1
  }

  function paintAtlas() {
    const size = 2048, colour = document.createElement('canvas'), mask = document.createElement('canvas');
    colour.width = colour.height = mask.width = mask.height = size;
    const g = colour.getContext('2d', { willReadFrequently: true }),
      m = mask.getContext('2d', { willReadFrequently: true });
    const rnd = generator(2048);
    const WALL = 128, FIX = 204, GLASS = 255;
    const fill = (x, y, w, h, c, a = FIX) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
      m.fillStyle = 'rgb(' + a + ',' + a + ',' + a + ')';
      m.fillRect(x, y, w, h)
    };
    const grey = v => 'rgb(' + (v | 0) + ',' + (v | 0) + ',' + (v * .985 | 0) + ')';
    const wall = kind => {
      if (kind === 0) {
        fill(0, 0, 256, 256, grey(214), WALL);
        for (let r = 0; r < 42; r++) {
          const y = r * 256 / 42;
          for (let x = -(r % 2) * 9.2; x < 256; x += 18.3) fill(x + .7, y + .8, 16.9, 4.7, grey(172 + rnd() * 76), WALL)
        }
      } else if (kind === 2) {
        fill(0, 0, 256, 256, grey(196), WALL);
        for (let y = 0; y < 256; y += 8)
          for (let x = 0; x < 256; x += 8) fill(x + .6, y + .6, 6.9, 6.9, grey(214 + rnd() * 41), WALL)
      } else if (kind === 3) {
        fill(0, 0, 256, 256, grey(226), WALL);
        for (let i = 0; i < 900; i++) fill(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2, grey(196 + rnd() * 55), WALL);
        for (const y of [0, 128]) fill(0, y, 256, 2, grey(170), WALL);
        for (const x of [0, 128]) fill(x, 0, 2, 256, grey(180), WALL)
      } else {
        fill(0, 0, 256, 256, grey(243), WALL);
        for (let i = 0; i < 1100; i++) fill(rnd() * 256, rnd() * 256, 1 + rnd() * 4, 1 + rnd() * 2, grey(219 + rnd() * 36), WALL);
        for (let i = 0; i < 7; i++) fill(rnd() * 250, rnd() * 140, 2 + rnd() * 5, 50 + rnd() * 110, 'rgba(120,110,96,.07)', WALL)
      }
      fill(0, 0, 256, 5, 'rgba(40,32,26,.16)', WALL)
    };
    const glass = (x, y, w, h) => {
      const grad = g.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#121a21');
      grad.addColorStop(.7, '#34434c');
      grad.addColorStop(1, '#222b31');
      fill(x, y, w, h, grad, GLASS);
      for (let i = 0; i < 7; i++) {
        const t = rnd() * .6;
        fill(x + i * w / 7, y + h * t, w / 7, h * (1 - t), 'rgba(168,180,172,.09)', GLASS)
      }
    };
    const glazing = (x, y, w, h, panes, frame = '#e4e3dc', split = 0) => {
      fill(x - 5, y - 4, w + 10, h + 9, '#57514a');
      glass(x, y, w, h);
      for (let i = 0; i <= panes; i++) fill(x + w * i / panes - 3, y, 6, h, frame);
      fill(x, y, w, 4, frame);
      fill(x, y + h - 5, w, 5, frame);
      if (split) fill(x, y + h * split, w, 4, frame);
      fill(x, y, w, 16, 'rgba(5,6,8,.5)', GLASS)
    };
    const cell = (id, draw) => {
      for (const c of [g, m]) {
        c.save();
        c.translate(id % 8 * 256, floor(id / 8) * 256);
        c.beginPath();
        c.rect(0, 0, 256, 256);
        c.clip()
      }
      draw();
      g.restore();
      m.restore()
    };
    for (let k = 0; k < 3; k++) {
      // 0: paired window under a shutter box.
      cell(k, () => {
        wall(k);
        fill(52, 24, 152, 26, '#d9d7cf');
        fill(52, 48, 152, 3, '#8d8980');
        glazing(58, 55, 140, 118, 2);
        fill(44, 178, 168, 8, '#e9e3d6');
        fill(48, 186, 160, 6, 'rgba(40,32,26,.3)', WALL)
      });
      // 1: wide living-room window.
      cell(3 + k, () => {
        wall(k);
        fill(20, 24, 216, 27, '#dcdad2');
        fill(20, 49, 216, 3, '#8d8980');
        glazing(26, 56, 204, 118, 3);
        fill(14, 179, 228, 8, '#e9e3d6');
        fill(18, 187, 220, 6, 'rgba(40,32,26,.3)', WALL)
      });
      // 2: balcony door and window, shaded by the slab above.
      cell(6 + k, () => {
        wall(k);
        fill(0, 0, 256, 256, 'rgba(30,24,20,.2)', WALL);
        fill(26, 10, 204, 24, '#dcdad2');
        glazing(32, 36, 192, 210, 3, '#e4e3dc');
        fill(0, 0, 256, 26, 'rgba(20,16,12,.38)')
      });
      // 3: terrace closed in with aluminium.
      cell(9 + k, () => {
        wall(k);
        fill(0, 184, 256, 72, 'rgba(30,24,20,.08)', WALL);
        glazing(6, 14, 244, 168, 4, k === 0 ? '#8b7b66' : '#f1f1ec', .24);
        fill(0, 184, 256, 6, '#cfcac0')
      });
      // 4: kitchen and bathroom windows on rear walls.
      cell(12 + k, () => {
        wall(k);
        glazing(38, 70, 92, 92, 2);
        glazing(168, 78, 50, 60, 1);
        fill(30, 167, 108, 6, '#e1dbce');
        for (let y = 176; y < 244; y += 10) fill(82, y, 3, 7, 'rgba(70,56,40,.16)', WALL)
      });
      // 5: drying terrace behind a lattice.
      cell(15 + k, () => {
        wall(k);
        fill(46, 34, 164, 166, '#3f3a35');
        for (let y = 40; y < 198; y += 17)
          for (let x = 52; x < 206; x += 26) fill(x, y, 20, 9, '#c9bda9');
        fill(40, 200, 176, 7, '#e1dbce')
      });
      cell(18 + k, () => wall(k));
    }
    for (const [i, kind] of [[0, 1], [1, 0], [2, 3]]) {
      // Ribbon glazing for schools and offices.
      cell(21 + i, () => {
        wall(kind);
        glazing(2, 54, 252, 128, 4, '#c9ccca', .3);
        fill(0, 186, 256, 9, '#d8d3c7')
      });
      cell(24 + i, () => {
        wall(kind);
        fill(46, 14, 164, 214, '#cdb98e');
        glazing(58, 28, 140, 188, 2, '#f0ece0', .3);
        for (let y = 90; y < 210; y += 40) fill(58, y, 140, 4, '#f0ece0')
      })
    }
    cell(27, () => wall(3));
    for (const [i, base, rib] of [[0, '#a9adab', '#868b8a'], [1, '#5f7266', '#47584d']]) cell(28 + i, () => {
      wall(1);
      fill(0, 0, 256, 34, '#c9c4b8');
      fill(12, 36, 232, 220, base);
      for (let y = 40; y < 256; y += 9) fill(12, y, 232, 3, rib);
      fill(122, 214, 12, 8, '#3f4241')
    });
    for (const [i, warm] of [[0, 'rgba(255,214,150,'], [1, 'rgba(196,228,236,'], [2, 'rgba(255,190,120,']]) cell(30 + i, () => {
      fill(0, 0, 256, 256, '#3a3d3c');
      fill(0, 0, 256, 58, '#c9c3b6');
      glass(10, 62, 236, 184);
      if (i === 2) {
        fill(22, 178, 126, 64, '#5b4030');
        fill(20, 172, 130, 7, '#a98a66');
        for (const x of [44, 90, 136]) {
          fill(x, 62, 2, 42, '#15181a');
          fill(x - 10, 104, 22, 7, '#ffe6a8')
        }
      } else for (let y = 128; y < 236; y += 34) {
        fill(20, y, 138, 3, '#1f1f1f');
        for (let x = 24; x < 152; x += 14) {
          const h = 10 + rnd() * 18;
          fill(x, y - h, 10, h, ['#c9a06a', '#6d8b7c', '#9a5a48', '#d8cfc0', '#5c6f91'][floor(rnd() * 5)])
        }
      }
      fill(10, 62, 236, 184, warm + '.13)', GLASS);
      for (const x of [10, 84, 162, 242]) fill(x, 62, 5, 184, '#b9bcb6');
      fill(0, 246, 256, 10, '#6f6b63')
    });
    for (const [i, stone, door] of [[0, '#d9d2c4', '#8a7a58'], [1, '#6c625a', '#2f3331']]) cell(33 + i, () => {
      wall(i ? 0 : 1);
      fill(22, 10, 212, 246, stone);
      for (let k = 0; k < 40; k++) fill(22 + rnd() * 200, 10 + rnd() * 236, 6 + rnd() * 26, 1.5, 'rgba(90,80,70,.14)');
      glazing(52, 48, 152, 190, 3, door, .18);
      fill(212, 118, 16, 46, '#aeb3b3');
      for (let y = 124; y < 160; y += 8) fill(216, y, 8, 4, '#3c4041');
      fill(14, 238, 228, 18, '#8f8a80')
    });
    for (const [i, base, rib] of [[0, '#e4e2dc', '#b9b8b0'], [1, '#6d4f3a', '#4f3829']]) cell(35 + i, () => {
      wall(1);
      fill(14, 38, 228, 218, '#58524b');
      fill(20, 44, 216, 212, base);
      for (let y = 50; y < 256; y += 21) fill(20, y, 216, 3, rib);
      fill(172, 70, 46, 46, '#f4f2ea');
      fill(176, 74, 38, 38, '#1e5aa8');
      fill(184, 82, 22, 22, '#c62b25')
    });
    cell(37, () => {
      wall(1);
      glazing(48, 66, 160, 112, 2);
      for (let x = 46; x < 214; x += 15) fill(x, 58, 3.5, 128, '#2b2e2d');
      for (const y of [58, 120, 182]) fill(44, y, 168, 4, '#2b2e2d');
      fill(0, 206, 256, 50, 'rgba(90,80,70,.2)', WALL)
    });
    cell(38, () => {
      wall(3);
      glazing(6, 20, 244, 228, 4, '#6d7577', .22);
      fill(0, 248, 256, 8, '#77736b')
    });
    cell(39, () => {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#3d5a66');
      grad.addColorStop(1, '#1b2c33');
      fill(0, 0, 256, 256, grad, GLASS);
      for (let x = 0; x < 256; x += 64) fill(x, 0, 4, 256, '#aab2b3');
      for (const y of [0, 116, 250]) fill(0, y, 256, 6, '#aab2b3')
    });
    cell(40, () => {
      fill(0, 0, 256, 256, grey(236), WALL);
      for (let y = 0; y < 256; y += 64) fill(0, y, 256, 2.5, grey(178), WALL);
      for (let x = 0; x < 256; x += 128) fill(x, 0, 2.5, 256, grey(186), WALL)
    });
    cell(41, () => {
      fill(0, 0, 256, 256, '#8e8f8b');
      for (let y = 6; y < 256; y += 64)
        for (let x = 4; x < 256; x += 42) {
          fill(x, y, 37, 50, '#1d2a3b');
          for (let k = 1; k < 4; k++) fill(x, y + k * 12.5, 37, 1.2, '#4b5a6d');
          fill(x, y, 37, 2, '#aab2bb')
        }
    });
    cell(42, () => {
      fill(0, 0, 256, 256, '#c5c9c8');
      for (let x = 0; x < 256; x += 32) {
        fill(x, 0, 28, 256, x % 64 ? '#dfe2df' : '#cfd5d5');
        fill(x + 28, 0, 4, 256, '#767d7f')
      }
      for (let y = 0; y < 256; y += 128) fill(0, y, 256, 5, '#6c7376')
    });
    const roof = (id, base, spread, line) => cell(id, () => {
      fill(0, 0, 256, 256, grey(225), WALL);
      for (let i = 0; i < 1500; i++) fill(rnd() * 256, rnd() * 256, 2 + rnd() * spread, 2 + rnd() * spread, grey(base + rnd() * 80), WALL);
      if (line)
        for (let t = 0; t < 256; t += 16) {
          fill(t, 0, 1.4, 256, grey(160), WALL);
          fill(0, t, 256, 1.4, grey(160), WALL)
        }
    });
    roof(43, 175, 5, true);
    roof(44, 160, 4, false);
    roof(45, 190, 10, false);
    roof(46, 150, 7, false);
    cell(47, () => {
      wall(1);
      fill(8, 20, 240, 236, '#8f1f1a');
      for (let x = 14; x < 244; x += 58) {
        fill(x, 30, 51, 226, '#b72a22');
        fill(x + 6, 46, 39, 54, '#26333a', GLASS);
        for (let y = 118; y < 250; y += 34) fill(x + 6, y, 39, 4, '#841d18')
      }
    });
    // Signs.
    signs.forEach((s, i) => {
      const x = i % 8 * 256, y = 1536 + floor(i / 8) * 64;
      g.save();
      m.save();
      for (const c of [g, m]) {
        c.beginPath();
        c.rect(x, y, 256, 64);
        c.clip()
      }
      fill(x, y, 256, 64, s.bg);
      fill(x, y, 256, 2, 'rgba(0,0,0,.28)');
      fill(x, y + 61, 256, 3, 'rgba(0,0,0,.34)');
      g.fillStyle = s.fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const lines = s.text.split('\n'), h = lines.length > 1 ? 25 : 38;
      let px = h;
      for (; px > 11; px--) {
        g.font = s.style + ' ' + px + 'px Arial';
        if (lines.every(t => g.measureText(t).width < 238)) break
      }
      lines.forEach((t, k) => g.fillText(t, x + 128, y + 33 + (k - (lines.length - 1) / 2) * 28, 244));
      g.restore();
      m.restore()
    });
    const pixels = g.getImageData(0, 0, size, size).data, alpha = m.getImageData(0, 0, size, size).data;
    const data = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
    for (let i = 0; i < data.length; i += 4) data[i + 3] = alpha[i];
    colour.width = mask.width = 1;
    const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
    tex.colorSpace = T.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex
  }

  let surface = null;

  function surfaceMaterial() {
    if (surface) return surface;
    const mat = new T.MeshBasicMaterial({ map: atlas, side: T.DoubleSide, vertexColors: true });
    mat.onBeforeCompile = shader => {
      shader.uniforms.townSky = { value: surfaces.skyMap };
      shader.vertexShader = 'attribute vec3 cellData;\nvarying vec3 vCell;\nvarying vec2 vBay;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vCell=cellData; vBay=uv;');
      shader.fragmentShader = 'uniform sampler2D townSky;\nvarying vec3 vCell;\nvarying vec2 vBay;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', '').replace('#include <map_fragment>', `
        float cell=floor(vCell.x+.5);
        vec2 p=fract(vBay);
        vec2 at, scale;
        if(cell>=100.){
          float s=cell-100.;
          scale=vec2(.125,.03125);
          at=vec2(mod(s,8.)*.125, .75+floor(s/8.)*.03125)+(vec2(.004,.02)+vec2(.992,.96)*clamp(vBay,0.,1.))*scale;
        }else{
          scale=vec2(.125);
          at=(vec2(mod(cell,8.),floor(cell/8.))+.005+.99*p)*scale;
        }
        vec4 texel=textureGrad(map,at,dFdx(vBay)*scale*.99,dFdy(vBay)*scale*.99);
        float fixedPart=smoothstep(.56,.74,texel.a);
        float pane=smoothstep(.88,.98,texel.a);
        vec3 base=mix(texel.rgb*vColor.rgb,texel.rgb,fixedPart);
        if(pane>.01 && cell<100.){
          vec2 flat_=floor(vBay)+vec2(vCell.y*7.13,cell*.37);
          vec3 key3=fract(vec3(flat_.xyx)*vec3(.1031,.103,.0973));
          key3+=dot(key3,key3.yzx+33.33);
          vec3 unit=fract((key3.xxy+key3.yzz)*key3.zyx);
          vec2 span=cell<6.?vec2(.215,.68):cell<9.?vec2(.14,.97):cell>=12.&&cell<15.?vec2(.27,.63):vec2(2.,3.);
          float drop=unit.x<.24?0.:unit.x>.86?1.:.18+.66*unit.x;
          if(p.y<span.x+(span.y-span.x)*drop && span.x<1.){
            vec3 slatColour=unit.y<.44?vec3(.76,.76,.72):unit.y<.67?vec3(.55,.47,.34):
              unit.y<.82?vec3(.19,.12,.075):unit.y<.93?vec3(.075,.19,.115):vec3(.33,.35,.36);
            float slat=fract(p.y*52.);
            float fade=smoothstep(.004,.02,fwidth(vBay.y));
            base=slatColour*mix(.62+.38*smoothstep(.04,.34,slat),.88,fade);
          }else{
            vec3 n=normalize(cross(dFdx(vStreetPos),dFdy(vStreetPos)));
            vec3 ray=normalize(vStreetPos-cameraPosition);
            vec3 R=reflect(ray,n);
            vec3 env=texture2D(townSky,vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977)).rgb;
            float fresnel=pow(1.-clamp(abs(dot(n,ray)),0.,1.),3.);
            base=mix(base,env*env,pane*(.1+.22*unit.z+.34*fresnel)*smoothstep(-.18,.3,R.y));
          }
        }
        diffuseColor.rgb*=base*vCell.z;
      `)
    };
    mat.customProgramCacheKey = () => 'fuerzas-armadas';
    hub.lightMaterial(mat, 'architecture');
    return surface = mat
  }

  // Vertex buffers for the atlas material, flushed with each cell.
  let fP = [], fU = [], fC = [], fD = [];
  let seedNow = 0;

  function panel(a, b, c, d, cell, cols, rows, tint, light) {
    fP.push(...a, ...b, ...c, ...a, ...c, ...d);
    fU.push(0, rows, cols, rows, cols, 0, 0, rows, cols, 0, 0, 0);
    const k = col(tint);
    for (const f of [.8, .8, 1, .8, 1, 1]) {
      fC.push(k.r, k.g, k.b);
      fD.push(cell, seedNow, light * (cell >= 100 ? 1 : f))
    }
  }
  const wallPanel = (e, t0, t1, y0, y1, cell, cols, rows, tint, r = 0) =>
    panel(e.pt(t0, y0, r), e.pt(t1, y0, r), e.pt(t1, y1, r), e.pt(t0, y1, r), cell, cols, rows, tint, e.light);

  function signPanel(e, t, y, w, slot, r = .07) {
    if (slot < 0) return;
    panel(e.pt(t - w / 2, y, r), e.pt(t + w / 2, y, r), e.pt(t + w / 2, y + w / 4, r), e.pt(t - w / 2, y + w / 4, r),
      100 + slot, 1, 1, 0xffffff, .96)
  }

  function roofFace(ring, holes, y, cell, tint) {
    const vec = r => {
      const out = [];
      for (let i = 0; i < r.length; i += 2) out.push(new T.Vector2(r[i], r[i + 1]));
      return out
    };
    const outer = vec(ring), inner = holes.map(vec), all = outer.concat(...inner);
    const k = col(tint);
    for (const f of T.ShapeUtils.triangulateShape(outer, inner))
      for (const i of f) {
        fP.push(all[i].x, y, all[i].y);
        fU.push(all[i].x / 4.2, all[i].y / 4.2);
        fC.push(k.r, k.g, k.b);
        fD.push(cell, seedNow, .98)
      }
  }

  const baseFlush = hub.flushFronts;
  hub.flushFronts = parent => {
    baseFlush(parent);
    if (!fP.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(fP, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(fU, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(fC, 3));
    g.setAttribute('cellData', new T.Float32BufferAttribute(fD, 3));
    parent.add(new T.Mesh(g, surfaceMaterial()));
    fP = [], fU = [], fC = [], fD = []
  };

  // ------------------------------------------------------ building styles --
  const roofKinds = new Map();
  for (const [k, list] of Object.entries({"w":"-12547,-2551 -12547,-2551 -12674,-4053 -11188,-2920 -12066,-2385 -12093,-2154 -12135,-2572 -11230,-4035 -12267,-3254 -12418,-2677 -12454,-2745 -12638,-3087 -12656,-2762 -12816,-3630 -12614,-3639 -12603,-3929 -12480,-4732 -12381,-4120 -12344,-6120 -12037,-5466 -12411,-5287 -11398,-3360 -11570,-3147 -11000,-2607 -11131,-3582 -10914,-6317 -10533,-7925 -10381,-7406 -10163,-7101 -10582,-6379 -9664,-3686 -9727,-5098 -11037,-4605 -10898,-5127 -10479,-5751 -10138,-7693 -8550,-2453 -8534,-2394 -8663,-2208 -8635,-2345 -8870,-2411 -8481,-3735 -8719,-3929 -9646,-4737 -9373,-5815 -9228,-5307 -9228,-4716 -9173,-6451 -8960,-6594 -8638,-6332 -8869,-7631 -9291,-7606 -8096,-2211 -8205,-3404 -8098,-3142 -8595,-3100 -8233,-4134 -8269,-4190 -8428,-6714 -7826,-7311 -8383,-7369","g":"-12839,-2442 -12578,-4053 -12589,-4066 -11144,-3224 -11356,-2781 -11954,-2172 -11634,-2246 -11662,-2263 -11602,-2741 -11312,-2869 -11999,-2758 -11518,-3622 -11875,-3469 -12349,-2695 -12383,-2664 -12337,-2706 -12535,-2844 -12608,-2695 -12661,-2649 -12490,-3743 -12293,-4091 -12100,-4227 -12496,-3952 -12603,-4521 -12680,-4764 -12008,-4650 -12592,-6397 -12743,-5949 -12324,-5073 -12363,-5170 -12476,-8139 -12595,-7984 -11420,-3534 -11471,-3510 -11403,-3415 -11458,-3287 -10785,-3371 -10056,-3151 -10266,-3303 -10841,-2680 -10364,-3532 -11196,-4270 -11157,-4120 -11266,-3851 -10756,-3826 -10618,-3600 -11585,-5765 -11099,-6564 -11269,-6019 -11327,-6325 -11462,-6153 -10828,-5864 -11580,-5802 -12195,-7057 -12160,-6676 -11974,-6950 -12286,-7314 -11819,-6915 -12160,-6676 -12014,-7469 -11767,-6768 -11913,-7529 -11793,-7083 -10981,-7208 -11003,-7101 -10884,-7790 -10708,-7858 -10464,-7739 -10339,-6297 -11535,-7838 -11170,-7978 -10788,-7615 -10626,-7677 -10373,-7236 -10537,-7173 -10727,-7343 -10814,-7123 -11470,-7944 -10951,-6784 -10116,-2163 -10219,-2100 -10321,-2172 -10459,-2410 -9672,-3706 -9571,-3264 -9841,-5517 -10140,-4339 -10805,-4241 -10524,-4553 -10237,-4949 -9813,-5772 -10475,-5509 -8506,-2336 -8923,-2295 -9227,-2986 -9007,-2502 -9070,-2940 -9041,-2883 -9235,-2889 -9056,-2671 -9004,-3111 -9162,-2360 -9425,-2243 -9232,-2459 -9466,-4416 -9293,-4195 -9216,-4404 -9074,-4460 -9243,-3914 -9293,-3946 -9031,-4863 -9421,-4982 -9064,-4947 -9406,-6115 -9122,-6321 -8509,-8113 -8504,-8011 -8651,-8044 -8645,-7943 -9546,-8219 -9470,-7980 -9339,-8070 -9422,-7835 -9292,-7923 -9175,-8043 -9437,-7751 -9307,-7840 -9165,-7900 -8951,-7689 -8782,-7402 -8729,-7041 -8891,-6978 -9052,-6914 -9373,-7056 -9441,-7234 -9577,-7522 -9738,-7997 -9076,-7472 -9069,-7095 -9054,-7296 -9001,-8101 -8905,-7978 -8460,-3076 -8311,-3251 -8137,-2841 -7850,-2542 -8392,-2852 -8483,-3085 -8750,-3029 -8493,-3154 -8735,-5960 -8264,-4507 -8446,-4823 -8845,-5757 -8006,-6952 -7971,-6819 -8247,-8172 -8122,-8285 -7996,-8069 -8404,-7176 -8260,-7900 -8091,-7912 -8364,-8185 -8359,-8083 -8727,-8299","d":"-11432,-2621 -11441,-2472 -11506,-2367 -11642,-2157 -11682,-4626 -11578,-4553 -11384,-4472 -11793,-2964 -12185,-6257 -12137,-6256 -9734,-2506 -9753,-2396 -9557,-2239 -9594,-2222 -10195,-5114 -9436,-2669 -9354,-2247 -8295,-2604 -8429,-2747"}))
    for (const id of list.split(' ')) roofKinds.set(id, k);
  const ROOFS = {
    t: [43, [0xb9735a, 0xaa644e, 0xc08068]], g: [44, [0x97958e, 0x8a8a86, 0xa19d94]],
    w: [45, [0xd9d5c9, 0xcfcbc0, 0xe2ded4]], d: [46, [0x6f7071, 0x7b7a78, 0x66686a]]
  };
  const BRICK = [0xb4634a, 0xa45540, 0xbf7556, 0xc4935c, 0xae8153, 0x8d5a46, 0xb96f50, 0x9c6a50];
  const RENDER = [0xf0ece0, 0xe8dcc3, 0xe5cd9d, 0xdfb9a0, 0xd8d7d1, 0xf4f0e2, 0xecd8b4, 0xd9c4a8];
  const TILE = [0xd6d0c0, 0xb7c1c5, 0xc9b59a, 0xdcd8cf, 0xc3b8a8];

  // Public buildings and other singular volumes, matched by their centroid.
  const SPECIAL = [
    // Escuela Politécnica Superior (UCA).
    { at: [-1216, -721], win: 23, ground: 23, wall: 27, tint: 0xe3ddcf, brickBase: true },
    { at: [-1232, -697], win: 23, ground: 23, wall: 27, tint: 0xe8e3d6, brickBase: true, name: 'bar' },
    { at: [-1201, -679], win: 23, ground: 38, wall: 27, tint: 0xddd6c6, name: 'poli' },
    { at: [-1221, -735], win: 23, ground: 23, wall: 27, tint: 0xddd6c6 },
    { at: [-1193, -709], win: 23, ground: 38, wall: 27, tint: 0xd8d1c1 },
    { at: [-1222, -684], win: 23, ground: 23, wall: 27, tint: 0xd8d1c1 },
    { at: [-1190, -740], win: 23, ground: 23, wall: 27, tint: 0xe6e0d2, brickBase: true },
    { at: [-1163, -680], win: 23, ground: 38, wall: 27, tint: 0xece7db, name: 'poliSouth' },
    { at: [-1193, -755], win: 21, ground: 21, wall: 19, tint: 0xcfc8b8 },
    { at: [-1178, -714], win: 21, ground: 21, wall: 19, tint: 0xcfc8b8 },
    { at: [-1116, -720], win: 21, ground: 38, wall: 19, tint: 0xe9dcc0, name: 'fomento' },
    { at: [-1104, -704], win: 21, ground: 21, wall: 19, tint: 0xe2c99a, name: 'musica' },
    { at: [-1110, -678], win: 21, ground: 21, wall: 19, tint: 0xe2c99a },
    // Biblioteca Cristóbal Delgado.
    { at: [-1091, -508], win: 22, ground: 38, wall: 18, tint: 0xbe8a5e, name: 'library' },
    // IES Kursaal, around its planted patio.
    { at: [-1013, -420], win: 24, ground: 24, wall: 19, tint: 0xf1ead8, name: 'kursaal' },
    // Old fire station.
    { at: [-1076, -359], win: 4, ground: 47, wall: 19, tint: 0xf3efe6 },
    { at: [-1083, -382], name: 'repsol' },
    // Centro Comercial Plaza de Andalucía.
    { at: [-1073, -312], win: 39, ground: 39, wall: 40, tint: 0xe2e3df, roof: 41, name: 'mall' },
    { at: [-1045, -304], win: 39, ground: 39, wall: 40, tint: 0xd5d8d6, roof: 42, name: 'atrium' },
    { at: [-1082, -332], win: 40, ground: 40, wall: 40, tint: 0xd8dad6 },
    { at: [-1007, -310], win: 39, ground: 39, wall: 40, tint: 0xc9cdcb },
    { at: [-1074, -272], win: 40, ground: 40, wall: 40, tint: 0xc9cdcb },
    // CEIP General Castaños.
    { at: [-980, -348], win: 24, ground: 24, wall: 19, tint: 0xefe3c4, name: 'castanos' },
    { at: [-950, -344], win: 24, ground: 24, wall: 19, tint: 0xefe3c4 },
    { at: [-950, -324], win: 24, ground: 24, wall: 19, tint: 0xefe3c4 },
    // Centro de Salud Algeciras-Centro.
    { at: [-923, -376], win: 21, ground: 38, wall: 19, tint: 0xe7e9e4, name: 'salud' },
    { at: [-922, -390], win: 21, ground: 21, wall: 19, tint: 0xe7e9e4 },
    { at: [-919, -386], win: 21, ground: 21, wall: 19, tint: 0xe7e9e4 }
  ];

  const infos = [...owned.values()];
  for (const f of infos) {
    f.special = SPECIAL.find(s => abs(s.at[0] - f.cx) < 1.6 && abs(s.at[1] - f.cz) < 1.6) || null;
    f.floors = max(1, Math.round((f.h - .6) / 3.05));
    f.edges = edgesOf(f.p);
    f.parent = f
  }
  // Touching volumes of similar height are one building and share materials.
  function root(f) {
    while (f.parent !== f) f = f.parent = f.parent.parent;
    return f
  }
  for (const f of infos)
    for (const e of f.edges) {
      if (e.d < 2) continue;
      const q = e.pt(e.d / 2, 0, .7), other = footAt(q[0], q[2], f);
      if (other && owned.has(other.p) && abs(other.h - f.h) < 3.2) root(f).parent = root(other)
    }
  const groups = new Map();
  for (const f of infos) {
    const r = root(f);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(f)
  }
  for (const [r, members] of groups) {
    const rnd = generator(floor(r.cx * 31 + r.cz * 7));
    const s = { seed: rnd(), commercial: false };
    const tall = max(...members.map(f => f.floors));
    const x = r.cx, z = r.cz;
    const k = rnd();
    if (x > -1082 && x < -984 && z > -794 && z < -638 && tall >= 4 && tall <= 6) {
      // "Pisos Azules", the blocks the avenue's bus stops are named after.
      Object.assign(s, { pattern: 1, tint: 0xa8c1d9, trim: 0x4f77a3, balcony: 0x5b82ae, rails: false })
    } else if (x > -1082 && x < -984 && z > -810 && z < -638 && tall > 6 && tall < 11) {
      // The towers of Pedro Ponce: cream or white between blue bands.
      Object.assign(s, { pattern: 1, tint: k < .6 ? 0xf6e2b0 : 0xf4f3ee, trim: 0x7fa6dc, balcony: 0x86abdf, rails: false })
    } else if (x < -1120 && z > -665) {
      Object.assign(s, tall > 8 ? { pattern: 1, tint: 0xf1ede2, trim: 0xb9755b, balcony: 0xe9e2d2, rails: false } :
        { pattern: 0, tint: 0xb4634a, trim: 0xe9e0cf, balcony: 0xece5d6, rails: true })
    } else if (k < .42) {
      const t = BRICK[floor(rnd() * BRICK.length)];
      Object.assign(s, { pattern: 0, tint: t, trim: 0xe5dccb, balcony: rnd() < .5 ? 0xe8e1d3 : t, rails: rnd() < .55 })
    } else if (k < .84) {
      const t = RENDER[floor(rnd() * RENDER.length)];
      Object.assign(s, { pattern: 1, tint: t, trim: [0x9d6a4e, 0xf4f0e6, 0x8b8d8c, 0xb58a58][floor(rnd() * 4)], balcony: rnd() < .6 ? t : 0xb7785c, rails: rnd() < .5 })
    } else {
      Object.assign(s, { pattern: 2, tint: TILE[floor(rnd() * TILE.length)], trim: 0x6f706e, balcony: 0xe2ddd2, rails: rnd() < .4 })
    }
    // Fronts noted from the street, or like those nearby where none was.
    const row = members.map(f => rowOf(f.p)).find(Boolean), like = row || s.tint !== 0xa8c1d9 && s.tint !== 0xf6e2b0 && s.tint !== 0xf4f3ee && nearby(members[0].p, tall > 3);
    if (like) {
      const brick = like.kind === 'ladrillo';
      Object.assign(s, { pattern: brick ? 0 : 1, tint: brick ? 0xb4634a : like.wall, trim: like.trim, balcony: brick ? 0xe8e1d3 : like.wall })
    }
    // Column rhythm: B is a balcony bay, 0/1 window bays.
    s.rhythm = [['B', 0], [0, 'B', 'B', 0], [1, 1, 0], ['B', 1, 0], [0, 0, 1], ['B', 'B'], [1, 'B', 1]][floor(rnd() * 7)];
    if (tall <= 2 || row?.more.includes('x')) s.rhythm = [0, 1, 0];
    for (const f of members) f.look = s
  }

  for (const f of infos) {
    let lo = Infinity, hi = -Infinity, streetHi = -Infinity;
    for (const e of f.edges) {
      for (const t of [0, .5, 1]) {
        const q = e.pt(e.d * t, 0, .3), g = G(q[0], q[2]);
        lo = min(lo, g);
        hi = max(hi, g)
      }
      const out = e.pt(e.d / 2, 0, 1.4), hidden = footAt(out[0], out[2], f);
      e.neighbour = null;
      if (hidden) {
        const a = e.pt(e.d * .15, 0, .6), b = e.pt(e.d * .85, 0, .6);
        const A = footAt(a[0], a[2], f), B = footAt(b[0], b[2], f);
        if (A && B) e.neighbour = A.h < B.h ? A : B
      }
      const probe = e.pt(e.d / 2, 0, 5), n = nearest(probe[0], probe[2]);
      e.street = !hidden && e.d > 2.4 && n && n.dist - roadWidth(n.s) / 2 < (n.s.name === AVENUE || n.s.name === BLAS ? 19 : 9.5);
      e.road = e.street ? n.s.name : '';
      if (e.street && e.d > 4 && (e.road === AVENUE || e.road === BLAS || e.road === 'Sindicalista Luis Cobos')) f.look.commercial = true;
      if (e.street) streetHi = max(streetHi, G(e.x, e.z), G(e.X, e.Z))
    }
    f.lo = lo;
    f.hi = hi;
    f.base = streetHi > -Infinity ? streetHi : (lo + hi) / 2;
    if (f.floors > 1) {
      f.slab = f.base + 3.55;
      f.top = f.slab + (f.floors - 1) * 3.02
    } else {
      f.top = f.base + max(3.5, f.h);
      f.slab = f.top
    }
    f.shops = new Map()
  }

  // Positions from OpenStreetMap, invented names; assigned to the nearest street bay.
  const SHOPS = [
    ['Bar La Sardina', -1026, -594, 2], ['Bar Marejada', -981, -502, 2], ['Kiosco Veleta', -993, -640, 0],
    ['Frutería Mandarina', -940, -441, 0], ['Frutas y Verduras La Acequia', -974, -703, 0],
    ['Alimentación La Garrafa', -985, -741, 0], ['Café Escollera', -1077, -313, 2], ['Gerencia de Urbanismo', -1026, -333, 1],
    ['Súper Rompeolas', -1041, -327, 0], ['Peluquería Rizo y Ola', -1053, -463, 1], ['Pluma y Escama', -1049, -464, 0],
    ['Marcos y Molduras', -940, -492, 0], ['El Pincho Largo', -925, -455, 2], ['Banco Peñón Azul', -881, -452, 1],
    ['Fisioterapia', -1022, -509, 1], ['Verdesur', -1027, -471, 1], ['Alarmas Vigía', -955, -536, 0],
    ['Barbería Navaja Fina', -934, -500, 1], ['Papelería Plumín', -900, -448, 0],
    ['Clínica Dental\nMuela Sana', -911, -526, 1], ['Seguros Faro Viejo', -875, -435, 1], ['En un Suspiro', -871, -412, 0],
    ['Viajes Dos Orillas', -863, -419, 1], ['FARMACIA', -1069, -568, 3], ['FARMACIA', -883, -384, 3], ['FARMACIA', -891, -565, 3],
    ['Montepío La Bocana', -889, -560, 1], ['CUPONES', -932, -600, 0], ['Panadería Miga y Sal', -941, -615, 0],
    ['Peluquería Tijeras', -945, -626, 1], ['Peña El Volapié', -930, -581, 2], ['Restaurante La Pérgola', -901, -592, 2],
    ['Seguros Áncora', -899, -513, 1], ['Estanco', -908, -511, 0], ['Abogados Timonel', -912, -509, 1],
    ['Carnicería La Dehesa', -966, -496, 0], ['Pescadería La Almadraba', -956, -474, 0], ['Belleza Nácar', -953, -466, 1],
    ['Bazar Mil Cosas', -946, -462, 0], ['Pizzería La Leña', -963, -504, 2], ['Academia Tamesis', -972, -527, 1],
    ['Taller de Pantallas', -935, -482, 1], ['Deportes Zancada', -930, -502, 0], ['Bar Musgo', -986, -522, 2], ['Asesoría Cuadrante', -1007, -483, 1],
    ['Congelados', -938, -436, 0], ['Bar Marfil', -917, -439, 2], ['La Palmatoria', -958, -438, 2], ['Los Compadres', -918, -441, 2],
    ['Hamburguesas Brasa Viva', -1056, -321, 2], ['Carnicería El Encinar', -1100, -544, 0],
    ['Clínica del Pie\nPaso Firme', -1110, -537, 1]
  ];
  const SIGN_COLOURS = [['#7d2a24', '#fbf3e4'], ['#1f4e78', '#f4f6f7'], ['#2e5b43', '#f2eedd'], ['#f1ece0', '#3a2f28'],
    ['#33363a', '#f0e7d2'], ['#b8531f', '#fff8ea'], ['#ece9e2', '#8a1f2b']];
  SHOPS.forEach(([name, x, z, kind], i) => {
    let best = 26, pick = null;
    for (const f of infos) {
      if ((f.special && f.special.name !== 'mall') || f.box[0] > x + 30 || f.box[2] < x - 30 || f.box[1] > z + 30 || f.box[3] < z - 30) continue;
      for (const e of f.edges) {
        if (!e.street || e.d < 2.6) continue;
        const cols = max(1, Math.round(e.d / 3.1));
        for (let k = 0; k < cols; k++) {
          if (f.shops.has(e.x + ':' + e.z + ':' + k)) continue;
          const q = e.pt(e.d * (k + .5) / cols, 0), d = hypot(q[0] - x, q[2] - z);
          if (d < best) {
            best = d;
            pick = { f, id: e.x + ':' + e.z + ':' + k }
          }
        }
      }
    }
    if (!pick) return;
    const [bg, fg] = kind === 3 ? ['#f4f6f2', '#138a3d'] : name === 'CUPONES' ? ['#2f7d32', '#ffffff'] :
      name === 'Banco Peñón Azul' ? ['#ffffff', '#1b4f9c'] : SIGN_COLOURS[i * 5 % SIGN_COLOURS.length];
    pick.f.shops.set(pick.id, { kind, slot: sign(name, bg, fg) });
    pick.f.look.commercial = true
  });

  const SIGNS = {
    poli: sign('Universidad de Cádiz\nEscuela Politécnica Superior', '#f6f4ef', '#123f6d'),
    fomento: sign('Delegación de Fomento\ny Empleo', '#f5f3ec', '#1d5b3c'),
    musica: sign('Escuela de Música\nSánchez-Verdú', '#f5f1e6', '#5b3423'),
    library: sign('Biblioteca Pública Municipal\nCristóbal Delgado', '#efe8da', '#4a3428'),
    kursaal: sign('I.E.S. Kursaal', '#f5f1e4', '#1f5c3a'),
    mall: sign('CENTRO COMERCIAL\nPLAZA DE ANDALUCÍA', '#f7f7f4', '#1e5a3c'),
    castanos: sign('C.E.I.P. General Castaños', '#f5f1e4', '#1f5c3a'),
    salud: sign('Centro de Salud\nAlgeciras-Centro', '#f7f8f5', '#0f7a43'),
    repsol: sign('GASÓLEOS SIROCO', '#f7f6f2', '#1c2b50'),
    parking: sign('P  Menéndez Tolosa', '#1c4f9c', '#ffffff')
  };
  const PLATES = [
    ['Avda. de las\nFuerzas Armadas', [[-968, -728], [-944, -655], [-925, -602], [-903, -548], [-884, -478], [-851, -398]]],
    ['Avda. de\nBlas Infante', [[-872, -340], [-925, -318], [-990, -290]]],
    ['Avda. de\nRamón Puyol', [[-1221, -640], [-1138, -504]]],
    ['C/ Salvador Allende', [[-977, -567], [-1108, -514]]],
    ['C/ Juan XXIII', [[-952, -399]]],
    ['C/ de la Inmaculada\nConcepción', [[-992, -510]]]
  ].map(([text, at]) => [sign(text, '#1d4f8c', '#ffffff'), at]);
  for (const [slot, list] of PLATES)
    for (const [x, z] of list) {
      let best = 26, pick = null;
      for (const f of infos)
        for (const e of f.edges) {
          if (!e.street || e.d < 3) continue;
          for (const t of [.9, e.d - .9]) {
            const q = e.pt(t, 0), d = hypot(q[0] - x, q[2] - z);
            if (d < best) {
              best = d;
              pick = { f, e, t }
            }
          }
        }
      if (pick) (pick.f.plates ||= []).push({ e: pick.e, t: pick.t, slot })
    }

  // Kursaal patio, read from the orthophoto.
  const PATIO = [-1047.2, -415.4, -1021, -421.2, -1015.8, -397.8, -1043, -391.8];

  // ------------------------------------------------------------- drawing --
  const AWNINGS = [0x2f5e41, 0x2f5e41, 0x8c2f27, 0x2b4f7d, 0xb8862f, 0xd8d0bd];

  function awning(e, t0, t1, y, out, drop, colour) {
    const n = max(2, Math.round((t1 - t0) / .55));
    for (let i = 0; i < n; i++) {
      const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n, c = i % 2 ? 0xe9e1cf : colour;
      quad(e.pt(a, y, .04), e.pt(b, y, .04), e.pt(b, y - drop, out), e.pt(a, y - drop, out), c);
      quad(e.pt(a, y - drop, out), e.pt(b, y - drop, out), e.pt(b, y - drop - .2, out), e.pt(a, y - drop - .2, out), c, .86)
    }
  }

  function slabBox(e, t0, t1, y0, y1, r0, r1, colour) {
    const a = e.pt((t0 + t1) / 2, 0, (r0 + r1) / 2);
    box(a[0], y0, a[2], t1 - t0, y1 - y0, r1 - r0, colour, atan2(e.v, e.u))
  }

  function balcony(f, e, t0, t1, y, detail, rnd) {
    const s = f.look, depth = .92;
    quad(e.pt(t0, y, 0), e.pt(t1, y, 0), e.pt(t1, y, depth), e.pt(t0, y, depth), 0x9d968a, .8);
    quad(e.pt(t0, y + .16, 0), e.pt(t1, y + .16, 0), e.pt(t1, y + .16, depth), e.pt(t0, y + .16, depth), 0xcfc7b8);
    const rail = s.rails && detail && !low;
    const top = rail ? y + .16 : y + 1.03;
    quad(e.pt(t0, y, depth), e.pt(t1, y, depth), e.pt(t1, top, depth), e.pt(t0, top, depth), rail ? s.trim : s.balcony, e.light);
    if (rail) {
      front(e.pt(t0, y + .16, depth), e.pt(t1, y + .16, depth), e.pt(t1, y + 1.08, depth), e.pt(t0, y + 1.08, depth), 64, 1, 1, e.light);
      for (const t of [t0, t1])
        front(e.pt(t, y + .16), e.pt(t, y + .16, depth), e.pt(t, y + 1.08, depth), e.pt(t, y + 1.08), 64, 1, 1, e.light)
    } else {
      for (const t of [t0, t1]) quad(e.pt(t, y), e.pt(t, y, depth), e.pt(t, top, depth), e.pt(t, top), s.balcony, e.light * .86);
      if (detail) quad(e.pt(t0, top, depth - .16), e.pt(t1, top, depth - .16), e.pt(t1, top, depth), e.pt(t0, top, depth), 0xe6dfd1)
    }
    if (!detail) return;
    const r = rnd();
    if (r < .16) awning(e, t0 + .05, t1 - .05, y + 2.72, 1.32, .72, AWNINGS[floor(rnd() * AWNINGS.length)]);
    else if (r < .34 && !low) {
      const t = t0 + .5 + rnd() * max(.1, t1 - t0 - 1);
      slabBox(e, t - .28, t + .28, y + .16, y + .52, .48, .8, 0xa65a3a);
      const p = e.pt(t, 0, .64);
      shrub(p[0], y + .5, p[2], .42, .55, false)
    }
  }

  function airUnit(e, t, y) {
    slabBox(e, t - .4, t + .4, y, y + .56, .02, .32, 0xdcddd8);
    quad(e.pt(t - .3, y + .08, .33), e.pt(t + .14, y + .08, .33), e.pt(t + .14, y + .48, .33), e.pt(t - .3, y + .48, .33), 0x6b7072)
  }

  function parapet(f, e, y0, wallCell, tint) {
    wallPanel(e, 0, e.d, y0, f.top + .92, wallCell, max(1, Math.round(e.d / 3.1)), (f.top + .92 - y0) / 3, tint);
    quad(e.pt(0, f.top, -.2), e.pt(e.d, f.top, -.2), e.pt(e.d, f.top + .92, -.2), e.pt(0, f.top + .92, -.2), 0xb9b2a5, .82);
    quad(e.pt(0, f.top + .92, -.24), e.pt(e.d, f.top + .92, -.24), e.pt(e.d, f.top + .92, .06), e.pt(0, f.top + .92, .06), 0xe4ddcf)
  }

  function facade(f, e, detail, rnd) {
    const s = f.look, sp = f.special && f.special.win !== undefined ? f.special : null;
    const blank = sp ? sp.wall : 18 + s.pattern, tint = sp ? sp.tint : s.tint;
    let from = -Infinity;
    if (e.neighbour) {
      const nt = owned.get(e.neighbour.p)?.top ?? G(e.neighbour.p[0], e.neighbour.p[1]) + e.neighbour.h;
      if (nt >= f.top - .35) return;
      from = nt - .2
    }
    const cols = max(1, Math.round(e.d / 3.1)), w = e.d / cols;
    if (from > -Infinity || e.d < 1.7) {
      // Party wall above a lower neighbour, or a sliver.
      parapet(f, e, max(from, f.lo - .6), blank, tint);
      return
    }
    parapet(f, e, f.top, blank, tint);
    const rows = f.floors - 1, step = rows ? (f.top - f.slab) / rows : 0;
    if (rows) {
      const rear = [12 + s.pattern, 15 + s.pattern, 12 + s.pattern, s.pattern];
      for (let k = 0; k < cols; k++) {
        const t0 = k * w, t1 = t0 + w;
        if (sp) {
          wallPanel(e, t0, t1, f.slab, f.top, sp.win, 1, rows, tint);
          continue
        }
        const kind = e.street ? s.rhythm[k % s.rhythm.length] : null;
        if (kind === 'B') {
          for (let r = 0; r < rows; r++) {
            const y = f.slab + r * step, closed = rnd() < .24;
            wallPanel(e, t0, t1, y, y + step, (closed ? 9 : 6) + s.pattern, 1, 1, tint);
            if (!closed) balcony(f, e, t0 + .04, t1 - .04, y + .02, detail, rnd)
          }
        } else {
          const cell = kind === null ? rear[(k + floor(s.seed * 4)) % 4] : kind * 3 + s.pattern;
          wallPanel(e, t0, t1, f.slab, f.top, cell, 1, rows, tint);
          if (detail && !low)
            for (let r = 0; r < rows; r++)
              if (rnd() < .17) airUnit(e, t0 + w * (.3 + .4 * rnd()), f.slab + r * step + .08)
        }
      }
    }
    // Ground floor, stepped bay by bay along the slope.
    const ceiling = rows ? f.slab : f.top;
    if (!e.street) {
      const low0 = min(G(e.x, e.z), G(e.X, e.Z), f.lo) - .6;
      if (sp) wallPanel(e, 0, e.d, low0, ceiling, sp.ground === 47 ? sp.wall : sp.win, cols, 1, tint);
      else wallPanel(e, 0, e.d, low0, ceiling, rows ? 12 + s.pattern : s.pattern, cols, max(1, Math.round((ceiling - low0) / 3.2)), tint);
      return
    }
    for (let k = 0; k < cols; k++) {
      const t0 = k * w, t1 = t0 + w, a = e.pt(t0, 0, .2), b = e.pt(t1, 0, .2);
      const ga = G(a[0], a[2]), gb = G(b[0], b[2]);
      const sill = min(ceiling - 2.35, (ga + gb) / 2 + .1), lintel = min(ceiling, sill + 3.2);
      const id = e.x + ':' + e.z + ':' + k, shop = f.shops.get(id);
      let cell;
      if (sp) cell = sp.ground;
      else if (shop) cell = shop.kind === 2 ? 32 : shop.kind === 3 || shop.kind === 1 ? 31 : 30;
      else {
        const r = rnd();
        if ((k + floor(s.seed * 5)) % 6 === 2) cell = 33 + (s.pattern === 0 ? 1 : 0);
        else if (s.commercial) cell = r < .42 ? 28 : r < .52 ? 29 : r < .72 ? 30 + floor(rnd() * 3) : r < .84 ? 35 + floor(rnd() * 2) : 37;
        else cell = r < .46 ? 37 : r < .74 ? 35 + floor(rnd() * 2) : 28
      }
      quad(e.pt(t0, min(ga, sill) - .7, .02), e.pt(t1, min(gb, sill) - .7, .02), e.pt(t1, sill, .02), e.pt(t0, sill, .02),
        sp?.brickBase ? 0x9a5a45 : 0x8a847a, e.light);
      wallPanel(e, t0, t1, sill, lintel, cell, 1, 1, tint);
      if (lintel < ceiling - .02) wallPanel(e, t0, t1, lintel, ceiling, blank, 1, (ceiling - lintel) / 3, tint);
      if (!detail) continue;
      if (shop) {
        const width = min(w - .24, 2.9);
        signPanel(e, t0 + w / 2, lintel - width / 4 - .02, width, shop.slot);
        if (shop.kind === 3) {
          // Pharmacy cross on a bracket.
          const y = lintel + .35, t = t0 + .25;
          slabBox(e, t - .08, t + .08, y, y + .9, .25, .95, 0x17a047);
          slabBox(e, t - .08, t + .08, y + .3, y + .6, -.05, 1.25, 0x17a047);
          slabBox(e, t - .03, t + .03, y + .42, y + .48, 0, .25, 0x555b5d)
        } else if (shop.kind !== 1 && rnd() < .55)
          awning(e, t0 + .08, t1 - .08, lintel - width / 4 - .06, 1.25, .55, AWNINGS[floor(rnd() * AWNINGS.length)])
      } else if (s.commercial && !sp && cell >= 30 && cell <= 32 && rnd() < .5)
        awning(e, t0 + .08, t1 - .08, lintel - .55, 1.2, .55, AWNINGS[floor(rnd() * AWNINGS.length)])
    }
    if (detail && rows && !sp) slabBox(e, 0, e.d, f.slab - .13, f.slab + .03, 0, .12, s.trim)
  }

  function roofscape(f, rnd) {
    let area = 0;
    const p = f.p;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      area += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    area = abs(area) / 2;
    if (area < 90 || f.floors < 2 || !insideRing(f.cx, f.cz, p)) return;
    const e = f.edges.reduce((a, b) => b.d > a.d ? b : a), a = atan2(e.v, e.u);
    if (f.special?.name === 'kursaal') return;
    // Stairwell, aerials and, on taller blocks, lift machinery.
    box(f.cx, f.top, f.cz, 3.3, 2.55, 3.9, f.special ? 0xd6d2c6 : 0xe6dfd0, a);
    box(f.cx, f.top + 2.55, f.cz, 3.6, .14, 4.2, 0xa9a294, a);
    if (low) return;
    const n = 1 + floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const x = f.cx + (rnd() - .5) * 3, z = f.cz + (rnd() - .5) * 3, h = 2.2 + rnd() * 2.2, y = f.top + 2.69;
      box(x, y, z, .05, h, .05, 0x8f9496);
      for (let j = 0; j < 4; j++) box(x, y + h * (.55 + j * .12), z, 1 - j * .16, .035, .035, 0x8f9496, a + i)
    }
    if (f.floors >= 6) {
      box(f.cx + cos(a) * 4, f.top, f.cz + sin(a) * 4, 2, 1.5, 1.6, 0xc9c4b8, a)
    }
    for (let i = 0; i < min(5, area / 110); i++) {
      const x = f.cx + (rnd() - .5) * 12, z = f.cz + (rnd() - .5) * 12;
      if (!insideRing(x, z, p) || hypot(x - f.cx, z - f.cz) < 3) continue;
      if (rnd() < .5) box(x, f.top, z, .9, .7, .5, 0xdcddd8, a);
      else {
        cylinder(x, z, f.top + .35, .5, 1.15, 0xb9bcba, 8);
        box(x, f.top, z, .9, .35, .9, 0x8f9496, a)
      }
    }
  }

  function repsol(f, detail) {
    const g = f.hi, y = g + 4.9;
    const ring = f.p, k = col(0xf4f3ee);
    roofFace(ring, [], y + .75, 41, 0xffffff);
    const pts = [];
    for (let i = 0; i < ring.length; i += 2) pts.push(new T.Vector2(ring[i], ring[i + 1]));
    for (const face of T.ShapeUtils.triangulateShape(pts, [])) tri(...face.map(i => [pts[i].x, y, pts[i].y]), 0xe9e8e2);
    for (const e of f.edges) {
      quad(e.pt(0, y), e.pt(e.d, y), e.pt(e.d, y + .34), e.pt(0, y + .34), 0xf08a1d, e.light);
      quad(e.pt(0, y + .34), e.pt(e.d, y + .34), e.pt(e.d, y + .75), e.pt(0, y + .75), k.getHex(), e.light);
      if (e.d > 12) signPanel(e, e.d * .5, y - .1, 3.6, SIGNS.repsol, .06)
    }
    // Columns, pump islands and the kiosk.
    for (const [x, z] of [[-1086, -389], [-1089, -374], [-1080.5, -379.5]]) {
      const b = G(x, z);
      box(x, b - .3, z, .55, y - b + .3, .55, 0xe9e8e2);
      box(x, b, z, 1.2, .16, 3.4, 0xb9b4aa, .55);
      if (detail) box(x + .5, b + .16, z + .75, .8, 1.55, .48, 0xf08a1d, .55)
    }
    const b = G(-1077.5, -377.5);
    box(-1077.5, b - .4, -377.5, 4.4, 3.5, 3.2, 0xeeece6, .72)
  }

  function courtyard(f, detail, rnd) {
    const inner = edgesOf(PATIO, true);
    for (const e of inner) {
      const cols = max(1, Math.round(e.d / 3.1));
      const base = min(G(e.x, e.z), G(e.X, e.Z)) - .5;
      wallPanel(e, 0, e.d, base, f.top, 24, cols, f.floors, 0xf1ead8);
      parapet(f, e, f.top, 19, 0xf1ead8)
    }
  }

  function landmarkExtras(f, detail) {
    const name = f.special.name, slot = SIGNS[name];
    if (!detail || slot === undefined || name === 'repsol') return;
    const targets = { poli: [-1205, -640], mall: [-1112, -300], library: [-1080, -530], kursaal: [-1010, -370],
      castanos: [-975, -290], salud: [-890, -370], fomento: [-1110, -760], musica: [-1105, -740] }[name];
    let best = null, score = Infinity;
    for (const e of f.edges) {
      if (e.neighbour || e.d < 6) continue;
      const q = e.pt(e.d / 2, 0), d = hypot(q[0] - targets[0], q[2] - targets[1]);
      if ((targets[0] - q[0]) * e.nx + (targets[1] - q[2]) * e.nz <= 0) continue;
      if (d < score) {
        score = d;
        best = e
      }
    }
    if (!best) return;
    const w = min(best.d - 1, name === 'mall' ? 15 : 8.5);
    const y = f.floors > 1 ? (name === 'mall' ? f.top - w / 4 - .2 : f.slab - .2) : f.top - w / 4 - .15;
    signPanel(best, best.d / 2, y, w, slot, .14)
  }

  function drawBuilding(f, detail) {
    seedNow = f.look.seed;
    const rnd = generator(floor(f.cx * 13 + f.cz * 77));
    const sp = f.special;
    if (sp?.name === 'repsol') return repsol(f, detail);
    if (sp?.name === 'atrium') {
      // Glazed shops under the tall translucent roof of the shopping centre.
      f.top = f.base + 10.6
    }
    for (const e of f.edges) {
      if (sp?.name === 'atrium' && !e.neighbour) {
        const cols = max(1, Math.round(e.d / 4.2)), lowest = min(G(e.x, e.z), G(e.X, e.Z)) - .6;
        wallPanel(e, 0, e.d, lowest, f.base + 4.4, 39, cols, 1, 0xffffff, -2.2);
        quad(e.pt(0, f.base + 4.4, -2.2), e.pt(e.d, f.base + 4.4, -2.2), e.pt(e.d, f.base + 4.4, 0), e.pt(0, f.base + 4.4, 0), 0xc9ccca);
        wallPanel(e, 0, e.d, f.top - 1, f.top + .5, 40, cols, .5, 0xd5d8d6);
        for (let t = .6; t < e.d; t += 7.5) {
          const q = e.pt(t, 0, -.35), g = G(q[0], q[2]);
          box(q[0], g - .3, q[2], .42, f.top - g - .6, .42, 0x8f979a, atan2(e.v, e.u))
        }
      } else facade(f, e, detail, rnd)
    }
    const kind = ROOFS[roofKinds.get(Math.round(f.p[0] * 10) + ',' + Math.round(f.p[1] * 10)) || 't'];
    if (sp?.roof) roofFace(f.p, [], f.top + (sp.name === 'atrium' ? .5 : 0), sp.roof, 0xffffff);
    else roofFace(f.p, sp?.name === 'kursaal' ? [PATIO] : [], f.top, kind[0], kind[1][floor(f.look.seed * 3)]);
    if (sp?.name === 'kursaal') courtyard(f, detail, rnd);
    if (sp?.name) landmarkExtras(f, detail);
    if (detail && f.plates)
      for (const p of f.plates) {
        const q = p.e.pt(p.t, 0, .2);
        signPanel(p.e, p.t, G(q[0], q[2]) + 3.3, 1.35, p.slot, .09)
      }
    if (detail && !['mall', 'atrium'].includes(sp?.name)) roofscape(f, rnd)
  }

  for (const f of infos) site(f.p[0], f.p[1], detail => drawBuilding(f, detail));
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (owned.has(p)) return;
    return cadastral(h, p, detail, style)
  };

  // ------------------------------------------- trees, lamps and fittings --
  // Generic scatter from world.js and streetlife.js is replaced by the
  // surveyed rows below; other callers outside the sector are untouched.
  let planting = false;
  const baseGrove = hub.grove, basePalm = hub.palm;
  hub.grove = (x, z, small, y, detail) => {
    if (!planting && inZone(x, z)) return;
    return baseGrove(x, z, small, y, detail)
  };
  hub.palm = (x, z, h) => {
    if (!planting && inZone(x, z)) return;
    return basePalm(x, z, h)
  };

  const trees = [];

  function tree(x, z, kind, spread = 1.35) {
    if (!inZone(x, z) || roadGap(x, z) < .65 || footDistance(x, z) < spread || nearCrossing(x, z, 3.6)) return;
    if (trees.some(t => hypot(t[0] - x, t[1] - z) < 3.3)) return;
    trees.push([x, z]);
    add(x, z, detail => {
      planting = true;
      if (kind === 'palm') basePalm(x, z, 6.8 + 2.4 * abs(sin(x * 3.1 + z)));
      else baseGrove(x, z, kind === 'orange', 0, detail);
      planting = false
    });
    solidCircle(x, z, kind === 'palm' ? .3 : kind === 'orange' ? .2 : .28)
  }

  function row(a, b, step, kind, spread) {
    const d = hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = step / 2; t < d; t += step) tree(a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d, kind, spread)
  }

  function scatter(ring, count, kind, seedValue) {
    const rnd = generator(seedValue), flat = ring.flat();
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    for (let i = 0, n = 0; i < count * 12 && n < count; i++) {
      const x = min(...xs) + rnd() * (max(...xs) - min(...xs)), z = min(...zs) + rnd() * (max(...zs) - min(...zs));
      if (!insideRing(x, z, flat)) continue;
      const before = trees.length;
      tree(x, z, typeof kind === 'function' ? kind(rnd) : kind, 2);
      n += trees.length - before
    }
  }

  function lamp(x, z, h, arm, a, twin = false) {
    if (!inZone(x, z) || roadGap(x, z) < .35 || footDistance(x, z) < .5) return;
    add(x, z, detail => localFrame(x, z, a, () => {
      cylinder(0, 0, -.1, .085, h + .1, 0x8b9193, 6);
      if (detail) cylinder(0, 0, 0, .15, .55, 0x6f7577, 6);
      for (const s of twin ? [-1, 1] : [1]) {
        box(s * arm / 2, h - .06, 0, arm, .09, .09, 0x8b9193);
        box(s * arm, h - .12, 0, .66, .15, .28, 0x5f6668);
        box(s * arm, h - .14, 0, .5, .03, .2, 0xe9e6d6)
      }
    }));
    solidCircle(x, z, .17)
  }

  function bench(x, z, a) {
    if (roadGap(x, z) < 1 || footDistance(x, z) < .7) return;
    add(x, z, detail => {
      if (detail) seat(x, z, a)
    });
    solidBox(x, z, 1.8, .6, a)
  }

  function bins(x, z, a) {
    if (roadGap(x, z) < .55 || footDistance(x, z) < .9) return;
    add(x, z, detail => {
      if (!detail) return;
      localFrame(x, z, a, () => {
        for (const [i, body, lid] of [[-1, 0x7d8481, 0x4c5351], [0, 0x2f6b3c, 0xe2c21f], [1, 0x2f6b3c, 0x2257a8]]) {
          box(i * 1.38, .12, 0, 1.25, 1.12, .98, body);
          box(i * 1.38, 1.24, 0, 1.3, .2, 1.03, lid);
          for (const s of [-.45, .45]) box(i * 1.38 + s, 0, .35, .12, .13, .12, 0x222526)
        }
      })
    });
    solidBox(x, z, 4.1, 1.05, a)
  }

  function shelter(x, z) {
    const n = nearest(x, z);
    if (!n || n.dist > 24) return;
    const s = n.s, u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
    const side = (x - n.x) * -v + (z - n.z) * u > 0 ? 1 : -1;
    let px = null, pz = null;
    for (let off = roadWidth(s) / 2 + 2; off < roadWidth(s) / 2 + 9 && px === null; off += .5)
      for (const shift of [2.6, -2.6, 6, -6]) {
        const X = n.x - side * v * off + u * shift, Z = n.z + side * u * off + v * shift;
        if ([-1.8, 0, 1.8].every(t => roadGap(X + u * t, Z + v * t) > 1.1 && footDistance(X + u * t, Z + v * t) > 1)) {
          px = X;
          pz = Z;
          break
        }
      }
    if (px === null) return;
    // Local +Z faces the carriageway.
    const a = atan2(v, u) + (side > 0 ? PI : 0);
    add(px, pz, detail => localFrame(px, pz, a, () => {
      for (const sx of [-1.95, 1.95]) {
        box(sx, -.2, -.6, .1, 2.75, .1, 0x3f5146);
        box(sx, 2.36, 0, .09, .12, 1.45, 0x3f5146)
      }
      box(0, 2.48, 0, 4.25, .13, 1.6, 0x4f6255);
      box(0, .35, -.6, 3.8, 1.9, .045, 0x9fb7bd);
      box(0, .42, -.3, 2.6, .07, .38, 0x8a6f4f);
      if (detail) {
        box(-1.95, .35, -.05, .05, 1.9, 1.05, 0xd9d4c4);
        box(-1.91, .55, -.05, .03, 1.5, .85, 0x2d6e8e)
      }
    }));
    solidBox(px - sin(a) * -.55, pz + cos(a) * -.55, 4.1, .35, a)
  }

  // Fuerzas Armadas: orange trees behind the angle bays and tall lamp posts.
  for (let z = AV_N + 4; z < AV_S; z += 8.6) {
    const e = avenue(z, 11.55);
    if (e) tree(e.x, e.z, 'orange', 1.15);
  }
  for (let z = AV_N + 9; z < AV_S; z += 13.5) {
    const w = avenue(z, -11.55);
    if (w) tree(w.x, w.z, sin(z) > .2 ? 'orange' : 'shade', 1.35)
  }
  for (let z = AV_N + 14, i = 0; z < AV_S; z += 25, i++) {
    const side = i % 2 ? -1 : 1;
    let p = avenue(z, side * 11.1);
    if (!p) continue;
    if (footDistance(p.x, p.z) < .6 || roadGap(p.x, p.z) < .4) p = avenue(z, side * 7);
    if (p) lamp(p.x, p.z, 9, 1.7, atan2(-p.u, p.v) + (side > 0 ? PI : 0))
  }
  for (const [z, off] of [[-690, -11.6], [-618, 11.7], [-520, -11.6], [-455, 11.7], [-400, -11.6]]) {
    const p = avenue(z, off);
    if (p) bins(p.x, p.z, atan2(p.v, p.u))
  }

  // Blas Infante: planted median between the two carriageways. The car park
  // tunnel underneath it (OSM way 674126761) is neither painted nor an obstacle.
  const tunnels = new Set(routes.filter(r => !r.name && r.parts.some(s =>
    hypot(s.x + 1007, s.z + 279) < 2.5 || hypot(s.X + 1007, s.Z + 279) < 2.5)));
  const MEDIAN = [];
  if (blasWays.length === 2)
    for (let x = -1072; x < -838; x += 2) {
      const a = wayZ(blasWays[0], x), b = wayZ(blasWays[1], x);
      if (a === null || b === null) continue;
      const z = (a + b) / 2, slopeZ = ((wayZ(blasWays[0], x + 2) ?? a) - a) / 2;
      const cosine = 1 / hypot(1, slopeZ), half = (abs(a - b) * cosine - 6.8) / 2;
      let open = half > .55 && !nearCrossing(x, z, 3.6);
      if (open)
        for (const s of pavement.get(key(x,z))?.streets || []) {
          if (s.name === BLAS || tunnels.has(s.route) || min(s.x, s.X) > x + 8 || max(s.x, s.X) < x - 8 || min(s.z, s.Z) > z + 8 || max(s.z, s.Z) < z - 8) continue;
          const dx = s.X - s.x, dz = s.Z - s.z, t = max(0, min(1, ((x - s.x) * dx + (z - s.z) * dz) / (s.d * s.d)));
          if (hypot(x - s.x - dx * t, z - s.z - dz * t) < roadWidth(s) / 2 + 1.6) open = false
        }
      if (open) MEDIAN.push({ x, z, half: min(half, 2.6), slope: slopeZ })
    }
  MEDIAN.forEach((m, i) => {
    if (i % 4 === 2 && m.half > 1.05) tree(m.x, m.z, i % 12 === 2 ? 'palm' : 'orange', 1);
    if (i % 14 === 7) lamp(m.x, m.z, 9.5, 1.5, atan2(m.slope, 1) + PI / 2, true);
    const next = MEDIAN[i + 1];
    if (!next || next.x - m.x > 2.1) return;
    site(m.x, m.z, detail => {
      const l = hypot(1, m.slope), nx = -m.slope / l, nz = 1 / l, L = hypot(1, next.slope), Nx = -next.slope / L, Nz = 1 / L;
      for (const s of [-1, 1]) {
        const a = [m.x + nx * m.half * s, m.z + nz * m.half * s], b = [next.x + Nx * next.half * s, next.z + Nz * next.half * s];
        const ga = G(...a), gb = G(...b);
        quad([a[0], ga - .08, a[1]], [b[0], gb - .08, b[1]], [b[0], gb + .17, b[1]], [a[0], ga + .17, a[1]], 0xb7af9d);
        const c = [a[0] - nx * .24 * s, a[1] - nz * .24 * s], d = [b[0] - Nx * .24 * s, b[1] - Nz * .24 * s];
        quad([a[0], ga + .17, a[1]], [b[0], gb + .17, b[1]], [d[0], G(...d) + .17, d[1]], [c[0], G(...c) + .17, c[1]], 0xd7d0bc);
        if (detail && !low && i % 3 === 0) {
          const q = [m.x + nx * (m.half - .7) * s, m.z + nz * (m.half - .7) * s];
          if (m.half > 1.2) shrub(q[0], G(...q), q[1], .55, .6, false)
        }
      }
    })
  });

  // Tree rows on the neighbouring streets.
  function streetRows(name, step, kind, gap, spread) {
    for (const s of segments) {
      if (s.name !== name || s.d < 8) continue;
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, off = roadWidth(s) / 2 + gap;
      for (const side of [-1, 1])
        row([s.x - v * off * side, s.z + u * off * side], [s.X - v * off * side, s.Z + u * off * side], step, kind, spread)
    }
  }
  streetRows('Avenida de Ramón Puyol', 11, 'shade', 2.5, 2);
  streetRows('Sindicalista Luis Cobos', 10.5, 'orange', 2.3, 1.2);
  streetRows('Calle Maestre Santiago', 13, 'shade', 2.4, 1.8);
  streetRows('Calle de Salvador Allende', 14, 'orange', 2.4, 1.3);
  streetRows('Calle Juan XXIII', 16, 'orange', 2.4, 1.3);
  for (const [type, kind, spread] of [['tree', 'shade', 1.5], ['palm', 'palm', 1]]) {
    const v = urbanData.points[type] || [];
    for (let i = 0; i < v.length; i += 2) tree(v[i], v[i + 1], kind, spread)
  }

  const GARDEN = [[-1073.5, -428.1], [-1062.1, -440.8], [-1065.2, -453.8], [-1070.3, -465.6], [-1061, -468], [-1073.9, -503.3],
    [-1099.3, -493.7], [-1104.8, -507.9], [-1116.2, -503.1], [-1117, -487.2], [-1085.6, -487], [-1086.1, -481.5],
    [-1079.1, -476.2], [-1091.3, -456.7], [-1074.7, -453.7], [-1067.1, -443.3], [-1075, -429.2]];
  scatter(GARDEN, 16, 'shade', 5);
  scatter([[-1041, -368], [-1003, -383], [-1010, -340], [-1028, -334]], 9, 'shade', 7);
  scatter([[-1062, -630], [-990, -655], [-1015, -745], [-1078, -722]], 30, r => r() < .7 ? 'orange' : 'shade', 9);
  scatter([[-1160, -600], [-1095, -630], [-1080, -590], [-1140, -555]], 14, 'shade', 11);
  scatter([[-1215, -545], [-1150, -530], [-1130, -505], [-1230, -500]], 10, r => r() < .35 ? 'palm' : 'shade', 13);
  scatter(Array.from({ length: PATIO.length / 2 }, (_, i) => [PATIO[i * 2], PATIO[i * 2 + 1]]), 0, 'orange', 15);

  // Kursaal patio trees sit inside the footprint, so they bypass tree().
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const s = (i + .7) / 3.4, t = (j + .7) / 3.4;
      const x = (PATIO[0] * (1 - s) + PATIO[2] * s) * (1 - t) + (PATIO[6] * (1 - s) + PATIO[4] * s) * t;
      const z = (PATIO[1] * (1 - s) + PATIO[3] * s) * (1 - t) + (PATIO[7] * (1 - s) + PATIO[5] * s) * t;
      add(x, z, detail => {
        if (!detail) return;
        planting = true;
        baseGrove(x, z, true, 0, detail);
        planting = false
      })
    }

  // Other streets: single-arm lamps on one pavement.
  for (const s of segments) {
    if (!['Calle Juan XXIII', 'Calle de Salvador Allende', 'Calle de Rafael Argeles', 'Calle de la Inmaculada Concepción',
        'Calle de Gregorio Marañón', 'Calle Pedro Ponce', 'Calle Muñoz Seca', 'Calle Luis Braile', 'Sindicalista Luis Cobos',
        'Avenida de Ramón Puyol', 'Calle Maestre Santiago', 'Los Castellanos'].includes(s.name)) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, off = roadWidth(s) / 2 + 2.05;
    for (let t = 9; t < s.d; t += 29) {
      const x = s.x + u * t - v * off, z = s.z + v * t + u * off;
      lamp(x, z, 7.2, 1.25, atan2(-u, v))
    }
  }

  for (const [x, z] of [[-975, -717], [-967.7, -739.3], [-1108.6, -376.5], [-1001.2, -294.4], [-872.3, -447.4]]) shelter(x, z);

  // Cars, after the lamp posts and trees have claimed their places.
  const cars = [...bayCars(), ...kerbCars(), ...lotCars()]
    .filter(c => !trees.some(t => hypot(t[0] - c[0], t[1] - c[1]) < 1.6));
  for (const c of cars) parked(...c);

  // Plaza de la Biblioteca: fountain (OSM way 268562088) and benches.
  const FOUNT = [-1044.6, -497.4];
  add(...FOUNT, detail => {
    const [x, z] = FOUNT;
    cylinder(x, z, -.3, 2.05, .78, 0xc9c1b2, 20);
    disc(x, .5, z, 1.78, 1.78, 0x5f8a93, 20);
    cylinder(x, z, .3, .42, 1.05, 0xbdb4a4, 10);
    if (detail) cylinder(x, z, 1.3, .9, .12, 0xc9c1b2, 14)
  });
  solidCircle(...FOUNT, 2.15);
  for (const [x, z, a] of [[-1052, -494, -.34], [-1037, -500, -.34], [-1047, -505.5, -.34], [-1041, -489, -.34],
      [-1054, -481, -.34], [-1034, -512, 1.23], [-1068, -512, 1.23]]) bench(x, z, a);
  for (const [x, z] of [[-1060, -500], [-1045, -480], [-1038, -520], [-1064, -481], [-1030, -497]]) lamp(x, z, 4.6, .5, 0, true);

  // Plaza General Menéndez Tolosa over the public car park: glazed stair
  // pavilions, planters, benches and lamps.
  function pavilion(x, z, a, w, d) {
    if (footDistance(x, z) < 1) return;
    add(x, z, detail => localFrame(x, z, a, () => {
      box(0, -.4, 0, w, 3.1, d, 0x8fa4ab);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) box(s * w / 2, -.4, t * d / 2, .16, 3.15, .16, 0x4c5456);
      box(0, 2.7, 0, w + .7, .18, d + .7, 0xd9dbd7)
    }));
    solidBox(x, z, w, d, a);
    const e = edgesOf([x - w / 2 * cos(a), z - w / 2 * sin(a), x + w / 2 * cos(a), z + w / 2 * sin(a),
      x + w / 2 * cos(a) - d / 2 * sin(a), z + w / 2 * sin(a) + d / 2 * cos(a)])[0];
    site(x, z, detail => {
      if (!detail) return;
      seedNow = .5;
      const y = G(x, z);
      const f = { x: x + w / 2 * cos(a), z: z + w / 2 * sin(a) };
      panel([f.x - .9 * sin(a) + .06 * cos(a), y + 2.95, f.z + .9 * cos(a) + .06 * sin(a)],
        [f.x + .9 * sin(a) + .06 * cos(a), y + 2.95, f.z - .9 * cos(a) + .06 * sin(a)],
        [f.x + .9 * sin(a) + .06 * cos(a), y + 3.4, f.z - .9 * cos(a) + .06 * sin(a)],
        [f.x - .9 * sin(a) + .06 * cos(a), y + 3.4, f.z + .9 * cos(a) + .06 * sin(a)], 100 + SIGNS.parking, 1, 1, 0xffffff, .96)
    })
  }
  pavilion(-908.5, -416.2, -.37, 4.4, 3);
  pavilion(-904.5, -394.5, -.37, 3.6, 5.6);
  for (const [x, z] of [[-899, -383], [-893, -368], [-887, -354]]) {
    bench(x, z, 1.2);
    lamp(x + 3, z - 1, 4.6, .5, 0, true);
    tree(x + 6.5, z + 1.5, 'orange', 1.1)
  }

  // Shopping-centre square: planters with palms and benches.
  for (const [x, z] of [[-1040, -272.5], [-1027, -280], [-1013, -288], [-1003, -300]]) {
    tree(x, z, 'palm', 1);
    bench(x - 2.6, z - 3, -.53)
  }
  for (const [x, z] of [[-1052, -262], [-1020, -293], [-998, -306], [-1100, -285]]) lamp(x, z, 5.2, .6, 0, true);

  // Politécnica: low wall and railings on Ramón Puyol and Maestre Santiago.
  function fence(points, gates = []) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [x0, z0] = points[i], [X0, Z0] = points[i + 1], d = hypot(X0 - x0, Z0 - z0), n = max(1, Math.ceil(d / 2.6));
      for (let k = 0; k < n; k++) {
        const a = [x0 + (X0 - x0) * k / n, z0 + (Z0 - z0) * k / n], b = [x0 + (X0 - x0) * (k + 1) / n, z0 + (Z0 - z0) * (k + 1) / n];
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (roadGap(mx, mz) < .9 || roadGap(...a) < .6 || roadGap(...b) < .6 || footAt(mx, mz) || gates.some(q => hypot(q[0] - mx, q[1] - mz) < q[2])) continue;
        localObstacle([...a, ...b]);
        site(mx, mz, detail => {
          const ga = G(...a), gb = G(...b), y = max(ga, gb) + .8, l = hypot(b[0] - a[0], b[1] - a[1]);
          const nx = -(b[1] - a[1]) / l * .14, nz = (b[0] - a[0]) / l * .14;
          for (const s of [-1, 1])
            quad([a[0] + nx * s, ga - .4, a[1] + nz * s], [b[0] + nx * s, gb - .4, b[1] + nz * s], [b[0] + nx * s, y, b[1] + nz * s], [a[0] + nx * s, y, a[1] + nz * s], 0xe4ddcd, s > 0 ? .96 : .82);
          quad([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz], 0xc9bfa9);
          box(a[0], ga - .4, a[1], .34, y + 1.75 - ga, .34, 0xd8cfbd, atan2(b[1] - a[1], b[0] - a[0]));
          if (detail) front([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 1.25, b[1]], [a[0], y + 1.25, a[1]], 64, 1, 1, .9)
          else quad([a[0], y + 1.2, a[1]], [b[0], y + 1.2, b[1]], [b[0], y + 1.28, b[1]], [a[0], y + 1.28, a[1]], 0x323937)
        })
      }
    }
  }
  fence([[-1221.5, -626.5], [-1249.6, -726.5]]);
  fence([[-1249.6, -728], [-1188, -769], [-1183.4, -769], [-1166, -722.5]], [[-1190, -767, 4]]);
  fence([[-1054.5, -379], [-1002.5, -393.5]], [[-1028, -386.5, 3.2]]);
  fence([[-1002, -302.5], [-956.5, -320]], [[-978, -312, 3.4]]);
  fence([[-1002, -302.5], [-1024, -360]]);

  // ------------------------------------------------------- ground paint --
  function ring(c, pts, colour) {
    c.fillStyle = colour;
    c.beginPath();
    for (const [x, z] of pts) c.lineTo(x, z);
    c.closePath();
    c.fill()
  }

  function joints(c, pts, step, angle, colour) {
    c.save();
    c.beginPath();
    for (const [x, z] of pts) c.lineTo(x, z);
    c.closePath();
    c.clip();
    const [x, z] = pts[0];
    c.translate(x, z);
    c.rotate(angle);
    c.fillStyle = colour;
    for (let t = -150; t < 150; t += step) {
      c.fillRect(t, -150, .09, 300);
      c.fillRect(-150, t, 300, .09)
    }
    c.restore()
  }
  const pair = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
  const PLAZAS = [
    // [outline, fill, joint spacing, joint angle, joint colour]
    [pair([-1097.1, -311.1, -1092.4, -331.6, -1098.1, -324.5, -1103.9, -293.9, -1105.9, -276.2, -1100.3, -255.7, -1098.8, -243.4, -1093, -240.3,
      -1077.7, -245.3, -1006.4, -288.5, -985, -299.5, -1017.8, -333.6, -1068.3, -314, -1075.7, -311.2, -1061.8, -275, -1083.3, -267.2, -1095.1, -290.5]),
      '#c9c5bb', 2.4, -.5, '#aaa59a'],
    [pair([-934, -434.6, -915.3, -413.9, -898.2, -413.2, -867.3, -424.4, -897.7, -410.4, -868.8, -344, -909.5, -328.3, -921.6, -339.7, -895.1, -354,
      -914.7, -402.1, -942.1, -391.3, -943.7, -395.1, -918.4, -404, -924.5, -410.3]), '#cdc7ba', 3, -.38, '#b0a99a'],
    [[[-1072.6, -520.4], [-1037.4, -532.4], [-1021, -490], [-1057, -468]], '#aaa193', 3.6, -.34, '#8d8477'],
    [[[-1065, -515], [-1056, -518.4], [-1052.6, -511.6], [-1061.8, -508]], '#8e6558', 1.2, -.34, '#73514a'],
    [[[-1051.4, -520], [-1042.6, -523], [-1039.6, -516.4], [-1048.6, -513]], '#8e6558', 1.2, -.34, '#73514a'],
    [[[-1113, -358.2], [-1091.5, -356.6], [-1092.4, -331.6], [-1114.1, -325.4], [-1127.4, -331.9], [-1117.1, -344.9]], '#c4beb1', 2.4, 0, '#a59e90'],
    [pair(PATIO), '#c6bba6', 2, -.22, '#a69b87']
  ];
  const GREENS = [
    [GARDEN, '#7b8a4c'],
    [[[-1041, -368], [-1003, -383], [-1010, -340], [-1028, -334]], '#758648'],
    [[[-1215, -545], [-1150, -530], [-1130, -505], [-1230, -500]], '#9a9463']
  ];
  const COURTS = [
    // [corners, surround, court colour]
    [[[-1153.4, -752], [-1114, -766.4], [-1107, -748], [-1147, -733.6]], '#8a9684', '#a9605a'],
    [[[-990, -361], [-967, -368], [-951, -327], [-975, -320]], '#a5a39c', '#8f918d']
  ];

  function court(c, q, surround, colour) {
    ring(c, q, surround);
    const at = (s, t) => [(q[0][0] * (1 - s) + q[1][0] * s) * (1 - t) + (q[3][0] * (1 - s) + q[2][0] * s) * t,
      (q[0][1] * (1 - s) + q[1][1] * s) * (1 - t) + (q[3][1] * (1 - s) + q[2][1] * s) * t];
    const long = hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) > hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    const P = (s, t) => long ? at(s, t) : at(t, s);
    ring(c, [P(.07, .1), P(.93, .1), P(.93, .9), P(.07, .9)], colour);
    c.strokeStyle = '#e9e6db';
    c.lineWidth = .13;
    c.beginPath();
    for (const p of [P(.07, .1), P(.93, .1), P(.93, .9), P(.07, .9), P(.07, .1)]) c.lineTo(...p);
    c.stroke();
    c.beginPath();
    c.moveTo(...P(.5, .1));
    c.lineTo(...P(.5, .9));
    c.stroke();
    c.beginPath();
    c.arc(...P(.5, .5), 2.6, 0, 2 * PI);
    c.stroke();
    for (const s of [.07, .93]) {
      c.beginPath();
      c.arc(...P(s, .5), 5, 0, 2 * PI);
      c.save();
      c.clip(path([P(.07, .1), P(.93, .1), P(.93, .9), P(.07, .9)]));
      c.stroke();
      c.restore()
    }
  }

  function path(pts) {
    const p = new Path2D();
    for (const [x, z] of pts) p.lineTo(x, z);
    p.closePath();
    return p
  }

  function paintUnder(c, detail) {
    c.save();
    for (const [pts, colour, step, angle, line] of PLAZAS) {
      ring(c, pts, colour);
      if (detail) joints(c, pts, step, angle, line)
    }
    for (const [pts, colour] of GREENS) ring(c, pts, colour);
    for (const [q, surround, colour] of COURTS) court(c, q, surround, colour);
    for (const lot of LOTS) ring(c, lot, '#6c6c6c');
    // Parking bays of the avenue, beyond the generic pavement band.
    for (const [side, north, south] of BAYS) {
      const pts = [];
      for (let z = north; z <= south + .1; z += (south - north) / 6) {
        const p = avenue(z, side * (LANE - .2));
        if (p) pts.push([p.x, p.z])
      }
      for (let z = south; z >= north - .1; z -= (south - north) / 6) {
        const p = avenue(z, side * BAY_OUT);
        if (p) pts.push([p.x, p.z])
      }
      ring(c, pts, '#676767')
    }
    c.restore()
  }

  function polyline(c, pts, width, colour, dash) {
    c.lineWidth = width;
    c.strokeStyle = colour;
    c.setLineDash(dash || []);
    c.beginPath();
    for (const p of pts) p ? c.lineTo(p.x, p.z) : 0;
    c.stroke();
    c.setLineDash([])
  }

  const avenueLine = off => {
    const out = [];
    for (let z = AV_N; z <= AV_S; z += 6) out.push(avenue(z, off));
    return out
  };
  let avenueMarks = null;

  function paintOver(c, x, z, detail) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'butt';
    avenueMarks ||= {
      centre: [avenueLine(-.27), avenueLine(.27)], lanes: [avenueLine(-3.15), avenueLine(3.15)],
      edges: [avenueLine(-6.02), avenueLine(6.02)]
    };
    if (x > -1140 && x < -780 && z < -300 && z + 120 > AV_N) {
      for (const l of avenueMarks.centre) polyline(c, l, .12, laneInk);
      for (const l of avenueMarks.lanes) polyline(c, l, .14, laneInk, [3, 4.5]);
      if (detail) {
        for (const l of avenueMarks.edges) polyline(c, l, .1, '#d8d6cd', [1.4, 1.2]);
        c.strokeStyle = '#e3e1d8';
        c.lineWidth = .11;
        for (const [side, north, south] of BAYS)
          for (let t = north + .6; t < south; t += 3.02) {
            if (t < z - 12 || t > z + 132) continue;
            const p = avenue(t, side * (LANE + .1));
            if (!p || crossingNear(p.x, p.z, 4)) continue;
            const tx = -side * p.u, tz = -side * p.v, cx = side * p.v, cz = -side * p.u;
            const nx = cos(TILT) * tx + sin(TILT) * cx, nz = cos(TILT) * tz + sin(TILT) * cz;
            c.beginPath();
            c.moveTo(p.x - nx * .1, p.z - nz * .1);
            c.lineTo(p.x + nx * 5.1, p.z + nz * 5.1);
            c.stroke()
          }
      }
    }
    if (x > -1200 && x < -700 && z + 120 > -360 && z < -180) {
      for (const route of blasWays) {
        const pts = [], left = [], right = [];
        for (const s of route.parts) {
          const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
          for (const t of [0, s.d]) {
            const X = s.x + u * t, Z = s.z + v * t;
            pts.push({ x: X, z: Z });
            left.push({ x: X + v * 3.05, z: Z - u * 3.05 });
            right.push({ x: X - v * 3.05, z: Z + u * 3.05 })
          }
        }
        polyline(c, pts, .14, laneInk, [3, 4.5]);
        if (detail) {
          polyline(c, left, .11, laneInk);
          polyline(c, right, .11, laneInk)
        }
      }
      for (const m of MEDIAN) {
        c.save();
        c.translate(m.x, m.z);
        c.rotate(atan2(m.slope, 1));
        c.fillStyle = '#c9c2b2';
        c.fillRect(-1.1, -m.half, 2.2, m.half * 2);
        c.fillStyle = m.half > 1 ? '#718a49' : '#b9b2a2';
        c.fillRect(-1.1, -m.half + .24, 2.2, m.half * 2 - .48);
        c.restore()
      }
    }
    if (detail) {
      // Bay lines in the Politécnica car parks.
      c.strokeStyle = '#e3e1d8';
      c.lineWidth = .1;
      for (const [a, b, A, B] of LOT_ROWS) {
        const d = hypot(A - a, B - b), u = (A - a) / d, v = (B - b) / d;
        c.beginPath();
        for (let t = 0; t <= d + .1; t += 2.6) {
          c.moveTo(a + u * t + v * 2.4, b + v * t - u * 2.4);
          c.lineTo(a + u * t - v * 2.4, b + v * t + u * 2.4)
        }
        c.stroke()
      }
    }
    c.restore()
  }

  // Generic wear draws gutter lines along each way, which on these avenues
  // would fall on the centre line. Their markings are painted above instead.
  const sectorWays = new Set([...avenueWays, ...blasWays]);
  const baseWear = hub.roadWear;
  hub.roadWear = (c, s, line) => {
    if (!sectorWays.has(s.route) && !tunnels.has(s.route)) baseWear(c, s, line)
  };

  const basePaint = hub.paintStreets;
  hub.paintStreets = (c, tile, x, z, detail) => {
    const mine = x < -780 && x + 120 > -1290 && z < -180 && z + 120 > -800;
    if (mine) paintUnder(c, detail);
    basePaint(c, mine ? { ...tile, paths: tile.paths.filter(r => !tunnels.has(r)) } : tile, x, z, detail);
    if (mine) paintOver(c, x, z, detail)
  };

  // Every sign is registered now. Finish the atlas behind the loading
  // screen instead of blocking the first visible batch of these facades.
  const atlas = paintAtlas();
  return { inZone, owned, infos, cars, trees, median: MEDIAN, avenue, zone: ZONE, signs }
})();

export { fuerzasArmadas };
