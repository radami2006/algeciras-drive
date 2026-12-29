import { PI, abs, atan2, cos, hypot, junctions, min, routes, sin } from '../core/network.js';
import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { blockedAt } from '../scene/vegetation.js';
import { localFrame } from '../scene/landmarks.js';
import { nextPart, roadWidth } from '../scene/markings.js';
import { verge } from './verge.js';
import { major } from './profile.js';

// The upright signs that go with the lines on the asphalt: no entry (R-101) at
// the far end of one-way streets and speed limits (R-301) where the map gives
// one. Give-ways, stops and roundabouts have theirs in junctions.js and
// streetlife.js. Where each post stands on its verge is approximate.
const RED = 0xac2b26, WHITE = 0xf6f5eb, BACK = 0x757b7a;
const placed = new Map(), count = { entry: 0, limit: 0 };
const crowded = (x, z, r) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of placed.get(Math.floor(x / 20) + i + ',' + (Math.floor(z / 20) + j)) || []) if (hypot(p[0] - x, p[1] - z) < r) return true;
  return false
};
function claim(x, z) {
  const k = Math.floor(x / 20) + ',' + Math.floor(z / 20);
  if (!placed.has(k)) placed.set(k, []);
  placed.get(k).push([x, z])
}
function face(y, r, d, color, n) {
  for (let i = 0; i < n; i++) {
    const p = k => [r * cos(k * 2 * PI / n), y + r * sin(k * 2 * PI / n), d];
    tri([0, y, d], p(i), p(i + 1), color)
  }
}
// Digits in strokes, on a grid of 2 by 4 half cells.
const STROKES = { a: [0, 4, 2, 4], b: [2, 2, 2, 4], c: [2, 0, 2, 2], d: [0, 0, 2, 0], e: [0, 0, 0, 2], f: [0, 2, 0, 4], g: [0, 2, 2, 2] };
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function number(text, y, size, d) {
  const u = size / 4, wide = 2 * u, step = wide + size * .3, t = size * .085;
  [...text].forEach((ch, i) => {
    const X = (i - (text.length - 1) / 2) * step - wide / 2, Y = y - size / 2;
    for (const k of DIGITS[ch]) {
      const [a, b, c, e] = STROKES[k], x0 = X + a * u - t, x1 = X + c * u + t, y0 = Y + b * u - t, y1 = Y + e * u + t;
      quad([x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d], 0x17191a)
    }
  })
}
// A disc on a post, facing the traffic that heads along (u, v).
function post(x, z, u, v, draw) {
  add(x, z, detail => localFrame(x, z, atan2(u, -v), () => {
    const n = detail ? 18 : 8;
    cylinder(0, 0, 0, .045, 2.75, 0x8e918c, detail ? 6 : 4);
    face(2.45, .45, .05, BACK, n);
    // Its grey back, for whoever comes the other way.
    for (let i = 0; i < n; i++) {
      const p = k => [.45 * cos(k * 2 * PI / n), 2.45 + .45 * sin(k * 2 * PI / n), .046];
      tri([0, 2.45, .046], p(i + 1), p(i), BACK)
    }
    draw(detail, n);
    if (detail) box(0, .01, 0, .14, .12, .14, 0x636661)
  }))
}
const noEntry = (x, z, u, v) => post(x, z, u, v, (detail, n) => {
  face(2.45, .44, .06, WHITE, n);
  face(2.45, .415, .066, RED, n);
  quad([-.29, 2.38, .073], [.29, 2.38, .073], [.29, 2.52, .073], [-.29, 2.52, .073], WHITE)
});
const speedLimit = (x, z, u, v, limit) => post(x, z, u, v, (detail, n) => {
  face(2.45, .44, .06, RED, n);
  face(2.45, .335, .067, WHITE, n);
  if (detail) number(String(limit), 2.45, limit > 99 ? .24 : .32, .074)
});

// The verge on the right of whoever heads along (u, v) at t metres of a part.
function stand(s, t, u, v, side = 1) {
  const w = roadWidth(s) / 2 + .7, x = s.x + s.dx * t - v * w * side, z = s.z + s.dz * t + u * w * side;
  const p = verge(x, z, -v * side, u * side, .35, 2.5);
  // Neither far from its road nor on top of something else.
  if (!p || hypot(p.x - x, p.z - z) > 3 || blockedAt(p.x, p.z, .3) || crowded(p.x, p.z, 1.6) || abs(elevation(p.x, p.z) - elevation(s.x + s.dx * t, s.z + s.dz * t)) > 1.5) return null;
  claim(p.x, p.z);
  return p
}

const usable = r => !r.ring && !r.structure && !r.lane && !r.path?.structure && r.kind !== 'v';
for (const j of junctions.values()) {
  const arms = j.arms || [];
  if (arms.length < 3) continue;
  for (const a of arms) {
    const { s } = a, r = s.route;
    // A one-way street that arrives here is not to be entered from here.
    if (!r.oneWay || !a.end || !usable(r) || s.d < 7 || r.length < 22) continue;
    // Somebody must be able to turn into it: not where two roads just merge.
    if (!arms.some(b => b !== a && (b.end || !b.s.route.oneWay) && -b.dx * a.dx - b.dz * a.dz > -.5)) continue;
    const p = stand(s, s.d - min(a.reach + 1.4, s.d * .6), a.dx, a.dz);
    if (!p) continue;
    noEntry(p.x, p.z, a.dx, a.dz);
    count.entry++
  }
}

// One where the limit changes and a reminder every 700 metres.
for (const r of routes) {
  if (!r.limit || !usable(r) || !major(r) || !r.parts.length || r.length < 45) continue;
  for (const back of r.oneWay ? [false] : [false, true]) {
    const first = back ? r.parts.at(-1) : r.parts[0], before = nextPart(first, back)?.route;
    const same = before && before.limit === r.limit && !before.structure, from = same ? r.id * 37 % 700 : 16;
    for (let d = from; d < r.length - 25; d += 700) {
      const at = back ? r.length - d : d, s = r.parts.find(s => at >= s.start && at <= s.start + s.d);
      if (!s) continue;
      const u = back ? -s.dx : s.dx, v = back ? -s.dz : s.dz, p = stand(s, at - s.start, u, v);
      if (!p) continue;
      speedLimit(p.x, p.z, u, v, r.limit);
      count.limit++
    }
  }
}

hub.signCount = count;
