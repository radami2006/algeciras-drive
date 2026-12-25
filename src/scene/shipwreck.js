import { hub } from '../core/hub.js';
import { cos, hypot, max, min, sin } from '../core/network.js';
import { overWater } from '../core/roam.js';
import { elevation } from '../core/terrain.js';
import { DECKS } from './shipdecks.js';
import { puff } from './bombs.js';

// Ships that can be blown up. Explosions wear a hull down; badly hurt it burns,
// and when nothing is left it goes up from end to end, heels over and sinks.
// Out of sight, some minutes later, another takes its place in the traffic.
// The ferry with passengers is spared: the crossing to Tangier hangs on it.
const TOUGH = { container: 1500, tanker: 1100, ferry: 1300, tug: 420, trawler: 200, pilot: 150, sail: 80 };
const BACK = 240;
const local = (s, x, z) => { const X = x - s.x, Z = z - s.z, c = cos(s.a), d = sin(s.a); return [X * c + Z * d, Z * c - X * d] };
function inRing(u, v, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > v !== d > v && u < (c - a) * (v - b) / (d - b) + a) inside = !inside
  }
  return inside
}
// The ship a missile or a bomb is in at a point, however far from the player.
function shipHit(x, y, z) {
  for (const s of hub.ships) {
    if (s.gone || y > s.hull.top * 1.6 + 14 || Math.abs(x - s.x) + Math.abs(z - s.z) > s.hull.length) continue;
    const q = s.scale || 1, [u, v] = local(s, x, z), h = (y - (s.y || 0)) / q;
    if (DECKS[s.own ? 'own' : s.type].some(p => h <= p.top && h > -3 && inRing(u / q, v / q, p.ring))) return s
  }
  return null
}
hub.shipHit = shipHit;
hub.blastShips = (x, y, z, R, power) => {
  for (const s of hub.ships) {
    if (s.own || s.gone || s.wreck || y > s.hull.top * 1.6 + 14 + R) continue;
    const [u, v] = local(s, x, z), d = hypot(max(0, Math.abs(u) - s.hull.beam / 2), max(0, Math.abs(v) - s.hull.length / 2));
    if (d > R) continue;
    s.life = (s.life ?? TOUGH[s.type]) - power * (1 - .7 * d / R);
    s.wound = [u * .7, v];
    if (s.life <= 0) sink(s)
  }
};
function sink(s) {
  const big = s.hull.length > 60;
  // Alongside, it heels away from the quay and not over it.
  const dry = [-1, 1].map(q => [-.3, 0, .3].some(w => { const u = q * (s.hull.beam / 2 + 9), v = w * s.hull.length; return !overWater(s.x + u * cos(s.a) - v * sin(s.a), s.z + u * sin(s.a) + v * cos(s.a)) }));
  s.wreck = { t: 0, next: 0, blasts: big ? 7 : 2, wait: big ? 3.2 : .8, time: big ? 24 : 7, side: dry[0] === dry[1] ? Math.random() < .5 ? -1 : 1 : dry[0] ? -1 : 1, by: Math.random() < .5 ? -1 : 1 };
  s.v = 0;
  const police = hub.police;
  if (police && !police.off && police.blame !== false && !hub.story?.active && police.stars < 3) police.setStars(3);
  hub.teleportNotice?.(big ? 'Barco hundido' : 'Embarcación hundida')
}
// Fire and smoke from the hull at (u, v), more of it on a big ship.
function smoke(s, dt, rate) {
  s.fume = (s.fume || 0) + dt * rate;
  while (s.fume > 1) {
    s.fume--;
    const big = s.hull.length > 60, [u0, v0] = s.wound || [0, 0], u = u0 + (Math.random() - .5) * s.hull.beam * .4, v = v0 + (Math.random() - .5) * s.hull.length * (s.wreck ? .5 : .08);
    const y = s.y + s.hull.top * .55;
    if (y > -2) puff(s.x + u * cos(s.a) - v * sin(s.a), max(.5, y), s.z + u * sin(s.a) + v * cos(s.a), big ? 12 : 4)
  }
}
// Each frame for every hurt ship; whether it still moves.
function founder(s, dt, far) {
  if (s.gone) {
    s.gone += dt;
    if (s.gone > BACK && far > 2500) { s.gone = 0; s.wreck = null; s.life = undefined; s.wound = null; s.y = s.pitch = s.roll = 0 }
    return false
  }
  if (!s.wreck) { if (s.life < TOUGH[s.type] * .6 && far < 4000) { smoke(s, dt, 2.4); return true } return false }
  const w = s.wreck, k = s.hull;
  if (far<420 && Math.floor(w.t/3)!==Math.floor((w.t+dt)/3)) hub.emit('shipwreck',s);
  w.t += dt; w.next -= dt;
  if (w.blasts && w.next <= 0) {
    // Set off down the ship; they hurt whoever is aboard.
    const v = (Math.random() - .5) * k.length * .75, blame = hub.police?.blame;
    if (hub.police) hub.police.blame = false;
    hub.explode(s.x - v * sin(s.a), max(1, s.y + k.top * .6), s.z + v * cos(s.a), k.length > 60 ? 15 : 7, null, 260);
    if (hub.police) hub.police.blame = blame;
    puff(s.x - v * sin(s.a), max(1, s.y + k.top * .6), s.z + v * cos(s.a), k.length > 60 ? 20 : 7);
    w.blasts--; w.next = .25 + Math.random() * .45
  }
  const f = min(1, max(0, w.t - w.wait) / w.time), g = f * f * (3 - 2 * f), depth = max(4, min(60, 3 - min(0, elevation(s.x, s.z))));
  s.roll = w.side * .55 * min(1, g * 1.6);
  s.pitch = w.by * min(.3, 26 / k.length) * g;
  s.y = -g * g * (k.top + max(depth, k.length * .2) + (k.mast || 0) * .6);
  if (f < .75) smoke(s, dt, 5);
  if (f >= 1) { s.gone = .01; s.hidden = true }
  return true
}
export { founder };
