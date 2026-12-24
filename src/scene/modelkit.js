// Collector for the models that fleetkit.js draws: ships, aircraft and what
// moves with them. It only knows about arrays, so a model can be built and
// looked at without a renderer.
//
// Local axes: bow or nose to -z, +x to starboard, y up from the waterline or
// the ground. Every vertex carries a colour and a mark, read by the shader:
//   0 plain, 1 times the first livery colour, 2 times the second,
//   3 strip of windows (uv in metres), 4 dark glass, 5 stacked containers,
//   6 name of the operator (uv 0..1) in the colour given, 7 the same in the
//   first livery colour, 8 round ports, 9 lamp lit at dusk, 10 undercarriage
//   (folded away in flight), 11 cabin windows of an aircraft
const { PI, abs, cos, hypot, max, min, sin } = Math;
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
const lerp = (a, b, t) => a + (b - a) * t;

function modelKit() {
  const P = [], N = [], C = [], U = [];
  const put = (p, n, c, mark, uv) => {
    P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]);
    C.push(lin(c >> 16 & 255), lin(c >> 8 & 255), lin(c & 255), mark);
    U.push(uv ? uv[0] : 0, uv ? uv[1] : 0)
  };
  // A flat convex face.
  function face(points, c, mark = 0, uvs = null) {
    let n = [0, 1, 0];
    for (let i = 2; i < points.length; i++) {
      const q = cross(sub(points[i - 1], points[0]), sub(points[i], points[0]));
      if (hypot(...q) > 1e-7) { n = unit(q); break }
    }
    for (let i = 2; i < points.length; i++) for (const j of [0, i - 1, i]) put(points[j], n, c, mark, uvs?.[j])
  }
  // Base at y, centred on x and z.
  function box(x, y, z, w, h, d, c, mark = 0, a = 0) {
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2 * cos(a) - j * d / 2 * sin(a), z + i * w / 2 * sin(a) + j * d / 2 * cos(a)]);
    for (let i = 0; i < 4; i++) { const [u, v] = p[i], [U, V] = p[(i + 1) % 4]; face([[u, y, v], [U, y, V], [U, y + h, V], [u, y + h, v]], c, mark) }
    face(p.map(([u, v]) => [u, y + h, v]), c, mark)
  }
  // A skin through rows of points, with smooth normals. c and mark may be
  // functions of (row, column).
  function loft(rows, c, mark = 0, closed = false) {
    const m = rows[0].length, at = (i, k) => rows[max(0, min(rows.length - 1, i))][closed ? (k + m) % m : max(0, min(m - 1, k))];
    const normal = (i, k) => {
      let q = cross(sub(at(i + 1, k), at(i - 1, k)), sub(at(i, k + 1), at(i, k - 1)));
      if (hypot(...q) < 1e-6) q = cross(sub(at(i + 1, k + 1), at(i - 1, k)), sub(at(i, k + 1), at(i + 1, k)));
      return unit(q)
    };
    const ns = rows.map((r, i) => r.map((_, k) => normal(i, k)));
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < (closed ? m : m - 1); k++) {
      const j = (k + 1) % m, hue = typeof c === 'function' ? c(i - 1, k) : c, sign = typeof mark === 'function' ? mark(i - 1, k) : mark;
      if (hue === null) continue;
      const q = [[i - 1, k], [i - 1, j], [i, j], [i, k]];
      for (const t of [0, 1, 2, 0, 2, 3]) put(rows[q[t][0]][q[t][1]], ns[q[t][0]][q[t][1]], hue, sign)
    }
  }
  // Round bar between two points; R is the radius at the far end.
  function bar(a, b, r, c, n = 6, R = r, mark = 0) {
    const w = unit(sub(b, a)), s = unit(abs(w[1]) > .9 ? cross(w, [1, 0, 0]) : cross(w, [0, 1, 0])), t = cross(w, s);
    const ring = (p, q) => Array.from({ length: n }, (_, i) => { const e = i * 2 * PI / n; return p.map((v, k) => v + q * (cos(e) * s[k] + sin(e) * t[k])) });
    const A = ring(a, r), B = ring(b, R);
    loft([A, B], c, mark, true);
    if (R > .02) face(B, c, mark)
  }
  // Rings about an axis along z: [z, radius] stations round (x, y).
  function turned(x, y, stations, c, n = 12, mark = 0) {
    loft(stations.map(([z, r]) => Array.from({ length: n }, (_, i) => [x + r * cos(i * 2 * PI / n), y + r * sin(i * 2 * PI / n), z])), c, mark, true)
  }
  // Glazing along a side at x, from z to Z; or across, along x, at z.
  const glaze = (x, y, z, Z, h, mark = 3, c = 0xeceae4) => face([[x, y, z], [x, y, Z], [x, y + h, Z], [x, y + h, z]], c, mark, [[z, 0], [Z, 0], [Z, h], [z, h]]);
  const glazeAcross = (x, X, y, z, h, lean = 0, mark = 3, c = 0xeceae4) => face([[x, y, z], [X, y, z], [X, y + h, z + lean], [x, y + h, z + lean]], c, mark, [[x, 0], [X, 0], [X, h], [x, h]]);
  // The name along a side, readable from outside: s is the side (-1 or 1).
  const name = (s, x, y, z0, z1, h, c, mark = 6, lean = 0) => face([[s * x, y, z0], [s * x, y, z1], [s * (x + lean), y + h, z1], [s * (x + lean), y + h, z0]], c, mark,
    s > 0 ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 1], [1, 1], [1, 0], [0, 0]]);
  return { face, box, loft, bar, turned, glaze, glazeAcross, name, get triangles() { return P.length / 9 },
    arrays: () => ({ position: new Float32Array(P), normal: new Float32Array(N), tone: new Float32Array(C), uv: new Float32Array(U) }) }
}

export { modelKit, lerp, unit };
