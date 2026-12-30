import { hub, register } from '../core/hub.js';
import { PI, atan2, max, min, routes } from '../core/network.js';
import { roadWidth } from '../scene/markings.js';
register({ get aceraspalmones() { return aceraspalmones } });

// Pavements of Palmones, Los Cortijillos and the housing estates of Guadacorte:
// pink and white chequered tile in the old streets, red slabs in the newer
// ones and red brick along avenida de Andalucía. Kind and colour street by
// street, by eye, from Google Street View (images of 2014 to 2025); the tiles
// are drawn here from scratch. Street names: OpenStreetMap (ODbL).
const CHECK = 'check', RED = 'red', BRICK = 'brick';
const KINDS = {
  [CHECK]: ['Calle Algeciras', 'Calle Almoraima', 'Calle La Línea', 'Calle Jimena', 'Calle Castellar', 'Calle San Roque', 'Calle Tarifa', 'Calle Velázquez', 'Calle Manuel Machado', 'Calle Armando Palacio Valdés', 'Calle Gonzalo de Berceo',
    'Calle José de Espronceda', 'Calle Julio Romero de Torres', 'Calle Ortega y Gasset', 'Calle María Zambrano', 'Calle Francisco de Goya y Lucientes', 'Calle Jurelito', 'Calle Boquerón', 'Calle Lenguado', 'Calle Róbalo', 'Calle Camarón', 'Calle Dorada',
    'Calle Salinas', 'Calle Madrid', 'Calle Córdoba', 'Calle Sevilla', 'Calle Tajo', 'Calle Segura', 'Calle Guadiana', 'Calle Ebro', 'Calle Duero', 'Calle Miño', 'Calle Júcar', 'Calle Giralda', 'Calle Mezquita', 'Calle Puerta Tierra', 'Calle Cartagena', 'Calle Anguila'],
  [RED]: ['Calle Claudio Coello', 'Calle Federico Chueca', 'Calle El Greco', 'Calle Turina', 'Calle Juan Gris', 'Calle Eduardo Rosales', 'Calle Amadeo Vives', 'Calle Ruperto Chapí', 'Calle Moreno Torroba', 'Calle Joaquín Rodrigo', 'Calle Andrés Segovia', 'Calle Verdi', 'Calle Mozart', 'Calle Beethoven',
    'Avenida del Conde de Revertera (8 de Marzo)', 'Calle Málaga', 'Calle Salabar'],
  [BRICK]: ['Avenida Andalucia', 'Avenida de Andalucía', 'Paseo Marítimo']
};
const kindOf = new Map(Object.entries(KINDS).flatMap(([kind, names]) => names.map(n => [n, kind])));
const mine = routes.filter(r => kindOf.has(r.name) && !r.structure && !r.lane && r.parts.length && r.parts.every(s => s.x > -1000 && s.x < 1500 && s.z > -7900 && s.z < -4750));

// Colours stay warm: the ground shader takes neutral greys for asphalt.
const DRAW = {
  [CHECK]: [1.6, 4, (i, j) => (i + j) % 2 ? '#d9cbb8' : '#a87468'],
  [RED]: [1.6, 4, (i, j) => (i * 3 + j) % 4 ? '#a8604f' : '#b36d5a'],
  [BRICK]: [1.6, 8, (i, j) => j % 8 === 0 ? '#9a8a76' : (i * 5 + j * 3) % 7 < 2 ? '#9c5f50' : '#ab6c5a']
}, tiles = {};
function pattern(c, route) {
  const kind = kindOf.get(route.name), [size, n, ink] = DRAW[kind], px = 128, a = route.parts[0], b = route.parts.at(-1);
  let t = tiles[kind];
  if (!t) {
    t = tiles[kind] = document.createElement('canvas'); t.width = t.height = px;
    const g = t.getContext('2d'); g.scale(px / n, px / n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = ink(i, j); g.fillRect(i, j, 1, 1) }
    g.strokeStyle = '#6f64553a'; g.lineWidth = .05;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke() }
  }
  const p = c.createPattern(t, 'repeat');
  p.setTransform(new DOMMatrix().translate(a.x, a.z).rotate(atan2(b.Z - a.z, b.X - a.x) * 180 / PI).scale(size / px));
  return p
}
const near = (route, x, z) => route.parts.some(s => max(s.x, s.X) > x - 12 && min(s.x, s.X) < x + 132 && max(s.z, s.Z) > z - 12 && min(s.z, s.Z) < z + 132);
function pave(c, x, z, extra) {
  if (x > 1520 || x < -1140 || z > -4740 || z < -8040) return;
  c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
  for (const route of mine) if (near(route, x, z)) { c.strokeStyle = pattern(c, route); c.lineWidth = roadWidth(route) + extra; c.stroke(route.path) }
  c.restore()
}
const before = hub.paintPavements;
hub.paintPavements = (c, x, z) => { before?.(c, x, z); pave(c, x, z, 3.8) };
const aceraspalmones = { streets: mine.length };
export { aceraspalmones };
