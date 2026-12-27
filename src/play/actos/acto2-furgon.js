import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { boxes } from '../platos/util.js';

// ---- the back of a van, with people in it ---------------------------------
// x -.95..0.95, z -3.2..0; the rear doors are the side z = 0, the cab is beyond
// z = -3.2. A bench along each side, for `sit`, facing each other:
//   left   {x: -.66, z: -.35 | -1.05 | -1.75 | -2.45, a: Math.PI / 2, pose: 'sit'}
//   right  {x: .66, z: the same, a: -Math.PI / 2, pose: 'sit'}
// Leaning over to the other bench: {x: -.3, pose: 'sitGive'}.
// Cameras that work: from the doors cam [0, 1.45, -.12] look [0, 1.05, -2]; from the
//   cab cam [0, 1.4, -3] look [0, 1.05, -.6]; the faces with on + from at about a metre.
// stage: {luz: true} the lamp of the roof on.
const { PI } = Math;
addSet({
  id: 'furgon',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: .8, night: .42, ground: 0x3d4144, warm: 0xb9c8f0 });
    const skin = 0x7c868a, rib = 0x59646a, dark = 0x23282c, W = .97, B = -3.2, H = 1.82;
    t.slab('tela', -W, W, B, 0, 0, 0x33383c); t.slab('techo', -W, W, B, 0, H, 0x8d9694, true);
    boxes(kit.scene, [
      // Sides, with their ribs and a rail; the doors, with two small windows; the bulkhead, open over the seats.
      ...[-1, 1].flatMap(s => [[s * (W + .03), H / 2, B / 2, .06, H, -B, skin], ...[-.02, -.8, -1.6, -2.4, -3.18].map(z => [s * (W - .02), H / 2, z, .05, H, .07, rib]), [s * (W - .02), 1.3, B / 2, .04, .06, -B, rib],
        [s * .72, .4, B / 2, .44, .08, -B, 0x4a3a2c], ...[-.2, -1.6, -3].map(z => [s * .72, .18, z, .38, .36, .05, dark]),
        [s * .48, .56, .03, .94, 1.12, .06, skin], [s * .48, 1.66, .03, .94, .34, .06, skin], [s * .87, 1.3, .03, .18, .4, .06, skin], [s * .1, 1.3, .03, .18, .4, .06, skin], [s * .48, 1.3, .05, .6, .4, .01, 0xd99a55],
        [s * .74, 1.0, B - .02, .46, 1.7, .05, skin]]),
      [0, .45, B - .02, 1.04, .9, .05, skin], [0, H - .04, B / 2, .3, .03, .5, 0x59646a], [0, .9, -.02, .03, .3, .05, 0xc6cbcd],
      // Beyond it: the backs of the two seats, the windscreen, the street.
      [-.42, .95, B - .5, .5, .8, .14, 0x2b333a], [.42, .95, B - .5, .5, .8, .14, 0x2b333a], [0, .78, B - 1.3, 1.9, .3, .3, 0x1d2226],
      [0, 1.35, B - 2.4, 3.4, 1.7, .05, 0x2c3a52], [-.9, 1.1, B - 2.3, .5, .9, .04, 0x3d4650], [.8, 1.2, B - 2.3, .7, 1.1, .04, 0x353e48], [.25, 1.62, B - 2.25, .09, .09, .03, 0xffd9a0],
      // A blanket, a rope and a crate: it works the rest of the week.
      [.0, .1, -2.95, .5, .2, .34, 0x6b4f34], [0, .22, -2.95, .4, .05, .28, 0x4c5a48]
    ]);
    this.foco = boxes(kit.scene, [[0, H - .065, B / 2, .24, .02, .42, 0xfff0cc]], { glow: true });
    // The street lamp through the rear windows, the cold of the windscreen, and the one in the roof.
    t.lamp(0, 1.4, -.3, 0xffb070, 1.5, 3.4); t.lamp(0, 1.5, B + .2, 0x9fb8ea, 1.3, 3.6); t.lamp(0, 1.65, B / 2, 0xffe2b0, 0, 3);
    t.done(); this.stage({})
  },
  stage({ luz = false }) { this.foco.visible = luz; this.t.lights[2].userData.power = luz ? 1.6 : 0; this.t.lights[2].intensity = luz ? 1.6 : 0 }
});
