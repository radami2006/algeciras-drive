import * as THREE from 'three';
import { BUILD } from './aircraft.js';
import './warcraft.js';
import { markMaterial, SHEETS } from './craftbodies.js';
import { crewMesh, seatCrew, randomCrew } from './crew.js';
import { skinMaterials } from './streetcars.js';

// Ready models of craftbodies.js and aircraft.js. Geometry is built once per
// kind; each copy has its own materials, so it can take its own colour.
// userData: paint (colour), drive (shared lights and wheels of the shader),
// parts (moving pieces by name) and lamps (where the beacons go).
const built = {}, signs = {};
const glow = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
// Lofting a hull takes tens of milliseconds: done while the game loads, so that
// nothing stalls when the first one comes into view.
const prepare = types => { for (const t of types) built[t] ??= BUILD[t]() };
function craftModel(type, { paint, crew } = {}) {
  const made = built[type] ??= BUILD[type](), group = new THREE.Group(), drive = new THREE.Vector4(), parts = {};
  const skin = (geometry, colour) => {
    const mats = skinMaterials({ body: { wheels: [[made.track || 1]] } }, false);
    for (const m of mats) { m.uniforms.drive.value = drive; m.uniforms.paintColour.value.set(colour) }
    const mesh = new THREE.Mesh(geometry, mats);
    mesh.frustumCulled = false;
    return mesh
  };
  const body = skin(made.body, paint ?? made.paint);
  group.add(body);
  const marks = made.body.userData.marks;
  if (marks) group.add(new THREE.Mesh(marks, signs[made.marks] ??= markMaterial(made.marks)));
  for (const [name, p] of Object.entries(made.parts || {})) { const m = parts[name] = p.glow ? new THREE.Mesh(p.geometry, glow) : skin(p.geometry, p.paint ?? paint ?? made.paint); m.position.set(...p.at); group.add(m); if (p.geometry.userData.marks) m.add(new THREE.Mesh(p.geometry.userData.marks, signs[made.marks] ??= markMaterial(made.marks))) }
  const engines = (made.engines || []).map(e => { const m = skin(e.geometry, made.cowl); m.position.set(...e.at); group.add(m); return m });
  if (crew && made.seats) {
    const people = crewMesh(made.seats.length), list = randomCrew({ uniform: crew, body: { seats: made.seats } });
    made.seats.forEach((seat, i) => seatCrew(people, i, null, seat, list[i]));
    people.count = made.seats.length;
    group.add(people)
  }
  group.traverse(o => { o.frustumCulled = false });
  Object.assign(group.userData, { wheels: [], paint: body.material[0].uniforms.paintColour.value, parts, engines, lamps: made.lamps || [], lights: drive, wheelR: made.wheel || 1 });
  return group
}
export { craftModel, prepare, SHEETS };
