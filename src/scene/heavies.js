import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { streetKinds } from '../vehicle/kinds.js';

// The working vehicles of the traffic: a city bus, a rigid lorry with a
// twenty-foot container and a scooter. Same vertex format as carbodies.js
// (tint, paint, axle; solid first, glass last), so streetcars.js draws them
// like any other. Makes and lines are invented; sizes are the usual ones.
const TRIM = 0, PAINT = 1, HEAD = 2, TAIL = 3, REVERSE = 4;
const hex = c => new THREE.Color(c).toArray(), {sin, cos, PI, sign} = Math;
const WHITE = [1, 1, 1], DARK = hex(0x121315), PLASTIC = hex(0x26282b), SEAT = hex(0x2f4d63), STEEL = hex(0x5c6166), LAMP = hex(0xdfe6ea), RED = hex(0x9c1512),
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
  function build(seats, wheels, belt) {
    const all = [...solid, ...glass], n = all.length * 3;
    let g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), paint = new Float32Array(n), ax = new Float32Array(n * 3);
    all.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = i * 3 + k; pos.set(t.p[k], v * 3); tint.set(t.col, v * 3); paint[v] = t.what; ax.set(t.axle, v * 3) } });
    for (const [name, a, size] of [['position', pos, 3], ['tint', tint, 3], ['paint', paint, 1], ['axle', ax, 3]]) g.setAttribute(name, new THREE.BufferAttribute(a, size));
    g = mergeVertices(toCreasedNormals(g, .6), 1e-4);
    g.addGroup(0, solid.length * 3, 0); g.addGroup(solid.length * 3, glass.length * 3, 1);
    return {geometry: g, seats, wheels, belt, triangles: all.length, bodyTris: solid.length}
  }
  return {solid, glass, quad, box, onSide, onEnd, wheel, plate, build}
}

function buildBus(kind, far) {
  const {glass, quad, box, onSide, onEnd, wheel, plate, build} = kit(far), S = kind.shape, hl = S.L / 2, hw = S.W / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], y0 = .34, y1 = 1.12, y2 = 2.38, top = S.H;
  // Lower panels between the wheel arches, the floor and the roof.
  const arch = .62, cuts = [[-hl, zf - arch], [zf + arch, zr - arch], [zr + arch, hl]];
  for (const e of [-1, 1]) {
    for (const [a, b] of cuts) { onSide(e, hw, y0, .62, a, b, PLASTIC); onSide(e, hw, .62, y1, a, b, WHITE, PAINT) }
    for (const c of [zf, zr]) { onSide(e, hw, 1.04, y1, c - arch, c + arch, WHITE, PAINT); quad([e * hw, 1.04, c - arch], [e * hw, 1.04, c + arch], [e * (hw - .4), 1.04, c + arch], [e * (hw - .4), 1.04, c - arch], DARK, TRIM, [0, -1, 0]); onSide(e, hw - .4, .2, 1.04, c - arch, c + arch, DARK) }
    onSide(e, hw + .004, .78, .9, -hl + .2, zf - arch, hex(0x1d6b78)); onSide(e, hw + .004, .78, .9, zf + arch, zr - arch, hex(0x1d6b78)); onSide(e, hw + .004, .78, .9, zr + arch, hl - .1, hex(0x1d6b78));
    onSide(e, hw, y2, top - .08, -hl, hl, WHITE, PAINT);
    // Pillars and panes.
    const bays = 7, step = (S.L - .5) / bays;
    for (let i = 0; i <= bays; i++) { const z = -hl + .25 + i * step; onSide(e, hw, y1, y2, z - .06, z + .06, DARK) }
    onSide(e, hw, y1, y2, -hl, -hl + .19, DARK); onSide(e, hw, y1, y2, hl - .19, hl, WHITE, PAINT);
    onSide(e, hw - .01, y1, y2, -hl + .1, hl - .1, GLASS, TRIM, glass);
    quad([e * hw, top - .08, -hl], [e * hw, top - .08, hl], [e * (hw - .16), top, hl], [e * (hw - .16), top, -hl], WHITE, PAINT, [e, 1, 0]);
    // Mirrors on arms in front.
    box(...[e * (hw + .02), e * (hw + .22)].sort((a, b) => a - b), 1.75, 2.15, -hl - .22, -hl - .1, DARK)
  }
  // Doors on the kerb side: dark, with a line down the middle.
  for (const z of [-hl + .45, -.2]) { onSide(1, hw + .012, y0 + .04, y2 - .05, z, z + 1.25, hex(0x20282c)); onSide(1, hw + .02, y0 + .1, y2 - .1, z + .1, z + .57, hex(0x3b4a52)); onSide(1, hw + .02, y0 + .1, y2 - .1, z + .68, z + 1.15, hex(0x3b4a52)) }
  box(-hw + .16, hw - .16, top - .001, top, -hl, hl, WHITE, PAINT, 'lrfkb');
  box(-.75, .75, top, top + .2, -1.8, .9, hex(0xd8dad8), TRIM, 'b');
  box(-hw + .02, hw - .02, y0, y0 + .02, -hl, hl, FLOOR);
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
  const seats = [[-.72, 1.12, -hl + 1.25]];
  box(-.98, -.46, .36, 1.1, -hl + 1.0, -hl + 1.5, SEAT); box(-.98, -.46, 1.1, 1.75, -hl + 1.46, -hl + 1.56, SEAT); box(-hw + .1, hw - .1, .36, 1.2, -hl + .12, -hl + .5, DARK);
  for (let i = 0; i < 7; i++) for (const e of [-1, 1]) {
    const z = -hl + 3.1 + i * 1.18;
    if (e > 0 && z > -1 && z < 1.6) continue;
    box(...[e * .42, e * 1.14].sort((a, b) => a - b), .5, .86, z - .3, z + .15, SEAT, TRIM, 'b'); box(...[e * .42, e * 1.14].sort((a, b) => a - b), .86, 1.42, z + .1, z + .2, SEAT, TRIM, 'b');
    seats.push([e * .92, .88, z - .04])
  }
  for (const e of [-1, 1]) { wheel(e * (hw - .17), zf, S.r, .28, 1); wheel(e * (hw - .2), zr, S.r, .34, 2) }
  return build(seats, [[-hw + .17, S.r, zf], [hw - .17, S.r, zf], [-hw + .2, S.r, zr], [hw - .2, S.r, zr]], 1.1)
}

function buildLorry(kind, far) {
  const {glass, quad, box, onSide, onEnd, wheel, plate, build} = kit(far), S = kind.shape, hl = S.L / 2, hw = S.W / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], cab = -hl + 2.05;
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
  box(-1.12, 1.12, .55, .6, -hl + .1, cab, FLOOR); box(-1.1, 1.1, .6, 1.5, -hl + .1, -hl + .45, DARK);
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
  const seats = [[-.62, 1.32, -hl + 1.15], [.62, 1.32, -hl + 1.15]];
  for (const e of [-1, 1]) { box(e * .62 - .25, e * .62 + .25, .6, 1.3, -hl + .85, -hl + 1.35, SEAT); box(e * .62 - .23, e * .62 + .23, 1.3, 2.0, -hl + 1.33, -hl + 1.43, SEAT); wheel(e * 1.04, zf, S.r, .3, 1); wheel(e * .98, zr, S.r, .5, 2); wheel(e * .98, zr - 1.25, S.r, .5, 2) }
  return build(seats, [[-1.04, S.r, zf], [1.04, S.r, zf], [-.98, S.r, zr], [.98, S.r, zr]], 1.55)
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
  return build([[0, .78, .16], [0, .8, .52]], [[0, S.r, zf], [0, S.r, zr]], .9)
}

const K = (name, shape, drive, more) => ({name, length: shape.L, wide: shape.W, high: shape.H, tall: shape.H / 1.5, fixed: false, ...more, shape, drive, batch: null});
if (!streetKinds.some(k => k.name === 'bus')) streetKinds.push(
  K('bus', {L: 11.4, W: 2.5, H: 3.02, r: .48, axle: [2.65, 3.2], nose: 1, cowl: 1.1, deck: 1.35, tail: 1.35, glass: [-5.7, -5.68, 5.6, 5.68], roof: 2.3, doors: [-5.2, -3.9], y0: .34, plates: [.555, .475]},
    {mass: 11500, pull: 1.7, power: 16, top: 24, brake: 5.6, grip: 5.2, turn: .1, soft: 1.5}, {fixed: true, coat: 0xefe9da, build: buildBus, heavy: true}),
  K('lorry', {L: 8.6, W: 2.46, H: 3.76, r: .5, axle: [1.32, 1.75], nose: 1.55, cowl: 1.58, deck: 2.6, tail: 1.2, glass: [-4.25, -4.1, -2.4, -2.3], roof: 2.3, doors: [-4, -3], y0: .5, box: true, plates: [.495, .585]},
    {mass: 15000, pull: 1.4, power: 13, top: 25, brake: 5.2, grip: 4.8, turn: .11, soft: 1.6}, {build: buildLorry, heavy: true}),
  K('scooter', {L: 1.86, W: .72, H: 1.12, r: .24, axle: [.27, .3], nose: .9, cowl: .98, deck: .8, tail: .7, glass: [-.1, -.05, .4, .45], roof: .3, doors: [0, .1], y0: .24},
    {mass: 210, pull: 4.4, power: 60, top: 27, brake: 7.6, grip: 7.8, turn: .3, soft: .8}, {build: buildScooter, helmet: true})
);
