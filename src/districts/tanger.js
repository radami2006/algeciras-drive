import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, areas, atan2, buildings, cos, hypot, sin, tangerRunway } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { T, mesh, scene } from '../scene/world.js';
import { armour } from '../scene/seawall.js';
import { beam, block, face, free, paintRunway, raise, tube } from '../scene/monument.js';
import { FERRY, ferry } from '../scene/harbour.js';
import { yardFinish } from './puertovivo.js';
import './tangersuelo.js';

// The landmarks of Tangier: minarets, the walls of the kasbah, the church,
// the ferry at the port, two lighthouses and the airport. Positions follow
// OpenStreetMap; shapes and heights are simplified from descriptions.
const near = buildings.filter(([, p]) => p[1] > 10200);
const under = (x, z) => near.find(([, p]) => abs(p[0] - x) < 90 && abs(p[1] - z) < 90 && insideRing(x, z, p));
// The closest spot to a mapped point that keeps off the streets.
function site(x, z, r, open = false) {
  for (let d = 0; d < 90; d += 3) for (let k = 0; k < 12; k++) {
    const X = x + d * cos(k * PI / 6), Z = z + d * sin(k * PI / 6);
    if (elevation(X, Z) > .4 && free(X, Z, r + 5) && (!open || ![[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]].some(([u, v]) => under(X + u, Z + v)))) return [X, Z]
  }
  return [x, z]
}

// ---- minarets ----
// Square, as they are in Morocco: a shaft with blind arches, a parapet of
// merlons, the lantern and three balls on the mast.
function minaret(x, z, w, h, wall, trim, tile) {
  [x, z] = site(x, z, w / 2);
  const y = elevation(x, z) - 1;
  block(x, y, z, w, h, w, wall);
  for (const [f, g] of [[.3, .2], [.56, .22], [.82, .11]]) for (const [u, v, a, b] of [[0, 1, w * .6, .12], [0, -1, w * .6, .12], [1, 0, .12, w * .6], [-1, 0, .12, w * .6]])
    block(x + u * w / 2, y + h * f, z + v * w / 2, a, h * g, b, f > .8 ? tile : trim);
  block(x, y + h, z, w + .5, .5, w + .5, trim);
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
    block(x + i * w * .22, y + h + .5, z + s * w * .48, w * .13, .9, .3, wall);
    block(x + s * w * .48, y + h + .5, z + i * w * .22, .3, .9, w * .13, wall)
  }
  const l = w * .46;
  block(x, y + h, z, l, h * .19, l, wall);
  block(x, y + h * 1.14, z, l + .12, h * .035, l + .12, tile);
  tube(x, y + h * 1.19, z, l * .5, .15, l * .45, tile, 8);
  for (let k = 0; k < 3; k++) tube(x, y + h * 1.19 + l * .45 + k * .8, z, .34 - k * .08, .34 - k * .08, .5, 0xd6a93a, 6);
  solidBox(x, z, w, w, 0)
}
minaret(690, 16520, 7.5, 44, 0xefe3c8, 0xd8b98a, 0x3f8f7b);
minaret(1213, 16206, 5, 25, 0xe9b9a0, 0xc65f45, 0x3b7fa0);
minaret(1548, 15984, 5, 27, 0xf6f4ea, 0xdfe6dc, 0x2f8a68);
minaret(1240, 15680, 5, 21, 0xf3efe2, 0xe0d3b2, 0x3b8f88);
minaret(1801, 15598, 5, 26, 0xf7f5ee, 0xd9e2dd, 0x2f7f8f);
minaret(-1927, 18356, 6, 34, 0xf3ead6, 0xd2b68a, 0x3f8f7b);

// ---- the English church ----
{
  const [x, z] = site(1103, 16251, 3), y = elevation(x, z) - .5;
  block(x, y, z, 5, 17, 5, 0xcdbf9f);
  block(x, y + 12, z, 5.15, 2.4, 2.6, 0x5a5346);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) block(x + 2.2 * i, y + 17, z + 2.2 * j, .8, 1.4, .8, 0xcdbf9f);
  tube(x, y + 17, z, .09, .09, 6, 0xe8e6de, 5);
  solidBox(x, z, 5, 5, 0)
}

// ---- walls of the kasbah ----
{
  const wall = [[1098, 15640], [1180, 15592], [1290, 15568], [1390, 15580], [1480, 15640], [1560, 15715]];
  for (let k = 1; k < wall.length; k++) {
    const [x, z] = wall[k - 1], [X, Z] = wall[k], l = hypot(X - x, Z - z), a = atan2(Z - z, X - x), n = Math.round(l / 6);
    for (let i = 0; i < n; i++) {
      const u = x + (X - x) * (i + .5) / n, v = z + (Z - z) * (i + .5) / n, y = elevation(u, v);
      if (y < 1 || !free(u, v, 7) || under(u, v)) continue;
      block(u, y - 5, v, l / n + .1, 12, 1.8, 0xc9a878, a);
      for (const s of [-.25, .25]) block(u + s * 6 * cos(a), y + 7, v + s * 6 * sin(a), 1.7, 1.1, .7, 0xbd9a6a, a);
      solidBox(u, v, l / n, 1.8, a)
    }
    const y = elevation(X, Z);
    if (y > 1 && free(X, Z, 9) && !under(X, Z)) { block(X, y - 5, Z, 6.5, 15.5, 6.5, 0xc4a271, a); solidBox(X, Z, 6.5, 6.5, a) }
  }
  // Old guns on the terrace over the harbour.
  for (let i = 0; i < 4; i++) {
    const [x, z] = site(1590 + i * 6, 15936 - i * 5, 1.5, true), y = elevation(x, z);
    block(x, y, z, 1.1, .6, 1.8, 0x5b4632, .8);
    beam([x - .9, y + .85, z + .9], [x + 1.1, y + 1.15, z - 1.1], .42, 0x2b2e2f)
  }
}

// ---- lighthouses ----
{
  const cape = (x, z) => {
    for (let d = 0; d < 700; d += 20) for (let k = 0; k < 16; k++) {
      const X = x + d * cos(k * PI / 8), Z = z + d * sin(k * PI / 8);
      if (elevation(X, Z) > 12 && free(X, Z, 12) && !under(X, Z)) return [X, Z, elevation(X, Z) - 1]
    }
  };
  // Malabata: a square tower rising from a mock castle.
  const a = cape(7038, 12676);
  if (a) {
    const [x, z, y] = a;
    block(x, y, z, 20, 8, 14, 0xe9dcc0);
    for (const i of [-1, 1]) for (const j of [-1, 1]) block(x + 9 * i, y, z + 6 * j, 3.6, 10.5, 3.6, 0xdccba6);
    block(x, y, z, 5, 19, 5, 0xf3ecdc);
    block(x, y + 19, z, 6.2, .8, 6.2, 0xc9a878);
    tube(x, y + 19.8, z, 1.4, 1.4, 2.6, 0xfff0b8, 10, 0x39413f, 1);
    tube(x, y + 22.4, z, 1.7, .1, 1.4, 0x3c4a48, 10);
    solidBox(x, z, 20, 14, 0)
  }
  // Spartel: the yellow tower where the Atlantic begins.
  const b = cape(-8440, 15373);
  if (b) {
    const [x, z, y] = b;
    block(x, y, z, 15, 6, 12, 0xf0dfb4);
    block(x, y, z, 6, 24, 6, 0xe8cf94);
    for (const h of [8, 14, 20]) block(x, y + h, z, 6.3, .5, 6.3, 0xc99f5c);
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) block(x + i * 2.5, y + 24, z + s * 2.8, 1.1, 1.2, .5, 0xe8cf94);
    tube(x, y + 24, z, 1.7, 1.7, 3, 0xfff0b8, 10, 0x39413f, 1);
    tube(x, y + 27, z, 2, .1, 1.7, 0x3c4a48, 10);
    solidBox(x, z, 15, 12, 0)
  }
}

// ---- the airport ----
paintRunway(tangerRunway);
{
  const [x, z] = site(-7560, 22560, 14, true), y = elevation(x, z) - .5;
  block(x, y, z, 7, 24, 7, 0xeeeae0);
  block(x, y + 24, z, 11, .8, 11, 0xd8d3c6);
  block(x, y + 24.8, z, 9, 3.4, 9, 0x2f4b57);
  block(x, y + 28.2, z, 10.4, .7, 10.4, 0xeeeae0);
  tube(x, y + 28.9, z, .15, .1, 7, 0xc33f2e, 5);
  block(x, y + 35.9, z, .5, .5, .5, 0xff3a22, 0, 1);
  solidBox(x, z, 7, 7, 0)
}
// The port and its moles.
armour([800, 14500, 1250, 15480]);
raise();

(hub.yardGrounds ||= []).push(...areas.filter(([k]) => k === 'apron').map(([, p]) => p));

// ---- the ferry at the quay ----
const BERTH = { x: 2147, z: 15612, a: 0 };
ferry(BERTH.x, BERTH.z, BERTH.a, 0xb0482f);
const ship = mesh(yardFinish);
ship.layers.enable(1);
scene.add(ship);
localObstacle([[-12, -65], [12, -65], [12, 65], [-12, 65]].flatMap(([u, v]) => [BERTH.x + u, BERTH.z + v]), 'building', FERRY.deck + 13);
