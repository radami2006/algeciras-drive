// Every street vehicle in one table: its size, the lines of its body (used by
// scene/carbodies.js to build the model) and the way it drives.
//
// Shape, in metres. Local -z is the nose, y=0 the ground:
//   L W H      length, width, height
//   r axle     wheel radius; how far each axle sits from the nose and the tail
//   nose cowl deck tail   height of the top line at those four points
//   glass      z of the windscreen base, its top, the end of the roof and the
//              base of the rear window
//   roof       width of the roof
//   doors      z of the vertical door gaps
//   modern     slim lamps, thin sill, roof lip; dark = black mirrors
//   win        side windows, as fractions of the glasshouse from front to back
// Handling, in SI units:
//   mass; pull (launch, m/s2); power (W/kg); top (m/s); brake and grip (m/s2);
//   turn (yaw per m/s at a crawl); soft (how much the body leans)
const K = (name, shape, drive, more = {}) => ({name, length: shape.L, wide: shape.W, high: shape.H, tall: shape.H / 1.5, fixed: false, ...more, shape, drive, batch: null});
const saloon = {L: 4.45, W: 1.74, H: 1.42, r: .31, axle: [.84, .95], nose: .72, cowl: .93, deck: .98, tail: .94,
  glass: [-.98, -.3, .86, 1.42], roof: 1.2, doors: [-.86, .43, 1.12], win: [[.19, .595], [.63, .82]], y0: .21};
const crossover = {L: 4.55, W: 1.84, H: 1.7, r: .37, axle: [.86, .82], nose: .9, cowl: 1.1, deck: 1.16, tail: 1.14,
  glass: [-1.02, -.4, 1.62, 2.06], roof: 1.32, doors: [-.9, .4, 1.18], win: [[.15, .46], [.495, .72], [.75, .92]], y0: .27, hatch: true};
// The present-day SUV of the three police forces.
const patrol = {L: 4.45, W: 1.86, H: 1.62, r: .365, axle: [.89, .83], nose: .92, cowl: 1.07, deck: 1.17, tail: 1.16,
  glass: [-1.24, -.4, 1.5, 2.04], roof: 1.28, doors: [-.9, .2, 1.2], win: [[.19, .465], [.495, .74], [.755, .88]], y0: .25, hatch: true, clad: true, modern: true};
// band names the livery of a fixed kind (scene/liveries.js), coat its base colour.
const streetKinds = [
  K('saloon', saloon, {mass: 1300, pull: 4.6, power: 112, top: 54, brake: 9.4, grip: 9.2, turn: .215, soft: 1}),
  K('compact', {L: 4.1, W: 1.72, H: 1.46, r: .31, axle: [.8, .72], nose: .72, cowl: .95, deck: 1, tail: .98,
    glass: [-.95, -.28, 1.35, 1.86], roof: 1.22, doors: [-.84, .45, 1.12], win: [[.16, .5], [.535, .75]], y0: .21, hatch: true},
  {mass: 1200, pull: 4.7, power: 104, top: 52, brake: 9.4, grip: 9.4, turn: .225, soft: 1}),
  K('sports', {L: 4.35, W: 1.8, H: 1.29, r: .33, axle: [.86, .86], nose: .64, cowl: .84, deck: .93, tail: .93,
    glass: [-.72, .02, .72, 1.5], roof: 1.1, doors: [-.62, .66], win: [[.2, .6], [.635, .74]], y0: .17, spoiler: true, five: true},
  {mass: 1350, pull: 6.1, power: 182, top: 66, brake: 11, grip: 11.5, turn: .215, soft: .55}),
  K('crossover', {...crossover, clad: true, rails: true},
  {mass: 1650, pull: 4.4, power: 108, top: 51, brake: 8.8, grip: 8.2, turn: .205, soft: 1.35}),
  K('pickup', {L: 5.2, W: 1.84, H: 1.76, r: .39, axle: [.92, 1.14], nose: .94, cowl: 1.1, deck: 1.12, tail: 1.06,
    glass: [-1.18, -.6, .42, .6], roof: 1.34, doors: [-1.05, .42], win: [[.2, .84]], y0: .33, bed: .72, clad: true},
  {mass: 1800, pull: 4.1, power: 92, top: 46, brake: 8.2, grip: 7.6, turn: .185, soft: 1.4}),
  K('hatchback', {L: 3.75, W: 1.62, H: 1.43, r: .28, axle: [.7, .58], nose: .74, cowl: .93, deck: .97, tail: .96,
    glass: [-.94, -.34, 1.3, 1.7], roof: 1.2, doors: [-.84, .5], win: [[.16, .55], [.6, .86]], y0: .21, hatch: true, square: true},
  {mass: 980, pull: 4.3, power: 84, top: 46, brake: 9, grip: 8.8, turn: .235, soft: 1.2}),
  K('taxi', saloon, {mass: 1380, pull: 4.4, power: 100, top: 51, brake: 9.4, grip: 9, turn: .215, soft: 1.05}, {fixed: true, coat: 0xf1f1ec, band: 'taxi'}),
  K('police', patrol, {mass: 1500, pull: 5.7, power: 158, top: 62, brake: 10.6, grip: 10.6, turn: .215, soft: .75}, {fixed: true, coat: 0xf3f4f2, band: 'local', beacon: true, uniform: 0x16294f}),
  K('delivery', {L: 5.5, W: 1.9, H: 2.62, r: .36, axle: [.9, 1.15], nose: 1, cowl: 1.2, deck: 1.25, tail: .86,
    glass: [-1.95, -1.36, -.62, -.56], roof: 1.5, doors: [-1.86, -.72], win: [[.2, .8]], y0: .36, box: true, clad: true, square: true, roofline: 2.02},
  {mass: 2700, pull: 3, power: 58, top: 36, brake: 6.8, grip: 5.8, turn: .175, soft: 1.7}),
  K('van', {L: 4.9, W: 1.9, H: 1.96, r: .33, axle: [.88, .96], nose: .94, cowl: 1.16, deck: 1.2, tail: 1.18,
    glass: [-1.72, -.98, 2.2, 2.36], roof: 1.56, doors: [-1.56, -.5, .72], win: [[.12, .285]], y0: .26, hatch: true, clad: true, panel: true, square: true},
  {mass: 1900, pull: 3.5, power: 72, top: 42, brake: 7.8, grip: 6.8, turn: .185, soft: 1.55}),
  K('ambulance', {L: 5.4, W: 1.96, H: 2.44, r: .35, axle: [.92, 1.05], nose: .98, cowl: 1.22, deck: 1.26, tail: 1.24,
    glass: [-1.98, -1.18, 2.46, 2.6], roof: 1.62, doors: [-1.8, -.7, .6], win: [[.12, .26]], y0: .28, hatch: true, panel: true, square: true},
  {mass: 2500, pull: 3.9, power: 86, top: 44, brake: 8.2, grip: 6.8, turn: .175, soft: 1.6}, {fixed: true, coat: 0xf6f6f2, band: 'ambulance', beacon: true, uniform: 0xe2571c}),
  K('nacional', {...patrol, dark: true}, {mass: 1520, pull: 5.7, power: 158, top: 62, brake: 10.6, grip: 10.6, turn: .215, soft: .75}, {fixed: true, coat: 0x15244a, band: 'nacional', beacon: true, uniform: 0x16223f}),
  K('guardia', {...patrol, rails: true}, {mass: 1680, pull: 5.2, power: 140, top: 57, brake: 9.8, grip: 9.4, turn: .205, soft: 1}, {fixed: true, coat: 0xf3f4f2, band: 'guardia', beacon: true, uniform: 0x2f4a2c}),
  // Tangier: the turquoise petit taxi and the police of the city.
  K('petit', {L: 3.95, W: 1.68, H: 1.48, r: .3, axle: [.76, .66], nose: .74, cowl: .95, deck: 1, tail: .98,
    glass: [-.94, -.3, 1.32, 1.76], roof: 1.2, doors: [-.84, .45, 1.1], win: [[.16, .515], [.55, .78]], y0: .21, hatch: true, square: true, rails: true},
  {mass: 1080, pull: 4.3, power: 84, top: 46, brake: 9, grip: 8.8, turn: .23, soft: 1.2}, {fixed: true, coat: 0x2fa3b5, band: 'petit'}),
  K('surete', patrol, {mass: 1520, pull: 5.5, power: 150, top: 60, brake: 10.2, grip: 10.2, turn: .215, soft: .85}, {fixed: true, coat: 0xf3f4f2, band: 'surete', beacon: true, uniform: 0x1b2f57})
];
// What drives south of the Strait instead of the Spanish services.
const SOUTH = {6: 13, 7: 14, 10: 9, 11: 14, 12: 14};
const localKind = (i, x, z) => z < 10200 ? i : SOUTH[i] ?? (Math.abs(Math.sin(x * 3.7 + z * 1.3)) < .2 ? 13 : i);
const weights = [0, 0, 0, 1, 1, 1, 2, 5, 3, 3, 3, 4, 4, 5, 5, 6, 0, 1, 8, 9, 9, 0, 1, 3, 5, 7, 5, 1, 10, 9, 0, 1, 11, 5, 3, 12];
// Patrol cars and ambulances among the parked ones: one in ten of those the
// weights give.
const SERVICES = new Set([7, 10, 11, 12]);
function pickKind(x, z) {
  const i = weights[Math.floor(Math.abs(Math.sin(x * 7.31 + z * 3.17)) * 1000) % weights.length];
  return localKind(SERVICES.has(i) && Math.abs(Math.sin(x * 1.93 + z * 5.71)) > .156 ? i % 6 : i, x, z)
}

export { localKind, streetKinds, pickKind };
