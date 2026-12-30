import { elevation } from '../core/terrain.js';
import { floor, max, min, sin } from '../core/network.js';
import { insideRing, solidCircle } from '../core/roam.js';
import { hub } from '../core/hub.js';
import { add } from '../scene/world.js';
import { blockedAt, clearOfRoads, grove, oleander, palm, stonePine } from '../scene/vegetation.js';
import { WALKS } from '../data/tangergreen.js';
import { pave } from './tangersuelo.js';
import { site } from './tangerkit.js';

// The parks of Tangier and the woods of Malabata, which the map gives as
// plain lawn. Outlines from OpenStreetMap (© its contributors, ODbL); an aerial
// view, looked at only by eye, shows closed crowns with a few clearings.
// Each tree is placed at random and its kind is approximate.
const rnd = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
// Outline, distance between trees, share of pines.
const WOODS = [
  [[5657, 16240, 5686, 16293, 5729, 16377, 5755, 16427, 5790, 16487, 5700, 16570, 5587, 16636, 5569, 16641, 5491, 16550, 5416, 16452, 5415, 16438, 5424, 16399, 5446, 16383, 5533, 16326, 5626, 16263], 12.5, .5],
  [[5873, 16121, 5850, 16176, 5738, 16239, 5720, 16207, 5660, 16241, 5790, 16487, 5875, 16402, 5885, 16385, 5886, 16349, 5876, 16239, 5875, 16205], 14, .5],
  [[6037, 16382, 6008, 16430, 5995, 16457, 5942, 16587, 5900, 16692, 5889, 16697, 5893, 16481, 5921, 16485, 5955, 16480, 6009, 16398, 6038, 16353, 6052, 16347, 6056, 16357], 12.5, .7],
  [[6415, 15931, 6394, 15920, 6355, 15941, 6322, 15967, 6339, 16000, 6323, 16012, 6280, 16108, 6296, 16140, 6291, 16185, 6262, 16225, 6232, 16266, 6127, 16316, 6249, 16284, 6289, 16252, 6336, 16179], 12.5, .7],
  // The great park west of the round square of the new town, its gardens to the
  // south and those of the place des Nations.
  [[165, 16740, 215, 16690, 265, 16625, 380, 16575, 385, 16645, 500, 16645, 560, 16690, 565, 16790, 480, 16840, 495, 17000, 460, 17100, 430, 17175, 250, 17005, 235, 16900], 13, .6],
  [[612, 17090, 690, 16985, 758, 17118, 700, 17150, 640, 17180], 12, .4], [[712, 16905, 760, 16905, 760, 16970, 728, 16980], 11, .3], [[2135, 16950, 2145, 16905, 2180, 16915, 2190, 16978, 2135, 16970], 9.5, .3],
  [[6325, 16376, 6323, 16350, 6345, 16342, 6373, 16311, 6405, 16303, 6405, 16296, 6314, 16282, 6308, 16308, 6285, 16290, 6260, 16307, 6280, 16334, 6306, 16355], 13, .6]
];
// Playground, exercise yard, water and the lawn round the old villa.
const GAPS = [[5815, 16262, 30], [5823, 16414, 20], [5560, 16522, 24], [5676, 16350, 26], [5520, 16262, 20], [5800, 16215, 22]];
const walks = new Set(), spot = (x, z) => floor(x / 3) * 1e4 + floor(z / 3);
for (const t of WALKS.split(';')) {
  const p = t.split(',').map(Number);
  for (let i = 2; i < p.length; i++) p[i] += p[i - 2];
  if (p[0] < 5300 || p[0] > 6500 || p[1] < 15800 || p[1] > 16800) continue;
  for (let i = 2; i < p.length; i += 2) for (let k = 0; k <= 60; k++) walks.add(spot(p[i - 2] + (p[i] - p[i - 2]) * k / 60, p[i - 1] + (p[i + 1] - p[i - 1]) * k / 60))
}
for (const [ring, gap, pines] of WOODS) {
  const xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2);
  for (let i = min(...xs); i < max(...xs); i += gap) for (let j = min(...zs); j < max(...zs); j += gap) {
    const x = i + gap * .8 * (rnd(i, j) - .5), z = j + gap * .8 * (rnd(j, i) - .5), q = rnd(x, z);
    if (q < .1 || !insideRing(x, z, ring) || GAPS.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) || walks.has(spot(x, z)) || !clearOfRoads(x, z, 2.5) || blockedAt(x, z, 2) || hub.keepClear?.(x, z)) continue;
    const h = rnd(z, x);
    if (q < .1 + .9 * pines) site(x, z, d => stonePine(x, z, 9 + 5 * h, elevation(x, z), d));
    else if (q > .97) add(x, z, () => palm(x, z, 8 + 3 * h));
    else if (q > .92) add(x, z, d => oleander(x, z, 1.8, 0, d));
    else add(x, z, d => grove(x, z, false, 0, d));
    if (q <= .92 || q > .97) solidCircle(x, z, .32)
  }
}

// Plots of the new port that are still bare earth or scrub.
for (const [ring, color] of [
  [[1997, 15942, 2195, 16018, 2010, 16160, 1888, 16205], '#a59677'], [[2032, 15960, 2150, 16010, 2040, 16090, 1965, 16080], '#8b8a5e'],
  [[2225, 16048, 2315, 16086, 2200, 16180, 2150, 16110], '#a59677'], [[2240, 16020, 2500, 15850, 2570, 15900, 2360, 16045, 2330, 16070], '#a59677'], [[2365, 15975, 2425, 15920, 2490, 15960, 2430, 16010], '#8b8a5e'],
  [[1812, 16325, 1890, 16285, 1960, 16250, 2060, 16240, 2060, 16290, 1885, 16460, 1840, 16410], '#b3a27f'], [[1732, 15908, 1830, 15908, 1830, 16045, 1732, 16045], '#cdb994']
]) pave(ring, color)
