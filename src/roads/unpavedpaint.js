import { hub } from '../core/hub.js';
import { floor, key, max, min, segments } from '../core/network.js';
import { roadWidth } from '../scene/markings.js';
import { luck } from '../districts/ladera.js';
import { groundOf } from './unpaved.js';

// Beaten earth and worn concrete, painted over the carriageway after the
// asphalt. A track in the open has two ruts, a stony crown and ragged edges.
const lanes = new Map(), laid = new Map(), ends = new Map(), node = (x, z) => x.toFixed(1) + ',' + z.toFixed(1);
for (const s of segments) {
  if (s.route.structure || s.x < -4200 || s.x > 1400 || s.z < -4400 || s.z > 4400) continue;
  const kind = groundOf(s);
  if (kind) laid.set(s, kind);
  for (const k of [node(s.x, s.z), node(s.X, s.Z)]) { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(s) }
}
for (const [s, kind] of laid) {
  const earth = kind === 'earth', { dx: u, dz: v } = s, W = roadWidth(s), w = W / 2;
  // It stops at the edge of a paved street and runs on into the next stretch.
  const [cut, join] = [[s.x, s.z], [s.X, s.Z]].map(e => {
    const other = ends.get(node(...e)).filter(q => q !== s), paved = other.filter(q => !laid.has(q));
    return paved.length ? max(...paved.map(q => roadWidth(q) / 2)) : other.length ? -.01 : 0
  });
  const from = max(0, cut), to = s.d - max(0, join);
  if (to - from < .5) continue;
  const P = (t, o) => [s.x + u * t - v * o, s.z + v * t + u * o];
  const line = (c, o, wide, ink) => { c.lineWidth = wide; c.strokeStyle = ink; c.beginPath(); c.moveTo(...P(from, o)); c.lineTo(...P(to, o)); c.stroke() };
  const caps = (c, r, ink) => { c.fillStyle = ink; for (const [bend, t] of [[cut, 0], [join, s.d]]) if (bend < 0) { c.beginPath(); c.arc(...P(t, 0), r, 0, 7); c.fill() } };
  // Each layer goes under the next one of every stretch, so bends join.
  const base = c => {
    // A neutral grey: the ground shader takes a warmer one for paving stones.
    const ink = earth ? '#b59e7b' : '#a9a9a7';
    line(c, 0, W + (earth ? .3 : 0), ink); caps(c, w, ink)
  };
  const bed = earth && (c => { line(c, 0, W * .74, '#c2aa84'); caps(c, W * .37, '#c2aa84') });
  const wear = c => {
    if (earth) {
      for (const o of [-.85, .85]) line(c, o, .7, '#d0b88d');
      line(c, 0, .5, '#ae9775')
    } else line(c, 0, .06, '#8b867b');
    for (let t = from + 1.5, i = 0; t < to - .5; t += earth ? 2.3 : 5, i++) {
      const o = (luck(s.x + i, s.z, 5) - .5) * W * .8, r = .3 + luck(s.z, s.x + i, 7) * .9;
      c.fillStyle = earth ? (i % 3 ? '#a9936f' : '#d4bd90') : '#98989688';
      c.beginPath(); c.ellipse(...P(t, o), r, r * .55, i, 0, 7); c.fill();
      if (earth) {
        // Grass and dust eat into both edges.
        for (const e of [-1, 1]) {
          const k = luck(s.x + i * 3, s.z + e, 9);
          if (k > .62) continue;
          c.fillStyle = k < .3 ? '#8f8a5a' : '#a8926e';
          c.beginPath(); c.ellipse(...P(t + k * 2, e * (w - .1)), .5 + k * 1.2, .3 + k * .5, Math.atan2(v, u), 0, 7); c.fill()
        }
      } else { c.lineWidth = .06; c.strokeStyle = '#8b867b'; c.beginPath(); c.moveTo(...P(t, w)); c.lineTo(...P(t, -w)); c.stroke() }
    }
  };
  for (let i = floor((min(s.x, s.X) - w) / 120); i <= floor((max(s.x, s.X) + w) / 120); i++) for (let j = floor((min(s.z, s.Z) - w) / 120); j <= floor((max(s.z, s.Z) + w) / 120); j++) {
    const k = key(i * 120 + 1, j * 120 + 1);
    if (!lanes.has(k)) lanes.set(k, []);
    lanes.get(k).push([base, bed, wear])
  }
}
// After the asphalt, which world.js lays over every carriageway.
const finish = hub.finishRinconcillo;
hub.finishRinconcillo = (c, x, z, detail) => {
  finish?.(c, x, z, detail);
  const here = lanes.get(key(x, z));
  if (!here) return;
  c.save(); c.setLineDash([]); c.lineCap = 'butt';
  for (let k = 0; k < (detail ? 3 : 2); k++) for (const q of here) if (q[k]) q[k](c);
  c.restore()
};
