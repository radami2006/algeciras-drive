import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { PI, atan2, cos, hypot, sin } from '../core/network.js';
import { insideBuilding, overWater, stopsShot } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { scene } from './world.js';
import * as sound from './sfx.js';
import { GROUPS, MODS, WEAPONS } from '../core/weapons.js';
import { armoury } from '../play/armoury.js';
import { gunMesh, gunPicture, setGun } from './gunmodels.js';
import { holdView, setView, viewInfo, viewMuzzle, viewShown } from './viewmodel.js';
import * as fxs from './shotfx.js';
import { updateBombs } from './bombs.js';
import { inBridge } from './overheads.js';
import { cry, everyone, flee, knock, topple } from './pedestrians.js';
import { carsNear, carAt, ownCar, rayCar, shootCar, damageCar, blastCars, updateWrecks } from './wrecks.js';

// Shooting: which weapon is out, its ammunition, recoil and spread, where
// each round goes and what it leaves behind, and the wheel to choose one.
const {boom, launch, impact, thud, whoosh, dry, tick, beep, detClick, switchClick, aimClick} = sound;
const {flashAt, streakAt, strike} = fxs, V = new THREE.Vector3(), U = new THREE.Vector3();
const N = WEAPONS.length, {rounds, spare, mods, magOf} = armoury;
// The game starts in the car with the gun put away (fists); getting out
// brings back the weapon last carried on foot.
let weapon = 0, footWeapon = 1, onFoot = false, held = false, hud, hudT = 0, shake = 0;
hub.weapon = weapon;
// loading: seconds left of the reload, drawT: until the weapon is up,
// climb: how much of the recoil is still to come back down, rise and swing:
// what the last shot has still to push, wish: a click that came a little
// early, volley: rounds left of a burst, racked: the magazine was empty.
let rise = 0, swing = 0, seen = 0, wish = 0, volley = 0, volleyT = 0, racked = false, sway = 0;
// The jolt of the picture: a spring for the nod and one for the tilt.
const jolt = [0, 0], tilt = [0, 0];
let loading = 0, loadFor = 1, drawT = 0, bloom = 0, climb = 0, streak = 0, sinceShot = 9, hitT = 0, hitMark, shotT = 0, shotLoud = 0, cool = 0, clock = 0;
hub.gunKick = 0;
// The eye never holds still: the walking camera adds this to its angles.
hub.aimSway = {x: 0, y: 0};

const canArm = () => !hub.flight && !!(hub.walker || hub.car);
const FROM_CAR = i => ['pistol', 'smg', 'throw', 'fist'].includes(WEAPONS[i].pose);
const usable = i => armoury.has(i) && (!!hub.walker || FROM_CAR(i));
const aiming = () => !!hub.walker?.aiming && !WEAPONS[weapon].melee && !WEAPONS[weapon].thrown;
// How far away the last shot can be heard, while it still rings.
const shotLit = () => shotT > 0 ? shotLoud : 0;

function reload() {
  const w = WEAPONS[weapon];
  if (vehicleGun() || !w.mag || loading > 0 || rounds[weapon] >= magOf(weapon) || !canArm()) return;
  if (!spare[weapon]) { if (!rounds[weapon]) spent(); return }
  loading = loadFor = w.load; held = false; volley = 0; racked = !rounds[weapon];
  if (w.shells) sound.shellIn(); else if (!w.thrown) sound.handle({drum: 'drum', break: 'break'}[act()] || (w.id === 'lmg' ? 'belt' : 'mag'), w.load, racked)
}
// Nothing left at all: back to whatever still has rounds.
function spent() {
  if (WEAPONS[weapon].thrown) return selectWeapon([4, 12, 13, 2, 1, 3, 10, 11].find(i => usable(i) && armoury.total(i)) ?? 0);
  hub.teleportNotice?.('Sin munición · Hay armerías en el mapa')
}
function loaded() {
  const w = WEAPONS[weapon], n = w.shells ? 1 : Math.min(spare[weapon], magOf(weapon) - rounds[weapon]);
  rounds[weapon] += n; spare[weapon] -= n; loading = 0; hudT = .4;
  if (w.shells && rounds[weapon] < magOf(weapon) && spare[weapon]) { loading = loadFor = w.load; sound.shellIn() }
}
const act = () => viewInfo(weapon, mods[weapon]).act;
hub.reload = reload;
hub.trigger = on => trigger(on);
hub.selectWeapon = i => selectWeapon(i);
hub.ammo = () => ({left: rounds[weapon], mag: magOf(weapon), spare: spare[weapon], loading});
// How far the reload has got, for whoever draws the hands: 0 when idle.
const reloading = () => loading > 0 ? 1 - loading / loadFor : 0;
hub.gunState = () => ({weapon, mods: mods[weapon], reload: reloading(), draw: drawT > 0 ? drawT / (WEAPONS[weapon].draw || .3) : 0, kick: hub.gunKick, since: sinceShot, empty: !!WEAPONS[weapon].mag && !rounds[weapon], racked});

// The pictures of the wheel are drawn one by one in idle time: all together, the
// first time it opens, the game would stop for a moment.
const WHEEL = {w: 248, h: 108, ink: '#f4ecdb'}, CENTRE = {w: 400, h: 170, ink: '#f4ecdb'}, drawnAhead = new Set();
let drawingAhead = false;
function gunsAhead() {
  if (drawingAhead) return;
  drawingAhead = true;
  const idle = globalThis.requestIdleCallback ? f => requestIdleCallback(f) : f => setTimeout(f, 60);
  const step = () => {
    for (const kind of KINDS) for (const i of [kind[0], ...kind.filter(usable)]) for (const size of [WHEEL, CENTRE]) {
      const id = i + ' ' + mods[i] + ' ' + size.w;
      if (drawnAhead.has(id)) continue;
      drawnAhead.add(id);
      gunPicture(i, mods[i], size);
      return idle(step)
    }
    drawingAhead = false
  };
  idle(step)
}
hub.gunsAhead = gunsAhead;
let hudText = '';
function gunHud(dt, on) {
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'weaponName';
    hud.innerHTML = '<img alt=""><b></b><i></i><span></span><em></em>';
    document.body.appendChild(hud)
  }
  hud.hidden = !on;
  const own = vehicleGun(), w = gun(), bare = !!own || !w.mag, count = bare ? '' : w.thrown ? String(armoury.total(weapon)) : String(rounds[weapon]);
  const text = [w.name, count, spare[weapon], weapon, mods[weapon], loading > 0].join();
  if (hudText !== text) {
    hudText = text;
    gunsAhead();
    hud.children[0].hidden = !!own || !!w.melee;
    if (!hud.children[0].hidden) hud.children[0].src = gunPicture(weapon, mods[weapon], {w: 190, h: 76, ink: '#f4ecdb'});
    hud.children[1].textContent = count;
    hud.children[2].textContent = bare || w.thrown ? '' : spare[weapon];
    hud.children[3].textContent = loading > 0 && !w.thrown ? 'Recargando' : w.name;
    hud.classList.toggle('low', !bare && !w.thrown && loading <= 0 && rounds[weapon] <= magOf(weapon) * .25);
    hud.classList.toggle('bare', bare)
  }
  hud.children[4].style.transform = 'scaleX(' + (loading > 0 && !w.thrown ? reloading() : 0) + ')';
  if (hudT > 0) hudT -= dt;
  hud.classList.toggle('fresh', hudT > 0 || loading > 0)
}
// The mark over the crosshair when a shot lands: thin for a hit, wide and
// yellow in the head, red and heavy for a kill.
function landed(kill, head) {
  // Whoever it is, the hit is told once per shot, the best news of it.
  hitMark ??= document.getElementById('hit');
  hitMark.classList.toggle('kill', kill); hitMark.classList.toggle('head', head);
  hitMark.classList.remove('on'); void hitMark.getBoundingClientRect(); hitMark.classList.add('on');
  hitT = kill ? .45 : .3; tick(kill, head)
}
// Who holds the gun: the walker, or the driver leaning out of the car
// (drive-by). In the car the fists mean the gun is put away.
const carGun = {x: 0, y: 0, z: 0, track: null, pitch: 0, yaw: 0, aimK: 0, car: true};
// In a police or army vehicle the trigger fires the vehicle's own weapon,
// whatever is in the weapon wheel.
const VEHICLE_GUNS = {
  swat: {...WEAPONS[4], name: 'Ametralladora', cool: .09},
  jeep: {...WEAPONS[4], name: 'Ametralladora pesada', dmg: 20, cool: .12, push: 5},
  heli: {...WEAPONS[4], name: 'Ametralladora', dmg: 16, cool: .08, range: 150},
  gunship: {name: 'Cohetes', cool: .45, rocket: true, R: 8, kick: .02},
  tank: {name: 'Cañón', cool: 1.4, rocket: true, R: 11, power: 500, kick: .05},
  patrullera: {...WEAPONS[4], name: 'Ametralladora', dmg: 16, cool: .1, range: 180},
  // Fixed along the nose (craft.kind.nose). alt: what the right button fires.
  caza: {...WEAPONS[4], name: 'Cañón', dmg: 34, cool: .05, range: 700, spread: .006, kick: .003,
    alt: {name: 'Misil', cool: 1.6, rocket: true, R: 10, power: 420, kick: .02, speed: 260, reach: 1600, seek: true}}
};
let other = null, altCool = 0;
const vehicleGun = () => !hub.walker && (other || VEHICLE_GUNS[hub.vehicleType]);
hub.altFire = () => {
  const alt = !hub.walker && VEHICLE_GUNS[hub.vehicleType]?.alt;
  if (!alt || clock < altCool) return;
  const was = cool;
  altCool = clock + alt.cool; other = alt; cool = 0;
  fire();
  other = null; cool = was
};
const gun = () => vehicleGun() || WEAPONS[weapon];
const carArmed = () => !hub.walker && canArm() && !gun().melee;
function shooter() {
  if (hub.walker) return hub.walker;
  if (!canArm()) return null;
  carGun.x = hub.x; carGun.z = hub.z; carGun.track = hub.carPassage || null;
  carGun.y = hub.car.position.y;
  return carGun
}
// From the car the shot goes where the camera looks (no aim assist): a ray
// from the camera, a little above its axis since the chase camera looks
// down at the car. Look up (mouse) to hit helicopters.
const aimFrom = new THREE.Vector3(), aimDir = new THREE.Vector3();
function carAim() {
  const cam = hub.camera;
  // Guns fixed in the nose shoot where the aircraft points.
  if (hub.craft?.kind.nose) {
    aimDir.set(0, 0, -1).applyQuaternion(hub.car.quaternion);
    aimFrom.copy(hub.car.position).addScaledVector(aimDir, 9); aimFrom.y += 1.6;
    return
  }
  cam.getWorldDirection(aimDir);
  aimDir.y += .12; aimDir.normalize();
  aimFrom.copy(cam.position)
}
const crossAt = new THREE.Vector3();
let carMuzzle = null;
// How far a shot can stray now, as the width of the cone in radians.
function strayNow(w, p) {
  if (w.spread === undefined) return .012;
  const k = p?.aimK || 0, aimed = (w.aimed ?? .38) * (mods[weapon] & 8 && !vehicleGun() ? .7 : 1);
  // A heavy gun settles as it fires, as long as its feet are planted.
  const steady = w.steady ? (1 - .5 * Math.min(1, streak / 10)) * (p?.moving ? 1.3 : 1) : 1;
  return w.spread * steady * (1 + 1.6 * (hub.gale || 0)) * (1 + (aimed - 1) * k) * (p?.air ? 2.6 : p?.moving ? 1.55 : p?.crouch ? .7 : 1) + bloom * (1 - .45 * k)
}
function openCross(cross) {
  const w = gun(), cam = hub.camera;
  if (!cam) return;
  const px = Math.tan(strayNow(w, hub.walker) / 2) / Math.tan(cam.fov * PI / 360) * cam.zoom * innerHeight / 2;
  cross.style.setProperty('--gap', Math.min(110, w.melee || w.thrown ? 0 : 3 + px).toFixed(1) + 'px');
  cross.classList.toggle('dot', !!w.melee || !!w.thrown);
  cross.classList.toggle('ring', w.pellets > 1);
  // Down the sights of the first person the sights themselves do the job.
  cross.classList.toggle('away', !!hub.walker && viewShown() && (hub.walker.aimK || 0) > .5 && !w.melee && !w.thrown || loading > 0 && !w.thrown)
}
function aimCross(cross, w) {
  if (!!w !== onFoot) {
    onFoot = !!w;
    if (!onFoot) { footWeapon = weapon || footWeapon; weapon = 0 }
    else if (!weapon) weapon = armoury.has(footWeapon) ? footWeapon : 0;
    hub.weapon = weapon; held = false; loading = 0
  }
  hub.driveBy = 0;
  if (!cross) return;
  const armed = !w && carArmed() && !!hub.camera && !!hub.aimFromSeat;
  if (!armed) carMuzzle = hub.aimFromSeat?.(null);
  if (w || armed) openCross(cross);
  if (w) { cross.hidden = false; cross.style.left = cross.style.top = ''; return }
  if (!armed) { cross.hidden = true; return }
  carAim();
  carMuzzle = vehicleGun() ? hub.aimFromSeat(null) : hub.aimFromSeat(aimDir, weapon);
  // Which window the arm is out of: the camera moves over that shoulder.
  hub.driveBy = aimDir.x * cos(hub.angle) + aimDir.z * sin(hub.angle) > .2 ? 1 : -1;
  crossAt.copy(aimFrom).addScaledVector(aimDir, hub.craft?.kind.nose ? 350 : 30).project(hub.camera);
  cross.hidden = crossAt.z > 1;
  cross.style.left = ((crossAt.x + 1) / 2 * innerWidth) + 'px';
  cross.style.top = ((1 - crossAt.y) / 2 * innerHeight) + 'px'
}
function selectWeapon(i) {
  if (!canArm()) return;
  i = ((i % N) + N) % N;
  if (i === weapon) return;
  if (!usable(i)) { dry(); return }
  weapon = i; held = false; loading = 0; bloom = 0; volley = wish = 0; racked = false; lastOf[WEAPONS[i].group] = i;
  drawT = WEAPONS[i].draw || .3;
  hub.weapon = weapon;
  hudT = 1.6;
  if (i===0) whoosh(); else if (WEAPONS[i].pose==='long') sound.pump(.02,.09); else switchClick()
}
// Weapons go by their sort: the wheel has a slice for each and the number keys
// one each; asking again for the same sort moves on to the next of its kind.
const KINDS = GROUPS.map((_, g) => WEAPONS.map((w, i) => i).filter(i => WEAPONS[i].group === g)), ORDER = KINDS.flat(), lastOf = KINDS.map(k => k[0]);
const ofKind = (g, i = lastOf[g]) => usable(i) ? i : KINDS[g].find(usable) ?? KINDS[g][0];
function nextOf(g, from, dir = 1) { const k = KINDS[g]; for (let n = 1; n <= k.length; n++) { const i = k[((k.indexOf(from) + dir * n) % k.length + k.length) % k.length]; if (usable(i)) return i } return from }
function selectGroup(g) { if (KINDS[g]) selectWeapon(WEAPONS[weapon].group === g ? nextOf(g, weapon) : ofKind(g)) }
function cycleWeapon(dir = 1) {
  const at = ORDER.indexOf(weapon);
  for (let k = 1; k < N; k++) { const i = ORDER[(at + dir * k + N * k) % N]; if (usable(i)) return selectWeapon(i) }
}

// ---- weapon wheel: hold Tab, move the mouse towards a segment, release ----
// A slice for each sort of weapon, with the model of the one that would come
// out; the mouse wheel or a click moves on to the next of the same sort, and
// the dots under it say how many there are.
const G = KINDS.length;
let wheel, wheelSeg, wheelMid, wheelSel = 0, wheelX = 0, wheelY = 0, tabTimer = 0, tabDown = false;
const RATES = [['Daño', w => w.rocket || w.grenade || w.sticky || w.lob === 'shell' ? 1 : w.lob ? w.lob === 'fire' ? .7 : .03 : w.shock ? .08 : Math.sqrt((w.dmg || 0) * (w.pellets || 1) / 90)], ['Cadencia', w => Math.min(1, .115 * (w.burst || 1) / w.cool + .06)],
  ['Alcance', w => w.melee ? .03 : w.thrown ? .2 : w.rocket ? .6 : Math.sqrt(w.range / 320)], ['Precisión', w => w.melee ? .9 : w.spread === undefined ? .4 : Math.max(.12, 1 - w.spread * (w.aimed ?? .38) * 28)]];
const bars = w => RATES.map(([name, f]) => '<i><small>' + name + '</small><u style="--k:' + Math.min(1, f(w)).toFixed(2) + '"></u></i>').join('');
function buildWheel() {
  wheel = document.createElement('div');
  wheel.id = 'wheel';
  const C = 300, R = 292, r = 152, a = 2 * PI / G, f = (rad, ang) => (C + rad * sin(ang)).toFixed(1) + ' ' + (C - rad * cos(ang)).toFixed(1);
  let svg = '<svg viewBox="0 0 600 600">';
  for (let i = 0; i < G; i++) {
    const a0 = (i - .5) * a + .012, a1 = (i + .5) * a - .012, m = 226, x = C + m * sin(i * a), y = C - m * cos(i * a);
    svg += '<g class="seg"><path d="M' + f(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + f(R, a1) + ' L' + f(r, a1) + ' A' + r + ' ' + r + ' 0 0 0 ' + f(r, a0) + 'Z"/>' +
      '<path class="edge" d="M' + f(r, a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + f(r, a1) + '"/>' +
      '<image x="' + (x - 62).toFixed(1) + '" y="' + (y - 34).toFixed(1) + '" width="124" height="54"/><text x="' + x.toFixed(1) + '" y="' + (y + 36).toFixed(1) + '"></text><g class="dots"></g></g>'
  }
  wheel.innerHTML = svg + '</svg><div class="mid"><img alt=""><b></b><small></small><strong></strong><div class="rates"></div><span></span></div>';
  wheelSeg = [...wheel.querySelectorAll('.seg')];
  wheelMid = wheel.querySelector('.mid');
  document.body.appendChild(wheel)
}
let wheelPick = [];
function wheelFill() {
  wheelSeg.forEach((s, g) => {
    const i = wheelPick[g], w = WEAPONS[i], own = usable(i), mine = KINDS[g].filter(usable), t = s.children[3], x = +t.getAttribute('x'), y = +t.getAttribute('y');
    s.children[2].setAttribute('href', gunPicture(i, mods[i], WHEEL));
    s.classList.toggle('none', !own);
    t.textContent = !own || w.melee ? '' : w.thrown ? '×' + armoury.total(i) : rounds[i] + ' / ' + spare[i];
    s.children[4].innerHTML = mine.length < 2 ? '' : mine.map((m, k) => '<circle cx="' + (x + (k - (mine.length - 1) / 2) * 11).toFixed(1) + '" cy="' + (y + 10) + '" r="3" fill="#f4ecdb" opacity="' + (m === i ? 1 : .32) + '"/>').join('')
  })
}
function wheelPaint() {
  const i = wheelPick[wheelSel];
  wheelSeg.forEach((s, g) => { s.classList.toggle('pick', g === wheelSel); s.classList.toggle('held', g === WEAPONS[weapon].group) });
  const w = WEAPONS[i], own = usable(i), [img, name, kind, ammo, rates, extra] = wheelMid.children;
  img.src = gunPicture(i, mods[i], CENTRE);
  name.textContent = w.name; kind.textContent = w.kind;
  ammo.textContent = !own ? armoury.has(i) ? 'No se puede usar desde el coche' : w.thrown ? 'No te quedan' : 'No la tienes' : w.melee ? '' : w.thrown ? 'Quedan ' + armoury.total(i) : rounds[i] + ' + ' + spare[i] + ' de reserva';
  rates.innerHTML = bars(w);
  extra.textContent = Object.keys(MODS).filter(m => mods[i] & m).map(m => MODS[m].name).join(' · ');
  wheelMid.classList.toggle('none', !own)
}
function wheelStep(dir = 1) {
  if (!hub.wheel) return;
  const i = nextOf(wheelSel, wheelPick[wheelSel], dir); if (i === wheelPick[wheelSel]) return;
  wheelPick[wheelSel] = i; wheelFill(); wheelPaint(); sound.notch()
}
function openWheel() {
  if (!canArm() || hub.wheel) return;
  if (!wheel) buildWheel();
  wheelSel = WEAPONS[weapon].group; wheelPick = KINDS.map((_, g) => g === wheelSel ? weapon : ofKind(g));
  wheelX = sin(wheelSel * 2 * PI / G) * 70; wheelY = -cos(wheelSel * 2 * PI / G) * 70;
  hub.wheel = true; held = false;
  wheel.classList.add('on');
  wheelFill(); wheelPaint()
}
function closeWheel(apply) {
  if (!hub.wheel) return;
  hub.wheel = false;
  wheel.classList.remove('on');
  if (apply) selectWeapon(wheelPick[wheelSel])
}
function wheelMove(dx, dy) {
  wheelX += dx; wheelY += dy;
  const l = hypot(wheelX, wheelY);
  if (l > 130) { wheelX *= 130 / l; wheelY *= 130 / l }
  if (l < 25) return;
  const ang = (atan2(wheelX, -wheelY) + 2 * PI) % (2 * PI), i = Math.round(ang / (2 * PI / G)) % G;
  if (i !== wheelSel) { wheelSel = i; wheelPaint(); sound.notch() }
}
// Tab down starts a timer; past 160 ms the wheel opens, otherwise a tap on
// release cycles to the next weapon.
function wheelKey(down) {
  if (down) {
    if (tabDown) return;
    tabDown = true;
    tabTimer = setTimeout(openWheel, 160)
  } else {
    if (!tabDown) return;
    tabDown = false; clearTimeout(tabTimer);
    if (hub.wheel) closeWheel(true); else cycleWeapon()
  }
}

// Scope overlay + zoom for weapons with a zoom FOV.
let scope, zFov, zBase = 63;
function zoomStep(dt, w) {
  const cam = hub.camera, wp = WEAPONS[weapon];
  if (!cam) return;
  if (zFov === undefined || Math.abs(cam.fov - zFov) > 1e-3) zBase = cam.fov;
  const on = !!(w && w.aiming && wp.zoom && loading <= 0), sight = !!(w && w.aiming && loading <= 0 && !wp.zoom && !wp.melee && !wp.thrown), close = Math.min(wp.near ?? .86, mods[weapon] & 8 ? .66 : 1);
  const want = on ? wp.zoom : sight ? zBase * close : zBase;
  if (Math.abs(cam.fov - want) > .02) { cam.fov += (want - cam.fov) * (1 - Math.exp(-dt * (wp.ads || 12) * 1.3)); cam.updateProjectionMatrix() }
  zFov = cam.fov;
  if (!scope && on) { scope = document.createElement('div'); scope.id = 'scope'; document.body.appendChild(scope) }
  hub.scoped = on && zBase - cam.fov > (zBase - wp.zoom) * .7;
  if (scope) scope.hidden = !hub.scoped;
  // Breathing moves a long scope; crouching steadies it.
  const s = hub.scoped ? (w.crouch ? .0011 : w.moving ? .006 : .0026) : 0;
  hub.aimSway.x = s * (sin(clock * 1.1) + .5 * sin(clock * 2.7)); hub.aimSway.y = s * .8 * (sin(clock * .83 + 1) + .4 * sin(clock * 2.1));
  if (shake > 0) { shake = Math.max(0, shake - dt); const k = .022 * Math.min(1, shake * 3); hub.aimSway.x += k * sin(clock * 71); hub.aimSway.y += k * sin(clock * 53 + 1) }
  hub.aimSway.y += jolt[0]
}

// A spring that overshoots a little and settles; exact enough at any rate.
function spring(q, k, c, dt) { for (let left = dt; left > 0; left -= .008) { const h = Math.min(.008, left); q[1] += (-k * q[0] - c * q[1]) * h; q[0] += q[1] * h } if (Math.abs(q[0]) < 1e-5 && Math.abs(q[1]) < 1e-3) q[0] = q[1] = 0 }
const rockets = [], blasts = [], nades = [];
let rocketGeo, rocketMats, blastGeo;
function fx(dt) {
  cool -= dt; clock += dt;
  const p = hub.walker, w = WEAPONS[weapon];
  if (hub.punchT > 0) hub.punchT -= dt;
  if (hub.throwT > 0) hub.throwT -= dt;
  if (hub.wheel && !canArm()) closeWheel(false);
  spring(jolt, 420, 26, dt); spring(tilt, 300, 20, dt);
  zoomStep(dt, p);
  // Each weapon comes up to the eye at its own pace (walking.js moves it at 9).
  if (p && w.ads) p.aimK = Math.max(0, Math.min(1, (p.aimK || 0) + ((p.aiming ? 1 : 0) - (p.aimK || 0)) * Math.max(-.9, Math.min(.9, dt * (w.ads - 9)))));
  if (drawT > 0) drawT -= dt;
  if (loading > 0 && (p?.task || p?.water != null)) loading = 0;
  if (loading > 0 && (loading -= dt) <= 0) loaded();
  sinceShot += dt;
  if (sinceShot > .35) streak = 0;
  bloom *= Math.exp(-dt * (sinceShot > .12 ? 8 : 3));
  hub.gunKick *= Math.exp(-dt * 13); if (hub.gunKick < .003) hub.gunKick = 0;
  if (p) {
    // Pulling down against the climb counts: only the rest comes back.
    const pulled = p.pitch - seen; if (pulled < 0 && climb > 0) climb = Math.max(0, climb + pulled);
    const k = 1 - Math.exp(-dt * 42); p.pitch = Math.min(1.42, p.pitch + rise * k); p.yaw += swing * k; rise -= rise * k; swing -= swing * k;
    // The muzzle climbs with each shot and settles once the firing stops.
    if (climb > 1e-4 && sinceShot > Math.max(.07, (gun().auto ? gun().cool : 0) + .03)) { const down = climb * (1 - Math.exp(-dt * (w.settle || 8))); p.pitch -= down; climb -= down }
    seen = p.pitch
  } else rise = swing = climb = 0;
  if (hitT > 0 && (hitT -= dt) <= 0) hitMark.classList.remove('on');
  if (shotT > 0) shotT -= dt;
  if (volley > 0 && (volleyT -= dt) <= 0) fire(true);
  // A click that came while the last round was still cycling is not lost.
  if (wish > 0 && (wish -= dt) > 0 && cool <= 0 && drawT <= .05) { wish = 0; fire() }
  for (let i = 0; i < 3 && held && gun().auto && cool <= 0 && canArm(); i++) { const before = cool; fire(false, true); if (cool === before) break }
  if (cool < -.05) cool = -.05;
  for (const r of rockets) if (r.live) stepRocket(r, dt);
  for (const g of nades) if (g.live) stepNade(g, dt);
  for (const b of blasts) if (b.live) stepBlast(b, dt);
  stepSticky(dt);
  const first = setView(dt, p, weapon, mods[weapon], reloading(), drawT > 0 ? drawT / (WEAPONS[weapon].draw || .3) : 0);
  fxs.step(dt, burn);
  const falling = updateBombs(dt);
  return updateWrecks(dt) || falling || first || sinceShot < 1.5 || fxs.restless()
}
// After the walking camera has moved: the weapon goes with it, and so does the
// flash at its muzzle.
hub.holdView = () => {
  if (tilt[0]) hub.camera.rotation.z = tilt[0];
  holdView();
  if (viewShown()) fxs.followMuzzle(viewMuzzle)
};
// Shots of everybody else (police.js, gunmen.js) use the same light and noise.
hub.shotFx = (from, to, snd = 'pistol', size = .5) => {
  const a = new THREE.Vector3(from.x, from.y, from.z), b = new THREE.Vector3(to.x, to.y, to.z), c = hub.camera.position;
  flashAt(a, size); streakAt(a, b, size > .6 ? 1.4 : 1); fxs.breathe(a, U.subVectors(b, a).normalize(), .8, false);
  sound.located(a, sound[snd] || sound.pistol, 16, 320, a.distanceTo(c));
  // A near miss is heard going past, and lands somewhere behind.
  U.copy(b).sub(a); const len = U.length(), k = Math.max(0, Math.min(1.4, V.copy(c).sub(a).dot(U) / (len * len))), near = k > .3 ? V.copy(a).addScaledVector(U, k).distanceTo(c) : 99;
  if (near < 2.4) sound.crack();
  U.divideScalar(len || 1); const p = shooter();
  if (p && len < 90) for (let t = len + .8; t < len + 16; t += .7) {
    V.copy(a).addScaledVector(U, t); const ground = V.y <= deckHeight(V.x, V.z, p.track);
    if (ground || stopsShot(V.x, V.z, V.y)) { if (!ground) V.addScaledVector(U, -.7); mark(V.clone(), p.track, .9, ground, U.clone()); break }
  }
};
// Which way the surface that a round met faces: up on the ground, and on a
// wall away from whatever is solid around the point.
function facing(at, track, dir) {
  if (at.y <= deckHeight(at.x, at.z, track) + .12) return new THREE.Vector3(0, 1, 0);
  let x = 0, z = 0; for (let i = 0; i < 16; i++) { const a = i * PI / 8, s = insideBuilding(at.x + cos(a) * .3, at.z + sin(a) * .3, at.y) ? -1 : 1; x += cos(a) * s; z += sin(a) * s }
  const l = hypot(x, z); return l < .6 ? dir && hypot(dir.x, dir.z) > .1 ? new THREE.Vector3(-dir.x, 0, -dir.z).normalize() : new THREE.Vector3(0, 1, 0) : new THREE.Vector3(x / l, 0, z / l)
}
// A round in the ground, a wall or the water. Returns what it was.
function mark(at, track, k, dug = true, dir = null) {
  if (at.y <= .1 && overWater(at.x, at.z)) { strike('water', at, UP, k); return 'water' }
  const n = facing(at, track, dir), what = n.y > .5 && at.y <= deckHeight(at.x, at.z, track) + .15 ? fxs.soil(at.x, at.z) : 'wall';
  if (dug) fxs.hole(at, n);
  strike(what, at.addScaledVector(n, .05), n, k); return what
}
const UP = new THREE.Vector3(0, 1, 0);
// What stops the shots of boats and aircraft besides the ground: the deck of a
// bridge, over or under it, and the hull of a ship.
const inCraftWay = (x, y, z) => !hub.walker && hub.craft && (inBridge(x, z, y, .1, false, 0) || hub.shipHit?.(x, y, z));
// March a ray from the camera; stops at ground, building, a street car
// (car) or somebody standing.
function march(p, c, d, maxT, npcsToo) {
  // Start past the shoulder of whoever shoots, along the ray itself.
  const level = hypot(d.x, d.z), from = Math.max(.3, ((p.x - c.x) * d.x + (p.z - c.z) * d.z) / Math.max(level, .25) + .35);
  let t = from, victim = null, car = null, end = maxT;
  // People are upright cylinders: solved exactly, so nobody slips between
  // two samples of the ray.
  const flat = d.x * d.x + d.z * d.z;
  if (npcsToo && flat > 1e-6) for (const n of everyone()) {
    if (!n.live || n.st === 1) continue;
    const ox = c.x - n.x, oz = c.z - n.z, b = ox * d.x + oz * d.z, disc = b * b - flat * (ox * ox + oz * oz - (p.car ? .17 : .11));
    if (disc < 0) continue;
    const u = (-b - Math.sqrt(disc)) / flat, y = c.y + d.y * u;
    if (u > from && u < end && y > n.y && y < n.y + top(n) + .08) { end = u; victim = n }
  }
  // Street cars too, by the shape of their body.
  const mx = c.x + d.x * maxT / 2, mz = c.z + d.z * maxT / 2;
  let into = null;
  const near = carsNear(mx, mz, maxT / 2 + 4), mine = p.car ? null : ownCar();
  if (mine) near.push(mine);
  for (const o of near) {
    const h = rayCar(o, c, d);
    if (h && h.t > from - .8 && h.t < end) { end = Math.max(h.t, from); victim = null; car = o; into = h }
  }
  const blocked = u => {
    const x = c.x + d.x * u, y = c.y + d.y * u, z = c.z + d.z * u;
    return !!inCraftWay(x, y, z) || y <= deckHeight(x, z, p.track) || y < 0 && overWater(x, z) || stopsShot(x, z, y)
  };
  for (; t < end; t += .6) if (blocked(t)) {
    // Close in on the surface itself.
    let lo = Math.max(from, t - .6), hi = t;
    for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; if (blocked(mid)) hi = mid; else lo = mid }
    return {t: hi, victim: null, car: null, solid: true, bare: !!inCraftWay(c.x + d.x * hi, c.y + d.y * hi, c.z + d.z * hi)}
  }
  return {t: end, victim, car, into, solid: !!victim || !!car}
}
// Height of the crown: people behind cover squat (gait 2).
const top = n => 1.72 * (n.tall || 1) - (n.gait?.[2] || 0);
let altSide = 1;
// Where the model carries its weapon: to the side (both in turn), up, along.
const MOUNTS = {gunship: [1.4, .8, -1.3], patrullera: [0, 2.45, -6.4]};
function muzzlePos(m, cam) {
  // A vehicle's gun: on its roof, towards the front.
  if (hub.craft?.kind.nose) return m.set(other ? (altSide = -altSide) * 2.4 : .5, other ? 1.4 : 2.3, other ? -1 : -4).applyQuaternion(hub.car.quaternion).add(hub.car.position);
  const mount = hub.craft && MOUNTS[hub.vehicleType];
  if (mount) return m.set(mount[0] && (altSide = -altSide) * mount[0], mount[1], mount[2]).applyQuaternion(hub.car.quaternion).add(hub.car.position);
  if (vehicleGun()) return m.set(hub.x + sin(hub.angle) * 1.5, hub.car.position.y + 2.3, hub.z - cos(hub.angle) * 1.5);
  if (!hub.walker) {
    if (carMuzzle) { hub.car.updateMatrixWorld(true); return carMuzzle.getWorldPosition(m) }
    return m.copy(aimFrom)
  }
  if (viewShown()) return viewMuzzle(m);
  const muzzle = hub.driver?.visible && hub.driver.userData.muzzle;
  if (muzzle) { hub.driver.updateMatrixWorld(true); muzzle.getWorldPosition(m) }
  else m.copy(cam.localToWorld(new THREE.Vector3(.18, -.15, -.6)));
  return m
}

// follow: another round of the same burst. on: the trigger is held, so what
// the last frame ran over counts, and the rate is the same at any frame rate.
function fire(follow = false, on = false) {
  const p = shooter();
  if (!p || hub.wheel || !follow && (cool > 0 || drawT > .05)) { volley = 0; return }
  const w = gun();
  // Fists in the car: the gun is away and the trigger does nothing.
  if (p.car && w.melee || p.task || p.hang || p.water != null && !p.car) { volley = 0; return }
  const own = !!vehicleGun(), fitted = own ? 0 : mods[weapon];
  if (!own && w.mag) {
    // A shell gun can be fired half loaded.
    if (loading > 0) { if (w.shells && rounds[weapon]) loading = 0; else return }
    if (rounds[weapon] <= 0) { held = false; volley = 0; if (!w.thrown) dry(); return reload() }
    if (!armoury.endless) rounds[weapon]--
  }
  if (w.burst) { if (follow) volley--; else { volley = w.burst - 1; cool = w.cool + volley * w.gap } volleyT = w.gap }
  else cool = (on ? cool : 0) + w.cool;
  sinceShot = 0;
  const cam = hub.camera;
  let d, c;
  if (p.car) { carAim(); d = aimDir.clone(); c = aimFrom.clone(); if (w.thrown) c.y += .5 }
  else { d = cam.getWorldDirection(new THREE.Vector3()); c = cam.position }
  if (w.melee) return strikeNear(p, d, w);

  p.aim = 1.6;
  const loud = (w.noise ?? 100) * (fitted & 1 ? .2 : 1);
  if (loud) { hub.police?.shot(p, loud); hub.gunmen?.hear(p, loud); shotT = .08; shotLoud = loud }
  if (w.thrown) { w.sticky ? stickyThrow(d, cam) : lob(w.lob || 'frag', c, d, cam); if (!rounds[weapon] && spare[weapon]) { loading = loadFor = w.load } else if (!rounds[weapon]) setTimeout(spent, 350); return }
  // Recoil: up, and sideways by the weapon's own pattern. More than half at
  // once, so that the click is felt; the rest over the next few frames.
  const beat = streak++;
  const calm = (fitted & 4 ? .7 : 1) * (p.crouch ? .8 : 1) * (1 - .18 * (p.aimK || 0)), up = w.kick * calm * (.92 + Math.random() * .16) * (w.auto ? Math.min(1.2, .75 + beat * .06) : 1);
  const stray = strayNow(w, hub.walker), side = (w.side || 0) * calm * ((w.pat ? w.pat[beat % w.pat.length] : 0) + (Math.random() - .5) * .4), J = (w.jolt || .6) * calm;
  if (!p.car) { p.pitch = Math.min(1.42, p.pitch + up * .55); seen = p.pitch; p.yaw += side * .55; rise += up * .45; swing += side * .45; climb += up * (w.back ?? .7) }
  jolt[1] += .16 * J; tilt[1] += (Math.random() < .5 ? -1 : 1) * .14 * J;
  hub.gunKick = Math.min(1.7, hub.gunKick * .5 + .3 + .75 * (w.jolt || .6));
  bloom = Math.min(.075, bloom + w.kick * (hub.walker?.aimK > .5 ? .3 : .8));
  if (w.kick > .045) shake = Math.max(shake, w.kick * 1.8);
  if (w.lob) { const m = muzzlePos(new THREE.Vector3(), cam); flashAt(m, viewShown() ? .1 : .3, viewShown()); fxs.breathe(m, d, 1.6, viewShown()); sound[w.snd](); lob(w.lob, c, d, cam); after(w); return }
  if (w.rocket) return rocket(p, c, d, cam, w);
  const m = muzzlePos(new THREE.Vector3(), cam), dir = new THREE.Vector3(), at = new THREE.Vector3(), first = viewShown();
  const victims = new Map();
  let contact, sounded = null, carHits = 0, wrecked = false, solid = false, crewHit = false, headIn = false;
  for (let i = 0; i < w.pellets; i++) {
    const a = Math.random() * 2 * PI, r = stray * .5 * Math.sqrt(Math.random());
    dir.copy(d).addScaledVector(V.set(1, 0, 0).applyQuaternion(cam.quaternion), cos(a) * r).addScaledVector(U.set(0, 1, 0).applyQuaternion(cam.quaternion), sin(a) * r).normalize();
    const hit = march(p, c, dir, w.range + 6, true), {t, victim, car} = hit;
    if (!i) hub.gunmen?.whizz(c, dir, t);
    const near = w.range * .35, dmg = w.dmg * (t <= near ? 1 : 1 - (1 - (w.far ?? .6)) * Math.min(1, (t - near) / (w.range - near)));
    at.copy(c).addScaledVector(dir, t);
    let struck = null;
    if (car && !w.shock) { struck = shootCar(car, hit.into, dmg); carHits++; hub.emit?.('holed', {car}); wrecked ||= !!car.dead || struck.killed; headIn ||= struck.head; if (struck.hurt) crewHit = true }
    if (!w.shock && (w.pellets === 1 || i % 3 === 0)) streakAt(m, at, w.pellets > 1 ? .6 : w.dmg > 40 ? 1.7 : 1);
    if (w.shock) { fxs.wire(m, at, .45); if (car) struck = {on: 'metal'} }
    if (hit.solid) {
      solid = true; contact = {x: at.x, z: at.z};
      const force = w.pellets > 1 ? .6 : w.dmg > 40 ? 1.7 : 1, some = w.pellets === 1 || i % 2 === 0, back = U.copy(dir).negate();
      if (victim) { if (some && !w.shock) strike('body', at, back, force) }
      else if (car) {
        // Glass crazes, tyres sigh, and metal sparks and keeps the hole.
        const glass = struck.on === 'glass'; sounded = glass ? 'glass' : 'metal';
        if (some) strike(struck.on === 'tyre' ? 'tyre' : sounded, at, back, force);
        if (struck.hurt && w.pellets < 3) strike('body', at, back, .8);
        if (struck.on === 'tyre') sound.located(at, sound.hush);
        if (some && !w.shock) fxs.dent(car, hit.into, glass)
      }
      else if (hit.bare) { strike('metal', at, back, force); sounded = 'metal' }
      else if (some || !sounded) sounded = mark(at, p.track, force, !w.shock, dir)
    }
    if (victim) {
      const v = victims.get(victim) || {dmg: 0, x: dir.x, z: dir.z, head: false, push: w.push, shock: w.shock}, h = at.y - victim.y, crown = top(victim), head = h > crown - .27 * (victim.tall || 1);
      // Head three times, legs two thirds, and a vest takes a third off the chest.
      v.head ||= head; v.dmg += dmg * (head ? 3.2 : h < crown * .45 ? .65 : victim.vest ? .66 : 1); v.leg = !head && h < crown * .45;
      victims.set(victim, v)
    }
  }
  const big = Math.min(1.7, .75 + (w.jolt || .6) * .45);
  if (w.shock) fxs.shine(m, .5); else flashAt(m, (first ? .2 - .1 * (hub.walker?.aimK || 0) : .42) * big * (fitted & 1 ? .25 : 1), first);
  if (!(fitted & 1) && !w.shock) fxs.breathe(m, d, big * (own ? .6 : 1), first);
  if (!own && !w.caseless && act() !== 'pump' && act() !== 'turn') fxs.eject(first ? viewMuzzle(new THREE.Vector3(), true) : V.copy(m).addScaledVector(d, -.35).clone(), new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), false, w.kick > .01 ? 1.25 : 1);
  let down = false, head = false;
  for (const [n, v] of victims) {
    if (w.shock) { stun(n, p); continue }
    n.hp = (n.hp ?? 28) - v.dmg; head ||= v.head;
    if (n.hp > 0) {
      if (n.armed) hub.gunmen.wound(n, v);
      else {
        // Wounded: thrown off balance, and away as fast as they can.
        flee(n, p); if (v.leg) n.sp *= .55; n.shove = .35;
        if (hub.police?.blame !== false) hub.police?.crime('hit', n)
      }
      continue
    }
    down = true; fall(n, v);
    const l = hypot(v.x, v.z) || 1;
    // closer hits push harder (shotgun at point blank)
    const k = w.push * (w.pellets > 1 ? Math.max(.3, 1 - hypot(n.x - p.x, n.z - p.z) / w.range) * 1.6 : 1);
    knock(n, v.x / l * k, v.z / l * k); topple(n, p)
  }
  if (loud > 30) hub.alarm?.(p.x, p.z, 26);
  if (victims.size || carHits) landed(down || wrecked, head || headIn);
  (fitted & 1 ? sound.hush : sound[w.snd])();
  if (victims.size || crewHit) { sound.located(contact || at, () => impact('body')); if (sinceCry < clock) { sound.located(contact || at, cry); sinceCry = clock + .4 } } else if (solid && sounded) sound.located(contact, () => impact(sounded));
  if (!own) after(w);
}
let sinceCry = 0;
// Once the round has gone: the pump and the bolt, and an empty magazine.
function after(w) {
  const i = weapon, a = act(), eye = viewShown(), cam = hub.camera;
  if (a === 'pump' || a === 'turn') {
    const at = a === 'pump' ? .24 : .52; sound.pump(at, a === 'pump' ? .13 : .22);
    setTimeout(() => { if (weapon === i && hub.walker) fxs.eject(eye && viewShown() ? viewMuzzle(new THREE.Vector3(), true) : muzzlePos(new THREE.Vector3(), cam).addScaledVector(cam.getWorldDirection(new THREE.Vector3()), -.55), new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), a === 'pump', 1.5) }, at * 1000)
  }
  if (w.mag && !rounds[i]) { held = false; volley = 0; if (spare[i]) setTimeout(() => { if (weapon === i && !rounds[i]) reload() }, a === 'turn' ? 1000 : 260) }
}
// Which way a body falls: away from the round, on its face if shot from behind.
const fall = (n, v) => { n.prone = v.x * sin(n.h) + v.z * cos(n.h) > .2 || v.leg && Math.random() < .6 ? -1 : 1 };
// The shock gun: down on their knees for six seconds, and nobody dies.
function stun(n, p) {
  n.zap = 6; n.v = 0;
  if (n.armed) hub.gunmen.wound(n, {dmg: 0, shock: true}); else { flee(n, p); if (hub.police?.blame !== false) hub.police?.crime('hit', n) }
}
// Fists or knife: whoever is within reach in front. A knife in the back of
// somebody who has not noticed is the end of it, and nobody hears.
function strikeNear(p, d, w) {
  hub.punchT = .25; hub.punchHand = w.blade ? 0 : 1 - (hub.punchHand || 0);
  const l = hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l, blade = !!w.blade; jolt[1] -= .05; tilt[1] += blade ? .10 : .05 * (hub.punchHand ? 1 : -1);
  for (const n of everyone()) {
    if (!n.live || n.st === 1) continue;
    const dx = n.x - p.x, dz = n.z - p.z, dd = hypot(dx, dz);
    if (dd > (blade ? 1.8 : 1.6) || dd > .5 && (dx * fx + dz * fz) / dd < .5 || Math.abs(n.y - (p.y ?? n.y)) > 1.5) continue;
    const behind = fx * sin(n.h) + fz * cos(n.h) > .45, sneak = blade && behind && (n.armed ? n.state === 'idle' || n.state === 'warn' : n.st === 0), v = {dmg: sneak ? 200 : w.dmg, x: fx, z: fz, push: 1.5};
    if (blade) { sound.slash(true); strike('body', new THREE.Vector3(n.x - fx * .15, n.y + 1.15, n.z - fz * .15), U.set(-fx, .2, -fz)) } else sound.punch();
    n.hp = (n.hp ?? 28) - v.dmg; hub.gunKick = Math.max(hub.gunKick, .3);
    if (n.hp > 0) { landed(false, false); if (n.armed) hub.gunmen.wound(n, v); else { flee(n, p); n.shove = .35; if (hub.police?.blame !== false) hub.police?.crime('hit', n) } return }
    landed(true, false); n.hushed = sneak; fall(n, v); const k = blade ? 1.2 : 5; knock(n, fx * k, fz * k);
    if (sneak) { n.st = 1; n.t = 0 } else topple(n, p); return
  }
  // Or the car in front.
  const car = carAt(carsNear(p.x, p.z, 8), p.x + fx * 1.1, (p.y ?? 0) + 1, p.z + fz * 1.1, .25);
  if (car) { damageCar(car, 4); if (blade) { impact('metal'); strike('metal', new THREE.Vector3(p.x + fx, (p.y ?? 0) + 1, p.z + fz), U.set(-fx, .2, -fz), .6) } else thud() } else if (blade) sound.slash(false); else whoosh()
}
// Left button: pull the trigger (automatic weapons keep firing while held).
function trigger(on) {
  if (hub.wheel) { if (on) wheelStep(1); return }
  held = on && (loading <= 0 || !!WEAPONS[weapon].shells);
  if (!on) return;
  if (cool > 0 || drawT > .05) wish = .24; else fire()
}

// ---- what flies in an arc: a hand grenade, which bounces and blows up after
// 2.5 s, a smoke one, a bottle of petrol, and the shell of the launcher; the
// last two burst on whatever they meet.
const FLY = {frag: [13, 4.5, 20, 7], smoke: [13, 4.5, 20, 16], fire: [13, 4, 20, 15], shell: [42, 1.6, 13, 0]};
function lob(kind, c, d, cam) {
  let g = nades.find(o => !o.live);
  const [speed, up, drop, model] = FLY[kind];
  if (!g) {
    if (nades.length >= 6) return;
    const mesh = new THREE.Group(), body = gunMesh(7), shell = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .05, 2, 6).rotateX(PI / 2), new THREE.MeshBasicMaterial({color: 0xb58a2c}));
    mesh.add(body, shell); scene.add(mesh); shell.frustumCulled = false;
    g = {mesh, body, shell, live: false, v: new THREE.Vector3(), t: 0, bounced: false}; nades.push(g)
  }
  g.body.visible = kind !== 'shell'; g.shell.visible = !g.body.visible; if (model) setGun(g.body, model);
  muzzlePos(g.mesh.position, cam); g.mesh.rotation.set(0, 0, 0); if (kind === 'shell') g.mesh.lookAt(V.copy(g.mesh.position).add(d));
  g.v.set(d.x * speed, d.y * speed + up, d.z * speed); g.drop = drop; g.kind = kind;
  g.t = 0; g.bounced = false; g.live = g.mesh.visible = true;
  if (kind !== 'shell') { hub.throwT = .3; whoosh() }
}
function land(g, x, y, z, car = null) {
  g.live = g.mesh.visible = false;
  if (g.kind === 'fire') { const gy = deckHeight(x, z, hub.walker?.track ?? null); sound.located({x, z}, sound.fire); if (overWater(x, z)) return strike('water', V.set(x, y, z), UP); fxs.burnAt(x, Math.max(gy, y - 2), z); if (car) damageCar(car, 30); hub.alarm?.(x, z, 20) }
  else if (g.kind === 'smoke') { sound.located({x, z}, sound.smoke); fxs.smokeAt(x, y, z) }
  else explode(x, y, z, 5, car, g.kind === 'shell' ? 130 : undefined)
}
function stepNade(g, dt) {
  const pos = g.mesh.position, v = g.v, tr = hub.walker?.track ?? null, sharp = g.kind === 'shell' || g.kind === 'fire';
  g.t += dt;
  if (g.kind !== 'shell') { g.mesh.rotation.x += dt * (g.bounced ? 3 : 9); g.mesh.rotation.z += dt * 2 }
  if (g.kind === 'fire' && Math.random() < dt * 40) fxs.sparks(pos, UP, 1, 1, 0xff8a2a);
  if (g.t >= (g.kind === 'smoke' ? 1.4 : sharp ? 6 : 2.5)) return land(g, pos.x, pos.y, pos.z);
  const steps = Math.ceil(v.length() * dt / .6) || 1, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    v.y -= g.drop * h;
    const ox = pos.x, oy = pos.y, oz = pos.z;
    pos.addScaledVector(v, h);
    if (sharp) {
      if (insideBuilding(pos.x, pos.z, pos.y) || inCraftWay(pos.x, pos.y, pos.z)) return land(g, ox, oy, oz);
      const car = carAt(carsNear(pos.x, pos.z, 6), pos.x, pos.y, pos.z, .1); if (car && (hub.walker || g.t > .12)) return land(g, ox, oy, oz, g.kind === 'fire' ? car : null);
      for (const n of everyone()) if (n.live && n.st !== 1 && Math.abs(n.x - pos.x) < .45 && Math.abs(n.z - pos.z) < .45 && pos.y > n.y && pos.y < n.y + 1.85) return land(g, pos.x, pos.y, pos.z);
      const gy = deckHeight(pos.x, pos.z, tr); if (pos.y <= Math.max(gy, overWater(pos.x, pos.z) ? 0 : -99)) return land(g, pos.x, gy + .05, pos.z);
      continue
    }
    if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; v.x *= -.4; v.z *= -.4 }
    const gy = deckHeight(pos.x, pos.z, tr) + .07;
    if (pos.y <= gy) {
      pos.y = gy;
      if (!g.bounced && v.y < -1) { g.bounced = true; v.y *= -.4; v.x *= .6; v.z *= .6; sound.located(pos,()=>sound.clink(.9)) }
      else { v.y = 0; v.x *= Math.max(0, 1 - 6 * h); v.z *= Math.max(0, 1 - 6 * h) }
    }
  }
}
// Fire on the ground, four times a second: people, cars and whoever threw it.
function burn(f, dt) {
  if ((f.bite -= dt) > 0) return; f.bite = .25;
  for (const n of everyone()) {
    if (!n.live || n.st === 1 || Math.abs(n.y - f.y) > 1.5 || hypot(n.x - f.x, n.z - f.z) > f.R) continue;
    n.hp = (n.hp ?? 28) - 5; strike('body', V.set(n.x, n.y + .9, n.z), UP, .4);
    if (n.hp > 0) { if (n.armed) hub.gunmen.wound(n, {dmg: 5, fire: f}); else { flee(n, f); if (hub.police?.blame !== false) hub.police?.crime('hit', n) } }
    else { n.prone = -1; landed(true, false); knock(n, (n.x - f.x) * .4, (n.z - f.z) * .4); topple(n, f) }
  }
  for (const c of carsNear(f.x, f.z, f.R + 1.5)) damageCar(c, 2.5);
  const p = hub.walker; if (p && Math.abs((p.y ?? f.y) - f.y) < 1.5 && hypot(p.x - f.x, p.z - f.z) < f.R) hub.police?.hurt(4)
}

// ---- sticky bombs: thrown, stick on contact, X detonates all of them ----
const stickies = [];
let stkGeo, stkMat, ledGeo, ledMat, stkOrder = 0;
function stickyThrow(d, cam) {
  if (!stkGeo) {
    stkGeo = new THREE.BoxGeometry(.18, .07, .13); stkMat = new THREE.MeshBasicMaterial({color: 0x3a3d40});
    ledGeo = new THREE.SphereGeometry(.025, 6, 4); ledMat = new THREE.MeshBasicMaterial({color: 0xff2010, fog: false})
  }
  let b = stickies.find(o => o.st === 0);
  if (!b) {
    if (stickies.length < 5) {
      const g = new THREE.Group(), led = new THREE.Mesh(ledGeo, ledMat);
      led.position.y = .05; g.add(new THREE.Mesh(stkGeo, stkMat), led);
      g.frustumCulled = false; scene.add(g);
      b = {g, led, st: 0, v: new THREE.Vector3(), t: 0, att: null, lx: 0, ly: 0, lz: 0, ord: 0, fuse: 0}; stickies.push(b)
    } else b = stickies.reduce((a, o) => o.ord < a.ord ? o : a)
  }
  muzzlePos(b.g.position, cam);
  if (!hub.walker) b.g.position.y += .5;
  b.v.set(d.x * 12, d.y * 12 + 4, d.z * 12);
  b.st = 1; b.t = 0; b.att = null; b.fuse = 0; b.ord = ++stkOrder; b.g.visible = true; b.led.visible = true;
  hub.throwT = .3;
  whoosh()
}
function stickAt(b, att) {
  b.st = 2; b.att = att; b.t = 0; sound.located(b.g.position,()=>{ thud(); beep() });
  const pos = b.g.position;
  if (att === 'car') {
    const a = hub.angle, dx = pos.x - hub.x, dz = pos.z - hub.z;
    b.lx = dx * cos(a) + dz * sin(a); b.lz = dx * sin(a) - dz * cos(a); b.ly = pos.y - deckHeight(hub.x, hub.z, null)
  } else if (att?.street) {
    const c = att.street, a = c.a, dx = pos.x - c.x, dz = pos.z - c.z;
    b.lx = dx * cos(a) + dz * sin(a); b.lz = dx * sin(a) - dz * cos(a); b.ly = pos.y - c.matrix.elements[13]
  } else if (att) { b.lx = pos.x - att.x; b.ly = pos.y - att.y; b.lz = pos.z - att.z }
}
function stepSticky(dt) {
  const tr = hub.walker?.track ?? null;
  for (const b of stickies) {
    if (!b.st) continue;
    const pos = b.g.position;
    b.t += dt;
    if (b.st === 1) {
      if (b.t > 6) { b.st = 0; b.g.visible = false; continue }
      const v = b.v; v.y -= 20 * dt;
      const ox = pos.x, oz = pos.z;
      pos.addScaledVector(v, dt);
      if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; stickAt(b, null); continue }
      let hit = false;
      for (const n of everyone()) if (n.live && n.st !== 1 && Math.abs(n.x - pos.x) < .5 && Math.abs(n.z - pos.z) < .5 && pos.y > n.y && pos.y < n.y + 1.8) { stickAt(b, n); hit = true; break }
      if (hit) continue;
      const sc = carAt(carsNear(pos.x, pos.z, 6), pos.x, pos.y, pos.z, .1);
      if (sc) { stickAt(b, {street: sc}); continue }
      if (!hub.walker) {
        const a = hub.angle, dx = pos.x - hub.x, dz = pos.z - hub.z;
        if (Math.abs(dx * cos(a) + dz * sin(a)) < 1 && Math.abs(dx * sin(a) - dz * cos(a)) < 2.3 && pos.y - deckHeight(hub.x, hub.z, null) < 1.6) { stickAt(b, 'car'); continue }
      }
      const gy = deckHeight(pos.x, pos.z, tr) + .04;
      if (pos.y <= gy) { pos.y = gy; stickAt(b, null) }
    } else {
      const att = b.att;
      if (att === 'car') {
        const a = hub.angle;
        pos.set(hub.x + b.lx * cos(a) + b.lz * sin(a), deckHeight(hub.x, hub.z, null) + b.ly, hub.z + b.lx * sin(a) - b.lz * cos(a));
        b.g.rotation.y = -a
      } else if (att?.street) {
        const c = att.street, a = c.a;
        pos.set(c.x + b.lx * cos(a) + b.lz * sin(a), c.matrix.elements[13] + b.ly, c.z + b.lx * sin(a) - b.lz * cos(a));
        b.g.rotation.y = -a
      } else if (att) pos.set(att.x + b.lx, att.y + b.ly, att.z + b.lz);
      if (b.fuse > 0) {
        b.fuse -= dt;
        b.led.visible = true;
        if (b.fuse <= 0) { b.st = 0; b.g.visible = false; explode(pos.x, pos.y, pos.z, 8, att?.street && !att.street.dead ? att.street : null); continue }
      } else b.led.visible = (b.t % 1) < .12
    }
  }
}
// X: detonate every placed bomb, 80 ms apart; the oldest goes first.
function detonate() {
  const live = stickies.filter(b => b.st === 2 && !b.fuse).sort((a, b) => a.ord - b.ord);
  if (!live.length) return false;
  detClick();
  live.forEach((b, i) => b.fuse = .08 * (i + 1) + .1);
  return true
}

// ---- RPG ----
function rocket(p, c, d, cam, w = WEAPONS[weapon]) {
  if (!rocketGeo) {
    rocketGeo = [new THREE.CylinderGeometry(.06, .06, .7, 6).rotateX(PI / 2), new THREE.ConeGeometry(.06, .2, 6).rotateX(PI / 2).translate(0, 0, .45),
      new THREE.IcosahedronGeometry(.13, 0).translate(0, 0, -.42)];
    rocketMats = [new THREE.MeshBasicMaterial({color: 0x555a50}), new THREE.MeshBasicMaterial({color: 0x8a2a1a}), new THREE.MeshBasicMaterial({color: 0xffb040, fog: false})]
  }
  let r = rockets.find(o => !o.live);
  if (!r) {
    if (rockets.length >= 4) return;
    const g = new THREE.Group();
    rocketGeo.forEach((geo, i) => g.add(new THREE.Mesh(geo, rocketMats[i])));
    g.frustumCulled = false; scene.add(g);
    r = {g, live: false, dist: 0, dir: new THREE.Vector3()};
    rockets.push(r)
  }
  const m = muzzlePos(r.g.position, cam);
  const {t} = march(p, c, d, 150, false);
  r.dir.set(c.x + d.x * t - m.x, c.y + d.y * t - m.y, c.z + d.z * t - m.z);
  if (r.dir.lengthSq() < 1) r.dir.copy(d);
  r.dir.normalize();
  r.g.lookAt(m.x + r.dir.x, m.y + r.dir.y, m.z + r.dir.z);
  r.g.visible = r.live = true; r.dist = 0; r.R = w.R || 8; r.power = w.power; r.speed = w.speed || 60; r.reach = w.reach || 150;
  r.prey = w.seek ? prey(m, r.dir, r.reach) : null;
  if (r.prey) hub.emit('lock');
  flashAt(m, .9, viewShown()); fxs.breathe(m, r.dir, 3, false);
  launch()
}
// What a guided missile goes for: the vehicle closest to straight ahead.
function prey(m, d, reach) {
  let best = null, close = .9;
  for (const o of [...(hub.police?.units || []), ...(hub.trafficCars || [])]) {
    if (o.dead || o.dying || o.idle) continue;
    const x = o.x - m.x, y = (o.y ?? 0) + 1 - m.y, z = o.z - m.z, l = hypot(x, y, z);
    if (l > reach || l < 20) continue;
    const k = (x * d.x + y * d.y + z * d.z) / l + (o.T ? .03 : 0);
    if (k > close) { close = k; best = o }
  }
  return best
}
function stepRocket(r, dt) {
  const pos = r.g.position, p = hub.walker;
  if ((r.soundAt ?? 0)<=r.dist || !r.dist) { sound.located(pos,whoosh,15,155); r.soundAt=r.dist+22 }
  let left = r.speed * dt;
  if (r.prey && !r.prey.dead && !r.prey.dying) {
    const o = r.prey, y = o.T ? o.y + 1 : deckHeight(o.x, o.z, o.deck ?? null) + .8;
    V.set(o.x - pos.x, y - pos.y, o.z - pos.z).normalize();
    r.dir.lerp(V, Math.min(1, dt * 3.2)).normalize();
    r.g.lookAt(pos.x + r.dir.x, pos.y + r.dir.y, pos.z + r.dir.z)
  }
  const cars = carsNear(pos.x, pos.z, left + 8);
  while (left > 0) {
    const s = Math.min(1, left); left -= s;
    pos.addScaledVector(r.dir, s); r.dist += s;
    const {x, y, z} = pos;
    let bang = r.dist > r.reach || y <= deckHeight(x, z, p?.track ?? null) || insideBuilding(x, z, y) || (y < 1.5 && overWater(x, z)) || !!hub.shipHit?.(x, y, z) || !p && !!hub.craft && inBridge(x, z, y, .1, false, 0);
    if (!bang) for (const n of everyone()) if (n.live && n.st !== 1 && Math.abs(n.x - x) < .6 && Math.abs(n.z - z) < .6 && y > n.y - .2 && y < n.y + 1.9) { bang = true; break }
    // A rocket that hits a car blows it up outright.
    const car = !bang && cars.length ? carAt(cars, x, y, z, .15) : null;
    if (bang || car) { r.live = r.g.visible = false; explode(x, y, z, r.R, car, r.power); return }
  }
  if (Math.random() < dt * 45) fxs.breathe(pos, V.copy(r.dir).negate(), 1.5, false);
  r.g.children[2].scale.setScalar(.8 + Math.random() * .6)
}
function newBlast() {
  if (!blastGeo) blastGeo = new THREE.IcosahedronGeometry(1, 1);
  const fl = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0xffa030, transparent: true, depthWrite: false, fog: false}));
  const smoke = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0x6e6a62, transparent: true, depthWrite: false}));
  for (const o of [fl, smoke]) { o.frustumCulled = false; scene.add(o) }
  const b = {fl, smoke, live: false, t: 0, x: 0, y: 0, z: 0};
  fl.visible = smoke.visible = false;
  blasts.push(b);
  return b
}
(hub.spares ||= []).push(() => { if (!blasts.length) newBlast() });
// power: hp taken from a car at the centre (falls off to the edge); direct:
// the car hit, destroyed outright.
function explode(x, y, z, R = 8, direct = null, power = R * 30) {
  let b = blasts.find(o => !o.live);
  if (!b) b = blasts.length >= 3 ? blasts[0] : newBlast();
  Object.assign(b, {live: true, t: 0, x, y, z, sc: R / 8});
  b.fl.visible = b.smoke.visible = true;
  const P = hub.walker || {x: hub.x, z: hub.z}, dist = hypot(x - P.x, z - P.z);
  if (dist<7) hub.emit('ears');
  sound.located({x, z}, boom, 30, 390, dist);
  if (dist < 25 * R / 8) { shake = Math.max(shake, .5 * (1 - dist / 25) + .1); jolt[1] += .5 * (1 - dist / 25) }
  fxs.burst(x, y, z, R);
  for (const n of everyone()) {
    if (!n.live) continue;
    const dx = n.x - x, dz = n.z - z, dd = hypot(dx, dz);
    if (dd < R) {
      const k = (1 - dd / R) * 12 + 5, ux = dd > .1 ? dx / dd : 1, uz = dd > .1 ? dz / dd : 0;
      knock(n, ux * k, uz * k)
    } else if (dd < R * 3.75 && n.st === 0) { if (n.armed) hub.gunmen.wound(n, {dmg: 0}); else { n.st = 2; n.t = 0; n.sp = 3.6; n.th = atan2(dx, dz) } }
  }
  blastCars(x, y, z, R, direct, power);
  hub.blastShips?.(x, y, z, R, power);
  hub.police?.blastPlayer(x, y, z, R * .9)
}
hub.explode = explode;
function stepBlast(b, dt) {
  b.t += dt;
  const f = b.t / .35, s = b.t / 1.3;
  b.fl.visible = f < 1;
  if (f < 1) {
    b.fl.position.set(b.x, b.y, b.z); b.fl.scale.setScalar((1 + f * 6) * b.sc);
    b.fl.material.opacity = .9 * (1 - f)
  }
  if (s >= 1) { b.live = false; b.smoke.visible = false; return }
  b.smoke.position.set(b.x, b.y + s * 3 * b.sc, b.z); b.smoke.scale.setScalar((2 + s * 7) * b.sc);
  b.smoke.material.opacity = .55 * (1 - s)
}


export { aimClick, aimCross, aiming, bars, carArmed, cycleWeapon, detonate, fx, gunHud, selectGroup, selectWeapon, shotLit, trigger, wheelKey, wheelMove, wheelStep };
