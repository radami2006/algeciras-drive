import { BUILD } from './aircraft.js';
import { BLACK, DARK, FULL, GREY, LAMP, PANE, RED, STEEL, hex, workshop } from './craftbodies.js';
import { PAINT, TRIM } from './carbodies.js';

// Railway vehicles, built like the boats and aircraft: front to local -z,
// y = 0 at the top of the rail, in metres. A four-axle diesel engine and flat
// wagons with containers, of no particular make; the livery is invented.
const OCHRE = hex(0xd79a2b), SOOT = hex(0x2a2d2e), RUST = hex(0x5d4a3f), ROOF = hex(0x5c6568), GLOW = 2, REAR = 3;

// Two axles under a frame, centred on z.
function bogie(W, z, base = 2.4) {
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      const c = z + e * base / 2;
      W.tube([[s * .72, .46, c], [s * .86, .46, c]], .46, RUST, TRIM, 12);
      W.block(Math.min(s * .92, s * 1.12), Math.max(s * .92, s * 1.12), .32, .66, c - .22, c + .22, SOOT)
    }
    W.block(Math.min(s * .9, s * 1.06), Math.max(s * .9, s * 1.06), .56, .84, z - base / 2 - .5, z + base / 2 + .5, SOOT)
  }
  W.block(-.8, .8, .5, .8, z - .3, z + .3, SOOT)
}
const buffers = (W, z, o) => { for (const s of [-1, 1]) { W.tube([[s * .87, 1.04, z], [s * .87, 1.04, z + o * .5]], .09, GREY, TRIM, 8); W.tube([[s * .87, 1.04, z + o * .5], [s * .87, 1.04, z + o * .56]], .24, SOOT, TRIM, 10) } W.block(-.12, .12, .86, 1.12, Math.min(z, z + o * .4), Math.max(z, z + o * .4), BLACK) };

BUILD.locomotora = () => {
  const W = workshop(), H = 9.6, w = 1.45;
  bogie(W, -6.1, 2.6); bogie(W, 6.1, 2.6);
  for (const e of [-1, 1]) buffers(W, e * (H - .1), e);
  W.block(-1.38, 1.38, .82, 1.12, -H + .15, H - .15, SOOT);
  W.block(-1.15, 1.15, .32, .84, -3.2, 3.2, DARK); // tank
  // Body: a section along the length, raked at both cabs.
  const ring = (z, top, k = 1) => [[-w * k, 1.1, z], [-w * k, 2.55, z], [-w * k * .97, top - .55, z], [-w * k * .72, top - .12, z], [0, top, z], [w * k * .72, top - .12, z], [w * k * .97, top - .55, z], [w * k, 2.55, z], [w * k, 1.1, z]];
  const at = [[-H, 2.62, .9], [-H + .12, 2.72, .94], [-H + .95, 4.0, .985], [-H + 1.5, 4.12, 1], [H - 1.5, 4.12, 1], [H - .95, 4.0, .985], [H - .12, 2.72, .94], [H, 2.62, .9]];
  W.loft(at.map(([z, t, k]) => ring(z, t, k)), (i, j) => j > 1 && j < 6 && i > 1 && i < 5 ? ROOF : FULL, (i, j) => j > 1 && j < 6 && i > 1 && i < 5 ? TRIM : PAINT);
  for (const s of [-1, 1]) {
    const x = s * (w + .012), side = (z0, z1, y0, y1, c, d = 0) => W.quad([x + s * d, y0, z0], [x + s * d, y0, z1], [x + s * d, y1, z1], [x + s * d, y1, z0], c, TRIM, [s, 0, 0]);
    side(-H + 1.6, H - 1.6, 1.5, 1.78, OCHRE);
    for (const e of [-1, 1]) { side(...[e * (H - 1.75), e * (H - 2.75)].sort((a, b) => a - b), 2.45, 3.2, PANE, .01); side(...[e * (H - 3.05), e * (H - 3.8)].sort((a, b) => a - b), 1.2, 3.25, hex(0x1b4f57), .006) }
    for (let i = 0; i < 6; i++) { const z = -4.9 + i * 1.65; side(z, z + 1.35, 2.2, 3.15, SOOT, .008); for (const y of [2.4, 2.65, 2.9]) side(z + .04, z + 1.31, y, y + .05, GREY, .014) }
  }
  for (const e of [-1, 1]) {
    const o = [0, .45, e], z = q => e * (H - .12 - (q - 2.72) / 1.28 * .83 + .02);
    for (const s of [-1, 1]) W.quad([s * .08, 2.95, z(2.95)], [s * 1.12, 2.95, z(2.95)], [s * 1.02, 3.7, z(3.7)], [s * .08, 3.7, z(3.7)], PANE, TRIM, o);
    for (const s of [-1, 1]) { W.block(s * .95 - .17, s * .95 + .17, 1.72, 1.94, Math.min(e * H, e * (H + .04)), Math.max(e * H, e * (H + .04)), LAMP, e < 0 ? GLOW : TRIM); W.block(s * .55 - .1, s * .55 + .1, 1.74, 1.92, Math.min(e * H, e * (H + .035)), Math.max(e * H, e * (H + .035)), RED, e > 0 ? REAR : TRIM) }
    W.block(-1.3, 1.3, 1.3, 1.42, Math.min(e * H, e * (H + .03)), Math.max(e * H, e * (H + .03)), OCHRE);
    W.block(-1.3, 1.3, .3, .75, Math.min(e * (H - .1), e * (H + .1)), Math.max(e * (H - .1), e * (H + .1)), SOOT)
  }
  for (const z of [-2.6, 0, 2.6]) { W.block(-.75, .75, 4.02, 4.25, z - .75, z + .75, GREY); W.tube([[0, 4.25, z], [0, 4.3, z]], .55, SOOT, TRIM, 12) }
  W.block(-.25, .25, 4.05, 4.4, -5, -4.4, SOOT);
  return { body: W.finish(), paint: 0x1d6f78, wheel: .46 }
};
// kind: one container of forty feet, or two of twenty.
const wagon = (loads, paint) => () => {
  const W = workshop(), H = 7.1;
  bogie(W, -5, 1.8); bogie(W, 5, 1.8);
  for (const e of [-1, 1]) buffers(W, e * (H - .1), e);
  for (const s of [-1, 1]) W.block(Math.min(s * 1.02, s * 1.28), Math.max(s * 1.02, s * 1.28), .9, 1.17, -H, H, hex(0x7a4a36));
  for (const z of [-H + .1, -3.2, 0, 3.2, H - .1]) W.block(-1.1, 1.1, .92, 1.12, z - .1, z + .1, hex(0x6a4131));
  for (const [z, l] of loads) {
    const a = z - l / 2, b = z + l / 2;
    W.block(-1.22, 1.22, 1.17, 3.76, a, b, FULL, PAINT);
    // Corrugation: darker grooves, and the posts and bars of the doors.
    const dim = [.62, .62, .62], n = Math.round(l / .75);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const c = a + (i + .5) * l / n; W.quad([s * 1.226, 1.34, c - .13], [s * 1.226, 1.34, c + .13], [s * 1.226, 3.6, c + .13], [s * 1.226, 3.6, c - .13], dim, PAINT, [s, 0, 0]) }
    for (const x of [-.8, -.35, .35, .8]) W.block(x - .025, x + .025, 1.3, 3.65, b, b + .05, STEEL)
  }
  return { body: W.finish(), paint, wheel: .46 }
};
BUILD.vagon40 = wagon([[0, 12.19]], 0x9c3f2c);
BUILD.vagon20 = wagon([[-3.12, 6.06], [3.12, 6.06]], 0x3e6d8c);
