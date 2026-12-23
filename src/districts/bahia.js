import { elevation } from '../core/terrain.js';
import { PI, bayRunway, bayTanks, buildings, cos, hypot, max, nearest, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { block, free, paintRunway, raise, tube } from '../scene/monument.js';

// The landmarks of the bay outside Algeciras: the refinery and its tanks and
// the marks of the airfield. Positions come from OpenStreetMap; heights are
// estimates. They are
// one mesh, drawn at any distance, because they are seen from across the bay.
const clear = (x, z, r) => free(x, z, r + 5) && !buildings.some(([, p]) => Math.abs(p[0] - x) < 60 && Math.abs(p[1] - z) < 60 && hypot(p[0] - x, p[1] - z) < r + 8);

// ---- tank farms ----
for (const [x, z, r, h] of bayTanks) {
  const y = elevation(x, z) - .8, n = r > 14 ? 18 : 12;
  tube(x, y, z, r, r, h + .8, 0xf1efe6, n, 0xdfdfd8);
  tube(x, y + h * .93, z, r + .25, r + .25, .35, 0xa9aca9, n, 0xbfc0bb);
  block(x + r + .5, y, z, 1, h + 1.6, .9, 0x8f9493);
  solidCircle?.(x, z, r, h)
}

// ---- refinery ----
// Process units on the free ground in the middle of the tank farm.
const works = bayTanks.filter(([x, z, r]) => x > 2300 && x < 5200 && z < -5600 && r > 8);
if (works.length) {
  const cx = works.reduce((n, q) => n + q[0], 0) / works.length, cz = works.reduce((n, q) => n + q[1], 0) / works.length;
  const spots = [];
  for (let ring = 0; ring < 16 && spots.length < 18; ring++) for (let k = 0; k < max(1, ring * 6) && spots.length < 18; k++) {
    const x = cx + ring * 48 * cos(k * PI / 3 / max(1, ring)), z = cz + ring * 48 * sin(k * PI / 3 / max(1, ring));
    if (elevation(x, z) < 1 || bayTanks.some(t => hypot(t[0] - x, t[1] - z) < t[2] + 17) || !clear(x, z, 12)) continue;
    spots.push([x, z])
  }
  spots.forEach(([x, z], i) => {
    const y = elevation(x, z) - .5, stack = [70, 0, 95, 0, 0, 78, 0][i % 7];
    block(x, y, z, 15, .7, 15, 0x9d9a90);
    if (stack) {
      for (let k = 0; k < 6; k++) {
        const v = k * stack / 6, r = 3.1 - k * .28;
        tube(x, y + v, z, r, r - .28, stack / 6, k > 2 && k % 2 ? 0xb8402f : 0xdcd8cd, 12, 0x3a3835)
      }
      block(x, y + stack, z, .8, .8, .8, 0xff3a22, 0, 1)
    } else {
      // A frame of pipes and platforms round two columns.
      const h = 22 + i * 7 % 19;
      tube(x - 3, y, z, 1.8, 1.8, h, 0xb9bcba, 10);
      tube(x + 3.4, y, z + 2, 1.2, 1.2, h * .74, 0xa7aba9, 10);
      for (const [u, v] of [[-6, -5], [6, -5], [6, 5], [-6, 5]]) block(x + u, y, z + v, .4, h * .62, .4, 0x74797a);
      for (let k = 1; k < 5; k++) {
        block(x, y + k * h * .15, z, 12.4, .3, 10.4, 0x83888a);
        for (const u of [-6, 0, 6]) block(x + u, y + k * h * .15 + 1.6, z + (k % 2 ? 5 : -5), .5, .35, .5, 0xffd58a, 0, 1)
      }
      block(x - 3, y + h, z, .6, .6, .6, 0xff3a22, 0, 1)
    }
    solidBox(x, z, 14, 14, 0)
  });
  // The flare stack.
  const [x, z] = spots[spots.length - 1] || [cx, cz], y = elevation(x + 24, z);
  tube(x + 24, y, z, .8, .6, 62, 0x8a8d8c, 8);
  tube(x + 24, y + 62, z, .7, 1.5, 3, 0xffb040, 8, 0xffd070, 2);
  tube(x + 24, y + 65, z, 1.5, .01, 6, 0xff8a24, 8, 0xff8a24, 2)
}

// ---- the runway, level with the road that crosses it ----
paintRunway(bayRunway);

// The border, the Rock and the harbour of Gibraltar are in gibraltar.js.
const bahia = raise();

export { bahia };
