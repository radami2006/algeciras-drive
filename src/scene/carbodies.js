import * as THREE from 'three';
import { INTERIORS } from '../vehicle/interiors.js';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Builds the street vehicles of vehicle/kinds.js from their lines: panels with
// cut wheel arches, a see-through glasshouse over a furnished cabin, lamps,
// bumpers and wheels. One geometry per kind, with two groups: 0 everything
// solid, 1 the glass.
//
// Vertex attributes: tint (linear colour), paint (what the vertex is, below)
// and axle (y and z of the wheel centre, and 1 steered or 2 fixed; 0 = body).
const TRIM = 0, PAINT = 1, HEAD = 2, TAIL = 3, REVERSE = 4, BLUE = 5, LIVERY = 6, GREEN = 7, INSIDE = 8, PLAIN = 9;
const hex = c => new THREE.Color(c).toArray();
const PLASTIC = hex(0x26282b), DARK = hex(0x121315), WELL = hex(0x0b0c0d), SEAT = hex(0x34363b), CHROME = hex(0xb9bdc1), PLATE = hex(0xe9e9e2),
  LAMP = hex(0xdfe6ea), RED = hex(0x9c1512), AMBER = hex(0xd27812), TYRE = hex(0x17181a), RIM = hex(0xa9adb1), WHITE = [1, 1, 1], SEAM = hex(0x3b3b3d), EU = hex(0x1b3f9b), INK = hex(0x55585c), BOX = hex(0xe8e8e3), GLASS = hex(0x18242a);
const {min, max, abs, sign, sin, cos, sqrt, PI} = Math;
const lerp = (a, b, t) => a + (b - a) * t;

// far: the same outline for a car some fifty metres off, with a third of the
// triangles: no trim, linings or instruments, and rounder parts cut coarser.
function buildCar(kind, far = false) {
  const S = kind.shape, hl = S.L / 2, hw = S.W / 2, zf = -hl + S.axle[0], zr = hl - S.axle[1], R = S.r + .055, wy = S.r;
  const [gA, gB, gC, gD] = S.glass, roofY = S.roofline || S.H;
  const solid = [], glass = [];
  let axle = [0, 0, 0], shade = 1;
  const ARC = far ? 4 : 8;
  const coat = kind.coat === undefined ? null : hex(kind.coat);
  // out: a rough outward direction, which decides the winding.
  function tri(a, b, c, color, what, out, list = solid) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) return;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) [b, c] = [c, b];
    // Official cars wear a painted livery instead of the owner's colour.
    let col = color;
    if (what === PAINT && coat) { col = WHITE; what = LIVERY }
    list.push({p: [a, b, c], col: shade === 1 ? col : col.map(v => v * shade), what, axle})
  }
  const quad = (a, b, c, d, color, what, out, list) => { tri(a, b, c, color, what, out, list); tri(a, c, d, color, what, out, list) };
  // A grid of points; color and what may be functions of the cell (i, j).
  function sheet(rows, color, what, out, list) {
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
      const c = typeof color === 'function' ? color(i - 1, j - 1) : color, w = typeof what === 'function' ? what(i - 1, j - 1) : what;
      if (c) quad(rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1], c, w, out, list)
    }
  }
  function block(x0, x1, y0, y1, z0, z1, color, what = TRIM) {
    const P = (x, y, z) => [x, y, z];
    quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), color, what, [0, 1, 0]);
    quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), color, what, [0, -1, 0]);
    for (const [x, o] of [[x0, -1], [x1, 1]]) quad(P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1), color, what, [o, 0, 0]);
    for (const [z, o] of [[z0, -1], [z1, 1]]) quad(P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z), color, what, [0, 0, o])
  }

  // ---- lower body ----
  const line = [[-hl, S.nose], [lerp(-hl, gA, .45), lerp(S.nose, S.cowl, .62)], [gA, S.cowl], [gD, S.deck], [hl, S.tail]];
  const top = z => { for (let i = 1; i < line.length; i++) if (z <= line[i][0]) { const [a, b] = [line[i - 1], line[i]]; return lerp(a[1], b[1], (z - a[0]) / max(1e-6, b[0] - a[0])) } return S.tail };
  const round = S.square ? .4 : 1;
  const plan = z => {
    const f = max(0, (-z - hl + .95) / .95), t = max(0, (z - hl + .8) / .8);
    return hw * (1 - (.13 * f * f + .085 * t * t) * (.55 + .45 * round))
  };
  const EDGE = .05, shoulder = z => top(z) - EDGE;
  const side = (z, y) => { const q = (y - S.y0) / (shoulder(z) - S.y0); return plan(z) * (q < .52 ? lerp(.945, 1, q / .52) : lerp(1, .968, ((q - .52) / .48) ** 1.6)) };
  // The end faces lean in towards the top and curve back towards the corners.
  const bow = {f: .2 * round + .03, r: .12 * round + .02}, rake = {f: S.square ? .05 : .13, r: .05};
  const face = (end, x, y) => {
    const e = end < 0 ? 'f' : 'r', h = (y - S.y0) / (top(end * hl) - S.y0), sill = max(0, .3 - h) * .16;
    return [x * side(end * hl, min(y, shoulder(end * hl))), y, end * (hl - bow[e] * x * x - rake[e] * max(0, h - .42) - sill)]
  };
  const lower = z => { for (const c of [zf, zr]) { const d = abs(z - c); if (d < R) return max(S.y0, wy + sqrt(R * R - d * d)) } return S.y0 };
  const reach = sqrt(R * R - (S.y0 - wy) ** 2), cols = [];
  for (const c of [zf, zr]) for (let i = 0; i <= ARC; i++) cols.push(c - reach * cos(i * PI / ARC));
  for (const z of far ? [-hl + .42, hl - .35, gA, gD] : [-hl + .42, hl - .35, gA, gD, -.4, .1, .55, .95, ...S.doors]) if (z > -hl + .3 && z < hl - .25 && !cols.some(c => abs(c - z) < .035)) cols.push(z);
  cols.sort((a, b) => a - b);
  const zs = cols.filter((z, i) => !i || z - cols[i - 1] > .015);
  const T = far ? S.clad ? [0, .2, .55, 1] : [0, .5, 1] : S.modern ? [0, .2, .55, .8, 1] : [0, .5, .8, 1];
  for (const s of [-1, 1]) {
    const column = z => T.map(t => { const y = lerp(lower(z), shoulder(z), t); return [s * side(z, y), y, z] });
    const end = e => T.map(t => { const p = face(e, s, lerp(S.y0, shoulder(e * hl), t)); return p });
    const rows = [end(-1), ...zs.map(column), end(1)];
    sheet(rows, (i, j) => {
      return S.clad && j === 0 ? PLASTIC : WHITE
    }, (i, j) => S.clad && j === 0 ? TRIM : PAINT, [s, 0, 0]);
    // Rounded shoulder, from the side up to the top line.
    const rim = z => [[s * side(z, shoulder(z)), shoulder(z), z], [s * plan(z) * .9, top(z), z]];
    const cap = e => { const a = face(e, s, shoulder(e * hl)), b = face(e, s * .93, top(e * hl)); return [a, b] };
    sheet([cap(-1), ...zs.map(rim), cap(1)], WHITE, PAINT, [s * .6, 1, 0]);
    // Wheel wells: the arch turned inwards, and a wall behind the wheel.
    for (const c of [zf, zr]) {
      const arc = [];
      for (let i = 0; i <= ARC; i++) { const z = c - reach * cos(i * PI / ARC), y = lower(z); arc.push([[s * side(z, y), y, z], [s * (hw - .34), y, z]]) }
      for (let i = 1; i < arc.length; i++) quad(arc[i - 1][0], arc[i - 1][1], arc[i][1], arc[i][0], WELL, TRIM, [0, wy - (arc[i][0][1] + .001), c - (arc[i][0][2] + arc[i - 1][0][2]) / 2]);
      if (far) { const x = s * (hw - .34), a = arc[0][0][2], b = arc[ARC][0][2]; quad([x, .1, a], [x, .1, b], [x, wy + R, b], [x, wy + R, a], WELL, TRIM, [s, 0, 0]) }
      else for (let i = 1; i < arc.length; i++) quad(arc[i - 1][1], arc[i][1], [s * (hw - .34), .1, arc[i][1][2]], [s * (hw - .34), .1, arc[i - 1][1][2]], WELL, TRIM, [s, 0, 0]);
      if (S.clad && !far) for (let i = 1; i < arc.length; i++) {
        const lip = k => { const z = c - (reach + .05) * cos(k * PI / 8), y = max(S.y0, wy + (R + .05) * sin(k * PI / 8)); return [s * (side(z, y) + .012), y, z] }, inn = k => [arc[k][0][0] + s * .012, arc[k][0][1], arc[k][0][2]];
        quad(inn(i - 1), inn(i), lip(i), lip(i - 1), PLASTIC, TRIM, [s, 0, 0])
      }
    }
    // Door gaps, handles, mirrors and a rubbing strip.
    const strip = (z0, z1, y0, y1, c, d = .006) => { const P = (z, y) => [s * (side(z, y) + d), y, z]; const m = (z0 + z1) / 2; quad(P(z0, y0), P(m, y0), P(m, y1), P(z0, y1), c, TRIM, [s, 0, 0]); quad(P(m, y0), P(z1, y0), P(z1, y1), P(m, y1), c, TRIM, [s, 0, 0]) };
    if (!far) for (const z of S.doors) for (const [a, b] of [[0, .5], [.5, 1]]) {
      const lo = max(lower(z), S.y0 + .1), hi = shoulder(z);
      strip(z - .006, z + .006, lerp(lo, hi, a), lerp(lo, hi, b), SEAM)
    }
    if (!far) for (let i = 1; i < S.doors.length; i++) if (!S.panel || i === 1) { const z = S.doors[i] - .1, y = shoulder(z) - .11; block(min(s * side(z, y), s * (side(z, y) + .028)), max(s * side(z, y), s * (side(z, y) + .028)), y, y + .03, z - .15, z, coat || S.clad ? PLASTIC : WHITE, coat || S.clad ? TRIM : PAINT) }
    const mz = lerp(gA, gB, .3), my = top(gA) + .05, mx = s * (plan(mz) * .89 - .02), big = S.panel || S.box ? .24 : .12;
    if (!far) block(min(mx, mx + s * .1), max(mx, mx + s * .1), my - .03, my + .03, mz - .03, mz + .03, DARK);
    block(min(mx + s * .07, mx + s * .24), max(mx + s * .07, mx + s * .24), my, my + big, mz - .05, mz + .05, ...(S.dark || !S.modern && (S.clad || S.panel) ? [PLASTIC, TRIM] : [S.modern ? hex(0xe4e6e6) : WHITE, S.modern ? TRIM : PAINT]));
    if (!far) quad([mx + s * .085, my + .015, mz + .052], [mx + s * .225, my + .015, mz + .052], [mx + s * .225, my + big - .015, mz + .052], [mx + s * .085, my + big - .015, mz + .052], CHROME, TRIM, [0, 0, 1])
  }
  // Nose and tail.
  const X = far ? [-1, -.6, 0, .6, 1] : [-1, -.8, -.45, 0, .45, .8, 1];
  for (const e of [-1, 1]) {
    const h = top(e * hl), Y = far ? [S.y0, lerp(S.y0, h, .5), h - EDGE] : [S.y0, lerp(S.y0, h, S.modern ? .24 : .28), lerp(S.y0, h, .5), h - EDGE];
    sheet(Y.map(y => X.map(x => face(e, x, y))), (i) => S.clad && i === 0 ? PLASTIC : WHITE, i => S.clad && i === 0 ? TRIM : PAINT, [0, 0, e]);
    const lip = X.map(x => face(e, x, h - EDGE)), up = X.map(x => face(e, x * .93, h));
    sheet([lip, up], WHITE, PAINT, [0, .5, e])
  }
  // Something set into or onto an end face, following its curve.
  function patch(e, x0, x1, y0, y1, color, what = TRIM, d = .012, y0b = y0, y1b = y1) {
    // Thin lines go; the rest stands off a little more from the coarser face.
    if (far) { if (y1 - y0 < .055 && what === TRIM) return; d += .02 }
    const n = max(1, Math.ceil(abs(x1 - x0) / (far ? .7 : .3))), P = (t, v) => { const p = face(e, lerp(x0, x1, t), lerp(lerp(y0, y0b, t), lerp(y1, y1b, t), v)); return [p[0], p[1], p[2] + e * d] };
    for (let i = 0; i < n; i++) quad(P(i / n, 0), P((i + 1) / n, 0), P((i + 1) / n, 1), P(i / n, 1), color, what, [0, 0, e])
  }
  const rx0 = S.roof / 2, n0 = S.nose, t0 = S.tail, u = (h, k) => lerp(S.y0, h, k);
  if (S.modern) {
    // A slim slot between the lamps and a wide mouth below.
    patch(-1, -.5, .5, u(n0, .76), u(n0, .86), DARK);
    patch(-1, -.5, .5, u(n0, .26), u(n0, .56), DARK);
    for (const k of [.36, .46]) patch(-1, -.48, .48, u(n0, k), u(n0, k + .02), PLASTIC, TRIM, .016)
  } else {
    patch(-1, -.44, .44, u(n0, .66), u(n0, .84), DARK);               // grille
    patch(-1, -.4, .4, u(n0, .735), u(n0, .765), CHROME, TRIM, .018)
  }
  patch(-1, -.62, .62, u(n0, .1), u(n0, .27), DARK);                  // lower intake
  // Spanish plates, with the blue strip of the EU; a taxi's rear one is blue.
  const plate = (e, y, d, field) => { patch(e, -.27, .27, y, y + .1, field, TRIM, d); patch(e, e * -.27, e * -.235, y, y + .1, EU, TRIM, d + .003); patch(e, e * -.2, e * .22, y + .03, y + .07, field === PLATE ? INK : PLATE, TRIM, d + .003) };
  plate(-1, u(n0, .36), .02, PLATE);
  if (!S.clad) patch(-1, -.98, .98, u(n0, .5), u(n0, .54), SEAM, TRIM, .01);
  if (S.modern) for (const s of [-1, 1]) {
    // Lamps that sweep up and back; a blade of light above a darker unit.
    patch(-1, s * .5, s * .97, u(n0, .7), u(n0, .87), DARK, TRIM, .012, u(n0, .66), u(n0, .93));
    patch(-1, s * .54, s * .94, u(n0, .815), u(n0, .855), LAMP, HEAD, .02, u(n0, .87), u(n0, .91));
    patch(-1, s * .66, s * .86, u(n0, .72), u(n0, .79), LAMP, HEAD, .02, u(n0, .71), u(n0, .81));
    patch(1, s * .5, s * .985, u(t0, .73), u(t0, .86), DARK, TRIM, .008, u(t0, .7), u(t0, .95));
    patch(1, s * .53, s * .97, u(t0, .755), u(t0, .84), RED, TAIL, .016, u(t0, .76), u(t0, .93));
    patch(1, s * .7, s * .93, u(t0, .14), u(t0, .19), LAMP, REVERSE, .02)
  }
  if (S.modern) { const y = roofY - .1; block(-rx0 * .96, rx0 * .96, y - .005, y + .03, gC - .08, gC + .17, WHITE, PAINT) }
  else for (const s of [-1, 1]) {
    patch(-1, s * .5, s * .93, u(n0, .62), u(n0, .87), DARK, TRIM, .008, u(n0, S.square ? .62 : .66), u(n0, S.square ? .87 : .9));
    patch(-1, s * .52, s * .82, u(n0, .645), u(n0, .85), LAMP, HEAD, .016, u(n0, .66), u(n0, .88));
    patch(-1, s * .835, s * .92, u(n0, .67), u(n0, .87), AMBER, TRIM, .016);
    if (S.five) patch(-1, s * .66, s * .82, u(n0, .12), u(n0, .25), LAMP, HEAD, .018);
    // Tail lamps: tall at the corners of a hatch, wide on a boot.
    const tall = S.hatch || S.box || S.bed, a = tall ? .8 : .56, lo = u(t0, tall ? .56 : .66), hi = u(t0, tall ? .95 : .9);
    patch(1, s * (a - .015), s * .985, lo - .012, hi + .012, DARK, TRIM, .008);
    patch(1, s * a, s * .97, lerp(lo, hi, .36), hi, RED, TAIL, .016);
    patch(1, s * a, s * lerp(a, .97, .5), lo, lerp(lo, hi, .33), LAMP, REVERSE, .016);
    patch(1, s * lerp(a, .97, .53), s * .97, lo, lerp(lo, hi, .33), AMBER, TRIM, .016)
  }
  if (S.box || S.bed) patch(1, -.98, .98, u(t0, .14), u(t0, .5), PLASTIC, TRIM, .03);
  plate(1, u(t0, S.box || S.bed ? .24 : .58), .042, kind.band === 'taxi' ? EU : PLATE);
  if (!S.clad) patch(1, -.98, .98, u(t0, .46), u(t0, .5), SEAM, TRIM, .01);
  // One plain exhaust under the rear bumper.
  if (!far) block(-hw * .56 - .035, -hw * .56 + .035, S.y0 - .05, S.y0 + .012, hl - .5, hl - .13, CHROME);
  if (!far) block(-hw * .56 - .024, -hw * .56 + .024, S.y0 - .04, S.y0 + .002, hl - .14, hl - .126, DARK);
  // Bonnet, boot and the floor pan.
  const deckRow = (z, crown) => (far ? [-.9, 0, .9] : [-.9, -.5, 0, .5, .9]).map(x => [x * plan(z), top(z) + crown * (1 - (x / .9) ** 2), z]);
  const faceRow = e => (far ? [-.93, 0, .93] : [-.93, -.5, 0, .5, .93]).map(x => face(e, x, top(e * hl)));
  // The same columns as the sides, so that the edges meet.
  const front = zs.filter(z => z < gA + .02), rear = zs.filter(z => z > gD - .02);
  sheet([faceRow(-1), ...front.map(z => deckRow(z, .04 * min(1, (z + hl) / .6))), deckRow(gA + .1, .03)], WHITE, PAINT, [0, 1, 0]);
  if (!S.bed && !S.box) sheet([deckRow(gD - .03, .02), ...rear.map(z => deckRow(z, .025 * min(1, (hl - z) / .4))), faceRow(1)], WHITE, PAINT, [0, 1, 0]);
  quad([-hw * .9, S.y0, -hl + .25], [hw * .9, S.y0, -hl + .25], [hw * .9, S.y0, hl - .2], [-hw * .9, S.y0, hl - .2], WELL, TRIM, [0, -1, 0]);

  // ---- glasshouse ----
  const rx = S.roof / 2, sag = .055;
  const belt = (k, s) => { const z = lerp(gA, gD, k); return [s * plan(z) * .89, top(z) - .03, z] };
  const eave = (k, s) => { const z = lerp(gB, gC, k); return [s * rx * (1 - .04 * (2 * k - 1) ** 2), roofY - sag - (S.hatch ? .03 * k * k : .02 * (2 * k - 1) ** 2), z] };
  const wall = (k, t, s) => { const a = belt(k, s), b = eave(k, s), q = sin(t * PI) * .018; return [lerp(a[0], b[0], t) + s * q, lerp(a[1], b[1], t), lerp(a[2], b[2], t)] };
  const cell = (a, b, c, d, isGlass, out, what = PAINT, color = WHITE) => {
    if (isGlass) quad(a, b, c, d, GLASS, TRIM, out, glass);
    else quad(a, b, c, d, color, what, out)
  };
  for (const s of [-1, 1]) {
    const U = [0, 1], W = far ? [0, .06, 1] : [0, .05, .93, 1];
    for (const w of S.win) U.push(...w);
    U.sort((a, b) => a - b);
    if (S.panel) U.splice(-1, 0, .5, .75);
    for (let i = 1; i < U.length; i++) for (let j = 1; j < W.length; j++) {
      const m = (U[i] + U[i - 1]) / 2, open = j === 2 && S.win.some(w => m > w[0] && m < w[1]);
      // Dark pillars between the side windows, painted ones at the ends.
      const post = !open && j === 2 && m > S.win[0][0] && m < S.win.at(-1)[1];
      cell(wall(U[i - 1], W[j - 1], s), wall(U[i], W[j - 1], s), wall(U[i], W[j], s), wall(U[i - 1], W[j], s), open, [s, .2, 0], post ? TRIM : PAINT, post ? DARK : WHITE)
    }
  }
  // Windscreen and rear window, curved across, in a painted frame.
  const across = far ? [-1, -.9, 0, .9, 1] : [-1, -.9, -.45, 0, .45, .9, 1];
  const screen = (e, x, t) => {
    const k = e < 0 ? 0 : 1, a = belt(k, 1), b = eave(k, 1), q = (1 - x * x);
    // Its edge follows the pillar of the side, which bulges a little.
    const edge = abs(x) > .99 ? sign(x) * .018 * sin(t * PI) : 0;
    const crown = t > .5 ? (t - .5) * 2 * sag * q : 0;
    return [x * lerp(a[0], b[0], t) + edge, lerp(a[1], b[1], t) + crown + (e < 0 ? -.01 : 0) * (1 - t), lerp(a[2], b[2], t) + e * q * (e < 0 ? .1 : .06) * round]
  };
  for (const e of [-1, 1]) for (let i = 1; i < across.length; i++) for (const [a, b, mid] of far ? [[0, 1, true]] : [[0, .05, false], [.05, .93, true], [.93, 1, false]]) {
    const x0 = across[i - 1], x1 = across[i], frame = abs(x0 + x1) / 2 > .9;
    const wiper = e < 0 && a === 0;
    cell(screen(e, x0, a), screen(e, x1, a), screen(e, x1, b), screen(e, x0, b), mid && !frame, [0, .5, e], wiper ? TRIM : PAINT, wiper ? DARK : WHITE)
  }
  // Roof.
  const K = far ? [0, .5, 1] : [0, .33, .67, 1];
  const roofAt = (k, x) => { const a = eave(k, 1), q = 1 - x * x; return [x * a[0], a[1] + sag * q, a[2] + (k === 0 ? -.1 * q * round : k === 1 ? .06 * q * round : 0)] };
  sheet(K.map(k => across.map(x => roofAt(k, x))), WHITE, PAINT, [0, 1, 0]);

  // ---- cabin ----
  const INNER = hex(INTERIORS[kind.name].low), back = S.panel ? lerp(gA, gD, .33) : gD - .06, fz = .3, fl = S.y0 + .05;
  for (const s of [-1, 1]) { const x = z => s * (plan(z) * .895 - .03); quad([x(gA), fl, gA], [x(gA), top(gA), gA], [x(back), top(back), back], [x(back), fl, back], INNER, INSIDE, [-s, 0, 0]); const a = belt(0, s), b = belt(1, s); quad(a, b, [b[0] - s * .05, b[1], b[2]], [a[0] - s * .05, a[1], a[2]], DARK, INSIDE, [0, 1, 0]) }
  quad([-hw * .87, fl, gA], [hw * .87, fl, gA], [hw * .87, fl, back], [-hw * .87, fl, back], DARK, INSIDE, [0, 1, 0]);
  quad([-hw * .87, fl, back], [hw * .87, fl, back], [hw * .87, S.panel ? roofY - .1 : top(back) - .005, back], [-hw * .87, S.panel ? roofY - .1 : top(back) - .005, back], INNER, INSIDE, [0, 0, -1]);
  // Rear shelf behind the back seat of a saloon or coupe.
  const dash = gA + (S.panel || S.box ? .42 : .5), eye = min(roofY - .2, 1.18 + (S.H > 1.6 ? S.y0 - .05 + (roofY - 1.7) * .3 : 0));
  // Seats: hip height follows from the eye height of a seated person.
  const hip = eye - .7, row1 = dash + .78, rows = [row1], I = INTERIORS[kind.name], cowl = top(gA);
  if (!S.panel && !S.box && !S.bed) rows.push(min(row1 + .84, gD - .42));
  const sx = hw * .43, seats = [], cloth = hex(I.seat), bolster = hex(I.side), upper = hex(I.top), knee = hex(I.low), strip = hex(I.trim), wide = hw * .85;
  const [wr] = I.wheel, grip = {x: -sx, y: hip + .3, z: row1 - .44, r: wr, tilt: I.lie ?? .42};
  // The dash is a ledge under the windscreen that falls away towards the knees,
  // raised over the dials as its hood says.
  const hump = x => { const q = x + sx, d = (c, w) => Math.exp(-(((q - c) / w) ** 4)); return I.hood === 'twin' ? .045 * max(d(-.095, .085), d(.095, .085)) : I.hood === 'single' ? .062 * d(0, .13) : I.hood === 'box' ? .05 * d(0, .19) : I.hood === 'slab' ? .012 : .042 * d(0, .24) };
  const across8 = far ? [-1, 0, 1] : [-1, -.86, ...[-.24, -.19, -.1, 0, .1, .19, .24].map(v => (v - sx) / wide), .02, .32, .66, 1].sort((a, b) => a - b);
  const edge = .05, ledge = across8.map(k => {
    const x = k * wide, h = far ? 0 : hump(x), z = dash - .05 * k * k;
    return [[x, cowl - .035, gA + .03], [x, cowl - .012 + h * .6, z - .13], [x, cowl - .012 + h, z - .02], [x, cowl - .03 + h, z], [x, cowl - .05 + h * .85, z - (h > .02 ? .055 : .012)], [x, cowl - .165, z - (h > .02 ? .055 : .012)], [x, cowl - .2, z - .006], [x, cowl - .225, z - .012], [x, cowl - .4, z - .13], [x, cowl - .42, gA + .06]]
  });
  sheet(ledge, (i, j) => j < 3 ? upper : j === 6 ? strip : j < 6 ? (j === 4 ? DARK : upper) : knee, INSIDE, [0, 1, 1]);
  if (!far) {
    // Panel between the seats, tunnel and door cards.
    if (I.centre !== 'bare') { const c = I.centre === 'stack' ? .15 : .165; block(-c, c, cowl - (I.centre === 'float' ? .3 : .2), cowl - (I.centre === 'tall' ? .03 : .06), dash - .1, dash + .012, upper, INSIDE); block(-c, c, fl, cowl - .2, dash - .12, dash - .03, knee, INSIDE) }
    if (!S.panel && !S.box) { block(-.11, .11, fl, hip - .12, dash - .1, row1 - .2, knee, INSIDE); block(-.105, .105, fl, hip - .02, row1 - .2, row1 + .3, upper, INSIDE) }
    for (const s of [-1, 1]) {
      const x = z => s * (plan(z) * .895 - .035), z1 = S.doors[1] - .04, y = min(cowl, top(z1)) - .02, card = (y0, y1, za, zb, c, d) => { const P = (yy, z) => [x(z) - s * d, yy, z]; quad(P(y0, za), P(y0, zb), P(y1, zb), P(y1, za), c, INSIDE, [-s, 0, 0]) };
      card(fl + .08, y, dash - .05, z1, knee, .012); card(y - .11, y, dash - .05, z1, upper, .018);
      const ax = x(row1 - .1); block(min(ax - s * .075, ax), max(ax - s * .075, ax), hip + .1, hip + .16, row1 - .34, z1 - .03, upper, INSIDE)
    }
  }
  rows.forEach((z, r) => {
    for (const s of [-1, 1]) {
      const x = s * sx;
      if (!far) { block(x - .19, x + .19, hip - .19, hip - .02, z - .3, z + .2, cloth, INSIDE); for (const e of [-1, 1]) block(x + e * .215 - .03, x + e * .215 + .03, hip - .19, hip + .02, z - .26, z + .2, bolster, INSIDE) }
      block(x - .2, x + .2, hip - .1, hip + (r ? .36 : .47), z + .17, z + .28, cloth, INSIDE);
      if (!far) for (const e of [-1, 1]) block(x + e * .205 - .03, x + e * .205 + .03, hip - .05, hip + (r ? .3 : .4), z + .13, z + .27, bolster, INSIDE);
      if (!r && !far) block(x - .1, x + .1, hip + .51, hip + .64, z + .2, z + .27, cloth, INSIDE);
      if (!(r && S.two)) seats.push([x, hip, z, fl])
    }
  });
  // A plain steering wheel; the player's own car has it in full (vehicle/cabins.js).
  if (!far) for (let i = 0; i < 10; i++) {
    const P = (a, r) => [grip.x + r * cos(a), grip.y + r * sin(a) * cos(grip.tilt), grip.z - r * sin(a) * sin(grip.tilt)], a = i * PI / 5, b = a + PI / 5;
    quad(P(a, wr + .014), P(b, wr + .014), P(b, wr - .014), P(a, wr - .014), DARK, PLAIN, [0, sin(grip.tilt), cos(grip.tilt)]);
    if (i % 5 === 0 || i === 7) quad(P(a - .1, wr), P(a + .1, wr), P(a + .5, .03), P(a - .5, .03), DARK, PLAIN, [0, sin(grip.tilt), cos(grip.tilt)])
  }
  const mirrors = [-1, 1].map(s => { const mz = lerp(gA, gB, .3), my = top(gA) + .05, mx = s * (plan(mz) * .89 - .02), big = S.panel || S.box ? .24 : .12; return {x: mx + s * .155, y: my + big / 2, z: mz + .056, w: .13, h: big - .034} });
  const lift = hump(-sx), dials = {x: -sx, y: cowl - .1075 + lift * .42, z: dash - (lift > .02 ? .05 : .008), w: .31, h: .108 + .85 * lift, tilt: .1};
  const cab = {dials, x: -sx, sx, hip, row: row1, rows, dash, cowl, gA, gB, roofY, hw, wide, fl, rx, back, inner: plan(row1) * .895 - .035, shut: !!(S.panel || S.box), panel: !!S.panel, mirrors, header: roofY - sag, bonnet: top(gA - .3) + .2, door: S.doors[1], post: lerp(gA, gD, S.win[0][1])};

  // ---- extras ----
  if (S.spoiler) { const y = top(hl - .2); block(-hw * .68, hw * .68, y + .1, y + .13, hl - .32, hl - .1, WHITE, PAINT); for (const s of [-1, 1]) block(s * hw * .5 - .02, s * hw * .5 + .02, y - .02, y + .11, hl - .27, hl - .17, WHITE, PAINT) }
  if (S.rails) for (const s of [-1, 1]) { const x = s * (rx - .08); block(x - .018, x + .018, roofY + .005, roofY + .035, gB + .15, gC - .15, DARK); for (const z of [gB + .15, gC - .2]) block(x - .018, x + .018, roofY - .05, roofY + .01, z, z + .05, DARK) }
  if (S.bed) {
    const y = z => top(z), f = S.bed, a = gD + .02, x = z => plan(z) * .9 - .06, b = hl - .13;
    for (const s of [-1, 1]) {
      quad([s * x(a), f, a], [s * x(b), f, b], [s * x(b), y(b), b], [s * x(a), y(a), a], PLASTIC, TRIM, [-s, 0, 0]);
      quad([s * x(a), y(a), a], [s * x(b), y(b), b], [s * plan(b) * .905, y(b), b], [s * plan(a) * .905, y(a), a], PLASTIC, TRIM, [0, 1, 0]);
      const w = zr; block(min(s * x(w), s * (x(w) - .16)), max(s * x(w), s * (x(w) - .16)), f, f + .2, w - .4, w + .4, PLASTIC)
    }
    quad([-x(a), f, a], [x(a), f, a], [x(b), f, b], [-x(b), f, b], PLASTIC, TRIM, [0, 1, 0]);
    quad([-x(b), f, b], [x(b), f, b], [x(b), y(b), b], [-x(b), y(b), b], PLASTIC, TRIM, [0, 0, -1]);
    quad([-x(a), f, a], [x(a), f, a], [x(a), y(a), a], [-x(a), y(a), a], PLASTIC, TRIM, [0, 0, 1]);
    const r = [-.93, -.5, 0, .5, .93].map(q => face(1, q, top(hl))), i = r.map(p => [min(x(b), max(-x(b), p[0])), top(b), b]);
    sheet([i, r], WHITE, PAINT, [0, 1, 0])
  }
  if (S.box) {
    const a = gD + .1, b = hl - .02, w = 1.02, y = .8;
    block(-w, w, y, S.H, a, b, BOX);
    block(-w + .02, w - .02, y - .1, y, a + .05, b - .05, PLASTIC);
    // Corner profiles, a coloured band and the two rear doors.
    for (const s of [-1, 1]) {
      quad([s * (w + .006), y + .5, a + .12], [s * (w + .006), y + .5, b - .12], [s * (w + .006), y + .86, b - .12], [s * (w + .006), y + .86, a + .12], WHITE, PAINT, [s, 0, 0]);
      for (const z of [a, b - .06]) quad([s * (w + .008), y, z], [s * (w + .008), y, z + .06], [s * (w + .008), S.H, z + .06], [s * (w + .008), S.H, z], CHROME, TRIM, [s, 0, 0]);
      quad([s * .03, y + .05, b + .006], [s * (w - .06), y + .05, b + .006], [s * (w - .06), S.H - .06, b + .006], [s * .03, S.H - .06, b + .006], hex(0xcfd0cb), TRIM, [0, 0, 1]);
      block(s * .12 - .012, s * .12 + .012, y + .1, S.H - .12, b, b + .03, CHROME)
    }
    // Deflector over the cab.
    quad([-rx + .05, roofY - .03, gB + .1], [rx - .05, roofY - .03, gB + .1], [w - .08, S.H - .1, a], [-w + .08, S.H - .1, a], WHITE, PAINT, [0, 1, -1]);
    for (const s of [-1, 1]) tri([s * (rx - .05), roofY - .03, gB + .1], [s * (w - .08), S.H - .1, a], [s * (rx - .05), roofY - .03, a], WHITE, PAINT, [s, 0, 0])
  }
  if (S.panel) {
    // Sliding door rail and the gap between the two rear doors.
    for (const s of [-1, 1]) { const y = shoulder(1) - .02; block(min(s * side(1, y), s * (side(1, y) + .015)), max(s * side(1, y), s * (side(1, y) + .015)), y - .03, y, S.doors[2], hl - .5, PLASTIC) }
    block(-.006, .006, u(t0, .3), t0 - .05, hl - .06, hl + .012, SEAM)
  }
  if (kind.band === 'taxi') { block(-.24, .24, roofY - .01, roofY + .14, .08, .2, WHITE, PAINT); block(.25, .31, roofY + .02, roofY + .1, .11, .17, hex(0x1fae5a), GREEN) }
  if (kind.beacon) {
    const z = gB + (S.panel ? .3 : .42), y = roofY - (S.panel ? .02 : .005), w = S.panel ? .62 : .56;
    block(-w, w, y, y + .04, z - .1, z + .1, DARK);
    for (const s of [-1, 1]) block(min(s * .12, s * w), max(s * .12, s * w), y + .04, y + .14, z - .09, z + .09, hex(0x1d5fd0), BLUE);
    block(-.12, .12, y + .04, y + .12, z - .09, z + .09, CHROME)
  }
  const bodyTris = solid.length;

  // ---- wheels ----
  const wheels = [], N = far ? 8 : 14, tw = S.r > .34 ? .23 : .2;
  for (const [c, steer] of [[zf, 1], [zr, 2]]) for (const s of [-1, 1]) {
    axle = [wy, c, steer];
    const xo = s * (hw - .03), xi = xo - s * tw, P = (x, r, i) => [x, wy + r * sin(i * 2 * PI / N), c + r * cos(i * 2 * PI / N)];
    wheels.push([xo - s * tw / 2, wy, c]);
    const rim = S.r * .66;
    for (let i = 0; i < N; i++) {
      const o = [0, sin((i + .5) * 2 * PI / N), cos((i + .5) * 2 * PI / N)];
      quad(P(xo - s * .02, S.r, i), P(xo - s * .02, S.r, i + 1), P(xi + s * .02, S.r, i + 1), P(xi + s * .02, S.r, i), TYRE, TRIM, o);
      if (far) {
        tri(P(xo, S.r, i), P(xo, S.r, i + 1), [xo, wy, c], TYRE, TRIM, [s, 0, 0]);
        tri(P(xo + s * .012, rim, i), P(xo + s * .012, rim, i + 1), [xo + s * .012, wy, c], i % 2 ? CHROME : PLASTIC, TRIM, [s, 0, 0]);
        continue
      }
      quad(P(xo - s * .02, S.r, i), P(xo - s * .02, S.r, i + 1), P(xo, S.r * .92, i + 1), P(xo, S.r * .92, i), TYRE, TRIM, [s, o[1], o[2]]);
      quad(P(xo, S.r * .92, i), P(xo, S.r * .92, i + 1), P(xo - s * .008, rim, i + 1), P(xo - s * .008, rim, i), TYRE, TRIM, [s, 0, 0]);
      quad(P(xo - s * .008, rim, i), P(xo - s * .008, rim, i + 1), P(xo - s * .02, rim * .86, i + 1), P(xo - s * .02, rim * .86, i), RIM, TRIM, [s, 0, 0]);
      // Seven spokes over a dark well: every other slice.
      const dull = i % 2 === 1;
      quad(P(xo - s * (dull ? .07 : .022), rim * .86, i), P(xo - s * (dull ? .07 : .022), rim * .86, i + 1), P(xo - s * .015, rim * .2, i + 1), P(xo - s * .015, rim * .2, i), dull ? DARK : RIM, TRIM, [s, 0, 0]);
      tri(P(xo - s * .015, rim * .2, i), P(xo - s * .015, rim * .2, i + 1), [xo - s * .012, wy, c], CHROME, TRIM, [s, 0, 0]);
      tri(P(xi, S.r * .95, i), P(xi, S.r * .95, i + 1), [xi, wy, c], WELL, TRIM, [-s, 0, 0])
    }
  }

  const all = [...solid, ...glass], n = all.length * 3;
  let g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), paint = new Float32Array(n), ax = new Float32Array(n * 3);
  all.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = i * 3 + k; pos.set(t.p[k], v * 3); tint.set(t.col, v * 3); paint[v] = t.what; ax.set(t.axle, v * 3) } });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
  g.setAttribute('paint', new THREE.BufferAttribute(paint, 1));
  g.setAttribute('axle', new THREE.BufferAttribute(ax, 3));
  g = mergeVertices(toCreasedNormals(g, .6), 1e-4);
  // Merging keeps the order of the triangles, so the glass is still last.
  g.addGroup(0, solid.length * 3, 0); g.addGroup(solid.length * 3, glass.length * 3, 1);
  return {geometry: g, seats, grip, cab, wheels, belt: top(0), triangles: all.length, bodyTris}
}

export { buildCar, TRIM, PAINT, INSIDE, PLAIN };
