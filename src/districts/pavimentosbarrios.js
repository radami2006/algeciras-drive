import { hub, register } from '../core/hub.js';
import { PI, atan2, hypot, max, min, routes } from '../core/network.js';
import { roadWidth } from '../scene/markings.js';
import { SLIM } from '../roads/profile.js';
import { townOfBarrios } from './campo.js';
register({ get pavimentosbarrios() { return pavimentosbarrios } });

// Pavements of Los Barrios: nearly every street of the town has the same
// chequer of red and cream tiles, four small ones to a square; the old streets
// round the church are of stone, with setts in the carriageway. Seen in Google
// Street View (images of 2014 to 2025), for reference only; which side streets
// have been relaid since then is not known.
const SETTS = [5080, 5083, 5084, 5690, 5694, 5695];
// The plots by the Guadarranque, in Huerta Benaraz and along the drove roads:
// lanes with a dirt verge instead of a pavement.
const farmland = (x, z) => x < -3640 && x > -6400 && (x < -4880 && z > -5650 && z < -4600 || z < -6735 && z > -7600 || x < -5560 && z < -4600 && z > -7600);
const lanes = routes.filter(r => { const s = r.parts[r.parts.length >> 1]; return s && !r.structure && s.w < 8 && farmland((s.x + s.X) / 2, (s.z + s.Z) / 2) });
for (const r of lanes) r.country = true;
const pavimentosbarrios = (() => {
  const LOOK = {
    red: [1.76, 4, (i, j) => (i + j) % 2 ? '#d0c3b2' : '#a87a6e'],
    stone: [2.4, 4, (i, j) => (i * 3 + j) % 4 ? '#b9b0a0' : '#aca292']
  };
  // Islands and medians have their own ground.
  const loop = r => { const a = r.parts[0], b = r.parts.at(-1); return hypot(b.X - a.x, b.Z - a.z) < 14 };
  const mine = routes.filter(r => !r.structure && !r.lane && !r.country && !SLIM[r.from ?? r.id] && r.parts.length && !loop(r) && (() => { const s = r.parts[r.parts.length >> 1]; return townOfBarrios(s.x, s.z) })() && !'mt'.includes(r.kind || '-'))
    .map(r => {
      const xs = r.parts.flatMap(s => [s.x, s.X]), zs = r.parts.flatMap(s => [s.z, s.Z]);
      return { r, look: SETTS.includes(r.from ?? r.id) ? 'stone' : 'red', box: [min(...xs) - 9, min(...zs) - 9, max(...xs) + 9, max(...zs) + 9] }
    });
  const tiles = {};
  function pattern(c, look, r) {
    const [size, n, tone] = LOOK[look], px = 128;
    let t = tiles[look];
    if (!t) {
      t = tiles[look] = document.createElement('canvas'); t.width = t.height = px;
      const g = t.getContext('2d'); g.scale(px / n, px / n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = tone(i, j); g.fillRect(i, j, 1, 1) }
      g.strokeStyle = '#6a5a4c40'; g.lineWidth = .05;
      for (let i = 0; i <= n; i += look === 'red' ? .5 : 1) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke() }
    }
    const a = r.parts[0], b = r.parts.at(-1), p = c.createPattern(t, 'repeat');
    p.setTransform(new DOMMatrix().translate(a.x, a.z).rotate(atan2(b.Z - a.z, b.X - a.x) * 180 / PI).scale(size / px));
    return p
  }
  const others = hub.paintPavements;
  hub.paintPavements = (c, x, z) => {
    others?.(c, x, z);
    if (x > -3500 || x + 120 < -5600 || z > -4750 || z + 120 < -6850) return;
    c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
    for (const { r, look, box } of mine) {
      if (box[0] > x + 120 || box[2] < x || box[1] > z + 120 || box[3] < z) continue;
      c.strokeStyle = pattern(c, look, r); c.lineWidth = roadWidth(r) + 3.8; c.stroke(r.path)
    }
    c.restore()
  };
  return { count: mine.length, lanes: lanes.length }
})();
export { pavimentosbarrios, farmland, lanes };
