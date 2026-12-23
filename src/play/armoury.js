import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { run } from '../core/save.js';

// What the player owns: weapons, rounds in the magazine and to spare, the
// fittings of each one and the vest. Kept in the run's cookie as one short
// list, so an old save simply starts with the pistol.
const N = WEAPONS.length, FIRST = [1, 1, 0, 0, 0, 0, 0, 0, 0];
const owned = FIRST.map(Boolean), rounds = WEAPONS.map(() => 0), spare = WEAPONS.map(() => 0), mods = WEAPONS.map(() => 0);
let vest = 0;
rounds[1] = 15; spare[1] = 45;

const magOf = i => Math.round((WEAPONS[i].mag || 0) * (mods[i] & 2 ? 1.5 : 1));
const total = i => rounds[i] + spare[i];
const has = i => owned[i] && (!WEAPONS[i].thrown || total(i) > 0);
// Hand over a weapon, or rounds for it. Returns how many rounds fitted.
function supply(i, n) {
  const room = WEAPONS[i].keep - spare[i], got = Math.max(0, Math.min(room, n));
  spare[i] += got;
  if (WEAPONS[i].thrown) { if (!rounds[i] && spare[i]) { rounds[i] = 1; spare[i]-- } if (total(i)) owned[i] = true }
  return got
}
function give(i, extra = 0) {
  const fresh = !owned[i];
  owned[i] = true;
  if (fresh && !WEAPONS[i].thrown) rounds[i] = magOf(i);
  supply(i, extra);
  return fresh
}
const fit = (i, m) => { mods[i] |= m };
function everything() { for (let i = 1; i < N; i++) { give(i, 999); rounds[i] = magOf(i) } vest = 100 }

function pack() {
  return [owned.reduce((a, o, i) => a + (o ? 1 << i : 0), 0), Math.round(vest), ...rounds.slice(1), ...spare.slice(1), ...mods.slice(1)]
}
function unpack(a) {
  if (!Array.isArray(a) || a.length !== 2 + 3 * (N - 1) || !a.every(v => Number.isInteger(v) && v >= 0)) return;
  for (let i = 1; i < N; i++) {
    owned[i] = !!(a[0] & 1 << i); mods[i] = a[1 + 2 * (N - 1) + i] & 15;
    rounds[i] = Math.min(magOf(i), a[1 + i]); spare[i] = Math.min(WEAPONS[i].keep, a[N + i])
  }
  vest = Math.min(100, a[1])
}
unpack(run.g);

hub.armoury = {owned, rounds, spare, mods, magOf, total, has, supply, give, fit, everything, pack, get vest() { return vest }, set vest(v) { vest = Math.max(0, Math.min(100, v)) }};
export const armoury = hub.armoury;
