// What the inside of each vehicle looks like, by its name in vehicle/kinds.js.
// Both the model in the street (scene/carbodies.js, scene/heavies.js) and what
// the driver sees (vehicle/cabins.js) are made from this table, so that they
// are the same place seen from outside and from the seat.
//
//   top low trim   upper dash, lower dash and doors, and the strip between them
//   seat side      cushions, and their bolsters
//   lining         headlining, and the inner face of the painted panels
//   hood           over the dials: twin (two humps), wide, single, box, slab
//   centre         stack (panel between the seats), tall (reaches the dash top),
//                  float (tablet on the dash), bare
//   lever          floor (long), short, column, knob
//   wheel          radius, spokes, thickness; flat (cut at the bottom)
//   dial           face of the instruments, see DIALS in vehicle/cabins.js
//   map            where the map is: screen, tablet or phone
//   kit            equipment, see KIT in vehicle/cabins.js
const service = { top: 0x23262a, low: 0x33373c, trim: 0x4b5158, seat: 0x24272b, side: 0x1a1c1f, lining: 0xa3a5a4, hood: 'slab', centre: 'float', lever: 'short', wheel: [.185, 3, .018], flat: true, dial: 'digital', map: 'tablet' };
const INTERIORS = {
  saloon: { top: 0x34302c, low: 0x6d6252, trim: 0x6a4325, seat: 0x8a7c66, side: 0x776a56, lining: 0xbdb4a2, hood: 'wide', centre: 'stack', lever: 'short', wheel: [.188, 4, .016], dial: 'classic', map: 'screen' },
  compact: { top: 0x2a2d31, low: 0x43484e, trim: 0x8b9298, seat: 0x3a4048, side: 0x2b3036, lining: 0xa7a9a8, hood: 'twin', centre: 'tall', lever: 'short', wheel: [.183, 3, .017], dial: 'twin', map: 'screen' },
  sports: { top: 0x17181a, low: 0x1f2023, trim: 0x2c2e31, seat: 0x1b1c1f, side: 0x9c1d1c, lining: 0x2c2d30, hood: 'single', centre: 'tall', lever: 'short', wheel: [.172, 3, .02], flat: true, dial: 'race', map: 'screen', kit: ['stitches'] },
  crossover: { top: 0x3a332d, low: 0x8d7a63, trim: 0xb9b2a6, seat: 0xa58f73, side: 0x5a4a3b, lining: 0xc6bfb0, hood: 'slab', centre: 'float', lever: 'knob', wheel: [.186, 4, .019], dial: 'digital', map: 'tablet' },
  pickup: { top: 0x3b3a36, low: 0x55524a, trim: 0x2a2a28, seat: 0x6b6456, side: 0x4d483e, lining: 0x9b978c, hood: 'box', centre: 'bare', lever: 'floor', wheel: [.2, 3, .017], dial: 'amber', map: 'phone', kit: ['grip', 'winch'] },
  hatchback: { top: 0x3c4047, low: 0x575d66, trim: 0x2d3035, seat: 0x4d5f78, side: 0x3b4553, lining: 0xb9b7ae, hood: 'box', centre: 'bare', lever: 'floor', wheel: [.19, 2, .012], dial: 'single', map: 'phone', kit: ['cassette'] },
  taxi: { top: 0x2b2c2e, low: 0x4a4a48, trim: 0x707476, seat: 0x2f3133, side: 0x232527, lining: 0xb3b0a7, hood: 'wide', centre: 'stack', lever: 'column', wheel: [.188, 4, .016], dial: 'classic', map: 'phone', kit: ['meter', 'cards', 'licence', 'beads'] },
  police: { ...service, trim: 0x2f5f9a, kit: ['siren', 'radio', 'laptop'] },
  nacional: { ...service, top: 0x1b1f27, low: 0x272d38, trim: 0x35507e, side: 0x14233f, kit: ['siren', 'radio', 'laptop', 'cap'] },
  guardia: { ...service, top: 0x23271f, low: 0x353b2f, trim: 0x3f6a45, seat: 0x2b3026, side: 0x1f3a26, kit: ['siren', 'radio', 'binoculars'] },
  surete: { ...service, top: 0x25262b, low: 0x3c3e46, trim: 0x8b2f33, dial: 'twin', centre: 'tall', map: 'phone', kit: ['siren', 'radio'] },
  delivery: { top: 0x33373b, low: 0x4d5257, trim: 0x272a2d, seat: 0x3a4149, side: 0x2b3036, lining: 0x9ea19f, hood: 'box', centre: 'bare', lever: 'floor', wheel: [.21, 2, .016], lie: .75, dial: 'lorry', map: 'phone', kit: ['papers', 'mug', 'parcels'] },
  van: { top: 0x2d3034, low: 0x464b51, trim: 0x6b7177, seat: 0x343c47, side: 0x272d35, lining: 0xa4a5a2, hood: 'wide', centre: 'tall', lever: 'knob', wheel: [.2, 4, .016], lie: .66, dial: 'twin', map: 'phone', kit: ['papers', 'mug'] },
  ambulance: { top: 0x2c3036, low: 0x596069, trim: 0xd8622c, seat: 0x2c3a4c, side: 0x22303f, lining: 0xd3d5d1, hood: 'wide', centre: 'tall', lever: 'knob', wheel: [.2, 4, .016], lie: .66, dial: 'twin', map: 'tablet', kit: ['siren', 'radio', 'gloves', 'hatch'] },
  petit: { top: 0x46413a, low: 0x625a4e, trim: 0x2fa3b5, seat: 0x7b3a2f, side: 0x5c2b24, lining: 0xc4baa2, hood: 'box', centre: 'bare', lever: 'floor', wheel: [.188, 2, .013], dial: 'single', map: 'phone', kit: ['meter', 'rug', 'tassel', 'cassette'] },
  bus: { top: 0x2a2f35, low: 0x59636c, trim: 0x1d6b78, seat: 0x2f4d63, side: 0x223a4b, lining: 0xc3c6c4, wheel: [.235, 4, .018], lie: 1.02, dial: 'lorry', map: 'tablet' },
  lorry: { top: 0x33312f, low: 0x5a544c, trim: 0x8a6a45, seat: 0x46413b, side: 0x7a2f28, lining: 0xb5ada0, wheel: [.235, 4, .018], lie: .95, dial: 'lorry', map: 'phone' }
};

export { INTERIORS };
