import { abs, cos, hypot, max, min, sin } from '../core/network.js';

// How two cars share a blow. A body is a rectangle on the ground:
//   x z a      centre and heading (forward is sin a, -cos a)
//   w l m      half width, half length, mass
//   vx vz      velocity now
//   move(dx,dz) shifts it unless something solid is in the way; says whether
//   kick(dvx,dvz,spin) changes its velocity and sets it turning
// Used by scene/traffic.js for the player's car, the traffic, loose cars and
// the police units alike.

const reach = (b, ux, uz) => b.w * abs(ux * cos(b.a) + uz * sin(b.a)) + b.l * abs(ux * sin(b.a) - uz * cos(b.a));

// The push that separates B from A along the shallowest axis, or null.
function overlap(A, B, ax = A.x, az = A.z) {
  const dx = B.x - ax, dz = B.z - az, far = A.l + B.l + A.w + B.w;
  if (abs(dx) > far || abs(dz) > far) return null;
  let best = Infinity, nx = 0, nz = 0;
  for (const [ux, uz] of [[cos(A.a), sin(A.a)], [sin(A.a), -cos(A.a)], [cos(B.a), sin(B.a)], [sin(B.a), -cos(B.a)]]) {
    const d = dx * ux + dz * uz, gap = reach(A, ux, uz) + reach(B, ux, uz) - abs(d);
    if (gap <= 0) return null;
    if (gap < best) { best = gap; nx = d < 0 ? -ux : ux; nz = d < 0 ? -uz : uz }
  }
  return {depth: best, nx, nz}
}
// After a long frame the cars may already be deep in one another, and the
// shallowest way out would be sideways. Go back along the approach and take
// the side that touched first.
function meet(A, B, dt) {
  const hit = overlap(A, B), vx = A.vx - B.vx, vz = A.vz - B.vz;
  if (!hit || hypot(vx, vz) * dt < .5) return hit;
  for (let k = 1; k < 6; k++) {
    const back = dt * (1 - k / 6), early = overlap(A, B, A.x - vx * back, A.z - vz * back);
    if (!early) continue;
    const {nx, nz} = early;
    return {nx, nz, depth: max(.01, reach(A, nx, nz) + reach(B, nx, nz) - (B.x - A.x) * nx - (B.z - A.z) * nz)}
  }
  return hit
}

// Where they touch: the middle of the corners of each inside the other.
function touch(A, B) {
  let x = 0, z = 0, n = 0;
  for (const [P, O] of [[A, B], [B, A]]) for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const X = P.x + i * P.w * cos(P.a) + j * P.l * sin(P.a), Z = P.z + i * P.w * sin(P.a) - j * P.l * cos(P.a);
    const u = (X - O.x) * cos(O.a) + (Z - O.z) * sin(O.a), v = (X - O.x) * sin(O.a) - (Z - O.z) * cos(O.a);
    if (abs(u) <= O.w + .06 && abs(v) <= O.l + .06) { x += X; z += Z; n++ }
  }
  return n ? {x: x / n, z: z / n} : {x: (A.x + B.x) / 2, z: (A.z + B.z) / 2}
}

// Tyres hold a car against turning, so it takes more than its bare inertia.
const inertia = b => b.m * (b.w * b.w + b.l * b.l) / 3 * 1.9;

// Pull the two apart and share the blow. Returns the closing speed, how much
// each one's speed changed and the point, or null when they were parting.
function collide(A, B, hit) {
  const {nx, nz, depth} = hit, p = touch(A, B), share = B.m / (A.m + B.m);
  if (B.move(nx * depth * (1 - share), nz * depth * (1 - share))) A.move(-nx * depth * share, -nz * depth * share);
  else A.move(-nx * depth, -nz * depth);
  const vx = A.vx - B.vx, vz = A.vz - B.vz, close = vx * nx + vz * nz;
  if (close <= .05) return null;
  const ax = p.x - A.x, az = p.z - A.z, bx = p.x - B.x, bz = p.z - B.z, IA = inertia(A), IB = inertia(B);
  const ca = ax * nz - az * nx, cb = bx * nz - bz * nx;
  // Sheet metal folds: hardly any of a hard blow comes back.
  const j = (1 + (close > 2 ? .16 : 0)) * close / (1 / A.m + 1 / B.m + ca * ca / IA + cb * cb / IB);
  // Scraping past drags them along a little.
  const slide = -vx * nz + vz * nx, f = max(-.22 * j, min(.22 * j, slide / (1 / A.m + 1 / B.m)));
  const jx = nx * j - nz * f, jz = nz * j + nx * f;
  A.kick(-jx / A.m, -jz / A.m, -(ax * jz - az * jx) / IA);
  B.kick(jx / B.m, jz / B.m, (bx * jz - bz * jx) / IB);
  return {close, a: j / A.m, b: j / B.m, x: p.x, z: p.z}
}

export { collide, meet, overlap };
