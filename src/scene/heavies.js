import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { streetKinds } from '../vehicle/kinds.js';
import { INTERIORS } from '../vehicle/interiors.js';

// The working vehicles of the traffic: a city bus, a rigid lorry with a
// twenty-foot container and a scooter. Same vertex format as carbodies.js
// (tint, paint, axle; solid first, glass last), so streetcars.js draws them
// like any other. Makes and lines are invented; sizes are the usual ones.
const TRIM = 0, PAINT = 1, HEAD = 2, TAIL = 3, REVERSE = 4, INSIDE = 8, PLAIN = 9;
const hex = c => new THREE.Color(c).toArray(), {sin, cos, PI, sign} = Math;
const WHITE = [1, 1, 1], DARK = hex(0x121315), PLASTIC = hex(0x26282b), STEEL = hex(0x5c6166), LAMP = hex(0xdfe6ea), RED = hex(0x9c1512),
  AMBER = hex(0xd27812), TYRE = hex(0x17181a), RIM = hex(0xa9adb1), PLATE = hex(0xe9e9e2), EU = hex(0x1b3f9b), INK = hex(0x55585c), GLASS = hex(0x18242a), CAB = hex(0xe9ebea), FLOOR = hex(0x3b3e41);

function kit(far) {
  const solid = [], glass = [];
  let axle = [0, 0, 0];
  function tri(a, b, c, col, what, out, list) {
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) [b, c] = [c, b];
    list.push({p: [a, b, c], col, what, axle})
  }
  const quad = (a, b, c, d, col, what, out, list = solid) => { tri(a, b, c, col, what, out, list); tri(a, c, d, col, what, out, list) };
  // A box; skip names faces left out: l r (sides) t b (top, bottom) f k (nose, tail).
  function box(x0, x1, y0, y1, z0, z1, col, what = TRIM, skip = '', list = solid) {
    const P = (x, y, z) => [x, y, z];
    if (!skip.includes('t')) quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), col, what, [0, 1, 0], list);
    if (!skip.includes('b')) quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), col, what, [0, -1, 0], list);
    if (!skip.includes('l')) quad(P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1), col, what, [-1, 0, 0], list);
    if (!skip.includes('r')) quad(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), col, what, [1, 0, 0], list);
    if (!skip.includes('f')) quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), col, what, [0, 0, -1], list);
    if (!skip.includes('k')) quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), col, what, [0, 0, 1], list)
  }
  // A flat patch on a side (e = -1, 1), the nose or the tail.
  const onSide = (e, x, y0, y1, z0, z1, col, what = TRIM, list = solid) => quad([e * x, y0, z0], [e * x, y0, z1], [e * x, y1, z1], [e * x, y1, z0], col, what, [e, 0, 0], list);
  const onEnd = (e, z, x0, x1, y0, y1, col, what = TRIM, list = solid) => quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, what, [0, 0, e], list);
  function wheel(x, z, r, w, steer, n = far ? 7 : 14) {
    axle = [r, z, steer];
    for (const e of [-1, 1]) {
      const xo = x + e * w / 2, P = (q, i, x = xo) => [x, r + q * sin(i * 2 * PI / n), z + q * cos(i * 2 * PI / n)];
      for (let i = 0; i < n; i++) {
        const o = [0, sin((i + .5) * 2 * PI / n), cos((i + .5) * 2 * PI / n)];
        if (e < 0) quad(P(r, i), P(r, i + 1), P(r, i + 1, x + w / 2), P(r, i, x + w / 2), TYRE, TRIM, o);
        quad(P(r, i), P(r, i + 1), P(r * .6, i + 1), P(r * .6, i), TYRE, TRIM, [e, 0, 0]);
        tri(P(r * .6, i), P(r * .6, i + 1), [xo - e * .03, r, z], i % 2 ? RIM : STEEL, TRIM, [e, 0, 0], solid)
      }
    }
    axle = [0, 0, 0]
  }
  const plate = (e, z, y) => { onEnd(e, z + e * .01, -.27, .27, y, y + .11, PLATE); onEnd(e, z + e * .014, ...[-.27, -.235].map(v => v * e).sort((a, b) => a - b), y, y + .11, EU); onEnd(e, z + e * .014, ...[-.2, .22].map(v => v * e).sort((a, b) => a - b), y + .03, y + .08, INK) };
  // A plain steering wheel; the player's own is made in vehicle/cabins.js.
  function helm({x, y, z, r, tilt}) {
    const n = far ? 6 : 12, o = [0, sin(tilt), cos(tilt)], P = (a, q) => [x + q * cos(a), y + q * sin(a) * cos(tilt), z - q * sin(a) * sin(tilt)];
    for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = a + 2 * PI / n; quad(P(a, r + .015), P(b, r + .015), P(b, r - .015), P(a, r - .015), DARK, PLAIN, o); if (!far && i % 3 === 0) quad(P(a - .09, r), P(a + .09, r), P(a + .6, .035), P(a - .6, .035), DARK, PLAIN, o) }
  }
  function build(seats, wheels, belt, grip, cab) {
    const all = [...solid, ...glass], n = all.length * 3;
    let g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), paint = new Float32Array(n), ax = new Float32Array(n * 3);
    all.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = i * 3 + k; pos.set(t.p[k], v * 3); tint.set(t.col, v * 3); paint[v] = t.what; ax.set(t.axle, v * 3) } });
    for (const [name, a, size] of [['position', pos, 3], ['tint', tint, 3], ['paint', paint, 1], ['axle', ax, 3]]) g.setAttribute(name, new THREE.BufferAttribute(a, size));
    g = mergeVertices(toCreasedNormals(g, .6), 1e-4);
    g.addGroup(0, solid.length * 3, 0); g.addGroup(solid.length * 3, glass.length * 3, 1);
    return {geometry: g, seats, grip, cab, wheels, belt, triangles: all.length, bodyTris: solid.length}
  }
  return {solid, glass, quad, box, onSide, onEnd, wheel, helm, plate, build}
}

function buildBus(kind, far) {
  const {glass, quad, box, onSide, onEnd, wheel, helm, plate, build} = kit(far), S = kind.shape, hl = S.L / 2, hw = S.W / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], y0 = .34, y1 = 1.12, y2 = 2.38, top = S.H;
  const I = INTERIORS.bus, UP = hex(I.top), LOW = hex(I.low), SEAT = hex(I.seat), POLE = hex(0xe3b21c), SCREEN = hex(0x3b8da0);
  // Lower panels between the wheel arches, the floor and the roof.
  const arch = .62, whole = [[-hl, zf - arch], [zf + arch, zr - arch], [zr + arch, hl]], doors = [[-hl + .45, -hl + 1.7], [-.2, 1.05]];
  // The two doors on the kerb side are glass from top to bottom.
  const kerb = [[-hl, doors[0][0]], [doors[0][1], zf - arch], [zf + arch, doors[1][0]], [doors[1][1], zr - arch], [zr + arch, hl]], shut = z => doors.some(d => z > d[0] - .02 && z < d[1] + .02);
  for (const e of [-1, 1]) {
    const cuts = e > 0 ? kerb : whole;
    for (const [a, b] of cuts) { onSide(e, hw, y0, .62, a, b, PLASTIC); onSide(e, hw, .62, y1, a, b, WHITE, PAINT) }
    for (const c of [zf, zr]) { onSide(e, hw, 1.04, y1, c - arch, c + arch, WHITE, PAINT); quad([e * hw, 1.04, c - arch], [e * hw, 1.04, c + arch], [e * (hw - .4), 1.04, c + arch], [e * (hw - .4), 1.04, c - arch], DARK, TRIM, [0, -1, 0]); onSide(e, hw - .4, .2, 1.04, c - arch, c + arch, DARK) }
    for (const [a, b] of cuts) onSide(e, hw + .004, .78, .9, a, b, hex(0x1d6b78));
    onSide(e, hw, y2, top - .08, -hl, hl, WHITE, PAINT);
    // Pillars and panes.
    const bays = 7, step = (S.L - .5) / bays;
    for (let i = 0; i <= bays; i++) { const z = -hl + .25 + i * step; if (e < 0 || !shut(z)) onSide(e, hw, y1, y2, z - .06, z + .06, DARK) }
    onSide(e, hw, y1, y2, -hl, -hl + .19, DARK); onSide(e, hw, y1, y2, hl - .19, hl, WHITE, PAINT);
    onSide(e, hw - .01, y1, y2, -hl + .1, hl - .1, GLASS, TRIM, glass);
    // Inside: panels under the windows, the rail over them.
    for (const [a, b] of cuts) onSide(-e, -(hw - .03), .36, y1, a, b, LOW, INSIDE);
    if (!far) { onSide(-e, -(hw - .05), y2 - .02, top - .2, -hl + .1, hl - .1, UP, INSIDE); box(...[e * .52, e * .55].sort((a, b) => a - b), 2.36, 2.39, -hl + 2.1, hl - .6, POLE, INSIDE) }
    quad([e * hw, top - .08, -hl], [e * hw, top - .08, hl], [e * (hw - .16), top, hl], [e * (hw - .16), top, -hl], WHITE, PAINT, [e, 1, 0]);
    // Mirrors on arms in front.
    box(...[e * (hw + .02), e * (hw + .22)].sort((a, b) => a - b), 1.75, 2.15, -hl - .22, -hl - .1, DARK)
  }
  // Two leaves each, in dark frames.
  for (const [a, b] of doors) for (const [p, q] of [[a, (a + b) / 2], [(a + b) / 2, b]]) {
    onSide(1, hw - .005, y0 + .08, y1, p + .05, q - .05, GLASS, TRIM, glass);
    for (const [u, v] of [[p, p + .05], [q - .05, q]]) onSide(1, hw + .006, y0, y2, u, v, DARK);
    onSide(1, hw + .006, y0, y0 + .08, p, q, DARK); onSide(1, hw + .006, y2 - .07, y2, p, q, DARK);
    if (!far) onSide(-1, -(hw - .05), 1.0, 1.03, p + .06, q - .06, POLE, INSIDE)
  }
  box(-hw + .16, hw - .16, top - .001, top, -hl, hl, WHITE, PAINT, 'lrfkb');
  box(-.75, .75, top, top + .2, -1.8, .9, hex(0xd8dad8), TRIM, 'b');
  box(-hw + .02, hw - .02, y0, y0 + .02, -hl, hl, FLOOR, INSIDE);
  // Nose: windscreen, the sign over it and the lamps. Tail: engine grille.
  onEnd(-1, -hl, -hw, hw, y0, 1.0, WHITE, PAINT); onEnd(-1, -hl, -hw, hw, 2.52, top - .04, DARK); onEnd(-1, -hl, -hw + .08, hw - .08, 1.0, 2.52, GLASS, TRIM, glass);
  onEnd(-1, -hl - .012, -.72, .62, 2.62, 2.84, hex(0x2a1c05)); onEnd(-1, -hl - .02, -.62, .3, 2.68, 2.78, hex(0xffa62b), HEAD); onEnd(-1, -hl - .012, -hw, hw, y0, .5, PLASTIC);
  onEnd(1, hl, -hw, hw, y0, 1.35, WHITE, PAINT); onEnd(1, hl, -hw, hw, 2.3, top - .04, WHITE, PAINT); onEnd(1, hl, -hw + .1, hw - .1, 1.35, 2.3, GLASS, TRIM, glass); onEnd(1, hl + .012, -.8, .8, .62, 1.1, PLASTIC);
  for (const e of [-1, 1]) {
    const s = (a, b) => [e * a, e * b].sort((p, q) => p - q);
    onEnd(-1, -hl - .014, ...s(.72, 1.12), .6, .82, LAMP, HEAD); onEnd(-1, -hl - .014, ...s(1.13, 1.23), .6, .82, AMBER);
    onEnd(1, hl + .014, ...s(.95, 1.2), 1.0, 1.3, RED, TAIL); onEnd(1, hl + .014, ...s(.95, 1.2), .82, .98, AMBER); onEnd(1, hl + .014, ...s(.95, 1.2), .7, .8, LAMP, REVERSE)
  }
  plate(-1, -hl - .012, .52); plate(1, hl + .012, .44);
  // Rows of seats, seen through the panes, and the driver's place.
  const seats = [[-.72, 1.12, -hl + 1.25, .72]], grip = {x: -.72, y: 1.29, z: -hl + .8, r: I.wheel[0], tilt: I.lie}, B = -hl;
  // The driver's place: a step up, the dash curved round it, a screen behind.
  box(-hw + .04, -.2, .36, .7, B + .5, B + 1.75, LOW, INSIDE); box(-.98, -.46, .98, 1.1, B + 1.0, B + 1.48, SEAT, INSIDE); box(-.86, -.58, .7, .98, B + 1.1, B + 1.4, DARK, INSIDE); box(-.96, -.48, 1.1, 1.86, B + 1.45, B + 1.55, SEAT, INSIDE);
  box(-hw + .05, hw - .05, .36, .99, B + .03, B + .36, LOW, INSIDE); quad([-hw + .05, 1.0, B + .02], [hw - .05, 1.0, B + .02], [hw - .05, .97, B + .4], [-hw + .05, .97, B + .4], UP, INSIDE, [0, 1, 0]);
  const front = far ? [[-1.2, .6], [-.72, .46], [-.24, .6]] : [[-1.2, .74], [-1.08, .58], [-.96, .5], [-.72, .47], [-.48, .5], [-.36, .58], [-.24, .74]];
  for (let i = 1; i < front.length; i++) {
    const [[a, p], [b, q]] = [front[i - 1], front[i]], P = (x, y, z) => [x, y, B + z];
    quad(P(a, 1.24, p - .3), P(b, 1.24, q - .3), P(b, 1.3, q - .16), P(a, 1.3, p - .16), UP, INSIDE, [0, 1, 0]); quad(P(a, 1.3, p - .16), P(b, 1.3, q - .16), P(b, 1.08, q), P(a, 1.08, p), UP, INSIDE, [0, .5, 1]);
    quad(P(a, 1.08, p), P(b, 1.08, q), P(b, 1.05, q), P(a, 1.05, p), hex(I.trim), INSIDE, [0, 0, 1]); quad(P(a, 1.05, p), P(b, 1.05, q), P(b, .7, q - .1), P(a, .7, p - .1), LOW, INSIDE, [0, 0, 1]); quad(P(a, 1.24, p - .3), P(b, 1.24, q - .3), P(b, .95, q - .3), P(a, .95, p - .3), UP, INSIDE, [0, 0, -1])
  }
  helm(grip);
  if (!far) {
    // Ticket machine, half door, the partition behind, poles and lights.
    box(-.24, -.02, .36, 1.12, B + .62, B + .9, LOW, INSIDE); box(-.22, -.04, 1.12, 1.42, B + .64, B + .8, UP, INSIDE); onEnd(1, B + .802, -.2, -.06, 1.26, 1.39, SCREEN, INSIDE); box(-.22, -.18, .7, 1.1, B + .95, B + 1.6, LOW, INSIDE);
    box(-hw + .05, -.24, .36, 1.2, B + 1.78, B + 1.82, LOW, INSIDE); onEnd(-1, B + 1.8, -hw + .05, -.24, 1.2, 2.2, GLASS, TRIM, glass);
    for (const [x, z] of [[-.22, B + 1.8], [.5, B + 1.85], [.5, -.35], [.5, 1.2], [-.5, .4], [.5, zr - 1], [-.5, zr - 1]]) box(x - .017, x + .017, .36, top - .06, z - .017, z + .017, POLE, INSIDE);
    for (const e of [-1, 1]) box(e * .75 - .09, e * .75 + .09, top - .09, top - .07, B + 1, hl - .5, hex(0xf3f3ea), INSIDE);
    box(-.3, .3, 2.5, 2.7, B + .1, B + .16, UP, INSIDE); box(-hw + .1, hw - .1, 2.4, 2.52, B + .06, B + .12, UP, INSIDE)
  }
  // The bench across the back, over the engine.
  box(-hw + .06, hw - .06, .36, .95, hl - .95, hl - .3, LOW, INSIDE); box(-1.1, 1.1, .95, 1.03, hl - .9, hl - .4, SEAT, INSIDE); box(-1.1, 1.1, 1.03, 1.55, hl - .42, hl - .32, SEAT, INSIDE);
  for (const x of [-.84, -.28, .28, .84]) seats.push([x, 1.05, hl - .62, .6]);
  for (let i = 0; i < 7; i++) for (const e of [-1, 1]) {
    const z = -hl + 3.1 + i * 1.18;
    if (e > 0 && z > -1 && z < 1.6 || z > hl - 1.3) continue;
    // Two shells side by side on one foot; a grab handle on the aisle.
    for (const c of far ? [.78] : [.6, .97]) { const w = far ? .36 : .17, s = [e * (c - w), e * (c + w)].sort((a, b) => a - b); box(...s, .78, .86, z - .3, z + .15, SEAT, INSIDE); box(...s, .86, 1.44, z + .13, z + .19, SEAT, INSIDE); if (!far) box(...s, 1.36, 1.46, z + .12, z + .2, POLE, INSIDE) }
    box(...[e * .62, e * .95].sort((a, b) => a - b), .36, .78, z - .12, z, DARK, INSIDE);
    seats.push([e * .97, .88, z - .04, .37])
  }
  for (const e of [-1, 1]) { wheel(e * (hw - .17), zf, S.r, .28, 1); wheel(e * (hw - .2), zr, S.r, .34, 2) }
  return build(seats, [[-hw + .17, S.r, zf], [hw - .17, S.r, zf], [-hw + .2, S.r, zr], [hw - .2, S.r, zr]], 1.1, grip, {bus: true, dials: {x: -.72, y: 1.19, z: B + .403, w: .4, h: .2, tilt: .63}, x: -.72, hip: 1.12, row: B + 1.25, dash: B + .47, cowl: 1.3, roofY: top - .08, header: 2.5, hw, fl: .7, glass: B, mirrors: [-1, 1].map(e => ({x: e * (hw + .12), y: 1.95, z: B - .095, w: .17, h: .36}))})
}

function buildLorry(kind, far) {
  const {glass, quad, box, onSide, onEnd, wheel, helm, plate, build} = kit(far), S = kind.shape, hl = S.L / 2, hw = S.W / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], cab = -hl + 2.05;
  const I = INTERIORS.lorry, UP = hex(I.top), LOW = hex(I.low), LINE = hex(I.lining), CLOTH = hex(I.seat), B = -hl;
  // Cab: panels, a big flat windscreen, a deflector on the roof.
  for (const e of [-1, 1]) {
    onSide(e, 1.2, .95, 1.62, -hl + .06, cab, CAB); onSide(e, 1.2, .5, .95, -hl + .06, zf - .56, CAB); onSide(e, 1.2, .5, .95, zf + .56, cab, CAB);
    quad([e * 1.2, 1.62, -hl + .06], [e * 1.2, 1.62, -hl + .3], [e * 1.16, 2.5, -hl + .42], [e * 1.16, 2.5, -hl + .2], CAB, TRIM, [e, 0, 0]);
    onSide(e, 1.18, 1.62, 2.5, -hl + 1.25, cab, CAB); onSide(e, 1.18, 2.42, 2.68, -hl + .2, cab, CAB); onSide(e, 1.17, 1.62, 2.45, -hl + .3, -hl + 1.25, GLASS, TRIM, glass);
    box(...[e * 1.2, e * 1.42].sort((a, b) => a - b), 1.7, 2.3, -hl + .1, -hl + .2, DARK);
    box(...[e * .8, e * 1.18].sort((a, b) => a - b), .45, .9, cab + .3, cab + 1.3, STEEL)
  }
  quad([-1.2, 1.55, -hl + .05], [1.2, 1.55, -hl + .05], [1.15, 2.45, -hl + .2], [-1.15, 2.45, -hl + .2], GLASS, TRIM, [0, 0, -1], glass);
  onEnd(-1, -hl + .06, -1.2, 1.2, .5, 1.55, CAB); onEnd(-1, -hl + .19, -1.17, 1.17, 2.45, 2.68, CAB); onEnd(-1, -hl + .045, -.8, .8, .95, 1.4, DARK); onEnd(-1, -hl + .045, -1.2, 1.2, .42, .62, PLASTIC);
  box(-1.18, 1.18, 2.679, 2.68, -hl + .19, cab, CAB, TRIM, 'lrfkb'); onEnd(1, cab, -1.2, 1.2, .6, 2.68, CAB);
  quad([-1, 2.68, -hl + .7], [1, 2.68, -hl + .7], [1.05, 3.4, cab - .1], [-1.05, 3.4, cab - .1], CAB, TRIM, [0, .5, -1]);
  for (const e of [-1, 1]) quad([e, 2.68, -hl + .7], [e * 1.05, 3.4, cab - .1], [e * 1.05, 2.68, cab - .1], [e, 2.68, -hl + .7], CAB, TRIM, [e, 0, 0]);
  // Inside: floor and engine hump, dash turned towards the driver, door cards,
  // the bunk behind the seats and the lockers over the windscreen.
  const grip = {x: -.62, y: 1.57, z: B + .74, r: I.wheel[0], tilt: I.lie};
  box(-1.16, 1.16, .8, .88, B + .1, cab - .02, FLOOR, INSIDE); box(-.28, .28, .88, 1.12, B + .4, cab - .5, LOW, INSIDE);
  const shelf = far ? [[-1.15, .5], [1.15, .5]] : [[-1.15, .56], [-.95, .5], [-.3, .5], [-.12, .62], [.12, .66], [.3, .52], [1.15, .5]];
  for (let i = 1; i < shelf.length; i++) {
    const [[a, p], [b, q]] = [shelf[i - 1], shelf[i]], P = (x, y, z) => [x, y, B + z];
    quad(P(a, 1.56, .09), P(b, 1.56, .09), P(b, 1.62, q - .14), P(a, 1.62, p - .14), UP, INSIDE, [0, 1, 0]); quad(P(a, 1.62, p - .14), P(b, 1.62, q - .14), P(b, 1.39, q), P(a, 1.39, p), UP, INSIDE, [0, .4, 1]);
    quad(P(a, 1.39, p), P(b, 1.39, q), P(b, 1.36, q), P(a, 1.36, p), hex(I.trim), INSIDE, [0, 0, 1]); quad(P(a, 1.36, p), P(b, 1.36, q), P(b, .88, q - .12), P(a, .88, p - .12), LOW, INSIDE, [0, 0, 1])
  }
  helm(grip);
  for (const e of [-1, 1]) { onSide(-e, -1.165, .88, 1.6, B + .3, cab - .05, LOW, INSIDE); if (!far) { box(...[e * 1.08, e * 1.165].sort((a, b) => a - b), 1.44, 1.5, B + .7, B + 1.35, UP, INSIDE); onSide(-e, -1.15, 1.62, 2.5, B + 1.27, cab - .05, LINE, INSIDE) } }
  onEnd(-1, cab - .03, -1.15, 1.15, .88, 2.64, LINE, INSIDE); box(-1.1, 1.1, .88, 1.3, cab - .5, cab - .04, LOW, INSIDE); box(-1.1, 1.1, 1.3, 1.42, cab - .5, cab - .04, CLOTH, INSIDE);
  if (!far) { box(-1.1, 1.1, 2.4, 2.62, B + .26, B + .5, LOW, INSIDE); quad([-1.15, 2.645, B + .2], [1.15, 2.645, B + .2], [1.15, 2.645, cab - .03], [-1.15, 2.645, cab - .03], LINE, INSIDE, [0, -1, 0]) }
  // Chassis, container with ribbed sides and its doors.
  box(-.45, .45, .75, 1.05, cab, hl - .05, DARK); box(-1.2, 1.2, 1.05, 1.17, cab + .15, hl - .02, PLASTIC);
  const c0 = hl - 6.12, c1 = hl - .06, y0 = 1.17, y1 = 3.76, w = 1.22, n = 15, d = (c1 - c0) / n;
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
    const z = c0 + i * d, x = [w, w, w - .045, w - .045, w], q = [0, .38, .5, .88, 1].map(k => z + k * d);
    for (let k = 0; k < 4; k++) quad([e * x[k], y0, q[k]], [e * x[k + 1], y0, q[k + 1]], [e * x[k + 1], y1, q[k + 1]], [e * x[k], y1, q[k]], WHITE, PAINT, [e, 0, 0])
  }
  box(-w, w, y1 - .001, y1, c0, c1, WHITE, PAINT, 'lrfkb'); onEnd(-1, c0, -w, w, y0, y1, WHITE, PAINT); onEnd(1, c1, -w, w, y0, y1, WHITE, PAINT);
  for (const x of [-.95, -.35, .35, .95]) box(x - .025, x + .025, y0 + .06, y1 - .06, c1, c1 + .04, STEEL);
  onEnd(1, c1 + .006, -.012, .012, y0, y1, DARK);
  for (const e of [-1, 1]) {
    const s = (a, b) => [e * a, e * b].sort((p, q) => p - q);
    onEnd(-1, -hl + .03, ...s(.72, 1.05), .66, .86, LAMP, HEAD); onEnd(-1, -hl + .03, ...s(1.06, 1.18), .66, .86, AMBER);
    onEnd(1, hl, ...s(.85, 1.15), .74, .92, RED, TAIL); onEnd(1, hl, ...s(.67, .84), .74, .92, AMBER); onEnd(1, hl, ...s(.52, .66), .74, .92, LAMP, REVERSE)
  }
  box(-1.18, 1.18, .5, .7, hl - .12, hl - .02, STEEL); box(-1.18, 1.18, .72, .94, hl - .06, hl - .005, DARK);
  plate(-1, -hl + .04, .46); plate(1, hl - .02, .55);
  const seats = [[-.62, 1.32, B + 1.15, .88], [.62, 1.32, B + 1.15, .88]];
  for (const e of [-1, 1]) { box(e * .62 - .25, e * .62 + .25, 1.18, 1.3, B + .88, B + 1.36, CLOTH, INSIDE); box(e * .62 - .16, e * .62 + .16, .88, 1.18, B + .98, B + 1.3, DARK, INSIDE); box(e * .62 - .23, e * .62 + .23, 1.3, 2.05, B + 1.35, B + 1.45, CLOTH, INSIDE); wheel(e * 1.04, zf, S.r, .3, 1); wheel(e * .98, zr, S.r, .5, 2); wheel(e * .98, zr - 1.25, S.r, .5, 2) }
  return build(seats, [[-1.04, S.r, zf], [1.04, S.r, zf], [-.98, S.r, zr], [.98, S.r, zr]], 1.55, grip, {lorry: true, dials: {x: -.62, y: 1.505, z: B + .437, w: .36, h: .19, tilt: .545}, x: -.62, hip: 1.32, row: B + 1.15, dash: B + .5, cowl: 1.62, roofY: 2.64, header: 2.42, hw: 1.17, fl: .88, glass: B + .1, mirrors: [-1, 1].map(e => ({x: e * 1.31, y: 2, z: B + .205, w: .18, h: .56}))})
}

function buildScooter(kind) {
  const {quad, box, onEnd, wheel, plate, build} = kit(), S = kind.shape, hl = S.L / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1];
  // Leg shield, footboard, body under the seat, seat, handlebar, mudguards.
  for (const [a, b, out] of [[-.3, -.27, -1], [-.3, -.27, 1]]) quad([-.24, .34, -.42 + (out > 0 ? .05 : 0)], [.24, .34, -.42 + (out > 0 ? .05 : 0)], [.2, .92, -.56 + (out > 0 ? .05 : 0)], [-.2, .92, -.56 + (out > 0 ? .05 : 0)], out < 0 ? WHITE : PLASTIC, out < 0 ? PAINT : TRIM, [0, 0, out]);
  for (const e of [-1, 1]) quad([e * .24, .34, -.42], [e * .24, .34, -.37], [e * .2, .92, -.51], [e * .2, .92, -.56], WHITE, PAINT, [e, 0, 0]);
  box(-.2, .2, .26, .34, -.42, .12, PLASTIC); box(-.18, .18, .34, .66, .08, .72, WHITE, PAINT); box(-.14, .14, .5, .7, .7, .84, WHITE, PAINT);
  box(-.15, .15, .66, .78, .0, .74, DARK); box(-.11, .11, .86, 1.02, -.66, -.48, WHITE, PAINT); box(-.33, .33, .97, 1.01, -.5, -.46, DARK);
  for (const e of [-1, 1]) { box(...[e * .3, e * .38].sort((a, b) => a - b), .95, 1.02, -.52, -.44, PLASTIC); box(...[e * .2, e * .22].sort((a, b) => a - b), 1.0, 1.2, -.5, -.48, DARK); box(...[e * .16, e * .3].sort((a, b) => a - b), 1.18, 1.28, -.51, -.48, DARK) }
  box(-.035, .035, .3, .9, zf + .04, zf + .12, STEEL); box(-.08, .08, .5, .54, zf - .24, zf + .26, WHITE, PAINT); box(-.11, .11, .24, .42, .3, zr, STEEL); box(.12, .2, .24, .36, zr - .3, hl - .08, STEEL);
  onEnd(-1, -.665, -.08, .08, .88, .99, LAMP, HEAD); onEnd(1, .845, -.09, .09, .58, .68, RED, TAIL);
  for (const e of [-1, 1]) { const s = (a, b) => [e * a, e * b].sort((p, q) => p - q); onEnd(-1, -.565, ...s(.12, .19), .8, .87, AMBER); onEnd(1, .847, ...s(.095, .135), .58, .68, AMBER) }
  box(-.1, .1, .4, .52, .84, .86, PLATE);
  wheel(0, zf, S.r, .1, 1, 12); wheel(0, zr, S.r, .11, 2, 12);
  return build([[0, .78, .16, .34], [0, .8, .52, .34]], [[0, S.r, zf], [0, S.r, zr]], .9, {bars: true, x: 0, y: 1.0, z: -.46, r: .34})
}

// Round bar between two points, for frames, forks and handlebars.
const rod = (quad, a, b, r, col, what = TRIM, n = 6) => {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), s = new THREE.Vector3(1, 0, 0).cross(d); if (s.lengthSq() < .05) s.set(0, 1, 0).cross(d); s.normalize();
  const u = d.clone().cross(s), at = (p, i) => { const q = i * 2 * PI / n, c = cos(q) * r, e = sin(q) * r; return [p[0] + s.x * c + u.x * e, p[1] + s.y * c + u.y * e, p[2] + s.z * c + u.z * e] };
  for (let i = 0; i < n; i++) { const q = (i + .5) * 2 * PI / n; quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), col, what, s.clone().multiplyScalar(cos(q)).addScaledVector(u, sin(q)).toArray()) }
};
// A body of rounded sections along z: [z, bottom, top, half width].
const shell = (quad, list, col, what, n = 8) => {
  const at = ([z, y0, y1, w], i) => { const q = i * 2 * PI / n + PI / n; return [Math.sign(cos(q)) * Math.abs(cos(q)) ** .8 * w, (y0 + y1) / 2 + Math.sign(sin(q)) * Math.abs(sin(q)) ** .8 * (y1 - y0) / 2, z] };
  for (let k = 1; k < list.length; k++) for (let i = 0; i < n; i++) { const q = (i + 1) * 2 * PI / n; quad(at(list[k - 1], i), at(list[k - 1], i + 1), at(list[k], i + 1), at(list[k], i), typeof col === 'function' ? col(k, i) : col, typeof what === 'function' ? what(k, i) : what, [cos(q), sin(q), 0]) }
  for (const [k, e] of [[0, -1], [list.length - 1, 1]]) for (let i = 1; i < n - 1; i++) quad(at(list[k], 0), at(list[k], i), at(list[k], i + 1), at(list[k], i + 1), typeof col === 'function' ? col(max1(k), i) : col, typeof what === 'function' ? what(max1(k), i) : what, [0, 0, e])
};
const max1 = k => Math.max(1, k);

// A road motorcycle without fairing, twin-cylinder.
function buildMoto(kind) {
  const {quad, box, onEnd, wheel, plate, build} = kit(), S = kind.shape, hl = S.L / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], bar = (...a) => rod(quad, ...a);
  shell(quad, [[-.46, .78, .96, .1], [-.34, .72, 1.03, .19], [-.12, .72, 1.05, .2], [.1, .74, .94, .13]], WHITE, PAINT, 10);
  shell(quad, [[.02, .74, .86, .12], [.2, .74, .85, .16], [.44, .76, .87, .16], [.7, .84, .95, .11], [.88, .92, .99, .06]], (k, i) => i > 0 && i < 4 ? DARK : WHITE, (k, i) => i > 0 && i < 4 ? TRIM : PAINT);
  // Engine: crankcase, two finned cylinders, exhausts, radiator.
  shell(quad, [[-.3, .26, .52, .14], [-.1, .22, .56, .2], [.2, .26, .54, .19]], STEEL, TRIM);
  for (const [z, l] of [[-.26, -.22], [.02, .12]]) for (let i = 0; i < 4; i++) { const t = i / 4; box(-.11, .11, .5 + t * .2, .535 + t * .2, z + l * t - .08, z + l * t + .08, i % 2 ? STEEL : PLASTIC) }
  box(-.17, .17, .42, .7, -.5, -.45, PLASTIC);
  bar([.1, .62, -.42], [.16, .3, -.44], .024, RIM); bar([.16, .3, -.44], [.17, .24, .2], .026, RIM); bar([.17, .24, .2], [.24, .42, .52], .03, RIM); bar([.24, .42, .5], [.27, .62, .98], .055, STEEL, TRIM, 8);
  // Frame, swinging arm, forks, bars, headlamp, mirrors.
  for (const e of [-1, 1]) {
    bar([e * .05, .92, -.5], [e * .15, .5, .1], .024, PLASTIC); bar([e * .15, .5, .1], [e * .1, .8, .45], .02, PLASTIC); bar([e * .11, .42, .2], [e * .11, S.r, zr], .026, STEEL); bar([e * .1, 1.0, -.5], [e * .1, S.r, zf], .026, RIM);
    bar([0, 1.04, -.5], [e * .22, 1.08, -.5], .014, DARK); bar([e * .22, 1.08, -.5], [e * .39, 1.05, -.42], .014, DARK); bar([e * .29, 1.075, -.465], [e * .4, 1.047, -.415], .02, PLASTIC);
    bar([e * .27, 1.08, -.48], [e * .33, 1.24, -.5], .008, DARK); box(...[e * .29, e * .41].sort((a, b) => a - b), 1.21, 1.29, -.52, -.5, DARK); bar([e * .1, .33, .22], [e * .28, .33, .2], .018, DARK);
    const s = (a, b) => [e * a, e * b].sort((p, q) => p - q); onEnd(-1, -.6, ...s(.17, .23), .86, .91, AMBER); onEnd(1, .93, ...s(.1, .15), .86, .91, AMBER); bar([e * .06, .88, -.52], [e * .2, .88, -.58], .01, DARK)
  }
  shell(quad, [[-.68, .84, .98, .07], [-.64, .8, 1.02, .1], [-.52, .84, 1.0, .07]], WHITE, PAINT, 10); onEnd(-1, -.685, -.065, .065, .85, .97, LAMP, HEAD); box(-.09, .09, 1.05, 1.13, -.6, -.55, DARK);
  onEnd(1, .895, -.05, .05, .925, .975, RED, TAIL); box(-.03, .03, .55, .9, .86, .9, PLASTIC); box(-.1, .1, .56, .7, .9, .915, PLATE);
  for (let i = 0; i < 5; i++) { const a = .35 + i * .42, b = a + .42, r = S.r + .03, P = (x, q) => [x, S.r + r * sin(q), zf + r * -cos(q)]; quad(P(-.07, a), P(.07, a), P(.07, b), P(-.07, b), WHITE, PAINT, [0, sin(a), -cos(a)]) }
  wheel(0, zf, S.r, .12, 1, 18); wheel(0, zr, S.r, .17, 2, 18);
  return build([[0, .84, .14, .36], [0, .9, .5, .36]], [[0, S.r, zf], [0, S.r, zr]], .95, {bars: true, x: 0, y: 1.075, z: -.43, r: .345})
}

// A farm and beach quad: four fat tyres, racks and a straddle seat.
function buildQuad(kind) {
  const {quad, box, onEnd, wheel, build} = kit(), S = kind.shape, hl = S.L / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], bar = (...a) => rod(quad, ...a);
  shell(quad, [[-.72, .5, .8, .16], [-.5, .44, .92, .2], [-.2, .42, .9, .17], [.1, .42, .78, .16], [.7, .44, .76, .18]], WHITE, PAINT, 10);
  shell(quad, [[-.12, .72, .86, .13], [.1, .72, .85, .17], [.55, .74, .88, .18], [.78, .78, .9, .13]], DARK, TRIM);
  box(-.2, .2, .26, .44, -.55, .55, PLASTIC); box(-.14, .14, .22, .4, zr - .1, zr + .1, STEEL);
  for (const e of [-1, 1]) {
    const s = (a, b) => [e * a, e * b].sort((p, q) => p - q);
    // Mudguards over each wheel, footboards, bumpers and racks.
    for (const [z, r] of [[zf, .36], [zr, .37]]) for (let i = 0; i < 5; i++) { const a = .25 + i * .53, b = a + .53, P = (x, q) => [x, S.r + r * sin(q), z - r * cos(q)]; quad(P(e * .2, a), P(e * .56, a), P(e * .56, b), P(e * .2, b), WHITE, PAINT, [0, sin(a + .26), -cos(a + .26)]); quad(P(e * .2, a), P(e * .56, a), P(e * .56, b), P(e * .2, b), PLASTIC, TRIM, [0, -sin(a + .26), cos(a + .26)]) }
    box(...s(.18, .5), .28, .32, -.28, .32, PLASTIC); bar([e * .16, .34, zf], [e * .42, S.r, zf], .024, STEEL); bar([e * .14, .32, zr], [e * .42, S.r, zr], .03, STEEL);
    bar([e * .26, .3, -.95], [e * .26, .72, -.98], .018, DARK); bar([0, 1.02, -.42], [e * .34, 1.06, -.32], .015, DARK); bar([e * .26, 1.05, -.345], [e * .38, 1.065, -.31], .021, PLASTIC);
    for (const [z0, z1, y] of [[-.86, -.5, .92], [.62, 1.0, .9]]) { bar([e * .4, y, z0], [e * .4, y, z1], .012, DARK); bar([e * .16, y, z0], [e * .16, y, z1], .012, DARK) }
    onEnd(-1, -.885, ...s(.12, .3), .72, .82, LAMP, HEAD); box(...s(.1, .32), .7, .84, -.88, -.7, PLASTIC); onEnd(1, .94, ...s(.3, .46), .62, .7, RED, TAIL); box(...s(.28, .48), .6, .72, .84, .935, PLASTIC)
  }
  for (const [z, y] of [[-.86, .92], [-.5, .92], [.62, .9], [1.0, .9]]) bar([-.4, y, z], [.4, y, z], .012, DARK);
  bar([-.26, .72, -.98], [.26, .72, -.98], .02, DARK); bar([-.26, .3, -.95], [.26, .3, -.95], .02, DARK); bar([0, .85, -.52], [0, 1.03, -.42], .03, DARK); box(-.07, .07, 1.03, 1.1, -.47, -.42, DARK);
  for (const e of [-1, 1]) { wheel(e * .47, zf, S.r, .2, 1, 14); wheel(e * .46, zr, S.r, .25, 2, 14) }
  return build([[0, .84, .22, .33], [0, .87, .58, .33]], [[-.47, S.r, zf], [.47, S.r, zf], [-.46, S.r, zr], [.46, S.r, zr]], .95, {bars: true, x: 0, y: 1.075, z: -.32, r: .32})
}

const K = (name, shape, drive, more) => ({name, length: shape.L, wide: shape.W, high: shape.H, tall: shape.H / 1.5, fixed: false, ...more, shape, drive, batch: null});
if (!streetKinds.some(k => k.name === 'bus')) streetKinds.push(
  K('bus', {L: 11.4, W: 2.5, H: 3.02, r: .48, axle: [2.65, 3.2], nose: 1, cowl: 1.1, deck: 1.35, tail: 1.35, glass: [-5.7, -5.68, 5.6, 5.68], roof: 2.3, doors: [-5.2, -3.9], y0: .34, plates: [.555, .475]},
    {mass: 11500, pull: 1.7, power: 16, top: 24, brake: 5.6, grip: 5.2, turn: .1, soft: 1.5}, {fixed: true, coat: 0xefe9da, build: buildBus, heavy: true}),
  K('lorry', {L: 8.6, W: 2.46, H: 3.76, r: .5, axle: [1.32, 1.75], nose: 1.55, cowl: 1.58, deck: 2.6, tail: 1.2, glass: [-4.25, -4.1, -2.4, -2.3], roof: 2.3, doors: [-4, -3], y0: .5, box: true, plates: [.495, .585]},
    {mass: 15000, pull: 1.4, power: 13, top: 25, brake: 5.2, grip: 4.8, turn: .11, soft: 1.6}, {build: buildLorry, heavy: true}),
  K('scooter', {L: 1.86, W: .72, H: 1.12, r: .24, axle: [.27, .3], nose: .9, cowl: .98, deck: .8, tail: .7, glass: [-.1, -.05, .4, .45], roof: .3, doors: [0, .1], y0: .24},
    {mass: 210, pull: 4.4, power: 60, top: 27, brake: 7.6, grip: 7.8, turn: .3, soft: .8}, {build: buildScooter, helmet: true, lean: 1}),
  K('moto', {L: 2.12, W: .8, H: 1.28, r: .31, axle: [.36, .35], nose: .9, cowl: .98, deck: .9, tail: .8, glass: [-.1, -.05, .4, .45], roof: .3, doors: [0, .1], y0: .24},
    {mass: 270, pull: 7.8, power: 225, top: 64, brake: 9.4, grip: 10.6, turn: .27, soft: .7}, {build: buildMoto, helmet: true, lean: 1}),
  K('quad', {L: 2.05, W: 1.18, H: 1.12, r: .3, axle: [.42, .46], nose: .85, cowl: .95, deck: .85, tail: .75, glass: [-.1, -.05, .4, .45], roof: .3, doors: [0, .1], y0: .26},
    {mass: 380, pull: 6, power: 74, top: 31, brake: 7.4, grip: 8.4, turn: .3, soft: 1.3}, {build: buildQuad, helmet: true})
);
