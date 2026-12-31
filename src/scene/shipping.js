import { hub } from '../core/hub.js';
import { cos, floor, hypot, max, min, sin } from '../core/network.js';
import { lite, low } from '../core/graphics.js';
import { insideRing, obstacleCell, solids } from '../core/roam.js';
import { berthed } from './harbour.js';
import { MODELS, SHIPS } from './shipyard.js';
import { DECKS } from './shipdecks.js';
import { founder } from './shipwreck.js';
import { LIVERIES, TRAFFIC, whereabouts } from './searoutes.js';
import { Squad, away, lamp, rowOf, seen, wakes } from './fleetkit.js';

// The ships of the bay and of Tangier: who sails, who lies at anchor and who
// is alongside. They run on the clock of the game (searoutes.js), so a ship
// out of sight needs no work at all.
const coat = ([a, b, name]) => [a, b, rowOf(name)];
const squads = {
  ferry: new Squad(MODELS.ferry, 6, { radius: 70 }), container: new Squad(MODELS.container, 4, { radius: 110, near: 800 }), tanker: new Squad(MODELS.tanker, 6, { radius: 95, near: 700 }),
  tug: new Squad(MODELS.tug, 6, { radius: 17, near: 260, far: 3200 }), pilot: new Squad(MODELS.pilot, 3, { radius: 9, near: 160, far: 1800 }),
  trawler: new Squad(MODELS.trawler, 20, { radius: 12, near: 200, far: 2200 }), sail: new Squad(MODELS.sail, 12, { radius: 12, near: 200, far: 2600 })
};
const paints = [LIVERIES.blue, LIVERIES.green, LIVERIES.red, [0xe4dcc6, 0x2d6f8f, 'MAR DE LEVA'], [0x2b4862, 0xd9702e, 'NUEVA CARMELA']];
const ships = TRAFFIC.filter((s, i) => !lite || !s.small || i % 2).map(s => ({ ...s, coat: coat(s.livery), moves: !s.anchored }));
berthed.forEach((b, i) => {
  if (low && b.type === 'trawler' && i % 2) return;
  const v = b.type === 'ferry' ? [b.colour, 0xe9c558, ['LÍNEAS VELAMAR', 'TRASALBORÁN', 'NAVIERA PONIENTE'][i % 3]] : b.type === 'tug' ? LIVERIES.orza : b.type === 'pilot' ? LIVERIES.pilot : paints[b.shade % 5];
  ships.push({ id: 'b' + i, type: b.type, hull: SHIPS[b.type], x: b.x, z: b.z, a: b.a, v: 0, still: true, coat: coat(v) })
});
// The ferry that can be boarded: its place and course are those of hub.ferry.
const liner = hub.ferry && { id: 'own', type: 'ferry', hull: SHIPS.ferry, own: true, moves: true, coat: coat(LIVERIES.velamar) };
if (liner) ships.push(liner);
const groups = Object.keys(squads).map(type => [squads[type], ships.filter(s => s.type === type)]);
for (const s of ships) { s.y = 0; s.phase0 = s.id.length + s.id.charCodeAt(1) * 1.7; if (s.scale) s.hull = { ...s.hull, length: s.hull.length * s.scale, beam: s.hull.beam * s.scale, top: s.hull.top * s.scale, mast: s.hull.mast * s.scale, light: s.hull.light.map(v => v * s.scale) } }

// Two days of the game, so that slow ships can finish their round.
let day = 0, last = null;
function timetable() {
  const h = hub.clock?.hour ?? 12;
  if (last !== null && h < last - 12) day = 1 - day;
  last = h;
  return (day * 24 + h) * 60
}

// ---- hulls the player can meet ----
// Only near the player: the deck and the blocks on it (shipdecks.js), moved
// from cell to cell of the solids. They can be bumped into, landed on and
// walked over.
const partsOf = s => s.parts ??= DECKS[s.own ? 'own' : s.type].map(({ ring, top }) => {
  const q = s.scale || 1;
  return { ring: ring.map(([u, v]) => [u * q, v * q]), high: top * q, cells: null, o: { p: [], type: 'building', height: Infinity, rise: 1, roof: 0, disabled: false } }
});
function lift(s) {
  for (const { cells, o } of s.parts || []) for (const id of cells || []) { const l = solids.get(id), k = l ? l.indexOf(o) : -1; if (k >= 0) l.splice(k, 1) }
  for (const q of s.parts || []) q.cells = null;
  s.cells = null
}
function stand(s) {
  const was = s.cells;
  if (was && Math.abs(was.x - s.x) + Math.abs(was.z - s.z) + Math.abs(was.a - s.a) * s.hull.length / 2 < .02 && Math.abs(was.y - s.y) < .01) return;
  const c = cos(s.a), d = sin(s.a);
  for (const q of partsOf(s)) {
    const o = q.o; let n = 0;
    o.left = o.top = Infinity; o.right = o.bottom = -Infinity; o.roof = q.high + s.y;
    for (const [u, v] of q.ring) {
      const x = o.p[n++] = s.x + u * c - v * d, z = o.p[n++] = s.z + u * d + v * c;
      o.left = min(o.left, x); o.right = max(o.right, x); o.top = min(o.top, z); o.bottom = max(o.bottom, z)
    }
    o.left -= 3; o.right += 3; o.top -= 3; o.bottom += 3;
    const i0 = floor(o.left / obstacleCell), i1 = floor(o.right / obstacleCell), j0 = floor(o.top / obstacleCell), j1 = floor(o.bottom / obstacleCell);
    if (q.cells && q.i0 === i0 && q.i1 === i1 && q.j0 === j0 && q.j1 === j1) continue;
    for (const id of q.cells || []) { const l = solids.get(id), k = l ? l.indexOf(o) : -1; if (k >= 0) l.splice(k, 1) }
    q.i0 = i0; q.i1 = i1; q.j0 = j0; q.j1 = j1; q.cells = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const id = i * 10000 + j; q.cells.push(id); if (!solids.has(id)) solids.set(id, []); solids.get(id).push(o) }
  }
  s.cells = { x: s.x, z: s.z, a: s.a, y: s.y }
}
// The ship under a point and the height of what there is to stand on there, at
// most a step above y.
function deckAt(x, z, y = Infinity) {
  let best = null;
  for (const s of ships) {
    if (!s.cells || hypot(s.x - x, s.z - z) > s.hull.length / 2 + 2) continue;
    for (const { o } of s.parts) if (o.roof <= y + .6 && (!best || o.roof > best.top) && x > o.left && x < o.right && z > o.top && z < o.bottom && insideRing(x, z, o.p)) best = { ship: s, top: o.roof }
    // The open after deck of the ferry that carries people is not one of its parts.
    if (s.own && hub.ferry.y <= y + .6 && !(best?.top > hub.ferry.y) && hub.ferry.contains(x, z)) best = { ship: s, top: hub.ferry.y }
  }
  return best
}
hub.deckAt = deckAt;
// Where a point of a ship is now, and the reverse.
const aboard = (s, x, z) => { const X = x - s.x, Z = z - s.z, c = cos(s.a), d = sin(s.a); return [X * c + Z * d, Z * c - X * d] };
const ashore = (s, u, v) => { const c = cos(s.a), d = sin(s.a); return [s.x + u * c - v * d, s.z + u * d + v * c] };
// Whoever is on deck goes with the ship: found before the ships move, taken
// along afterwards. The ferry sees to its own passengers.
const party = [];
function muster() {
  party.length = 0;
  const w = hub.walker, c = hub.craft;
  const add = (who, x, z, y) => {
    const on = deckAt(x, z, y);
    if (!on || y - on.top > 3.5 || on.ship.own && who === w && hub.ferry.contains(x, z) && Math.abs(y - hub.ferry.y) < 2.6) return;
    const s = on.ship, [u, v] = aboard(s, x, z);
    party.push({ who, s, u, v, x: s.x, z: s.z, a: s.a, y: s.y })
  };
  if (w && w.y !== undefined && w.water == null) add(w, w.x, w.z, w.y);
  if (c && !w && !c.kind.boat && c.grounded) add(hub, hub.x, hub.z, c.y)
}
function takeAlong() {
  for (const { who, s, u, v, x, z, a, y } of party) {
    // Not when the clock jumps and the ship with it.
    if (hypot(s.x - x, s.z - z) > 40) continue;
    const [X, Z] = ashore(s, u, v), turn = Math.atan2(sin(s.a - a), cos(s.a - a)), rise = s.y - y;
    who.x = X; who.z = Z;
    if (who === hub) { hub.angle += turn; hub.camAngle += turn; hub.craft.y += rise; hub.cy = hub.craft.y }
    else { who.yaw += turn; who.heading += turn; who.y += rise }
  }
}
// An aircraft left on a deck: c.aboard says where on which ship.
function moor(c, x, z, a, y) {
  const on = deckAt(x, z, y);
  if (!on || y - on.top > 1.5) return null;
  const [u, v] = aboard(on.ship, x, z);
  return c.aboard = { s: on.ship, u, v, a: a - on.ship.a, y: on.top - on.ship.y }
}
function berthOf({ s, u, v, a, y }) { const [x, z] = ashore(s, u, v); return { x, z, a: s.a + a, y: s.y + y } }
// A ship under way shoulders small craft and swimmers aside instead of
// sailing through them.
function shoulder(s, who, dt) {
  const X = who.x - s.x, Z = who.z - s.z, u = X * cos(s.a) + Z * sin(s.a), v = Z * cos(s.a) - X * sin(s.a), side = s.hull.beam / 2 + 2.6;
  if (Math.abs(u) > side || Math.abs(v) > s.hull.length / 2 + 4) return;
  const push = min(side - Math.abs(u), 14 * dt) * (u < 0 ? -1 : 1);
  who.x += push * cos(s.a); who.z += push * sin(s.a)
}

// ---- lamps ----
function lights(s) {
  const c = cos(s.a), d = sin(s.a), k = s.hull, big = k.length > 60, at = (u, y, v, hue, glow, power) => lamp(s.x + u * c - v * d, y, s.z + u * d + v * c, hue, glow, power);
  const [h, v] = k.light;
  if (s.still) { if (big) for (const w of [-.2, .1, .4]) at(0, k.top + 3, w * k.length, 0xffd9a0, 3, .7); return }
  at(0, h, v, 0xfff4dc, big ? 3.4 : 1.8, 1);
  if (s.anchored) {
    at(0, k.top + 9, -k.length * .46, 0xfff4dc, 3, 1);
    // Working lights on deck, as every ship at anchor burns them.
    for (const w of [-.3, -.1, .1, .3]) for (const q of [-.4, .4]) at(q * k.beam, k.top + 2.5, w * k.length, 0xffc98a, 2.6, .6);
    return
  }
  if (big) at(0, k.top + 9, -k.length * .44, 0xfff4dc, 3, 1);
  at(-k.beam * .52, k.top * .9, v, 0xff2a1c, big ? 2.6 : 1.4, 1); at(k.beam * .52, k.top * .9, v, 0x18d060, big ? 2.6 : 1.4, 1);
  at(0, k.top * .5 + 1, k.length * .5, 0xfff4dc, 1.8, .8);
  if (s.type === 'ferry') for (const w of [-.25, -.05, .15, .32]) for (const q of [-.46, .46]) at(q * k.beam, 16.5, w * k.length, 0xffdca6, 2.6, .7)
}

let clock = 0;
// The one place that says how high the sea lifts a hull: hub.waveHeight(x, z)
// in metres, if the sea has waves. craft.js floats the player's boats on it too.
const heave = (x, z) => hub.waveHeight?.(x, z) ?? 0;
// Height and rocking of a ship. The ferry with passengers keeps still: its
// deck is a floor at a fixed height.
function float(s) {
  const w = s.hull.length < 60 ? 1 : .22, q = s.phase0;
  s.y = s.own ? sin(clock * .5) * .05 : heave(s.x, s.z) * w + .09 * w * sin(clock * 1.2 + q);
  s.pitch = s.own ? 0 : .02 * w * sin(clock * 1.05 + q * 2);
  s.roll = s.own ? 0 : s.type === 'sail' ? .17 + .03 * sin(clock * .8 + q) : .03 * w * sin(clock * .9 + q)
}
// Returns whether something that moves is in sight.
function updateShipping(dt) {
  clock += dt;
  const t = timetable(), p = hub.walker || hub, night = hub.sunUniforms.lampK.value > .02, boat = hub.craft?.kind.boat && !hub.walker ? hub : hub.walker?.water != null ? hub.walker : null, pace = (hub.clock?.rate ?? 1 / 60) * 60;
  let alive = false;
  muster();
  for (const s of ships) {
    if (s.own) { const f = hub.ferry; s.x = f.x; s.z = f.z; s.a = f.heading; s.v = 0 }
    else if (!s.still && !s.wreck) whereabouts(s, t, s);
    const hurt = (s.life !== undefined || s.gone) && founder(s, dt, away(s.x, s.z));
    if (hurt) alive = true;
    const k = s.hull, near = !hub.flight && !(s.wreck && Math.abs(s.roll) > .16) && !s.gone && hypot(s.x - p.x, s.z - p.z) < 170 + k.length;
    if (near) { stand(s); if (boat && s.moves) shoulder(s, boat, dt) } else if (s.cells) {
      lift(s);
      // An aircraft with its pilot loses the deck of a ship that goes down.
      if (s.wreck && party.some(q => q.s === s && q.who === hub)) { hub.craft.grounded = false; hub.craft.vy = 0 }
    }
    s.hidden = !!s.gone || !seen(s.x, 5, s.z, k.length * .55, k.length > 60 ? 9000 : 2600);
    if (s.hidden) continue;
    const small = k.length < 60, r = away(s.x, s.z);
    if (r < 900 && !s.wreck) float(s);
    if (s.moves && r < (small ? 1200 : 6000)) alive = true;
    if (s.v > .5 && !s.own && r < 1700) { const f = min(1, s.v * pace / 9), L = k.length; if (f > .05) wakes.add(s.x - sin(s.a) * L * .42, .14 + heave(s.x, s.z), s.z + cos(s.a) * L * .42, s.a, k.beam * .95, k.beam * 2.4, L * (small ? 2 : 1.5) * (.4 + .6 * f), min(1, .35 + f * .6)) }
    if (night && !s.wreck && r < (small ? 2400 : 7000)) lights(s)
  }
  takeAlong();
  for (const [squad, list] of groups) squad.draw(list);
  return alive
}
hub.ships = ships;

export { berthOf, deckAt, heave, moor, ships, updateShipping };
