import { hub, register } from '../core/hub.js';
import { PI, atan2, cos, floor, hypot, sin } from '../core/network.js';
import { solidCircle } from '../core/roam.js';
import { add } from '../scene/world.js';
import { palm } from '../scene/vegetation.js';
import { parked, parkedCars, parkingColors } from '../scene/streets.js';
import { bench, luck, open, paint, pathOf, roadGap } from './campo.js';
import { elevation } from '../core/terrain.js';
import { parapet, streetLamp } from './sanroque.js';
register({ get campamento() { return campamento } });

// Open ground of Campamento and Puente Mayorga that the map leaves blank or
// as a lawn: the esplanades of the shipyard, the fairground, the sandy park of
// Las Palmeras with its avenue of palms, and the white skating track of Villa
// Victoria. Outlines traced on the PNOA orthophoto (IGN, CC BY 4.0); setts,
// railing and lamps of the avenue from Google Street View, by eye.
const boxOf = p => { const x = p.filter((_, i) => i % 2 < 1), z = p.filter((_, i) => i % 2); return [Math.min(...x) - 1, Math.min(...z) - 1, Math.max(...x) + 1, Math.max(...z) + 1] };
// Bare ground with the stains of use, so that it does not read as one flat tone.
function bare(ring, tone, stains, n, order = 3) {
  const b = boxOf(ring), path = pathOf(ring);
  paint(b, order, c => {
    c.save(); c.fillStyle = tone; c.fill(path); c.clip(path);
    for (let i = 0; i < n; i++) { c.fillStyle = stains[i % stains.length]; c.beginPath(); c.ellipse(b[0] + (b[2] - b[0]) * luck(i, b[0]), b[1] + (b[3] - b[1]) * luck(b[1], i), 2 + 11 * luck(i, 7), 1 + 5 * luck(i, 11), 3 * luck(i, 13), 0, 7); c.fill() }
    c.restore()
  })
}
const EARTH = ['#c9b99555', '#a8977855', '#b8a88466', '#9b8b6e44'], CONCRETE = ['#b5ac9c66', '#9a917f55', '#c4bba966', '#8a817144'];
bare([5722, -4906, 5736, -4914, 5800, -4919, 5826, -4906, 5842, -4884, 5868, -4838, 5876, -4812, 5872, -4803, 5804, -4797, 5802, -4640, 5790, -4596, 5742, -4596, 5728, -4640, 5722, -4752, 5733, -4760, 5733, -4776, 5722, -4796], '#b3a893', EARTH, 130);
bare([5616, -4906, 5613, -4946, 5650, -4972, 5667, -4990, 5700, -5010, 5738, -5012, 5772, -4998, 5826, -4950, 5846, -4926, 5834, -4916, 5802, -4925, 5736, -4920, 5714, -4908, 5712, -4902], '#aea591', CONCRETE, 90);
bare([5664, -4852, 5712, -4854, 5720, -4840, 5722, -4766, 5668, -4762], '#a59c8a', CONCRETE, 24);
bare([5720, -4748, 5712, -4700, 5716, -4600, 5690, -4600, 5684, -4700, 5676, -4750], '#aea591', CONCRETE, 30);
// The fairground, empty eleven months of the year.
bare([5330, -5640, 5352, -5664, 5366, -5662, 5398, -5600, 5426, -5552, 5422, -5542, 5388, -5528, 5376, -5504, 5358, -5496, 5338, -5500, 5334, -5560], '#b1a58e', EARTH, 80);
bare([5352, -5432, 5376, -5444, 5398, -5436, 5444, -5398, 5492, -5392, 5486, -5376, 5450, -5334, 5452, -5312, 5470, -5290, 5444, -5262, 5410, -5284, 5388, -5300, 5376, -5340, 5366, -5380], '#b5a37e', [...EARTH, '#8f8a5c55'], 130, 3.4);
bare([5413, -5172, 5427, -5175.5, 5443, -5183.5, 5500, -5223, 5480, -5237.6, 5448, -5259.5, 5424, -5243, 5388, -5221, 5397, -5202], '#b5a37e', [...EARTH, '#8f8a5c66'], 50, 3.4);

// Cars of the shipyard's workers, in the rows seen from the air.
let cars = 0;
for (const [x, z, X, Z, share] of [[5667, -4846, 5672, -4768, .55], [5679, -4836, 5683, -4768, .5], [5688, -4836, 5692, -4768, .35], [5714, -4800, 5717, -4772, .7]]) {
  const d = hypot(X - x, Z - z), n = floor(d / 2.75), a = atan2(Z - z, X - x);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, px = x + (X - x) * t, pz = z + (Z - z) * t; if (luck(px, pz) > share || !open(px, pz, 1.3, 1)) continue; const had = parkedCars.length; parked(px, pz, a + (luck(pz, px) < .5 ? PI : 0), parkingColors[floor(luck(pz, 21) * parkingColors.length)]); if (parkedCars.length > had) { hub.standCar?.(parkedCars.at(-1)); cars++ } }
}

// Paseo de las Palmeras: setts between kerbs, a tall palm every nine metres on
// both sides, and a black railing over a low wall along the clinic.
const WALK = [[5504, -5224], [5480, -5241], [5447, -5263], [5424, -5279]];
{
  const line = WALK.flat(), b = boxOf(line);
  paint([b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6], 6.4, c => {
    const path = pathOf(line, false); c.lineCap = 'butt'; c.lineJoin = 'round';
    c.strokeStyle = '#b9ae99'; c.lineWidth = 9.4; c.stroke(path); c.strokeStyle = '#8b8070'; c.lineWidth = 4.8; c.stroke(path);
    c.strokeStyle = '#a89c88'; c.lineWidth = 4.5; c.setLineDash([.14, .3]); c.stroke(path); c.strokeStyle = '#776c5e66'; c.lineWidth = 1.6; c.setLineDash([.5, .9]); c.stroke(path); c.setLineDash([])
  });
  for (let i = 1; i < WALK.length; i++) {
    const [x, z] = WALK[i - 1], [X, Z] = WALK[i], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    for (let t = 4; t < d - 1; t += 8.6) for (const s of [-1, 1]) {
      let o = 3.4, px, pz;
      do { o += .3; px = x + u * t - v * s * o; pz = z + v * t + u * s * o } while (o < 7.5 && !open(px, pz, .4, .5));
      if (o < 7.5) { solidCircle(px, pz, .32); add(px, pz, () => palm(px, pz, 11 + 3.5 * luck(px, pz))) }
      const lx = px + u * 4.3 - v * s * 1.6, lz = pz + v * 4.3 + u * s * 1.6;
      if (s > 0 && open(lx, lz, .3, .5)) streetLamp(lx, lz); else if (s < 0 && open(lx, lz, 1, .6)) bench(lx, lz, atan2(v, u))
    }
  }
  const rail = WALK.slice(0, 3).map(([x, z], i) => { const a = atan2(WALK[2][1] - WALK[0][1], WALK[2][0] - WALK[0][0]); return [x - sin(a) * -4.6, z + cos(a) * -4.6] });
  if (rail.every(([x, z]) => roadGap(x, z) > .5)) { const fine = []; for (let i = 1; i < rail.length; i++) for (let k = i > 1 ? 1 : 0; k <= 5; k++) fine.push([rail[i - 1][0] + (rail[i][0] - rail[i - 1][0]) * k / 5, rail[i - 1][1] + (rail[i][1] - rail[i - 1][1]) * k / 5]); parapet(fine, (x, z) => elevation(x, z) + .35, { thick: .3, color: 0xe9e2d2, cap: 0xd5cbb6, rail: .95 }) }
}

// The skating track: two pans of white concrete joined by a winding lane.
paint([5140, -5645, 5225, -5535], 6.5, c => {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#c9b588'; c.lineWidth = 5; c.stroke(pathOf([5150, -5612, 5166, -5630, 5182, -5630, 5197, -5618, 5203, -5600, 5214, -5580, 5217, -5564, 5206, -5546], false));
  c.fillStyle = '#ded7c8'; c.beginPath(); c.ellipse(5173, -5614, 14, 11, .3, 0, 7); c.fill(); c.beginPath(); c.ellipse(5198, -5564, 12, 9, .5, 0, 7); c.fill();
  c.strokeStyle = '#ded7c8'; c.lineWidth = 9; c.beginPath(); c.moveTo(5180, -5610); c.bezierCurveTo(5196, -5608, 5186, -5596, 5193, -5589); c.bezierCurveTo(5199, -5582, 5190, -5576, 5197, -5566); c.stroke();
  c.strokeStyle = '#b5ad9c'; c.lineWidth = .3; for (const [x, z, r] of [[5173, -5614, 8], [5198, -5564, 6]]) { c.beginPath(); c.ellipse(x, z, r, r * .75, .3, 0, 7); c.stroke() }
});

const kept = hub.keepClear;
hub.keepClear = (x, z) => x > 5420 && x < 5508 && z > -5284 && z < -5220 && WALK.some(([X, Z], i) => { if (!i) return false; const [a, b] = WALK[i - 1], u = X - a, v = Z - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return hypot(x - a - u * t, z - b - v * t) < 5.4 }) || !!kept?.(x, z);
const campamento = { cars };
export { campamento };
