import { cos, sin } from '../core/network.js';
import { quad, tri } from '../scene/world.js';
import { site } from './campo.js';

// Pieces lit like the houses beside them: the solids of naves.js take more of
// the blue of the sky, which shows on a white wall. They are drawn with the
// square of the map where light() puts them, so they are for small buildings.
export function lit() {
  const bag = [], warm = (points, c) => bag.push([points, c]);
  // Block w by d and h high on (x, y, z), turned by a.
  const slab = (x, y, z, w, h, d, c, a = 0) => {
    const P = (i, j, k) => [x + i * w / 2 * cos(a) - j * d / 2 * sin(a), y + k * h, z + i * w / 2 * sin(a) + j * d / 2 * cos(a)], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    q.forEach(([i, j], n) => { const [I, J] = q[(n + 1) % 4]; warm([P(i, j, 0), P(I, J, 0), P(I, J, 1), P(i, j, 1)], c) });
    warm(q.map(([i, j]) => P(i, j, 1)), c)
  };
  // Outer walls of a plan between two heights, r metres out of it.
  const walls = (sides, y, Y, c, r = .05) => { for (const s of sides) { const [a, b] = [s.A, s.B].map(p => [p[0] + s.o[0] * r, p[1] + s.o[1] * r]); warm([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]]], c) } };
  const light = (x, z) => { if (bag.length) site(x, z, () => { for (const [p, c] of bag) for (let i = 2; i < p.length; i += 2) p[i + 1] ? quad(p[0], p[i - 1], p[i], p[i + 1], c) : tri(p[0], p[i - 1], p[i], c) }) };
  return { warm, slab, walls, light }
}
