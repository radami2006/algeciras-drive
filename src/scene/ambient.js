import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, inTanger, index, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, overWater, rampObstacle, solidBox } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { missions } from '../story/missions.js';
import { T, activeCells, chunks, scene } from './world.js';
import { barrios } from './barrios.js';
import { crewMesh, uploadCrew } from './crew.js';
import { deadEnds, dress, noise, onRoad, reserved } from './deadends.js';
import { roadWidth } from './markings.js';
import { inGibraltar } from './precincts.js';
import { crossingNear } from './streets.js';
import { cityPoints } from './streetlife.js';
import { blockedAt } from './vegetation.js';
import { CARD, GARAGE, POSTERS, SHUTTERS, TAGS, WINDOWS, cardPool, placed, pool, pools, send, signs, triangles } from './streetkit.js';

// Life at street level, one system for every town. Each cell of the near ring
// is surveyed once, when it is already built: which kerbs, fronts, corners and
// ends of street have room, and what belongs there in that town, that quarter
// and that kind of street. The survey runs in slices of a millisecond while
// driving, and a cell never adds more than a tenth of its own triangles
// (a twentieth in low, next to nothing in lite). Everything stands clear of
// the carriageway, of a strip of pavement to walk along and of the doors that
// matter. The places are invented; see streetkit.js for the models.

const SHARE = () => lite ? .015 : low ? .05 : .1;
const pick = (list, r) => list[floor(r * list.length) % list.length];

// ---- what belongs where ----
// Chance of each thing per slot of kerb (4.4 m on each side).
const TOWNS = {
  es: { kerb: { naranjo: .11, papelera: .034, banco: .03, jardinera: .022, contenedor: .02, buzon: .007, armario: .014, moto: .045, quiosco: .012, fuente: .003, obra: .006 },
    awning: [0x2c6b4a, 0xb3362c, 0x24568c, 0xd9a13b, 0x7a3f58], shade: [0xf4f1ea, 0xb3362c, 0xe0b04a, 0x2f6d5a], seat: [0xc9ced0, 0xb3362c, 0x2f6d5a, 0xe9e6dc], table: 'mesa',
    bin: [0x2f5d4a, 0x4a5458, 0x2f4a6b], bench: [0x8a5f38, 0x6f7a52, 0xcfc8ba], cabinet: 0xb9beb8, container: [0x5c6163, 0xe2b720, 0x2c5fae, 0x2f7d46], walk: 'es', laundry: .16, graffiti: .5, pots: .3, shops: .3, stairs: .12 },
  gi: { kerb: { pilarbox: .016, cabina: .01, cubo: .05, jardinera: .04, papelera: .04, banco: .024, moto: .1, platano: .028, armario: .012, obra: .005 },
    awning: [0x1f3a78, 0x17382c, 0xa8202a, 0xe6d6a8], shade: [0x17382c, 0xa8202a, 0xf4f1ea, 0x1f3a78], seat: [0x7d5230, 0x24282a], table: 'picnic',
    bin: [0x1d2325], bench: [0x5d4027, 0x17382c], cabinet: 0x3f5b50, container: [0x2f7d46, 0x24568c], laundry: .1, graffiti: .06, pots: .3, shops: .26, stairs: .08 },
  ma: { kerb: { naranjo: .06, carro: .03, puesto: .016, moto: .06, contenedor: .024, maceta: .035, cajas: .016, papelera: .012, banco: .014, armario: .012, obra: .01 },
    awning: [0x2f7f86, 0x2c6b4a, 0xb3362c, 0xd9a13b, 0x24568c], shade: [0xb3362c, 0x2c6b4a, 0xe0b04a], seat: [0xb98d52], table: 'rattan',
    bin: [0x2c6b4a], bench: [0xcfc8ba], cabinet: 0xc9c2b0, container: [0x2f7d46, 0x2f7d46, 0x5c6163], laundry: .14, graffiti: .1, pots: .16, shops: .34, stairs: .1 }
};
const HOMELY = new Set(['bloque', 'obra', 'douar', 'ville', 'pesca', 'estate', 'ladrillo', 'georgian', 'panel']);
const CLOTH = [0xb3465a, 0x3f6d8c, 0xe0b04a, 0x4f7d62, 0xd8703a, 0xf4f1ea];
const VEHICLES = [0xb3362c, 0x24282a, 0x2f5a7a, 0xe9e6dc, 0x5f6b45, 0xd9a13b];
// The same draw that barrios.js uses to give each bay its shop.
const luck = (a, b = 0, c = 0) => {
  let h = Math.imul(floor(a * 10) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(floor(b * 10) + 0x632be5ab, 0x85ebca77) ^ Math.imul(c + 11, 0xc2b2ae3d);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296
};
const townAt = (x, z) => inTanger(z) ? 'ma' : inGibraltar(x, z) ? 'gi' : 'es';

// Doors that must stay clear: armouries and every place a mission sends you.
const kept = new Map();
const keep = (x, z, r) => { const k = key(x, z, 40); if (!kept.has(k)) kept.set(k, []); kept.get(k).push([x, z, r]) };
(function walk(o) {
  if (!o || typeof o !== 'object') return;
  if (typeof o.x === 'number' && typeof o.z === 'number') keep(o.x, o.z, 6);
  for (const v of Object.values(o)) walk(v)
})(missions);
let shopsKept = false;
function keepsClear(x, z, r) {
  if (!shopsKept) { shopsKept = true; for (const s of hub.gunshops || []) keep(s.x, s.z, 5) }
  const k = key(x, z, 40);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of kept.get(k + i * 10000 + j) || []) if (hypot(q[0] - x, q[1] - z) < q[2] + r) return false;
  const p = hub.walker || hub;
  return !(hypot(hub.x - x, hub.z - z) < 4 + r || hypot(p.x - x, p.z - z) < 1.5 + r)
}

// ---- indexes ----
const footprints = new Map(), stops = new Map();
const under = (map, x, z, v) => { const k = key(x, z); if (!map.has(k)) map.set(k, []); map.get(k).push(v) };
for (const b of buildings) under(footprints, b[1][0], b[1][1], b);
cityPoints('bus', (x, z) => under(stops, x, z, [x, z]));

const taken = new Map();
function free(x, z, r) {
  const k = key(x, z, 8);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of taken.get(k + i * 10000 + j) || []) if (hypot(q[0] - x, q[1] - z) < q[2] + r) return false;
  return true
}
const take = (x, z, r) => { const k = key(x, z, 8); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z, r]) };

// ---- survey of one cell ----
const surveyed = new Map();   // cell id -> result
// Reach of each thing in metres, by size.
const NEAR = new Set(['maceta', 'cajas', 'cono', 'pizarra', 'gato', 'gaviota', 'cubo', 'mirilla', 'nevera', 'bolardo', 'papelera', 'buzon', 'tumbona', 'antena', 'fuente']);
const FIRM = new Set(['tapia', 'cancela', 'machon', 'baranda', 'malla', 'escalera', 'peldano', 'naranjo', 'platano', 'parada', 'quiosco', 'andamio']);

function* survey(id) {
  const gx = floor(id / 10000 + .5) * 120, gz = (id - floor(id / 10000 + .5) * 10000) * 120;
  const out = { items: [], cards: [], seats: [], spots: [], cost: [], walls: [] };
  const mx = gx + 60, mz = gz + 60, town = townAt(mx, mz), tw = TOWNS[town];
  // The quarter: 400 m blocks share benches, bins, awnings and habits.
  const qx = floor(mx / 400), qz = floor(mz / 400), q1 = noise(qx, qz, 1), q2 = noise(qx, qz, 2), q3 = noise(qx, qz, 3);
  const quarter = { bin: pick(tw.bin, q1), bench: pick(tw.bench, q2), awning: pick(tw.awning, q3), tree: town === 'es' && q1 > .6 ? 'platano' : 'naranjo', trees: .5 + q2, laundry: tw.laundry * (.4 + 1.2 * q3), graffiti: tw.graffiti * (.3 + 1.4 * q1), pots: tw.pots * (.4 + 1.2 * q2) };
  let group = 0;
  // Everything goes through here. p: priority; g: things that come together.
  const put = (kind, x, z, o = {}) => {
    const { nx = 0, nz = 1, sx = 1, sy = 1, sz = 1, y = elevation(x, z), color = 0xffffff, p = .5, when = '', box, post } = o;
    const item = { kind, x, z, m: placed(x, y, z, nx, nz, sx, sy, sz), c: new T.Color(color), when, p, g: o.g ?? ++group, tris: triangles(kind), solid: null };
    if (box) item.solid = { x, z, w: box[0], d: box[1], a: atan2(-nx, nz), type: 'wall' };
    else if (post) item.solid = { x, z, w: post * 2, d: post * 2, a: 0, type: 'post' };
    out.items.push(item);
    return item
  };
  // A card w by h with its foot at y, facing (nx, nz).
  const card = (type, i, x, y, z, nx, nz, w, h, o = {}) => out.cards.push({ x, z, m: placed(x, o.wall ? y : elevation(x, z) + y, z, nx, nz, w, h, 1), r: CARD[type](i), off: o.off ? CARD.front(o.off) : null, glow: o.glow || 0, open: o.open, p: o.p ?? .1, g: o.g ?? ++group, tris: 2 });
  const spot = (type, x, z, h, o) => out.spots.push({ type, x, z, h, ...o });

  // -- the ends of the streets --
  for (const e of deadEnds(gx, gz)) {
    if (!keepsClear(e.x, e.z, 18)) continue;
    const g = ++group;
    dress(e, town, (kind, x, z, o) => { if (keepsClear(x, z, .5)) { put(kind, x, z, { ...o, p: 0, g }); take(x, z, .6) } },
      (type, i, x, y, z, nx, nz, w, h) => card(type, i, x, y, z, nx, nz, w, h, { p: 0, g }),
      (x, z, w, d, a) => { if (keepsClear(x, z, 1)) out.walls.push({ x, z, w, d, a }) });
  }
  yield;

  // -- fronts --
  const doneKerb = [];
  for (const [h, p, style] of footprints.get(id) || []) {
    const plan = barrios.plans.get(p);
    if (!plan || hub.cleared?.has(p) || reserved(p[0], p[1]) || style === 3) continue;
    const { family, own, n, floors, level } = plan, st = barrios.STYLE[family];
    if (!st || family === 'nave' || family === 'civic' || family === 'garrison') continue;
    for (const e of plan.edges) {
      if (e.kind === 'none' || e.kind === 'hidden' || e.kind === 'party' || !(e.d > 3.4)) continue;
      const mine = e.own ?? own, r = noise(e.mx, e.mz, 7), { u, v, nx, nz, d } = e;
      const at = (t, o) => [e.x + u * t + nx * o, e.z + v * t + nz * o], street = t => elevation(e.x + u * t, e.z + v * t);
      const cols = max(1, Math.round(d / st.bay)), w = d / cols, doorBay = floor(cols * (cols > 3 ? .5 : mine < .5 ? 0 : .99));
      const isDoor = k => floors > 2 && !e.plot ? k % 6 === min(cols - 1, 2) : k === doorBay;
      const ground = min(h - .18, family === 'reciente' || family === 'tower' ? 3.6 : 3.25);
      if (e.kind === 'gable') {
        // Blind walls: posters and paint.
        if (r < quarter.graffiti && d > 5) {
          const t = d * (.3 + .4 * noise(e.mx, 3)), [x, z] = at(t, .06), g = ++group;
          if (r * 7 % 1 < .6) card('tag', floor(r * 991) % TAGS, x, .35, z, nx, nz, min(4.6, d * .6), min(2.3, d * .3), { p: .22, g });
          else for (let i = 0, [a, b] = POSTERS[town], k = floor(r * 577); i < 4; i++) { const [x, z] = at(t + (i - 1.5) * 1.08, .06); card('poster', a + (k + (i >> 1)) % (b - a), x, .75 + .05 * (i % 2), z, nx, nz, 1, 1.5, { p: .22, g }) }
        }
        continue
      }
      if (e.kind !== 'front') { if (e.kind === 'rear') stairs(h, p, plan, e, at, town, tw, put, out); continue }
      const slope = abs(street(0) - street(d)) / d, gap = min(e.gap, 17);
      if (gap < .8 || slope > .16) continue;
      const british = town === 'gi';
      const trade = family !== 'chalet' && family !== 'adosado' && mine * 13 % 1 < (british ? (family === 'estate' ? .1 : .3) : floors > 2 ? .5 : .07) || e.parade;
      // A new shop takes one or two bays that had blank windows.
      const housey = family === 'chalet' || family === 'adosado', road = nearest(e.mx, e.mz), main = road && road.s.w >= 7 ? 1.5 : 1;
      let bar = null, garage = false;
      if (!trade && !housey && cols > 1 && h > 2.9 && slope < .09 && gap < 13 && r < tw.shops * main * (floors > 2 ? 1 : .55)) {
        const long = cols > 3 && r * 31 % 1 < .5 ? 2 : 1;
        let k = floor(noise(e.mz, e.mx, 5) * (cols - long + 1));
        for (let i = 0; i < cols && [k, k + long - 1].some(isDoor); i++) k = (k + 1) % (cols - long + 1);
        if (![k, k + long - 1].some(isDoor)) {
          const list = signs.map((s, i) => [s, i]).filter(([s]) => s.town === town), [s, si] = pick(list, noise(e.mx, e.mz, 11)), g = ++group;
          const a = k * w + .12, b = (k + long) * w - .12, y = (street(a) + street(b)) / 2 + .08, top = level + ground - y;
          const late = s.kind === 'bar' || s.kind === 'pub' || s.kind === 'cafe', open = late ? [7.5, 24] : [9, 21], wide = b - a, H = min(2.6, top - .5);
          if (H > 1.9 && keepsClear(...at((a + b) / 2, 1), 1)) {
            for (let i = 0; i < long; i++) { const [x, z] = at(a + (i + .5) * wide / long, .05), kinds = WINDOWS[s.kind]; card('front', kinds[(i + (r * 13 | 0)) % kinds.length], x, y, z, nx, nz, wide / long, H, { wall: 1, off: SHUTTERS[(i + (r * 17 | 0)) % 2], glow: .8, open, g, p: .1 }) }
            const [x, z] = at((a + b) / 2, .09);
            card('sign', si, x, y + H, z, nx, nz, min(wide, 4.6), min(.52, wide / 7 + .1), { wall: 1, glow: .55, open, g, p: .1 });
            if (gap > 1.7 && r * 53 % 1 < .5) { const [x, z] = at((a + b) / 2, 0); put('toldo', x, z, { nx, nz, y: y + H - .02, sx: wide, sz: min(1, (gap - .4) / 1.1), color: r * 71 % 1 < .5 ? quarter.awning : pick(tw.awning, r * 17 % 1), g, p: .12 }) }
            if (s.kind === 'farma') { const [x, z] = at(b - .1, .5); card('badge', 0, x, y + H - .1, z, u, v, .7, .7, { wall: 1, glow: 1.4, open: [0, 24], g }) }
            if ((s.kind === 'fruta' || s.kind === 'hanout') && gap > 2.7) { const [x, z] = at(a + .5, .5); if (!blockedAt(x, z, .3) && free(x, z, .6)) { put('cajas', x, z, { nx, nz, when: 'open', p: .3 }); take(x, z, .7) } }
            spot('browse', ...at((a + b) / 2, .9), atan2(-nx, -nz), { hours: open, n: 1 });
            if (late) bar = [a, b, s.kind]
          }
        }
      } else if (trade && gap > 4 && town !== 'ma') {
        // Only the bars that house() has drawn put tables out.
        for (let k = 0; k < cols && !bar; k++) if (!isDoor(k) && luck(p[0] + k, p[1] + e.i, 2) < (e.parade ? .86 : .6)) {
          const q = (floor(mine * 600) + e.i + k) % 10;
          if (town === 'gi' ? q === 0 || q === 3 || q === 6 || q === 8 : q === 0 || q === 7) bar = [k * w, (k + 1) * w, town === 'gi' ? 'pub' : 'bar']
        }
      }
      else if (!trade && cols > 2 && floors < 4 && gap > 1.2 && r > .93 && slope < .06) {
        // A garage in a house front, with its reserved-kerb plate.
        const k = isDoor(0) ? cols - 1 : 0, a = k * w + .15, y = street(a + w / 2 - .15) + .05, [x, z] = at(a + w / 2 - .15, .05);
        if (!isDoor(k) && ground + level - y > 2.5) { card('front', GARAGE, x, y, z, nx, nz, min(w - .3, 3), 2.4, { wall: 1, p: .15 }); garage = true }
      }
      // A terrace in a single row by the wall, the rest of the pavement free.
      if (bar && gap > 4.1 && slope < .05) {
        const [a, b, kind] = bar, table = town === 'gi' && r * 3 % 1 < .4 ? 'barril' : tw.table, step = table === 'picnic' ? 2.3 : 2.35, count = min(4, floor((min(d, b + step * .7) - max(0, a - step * .3)) / step)), t0 = (a + b) / 2 - (count - 1) * step / 2, shade = pick(tw.shade, r * 19 % 1), seat = pick(tw.seat, r * 23 % 1), o = kind === 'cafe' ? .95 : 1.35;
        for (let i = 0; i < count; i++) {
          const t = t0 + i * step, [x, z] = at(t, o);
          if (t < .9 || t > d - .9 || blockedAt(x, z, .85) || !free(x, z, .95) || !keepsClear(x, z, 1.2) || onRoad(x, z, 2)) continue;
          const g = ++group, y = elevation(x, z);
          put(table, x, z, { nx, nz, color: seat, when: 'terrace', p: .28 + .1 * (i & 1), g, box: [.6, .6] });
          take(x, z, 1.1);
          if (table === 'mesa' && (i + (r * 9 | 0)) % 2 === 0 && gap > 4.6) put('sombrilla', x + u * .06, z + v * .06, { nx, nz, color: shade, when: 'sun', p: .34, g });
          const chairs = table === 'mesa' ? [[-.72, 0, 1, 0], [.72, 0, -1, 0], [0, .72, 0, -1]] : table === 'rattan' ? [[-.55, -.25, 0, 1], [.55, -.25, 0, 1]] : table === 'picnic' ? [[-.4, .68, 0, -1], [.4, -.68, 0, 1], [.3, .68, 0, -1]] : [[-.75, 0, 1, 0], [.75, 0, -1, 0]];
          // Model x runs along (nz, -nx), z along (nx, nz).
          for (const [c, f, lx, lz] of chairs) out.seats.push({ g, x: x + nz * c + nx * f, z: z - nx * c + nz * f, y: y + (table === 'barril' ? .68 : .4), nx: nz * lx + nx * lz, nz: -nx * lx + nz * lz, h: noise(x + c, z + f, 3), who: null })
        }
        if (gap > 2.4 && town !== 'ma') { const [x, z] = at(max(.4, a - .3), .55); if (!blockedAt(x, z, .3) && free(x, z, .4)) { put('pizarra', x, z, { nx: u, nz: v, when: 'open', p: .45 }); take(x, z, .4) } }
      }
      // Pots by the door.
      if (!trade && gap > 1.9 && slope < .1 && r * 11 % 1 < quarter.pots * (housey ? 1.2 : 1)) for (const s of [-1, 1]) {
        const [x, z] = at((doorBay + .5) * w + s * .95, .3);
        if (!blockedAt(x, z, .05) || true) if (free(x, z, .2) && keepsClear(x, z, 1)) { put('maceta', x, z, { nx, nz, sx: .85, sy: .85, sz: .85, color: pick([0xc8384a, 0xe58aa8, 0xe0b04a, 0xf4f1ea], noise(x, z)), p: .42 }); take(x, z, .3) }
      }
      // Washing under the windows of the upper floors.
      if (floors > 1 && !trade && HOMELY.has(family) && gap > 1.4 && noise(e.mz, e.mx, 9) < quarter.laundry * 2.2) {
        const rhythm = 2 + floor(mine * 53 % 3), shift = floor(mine * 11 % 2), step = (h - .15 - ground) / max(1, floors - 1);
        for (let i = 0, n = 0; i < 9 && n < 2; i++) {
          const k = floor(noise(e.mx + i, e.mz) * cols), j = floor(noise(e.mz + i, e.mx) * (min(floors, 6) - 1));
          if ((k + shift) % rhythm === rhythm - 1 && family !== 'panel' || w < 2.6) continue;
          const [x, z] = at((k + .5) * w, .02);
          put('tendedero', x, z, { nx, nz, y: level + ground + j * step + .72, sx: min(1, w / 2.7), color: pick(CLOTH, noise(k, j, e.mx)), when: 'dry', p: .4 });
          n++
        }
      }
      // Now and then a front is being painted.
      if (floors > 2 && gap > 3 && !bar && !garage && slope < .04 && d > 6 && r > .5 && r < .5 + (town === 'ma' ? .012 : .007)) {
        const g = ++group;
        for (const s of [-1.2, 1.2]) { const [x, z] = at(d / 2 + s, .1); if (!blockedAt(x + nx * .6, z + nz * .6, .4)) put('andamio', x, z, { nx, nz, sy: min(1.4, h / 7.6), p: .3, g }) }
        const [x, z] = at(d / 2, 1.25); card('badge', town === 'ma' ? 13 : town === 'gi' ? 14 : 12, x, 1.5, z, nx, nz, .8, .8, { g })
      }
    }
    if (out.items.length % 9 === 0) yield
  }
  yield;

  // -- kerbs --
  const seen = new Set();
  for (let i = floor(gx / 48); i <= floor((gx + 119) / 48); i++) for (let j = floor(gz / 48); j <= floor((gz + 119) / 48); j++) {
    for (const s of index.get(i * 10000 + j) || []) {
      if (seen.has(s)) continue;
      seen.add(s);
      const cx = (s.x + s.X) / 2, cz = (s.z + s.Z) / 2, route = s.route;
      if (cx < gx || cx >= gx + 120 || cz < gz || cz >= gz + 120) continue;
      if (!s.name || s.d < 14 || s.w < 3.4 || s.w > 16 || route.highwayRef || route.ring || route.structure || route.lane || route.country || reserved(cx, cz)) continue;
      for (const side of [1, -1]) for (let t = 7; t < s.d - 6; t += 4.4) kerb(s, side, t);
      yield
    }
  }
  function kerb(s, side, t) {
    const nx = -s.dz * side, nz = s.dx * side, W = roadWidth(s) / 2, X = s.x + s.dx * t, Z = s.z + s.dz * t;
    let r = noise(X * 3.1, Z * 2.7, side), kind = null;
    for (const [k, share] of Object.entries(tw.kerb)) { const f = k === 'naranjo' || k === 'platano' ? share * quarter.trees : share; if (r < f) { kind = k; r /= f; break } r -= f }
    if (!kind && s.w >= 7 && t > s.d / 2 - 2.2 && t <= s.d / 2 + 2.2 && s.d > 30 && town !== 'es' && noise(X, Z, 4) < .3) kind = 'parada';
    if (kind === 'naranjo') kind = quarter.tree;
    if (!kind) return;
    // Free pavement from the kerb to the first obstacle.
    let deep = .3;
    for (const o of [.5, .9, 1.4, 1.9, 2.4, 3, 3.6, 4.3, 5, 6]) { const x = X + nx * (W + o), z = Z + nz * (W + o); if (blockedAt(x, z, .3) || abs(elevation(x, z) - elevation(X, Z)) > .5) break; deep = o }
    const need = NEEDS[kind];
    if (deep < need[0]) return;
    const o = W + need[1], x = X + nx * o, z = Z + nz * o, R = need[2];
    if (!free(x, z, R) || !keepsClear(x, z, R) || crossingNear(x, z, 6) || onRoad(x, z, need[1] - .15, s.route) || overWater(x, z)) return;
    // Only where people live: something built behind, or a promenade.
    if (![4, 9].some(q => blockedAt(x + nx * q, z + nz * q, 5))) return;
    place(kind, x, z, nx, nz, s, r)
  }
  function place(kind, x, z, nx, nz, s, r) {
    const back = { nx: -nx, nz: -nz }, g = ++group;   // looks at the road
    take(x, z, NEEDS[kind][2]);
    if (kind === 'naranjo' || kind === 'platano') { const k = .85 + .35 * r; put(kind, x, z, { nx: cos(r * 40), nz: sin(r * 40), sx: k, sy: k, sz: k, color: 0xffffff, p: .2 + .2 * r, post: .12, g }) }
    else if (kind === 'papelera') put(kind, x, z, { ...back, color: quarter.bin, p: .5, post: .22, g });
    else if (kind === 'banco') { const stone = quarter.bench === 0xcfc8ba; put(stone ? 'poyete' : 'banco', x, z, { nx: -nx, nz: -nz, color: quarter.bench, p: .45, box: [1.9, .5], g }); if (r < .5) out.seats.push({ g, x: x + nz * .4, z: z - nx * .4, y: elevation(x, z) + .38, nx: -nx, nz: -nz, h: r, who: null }) }
    else if (kind === 'jardinera') put(kind, x, z, { ...back, color: town === 'gi' ? 0x2b2f36 : pick([0xa39882, 0x6f5a45, 0x8c4a38], q1), p: .5, box: [1.3, .4], g });
    else if (kind === 'contenedor') {
      const n = 2 + floor(r * 3);
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.5, X = x + s.dx * o, Z = z + s.dz * o; if (blockedAt(X, Z, .8) || onRoad(X, Z, .1)) continue; put(kind, X, Z, { ...back, color: tw.container[i % tw.container.length], p: .36, box: [1.4, 1.1], g }); take(X, Z, .8) }
      if (r < .5) put('gato', x + nx * .9 + s.dx, z + nz * .9 + s.dz, { nx: cos(r * 50), nz: sin(r * 50), color: pick([0x2a2622, 0xc98a4a, 0x8a857c, 0xe9e2d4], r * 9 % 1), p: .5, g })
    }
    else if (kind === 'cubo') for (let i = 0; i < 2; i++) put(kind, x + s.dx * (i - .5) * .7, z + s.dz * (i - .5) * .7, { ...back, color: tw.container[i], p: .5, g });
    else if (kind === 'buzon' || kind === 'pilarbox' || kind === 'cabina') put(kind, x, z, { ...back, p: .25, box: kind === 'cabina' ? [.9, .9] : [.5, .45], g });
    else if (kind === 'fuente') put(kind, x, z, { ...back, p: .4, post: .22, g });
    else if (kind === 'armario') { put(kind, x, z, { nx, nz, color: tw.cabinet, p: .5, box: [.95, .4], g }); if (r < quarter.graffiti) card('tag', floor(r * 991) % TAGS, x + nx * .21, .2, z + nz * .21, nx, nz, .8, .4, { p: .5, g }) }
    else if (kind === 'moto') { const n = town === 'gi' ? 3 : 1 + floor(r * 2.4); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .85, X = x + s.dx * o, Z = z + s.dz * o; if (!blockedAt(X, Z, .4) && !onRoad(X, Z, .1)) put(kind, X, Z, { ...back, color: pick(VEHICLES, noise(X, Z)), p: .38 + .06 * i, box: [.6, 1.6], g }) } }
    else if (kind === 'quiosco') { put(kind, x, z, { nx, nz, color: pick([0x2c6b4a, 0x24568c, 0xb3362c], r), p: .2, box: [2.6, 1.9], g }); card('badge', r < .5 ? 3 : 15, x + nx * .96, 2.36, z + nz * .96, nx, nz, .5, .3, { p: .2, g }); spot('queue', x + nx * 1.75, z + nz * 1.75, atan2(-nx, -nz), { hours: [8, 21], n: 2, dx: s.dx, dz: s.dz }) }
    else if (kind === 'puesto') { put(kind, x, z, { nx, nz, color: pick(tw.awning, r), p: .22, when: 'open', box: [2.4, 1.1], g }); spot('queue', x + nx * 1.5, z + nz * 1.5, atan2(-nx, -nz), { hours: [9, 20], n: 2, dx: s.dx, dz: s.dz }) }
    else if (kind === 'carro') { put(kind, x, z, { nx, nz, color: pick(tw.awning, r), p: .25, when: 'open', box: [1.7, .9], g }); spot('queue', x + nx * 1.2, z + nz * 1.2, atan2(-nx, -nz), { hours: [10, 22], n: 1, dx: s.dx, dz: s.dz }) }
    else if (kind === 'parada') shelter(x, z, nx, nz, s);
    else if (kind === 'obra') {
      for (const k of [-1.15, 1.15]) for (const o of [-.9, .9]) put('valla', x + s.dx * k + nx * o, z + s.dz * k + nz * o, { nx, nz, p: .33, box: [2.2, .2], g });
      put('acopio', x, z, { nx, nz, sx: .8, sy: .8, sz: .7, p: .33, g });
      for (const k of [-3, 3]) put('cono', x + s.dx * k, z + s.dz * k, { p: .35, g });
      card('badge', town === 'ma' ? 13 : town === 'gi' ? 14 : 12, x - nx * .95, .5, z - nz * .95, -nx, -nz, .6, .6, { p: .33, g })
    } else put(kind, x, z, { nx, nz, color: pick(CLOTH, r), p: .5, g })
  }
  function shelter(x, z, nx, nz, s) {
    const g = ++group;
    put('parada', x, z, { nx: -nx, nz: -nz, color: town === 'gi' ? 0xa8202a : town === 'ma' ? 0x24568c : 0x2f5d4a, p: .15, box: [3.7, .3], g });
    for (const k of [0, 1]) card('poster', POSTERS[town][0] + floor(noise(x, z, k) * (POSTERS[town][1] - POSTERS[town][0])), x + nz * 1.8 * (k ? -1 : 1), .6, z - nx * 1.8 * (k ? -1 : 1), nz * (k ? -1 : 1), -nx * (k ? -1 : 1), .8, 1.3, { glow: .8, open: [0, 24], p: .15, g });
    take(x, z, 2);
    spot('bus', x - nx * .75, z - nz * .75, atan2(-nx, -nz), { hours: [6, 23], n: 3, dx: s.dx, dz: s.dz })
  }
  // Shelters at the stops of the map, where the pavement has the room.
  for (const [x, z] of stops.get(id) || []) {
    const h = nearest(x, z);
    if (!h || h.dist > 16) continue;
    const s = h.s, side = (x - h.x) * -s.dz + (z - h.z) * s.dx > 0 ? 1 : -1, nx = -s.dz * side, nz = s.dx * side, o = roadWidth(s) / 2 + 1.75;
    for (const k of [2.7, -2.7]) {
      const X = h.x + nx * o + s.dx * k, Z = h.z + nz * o + s.dz * k;
      if ([-1.6, 0, 1.6].some(q => blockedAt(X + s.dx * q, Z + s.dz * q, .75) || blockedAt(X + nx * 1.6 + s.dx * q, Z + nz * 1.6 + s.dz * q, .3) || onRoad(X + s.dx * q, Z + s.dz * q, .9)) || !free(X, Z, 1.9) || !keepsClear(X, Z, 2) || abs(elevation(X + s.dx * 1.8, Z + s.dz * 1.8) - elevation(X - s.dx * 1.8, Z - s.dz * 1.8)) > .35) continue;
      shelter(X, Z, nx, nz, s);
      break
    }
  }
  yield;
  corners(id, gx, gz, town, tw, quarter, put, card, spot, out, () => ++group);
  return out
}
// Depth of pavement each thing asks for, its distance to the kerb and radius.
const NEEDS = { naranjo: [2.4, .6, .5], platano: [3, .7, .6], papelera: [1.9, .4, .35], banco: [2.4, .55, 1], poyete: [2.4, .55, 1], jardinera: [2.4, .45, .8], contenedor: [2.9, .75, 2], buzon: [1.9, .45, .4], pilarbox: [1.9, .45, .4], cabina: [2.4, .65, .6], armario: [1.9, .4, .6],
  moto: [3, 1, 1.3], quiosco: [5, 1.25, 1.7], fuente: [2.4, .5, .4], obra: [4.3, 1.25, 3], cubo: [1.9, .5, .7], carro: [3.6, .8, 1.1], puesto: [4.3, .95, 1.5], maceta: [1.9, .35, .35], cajas: [2.4, .45, .7], parada: [3.6, 1.75, 2.1] };

// An outside flight up to a low flat roof: a way up with a view.
function stairs(h, p, plan, e, at, town, tw, put, out) {
  if (h < 2.7 || h > 7.4 || e.d < 6.5 || out.stairs || noise(p[0], p[1], 21) > tw.stairs || plan.area < 45) return;
  const st = barrios.STYLE[plan.family], box = plan.box, ratio = plan.area / (box.len * box.dep || 1);
  if (plan.floors < 5 && (st.roof === 'tile' || st.roof === 'mixed' && plan.own * 19 % 1 < .5) && box.dep > 3.5 && box.dep < 17 && ratio > (plan.detached ? .78 : .94)) return;
  const top = h + .88, L = min(e.d - .6, max(4.4, top * 1.15)), mid = L / 2 + .3, base = plan.level;
  if (L < top * .95) return;
  for (let t = .4; t < L + 1; t += 1) { const [x, z] = at(t, .85); if (blockedAt(x, z, .72) || onRoad(x, z, .8) || abs(elevation(x, z) - base) > .45 || !keepsClear(x, z, 1) || !free(x, z, .6)) return }
  const { nx, nz } = e, [x, z] = at(mid, .62), inside = o => { const [X, Z] = at(o, -.9); return [X, Z] };
  // The model climbs along (nz, -nx).
  const up = nz * e.u - nx * e.v > 0 ? 1 : -1, foot = at(mid - up * L / 2, .62), head = at(mid + up * L / 2, .62), land = inside(mid + up * (L / 2 - .7));
  if (!insideRing(...land, p)) return;
  out.stairs = true;
  const g = 'stairs';
  const y0 = elevation(...foot);
  put('escalera', x, z, { nx, nz, y: y0, sx: L / 4, sy: base + top - y0, p: .3, g });
  out.ramp = { p: [...at(mid - L / 2, .08), ...at(mid + L / 2, .08), ...at(mid + L / 2, 1.16), ...at(mid - L / 2, 1.16)], slope: { x0: foot[0], z0: foot[1], x1: head[0], z1: head[1], y0, y1: base + top }, step: [land[0], land[1], base + h + .44], a: atan2(e.v, e.u), g };
  for (let t = .4; t < L; t += 1) take(...at(t, .7), .7);
  put('peldano', ...land, { nx, nz, y: base + h + .44, sx: .5, sy: .4, p: .3, g });
  // Something to find up there.
  const cx = plan.edges.reduce((s, q) => s + q.x, 0) / plan.edges.length, cz = plan.edges.reduce((s, q) => s + q.z, 0) / plan.edges.length, r = noise(cx, cz);
  if (!insideRing(cx, cz, p)) return;
  put('sombrilla', cx, cz, { y: base + h, color: pick(tw.shade, r), when: 'sun', p: .32, g });
  for (const s of [-1, 1]) if (insideRing(cx + s * 1.2 + nx, cz + nz, p)) put('tumbona', cx + s * 1.2, cz, { nx, nz, y: base + h, color: pick(tw.shade, r * 7 % 1), p: .32, g });
  put('gato', cx + .6, cz + 1.2, { nx, nz, y: base + h, color: 0xc98a4a, p: .33, g })
}

// Courts, corners and shores: open ground between buildings gets a tree with
// seats or a game of football; the water's edge, somebody with a rod.
function corners(id, gx, gz, town, tw, quarter, put, card, spot, out, group) {
  let courts = 0, shore = 0, homes = 0;
  for (const [, p, style] of footprints.get(id) || []) if (style !== 3 && !['nave', 'civic'].includes(barrios.plans.get(p)?.family)) homes++;
  for (let i = 0; i < 26; i++) {
    const x = gx + 6 + 108 * noise(id % 9973, i, 1), z = gz + 6 + 108 * noise(i, id % 9973, 2), r = noise(x, z, 6);
    if (reserved(x, z) || overWater(x, z)) continue;
    const y = elevation(x, z);
    // Fishing: dry, low ground with water a cast away.
    if (shore < 3 && y > .15 && y < 5 && !blockedAt(x, z, .5) && !onRoad(x, z, 1)) for (let k = 0; k < 8; k++) {
      const a = k * PI / 4, u = sin(a), v = cos(a);
      if (!overWater(x + u * 4, z + v * 4) || !overWater(x + u * 11, z + v * 11)) continue;
      let t = 0;
      while (t < 3.4 && !overWater(x + u * (t + .9), z + v * (t + .9)) && !blockedAt(x + u * t, z + v * t, .45)) t += .3;
      const X = x + u * max(0, t - .3), Z = z + v * max(0, t - .3);
      if (blockedAt(X, Z, .35)) break;
      const g = group();
      spot('fish', X, Z, a, { hours: [5.5, 22], n: 1 });
      put('nevera', X - u * .8 + v * .7, Z - v * .8 - u * .7, { nx: u, nz: v, color: pick([0x24568c, 0xb3362c, 0x2f7d46], r), when: 'day', p: .4, g });
      if (r < .7) put('gaviota', X - u * 2.5 - v * 1.5, Z - v * 2.5 + u * 1.5, { nx: v, nz: -u, p: .4, when: 'day', g });
      shore++;
      break
    }
    if (courts > 1 || homes < 4 || blockedAt(x, z, 4.4) || onRoad(x, z, 5.5) || !free(x, z, 4) || !keepsClear(x, z, 5)) continue;
    // Lived-in ground only: walls on at least three sides, and level.
    let walls = 0;
    for (let k = 0; k < 8; k++) { const u = sin(k * PI / 4), v = cos(k * PI / 4); if ([8, 13, 18].some(q => blockedAt(x + u * q, z + v * q, 2.6))) walls++ }
    if (walls < 5 || [0, 1, 2, 3].some(k => abs(elevation(x + 5 * cos(k * PI / 2), z + 5 * sin(k * PI / 2)) - y) > .4)) continue;
    courts++;
    if (r < .4 && !blockedAt(x, z, 8) && !onRoad(x, z, 9)) { spot('football', x, z, r * 9, { hours: [10, 21.5], n: 6 }); take(x, z, 7); continue }
    const g = group(), a0 = r * 6;
    put(town === 'gi' || r > .7 ? 'platano' : 'naranjo', x, z, { nx: cos(a0), nz: sin(a0), sx: 1.15, sy: 1.15, sz: 1.15, p: .24, post: .14, g });
    for (let k = 0; k < 3; k++) {
      const a = a0 + k * PI * 2 / 3, nx = sin(a), nz = cos(a), X = x + nx * 2.3, Z = z + nz * 2.3;
      if (k < 2) { put(quarter.bench === 0xcfc8ba ? 'poyete' : 'banco', X, Z, { nx, nz, color: quarter.bench, p: .3, box: [1.9, .5], g }); if (k || r > .6) out.seats.push({ g, x: X, z: Z, y: elevation(X, Z) + .38, nx, nz, h: noise(X, Z), who: null }) }
      else put('jardinera', X, Z, { nx, nz, color: 0xa39882, p: .4, g })
    }
    put('gato', x + 1.1, z + .9, { nx: cos(a0), nz: sin(a0), color: pick([0x2a2622, 0xc98a4a, 0x8a857c, 0xe9e2d4], r * 9 % 1), p: .4, g });
    take(x, z, 3)
  }
}

// ---- budget and obstacles ----
// Things enter by priority until the cell has spent its share; groups go whole.
function close(id, out) {
  const cell = activeCells.get(id);
  let base = 0;
  for (const m of cell?.children || []) base += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const sets = new Map();
  for (const o of [...out.items, ...out.cards]) { let s = sets.get(o.g); if (!s) sets.set(o.g, s = { p: 9, tris: 0 }); s.p = min(s.p, o.p); s.tris += o.tris }
  let left = base * SHARE(), spent = 0;
  const chosen = new Set();
  for (const [g, s] of [...sets].sort((a, b) => a[1].p - b[1].p)) {
    if (lite && s.p > .11) break;
    if (s.tris > left && s.p > 0) continue;
    left -= s.tris; spent += s.tris;
    chosen.add(g)
  }
  const on = o => chosen.has(o.g);
  const res = { items: out.items.filter(on), cards: out.cards.filter(on), seats: lite ? [] : out.seats.filter(on), spots: out.spots, tris: spent, base, solids: [] };
  for (const w of out.walls) res.solids.push(solidBox(w.x, w.z, w.w, w.d, w.a, 'wall'));
  for (const { solid: s } of res.items) if (s) res.solids.push(solidBox(s.x, s.z, s.w, s.d, s.a, s.type));
  if (out.ramp && chosen.has('stairs')) { const { p, slope, step, a } = out.ramp; res.solids.push(rampObstacle(p, slope)); const k = solidBox(step[0], step[1], 1.2, .62, a, 'building'); k.rise = step[2] - elevation(k.p[0], k.p[1]); res.solids.push(k) }
  return res
}
let mode = '';
const setting = () => (lite ? 'x' : low ? 'l' : 'h');
function reset() {
  for (const c of surveyed.values()) for (const s of c.solids) s.disabled = true;
  surveyed.clear(); taken.clear(); job = null; stale = true
}

// ---- streaming ----
let job = null, stale = true, drawnX = Infinity, drawnZ = Infinity, drawnAt = -1, announced = '';
const slot = k => k * 6 + (lite ? 4 : low ? 2 : 0) + 1;
function advance(P, now) {
  const k = key(P.x, P.z), R = lite ? 0 : 1;
  if (job && (!activeCells.has(job.id) || abs(Math.round(job.id / 10000) - Math.round(k / 10000)) > 1)) job = null;
  if (!job) {
    let best = null, far = 1e9;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const id = k + i * 10000 + j;
      if (surveyed.has(id) || activeCells.get(id) === undefined || activeCells.get(id) !== chunks.get(slot(id))) continue;
      const gx = (floor(P.x / 120) + i) * 120, gz = (floor(P.z / 120) + j) * 120, d = max(0, abs(gx + 60 - P.x) - 60) + max(0, abs(gz + 60 - P.z) - 60);
      if (d < far) { far = d; best = id }
    }
    if (best === null) return false;
    job = { id: best, run: survey(best) }
  }
  const until = now + (low || lite ? .7 : 1.1);
  do {
    const s = job.run.next();
    if (s.done) { surveyed.set(job.id, close(job.id, s.value)); job = null; stale = true; break }
  } while (performance.now() < until);
  return true
}

// ---- drawing ----
const hour = () => ((hub.clock?.hour ?? 13) % 24 + 24) % 24, wet = () => hub.weather?.kind === 'lluvia';
const between = (h, [a, b]) => h >= a && h < b;
function shown(when, h, rain) {
  return !when || (when === 'terrace' ? h >= 8 || h < 1 : when === 'open' ? h >= 9 && h < 21.5 : when === 'sun' ? !rain && h > 9 && h < 20.5 : when === 'day' ? h > 5.5 && h < 22 : when === 'dry' ? !rain : true)
}
let sitters = null;
const SIT = 36, seatM = new T.Matrix4(), tones = [0xe8b795, 0xd9a07c, 0xc98e68, 0xa9704c, 0x7c4e35, 0xefc4a6].map(k => new T.Color(k)), hairs = [0x1b1512, 0x2c1d15, 0x4a2f1f, 0x7a5532, 0x9b9791, 0x14110f].map(k => new T.Color(k)), shirts = [0xe9e6de, 0x2f4a6b, 0xb23a2c, 0x3f6b4c, 0x22252b, 0xd8a83a, 0x7a8fa3, 0x8a4a66, 0xcfd6da, 0xd2703a].map(k => new T.Color(k));
let seated = 0;
function drawSeats(P, h, rain) {
  const crowd = hub.bustle?.() ?? .7, share = rain ? .08 : h >= 1 && h < 8 ? 0 : .15 + .7 * crowd, reach = low ? 38 : 62, list = [];
  for (const c of surveyed.values()) if (abs(c.x - P.x) < 190 && abs(c.z - P.z) < 190) for (const s of c.seats) if (s.h < share) { const d = hypot(s.x - P.x, s.z - P.z); if (d < reach) list.push([d, s]) }
  if (!sitters) { if (!list.length) return; sitters = crewMesh(SIT); sitters.name = 'terrace-people'; sitters.matrixAutoUpdate = false; scene.add(sitters) }
  list.sort((a, b) => a[0] - b[0]);
  const n = seated = min(list.length, low ? 12 : SIT), A = sitters.geometry.attributes;
  for (let i = 0; i < n; i++) {
    const s = list[i][1], q = s.h * 997, k = .95 + .08 * (q * 3 % 1);
    // The figure looks along -z.
    placed(s.x, s.y, s.z, -s.nx, -s.nz, k, k, k, seatM.elements);
    sitters.setMatrixAt(i, seatM);
    const sk = tones[floor(q) % 6], hr = hairs[floor(q * 1.7) % 6], sh = shirts[floor(q * 2.3) % 10];
    A.skinTone.setXYZ(i, sk.r, sk.g, sk.b); A.hairTone.setXYZ(i, hr.r, hr.g, hr.b); A.shirtTone.setXYZ(i, sh.r, sh.g, sh.b);
    A.mode.setXYZ(i, 0, q * 5 % 1 < .5 ? 1 : 0, (q * 7 % 1 - .5) * .9)
  }
  sitters.count = n; sitters.visible = n > 0;
  if (n) uploadCrew(sitters)
}
function draw(P) {
  const h = hour(), rain = wet(), reach = lite ? .45 : low ? .68 : 1;
  for (const q of pools.values()) if (!q.live) q.m.count = 0;
  const cards = surveyed.size ? cardPool() : null;
  let n = 0;
  if (cards) {
    const M = cards.m.instanceMatrix.array, C = cards.m.geometry.attributes.card.array, G = cards.m.geometry.attributes.glow.array;
    for (const c of surveyed.values()) {
      if (abs(c.x - P.x) > 230 || abs(c.z - P.z) > 230) continue;
      for (const o of c.items) {
        const R = (NEAR.has(o.kind) ? 72 : FIRM.has(o.kind) ? 170 : 115) * reach;
        if (abs(o.x - P.x) > R || abs(o.z - P.z) > R || !shown(o.when, h, rain)) continue;
        const q = pool(o.kind), i = q.m.count;
        if (i >= q.cap) continue;
        q.m.instanceMatrix.array.set(o.m, i * 16);
        q.m.instanceColor.array.set([o.c.r, o.c.g, o.c.b], i * 3);
        q.m.count++
      }
      for (const o of c.cards) {
        const R = 160 * reach;
        if (n >= cards.cap || abs(o.x - P.x) > R || abs(o.z - P.z) > R) continue;
        const open = !o.open || between(h, o.open);
        M.set(o.m, n * 16); C.set(open || !o.off ? o.r : o.off, n * 4); G[n] = open ? o.glow : 0;
        n++
      }
    }
    cards.m.count = n; cards.m.visible = n > 0;
    if (n) { send(cards.m.instanceMatrix, n); send(cards.m.geometry.attributes.card, n); send(cards.m.geometry.attributes.glow, n) }
  }
  for (const q of pools.values()) if (!q.live) { q.m.visible = q.m.count > 0; if (q.m.count) { send(q.m.instanceMatrix, q.m.count); send(q.m.instanceColor, q.m.count) } }
  if (!lite) drawSeats(P, h, rain); else if (sitters) sitters.visible = false
}

// Once per frame, from the pedestrians. True while there is work left.
function tick(P) {
  if (hub.flat || hub.ambient.off) return false;
  if (mode !== setting()) { mode = setting(); reset() }
  const now = performance.now(), busy = advance(P, now);
  const beat = floor(hour() * 6) + (wet() ? 1000 : 0);
  if (stale || beat !== drawnAt || hypot(P.x - drawnX, P.z - drawnZ) > 14) {
    for (const [id, c] of surveyed) if (c.x === undefined) { c.x = floor(id / 10000 + .5) * 120 + 60; c.z = (id - floor(id / 10000 + .5) * 10000) * 120 + 60 }
    stale = false; drawnAt = beat; drawnX = P.x; drawnZ = P.z;
    draw(P);
    // The shadows of a stop that has just been furnished.
    const k = key(P.x, P.z) + mode;
    if (!busy && announced !== k) { announced = k; hub.lastSunX = Infinity }
    return true
  }
  return busy
}
// Things that move every frame: dogs on a lead and the ball.
function live(kind, list) {
  const q = pool(kind);
  q.live = true;
  const n = min(list.length, q.cap);
  for (let i = 0; i < n; i++) { const o = list[i]; placed(o.x, o.y, o.z, sin(o.h), cos(o.h), o.s, o.s, o.s, seatM.elements); q.m.setMatrixAt(i, seatM); q.m.instanceColor.setXYZ(i, o.c.r, o.c.g, o.c.b) }
  q.m.count = n; q.m.visible = n > 0;
  if (n) { send(q.m.instanceMatrix, n); send(q.m.instanceColor, n) }
}
// Places round P where somebody has something to do at this hour.
function spots(P, reach) {
  const h = hour(), rain = wet(), out = [];
  for (const c of surveyed.values()) if (abs(c.x - P.x) < reach + 60 && abs(c.z - P.z) < reach + 60) for (const s of c.spots)
    if (between(h, s.hours) && !(rain && s.type !== 'bus') && hypot(s.x - P.x, s.z - P.z) < reach) out.push(s);
  return out
}

hub.ambient = { tick, live, spots, get seated() { return seated }, cells: surveyed, pools,
  // For measurements: a cell in one go.
  survey(id) { const t = performance.now(), run = survey(id); let s; do s = run.next(); while (!s.done); const c = close(id, s.value); surveyed.set(id, c); stale = true; return { ms: performance.now() - t, tris: c.tris, items: c.items.length, all: s.value.items.length } } };

// One more thing to update each frame, on foot, driving or flying.
{
  const craft = hub.updateCraft;
  hub.updateCraft = dt => { const a = craft?.(dt), b = tick(hub.camera.position); return a || b }
}
