import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { atan2, floor, hypot, max, min, segments } from '../core/network.js';
import { insideRing, localObstacle, solidCircle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { cylinder, add, box, quad, tri } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { roadWidth } from '../scene/markings.js';
import { crossingNear } from '../scene/streets.js';
import { blockedAt } from '../scene/vegetation.js';
import { roadGap, site, tree } from './campo.js';
import { inZone as onSlope, luck, pick, wayNear } from './ladera.js';
register({ get tapias() { return tapias } });

// Garden walls of the estates of detached and terraced houses in the south of
// Algeciras, and the wooden poles of its older quarters. Checked by eye in
// Google Street View, nine points in each quarter (C. Trucha, C. Delfin, C.
// Rosa de los Vientos, C. Venus, C. Corbeta, C. Poseidon, C. Microscopio, C.
// Torre de San Garcia, C. Triton, Ctra. al Cobre, C. Padre Jorge...): white walls
// with a row of tiles, stone with a hedge over it, salmon walls with pillars and
// iron, brick lattice, metal garage gates. Which plot has which is by lot.
const LIME = 0xf7f4ea, IVORY = 0xf0e2c4, SALMON = 0xdd9379, PINK = 0xe0a093, OCHRE = 0xe6ba83, STONE = 0xc4ab88;
// [name, x0, z0, x1, z1, walls, and the odds of plain, lattice, stone, pillars and hedge]
const ESTATES = [
  ['San García', -350, 1450, 1400, 2700, [LIME, LIME, LIME, IVORY, SALMON], [.36, .16, .22, .18, .08]],
  ['La Juliana', -900, 2150, -350, 2700, [PINK, OCHRE, LIME, IVORY], [.42, .12, .14, .26, .06]],
  ['El Saladillo', -900, 1500, -350, 2150, [LIME, IVORY, OCHRE], [.5, .14, .1, .22, .04]],
  ['Getares', -1500, 2700, 700, 4400, [LIME, LIME, IVORY, SALMON, OCHRE], [.36, .12, .26, .18, .08]]
];
const estateAt = (x, z) => ESTATES.find(q => x > q[1] && z > q[2] && x < q[3] && z < q[4]);
const KINDS = ['plain', 'lattice', 'stone', 'pillars', 'hedge'];
const roofAt = (x, z) => {
  for (const o of solids.get(floor(x / 20) * 10000 + floor(z / 20)) || []) if (o.type === 'building' && o.rise && insideRing(x, z, o.p)) return o.rise;
  return 0
};
const counts = { plots: 0, metres: 0, poles: 0 };

const plots = [];
for (const s of segments) {
  if (s.d < 14 || s.w > 10 || s.route.structure || s.route.highwayRef || s.route.ring || s.route.country) continue;
  const estate = estateAt((s.x + s.X) / 2, (s.z + s.Z) / 2);
  if (!estate) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, o = roadWidth(s) / 2 + 2.7;
  for (const side of [-1, 1]) {
    const nx = -v * side, nz = u * side;
    let run = [];
    const close = () => { if (run.length > 2) plots.push({ run, estate, seed: luck(run[0].x, run[0].z, 3) }); run = [] };
    for (let t = 2.5; t < s.d - 2; t += 2.5) {
      const x = s.x + u * t + nx * o, z = s.z + v * t + nz * o;
      // Somebody's house stands behind, and not against the pavement.
      let deep = 0;
      for (let k = 1; k < 30 && !deep; k += 1.5) { const h = roofAt(x + nx * k, z + nz * k); if (h) deep = h < 11 ? k : -1 }
      if (deep < 1.6 || hub.noPlots?.(x, z) || roadGap(x, z) < 2.3 || crossingNear(x, z, 4) || wayNear(x, z, 3) || blockedAt(x, z, .5) || blockedAt(x + nx * .8, z + nz * .8, .3)) { close(); continue }
      run.push({ x, z, y: elevation(x, z), nx, nz });
      // The next neighbour begins where this one ends.
      if (run.length > 5 + floor(3 * luck(s.x + t, s.z, 5))) { const last = run.at(-1); close(); run = [last] }
    }
    close()
  }
}
for (const { run, estate, seed } of plots) {
  const a = run[0], tone = pick(seed * 7 % 1, estate[5]), n = run.length - 1;
  let odds = seed * 31 % 1, kind = 0;
  while (kind < 4 && (odds -= estate[6][kind]) > 0) kind++;
  kind = KINDS[kind];
  // The way in is a panel left open; the garage takes the one beside it.
  const way = 1 + floor(seed * 53 % 1 * (n - 1)), garage = n > 3 ? (way + 1 < n ? way + 1 : way - 1) : -1;
  const H = { plain: 1.75, lattice: 1.05, stone: 1.35, pillars: 1, hedge: .35 }[kind];
  counts.plots++; counts.metres += n * 2.5;
  for (let i = 0; i < n; i++) {
    const p = run[i], q = run[i + 1], T = .2;
    const at = (t, r, y) => [p.x + (q.x - p.x) * t + p.nx * r, p.y + (q.y - p.y) * t + y, p.z + (q.z - p.z) * t + p.nz * r];
    if (i === way) { gateway(at, kind, tone, seed); continue }
    localObstacle([p.x, p.z, q.x, q.z, q.x + p.nx * T, q.z + p.nz * T, p.x + p.nx * T, p.z + p.nz * T], 'wall');
    site((p.x + q.x) / 2, (p.z + q.z) / 2, detail => i === garage ? gate(at, tone, seed, detail) : panel(at, kind, tone, H, seed, i, detail, T))
  }
  // Something grows behind some of the walls.
  if (seed * 71 % 1 < .5) {
    const m = run[floor(n / 2)], r = seed * 97 % 1, x = m.x + m.nx * 2.2, z = m.z + m.nz * 2.2;
    if (!blockedAt(x, z, 1.3) && roadGap(x, z) > 3.5) tree(x, z, r < .34 ? 'palm' : r < .72 ? 'orange' : r < .86 ? 'pine' : 'shade', r)
  }
}

function panel(at, kind, tone, H, seed, i, detail, T) {
  const stone = kind === 'stone', face = (r, y, Y, k, f) => quad(at(0, r, y), at(1, r, y), at(1, r, Y), at(0, r, Y), k, f);
  if (stone) for (const r of [0, T]) sheet(at(0, r, -.5), at(1, r, -.5), at(1, r, H), at(0, r, H), ID.rubble, 1.6, 1.1, STONE, r ? .82 : 1.05);
  else {
    face(0, -.5, H, tone, 1); face(T, -.5, H, tone, .82);
    if (kind === 'plain' && seed * 17 % 1 < .4) sheet(at(0, -.03, -.4), at(1, -.03, -.4), at(1, -.03, .5), at(0, -.03, .5), ID.rubble, 1.6, .5, STONE, 1.05)
  }
  if (kind === 'plain') {
    // Tiles in two slopes.
    for (const [r, R] of [[-.12, T / 2], [T + .12, T / 2]]) sheet(at(0, r, H - .02), at(1, r, H - .02), at(1, R, H + .17), at(0, R, H + .17), ID.tile, 1.1, .16, 0xd99478, r < 0 ? 1.1 : .9)
  } else quad(at(0, -.05, H), at(1, -.05, H), at(1, T + .05, H), at(0, T + .05, H), 0xe6dcc6, 1.08);
  if (kind === 'lattice') {
    const Y = H + .6;
    if (!detail || low) face(T / 2, H, Y, 0xb0634a, .85);
    else for (let k = 0; k < 7; k++) for (const [a, b] of [[k, k + 1], [k + 1, k]]) quad(at(a / 7, T / 2, H), at(a / 7 + .03, T / 2, H), at(b / 7 + .03, T / 2, Y), at(b / 7, T / 2, Y), 0xb0634a, 1);
    quad(at(0, 0, Y), at(1, 0, Y), at(1, T, Y), at(0, T, Y), 0xc77a5c, 1.1); face(-.01, Y - .07, Y + .01, 0xc77a5c, 1)
  }
  if (kind === 'pillars') {
    const cap = 0xf2ead8;
    for (const r of [-.06, T + .06]) quad(at(0, r, -.5), at(.13, r, -.5), at(.13, r, 1.95), at(0, r, 1.95), tone, r < 0 ? 1.04 : .8);
    for (const t of [0, .13]) quad(at(t, -.06, H), at(t, T + .06, H), at(t, T + .06, 1.95), at(t, -.06, 1.95), tone, .86);
    quad(at(-.02, -.1, 1.95), at(.15, -.1, 1.95), at(.15, T + .1, 1.95), at(-.02, T + .1, 1.95), cap, 1.1);
    quad(at(-.02, -.1, 1.85), at(.15, -.1, 1.85), at(.15, -.1, 1.95), at(-.02, -.1, 1.95), cap, 1);
    if (detail) {
      const iron = seed * 23 % 1 < .5 ? 0x25292b : 0xe9e7df, bars = low ? 5 : 15;
      for (let k = 0; k <= bars; k++) { const t = .15 + .83 * k / bars; quad(at(t, T / 2, H), at(t + .009, T / 2, H), at(t + .009, T / 2, 1.75), at(t, T / 2, 1.75), iron) }
      for (const y of [H + .1, 1.66]) quad(at(.13, T / 2, y), at(1, T / 2, y), at(1, T / 2, y + .04), at(.13, T / 2, y + .04), iron)
    }
  }
  if (kind === 'hedge' || stone && seed * 43 % 1 < .6) {
    const Y = kind === 'hedge' ? 1.95 : H + .75;
    for (const [r, f] of [[.04, 1], [T + .4, .78]]) sheet(at(0, r, H - .05), at(1, r, H - .05), at(1, r, Y), at(0, r, Y), ID.hedge, 1.5, 1, 0xffffff, f);
    sheet(at(0, .04, Y), at(1, .04, Y), at(1, T + .4, Y), at(0, T + .4, Y), ID.hedge, 1.5, .4, 0xffffff, 1.1)
  } else if (detail && !low && kind !== 'pillars' && seed * 59 % 1 < .3 && i % 2) {
    // Bougainvillea spilling over the wall.
    for (let k = 0; k < 70; k++) {
      const t = luck(k, seed * 90, i), y = H + .45 - 1.3 * luck(k, seed * 50, i + 9) ** 1.6, r = -.08 - .22 * luck(k, i, 7), e = .028 + .026 * luck(i, k, 2);
      tri(at(t - e, r, y), at(t + e, r + .06, y - .03), at(t, r - .03, y + .13), k % 3 ? pick(luck(k, i, 1), [0xc23a78, 0xd45a92, 0xa82f6c]) : 0x567d3c, .9 + .25 * luck(k, 3))
    }
  }
}
function gate(at, tone, seed, detail) {
  const metal = pick(seed * 11 % 1, [0x2b2f31, 0x5b2f28, 0xe8e6de, 0x2f5a46, 0x6f7678]), top = 2.05;
  quad(at(.05, .06, 0), at(.95, .06, 0), at(.95, .06, top), at(.05, .06, top), metal, .95);
  quad(at(.05, .1, 0), at(.95, .1, 0), at(.95, .1, top), at(.05, .1, top), metal, .75);
  for (const t of [0, .95]) {
    for (const r of [-.04, .24]) quad(at(t, r, -.5), at(t + .05, r, -.5), at(t + .05, r, 2.3), at(t, r, 2.3), tone, r < 0 ? 1.03 : .8);
    for (const e of [t, t + .05]) quad(at(e, -.04, -.5), at(e, .24, -.5), at(e, .24, 2.3), at(e, -.04, 2.3), tone, .86)
  }
  if (detail && !low) for (let y = .2; y < top; y += .2) quad(at(.05, .05, y), at(.95, .05, y), at(.95, .05, y + .02), at(.05, .05, y + .02), 0x15181a, 1);
  if (seed * 37 % 1 < .5) {
    quad(at(0, -.06, 2.3), at(1, -.06, 2.3), at(1, -.06, 2.12), at(0, -.06, 2.12), tone, 1);
    for (const [r, f] of [[-.32, 1.1], [.5, .9]]) sheet(at(-.02, r, 2.28), at(1.02, r, 2.28), at(1.02, .09, 2.56), at(-.02, .09, 2.56), ID.tile, 1.1, .2, 0xd99478, f)
  }
}
// Two pillars and a leaf folded back.
function gateway(at, kind, tone, seed) {
  const m = at(.5, 0, 0);
  for (const t of [.26, .74]) { const p = at(t, .1, 0); solidCircle(p[0], p[2], .16, 'wall') }
  for (const [a, b] of [[0, .22], [.78, 1]]) { const p = at(a, 0, 0), q = at(b, 0, 0), r = at(b, .2, 0), s = at(a, .2, 0); localObstacle([p[0], p[2], q[0], q[2], r[0], r[2], s[0], s[2]], 'wall') }
  const k = kind === 'stone' || kind === 'hedge' ? 0xe9dfca : tone, iron = pick(seed * 13 % 1, [0x2b2f31, 0x2f5a46, 0x5b3a28, 0xe9e7df]);
  site(m[0], m[2], detail => {
    for (const [a, b, Y] of [[0, .22, 1.5], [.78, 1, 1.5], [.2, .3, 2.15], [.7, .8, 2.15]]) {
      const w = Y > 2 ? .05 : 0;
      for (const r of [-w, .2 + w]) quad(at(a, r, -.5), at(b, r, -.5), at(b, r, Y), at(a, r, Y), k, r > 0 ? .8 : 1.03);
      for (const e of [a, b]) quad(at(e, -w, -.5), at(e, .2 + w, -.5), at(e, .2 + w, Y), at(e, -w, Y), k, .86);
      quad(at(a, -w - .03, Y), at(b, -w - .03, Y), at(b, .23 + w, Y), at(a, .23 + w, Y), 0xe6dcc6, 1.1)
    }
    if (detail) quad(at(.3, .2, .05), at(.34, 1.1, .05), at(.34, 1.1, 1.75), at(.3, .2, 1.75), iron, .9)
  })
}

// ------------------------------------------------------------------- poles
// Creosoted poles, and some of concrete, along one side of the streets where
// the cables never went underground.
const OLD = [[-1500, 850, -900, 2150], [-900, 900, -350, 2150]];
const wired = (x, z) => onSlope(x, z) && x > -3700 || OLD.some(q => x > q[0] && z > q[1] && x < q[2] && z < q[3]);
for (const s of segments) {
  if (s.d < 30 || s.w > 9.5 || !s.name || s.route.structure || s.route.highwayRef || s.route.ring || hub.noPoles?.((s.x + s.X) / 2, (s.z + s.Z) / 2) || !wired(s.x, s.z) || !wired(s.X, s.Z) || luck(s.name.length, s.name.charCodeAt(1), 4) > .62) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, side = luck(s.name.charCodeAt(0), s.name.length, 6) < .5 ? 1 : -1, o = roadWidth(s) / 2 + .5;
  const wood = luck(s.x, s.z, 8) < .7, line = [];
  for (let t = 5; t < s.d - 4; t += 27) for (const e of [0, 2, -2, 4, 6]) {
    const x = s.x + u * (t + e) - v * side * o, z = s.z + v * (t + e) + u * side * o;
    if (roadGap(x, z) < .38 || crossingNear(x, z, 3) || wayNear(x, z, 1.2) || blockedAt(x, z, .3)) continue;
    line.push([x, z, elevation(x, z)]); break
  }
  line.forEach(([x, z, y], i) => {
    solidCircle(x, z, .13); counts.poles++;
    const H = 7.4 + .8 * luck(x, z, 2), tone = wood ? 0x5e4a36 : 0xb1ab9f;
    add(x, z, detail => {
      cylinder(x, z, 0, .13, H * .5, tone, detail && !low ? 7 : 4); cylinder(x, z, H * .5, .1, H * .5, tone, detail && !low ? 7 : 4);
      if (!detail) return;
      box(x, H - .5, z, 1.1, .1, .1, tone, atan2(u, -v));
      for (const q of [-.45, .45]) box(x - v * q, H - .4, z + u * q, .08, .16, .08, 0xd8d6cc);
      if (luck(z, x, 3) < .4) box(x - u * .16, H - 1.7, z - v * .16, .34, .5, .2, 0x8b8f8c, atan2(v, u))
    });
    const q = line[i + 1];
    if (!q || hypot(q[0] - x, q[1] - z) > 40) return;
    site((x + q[0]) / 2, (z + q[1]) / 2, detail => {
      if (!detail || low) return;
      for (const [k, h, sag, w] of [[-.45, H - .28, .5, .025], [.45, H - .28, .55, .025], [0, H - 1.1, .8, .055]]) {
        const at = t => [x - v * k + (q[0] - x) * t, y + h + (q[2] - y) * t - sag * 4 * t * (1 - t), z + u * k + (q[1] - z) * t];
        for (let j = 0; j < 7; j++) { const A = at(j / 7), B = at((j + 1) / 7); quad(A, B, [B[0], B[1] + w, B[2]], [A[0], A[1] + w, A[2]], 0x262624) }
      }
    })
  })
}

const tapias = { ESTATES, counts, plots };
export { tapias };
