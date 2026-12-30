import { register } from '../core/hub.js';
import { roads } from '../core/network.js';
import { solidCircle } from '../core/roam.js';
import { add, cylinder } from '../scene/world.js';
import { blockedAt } from '../scene/vegetation.js';
import { along, bushAt, fence, openFronts, pairs, treeAt } from './surkit.js';
import { luck, roadGap } from './campo.js';
register({ get carreterafaro() { return carreterafaro } });

// The CA-223 from Getares to the lighthouse: guard rail over the sea, the
// concrete retaining wall under the hillside, the domed stone bollards of the
// footway and the thicket on both sides. The line is the road of OpenStreetMap
// (ODbL); what stands along it was seen by eye in Google Street View at six
// points and the stretches between them are read off the PNOA orthophoto (IGN),
// so where a wall starts and ends is approximate to some ten metres.
const line = pairs(roads.find(([n, w, p]) => n === 'Avenida de Punta Carnero' && p.length > 300 && p[0] < -700 && p[1] > 4300)?.[2] ?? []);
// The stretch between two abscissae, set `side` metres off the axis: the road
// runs west to east here, so negative is the sea and positive the hill.
const stretch = (from, to, side) => {
  const a = line.findIndex(p => p[0] >= from), b = line.findIndex(p => p[0] >= to);
  return along(line.slice(a, b + 1), 6, 0, side).map(([x, z]) => [x, z])
};
if (line.length) {
  // No garden walls out here: only thicket and cliff.
  openFronts.push([-760, 4380, -180, 4760], [-240, 4640, 1230, 5700]);
  const steel = { h: 0, rails: [[.72, .3]], rail: 0xb4b9b7, post: [0x9aa09e, 1, .1], step: 6 };
  for (const [a, b] of [[-560, -425], [-385, 560], [700, 1140]]) fence(stretch(a, b, -5.5), steel);
  const concrete = { t: .3, k: 0xc2beb4, skin: 'concrete', step: 4, smooth: 3 };
  fence(stretch(-600, -330, 6), { ...concrete, h: .95 });
  fence(stretch(-60, 520, 6.2), { ...concrete, h: 1.7 });
  fence(stretch(790, 1140, 9), { ...concrete, h: 1.3 });
  // Domes of dark stone between the carriageway and the footway.
  for (const [a, b] of [[560, 780], [800, 1130]]) for (const [x, z] of along(stretch(a, b, 5.6), 3.2)) {
    if (roadGap(x, z) < .3 || blockedAt(x, z, .2)) continue;
    solidCircle(x, z, .2);
    add(x, z, detail => { const n = detail ? 8 : 5; cylinder(x, z, 0, .2, .3, 0x4d4b47, n); cylinder(x, z, .3, .13, .12, 0x57554f, n) })
  }
  // Mastic and wild olive over the wall; lower scrub on the edge of the cliff.
  for (const [a, b, side, tall] of [[-700, -330, 9, 2.6], [-60, 520, 9.4, 1.7], [540, 780, 10, 3], [790, 1140, 12, 1.6], [-560, 560, -8.6, 1.2], [560, 720, -8, 2.6], [720, 1150, -8.8, 1.2]])
    for (const [i, [x, z]] of along(stretch(a, b, side), 4.2).entries()) {
      const q = luck(x, z), X = x + 2.4 * (luck(z, i) - .5), Z = z + 2.4 * (luck(i, x) - .5), r = 1 + 1.1 * q;
      if (q < .16 || roadGap(X, Z) < 1.4 + r) continue;
      if (tall > 2.5 && i % 4 === 0) treeAt(X, Z, 1.8 + q, tall + 1.6, 0, .78); else bushAt(X, Z, r, tall * (.7 + .5 * q))
    }
}
const carreterafaro = { points: line.length };
export { carreterafaro };
