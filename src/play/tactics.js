import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { overWater, resolveMove, shieldTop, standHeight } from '../core/roam.js';
import { streetKinds } from '../vehicle/kinds.js';
import { carsNear } from '../scene/wrecks.js';

// The ground of a gunfight, for those who move by themselves (gunmen.js): a
// grid of one-metre cells round the place that knows where one can stand, what
// stops a bullet and how high it reaches. It gives the way from one point to
// another and the places to take cover. It is measured once, a little in each
// frame, and the cars in it again whenever one has moved.
const {hypot, min, max, abs, floor, ceil, sin, cos} = Math;
const N = 110, HALF = N / 2, CELLS = N * N, BUDGET = 1.1, NEAR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Work space of the search, shared: one search at a time.
const cost = new Float32Array(CELLS), from = new Int32Array(CELLS), mark = new Int32Array(CELLS), shut = new Int32Array(CELLS), heap = new Int32Array(CELLS * 2), rank = new Float32Array(CELLS);
let turn = 0, searches = 0;

class Ground {
  constructor(x, z) {
    this.x = floor(x) - HALF; this.z = floor(z) - HALF; this.cx = x; this.cz = z;
    this.open = new Uint8Array(CELLS); this.top = new Float32Array(CELLS).fill(-1e9); this.y = new Float32Array(CELLS);
    this.car = new Uint8Array(CELLS); this.carTop = new Float32Array(CELLS).fill(-1e9); this.posts = [];
    this.next = 0; this.ready = false; this.sign = ''; this.wait = 0; this.used = 0
  }
  cell(x, z) { const i = floor(x - this.x), j = floor(z - this.z); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i }
  at(c) { return [this.x + c % N + .5, this.z + floor(c / N) + .5] }
  holds(x, z, edge = 3) { return x > this.x + edge && z > this.z + edge && x < this.x + N - edge && z < this.z + N - edge }
  // Measures for about a millisecond, from the middle outwards row by row.
  measure() {
    const end = performance.now() + BUDGET;
    while (this.next < CELLS) {
      const row = floor(this.next / N), z = HALF + (row % 2 ? -ceil(row / 2) : row / 2), c = min(N - 1, max(0, z)) * N + this.next % N, [X, Z] = this.at(c);
      const base = elevation(X, Z), y = this.y[c] = standHeight(X, Z, base), top = shieldTop(X, Z);
      this.top[c] = top > y + .5 ? top : -1e9;
      this.open[c] = top > y + .6 || overWater(X, Z) || !resolveMove(X, Z, 0, true, true) ? 0 : 1;
      if (!(++this.next % 24) && performance.now() > end) return false
    }
    this.ready = true; this.cars(); return true
  }
  // The cars standing about: in the way, and something to hide behind.
  cars() {
    const list = carsNear(this.cx, this.cz, HALF).filter(c => abs(c.v || 0) < 1.5 && hypot(c.vx || 0, c.vz || 0) < 1.5 && !c.T?.air);
    if (hub.walker && !hub.craft && this.holds(hub.x, hub.z)) list.push({x: hub.x, z: hub.z, a: hub.angle, kind: hub.carKind ?? 0});
    const sign = list.map(c => (c.x * 2 | 0) + ',' + (c.z * 2 | 0) + ',' + (c.a * 6 | 0)).join(';');
    if (sign === this.sign && this.posts.length) return;
    this.sign = sign; this.car.fill(0); this.carTop.fill(-1e9);
    for (const c of list) {
      const k = streetKinds[c.kind], w = c.hw ?? (k?.wide ?? 1.9) / 2, l = c.hl ?? (k?.length ?? 4.4) / 2, u = cos(c.a), v = sin(c.a), r = hypot(w, l) + 1;
      for (let x = floor(c.x - r) + .5; x < c.x + r; x++) for (let z = floor(c.z - r) + .5; z < c.z + r; z++) {
        const i = this.cell(x, z); if (i < 0) continue;
        const a = abs((x - c.x) * u + (z - c.z) * v), b = abs((x - c.x) * v - (z - c.z) * u);
        if (a < w + .42 && b < l + .42) this.car[i] = 1;
        if (a < w + .2 && b < l + .2) this.carTop[i] = this.y[i] + (c.h ?? 1.42 * (k?.tall ?? 1))
      }
    }
    // Cells with something solid beside them.
    this.posts.length = 0;
    for (let c = N; c < CELLS - N; c++) {
      if (!this.free(c)) continue;
      const i = c % N; if (!i || i === N - 1) continue;
      for (const [a, b] of NEAR8) { const o = c + a + b * N; if (max(this.top[o], this.carTop[o]) > this.y[c] + .85) { this.posts.push(c); break } }
    }
  }
  free(c) { return this.open[c] === 1 && !this.car[c] }
  stand(x, z) { const c = this.cell(x, z); return c >= 0 && this.free(c) }
  // The open cell closest to a point.
  close(x, z, r = 4) {
    const c = this.cell(x, z); if (c >= 0 && this.free(c)) return c;
    let best = -1, d = 1e9;
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const o = this.cell(x + i, z + j); if (o < 0 || !this.free(o)) continue; const e = i * i + j * j; if (e < d) { d = e; best = o } }
    return best
  }
  // Would a bullet get from one point to the other? By the cells, so roughly.
  clear(ax, ay, az, bx, by, bz) {
    const d = hypot(bx - ax, bz - az), n = max(2, ceil(d / .7)), first = this.cell(ax, az);
    for (let i = 1; i < n; i++) {
      const t = i / n, c = this.cell(ax + (bx - ax) * t, az + (bz - az) * t), y = ay + (by - ay) * t;
      if (c < 0 || c === first) continue;
      if (this.top[c] > y || this.carTop[c] > y || this.y[c] > y) return false
    }
    return true
  }
  straight(ax, az, bx, bz) {
    const d = hypot(bx - ax, bz - az), n = max(1, ceil(d / .45));
    for (let i = 1; i <= n; i++) { const c = this.cell(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (c < 0 || !this.free(c)) return false }
    return true
  }
  // The way on foot, as points; null if there is none, undefined if it has to
  // wait for another frame. shy: a point to keep out of sight of.
  way(ax, az, bx, bz, shy = null) {
    if (searches <= 0) return undefined;
    const a = this.close(ax, az), b = this.close(bx, bz, 3);
    if (a < 0 || b < 0) return null;
    searches--; turn++;
    const gi = b % N, gj = floor(b / N), guess = c => { const x = abs(c % N - gi), z = abs(floor(c / N) - gj); return max(x, z) + .414 * min(x, z) };
    let size = 0;
    const push = c => { let i = size++; while (i) { const p = i - 1 >> 1; if (rank[heap[p]] <= rank[c]) break; heap[i] = heap[p]; i = p } heap[i] = c };
    const pop = () => { const best = heap[0], c = heap[--size]; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= size) break; if (k + 1 < size && rank[heap[k + 1]] < rank[heap[k]]) k++; if (rank[heap[k]] >= rank[c]) break; heap[i] = heap[k]; i = k } heap[i] = c; return best };
    cost[a] = 0; from[a] = -1; mark[a] = turn; rank[a] = guess(a); push(a);
    let found = false;
    while (size) {
      const c = pop(); if (c === b) { found = true; break }
      if (shut[c] === turn) continue; shut[c] = turn;
      const i = c % N, j = floor(c / N);
      for (const [u, v] of NEAR8) {
        if (i + u < 0 || j + v < 0 || i + u >= N || j + v >= N) continue;
        const o = c + u + v * N;
        if (shut[o] === turn || !this.free(o) || abs(this.y[o] - this.y[c]) > .9 || u && v && (!this.free(c + u) || !this.free(c + v * N)) || size >= heap.length - 1) continue;
        let g = cost[c] + (u && v ? 1.414 : 1);
        if (shy && (i + j & 1) === 0) { const [x, z] = this.at(o), d = hypot(x - shy.x, z - shy.z); if (d < 9 || this.clear(x, this.y[o] + 1.3, z, shy.x, shy.y + 1.4, shy.z)) g += d < 9 ? 6 : 2.2 }
        if (mark[o] === turn && cost[o] <= g) continue;
        mark[o] = turn; cost[o] = g; from[o] = c; rank[o] = g + guess(o); push(o)
      }
    }
    if (!found) return null;
    const cells = []; for (let c = b; c >= 0; c = from[c]) cells.push(this.at(c)); cells.reverse();
    // Straight lines between the corners.
    const out = []; let k = 0;
    while (k < cells.length - 1) { let n = min(cells.length - 1, k + 26); while (n > k + 1 && !this.straight(...cells[k], ...cells[n])) n--; out.push(cells[n]); k = n }
    if (this.stand(bx, bz) && out.length) out[out.length - 1] = [bx, bz];
    return out.length ? out : [this.at(b)]
  }
  // Somewhere the danger cannot see one crouching, from which one can shoot
  // back: standing up, or with a step to the side. want: the distance to keep;
  // side: the direction to come at them from; taken: posts of the others.
  cover(n, danger, {want = 18, reach = 26, side = null, taken = [], tight = 1.1, least = 5, check = () => true} = {}) {
    const list = [], dy = danger.y;
    for (const c of this.posts) {
      const [x, z] = this.at(c), go = hypot(x - n.x, z - n.z); if (go > reach) continue;
      const d = hypot(x - danger.x, z - danger.z); if (d < least) continue;
      let s = go * .85 + abs(d - want) * tight;
      if (side !== null) { const a = Math.atan2(x - danger.x, z - danger.z) - side; s += 11 * (1 - cos(a)) }
      if (list.length === 14 && s >= list[13].s || taken.some(t => hypot(t.x - x, t.z - z) < 2.2)) continue;
      let i = min(list.length, 13); while (i && list[i - 1].s > s) { list[i] = list[i - 1]; i-- } list[i] = {c, x, z, s, d}
    }
    for (const q of list) {
      const y = this.y[q.c]; if (this.clear(danger.x, dy + 1.45, danger.z, q.x, y + .75, q.z)) continue;
      if (this.clear(q.x, y + 1.5, q.z, danger.x, dy + 1.1, danger.z) && check(q.x, q.z)) return {x: q.x, z: q.z, low: true, px: q.x, pz: q.z};
      const ux = (danger.z - q.z) / q.d, uz = -(danger.x - q.x) / q.d;
      for (const k of [1.1, -1.1, 1.9, -1.9]) {
        const x = q.x + ux * k, z = q.z + uz * k;
        if (this.stand(x, z) && this.clear(x, y + 1.5, z, danger.x, dy + 1.1, danger.z) && check(x, z)) return {x: q.x, z: q.z, low: false, px: x, pz: z}
      }
    }
    return null
  }
  // A cell out of sight at some distance, to come from or to go to.
  hidden(eye, x, z, near, far, dir = null) {
    let best = null, score = 1e9;
    for (let i = 0; i < 90; i++) {
      const a = dir === null ? Math.random() * 6.283 : dir + (Math.random() - .5) * (.6 + i * .06), r = near + Math.random() * (far - near), X = x + sin(a) * r, Z = z + cos(a) * r, c = this.cell(X, Z);
      if (c < 0 || !this.free(c)) continue;
      const seen = this.clear(eye.x, eye.y + 1.6, eye.z, X, this.y[c] + 1.4, Z), s = (seen ? 40 : 0) + i * .3;
      if (s < score) { score = s; best = {x: X, z: Z, seen} }
      if (!seen) break
    }
    return best
  }
}
// The grounds in use: two at most, the older one goes.
const grounds = [];
let clock = 0;
function ground(x, z, x2 = x, z2 = z) {
  let g = grounds.find(g => g.holds(x, z) && g.holds(x2, z2));
  if (!g) { g = new Ground((x + x2) / 2, (z + z2) / 2); if (!g.holds(x, z) || !g.holds(x2, z2)) return null; grounds.push(g); if (grounds.length > 3) grounds.splice(grounds.reduce((m, o, i) => o.used < grounds[m].used ? i : m, 0), 1) }
  g.used = clock; return g
}
function survey(dt) {
  clock += dt; searches = 2;
  const g = grounds.find(g => !g.ready); if (g) return void g.measure();
  for (const g of grounds) if (clock - g.used < 2 && (g.wait -= dt) <= 0) { g.wait = .8; g.cars(); break }
}
// A mission has put things there or taken them away.
const forget = (x, z) => { for (let i = grounds.length - 1; i >= 0; i--) if (grounds[i].holds(x, z, -4)) grounds.splice(i, 1) };
hub.tactics = {ground, forget, grounds};
export { ground, survey, forget };
