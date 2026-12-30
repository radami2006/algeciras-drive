import { hypot, routes } from '../core/network.js';
import { VIAS } from '../data/gibraltarvias.js';
import { transport } from '../data/transport.js';
import { urbanData } from '../data/urban.js';

// The streets of data/gibraltarvias.js, as the other tables describe theirs:
// direction and lanes, and one entry of transport.spans for each tunnel.
// repairs.js reads this before it settles the ground.
const first = routes.findIndex(r => r.parts.length && r.name === VIAS[0][0] && r.parts[0].x === VIAS[0][2][0] && r.parts[0].z === VIAS[0][2][1]);
VIAS.forEach(([name, , xy, one, lanes, tunnel], i) => {
  const id = first + i;
  urbanData.ways[id] = one ? 16 | lanes : 1;
  if (!tunnel) return;
  const [half, from, to, floor] = tunnel, s = [0];
  for (let k = 2; k < xy.length; k += 2) s.push(s.at(-1) + hypot(xy[k] - xy[k - 2], xy[k + 1] - xy[k - 1]));
  const nearest = d => s.reduce((best, v, k) => Math.abs(v - d) < Math.abs(s[best] - d) ? k : best, 0);
  transport.spans.push([[id], name, 0, half, lanes, nearest(from), nearest(to), xy, { bore: true, floor }])
});
