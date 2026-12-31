import { hub } from '../core/hub.js';
import { T, material, scene } from './world.js';
import { facadeMaterial } from './facades.js';
import { ranges, stretch } from './ranges.js';
import { lite, low } from '../core/graphics.js';

// The shells of world.js live together in a few large buffers of the graphics
// card, one draw call each, however many cells are in sight. A cell takes a
// stretch of vertices and one of indices and gives them back when it goes.
const PAGE = 1 << (lite ? 16 : low ? 17 : 18), FACES = PAGE * 1.5 | 0;
const pages = [];

// Stretches not in use, in order: [start, length].
const take = (free, n) => {
  const at = free.findIndex(f => f[1] >= n);
  if (at < 0) return -1;
  const f = free[at], start = f[0];
  f[0] += n; f[1] -= n;
  if (!f[1]) free.splice(at, 1);
  return start
};
const give = (free, start, n) => {
  let i = free.findIndex(f => f[0] > start);
  if (i < 0) i = free.length;
  free.splice(i, 0, [start, n]);
  if (free[i + 1] && start + n === free[i + 1][0]) { free[i][1] += free[i + 1][1]; free.splice(i + 1, 1) }
  if (i && free[i - 1][0] + free[i - 1][1] === start) { free[i - 1][1] += free[i][1]; free.splice(i, 1) }
};

function page(kind, vertices, faces) {
  const geometry = new T.BufferGeometry();
  for (const [name, size] of [['position', 3], ['color', 3], ...(kind === facadeMaterial ? [['uv', 2]] : [])])
    geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(vertices * size), size).setUsage(T.DynamicDrawUsage));
  geometry.setIndex(new T.BufferAttribute(new Uint32Array(faces), 1).setUsage(T.DynamicDrawUsage));
  const mesh = new T.Mesh(geometry, hub.shellMaterials.get(kind));
  mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.visible = false;
  ranges(mesh, 512);
  scene.add(mesh);
  const p = { kind, mesh, vertices: [[0, vertices]], faces: [[0, faces]] };
  pages.push(p);
  return p
}
const send = (a, start, count) => { a.addUpdateRange(start, count); a.needsUpdate = true };

// Moves a mesh in and returns its place, or null if it is not of the kind.
function shelve(m) {
  if (!hub.shellMaterials?.has(m.material)) return null;
  const { attributes, index, boundingBox: box } = m.geometry, n = attributes.position.count, k = index.count;
  let p, v = -1, f = -1;
  for (p of pages) {
    if (p.kind !== m.material || (v = take(p.vertices, n)) < 0) continue;
    if ((f = take(p.faces, k)) >= 0) break;
    give(p.vertices, v, n);
    v = -1
  }
  if (v < 0) { p = page(m.material, Math.max(PAGE, n), Math.max(FACES, k)); v = take(p.vertices, n); f = take(p.faces, k) }
  const g = p.mesh.geometry;
  for (const name in g.attributes) {
    const a = g.attributes[name], size = a.itemSize;
    a.array.set(attributes[name].array, v * size);
    send(a, v * size, n * size)
  }
  const to = g.index.array, from = index.array;
  for (let i = 0; i < k; i++) to[f + i] = from[i] + v;
  send(g.index, f, k);
  m.geometry.dispose();
  return { page: p, box, v, n, f, k }
}
function unshelve({ page, v, n, f, k }) { give(page.vertices, v, n); give(page.faces, f, k) }

// What the picture shows of them. No other pass draws the shells.
function selectShells(shells, frustum, own) {
  for (const { mesh } of pages) mesh._multiDrawCount = 0;
  if (own) for (const shell of shells.values()) if (shell?.visible)
    for (const { page, box, f, k } of shell.userData.pieces) if (frustum.intersectsBox(box)) stretch(page.mesh, f, k);
  for (const { mesh } of pages) mesh.visible = mesh._multiDrawCount > 0
}
// The first ones, so that their shaders are made with all the others.
function openShelves() { for (const kind of hub.shellMaterials.keys()) page(kind, PAGE, FACES) }

export { openShelves, selectShells, shelve, unshelve };
