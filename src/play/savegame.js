import { hub } from '../core/hub.js';
import { onRun, run, writeRun } from '../core/save.js';

// Saves the run every few seconds and picks it up on the next visit: place,
// money, health, hour and weather. The player always comes back in a car on
// the nearest street, so a save can never leave them stuck.
const KINDS = ['despejado', 'levante', 'poniente', 'lluvia'];
const num = Number.isFinite;
let skyBack = false, moneyBack = false, written = '';

const settled = () => num(run.x) && num(run.z) && hub.insideWorld(run.x, run.z);
if (settled()) hub.spawn(run.x, run.z, num(run.a) ? run.a : undefined);

function restore() {
  // The sky and the shops load after this module.
  if (!skyBack && hub.clock && hub.setHour) {
    skyBack = true;
    if (KINDS.includes(run.w)) hub.setWeather(run.w, true);
    if (num(run.h)) hub.setHour(run.h, true)
  }
  if (!moneyBack && hub.action && hub.police) {
    moneyBack = true;
    if (num(run.m)) hub.action.cash = Math.max(0, run.m);
    if (num(run.v)) hub.police.hp = Math.min(100, Math.max(10, run.v))
  }
}
// `idle`: by the clock. In a menu only the hour would change, and it is not
// worth writing.
function save(idle) {
  if (idle === true && (document.hidden || hub.mode)) return;
  if (hub.cinema?.on || document.body.hasAttribute('data-loading')) return;
  if (!hub.action?.interior.position && !hub.flight) {
    const p = hub.walker || hub;
    run.x = Math.round(p.x); run.z = Math.round(p.z);
    run.a = +(hub.walker ? hub.walker.yaw : hub.angle).toFixed(2)
  }
  if (hub.armoury) run.g = hub.armoury.pack();
  if (moneyBack) { run.m = hub.action.cash; run.v = Math.round(hub.police.hp) }
  if (skyBack) { run.h = +hub.clock.hour.toFixed(2); run.w = hub.weather.kind }
  // For the list of the title screen: where, when and how long played.
  run.l = hub.near?.s?.name || run.l; run.t = Math.round(Date.now() / 1000); run.p = Math.round(played / 60);
  const text = JSON.stringify(run);
  if (text !== written) { written = text; writeRun(run) }
}

let waiting = 0;
const resume = () => { clearInterval(waiting); waiting = setInterval(() => { restore(); if (skyBack && moneyBack) clearInterval(waiting) }, 200) };
resume();
// Another run was chosen on the title screen, or a new one.
onRun(() => {
  skyBack = moneyBack = false; written = ''; played = (run.p || 0) * 60;
  if (hub.action) hub.action.cash = 0;
  if (hub.police) hub.police.hp = 100;
  if (hub.clock && hub.setHour) { hub.setWeather('despejado', true); hub.setHour(18.5, true) }
  restore(); resume();
  if (settled()) hub.spawn(run.x, run.z, num(run.a) ? run.a : undefined);
  else hub.spawn()
});
let played = (run.p || 0) * 60;
setInterval(() => { if (!hub.mode && !document.hidden && !document.body.hasAttribute('data-loading')) played += 4 }, 4000);
setInterval(() => save(true), 4000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save() });

document.getElementById('leave').onclick = () => { save(); location.reload() };

hub.saveRun = save;
export { save };
