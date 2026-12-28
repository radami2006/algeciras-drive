import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { T, scene } from '../../scene/world.js';
import { craftModel } from '../../scene/craftmodels.js';
import { npcs } from '../../scene/pedestrians.js';
import { crash, horn, thud, tone } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { Player, parts } from '../cinema.js';
import { addStep } from '../pasos.js';
import { addLooks, painted } from '../staging.js';
import { addThings } from '../platos/util.js';
import { bare, gap, lend, object, wrap } from './acto1-pasos.js';
import { Nave, crewed, keep, sitter, swims } from './acto1-mar.js';
import { glow } from './acto1-rescate.js';

// H18: the boats with flowers, the party on the quay of El Saladillo and the chase to Isla Verde.
const { PI, sin, cos, min, max, hypot, abs, atan2, random } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), me = () => hub.walker || hub;

// ---- flowers, bunting and the quay dressed up ----
const PETALS = [0xf4f1ea, 0xe8546a, 0xf6c9d2, 0xf2c23a, 0xffffff, 0xc93a52];
// Flowers along both sides of a hull: half width w, from the bow z0 to the stern z1, at height y; and a string of flags
// from the bow to the top of the mast and down to the stern.
function garland(w, z0, z1, y, top, mast) {
  const out = [], n = Math.round((z1 - z0) / .3);
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, k = min(1, (i / n + .02) * 2.6), x = s * w * Math.sqrt(k), u = .13 + .05 * abs(sin(i * 2.7)); out.push([x, y + .07 * abs(sin(i * .9)) + (1 - k) * .25, z, u, u, u + .06, PETALS[(i * 5 + (s > 0 ? 2 : 0)) % 6]]); if (i % 2) out.push([x + s * .03, y - .1, z + .1, .09, .1, .16, 0x3f7a45]) }
  for (const [a, b] of [[z0, mast], [mast, z1]]) for (let i = 1; i < 12; i++) { const t = i / 12, z = a + (b - a) * t, h = (a === z0 ? t : 1 - t); out.push([0, y + .3 + (top - y - .3) * h - .35 * sin(PI * t), z, .02, .2, .16, [0xc8402f, 0xf2c23a, 0x2f6fae, 0xf4f1ea, 0x3f8a55][i % 5]]) }
  return out
}
addThings({
  galaLancha: () => garland(1.12, -3.0, 2.7, .98, 2.5, .3),
  galaPesquero: () => garland(1.75, -4.6, 4.2, 1.5, 5.2, -1.4),
  ramo: () => [[0, .1, 0, .05, .22, .05, 0x3f7a45], ...[[0, 0], [.06, .03], [-.06, .02], [.02, -.06], [-.03, .07], [.07, -.04]].map(([x, z], i) => [x, .24 + .02 * (i % 3), z, .075, .07, .075, PETALS[i]])],
  cartera: () => [[0, .008, 0, .1, .018, .08, 0x4a2f1d], [0, .018, 0, .09, .003, .07, 0x5d3b24]],
  bandeja: () => [[-.2, .03, -.05, .42, .012, .3, 0xaab2b8], [-.2, .037, -.05, .38, .004, .26, 0xd3d9dc], ...[[-.32, -.12], [-.2, .02], [-.08, -.1]].flatMap(([x, z]) => [[x, .043, z, .045, .005, .045, 0xdfe6e8], [x, .075, z, .009, .07, .009, 0xdfe6e8], [x, .15, z, .034, .09, .034, 0xe9d99a], [x, .205, z, .036, .02, .036, 0xf1f5f4]])],
  copaCava: () => [[0, .0, 0, .045, .006, .045, 0xdfe6e8], [0, .04, 0, .009, .08, .009, 0xdfe6e8], [0, .12, 0, .036, .09, .036, 0xe9d99a], [0, .175, 0, .038, .02, .038, 0xf1f5f4]],
  pluma: () => [[0, .006, 0, .012, .012, .14, 0x16202a], [0, .006, -.05, .013, .013, .02, 0xd0a33c]],
  // Marks for what is drawn from here: a shot into the water, and fireworks.
  eco: () => [[0, 0, 0, .001, .001, .001, 0]], fuegos: () => [[0, 0, 0, .001, .001, .001, 0]]
});
addLooks({
  // Chano, dressed for his farewell. Quini in the white jacket of a waiter. Nerea's neighbours in their Sunday clothes.
  ChanoGala: {colour: '#e3c39a', kind: 'jacket', skin: 0xc88d68, top: 0x2a3142, bottom: 0x2a3142, hair: 0xc4beb4, face: 2, tall: .98, wide: 1.03, idle: true },
  QuiniCamarero: {colour: '#d9b38a', kind: 'jacket', skin: 0xb97f58, top: 0xf2f0ea, bottom: 0x1c1f24, hair: 0x15110f, face: 5, tall: 1.03, wide: 1.06 },
  FiestaMontero: {colour: '#b8c4c9', kind: 'flatcap', skin: 0xb97f58, top: 0xe8e2d2, bottom: 0x3a3d42, hair: 0x8a857c, face: 7, tall: 1, wide: 1.08, idle: true },
  FiestaPaqui: {colour: '#d8b8c8', kind: 'office', skin: 0xcf9470, top: 0xc8402f, bottom: 0x23262d, hair: 0x5b3522, face: 3, tall: .95, wide: 1.06, idle: true },
  FiestaBenitez: {colour: '#b8c4c9', kind: 'jacket', skin: 0xc88d68, top: 0x3f6f9a, bottom: 0x4b4a48, hair: 0x241813, face: 1, tall: 1.03, wide: 1.02, idle: true },
  FiestaRosario: {colour: '#d8b8c8', kind: 'office', skin: 0xd3a07c, top: 0x2f6a5a, bottom: 0x1d2a2a, hair: 0xb8b4ad, face: 3, tall: .92, wide: 1.1, idle: true },
  FiestaPatron: {colour: '#b8c4c9', kind: 'flatcap', skin: 0xb97f58, top: 0xf0ece0, bottom: 0x2f4a70, hair: 0xb8b4ad, face: 7, tall: .99, wide: 1.1, idle: true },
  FiestaPatrona: {colour: '#d8b8c8', kind: 'office', skin: 0xc88d68, top: 0xf2c9a0, bottom: 0x7a3a4a, hair: 0x3a241a, face: 4, tall: .97, wide: 1, idle: true }
});
// Many small boxes in one draw call, painted by the light of the day.
const M = new T.Matrix4(), C = new T.Color();
function cluster(list) {
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), painted(0xffffff), list.length);
  list.forEach(([x, y, z, w, h, d, c], i) => { m.setMatrixAt(i, M.makeScale(w, h, d).setPosition(x, y, z)); m.setColorAt(i, C.set(c)) }); m.frustumCulled = false; return m
}
const lathe = (pts, c, n = 18) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n), painted(c)); m.material.side = T.DoubleSide; m.frustumCulled = false; return m };
// The Virgen del Carmen on her throne of flowers.
function virgen() {
  const g = new T.Group(), bed = [];
  for (let i = 0; i < 90; i++) { const a = i * 2.4, k = i / 90, r = .82 - .5 * k; bed.push([sin(a) * r, .1 + k * .55, cos(a) * r, .15, .14, .15, PETALS[i % 6]]) }
  g.add(cluster([[0, .06, 0, 1.7, .12, 1.7, 0xb08a3a], ...bed]));
  const robe = lathe([[.4, .55], [.36, .8], [.24, 1.25], [.17, 1.5], [.15, 1.62], [.05, 1.68]], 0x6b4a30), cloak = lathe([[.52, .55], [.46, .85], [.33, 1.25], [.25, 1.55], [.17, 1.72], [.16, 1.86], [.1, 1.98], [0, 2.02]], 0xf2ead2); cloak.position.z = .09; cloak.scale.z = .86;
  const face = new T.Mesh(new T.SphereGeometry(.105, 14, 12), painted(0xe2b48e)); face.position.set(0, 1.82, -.05); face.scale.y = 1.2;
  const crown = lathe([[.1, 2.0], [.13, 2.06], [.17, 2.2], [.09, 2.28], [0, 2.34]], 0xe0b53a, 10), halo = new T.Mesh(new T.TorusGeometry(.3, .016, 6, 28), painted(0xe0b53a)); halo.position.set(0, 1.98, .1);
  g.add(robe, cloak, face, crown, halo, cluster([[0, 1.18, -.3, .13, .42, .03, 0xf2ead2], [.17, 1.36, -.22, .15, .26, .14, 0xf4f1ea], [.17, 1.55, -.24, .1, .11, .1, 0xe2b48e], [.17, 1.63, -.24, .1, .04, .1, 0xe0b53a]]));
  for (const m of g.children) m.frustumCulled = false; return g
}
const GALA = { lancha: 'galaLancha', pesquero: 'galaPesquero' };
const flowered = (g, type, saint) => { g.add(cluster(parts[GALA[type]]())); if (saint) { const v = virgen(); v.position.set(0, .55, 1.7); g.add(v) } };

// The quay: a carpet with a backcloth, bunting over it, tables, and the boats of the procession moored behind.
//   Chano speaks at {x: -148, z: 1178.8, a: Math.PI}, facing the crowd, who stand from z = 1184 on
const PARTY = [-148, 1178];
let quay = null;
function dress() {
  const g = new T.Group(), [X, Z] = PARTY, y = hub.standHeight(X, Z, elevation(X, Z)), L = [];
  // Carpet, backcloth with an anchor, columns of flowers, the stand of the microphone.
  L.push([0, -.02, .2, 7.6, .16, 4.4, 0xa3262c], [0, 1.65, -2.0, 7.2, 2.7, .08, 0x1f4a6b], [0, 3.05, -2.0, 7.5, .14, .16, 0xe0b53a], [0, .3, -1.98, 7.4, .3, .14, 0xf4f1ea]);
  L.push([0, 1.75, -1.93, .12, 1.3, .03, 0xf2e6c0], [0, 2.3, -1.93, .56, .1, .03, 0xf2e6c0], [0, 1.12, -1.93, .9, .12, .03, 0xf2e6c0], [-.44, 1.26, -1.93, .12, .22, .03, 0xf2e6c0], [.44, 1.26, -1.93, .12, .22, .03, 0xf2e6c0], [0, 2.52, -1.93, .26, .24, .03, 0xf2e6c0], [0, 2.52, -1.915, .12, .1, .03, 0x1f4a6b]);
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .32 - .1 * (i / 46); L.push([s * 3.55 + sin(a) * r, .1 + i * .035, -1.6 + cos(a) * r, .16, .14, .16, i % 4 ? PETALS[i % 6] : 0x3f7a45]) }
  L.push([.55, .72, .75, .025, 1.36, .025, 0x1d2226], [.55, .06, .75, .26, .03, .26, 0x1d2226], [.55, 1.43, .7, .05, .06, .11, 0x2b3036]);
  // Poles with strings of flags and bulbs over the crowd.
  const poles = [[-7, -2], [7, -2], [-7, 9], [7, 9], [-7, 20], [7, 20]]; for (const [x, z] of poles) L.push([x, 2.1, z, .09, 4.2, .09, 0xe8e4da], [x, .1, z, .5, .2, .5, 0x7f8a86]);
  const bulbs = [];
  for (const [a, b] of [[0, 1], [2, 3], [4, 5], [0, 3], [2, 5], [0, 2], [2, 4], [1, 3], [3, 5]]) { const [x, z] = poles[a], [u, v] = poles[b], n = Math.round(hypot(u - x, v - z) / .55); for (let i = 1; i < n; i++) { const t = i / n, h = 4.15 - .8 * sin(PI * t); L.push([x + (u - x) * t, h - .1, z + (v - z) * t, .15, .19, .15 * .2, [0xc8402f, 0xf2c23a, 0x2f6fae, 0xf4f1ea, 0x3f8a55][i % 5]]); if (i % 3 === 0) bulbs.push([x + (u - x) * t, h - .02, z + (v - z) * t, .075, .09, .075, 0xffe2a0]) } }
  // Tables with a white cloth, glasses and plates.
  for (const [x, z] of [[-5.6, 5], [5.4, 7.6], [-5.4, 13]]) { L.push([x, .42, z, 1.0, .84, 2.2, 0xf4f1ea], [x, .86, z, 1.1, .03, 2.3, 0xffffff]); for (let i = 0; i < 9; i++) L.push([x - .3 + (i % 3) * .3, .95, z - .8 + i * .2, .05, .13, .05, 0xeadfae]); L.push([x, .92, z + .1, .34, .06, .34, 0xc98a3a]) }
  g.add(cluster(L)); const lit = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffdf9a, fog: false }), bulbs.length); bulbs.forEach(([x, y, z, w, h, d], i) => lit.setMatrixAt(i, M.makeScale(w, h, d).setPosition(x, y, z))); lit.frustumCulled = false; g.add(lit);
  g.position.set(X, y, Z); const boats = [];
  for (const [type, x, z, a, saint] of [['pesquero', -124.8, 1199, 0, true], ['pesquero', -124.8, 1212, 0]]) { const b = craftModel(type, { paint: saint ? 0x2f6fae : 0x3f7a52 }); flowered(b, type, saint); b.position.set(x, 0, z); b.rotation.y = -a; b.userData.at = [x, z]; scene.add(b); boats.push(b) }
  scene.add(g); return { g, boats }
}
const PARTYING = ['saludos', 'busca', 'nerea', 'derribar', 'corre'];
function party(t) {
  const f = hub.cinema?.film, on = f ? !!f.sc.fiesta && f.built && !f.back : hub.story?.mission?.id === 'H18' && PARTYING.includes(hub.story.mission.steps[hub.story.step]?.id);
  if (on) quay ??= dress(); if (!quay) return;
  quay.g.visible = on; for (const b of quay.boats) { b.visible = on; if (on) { const [x, z] = b.userData.at; b.position.y = (hub.tide?.(x, z) || 0) + .05 * sin(t * 1.1 + z); b.rotation.z = .025 * sin(t * .9 + z) } }
  // Only the guests are at the party.
  if (on) for (const n of npcs) if (hypot(n.x - PARTY[0], n.z - PARTY[1] - 10) < 45) n.live = false
}

// ---- in the scenes: the shot into the water, and the fireworks ----
let fired = null; const sparks = [];
// A bang far off, or the echo of one.
const knock = (hz, k) => { const ac = sfxContext(); if (ac) { tone(ac, ac.currentTime, hz, hz * .4, .3, k, 'triangle'); tone(ac, ac.currentTime, hz * 5, hz * 2, .05, k * .3) } };
// Water thrown up at a point of the sea.
let spray = null;
function splash(x, z, k) { spray ??= Array.from({ length: 16 }, () => { const s = glow(); s.material.color.set(0xdfeef0); s.material.blending = T.NormalBlending; s.visible = false; scene.add(s); return s }); spray.x = x; spray.z = z; spray.k = k; spray.t = 0 }
function drops(dt) { if (!spray || spray.t > 1.1) return; spray.t += dt; const t = spray.t, k = spray.k; spray.forEach((s, i) => { const a = i * 2.4, v = .5 + (i % 5) * .3; s.visible = t < 1.1; s.position.set(spray.x + sin(a) * v * t * k, max(0, ((3.2 + (i % 4)) * t - 5 * t * t) * k), spray.z + cos(a) * v * t * k); s.scale.setScalar((.3 + .5 * t) * k); s.material.opacity = .7 * max(0, 1 - t / 1.1) }) }
function rockets(on, f, dt) {
  if (!on) { for (const s of sparks) s.g.visible = false; return }
  const o = f.things.get('fuegos').o; f.next = (f.next ?? .2) - dt;
  if (f.next <= 0) {
    f.next = .5 + random() * .8; let s = sparks.find(s => s.t > 2.6); if (!s && sparks.length < 6) { s = { g: new T.Group(), v: [] }; for (let i = 0; i < 46; i++) s.g.add(glow()); scene.add(s.g); sparks.push(s) }
    if (s) { s.t = 0; s.o = [o.x + (random() - .5) * 130, 78 + random() * 60, o.z + (random() - .5) * 60]; const c = new T.Color([0xffd27a, 0xff6a5a, 0x8fd0ff, 0xa8f0a0, 0xffffff, 0xf09af0][random() * 6 | 0]); s.v = s.g.children.map((q, i) => { q.material.color.copy(c); const a = i * 2.4, y = 1 - 2 * (i + .5) / 46, r = Math.sqrt(1 - y * y), k = 34 + random() * 8; return [cos(a) * r * k, y * k, sin(a) * r * k] }); setTimeout(() => knock(90, .16), 600) }
  }
  for (const s of sparks) { s.t += dt; s.g.visible = s.t < 2.6; const k = 1 - Math.exp(-s.t * 1.6); s.g.children.forEach((q, i) => { const v = s.v[i] || [0, 0, 0]; q.position.set(s.o[0] + v[0] * k * 1.3, s.o[1] + v[1] * k * 1.3 - 2.6 * s.t * s.t, s.o[2] + v[2] * k * 1.3); q.scale.setScalar(7 * max(0, 1 - s.t / 2.6) + 1); q.material.opacity = max(0, 1 - s.t / 2.5) }) }
}
// One the player is still aboard as the mission ends goes when it is left.
const orphans = [];
const sweep = () => { for (let i = orphans.length - 1; i >= 0; i--) if (hub.craft !== orphans[i]) hub.discardCraft(orphans.splice(i, 1)[0]) };
let last = performance.now();
(function look() {
  requestAnimationFrame(look); const now = performance.now(), dt = min(.1, (now - last) / 1000); last = now; party(now / 1000); drops(dt); sweep();
  const f = hub.cinema?.film, up = f?.phase === 'play' ? f : null, e = up?.things.get('eco'), fire = up?.things.get('fuegos');
  rockets(!!fire && !fire.o.hide, up, dt); if (!up) { fired = null; return }
  if (e && !e.o.hide && fired !== up) {
    fired = up; const h = up.cast.get('Saúl').hand(new T.Vector3()), to = { x: h.x + e.o.x, y: 0, z: h.z + e.o.z }, d = hypot(e.o.x, h.y, e.o.z), at = k => ({ x: h.x + e.o.x / d * k, y: h.y - h.y / d * k, z: h.z + e.o.z / d * k });
    hub.shotFx(at(.35), to, 'pistol', 1); splash(to.x, to.z, 1); for (const [ms, k] of [[420, .34], [900, .2], [1500, .1]]) setTimeout(() => knock(150, k), ms)
  }
})();

// ---- afloat ----
const climb = c => hub.takeWheel(hub.craft === c ? { src: 'own', car: hub } : { src: 'craft', car: c });
// A boat of the mission's own at x, z, from one step to another. `gala`: with flowers.
const berth = (name, o) => keep(name, o.from, o.to, () => {
  const c = hub.adoptCraft(o.type || 'lancha', o.x, o.z, o.a), deck = o.gala ? cluster(parts.galaLancha()) : null;
  return { c, deck, off() { deck?.removeFromParent(); if (hub.craft === c) hub.shedCraft(); if (hub.craft === c) orphans.push(c); else hub.discardCraft(c) } }
});
const home = (k, o) => { if (hub.walker && hypot(k.c.x - o.x, k.c.z - o.z) > 30) { if (hub.craft === k.c) hub.shedCraft(); hub.leaveCraft(k.c, { x: o.x, z: o.z, a: o.a }) } };
// {type: 'gala', berth: {x, z, a, from, to, gala}, fleet}: aboard the boat that waits there.
addStep('gala', {
  enter(s, S) { bare(); S.new = true },
  play(s, S, dt, api) {
    const k = berth(s.berth.name || s.id, s.berth); if (S.new) { S.new = false; home(k, s.berth) }
    if (k.deck && !k.deck.parent && k.c.model) k.c.model.add(k.deck); if (s.fleet) fleet(s.fleet, 'flota');
    if (!hub.walker) return hub.craft === k.c ? api.next() : (S.note = hub.craft ? 'Ese no: ' + s.text.charAt(0).toLowerCase() + s.text.slice(1) : s.text);
    if (gap(k.c) < 11) S.prompt = [s.verb || 'Subir a la lancha', () => climb(k.c)]
  },
  aims: s => [{ x: s.berth.x, z: s.berth.z, r: 4, over: 2.6 }]
});
// The boats of the procession: fleet: {from, to, boats: [[type, x, z, a, paint, who, saint], …]}.
const fleet = (o, name) => keep(name, o.from, o.to, () => {
  const list = o.boats.map(([type, x, z, a, paint, who, saint]) => { const n = new Nave(type, { x, z, a, paint }, who); flowered(n.g, type, saint); return n });
  return { list, off() { for (const n of list) n.off() } }
}).list;
// {type: 'procesion', fleet, path, v, join, bell: {x, z, r, verb, say}, throw: {verb, say, x, z, r}, lost}: behind the last of them, neither on top of it nor
// left behind; a blast of the horn on the way, and flowers into the sea at the end.
addStep('procesion', {
  enter(s, S) { bare(); S.go = false },
  play(s, S, dt, api) {
    const boats = fleet(s.fleet, 'flota'), tail = boats.at(-1), mine = berth(s.boat.name, s.boat);
    if (mine.deck && !mine.deck.parent && mine.c.model) mine.c.model.add(mine.deck);
    if (hub.walker) { S.note = 'Vuelve al barco de Chano'; if (gap(mine.c) < 11) S.prompt = ['Subir a la lancha', () => climb(mine.c)]; return }
    // They wait at the mouth of the harbour until everybody is there.
    if (!S.go && gap(tail) > 60) { S.note = s.join; return }
    if (!S.go) { S.go = true; const n = boats.length; boats.forEach((b, i) => { const at = s.path.findIndex(p => p[0] > b.x + 8); const end = s.path.at(-1); b.go([...s.path.slice(max(0, at), -1), [end[0] - i * 34, end[1] + i * 7]], s.v, () => { S.home = (S.home || 0) + 1; if (S.home >= n) S.all = true }) }) }
    const d = gap(tail), close = min(...boats.map(b => gap(b)));
    tail.top = tail.path ? s.v * (d > 70 ? .62 : 1) : tail.top; for (const b of boats) if (b !== tail && b.path) b.top = tail.top;
    if (d > 130) { S.lost = (S.lost || 0) + dt; S.note = 'Te estás quedando atrás: vuelve con los demás'; if (S.lost > 14) return api.fail(s.lost) } else S.lost = 0;
    if (close < 5.6 && abs(hub.speed) > 2) { hub.speed *= .35; if (!(S.bump > S.t)) { S.bump = S.t + 5; thud(); if (!api.talking()) api.say([s.bump[S.bumps = ((S.bumps ?? -1) + 1) % s.bump.length]]) } }
    if (!S.lost) S.note = close < 11 ? 'Demasiado cerca: suelta gas' : d < 60 ? s.text : 'Acércate al último de los barcos';
    const b = s.bell; if (!S.rang && gap(b) < b.r) S.prompt = [b.verb, () => { S.rang = true; horn(); setTimeout(horn, 900); api.say(b.say) }];
    if (S.all) {
      const q = s.throw; S.note = gap(q) > q.r ? 'Ponte junto a los demás' : abs(hub.speed) > 3 ? 'Suelta gas' : 'Echa el ramo al agua';
      if (S.done) { S.note = s.text; if ((S.done -= dt) <= 0 && !api.talking()) api.next(); else if (S.done <= 0) S.done = .01; return }
      if (gap(q) < q.r && abs(hub.speed) <= 3) S.prompt = [q.verb, () => { S.done = 3; const g = object('ramo'); g.visible = true; g.scale.setScalar(2); const x = hub.x + cos(hub.angle) * 2.2, z = hub.z + sin(hub.angle) * 2.2; g.position.set(x, 0, z); g.rotation.set(1.3, random() * 6, 0); lend(S, () => { g.visible = false }); splash(x, z, .5); api.say(q.say) }]
    }
  },
  aims: (s, S) => S.all ? [{ x: s.throw.x, z: s.throw.z, r: 12, y: 0 }] : (t => t ? [{ x: t.x, z: t.z, r: 5, y: 0, over: 6 }] : [])(fleet(s.fleet, 'flota').at(-1))
});

// ---- on the quay ----
// {type: 'saludosMuelle', people: [{who, name, say: [lines]}]}: greet each of them. None of them answers.
addStep('saludosMuelle', {
  enter(s, S) { bare(); S.met = new Set() },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) { S.note = 'Baja y recorre el muelle a pie'; return }
    for (const q of s.people) {
      const n = api.actors.find(n => n.who === q.who); if (!n) continue;
      if (!S.met.has(q)) { if (hypot(n.x - w.x, n.z - w.z) < 2.9 && !api.talking()) S.prompt = ['Saludar a ' + q.name, () => { S.met.add(q); q.away = wrap(atan2(n.x - w.x, n.z - w.z) + (S.met.size % 2 ? .5 : -.6)); api.say(q.say); api.aim() }]; continue }
      // The back turned, and a couple of steps.
      n.trip = { pts: [], t: 1e9, busy: true }; n.turned = (n.turned || 0) + dt; if (n.turned > .7) n.h += clamp(wrap(q.away - n.h), -dt * 2.2, dt * 2.2); n.head[0] = 0; n.gait[1] = 0
    }
    S.note = s.text + ' (' + S.met.size + '/' + s.people.length + ')'; if (S.met.size === s.people.length && !api.talking()) { if ((S.end = (S.end || 0) + dt) > 1.2) api.next() }
  },
  aims: (s, S, api) => s.people.filter(q => !S.met.has(q)).map(q => api.actors.find(n => n.who === q.who)).filter(Boolean).map(n => ({ x: n.x, z: n.z, r: 2, over: 2 })).sort((a, b) => gap(a) - gap(b)).slice(0, 2)
});

// {type: 'derribar', at: [x, z, a], who, gun: {who, as}, seconds, verb, why, say, out: [[x, z], …]}: down with him before the shot.
addStep('derribar', {
  enter(s, S) { bare(); S.left0 = s.seconds; S.set = false },
  play(s, S, dt, api) {
    if (!S.set) { S.set = true; if (!hub.walker) hub.toggleVehicle(); hub.teleport({ x: s.at[0], z: s.at[1] }); const w = hub.walker; if (w) w.yaw = w.heading = s.at[2] }
    const w = hub.walker, find = who => api.actors.find(n => n.who === who), c = find(s.who), g = find(s.gun.who); if (!w || !c || !g) return;
    S.a ??= new Player(s.gun.who, null, s.gun.as); S.b ??= new Player(s.who, null, s.as);
    if (S.a.n !== g) { S.a.n = g; S.a.order({ pose: 'point', eyes: s.who, face: s.who }) } if (S.b.n !== c) { S.b.n = c; S.b.order({ pose: 'hold', eyes: [c.x, 9, c.z + 20, 1] }) }
    const spot = v => typeof v === 'string' ? [c.x, c.y + (S.down ? .5 : 1.35), c.z] : v;
    for (const q of [S.a, S.b]) { if (q === S.a && S.ran) continue; q.n.trip = { pts: [], t: 1e9, busy: true }; q.talk = 0; q.step(dt, spot) }
    const gun = object('pistola'); if (!S.gun) { S.gun = true; gun.visible = true; lend(S, () => { gun.visible = false }) } if (!S.ran) { S.a.hand(gun.position); gun.rotation.set(0, g.h + PI, 0) }
    const shoot = y => { const h = gun.position, dx = c.x - h.x, dz = c.z - h.z, d = hypot(dx, dz); hub.shotFx({ x: h.x + dx / d * .3, y: h.y + .03, z: h.z + dz / d * .3 }, { x: c.x + dx / d * 1.6, y: c.y + y, z: c.z + dz / d * 1.6 }, 'pistol', 1) };
    if (!S.down) {
      S.left0 -= dt; S.note = s.text; if (hypot(w.x - c.x, w.z - c.z) < 2.7) S.prompt = [s.verb, () => { S.down = .001; S.b.order({ pose: 'crouch', eyes: null }); w.crouch = true; thud(); api.say(s.say) }];
      if (S.left0 <= 0) { shoot(2.2); return api.fail(s.why) } return
    }
    S.down += dt; S.note = s.after;
    if (S.down > .35 && !S.shot) { S.shot = true; shoot(1.9); crash(.5); // Everybody runs, away from the stage.
      for (const n of api.actors) if (n !== g && n !== c) { const a = atan2(n.x - c.x, n.z - c.z) + (random() - .5) * .7; n.trip = { pts: [[clamp(n.x + sin(a) * 26, -159, -134), n.z + abs(cos(a)) * 34 + 8]], v: 3.6 + random() * 1.6, i: 0, stop: 1e9, t: random() * .5 } } }
    if (S.down > 1 && !S.ran) { S.ran = true; gun.visible = false; S.a.order({ pose: 'rest' }); g.trip = { pts: s.out, v: 5.4, i: 0, stop: 0, t: 0 } }
    if (S.down > 2.1) api.next()
  },
  aims: s => []
});

// {type: 'corre', who, path: [[x, z], …], boat: {…}, away, lost}: after a man on foot, to the end of the pontoon. He is as fast as he has to be.
const flight = o => keep('huida', o.from, o.to, () => { const b = new Nave('lancha', { x: o.x, z: o.z, a: o.a, paint: 0x3a4148 }, []); return { b, off: () => b.off() } });
addStep('corre', {
  enter(s, S) { bare(); S.i = 0; S.lost = 0 },
  play(s, S, dt, api) {
    const k = flight(s.boat), n = api.actors.find(n => n.who === s.who), d = n ? gap(n) : 0; berth(s.mine.name, s.mine); if (!n) return;
    if (!S.on) { S.on = true; let i = 0, m = 1e9; s.path.forEach((p, j) => { const q = hypot(p[0] - n.x, p[1] - n.z); if (q < m) { m = q; i = j } }); n.trip = { pts: s.path.slice(i), v: 5.4, i: 0, stop: 0, t: 0 } }
    n.trip.v = d < 5 ? 7.6 : d < 11 ? 6.2 : d < 24 ? 5.1 : 3.6;
    if (d > 62) { S.note = 'Se te escapa'; if ((S.lost += dt) > 6) return api.fail(s.gone) } else { S.lost = 0; S.note = s.text }
    if (n.trip.i >= s.path.length || hypot(n.x - s.path.at(-1)[0], n.z - s.path.at(-1)[1]) < .6) api.next()
  },
  aims: (s, S, api) => { const n = api.actors.find(n => n.who === s.who); return n ? [{ x: n.x, z: n.z, r: 2, over: 2.1 }] : [] }
});
// {type: 'caza', boat, as, path, fleet, back, lost, bump, near, stop, verb}: after his boat, among the ones with flowers that come home. When he
// gets to the end of the path his engine gives up; then, alongside.
addStep('caza', {
  enter(s, S) { bare(); S.lost = 0; S.said = 0 },
  play(s, S, dt, api) {
    const k = flight(s.boat), b = k.b, boats = fleet(s.fleet, 'vuelta'), mine = berth(s.mine.name, s.mine).c;
    if (!S.go) { S.go = true; boats.forEach((n, i) => n.go(s.back.slice(max(0, s.back.findIndex(p => p[0] < n.x - 8))), 5.5)); b.x = s.path[0][0]; b.z = s.path[0][1]; b.v = 12; b.crew ??= crewed(b.g, 'lancha', [sitter(s.as, 0)]); b.go(s.path.slice(1), 16, () => { S.stop = true; api.say(s.stop) }) }
    if (hub.walker) { S.note = swims(hub.walker) ? 'Vuelve a la lancha' : 'A la lancha'; if (gap(mine) < 11) S.prompt = ['Subir a la lancha', () => climb(mine)] }
    const d = gap(b); if (b.path) b.top = d < 16 ? 25 : d < 45 ? 21 : d < 110 ? 16.5 : 11;
    for (const n of boats) { const q = gap(n), h = hypot(n.x - b.x, n.z - b.z); if (h < 12 && b.path) { const a = atan2(b.x - n.x, b.z - n.z); b.x += sin(a) * dt * 5; b.z += cos(a) * dt * 5 } if (q < 5.8 && !hub.walker && abs(hub.speed) > 4 && !(S.hit > S.t)) { S.hit = S.t + 2.5; hub.speed *= -.2; crash(.8); if (!api.talking()) api.say([s.bump[S.bumps = ((S.bumps ?? -1) + 1) % s.bump.length]]) } }
    if (d > 210) { S.note = 'Se te escapa'; if ((S.lost += dt) > 8) return api.fail(s.gone); return } S.lost = 0;
    if (d < 26 && b.path && S.said < s.near.length && !api.talking() && !(S.next > S.t)) { S.next = S.t + 13; api.say(s.near[S.said++]) }
    if (!S.stop) { if (!hub.walker) S.note = d < 26 ? 'No te despegues: se queda sin motor' : s.text; return }
    if (!hub.walker) { S.note = d > 13 ? 'Se ha parado: ponte a su lado' : abs(hub.speed) > 3 ? 'Suelta gas' : s.verb; if (d <= 13 && abs(hub.speed) <= 3 && !api.talking()) S.prompt = [s.verb, () => { thud(); api.next() }] }
  },
  aims: (s, S) => { const b = flight(s.boat).b; return [{ x: b.x, z: b.z, r: 4, y: 0, over: 3.4 }] }
});
export { berth, climb, cluster, splash };
