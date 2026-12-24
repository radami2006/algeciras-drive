import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T } from '../scene/world.js';
import { bays } from './aparcanorte.js';
import { luck, open, roadGap, tree } from './campo.js';
import { edgesOf } from './comercios.js';
import { GREY, along, block, claim, clear, dim, face, lampAt, letters, nave, pipe, settle, tube, yard } from './naves.js';

// The water park beside the A-7 and the covered water tank next to it. Pools
// follow OpenStreetMap; slides, buildings, shades and the car park were read
// from the PNOA orthophoto. Heights of towers are approximate and the name on
// the gate is invented.
const RINGS = {
  waves: [-1850,-473,-1837,-468,-1818,-469,-1815,-449,-1827,-447,-1841,-441,-1850,-436,-1854,-445,-1856,-462,-1855,-472],
  splash: [-1814,-482,-1812,-495,-1809,-512,-1813,-515,-1817,-514,-1825,-510,-1829,-506,-1832,-499,-1833,-493,-1832,-488,-1829,-485],
  small: [-1908,-380,-1897,-379,-1896,-374,-1897,-368,-1900,-363,-1902,-362,-1905,-363,-1907,-365,-1909,-369,-1909,-376],
  lagoon: [-1914,-384,-1899,-383,-1889,-381,-1887,-385,-1890,-395,-1891,-402,-1893,-405,-1897,-407,-1901,-408,-1907,-406,-1910,-401,-1914,-391,-1915,-388],
  snakes: [-1851,-425,-1845,-413,-1844,-412,-1848,-410,-1854,-407,-1859,-407,-1861,-409,-1862,-412,-1861,-415,-1858,-420],
  children: [-1887,-332,-1885,-336,-1879,-340,-1872,-341,-1868,-338,-1868,-331,-1874,-326,-1882,-326,-1886,-329]
};
const PLOT = [-1892,-470,-1909,-445,-1903,-439,-1931,-407,-1939,-397,-1941,-385,-1939,-378,-1890,-314,-1881,-306,-1868,-311,-1856,-320,-1838,-342,-1797,-385,-1793,-395,-1786,-420,-1774,-449,-1754,-486,-1746,-499,-1744,-514,-1752,-530,-1765,-539,-1780,-539,-1844,-513,-1850,-508,-1858,-512];
const WATER = 0x3fa9d6, RIM = 0xe6e2d6, TILE = 0xa8583a, PALEBLUE = 0x9fd6e4, WHITE = 0xf1efe6, pools = Object.values(RINGS);
const pairs = p => { const out = []; for (let i = 0; i < p.length; i += 2) out.push(new T.Vector2(p[i], p[i + 1])); return out };
const sheetAt = (p, y, c) => { const r = pairs(p); for (const t of T.ShapeUtils.triangulateShape(r, [])) face(t.map(i => [r[i].x, y, r[i].y]), c) };
const wider = (p, k) => { const { x, z } = dim(p); return p.map((v, i) => { const c = i % 2 ? z : x, o = i % 2 ? p[i - 1] - x : p[i + 1] - z, d = hypot(v - c, o); return v + (v - c) / d * k }) };
const inPlot = (x, z) => insideRing(x, z, PLOT);

// ------------------------------------------------------------------- the ground
yard(PLOT, '#8a9a62', 2.2);
for (const p of [
  [-1893,-466,-1862,-500,-1845,-512,-1826,-516,-1838,-505,-1840,-482,-1864,-478,-1860,-440,-1866,-428,-1862,-404,-1884,-372,-1880,-352,-1858,-332,-1846,-346,-1872,-372,-1864,-392,-1844,-404,-1866,-404,-1872,-420,-1888,-424,-1910,-444],
  [-1915,-414,-1901,-418,-1887,-413,-1880,-394,-1882,-370,-1894,-357,-1906,-356,-1917,-366,-1921,-388],
  [-1852,-342,-1822,-374,-1800,-384,-1797,-392,-1822,-386,-1846,-376,-1862,-392,-1872,-376,-1858,-352]]) yard(p, '#c3a16b', 2.3);

const level = new Map();
for (const [name, p] of Object.entries(RINGS)) {
  const y = max(...pairs(p).map(q => elevation(q.x, q.y))) + .16, edge = wider(p, 2.4); level.set(name, y);
  yard(edge, '#d9d4c6', 2.4);
  for (const e of edgesOf(edge)) face([[e.x, elevation(e.x, e.z) - .4, e.z], [e.X, elevation(e.X, e.Z) - .4, e.Z], [e.X, y + .1, e.Z], [e.x, y + .1, e.z]], RIM);
  const a = pairs(edge), b = pairs(p); for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; face([[a[i].x, y + .1, a[i].y], [a[j].x, y + .1, a[j].y], [b[j].x, y + .1, b[j].y], [b[i].x, y + .1, b[i].y]], RIM) }
  sheetAt(p, y, WATER); sheetAt(wider(p, -4), y + .02, 0x2f93c6);
  localObstacle(p, 'wall', .4)
}

// ------------------------------------------------------------------- the slides
// A chute of five sides, open above, through points [x, z, height above sea].
function chute(points, w, c, { legs = 9, closed = 0, deep = .55 } = {}) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z, y]) => new T.Vector3(x, y, z)), false, 'centripetal'), L = curve.getLength(), n = Math.round(L / (low ? 4.2 : 2.4)), P = curve.getSpacedPoints(n);
  const cut = i => { const a = P[max(0, i - 1)], b = P[min(n, i + 1)], d = hypot(b.x - a.x, b.z - a.z) || 1, u = (b.z - a.z) / d * w / 2, v = -(b.x - a.x) / d * w / 2, { x, y, z } = P[i]; return [[-1, deep], [-.6, .06], [.6, .06], [1, deep], ...(closed ? [[.6, 1.3], [-.6, 1.3]] : [])].map(([s, h]) => [x + u * s, y + h, z + v * s]) };
  let last = cut(0);
  for (let i = 1; i <= n; i++) { const next = cut(i), m = last.length; for (let k = 0; k < (closed ? m : m - 1); k++) face([last[k], last[(k + 1) % m], next[(k + 1) % m], next[k]], k === 1 ? (closed ? c : 0xcfeaf2) : c); last = next }
  for (let s = legs / 2; s < L; s += legs) { const { x, y, z } = curve.getPointAt(s / L), g = elevation(x, z); if (y - g > 1.2 && !pools.some(p => insideRing(x, z, p))) { pipe([x, g - .3, z], [x, y, z], .13, 0x9fb3b8); if (y - g < 5) solidCircle(x, z, .2, 'post') } }
}
function tower(x, z, a, w, d, y, roof) {
  const u = cos(a), v = sin(a), P = (s, t) => [x + u * s - v * t, z + v * s + u * t], g = elevation(x, z);
  for (const s of [-w / 2, 0, w / 2]) for (const t of [-d / 2, d / 2]) { const q = P(s, t); pipe([q[0], elevation(...q) - .5, q[1]], [q[0], roof ? y + 3.4 : y + 1, q[1]], .16, 0xd8d4c8) }
  block(x, y - .3, z, w + .6, .3, d + .6, 0xb98a5a, a); for (const t of [-d / 2, d / 2]) { const q = P(0, t); for (const h of [.5, 1]) block(q[0], y + h, q[1], w, .07, .07, WHITE, a) }
  if (roof) { const k = y + 3.4, r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(i * (w / 2 + .7), j * (d / 2 + .7))); for (let i = 0; i < 4; i++) face([[r[i][0], k, r[i][1]], [r[(i + 1) % 4][0], k, r[(i + 1) % 4][1]], [x, k + 1.8, z]], roof) }
  // The way up, on the side away from the pools.
  const n = max(4, Math.round((y - g) / .5)), s0 = w / 2 + .3; for (let i = 0; i < n; i++) { const q = P(s0 + (n - i) * .42, 0), h = g + (y - g) * (i + 1) / n; block(q[0], h - .16, q[1], .5, .16, 1.8, 0xb98a5a, a) }
  solidBox(x, z, w, d, a, 'building').rise = y - g
}
{ // The long straight lanes over the ring road, into the splash pool.
  const y = level.get('splash') + .1, top = 56.5; tower(-1759, -492.5, .08, 6, 13, top, 0xefe9da);
  for (const [t, c, k] of [[-498.4, 0x1f63b4, 1], [-496.4, 0xe0762a, 1]]) chute([[-1762, t, top], [-1775, t - 1, 51], [-1786, t - 2, 49.6], [-1798, t - 3, 45.6], [-1811, t - 4, y + .7], [-1816, t - 4.3, y + .2]], 1.7, c, { closed: k });
  [0xe8c63a, WHITE, 0xe8c63a, WHITE].forEach((c, i) => { const t = -493 + i * 1.7; chute([[-1762, t, top], [-1774, t - .9, 52.4], [-1785, t - 1.8, 49.9], [-1797, t - 2.8, 46.2], [-1809, t - 4.2, y + 1], [-1819, t - 5, y + .25], [-1830, t - 5.8, y + .15]], 1.7, c, { legs: i % 2 ? 11 : 99 }) });
  chute([[-1764, -486, 54.4], [-1772, -485, 53.4], [-1780, -482, 52.2], [-1788, -479, 51], [-1794, -482, 50], [-1791, -487.5, 49], [-1785, -487, 48.2], [-1784, -481.5, 47.4], [-1790, -479.5, 46.4], [-1799, -485, 45.3], [-1808, -489.5, y + .9], [-1814, -490.6, y + .2]], 2, 0xe0701c)
}
{ // Three snakes from one tower, turning over the trees.
  const y = level.get('snakes') + .1, top = 58; tower(-1814.5, -399, .62, 11, 5, top, 0xa8583a);
  chute([[-1817, -403, top], [-1819.5, -409, 57], [-1813, -416, 56], [-1814.5, -424.5, 55], [-1807, -430, 54.2], [-1809, -434, 53.6], [-1817, -431.5, 52.8], [-1819, -423, 52], [-1825, -421.5, 51.2], [-1827, -426.5, 50.5], [-1820.5, -432, 49.6], [-1824, -435.6, 49], [-1830, -432, 48.2], [-1832.5, -425.5, 47.6], [-1839, -426, 47], [-1838.5, -432, 46.4], [-1833, -432, 45.9], [-1834, -424.5, 45.3], [-1841, -420, 44.6], [-1848, -416.6, y + .2]], 2.3, PALEBLUE);
  chute([[-1820.5, -400.5, top], [-1826, -408, 56.4], [-1829, -417, 55], [-1834, -418, 54.2], [-1833, -412, 53.4], [-1828.8, -413, 52.6], [-1830.6, -418, 51.8], [-1839, -418.8, 50.8], [-1843, -414.5, 50], [-1839, -410.4, 49.2], [-1837, -415, 48.4], [-1843, -421.2, 47.4], [-1847.4, -426.4, 46.8], [-1845.6, -429.7, 46.3], [-1841.5, -427, 45.8], [-1843.4, -422, 45], [-1850, -419, y + .2]], 1.8, WHITE);
  chute([[-1823, -398, top - 1], [-1833, -405, 55], [-1839, -403.4, 53.6], [-1840, -408.4, 52.4], [-1835, -407, 51.2], [-1837.6, -403.2, 50], [-1845, -401.8, 48.4], [-1848.5, -404.4, 47], [-1846.6, -407.8, 45.8], [-1843, -405.2, 45], [-1846.6, -401.4, 44.4], [-1851, -404, 43.8], [-1852.4, -409.4, y + .2]], 1.8, PALEBLUE)
}
{ // The rapids: basins on the terrace, one below another.
  const run = [[-1757, -508.6, 5], [-1754, -520, 1.6], [-1761, -528.5, 1.6], [-1766.5, -530.6, 4.6], [-1774, -531.4, 1.6], [-1783, -530.6, 4.6], [-1790, -528, 1.6], [-1796, -524.4, 4], [-1799, -516.6, 1.6], [-1800.6, -511, 4.4], [-1807, -506.6, 1.6]];
  let y = max(...run.slice(0, 3).map(([x, z]) => elevation(x, z))) + .5; run.forEach(([x, z, r], i) => {
    const g = elevation(x, z); y = min(y, g + .5) - .02; if (r > 3) { tube(x, g - 1, z, r + .7, r + .5, y - g + 1.25, 0xc9b48c, 14); tube(x, y + .1, z, r, r, .18, 0x8fd3d6, 14); solidCircle(x, z, r * .9, 'wall') }
    if (i) { const [X, Z, , Y] = run[i - 1], d = hypot(X - x, Z - z), a = atan2(z - Z, x - X); for (const s of [.25, .75]) block(X + (x - X) * s, min(Y, elevation(X + (x - X) * s, Z + (z - Z) * s) + .6) - .7, Z + (z - Z) * s, d / 2 + .3, .75, 2.6, 0x5fb9dd, a) } run[i][3] = y })
}
{ // Low lanes on mats and the wooden castle of the children's pool.
  const y = level.get('children'); for (const [i, c] of [0x3f9fd6, 0x55b77a, 0xe8c63a, 0x3f9fd6].entries()) chute([[-1897.6 + i * 1.7, -328, 46.4], [-1897.6 + i * 1.7, -335, 44.6], [-1897.6 + i * 1.7, -344, 42.6]], 1.7, c, { legs: 99 }); tower(-1895, -326.4, 0, 7, 3, 46.4, 0xe0762a);
  for (const [s, t, h, c] of [[-1879, -334, 3.2, 0xb3452f], [-1874.6, -333, 4, 0xe8a63a], [-1877, -330, 2.4, 0x3f8f5f]]) { for (const i of [-1.2, 1.2]) for (const j of [-1.2, 1.2]) block(s + i, y, t + j, .22, h + 2, .22, 0x9b6a3c); block(s, y + h - .8, t, 2.9, .2, 2.9, 0x9b6a3c); tube(s, y + h + 1.6, t, 2.3, .05, 1.6, c, 4) }
  chute([[-1880.6, -334.6, y + 2.4], [-1883, -335, y + 1.2], [-1884.6, -334, y + .1]], 1.1, 0xe8c63a, { legs: 99 }); chute([[-1873, -332, y + 3.2], [-1870.4, -334.6, y + 1.6], [-1870.8, -337, y + .1]], 1.1, 0x3f9fd6, { legs: 99 })
}

// ---------------------------------------------------------------- the buildings
const roofed = (x, z, h, wall, tile, rise = 2.6) => { // hipped over the mapped plan
  let p = null, near = 12; for (const [, q] of buildings) { const c = dim(q), d = hypot(c.x - x, c.z - z); if (d < near) { near = d; p = q } } if (!p) return null;
  claim(p, h); const { level: L, top } = nave(p, h, { wall, roof: tile, trim: 0xe9e2d0, plinth: null, skin: 0, bay: 0, panes: false, doors: false }), c = dim(p), r = pairs(wider(p, 1.1));
  if (rise) r.forEach((q, i) => { const s = r[(i + 1) % r.length], In = v => [c.x + (v.x - c.x) * .16, top + rise, c.z + (v.y - c.z) * .16]; face([[q.x, top + .3, q.y], [s.x, top + .3, s.y], In(s), In(q)], tile) });
  for (const e of edgesOf(p)) if (e.d > 4) { const g = max(L, elevation(...e.at(e.d / 2, 1))); for (let s = 1.6; s < e.d - 1; s += 3.4) { const q = e.at(s, .1); block(q[0], g, q[1], 2, 2.4, .1, 0x3d4a50, e.a, luck(s, x) < .3 ? .5 : 0) } }
  return p
};
roofed(-1888, -445, 4.4, 0xe9dcc0, TILE, 4); roofed(-1857, -497, 4, 0xefe6d0, TILE, 1.6); roofed(-1807, -460, 3.4, 0xb8573d, 0xa9482f, 0); roofed(-1855, -350, 4, 0xefe6d0, TILE, 1.8); roofed(-1829, -364, 3.4, 0xefe6d0, 0x8a5a3c, 1.4);
{ // The way in, between two white pillars, by the car park.
  const x = -1800, z = -384, a = .82, y = elevation(x, z), u = cos(a), v = sin(a); for (const s of [-5.5, 5.5]) { block(x + u * s, y - .4, z + v * s, 1.4, 6.4, 1.4, WHITE, a); solidBox(x + u * s, z + v * s, 1.4, 1.4, a, 'wall') }
  block(x, y + 4.4, z, 14, 2, .8, 0x1f63b4, a); for (const f of [-1, 1]) letters('AQUA LEVANTE', x - v * .44 * f, y + 4.6, z + u * .44 * f, -v * f, u * f, 11, 1.5, '#ffffff'); for (const s of [-3, 3]) lampAt(x + u * s, y + 4.1, z + v * s)
}

// --------------------------------------------- thatched shades, trees and fence
const wet = (x, z, r) => pools.some(p => { const c = dim(p); return hypot(x - c.x, z - c.z) < Math.sqrt(p.length ? 900 : 0) + r && (insideRing(x, z, p) || edgesOf(p).some(e => { const t = max(0, min(e.d, (x - e.x) * cos(e.a) + (z - e.z) * sin(e.a))); return hypot(x - e.x - cos(e.a) * t, z - e.z - sin(e.a) * t) < r })) });
const MEADOWS = [[-1938,-396,-1915,-416,-1890,-416,-1868,-414,-1864,-404,-1878,-392,-1882,-366,-1872,-348,-1884,-342,-1893,-346,-1900,-350,-1921,-372], [-1850,-485,-1836,-478,-1814,-478,-1800,-480,-1800,-446,-1812,-447,-1813,-472,-1838,-471], [-1888,-476,-1868,-492,-1862,-470,-1868,-458,-1880,-468], [-1892,-346,-1866,-344,-1858,-332,-1864,-322,-1888,-322]];
const step = low ? 5.4 : 4; let shades = 0;
for (const p of MEADOWS) { const xs = p.filter((_, i) => !(i % 2)), zs = p.filter((_, i) => i % 2); for (let z = min(...zs), k = 0; z < max(...zs); z += step * .9, k++) for (let x = min(...xs) + (k % 2) * step / 2; x < max(...xs); x += step) {
  const X = x + luck(x, z) * .8, Z = z + luck(z, x) * .8, c = hypot((X + 1901) / 19, (Z + 386) / 27); if (!insideRing(X, Z, p) || c > .92 && c < 1.12 || !open(X, Z, 1.5, 2) || wet(X, Z, 3.4)) continue;
  const y = elevation(X, Z); shades++; block(X, y - .2, Z, .12, 2.4, .12, 0x7d5a3a); const n = 6; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = a + 2 * PI / n; face([[X + 1.5 * cos(a), y + 2, Z + 1.5 * sin(a)], [X + 1.5 * cos(b), y + 2, Z + 1.5 * sin(b)], [X, y + 2.85, Z]], luck(X, Z) < .5 ? 0x9a8462 : 0x8b7757) }
  if (!low && luck(X, Z + 9) < .4) block(X + 1.7, y, Z, .7, .35, 1.9, luck(Z, X) < .5 ? 0xf1efe6 : 0xe8c63a, luck(X, 3) * 3)
} }
for (const e of edgesOf(PLOT)) { // hedge and palms round the plot, open at the gate
  for (let s = 0; s < e.d; s += 6) { const S = min(e.d, s + 6), A = e.at(s, -.8), B = e.at(S, -.8), m = e.at((s + S) / 2, -.8); if (hypot(m[0] + 1800, m[1] + 384) < 11 || roadGap(...m) < .5) continue; const h = 1.9, O = .5; for (const r of [-O, O]) { const a = e.at(s, -.8 + r), b = e.at(S, -.8 + r); face([[a[0], elevation(...a) - .4, a[1]], [b[0], elevation(...b) - .4, b[1]], [b[0], elevation(...B) + h, b[1]], [a[0], elevation(...A) + h, a[1]]], 0x4a6237) } const a = e.at(s, -.8 - O), b = e.at(S, -.8 - O), c = e.at(S, -.8 + O), d = e.at(s, -.8 + O); face([[a[0], elevation(...A) + h, a[1]], [b[0], elevation(...B) + h, b[1]], [c[0], elevation(...B) + h, c[1]], [d[0], elevation(...A) + h, d[1]]], 0x5b7544); solidBox(...m, S - s, 1, e.a, 'wall').rise = 1.9 }
  for (let s = 5; s < e.d; s += low ? 26 : 13) { const m = e.at(s, -5 - 4 * luck(s, e.x)); if (inPlot(...m) && open(m[0], m[1], 1, 2) && !wet(...m, 4)) tree(m[0], m[1], luck(e.x, s) < .55 ? 'pine' : 'palm', luck(s, e.z)) }
}
for (const [x, z] of [[-1776,-516],[-1784,-519],[-1772,-522],[-1788,-512],[-1822,-438],[-1809,-440],[-1829,-409],[-1808,-412],[-1836,-389],[-1818,-388],[-1844,-384],[-1866,-448],[-1862,-484]]) if (open(x, z, .8, 1) && !wet(x, z, 3)) tree(x, z, luck(x, z) < .5 ? 'palm' : 'grove', luck(z, x));

// ----------------------------------------------- the car park and the water tank
const near = (x, z, r) => { let best = null; for (const [, q] of buildings) { const c = dim(q), d = hypot(c.x - x, c.z - z); if (d < r && c.area > 90) { r = d; best = q } } return best };
{
  const lot = near(-1797, -330, 14); if (lot) { clear(lot); yard(lot, '#6e6e6c', 1.4) }
  for (const q of [[-1760, -371]]) { const p = near(...q, 12); if (p) { clear(p); yard(p, '#6e6e6c', 1.4) } }
  const roof = near(-1836, -338, 8), a = atan2(-324.9 + 352.9, -1847.9 + 1821.9); if (roof) clear(roof);
  // A long shade of solar panels over the first two rows.
  { const x = -1834, z = -338, L = 42, W = 7.5, u = cos(a), v = sin(a), P = (s, t, h) => [x + u * s - v * t, elevation(x, z) + h, z + v * s + u * t]; for (const [k, c] of [[0, 0x26344e], [-.12, 0xd9dcd8]]) face([P(-L / 2, -W / 2, 3.1 + k), P(L / 2, -W / 2, 3.1 + k), P(L / 2, W / 2, 3.9 + k), P(-L / 2, W / 2, 3.9 + k)], c); for (let s = -L / 2; s <= L / 2; s += 2.1) { const A = P(s, -W / 2, 3.14), B = P(s, W / 2, 3.94); block((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - .02, (A[2] + B[2]) / 2, .06, .05, W * .99, 0x9fb0b8, a) } for (let s = -L / 2 + 3; s < L / 2; s += 9) { const q = P(s, 0, 0); pipe([q[0], q[1] - .5, q[2]], [q[0], q[1] + 3.4, q[2]], .14, 0xd9dcd8); solidBox(q[0], q[2], .4, .4, a, 'post') } }
  for (const [x, z, a] of bays) { const c = cos(a), e = sin(a), X = x + c * 1.35, Z = z + e * 1.35, f = 2.4, w = .06; yard([X - e * f - c * w, Z + c * f - e * w, X + e * f - c * w, Z - c * f - e * w, X + e * f + c * w, Z - c * f + e * w, X - e * f + c * w, Z + c * f + e * w], '#dcdad0', 2.5) }
}
{ // Covered tank of the water company: a slab in bays on a low concrete wall.
  const p = near(-1694, -444, 14); if (p) {
    claim(p, 3.4); const { top } = nave(p, 3.2, { wall: 0xb9b5a8, roof: 0x9a978d, trim: 0xa9a598, plinth: null, skin: 0, bay: 0, panes: false, doors: false }), c = dim(p), a = along(p), u = cos(a), v = sin(a);
    for (const [n, k] of [[60, 0], [60, 1]]) for (let s = -n; s <= n; s += 5) { let A = null, B = null; for (let t = -70; t <= 70; t += 2) { const q = k ? [c.x + u * t - v * s, c.z + v * t + u * s] : [c.x + u * s - v * t, c.z + v * s + u * t]; if (insideRing(...q, p)) { A ||= q; B = q } } if (A && !(k && low)) { const d = hypot(B[0] - A[0], B[1] - A[1]); block((A[0] + B[0]) / 2, top, (A[1] + B[1]) / 2, k ? d : .35, .14, k ? .35 : d, 0x86837a, a) } }
    for (const [s, t] of [[-20, 30], [18, -34], [22, 28]]) { const q = [c.x + u * s - v * t, c.z + v * s + u * t]; if (insideRing(...q, p)) tube(q[0], top, q[1], .7, .7, 1.2, GREY, 8) }
  }
}
settle();
if (!shades) console.warn('No shades in the water park');
