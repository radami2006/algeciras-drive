// The way of an aircraft at each airport: from its stand to the runway and
// away, and from the approach back to the stand. Ground points are metres on
// the map; both runways are used towards the west. Stands and taxi lines are
// approximate; the runways are those of the map data.
const { abs, atan2, cos, hypot, max, min, sin } = Math;

// Curve through the points, one sample every step metres, with its heading
// and how sharply it bends.
function track(points, step = 6) {
  const n = points.length, fine = [], at = i => i < 0 ? points[0].map((v, k) => 2 * v - points[1][k]) : i >= n ? points[n - 1].map((v, k) => 2 * v - points[n - 2][k]) : points[i];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => at(i + k)), ta = Math.sqrt(hypot(b[0] - a[0], b[1] - a[1])), tb = Math.sqrt(hypot(c[0] - b[0], c[1] - b[1])), tc = Math.sqrt(hypot(d[0] - c[0], d[1] - c[1]));
    const m = Math.ceil(tb * tb / 2);
    // Centripetal: long straights beside short turns do not overshoot.
    const slope = (p, q, r, u, v) => (q - p) / u - (r - p) / (u + v) + (r - q) / v;
    for (let j = 0; j < m; j++) {
      const t = j / m;
      fine.push([0, 1].map(k => { const M = slope(a[k], b[k], c[k], ta, tb) * tb, N = slope(b[k], c[k], d[k], tb, tc) * tb, D = c[k] - b[k]; return b[k] + M * t + (3 * D - 2 * M - N) * t * t + (M + N - 2 * D) * t ** 3 }))
    }
  }
  fine.push(points[n - 1]);
  const xs = [], zs = [];
  let left = 0;
  xs.push(fine[0][0]); zs.push(fine[0][1]);
  for (let i = 1; i < fine.length; i++) {
    let [x, z] = fine[i - 1];
    const [X, Z] = fine[i], l = hypot(X - x, Z - z);
    let s = step - left;
    while (s <= l) { xs.push(x + (X - x) * s / l); zs.push(z + (Z - z) * s / l); s += step }
    left = l - (s - step)
  }
  const count = xs.length, length = (count - 1) * step;
  return {
    length, step, xs, zs,
    pose(s, out) {
      const k = max(0, min(count - 1.001, s / step)), i = Math.floor(k), f = k - i, j = min(count - 1, i + 1), o = max(0, i - 1), q = min(count - 1, i + 2);
      out.x = xs[i] + (xs[j] - xs[i]) * f; out.z = zs[i] + (zs[j] - zs[i]) * f;
      const u0 = xs[j] - xs[o], v0 = zs[j] - zs[o], u1 = xs[q] - xs[i], v1 = zs[q] - zs[i];
      out.a = atan2(u0 + (u1 - u0) * f, -(v0 + (v1 - v0) * f));
      const a0 = atan2(u0, -v0), a1 = atan2(u1, -v1);
      out.bend = atan2(sin(a1 - a0), cos(a1 - a0)) / step;
      return out
    },
    nearest(x, z) { let b = 1e9, s = 0; for (let i = 0; i < count; i++) { const d = hypot(xs[i] - x, zs[i] - z); if (d < b) { b = d; s = i * step } } return s }
  }
}

// runway: from its east end [x, z] to the west one.
function field({ runway: [x, z, X, Z], stand, push, taxi, back, slow, climb, touchdown, ...rest }) {
  const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l, on = (s, t = 0) => [x + u * s - v * t, z + v * s + u * t];
  const out = track([...taxi, on(150 + rest.lineup), on(300 + rest.lineup), on(600 + rest.lineup), on(l), ...climb], 8);
  const arrival = track([on(-6500), on(-4000), on(-2000), on(-800), on(0), on(touchdown), on(touchdown + 250), ...back], 8);
  const along = (p, q) => [(p - x) * u + (q - z) * v, (q - z) * u - (p - x) * v];
  const place = track([stand, ...push], 2);
  const line = out.nearest(...on(rest.lineup));
  // Where the wing tips are still clear of the runway.
  let hold = 0;
  while (hold < line) { const p = out.pose(hold, {}); if (abs(along(p.x, p.z)[1]) < 46) break; hold += 2 }
  return { ...rest, touchdown, l, u, v, hold, slow: arrival.nearest(...back[slow]), a: atan2(u, -v), on, along, push: place, out, arrival, line, land: arrival.nearest(...on(touchdown)), stand }
}

const makeFields = (bay, tangier) => [
  field({
    name: 'gibraltar', x: 8230, z: -2400, runway: bay, slow: 1, lineup: 105, touchdown: 170,
    stand: [8545, -2508], push: [[8545, -2472], [8538, -2453], [8512, -2446]],
    taxi: [[8512, -2446], [8600, -2441], [8730, -2434], [8790, -2424], [8822, -2404], [8818, -2385]],
    back: [[8120, -2349], [8055, -2351], [8016, -2358], [7996, -2349], [8002, -2335], [8030, -2331], [8100, -2342], [8240, -2354], [8440, -2362], [8505, -2374], [8538, -2404], [8545, -2450], [8545, -2508]],
    climb: [[6300, -2271], [5000, -1900], [3900, -600], [3500, 1800], [3800, 6500], [4500, 12000]]
  }),
  field({
    name: 'tangier', x: -8000, z: 22400, runway: [tangier[2], tangier[3], tangier[0], tangier[1]], slow: 0, lineup: 960, touchdown: 230,
    stand: [-7973, 22735], push: [[-7969, 22788], [-7960, 22806], [-7932, 22813]],
    taxi: [[-7932, 22813], [-8010, 22815], [-8056, 22810], [-8084, 22785], [-8093, 22700], [-8108, 22300], [-8114, 22115], [-8134, 22068]],
    back: [[-8020, 22068], [-8070, 22064], [-8103, 22080], [-8112, 22120], [-8108, 22300], [-8093, 22700], [-8078, 22775], [-8040, 22803], [-7996, 22797], [-7976, 22770], [-7973, 22735]],
    climb: [[-11500, 21668], [-13000, 21000], [-13500, 19000], [-12500, 15500], [-9000, 11000]]
  })
];

export { makeFields, track };
