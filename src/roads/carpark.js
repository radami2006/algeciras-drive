import { PI, abs, atan2, cos, floor, hypot, key, max, min, routes, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, solidBox } from '../core/roam.js';
import { add, cover, quad } from '../scene/world.js';
import { grove, shrub } from '../scene/vegetation.js';
import { parked, parkingColors } from '../scene/streets.js';
import { carparks } from './carparks.js';
import { roadGap } from './verge.js';
import { lotsLinea } from './aparcalinea.js';

// Car parks as one paved surface: asphalt to a kerb, painted bays, planted
// islands and lane arrows. Before, each lane was drawn as a street of its own,
// with round ends and pavements. Painted on the ground tiles, so nothing here
// runs per frame.
const BAY = 2.5, DEEP = 4.95, LINE = '#d9d6cb';
const lots = new Map();
const hash = (x, z) => { const v = sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - floor(v) };
const isle = (k, n) => n >= 9 && (k === 0 || k === n - 1 || n > 22 && k % 12 === 11 && k < n - 5);

// A kerbstone line on the ground, h metres high, its face towards the asphalt.
// side is +1 when the pavement lies to the right of the direction of travel.
// It leaves out the stones that would lie across a street.
function kerbLine(pts, side, h = .132) {
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [X, Z] = pts[i], d = hypot(X - x, Z - z);
    if (d < .05) continue;
    const u = (X - x) / d, v = (Z - z) / d, n = Math.ceil(d / 12);
    for (let k = 0; k < n; k++) {
      const a = x + u * d * k / n, b = z + v * d * k / n, long = d / n;
      add(a, b, detail => {
        if (!detail) return;
        const base = elevation(a, b), m = max(1, Math.ceil(long / 2.3));
        const p = (t, w, y) => {
          const A = a + u * t - v * side * w, B = b + v * t + u * side * w;
          return [A, elevation(A, B) - base + y, B]
        };
        for (let j = 0; j < m; j++) {
          const t = j * long / m, r = t + long / m, tint = .91 + .08 * sin(t * 7.25 + x);
          if ([t, (t + r) / 2, r].some(q => roadGap(a + u * q, b + v * q) < -.05)) continue;
          quad(p(t, -.12, -.061), p(r, -.12, -.061), p(r, -.12, h - .02), p(t, -.12, h - .02), 0x90867b, tint);
          quad(p(t, -.12, h - .02), p(r, -.12, h - .02), p(r, .11, h), p(t, .11, h), 0xd7d0bc, tint);
          quad(p(t, .11, h), p(r, .11, h), p(r, .14, -.07), p(t, .14, -.07), 0xb7af9d, tint)
        }
      })
    }
  }
}

// Planted island in the place of one bay.
function island(x, z, a, tree) {
  const w = BAY / 2 - .12, l = DEEP / 2 - .1, u = cos(a), v = sin(a);
  add(x, z, detail => {
    const base = elevation(x, z);
    const p = (r, s, y) => {
      const X = x + u * r - v * s, Z = z + v * r + u * s;
      return [X, elevation(X, Z) - base + y, Z]
    };
    // Chamfered corners, towards the lane and the back alike.
    const ring = k => [[-w + .5, -l], [w - .5, -l], [w, -l + .5], [w, l - .5], [w - .5, l], [-w + .5, l], [-w, l - .5], [-w, -l + .5]]
      .map(([r, s]) => [r * (1 - k / w), s * (1 - k / l)]);
    const out = ring(0), soil = ring(.16);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      quad(p(...out[i], -.2), p(...out[j], -.2), p(...out[j], .15), p(...out[i], .15), 0xb3ab9b, .86);
      quad(p(...out[i], .15), p(...out[j], .15), p(...soil[j], .15), p(...soil[i], .15), 0xd7d0bc, 1.02)
    }
    quad(p(...soil[0], .13), p(...soil[1], .13), p(...soil[4], .13), p(...soil[5], .13), 0x7d7a4e);
    quad(p(...soil[2], .13), p(...soil[3], .13), p(...soil[6], .13), p(...soil[7], .13), 0x7d7a4e);
    if (detail) for (const s of tree ? [-1.5, 1.5] : [-1.5, 0, 1.5]) shrub(x - v * s, .1, z + u * s, .72, .62, detail);
    if (tree) grove(x, z, true, 0, detail)
  });
  solidBox(x, z, BAY - .3, DEEP - .3, a, 'kerb')
}

function inRings(rings, x, z) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  return inside
}
// Drop the corners of small notches that cut into the car park. pts is a flat
// list x, z, x, z...; the triangle a corner spans must lie outside the paving.
function fillNotches(pts, rings, closed) {
  const p = [];
  for (let i = 0; i < pts.length; i += 2) p.push([pts[i], pts[i + 1]]);
  for (let pass = 0; pass < 4; pass++) {
    let cut = false;
    for (let i = closed ? 0 : 1; i < p.length - (closed ? 0 : 1) && p.length > 4; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      const d = hypot(c[0] - a[0], c[1] - a[1]);
      if (d < .5 || d > 13) continue;
      const deep = abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / d;
      if (deep > 4.4 || inRings(rings, (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) continue;
      p.splice(i--, 1);
      cut = true
    }
    if (!cut) break
  }
  return p.flat()
}

// Called once streets.js is ready: it needs this module for its lane arrows.
// The visitors' car park of the prison, whose bays the cadastre lists as
// buildings: laid out after the PNOA orthophoto.
carparks.push([[[-3927.0, -1643.0, -3857.5, -1634.7, -3843.3, -1753.9, -3912.8, -1762.2]], [[-3925.9, -1646.9, -1.4525, 19, 1], [-3910.0, -1645.0, -1.4525, 19, -1], [-3910.0, -1645.0, -1.4525, 19, 1], [-3893.8, -1643.1, -1.4525, 19, -1], [-3880.3, -1641.5, -1.4525, 19, -1], [-3872.9, -1640.6, -1.4525, 19, 1], [-3918.9, -1706.5, -1.4525, 21, 1], [-3903.0, -1704.6, -1.4525, 21, -1], [-3903.0, -1704.6, -1.4525, 21, 1], [-3886.7, -1702.7, -1.4525, 21, -1], [-3873.2, -1701.1, -1.4525, 21, -1], [-3865.8, -1700.2, -1.4525, 21, 1]], [[-3920.3, -1699.6, -3927.0, -1643.0, -3881.3, -1637.6], [-3919.3, -1707.5, -3912.8, -1762.2, -3867.2, -1756.7], [-3858.2, -1755.7, -3843.3, -1753.9, -3849.7, -1700.3], [-3851.0, -1689.4, -3857.5, -1634.7, -3873.4, -1636.6]], [], [2582, 2584, 2585], []]);
// The harbour of Tangier: cars that wait for the ferry, in three double rows.
carparks.push([[[1874, 15692.5, 1990, 15692.5, 1990, 15739.5, 1874, 15739.5]], [15701, 15716.5, 15732].flatMap(z => [[1882, z, 0, 40, 1], [1882, z, 0, 40, -1]]), [], [], [], []]);
// La Piñera, El Saladillo and the hospital, from the PNOA orthophoto: open
// ground where people park without lines (dirt), and rows with no islands
// (bare). full is the share of bays with a car. Bays are fitted, not surveyed.
carparks.push(
  [[[-1339.1, 972, -1319.7, 986.6, -1340, 1013.5, -1359.5, 998.8]], [[-1322.5, 986.5, 2.217, 8, 1], [-1352, 991, -.93, 6, 1]], [], [], [3125], [], { dirt: true, bare: true, full: .7 }],
  [[[-775, 1308.7, -746.2, 1311.5, -748.1, 1344.7, -780.2, 1342.2]], [[-774, 1310.5, .08, 8, 1], [-775, 1323, .08, 7, 1], [-779, 1341.5, .08, 7, -1]], [], [], [], [], { dirt: true, bare: true, full: .75 }],
  [[[-911.6, 1357.7, -873.2, 1360.2, -875.1, 1385.7, -913.6, 1383.5]], [[-912, 1360, 1.571, 8, -1], [-894.5, 1363, 1.571, 7, 1], [-894.5, 1363, 1.571, 7, -1], [-875, 1362.5, 1.571, 8, 1]], [], [], [2998, 2999], [], { bare: true, full: .8 }],
  [[[-894.5, 986, -905.7, 1019.2, -911, 1017.4, -899.6, 984.3]], [[-896.4, 985.8, 1.895, 13, 1]], [], [], [], [], { bare: true, full: .8 }],
  [[[-940, 1630, -924, 1630, -924, 1651, -938, 1653]], [[-939, 1631, 0, 5, 1], [-937.5, 1651, 0, 5, -1]], [], [], [], [], { bare: true, full: .7 }],
  [[[-511, 2078, -479.6, 2074, -448.9, 2199, -481, 2206]], [[-509, 2082.5, 1.332, 48, -1], [-492.3, 2085.7, 1.332, 46, 1], [-492.3, 2085.7, 1.332, 46, -1], [-480.2, 2078.5, 1.332, 47, 1]], [], [], [], [], { bare: true, full: .9 }]
);
// La Línea. Streets that run inside a lot for most of their length are its lanes.
const starts = routes.map((way, id) => [id, way, way.parts[0]]).filter(([, way, p]) => p && !way.structure && max(p.x, p.X) > 6000);
for (const [rings, rows, dirt] of lotsLinea) {
  const lanes = [];
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (let i = 0; i < rings[0].length; i += 2) { l = min(l, rings[0][i]); r = max(r, rings[0][i]); t = min(t, rings[0][i + 1]); b = max(b, rings[0][i + 1]) }
  for (const [id, way, p] of starts) {
    if (max(p.x, p.X) < l || min(p.x, p.X) > r || max(p.z, p.Z) < t || min(p.z, p.Z) > b) continue;
    let all = 0, hit = 0;
    for (const s of way.parts) for (let k = .5; k < s.d; k += 2) { all++; hit += inRings(rings, s.x + s.dx * k, s.z + s.dz * k) }
    if (hit > all * .7) lanes.push(id)
  }
  carparks.push([rings, rows, [], [], lanes, [], { dirt: !!dirt, bare: true, full: .4 }])
}
// The driving-test ground of La Menacha is mapped as a car park: it keeps its
// asphalt, and explanadasnorte.js paints the test lines.
for (const lot of carparks) if (lot[0][0].some((x, i, r) => !(i % 2) && x > -2425 && x < -2340 && r[i + 1] < -3590 && r[i + 1] > -3790)) lot[1] = lot[2] = lot[3] = [];
// The parks of Isla Verde belong to lorries: puertovivo.js draws their bays.
for (const lot of carparks) if ([[545, 700, 1015, 985], [-75, 320, 445, 610]].some(([a, b, A, B]) => lot[0][0].every((v, i) => i % 2 ? v > b && v < B : v > a && v < A))) lot[1] = lot[2] = lot[3] = [];
function layCarParks() {
  for (const [rawRings, runs, rawKerbs, arrows, lanes, ways, { dirt, bare, full = .33 } = {}] of carparks) {
    // Rows of bays that end at an angle leave a sawtooth outline: pave over it.
    const rings = rawRings.map(r => fillNotches(r, rawRings, true)), kerbs = rawKerbs.map(k => fillNotches(k, rawRings, false));
    const path = new Path2D(), inner = new Path2D();
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const r of rings) {
      for (let i = 0; i < r.length; i += 2) {
        path[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]);
        x0 = min(x0, r[i]); x1 = max(x1, r[i]); z0 = min(z0, r[i + 1]); z1 = max(z1, r[i + 1])
      }
      path.closePath()
    }
    for (const w of ways) for (let i = 0; i < w.length; i += 2) inner[i ? 'lineTo' : 'moveTo'](w[i], w[i + 1]);
    const lot = { path, inner, runs, arrows, rings, dirt, bare };
    cover(x0, z0, x1, z1, 'zones', { path, color: dirt ? '#b59e7b' : '#696969' });
    for (let i = floor((x0 - 9) / 120); i <= floor((x1 + 9) / 120); i++)
      for (let j = floor((z0 - 9) / 120); j <= floor((z1 + 9) / 120); j++) {
        const k = i * 10000 + j;
        if (!lots.has(k)) lots.set(k, []);
        lots.get(k).push(lot)
      }
    for (const id of lanes) if (routes[id]) routes[id].lane = true;
    // The outline runs with the car park on one side: find which.
    for (const k of kerbs) {
      const pts = [];
      for (let i = 0; i < k.length; i += 2) pts.push([k[i], k[i + 1]]);
      const [a, b] = pts, d = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const x = (a[0] + b[0]) / 2 - (b[1] - a[1]) / d * .4, z = (a[1] + b[1]) / 2 + (b[0] - a[0]) / d * .4;
      const inside = inRings(rings, x, z);
      kerbLine(pts, inside ? -1 : 1)
    }
    let planted = 0;
    for (const [x, z, a, n, side] of runs) for (let k = 0; k < n; k++) {
      const u = cos(a), v = sin(a), t = (k + .5) * BAY, X = x + u * t - v * side * DEEP / 2, Z = z + v * t + u * side * DEEP / 2;
      if (!bare && isle(k, n)) { island(X, Z, a, planted++ % 3 === 1); continue }
      const r = hash(X, Z), heading = atan2(-v * side, -u * side);
      // Cars nose in, a few of them backed in.
      if (r < full && elevation(X, Z) > .4) {
        const e = r / full * .33 - .16, off = dirt ? 2.4 : 1;
        parked(X + u * e * .5 * off, Z + v * e * .5 * off, heading + (hash(Z, X) < .3 ? PI : 0) + e * .09 * off,
          parkingColors[floor(hash(X * 1.7, Z) * parkingColors.length)])
      }
    }
  }
}

function paintLots(c, x, z, stage) {
  const list = lots.get(key(x, z));
  if (!list) return;
  c.save();
  c.lineJoin = 'miter';
  c.lineCap = 'butt';
  for (const { path, inner, runs, arrows, dirt, bare } of list) {
    if (dirt) {
      if (stage) continue;
      // Trodden earth with a ragged edge, darker where the cars drip.
      c.fillStyle = c.strokeStyle = '#b59e7b'; c.lineWidth = 1.6; c.lineJoin = 'round';
      c.fill(path, 'evenodd'); c.stroke(path);
      c.save(); c.clip(path, 'evenodd');
      for (const [X, Z, a, n, side] of runs) for (let k = 0; k < n * 2; k++) {
        const h = hash(X + k, Z), t = (k / 2 + .5) * BAY, q = side * DEEP * (.2 + h * 1.6);
        c.fillStyle = k % 3 ? '#a9936f' : '#c6ae86';
        c.beginPath(); c.ellipse(X + cos(a) * t - sin(a) * q, Z + sin(a) * t + cos(a) * q, .5 + h * 1.3, .4 + h * .6, h * 6, 0, 2 * PI); c.fill()
      }
      c.restore();
      continue
    }
    if (!stage) {
      for (const [w, color] of [[2.6, '#c2b198'], [.67, '#aba79c'], [.48, '#d3cbbb'], [.16, '#414141']]) {
        c.lineWidth = w;
        c.strokeStyle = color;
        c.stroke(path)
      }
      c.fillStyle = '#6d6d6d';
      c.fill(path, 'evenodd');
      c.save();
      c.clip(path, 'evenodd');
      // Lanes polished by the traffic, darker than the bays.
      c.lineJoin = 'round';
      c.lineWidth = 5.4;
      c.strokeStyle = '#636363';
      c.stroke(inner);
      c.restore();
      continue
    }
    for (const [X, Z, a, n, side] of runs) {
      if (abs(X - x - 60) > 66 + n * BAY || abs(Z - z - 60) > 66 + n * BAY) continue;
      c.save();
      c.translate(X, Z);
      c.rotate(a);
      c.fillStyle = LINE;
      for (let k = 0; k <= n; k++) c.fillRect(k * BAY - .055, side > 0 ? 0 : -DEEP, .11, DEEP);
      for (let k = 0; k < n; k++) {
        if (!bare && isle(k, n)) continue;
        // An oil stain where engines stand.
        if (hash(X + k, Z) < .4) {
          c.fillStyle = '#2a2a2a26';
          c.beginPath();
          c.ellipse((k + .5) * BAY, side * DEEP * .68, .42, .58, k, 0, 2 * PI);
          c.fill();
          c.fillStyle = LINE
        }
      }
      c.restore()
    }
    for (let i = 0; i < arrows.length; i += 4) {
      const [X, Z, a, one] = arrows.slice(i, i + 4);
      if (abs(X - x - 60) > 64 || abs(Z - z - 60) > 64) continue;
      for (const [r, turn] of one ? [[0, 0]] : [[1.35, 0], [-1.35, PI]]) {
        c.save();
        c.translate(X - sin(a) * r, Z + cos(a) * r);
        c.rotate(a + turn);
        arrow(c, .72);
        c.restore()
      }
    }
  }
  c.restore()
}

// Lane arrow pointing along +x, centred on the origin. turn: 0 straight on,
// 1 straight and right, -1 straight and left, 2 and -2 only right or left.
function arrow(c, scale = 1, turn = 0) {
  c.save();
  c.scale(scale, scale);
  c.fillStyle = '#e4e2da';
  const head = (x, y, a) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.beginPath();
    c.moveTo(0, -.52);
    c.lineTo(1.75, 0);
    c.lineTo(0, .52);
    c.fill();
    c.restore()
  };
  c.fillRect(-2.4, -.13, abs(turn) === 2 ? 2.2 : 3.1, .26);
  if (abs(turn) < 2) head(.65, 0, 0);
  if (turn) {
    const s = turn > 0 ? 1 : -1;
    c.beginPath();
    c.moveTo(-.95, -.13 * s);
    c.lineTo(-.2, .55 * s);
    c.lineTo(-.4, .75 * s);
    c.lineTo(-1.2, .13 * s);
    c.fill();
    head(-.42, .52 * s, s * .82)
  }
  c.restore()
}

// Whether a point lies in a car park, by its outline.
function inLot(x, z) {
  return !!lots.get(key(x, z))?.some(l => l.rings.some(r => insideRing(x, z, r)))
}
export { inLot, layCarParks, paintLots, kerbLine, arrow };
