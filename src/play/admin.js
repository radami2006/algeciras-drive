import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { freeSpot, insideBuilding, overWater } from '../core/roam.js';
import { WEAPONS } from '../core/weapons.js';
import { missions } from '../story/missions.js';
import { streetKinds } from '../scene/streetcars.js';
import { loosen } from '../scene/traffic.js';

// F2: the admin panel, for trying things out. One tab per subject; every
// button acts at once and the panel stays open. Switches show their state.
const NAMES = {saloon: 'Berlina', compact: 'Compacto', sports: 'Deportivo', crossover: 'Crossover', pickup: 'Pickup', hatchback: 'Hatchback',
  taxi: 'Taxi', police: 'Policía Local', nacional: 'Policía Nacional', guardia: 'Guardia Civil', delivery: 'Furgoneta de reparto', van: 'Furgoneta', ambulance: 'Ambulancia',
  petit: 'Petit taxi', surete: 'Sûreté', bus: 'Autobús', lorry: 'Camión', scooter: 'Escúter', moto: 'Motocicleta', quad: 'Quad'};
const UNITS = [['patrol', 'Patrulla'], ['swat', 'Blindado policial'], ['jeep', 'Todoterreno del Ejército'], ['tank', 'Tanque']];
const PAINTS = [0xb3191f, 0x1f4e9a, 0xf2f2ef, 0x1c1f24, 0xe0b21a, 0x2f5d3a, 0xd46a1c];
const RATE = hub.clock?.rate ?? 1 / 60;

const style = document.createElement('style');
style.textContent = `
#admin{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:20;width:min(860px,94vw);height:min(600px,88vh);display:grid;grid-template:auto 1fr auto/180px 1fr;background:#0c2a31f7;color:var(--cal,#f4ecdb);font:16px Texto,Arial;box-shadow:0 14px 50px #06191ecc}
#admin[hidden]{display:none}
#admin header{grid-column:1/3;display:flex;justify-content:space-between;align-items:baseline;padding:18px 22px 12px}
#admin h1{margin:0;font:850 34px/1 Rotulo,Arial}
#admin button{all:unset;box-sizing:border-box;cursor:pointer;font:600 15px/1.2 Texto,Arial;color:inherit}
#admin button:focus-visible{outline:2px solid var(--mint,#e6a92f)}
#admin nav{all:unset;display:flex;flex-direction:column;background:#06191e80;overflow:auto}
#admin nav button{padding:12px 22px}
#admin nav button:hover{background:#17424b}
#admin nav button.on{background:var(--mint,#e6a92f);color:#0c2a31}
#admin main{overflow:auto;padding:4px 22px 20px}
#admin h2{margin:16px 0 8px;font:850 20px/1 Rotulo,Arial}
#admin .row{display:flex;flex-wrap:wrap;gap:6px}
#admin .row button{padding:9px 13px;background:#17424b}
#admin .row button:hover{background:#235c67}
#admin .row button.on{background:var(--mint,#e6a92f);color:#0c2a31}
#admin .row button:disabled{opacity:.45;cursor:default}
#admin footer{grid-column:1/3;padding:10px 22px;background:#06191e80;font-size:14px;font-variant-numeric:tabular-nums;display:flex;gap:22px;flex-wrap:wrap}`;
document.head.append(style);
const panel = document.createElement('div');
panel.id = 'admin'; panel.hidden = true;
panel.innerHTML = '<header><h1>Administración</h1><button>Cerrar</button></header><nav></nav><main></main><footer></footer>';
document.body.append(panel);
const [head, tabs, body, foot] = panel.children;
head.lastChild.onclick = () => toggle(false);
// Clicks and the wheel in the panel are not shots nor weapon changes.
for (const type of ['mousedown', 'pointerdown', 'click', 'wheel']) panel.addEventListener(type, e => e.stopPropagation());

const live = []; // what refresh() keeps up to date
let page, row;
const tab = name => {
  const here = document.createElement('div'), b = document.createElement('button');
  page = here; here.hidden = tabs.children.length > 0;
  b.textContent = name; b.classList.toggle('on', !here.hidden);
  b.onclick = () => { for (const p of body.children) p.hidden = p !== here; for (const t of tabs.children) t.classList.toggle('on', t === b); body.scrollTop = 0; b.blur() };
  tabs.append(b); body.append(here)
};
const section = title => {
  const h = document.createElement('h2'); h.textContent = title;
  row = document.createElement('div'); row.className = 'row';
  page.append(h, row)
};
// on: lit while it returns true. can: usable while it returns true.
const button = (label, act, {on, can} = {}) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = () => { act(); b.blur(); refresh(); hub.invalidate() };
  row.append(b);
  if (on || can) live.push(() => { if (on) b.classList.toggle('on', !!on()); if (can) b.disabled = !can() })
};
const note = text => hub.teleportNotice(text);
const free = () => !hub.story?.active;
const where = () => hub.walker || {x: hub.x, z: hub.z};

// Built the first time it opens, when every other part of the game is there.
let built = false;
function build() {
  built = true;
  // ---- player ----
  tab('Jugador');
  section('Estado');
  button('Curar', () => { hub.police.hp = 100 });
  button('Invencible', () => { hub.police.god = !hub.police.god }, {on: () => hub.police?.god});
  button('Chaleco', () => { hub.armoury.vest = 100 });
  button('Reparar el coche', () => { hub.wear = 100; note('Coche reparado') });
  section('Dinero');
  for (const n of [1000, 10000, 100000]) button('+' + n.toLocaleString('es-ES', {useGrouping: 'always'}) + ' €', () => { hub.action.cash += n });
  button('Sin dinero', () => { hub.action.cash = 0 });
  section('Personaje');
  for (const [id, name] of [['nerea', 'Nerea'], ['saul', 'Saúl']]) button(name, () => { hub.hero = id; hub.rewear?.() }, {on: () => (hub.hero || 'nerea') === id, can: free});

  // ---- weapons ----
  tab('Armas');
  section('Arsenal');
  button('Todas, con munición', () => { hub.armoury.everything(); note('Arsenal completo') });
  button('Munición infinita', () => { hub.armoury.endless = !hub.armoury.endless }, {on: () => hub.armoury.endless});
  button('Todos los accesorios', () => { WEAPONS.forEach((w, i) => { for (const m of w.mods || []) hub.armoury.fit(i, m) }) });
  button('Quitar accesorios', () => hub.armoury.mods.fill(0));
  section('Dar un arma');
  WEAPONS.forEach((w, i) => { if (i) button(w.name, () => {
    hub.armoury.give(i, w.keep);
    if (hub.walker) hub.selectWeapon(i)
  }, {on: () => hub.armoury.has(i)}) });

  // ---- vehicles ----
  // A free spot about 7 m in front of the player, facing across their way.
  function ahead() {
    const w = hub.walker, yaw = w ? w.yaw : hub.angle, {x: x0, z: z0} = where();
    for (const d of [7, 10, 5, 13]) {
      const x = x0 + Math.sin(yaw) * d, z = z0 - Math.cos(yaw) * d;
      if (!overWater(x, z) && !insideBuilding(x, z, elevation(x, z) + 1)) return {x, z, a: yaw + Math.PI / 2}
    }
    const at = freeSpot(x0, z0, yaw);
    return at ? {x: at.x, z: at.z, a: yaw + Math.PI / 2} : null
  }
  tab('Vehículos');
  // On foot beside it: boats need water and planes a runway.
  const onFoot = then => {
    if (!hub.walker) hub.toggleVehicle();
    let tries = 0;
    const wait = () => { if (hub.walker && !hub.walker.task) then(); else if (++tries < 40) setTimeout(wait, 100); else note('Sal antes del vehículo') };
    wait()
  };
  // Everything made here, oldest first; the ninth takes the place of the first.
  const made = [], LIMIT = 8;
  let ride = false;
  const mine = m => m.src === 'craft' && hub.craft === m.car && !hub.walker;
  const there = m => m.src === 'craft' ? hub.fleet.includes(m.car) : m.src === 'unit' ? hub.police.units.includes(m.car) : hub.trafficCars.includes(m.car);
  const remove = m => {
    if (!there(m) || mine(m)) return;
    if (m.src === 'craft') { if (hub.craft === m.car) hub.shedCraft(); hub.discardCraft(m.car) }
    else if (m.src === 'unit') hub.police.takeUnit(m.car);
    else hub.trafficCars.splice(hub.trafficCars.indexOf(m.car), 1)
  };
  const tidy = () => { for (let i = made.length - 1; i >= 0; i--) if (!there(made[i])) made.splice(i, 1) };
  const board = m => {
    if (hub.flat || hub.walker?.task || hub.walker?.boarding || hub.action?.interior.position) return note('Ahora no puedes subir');
    if (mine(m)) return;
    hub.takeWheel(hub.craft === m.car ? {src: 'own', car: hub} : {src: m.src, car: m.car});
    if (!hub.flat) hub.lastChunk = null
  };
  const keep = (src, car, name, extra = '') => {
    tidy(); made.push({src, car, name});
    while (made.length > LIMIT) remove(made.shift());
    if (ride) board(made.at(-1)); else note(name + ' listo' + extra)
  };
  section('Lo que aparece');
  button('Subirme al aparecer', () => { ride = !ride }, {on: () => ride});
  button('Subir al último', () => { tidy(); made.length ? board(made.at(-1)) : note('No has hecho aparecer ninguno') }, {can: () => made.some(there)});
  button('Borrar lo que ha aparecido', () => { tidy(); const n = made.length; made.forEach(remove); tidy(); note(n - made.length + ' vehículos borrados' + (made.length ? ' · El que llevas se queda' : '')) }, {can: () => made.some(there)});
  const car = (kind, i) => button(NAMES[kind.name] || kind.name, () => {
    if (!kind.batch) return note('Modelo cargando…');
    const at = ahead();
    if (!at) return note('Aquí no hay tierra firme');
    const paint = kind.fixed && kind.livery ? kind.livery.getHex() : PAINTS[Math.floor(Math.random() * PAINTS.length)];
    // An empty car: a loose body, which nobody drives.
    const body = loosen(i, paint, at.x, at.z, at.a);
    body.knocked = 1e9;
    keep('traffic', body, NAMES[kind.name] || kind.name)
  });
  const unit = type => { const [, name] = UNITS.find(u => u[0] === type); button(name, () => {
    const at = ahead(), u = at && hub.police.park(type, at.x, at.z, at.a);
    if (u) keep('unit', u, name); else note('Aquí no hay tierra firme')
  }) };
  const craft = type => { const name = hub.craftKinds[type].name; button(name, () => {
    const s = hub.summonCraft(type);
    if (!s) return note('No hay sitio cerca para: ' + name);
    const put = extra => keep('craft', s.c, name, extra);
    // Out of reach from here: the player goes to it.
    if (ride || !s.beside || !s.far && Math.hypot(s.beside.x - where().x, s.beside.z - where().z) < 60) return put('');
    onFoot(() => { hub.walker.yaw = Math.atan2(s.c.x - s.beside.x, s.beside.z - s.c.z); hub.teleport({x: s.beside.x, z: s.beside.z}); put(hub.craftKinds[type].boat ? ' · Te llevo al agua más próxima' : ' · Te llevo a la pista más próxima') })
  }, {can: free}) };
  const street = names => names.forEach(n => { const i = streetKinds.findIndex(k => k.name === n); if (i >= 0) car(streetKinds[i], i) });
  const OTHER = ['scooter', 'moto', 'quad'], HEAVY = ['bus', 'lorry'];
  section('Motos y quads'); street(OTHER);
  section('Autobuses y camiones'); street(HEAVY);
  section('Barcos'); ['motoagua', 'lancha', 'semirrigida', 'velero', 'patrullera'].forEach(craft);
  section('Aviones'); ['avioneta', 'prop', 'jet'].forEach(craft);
  section('Helicópteros'); ['helicoptero', 'heli'].forEach(craft);
  section('Militares'); ['caza', 'transporte', 'gunship'].forEach(craft); ['jeep', 'tank'].forEach(unit);
  section('Policía'); ['patrol', 'swat'].forEach(unit);
  section('Coches'); streetKinds.forEach((k, i) => { if (!OTHER.includes(k.name) && !HEAVY.includes(k.name)) car(k, i) });
  section('Ir junto a un barco o un avión');
  for (const c of (hub.fleet || []).filter(c => !c.loose && !c.borrowed)) button(c.kind.name + ' · ' + c.place, () => {
    const near = c.home.land && c.x === c.home.x && c.z === c.home.z ? c.home.land : freeSpot(c.x + Math.cos(c.a) * 4, c.z + Math.sin(c.a) * 4, 0, true);
    if (!near) return note('No hay sitio al lado');
    onFoot(() => { hub.walker.yaw = Math.atan2(c.x - near.x, near.z - c.z); hub.teleport({x: near.x, z: near.z}); note(c.kind.name + ' · ' + c.place) })
  }, {can: () => free() && hub.craft !== c});

  // ---- police ----
  tab('Policía');
  section('Nivel de búsqueda');
  for (let n = 0; n <= 7; n++) button(n ? n + ' ★' : 'Ninguno', () => { if (n) hub.police.off = false; hub.police.setStars(n) }, {on: () => hub.police?.stars === n});
  section('Comportamiento');
  button('Que no me busquen', () => { hub.police.off = !hub.police.off; if (hub.police.off) hub.police.clear('') }, {on: () => hub.police?.off});
  section('Alijos vigilados');
  for (const s of hub.gunmen?.spots || []) button(s.name.replace(/^Alijo de /, ''), () => {
    const at = freeSpot(s.x + 38, s.z, 0, true) || freeSpot(s.x, s.z + 38, 0, true);
    if (at) onFoot(() => { hub.teleport(at); note(s.name) })
  }, {can: free});
  button('Reponer los alijos', () => { for (const s of hub.gunmen.spots) s.taken = false; note('Alijos repuestos') });

  // ---- traffic ----
  tab('Tráfico');
  section('Cantidad de coches');
  for (const [n, name] of [[0, 'Ninguno'], [12, 'Poco'], [26, 'Normal'], [45, 'Mucho']]) button(name, () => {
    hub.trafficCount = n;
    // Fewer cars show at once; those of a mission stay.
    const cars = hub.trafficCars;
    for (let i = cars.length - 1, over = cars.filter(c => !c.loose && !c.guide).length - n; i >= 0 && over > 0; i--) if (!cars[i].loose && !cars[i].guide) { cars.splice(i, 1); over-- }
  }, {on: () => hub.trafficCount === n});
  section('Limpieza');
  button('Quitar coches sueltos y restos', () => {
    const cars = hub.trafficCars;
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].loose && !cars[i].guide) cars.splice(i, 1);
    note('Calles despejadas')
  }, {can: free});
  button('Explotar el coche más cercano', () => {
    const p = where(), d = c => Math.hypot(c.x - p.x, c.z - p.z), c = hub.trafficCars.filter(c => !c.dead && !c.guide).sort((a, b) => d(a) - d(b))[0];
    if (c && d(c) < 120) { hub.police.blame = false; hub.wreck(c); hub.police.blame = true } else note('No hay ninguno cerca')
  }, {can: free});

  // ---- time and weather ----
  tab('Hora y tiempo');
  section('Hora');
  for (const [h, name] of [[7.5, 'Amanecer'], [12, 'Mediodía'], [17, 'Tarde'], [20.5, 'Atardecer'], [0, 'Medianoche']]) button(name, () => hub.setHour(h, true));
  section('Paso del tiempo');
  for (const [k, name] of [[0, 'Parado'], [1, 'Normal'], [20, 'Rápido']]) button(name, () => { hub.clock.rate = RATE * k }, {on: () => Math.abs(hub.clock.rate - RATE * k) < 1e-9, can: free});
  section('Cielo');
  for (const [id, name] of [['despejado', 'Despejado'], ['levante', 'Levante'], ['poniente', 'Poniente'], ['lluvia', 'Lluvia']]) button(name, () => hub.setWeather(id, true), {on: () => hub.weather?.kind === id});

  // ---- missions ----
  tab('Misiones');
  section('Empezar');
  for (const m of missions) button(m.id + ' · ' + m.title, () => {
    hub.police.clear(''); hub.spawn(m.start.x, m.start.z, m.start.a); hub.police.hp = 100;
    toggle(false); hub.story.begin(m.id)
  }, {can: () => free() && !hub.action?.locked});
  section('En curso');
  button('Abandonar la misión', () => hub.story.fail('quit'), {can: () => !!hub.story?.mission});

  // ---- places ----
  tab('Viajar');
  section('Lugares');
  hub.places.forEach(([name], i) => button(name, () => hub.goPlace(i), {can: free}));
  section('Armerías');
  hub.gunshops.forEach((s, i) => button(s.name + ' ' + (i + 1), () => {
    const at = freeSpot(s.x, s.z, 0, true);
    if (at) onFoot(() => { hub.teleport(at); note(s.name) })
  }, {can: free}));
}

function refresh() {
  for (const f of live) f();
  const p = where(), h = hub.clock?.hour ?? 0, cars = hub.trafficCars;
  foot.textContent = '';
  for (const t of ['x ' + p.x.toFixed(0) + '  z ' + p.z.toFixed(0), String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'),
    'Vida ' + Math.round(hub.police?.hp ?? 0), 'Coche ' + Math.round(hub.wear) + ' %', (hub.action?.cash ?? 0) + ' €', 'Tráfico ' + cars.filter(c => !c.loose).length + ' + ' + cars.filter(c => c.loose).length + ' sueltos'])
    foot.append(Object.assign(document.createElement('span'), {textContent: t}))
}
let timer = 0;
function toggle(open = panel.hidden) {
  panel.hidden = !open;
  clearInterval(timer);
  if (open) { if (!built) build(); hub.releaseMouse?.(); hub.trigger?.(false); refresh(); timer = setInterval(refresh, 400) }
}
window.addEventListener('keydown', e => {
  if (e.key === 'F2') { e.preventDefault(); if (!panel.hidden || !hub.flat && hub.playing()) toggle() }
  // Esc closes this panel only, not into the pause menu.
  else if (e.key === 'Escape' && !panel.hidden) { e.stopImmediatePropagation(); toggle(false) }
}, true);
hub.admin = {toggle, get open() { return !panel.hidden }};
