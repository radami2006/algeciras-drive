import * as T from 'three';

// Two thousand objects of the scene hang from it with a position of their own
// and hardly thirty move. three.js composes the matrix of every one of them and
// multiplies it by that of its parent each frame; here whoever is where it was
// is left alone. An object under a matrix written by hand is always worked out
// again: nobody says when that one changes.
const compose = T.Object3D.prototype.updateMatrix;
T.Object3D.prototype.updateMatrix = function () {
  const p = this.position, q = this.quaternion, s = this.scale, up = this.parent;
  let was = this.lastPlace;
  if (was && this.matrixAutoUpdate && this.lastParent === up && (!up || up.isScene || up.matrixAutoUpdate && up.matrixWorldAutoUpdate) &&
    was[0] === p.x && was[1] === p.y && was[2] === p.z && was[3] === q._x && was[4] === q._y && was[5] === q._z && was[6] === q._w &&
    was[7] === s.x && was[8] === s.y && was[9] === s.z) return;
  compose.call(this);
  was ||= this.lastPlace = new Float64Array(10);
  this.lastParent = up;
  was[0] = p.x; was[1] = p.y; was[2] = p.z; was[3] = q._x; was[4] = q._y; was[5] = q._z; was[6] = q._w;
  was[7] = s.x; was[8] = s.y; was[9] = s.z
};
