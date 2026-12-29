import { PI, cos, max, min, sin } from '../core/network.js';
import { solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add } from './world.js';
import { spray, stem } from './vegetation.js';

// Broad shade trees given by the radius of their crown, as it is measured on
// an orthophoto. The planting of vegetation.js has fixed, smaller crowns.
// wood: neighbours close the canopy, so fewer and larger clusters are enough.
// leaf: cell of the plant atlas (0, 1, 2, 7: broad leaves, 12: needles).
const GOLDEN = 2.39996;
function crown(x, z, r, h, { leaf = 0, tint = 1, clear = .34, y = 0, detail = true, wood = false } = {}) {
  const phase = (x * 3.7 + z * 5.3) % (2 * PI), dense = detail && !low;
  const n = dense ? max(wood ? 7 : 8, min(wood ? 11 : 18, Math.round(r * (wood ? 2.7 : 4.4)))) : wood ? 5 : 7;
  const X = x + .07 * r * cos(phase), Z = z + .07 * r * sin(phase), fork = y + h * clear, girth = .021 * h + .021 * r;
  stem(x, y - .4, z, X, fork, Z, girth, girth * .7, 5, dense ? 7 : 4);
  for (let i = 0; i < n; i++) {
    // Clusters on a dome: the first closes the top, the others go down and out.
    const t = i / (n - 1), a = phase + i * GOLDEN, q = r * .8 * Math.sqrt(t) * (.9 + .12 * sin(i * 5.1 + phase));
    const w = r * (wood ? .64 - .1 * t : .58 - .12 * t), H = (h - fork + y) * (.66 - .12 * t), cx = X + cos(a) * q, cz = Z + sin(a) * q;
    const top = y + h * (1 - .3 * t * t + .035 * sin(i * 3.1 + phase)), light = tint * (1.06 - .3 * t + .13 * cos(a - .6));
    if (i && i < (dense ? 6 : 4)) stem(X, fork - .12, Z, cx, top - H * .6, cz, girth * .42, girth * .13, 5, dense ? 4 : 3);
    spray(cx, top - H, cz, w, H, a + PI / 2, leaf, light, w * .42);
    spray(cx, top - H * .96, cz, w * .94, H * .95, a + .32, leaf, light * .84, -w * .5);
    if (dense) spray(cx + cos(a) * w * .3, top - H * .86, cz + sin(a) * w * .3, w * .85, H * .8, a + 1.1, leaf, light * .93, w * .62)
  }
}
// A tree in the street: its trunk stops the car.
function shade(x, z, r, h, options = {}) {
  solidCircle(x, z, min(.38, .16 + .05 * r));
  add(x, z, detail => crown(x, z, r, h, { ...options, detail }))
}

export { crown, shade };
