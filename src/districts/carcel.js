import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, min, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { luck, open, roadGap, tree } from './campo.js';
import { GREY, beam, block, claim, clear, dim, face, lampAt, letters, nave, pipe, red, settle, tube, yard } from './naves.js';

// The prison of Botafuegos, west of the town: a wall with cut corners round
// blocks of cells in pairs, each pair with its yard, and the white control
// tower with a blue cabin that shows over everything.
// Footprints come from OpenStreetMap, the line of the wall and the fences from
// the PNOA orthophoto, the look of the tower and of the entrance court from
// press pictures. Heights are approximate, and the yard walls are simplified.
const WALL = [-4295,-1818,-4287,-1825,-3972,-1782,-3965,-1773,-4010,-1456,-4018,-1451,-4329,-1492,-4337,-1501];
const FENCE = [-4320,-1832,-4301,-1851,-3957,-1807,-3930,-1787,-3972,-1440,-3990,-1420,-4349,-1463,-4361,-1486];
const PRISON = [-4400,-1870,-3880,-1960,-3858,-1440,-4400,-1440];
const WHITE = 0xeeece4, CREAMY = 0xdcc9a4, BLUE = 0x2f7fc0, PALEBLUE = 0x6fa3cc, CONCRETE = 0xb3b0a6;
const L = 23;

const sides = ring => { const out = []; for (let i = 0; i < ring.length; i += 2) { const x = ring[i], z = ring[i + 1], X = ring[(i + 2) % ring.length], Z = ring[(i + 3) % ring.length], d = hypot(X - x, Z - z); out.push({ x, z, X, Z, d, u: (X - x) / d, v: (Z - z) / d, a: atan2(Z - z, X - x) }) } return out };
const inset = (ring, t) => { const c = dim(ring), n = ring.length; return ring.map((e, i) => { const k = i % 2 ? c.z : c.x, r = hypot(ring[i - i % 2] - c.x, ring[i - i % 2 + 1] - c.z); return n && k + (e - k) * (1 - t * 1.25 / r) }) };

{
  yard(WALL, '#a5a198', 1.2); yard(inset(WALL, 13), '#b1ada3', 1.3);
  const roofs = { roof: PALEBLUE, trim: BLUE, plinth: 0xc9c4b6, panes: false, doors: false, skin: 0, level: L };
  for (const [, p, style] of [...buildings]) {
    const { x, z, area } = dim(p);
    if (x > -3930 && x < -3835 && z < -1625 && z > -1765) { clear(p); continue } // bays of the visitors' car park
    if (!insideRing(p[0], p[1], PRISON)) continue; if (area < 90 && style === undefined) continue;
    const near = (X, Z, r = 9) => hypot(X - x, Z - z) < r;
    // Perimeter walls of the annexes, drawn on the map as thin slivers.
    if (near(-3945, -1508) || near(-3898, -1525, 7) || near(-3904, -1477, 7) || near(-4028, -1920)) { claim(p, 4); nave(p, 3.6, { ...roofs, wall: 0xe4e0d4, roof: 0xd8d4c8, trim: 0xcac5b8, plinth: null, bay: 0, level: NaN }); continue }
    if (near(-3901, -1592, 12)) { claim(p, 6); nave(p, 5.4, { ...roofs, wall: CREAMY, windows: 3.4, bay: 40, rise: 2.2, roof: BLUE, level: NaN }); continue }
    if (near(-3977, -1612, 12)) { claim(p, 8.5); nave(p, 8, { ...roofs, wall: WHITE, windows: 3.6, bay: 30, rise: 1.8, level: elevation(-3990, -1612) }); continue }
    if (near(-3944, -1598)) { claim(p, 4); nave(p, 3.4, { ...roofs, wall: CREAMY, bay: 0, level: NaN }); continue }
    if (x > -3940 && z > -1545) { claim(p, 7); nave(p, 6.4, { ...roofs, wall: WHITE, windows: 3.1, bay: 12, rise: 1.6, level: NaN }); continue }
    if (z < -1845) { claim(p, near(-4017, -1865, 14) ? 5 : 8); nave(p, near(-4017, -1865, 14) ? 4.6 : 7.4, { ...roofs, wall: near(-4017, -1865, 14) ? 0xe6dcc4 : WHITE, windows: 3.3, roof: 0xa9aba6, trim: BLUE, bay: 0, level: NaN }); continue }
    if (!insideRing(x, z, WALL)) continue;
    if (near(-4252, -1727)) { claim(p, 7); nave(p, 6, { ...roofs, wall: CREAMY, roof: 0xcfd3cf, bay: 30, rise: 2.4 }); continue }
    if (near(-4089, -1679) || near(-4120, -1579) || near(-4223, -1697)) { claim(p, 4); nave(p, 3.5, { ...roofs, wall: CREAMY, bay: 0 }); continue }
    const works = x < -4190 && z > -1705 && z < -1590, hall = near(-4143, -1659) || near(-4096, -1641), front = near(-4048, -1621), low = near(-4038, -1519) || near(-4134, -1599);
    const h = front ? 8 : works ? 7.5 : hall ? 9 : low ? 6.6 : 11.4;
    claim(p, h + 1); nave(p, h, { ...roofs, wall: works || hall ? CREAMY : WHITE, windows: hall ? 0 : works ? 0 : 3.4, bay: works ? 24 : hall ? 26 : front ? 18 : 17, rise: hall ? 3 : 2, roof: front || low ? BLUE : PALEBLUE, panes: hall || works, skin: 0 })
  }

  // The wall: concrete panels, a rounded cap, wire inside it and lights.
  for (const s of sides(WALL)) {
    const mx = (s.x + s.X) / 2, mz = (s.z + s.Z) / 2, cuts = mx > -3995 && s.d > 200 ? [[0, .497], [.587, 1]] : [[0, 1]]; // the gatehouse stands in the east side
    for (const [f, t] of cuts) {
      const d = s.d * (t - f), c = s.d * (f + t) / 2, x = s.x + s.u * c, z = s.z + s.v * c, y = min(elevation(x, z), L) - 1.5;
      block(x, y, z, d, L + 6.2 - y, .55, CONCRETE, s.a); block(x, L + 6.2, z, d, .55, 1, 0xc9c6bc, s.a); solidBox(x, z, d, .8, s.a, 'building').rise = 6.7;
      for (let k = 4; k < d; k += 6) for (const e of [-.3, .3]) { const q = f * s.d + k; block(s.x + s.u * q - s.v * e, y, s.z + s.v * q + s.u * e, .3, L + 6.2 - y, .08, 0x9a978d, s.a) }
    }
    for (let k = 14; k < s.d - 6; k += 28) { const x = s.x + s.u * k, z = s.z + s.v * k; pipe([x, L + 6, z], [x, L + 11, z], .09, GREY); lampAt(x, L + 11, z) }
    if (s.d < 30) { tube(mx, L - 2, mz, 2.6, 2.6, 11.5, WHITE, 8, BLUE); tube(mx, L + 9.5, mz, 3.5, 3.5, 2.7, 0x2c3f4a, 8, BLUE); tube(mx, L + 12.2, mz, 4, .6, 1.3, BLUE, 8); solidCircle(mx, mz, 2.6, 'wall'); lampAt(mx, L + 13.8, mz) }
  }
  // Two lines of mesh: one within the wall, one round the patrol road.
  const mesh = (ring, h, step, flat) => { for (const s of sides(ring)) for (let k = 0; k < s.d; k += step) {
    const e = min(s.d, k + step), a = [s.x + s.u * k, s.z + s.v * k], b = [s.x + s.u * e, s.z + s.v * e], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (roadGap(mx, mz) < step / 2 + .5) continue;
    const y = flat ?? elevation(...a), Y = flat ?? elevation(...b); pipe([a[0], y - .4, a[1]], [a[0], y + h, a[1]], .07, 0x8d9290);
    for (const f of [.04, .35, .68, 1]) beam([a[0], y + h * f, a[1]], [b[0], Y + h * f, b[1]], .07, 0xa3a8a5); for (let t = 1; t < 5; t++) { const x = a[0] + (b[0] - a[0]) * t / 5, z = a[1] + (b[1] - a[1]) * t / 5, g = y + (Y - y) * t / 5; beam([x, g, z], [x, g + h, z], .04, 0xa3a8a5) }
    pipe([a[0], y + h + .25, a[1]], [b[0], Y + h + .25, b[1]], .26, 0xc3c7c4); // coiled wire
    solidBox(mx, mz, e - k, .3, s.a, 'wall') } };
  mesh(inset(WALL, 8), 4, 5, L); mesh(FENCE, 3, 6);
  for (const [x, z] of [[-4308, -1841], [-3944, -1794], [-3985, -1434], [-4353, -1474], [-4346, -1676]]) { const y = elevation(x, z); block(x, y - 1, z, 3.4, 7, 3.4, WHITE, .13); block(x, y + 6, z, 4.4, 2.4, 4.4, 0x2c3f4a, .13); block(x, y + 8.4, z, 5.2, .5, 5.2, BLUE, .13); lampAt(x, y + 9.4, z); solidBox(x, z, 3.4, 3.4, .13, 'building').rise = 8 }

  // The gate for vehicles, a blue shutter in the outer face of the gatehouse.
  { const x = -3966.3, z = -1629, a = 1.7, y = elevation(-3962, -1629); block(x, y, z, 7, 5, .5, 0x1f3f6e, a); for (let k = .5; k < 5; k += .6) block(x + .1, y + k, z, 7, .1, .55, 0x2f7fc0, a); block(x + .6, y + 5, z, 9, .5, 2, BLUE, a); letters('CENTRO PENITENCIARIO', -3968.3, L + 3, -1610, .99, .13, 15, 1.5, '#1f3f6e', '#eeece4'); lampAt(x + 1, y + 5.4, z) }

  // The control tower.
  { const x = -4053, z = -1609, a = -.14 + PI / 2, u = cos(a), v = sin(a), at = (s, t) => [x + u * s - v * t, z + v * s + u * t], B = (s, t, y, l, h, w, c, g = 0) => { const p = at(s, t); block(p[0], L + y, p[1], l, h, w, c, a, g) };
    B(0, 0, -1, 6.6, 33, 6.6, WHITE); for (const t of [-3.35, 3.35]) B(0, t, 3, 1.3, 27, .1, 0x23323d); for (let k = 5; k < 30; k += 4) for (const t of [-3.42, 3.42]) B(0, t, k, 1.3, .35, .08, BLUE); // a slot of windows up two faces
    B(0, 0, 32, 8, 1, 8, BLUE); B(0, 0, 33, 9.2, 1.1, 9.2, 0x2a4c6e); B(0, 0, 34.1, 9.8, 2.6, 9.8, 0x2b3d48); for (let k = -4; k <= 4; k += 2) for (const e of [-4.95, 4.95]) { B(k, e, 34.1, .22, 2.6, .12, 0xd9dcd8); B(e, k, 34.1, .12, 2.6, .22, 0xd9dcd8) }
    B(0, 0, 36.7, 10.8, .9, 10.8, BLUE); B(0, 0, 37.6, 5, 1.6, 5, 0x39505f); for (const [s, t, h] of [[-3, 2, 6], [2.5, -2, 4], [3, 3, 3]]) { const p = at(s, t); pipe([p[0], L + 37.5, p[1]], [p[0], L + 37.5 + h, p[1]], .08, 0xd9dcd8); red(p[0], L + 38 + h, p[1]) }
    for (const t of [-4, 4]) for (const s of [-4, 4]) lampAt(at(s, t)[0], L + 33.4, at(s, t)[1]); solidBox(x, z, 6.6, 6.6, a, 'building').rise = 37 }
  // Red frames on the front of the control building, an olive and the globe of
  // the entrance court.
  for (let k = 0; k < 6; k++) { const z = -1637 + k * 6, x = -4036.4 + (z + 1637) * -.14; pipe([x, L, z], [x, L + 7.8, z], .12, 0xb23a30) } tube(-4016, L - .3, -1622, 6, 6, .7, 0xc9c4b6, 20); for (let k = 0; k < 6; k++) { const a = k * PI / 6; let q = null; for (let t = 0; t <= 16; t++) { const f = t * PI / 8, p = [-4016 + 2.6 * cos(f) * cos(a), L + 3.4 + 2.6 * sin(f), -1622 + 2.6 * cos(f) * sin(a)]; if (q) pipe(q, p, .06, 0xd9dcd8); q = p } } solidCircle(-4016, -1622, 6, 'wall');

  // Exercise yards: a screen wall across the open end of each pair of blocks,
  // and a painted court.
  for (const [ax, az, bx, bz] of [[-4169,-1789,-4151,-1787], [-4134,-1785,-4110,-1782], [-4094,-1779,-4070,-1776], [-4054,-1774,-4036,-1772], [-4019,-1770,-3993,-1767], [-4208,-1794,-4185,-1791], [-4247,-1497,-4224,-1494], [-4207,-1490,-4190,-1488], [-4174,-1485,-4150,-1483], [-4133,-1481,-4110,-1478]]) { const d = hypot(bx - ax, bz - az), a = atan2(bz - az, bx - ax), x = (ax + bx) / 2, z = (az + bz) / 2; block(x, L - .5, z, d, 5.5, .4, 0xd8d2c0, a); block(x, L + 5, z, d, .3, .6, BLUE, a); solidBox(x, z, d, .6, a, 'building').rise = 5 }
  for (const [x, z] of [[-4122, -1763], [-4122, -1711], [-4082, -1757], [-4082, -1704], [-4007, -1747], [-4006, -1697], [-4197, -1772], [-4204, -1720], [-4236, -1518], [-4230, -1566], [-4162, -1508], [-4155, -1558], [-4122, -1503], [-4115, -1552]]) {
    const a = -.13, P = (s, t) => [x + cos(a + PI / 2) * s - sin(a + PI / 2) * t, z + sin(a + PI / 2) * s + cos(a + PI / 2) * t], c = [P(-13, -7), P(13, -7), P(13, 7), P(-13, 7)], y = L + .07; face(c.map(p => [p[0], y, p[1]]), [0x9a5a48, 0x6d8a72][floor(luck(x, z) * 2)]);
    for (const [s, t, S, T] of [[-12, -6, 12, -6], [12, -6, 12, 6], [12, 6, -12, 6], [-12, 6, -12, -6], [0, -6, 0, 6]]) { const A = P(s, t), B = P(S, T); beam([A[0], y + .02, A[1]], [B[0], y + .02, B[1]], .12, 0xf1f1e8) }
    for (const s of [-12.4, 12.4]) { const p = P(s, 0), q = P(s * .9, 0); pipe([p[0], L, p[1]], [p[0], L + 3.6, p[1]], .08, GREY); block(q[0], L + 2.9, q[1], .08, 1.1, 1.7, 0xf0eee6, a + PI / 2) } }
  // The barrier, the booth and the name at the gate.
  { const x = -3926, z = -1633, y = elevation(x, z); if (open(x, z, 1.6, .4)) { block(x, y, z, 2.6, 2.8, 2.6, WHITE, .13); block(x, y + 2.8, z, 3.4, .3, 3.4, BLUE, .13); solidBox(x, z, 2.6, 2.6, .13, 'building').rise = 3 } }
  { const x = -3868, z = -1603, y = elevation(x, z); block(x, y - .5, z, 13, 2.3, .5, 0xd8d2c0, 1.7); solidBox(x, z, 13, .8, 1.7, 'wall'); letters('CENTRO PENITENCIARIO', x + .3, y + .3, z + .04, cos(1.7 - PI / 2), sin(1.7 - PI / 2), 12, 1.4, '#1f3f6e', '#e4dfd0'); letters('BOTAFUEGOS', -3885.4, elevation(-3886, -1592) + 3.3, -1586, .99, .12, 9, 1.5, '#1f3f6e') }
  for (let i = 0; i < 60; i++) { const x = -3935 + 60 * luck(i, 7), z = -1640 + 180 * luck(7, i); if (open(x, z, 2.2, 1.5) && !insideRing(x, z, WALL) && hypot(x + 3872, z + 1597) > 24 && z > -1622) tree(x, z, i % 3 ? 'pine' : 'palm', luck(x, z)) }
  for (const s of sides(PRISON).slice(1, 2)) for (let k = 20; k < s.d; k += 40) { const x = s.x + s.u * k - 4, z = s.z + s.v * k; if (open(x, z, .6, 1)) { const y = elevation(x, z); pipe([x, y, z], [x, y + 9, z], .1, GREY); lampAt(x, y + 9, z) } }
}
settle();

export { PRISON };
