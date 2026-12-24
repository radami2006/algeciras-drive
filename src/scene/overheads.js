import { cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { deckHeight, passageIndex, passages } from '../core/roadworks.js';
import { lines } from '../roads/rails.js';

// Bridges as something solid for whatever flies: road and foot decks, the
// railway on its bridges and banks, and the piers that carry them. Cars and
// walkers have their own rules (roadworks.js); from the air a bridge is a
// slab with a top, an underside and parapets, and there is room below it.
const CELL = 24, more = new Map();
function file(o, reach) {
  for (let i = floor((o.x - reach) / CELL); i <= floor((o.x + reach) / CELL); i++)
    for (let j = floor((o.z - reach) / CELL); j <= floor((o.z + reach) / CELL); j++) {
      const id = i * 10000 + j;
      if (!more.has(id)) more.set(id, []);
      more.get(id).push(o)
    }
}
// Filed on first use, when every district has set its bridges.
let filed = false;
function fileAll() {
  filed = true;
  for (const track of passages.values()) for (const p of track.columns || []) file(p, hypot(p.l, p.w));
  for (const { pts } of lines) for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], deck = a.kind === 'bridge' || b.kind === 'bridge';
    if (a.kind === 'tunnel' || b.kind === 'tunnel' || !deck && a.y - elevation(a.x, a.z) < 1.1) continue;
    const l = hypot(b.x - a.x, b.z - a.z) / 2;
    file({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dx: a.dx, dz: a.dz, l: l + .1, w: deck ? 2.95 : 2.75, top: (a.y + b.y) / 2, under: deck ? 1.5 : Infinity, wall: deck ? .75 : 0 }, l + 3)
  }
}
// The slabs over or under a point: {top, bottom, crest, track}. crest is the
// top of the parapet within a step of the edge.
function slabsAt(x, z) {
  if (!filed) fileAll();
  const out = [], seen = new Map();
  for (const part of passageIndex.get(key(x, z, CELL)) || []) {
    const { track, a, b, d, dx, dz, span } = part;
    if (!track.bridge || !span && a.grade && b.grade) continue;
    const X = x - a.x, Z = z - a.z, along = X * dx + Z * dz, off = Math.abs(X * dz - Z * dx);
    if (along < -.4 || along > d + .4 || off > track.half) continue;
    const top = deckHeight(x, z, track);
    if (top - elevation(x, z) < .4) continue;
    const old = seen.get(track);
    // On the banks at both ends there is earth under the road.
    const bottom = span ? top - (track.foot ? .45 : track.depth ?? 1.2) : -Infinity;
    if (old) { old.bottom = min(old.bottom, bottom); continue }
    const slab = { top, bottom, crest: top + (track.half - off < .5 ? 1.05 : 0), track };
    seen.set(track, slab); out.push(slab)
  }
  for (const o of more.get(floor(x / CELL) * 10000 + floor(z / CELL)) || []) {
    const X = x - o.x, Z = z - o.z, off = Math.abs(X * o.dz - Z * o.dx);
    if (Math.abs(X * o.dx + Z * o.dz) > o.l || off > o.w) continue;
    out.push({ top: o.top, bottom: o.under ? o.top - o.under : -Infinity, crest: o.top + (o.wall && o.w - off < .5 ? o.wall : 0), track: null, pier: !o.under })
  }
  return out
}
// The highest deck to stand on at a point, at most a step above y.
function bridgeAt(x, z, y = Infinity) {
  let best = null;
  for (const s of slabsAt(x, z)) if (!s.pier && s.top <= y + .6 && (!best || s.top > best.top)) best = s;
  return best
}
// Whether something from y to y + h is inside a bridge at a point. What rests
// on the deck, or is about to, is not.
const inBridge = (x, z, y, h, rail = true, step = .6) => slabsAt(x, z).some(s => y + step < (rail ? s.crest : s.top) && y + h > s.bottom);
// Whether an aircraft that moves between two places hits a bridge: its nose,
// tail and wing tips are followed in steps shorter than the narrowest deck.
function hitsBridge(x0, y0, z0, x1, y1, z1, { a, l, w, h, pitch = 0, roll = 0, rail = true }) {
  const u = cos(a), v = sin(a), n = max(1, Math.ceil(hypot(x1 - x0, y1 - y0, z1 - z0) / 1.5));
  for (const [p, q] of [[0, 0], [0, -l], [0, l], [w, 0], [-w, 0]]) {
    // Wings are thin and sit high; the body goes from the wheels up.
    // Nose and tail count no lower than the wheels, or pulling up on a deck
    // would strike it with the tail.
    const lift = p ? p * sin(roll) + h * .6 : max(0, -q * sin(pitch)), tall = p ? h * .4 : h;
    // On a slope the deck under the nose or the tail is higher than the wheels.
    const step = .6 + Math.abs(q) * .1;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (inBridge(x0 + (x1 - x0) * t + p * u - q * v, z0 + (z1 - z0) * t + p * v + q * u, y0 + (y1 - y0) * t + lift, tall, rail, step)) return true
    }
  }
  return false
}
export { bridgeAt, hitsBridge, inBridge, slabsAt };
