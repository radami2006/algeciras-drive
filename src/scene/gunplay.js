import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { PI, atan2, cos, hypot, sin } from '../core/network.js';
import { insideBuilding, overWater } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { scene } from './world.js';
import * as sound from './sfx.js';
import { MODS, WEAPONS } from '../core/weapons.js';
import { armoury } from '../play/armoury.js';
import { gunPicture } from './gunmodels.js';
import { holdView, setView, viewMuzzle, viewShown } from './viewmodel.js';
import { updateBombs } from './bombs.js';
import { inBridge } from './overheads.js';
import { cry, everyone, flee, knock, topple } from './pedestrians.js';
import { carsNear, carAt, ownCar, rayCar, shootCar, damageCar, blastCars, updateWrecks } from './wrecks.js';

// Shooting: which weapon is out, its ammunition, recoil and spread, where
// each round goes and what it leaves behind, and the wheel to choose one.
const {boom, launch, impact, thud, whoosh, reloadSnd, dry, tick, beep, detClick, switchClick, aimClick} = sound;
const N = WEAPONS.length, {rounds, spare, mods, magOf} = armoury;
// The game starts in the car with the gun put away (fists); getting out
// brings back the weapon last carried on foot.
let weapon = 0, footWeapon = 1, onFoot = false, held = false, hud, hudT = 0, shake = 0;
hub.weapon = weapon;
// loading: seconds left of the reload, drawT: until the weapon is up,
// climb: how much of the recoil is still to come back down.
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
  loading = loadFor = w.load; held = false;
  if (w.shells) sound.shellIn(); else if (!w.thrown) reloadSnd(w.load)
}
// Nothing left at all: back to whatever still has rounds.
function spent() {
  if (WEAPONS[weapon].thrown) return selectWeapon([1, 2, 3, 4].find(i => usable(i) && armoury.total(i)) ?? 0);
  hub.teleportNotice?.('Sin munición · Hay armerías en el mapa')
}
function loaded() {
  const w = WEAPONS[weapon], n = w.shells ? 1 : Math.min(spare[weapon], magOf(weapon) - rounds[weapon]);
  rounds[weapon] += n; spare[weapon] -= n; loading = 0; hudT = .4;
  if (w.shells && rounds[weapon] < magOf(weapon) && spare[weapon]) { loading = loadFor = w.load; sound.shellIn() }
}
hub.reload = reload;
hub.trigger = on => trigger(on);
hub.selectWeapon = i => selectWeapon(i);
hub.ammo = () => ({left: rounds[weapon], mag: magOf(weapon), spare: spare[weapon], loading});
// How far the reload has got, for whoever draws the hands: 0 when idle.
const reloading = () => loading > 0 ? 1 - loading / loadFor : 0;
hub.gunState = () => ({weapon, mods: mods[weapon], reload: reloading(), draw: drawT > 0 ? drawT / (WEAPONS[weapon].draw || .3) : 0, kick: hub.gunKick});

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
  return w.spread * (1 + (aimed - 1) * k) * (p?.air ? 2.6 : p?.moving ? 1.55 : p?.crouch ? .7 : 1) + bloom * (1 - .45 * k)
}
function openCross(cross) {
  const w = gun(), cam = hub.camera;
  if (!cam) return;
  const px = Math.tan(strayNow(w, hub.walker) / 2) / Math.tan(cam.fov * PI / 360) * cam.zoom * innerHeight / 2;
  cross.style.setProperty('--gap', Math.min(110, w.melee || w.thrown ? 0 : 3 + px).toFixed(1) + 'px');
  cross.classList.toggle('dot', !!w.melee || !!w.thrown);
  cross.classList.toggle('ring', !!w.shells);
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
  const armed = !w && carArmed() && !!hub.camera && !!hub.aimWindowArm;
  if (!armed) carMuzzle = hub.aimWindowArm?.(null);
  if (w || armed) openCross(cross);
  if (w) { cross.hidden = false; cross.style.left = cross.style.top = ''; return }
  if (!armed) { cross.hidden = true; return }
  carAim();
  carMuzzle = vehicleGun() ? hub.aimWindowArm(null) : hub.aimWindowArm(aimDir, weapon);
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
  weapon = i; held = false; loading = 0; bloom = 0;
  drawT = WEAPONS[i].draw || .3;
  hub.weapon = weapon;
  hudT = 1.6;
  switchClick()
}
function cycleWeapon(dir = 1) {
  for (let k = 1; k < N; k++) { const i = (weapon + dir * k + N * k) % N; if (usable(i)) return selectWeapon(i) }
}

// ---- weapon wheel: hold Tab, move the mouse towards a segment, release ----
// Each slice shows the weapon's own model side on; the middle, what it does.
let wheel, wheelSeg, wheelMid, wheelSel = 0, wheelX = 0, wheelY = 0, tabTimer = 0, tabDown = false;
const RATES = [['Daño', w => w.rocket || w.grenade || w.sticky ? 1 : Math.sqrt((w.dmg || 0) * (w.pellets || 1) / 90)], ['Cadencia', w => Math.min(1, .115 / w.cool + .06)],
  ['Alcance', w => w.melee ? .03 : w.grenade || w.sticky ? .2 : w.rocket ? .6 : Math.sqrt(w.range / 320)], ['Precisión', w => w.melee ? .9 : w.spread === undefined ? .4 : Math.max(.12, 1 - w.spread * (w.aimed ?? .38) * 28)]];
const bars = w => RATES.map(([name, f]) => '<i><small>' + name + '</small><u style="--k:' + Math.min(1, f(w)).toFixed(2) + '"></u></i>').join('');
function buildWheel() {
  wheel = document.createElement('div');
  wheel.id = 'wheel';
  const C = 300, R = 292, r = 152, a = 2 * PI / N, f = (rad, ang) => (C + rad * sin(ang)).toFixed(1) + ' ' + (C - rad * cos(ang)).toFixed(1);
  let svg = '<svg viewBox="0 0 600 600">';
  for (let i = 0; i < N; i++) {
    const a0 = (i - .5) * a + .012, a1 = (i + .5) * a - .012, m = 226, x = C + m * sin(i * a), y = C - m * cos(i * a);
    svg += '<g class="seg"><path d="M' + f(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + f(R, a1) + ' L' + f(r, a1) + ' A' + r + ' ' + r + ' 0 0 0 ' + f(r, a0) + 'Z"/>' +
      '<path class="edge" d="M' + f(r, a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + f(r, a1) + '"/>' +
      '<image x="' + (x - 62).toFixed(1) + '" y="' + (y - 34).toFixed(1) + '" width="124" height="54"/><text x="' + x.toFixed(1) + '" y="' + (y + 38).toFixed(1) + '"></text></g>'
  }
  wheel.innerHTML = svg + '</svg><div class="mid"><img alt=""><b></b><small></small><strong></strong><div class="rates"></div><span></span></div>';
  wheelSeg = [...wheel.querySelectorAll('.seg')];
  wheelMid = wheel.querySelector('.mid');
  document.body.appendChild(wheel)
}
function wheelFill() {
  wheelSeg.forEach((s, i) => {
    const w = WEAPONS[i], own = usable(i);
    s.children[2].setAttribute('href', gunPicture(i, mods[i], {w: 248, h: 108, ink: '#f4ecdb'}));
    s.classList.toggle('none', !own);
    s.children[3].textContent = !own ? '' : w.melee ? '' : w.thrown ? '×' + armoury.total(i) : rounds[i] + ' / ' + spare[i]
  })
}
function wheelPaint() {
  wheelSeg.forEach((s, i) => { s.classList.toggle('pick', i === wheelSel); s.classList.toggle('held', i === weapon) });
  const w = WEAPONS[wheelSel], own = usable(wheelSel), [img, name, kind, ammo, rates, extra] = wheelMid.children;
  img.src = gunPicture(wheelSel, mods[wheelSel], {w: 400, h: 170, ink: '#f4ecdb'});
  name.textContent = w.name; kind.textContent = w.kind;
  ammo.textContent = !own ? armoury.has(wheelSel) ? 'No se puede usar desde el coche' : w.thrown ? 'No te quedan' : 'No la tienes' : w.melee ? '' : w.thrown ? 'Quedan ' + armoury.total(wheelSel) : rounds[wheelSel] + ' + ' + spare[wheelSel] + ' de reserva';
  rates.innerHTML = bars(w);
  extra.textContent = Object.keys(MODS).filter(m => mods[wheelSel] & m).map(m => MODS[m].name).join(' · ');
  wheelMid.classList.toggle('none', !own)
}
function openWheel() {
  if (!canArm() || hub.wheel) return;
  if (!wheel) buildWheel();
  wheelSel = weapon;
  wheelX = sin(weapon * 2 * PI / N) * 70; wheelY = -cos(weapon * 2 * PI / N) * 70;
  hub.wheel = true; held = false;
  wheel.classList.add('on');
  wheelFill(); wheelPaint()
}
function closeWheel(apply) {
  if (!hub.wheel) return;
  hub.wheel = false;
  wheel.classList.remove('on');
  if (apply) selectWeapon(wheelSel)
}
function wheelMove(dx, dy) {
  wheelX += dx; wheelY += dy;
  const l = hypot(wheelX, wheelY);
  if (l > 130) { wheelX *= 130 / l; wheelY *= 130 / l }
  if (l < 25) return;
  const ang = (atan2(wheelX, -wheelY) + 2 * PI) % (2 * PI), i = Math.round(ang / (2 * PI / N)) % N;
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
  const on = !!(w && w.aiming && wp.zoom && loading <= 0), sight = !!(w && w.aiming && mods[weapon] & 8 && !wp.zoom);
  const want = on ? wp.zoom : sight ? zBase * .66 : zBase;
  if (Math.abs(cam.fov - want) > .02) { cam.fov += (want - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix() }
  zFov = cam.fov;
  if (!scope && on) { scope = document.createElement('div'); scope.id = 'scope'; document.body.appendChild(scope) }
  hub.scoped = on && zBase - cam.fov > (zBase - wp.zoom) * .7;
  if (scope) scope.hidden = !hub.scoped;
  // Breathing moves a long scope; crouching steadies it.
  const s = hub.scoped ? (w.crouch ? .0011 : w.moving ? .006 : .0026) : 0;
  hub.aimSway.x = s * (sin(clock * 1.1) + .5 * sin(clock * 2.7)); hub.aimSway.y = s * .8 * (sin(clock * .83 + 1) + .4 * sin(clock * 2.1));
  if (shake > 0) { shake = Math.max(0, shake - dt); const k = .022 * Math.min(1, shake * 3); hub.aimSway.x += k * sin(clock * 71); hub.aimSway.y += k * sin(clock * 53 + 1) }
}

const rockets = [], blasts = [], nades = [];
let rocketGeo, rocketMats, blastGeo, nadeGeo, nadeMat;
function fx(dt) {
  cool -= dt; clock += dt;
  const p = hub.walker;
  if (hub.punchT > 0) hub.punchT -= dt;
  if (hub.throwT > 0) hub.throwT -= dt;
  if (hub.wheel && !canArm()) closeWheel(false);
  zoomStep(dt, p);
  if (drawT > 0) drawT -= dt;
  if (loading > 0 && (p?.task || p?.water != null)) loading = 0;
  if (loading > 0 && (loading -= dt) <= 0) loaded();
  sinceShot += dt;
  if (sinceShot > .35) streak = 0;
  bloom *= Math.exp(-dt * (sinceShot > .12 ? 8 : 3));
  hub.gunKick *= Math.exp(-dt * 13); if (hub.gunKick < .003) hub.gunKick = 0;
  // The muzzle climbs with each shot and settles once the firing stops.
  if (p && climb > 1e-4 && sinceShot > .1) { const down = climb * Math.min(1, dt * 8); p.pitch -= down; climb -= down }
  if (hitT > 0 && (hitT -= dt) <= 0) hitMark.classList.remove('on');
  if (shotT > 0) shotT -= dt;
  stepMarks(dt);
  if (held && gun().auto && cool <= 0 && canArm()) fire();
  for (const r of rockets) if (r.live) stepRocket(r, dt);
  for (const g of nades) if (g.live) stepNade(g, dt);
  for (const b of blasts) if (b.live) stepBlast(b, dt);
  stepSticky(dt);
  const first = setView(dt, p, weapon, mods[weapon], reloading(), drawT > 0 ? drawT / (WEAPONS[weapon].draw || .3) : 0);
  const falling = updateBombs(dt);
  return updateWrecks(dt) || falling || first || busy > 0
}

// ---- what a shot leaves: flash, streak, smoke, brass, holes ----
let busy = 0, flashes, streaks, brass, holes, holeAt = 0;
const chips = [], shells = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), U = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
let chipGeo;
function art(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
function setupFx() {
  const star = art(128, (g, s) => {
    g.translate(s / 2, s / 2); const glow = g.createRadialGradient(0, 0, 0, 0, 0, s / 2); glow.addColorStop(0, 'rgba(255,250,220,1)'); glow.addColorStop(.18, 'rgba(255,214,120,.95)'); glow.addColorStop(.5, 'rgba(255,130,40,.25)'); glow.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = glow; for (let i = 0; i < 7; i++) { g.rotate(2 * PI / 7 + .1 * (i % 2)); g.beginPath(); g.moveTo(-s * .06, 0); g.lineTo(0, -s * (i % 2 ? .3 : .48)); g.lineTo(s * .06, 0); g.fill() } g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill()
  });
  flashes = [0, 1, 2, 3].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: star, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false})); m.visible = m.frustumCulled = false; m.renderOrder = 6; m.userData.t = 0; scene.add(m); return m });
  const tm = new THREE.LineBasicMaterial({color: 0xffe9a8, transparent: true, opacity: .85, fog: false});
  streaks = Array.from({length: 26}, () => { const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), tm); m.visible = m.frustumCulled = false; m.userData = {from: new THREE.Vector3(), to: new THREE.Vector3(), t: 0, dur: 1}; scene.add(m); return m });
  brass = new THREE.InstancedMesh(new THREE.CylinderGeometry(.006, .006, .024, 6), new THREE.MeshBasicMaterial({color: 0xa67c35}), 28); brass.frustumCulled = false; brass.count = 0; scene.add(brass);
  holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshBasicMaterial({map: art(64, (g, s) => {
    g.translate(s / 2, s / 2); const d = g.createRadialGradient(0, 0, 2, 0, 0, 26); d.addColorStop(0, 'rgba(14,12,11,1)'); d.addColorStop(.26, 'rgba(24,21,19,.95)'); d.addColorStop(.34, 'rgba(120,112,100,.55)'); d.addColorStop(1, 'rgba(120,112,100,0)'); g.fillStyle = d; g.fillRect(-s / 2, -s / 2, s, s);
    g.strokeStyle = 'rgba(20,18,16,.7)'; for (let i = 0; i < 6; i++) { const a = i * 1.1 + .3; g.beginPath(); g.moveTo(cos(a) * 7, sin(a) * 7); g.lineTo(cos(a + .2) * (13 + i % 3 * 4), sin(a + .2) * (13 + i % 3 * 4)); g.stroke() }
  }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3}), 70); holes.frustumCulled = false; holes.count = 0; scene.add(holes)
}
// After the walking camera has moved: the weapon goes with it, and so does the
// flash at its muzzle.
hub.holdView = () => {
  holdView();
  if (flashes && viewShown()) for (const f of flashes) if (f.userData.t > 0 && f.userData.mine) viewMuzzle(f.position)
};
function flashAt(at, size, first = false) {
  if (!flashes) setupFx();
  const f = flashes.reduce((a, o) => o.userData.t < a.userData.t ? o : a);
  f.position.copy(at); f.scale.setScalar(size * (.8 + Math.random() * .5)); f.material.rotation = Math.random() * 7; f.material.depthTest = !first; f.userData.t = .045; f.userData.mine = first; f.visible = true
}
function streakAt(from, to) {
  if (!streaks) setupFx();
  const s = streaks.reduce((a, o) => o.userData.t < a.userData.t ? o : a), u = s.userData;
  u.from.copy(from); u.to.copy(to); u.dur = u.t = Math.max(.03, Math.min(.16, from.distanceTo(to) / 520)); s.visible = true
}
// Shots of everybody else (police.js, gunmen.js) use the same light and noise.
hub.shotFx = (from, to, snd = 'pistol', size = .5) => {
  const a = new THREE.Vector3(from.x, from.y, from.z), b = new THREE.Vector3(to.x, to.y, to.z), c = hub.camera.position;
  flashAt(a, size); streakAt(a, b);
  sound.faint(Math.max(.12, 1 / (1 + a.distanceTo(c) / 22)), sound[snd] || sound.pistol);
  // A near miss is heard going past.
  U.copy(b).sub(a); const k = Math.max(0, Math.min(1.4, V.copy(c).sub(a).dot(U) / U.lengthSq())); if (k > .3 && V.copy(a).addScaledVector(U, k).distanceTo(c) < 2.4) sound.crack()
};
function chip(at, colour, size, life = .4, rise = 0) {
  chipGeo ??= new THREE.IcosahedronGeometry(.5, 1);
  let c = chips.find(o => !o.live);
  if (!c) {
    if (chips.length >= 22) c = chips.reduce((a, o) => o.t > a.t ? o : a);
    else {
      c = {m: new THREE.Mesh(chipGeo, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false})), live: false, t: 0};
      c.m.frustumCulled = false; scene.add(c.m); chips.push(c)
    }
  }
  c.m.material.color.setHex(colour); c.m.position.copy(at); c.size = size; c.t = 0; c.life = life; c.rise = rise; c.live = c.m.visible = true
}
function eject(at, right) {
  shells.push({p: at.clone(), v: right.clone().multiplyScalar(1.6 + Math.random()).add(U.set((Math.random() - .5) * .6, 1.7 + Math.random() * .8, (Math.random() - .5) * .6)), a: Math.random() * 6, s: 9 + Math.random() * 14, t: 0, rest: false});
  if (shells.length > 28) shells.shift()
}
function hole(at, n) {
  dents.delete(holeAt);
  Q.setFromUnitVectors(Z, n); M.compose(V.copy(at).addScaledVector(n, .012), Q, U.setScalar(.75 + Math.random() * .5));
  holes.setMatrixAt(holeAt, M); holeAt = (holeAt + 1) % 70; holes.count = Math.min(70, Math.max(holes.count, holeAt || 70)); holes.instanceMatrix.needsUpdate = true
}
// A hole in a car goes where the car goes: kept in its own axes.
const dents = new Map(), L = new THREE.Matrix4();
function dent(c, h, glass) {
  const n = V.set(0, 0, 0).setComponent(Math.abs(h.face) - 1, Math.sign(h.face));
  Q.setFromUnitVectors(Z, n);
  const slot = holeAt, local = new THREE.Matrix4().compose(U.set(h.x, h.y, h.z).addScaledVector(n, .015), Q, new THREE.Vector3().setScalar(glass ? 1.5 : .8 + Math.random() * .3));
  holeAt = (holeAt + 1) % 70; holes.count = Math.min(70, Math.max(holes.count, holeAt || 70));
  if (c.own) { if (c.skin !== hub.carSkin) hub.marksMoved(c, null); c.skin = hub.carSkin }
  dents.set(slot, {c, local}); keepDent(slot)
}
function keepDent(slot) {
  const d = dents.get(slot);
  holes.setMatrixAt(slot, d.c.matrix ? L.multiplyMatrices(d.c.matrix, d.local) : L.makeScale(0, 0, 0)); holes.instanceMatrix.needsUpdate = true
}
hub.marksMoved = (from, to) => { for (const [slot, d] of dents) if (d.c === from) { if (to) d.c = to; else { d.c = {}; keepDent(slot); dents.delete(slot) } } };
function followDents() {
  for (const [slot, d] of dents) {
    if (d.c.own) { if (d.c.skin === hub.carSkin) keepDent(slot); else { d.c = {}; keepDent(slot); dents.delete(slot) } continue }
    if (hub.trafficCars.includes(d.c) || hub.police?.units.includes(d.c)) { if (d.c.dead) d.c = {}; keepDent(slot) }
    else if (!hub.parkedNear?.().includes(d.c)) d.c = {}, keepDent(slot);
    if (!d.c.matrix) dents.delete(slot)
  }
}
// Sparks and bits of glass where two cars meet (traffic.js).
hub.sparks = (x, y, z, k) => {
  if (!flashes) setupFx();
  for (let i = 0; i < 2 + k * 5; i++) chip(V.set(x + (Math.random() - .5) * 1.1, y + (Math.random() - .3) * .5, z + (Math.random() - .5) * 1.1), i % 3 ? 0xffd27a : 0xe8f3f4, .15 + k * .35, .2 + Math.random() * .2, .6)
};
// Which way the surface that a round met faces: up on the ground, and on a
// wall away from whatever is solid around the point.
function facing(at, track) {
  if (at.y <= deckHeight(at.x, at.z, track) + .12) return new THREE.Vector3(0, 1, 0);
  let x = 0, z = 0; for (let i = 0; i < 16; i++) { const a = i * PI / 8, s = insideBuilding(at.x + cos(a) * .3, at.z + sin(a) * .3, at.y) ? -1 : 1; x += cos(a) * s; z += sin(a) * s }
  const l = hypot(x, z); return l < .6 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(x / l, 0, z / l)
}
function stepMarks(dt) {
  if (dents.size) followDents();
  busy = Math.max(0, busy - dt);
  if (flashes) for (const f of flashes) if (f.visible && (f.userData.t -= dt) <= 0) f.visible = false;
  if (streaks) for (const s of streaks) {
    if (!s.visible) continue;
    const u = s.userData; u.t -= dt; if (u.t <= 0) { s.visible = false; continue }
    const k = 1 - u.t / u.dur, pos = s.geometry.attributes.position; V.lerpVectors(u.from, u.to, Math.max(0, k - .3)); pos.setXYZ(0, V.x, V.y, V.z); V.lerpVectors(u.from, u.to, Math.min(1, k + .12)); pos.setXYZ(1, V.x, V.y, V.z); pos.needsUpdate = true
  }
  for (const c of chips) {
    if (!c.live) continue;
    c.t += dt;
    const k = c.t / c.life;
    if (k >= 1) { c.live = c.m.visible = false; continue }
    c.m.scale.setScalar(c.size * (.25 + k * .8)); c.m.position.y += c.rise * dt;
    c.m.material.opacity = (c.rise ? .28 : .65) * (1 - k)
  }
  if (shells.length) {
    for (const s of shells) {
      s.t += dt; if (s.rest) continue; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.a += s.s * dt;
      const g = deckHeight(s.p.x, s.p.z, hub.walker?.track ?? null) + .008;
      if (s.p.y < g) { s.p.y = g; if (s.v.y < -1) { sound.clink(.22); s.v.y *= -.35; s.v.x *= .5; s.v.z *= .5; s.s *= .5 } else { s.rest = true; s.a = PI / 2 } }
    }
    while (shells.length && shells[0].t > 7) shells.shift();
    shells.forEach((s, i) => { M.makeRotationFromEuler(new THREE.Euler(s.a, s.s, PI / 2)); M.setPosition(s.p); brass.setMatrixAt(i, M) }); brass.count = shells.length; brass.instanceMatrix.needsUpdate = true
  }
}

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
    return !!inCraftWay(x, y, z) || y <= deckHeight(x, z, p.track) || y < 0 && overWater(x, z) || insideBuilding(x, z, y)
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

function fire() {
  const p = shooter();
  if (!p || hub.wheel || cool > 0 || drawT > .05) return;
  const w = gun();
  // Fists in the car: the gun is away and the trigger does nothing.
  if (p.car && w.melee || p.task || p.hang || p.water != null && !p.car) return;
  const own = !!vehicleGun(), fitted = own ? 0 : mods[weapon];
  if (!own && w.mag) {
    // A shell gun can be fired half loaded.
    if (loading > 0) { if (w.shells && rounds[weapon]) loading = 0; else return }
    if (rounds[weapon] <= 0) { held = false; if (!w.thrown) dry(); return reload() }
    if (!armoury.endless) rounds[weapon]--
  }
  cool = w.cool; sinceShot = 0; busy = 1.5;
  if (!flashes) setupFx();
  const cam = hub.camera;
  let d, c;
  if (p.car) { carAim(); d = aimDir.clone(); c = aimFrom.clone(); if (w.sticky || w.grenade) c.y += .5 }
  else { d = cam.getWorldDirection(new THREE.Vector3()); c = cam.position }
  if (w.melee) return punchNpc(p, d);
  p.aim = 1.6;
  const loud = (w.noise ?? 100) * (fitted & 1 ? .2 : 1);
  if (loud) { hub.police?.shot(p, loud); shotT = .08; shotLoud = loud }
  if (w.grenade || w.sticky) { w.grenade ? grenade(p, c, d, cam) : stickyThrow(d, cam); if (!rounds[weapon] && spare[weapon]) { loading = loadFor = w.load } else if (!rounds[weapon]) setTimeout(spent, 350); return }
  // Recoil: up, and sideways in a pattern that can be learnt.
  streak++;
  const calm = (fitted & 4 ? .7 : 1) * (p.crouch ? .8 : 1) * (1 - .18 * (p.aimK || 0)), up = w.kick * calm * (.85 + Math.random() * .3) * (w.auto ? Math.min(1.25, .7 + streak * .07) : 1);
  const stray = strayNow(w, hub.walker);
  p.pitch = Math.min(1.42, p.pitch + up); climb += up * .7; if (!p.car) p.yaw += (w.side || 0) * calm * (sin(streak * .9) + (Math.random() - .5) * 1.2);
  hub.gunKick = Math.min(1.4, hub.gunKick * .5 + .55 + w.kick * 12);
  bloom = Math.min(.075, bloom + w.kick * (hub.walker?.aimK > .5 ? .35 : .8));
  if (w.kick > .03) shake = Math.max(shake, w.kick * 2.2);
  if (w.rocket) return rocket(p, c, d, cam, w);
  const m = muzzlePos(new THREE.Vector3(), cam), dir = new THREE.Vector3(), at = new THREE.Vector3(), first = viewShown();
  const victims = new Map();
  let carHits = 0, wrecked = false, solid = false, crewHit = false, headIn = false;
  for (let i = 0; i < w.pellets; i++) {
    const a = Math.random() * 2 * PI, r = stray * .5 * Math.sqrt(Math.random());
    dir.copy(d).addScaledVector(V.set(1, 0, 0).applyQuaternion(cam.quaternion), cos(a) * r).addScaledVector(U.set(0, 1, 0).applyQuaternion(cam.quaternion), sin(a) * r).normalize();
    const hit = march(p, c, dir, w.range + 6, true), {t, victim, car} = hit;
    const near = w.range * .35, dmg = w.dmg * (t <= near ? 1 : 1 - (1 - (w.far ?? .6)) * Math.min(1, (t - near) / (w.range - near)));
    at.copy(c).addScaledVector(dir, t);
    let struck = null;
    if (car) { struck = shootCar(car, hit.into, dmg); carHits++; wrecked ||= !!car.dead || struck.killed; headIn ||= struck.head; if (struck.hurt) crewHit = true }
    if (w.pellets === 1 || i % 2 === 0) streakAt(m, at);
    if (hit.solid) {
      solid = true;
      if (victim) chip(at, 0x8d3326, .26); else if (car) {
        // Glass goes white, tyres sigh, and metal sparks and keeps the hole.
        const glass = struck.on === 'glass';
        chip(at, glass ? 0xe8f3f4 : struck.on === 'tyre' ? 0x2a2a2a : 0xffd27a, glass ? .5 : .3, glass ? .32 : .18);
        if (struck.hurt && w.pellets < 3) chip(at, 0x8d3326, .2);
        if (struck.on === 'tyre') sound.hush();
        if (w.pellets === 1 || i % 2 === 0) dent(car, hit.into, glass)
      }
      else if (hit.bare) chip(at, 0xffd27a, .6, .3, .3);
      else if (at.y > .02 || !overWater(at.x, at.z)) { const n = facing(at, p.track); hole(at, n); if (w.pellets === 1 || i % 3 === 0) chip(at.addScaledVector(n, .08), 0xb9b2a4, .5, .5, .3) } else chip(at, 0xe6f2f2, .7, .5, 1.2)
    }
    if (victim) {
      const v = victims.get(victim) || {dmg: 0, x: dir.x, z: dir.z, head: false}, h = at.y - victim.y, crown = top(victim), head = h > crown - .27 * (victim.tall || 1);
      // Head three times, legs two thirds, and a vest takes a third off the chest.
      v.head ||= head; v.dmg += dmg * (head ? 3.2 : h < crown * .45 ? .65 : victim.vest ? .66 : 1); v.leg = !head && h < crown * .45;
      victims.set(victim, v)
    }
  }
  flashAt(m, (first ? .2 - .1 * (hub.walker?.aimK || 0) : .42) * (w.pellets > 1 ? 1.6 : fitted & 1 ? .25 : 1) * (w.noise > 110 ? 1.25 : 1), first);
  if (!(fitted & 1)) chip(m, 0xcfcac0, first ? .1 : .28, .5, .5);
  if (!own && !w.shells) eject(first ? viewMuzzle(new THREE.Vector3(), true) : V.copy(m).addScaledVector(d, -.35).clone(), new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion));
  let down = false, head = false;
  for (const [n, v] of victims) {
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
    down = true;
    const l = hypot(v.x, v.z) || 1;
    // closer hits push harder (shotgun at point blank)
    const k = w.push * (w.pellets > 1 ? Math.max(.3, 1 - hypot(n.x - p.x, n.z - p.z) / w.range) * 1.6 : 1);
    knock(n, v.x / l * k, v.z / l * k); topple(n, p)
  }
  if (loud > 30) hub.alarm?.(p.x, p.z, 26);
  if (victims.size || carHits) landed(down || wrecked, head || headIn);
  if (victims.size || crewHit) cry(); else if (solid) impact();
  if (carHits) thud();
  (fitted & 1 ? sound.hush : sound[w.snd])();
  if (!own && w.mag && !rounds[weapon]) { held = false; if (spare[weapon]) setTimeout(() => { if (!rounds[weapon]) reload() }, 260) }
}
// Puños: hit whoever is within 1.5 m in front.
function punchNpc(p, d) {
  hub.punchT = .25; hub.punchHand = 1 - (hub.punchHand || 0);
  const l = hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l;
  for (const n of everyone()) {
    if (!n.live || n.st === 1) continue;
    const dx = n.x - p.x, dz = n.z - p.z, dd = hypot(dx, dz);
    if (dd > 1.6 || dd > .5 && (dx * fx + dz * fz) / dd < .5) continue;
    sound.punch(); n.hp = (n.hp ?? 28) - WEAPONS[0].dmg;
    if (n.hp > 0) { landed(false, false); if (n.armed) hub.gunmen.wound(n, {dmg: 13}); else { flee(n, p); n.shove = .35; if (hub.police?.blame !== false) hub.police?.crime('hit', n) } return }
    landed(true, false); knock(n, fx * 5, fz * 5); topple(n, p); return
  }
  // Or the car in front.
  const car = carAt(carsNear(p.x, p.z, 8), p.x + fx * 1.1, (p.y ?? 0) + 1, p.z + fz * 1.1, .25);
  if (car) { damageCar(car, 4); thud() } else whoosh()
}
// Left button: pull the trigger (automatic weapons keep firing while held).
function trigger(on) {
  held = on && (loading <= 0 || !!WEAPONS[weapon].shells);
  if (on) fire()
}

// ---- grenades: thrown in an arc, bounce once, blow up after 2.5 s ----
function grenade(p, c, d, cam) {
  if (!nadeGeo) { nadeGeo = new THREE.IcosahedronGeometry(.09, 1); nadeMat = new THREE.MeshBasicMaterial({color: 0x4d5a3a}) }
  let g = nades.find(o => !o.live);
  if (!g) {
    if (nades.length >= 4) return;
    const mesh = new THREE.Mesh(nadeGeo, nadeMat); mesh.frustumCulled = false; scene.add(mesh);
    g = {mesh, live: false, v: new THREE.Vector3(), t: 0, bounced: false}; nades.push(g)
  }
  muzzlePos(g.mesh.position, cam);
  g.v.set(d.x * 13, d.y * 13 + 4.5, d.z * 13);
  g.t = 0; g.bounced = false; g.live = g.mesh.visible = true;
  hub.throwT = .3;
  whoosh()
}
function stepNade(g, dt) {
  const pos = g.mesh.position, v = g.v, tr = hub.walker?.track ?? null;
  g.t += dt;
  if (g.t >= 2.5) { g.live = g.mesh.visible = false; explode(pos.x, pos.y, pos.z, 5); return }
  v.y -= 20 * dt;
  const ox = pos.x, oz = pos.z;
  pos.addScaledVector(v, dt);
  if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; v.x *= -.4; v.z *= -.4 }
  const gy = deckHeight(pos.x, pos.z, tr) + .09;
  if (pos.y <= gy) {
    pos.y = gy;
    if (!g.bounced && v.y < -1) { g.bounced = true; v.y *= -.4; v.x *= .6; v.z *= .6; thud() }
    else { v.y = 0; v.x *= Math.max(0, 1 - 6 * dt); v.z *= Math.max(0, 1 - 6 * dt) }
  }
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
  b.st = 2; b.att = att; b.t = 0; beep();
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
  flashAt(m, .9, viewShown()); chip(m, 0xd8d4ca, 1.4, 1.1, .4);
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
  r.g.children[2].scale.setScalar(.8 + Math.random() * .6)
}
// power: hp taken from a car at the centre (falls off to the edge); direct:
// the car hit, destroyed outright.
function explode(x, y, z, R = 8, direct = null, power = R * 30) {
  if (!blastGeo) blastGeo = new THREE.IcosahedronGeometry(1, 1);
  let b = blasts.find(o => !o.live);
  if (!b) {
    if (blasts.length >= 3) b = blasts[0];
    else {
      const fl = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0xffa030, transparent: true, depthWrite: false, fog: false}));
      const smoke = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0x6e6a62, transparent: true, depthWrite: false}));
      for (const o of [fl, smoke]) { o.frustumCulled = false; scene.add(o) }
      b = {fl, smoke, live: false, t: 0, x: 0, y: 0, z: 0}; blasts.push(b)
    }
  }
  Object.assign(b, {live: true, t: 0, x, y, z, sc: R / 8});
  b.fl.visible = b.smoke.visible = true;
  const P = hub.walker || {x: hub.x, z: hub.z}, dist = hypot(x - P.x, z - P.z);
  boom(Math.max(.3, 1 - dist / 200));
  if (dist < 25 * R / 8) shake = Math.max(shake, .5 * (1 - dist / 25) + .1);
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


export { aimClick, aimCross, aiming, bars, carArmed, cycleWeapon, detonate, fx, gunHud, selectWeapon, shotLit, trigger, wheelKey, wheelMove };
