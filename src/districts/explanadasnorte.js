import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { floor } from '../core/network.js';
import { insideRing, solidCircle } from '../core/roam.js';
import { box, cylinder } from '../scene/world.js';
import { fence } from './trazos.js';
import { open, pathOf, site, roadGap } from './campo.js';
register({ get explanadasnorte() { return explanadasnorte } });

// Two open grounds of the north that the map gives as a net of streets or as
// nothing at all: the earth field of the fair, beside the football ground of
// Las Palomas, and the driving-test ground of La Menacha, beside the stadium.
// Outlines, light poles and lines: PNOA orthophoto (IGN, CC BY 4.0). The height
// of the poles is approximate.
const EARTH = [-2015, -1284, -2003, -1282, -1988, -1296, -1970, -1311, -1953, -1304, -1907, -1303, -1899, -1282, -1898, -1186, -1910, -1176, -1937, -1170, -1951, -1163, -1996, -1159, -2011, -1163, -2015, -1180];
const TESTS = [-2399, -3778.5, -2342.5, -3778.5, -2347, -3742, -2353, -3696, -2359, -3636, -2363.5, -3601, -2402, -3600, -2408.5, -3640, -2411, -3668, -2417, -3670, -2411.5, -3715, -2407, -3753];
const boxOf = p => { const x = p.filter((_, i) => !(i % 2)), z = p.filter((_, i) => i % 2); return [Math.min(...x) - 3, Math.min(...z) - 3, Math.max(...x) + 3, Math.max(...z) + 3] };

function earth(c, detail) {
  const p = pathOf(EARTH);
  // Hues that the ground shader takes for earth, not for paving stones.
  c.fillStyle = '#cdb585'; c.fill(p); c.strokeStyle = '#c2aa7b'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(p);
  c.save(); c.clip(p);
  // Wheel tracks, paler where most cars go.
  c.lineCap = 'round';
  for (const [w, k, a] of [[9, '#dac18d', .5], [3, '#bca678', .35], [1.2, '#dcc491', .5]]) { c.globalAlpha = a; c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(-1963, -1312); c.lineTo(-1964.5, -1175); c.moveTo(-1922, -1300); c.lineTo(-1922, -1178); c.moveTo(-2012, -1262); c.quadraticCurveTo(-1995, -1292, -1905, -1292); c.moveTo(-2010, -1186); c.lineTo(-1902, -1186); c.stroke() }
  if (detail) { c.globalAlpha = .22; c.fillStyle = '#a58f68'; for (let i = 0; i < 260; i++) { const s = Math.sin(i * 91.7) * 9301.3, t = Math.sin(i * 47.3) * 4391.7, x = -2016 + 120 * (s - floor(s)), z = -1312 + 155 * (t - floor(t)); c.fillRect(x, z, .5 + (i % 5) * .3, .3) } }
  c.restore()
}
function tests(c, detail) {
  const p = pathOf(TESTS), W = '#e4e4df', Y = '#d9a63c';
  c.fillStyle = '#3d3f45'; c.fill(p); c.strokeStyle = '#cfcdc6'; c.lineWidth = .5; c.stroke(p);
  c.save(); c.clip(p);
  const line = (k, w, dash, ...runs) => { c.strokeStyle = k; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); for (const r of runs) { c.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) c.lineTo(r[i], r[i + 1]) } c.stroke(); c.setLineDash([]) };
  // Bays at the northern end.
  const bays = []; for (let x = -2388; x < -2353; x += 2.5) bays.push([x, -3778, x, -3773.6]); for (let x = -2388; x < -2354; x += 2.5) bays.push([x, -3769.5, x + .5, -3759.5]); line(W, .16, [], ...bays, [-2388, -3764.6, -2352, -3763.4]);
  // Slow bends and the lanes between them.
  c.strokeStyle = Y; c.lineWidth = .22;
  for (const r of [0, .8]) { c.beginPath(); c.moveTo(-2381, -3747.5 + r); c.lineTo(-2393, -3748.4 + r); c.quadraticCurveTo(-2400 + r, -3747.5, -2400.5 + r, -3732); c.stroke(); c.beginPath(); c.moveTo(-2376, -3710.5 - r); c.lineTo(-2364, -3709 - r); c.quadraticCurveTo(-2358 - r, -3710, -2357 - r, -3726); c.stroke() }
  line(W, .18, [], [-2352, -3754, -2373, -3756], [-2349, -3744, -2373, -3746.5], [-2364, -3740, -2391, -3743], [-2364, -3734, -2393, -3737], [-2365, -3720, -2394, -3723], [-2366, -3713.5, -2393, -3717]);
  line(W, 1.6, [], [-2364, -3727, -2394, -3731]); line('#8c8d90', .9, [], [-2365, -3727.1, -2393, -3730.8]);
  // Garage, parallel parking and slalom.
  line(W, .18, [], [-2386, -3673, -2383.5, -3695, -2373, -3694, -2375, -3672], [-2407, -3735, -2413, -3675], [-2389, -3693, -2389.5, -3687], [-2398, -3659, -2402, -3602, -2365, -3599.5], [-2393, -3650, -2394, -3644], [-2390, -3646, -2394, -3606], [-2403.5, -3656, -2407, -3602]);
  line(Y, .18, [], [-2389, -3683, -2390.5, -3668], [-2391.6, -3683, -2393, -3668], [-2391, -3641, -2393, -3626], [-2395, -3641, -2397, -3626]);
  line(Y, .22, [1, .8], [-2394, -3702, -2397, -3684], [-2396, -3702, -2399, -3684], [-2359, -3685, -2362, -3685, -2360.5, -3666.5, -2363, -3667, -2361, -3648.5, -2364, -3649, -2362.5, -3630, -2365.5, -3630.4, -2364, -3613]);
  c.strokeStyle = Y; c.lineWidth = .2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(-2407 + i, -3681); c.lineTo(-2407 + i, -3672); c.stroke() } for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(-2407, -3681 + i * 1.8); c.lineTo(-2403, -3681 + i * 1.8); c.stroke() }
  // Yellow box in the north-western corner.
  c.beginPath(); for (let i = 0; i <= 4; i++) { c.moveTo(-2403 + i * 1.5, -3784); c.lineTo(-2397 + 0, -3778 - i * 1.5) } c.stroke();
  c.restore()
}
const layers = [[EARTH, earth], [TESTS, tests]].map(([p, draw]) => [boxOf(p), draw]);
const after = hub.finishRinconcillo;
hub.finishRinconcillo = (c, x, z, detail) => { after?.(c, x, z, detail); for (const [b, draw] of layers) if (x < b[2] && x + 120 > b[0] && z < b[3] && z + 120 > b[1]) { c.save(); draw(c, detail); c.restore() } };

// Light poles of the fair field, as they cast their shadows on the orthophoto.
const poles = [];
for (const x of [-1968.6, -1960.4, -1925.8, -1917.6]) for (let z = -1288; z < -1180; z += 11.2) poles.push([x, z]);
for (const x of [-1954.5, -1945, -1935]) for (const z of [-1288, -1278, -1189, -1178]) poles.push([x, z]);
for (const [x, z] of poles) if (open(x, z, .3, -9) && roadGap(x, z) > .9) { solidCircle(x, z, .12); site(x, z, detail => { const y = elevation(x, z); cylinder(x, z, y, .08, 7, 0x9aa0a0, detail ? 7 : 4); box(x, y + 6.9, z, 1.1, .1, .26, 0xd9d9d2, 1.57) }) }
// White kerb wall and railing round the test ground.
fence([[-2364, -3599], [-2359.4, -3636], [-2353.4, -3696], [-2347.4, -3742], [-2343, -3777]], { h: 1.7, plinth: .5, plinthColor: 0xe6e5df, color: 0xb9bebd, every: 2.6 });
fence([[-2399.5, -3779], [-2407.5, -3753], [-2412, -3715], [-2417.6, -3670.5]], { h: 1.9, plinth: .4, plinthColor: 0xe6e5df, kind: 'mesh', color: 0x97a09c, every: 3 });

const free = hub.keepClear;
hub.keepClear = (x, z) => x > -2420 && x < -1895 && (insideRing(x, z, EARTH) || insideRing(x, z, TESTS)) || !!free?.(x, z);
const explanadasnorte = { poles: poles.length };
export { explanadasnorte };
