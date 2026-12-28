import { T } from '../../scene/world.js';
import { parts } from '../cinema.js';

// Small helpers for the sets of the story (play/platos/, play/actos/).

// A movable piece made of boxes: [x, y, z, w, h, d, colour], x and z at the
// centre and y at the middle, as in `parts` of play/cinema.js. One draw call;
// show or hide it from stage() with .visible.
export function boxes(scene, list, { x = 0, y = 0, z = 0, a = 0, glow = false } = {}) {
  const pos = [], nor = [], col = [], c = new T.Color();
  for (const [X, Y, Z, w, h, d, k] of list) {
    const g = new T.BoxGeometry(w, h, d).translate(X, Y, Z).toNonIndexed(); c.set(k);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b)
  }
  const g = new T.BufferGeometry();
  for (const [n, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
  const m = new T.Mesh(g, glow ? new T.MeshBasicMaterial({ vertexColors: true }) : new T.MeshLambertMaterial({ vertexColors: true }));
  m.position.set(x, y, z); m.rotation.y = a; m.frustumCulled = false; scene.add(m);
  return m
}
// One of the things of the scenes, left somewhere in a set.
export const thing = (scene, kind, at) => boxes(scene, parts[kind](), at);
// A name already taken keeps its first thing.
// Things for the scenes of one act: addThings({guante: () => [[0, .01, 0, .1, .02, .16, 0x222222]]})
export const addThings = list => { for (const k in list) { if (parts[k]) console.info('thing already there: ' + k); else parts[k] = list[k] } };
