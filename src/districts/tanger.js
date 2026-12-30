import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, areas, buildings, cos, hypot, sin, tangerRunway } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { T, mesh, scene } from '../scene/world.js';
import { armour } from '../scene/seawall.js';
import { block, free, paintRunway, raiseField, tube } from '../scene/monument.js';
import { FERRY, ferry } from '../scene/harbour.js';
import { yardFinish } from './puertovivo.js';
import './tangersuelo.js';
import './medina.js';
import './puertotanger.js';
import './tangerplazas.js';
import './tangermezquitas.js';
import './tangerhitos.js';
import './tangerville.js';
import './tangerarenas.js';
import './tangercampo.js';
import './tangerbosques.js';
import { hang } from './tangerkit.js';

// The landmarks of Tangier outside its walls: minarets, the church,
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
minaret(1548, 15984, 5, 27, 0xf6f4ea, 0xdfe6dc, 0x2f8a68);
minaret(1801, 15598, 5, 26, 0xf7f5ee, 0xcf9d57, 0xcf9d57);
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

// ---- lighthouses ----
{
  const cape = (x, z) => {
    for (let d = 0; d < 700; d += 20) for (let k = 0; k < 16; k++) {
      const X = x + d * cos(k * PI / 8), Z = z + d * sin(k * PI / 8);
      if (elevation(X, Z) > 12 && free(X, Z, 12) && !under(X, Z)) return [X, Z, elevation(X, Z) - 1]
    }
  };
  // Malabata: a white tower of eighteen metres over the keepers' house.
  const a = cape(6990, 12562);
  if (a) {
    const [x, z, y] = a;
    block(x, y - 6, z + 3, 18, 6.2, 13, 0xd9ceb4); block(x, y, z + 3, 16, 8, 11, 0xf8f6ee); block(x, y + 8, z + 3, 16.6, .5, 11.6, 0xe6dfcd);
    for (const h of [2.4, 5.6]) for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) block(x + i * 3, y + h, z + 3 + s * 5.5, 1.1, 1.5, .14, 0x2f5f78);
    block(x, y, z, 4.6, 19, 4.6, 0xffffff);
    for (const h of [10.5, 14.5]) for (const s of [-1, 1]) block(x, y + h, z + s * 2.3, .8, 1.3, .12, 0x33424a);
    block(x, y + 19, z, 5.8, .6, 5.8, 0xf1ede2);
    for (const i of [-1, 0, 1]) for (const s of [-1, 1]) { block(x + i * 2.6, y + 19.6, z + s * 2.7, .12, 1, .12, 0x2b3236); block(x + s * 2.7, y + 19.6, z + i * 2.6, .12, 1, .12, 0x2b3236) }
    tube(x, y + 19.6, z, 1.4, 1.4, 2.8, 0xfff0b8, 10, 0x39413f, 1);
    tube(x, y + 22.4, z, 1.7, .1, 1.4, 0x2f3a3c, 10);
    solidBox(x, z + 3, 16, 11, 0)
  }
  // Spartel, 1864: a buff square tower with a battlemented gallery.
  const b = cape(-8440, 15373);
  if (b) {
    const [x, z, y] = b;
    block(x, y - 7, z, 21, 7.2, 18, 0xd9c59a); block(x, y, z, 17, 6.5, 14, 0xf6e9c4); block(x, y + 6.5, z, 17.6, .5, 14.6, 0xc98a5f);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) block(x + i * 3.1, y + 2.4, z + s * 7, 1.1, 1.9, .14, 0x2f5f4e);
    block(x, y, z, 5.6, 24, 5.6, 0xf0d99e);
    for (const h of [11, 16.5]) { block(x, y + h, z, 5.9, .4, 5.9, 0xc98a5f); for (const s of [-1, 1]) { block(x, y + h + 1.6, z + s * 2.8, .9, 1.8, .14, 0x33424a); block(x + s * 2.8, y + h + 1.6, z, .14, 1.8, .9, 0x33424a) } }
    block(x, y + 22.6, z, 7.2, 1.2, 7.2, 0xb8694a);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { block(x + i * 1.55, y + 23.8, z + s * 3.35, .9, 1.2, .5, 0xb8694a); block(x + s * 3.35, y + 23.8, z + i * 1.55, .5, 1.2, .9, 0xb8694a) }
    tube(x, y + 23.8, z, 1.7, 1.7, 3.2, 0xfff0b8, 10, 0x39413f, 1);
    tube(x, y + 27, z, 2, .1, 1.7, 0x2f3a3c, 10);
    solidBox(x, z, 17, 14, 0)
  }
}

// ---- the airport ----
paintRunway(tangerRunway);
{
  const [x, z] = site(-7440, 22665, 14, true), y = elevation(x, z) - .5;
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
raiseField();

(hub.yardGrounds ||= []).push(...areas.filter(([k]) => k === 'apron').map(([, p]) => p));

// ---- the ferry at the quay ----
const BERTH = { x: 2147, z: 15612, a: 0 };
ferry(BERTH.x, BERTH.z, BERTH.a, 0xb0482f);
const ship = mesh(yardFinish);
ship.layers.enable(1);
scene.add(ship);
localObstacle([[-12, -65], [12, -65], [12, 65], [-12, 65]].flatMap(([u, v]) => [BERTH.x + u, BERTH.z + v]), 'building', FERRY.deck + 13);
hang();
