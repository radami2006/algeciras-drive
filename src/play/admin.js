import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { streetKinds } from '../scene/streetcars.js';
import { loosen } from '../scene/traffic.js';

// F2: an admin panel to put any vehicle in front of the player (empty, to
// take with F), set the wanted level, heal and turn on god mode.
const NAMES = {saloon: 'Berlina', compact: 'Compacto', sports: 'Deportivo', crossover: 'Crossover', pickup: 'Pickup', hatchback: 'Hatchback',
  taxi: 'Taxi', police: 'Policía Local', nacional: 'Policía Nacional', guardia: 'Guardia Civil', delivery: 'Furgoneta reparto', van: 'Furgoneta', ambulance: 'Ambulancia'};
const UNITS = [['patrol', 'Patrulla'], ['swat', 'Blindado policial'], ['jeep', 'Todoterreno del Ejército'], ['tank', 'Tanque'], ['heli', 'Helicóptero policial'],
  ['gunship', 'Helicóptero artillado']];
const PAINTS = [0xb3191f, 0x1f4e9a, 0xf2f2ef, 0x1c1f24, 0xe0b21a, 0x2f5d3a, 0xd46a1c];

const panel = document.createElement('div');
panel.hidden = true;
panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:20;background:#0b2433f2;color:#fff;border:1px solid #ffffff44;' +
  'border-radius:14px;padding:16px 18px;font:600 14px Barlow,sans-serif;max-width:min(92vw,640px);max-height:86vh;overflow:auto;box-shadow:0 10px 40px #0008';
document.body.append(panel);
const section = title => {
  const h = document.createElement('div');
  h.textContent = title;
  h.style.cssText = 'margin:12px 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#9fd8ff';
  panel.append(h);
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  panel.append(row);
  return row
};
const button = (row, label, act) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.style.cssText = 'background:#ffffff18;color:#fff;border:1px solid #ffffff33;border-radius:8px;padding:6px 10px;font:600 13px Barlow,sans-serif;cursor:pointer';
  b.onmouseenter = () => b.style.background = '#ffffff30';
  b.onmouseleave = () => b.style.background = '#ffffff18';
  b.onclick = e => { e.stopPropagation(); act(b) };
  row.append(b);
  return b
};
const title = document.createElement('div');
title.innerHTML = '<b style="font-size:18px">Panel de administración</b> <span style="opacity:.6;font-size:12px">F2 o Esc para cerrar</span>';
panel.append(title);

// A free spot about 7 m in front of the player, facing across their way.
function ahead() {
  const w = hub.walker, yaw = w ? w.yaw : hub.angle;
  const x0 = w ? w.x : hub.x, z0 = w ? w.z : hub.z;
  for (const d of [7, 10, 5, 13]) {
    const x = x0 + Math.sin(yaw) * d, z = z0 - Math.cos(yaw) * d;
    if (!insideBuilding(x, z, elevation(x, z) + 1)) return {x, z, a: yaw + Math.PI / 2}
  }
  return {x: x0 + Math.sin(yaw) * 7, z: z0 - Math.cos(yaw) * 7, a: yaw + Math.PI / 2}
}
const cars = section('Coches');
streetKinds.forEach((kind, i) => button(cars, NAMES[kind.name] || kind.name, () => {
  if (!kind.batch) return hub.teleportNotice('Modelo cargando…');
  const at = ahead(), paint = kind.fixed && kind.livery ? kind.livery.getHex() : PAINTS[Math.floor(Math.random() * PAINTS.length)];
  // An empty car: a loose body, which nobody drives.
  loosen(i, paint, at.x, at.z, at.a).knocked = 1e9;
  hub.teleportNotice(NAMES[kind.name] + ' listo');
  hub.invalidate()
}));
const units = section('Policía y ejército');
for (const [type, name] of UNITS) button(units, name, () => {
  const at = ahead();
  hub.police?.park(type, at.x, at.z, at.a);
  hub.teleportNotice(name + ' listo');
  hub.invalidate()
});
const wanted = section('Nivel de búsqueda');
for (let n = 0; n <= 7; n++) button(wanted, n ? n + ' ★' : 'Sin estrellas', () => hub.police?.setStars(n));
const player = section('Jugador');
button(player, 'Curar', () => { if (hub.police) hub.police.hp = 100 });
button(player, 'Todas las armas', () => { hub.armoury?.everything(); hub.teleportNotice('Arsenal completo') });
button(player, '+10.000 €', () => { if (hub.action) hub.action.cash += 10000 });
const god = button(player, 'Modo dios: no', b => {
  hub.police.god = !hub.police.god;
  b.textContent = 'Modo dios: ' + (hub.police.god ? 'sí' : 'no')
});

function toggle(open = panel.hidden) {
  panel.hidden = !open;
  if (open) { hub.releaseMouse?.(); god.textContent = 'Modo dios: ' + (hub.police?.god ? 'sí' : 'no') }
}
window.addEventListener('keydown', e => {
  if (e.key === 'F2') { e.preventDefault(); if (!hub.flat) toggle() }
  else if (e.key === 'Escape' && !panel.hidden) toggle(false)
}, true);
hub.admin = {toggle, get open() { return !panel.hidden }};
