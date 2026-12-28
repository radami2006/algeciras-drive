import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { beep, clink, thud, whoosh } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { addLooks } from '../staging.js';
import { addThings } from '../platos/util.js';
import { addStep } from '../pasos.js';
import { bare, copy, gap, lend } from './acto1-pasos.js';
import { Nave } from './acto1-mar.js';
import { Extra, dots } from './acto3-1-penon.js';

// H15: a night directed over a map. Three boats, three beaches and forty minutes without wind.
// Everything that happens in it is kept in one object, `N`, which goes from step to step (and to
// the retries) as text in the tags of the mission: `noche`.
const { hypot, sin, cos, PI, min, max, abs, round } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

addLooks({
  Chispa: {colour: '#f2a65a', kind: 'student', skin: 0xcb9068, top: 0xe0b030, bottom: 0x23262d, hair: 0x5b3522, face: 6, tall: .99, wide: .94, idle: true},
  Rita: {colour: '#d9a0c8', kind: 'student', skin: 0xb97f58, top: 0x3f7a68, bottom: 0x2b3a4a, hair: 0x15100d, face: 4, tall: .98, wide: .97, idle: true},
  Marinero1: {kind: 'jacket', skin: 0xb97f58, top: 0x2b3a4a, bottom: 0x23262d, hair: 0x15100d, face: 6, tall: 1.02, wide: 1.05, idle: true},
  Marinero2: {kind: 'jacket', skin: 0xcb9068, top: 0x4a4038, bottom: 0x2b3036, hair: 0x3a2a1e, face: 5, tall: .99, wide: 1.02, idle: true}
});
addThings({
  // The bay on paper, held down by four stones.
  // In strips, because the bonnet under it goes up towards the windscreen (its +x).
  mapaBahia: () => {
    const up = x => .12 * (x + .5), o = []; for (let i = 0; i < 12; i++) { const x = -.4675 + i * .085; o.push([x, up(x), 0, .086, .012, .74, 0xe9e2cc]); if (i > 2 && i < 10) o.push([x, up(x) + .009, -.04 + .01 * (i % 3), .086, .014, .34 + .05 * (i % 4), 0x9cc4cf]) }
    for (const [x, z, w, d, c] of [[-.4, -.2, .05, .05, 0xc0392b], [-.24, -.29, .05, .05, 0xc0392b], [.1, -.31, .05, .05, 0xc0392b], [.36, .02, .05, .18, 0xb9b0a0]]) o.push([x, up(x) + .014, z, w, .012, d, c]);
    for (const [x, z, w, h, d, c] of [[-.44, -.3, .12, .07, .1, 0x8d8a80], [.43, -.29, .13, .08, .11, 0x7c786e], [-.43, .3, .11, .07, .12, 0x9a968a], [.43, .29, .12, .06, .1, 0x85827a]]) o.push([x, up(x) + .035, z, w, h, d, c]); return o
  },
  bulto: () => [[0, .2, 0, .62, .4, .42, 0x6b5a3e], [0, .2, 0, .64, .05, .44, 0x3f3626], [0, .2, 0, .06, .42, .44, 0x3f3626]]
});

// ---- the plan ----
// shuts: minute at which the sea closes on that beach; cap: what waits there; way: minutes to reach it.
const PLAYAS = {
  rinconcillo: { name: 'El Rinconcillo', short: 'Rinconcillo', x: -60, z: -3480, shuts: 28, cap: 14, way: 4 },
  palmones: { name: 'Palmones', short: 'Palmones', x: 420, z: -4900, shuts: 34, cap: 12, way: 4 },
  mayorga: { name: 'Puente Mayorga', short: 'P. Mayorga', x: 4724, z: -5560, shuts: 40, cap: 10, way: 3 }
};
// rate: what they load a minute; out: minutes from «fuera» until they are safe; home: a beach they know by heart.
const EQUIPOS = {
  Patrón: { rate: .55, out: 1.2, col: '#7fb7d6' }, Chispa: { rate: .95, out: 2.5, col: '#f2a65a' }, Rita: { rate: .7, out: 2, home: 'palmones', col: '#d9a0c8' }
};
const K = 4 / 60;                       // minutes of that night in a second
const TODOS = Object.keys(EQUIPOS), GAP = 3;
let N = null;
const fresh = plan => ({ t: 0, plan, said: {}, teams: plan.map(([who, at], i) => ({ who, at, go: i * GAP, load: 0, phase: 'espera', out: 0, stop: 0, slow: 0, k: 1 })), lost: 0 });
const keepIt = api => { api.deed.tags.noche = JSON.stringify(N) };
const load = api => { N = api.deed.tags.noche ? JSON.parse(api.deed.tags.noche) : fresh([['Chispa', 'rinconcillo'], ['Rita', 'palmones'], ['Patrón', 'mayorga']]) };
const team = at => N.teams.find(q => q.at === at), out = q => q.phase === 'sale' || q.phase === 'fuera';
const SAY = {
  Patrón: { aqui: 'Estamos en el sitio. Agua como un plato. No me lo creo.', llena: 'Llenos. Dime algo, chico.', mar: 'Se está moviendo el agua. Tú dirás.', ya: 'Esto se cierra. ¿Fuera o no?', fuera: 'Fuera. Vámonos.', salvo: 'Estamos dentro. Los cuatro.' },
  Chispa: { aqui: '¡En el sitio! ¡Esto es una piscina!', llena: '¡No cabe ni un bocadillo! ¡Llenos!', mar: 'Oye, que me ha mojado una ola. ¿Eso es normal?', ya: '¡Saúl, que esto se pone feo! ¡Dilo ya!', fuera: '¡Fuera, fuera, fuera!', salvo: '¡Dentro! ¡Todos! ¡Qué barbaridad!' },
  Rita: { aqui: 'Aquí Rita. Estamos y cargando.', llena: 'Llenos y tapados. Esperamos tu palabra.', mar: 'Ha cambiado el aire. Me ha dado en la otra mejilla.', ya: 'Saúl, la barra ya rompe. Necesito que lo digas.', fuera: 'Oído. Fuera.', salvo: 'Dentro y amarrando. Estamos todos.' }
};
function call(q, api) {
  if (out(q) || q.phase === 'atascada') return;
  q.phase = 'sale'; q.out = EQUIPOS[q.who].out; beep();
  api.say([['Saúl', q.load < PLAYAS[q.at].cap - .5 ? 'Fuera, ' + q.who + '. Con lo que llevéis.' : 'Fuera, ' + q.who + '.'], [q.who, SAY[q.who].fuera]])
}
// One moment of the night: true if it has ended badly.
function tick(dt, api) {
  const was = N.t; N.t += dt * K;
  for (const q of N.teams) {
    const p = PLAYAS[q.at], e = EQUIPOS[q.who], left = p.shuts - N.t, tell = (id, line) => { const k = id + q.who; if (!N.said[k] && !api.talking()) { N.said[k] = 1; api.say([[q.who, line]]) } };
    if (q.phase === 'espera' && N.t > q.go) q.phase = 'va';
    else if (q.phase === 'va' && N.t > q.go + p.way) { q.phase = 'carga'; tell('aqui', SAY[q.who].aqui) }
    else if (q.phase === 'carga') {
      if (q.stop > 0) q.stop -= dt * K; else { if (q.slow > 0) q.slow -= dt * K; q.load = min(p.cap, q.load + dt * K * e.rate * (e.home === q.at ? 1.35 : 1) * (q.slow > 0 ? .5 : 1) * q.k) }
      if (q.load >= p.cap) q.phase = 'llena'
    } else if (q.phase === 'llena') tell('llena', SAY[q.who].llena);
    else if (q.phase === 'sale') { if ((q.out -= dt * K) <= 0) { q.phase = 'fuera'; clink(.4); q.told = 0 } }
    else if (q.phase === 'fuera') tell('salvo', SAY[q.who].salvo);
    if (!out(q) && q.phase !== 'atascada') { if (left < 5.5) tell('mar', SAY[q.who].mar); if (left < 3.4) tell('ya', SAY[q.who].ya) }
    if (q.phase !== 'fuera' && left <= 0 && was < p.shuts) { api.fail('El mar se ha cerrado en ' + p.name + ' con ' + q.who + ' dentro'); return true }
  }
  // The clock of the forty minutes, and the board.
  hub.story.state.clock = max(0, 2400 - N.t * 60); paint(); return false
}
// Who has to be told first, for the action key.
const next = () => N.teams.filter(q => !out(q) && q.phase !== 'atascada' && q.phase !== 'espera' && q.stop < 50).sort((a, b) => (PLAYAS[a.at].shuts - (a.phase === 'llena' ? 6 : 0)) - (PLAYAS[b.at].shuts - (b.phase === 'llena' ? 6 : 0)))[0];
const order = (S, api) => { const q = next(); if (q && N.t > 9) S.prompt = ['Decir «fuera» a ' + q.who + ' (' + PLAYAS[q.at].short + ')', () => call(q, api)] };

// ---- the board: who, where, how much, and how long that sea has left ----
const css = document.createElement('style');
css.textContent = '#tablero{position:absolute;left:24px;top:168px;width:292px;font:600 14px Texto;color:#eef3ee;opacity:0;transition:opacity .3s;pointer-events:none}#tablero.on{opacity:1}#tablero div{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:7px 10px;margin-bottom:4px;background:#10222ac8;border-left:3px solid var(--c)}#tablero b{font-weight:700}#tablero i{font-style:normal;opacity:.85}#tablero u{grid-column:1/3;height:5px;background:#ffffff26;text-decoration:none;display:block}#tablero u span{display:block;height:100%;background:var(--c)}#tablero .mal{background:#7a2018d8}#tablero .bien{opacity:.55}#sheet canvas.bahia{display:block;max-width:100%;max-height:40vh;margin:0 0 14px;border-radius:3px}';
document.head.append(css);
const board = document.createElement('div'); board.id = 'tablero'; document.body.append(board);
for (let i = 0; i < 3; i++) { const d = document.createElement('div'); d.innerHTML = '<b></b><i></i><u><span></span></u>'; board.append(d) }
let seen = 0, clockAt = null;
function paint() {
  seen = performance.now(); board.classList.add('on'); clockAt ??= document.querySelector('#job').children[2]; const under = clockAt.getBoundingClientRect().bottom; if (under) board.style.top = round(under + 10) + 'px';
  N.teams.forEach((q, i) => {
    const d = board.children[i], p = PLAYAS[q.at], left = p.shuts - N.t, bad = !out(q) && (left < 5 || q.phase === 'atascada');
    const what = { espera: 'sale en ' + Math.ceil(q.go - N.t) + ' min', va: 'en camino', carga: q.stop > 0 ? 'parados' : 'cargando', llena: 'llenos', atascada: 'ATASCADOS', sale: 'saliendo', fuera: 'dentro' }[q.phase];
    d.style.setProperty('--c', EQUIPOS[q.who].col); d.className = bad ? 'mal' : q.phase === 'fuera' ? 'bien' : '';
    const text = [q.who + ' · ' + p.short, what + (out(q) ? '' : ' · mar ' + max(0, Math.ceil(left)) + ' min')]; for (const k of [0, 1]) if (d.children[k].textContent !== text[k]) d.children[k].textContent = text[k];
    d.children[2].firstChild.style.width = round(q.load / p.cap * 100) + '%'
  })
}
// Three lights out in the bay, one for each boat.
const lamps = TODOS.map(who => { const m = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)), new T.PointsMaterial({ color: EQUIPOS[who].col, size: 5, sizeAttenuation: false, fog: false, transparent: true })); m.frustumCulled = false; m.visible = false; scene.add(m); return m });
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a); const on = performance.now() - seen < 700 && !hub.cinema?.on;
    if (!on && board.classList.contains('on') && !hub.mode) board.classList.remove('on');
    TODOS.forEach((who, i) => {
      const q = on && N?.teams.find(q => q.who === who), m = lamps[i]; m.visible = !!q && q.phase !== 'espera'; if (!m.visible) return;
      const p = PLAYAS[q.at], k = q.phase === 'va' ? clamp((N.t - q.go) / p.way, 0, 1) : q.phase === 'sale' ? clamp(q.out / EQUIPOS[who].out, 0, 1) : q.phase === 'fuera' ? 0 : 1, X = 2600, Z = -1800;
      m.position.set(X + (p.x - X) * k, 3, Z + (p.z - Z) * k); m.material.opacity = .7 + .3 * sin(performance.now() / 300 + i * 2)
    })
  }
}

// ---- the map ----
let paper = null;
const BOX = { x: -2600, z: -7200, w: 11800, h: 7600 };
function sheet(plan) {
  if (!paper) {
    paper = document.createElement('canvas'); paper.width = 236; paper.height = 152; const g = paper.getContext('2d'), im = g.createImageData(236, 152);
    for (let j = 0; j < 152; j++) for (let i = 0; i < 236; i++) {
      const x = BOX.x + (i + .5) / 236 * BOX.w, z = BOX.z + (j + .5) / 152 * BOX.h, e = elevation(x, z), sea = e < -.2 || hub.overWater(x, z), k = (j * 236 + i) * 4, [r, G, b] = sea ? [156, 196, 207] : [233 - min(40, e * .12), 226 - min(46, e * .14), 204 - min(60, e * .2)];
      im.data[k] = r; im.data[k + 1] = G; im.data[k + 2] = b; im.data[k + 3] = 255
    }
    g.putImageData(im, 0, 0)
  }
  const c = document.createElement('canvas'); c.className = 'bahia'; c.width = 944; c.height = 608; const g = c.getContext('2d'), P = (x, z) => [(x - BOX.x) / BOX.w * 944, (z - BOX.z) / BOX.h * 608];
  g.imageSmoothingEnabled = true; g.drawImage(paper, 0, 0, 944, 608); g.strokeStyle = '#8a7a5a55'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 118, 0); g.lineTo(i * 118, 608); g.stroke(); g.beginPath(); g.moveTo(0, i * 76); g.lineTo(944, i * 76); g.stroke() }
  const text = (s, x, z, dx, dy, font = '600 25px Texto', col = '#26343a') => { const [u, v] = P(x, z); g.font = font; g.fillStyle = col; g.fillText(s, u + dx, v + dy) };
  // The way the wind comes back, and the way in by the inside of the bay.
  g.strokeStyle = '#a03a2a'; g.fillStyle = '#a03a2a'; g.lineWidth = 5; for (const z of [-1500, -500, 400 - 800]) { const [u, v] = P(6600, z); g.beginPath(); g.moveTo(u, v); g.lineTo(u - 110, v - 34); g.stroke(); g.beginPath(); g.moveTo(u - 128, v - 40); g.lineTo(u - 98, v - 46); g.lineTo(u - 106, v - 16); g.fill() } text('Levante', 6600, -900, 14, 6, 'italic 600 26px Texto', '#a03a2a');
  for (const [id, p] of Object.entries(PLAYAS)) {
    const [u, v] = P(p.x, p.z), i = plan.findIndex(q => q[1] === id), q = plan[i]; g.fillStyle = '#c0392b'; g.beginPath(); g.arc(u, v, 9, 0, 7); g.fill();
    const L = id === 'rinconcillo' ? [-196, 4] : id === 'palmones' ? [-150, -26] : [-60, -30]; text(p.name, p.x, p.z, ...L, '700 27px Texto'); text('se cierra en ' + p.shuts + ' min', p.x, p.z, L[0], L[1] + (id === 'rinconcillo' ? 28 : -30), '500 22px Texto');
    if (q) { const [U, V] = P(3000, -2300); g.strokeStyle = EQUIPOS[q[0]].col; g.lineWidth = 7; g.setLineDash([16, 10]); g.beginPath(); g.moveTo(U, V); g.quadraticCurveTo((u + U) / 2 + 40, (v + V) / 2 + 30, u, v); g.stroke(); g.setLineDash([]); const X = (u + U) / 2 + 20, Y = (v + V) / 2 + 14; g.fillStyle = '#10222a'; g.fillRect(X - 62, Y - 20, 124, 38); g.fillStyle = EQUIPOS[q[0]].col; g.font = '700 24px Texto'; g.fillText(i + 1 + 'ª ' + q[0], X - 54, Y + 8) }
  }
  text('Peñón', 8000, -900, -40, 60); text('Algeciras', -1800, -600, 0, 0);
  const box = document.querySelector('#sheet').firstChild, at = box.querySelector('p'); box.insertBefore(c, at)
}
const NOTA = {
  Patrón: 'Barca pesada: carga despacio, pero en un minuto está fuera', Chispa: 'Carga casi el doble que nadie. Tarda en despegarse', Rita: 'Ritmo normal. En Palmones, mucho mejor: nació allí'
};
// {type: 'reparto', x, z, r}: over the map, which boat leaves first and to which beach goes each one.
addStep('reparto', {
  enter() { bare() },
  play(s, S, dt, api) {
    if (!hub.walker || gap(s) > s.r) { S.note = 'Acércate al mapa'; return }
    const ask = (...a) => hub.story.ask(...a), rest = (list, k, plan) => list.filter(q => !plan.some(p => p[k] === q)), NUM = ['primero', 'en segundo lugar', 'la última'];
    const who = plan => {
      const list = rest(TODOS, 0, plan); if (plan.length === 2) { plan = [...plan, [list[0], rest(Object.keys(PLAYAS), 1, plan)[0]]]; return done(plan) }
      ask('Sobre el mapa · salida ' + (plan.length + 1) + ' de 3', '¿Quién sale ' + NUM[plan.length] + '?', 'Salen por dentro de la bahía con tres minutos entre una y otra. La primera es la que más tiempo tiene para cargar.', list.map(q => [q, () => where(plan, q), NOTA[q]])); sheet(plan)
    };
    const where = (plan, q) => { ask(q, '¿A qué playa?', '', rest(Object.keys(PLAYAS), 1, plan).map(k => [PLAYAS[k].name, () => who([...plan, [q, k]]), PLAYAS[k].cap + ' bultos esperando · se cierra en ' + PLAYAS[k].shuts + ' minutos'])); sheet(plan) };
    const done = plan => { ask('Sobre el mapa', '¿Así?', plan.map(([q, k], i) => i + 1 + 'ª ' + q + ', a ' + PLAYAS[k].name).join('. ') + '.', [['Así', () => { N = fresh(plan); keepIt(api); api.say(s.done); api.next() }], ['Empezar otra vez', () => who([])]]); sheet(plan) };
    if (!api.talking()) S.prompt = ['Repartir las playas', () => who([])]
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});

// {type: 'hueco', false_: seconds, real: seconds, trap: [lines], late: [lines]}: the wind falls twice, and only the second time is for good.
addStep('hueco', {
  enter(s, S, api) { bare(); load(api); S.w = 1 },
  play(s, S, dt, api) {
    const t = S.t, goal = t > s.real ? 0 : t > s.lull && t < s.lull + 5 ? .42 : 1; S.w += clamp(goal - S.w, -dt * .5, dt * .4); hub.gale = S.w;
    if (t > s.lull && !S.a) { S.a = 1; api.say(s.fake) } if (t > s.lull + 5.5 && S.a === 1) { S.a = 2; whoosh(); api.say(s.back) } if (t > s.real + .6 && !S.b) { S.b = 1; beep(); hub.setWeather('despejado', false); api.say(s.calm) }
    S.note = 'Viento ' + dots(S.w) + (S.w < .1 ? ' · se ha parado' : S.w < .6 ? ' · baja' : ''); if (t < 4) return;
    S.prompt = ['Dar la salida', () => {
      if (S.w > .15) { if (S.bad) return api.fail('Los has mandado con la mar cerrada'); S.bad = true; return api.say(s.early) }
      N.t = max(0, (t - s.real - 2.5) * K); for (const q of N.teams) q.go += N.t; keepIt(api); beep(); api.say(s.go); api.next()
    }];
    if (t > s.real + 26) return api.fail('Has dejado pasar el hueco')
  }
});

// {type: 'vigilar', stuck: minute, events: [{t, beach, small, title, about, line, options: [{text, note, say, do}]}]}: from up there, by telephone.
// do: 'parar' minutes, 'lento' minutes, 'pierde' bundles, 'rastro', 'mas' and 'menos' names of beaches that load faster and slower.
addStep('vigilar', {
  enter(s, S, api) { bare(); load(api) },
  play(s, S, dt, api) {
    if (tick(dt, api)) return;
    const e = s.events.find((e, i) => !N.said['e' + i] && N.t > e.t);
    if (e && !hub.mode) {
      const i = s.events.indexOf(e), q = team(e.beach); if (!S.ringing) { S.ringing = i + 1; api.say([[q.who, e.line], ...(e.more || [])]) }
      else if (!api.talking()) {
        S.ringing = 0; N.said['e' + i] = 1;
        hub.story.ask(q.who + ' · ' + PLAYAS[e.beach].name, e.title, e.about, e.options.map(o => [o.text, () => {
          const d = o.do || {}; q.stop += d.parar || 0; q.slow += d.lento || 0; if (d.pierde) { q.load = max(0, q.load - d.pierde); N.lost += d.pierde }
          if (d.rastro) api.deed.gains.push({ reward: { rastro: d.rastro } }); if (d.mas) { team(d.mas).k *= 1.4; team(d.menos).k *= .7 } api.say(o.say.map(([w, l]) => [w === '*' ? q.who : w, l]))
        }, o.note]))
      }
    }
    order(S, api); S.note = s.text;
    const m = team('mayorga');
    if (N.t > s.stuck && !api.talking() && !S.ringing) { m.phase = 'atascada'; m.load = max(m.load, 2); keepIt(api); api.say([[m.who, s.help[m.who]], ...s.go]); api.next() }
  }
});
// {type: 'contrarreloj', x, z, r, car: {kind, paint, x, z, a}}: down to the beach with the clock running, and the telephone.
addStep('contrarreloj', {
  enter(s, S, api) { bare(); load(api); team('mayorga').phase = 'atascada'; const w = hub.walker || hub; if (hypot(w.x - s.car.x, w.z - s.car.z) < 400) S.car = api.prop(s.car.kind, s.car.x, s.car.z, s.car.a, s.car.paint) },
  play(s, S, dt, api) {
    if (tick(dt, api)) return; order(S, api);
    if (hub.walker) { S.note = 'Coge el coche'; const c = S.car; if (c && gap(c) < 4.5) S.prompt = null } else S.note = s.text;
    if (api.there({ ...s, on: 'any' })) { keepIt(api); api.next() }
  },
  aims: (s, S) => hub.walker && S.car && gap(S.car) < 200 && gap(s) > 60 ? [{ x: S.car.x, z: S.car.z, r: 3, over: 2.7 }] : [{ x: s.x, z: s.z, r: s.r }]
});

// ---- the boat on the sand ----
const cove = { boat: null, men: [], van: null };
const clear = () => { cove.boat?.off(); cove.boat = null; cove.men = []; cove.van = null };
function shore(s, S, api) {
  const [x, z] = s.boat, q = team('mayorga'); clear(); lend(S, () => { if (hub.story?.cur?.type !== 'cerrar') clear() });
  const b = cove.boat = new Nave('semirrigida', { x, z, a: PI, paint: 0x23272b }); b.step = () => {}; cove.k ??= 0; lay(s);
  cove.men = [[q.who, x - 1.7, z - 3.6, PI], ['Marinero1', x + 1.7, z - 3.4, PI], ['Marinero2', x + 1.9, z - .8, -PI / 2]].map(([who, X, Z, a]) => new Extra(who, X, Z, a, 'reach'));
  cove.van = api.prop('van', s.van[0], s.van[1], s.van[2], 0xd8dad4)
}
// Along the sand to the water, k from 0 to 1.
function lay(s) {
  const b = cove.boat, z = s.boat[1] + 17 * cove.k, dry = elevation(s.boat[0], z) + .42, wet = (hub.waveHeight?.(s.boat[0], z) || 0); b.z = z; b.y = max(dry, wet); b.g.position.set(s.boat[0], b.y, z); b.g.rotation.set(dry > wet ? .05 : 0, -PI, .09 * (1 - cove.k)); b.wake.visible = false
}
// {type: 'sacar', x, z, r, boat: [x, z], van: [x, z, a], full: pushes, light: pushes, ...lines}: push with the wave; with less inside it takes less.
addStep('sacar', {
  enter(s, S, api) { bare(); load(api); team('mayorga').phase = 'atascada'; cove.k = 0; shore(s, S, api); S.n = 0; S.beat = 0 },
  play(s, S, dt, api) {
    if (tick(dt, api)) return; const q = team('mayorga'), w = hub.walker; for (const m of cove.men) m.step(dt, api);
    const goal = S.need ? S.n / S.need : 0; { const z = cove.boat.z; cove.k += clamp(goal - cove.k, -dt * .08, dt * .16); lay(s); if (w && S.need && gap({ x: s.boat[0], z: z - 3 }) <= s.r + 3) { const k = hub.overWater(w.x, w.z + .8) ? 0 : cove.boat.z - z; w.z += k; if (w.lastZ !== undefined) w.lastZ += k } }
    cove.men.forEach((m, i) => { m.n.z = cove.boat.z - [3.6, 3.4, .8][i] });
    if (S.need && S.n >= S.need) { S.note = 'Ya flota'; if (cove.k > .985) { q.phase = 'carga'; q.stop = 99; keepIt(api); api.say(s.floats.map(([a, l]) => [a === '*' ? q.who : a, l])); api.next() } return }
    if (!w || gap({ x: s.boat[0], z: cove.boat.z - 3 }) > s.r + (S.need ? 3 : 0)) { order(S, api); S.note = w ? 'Ve a la barca' : 'Baja del coche y ve a la barca'; return }
    if (!S.need) {
      S.note = 'Decide cómo la sacáis'; if (api.talking() || hub.mode) return;
      return hub.story.ask(q.who + ' · Puente Mayorga', 'La barca está en seco', 'Ha bajado la marea y pesa como un camión. Quedan ' + Math.floor(40 - N.t) + ' minutos.', [
        ['Empujar con todo dentro', () => { S.need = s.full; api.say(s.all.map(([a, l]) => [a === '*' ? q.who : a, l])) }, 'No se pierde nada, pero hacen falta ' + s.full + ' empujones'],
        ['Dejar media carga en la arena', () => { S.need = s.light; N.lost += q.load / 2; q.load /= 2; api.say(s.half.map(([a, l]) => [a === '*' ? q.who : a, l])) }, 'Con ' + s.light + ' empujones flota']])
    }
    S.beat += dt; const c = 2.3, k = S.beat % c, now = k > c - .8; if (now && !S.now) { whoosh(); S.done = false } S.now = now;
    S.note = (now ? '¡Ahora, con la ola!' : 'Espera la ola…') + ' · ' + S.n + '/' + S.need;
    S.prompt = ['Empujar', () => { if (S.now && !S.done) { S.done = true; S.n++; thud() } else if (!S.now) { S.beat = 0; clink(.2); if (!S.scold && !api.talking()) { S.scold = true; api.say(s.early.map(([a, l]) => [a === '*' ? q.who : a, l])) } } }]
  },
  aims: s => [{ x: s.boat[0], z: s.boat[1] - 3, r: 3 }]
});
// {type: 'cerrar', boat, van, pile: [[x, z], ...], sea: [[x, z], ...], road: [[x, z], ...]}: what is left on the sand, to the van; each bundle is worth its weight, and
// at any moment one can shut the doors and go. It ends with the three boats in.
addStep('cerrar', {
  enter(s, S, api) {
    bare(); load(api); cove.k = 1; if (!cove.boat) shore(s, S, api); const q = team('mayorga');
    if (q.phase === 'atascada') q.phase = 'carga'; q.stop = 99; q.load = min(q.load, PLAYAS.mayorga.cap);
    S.bags = s.pile.map(([x, z], i) => { const g = copy('bulto'); g.position.set(x, elevation(x, z), z); g.rotation.y = i * 1.3; return { g, x, z } }); S.got = 0;
    lend(S, () => { for (const b of S.bags) b.g.removeFromParent(); clear(); cove.k = 0 })
  },
  play(s, S, dt, api) {
    if (tick(dt, api)) return; const w = hub.walker, q = team('mayorga'), v = cove.van; for (const m of cove.men) m.step(dt, api);
    if (!S.off) lay(s); else { S.sail += dt; const p = s.sea, b = cove.boat, k = clamp(S.sail / 16, 0, 1), [X, Z] = p[1]; b.g.position.set(s.boat[0] + (X - s.boat[0]) * k * k, .3, s.boat[1] + 17 + (Z - s.boat[1] - 17) * k * k); if (k === 1) b.g.visible = false }
    const door = { x: v.x - sin(v.a) * 3.2, z: v.z + cos(v.a) * 3.2 };
    if (!S.shut) {
      if (!w) { S.note = 'A pie: quedan bultos en la arena'; return order(S, api) }
      const b = S.bags.find(b => !b.in && !b.held && gap(b) < 1.9);
      if (S.hold) { const a = w.heading ?? w.yaw; S.hold.g.position.set(w.x + sin(a) * .5, (w.y ?? 0) + .82, w.z - cos(a) * .5); S.hold.g.rotation.y = -a; w.sprint = false; S.note = 'Llévalo a la furgoneta (' + S.got + '/' + S.bags.length + ')';
        if (gap(door) < 2.6) S.prompt = ['Cargarlo', () => { S.hold.in = true; S.hold.g.visible = false; S.hold = null; S.got++; q.load = min(PLAYAS.mayorga.cap, q.load + 1.2); thud() }]; return }
      S.note = 'Recoge lo que queda en la arena (' + S.got + '/' + S.bags.length + ') o cierra la furgoneta'; order(S, api);
      if (b) S.prompt = ['Coger el bulto', () => { b.held = true; S.hold = b; clink(.2) }];
      else if (gap(door) < 2.6 || S.got === S.bags.length) S.prompt = ['Cerrar y mandarlos fuera', () => {
        S.shut = true; S.off = true; S.sail = 0; q.stop = 0; q.phase = 'sale'; q.out = EQUIPOS[q.who].out; thud(); for (const m of cove.men) m.p.floor = -30;
        api.sendOff(v, s.road.map(([x, z]) => ({ x, z })), 11); api.say([['Saúl', S.got === S.bags.length ? 'No queda nada. Fuera. Fuera todos.' : 'Se queda lo que se queda. Fuera.'], [q.who, SAY[q.who].fuera]])
      }];
      return
    }
    order(S, api); S.note = N.teams.every(out) ? 'Espera a que entren las tres barcas' : 'Queda gente en el agua: da la orden de salir';
    if (N.teams.every(q => q.phase === 'fuera') && !api.talking()) {
      const all = N.teams.reduce((n, q) => n + q.load, 0), pc = round(all / 36 * 100); api.deed.tags.noche = ''; api.deed.tags.carga = pc; hub.setWeather('levante', false);
      api.say(s.end); api.next({ reward: { cash: round(all) * 120 } })
    }
  },
  aims: (s, S) => S.shut ? [] : S.hold ? [{ x: cove.van.x - sin(cove.van.a) * 3.2, z: cove.van.z + cos(cove.van.a) * 3.2, r: 1.6 }] : (S.bags || []).filter(b => !b.in && !b.held).map(b => ({ x: b.x, z: b.z, r: .9, over: 1.4 }))
});
