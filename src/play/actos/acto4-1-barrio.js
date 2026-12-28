import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { buildings } from '../../core/network.js';
import { T, scene } from '../../scene/world.js';
import { clink, thud, tone } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { painted } from '../staging.js';
import { addStep } from '../pasos.js';
import { bare, copy, gap, lend } from './acto1-pasos.js';

// H20: a drum carried through a neighbourhood that closes its shutters, and the
// van that waits at the door. Nothing here can be failed and nobody is in a hurry.
const { hypot, sin, cos, PI, min, max, atan2 } = Math;

// ---- shutters ----
// A window with its box and its slats on every front that gives on to the way,
// each with how far along the way it is passed.
const wood = [0x6f7f6a, 0x8a6a4a, 0xb8b2a4, 0x55707a, 0x9a9488];
function fronts(path, reach, leave) {
  const out = [], len = path.map((p, i) => i ? hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0);
  const xs = path.map(p => p[0]), zs = path.map(p => p[1]), box = [min(...xs) - 25, max(...xs) + 25, min(...zs) - 25, max(...zs) + 25];
  for (const [h, p] of buildings) {
    if (p[0] < box[0] || p[0] > box[1] || p[1] < box[2] || p[1] > box[3]) continue;
    let area = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; area += p[i] * p[j + 1] - p[j] * p[i + 1] }
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, u = p[j] - p[i], v = p[j + 1] - p[i + 1], L = hypot(u, v); if (L < 2.1) continue;
      const s = Math.sign(area), nx = v / L * s, nz = -u / L * s, x = (p[i] + p[j]) / 2, z = (p[i + 1] + p[j + 1]) / 2;
      let best = null, gone = 0;
      for (let k = 1; k < path.length; k++) {
        const [a, b] = path[k - 1], dx = path[k][0] - a, dz = path[k][1] - b, t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / len[k] ** 2)), d = hypot(a + dx * t - x, b + dz * t - z);
        if (!best || d < best.d) best = { d, at: gone + t * len[k], fx: (a + dx * t - x) / d, fz: (b + dz * t - z) / d }; gone += len[k]
      }
      if (best.d < reach && !(leave && hypot(x - leave[0], z - leave[1]) < leave[2]) && best.fx * nx + best.fz * nz > .6) out.push({ x, z, nx, nz, L, h, u: u / L, v: v / L, at: best.at })
    }
  }
  return out.sort((a, b) => a.at - b.at)
}
const boxOf = (g, w, h, d, k, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), painted(k)); m.position.set(x, y, z); g.add(m); return m };
function shutter(f, i, high) {
  const g = new T.Group(), w = min(1.25, f.L - .8), h = high ? 1.35 : 1.45, k = wood[(i * 3 + high) % wood.length], y = high ? 3.75 : .95;
  boxOf(g, w + .14, h + .12, .04, 0xe4dfd2, 0, h / 2, .01); boxOf(g, w, h, .03, high ? 0x2b343a : 0x3a3528, 0, h / 2, .025);
  boxOf(g, .05, h, .03, 0xe4dfd2, 0, h / 2, .035); boxOf(g, w + .1, .2, .12, 0xd8d2c4, 0, h + .1, .07);
  boxOf(g, w + .2, .06, .16, 0xcfc8b8, 0, -.03, .07);
  // The slats hang from the top and grow as they come down.
  const slats = new T.Group(); slats.position.set(0, h, .055); g.add(slats);
  const n = 14; for (let j = 0; j < n; j++) boxOf(slats, w - .02, h / n * .88, .025, k, 0, -(j + .5) * h / n, 0);
  slats.scale.y = .1 + .12 * ((i * 7) % 3) / 2;
  const ground = elevation(f.x + f.nx, f.z + f.nz);
  g.position.set(f.x + f.nx * .06, ground + y, f.z + f.nz * .06); g.rotation.y = atan2(f.nx, f.nz); scene.add(g);
  return { ...f, g, slats, k: slats.scale.y, from: slats.scale.y, shut: false, high }
}
// Dry wood running down its guides, and the knock at the end.
function rattle(near) {
  const ac = sfxContext(); if (!ac) return; const t = ac.currentTime, v = .1 * near;
  for (let i = 0; i < 15; i++) tone(ac, t + i * .062 + .01 * (i % 3), 300 + 60 * (i % 4), 150, .035, v * (.5 + .05 * i), 'square');
  tone(ac, t + 1, 120, 60, .14, v * 2.4, 'triangle')
}
const boom = k => { const ac = sfxContext(); if (ac) { tone(ac, ac.currentTime, 98, 42, .5, .42 * k, 'triangle'); tone(ac, ac.currentTime, 190, 110, .06, .09 * k) } };

// ---- the drum ----
// {type: 'cogerBombo', x, z, y, verb}: it waits there, until it is picked up.
addStep('cogerBombo', {
  enter(s, S) { bare(); const g = S.g = copy('bomboSuelo'); g.position.set(s.x, hub.standHeight(s.x, s.z, elevation(s.x, s.z)), s.z); g.rotation.y = s.a || 0; lend(S, () => g.removeFromParent()) },
  play(s, S, dt, api) { S.g.visible = !hub.cinema?.on; if (hub.walker && gap(s) < 2.6 && !api.talking()) S.prompt = [s.verb, () => { boom(.25); api.next() }] },
  aims: s => [{ x: s.x, z: s.z, r: 2, over: 1.6 }]
});
// {type: 'persianas', path, reach, x, z, r, first, half, last, hit}: on foot along `path` with the drum in one's
// arms. Every shutter comes down as one goes by, one behind the other. There is no way to do it badly.
addStep('persianas', {
  enter(s, S) {
    bare(); const g = S.g = copy('bombo'), all = fronts(s.path, s.reach || 13, s.leave); let i = 0;
    S.list = all.flatMap(f => f.h > 5 && i % 3 !== 2 ? [shutter(f, i++, 0), shutter(f, i++, 1)] : [shutter(f, i++, 0)]);
    S.next = 0; S.n = 0; S.calm = 0; S.hits = 0;
    lend(S, () => { g.removeFromParent(); hub.toting = false; for (const q of S.list) q.g.removeFromParent() })
  },
  play(s, S, dt, api) {
    const w = hub.walker, g = S.g; g.visible = hub.toting = !!w && !hub.cinema?.on;
    if (!w) { S.note = 'El bombo va a pie'; return }
    // Nobody runs with it.
    hub.keys.shift = false; w.crouch = false;
    const a = w.heading ?? w.yaw, v = w.speed || 0; g.position.set(w.x + sin(a) * .46, (w.drawY ?? w.y) + 1.06 + .012 * sin(S.t * 6) * min(1, v), w.z - cos(a) * .46); g.rotation.y = -a;
    S.calm -= dt;
    for (const q of S.list) {
      if (!q.shut && S.calm <= 0 && hypot(q.x - w.x, q.z - w.z) < 12.5) {
        q.shut = true; S.calm = .75; S.n++; rattle(max(.25, 1 - hypot(q.x - w.x, q.z - w.z) / 16));
        if (S.n === 1) api.say(s.first); if (S.n === Math.ceil(S.list.length * .5)) api.say(s.half)
      }
      if (q.shut && q.k < 1) { q.k = min(1, q.k + dt * .95); q.slats.scale.y = q.k }
    }
    if ((S.rest = (S.rest || 0) - dt) <= 0 && S.hits < 3) S.prompt = ['Dar un golpe al bombo', () => { boom(1); S.rest = 5; api.say(s.hit?.[S.hits++]) }];
    if (api.there({ on: 'foot', x: s.x, z: s.z, r: s.r })) api.next()
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});
// {type: 'posarBombo', x, z, a, verb, done}: put down at the door, and left there.
addStep('posarBombo', {
  enter(s, S) { bare(); S.g = copy('bombo'); S.floor = copy('bomboSuelo'); S.floor.visible = false; S.floor.position.set(s.x, hub.standHeight(s.x, s.z, elevation(s.x, s.z)), s.z); S.floor.rotation.y = s.a || 0; lend(S, () => { S.g.removeFromParent(); hub.toting = false; const f = S.floor; keepDrum(f) }) },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) return;
    if (S.put === undefined) {
      hub.toting = true; const a = w.heading ?? w.yaw; S.g.visible = !hub.cinema?.on; S.g.position.set(w.x + sin(a) * .46, (w.drawY ?? w.y) + 1.06, w.z - cos(a) * .46); S.g.rotation.y = -a;
      if (gap(s) < 2.8) S.prompt = [s.verb, () => { S.put = 0; hub.toting = false; S.g.visible = false; S.floor.visible = true; thud(); boom(.3) }]; return
    }
    S.put += dt; if (S.put > 1.2 && !S.said) { S.said = true; api.say(s.done) } if (S.put > 2.4 && !api.talking()) api.next()
  },
  aims: s => [{ x: s.x, z: s.z, r: 1.6 }]
});
// It stays at the door until the player is far from there.
function keepDrum(f) { const t = setInterval(() => { if (gap({ x: f.position.x, z: f.position.z }) > 130 || hub.story.mission?.id !== 'H20') { clearInterval(t); f.removeFromParent() } }, 700) }

// ---- the van of Grillo ----
// `rotulo: {x, z, a, from, to}` in a mission: the painted sign on the side of a parked van, seen from the street.
let van = null;
function paint(g, w, h) {
  g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c8402f'; g.fillRect(0, h * .84, w, h * .06); g.fillStyle = '#e9b23a'; g.fillRect(0, h * .92, w, h * .03);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#23262d'; g.font = `900 ${h * .33}px Verdana`; g.fillText('EL GRILLO', w * .66, h * .34, w * .6);
  g.fillStyle = '#c8402f'; g.font = `700 ${h * .15}px Verdana`; g.fillText('Hamburguesas', w * .66, h * .64, w * .52);
  // The cricket in a hat, and the drum it was to have.
  const x = w * .17, y = h * .44, r = h * .17; g.fillStyle = '#6f9a3a'; g.strokeStyle = '#3f5f22'; g.lineWidth = h * .02;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * .4, y - r * 1.5); g.quadraticCurveTo(x + s * r * 1.4, y - r * 2.6, x + s * r * 2, y - r * 1.8); g.stroke(); g.beginPath(); g.moveTo(x + s * r * .7, y + r * 1.4); g.lineTo(x + s * r * 1.7, y + r * .7); g.lineTo(x + s * r * 1.4, y + r * 2.1); g.stroke() }
  g.beginPath(); g.ellipse(x, y - r * .7, r * .95, r * .9, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x, y + r, r * .8, r * 1.1, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .38, y - r * .8, r * .27, 0, 7); g.fill() } g.fillStyle = '#15110f'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .34, y - r * .76, r * .12, 0, 7); g.fill() }
  g.lineWidth = h * .015; g.strokeStyle = '#23262d'; g.beginPath(); g.arc(x, y - r * .5, r * .42, .25, PI - .25); g.stroke();
  g.fillStyle = '#f6f4ee'; g.strokeStyle = '#8d8a82'; g.beginPath(); g.ellipse(x, y - r * 1.75, r * .8, r * .42, 0, 0, 7); g.fill(); g.stroke(); g.fillRect(x - r * .55, y - r * 1.7, r * 1.1, r * .42);
  g.fillStyle = '#b23a2c'; g.beginPath(); g.arc(x, y + r * 1.15, r * .82, 0, 7); g.fill(); g.fillStyle = '#efe8d4'; g.beginPath(); g.arc(x, y + r * 1.15, r * .64, 0, 7); g.fill()
}
function sign() {
  const m = hub.story.mission, film = hub.cinema?.film, o = m?.rotulo;
  const on = o && hub.story.step >= m.steps.findIndex(s => s.id === o.from) && hub.story.step <= m.steps.findIndex(s => s.id === o.to) && hypot((hub.walker || hub).x - o.x, (hub.walker || hub).z - o.z) < 240;
  if (!on || film) { if (van) van.visible = false; return }
  if (!van) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 230; paint(c.getContext('2d'), 512, 230); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    van = new T.Group(); for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(o.w || 2.5, (o.w || 2.5) * .45), new T.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .42 })); p.rotation.y = s * PI / 2; p.position.set(s * o.out, o.y, o.back || 0); van.add(p) } scene.add(van)
  }
  van.visible = true; van.position.set(o.x, elevation(o.x, o.z), o.z); van.rotation.y = -o.a
}
{
  const was = scene.onBeforeRender; let t = 0;
  scene.onBeforeRender = function (...a) { was?.apply(this, a); const now = performance.now(); if (now - t > 120) { t = now; sign() } }
}
export { boom };
