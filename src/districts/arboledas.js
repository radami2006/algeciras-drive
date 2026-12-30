import { floor, min } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { solidCircle } from '../core/roam.js';
import { hub, register } from '../core/hub.js';
import { add } from '../scene/world.js';
import { blockedAt, freshTrees } from '../scene/vegetation.js';
import { crown } from '../scene/shadetrees.js';
import { luck, roadGap, site } from './campo.js';
import { CROWNS } from './arboledascopas.js';
import { PALMONES } from './arboledaspalmones.js';
import { BAY_CROWNS } from './copasbahia.js';
import { LINEA_CROWNS } from './copaslinea.js';
register({ get groveCrowns() { return crowns } });

// The trees of the whole town that no other module plants: parks, streets,
// yards and river banks. Each stands where a crown was found on the PNOA
// orthophoto and the LiDAR map tells a plant from a roof, with its measured
// radius. A trunk that fell on a carriageway of the game was moved to its edge.
// The kinds follow the colour of the crown and, like the heights, are approximate.
const KINDS = [
  { leaf: 0, tall: 1.75, base: 1.9 }, { leaf: 1, tall: 1.4, base: 1.7 }, { leaf: 2, tall: 2, base: 2.4 },
  { leaf: 7, tall: 1.35, base: 1.5 }, { leaf: 12, tall: 1.9, base: 2.6 }];
const A = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter(c => !'\\`$'.includes(c)).slice(0, 88).join('');
const digit = new Map([...A].map((c, i) => [c, i]));

const crowns = [];
// A place of the story (acto4-2.js) that has to stay clear.
const CLEAR = [[-662.8, -1582.4]];
const stands = t => !CLEAR.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < 3) && elevation(t.x, t.z) > .6 && (t.sure || !hub.keepClear?.(t.x, t.z)) && roadGap(t.x, t.z) > .5 && !blockedAt(t.x, t.z, .35);
function plant(t, y, detail) {
  // Decided when the cell is first built: by then every district has loaded.
  if (t.ok === undefined && (t.ok = stands(t))) solidCircle(t.x, t.z, min(.36, .14 + .045 * t.r));
  if (!t.ok) return;
  const k = KINDS[t.kind], q = luck(t.x, t.z), wells = freshTrees.length;
  crown(t.x, t.z, t.r, k.base + k.tall * t.r * (.88 + .24 * q), { leaf: k.leaf, tint: .86 + .22 * luck(t.z, t.x), clear: t.alone ? .34 : .4, wood: !t.alone, y, detail });
  // Only beside a street does a tree have its well in the pavement.
  if (t.far ??= roadGap(t.x, t.z) > 5) freshTrees.length = wells
}
// The crowns of Palmones stand where they are even in ground kept clear of scrub.
for (const [rows, sure] of [[CROWNS, false], [PALMONES, true], [BAY_CROWNS, false], [LINEA_CROWNS, false]]) for (const row of rows.split('\n')) {
  const [i, j] = row.split(' ', 2).map(Number), code = row.slice(row.indexOf(' ', row.indexOf(' ') + 1) + 1), wood = [];
  for (let c = 0; c < code.length; c += 4) {
    let n = 0;
    for (let q = 3; q >= 0; q--) n = n * 88 + digit.get(code[c + q]);
    const kind = n % 10, s = floor(n / 10) % 8, at = floor(n / 80);
    const t = { x: i * 120 + floor(at / 240) / 2, z: j * 120 + at % 240 / 2, r: 1.6 + s * .54, kind: kind % 5, alone: kind > 4, sure };
    crowns.push(t);
    // Measured from the ground, a street tree gets its square of soil.
    if (t.alone) add(t.x, t.z, detail => plant(t, 0, detail)); else wood.push(t)
  }
  if (wood.length) site(i * 120 + 60, j * 120 + 60, detail => { for (const t of wood) plant(t, elevation(t.x, t.z), detail) })
}
