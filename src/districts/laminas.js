import { T } from '../scene/world.js';
import { low } from '../core/graphics.js';
import { cos, sin } from '../core/network.js';
import { block, face, pipe } from './naves.js';
import { panel, raiseSheet, sheet } from './campohitos.js';
import { cover, pavement } from '../scene/world.js';
import { hub } from '../core/hub.js';
import { insideRing } from '../core/roam.js';
import { pathOf } from './campo.js';

// Drawn sheets for the large buildings of the retail park: signs share one
// canvas, repeated fronts have their own. A module places its sheets and then
// calls hang(), which leaves one mesh for each canvas.
const glow = low ? '' : 'c+=t.rgb*t.rgb*lampK*.5;';
function gallery(size = 2048, high = size) {
  const cards = [], pos = [], uv = [];
  let packed = false;
  // Room for one drawing, w by h pixels; the places are given at the first use.
  const card = (w, h, draw) => { const c = { w, h, draw }; cards.push(c); if (packed) console.warn('Sign added after the sheet was packed'); return c };
  function pack() {
    let x = 0, y = 0, tall = 0; packed = true;
    for (const c of [...cards].sort((a, b) => b.h - a.h || b.w - a.w)) { if (x + c.w > size) { x = 0; y += tall + 4; tall = 0 } c.x = x; c.y = y; x += c.w + 4; tall = Math.max(tall, c.h) }
    if (y + tall > high) console.warn('No room left on the sheet of signs', y + tall)
  }
  // A name centred on its colour.
  const name = (text, back, ink, { w = 512, h = 128, font = '800 90px Arial, sans-serif', fill = .9, more } = {}) => card(w, h, c => {
    if (back) { c.fillStyle = back; c.fillRect(0, 0, w, h) }
    c.fillStyle = ink; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = text.split('|'), px = parseFloat(font.match(/(\d+)px/)[1]);
    lines.forEach((t, i) => { const m = c.measureText(t).width, k = Math.min(1.35, w * fill / m), v = Math.min(1, h * .92 / lines.length / px); c.save(); c.translate(w / 2, h * (i + .5) / lines.length + 3); c.scale(k * Math.min(1, v * 1.4), v); c.fillText(t, 0, 0); c.restore() });
    more?.(c, w, h)
  });
  // Hangs a card between two points of the ground, from y to Y. The front is on
  // the left of the way from A to B, seen from above with north up.
  const put = (k, A, B, y0, y1, u0 = 0, u1 = 1) => {
    if (!packed) pack();
    const L = (k.x + k.w * u0) / size, R = (k.x + k.w * u1) / size, b = 1 - (k.y + k.h) / high, t = 1 - k.y / high;
    pos.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]);
    uv.push(L, b, R, b, R, t, L, b, R, t, L, t)
  };
  const hang = () => pos.length && raiseSheet(pos, uv, panel(sheet(size, high, c => { for (const k of cards) { c.save(); c.translate(k.x, k.y); c.beginPath(); c.rect(0, 0, k.w, k.h); c.clip(); k.draw(c, k.w, k.h); c.restore() } }), glow));
  return { card, name, put, hang }
}
// A front that repeats every `span` metres.
function cloth(w, h, span, draw, extra = '') {
  const pos = [], uv = [];
  return {
    put(A, B, y0, y1, v0 = 0, v1 = 1, from = 0) {
      const n = Math.hypot(B[0] - A[0], B[1] - A[1]) / span;
      pos.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]);
      uv.push(from, v0, from + n, v0, from + n, v1, from, v0, from + n, v1, from, v1)
    },
    hang() { if (pos.length) { const map = sheet(w, h, c => draw(c, w, h)); map.wrapT = T.ClampToEdgeWrapping; raiseSheet(pos, uv, panel(map, extra)) } }
  }
}
// Plan axes: s along the angle, t to the left of it (north when it looks east).
// Heights count from the floor given.
function axes(x, z, a, floor) {
  const u = cos(a), v = sin(a), P = (s, t) => [x + u * s + v * t, z + v * s - u * t], at = (s, t, y) => { const p = P(s, t); return [p[0], floor + y, p[1]] };
  return {
    P, at, a, floor,
    // Box between two corners of the plan and two heights.
    bx(s0, t0, s1, t1, y0, y1, c, g = 0) { const p = P((s0 + s1) / 2, (t0 + t1) / 2); block(p[0], floor + y0, p[1], Math.abs(s1 - s0), y1 - y0, Math.abs(t1 - t0), c, a, g) },
    wall(s0, t0, s1, t1, y0, y1, c, g = 0) { face([at(s0, t0, y0), at(s1, t1, y0), at(s1, t1, y1), at(s0, t0, y1)], c, g) },
    slab(s0, t0, s1, t1, y, c) { face([at(s0, t0, y), at(s1, t0, y), at(s1, t1, y), at(s0, t1, y)], c) },
    rod(s0, t0, y0, s1, t1, y1, r, c) { pipe(at(s0, t0, y0), at(s1, t1, y1), r, c) },
    // Sheet of a gallery or a cloth: facing outwards when it runs with the
    // building on its left.
    hangOn(kit, card, s0, t0, s1, t1, y0, y1, ...more) { const A = P(s0, t0), B = P(s1, t1); card ? kit.put(card, A, B, floor + y0, floor + y1, ...more) : kit.put(A, B, floor + y0, floor + y1, ...more) }
  }
}
// Hand rail of posts and two bars along a line of the plan.
function railing(f, s0, t0, s1, t1, y = 0, c = 0xb9bdbb) {
  const d = Math.hypot(s1 - s0, t1 - t0), n = Math.max(1, Math.round(d / 2));
  for (const h of [.55, 1.02]) f.rod(s0, t0, y + h, s1, t1, y + h, .03, c);
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, t = t0 + (t1 - t0) * i / n; f.rod(s, t, y - .3, s, t, y + 1.02, .03, c) }
}
// Ground under the streets and the car parks: concrete, asphalt or lawn.
const paved = [];
function floorOf(ring, color, bare = true) {
  const xs = ring.filter((v, i) => !(i % 2)), zs = ring.filter((v, i) => i % 2), b = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], item = { path: pathOf(ring), color, edge: 0, under: true };
  cover(...b, 'zones', item);
  // Below what was laid before, over other floors of the same kind.
  for (const { zones } of pavement.values()) if (zones.at(-1) === item) { zones.pop(); let i = 0; while (zones[i]?.under) i++; zones.splice(i, 0, item) }
  if (bare) paved.push([b, ring])
}
const before = hub.keepClear;
hub.keepClear = (x, z) => paved.some(([b, r]) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && insideRing(x, z, r)) || !!before?.(x, z);
export { axes, floorOf, cloth, gallery, railing };
