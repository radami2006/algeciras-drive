import { hub } from '../core/hub.js';
import { MODS, WEAPONS } from '../core/weapons.js';
import { armoury } from './armoury.js';
import { gunPicture } from '../scene/gunmodels.js';
import { bars } from '../scene/gunplay.js';
import { dry, reloadSnd, till } from '../scene/sfx.js';

// What the gun shops sell: districts/comercios.js builds the fronts and leaves
// their doors in hub.gunshops, play/gunrooms.js furnishes them, and the counter
// inside opens this menu.
const VEST = 600, $ = id => document.getElementById(id);
const shops = hub.gunshops ||= [];
let chosen = 1;
const euros = n => n.toLocaleString('es-ES') + ' €';

function pay(price, act) {
  if (hub.action.cash < price) { dry(); hub.street?.serve('poor'); hub.teleportNotice('No te llega: faltan ' + euros(price - hub.action.cash)); return }
  hub.action.cash -= price; till(); act(); hub.street?.serve('buy'); paint(); return true
}
// The next thing to buy of weapon i, for whoever holds it in the shop: the
// weapon itself, then its ammunition. No act when there is nothing to sell.
function offer(i) {
  const w = WEAPONS[i], sell = (text, price, act) => ({ text, price, act: () => pay(price, act) });
  if (!armoury.has(i) && !w.thrown) return { ...sell('Comprar ' + w.name.toLowerCase(), w.price, () => { own(i); reloadSnd(.8) }), fresh: true };
  if (!w.keep) return { text: 'Ya la tienes' };
  if (armoury.spare[i] >= w.keep) return { text: w.thrown ? 'No caben más' : 'Munición llena' };
  return w.thrown ? sell('Comprar una', w.price, () => armoury.supply(i, 1)) : sell(w.lot === 1 ? 'Un cohete' : w.lot + ' balas', w.box, () => armoury.supply(i, w.lot))
}
const own = i => { if (WEAPONS[i].keep) armoury.give(i, WEAPONS[i].lot); else armoury.owned[i] = true };
function button(label, price, act, off = '') {
  const b = document.createElement('button');
  b.innerHTML = '<span></span><b></b>'; b.firstChild.textContent = label; b.lastChild.textContent = off || euros(price);
  b.disabled = !!off; b.classList.toggle('dear', !off && hub.action.cash < price);
  b.onclick = () => pay(price, act);
  return b
}
function paint() {
  if ($('shop').hidden) return;
  $('shopCash').textContent = euros(hub.action.cash);
  const list = $('shopList'); list.replaceChildren();
  WEAPONS.forEach((w, i) => {
    if (!w.price) return;
    const b = document.createElement('button'), mine = armoury.has(i);
    b.innerHTML = '<img alt=""><span></span><small></small>';
    b.children[0].src = gunPicture(i, armoury.mods[i], {w: 220, h: 92}); b.children[1].textContent = w.name;
    b.children[2].textContent = w.thrown ? mine ? 'Llevas ' + armoury.total(i) : euros(w.price) : mine ? w.keep ? 'Tuya · ' + armoury.total(i) + ' balas' : 'Tuya' : euros(w.price);
    b.setAttribute('aria-pressed', i === chosen); b.onclick = () => { chosen = i; paint() };
    list.append(b)
  });
  const w = WEAPONS[chosen], mine = armoury.has(chosen), box = $('shopBuy');
  $('shopPic').src = gunPicture(chosen, armoury.mods[chosen], {w: 760, h: 300}); $('shopName').textContent = w.name; $('shopKind').textContent = w.kind;
  $('shopRates').innerHTML = bars(w);
  box.replaceChildren();
  const full = armoury.spare[chosen] >= w.keep;
  if (w.thrown) box.append(button('Comprar una', w.price, () => armoury.supply(chosen, 1), full ? 'No caben más' : ''));
  else if (!mine) box.append(button('Comprar ' + w.name.toLowerCase(), w.price, () => { own(chosen); reloadSnd(.8) }));
  else if (w.keep) {
    const lots = Math.ceil((w.keep - armoury.spare[chosen]) / w.lot);
    box.append(button(w.lot === 1 ? 'Un cohete' : w.lot + ' balas', w.box, () => armoury.supply(chosen, w.lot), full ? 'Lleno' : ''));
    if (lots > 1) box.append(button('Llenar la munición', lots * w.box, () => armoury.supply(chosen, 999)))
  }
  for (const m of w.mods || []) box.append(button(MODS[m].name + ' · ' + MODS[m].note, MODS[m].price, () => { armoury.fit(chosen, m); reloadSnd(.5) }, armoury.mods[chosen] & m ? 'Puesto' : mine ? '' : 'Compra antes el arma'));
  const v = $('shopVest'); v.replaceChildren(button('Chaleco antibalas', VEST, () => { armoury.vest = 100 }, armoury.vest >= 100 ? 'Puesto' : ''))
}
function openShop(s) { $('shopTitle').textContent = s.name; hub.openMenu('shop'); paint() }
hub.openShop = openShop;
// Doors on the radar and the chart.
hub.shopMarks = (c, scale, big, px, pz) => {
  const s = (big ? 11 : 15) / scale;
  for (const g of shops) {
    if (!big && Math.hypot(g.x - px, g.z - pz) * scale > 190) continue;
    c.save(); c.translate(g.x, g.z); if (!big) c.rotate(hub.radarYaw || 0);
    c.fillStyle = '#0c2a31'; c.fillRect(-s, -s, 2 * s, 2 * s); c.fillStyle = '#57f2cc'; c.scale(s / 10, s / 10);
    c.beginPath(); c.moveTo(-7, -5); c.lineTo(7, -5); c.lineTo(7, -1); c.lineTo(1, -1); c.lineTo(0, 2); c.lineTo(-3, 2); c.lineTo(-4, 6); c.lineTo(-8, 6); c.lineTo(-6, -1); c.lineTo(-7, -1); c.fill(); c.restore()
  }
};
export { euros, offer, openShop };
