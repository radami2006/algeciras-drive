// The bridge of the N-350 over the railway of the port and the loop of the
// southern access, and the bed of that railway. The terrain model has neither
// the deck nor the cutting: the road climbs an earth bank to a deck of 54 m,
// as on the PNOA orthophoto, and the track runs below. Alignments come from
// OpenStreetMap (through Overture); levels are estimated.
const { abs, floor, hypot, max, min } = Math;
const FROM = 918, TO = 972, TOP = 8.6, GRADE = .055, SHELF = 7.6, BED = 2.55;
// Middle of the deck, which carries both carriageways and a cycle track, with
// four metres on the bank at each end, where wheels change from ground to deck.
const DECK = [-276.4, FROM - 4, -276.9, FROM, -283.6, TO, -284.2, TO + 4], HALF = 7.3, deck = { id: 0 };

// From the mouth of the tunnel under El Chorruelo to the container yard.
const RAIL = [[-590, 893.5], [-585, 897], [-573, 904], [-545, 918], [-522, 927], [-501, 934], [-481, 940], [-460, 944], [-443, 947], [-425, 948], [-403, 949],
  [-379, 949], [-357, 949], [-268, 945], [-254, 944], [-241, 943], [-229, 941], [-213, 936], [-198, 930], [-185, 923], [-171, 915], [-157, 904], [-146, 894],
  [-136, 883], [-127, 869], [-119, 856], [-107, 833], [-94, 804], [-85, 779], [-79, 762], [-74, 745], [-71, 735], [-68, 722], [-66, 708], [-65, 697], [-65, 685],
  [-66, 672], [-68, 654], [-73, 631], [-83, 602], [-208, 312]];
// Rounded twice at its corners and measured every four metres.
const line = (() => {
  let p = RAIL;
  for (let k = 0; k < 2; k++) p = p.flatMap((a, i) => { const b = p[i + 1]; return !b ? [a] : [...(i ? [] : [a]), ...(hypot(b[0] - a[0], b[1] - a[1]) < 3 ? [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]] : [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]])] });
  const out = [{ x: p[0][0], z: p[0][1], s: 0 }];
  let run = 0, next = 4;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], u = p[i][0] - a, v = p[i][1] - b, d = hypot(u, v);
    while (next <= run + d) { const t = (next - run) / d; out.push({ x: a + u * t, z: b + v * t, s: next }); next += 4 }
    run += d
  }
  return out
})();
// The cutting ends some thirty metres past the bridge; from there the track is flush.
const OPEN = line.find(p => p.x > -215).s;
const bed = s => s > OPEN ? null : 3.1 + (BED - 3.1) * min(1, s / 290);

const toLine = (pts, x, z) => {
  let d = Infinity, at = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], u = pts[i][0] - a, v = pts[i][1] - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), e = hypot(x - a - u * t, z - b - v * t);
    if (e < d) { d = e; at = pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t }
  }
  return { d, at }
};
const NORTH = [[-252.6, 715, 0], [-277.4, 917.6, 0]], GAP = [[-277.4, 917.6, 0], [-284.1, 972, 0]],
  SOUTH = [[-284.1, 972, 0], [-291, 1030, 0], [-297, 1080, 0], [-308, 1168, 0]], EXIT = [[-285.9, 972, 0], [-292.6, 994, 0], [-297.8, 1037.4, 0], [-303.2, 1052, 0], [-313.7, 1060.3, 0]];

// set(x, z, y, r, strong) of repairs.js moves the grid nodes within r.
function shapeGround(set, ground) {
  const at = line.map(p => [p.x, p.z, p.s]), rest = [];
  for (let x = -600; x <= -210; x += 6) for (let z = 876; z <= 960; z += 6) {
    const q = toLine(at, x, z), y = bed(q.at);
    if (q.at > 1 && q.d < 6.2 && y !== null && !(z < 936 && x < -250 && x > -310)) set(x, z, min(ground(x, z), y), .1, true)
  }
  for (let x = -354; x <= -228; x += 6) for (let z = 822; z <= 1086; z += 6) {
    const gap = z > FROM && z < TO, g = ground(x, z);
    const d = gap ? toLine(GAP, x, z).d : z <= FROM ? toLine(NORTH, x, z).d : min(toLine(SOUTH, x, z).d, toLine(EXIT, x, z).d);
    const away = gap ? 0 : z <= FROM ? FROM - z : z - TO, top = TOP - GRADE * away, side = max(0, d - SHELF) * .62;
    if (gap && d < 24) rest.push([x, z, max(BED, top - side - min(z - FROM, TO - z) * .95)]);
    else if (!gap && top - side > g + .05) rest.push([x, z, top - side])
  }
  for (const [x, z, y] of rest) set(x, z, y, .1, true)
}
// Both carriageways are already cut at the abutments on the map.
function addDeck(routes, spans) {
  const ids = routes.filter(r => r.parts.length === 1 && [r.parts[0]].some(p => abs(min(p.z, p.Z) - 917.55) < .2 && abs(max(p.z, p.Z) - 971.95) < .3 && p.x < -270 && p.x > -290)).map(r => r.id);
  if (ids.length !== 2) return console.warn('puente del Acceso Sur', ids);
  deck.id = ids[0];
  spans.push([ids, 'N-350', 1, HALF, 1, 1, 2, DECK, 'level'])
}
const railAt = s => {
  const i = max(0, min(line.length - 2, floor(s / 4))), a = line[i], b = line[i + 1], t = (s - a.s) / 4;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / 4, dz: (b.z - a.z) / 4 }
};

export { BED, OPEN, bed, deck, line, railAt, shapeGround, addDeck };
