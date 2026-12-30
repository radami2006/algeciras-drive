import { hypot, max, min } from '../core/network.js';

// The car-park deck of the shopping centre beside the A-7. The terrain model of
// the IGN (MDT 5 m) has it as a level plate at 45.0 m that ends in a cliff of
// nine metres over the slip road; the relief of the game had smoothed that into
// a hillside. EDGE is the brink of the deck, from east to west, with the height
// of the ground at its foot, measured on the PNOA-LiDAR shading and the MDT.
const DECK = 45, INSET = 5;
const EDGE = [[-1927, -592, 44.6], [-1937, -577, 42.6], [-1951, -558.5, 40.8], [-1960, -548, 39.8], [-1969.2, -538.2, 39.6], [-1981.9, -524.3, 38.4], [-1994.5, -512.4, 37.4],
  [-2006.6, -502.4, 36.9], [-2012.5, -491.5, 36.5], [-2024, -489.6, 36.4], [-2046, -479, 36.3], [-2063, -471.3, 36.3], [-2086, -464.6, 36.4], [-2101.9, -460, 36.4], [-2116.4, -450.6, 36.5],
  [-2132.8, -438.3, 36.8], [-2147.3, -430, 37.2], [-2163.6, -423.4, 37.8], [-2178.8, -419.1, 38.1], [-2194, -416.8, 38.4], [-2207, -416.8, 39]];
// The rest of the plate: behind the brink, as far as the back of the building.
const PLATE = [...EDGE.map(e => [e[0], e[1]]), [-2208.2, -428.2], [-2224.2, -466.2], [-2152.1, -500.2], [-2092.1, -568.3], [-2060, -603.3], [-2034, -621.3], [-1978, -638.3], [-1939.9, -650.3], [-1926.9, -640.3]];
const inside = (x, z, r) => { let v = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) v = !v; return v };
// Distance to the brink and height of its foot at the nearest point.
function brink(x, z) {
  let d = Infinity, foot = DECK, end = true;
  for (let i = 1; i < EDGE.length; i++) {
    const [a, b, f] = EDGE[i - 1], [c, e, g] = EDGE[i], u = c - a, v = e - b, r = ((x - a) * u + (z - b) * v) / (u * u + v * v), t = max(0, min(1, r)), q = hypot(x - a - u * t, z - b - v * t);
    if (q < d) { d = q; foot = f + (g - f) * t; end = i === 1 && r < 0 || i === EDGE.length - 1 && r > 1 }
  }
  return { d, foot, end }
}
// The ramp that climbs along the foot of the parapet to the deck, and the lane
// that leaves the deck at the western end: [x, z, height] along each.
const RAMPS = [[[-1952.6, -547.1, 39.9], [-1965.1, -539.2, 39.9], [-1982, -520.3, 41.7], [-1997.7, -506.7, 43.6], [-2009.5, -496.6, DECK]], [[-2204, -420.2, DECK], [-2221.5, -424.6, 43.6], [-2243, -427.6, 41.6]]];
function ramp(x, z) {
  let best = null;
  for (const r of RAMPS) for (let i = 1; i < r.length; i++) {
    const [a, b, f] = r[i - 1], [c, e, g] = r[i], u = c - a, v = e - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), d = hypot(x - a - u * t, z - b - v * t);
    if (d < 4.6 && (!best || d < best.d)) best = { d, y: f + (g - f) * t }
  }
  return best
}
// put(x, z, y) writes a node of the six-metre relief; ground(x, z) reads it.
function shapeDeck(put, ground) {
  for (let i = -374; i <= -320; i++) for (let j = -110; j <= -68; j++) {
    const x = i * 6, z = j * 6, q = brink(x, z), r = ramp(x, z), on = inside(x, z, PLATE);
    if (r && !(on && q.d > INSET)) put(x, z, r.y);
    else if (on) put(x, z, q.d > INSET || q.end ? DECK : q.foot);
    else if (q.d < 7 && !q.end) put(x, z, min(ground(x, z), q.foot))
  }
}

export { DECK, EDGE, PLATE, RAMPS, brink, inside, ramp, shapeDeck };
