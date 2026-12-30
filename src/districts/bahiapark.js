import { hub, register } from '../core/hub.js';
import { PI, abs, atan2, cos, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt } from '../scene/vegetation.js';
import { luck, paint, pathOf, roadGap, site } from './campo.js';
register({ get bahiapark() { return bahiapark } });

// The water park beside the A-7: slides, slow river, decks and straw umbrellas.
// Its pools are in canchasdatos.js. Lines and colours traced on the PNOA
// orthophoto (IGN, CC BY 4.0) in December 2026; no street goes in, so heights of
// the slides, posts and stands are approximate.
const PARK = [-1916, -441, -1868, -480, -1852, -505, -1836, -515, -1812, -526, -1790, -539, -1766, -540, -1750, -530, -1746.5, -506, -1762, -482, -1776, -444, -1789, -410, -1812, -374, -1846, -328, -1916, -324];
const SKY = 0x9fd6e6, WHITE = 0xf1efe6, BLUE = 0x2f5fae, ORANGE = 0xe08a3a, YELLOW = 0xe9cf62, NAVY = 0x35518c, RED = 0xb8543f;
const pool = (x, z, pad = 0) => { const c = hub.courtAt(x, z, pad); return c && c.kind === 'pool' ? c : null };

// Each slide: width, colours by stretch, lift over the ground at the start and
// at the end, and the line of its middle.
const SLIDES = [
  [2.6, [ORANGE, BLUE, BLUE, ORANGE, BLUE], 5, .4, [-1761, -495.1, -1785, -498.4, -1809, -501.7]],
  [1.3, [WHITE, 0x4b9a9a, WHITE, YELLOW], 6, .3, [-1757, -491.4, -1773, -493.4, -1789, -495.4, -1808, -498.2, -1829.4, -501]],
  [1.3, [YELLOW, YELLOW, WHITE], 6, .3, [-1757, -490, -1773, -492, -1789, -494, -1808, -496.8, -1827, -499.4]],
  [1.3, [NAVY], 4, .3, [-1767.5, -489.6, -1789, -492.4, -1810, -495.4]], [1.3, [YELLOW], 4, .3, [-1767.5, -488.2, -1789, -491, -1810, -494]], [1.3, [NAVY], 4, .3, [-1767.5, -486.8, -1789, -489.6, -1810, -492.6]],
  [1.8, [ORANGE, YELLOW, ORANGE, 0x2e2c2a], 7, .5, [-1770, -485.5, -1776, -481, -1783, -480, -1788, -479.6, -1791.8, -483.6, -1788.6, -488, -1784, -486.6, -1783.4, -481.6, -1788, -479.8, -1793, -484, -1799, -489.6, -1809.5, -490.4]],
  [2.2, [SKY], 5, .3, [-1814.8, -404, -1816.8, -408, -1816.3, -411, -1811.8, -414, -1810.8, -421, -1806.3, -425.7, -1805.8, -430.2, -1809.3, -432.2, -1812.3, -430.7, -1818.4, -421.1, -1821.4, -419.6, -1824.9, -421.6, -1824.9, -425.2, -1819.4, -430.2, -1819.9, -433.7, -1823.4, -435.2, -1827.4, -433.2, -1830.4, -426.2, -1834, -425.2, -1838, -429.2, -1834, -432.7, -1829.9, -429.2, -1832.5, -424.2, -1845, -417]],
  [1.4, [WHITE], 5, .3, [-1818.9, -402, -1824.4, -409, -1826.4, -416.1, -1829.4, -417.9, -1832.5, -415.6, -1830.4, -412.1, -1826.6, -414.1, -1828.4, -417.6, -1839.5, -417.1, -1841.5, -413.1, -1838.5, -410.1, -1835, -413.1, -1837.5, -417.6, -1843.5, -422.1, -1846, -426.2, -1843.5, -429.7, -1840, -427.7, -1841.5, -423.1, -1849, -420.4]],
  [1.4, [SKY], 5, .3, [-1819.9, -399.5, -1826.4, -403.5, -1833.5, -403.5, -1839, -405, -1836, -409, -1832.7, -406, -1836, -402.8, -1839.5, -405.5, -1844, -407, -1847.6, -404, -1844.5, -400.5, -1840.5, -404, -1843, -412.4]]
];
// Smooth line through the points, with the length walked.
function curve(p) {
  const out = [], n = p.length / 2, P = i => [p[2 * max(0, min(n - 1, i))], p[2 * max(0, min(n - 1, i)) + 1]]; let len = 0;
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], m = max(2, Math.round(hypot(c[0] - b[0], c[1] - b[1]) / (n > 8 ? 1.1 : 3)));
    for (let k = 0; k < m; k++) { const t = k / m, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); out.push([f(0), f(1)]) }
  }
  out.push(P(n - 1));
  return out.map((q, i) => { if (i) len += hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]); return [...q, len] })
}
const near = [];
for (const [w, tones, up, down, line] of SLIDES) {
  const c = curve(line), total = c.at(-1)[2], y0 = elevation(c[0][0], c[0][1]) + up, y1 = elevation(c.at(-1)[0], c.at(-1)[1]) + down;
  // Down all the way: evenly on the straight ones, never under the ground.
  const Y = c.map(([x, z, s]) => max(y0 + (y1 - y0) * (s / total) ** .85, elevation(x, z) + .25));
  for (let i = Y.length - 2; i >= 0; i--) Y[i] = max(Y[i], Y[i + 1]);
  const side = i => { const a = c[max(0, i - 1)], b = c[min(c.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d] };
  const S = [[-.5, .5], [-.42, .12], [-.2, -.04], [.2, -.04], [.42, .12], [.5, .5]];
  for (let from = 0; from + 1 < c.length; from += 12) {
    const to = min(c.length - 1, from + 12), m = c[(from + to) >> 1];
    site(m[0], m[1], detail => {
      for (let i = from; i < to; i++) {
        const n = side(i), q = side(i + 1), k = tones[Math.floor(c[i][2] / total * tones.length * (tones.length > 1 ? 1.999 : 1)) % tones.length];
        const at = (j, v, [u, h]) => [c[j][0] + v[0] * u * w, Y[j] + h * min(1.4, w), c[j][1] + v[1] * u * w];
        const shape = detail && !low ? S : [S[0], S[2], S[3], S[5]];
        for (let e = 0; e + 1 < shape.length; e++) quad(at(i, n, shape[e]), at(i + 1, q, shape[e]), at(i + 1, q, shape[e + 1]), at(i, n, shape[e + 1]), k, .86 + .09 * e);
        if (i % (c.length > 30 ? 5 : 2) === 0) { const g = elevation(c[i][0], c[i][1]); if (Y[i] - g > .9 && !pool(c[i][0], c[i][1])) cylinder(c[i][0], c[i][1], g - .3, .1, Y[i] - g + .25, 0xd6d8d4, detail ? 6 : 4) }
      }
    })
  }
  c.forEach(([x, z], i) => { near.push([x, z, w / 2 + 1.6]); if (i % (c.length > 30 ? 5 : 2) === 0 && Y[i] - elevation(x, z) > .9 && !pool(x, z)) solidCircle(x, z, .14, 'post') })
}

// Slow river between its little pools.
const RIVER = curve([-1754.6, -511, -1751.6, -516, -1752.6, -521, -1758, -527, -1764, -530, -1772, -531, -1781, -530, -1790, -526.5, -1794, -523.5, -1797, -515, -1798.5, -510, -1800.5, -506.6, -1808.6, -507.4]);
paint([-1812, -536, -1746, -502], 6.4, c => { c.lineCap = c.lineJoin = 'round'; for (const [w, k] of [[2.9, '#c9c2b0'], [1.9, '#7fc4dc']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); for (const [x, z] of RIVER) c.lineTo(x, z); c.stroke() } });
for (const [x, z] of RIVER) near.push([x, z, 2.4]);

// Lawn, ochre walks, red decks of the slides.
paint([-1917, -541, -1745, -323], 5.2, c => {
  c.fillStyle = '#5c7243'; c.fill(pathOf(PARK)); c.save(); c.clip(pathOf(PARK));
  c.lineJoin = c.lineCap = 'round'; const walk = (w, k, ...p) => { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() };
  walk(8, '#a8906a', -1838, -512, -1846, -494, -1862, -474, -1864, -440, -1868, -412, -1862, -392, -1864, -368, -1884, -350);
  walk(5, '#a8906a', -1866, -422, -1900, -416, -1920, -412); walk(5, '#a8906a', -1862, -392, -1838, -396, -1830, -382, -1812, -380); walk(4, '#b7a27c', -1812, -526, -1768, -538, -1750, -520, -1756, -500); walk(4, '#a8906a', -1812, -439, -1846, -434);
  walk(6, '#9d5f50', -1836, -508, -1838, -486, -1858, -470, -1859, -446); walk(9, '#9d5f50', -1806, -470, -1805, -449); walk(3, '#9d5f50', -1845, -474, -1812, -471); walk(9, '#9d5f50', -1764, -486, -1757, -484); walk(4, '#9d5f50', -1862, -418, -1852, -402, -1836, -398);
  c.restore()
});

// Umbrellas of straw in rows over a pair of loungers.
const LAWNS = [[-1845, -486, -1802, -473], [-1912, -434, -1869, -411], [-1884, -408, -1864, -384], [-1892, -366, -1869, -346], [-1802, -479, -1797, -446], [-1914, -362, -1894, -347], [-1874, -474, -1864, -450], [-1790, -472, -1781, -446]];
let shades = 0;
for (const [x0, z0, x1, z1] of LAWNS) for (let z = z0, r = 0; z <= z1; z += 3.6, r++) for (let x = x0 + (r % 2) * 1.8; x <= x1; x += 3.6) {
  const X = x + luck(x, z, 1) * .7, Z = z + luck(z, x, 2) * .7;
  if (!insideRing(X, Z, PARK) || pool(X, Z, 2) || near.some(q => abs(q[0] - X) < q[2] && abs(q[1] - Z) < q[2]) || roadGap(X, Z) < 5 || blockedAt(X, Z, .8)) continue;
  shades++; solidCircle(X, Z, .12, 'post');
  site(X, Z, detail => {
    const g = elevation(X, Z), n = detail && !low ? 8 : 5, k = luck(X, Z, 4) < .5 ? 0x8f8069 : 0x7d705e;
    cylinder(X, Z, g, .05, 2.3, 0x6b5138, 4);
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI; tri([X + cos(a) * 1.35, g + 2, Z + sin(a) * 1.35], [X + cos(b) * 1.35, g + 2, Z + sin(b) * 1.35], [X, g + 2.65, Z], k, .85 + .2 * cos(a - 1)) }
    if (detail && !low) for (const s of [-1, 1]) box(X + s * .75, g + .25, Z + .3, .6, .08, 1.8, 0xf0eee6)
  })
}

// Stands where the slides begin, the wave machine and the children's castle.
function stand(x, z, a, w, d, h, sails) {
  const c = cos(a), s = sin(a); solidBox(x, z, w, d, a, 'building').rise = h;
  site(x, z, detail => localFrame(x, z, a, () => {
    const g = min(elevation(x + w / 2 * c, z + w / 2 * s), elevation(x - w / 2 * c, z - w / 2 * s)), T = elevation(x, z) + h;
    box(0, T - .25, 0, w, .25, d, RED); for (const u of [-1, 1]) for (const v of [-1, 1]) box(u * (w / 2 - .2), g - .5, v * (d / 2 - .2), .22, T - g + .3, .22, 0xd9d4c8);
    if (h > 2) box(0, g - .5, 0, w * .7, T - g + .3, d * .6, 0xd8b06a);
    for (const v of [-1, 1]) box(0, T + .95, v * d / 2, w, .06, .06, WHITE); if (detail) for (let u = -w / 2; u <= w / 2; u += .5) for (const v of [-1, 1]) box(u, T, v * d / 2, .04, .95, .04, WHITE);
    for (let i = 0; i < sails; i++) { const u = (i - (sails - 1) / 2) * w / sails, q = w / sails / 2 - .15; quad([u - q, T + 3, -d / 2 + .3], [u + q, T + 2.5, -d / 2 + .3], [u + q, T + 3, d / 2 - .3], [u - q, T + 2.5, d / 2 - .3], 0xece6d8, 1); for (const [e, f] of [[-q, -1], [q, 1]]) cylinder(u + e, f * (d / 2 - .3), T, .05, 3, 0xd6d8d4, 4) }
  }))
}
stand(-1759, -488.4, .14, 9, 8.4, 4.4, 2); stand(-1814, -401.2, .7, 9, 6, 3.4, 3); stand(-1809.6, -458, PI / 2, 18, 5.4, 1.4, 3);
site(-1876, -333, detail => {
  const g = elevation(-1876, -333); for (const [u, v, h, k] of [[0, 0, 3.4, RED], [3.4, 1.6, 2.4, 0x3f7fb0], [-3.4, -1.2, 2.6, YELLOW]]) {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(-1876 + u + a, g, -333 + v + b, .16, h + 2, .16, 0xe8e2d2);
    box(-1876 + u, g + h - .15, -333 + v, 2.4, .15, 2.4, k); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, b = a + PI / 2, R = 1.95; tri([-1876 + u + cos(a) * R, g + h + 2, -333 + v + sin(a) * R], [-1876 + u + cos(b) * R, g + h + 2, -333 + v + sin(b) * R], [-1876 + u, g + h + 3.2, -333 + v], k, .8 + .1 * i) }
  }
  for (const [u, v, U, V, k] of [[1.2, 0, 6.6, -2.4, YELLOW], [-1.2, 1, -6, 3.6, SKY], [4.6, 1.8, 8, 3.4, ORANGE]]) { const d = hypot(U - u, V - v), n = [-(V - v) / d * .45, (U - u) / d * .45]; quad([-1876 + u + n[0], g + 2.4, -333 + v + n[1]], [-1876 + u - n[0], g + 2.4, -333 + v - n[1]], [-1876 + U - n[0], g + .3, -333 + V - n[1]], [-1876 + U + n[0], g + .3, -333 + V + n[1]], k, 1) }
});
for (const [u, v] of [[0, 0], [3.4, 1.6], [-3.4, -1.2]]) solidBox(-1876 + u, -333 + v, 2.2, 2.2, 0, 'wall');

const others = hub.keepClear;
hub.keepClear = (x, z) => x > -1917 && x < -1745 && z > -541 && z < -323 && near.some(q => abs(q[0] - x) < q[2] + 1.2 && abs(q[1] - z) < q[2] + 1.2) || !!others?.(x, z);

const bahiapark = { SLIDES, shades: () => shades };
export { bahiapark };
