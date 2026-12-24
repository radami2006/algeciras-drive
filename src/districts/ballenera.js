import { T, add, box, cylinder, quad, scene } from '../scene/world.js';
import { elevation } from '../core/terrain.js';
import { solidBox } from '../core/roam.js';
import { localFrame } from '../scene/landmarks.js';
import { shrub } from '../scene/vegetation.js';
import { ruin } from './ruinas.js';

// La Ballenera, the whaling station at the south end of Playa de Getares, shut
// in the 1960s. The sea walls on the north and east and the wall by the road
// follow the PNOA orthophoto; the slipway, floors and broken sheds are
// approximate.
const wall = { low: .9, high: 1.5, thick: .9, gap: 0, tones: [0xa9a08a, 0x9d947f, 0xb3aa94] }, shed = { low: .5, high: 3.1, thick: .55, gap: .2, tones: [0xb9ae97, 0xa89d86, 0xc4baa4] };
ruin(-278, 4602, -186, 4604, wall);
ruin(-184, 4606, -183, 4662, wall);
ruin(-292, 4624, -277, 4604, { ...wall, high: 2.2 });
for (const [x, z, X, Z] of [[-250, 4614, -214, 4616], [-214, 4616, -215, 4630], [-215, 4630, -251, 4628], [-251, 4628, -250, 4614], [-232, 4615, -233, 4629], [-207, 4612, -194, 4613], [-194, 4613, -195, 4632], [-207, 4632, -207, 4612]]) ruin(x, z, X, Z, shed);
// Floors of the flensing yard and rusted boilers.
for (const [x, z, w, d] of [[-222, 4639, 26, 9], [-200, 4641, 9, 8]]) add(x, z, detail => {
  const g = elevation(x, z), p = (u, v) => [x + u, elevation(x + u, z + v) - g + .07, z + v], n = detail ? 4 : 1;
  for (let i = 0; i < n; i++) quad(p(-w / 2 + w * i / n, d / 2), p(-w / 2 + w * (i + 1) / n, d / 2), p(-w / 2 + w * (i + 1) / n, -d / 2), p(-w / 2 + w * i / n, -d / 2), i % 2 ? 0xaaa598 : 0xb5b0a3)
});
for (const [x, z] of [[-226, 4639], [-220, 4640], [-200, 4640]]) {
  add(x, z, () => { cylinder(x, z, 0, 1.5, 2.3, 0x7d4a30, 10); cylinder(x, z, 2.3, 1.2, .25, 0x63391f, 10) });
  solidBox(x, z, 2.6, 2.6, 0, 'wall')
}
// Slipway down to the reef.
add(-190, 4603, () => {
  const g = elevation(-190, 4603), y = [1.2 - g, -1 - g];
  quad([-195, y[0], 4607], [-185, y[0], 4607], [-185, y[1], 4586], [-195, y[1], 4586], 0x9b978b, 1);
  for (const s of [-193, -187]) quad([s - .1, y[0] + .06, 4607], [s + .1, y[0] + .06, 4607], [s + .1, y[1] + .06, 4586], [s - .1, y[1] + .06, 4586], 0x6b4632, 1)
});
// Board by the road, with the name of the place.
const face = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e9e3d0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#28566b'; g.fillRect(0, 0, 256, 44);
  g.fillStyle = '#f4f1e6'; g.font = '700 27px Arial'; g.textAlign = 'center'; g.fillText('LA BALLENERA', 128, 32);
  g.fillStyle = '#3b4346'; g.font = '15px Arial'; g.fillText('Antigua factoría de ballenas', 128, 70); g.fillText('Playa de Getares', 128, 92);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t
})();
export const board = { face, at: [-262, 4638, .5] };
{
  const [x, z, a] = board.at;
  add(x, z, () => localFrame(x, z, a, () => { for (const s of [-1, 1]) box(s, 0, 0, .12, 1.9, .12, 0x6e5236); box(0, .8, 0, 2.1, 1.05, .1, 0x6e5236) }));
  solidBox(x, z, 2.2, .4, a, 'wall');
  const m = new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: face, color: 0xc9c9c9 }));
  m.position.set(x + Math.sin(-a) * -.06, elevation(x, z) + 1.33, z + Math.cos(a) * .06); m.rotation.y = -a;
  scene.add(m)
}
for (const [x, z, r] of [[-245, 4642, 1.6], [-262, 4616, 1.9], [-238, 4622, 1.2], [-212, 4650, 1.7], [-196, 4655, 1.3], [-270, 4629, 1.5], [-228, 4608, 1.2]]) add(x, z, detail => shrub(x, 0, z, r, r * .8, detail));
