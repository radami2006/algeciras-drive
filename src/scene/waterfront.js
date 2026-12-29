import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, nearest, segments, sin } from '../core/network.js';
import { insideBuilding, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, camera, cylinder, disc, pick, quad, rand, scene, tri } from './world.js';
import { grove, palm, shrub, tuft } from './vegetation.js';
import { fronts } from './facades.js';
import { localFrame, panel } from './landmarks.js';
import { parked, parkingColors, zebra } from './streets.js';
register({ get waterfrontSigns() { return waterfrontSigns }, get waterfrontLabel() { return waterfrontLabel }, set waterfrontLabel(v) { waterfrontLabel = v }, get mallFrame() { return mallFrame }, get mallGlass() { return mallGlass }, set mallGlass(v) { mallGlass = v }, get terrace() { return terrace }, get terraceFoot() { return terraceFoot }, get quayX() { return quayX }, get paintWaterfront() { return paintWaterfront }, set paintWaterfront(v) { paintWaterfront = v }, get waterfrontLight() { return waterfrontLight }, set waterfrontLight(v) { waterfrontLight = v }, get seat() { return seat }, set seat(v) { seat = v }, get tube() { return tube }, set tube(v) { tube = v }, get avenueBays() { return avenueBays }, get markAvenueBays() { return markAvenueBays }, set markAvenueBays(v) { markAvenueBays = v }, get paintNorthApproach() { return paintNorthApproach }, set paintNorthApproach(v) { paintNorthApproach = v }, get mareNostrum() { return mareNostrum }, set mareNostrum(v) { mareNostrum = v }, get medicalCorner() { return medicalCorner } });

// Decals are visible to the driver, but should not cast rectangular shadows.
camera.layers.enable(2);
const waterfrontSigns=[];
// Local panels use metres and the same orientation as localFrame.
function waterfrontLabel(x, z, a, u, y, v, w, h, text, color, style = 'bold', back = null) {
  const sheet = document.createElement('canvas');
  sheet.width = Math.min(1400, Math.round(192 * w / h));
  sheet.height = 192;
  const c = sheet.getContext('2d');
  if (back) {
    c.fillStyle = back;
    c.fillRect(0, 0, sheet.width, 192)
  }
  c.font = style + ' 150px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = '#17232f99';
  c.shadowOffsetX = 6;
  c.shadowOffsetY = 9;
  c.shadowBlur = 5;
  c.fillStyle = color;
  c.fillText(text, sheet.width * .5, 102, sheet.width * .96);
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  const label = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
    map: texture,
    alphaTest: .36,
    polygonOffset: true,
    polygonOffsetFactor: -1
  }));
  label.rotation.y = -a;
  label.position.set(x + u * cos(a) - v * sin(a), elevation(x, z) + y, z + u * sin(a) + v * cos(a));
  label.layers.set(2);
  label.updateMatrix();
  label.matrixAutoUpdate=false;
  waterfrontSigns.push({label,cell:key(x,z)});
  scene.add(label)
}

const mallFrame = [-754, -999, -1.55];

function mallGlass(x, y, z, w, h, panes, levels) {
  // Use pairs of glazing units per atlas tile and a continuous cap flashing.
  panel(x, y, z, w, h, h >= 5 ? 82 : 83, panes / 2, levels / 2);
  box(x, y + h, z + .04, w, .069, .084, 0x344953);
  box(x, y, z + .04, w, .065, .088, 0x334247)
}

add(-754, -999, detail => localFrame(...mallFrame, () => {
  const white = 0xe6e4df;
  box(0, 0, -6, 96, 21, 48, white);
  for (const s of [-1, 1]) localFrame(s * 48.055, 0, -s * PI * .5, () => {
    panel(s * 6, 0, 0, 48, 21, 80, 14, 6);
    panel(s * 19, .45, .05, 12, 16, 88, 3, 5)
  });
  box(0, 20.8, -6, 93, 2.38, 46, 0x343936);
  for (const s of [-1, 1]) {
    box(s * 22.4, 0, 21, 19.7, 20.7, 8, white);
    panel(s * 22.4, .05, 25.04, 19.7, 20.65, 80, 6, 6);
    mallGlass(s * 23.5, 4.2, 25.11, 17, 15.2, 10, 10);
    box(s * 40, 0, 16, 16, 21.9, 12, white);
    panel(s * 40, 0, 22.07, 16, 21.9, 80, 4, 6);
    mallGlass(s * 40, 15.1, 22.16, 15.8, 2.45, 9, 2);
    for (let j = 0; j < 5; j++) {
      box(s * 13.9, 4.5 + j * 3.1, 25.7, 2.65, .18, 4, white);
      box(s * 32.3, 4.5 + j * 3.1, 24.3, 2.75, .18, 4.6, white)
    }
    box(s * 34, 0, 25.6, 28, 4.7, 5.3, 0xb6b8b2);
    panel(s * 34, 0, 28.28, 28, 4.7, 80, 8, 1);
    for (let i = 0; i < 4; i++) mallGlass(s * (22.7 + i * 6.4), .45, 28.34, 4.8, 3.54, 3, 1)
  }
  box(0, 0, 24, 26, 26, 15, white);
  panel(0, 0, 31.54, 26, 26, 80, 7, 7);
  for (const s of [-1, 1]) localFrame(s * 13.03, 24, -s * PI / 2, () => {
    panel(0, 0, 0, 15, 26, 80, 4, 7)
  });
  mallGlass(7.98, 5.4, 31.66, 2.12, 14.9, 2, 10);
  box(-2.2, 10.6, 31.67, 7.11, 9.81, .22, 0x777e81);
  panel(-2.2, 10.76, 31.81, 6.81, 9.47, 55);
  for (let i = -1; i <= 1; i++) box(-2.2 + i * 3, 10.31, 32, .24, .21, .53, 0x41494b);
  mallGlass(0, .1, 31.69, 20, 5.16, 14, 2);
  box(0, 5.44, 33, 23, .4, 4.3, white);
  for (let j = -2; j <= 2; j++) cylinder(j * 5, 34.8, 0, .17, 5.44, 0xbcc0bc, 8);
  if (detail)
    for (let i = -4; i <= 4; i++) {
      box(i * 4.6, 23.1, -3, 3.6, .89, 4.3, 0x888d89);
      box(i * 4.6, 24, -3, 3.7, .11, 4.45, 0xbfc6bf)
    }
}));
waterfrontLabel(...mallFrame, -1.97, 22.47, 31.76, 18.86, 2.81, 'BAHÍA DE ALGECIRAS', '#224c94',
  'italic bold');
waterfrontLabel(...mallFrame, -6.69, 24.05, 31.77, 9.45, 1.12, 'CENTRO COMERCIAL', '#00644d');
waterfrontLabel(...mallFrame, -40, 19.65, 22.32, 14.4, 2.93, 'HIPERLLANO', '#28529d');
waterfrontLabel(...mallFrame, 40, 19.68, 22.34, 15.76, 3.1, 'Almacenes Merino', '#007851', 'italic bold');
waterfrontLabel(...mallFrame, -6, 3.7, 31.91, 7, 1.61, 'Almacenes Merino', '#f4f4e9', 'italic bold',
  '#006d48');

// Continuous shopfront, upper dining terrace and taxi rank on Pérez Arriete.
const terrace = [-697, -996, -1.48];
// The retaining walls meet pavement level, several metres below the rear mall.
solidBox(-707.6, -999.6, 87.6, 33.4, terrace[2]);
const terraceFoot = elevation(-690, -996) - elevation(-697, -996);
add(-690, -996, detail => localFrame(...terrace, () => {
  const stone = 0xb9b8b2, grey = 0x898783;
  box(0, 0, -16.22, 81, 5.57, 23.8, stone);
  box(0, 0, 3.46, 35.6, 4.14, 5.13, stone);
  box(0, 4.14, -10.9, 35.8, 1.52, 34.89, 0x9b9b96);
  box(0, 5.61, -10.9, 35.91, .126, 35.1, 0xdeddd5);
  panel(0, 4.14, 6.615, 35.91, 1.45, 81, 13);
  panel(0, .035, 6.052, 35.6, .48, 81, 14);
  box(0, .43, 6.07, 35.51, 3.7, .103, 0x202929);
  const windows = [87, 84, 85, 87, 84, 85, 86, 87, 85];
  for (let i = 0; i < windows.length; i++) {
    panel((i - 4) * 3.91, .45, 6.16, 3.89, 3.53, windows[i]);
    box((i - 4.5) * 3.91, .42, 6.2, .08, 3.68, .096, 0x142127)
  }
  // The two street entrances are flanked by stairs on both sides.
  for (const s of [-1, 1]) {
    const u = s * 25;
    box(u, 0, .97, 8.53, 7.94, 10.77, 0xdee0dd);
    panel(u, .02, 6.39, 8.55, 7.92, 80, 3, 3);
    box(u, .02, 6.42, 6.16, 6.52, .15, 0x343b3c);
    mallGlass(u, .08, 6.548, 6.02, 3.32, 6, 2);
    mallGlass(u, 4.62, 6.546, 6.04, 1.85, 4, 1);
    for (let i = -3; i <= 3; i++) {
      const t = u + i;
      box(t, .07, 6.63, .078, 3.32, .127, 0x283434);
      if (abs(i) < 3) box(t, .93, 6.72, .041, .72, .063, 0xcac0ae)
    }
    for (const y of [.23, 2.86, 3.3]) box(u, y, 6.64, 6.06, .084, .094, 0x2a3432);
    box(u, 3.43, 6.6, 6.19, 1.15, .41, 0xa39f96);
    for (const side of [-1, 1]) {
      const t = u + side * 5.72;
      for (let i = 0; i < 31; i++) {
        const h = .073 + i * .179, z = 6.47 - i * .308;
        quad([t - 1.41, h, z], [t + 1.41, h, z], [t + 1.41, h + .18, z], [t - 1.41, h + .18, z], 0x6a6661);
        quad([t - 1.41, h + .18, z], [t + 1.41, h + .18, z], [t + 1.41, h + .18, z - .309],
          [t - 1.41, h + .18, z - .309], 0xb9b7ac)
      }
      if (detail) {
        for (const edge of [-1, 1]) {
          const X = t + edge * 1.27;
          tube([[X, .96, 6.34], [X, 6.43, -3.08]], .047, 0x4a4b47);
          for (let i = 0; i < 5; i++)
            cylinder(X, 6.34 - i * 2.34, .18 + 1.34 * i, .034, .9, 0x626664, 5)
        }
      }
    }
    const length = s < 0 ? 8.64 : 14.4, outer = 32.16 + length, mid = s * (32.16 + length * .5);
    box(mid, 0, -11.12, length, 5.63, 34.4, stone);
    panel(mid, .08, 6.145, length, 5.55, 80, Math.round(length / 3), 2);
    panel(mid, 4.12, 6.211, length, 1.51, 81, Math.round(length / 2.9));
    box(mid, 4.04, 6.3, length + .13, .13, .65, grey);
    box(mid, 5.62, 6.24, length + .15, .12, .58, 0xdeddd5);
    if (s < 0) {
      panel(-34.8, .91, 6.21, 1.54, 2.61, 89);
      panel(-37.1, .91, 6.21, 1.54, 2.61, 90)
    } else panel(44.2, 2.08, 6.23, 2.04, 1.58, 88);
    localFrame(s * (outer + .06), -11.12, -s * PI / 2, () => {
      panel(0, .01, 0, 34.4, 5.58, 81, 12, 2);
      panel(0, 5.7, 0, 34.4, .94, 91, 8);
      for (const y of [5.82, 6.22, 6.7]) box(0, y, 0, 34.56, .066, .116, 0x777e7a)
    });
    box(mid, 5.63, .58, 5.47, 2.88, 5.26, 0x858276);
    panel(mid, 6, 3.24, 5.47, 2.44, 88, 2);
    box(mid, 8.48, .58, 5.78, .23, 5.45, 0xa9a796);
    panel(mid, 5.7, 6.29, length, .94, 91, Math.round(length / 2.9));
    for (const y of [5.82, 6.22, 6.7]) box(mid, y, 6.31, length, .068, .081, 0x6e7979);
    if (detail) for (let k = -3; k <= 3; k++)
      cylinder(u + k * 1.4, 8.76, 0, .094, .76, 0x88867d, 8)
  }
  panel(0, 5.7, 6.31, 35.85, .96, 91, 9);
  for (let i = -18; i <= 18; i += 2) box(i, 5.64, 6.35, .069, 1.08, .069, 0x606b6e);
  for (let y of [5.82, 6.22, 6.66]) box(0, y, 6.39, 36.1, .068, .07, 0x717e7e);
  for (const x of [-12, -6, 0, 6, 12]) {
    for (const z of [-3, 4]) box(x, 5.6, z, .14, 3.4, .14, 0xe7e6dc);
    box(x, 8.94, .5, .16, .17, 7.4, 0xf5f2ea);
    if (detail)
      for (const z of [1.6, 3.3]) {
        cylinder(x + .9, z, 5.68, .04, .68, 0x564f42, 6);
        cylinder(x + .9, z, 6.36, .63, .075, 0xd7d1b3, 10)
      }
  }
  for (const y of [8.52, 9.12]) box(0, y, 4.04, 25, .1, .13, 0xeaeae1);
  for (let j = -12; j <= 12; j++) box(j, 9, .5, .7, .095, 7.18, 0xb8a384);
  for (const i of [-15, 15]) {
    box(i, 5.6, 2.4, 1.25, .84, 1.25, 0xe7e0d1);
    // Small palms on the roof are raised relative to the main pavement.
    const start = fronts.length;
    palm(i, 2.4, 4.8);
    for (let k = start + 1; k < fronts.length; k += 3) fronts[k] += 6.35
  }
  for (const x of [-35, -11, 9, 36]) {
    box(x, .38, 8.3, 3.6, .19, .61, 0xafaba5);
    for (const t of [-1, 1]) box(x + t, 0, 8.3, .22, .38, .55, stone)
  }
}));
for (const s of [-1, 1]) {
  waterfrontLabel(...terrace, s * 25, 4.03 + terraceFoot, 6.93, 4.83, 1.04, 'Almacenes Merino', '#00664b', 'italic bold',
    '#f4f3e8');
  const z = -996 + s * 14,
    x = -685 - (z + 996) * .09;
  add(x, z, () => {
    cylinder(x, z, 0, .048, 3.36, 0x8a908c, 7);
    box(x, 2.62, z, .08, .54, .79, 0x184585);
    for (let i = 0; i < 2; i++) {
      const r = i ? .29 : .36;
      for (let j = 0; j < 24; j++) {
        const point = a => [x + .07 + i * .01, 2.12 + r * cos(a), z + r * sin(a)];
        tri([x + .07 + i * .01, 2.12, z], point(j * PI / 12), point((j + 1) * PI / 12), i ? 0x2d56a4 :
          0xb6292d)
      }
    }
  });
  waterfrontLabel(x, z, -1.48, 0, 2.91, .094, .88, .44, 'TAXI', '#ffffff', 'bold', '#17458e')
}

// The long east edge of the Llano is the straight quay in the coastline data.
// The DEM transitions to water about ten metres inland of the OSM line.
const quayX = z => -418.1 - (z + 103) * .1329;

function paintWaterfront(c, x, z) {
  if (x >= -840 && x <= -600 && z >= -1200 && z <= -960) {
    c.fillStyle = '#b9b6ad';
    c.fillRect(-720, -1066, 42, 148)
  }
  if (x >= -720 && x <= -600 && z >= -1200 && z <= -960) {
    c.fillStyle = '#bbaaaa';
    c.fillRect(-669, -1022.7, 2.7, 5.3);
    c.fillStyle = '#e3e1d7';
    c.fillRect(-683, -1023.9, 6.6, .19)
  }
  if (x < -720 || x > -300 || z < -960 || z > -120) return;

  function belt(from, to, left, right, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [Z, u] of [
        [from, left],
        [to, left],
        [to, right],
        [from, right]
      ]) c.lineTo(quayX(Z) - u, Z);
    c.closePath();
    c.fill()
  }
  // Avenue-side cycle path follows the eastern kerb to the port access.
  const path = [
    [-487, -456],
    [-487, -430],
    [-492, -358],
    [-498, -266],
    [-500, -215],
    [-499, -185],
    [-495, -155],
    [-484, -121],
    [-472, -96],
    [-459, -68]
  ];
  c.beginPath();
  for (const [X, Z] of path) c.lineTo(X, Z);
  for (const [width, color] of [
      [4.4, '#c7c1ad'],
      [3.1, '#a76454'],
      [.11, '#ebdfce']
    ]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke()
  }
  belt(-830, -412, 17, 144, '#819459');
  belt(-831, -109, -2, 19, '#c0987c');
  belt(-825, -110, 5, 10, '#e1d5bc');
  belt(-825, -110, 17, 20, '#b0604c');
  belt(-825, -110, 18.43, 18.53, '#f7d8af');
  belt(-828, -413, 43, 46, '#d7c9ae');
  belt(-822, -413, 78, 83, '#d7c9ae');
  c.fillStyle = '#84934f';
  c.beginPath();
  c.moveTo(-496, -503);
  c.lineTo(-531, -705);
  c.lineTo(-549, -742);
  c.lineTo(-482, -742);
  c.lineTo(-482, -503);
  c.fill();
  belt(-404, -127, 19, 91, '#747474');
  for (let j = -801; j < -411; j += 64) belt(j, j + 4, 18, 114, '#d6cbb9');
  for (let j = -390; j < -150; j += 29) belt(j, j + .12, 22, 82, '#e7e4d7');
  c.fillStyle = '#737373';
  c.fillRect(-478, -404, 54, 151);
  c.fillStyle = '#e7e4d7';
  for (const [X, Z] of llanoBays) c.fillRect(X - 2.4, Z - 1.33, 4.8, .1);
  paintNorthApproach(c);
  c.fillStyle = '#af765d';
  c.beginPath();
  c.arc(-573, -824, 14, 0, PI * 2);
  c.fill();
  c.fillStyle = '#c2baa4';
  c.fillRect(-469, -797, 58, 52)
}

function waterfrontLight(x, z, h = 7) {
  cylinder(x, z, 0, .068, h, 0x3f4544, 7);
  for (const side of [-1, 1]) {
    box(x + side * .33, h - .61 + side * .31, z, .75, .062, .088, 0x343b3c);
    box(x + side * .62, h - .74 + side * .31, z, .42, .16, .25, 0x5c6466)
  }
}

function seat(x, z, a) {
  localFrame(x, z, a, () => {
    for (const u of [-1, 1]) box(u, 0, 0, .105, .52, .56, 0x424745);
    for (let j = 0; j < 4; j++) box(0, .47, -.24 + j * .146, 2.55, .091, .121, 0x9f6242);
    for (let j = 0; j < 3; j++) box(0, .61 + j * .16, -.31, 2.55, .136, .092, 0x8b5236)
  })
}
for (let z = -812; z < -120; z += 19) {
  const x = quayX(z);
  if (abs(z + 397) < 6) continue;
  add(x - 5, z, detail => {
    waterfrontLight(x - 5, z);
    if (detail) seat(x - 9, z, -1.44)
  });
  if (z < -410 && (z + 812) % 38 === 0) add(x - 14, z, () => localFrame(x - 14, z, .132, () => {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) box(2 * s, 0, 4 * t, .11, 3.76, .11, 0x4e5150);
    box(0, 3.72, 0, 4.48, .21, 8.58, 0x484742);
    box(0, 3.94, 0, 4.38, .06, 8.51, 0xc1bba6)
  }));
  if (z > -410) add(x - 24, z, () => palm(x - 24, z, 6.4 + rand() * 2))
}
for (let z = -812; z < -416; z += 14) {
  const x = quayX(z);
  for (const offset of [26, 67, 103]) {
    const X = x - offset + 3 * sin(z * offset),
      Z = z + 4 * cos(offset * z);
    if (hypot(X + 438, Z + 771) < 25 || hypot(X + 573, Z + 824) < 17 || hypot(X + 443, Z + 510) < 24)
      continue;
    add(X, Z, detail => {
      if (offset === 26 || z % 3 === 0) palm(X, Z, 6 + rand() * 3);
      else grove(X, Z, false, 0, detail);
      if (detail) shrub(X + 1, 0, Z + 1, 1.76, .74)
    })
  }
}

// The quay wall and its coping are in districts/puertovivo.js.

// Aula del Mar. Recessed ground floor and three bands of aluminium louvres.
add(-438, -771, detail => localFrame(-438, -771, .132, () => {
  box(0, 0, 0, 22.4, 14.4, 22.4, 0x243337);
  for (let i = 0; i < 4; i++) localFrame(0, 0, i * PI / 2, () => {
    mallGlass(0, .12, 11.29, 22.4, 3.28, 12, 1);
    for (let j = 0; j < 3; j++) {
      const y = 3.55 + j * 3.64;
      box(0, y, 11.64, 25, 3.55, 1.36, 0x303b40);
      box(0, y, 11.94, 25, .27, 1.21, 0x161a1b);
      if (detail)
        for (let k = -38; k <= 38; k++) {
          if (j === 1 && k > 16 && k < 29) continue;
          box(k * .32, y + .38, 12.41, .138, 3.17, .29, 0xbabebc, .36 * sin(k * .21))
        }
      else box(0, y + .38, 12.4, 24.8, 3.14, .12, 0x9ba2a2)
    }
  });
  box(0, 14.41, 0, 25.14, .33, 25.14, 0x2a3031)
}));
waterfrontLabel(-438, -771, .132, 0, 2.77, 11.48, 8.2, 1.12, 'AULA DEL MAR', '#ffffff');
// Curved stainless steel slide and red lattice play tower.
function tube(points, r, color) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const g = new T.TubeGeometry(curve, points.length * 3, r, 8, false);
  const a = g.attributes.position;
  for (let i = 0; i < g.index.count; i += 3) {
    const v = j => [a.getX(j), a.getY(j), a.getZ(j)];
    tri(v(g.index.getX(i)), v(g.index.getX(i + 1)), v(g.index.getX(i + 2)), color)
  }
  g.dispose()
}
add(-573, -824, () => localFrame(-573, -824, .28, () => {
  const red = 0xb3372c;
  for (const s of [-1, 1]) {
    tube([
      [-4, 0, s * 2],
      [-2, 5, s * 1.35],
      [0, 6, s * 1.39],
      [3, 5, s * 1.27],
      [5, 0, s * 2]
    ], .14, red);
    for (let i = 0; i < 9; i++) {
      const x = -4 + i * .84;
      tube([
        [x, 5.08, s * 1.23],
        [x + .42, 6.45, s * 1.25],
        [x + .84, 5.08, s * 1.23]
      ], .052, red)
    }
    tube([
      [-6, 5.76, 0],
      [-3, 6.5, s * 1.25],
      [2, 6.5, s * 1.25],
      [4, 5.08, 0]
    ], .09, red)
  }
  box(0, 4.91, 0, 6.3, .22, 2.7, red);
  tube([
    [2.45, 5.61, 0],
    [4, 5.33, .4],
    [6, 3.54, 1.24],
    [8, 1.24, 2],
    [9.3, .76, 2.2]
  ], .61, 0xbfc6ca);
  for (let i = 0; i < 12; i++) box(-5 + i * .32, .24 + i * .39, 0, .47, .12, 1.52, 0x966147)
}));

// White aggregate median beds on the paired carriageways.
for (const s of segments) {
  if (s.name !== 'Avenida Virgen del Carmen' || s.z < -470 || s.z > 2 || s.Z > s.z || s.d < 10) continue;
  const dx = (s.X - s.x) / s.d,
    dz = (s.Z - s.z) / s.d;
  const count = Math.floor(s.d / 5.5);
  for (let i = 0; i < count; i++) {
    const t = (i + .5) * s.d / count;
    const x = s.x + dx * t + dz * 5.6,
      z = s.z + dz * t - dx * 5.6;
    if (nearest(x, z).dist < 4.87 || abs(z + 274) < 4.4 || abs(z + 380) < 4) continue;
    const n = Math.abs(Math.round(z / 6));
    add(x, z, detail => {
      const a = atan2(-dx, dz),
        len = s.d / count;
      box(x, 0, z, 1.87, .23, len + .02, 0xc0bcae, a);
      box(x, .227, z, 1.61, .045, len, 0xeee7d3, a);
      if (!detail) return;
      if (n % 5 === 0) waterfrontLight(x, z, 9.3);
      else if (n % 4 === 0) palm(x, z, 7.65);
      else if (n % 3 === 0)
        for (let k = 0; k < 4; k++) shrub(x, .22 + k * .71, z, .63 - k * .09, 1.37, true);
      for (const side of [-1, 1]) {
        const X = x + side * dx * 1.82,
          Z = z + side * dz * 1.82;
        shrub(X, .24, Z, .64, .59, true);
        if (n % 3 === 2)
          for (let j = 0; j < 6; j++)
            blob(X + .38 * cos(j * 2.4), .76 + sin(7 * j) * .109, Z + .32 * sin(j * 2.4), .14, .13, .14,
              side > 0 ? 0xc64b60 : 0x995aa2, 4)
      }
    });
    if (i % 2 === 0) {
      const setback = z < -246 && z > -424 ? 11.6 : 6.3;
      const X = s.x + dx * t - dz * setback,
        Z = s.z + dz * t + dx * setback;
      if (abs(Z + 274) < 5 || abs(Z + 380) < 5) continue;
      add(X, Z, detail => {
        if (detail && i % 4 === 0) palm(X, Z, 7.25);
        else if (detail) grove(X, Z, true);
        if (i % 4 === 0) seat(X - dz * 2, Z + dx * 2, 1.52)
      })
    }
  }
}
for (let j = 0; j < 12; j++) {
  const z = -396 + j * 11,
    x = -446 - j * 1.34;
  add(x, z, () => palm(x, z, 6.4 + rand() * 2))
}
for (let j = 0; j < 8; j++) {
  const z = -392 + j * 16;
  add(-459, z, () => waterfrontLight(-459, z, 10.5))
}


// Low hedges separate the avenue promenade from the Llano access lanes.
for (let z = -448; z < -151; z += 4) {
  const x = -484.25 - (z + 430) * .063;
  if (abs(z + 288) < 6 || abs(z + 411) < 9 || abs(z + 380) < 5 || abs(z + 265) < 7 || z > -193) continue;
  add(x, z, detail => {
    box(x, .02, z, 1.22, .21, 4.1, 0xccc6af, .063);
    for (let i = -1; i <= 1; i++) shrub(x - i * .09, .18, z + i * 1.35, .96, .93, detail)
  })
}
for (const [x, z] of [
    [-497, -377],
    [-504, -271],
    [-517.6, -383.8],
    [-503, -259],
    [-504.3, -419.4]
  ]) {
  add(x, z, () => {
    cylinder(x, z, 0, .076, 3.8, 0x465a35, 8);
    box(x, 2.4, z, .46, 1.38, .36, 0x24292c);
    for (let i = 0; i < 3; i++) {
      blob(x, 2.67 + .421 * i, z + .19, .144, .144, .058, [0x21d579, 0x5d4527, 0x5b2725][i], 8);
      box(x, 2.84 + .421 * i, z + .25, .38, .045, .24, 0x212728)
    }
  })
}
for (const [x, z] of [
    [-490.9, -398.8],
    [-498, -281]
  ]) {
  add(x, z, () => cylinder(x, z, 0, .059, 3.46, 0x595c5e, 7));
  waterfrontLabel(x, z, 0, 0, 3.16, .08, .92, 1.04, 'P', '#fff', 'bold', '#154588');
  waterfrontLabel(x, z, 0, 0, 2.25, .08, 2.82, .59, 'Llano Amarillo →', '#fff', 'bold', '#174681')
}


// Angled bays are confined to the east kerb of Virgen del Carmen.
const avenueBays = [];
for (const s of segments) {
  if (s.name !== 'Avenida Virgen del Carmen' || s.Z >= s.z || s.z < -430 || s.z > -244) continue;
  const dx = (s.X - s.x) / s.d,
    dz = (s.Z - s.z) / s.d;
  for (let t = 2; t < s.d - 1.6; t += 3.18) {
    const x = s.x + dx * t - dz * 7.26,
      z = s.z + dz * t + dx * 7.26;
    // Leave clear entrances at both crossings and the Llano access lane.
    if (z < -404 || z > -280 || abs(z + 288) < 5 || abs(z + 380) < 6) continue;
    const a = atan2(-dz, -dx) - .45;
    avenueBays.push([x, z, a, atan2(dx, -dz)]);
    const i = avenueBays.length;
    if (i % 6 !== 3) parked(x, z, a + (i % 4 === 0 ? PI : 0), parkingColors[(i * 5 + floor(i / 3)) %
      parkingColors.length])
  }
}

// The esplanade beside the avenue: double rows of cars with 6 m aisles, clear
// of trees, roads and other solids. Occupation is approximate.
const llanoBays = [];
for (let z = -398; z < -258; z += 2.55) for (const [x, a] of [[-474.5, PI / 2], [-463.4, -PI / 2], [-458.4, PI / 2], [-447.3, -PI / 2], [-442.3, PI / 2], [-431.2, -PI / 2]]) {
  const n = nearest(x, z);
  if (n && n.dist < n.s.w / 2 + 3 || insideBuilding(x, z, 2.6)) continue;
  llanoBays.push([x, z]);
  const k = abs(floor(x * 7 + z * 13));
  if (k % 9 > 1) parked(x, z, a, parkingColors[k % parkingColors.length])
}

function markAvenueBays(c, x, z) {
  if(x<=-480 && x>=-720 && z===-360){
    c.fillStyle='#777776';
    c.fillRect(-504,-291.7,22,7.4)
  }
  for (const [X, Z, , heading] of avenueBays) {
    if (abs(X - x - 60) > 65 || abs(Z - z - 60) > 65) continue;
    c.save();
    c.translate(X, Z);
    c.rotate(heading);
    c.fillStyle = '#616161';
    c.fillRect(-2.95, -1.76, 5.9, 3.52);
    c.restore()
  }
  for (const [X, Z, a] of avenueBays) {
    if (abs(X - x - 60) > 66 || abs(Z - z - 60) > 66) continue;
    c.save();
    c.translate(X, Z);
    c.rotate(a);
    c.fillStyle = '#e0ded3';
    c.fillRect(-1.48, -2.65, .12, 5.3);
    c.fillRect(-1.48, -2.65, 2.9, .12);
    c.restore()
  }
}
for (const [x, z] of [
    [-525.8, -279],
    [-518.7, -381.6]
  ]) {
  add(x, z, () => {
    cylinder(x, z, 0, .053, 3.46, 0x454947, 8);
    box(x, 2.2, z, 2.54, 1.36, .1, 0x27323a)
  });
  for (const [i, name] of ['Hospital ↑', 'Cádiz ↑', '← Centro urbano'].entries())
    waterfrontLabel(x, z, 0, 0, 3.33 - i * .445, .083, 2.45, .392, name, '#172336', 'bold', '#f6f4ea')
}

// Northern approach. Follow the surveyed alignment of the two carriageways.
function paintNorthApproach(c) {
  c.fillStyle = '#ccac90';
  c.beginPath();
  c.moveTo(-636, -865);
  c.lineTo(-453, -839);
  c.lineTo(-454, -789);
  c.lineTo(-558, -774);
  c.lineTo(-613, -813);
  c.closePath();
  c.fill();
  hub.paintPaseo(c);
  for (const [x, z, r] of [
      [-506.4, -476.45, 7.87],
      [-683.1, -861.8, 20.56]
    ]) {
    c.fillStyle = '#728643';
    c.beginPath();
    c.arc(x, z, r, 0, PI * 2);
    c.fill();
    c.strokeStyle = '#c9ac71';
    c.lineWidth = .36;
    c.stroke()
  }
}

add(-506.4, -476.45, () => localFrame(-506.4, -476.45, 0, () => {
  cylinder(0, 0, 0, 7.72, .17, 0xc0b897, 64);
  disc(0, .19, 0, 7.46, 7.46, 0x699043, 64);
  for (let i = 0; i < 13; i++) shrub(2.28 * sin(i * .483), .18, 2.28 * cos(i * .483), .84, .77);
  cylinder(0, 0, .15, .088, 12.4, 0xb5baba, 8);
  for (let i = 0; i < 18; i++) {
    const pt = (j, k) => [j * .29, 12.46 - k - .26 * sin(j * .22) + k * .06 * sin(j * .46), .51 * sin(
      j * .55) + .05 * k];
    for (let k = 0; k < 3; k++) quad(pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1), k === 1 ?
      0xf9f8e9 : 0x16844c)
  }
}));

add(-683.1, -861.8, detail => localFrame(-683.1, -861.8, 0, () => {
  cylinder(0, 0, 0, 20.34, .21, 0xc4a458, 72);
  disc(0, .22, 0, 20.09, 20.09, 0x668540, 72);
  cylinder(0, 0, .23, 5.86, .79, 0x407972, 48);
  disc(0, 1.04, 0, 5.56, 5.56, 0x68b7c1, 48);
  cylinder(0, 0, 1.05, .83, .68, 0x819d98, 12);
  for (let i = 0; i < 16; i++) {
    const a = PI * i / 8,
      r = i % 2 ? 4.92 : 3.98;
    const jet = t => [r * t * cos(a), 1.2 + sin(t * PI) * (i % 2 ? 2.16 : 3.02), r * t * sin(a)];
    tube([jet(.05), jet(.27), jet(.51), jet(.74), jet(1)], .044, 0xb3e1ee);
    blob(r * cos(a), 1.1, r * sin(a), .48, .21, .49, 0xc0e7e9, 5);
    if (i % 2 === 0) tube([
      [.3 * cos(a), 1.19, .3 * sin(a)],
      [.33 * cos(a), 3.7, .33 * sin(a)],
      [.59 * cos(a), 5.58 + .45 * sin(i), .59 * sin(a)]
    ], .108, 0xcce7ee)
  }
  for (let i = 0; i < 5; i++) {
    const a = i * PI * .4,
      r = 14;
    palm(r * cos(a), r * sin(a), 8.32 + 1.4 * cos(i));
    for (let j = 0; j < 7; j++) {
      const X = 10 * cos(a) + 2.5 * sin(j * 3),
        Z = 10 * sin(a) + 1.9 * cos(j * 4);
      shrub(X, .22, Z, 1.31, 1.03, detail);
      if (detail) tuft(X - .86, .22, Z, .94)
    }
  }
}));

// The approach from the N-350 looks towards the glazed side of the mall.
add(-703, -914, detail => localFrame(-703, -914, .08, () => {
  box(0, 0, 0, 26, 2.65, .43, 0x9d4538);
  box(0, 2.66, 0, 26, .14, .49, 0xd3c5a3);
  for (const x of [-11, -3, 4, 10]) grove(x, 3.8, true, 0, detail);
  for (const x of [-7, 7]) palm(x, 2, 10.8)
}));
add(-754, -999, () => localFrame(...mallFrame, () => {
  localFrame(-48.72, 0, -.5 * PI, () => {
    panel(0, 0, 0, 36, 19.5, 80, 9, 5);
    mallGlass(-5, 5, .12, 15.2, 12.8, 10, 6)
  })
}));
waterfrontLabel(-755.02, -950.1, -1.55 - PI / 2, 0, 19.1, .09, 14, 2.3, 'Almacenes Merino', '#006042',
  'bold italic');

// Curved signal arms, crossings and pavement lights in front of the park.
// The post stands on the pavement: out is how much farther than on a street
// that the crossing cuts squarely.
for (const [x, z, a, out] of [
    [-518, -615, -.133, .7],
    [-614, -818, -.94, 2.6]
  ]) {
  zebra(x, z, a, 8.52, 1);
  add(x, z, () => localFrame(x, z, a, () => {
    tube([
      [4.91 + out, .01, 2],
      [4.91 + out, 3.21, 2],
      [4.36 + out, 5.15, 2],
      [3 + out, 6.15, 2],
      [.44, 6.28, 2]
    ], .115, 0x42543d);
    for (const [X, Y] of [
        [.5, 5.18],
        [4.91 + out, 2.5]
      ]) {
      box(X, Y, 2, .48, 1.27, .36, 0x202c2e);
      for (let j = 0; j < 3; j++)
        blob(X, Y + .21 + j * .407, 2.21, .153, .163, .06, [0x39df84, 0x43332a, 0x622827][j], 7)
    }
  }))
}

// Covered bus stop and seating where the cycle track meets the bay.
add(-632, -852, detail => localFrame(-632, -852, .64, () => {
  for (const x of [-3, 0, 3]) box(x, 0, -1, .12, 3, .12, 0x344442);
  box(0, 2.99, 0, 6.65, .18, 2.62, 0x293d39);
  box(0, 2.91, 1.28, 6.61, .12, .068, 0xcacbc5);
  box(-3, .2, 0, .14, 2.63, 2.23, 0x2a423e);
  if (detail) {
    seat(0, 0, 0);
    for (const x of [3.5, 6.5, 9.5]) box(x, 0, .32, 2.24, .48, .68, 0xbfbdb2)
  }
}));
waterfrontLabel(-632, -852, .64, 0, 2.71, 1.3, 4.2, .43, 'BUS   ·   AVE MARÍA', '#ffffff', 'bold',
  '#21554b');

for (let i = 0; i < 17; i++) {
  const x = -623 + i * 8.74,
    z = -862 + 5.4 * sin(i * .27);
  add(x, z, detail => {
    if (i % 3 === 0) waterfrontLight(x, z, 6.4);
    if (detail) seat(x + 2, z + 2, 0);
    if (i % 2 === 0) grove(x - 2, z + 5.2, true);
    else palm(x - 2, z + 5.2, 6.3)
  })
}
for (let i = 0; i < 9; i++) {
  const x = -570 + i * 6.52,
    z = -802 - 3.52 * i;
  if (hypot(x + 573, z + 824) > 14) add(x, z, () => palm(x, z, 6.8 + rand() * 2.2))
}

// The towers have red-brick facades, recessed loggias and paired corner windows.
// Keep the cadastral footprint as the collision volume and the address datum.
function mareNostrum(x, z, number) {
  const block = [x, z, -1.862], brick = 0xb36144, cream = 0xe7d8c0;
  add(x, z, detail => localFrame(...block, () => {
    const podium = 7.59, storey = 2.98, roof = podium + storey * 10;
    box(0, 0, 0, 22.52, podium, 22.52, 0x999288);
    box(0, podium, -.87, 22.9, roof - podium, 21.09, brick);
    for (let side = 0; side < 4; side++) localFrame(0, 0, side * PI * .5, () => {
      // Continuous glazing around the corners of the first two commercial floors.
      for (let bay = 0; bay < 4; bay++) {
        const u = (bay - 1.5) * 5.57;
        const door = side === 0 && bay === 1;
        panel(u, -.24, 11.31, 5.52, 3.72, door ? 83 : number === 1 ? 102 : 103, door ? 2 : 1);
        panel(u, 3.97, 11.31, 5.53, 2.6, number === 1 ? 100 : 101);
        box(u, 3.44, 11.35, 5.52, .55, .28, number === 1 ? 0x277bb9 : 0x292d2e)
      }
      for (let pier = -2; pier <= 2; pier++) {
        const u = 5.56 * pier;
        box(u, 0, 11.29, .58, 6.72, .57, 0xb7afa4);
        panel(u, -.28, 11.61, .57, 6.92, 81, 1, 4)
      }
      box(0, 6.62, 11.13, 23.88, 1.06, 1.64, brick);
      box(0, 7.65, 11.9, 23.98, .137, .24, 0x9d553e);
      box(0, 6.58, 11.91, 23.96, .114, .212, 0x824831);
      if (side === 0) {
        for (const sign of [-1, 1]) {
          const u = sign * 9.79;
          box(u, podium, 10.37, 3.46, 10 * storey, 2.38, cream);
          panel(u, podium, 11.607, 3.47, 10 * storey, 93, 1, 10)
        }
        for (let col = -2; col <= 2; col++) {
          const u = col * 3.18;
          if (col % 2 !== 0) {
            box(u, podium, 10.41, 3.18, 10 * storey, 2.29, brick);
            panel(u, podium, 11.61, 3.18, 10 * storey, 92, 1, 10);
            continue
          }
          panel(u, podium, 9.77, 3.19, 10 * storey, 97, 1, 10);
          for (const edge of [-1, 1]) {
            const t = u + 1.43 * edge;
            box(t, podium, 10.52, .37, storey * 10, 2.22, brick);
            panel(t, podium, 11.66, .372, storey * 10, 96, 1, 10)
          }
          for (let floor = 0; floor < 10; floor++) {
            const y = podium + storey * floor;
            box(u, y, 10.69, 2.67, .39, 1.86, brick);
            panel(u, y + .39, 11.47, 2.58, .86, 91);
            if (detail && !low) {
              box(u, y + 1.23, 11.48, 2.69, .053, .074, 0x695b51);
              quad([u - 1.35, y + 2.95, 9.68], [u + 1.35, y + 2.95, 9.68],
                [u + 1.35, y + 2.95, 11.6], [u - 1.35, y + 2.95, 11.6], 0x96897e);
              if ((floor + col * 3 + number) % 7 === 0) {
                box(u - .58, y + .38, 11.07, .58, .58, .52, 0xaf7856);
                shrub(u - .58, y + .84, 11.07, .52, .79)
              }
            }
          }
        }
      } else {
        for (let i = -3; i <= 3; i++) {
          const id = abs(i) === 3 ? 93 : abs(i) === 1 ? 98 : side === 2 ? 92 : 95;
          panel(i * 3.29, podium, 11.57, 3.29, storey * 10, id, 1, 10);
          if (detail && abs(i) === 1) box(i * 3.29 - 1.61, podium, 11.61, .208, storey * 10, .25, brick)
        }
      }
      for (const floor of [3, 6, 9]) {
        const y = podium + floor * storey;
        box(0, y - .42, 11.54, 23.71, .86, .59, brick);
        box(0, y + .38, 11.81, 23.87, .115, .26, 0x924e37);
        box(0, y - .47, 11.81, 23.81, .11, .26, 0x944f39)
      }
    });
    box(0, roof - .15, 0, 23.56, .73, 23.52, brick);
    box(0, roof + .53, 0, 23.74, .19, 23.74, 0xb99c86);
    box(0, roof + .72, 0, 10.81, 2.91, 8.5, 0xce9072);
    box(0, roof + 3.61, 0, 11.18, .24, 8.86, cream);
    if (detail) {
      cylinder(-3, 2, roof + 3.8, .048, 3.25, 0x696b65, 5);
      box(-3, roof + 6.98, 2, 1.34, .055, .061, 0x5c5b53);
      for (let i = -2; i <= 2; i++) box(-3 + .28 * i, roof + 7, 2, .046, .05, .69, 0x827f71)
    }
  }));
  waterfrontLabel(...block, 0, 7.14, 12.02, 12.68, .69, 'EDIFICIO  MARE  NOSTRUM  ' +
    (number === 1 ? 'I' : 'II'), '#ddd6cd');
  if (number === 1) {
    waterfrontLabel(...block, 0, 3.72, 11.73, 10.41, .5, 'CLÍNICA DENTAL', '#ffffff', 'bold', '#2576b4');
    waterfrontLabel(...block, 5.49, 5.33, 11.75, 10.35, 1.55, 'CENTRO MÉDICO', '#972343', 'bold', '#ece7df')
  } else waterfrontLabel(...block, 5.49, 3.74, 11.75, 8.5, .56, 'OFICINAS', '#ddab79')
}
mareNostrum(-560.5, -641.3, 1);
mareNostrum(-571.7, -678.9, 2);

// Blue mosaic gallery and paired balconies opposite the Andalusian flag.
const medicalCorner = [-534.92, -501.15, -1.682];
add(-534.92, -501.15, detail => localFrame(...medicalCorner, () => {
  const blue = 0x4568a2, white = 0xe4e3df;
  box(0, 0, .33, 27.1, 7.91, 19.7, white);
  box(0, 7.9, -1.73, 26.78, 13.45, 15.58, white);
  for (const side of [-1, 1]) {
    localFrame(13.45 * side, 0, -side * PI / 2, () => {
      panel(-side * .31, -.09, .18, 19.71, 8.01, 109, 6, 2);
      panel(side * 1.74, 7.92, .09, 15.6, 13.5, 109, 5, 4);
      panel(side * .91, 8.05, .127, 2.57, 13.2, 98, 1, 4);
      panel(-side * 8.12, .43, .23, 3.72, 3.09, 105);
      box(-side * 7.36, 4.01, .25, 5.23, 1.36, .34, blue)
    });
    for (let i = 0; i < 3; i++) {
      const t = side * (11.98 + i * .56);
      box(t, 7.72, 7.03, .24, 13.72, 2.27, blue)
    }
    const u = side * 10.22;
    panel(u, 8.07, 6.112, 3.97, 13.21, 97, 1, 4);
    for (let i = 0; i < 4; i++) {
      const y = 8.1 + i * 3.28;
      box(u, y, 7, 4.03, .57, 2.18, blue);
      panel(u, y + .57, 8.07, 4.04, .8, 64, 1, 1);
      if (detail) box(u, y + 1.37, 8.05, 4.02, .064, .079, 0x373837)
    }
  }
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 4.43;
    panel(u, -.19, 10.22, 4.41, 4.04, [105, 83, 106, 88, 107, 108][i]);
    box(u - 2.21, 0, 10.29, .13, 4.1, .17, 0x424649)
  }
  box(0, 4.04, 10.45, 27.26, 1.31, .75, blue);
  panel(0, 4.02, 10.86, 27.24, 1.36, 104, 7);
  panel(0, 5.39, 10.21, 26.96, 1.97, 83, 6);
  box(0, 7.24, 10.26, 27.33, .77, 1.07, white);
  for (let i = -6; i <= 6; i++) box(i * 2.18, 5.36, 10.32, .112, 2.21, .19, 0xaaa799);
  panel(0, 8, 10.22, 26.99, .87, 64, 7);
  box(0, 8.05, 6.39, 16.97, 13.31, 2.31, white);
  for (const side of [-1, 1]) {
    panel(5.77 * side, 8.18, 7.59, 5.31, 13.25, 94, 1, 4);
    box(3.08 * side, 8.1, 7.52, .21, 13.41, .42, blue);
    panel(side * 1.52, 8.18, 7.58, 2.95, 13.25, 94, 1, 4)
  }
  box(0, 21.4, -.58, 27.08, .35, 17.68, white);
  box(0, 21.68, -1.16, 5.52, 2.46, 7.8, white);
  if (detail) for (const u of [-12, 9]) cylinder(u, 2, 21.68, .038, 2.54, 0x635e59, 5)
}));
waterfrontLabel(...medicalCorner, -6.68, 3.64, 10.54, 13.26, .78, 'CENTRO MÉDICO     ·     CLÍNICA LEVANTE',
  '#f0f3ea', 'bold', '#166249');

export { waterfrontSigns, waterfrontLabel, mallFrame, mallGlass, terrace, terraceFoot, quayX, paintWaterfront, waterfrontLight, seat, tube, avenueBays, markAvenueBays, paintNorthApproach, mareNostrum, medicalCorner };
