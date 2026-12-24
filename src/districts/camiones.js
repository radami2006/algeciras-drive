import { carparks } from '../roads/carparks.js';

// The lorry parks of the port. The map gives them as car parks and they were
// filled with cars; the PNOA orthophoto shows semitrailers at an angle, in long
// rows. Their bays are emptied here, before the car parks are laid, and
// puertovivo.js stands the trailers on them.
// ROWS: centre line of a row (x, z, x, z...), lean of the trailers and share of
// bays taken. Read off the orthophoto.
const LEFT = -.62, RIGHT = .5;
const YARDS = [[-67, 416], [708, 714], [548, 719], [-71, 363], [274, 531]];
for (const lot of carparks) {
  let x = Infinity, z = Infinity;
  for (const r of lot[0]) for (let i = 0; i < r.length; i += 2) { x = Math.min(x, r[i]); z = Math.min(z, r[i + 1]) }
  if (YARDS.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - z) < 2)) lot[1] = lot[3] = []
}
export const ROWS = [
  // Beside the Acceso Sur, west yard and east yard.
  [[10, 403, 205, 378], LEFT, .8], [[15, 425, 130, 406], LEFT, .35],
  [[-16, 475, 190, 450], LEFT, .85], [[-12, 494, 195, 466], LEFT, .7],
  [[5, 520, 192, 497], RIGHT, .5], [[19, 535, 197, 513], RIGHT, .45],
  [[29, 563, 197, 542], LEFT, .75], [[38, 577, 205, 559], LEFT, .8],
  [[312, 393, 389, 381], LEFT, .5], [[310, 422, 376, 414], LEFT, .5],
  [[265, 460, 393, 445], RIGHT, .5], [[275, 484, 411, 470], LEFT, .45],
  [[277, 502, 411, 487], RIGHT, .4], [[281, 528, 416, 513], LEFT, .8],
  [[285, 545, 397, 530], RIGHT, .4], [[292, 571, 436, 555], LEFT, .6],
  [[285, 588, 422, 571], LEFT, .7],
  // Isla Verde: the round yard and the one for car transporters.
  [[739, 733, 739, 828], .95, .9], [[754, 735, 754, 828], .95, .9],
  [[719, 752, 724, 900], 2.2, .8], [[922, 742, 924, 826], 2.4, .6],
  [[946, 750, 946, 826], .95, .85], [[960, 742, 960, 826], .95, .9],
  [[991, 838, 991, 892], .95, .8], [[786, 825, 862, 825], RIGHT, .9],
  [[746, 846, 973, 843], LEFT, .95], [[748, 861, 973, 859], LEFT, .95],
  [[748, 889, 970, 886], RIGHT, .95], [[752, 902, 960, 900], LEFT, .9],
  [[806, 929, 922, 927], RIGHT, .95],
  [[728, 912, 760, 938, 795, 953, 835, 960, 872, 961, 905, 952, 940, 934, 972, 907], RIGHT, .85, true],
  [[582, 762, 665, 762], LEFT, .6], [[582, 777, 665, 777], LEFT, .3],
  [[580, 800, 684, 800], LEFT, .2], [[580, 837, 684, 837], LEFT, .5], [[640, 875, 690, 875], LEFT, .3]
];
