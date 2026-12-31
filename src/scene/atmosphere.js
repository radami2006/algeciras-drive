import { beacons } from './monument.js';
import { hub, register } from '../core/hub.js';
import { hypot, max, min } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { lite, low } from '../core/graphics.js';
import { T, activeCells, camera, material, scene } from './world.js';
import { atm, skyU, sunDir, LAMPS } from './skystate.js';
register({ get updateAtmosphere() { return updateAtmosphere }, get atmosphere() { return state } });

// The living sky: a day/night cycle on hub.clock, four weather moods on
// hub.weather, rain, distant lightning, lamp pools and fog. Everything here
// mutates the shared uniform objects of skystate.js in place.

const LAT = 36.13 * Math.PI / 180, DECL = 12 * Math.PI / 180; // late August over the bay
const NOON = 13.7;           // local solar noon (CEST), hours
// The sun's bearing is squeezed towards the south so that morning and evening
// light rakes along the north-south avenues instead of hiding behind blocks.
const SOUTHING = .72;
const ROCK = [8510, -1200];  // the Rock of Gibraltar in local metres (approximate)
const KINDS = ['despejado', 'levante', 'poniente', 'lluvia'];

hub.clock = { hour: 18.5, rate: 1 / 60 }; // game hours per real second: 1 h = 60 s
hub.weather = { kind: 'despejado', k: 1 };

const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) };
const mix = (a, b, t) => a + (b - a) * t;

// Position of a body for an hour angle (radians from the meridian) and declination.
function body(H, dec, out, squeeze = 1) {
  const sa = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sa)));
  const ca = Math.max(-1, Math.min(1, (Math.sin(dec) - sa * Math.sin(LAT)) / (Math.cos(alt) * Math.cos(LAT) + 1e-9)));
  let az = Math.acos(ca);              // from north, towards the east in the morning
  if (Math.sin(H) > 0) az = 2 * Math.PI - az;
  az = Math.PI + (az - Math.PI) * squeeze;
  // +X east, +Z south, +Y up
  out.set(Math.sin(az) * Math.cos(alt), sa, -Math.cos(az) * Math.cos(alt));
  return alt
}

// Keyframes by sun altitude in degrees: [deg, r, g, b].
function keyed(keys, deg, out) {
  let i = 0;
  while (i < keys.length - 2 && deg > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const t = clamp01((deg - a[0]) / (b[0] - a[0]));
  out[0] = mix(a[1], b[1], t); out[1] = mix(a[2], b[2], t); out[2] = mix(a[3], b[3], t)
}
const HAZE = [[-18, .07, .115, .215], [-9, .13, .165, .31], [-4, .44, .33, .44], [1, .93, .56, .4], [6, .99, .7, .44], [10, 1, .76, .5], [14, .97, .83, .62], [24, .93, .87, .73], [38, .75, .84, .9], [70, .72, .82, .9]];
const ZENITH = [[-18, .022, .048, .125], [-9, .045, .085, .205], [-4, .12, .16, .36], [1, .23, .3, .54], [6, .24, .38, .63], [14, .22, .43, .71], [38, .18, .43, .78], [70, .16, .41, .77]];
const AMBIENT = [[-18, .088, .128, .225], [-9, .115, .15, .255], [-3, .21, .205, .3], [1, .34, .29, .36], [6, .4, .34, .37], [14, .4, .37, .4], [30, .325, .4, .5], [70, .33, .41, .53]];
const SUN = [[-1.1, 0, 0, 0], [1, .55, .22, .1], [5, 1.5, .76, .35], [12, 1.95, 1.18, .58], [23, 1.85, 1.27, .72], [38, 1.25, 1.06, .82], [70, 1.1, 1, .84]];
const GLOW = [[-9, .1, .08, .22], [-3, .85, .32, .26], [3, 1, .52, .22], [12, 1, .7, .4], [30, 1, .88, .65], [70, 1, .95, .85]];
// Share of homes and shops with the light on, by hour.
const HOMES = [[0, .34], [1.5, .16], [3, .07], [5.5, .08], [7, .36], [9, .2], [17, .2], [19, .4], [21, .56], [23, .46], [24, .34]];
const SHOPS = [[0, .22], [6, .2], [8, .7], [20, .95], [22, .85], [23.5, .4], [24, .22]];
function byHour(keys, h) {
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1][0]) i++;
  return mix(keys[i][1], keys[i + 1][1], clamp01((h - keys[i][0]) / (keys[i + 1][0] - keys[i][0])))
}

const haze = [0, 0, 0], zen = [0, 0, 0], amb = [0, 0, 0], sunc = [0, 0, 0], glow = [0, 0, 0];
const moonDir = new T.Vector3(), trueSun = new T.Vector3(), lightDir = new T.Vector3();
const lastShadow = new T.Vector3(0, -1, 0);

const wt = { despejado: 1, levante: 0, poniente: 0, lluvia: 0 }; // smoothed mood weights
let wet = 0, flash = 0, nextFlash = 8, wallLast = performance.now();
let nextChange = 22.5, lastHour = -1, lastFog = -1, lastFrame = -1e9;
const state = { alt: 0, wt, get wet() { return wet } };

// ---- fog: the game writes the fog colour every frame; keep it on the haze ----
const fog = scene.fog;
let fogBase = fog.density, fogMul = 1, hillFog = 0;
Object.defineProperty(fog, 'density', { get: () => fogBase * fogMul, set: v => { fogBase = v }, configurable: true });
const hillTint = [.78, .8, .76];
function paintFog() {
  const h = atm.hazeTint.value, k = hillFog;
  fog.color.setRGB(h.x * mix(1, hillTint[0], k), h.y * mix(1, hillTint[1], k), h.z * mix(1, hillTint[2], k), T.SRGBColorSpace);
  scene.background.copy(fog.color)
}
fog.color.setHex = function (hex) { hillFog = hex === 0x929f9d ? 1 : 0; paintFog(); return this };

// ---- rain: one draw call of animated streaks, positions computed on the GPU ----
// Drawn on their own layer: the shadow, mirror and reflection passes skip them.
const GLOW_LAYER = 1;
camera.layers.enable(GLOW_LAYER);
let rain = null;
function makeRain() {
  const n = lite ? 500 : low ? 1100 : 2200;
  const seed = new Float32Array(n * 6), end = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random(), b = Math.random(), c = Math.random();
    for (let j = 0; j < 2; j++) { seed.set([a, b, c], (i * 2 + j) * 3); end[i * 2 + j] = j }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3));
  g.setAttribute('seed', new T.BufferAttribute(seed, 3));
  g.setAttribute('tip', new T.BufferAttribute(end, 1));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { time: skyU.time, rainK: { value: 0 }, hazeTint: atm.hazeTint, nightK: atm.nightK },
    vertexShader: `
      attribute vec3 seed; attribute float tip;
      uniform float time,rainK; varying float a;
      void main(){
        float fall=fract(seed.y-time*(.8+seed.x*.35));
        vec2 xz=cameraPosition.xz+mod(seed.xz*47.-cameraPosition.xz,47.)-23.5;
        float y=cameraPosition.y-9.+fall*26.;
        vec3 p=vec3(xz.x,y,xz.y)+tip*vec3(.35,1.15,.12);
        float vis=step(seed.z,rainK);
        a=(1.-tip*.85)*vis*smoothstep(0.,.1,fall)*smoothstep(1.,.85,fall);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying float a; uniform vec3 hazeTint; uniform float nightK;
      void main(){ gl_FragColor=vec4(mix(vec3(.82,.88,.96),hazeTint*1.4,.35)*(1.-.55*nightK),a*.34); }`
  });
  rain = new T.LineSegments(g, m);
  rain.frustumCulled = false;
  rain.renderOrder = 8;
  rain.layers.set(GLOW_LAYER);
  rain.visible = false;
  scene.add(rain)
}

// ---- street lamps ----
// The districts draw their lamps inside closures, so the lamp heads are read
// back from the finished cell geometry: a short run of vertices in one of the
// lamp-head paints, small, and well above the ground. Districts that add lamps
// must use one of these paints for the lit part or they will stay dark.
const HEAD_PAINTS = [0xd7d8cb, 0xf3e8bd, 0xd9dcd6, 0xeeeade, 0xf2efd8, 0xefe6c8, 0xe8e2c6, 0xe9dfb7,
  0xf3f1e6, 0xeceae0, 0xf1eed9, 0xe9e6d6, 0xd9dcd4, 0xe8e6da, 0xf1ead0, 0xe7e6d8, 0xe8dca8, 0xdfded6];
const headRatios = HEAD_PAINTS.map(hex => { const c = new T.Color(hex); return [c.r / c.g, c.b / c.g] });
const headCache = new WeakMap();   // cell -> [x, y, z, height above ground]...
function scanCell(cell) {
  const heads = [];
  for (const m of cell.children) {
    if (m.material !== material) continue;
    const P = m.geometry.attributes.position.array, C = m.geometry.attributes.color.array;
    if (!P) continue;
    for (let i = 0; i < C.length;) {
      const g = C[i + 1], r = C[i] / g, b = C[i + 2] / g;
      let hit = false;
      if (g > .3) for (const q of headRatios) if (Math.abs(r - q[0]) < .0015 && Math.abs(b - q[1]) < .0015) { hit = true; break }
      if (!hit) { i += 3; continue }
      let x = P[i], y = P[i + 1], z = P[i + 2], X = x, Y = y, Z = z, j = i + 3;
      for (; j < C.length; j += 3) {
        const k = C[j + 1];
        if (Math.abs(C[j] / k - r) > .0015 || Math.abs(C[j + 2] / k - b) > .0015) break;
        x = min(x, P[j]); X = max(X, P[j]); y = min(y, P[j + 1]); Y = max(Y, P[j + 1]); z = min(z, P[j + 2]); Z = max(Z, P[j + 2])
      }
      const vertices = (j - i) / 3;
      i = j;
      if (vertices < 12 || max(X - x, Z - z) > 1.15 || Y - y > .75 || hypot(X - x, Z - z) < .15) continue;
      const cx = (x + X) / 2, cz = (z + Z) / 2, h = y - elevation(cx, cz);
      if (h > 2.4 && h < 26) heads.push([cx, (y + Y) / 2, cz, min(h, 11)])
    }
  }
  return heads
}

hub.readLamps = cell => headCache.set(cell, scanCell(cell));

// Every lamp head in view gets a halo; all of them share one draw call.
const HALOS = 1400;
let halo = null;
const lit = [];                    // light pools: neighbouring heads merged
let cellsKey = 0, lampX = Infinity, lampZ = Infinity;
function makeHalo() {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(HALOS * 3), 3).setUsage(T.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  halo = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending,
    uniforms: { lampK: atm.lampK, wetK: atm.wetK, span: { value: 700 } },
    vertexShader: `
      uniform float span,wetK; varying float far;
      void main(){
        vec4 v=viewMatrix*vec4(position,1.);
        float d=length(v.xyz);
        v.xyz*=1.-min(.6,d*.2)/d;
        far=smoothstep(300.,620.,d);
        gl_PointSize=clamp(span*(2.1+1.4*wetK)/d,3.,span*.16);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform float lampK; varying float far;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float core=1.-smoothstep(.05,.2,r), haze=pow(max(0.,1.-r),2.6);
        vec3 c=vec3(1.,.9,.68)*core+vec3(1.,.55,.2)*haze*.5;
        gl_FragColor=vec4(c*lampK*(1.-.75*far),1.);
      }`
  }));
  halo.frustumCulled = false;
  halo.renderOrder = 7;
  halo.visible = false;
  halo.layers.set(GLOW_LAYER);
  scene.add(halo)
}
// Reads new cells for a couple of milliseconds per call, so entering a
// district at night stays smooth.
const grounded = new WeakMap();
function gatherLamps() {
  const until = performance.now() + 2.5;
  let k = 0;
  for (const cell of activeCells.values()) {
    if (!headCache.has(cell)) {
      if (performance.now() > until) continue;
      headCache.set(cell, scanCell(cell))
    }
    k = Math.imul(k, 31) + cell.id | 0
  }
  if (k === cellsKey) return;
  cellsKey = k;
  lampX = Infinity;
  lit.length = 0;
  const a = halo.geometry.attributes.position;
  let n = 0;
  for (const cell of activeCells.values()) for (const [x, y, z, h] of headCache.get(cell) || []) {
    if (n < HALOS) a.setXYZ(n++, x, y, z);
    const near = lit.find(q => Math.abs(q.x - x) < 5.5 && Math.abs(q.z - z) < 5.5);
    if (near) {
      near.x += (x - near.x) / ++near.n; near.y += (y - near.y) / near.n; near.z += (z - near.z) / near.n
    } else lit.push({ x, y, z, h, n: 1, d: 0 })
  }
  // Lamps of the landmarks draw their own glare; the low ones light the ground.
  const cam = hub.camera.position;
  for (const b of beacons) {
    if (Math.abs(b[0] - cam.x) > 260 || Math.abs(b[2] - cam.z) > 260) continue;
    if (!grounded.has(b)) grounded.set(b, b[1] - elevation(b[0], b[2]));
    const h = grounded.get(b);
    if (h > 2 && h < 12 && !lit.some(q => Math.abs(q.x - b[0]) < 5.5 && Math.abs(q.z - b[2]) < 5.5)) lit.push({ x: b[0], y: b[1], z: b[2], h: min(h, 11), n: 1, d: 0 })
  }
  a.needsUpdate = true;
  halo.geometry.setDrawRange(0, n)
}
// The nearest lamps light the street; the last ones fade in and out.
function placeLamps(px, pz) {
  if (hypot(px - lampX, pz - lampZ) < 1) return;
  lampX = px; lampZ = pz;
  for (const q of lit) q.d = hypot(q.x - px, q.z - pz);
  lit.sort((a, b) => a.d - b.d);
  const edge = lit.length > LAMPS ? lit[LAMPS].d : 1e9;
  hub.lampHeads=atm.lamps.value;
  let span = 0;
  atm.lamps.value.forEach((v, i) => {
    const q = lit[i];
    if (!q) return v.set(0, -1e5, 0, 1);
    v.set(q.x, q.y, q.z, max(.5, (8.5 + q.h * 1.35) * smooth(edge, edge * .72, q.d)));
    span = max(span, q.d + v.w)
  });
  atm.lampSpan.value.set(px, pz, span)
}

// ---- weather ----
function pickWeather() {
  const r = Math.random();
  return r < .34 ? 'despejado' : r < .6 ? 'levante' : r < .86 ? 'poniente' : 'lluvia'
}
// Pass true as the second argument to skip the slow transition.
function setWeather(kind, instant = false) {
  if (!KINDS.includes(kind)) return;
  hub.weather.kind = kind;
  nextChange = (hub.clock.hour + 4 + Math.random() * 3) % 24; // stay on the chosen mood a few hours
  if (instant) {
    for (const k of KINDS) wt[k] = +(k === kind);
    hub.weather.k = 1;
    wet = wt.lluvia;
    flash = 0;
    apply(0)
  }
  hub.invalidate?.()
}
function setHour(h, instant = false) {
  hub.clock.hour = ((h % 24) + 24) % 24;
  nextChange = (hub.clock.hour + 3 + Math.random() * 3) % 24; // a jump is not a change of weather
  lastShadow.set(0, -1, 0);
  lastHour = -1;
  if (instant) apply(0);
  hub.invalidate?.()
}
hub.setWeather = setWeather;
hub.setHour = setHour;

function hoursUntil(h, target) { return ((target - h) % 24 + 24) % 24 }

function step(wall) {
  const clock = hub.clock, W = hub.weather;
  clock.hour = (clock.hour + clock.rate * wall + 24) % 24;
  if (hoursUntil(clock.hour, nextChange) > 12) {
    // The mood changes every few game hours.
    let k = pickWeather(), guard = 0;
    while (k === W.kind && guard++ < 6) k = pickWeather();
    W.kind = k;
    nextChange = (clock.hour + 3 + Math.random() * 3) % 24
  }
  // Smooth the mood weights, about twelve seconds to cross over.
  for (const k of KINDS) {
    const target = k === W.kind ? 1 : 0;
    wt[k] += clamp01(wall / 12) * (target - wt[k]) * (target ? 1 : 1.4)
  }
  W.k = wt[W.kind]
}

function apply(wall) {
  const clock = hub.clock;
  const H = (clock.hour - NOON) * Math.PI / 12;
  const alt = body(H, DECL, trueSun, SOUTHING);
  body(H + Math.PI - .3, -.09, moonDir);
  const deg = alt * 180 / Math.PI;
  const wl = wt.levante, wp = wt.poniente, wr = wt.lluvia;
  const night = smooth(.08, -.2, trueSun.y);
  const dayK = 1 - night;

  keyed(HAZE, deg, haze); keyed(ZENITH, deg, zen); keyed(AMBIENT, deg, amb);
  keyed(SUN, deg, sunc); keyed(GLOW, deg, glow);
  // Moon: cool direct light whenever it is up and the sun is gone.
  const moonUp = smooth(-.02, .12, moonDir.y);
  const moonW = moonUp * (1 - smooth(-.1, -.02, trueSun.y));
  sunc[0] += .13 * moonW; sunc[1] += .195 * moonW; sunc[2] += .34 * moonW;
  atm.litK.value = byHour(HOMES, clock.hour);
  atm.shopK.value = byHour(SHOPS, clock.hour);

  // Weather moods.
  const lum = (haze[0] * .3 + haze[1] * .59 + haze[2] * .11);
  for (let i = 0; i < 3; i++) {
    const warm = [1.1, 1.04, .95][i], add = [.08, .07, .06][i] * dayK;
    haze[i] = mix(haze[i], haze[i] * warm + add, wl);
    haze[i] *= mix(1, [.93, .99, 1.06][i], wp);
    haze[i] = mix(haze[i], lum * [.9, .95, 1][i] * .82, wr * .85);
    zen[i] = mix(zen[i], mix(zen[i], haze[i], .55), wl);
    zen[i] *= mix(1, [.86, .93, 1.1][i], wp);
    zen[i] = mix(zen[i], haze[i] * .72, wr);
    const g = amb[0] * .3 + amb[1] * .59 + amb[2] * .11;
    amb[i] = mix(amb[i], g, wr * .45) * (1 - .12 * wr) * (1 + .05 * wl);
    sunc[i] *= (1 - .2 * wl) * (1 + .05 * wp) * (1 - .9 * wr);
    glow[i] *= (1 - .45 * wl) * (1 - .8 * wr)
  }
  // Distant lightning behind the rain.
  nextFlash -= wall;
  if (wr > .6 && nextFlash < 0 && dayK > .0) { hub.emit('thunder'); flash = 1; nextFlash = 9 + Math.random() * 16 }
  flash = max(0, flash - wall * 2.6);
  const strike = flash > 0 ? flash * flash * (.6 + .4 * Math.sin(flash * 40)) * wr : 0;
  for (let i = 0; i < 3; i++) amb[i] += strike * .35;

  atm.hazeTint.value.set(haze[0], haze[1], haze[2]);
  atm.skyZenith.value.set(zen[0], zen[1], zen[2]);
  atm.skyAmbient.value.set(amb[0], amb[1], amb[2]);
  atm.sunTint.value.set(sunc[0], sunc[1], sunc[2]);
  atm.skyGlow.value.set(glow[0], glow[1], glow[2]);
  atm.nightK.value = night;
  const lamps = smooth(.24, .05, trueSun.y);
  atm.lampK.value = lamps;
  atm.sunTrue.value.copy(trueSun);
  atm.moonTrue.value.copy(moonDir);
  wet += (wr - wet) * clamp01(wall * (wr > wet ? .35 : .03));
  atm.wetK.value = wet;

  // Light direction: sun, or the moon after dusk; never lower than ~9 degrees.
  // Both are dark at the hand-over, so the jump in direction is not seen.
  const src = trueSun.y > -.02 ? trueSun : moonDir;
  const y = max(src.y, .16), hz = hypot(src.x, src.z) || 1, f = Math.sqrt(max(0, 1 - y * y)) / hz;
  lightDir.set(src.x * f, y, src.z * f);
  sunDir.copy(lightDir);
  // Redraw the shadow cache in small steps, about every two seconds, so that
  // shadows creep instead of jumping.
  if (lightDir.dot(lastShadow) < Math.cos((low ? 1.2 : .5) * Math.PI / 180)) {
    lastShadow.copy(lightDir);
    hub.lastSunX = Infinity
  }

  // Sky dome parameters.
  const cover = .36 * wt.despejado + .5 * wl + .16 * wp + 1 * wr;
  skyU.cover.value = cover;
  skyU.gloom.value = wr * .85 + wl * .1;
  skyU.capK.value = wl * dayK + wl * .6 * night;
  skyU.wind.value = .0035 * wt.despejado + .014 * wl + .006 * wp + .008 * wr;
  skyU.flash.value = strike;
  const cam = hub.camera?.position;
  if (cam) {
    const dx = ROCK[0] - cam.x, dz = ROCK[1] - cam.z, d = hypot(dx, dz) || 1;
    skyU.rock.value.set(dx / d, dz / d, (560 - cam.y) / d)
  }
  fogMul = 1 + 1.0 * wl - .5 * wp + 1.8 * wr;
  paintFog();

  if (rain) {
    rain.visible = wr > .03;
    rain.material.uniforms.rainK.value = clamp01(wr * 1.05);
  }
  // Lamps only matter in the dark.
  halo.visible = lamps > .02;
  if (halo.visible && cam) {
    halo.material.uniforms.span.value = hub.renderer.domElement.height;
    gatherLamps();
    placeLamps(hub.walker?.x ?? cam.x, hub.walker?.z ?? cam.z)
  }
  state.alt = deg
}

// game.js calls this once per frame with dt. A one-second pulse calls it with
// no argument, for when the frame loop sleeps. Both advance the clock by the
// wall time since the last call of either kind, so time is never counted twice.
// 1 game hour = 60 s. Menus and the map stop the clock.
function updateAtmosphere(dt) {
  const now = performance.now(), pulse = dt === undefined;
  if (pulse && now - lastFrame < 900) return false;
  if (!pulse) lastFrame = now;
  const paused = document.hidden || (hub.mode && hub.mode !== 'flight');
  const wall = paused ? 0 : min(2, (now - wallLast) / 1000);
  wallLast = now;
  if (paused) return false;
  skyU.time.value = (skyU.time.value + wall) % 4000;
  step(wall);
  apply(wall);
  const raining = wt.lluvia > .03;
  // Wake the sleeping frame loop only when the picture really changed.
  const moved = Math.abs(hub.clock.hour - lastHour) > .01 || Math.abs(fogMul - lastFog) > .004;
  if (moved || raining) {
    lastHour = hub.clock.hour; lastFog = fogMul;
    if ((pulse || raining)) hub.invalidate?.()
  }
  return moved || raining
}
makeRain();
makeHalo();
apply(0);

setInterval(() => updateAtmosphere(), 1000);
