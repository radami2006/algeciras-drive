import { hub } from '../core/hub.js';
import { $ } from '../core/network.js';
import { clearRun, run, writeRun } from '../core/save.js';

// Saves the run every few seconds and picks it up on the next visit: place,
// money, health, hour and weather. The player always comes back in a car on
// the nearest street, so a save can never leave them stuck.
const KINDS = ['despejado', 'levante', 'poniente', 'lluvia'];
const num = Number.isFinite;
let skyBack = false, moneyBack = false, off = false, written = '';

if (num(run.x) && num(run.z) && hub.insideWorld(run.x, run.z)) hub.spawn(run.x, run.z, num(run.a) ? run.a : undefined);

function restore() {
  // The sky and the shops load after this module, and never load in 2D.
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
function save() {
  if (off || document.body.hasAttribute('data-loading')) return;
  if (!hub.action?.interior.position && !hub.flight) {
    const p = hub.walker || hub;
    run.x = Math.round(p.x); run.z = Math.round(p.z);
    run.a = +(hub.walker ? hub.walker.yaw : hub.angle).toFixed(2)
  }
  if (hub.armoury) run.g = hub.armoury.pack();
  if (moneyBack) { run.m = hub.action.cash; run.v = Math.round(hub.police.hp) }
  if (skyBack) { run.h = +hub.clock.hour.toFixed(2); run.w = hub.weather.kind }
  const text = JSON.stringify(run);
  if (text !== written) { written = text; writeRun(run) }
}

const waiting = setInterval(() => { restore(); if (skyBack && moneyBack) clearInterval(waiting) }, 200);
setInterval(save, 4000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save() });

// Two clicks, so a stray one never wipes the run.
const wipe = $('wipe'), label = wipe.textContent;
let armed = 0;
wipe.onclick = () => {
  if (!armed) {
    wipe.textContent = 'Pulsa otra vez para borrarla';
    armed = setTimeout(() => { armed = 0; wipe.textContent = label }, 3000);
    return
  }
  off = true;
  clearRun();
  location.reload()
};

hub.saveRun = save;
export { save };
