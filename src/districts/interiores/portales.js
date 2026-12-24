import { add, box } from '../../scene/world.js';
import { localFrame } from '../../scene/landmarks.js';

// Ways in for the buildings whose fronts were drawn without a door: a glazed
// porch set against the wall. (ox, oz) points out to the street.
export function portal(x, z, ox, oz, { w = 4.4, h = 2.9, tone = 0x2c5870, roof = 0xe9ebe8, deep = 1.5 } = {}) {
  add(x, z, detail => localFrame(x, z, Math.atan2(-ox, oz), () => {
    box(0, 0, -.1, w + .5, h + .35, .3, 0x9aa3a5);
    box(0, .02, .1, w, h, .16, 0x24394a);
    box(0, h + .25, deep / 2 - .1, w + 1, .28, deep, roof); box(0, h + .2, deep - .12, w + 1.04, .4, .1, tone);
    if (!detail) return;
    for (const s of [-1, 1]) { box(s * w / 4, .1, .2, w / 2 - .24, h - .2, .04, 0x6f9db4); box(s * .13, .9, .24, .05, .7, .05, 0xe8eceb); box(s * w / 2, 0, .16, .12, h + .2, .2, 0xd9dedd) }
    box(0, h - .1, .2, w, .12, .1, 0xd9dedd); box(0, .1, .21, .06, h - .2, .06, 0xd9dedd);
    box(0, h + .14, .7, w * .6, .05, .25, 0xfff3d0)
  }))
}
