import * as T from 'three';

// ---- fixtures that vanish in the distance ----
// Four hundred walls, quays and buildings that never move, each a T.LOD with
// nothing as its second level. Left to three.js every one of them is placed
// and measured anew in each of the passes of a frame; here once, in a list.
const fixed = [];
function fix(lod) {
  lod.remove(lod.levels[1].object);
  lod.updateMatrixWorld(true);
  lod.matrixAutoUpdate = lod.matrixWorldAutoUpdate = lod.autoUpdate = false;
  const { x, y, z } = lod.position;
  fixed.push({ lod, x, y, z, reach: lod.levels[1].distance })
}

// ---- specks ----
// What would cover less than a pixel is not drawn: the furniture of a house
// from the other side of the town, for instance.
const eye = new T.Vector3(), ball = new T.Sphere(), inside = T.Frustum.prototype.intersectsSphere;
let least = 0, open = false;
T.Frustum.prototype.intersectsObject = function (o) {
  let s;
  if (o.boundingSphere !== undefined) {
    if (o.boundingSphere === null) o.computeBoundingSphere();
    s = o.boundingSphere
  } else {
    const g = o.geometry;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    s = g.boundingSphere
  }
  ball.copy(s).applyMatrix4(o.matrixWorld);
  return inside.call(this, ball) && !(open && o.isMesh && ball.radius < eye.distanceTo(ball.center) * least)
};

// Before every pass (parking.js), always from where the player looks; the first
// one of a frame does the work for the rest.
let seen = 0;
function lookFar(camera, height) {
  open = true;
  // Radius of half a pixel at one metre.
  const speck = 1 / (height * camera.projectionMatrix.elements[5]);
  if (seen === fixed.length && speck === least && eye.equals(camera.position)) return;
  eye.copy(camera.position);
  least = speck;
  seen = fixed.length;
  const { x, y, z } = eye, zoom = camera.zoom;
  for (let i = 0; i < fixed.length; i++) {
    const f = fixed[i], d = f.reach * zoom;
    f.lod.visible = (f.x - x) ** 2 + (f.y - y) ** 2 + (f.z - z) ** 2 < d * d
  }
}
// Rooms and film sets are other scenes, with an eye of their own.
function lookAway() { open = false }
export { fix, lookAway, lookFar };
