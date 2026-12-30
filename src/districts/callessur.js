import { register } from '../core/hub.js';
import { blockedAt, oleander } from '../scene/vegetation.js';
import { add } from '../scene/world.js';
import { insideRing } from '../core/roam.js';
import { along, bushAt, fence, openFronts, treeAt } from './surkit.js';
import { luck, roadGap, tree } from './campo.js';
import { letters } from './naves.js';
import { elevation } from '../core/terrain.js';
import { solidBox } from '../core/roam.js';
register({ get callessur() { return callessur } });

// Street trees of San García: the bitter oranges that stand along both kerbs of
// calle Trucha and calle Pez Espada, as seen by eye in Google Street View. Their
// exact places are approximate; none is set in front of a gate on purpose.
const STREETS = [
  [-149.7, 2312, -163.3, 2522.4, -168.3, 2589.7, -171.1, 2637.5, -178.2, 2738.7, -181.5, 2752.2, -186.1, 2761.2],
  [-53.8, 2290, -85.2, 2414.8, -89.7, 2463.4, -93.6, 2525.5, -97.2, 2599.4, -99.8, 2634],
  [-100.6, 2674.4, -103.8, 2717.6, -108.6, 2795.1, -111, 2811.7, -117.1, 2823.3, -153.7, 2869]
];
let planted = 0;
for (const street of STREETS) for (const side of [-4.5, 4.5]) for (const [x, z] of along(street, 11.5, side > 0 ? 3 : 8, side)) {
  if (luck(x, z) < .2 || roadGap(x, z) < .6 || blockedAt(x, z, .9)) continue;
  tree(x, z, 'orange', luck(z, x)); planted++
}

// The hillside of wild olives over the river of Getares, one dark crown beside
// another; how many there are and where they stand is read off the orthophoto.
const HILL = [-1172, 3218, -1150, 3196, -1104, 3176, -1072, 3215, -1062, 3300, -1092, 3352, -1080, 3388, -1112, 3396, -1148, 3372, -1166, 3340, -1168, 3280];
for (let i = 0; i < 230; i++) {
  const x = -1172 + 112 * luck(i, 7.3), z = 3176 + 222 * luck(5.9, i);
  if (!insideRing(x, z, HILL) || roadGap(x, z) < 2.5) continue;
  const r = 1.3 + 1.7 * luck(x, z); if (i % 5) bushAt(x, z, r, r * 1.3); else treeAt(x, z, r + .6, r * 1.9, 0, .72)
}
// ----------------------------------------------------------------- Getares
// The pumping station on the beach walk, inside its ochre wall.
fence([-141.6, 3141, -122, 3138, -124.6, 3160, -142, 3157, -141.6, 3141], { h: 2, t: .22, k: 0xd9a53a, base: [.3, 0xb98a30], step: 3 });
// Stone pines along calle Cielo, over the river.
for (const [x, z] of [[-1262, 3377], [-1253, 3374.6], [-1244, 3373], [-1234.6, 3372], [-1225, 3372.4], [-1216, 3371], [-1207, 3369.6], [-1198, 3368]]) if (!blockedAt(x, z, .5) && roadGap(x, z) > .8) tree(x, z, 'pine', luck(x, z));

// The belt of laurels and oleanders between avenida Carlos Cano and calle Jarcia.
for (const [x, z, r, h] of [[22, 1812, 4.6, 7], [29, 1820, 4.4, 6.6], [33, 1811, 3.4, 5.6], [32.6, 1832, 2.6, 4.4], [39.6, 1836, 3.4, 5.4], [45, 1852, 4, 6], [52.6, 1855, 3.6, 5.6], [66.4, 1861, 4.4, 7], [76, 1864, 4, 5.4], [80, 1871.6, 3.4, 5], [87, 1871, 3.6, 6], [60.4, 1877.6, 1.8, 3.6], [57.4, 1887, 2.2, 4.2]]) treeAt(x, z, r, h, r > 3.5 ? 0 : 1, .82);
for (const [x, z] of along([60, 1886, 63.4, 1893, 67.2, 1903, 71, 1914, 76, 1922, 80, 1929], 1.9, .6)) if (roadGap(x, z) > .9 && !blockedAt(x, z, .5)) { const h = 2.3 + 1.1 * luck(x, z); add(x, z, detail => oleander(x, z, h, 0, detail)) }
openFronts.push([-662, 1572, -600, 1622]);
// White letters of the quarter on the square by calle Paco de Lucía, found by
// crossing the bearings of two views; good to a few metres.
{ const x = -637, z = 1598, y = elevation(x, z), a = Math.PI / 4; if (roadGap(x, z) > .6) { letters('LA JULIANA', x, y + .05, z, -Math.SQRT1_2, -Math.SQRT1_2, 4.6, .8, '#f4f3ee'); solidBox(x, z, 4.4, .3, -a, 'wall') } }

const callessur = { planted };
export { callessur };
