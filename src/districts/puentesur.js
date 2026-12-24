import { elevation } from '../core/terrain.js';
import { atan2, cos, hypot, max, sin } from '../core/network.js';
import { passages } from '../core/roadworks.js';
import { low } from '../core/graphics.js';
import { solidBox } from '../core/roam.js';
import { quad } from '../scene/world.js';
import { deck } from '../roads/accesosur.js';
import { lampAt, beam, block, face, letters, settle } from './naves.js';
import { site } from './campo.js';

// What the bridge of the N-350 over the railway shows besides its slab:
// girders, two piers, abutments with wing walls, and on the eastern side the
// footway and the green cycle track with their blue railing. Widths come from
// the PNOA orthophoto; girders, piers and heights are estimated.
const track = passages.get(deck.id), CONCRETE = 0xb4b0a5, DARK = 0x97948b, BLUE = 0x3f6f9d;
if (track) {
  track.viaduct = true; // its own piers, clear of the rails and the loop road
  const nodes = track.nodes, L = track.length, w = track.half, p0 = nodes[0], p1 = nodes.at(-1);
  const dx = (p1.x - p0.x) / L, dz = (p1.z - p0.z) / L, a = atan2(dz, dx);
  // East is on the left of the direction of the nodes (southwards).
  const east = p0.u * 1 > 0 ? 1 : -1;
  const Y = s => { const i = Math.min(nodes.length - 2, Math.max(0, nodes.findLastIndex(n => n.s <= s))), q = nodes[i], r = nodes[i + 1], t = (s - q.s) / (r.s - q.s); return q.y + (r.y - q.y) * t + .05 };
  const P = (s, r, y = 0) => [p0.x + dx * s + p0.u * r * east, Y(s) + y, p0.z + dz * s + p0.v * r * east];
  const strip = (s, S, r, R, y, c, q = y) => quad(P(s, r, y), P(S, r, y), P(S, R, q), P(s, R, q), c);
  const n = 9, step = L / n;
  for (let i = 0; i < n; i++) {
    const s = i * step, S = s + step, m = P(s + step / 2, 0);
    site(m[0], m[2], () => {
      // Footway and cycle track, a kerb above the traffic.
      strip(s, S, w - 3.9, w - 3.9, 0, 0xc9c4b6, .17);
      strip(s, S, w - 3.9, w - 3.6, .17, 0xd8d4c7);
      strip(s, S, w - 3.6, w - 1.7, .17, 0x4f7d5c);
      strip(s, S, w - 1.7, w - .38, .17, 0xb9b3a5);
      if (!low && i % 2) strip(s + 1, s + 3.2, w - 2.7, w - 2.6, .185, 0xe9e6da);
      // White edges and a broken line between the two directions.
      strip(s, S, -w + 1.5, -w + 1.62, .018, 0xecebdd); strip(s, S, w - 4.65, w - 4.53, .018, 0xecebdd);
      strip(s, S, -1.72, -1.6, .018, 0xecebdd); strip(s, S, -1.42, -1.3, .018, 0xecebdd);
      // Girders.
      for (const r of low ? [-5.6, 5.6] : [-5.6, -1.9, 1.9, 5.6]) {
        const q = (k, y, o) => P(k, r + o, y);
        for (const o of [-.35, .35]) quad(q(s, -1.35, o), q(S, -1.35, o), q(S, -.7, o), q(s, -.7, o), 0x9b9a92);
        quad(q(s, -1.35, -.35), q(S, -1.35, -.35), q(S, -1.35, .35), q(s, -1.35, .35), 0x7c7b75)
      }
    });
    // Railings: blue bars on the side of the footway, a tube on the other.
    for (const [r, h, c] of [[w - .1, 1.75, BLUE], [-w + .1, 1.15, 0x8b9698]]) {
      const bars = r > 0 && !low ? 5 : 1;
      for (let k = 0; k < bars; k++) { const q = P(s + step * k / bars, r); block(q[0], q[1] + .74, q[2], .07, h - .74, .07, c, a) }
      for (const y of r > 0 ? [1.05, 1.4, h] : [h]) beam(P(s, r, y), P(S, r, y), .07, c)
    }
  }
  // Two piers of three columns under a cross beam, either side of the rails.
  for (const s of [track.start + 17.5, track.end - 6.5]) {
    const c = P(s, 0);
    block(c[0], c[1] - 2.15, c[2], 1.3, .8, w * 1.85, CONCRETE, a);
    for (const r of [-4.6, 0, 4.6]) { const q = P(s, r), g = elevation(q[0], q[2]); block(q[0], g - .4, q[2], .95, q[1] - 2.1 - g + .4, .95, CONCRETE, a); solidBox(q[0], q[2], .95, .95, a, 'wall'); (track.columns ||= []).push({ x: q[0], z: q[2], dx: cos(a), dz: sin(a), l: .5, w: .5, top: q[1] - 1.35 }) }
  }
  // Abutments: a wall across, and wings that follow the slope of the bank.
  for (const [s, o] of [[track.start, 1], [track.end, -1]]) {
    const c = P(s + o * .5, 0); block(c[0], c[1] - 5.2, c[2], 1, 4.5, w * 2 + .6, DARK, a);
    for (const e of [-1, 1]) {
      const A = P(s, e * (w + .1)), B = P(s, e * (w + 6.4)), ground = q => max(0, elevation(q[0], q[2]) - 1);
      face([[A[0], ground(A), A[2]], [B[0], ground(B), B[2]], [B[0], elevation(B[0], B[2]) + .5, B[2]], [A[0], A[1] + .1, A[2]]], CONCRETE)
    }
  }
  for (const s of [13, 31, 49]) { const q = P(s, -w + .55); lampAt(q[0], q[1] - .1, q[2]) }
  settle()
}
