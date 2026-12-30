import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { oleander, palm, stonePine } from '../scene/vegetation.js';
import { add, blob, box, cylinder, quad, tri } from '../scene/world.js';
import { sidiBouAbid } from './medina.js';
import { bastion, rampart } from './tangermurallas.js';
import { pave, roadGap } from './tangersuelo.js';
import { board, chair, clear, frame, hall, lettering, painted, panel, site, slab, table } from './tangerkit.js';

// Squares and single buildings of the old town of Tangier: the place de la
// Kasbah with its palace, the Zoco Grande with the mosque of Sidi Bou Abid, the
// Borj en-Naam and the esplanade under the walls. Outlines: OpenStreetMap (©
// its contributors, ODbL). Fronts compared by eye with the spherical photographs
// of visitors and of the regional tourist board in Google Maps and with
//   https://commons.wikimedia.org/wiki/File:Kasbah,_T%C3%A1nger,_Marruecos,_2015-12-11,_DD_26.JPG (D. Delso, CC BY-SA 4.0)
//   https://commons.wikimedia.org/wiki/File:Kasbah_Museum_of_Tangier_17092021_003.jpg (Yamen, CC BY-SA 4.0)
// Heights, windows and whatever those pictures do not show are approximate.
const rnd = (a, b = 0) => { const s = sin(a * 31.417 + b * 57.133) * 43758.5453; return s - floor(s) };
const LIME = 0xf4f3ec, TILE = 0x2c7a5a, TEAL = '#3fa48b';
const fill = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
const lime = c => { fill(c, 0, 0, 256, 256, '#f3f1e9'); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(190,184,168,.10)'; c.beginPath(); c.ellipse(256 * rnd(i, 1), 256 * rnd(i, 2), 40, 22, 0, 0, 7); c.fill() } };
// Outline of a horseshoe arch from the ground: x its middle, w its half width.
function horseshoe(c, x, base, w, spring) {
  c.beginPath(); c.moveTo(x - w * .86, base); c.lineTo(x - w * .86, spring + w * .5);
  c.arc(x, spring, w, PI - .52, .52); c.lineTo(x + w * .86, base); c.closePath()
}
const PLAIN = painted(lime);
const SMALL = painted(c => { lime(c); fill(c, 100, 96, 56, 70, '#d9d4c6'); fill(c, 105, 101, 46, 60, '#2b343a'); for (let x = 112; x < 150; x += 9) fill(c, x, 101, 2, 60, '#7b7f7c'); fill(c, 96, 90, 64, 6, '#8a5a36') });
const ARCHED = painted(c => {
  lime(c);
  for (const x of [66, 128, 190]) { horseshoe(c, x, 196, 24, 106); c.fillStyle = '#d8d2c2'; c.fill(); horseshoe(c, x, 192, 19, 108); c.fillStyle = '#2f5263'; c.fill(); fill(c, x - 1, 90, 3, 102, '#dfe7e6'); fill(c, x - 17, 142, 34, 3, '#dfe7e6') }
  fill(c, 34, 196, 188, 7, '#d8d2c2')
});
const SHUTTERS = painted(c => { lime(c); for (const [x, w] of [[92, 72]]) { fill(c, x - 5, 58, w + 10, 142, '#e2ddcf'); fill(c, x, 62, w, 134, TEAL); for (let y = 66; y < 194; y += 7) fill(c, x + 4, y, w - 8, 2, '#2d7f6c'); fill(c, x + w / 2 - 1, 62, 3, 134, '#2a6f5f') } });
const BALCONY = painted(c => {
  lime(c); fill(c, 0, 0, 256, 9, '#dcd7c9');
  fill(c, 70, 44, 116, 166, '#e4dfd2'); c.beginPath(); c.ellipse(128, 48, 58, 20, 0, PI, 0); c.fillStyle = '#e4dfd2'; c.fill();
  fill(c, 82, 56, 92, 154, '#3c4a50'); for (const x of [82, 126, 170]) fill(c, x, 56, 5, 154, '#f4f1e8'); fill(c, 82, 100, 92, 4, '#f4f1e8');
  fill(c, 56, 206, 144, 7, '#cfc9ba'); fill(c, 58, 152, 140, 4, '#23282b'); for (let x = 60; x < 200; x += 9) { fill(c, x, 154, 2, 52, '#23282b'); c.strokeStyle = '#23282b'; c.lineWidth = 1.6; c.beginPath(); c.arc(x + 5, 180, 4, 0, 7); c.stroke() }
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 3 ? '#4d8547' : '#c4412f'; c.beginPath(); c.arc(64 + i * 8.4, 150 - 5 * rnd(i, 3), 5, 0, 7); c.fill() }
});
// The mosque: white over a green dado, a small window with a blind arch.
const DADO = painted(c => { lime(c); fill(c, 0, 190, 256, 66, '#2f7d56'); fill(c, 0, 186, 256, 5, '#e9e4d5'); fill(c, 110, 78, 44, 48, '#2e2a24'); fill(c, 106, 74, 52, 5, '#9a8864') });
// Bay of the arcade; what is inside the arch is cut out.
const ARCADE = painted(c => {
  fill(c, 0, 0, 256, 256, '#a88d66'); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(80,62,40,.10)'; c.beginPath(); c.ellipse(256 * rnd(i, 5), 256 * rnd(i, 6), 46, 18, 0, 0, 7); c.fill() }
  fill(c, 0, 0, 256, 16, '#8f7552'); fill(c, 0, 26, 256, 4, '#c0a67c');
  horseshoe(c, 128, 262, 101, 122); c.fillStyle = '#8f7552'; c.fill();
  c.globalCompositeOperation = 'destination-out'; horseshoe(c, 128, 262, 92, 124); c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over'
});
const DOOR = painted(c => {
  fill(c, 0, 0, 256, 256, '#cdb48a'); for (let i = 0; i < 40; i++) fill(c, 256 * rnd(i, 8), 256 * rnd(i, 9), 20, 7, '#b99c70');
  horseshoe(c, 128, 256, 96, 128); c.fillStyle = '#a8794c'; c.fill(); horseshoe(c, 128, 256, 80, 130); c.fillStyle = '#7a2f22'; c.fill();
  for (let x = 62; x < 200; x += 15) fill(c, x, 60, 2, 196, '#5a2018'); fill(c, 126, 50, 4, 206, '#451711')
});
// Gate of the museum: white horseshoe in a frame of tiles, four windows above.
const MUSEUM = painted(c => {
  lime(c); fill(c, 52, 92, 152, 164, '#ffffff'); fill(c, 62, 100, 132, 84, '#5a6e78');
  for (let y = 100; y < 184; y += 8) for (let x = 62; x < 194; x += 8) { fill(c, x + 1, y + 1, 3, 3, (x + y) % 16 ? '#c79a4a' : '#e9e2cf'); fill(c, x + 5, y + 5, 2, 2, '#9d4a35') }
  horseshoe(c, 128, 256, 54, 166); c.fillStyle = '#ffffff'; c.fill(); horseshoe(c, 128, 256, 40, 168); c.fillStyle = '#17120f'; c.fill();
  for (const x of [80, 112, 144, 176]) { horseshoe(c, x, 70, 13, 36); c.fillStyle = '#1f3a44'; c.fill() }
});
const AWNING = painted(c => { for (let x = 0; x < 256; x += 32) { fill(c, x, 0, 16, 256, '#b8453b'); fill(c, x + 16, 0, 16, 256, '#efe3d2') } });

const middle = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += 2 * p[i] / p.length; z += 2 * p[i + 1] / p.length } return [x, z] };
// Two neighbours can start at the same corner: n picks the one with n sides.
const at = (x, z, n) => clear((a, b, q) => hypot(q[0] - x, q[1] - z) < 1 && (!n || q.length === 2 * n))[0]?.[1];
const level = (p, k = .5) => { const y = []; for (let i = 0; i < p.length; i += 2) y.push(elevation(p[i], p[i + 1])); y.sort((a, b) => a - b); return y[floor((y.length - 1) * k)] };
// Wall between two points, seen from the side of (ox, oz).
function wall(x, z, X, Z, ox, oz) {
  const d = hypot(X - x, Z - z); let nx = -(Z - z) / d, nz = (X - x) / d;
  if ((ox - x) * nx + (oz - z) * nz < 0) { nx = -nx; nz = -nz }
  const tx = nz, tz = -nx, mx = (x + X) / 2, mz = (z + Z) / 2;
  return { x: mx, z: mz, nx, nz, tx, tz, d }
}
// White house of the kasbah: storeys of panels and stepped merlons on top.
function house(p, y, h, uv, alt, storey, crest = true, wide = 4.6) {
  const sides = hall(p, y, h, { uv, alt, bay: wide, storey, over: .12, crown: .9, base: .5, pier: 0, wall: LIME, roof: 0xd3cec1, glow: .06, reach: 2600 });
  if (crest) for (const s of sides) site(s.x + s.tx * s.d / 2, s.z + s.tz * s.d / 2, () => { for (let u = .7, n = floor(s.d / 1.5), k = 0; k < n; k++, u += s.d / n) { slab(s.f, u - .45, u + .45, h + .6, h + 1.1, -.4, 0, LIME); slab(s.f, u - .22, u + .22, h + 1.1, h + 1.5, -.4, 0, LIME) } });
  return sides
}
// Box of a citrus tree, painted green, as in every square of the town.
function planter(x, z) {
  const y = elevation(x, z);
  site(x, z, detail => {
    box(x, y, z, 1.15, .8, 1.15, 0x66a878, .2);
    if (!detail) return;
    cylinder(x, z, y + .8, .06, 1.2, 0x6b4a2c, 5); blob(x, y + 2.5, z, .85, .75, .85, 0x4c7a3b, 7);
    for (let k = 0; k < 7; k++) blob(x + .7 * cos(k * 2.4), y + 2.2 + .5 * rnd(k, x), z + .7 * sin(k * 2.4), .08, .08, .08, 0xe08a2c, 4)
  });
  solidBox(x, z, 1.2, 1.2, .2, 'guardrail')
}

// ---- place de la Kasbah ----
{
  pave([1330, 15661, 1348, 15661, 1362, 15664, 1370, 15678, 1366, 15690, 1362, 15712, 1354, 15738, 1337, 15737, 1341, 15716, 1332, 15716, 1333, 15676], '#aaa598');
  const TERRACE = [1360, 15687, 1367, 15690, 1361, 15712, 1354, 15732, 1345, 15731, 1351, 15710];
  pave(TERRACE, '#cfc0a0');
  const free = () => false;
  rampart([[1372, 15663, 1370.5, 15676, 1369, 15683.5], [1366, 15690.5, 1361.5, 15712, 1354.5, 15734]], free, { rise: 5, thick: 1.2 });
  // Low stone edge of the terrace, with its pots and boxes.
  rampart([[1359, 15688, 1350.5, 15710, 1345, 15729]], free, { rise: .55, thick: .5, merlons: false });
  for (const [x, z] of [[1361, 15692], [1358.5, 15699], [1356, 15706], [1353.5, 15713], [1351, 15720]]) planter(x, z);
  // Doors in the east wall: a wooden one and the blind arch beside it.
  { const w = wall(1372, 15663, 1370.5, 15676, 1350, 15670), y = elevation(1368, 15670); board(DOOR, w, y, 3.4, -.1, 2.2, .7, 700, 0, 3.6) }
  bastion([1361.5, 15653.5, 1371, 15654.5, 1370.2, 15662, 1360.8, 15661], 7.6);
  for (const [x, z] of [[1342, 15727], [1341, 15733], [1337, 15722], [1373, 15690]]) { add(x, z, () => palm(x, z, 9 + rnd(x, z) * 2)); solidCircle(x, z, .3) }

  // Dar el-Makhzen, the palace of the sultan: white blocks round its court. The
  // gate of the museum stands at the end of a narrow yard with steps.
  const p = at(1304.7, 15737.4, 16);
  if (p) {
    const y = level(p, .5);
    house(p, y, 8.6, PLAIN, SMALL, 7.2);
    const g = wall(1306.5, 15720.5, 1306.9, 15716.3, 1320, 15718), Y = elevation(1309, 15718.3);
    board(MUSEUM, g, Y, 4.1, -.05, 0, .12, 500, .1, 6.6);
    site(1312, 15718.4, () => { for (let k = 0; k < 4; k++) { box(1310 + k * 2.2, Y - 1.4, 15718.2 - k * .1, 2.3, 1.4 - k * .16, 3.7, 0xc9bda3, .08) } });
    board(lettering('Musée de la Kasbah', 'متحف القصبة', '#f3f1e9', '#2b4a63'), wall(1329.4, 15718.2, 1331.8, 15689.7, 1345, 15700), elevation(1332, 15716), 2.2, 2.2, -11, .12);
    // The square court, open in the roof, and the towers over the corners.
    hallCourt(1283, 15706, y + 9.35)
  }
  const tall = at(1331.5, 15673.6);
  if (tall) {
    const y = level(tall, .5);
    house(tall, y, 13.4, ARCHED, ARCHED, 4.1, true, 4);
    site(1334, 15679, () => { for (let k = 0; k < 9; k++) blob(1333.2 - k * .12, y + 1.1 + .3 * rnd(k, 1), 15674.6 + k * 1.2, .8, .9, .75, k % 3 ? 0x4c7a3b : 0x9fa9d8, 6) })
  }
  // The old court of justice on the south side, with three dark arches.
  const court = at(1349.2, 15742.1);
  if (court) {
    const y = level(court, .5); house(court, y, 7, PLAIN, SMALL, 5.6);
    const w = wall(1349.2, 15742.1, 1336, 15741.2, 1343, 15720), f = frame(w, elevation(1343, 15739));
    site(w.x, w.z, () => {
      slab(f, -5.4, 5.4, 4.1, 5, 0, .5, LIME); slab(f, -5.8, 5.8, 5, 5.35, 0, 1.1, TILE);
      for (const u of [-3.4, 0, 3.4]) {
        quad(f(u - 1.25, 0, .2), f(u + 1.25, 0, .2), f(u + 1.25, 2.6, .2), f(u - 1.25, 2.6, .2), 0x1c2a33, .9);
        for (let k = 0; k < 10; k++) { const a = PI * k / 10, b = PI * (k + 1) / 10; tri(f(u, 2.6, .2), f(u - 1.4 * cos(a), 2.6 + 1.35 * sin(a), .2), f(u - 1.4 * cos(b), 2.6 + 1.35 * sin(b), .2), 0x1c2a33, .9) }
      }
      for (const u of [-5.1, -1.7, 1.7, 5.1]) slab(f, u - .2, u + .2, 0, 4.1, .1, .5, 0xe9e4d6)
    })
  }
  const mosque = at(1304.7, 15737.4, 4);
  if (mosque) greenRoof(mosque, level(mosque, .5), 7)
}
// Sunk square of dark paving with a white kerb: a court seen from above.
function hallCourt(x, z, y) {
  site(x + 9, z + 5, () => { quad([x, y, z], [x + 13, y, z + 1.1], [x + 12, y, z + 15], [x - 1, y, z + 14], 0x9d9788, .8); for (const [a, b, c, d] of [[x, z, x + 13, z + 1.1], [x + 13, z + 1.1, x + 12, z + 15], [x + 12, z + 15, x - 1, z + 14], [x - 1, z + 14, x, z]]) box((a + c) / 2, y - .1, (b + d) / 2, hypot(c - a, d - b), .7, .4, LIME, atan2(d - b, c - a)) })
}
// Hall of a mosque: white walls, and a hipped roof of green tiles.
function greenRoof(p, y, h, uv = PLAIN) {
  hall(p, y, h, { uv, alt: uv, bay: 5, storey: h - 1, over: .1, crown: .5, pier: 0, wall: LIME, roof: TILE, glow: .05, reach: 2600 });
  const [cx, cz] = middle(p), n = p.length / 2;
  site(cx, cz, () => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = [p[2 * i], p[2 * i + 1]], B = [p[2 * j], p[2 * j + 1]], k = .34, I = q => [cx + (q[0] - cx) * k, y + h + 2.6, cz + (q[1] - cz) * k], O = q => [cx + (q[0] - cx) * 1.03, y + h + .5, cz + (q[1] - cz) * 1.03];
      quad(O(A), O(B), I(B), I(A), TILE, .8 + .3 * rnd(i, 3)); tri(I(A), I(B), [cx, y + h + 2.6, cz], TILE, 1.05)
    }
  })
}

// ---- Borj en-Naam ----
{
  const p = at(1138, 15647);
  if (p) {
    const y = level(p, .5);
    house(p, y, 9.6, ARCHED, SMALL, 4.2, false, 6.2);
    const w = wall(1137.7, 15650.1, 1107.1, 15645.8, 1128, 15665), Y = elevation(1128, 15652), f = frame(w, Y);
    site(w.x, w.z, () => { slab(f, 1.8, 6.2, 4.1, 4.4, 0, .9, 0xb5623f); for (const u of [2, 5.6]) slab(f, u, u + .4, 0, 4.1, 0, .35, LIME); for (let k = 0; k < 3; k++) slab(f, 1.4 - k * .4, 6.6 + k * .4, -1.2, .5 - k * .17, 0, .9 + k * .4, 0xc9bda3) });
    board(DOOR, w, Y, 2.6, .5, 4, .14, 300, 0, 3.4);
    board(lettering('Borj en-Nâam · Ibn Battouta', 'برج النعام · ابن بطوطة', '#f3f1e9', '#2b3236', '#f3f1e9'), w, Y, 6.5, 8.1, 4, .16, 400, 0, 1.5)
  }
}

// ---- Zoco Grande ----
{
  // Sidi Bou Abid, 1917: white hall behind an ochre arcade, under green tiles.
  const p = at(1176.6, 16184.9);
  if (p) {
    const y = level(p, .5), H = 5.4, roof = 1.9;
    const hallRing = [1177, 16189, 1165.6, 16192.9, 1166.1, 16207.4, 1195.7, 16204.7, 1193, 16187.2];
    greenRoof(hallRing, y, 6.8, DADO);
    const arcade = (x, z, X, Z, inner, ox, oz) => {
      // The two roofs meet in a hip over the corner they share.
      const corner = (u, f) => { const q = f(u, 0); return hypot(q[0] - 1196.4, q[2] - 16182.9) < .5 };
      const w = wall(x, z, X, Z, ox, oz), f = frame(w, y), n = Math.round(w.d / 4.1);
      for (let k = 0; k < n; k++) panel(ARCADE, f(-w.d / 2 + w.d * k / n, 0), f(-w.d / 2 + w.d * (k + 1) / n, 0), f(-w.d / 2 + w.d * (k + 1) / n, H), f(-w.d / 2 + w.d * k / n, H), 1800);
      site(w.x, w.z, () => {
        for (let k = 0; k <= n; k++) slab(f, -w.d / 2 + w.d * k / n - .28, -w.d / 2 + w.d * k / n + .28, -2, H - 1.3, -.45, .06, 0xa88d66);
        const a = -w.d / 2 - .8, b = w.d / 2 + .8, A = corner(-w.d / 2, f) ? inner + 1.1 : 0, B = corner(w.d / 2, f) ? inner + 1.1 : 0;
        quad(f(a, H - .1, .9), f(b, H - .1, .9), f(b - B, H + roof, -inner - .3), f(a + A, H + roof, -inner - .3), TILE, .95); slab(f, a, b, H - .3, H - .08, .3, .92, 0x1f5a43); slab(f, a, b, H, H + .1, -inner, 0, 0x8f7552, .7);
        if (!low) for (let u = a + .4; u < b; u += .62) {
          const k = min(1, A ? (u - a) / A : 1, B ? (b - u) / B : 1), h = H + (roof + .08) * k, o = .92 - (inner + 1.22) * k;
          quad(f(u, H - .02, .92), f(u + .14, H - .02, .92), f(u + .14, h, o), f(u, h, o), 0x3f9470, 1)
        }
      });
      for (let k = 0; k <= n; k++) { const c = f(-w.d / 2 + w.d * k / n, 0); solidCircle(c[0], c[2], .32) }
    };
    arcade(1176.6, 16184.9, 1196.4, 16182.9, 3.6, 1186, 16170);
    arcade(1196.4, 16182.9, 1199.5, 16204.3, 3.4, 1215, 16194);
    sidiBouAbid(1178, 16190.5)
  }
  // North side: the old Mendoubia offices with their double flight of steps,
  // and the corner house with iron balconies over the awnings of a café.
  const offices = at(1238.5, 16137.3), corner = at(1234.6, 16126.5);
  if (offices) {
    const y = level(offices, .6);
    house(offices, y, 7.4, SHUTTERS, SHUTTERS, 3.3, false, 3.1);
    const w = wall(1238.5, 16137.3, 1227.1, 16141.5, 1240, 16155), f = frame(w, elevation(w.x + w.nx * 2, w.z + w.nz * 2)), h = 2.7;
    site(w.x, w.z, detail => {
      slab(f, -1.3, 1.3, -1, h, .05, 1.7, LIME); quad(f(-.75, h, .16), f(.75, h, .16), f(.75, h + 2.3, .16), f(-.75, h + 2.3, .16), 0x3fa48b);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 9; k++) slab(f, min(s * (1.3 + k * .42), s * (1.72 + k * .42)), max(s * (1.3 + k * .42), s * (1.72 + k * .42)), -1, h - (k + 1) * h / 9 + .02, .05, 1.45, LIME, .97);
        // Balustrade down each flight.
        const A = f(s * 1.3, h, 1.5), B = f(s * 5.1, 0, 1.5); quad([A[0], A[1] + .82, A[2]], [B[0], B[1] + .82, B[2]], [B[0], B[1] + 1, B[2]], [A[0], A[1] + 1, A[2]], 0xffffff);
        if (detail) for (let k = 0; k < 9; k++) { const q = f(s * (1.5 + k * .42), h - k * h / 9 - .25, 1.5); box(q[0], q[1], q[2], .13, .95, .13, 0xffffff) }
      }
      slab(f, -1.3, 1.3, h + .85, h + 1, 1.45, 1.65, 0xffffff); for (let u = -1.1; u < 1.2; u += .36) slab(f, u, u + .13, h, h + .85, 1.48, 1.62, 0xffffff)
    });
    solidBox(w.x + w.nx * .85, w.z + w.nz * .85, 10.2, 1.7, atan2(w.tz, w.tx))
  }
  if (corner) {
    const y = level(corner, .5);
    house(corner, y, 13.6, BALCONY, BALCONY, 4.1, false, 4.2);
    for (const [x, z, X, Z] of [[1238.5, 16137.3, 1247, 16134.4], [1247, 16134.4, 1252.1, 16132]]) {
      const w = wall(x, z, X, Z, 1255, 16160), g = elevation(w.x + w.nx * 2, w.z + w.nz * 2), f = frame(w, g), a = -w.d / 2, b = w.d / 2;
      if (roadGap(w.x + w.nx * 3, w.z + w.nz * 3) < .2) continue;
      panel(AWNING, f(a, 2.75, 2.9), f(b, 2.75, 2.9), f(b, 3.6, .1), f(a, 3.6, .1), 700, .1); panel(AWNING, f(a, 2.35, 2.92), f(b, 2.35, 2.92), f(b, 2.75, 2.91), f(a, 2.75, 2.91), 500, .1);
      site(w.x, w.z, detail => {
        slab(f, a, b, 3.62, 3.9, 0, .7, TILE); quad(f(a + .3, 0, .08), f(b - .3, 0, .08), f(b - .3, 2.9, .08), f(a + .3, 2.9, .08), 0x3a2a20, .9);
        if (detail) for (let u = a + 1.1; u < b - .6; u += 1.8) { const c = f(u, 0, 1.4), h = elevation(c[0], c[2]); table(c[0], h, c[2]); for (const s of [-.62, .62]) { const q = f(u + s, 0, 1.3); chair(q[0], elevation(q[0], q[2]), q[2], w.nx, w.nz, 0xa3673f) } }
      });
      solidBox(w.x + w.nx * 1.3, w.z + w.nz * 1.3, w.d - .6, 1.6, atan2(w.tz, w.tx), 'guardrail')
    }
  }
  for (const [x, z] of [[1241, 16141.5], [1236, 16143.5], [1231, 16145.4]]) if (roadGap(x, z) > .8) planter(x, z);
  // Black lamps with two scrolls round the oval, and the araucaria.
  for (const [x, z, a] of [[1214, 16150, 1.2], [1208, 16172, 0], [1222, 16197, -.7], [1262, 16196, 0], [1296, 16184, .7], [1300, 16160, 0], [1280, 16144, 1.2], [1240, 16151, 1.4]]) if (roadGap(x, z) > .5) hub.tangerLamp(x, z, a, 0x23282b);
  add(1218, 16176, d => stonePine(1218, 16176, 13, 0, d)); solidCircle(1218, 16176, .4)
}

// ---- esplanade between the walls and the port avenue ----
{
  pave([1603, 15802, 1636, 15792, 1672, 15768, 1684, 15770, 1672, 15808, 1667, 15846, 1677, 15876, 1684, 15925, 1604, 15914, 1598, 15872], '#d9d0bf');
  // Joints of the great slabs.
  for (let k = 0; k < 8; k++) { const z = 15812 + k * 13; pave([1602, z, 1668 + max(0, k - 4) * 3, z + 7, 1668 + max(0, k - 4) * 3, z + 7.5, 1602, z + .5], '#c2b8a4') }
  for (const bed of [[1630.5, 15803, 1634, 15803, 1636.5, 15832, 1631.5, 15832], [1649.5, 15814, 1653, 15814, 1648.5, 15845, 1644, 15844], [1624, 15882, 1628, 15882, 1624.5, 15914, 1619.5, 15913], [1641, 15874, 1645.5, 15874, 1642, 15905, 1637, 15904], [1657, 15886, 1661.5, 15887, 1658, 15919, 1653.5, 15918]]) {
    pave(bed, '#6f9a52');
    for (const t of [.12, .5, .88]) { const x = (bed[0] + bed[2]) / 2 * (1 - t) + (bed[4] + bed[6]) / 2 * t, z = bed[1] * (1 - t) + bed[5] * t; add(x, z, () => palm(x, z, 7.5 + 2 * rnd(x, z))); solidCircle(x, z, .3) }
    for (let k = 0; k < 5; k++) { const t = (k + .5) / 5, x = (bed[0] * (1 - t) + bed[6] * t) + 1.8, z = bed[1] * (1 - t) + bed[5] * t; if (k % 2) add(x, z, d => oleander(x, z, 1.2, 0, d)) }
    const x = bed[2] + 1.6, z = (bed[1] + bed[5]) / 2, y = elevation(x, z);
    site(x, z, () => box(x, y, z, .6, .48, 5, 0xe9e3d6, .08)); solidBox(x, z, .6, 5, .08, 'guardrail')
  }
  for (const [x, z] of [[1612, 15825], [1660, 15835], [1612, 15868], [1650, 15862], [1668, 15890], [1612, 15900], [1645, 15792]]) if (roadGap(x, z) > 1) hub.tangerLamp(x, z, 1.5, 0x23282b);
  // The grass bank under the walls, from the harbour gate to the ramp.
  pave([1636, 15790, 1658, 15748, 1672, 15756, 1690, 15744, 1700, 15716, 1712, 15716, 1704, 15746, 1676, 15766], '#6f9a52')
}
