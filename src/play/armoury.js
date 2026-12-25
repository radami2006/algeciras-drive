import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { onRun, run } from '../core/save.js';

// What the player owns: weapons, rounds in the magazine and to spare, the
// fittings of each one and the vest. Kept in the run's cookie as one short
// list, so an old save simply starts with the pistol.
// The knife comes with the overalls: it is always there, in any save.
const N = WEAPONS.length, KNIFE = WEAPONS.findIndex(w => w.blade), OLD = 9;
const owned = [], rounds = [], spare = [], mods = [];
let vest = 0;
function outset() {
  WEAPONS.forEach((w, i) => { owned[i] = i < 2 || i === KNIFE; rounds[i] = spare[i] = mods[i] = 0 });
  rounds[1] = 15; spare[1] = 45; vest = 0
}
outset();

const magOf = i => Math.round((WEAPONS[i].mag || 0) * (mods[i] & 2 ? 1.5 : 1));
const total = i => rounds[i] + spare[i];
const has = i => owned[i] && (!WEAPONS[i].thrown || total(i) > 0);
// Hand over a weapon, or rounds for it. Returns how many rounds fitted.
function supply(i, n) {
  if (WEAPONS[i].melee) return 0;
  const room = WEAPONS[i].keep - spare[i], got = Math.max(0, Math.min(room, n));
  spare[i] += got;
  if (WEAPONS[i].thrown) { if (!rounds[i] && spare[i]) { rounds[i] = 1; spare[i]-- } if (total(i)) owned[i] = true }
  return got
}
function give(i, extra = 0) {
  const fresh = !owned[i];
  owned[i] = true;
  if (WEAPONS[i].melee) return fresh;
  if (fresh && !WEAPONS[i].thrown) rounds[i] = magOf(i);
  supply(i, extra);
  return fresh
}
const fit = (i, m) => { mods[i] |= m };
function everything() { for (let i = 1; i < N; i++) { give(i, 999); rounds[i] = magOf(i) } vest = 100 }

function pack() {
  // Only what there is something to say about, or the cookie fills up: which
  // weapons, minus one and negative, then rounds, spare and fittings of each.
  let which = 0; const list = [];
  for (let i = 1; i < N; i++) if (owned[i] || rounds[i] || spare[i] || mods[i]) { which |= 1 << i; list.push(rounds[i], spare[i], mods[i] | (owned[i] ? 16 : 0)) }
  return [-which - 1, Math.round(vest), ...list]
}
const put = (i, r, s, m, o) => { owned[i] = o || i === KNIFE; mods[i] = m & 15; rounds[i] = Math.min(magOf(i), r); spare[i] = Math.min(WEAPONS[i].keep || 0, s) };
function unpack(a) {
  if (!Array.isArray(a) || a.length < 2 || !a.every((v, i) => Number.isInteger(v) && (v >= 0 || !i))) return;
  if (a[0] < 0) {
    const which = -a[0] - 1; let k = 2;
    for (let i = 1; i < 31; i++) if (which & 1 << i) { if (i < N && k + 2 < a.length) put(i, a[k], a[k + 1], a[k + 2], !!(a[k + 2] & 16)); k += 3 }
    // Saves of when there were nine weapons, each list whole.
  } else if (a.length === 2 + 3 * (OLD - 1)) for (let i = 1; i < OLD; i++) put(i, a[1 + i], a[OLD + i], a[1 + 2 * (OLD - 1) + i], !!(a[0] & 1 << i));
  else return;
  vest = Math.min(100, a[1])
}
unpack(run.g);
onRun(() => { outset(); unpack(run.g) });

hub.armoury = {owned, rounds, spare, mods, magOf, total, has, supply, give, fit, everything, pack, unpack(a) { outset(); unpack(a) }, get vest() { return vest }, set vest(v) { vest = Math.max(0, Math.min(100, v)) }};
export const armoury = hub.armoury;
