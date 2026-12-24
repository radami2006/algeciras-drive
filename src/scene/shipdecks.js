// What can be stood on aboard each kind of ship: the deck, cut in slices where
// it climbs towards the bow, and the blocks that rise from it. Everything in
// the ship's own metres (u to starboard, v towards the stern) and with the
// sizes of the models in shipyard.js. A part is {ring: [[u, v]…], top}.
const { max } = Math;
function deck({ L, B, D, bow, sheer, stern, bulwark = 0 }, end = 1) {
  const rise = t => D * (1 + sheer * max(0, 1 - t / (bow * 1.25)) ** 1.7), y = t => rise(t) - (t < bow * 1.1 ? max(bulwark, .02) : .02);
  const half = t => B / 2 * .97 * (t < bow ? max(.02, (1 - (1 - t / bow) ** 2.1) ** .72) : 1 - stern * max(0, (t - .8) / .2) ** 2);
  const parts = [], N = 80;
  for (let i = 0; i < N;) {
    let j = i + 1;
    // A new slice for each step of the deck, or each bend of the side.
    while (j < N && Math.abs(y(j / N) - y(i / N)) < .32 && (j / N >= bow || j - i < 5)) j++;
    const a = i / N * end, b = j / N * end, ts = b > .8 && end === 1 ? [a, .9, b] : [a, b], v = t => -L / 2 + t * L;
    const good = ts.filter((t, n) => !n || t > ts[n - 1]);
    parts.push({ ring: [...good.map(t => [half(t), v(t)]), ...good.map(t => [-half(t), v(t)]).reverse()], top: (y(a) + y(b)) / 2 });
    i = j
  }
  return parts
}
// Blocks: middle u and v, width, length and the height of the top.
const box = (u, v, w, l, top) => ({ ring: [[u - w / 2, v - l / 2], [u + w / 2, v - l / 2], [u + w / 2, v + l / 2], [u - w / 2, v + l / 2]], top });
const FERRY = { L: 131, B: 24, D: 9.62, bow: .3, sheer: .34, stern: .05, bulwark: 1 };
const saloons = () => [box(0, 1.5, 23.4, 95, 12.7), box(0, 2, 23.2, 92, 15.8), box(0, -.5, 17.6, 81, 18.8), box(0, -2.5, 19.6, 73, 21.7), box(0, -31, 25, 8.6, 25.05),
  ...[-6.6, 6.6].map(u => box(u, 25.5, 4.2, 9.6, 30.9))];
const bays = D => Array.from({ length: 13 }, (_, i) => [-80 + i * 13.7 + (i > 8 ? 17 : 0), [2, 4, 5, 5, 4, 6, 5, 6, 4, 5, 6, 4, 3][i], i === 0 ? 20 : i === 1 ? 26 : 30])
  .filter(([z]) => z <= 96).map(([z, tiers, w]) => box(0, z, w, 12.4, D + 1.1 + tiers * 2.6));
const both = (u, ...rest) => [box(-u, ...rest), box(u, ...rest)];
const DECKS = {
  ferry: [...deck(FERRY), ...saloons()],
  // The one that carries people: its after deck is a floor of puertovivo.js.
  own: [...deck(FERRY, 114 / 131), ...saloons()],
  container: [...deck({ L: 212, B: 32, D: 12.4, bow: .25, sheer: .3, stern: .06, bulwark: 1.3 }), ...bays(12.4), box(0, 44.5, 27, 12, 33.4), box(0, 44, 33, 8, 36.3), box(0, 55, 9, 7, 38), box(0, -96, .6, .6, 26)],
  tanker: [...deck({ L: 183, B: 32, D: 9.6, bow: .19, sheer: .22, stern: .1, bulwark: 1.1 }), box(0, 66, 25, 13, 24), box(0, 65, 30, 8, 26.8), box(0, 78, 11, 8, 30.2),
    box(0, -10, 2, 132, 12.05), ...both(2.65, -8, 1.5, 128, 11), box(0, 0, 28, 8, 11.25), ...both(7, 8, 1, 1, 20.6), box(0, -80, .6, .6, 22)],
  tug: [...deck({ L: 30, B: 11, D: 3, bow: .34, sheer: .45, stern: .12, bulwark: .9 }), box(0, -2, 7, 10, 5.6), box(0, -3.4, 5.7, 5.3, 9.05), ...both(2.3, 2, 1.3, 1.7, 10.5), box(0, 7.6, 3.2, 2.2, 4.2)],
  pilot: [...deck({ L: 15.5, B: 4.8, D: 1.5, bow: .42, sheer: .3, stern: .1, bulwark: .15 }), box(0, .1, 3.6, 5.8, 2.15), box(0, .4, 3.2, 4.6, 3.6)],
  trawler: [...deck({ L: 19, B: 6, D: 2.1, bow: .4, sheer: .75, stern: .1, bulwark: .7 }), box(0, -2.4, 3.7, 4.4, 4.3), box(0, -2.5, 3.9, 3.7, 6), box(0, 5.4, 2.6, .8, 3.4)],
  sail: [...deck({ L: 11.5, B: 3.6, D: 1.15, bow: .5, sheer: .2, stern: .25 }), box(0, -.6, 1.9, 4, 1.55), box(0, -1.2, .2, .2, 15)]
};
export { DECKS };
