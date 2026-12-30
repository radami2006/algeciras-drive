import { elevation } from '../core/terrain.js';
import { solidCircle } from '../core/roam.js';
import { hub, register } from '../core/hub.js';
import { add } from '../scene/world.js';
import { blockedAt, freshTrees, palm, stonePine } from '../scene/vegetation.js';
import { crown } from '../scene/shadetrees.js';
import { luck, roadGap } from './campo.js';
import { ARBOLES } from './gibraltararboles.js';
register({ get gibraltarverde() { return gibraltarverde } });

// The street trees of Gibraltar where OpenStreetMap has them, one by one. The
// map gives the place and almost never the kind: ficus and hackberry in the
// town, palms by the marinas and along Queensway, stone pines and wild olives
// in the south, after Google Street View. Sizes are approximate.
const PALMS = [[7600, -1960, 7860, -1880], [7560, -760, 7740, -560], [8255, -2730, 8350, -2660], [7690, -1560, 7760, -1480]];
const trees = [];
// Clear of the door where the story meets its people.
const DOOR = [7815.6, -681];
const stands = t => Math.hypot(t.x - DOOR[0], t.z - DOOR[1]) > 3.4 && elevation(t.x, t.z) > .6 && !hub.keepClear?.(t.x, t.z) && !blockedAt(t.x, t.z, .4) && roadGap(t.x, t.z) > .35;
function plant(t, detail) {
  if (t.ok === undefined && (t.ok = stands(t))) solidCircle(t.x, t.z, .22);
  if (!t.ok) return;
  const { x, z, q } = t, wells = freshTrees.length;
  if (t.palm) palm(x, z, 6 + 3 * q);
  else if (t.pine) stonePine(x, z, 7 + 4 * q, 0, detail);
  else crown(x, z, t.r, 2.2 + 1.55 * t.r, { leaf: [0, 1, 7, 2][Math.floor(q * 4)], tint: .84 + .2 * luck(z, x), detail });
  if (t.far ??= roadGap(x, z) > 5) freshTrees.length = wells
}
for (let row of ARBOLES.trim().split('\n')) for (; row; row = row.slice(6)) {
  const x = 6900 + parseInt(row.slice(0, 3), 36) / 4, z = -2900 + parseInt(row.slice(3, 6), 36) / 4, q = luck(x, z);
  const t = { x, z, q, r: 1.9 + 1.7 * luck(z, x + 1), palm: PALMS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) && q < .6, pine: z > 300 && q > .72 };
  trees.push(t);
  add(x, z, detail => plant(t, detail))
}
const gibraltarverde = { trees };
export { gibraltarverde };
