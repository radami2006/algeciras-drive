import { register } from '../core/hub.js';
import { add, box } from '../scene/world.js';
import { solidBox } from '../core/roam.js';
import { along, bushAt, fence, floorOf, palmAt } from './surkit.js';
import { luck } from './campo.js';
import { elevation } from '../core/terrain.js';
import { letters } from './naves.js';
register({ get sangarcia() { return sangarcia } });

// San García towards the sea: colegio Puertoblanco, the police compound of the
// CA-223, the meadow beside it and the end of calle Delfín. Outlines:
// OpenStreetMap (ODbL) and the PNOA orthophoto (IGN, CC BY 4.0). Materials and
// colours: by eye from Google Street View (2025). Heights are approximate.
const WHITE = 0xf3f1ea, GREEN = 0x2c6a4b, OLD = 0x8b8f8c;

// White walls with a course of pierced blocks under the coping.
const lattice = { h: 1.9, t: .24, k: WHITE, base: [.25, 0xc9c5ba], lat: [.34, 0xf4f3ee], cap: [0xe9e6de, .0, .04], step: 3, smooth: 4 };
fence([97.6, 2350, 99.1, 2339.1, 99.6, 2333.4, 107, 2302.7], { ...lattice, gates: [[100, 2331.5, 4.2, 'half', 0x6f8391, 2.2]] });
fence([92.6, 2396.4, 96.8, 2356], lattice);
fence([179.2, 2404.4, 187.4, 2405, 223.9, 2407.4, 253.3, 2409], { ...lattice, gates: [[183.4, 2404.7, 7.4, 'bars', 0xa9adab, 2.3]] });
fence([188.2, 2404.3, 223.9, 2406.7, 253, 2408.3], { h: 0, hedge: [2.45, .4], stop: false });
{ // Its name in tiles beside the gate.
  const w = (x, h, t, L) => { const z = 2405 + (x - 187.4) * .0657; letters(t, x - .009, elevation(x, z) + h, z + .16, -.066, .998, L, .26, '#f1efe6', '#24493c') };
  w(189.2, 1.42, 'COLEGIO', 1.4); w(189.7, 1.08, 'PUERTOBLANCO', 2.4)
}
fence([253.3, 2409, 254, 2392, 259.7, 2298.8, 260.8, 2276.4, 263.8, 2261.8], { h: 2, t: .22, k: WHITE, base: [.3, 0xbdb8aa], step: 3.2 });
fence([263.8, 2261.8, 188.8, 2281.1, 190.3, 2287.9, 177.6, 2284.2, 110, 2302], { h: 2.1, t: .22, k: WHITE, base: [.3, 0xbdb8aa], step: 3.2, smooth: 4 });
for (const [x, z] of [[190, 2393], [194, 2397], [201, 2395], [203, 2399], [209, 2394]]) palmAt(x, z, 7 + 3 * luck(x, z));

// The police compound: grey block two metres high, wire over it.
const BLOCK = { h: 2, t: .22, k: 0xb5a996, base: [.3, 0x958b7a], mesh: .7, post: [OLD, 1, .06], step: 3, smooth: 3 };
fence([-16.9, 2832, -11.6, 2827, 43, 2900.1, 2.5, 2929.4, -42.3, 2858.1, -24, 2839], BLOCK);
// The meadow between the road and the way down to the beach: slack wire.
fence([-60, 2882, -45, 2888, -36, 2904, -34.6, 2940, -46, 2966, -64, 2992], { h: 0, mesh: 1.1, post: [0x9c978a, 1, .09], step: 4.4 });
for (let i = 0; i < 26; i++) { const x = -36 + 60 * luck(i, 3.3), z = 2932 + 34 * luck(9.1, i); bushAt(x, z, 1.1 + 1.3 * luck(x, z), 1.2 + luck(z, x)) }

// The plot by the roundabout with its hoardings, blank here.
fence([-14, 2243.4, 4, 2244.4, 22, 2239.6, 25, 2210], { h: 0, mesh: 1.5, post: [GREEN, 1, .06], step: 2.8 });
for (const [x, z, a, w, c] of [[4, 2239, -.05, 9.6, 0xd9dfe2], [-7.6, 2238.6, .08, 7.6, 0xf0eee6]]) {
  solidBox(x, z, w, .4, a, 'wall');
  add(x, z, detail => { const y = 0, u = Math.cos(a), v = Math.sin(a); box(x, y + 2.5, z, w, 4.2, .16, c, a); for (const s of [-.36, 0, .36]) box(x + u * w * s, y - .3, z + v * w * s, .16, 3, .2, 0x7f8785, a) })
}
// The pump house on the empty plot of calle Clipper.
solidBox(244.6, 2176, 3.6, 3.2, .3, 'wall');
add(244.6, 2176, detail => { const y = 0; box(244.6, y - .4, 2176, 3.4, 3.1, 3, WHITE, .3); box(244.6, y + 2.7, 2176, 3.9, .22, 3.5, 0xb0583a, .3); box(244.6, y + 2.9, 2176, 2.4, .3, 2.2, 0xb0583a, .3); box(243.2, y, 2177.4, .9, 2, .1, 0x3a62a0, .3) });
floorOf([239, 2171, 251, 2168, 254, 2179, 242, 2182], 'concrete', { order: 7.05 });
fence([239, 2171, 251, 2168, 254, 2179], { h: .25, mesh: 1.6, k: 0xb3ac9c, post: [GREEN, 1, .06], step: 2.6 });

// Calle Delfín ends at a white frame of concrete, with a barred gate that is
// open here so that the track of the headland can be driven.
{
  const x = 521.6, z = 2359.6, a = -1.2, u = Math.cos(a), v = Math.sin(a);
  for (const s of [-5.6, 5.6]) solidBox(x + u * s, z + v * s, .7, 1.4, a, 'wall');
  add(x, z, detail => { const y = 0; for (const s of [-5.6, 5.6]) box(x + u * s, y - .5, z + v * s, .6, 4.6, 1.3, WHITE, a); box(x, y + 4.1, z, 11.8, .7, 1.3, WHITE, a) })
}
for (const [x, z] of along([470, 2352, 512, 2367], 2.4, 1)) if (luck(x, z) < .6) bushAt(x, z, .6, .8);

const sangarcia = { WHITE };
export { sangarcia };
