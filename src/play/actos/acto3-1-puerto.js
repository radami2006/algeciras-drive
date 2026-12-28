import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { beep, clink, horn, thud, whoosh } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { addLooks } from '../staging.js';
import { addThings, boxes } from '../platos/util.js';
import { addStep } from '../pasos.js';
import { bare, copy, lend } from './acto1-pasos.js';
import { Extra, dots } from './acto3-1-penon.js';

// H16: the terminal at night. Machines that do not look where they go, a number to be read
// from the top of the stacks, and two men who talk under a gangway.
const { hypot, sin, cos, PI, min, max, abs } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

addLooks({
  Baena: {colour: '#c9a58a', kind: 'jacket', skin: 0xb97f58, top: 0x23262d, bottom: 0x2b3036, hair: 0x15100d, face: 6, tall: 1.05, wide: 1.12, idle: true},
  Lucho: {colour: '#b0b89a', kind: 'jacket', skin: 0xd8a680, top: 0x5a4632, bottom: 0x23262d, hair: 0x5b3522, face: 5, tall: .98, wide: .95, idle: true},
  Guarda1: {kind: 'jacket', skin: 0xc88d68, top: 0xd8b23a, bottom: 0x23304a, hair: 0x241813, face: 6, tall: 1.01, wide: 1.08, idle: true},
  Guarda2: {kind: 'jacket', skin: 0xb97f58, top: 0xd8b23a, bottom: 0x23304a, hair: 0x3a2a1e, face: 5, tall: .98, wide: 1.02, idle: true},
  Guarda3: {kind: 'jacket', skin: 0xd8a680, top: 0xd8b23a, bottom: 0x23304a, hair: 0x15100d, face: 3, tall: 1.03, wide: 1, idle: true},
  ToñiCalle: {kind: 'office', skin: 0xc88d68, top: 0x7d3f4a, bottom: 0x2b3a52, hair: 0x6a4630, face: 4, tall: .98, wide: 1, idle: true},
  Camarero16: {kind: 'jacket', skin: 0xcb9068, top: 0xf0ede4, bottom: 0x23262d, hair: 0x15100d, face: 3, tall: 1, wide: .98, idle: true}
});
const orange = 0xb8562f, tyre = 0x1b1d1f;
addThings({
  // A table of the beach bar with its two chairs, one at each side along z.
  mesaBar: () => [[0, .7, 0, .8, .04, .8, 0xe8e2d2], [0, .35, 0, .07, .7, .07, 0x8d949a], [0, .02, 0, .5, .03, .5, 0x8d949a],
    ...[-1, 1].flatMap(s => [[0, .43, s * .86, .44, .04, .42, 0x2f6f8f], [0, .74, s * 1.06, .44, .32, .04, 0x2f6f8f], ...[-.19, .19].flatMap(x => [.68, 1.05].map(z => [x, .21, s * z, .04, .43, .04, 0x8d949a]))])],
  cana: () => [[0, .055, 0, .062, .11, .062, 0xd9a83a], [0, .118, 0, .064, .02, .064, 0xf6f2e4]],
  canaVacia: () => [[0, .012, 0, .06, .024, .06, 0xd9a83a], [0, .07, 0, .062, .1, .062, 0xcfdadb]],
  gafasVer: () => [[0, .02, 0, .13, .008, .012, 0x2b2226], [-.036, .012, 0, .05, .032, .008, 0x9fb8c0], [.036, .012, 0, .05, .032, .008, 0x9fb8c0], [-.066, .018, .05, .006, .008, .1, 0x2b2226], [.066, .018, .05, .006, .008, .1, 0x2b2226]],
  dineroMesa: () => [[0, .004, 0, .13, .006, .066, 0x7fa3b8], [.03, .012, .012, .024, .006, .024, 0xc9a24a], [.055, .012, -.012, .022, .006, .022, 0xc9a24a]],
  // The plate with the number of a container, and its red seal.
  chapa: () => [[0, .5, 0, .62, .34, .05, 0xf2efe2], [0, .5, .03, .5, .07, .01, 0x23262d], [0, .39, .03, .36, .05, .01, 0x23262d], [0, .5, -.03, .5, .07, .01, 0x23262d], [0, .39, -.03, .36, .05, .01, 0x23262d], [0, .2, 0, .06, .4, .06, 0x6d777a], [.36, .52, .02, .08, .1, .08, 0xd23a2e]],
  // A straddle carrier: four legs on wheels, a cab up there, and a container hanging between them.
  grua: () => [...[-2.1, 2.1].flatMap(s => [[s, 1, 0, .8, 1, 9.6, orange], [s, 9, 0, .7, .8, 9.4, orange], ...[-3.6, -1.2, 1.2, 3.6].map(z => [s, .55, z, .5, 1.1, 1.1, tyre]), ...[-3.8, 3.8].map(z => [s, 5.1, z, .5, 7.3, .6, orange])]),
    ...[-3.8, 0, 3.8].map(z => [0, 9.1, z, 4.6, .6, .7, orange]), [1.5, 7.6, -4.9, 1.7, 2, 1.6, 0xe4dfcd], [1.5, 7.8, -4.95, 1.76, 1, 1.66, 0x203842], [0, 3.1, 0, 2.44, 2.59, 12.19, 0x2f7f74], [0, 4.6, 0, 2.3, .35, 11.8, 0xd9a427]]
});

// ---- the machines ----
// {type: 'maquinas', lanes: [{x, z0, z1, v, k}], x, z, r, near: [lines], stop: [lines]}: straddle carriers go up and down their
// lanes along z. The first one that has to brake for him gives the alarm; the second one ends it.
const HALF = 3.3, LONG = 6.8;
addStep('maquinas', {
  enter(s, S) {
    bare(); S.brake = 0;
    S.m = s.lanes.map((l, i) => {
      const g = new T.Group(), body = copy('grua'), glow = boxes(scene, [[-1.6, 1.5, -4.95, .35, .25, .1, 0xfff0c8], [1.6, 1.5, -4.95, .35, .25, .1, 0xfff0c8], [-1.8, 9.7, 3.6, .3, .3, .3, 0xffa030]], { glow: true });
      const beam = new T.Mesh(new T.CircleGeometry(17, 14, PI / 2 - .3, .6).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, fog: false }));
      beam.position.set(0, .3, -4.8); g.add(body, glow, beam); scene.add(g); return { g, lamp: glow, l, z: l.z0 + (l.z1 - l.z0) * l.k, d: i % 2 ? 1 : -1, v: l.v, wait: 0, t: i * 1.7 }
    });
    lend(S, () => { for (const m of S.m) m.g.removeFromParent() })
  },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) { S.note = 'A pie'; return }
    let close = false;
    for (const m of S.m) {
      const l = m.l, dx = abs(w.x - l.x), ahead = (w.z - m.z) * m.d, inWay = dx < HALF && ahead > -LONG && ahead < LONG + 1.4;
      if (inWay && !m.held) {
        m.held = 3.4; horn(); thud(); S.brake++;
        if (S.brake > 1) return api.fail('Una máquina ha tenido que frenar otra vez y el maquinista ha dado la voz'); api.say(s.stop)
      }
      if (m.held) { m.v = 0; if ((m.held -= dt) <= 0 && !inWay) m.held = 0; else m.held = max(.05, m.held) }
      else if (m.wait > 0) { m.wait -= dt; m.v = 0; if (m.wait <= 0) { m.d = -m.d; beep() } }
      else { const end = m.d > 0 ? l.z1 : l.z0, left = (end - m.z) * m.d; m.v += clamp(min(l.v, left * .8 + .4) - m.v, -dt * 7, dt * 3); if (left < .3) m.wait = 1.6 }
      m.z += m.d * m.v * dt; m.g.position.set(l.x, elevation(l.x, m.z), m.z); m.g.rotation.y = m.d > 0 ? PI : 0; m.g.children[1].material.color.setScalar(1);
      if (dx < 12 && abs(w.z - m.z) < 26) close = true; if (dx < HALF + 2.5 && ahead > 0 && ahead < 20 && m.v > 2 && !S.warned && !api.talking()) { S.warned = true; whoosh(); api.say(s.near) }
    }
    const lane = S.m.find(m => abs(w.x - m.l.x) < HALF);
    S.note = lane ? 'Estás en su calle: sal de ella' : close ? 'Deja que pase y cruza detrás' : s.text;
    if (api.there({ ...s, on: 'foot' })) api.next()
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});

// ---- the number ----
// {type: 'precinto', want: 'LNVU 240 117', plates: [{x, z, y, id, say, no}], right: [lines]}: every plate can be read from near;
// only one is the one of the paper. Cutting the wrong seal makes noise, and the second time somebody hears it.
addStep('precinto', {
  enter(s, S) {
    bare(); S.bad = 0; S.seen = new Set();
    S.g = s.plates.map(p => { const g = copy('chapa'); g.position.set(p.x, p.y, p.z); g.rotation.y = p.a || 0; return g });
    lend(S, () => { for (const g of S.g) g.removeFromParent() })
  },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) return; if (S.done) { if (!api.talking()) api.next(); return }
    const i = s.plates.findIndex(p => !p.off && hypot(p.x - w.x, p.z - w.z) < 2 && abs((w.y ?? 0) - p.y) < 1.4), p = s.plates[i];
    S.note = 'Busca el ' + s.want + (S.bad ? ' · un precinto equivocado' : '');
    if (!p || S.cut?.has(i)) return;
    S.note = 'En la chapa pone ' + p.id + ' · buscas el ' + s.want; if (!S.seen.has(i)) { S.seen.add(i); clink(.2); if (p.say) api.say(p.say) }
    S.prompt = ['Cortar el precinto de ' + p.id, () => {
      clink(.5); thud(); if (p.id === s.want) { S.done = true; return api.say(s.right) }
      (S.cut ??= new Set()).add(i); if (++S.bad > 1) return api.fail('Has cortado dos precintos que no eran y han oído el ruido'); api.say(s.wrong)
    }]
  },
  aims: (s, S) => S.done ? [] : s.plates.filter((p, i) => !S.seen?.has(i) || p.id === s.want && S.seen.size === s.plates.length).slice(0, 1).map(p => ({ x: p.x, z: p.z, r: 1.4 }))
});

// ---- two men who talk ----
// {type: 'debajo', who: [a, b], path: [[x, z], ...], v, car: {kind, paint, x, z, a}, road: [[x, z], ...], lines: [[k, lines], ...], reach}: they walk to and fro
// under him. What they say is only heard from near, above and without being seen.
addStep('debajo', {
  enter(s, S, api) {
    bare(); S.heard = 0; S.risk = 0; S.i = 1; S.told = 0;
    S.f = s.who.map((q, i) => new Extra(q, s.path[0][0] + i * 1.1, s.path[0][1] + i * .8, 0)); S.car = hub.trafficCars.find(c => c.loose && hypot(c.x - s.car.x, c.z - s.car.z) < 3) || api.prop(s.car.kind, s.car.x, s.car.z, s.car.a, s.car.paint)
  },
  play(s, S, dt, api) {
    const w = hub.walker, [a, b] = S.f; a.step(dt, api); b.step(dt, api); if (!w) return;
    if (S.gone) {
      S.gone += dt; S.note = 'Se van. No pueden llegar a esa casa'; const at = [S.car.x, S.car.z];
      if (!S.off && hypot(a.x - at[0], a.z - at[1]) < 4 || S.gone > 16 && !S.off) { S.off = true; thud(); for (const f of S.f) f.order({ hide: true }); api.sendOff(S.car, s.road.map(([x, z]) => ({ x, z })), 13) }
      if (S.off && !api.talking() && S.gone > 7) api.next(); return
    }
    if (!a.p.walk && !(S.stop > 0)) {
      if (S.halt) { S.halt = false; S.i = (S.i + 1) % s.path.length } else { S.halt = true; S.stop = 5; a.order({ face: s.who[1], eyes: s.who[1] }); b.order({ face: s.who[0], eyes: s.who[0] }) }
      if (!S.halt) { const p = s.path[S.i]; a.order({ face: null, eyes: null, walk: [p], v: s.v }); b.order({ face: null, eyes: null, walk: [[p[0] + 1.1, p[1] + .8]], v: s.v * .97 }) }
    }
    if (S.stop > 0) S.stop -= dt;
    const d = hypot(a.x - w.x, a.z - w.z), up = (w.y ?? 0) - a.n.y, high = up > 6, near = high && d < s.reach && up < 20, loud = !w.crouch && (w.speed || 0) > 2.4;
    const bad = high ? d < 16 && up < 20 && loud ? .55 : 0 : d < (w.crouch ? 9 : 20) ? .8 : 0;
    S.risk = max(0, S.risk + (bad || -.12) * dt); if (S.risk >= 1) return api.fail(high ? 'Han oído pasos encima de ellos' : 'Te han visto abajo');
    if (near && !loud) S.heard = min(1, S.heard + dt / s.seconds);
    const q = s.lines[S.told]; if (q && S.heard >= q[0] && !api.talking()) { S.told++; api.say(q[1]) }
    S.note = !high ? 'Se oye desde arriba: súbete a la pasarela' : up >= 20 ? 'Desde aquí no se oye: baja a la plataforma o a la pasarela' : d >= s.reach ? 'Hablan bajo: ponte encima de ellos' : loud ? 'Más despacio, que te oyen' : 'Escucha · ' + dots(S.heard);
    if (S.risk > .1) S.note += ' · ' + (bad ? 'te oyen' : '') + dots(S.risk);
    if (S.told >= s.lines.length && !api.talking()) { S.gone = .01; api.say(s.leave); a.order({ face: null, eyes: null, walk: s.back, v: 3 }); b.order({ face: null, eyes: null, walk: s.back.map(([x, z]) => [x + 1, z + .8]), v: 2.9 }); api.aim() }
  },
  aims: (s, S) => S.gone || !S.f ? [] : [{ x: S.f[0].x, z: S.f[0].z, r: 1.2, over: 2.4 }]
});
