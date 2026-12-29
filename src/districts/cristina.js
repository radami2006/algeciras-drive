import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, cylinder, polygon, pos, quad, tri } from '../scene/world.js';
import { fanPalm, leafQuad, palm, shrub, spray, tuft } from '../scene/vegetation.js';
import { terrace } from '../scene/barrios.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame, tilePanel } from '../scene/landmarks.js';
import { seat, tube, waterfrontLabel } from '../scene/waterfront.js';
import { urbanData } from '../data/urban.js';
import { roadWidth } from '../scene/markings.js';
import { cypress, foliageTint } from './paseo.js';
register({ get cristina() { return cristina } });

// Parque María Cristina and the blocks around it: the Edificio Plaza Mayor
// (closed eight-storey block on Capitán Ontañón), the Escuela de Arte (1971
// spiral "caracola" by Fernando Garrido Rodríguez) and the provincial court
// building on Avenida Virgen del Carmen 55. Plaza Marqués de Verboom is in verboom.js.
// Footprints come from the cadastre and OpenStreetMap (park way 22740561,
// Plaza Mayor relation 17989224, school way 51341341, court ways 1211368173
// and 1312223045, trees, monuments and flagpoles as nodes). Heights follow
// the cadastral storeys and the IGN surface. The park layout (central
// glorieta with tiled benches, two round plazas, the fountain east of the
// glorieta, albero walks, Corten-edged parterres, Fernandino lanterns) follows
// the Ayuntamiento reform project and Wikimedia Commons photographs of the
// park, used only as references. No photograph or texture is included.
const cristina = (() => {
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }

  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const G = (x, z) => elevation(x, z);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  function area(r) {
    let s = 0;
    for (let i = 0; i < r.length; i++) {
      const [a, b] = r[i], [c, d] = r[(i + 1) % r.length];
      s += a * d - c * b
    }
    return s / 2
  }

  // Each edge of a ring with its outward normal, in the convention of building().
  function edges(r, flip = false) {
    const n = Math.sign(area(r)) * (flip ? -1 : 1), out = [];
    for (let i = 0; i < r.length; i++) {
      const [x, z] = r[i], [X, Z] = r[(i + 1) % r.length], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d;
      out.push({
        i, x, z, X, Z, d, u, v, nx: v * n, nz: -u * n,
        light: .8 + .24 * (v - u * .65) * n,
        pt: (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r]
      })
    }
    return out
  }

  function segDist(px, pz, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1;
    const t = max(0, min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
    return hypot(px - a[0] - dx * t, pz - a[1] - dz * t)
  }

  function inset(r, d) {
    const s = Math.sign(area(r)), out = [];
    for (let i = 0; i < r.length; i++) {
      const p = r[(i + r.length - 1) % r.length], c = r[i], q = r[(i + 1) % r.length];
      const n = (a, b) => {
        const l = hypot(b[0] - a[0], b[1] - a[1]);
        return [-(b[1] - a[1]) / l * s, (b[0] - a[0]) / l * s]
      };
      const a = n(p, c), b = n(c, q), m = [a[0] + b[0], a[1] + b[1]];
      const k = d / max(.35, (m[0] * a[0] + m[1] * a[1]));
      out.push([c[0] + m[0] * k, c[1] + m[1] * k])
    }
    return out
  }

  // Keep scenery off the carriageways and their kerbs.
  function clear(p, margin) {
    let [x, z] = p;
    for (let k = 0; k < 3; k++) {
      const n = nearest(x, z);
      if (!n) break;
      const need = roadWidth(n.s) / 2 + margin;
      if (n.dist >= need) break;
      const ux = (x - n.x) / (n.dist || 1), uz = (z - n.z) / (n.dist || 1);
      x = n.x + ux * need;
      z = n.z + uz * need
    }
    return [x, z]
  }

  // ---------------------------------------------------------------- park --
  const PARK = [[-878.7, -595.2], [-762.9, -608.2], [-759.1, -580.2], [-748.3, -508.0], [-743.4, -473.9],
    [-742.4, -434.2], [-747.1, -408.6], [-750.9, -400.5], [-755.7, -396.7], [-803.0, -375.1], [-821.9, -450.1],
    [-827.7, -479.7], [-860.2, -571.3], [-876.4, -566.7]];
  // The enclosure stands back from the kerbs of Ramón y Cajal and Capitán Ontañón.
  const FENCE = PARK.map(p => clear(p, 2.6));
  const FENCE_FLAT = FENCE.flat();
  const inPark = (x, z) => insideRing(x, z, FENCE_FLAT);
  const WALK = inset(FENCE, 2.7);

  const C0 = [-799.7, -492.3], RG = 17.2; // glorieta central (1929)
  const PA = [-834.7, -543.1], PB = [-797.4, -551.2]; // round plazas to the north
  const FOUNT = [-766.7, -493.2], SE_PLAZA = [-755.8, -451.8];
  const SOUTH_GATE = [-777.6, -388.2], EAST_GATE = [-744.6, -477];
  // Walks: [points, width]. Main paseo "Voluntarios de Algeciras en Bailén".
  const paseo = [[-777.8, -389.5], [-794.5, -451.7], C0];
  const pd = [paseo[1][0] - paseo[0][0], paseo[1][1] - paseo[0][1]], pl = hypot(...pd);
  const pn = [-pd[1] / pl, pd[0] / pl];
  const side = s => [[paseo[0][0] + pn[0] * s, paseo[0][1] + pn[1] * s - 2],
    [paseo[1][0] + pn[0] * s, paseo[1][1] + pn[1] * s]];
  const WALKS = [
    [paseo, 9.4],
    [[C0, PB, [-796.4, -573]], 5.2],
    [[C0, PA, [-846.5, -559]], 4],
    [[C0, [-760.5, -566]], 3.4],
    [[C0, FOUNT, [-752, -486], EAST_GATE], 5],
    [[C0, SE_PLAZA, [-749.5, -404]], 3.4],
    [[C0, [-819.3, -446]], 3.4],
    [[C0, [-830.5, -486]], 3.4],
    [side(17.5), 3],
    [side(-15.5), 3],
    [[[-817.2, -428.3], [-745.6, -425.6]], 3],
    [[[-812.2, -408.6], [-748.2, -410.4]], 2.6],
    [[PA, [-850.5, -528]], 2.4], [[PA, [-819.5, -532]], 2.4], [[PA, [-829, -556]], 2.4],
    [[PB, [-781.5, -541.5]], 2.4], [[PB, [-813, -540]], 2.4], [[PB, [-780, -563]], 2.4],
    [[[-797.5, -377.4], [-806.5, -420]], 3.2]
  ];
  const PLAZAS = [[C0, RG], [PA, 6.2], [PB, 6.2], [FOUNT, 7.6], [SE_PLAZA, 5]];
  const PLAY = [[-863.6, -595.9], [-776, -604.1], [-774.7, -588.8], [-859.3, -572.5]];
  const PITCH = [[-773.5, -604.8], [-765.1, -605.8], [-763.6, -593.3], [-772.3, -591.9]];
  const GATES = [[SOUTH_GATE, 7.5], [[-799.8, -377.6], 3.6], [EAST_GATE, 4.6], [[-791, -603.6], 3.6],
    [[-768.4, -606.5], 3.6]];

  function onWalk(x, z, pad = 0) {
    for (const [p, w] of WALKS)
      for (let i = 1; i < p.length; i++)
        if (segDist(x, z, p[i - 1], p[i]) < w / 2 + pad) return true;
    for (const [c, r] of PLAZAS)
      if (hypot(x - c[0], z - c[1]) < r + pad) return true;
    for (let i = 0; i < WALK.length; i++)
      if (segDist(x, z, WALK[i], WALK[(i + 1) % WALK.length]) < 1.6 + pad) return true;
    return insideRing(x, z, PLAY.flat()) && pad >= 0
  }

  // --------------------------------------------------- Plaza Mayor block --
  // Cadastre: an unbroken ring of 25 m (eight storeys) around a garden court.
  const PM_OUT = [[-725.9, -526.1], [-633.5, -573.8], [-647.6, -665.3], [-741.9, -615.1]];
  const PM_IN = [[-704, -553], [-661.8, -586], [-673.6, -634.7], [-715.5, -613.4]];
  const PM_GARDEN = [[-703.9, -609.3], [-687.6, -618.8], [-675.5, -613.2], [-670.0, -582.6], [-673.9, -574.6],
    [-689.4, -566.2], [-697.7, -570.1], [-706.6, -600.6]];
  // Centro Documental José Luis Cano (2010-2015, municipal architect Pedro
  // Pérez-Blanco): OSM way 659744785, missing from the cadastre extract.
  const DOC = [[-714.6, -642.3], [-682.8, -660.3], [-688.1, -690.4], [-720.6, -684.5]];
  const DOC_FRAME = [-698.7, -651.3, -.5155];
  // Facultad de Ciencias del Trabajo (UCA), OSM way 659744469.
  const FACULTY = [[-680.7, -699.4], [-704.5, -700.9]];

  // ---------------------------------------------------- Escuela de Arte --
  const SCHOOL = buildings.find(([h, p]) => abs(p[0] + 702) < .05 && abs(p[1] + 813.4) < .05)?.[1];
  const SC = [-701.5, -769.5]; // centre of the arcaded patio

  // ---------------------------------------------------------- the court --
  // Main door on the Avenida Virgen del Carmen front (address no. 55).
  const DOOR = [-542.35, -575.25, -1.677];
  const COURT_KEYS = [[-543.4, -585.1], [-575.1, -566.0], [-599.8, -553.0]];

  // ---------------------------------------------- generic volumes off --
  const pmOut = PM_OUT.flat();
  function replaced(p) {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) {
      x += p[i] * 2 / p.length;
      z += p[i + 1] * 2 / p.length
    }
    if (insideRing(x, z, pmOut)) return true;
    if (SCHOOL && p === SCHOOL) return true;
    return [...COURT_KEYS, ...FACULTY].some(([a, b]) => abs(p[0] - a) < .05 && abs(p[1] - b) < .05)
  }
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (replaced(p)) return;
    return cadastral(h, p, detail, style)
  };

  // =========================================================== drawing ==
  // ---------------------------------------------------------- ground --
  function strokeLine(c, p, w, color) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.beginPath();
    for (const [x, z] of p) c.lineTo(x, z);
    c.stroke()
  }

  function fillRing(c, r, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, z] of r) c.lineTo(x, z);
    c.closePath();
    c.fill()
  }

  function disc2(c, [x, z], r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, z, r, 0, PI * 2);
    c.fill()
  }
  const ALBERO = '#d3bd90', CORTEN = '#6e3f27', BED = '#5d7a3a';

  function paintZone(c, detail) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    // Raised beds read as planted ground between albero walks.
    fillRing(c, FENCE, BED);
    for (const [p, w] of WALKS) strokeLine(c, p, w + .36, CORTEN);
    strokeLine(c, [...WALK, WALK[0]], 3.56, CORTEN);
    for (const [p, r] of PLAZAS) disc2(c, p, r + .18, CORTEN);
    strokeLine(c, [...WALK, WALK[0]], 3.2, ALBERO);
    for (const [p, w] of WALKS) strokeLine(c, p, w, ALBERO);
    for (const [p, r] of PLAZAS) disc2(c, p, r, ALBERO);
    // A band of albero inside the railings, wider by the gates.
    strokeLine(c, [...FENCE, FENCE[0]], 2.2, ALBERO);
    for (const [p, w] of GATES) disc2(c, p, w * .62, ALBERO);
    // Paved ring around the fountain and tiled threshold of the glorieta.
    disc2(c, FOUNT, 5.1, '#b39b7d');
    disc2(c, FOUNT, 4.05, '#8f8273');
    c.strokeStyle = '#c4ae86';
    c.lineWidth = .5;
    c.beginPath();
    c.arc(...C0, RG - 1.1, 0, PI * 2);
    c.stroke();
    if (detail) {
      c.strokeStyle = '#c7b08a';
      c.lineWidth = .12;
      for (let r = 3; r < RG - 2; r += 3.4) {
        c.beginPath();
        c.arc(...C0, r, 0, PI * 2);
        c.stroke()
      }
    }
    // Children's area with soft surfacing and the multi-sport court.
    fillRing(c, PLAY, '#c6ae86');
    for (const [a, b, w, h, color] of [[-848, -588.6, 26, 11, '#ad5d44'], [-815, -593, 22, 9.5, '#4e7c9c'],
        [-792, -596.5, 13, 7, '#b6674a']]) {
      c.save();
      c.translate(a, b);
      c.rotate(-.112);
      c.fillStyle = color;
      c.fillRect(-w / 2, -h / 2, w, h);
      c.restore()
    }
    fillRing(c, PITCH, '#3f6582');
    c.strokeStyle = '#e8ece7';
    c.lineWidth = .08;
    c.beginPath();
    for (const [x, z] of PITCH) c.lineTo(x, z);
    c.closePath();
    c.stroke();
    // Paving around the Centro Documental and court of the Plaza Mayor.
    fillRing(c, DOC.map(([x, z], i) => [x + (x + 701.5) * .12, z + (z + 669.4) * .12]), '#bdb8ad');
    fillRing(c, PM_IN, '#a7654e');
    fillRing(c, PM_GARDEN, '#5d7a3a');
    strokeLine(c, [...PM_GARDEN, PM_GARDEN[0]], .5, '#8a4a36');
    // Escuela de Arte patio.
    disc2(c, SC, 10.5, '#bcb39e');
    c.restore()
  }
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > -500 || x + 120 < -900 || z > -350 || z + 120 < -840) return;
    paintZone(c, detail)
  };

  // ----------------------------------------------------------- trees --
  // Bark and limbs with their own tint; stem() keeps a fixed one.
  function limb(a, b, r, R, tint, n = 6) {
    const p = (i, t) => {
      const ang = 2 * PI * i / n, w = r + (R - r) * t;
      return [a[0] + (b[0] - a[0]) * t + w * cos(ang), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + w * sin(ang)]
    };
    for (let i = 0; i < n; i++) leafQuad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), 5, tint, 0, 1, i / n, (i + 1) / n)
  }

  function cluster(x, y, z, r, type, light, rnd, n) {
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = r * .38 * rnd();
      const w = r * (.8 + .35 * rnd()), h = r * (1.3 + .35 * rnd());
      spray(x + cos(a) * d, y - h * .52 + (rnd() - .5) * r * .4, z + sin(a) * d, w, h, a + PI / 2, type,
        light * (.82 + .3 * rnd()), (rnd() - .5) * r * .7)
    }
  }

  // Broad trees with a forked scaffold, in coordinates relative to the ground.
  function broadTree(x, z, o, rnd, detail) {
    const dense = detail && !low;
    const first = frontTint.length;
    const lean = rnd() * 6.28;
    const fork = [x + cos(lean) * o.lean, o.fork, z + sin(lean) * o.lean];
    limb([x, -.45, z], fork, o.r, o.r * .78, o.bark, dense ? 8 : 5);
    const limbs = dense ? o.limbs : max(3, o.limbs - 2);
    for (let i = 0; i < limbs; i++) {
      const a = lean + i * 2 * PI / limbs + (rnd() - .5) * .7;
      const reach = o.spread * (.5 + .45 * rnd());
      const top = o.fork + (o.h - o.fork) * (.5 + .38 * rnd());
      const end = [x + cos(a) * reach, top, z + sin(a) * reach];
      const mid = [x + cos(a) * reach * .45, o.fork + (top - o.fork) * .55, z + sin(a) * reach * .45];
      limb(fork, mid, o.r * .52, o.r * .38, o.bark, dense ? 6 : 4);
      limb(mid, end, o.r * .38, o.r * .14, o.bark, dense ? 5 : 3);
      cluster(...end, o.crown, o.type, o.tint, rnd, dense ? 4 : 2);
      if (dense) cluster(mid[0], mid[1] + o.crown * .55, mid[2], o.crown * .82, o.type, o.tint * .86, rnd, 2)
    }
    cluster(fork[0], o.h - o.crown * .35, fork[2], o.crown * 1.1, o.type, o.tint * 1.08, rnd, dense ? 4 : 2);
    if (o.color) foliageTint(first, ...o.color)
  }

  const SPECIES = {
    // London plane along the main walk: pale mottled limbs, light canopy.
    plane: rnd => ({ h: 17 + 6 * rnd(), fork: 5.5 + 2.5 * rnd(), r: .42, spread: 5.2 + 1.6 * rnd(), crown: 3.6,
      limbs: 5, bark: 1.72, type: 0, tint: 1.02, lean: .4, color: [1, 1.04, .92] }),
    // Large evergreens with dark, dense crowns (ficus, laurel, holm oak).
    evergreen: rnd => ({ h: 11 + 4 * rnd(), fork: 3 + rnd(), r: .55, spread: 5.6 + 2 * rnd(), crown: 3.9,
      limbs: 6, bark: 1.25, type: 0, tint: .74, lean: .3, color: [.86, .96, .9] }),
    shade: rnd => ({ h: 9 + 3 * rnd(), fork: 3.2, r: .3, spread: 3.6 + rnd(), crown: 3.1, limbs: 4, bark: 1.1,
      type: rnd() < .5 ? 1 : 0, tint: .95, lean: .5 }),
    flowering: rnd => ({ h: 7.5 + 2 * rnd(), fork: 2.6, r: .24, spread: 3.4, crown: 2.8, limbs: 4, bark: 1.05,
      type: 9, tint: 1.05, lean: .6, color: [1.08, .9, 1.06] })
  };

  function speciesAt(x, z) {
    const near = segDist(x, z, paseo[0], paseo[1]) < 9.5 || segDist(x, z, paseo[1], paseo[2]) < 8;
    const r = abs(sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    if (near) return r < .16 ? 'phoenix' : 'plane';
    if (hypot(x - C0[0], z - C0[1]) < RG + 3) return r < .5 ? 'phoenix' : 'evergreen';
    if (r < .17) return 'phoenix';
    if (r < .27) return 'washingtonia';
    if (r < .35) return 'cypress';
    if (r < .55) return 'evergreen';
    if (r < .64) return 'flowering';
    if (r < .82) return 'plane';
    return 'shade'
  }

  function parkTree(x, z, kind, seed) {
    add(x, z, detail => {
      const rnd = generator(seed);
      if (kind === 'phoenix') palm(x, z, 9 + 4 * rnd());
      else if (kind === 'washingtonia') fanPalm(x, z, 14 + 4 * rnd(), rnd() * 6.28, 1.05);
      else if (kind === 'cypress') cypress(x, z, 0, 11 + 4 * rnd(), detail);
      else broadTree(x, z, SPECIES[kind](rnd), rnd, detail)
    });
    const r = { plane: .55, evergreen: .7, phoenix: .5, shade: .32, flowering: .28 }[kind];
    if (r) solidCircle(x, z, r)
  }

  const parkTrees = [];
  {
    const t = urbanData.points.tree || [];
    for (let i = 0; i < t.length; i += 2)
      if (inPark(t[i], t[i + 1]) && !insideRing(t[i], t[i + 1], PLAY.flat()) && !onWalk(t[i], t[i + 1], .3))
        parkTrees.push([t[i], t[i + 1]])
  }
  // Fill the gaps of the mapped canopy along the main walk and the glorieta.
  {
    const rnd = generator(1834);
    for (let t = .06; t < 1; t += .085)
      for (const s of [-1, 1]) {
        const x = paseo[0][0] + pd[0] * t + pn[0] * s * 5.6, z = paseo[0][1] + pd[1] * t + pn[1] * s * 5.6;
        if (!parkTrees.some(([a, b]) => hypot(a - x, b - z) < 4.5)) parkTrees.push([x + rnd() - .5, z + rnd() - .5])
      }
    for (let i = 0; i < 70; i++) {
      const x = -870 + rnd() * 130, z = -600 + rnd() * 225;
      if (!inPark(x, z) || onWalk(x, z, 1.2) || insideRing(x, z, PLAY.flat())) continue;
      if (parkTrees.some(([a, b]) => hypot(a - x, b - z) < 6.5)) continue;
      parkTrees.push([x, z])
    }
  }
  for (const [x, z] of parkTrees)
    parkTree(x, z, speciesAt(x, z), floor(x * 131 + z * 17));

  // Understorey: cycads, ferns, agapanthus and seasonal flowers in the beds.
  for (let gx = -880; gx < -740; gx += 20)
    for (let gz = -610; gz < -370; gz += 20) {
      const rnd = generator(gx * 7 + gz * 13);
      const plants = [];
      for (let i = 0; i < 26; i++) {
        const x = gx + rnd() * 20, z = gz + rnd() * 20;
        if (!inPark(x, z) || onWalk(x, z, .7) || insideRing(x, z, PLAY.flat())) continue;
        plants.push([x, z, rnd(), rnd()])
      }
      if (!plants.length) continue;
      add(gx + 10, gz + 10, detail => {
        if (!detail) return;
        const base = G(gx + 10, gz + 10);
        for (const [x, z, r, s] of plants) {
          if (low && r > .55) continue;
          const y = G(x, z) - base;
          if (r < .5) shrub(x, y + .05, z, .7 + s * .7, .6 + s * .8, detail);
          else if (r < .65) {
            const first = frontTint.length;
            shrub(x, y + .04, z, .55, .42, detail);
            foliageTint(first, 1.55, .55, .68)
          } else if (r < .8) palmetto(x, y, z, .7 + s * .5);
          else tuft(x, y - .02, z, .45 + s * .35)
        }
      })
    }

  function palmetto(x, y, z, s) {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + x, r = s * .5;
      spray(x + cos(a) * r * .2, y - .05, z + sin(a) * r * .2, s * .5, s * .95, a, 6, .8, s * .35)
    }
  }

  // ------------------------------------------------------- furniture --
  // Fernandino lantern on a fluted cast-iron column.
  function lantern(x, z, h = 3.6) {
    const dark = 0x23282a;
    cylinder(x, z, 0, .2, .32, dark, 8);
    cylinder(x, z, .32, .13, .25, dark, 8);
    cylinder(x, z, .57, .075, h - 1.3, dark, 8);
    cylinder(x, z, h - .78, .12, .1, dark, 8);
    box(x, h - .68, z, .2, .08, .2, dark, .4);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + .4;
      box(x + cos(a) * .17, h - .6, z + sin(a) * .17, .03, .58, .03, dark, a)
    }
    box(x, h - .58, z, .3, .5, .3, 0xe9dfb7, .4);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + .4;
      tri([x + .24 * cos(a), h - .05, z + .24 * sin(a)], [x + .24 * cos(a + PI / 2), h - .05, z + .24 * sin(a + PI / 2)],
        [x, h + .32, z], dark, .8 + .2 * cos(a))
    }
    blob(x, h + .36, z, .05, .07, .05, dark, 5)
  }

  function bench(x, z, a) {
    seat(x, z, a)
  }

  function bin(x, z) {
    cylinder(x, z, 0, .22, .82, 0x2d3331, 8);
    cylinder(x, z, .82, .24, .05, 0x1f2423, 8)
  }

  function pointOn(p, t) {
    let total = 0;
    for (let i = 1; i < p.length; i++) total += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    let d = t * total;
    for (let i = 1; i < p.length; i++) {
      const l = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d <= l) {
        const u = (p[i][0] - p[i - 1][0]) / l, v = (p[i][1] - p[i - 1][1]) / l;
        return { x: p[i - 1][0] + u * d, z: p[i - 1][1] + v * d, u, v, total }
      }
      d -= l
    }
    const n = p.length - 1, l = hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
    return { x: p[n][0], z: p[n][1], u: (p[n][0] - p[n - 1][0]) / l, v: (p[n][1] - p[n - 1][1]) / l, total }
  }

  const lamps = [];
  {
    // Lanterns and benches along the walks, kept clear of the glorieta.
    let k = 0;
    for (const [p, w] of WALKS) {
      const total = pointOn(p, 0).total;
      const step = w > 8 ? 15 : w > 4 ? 19 : 24;
      for (let d = 6; d < total - 3; d += step) {
        const q = pointOn(p, d / total);
        if (hypot(q.x - C0[0], q.z - C0[1]) < RG + 2.5 || !inPark(q.x, q.z)) continue;
        const s = (k++ % 2 ? 1 : -1) * (w / 2 + .45);
        const lx = q.x - q.v * s, lz = q.z + q.u * s;
        if (PLAZAS.some(([c, r]) => hypot(lx - c[0], lz - c[1]) < r + .6)) continue;
        lamps.push([lx, lz]);
        const bx = q.x + q.v * s * (w > 8 ? 1 : 1.12) + q.u * 4.2, bz = q.z - q.u * s * (w > 8 ? 1 : 1.12) + q.v * 4.2;
        // The seat faces local +z: turn it towards the walk.
        const ba = atan2(q.v, q.u) + (s > 0 ? 0 : PI);
        add(bx, bz, detail => {
          if (detail) bench(bx, bz, ba);
          if (detail && k % 3 === 0) bin(bx + q.u * 1.8, bz + q.v * 1.8)
        })
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4 + PI / 8;
      lamps.push([C0[0] + cos(a) * (RG + 1.1), C0[1] + sin(a) * (RG + 1.1)])
    }
    for (const [c, r] of [[PA, 6.2], [PB, 6.2]])
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + PI / 4;
        lamps.push([c[0] + cos(a) * (r + .5), c[1] + sin(a) * (r + .5)])
      }
  }
  for (const [x, z] of lamps) {
    add(x, z, () => lantern(x, z));
    solidCircle(x, z, .22)
  }

  // ------------------------------------------------- glorieta benches --
  // Ring of benches with Triana tiles, broken by the eight walks.
  const openings = [];
  for (const [p] of WALKS) {
    if (p[0] === C0 || p[p.length - 1] === C0) {
      const q = p[0] === C0 ? p[1] : p[p.length - 2];
      openings.push(atan2(q[1] - C0[1], q[0] - C0[0]))
    }
  }
  const gap = a => openings.some(o => abs(atan2(sin(a - o), cos(a - o))) < (abs(atan2(sin(a - atan2(pd[1], pd[0]) - PI), cos(a - atan2(pd[1], pd[0]) - PI))) < .3 ? .3 : .17));
  add(C0[0], C0[1], detail => {
    const steps = 72, r = RG - .3;
    let run = [];
    const flush = () => {
      if (run.length < 2) {
        run = [];
        return
      }
      // Pillars with a ball finial at each end of a run.
      for (const a of [run[0], run[run.length - 1] + 2 * PI / steps]) {
        const x = C0[0] + cos(a) * r, z = C0[1] + sin(a) * r;
        box(x, 0, z, .52, 1.05, .52, 0xe9e2d0, a);
        localFrame(x, z, a + PI / 2, () => {
          for (let s = 0; s < 4; s++) localFrame(0, 0, s * PI / 2, () => tilePanel(0, .12, .265, .48, .78))
        });
        box(x, 1.05, z, .62, .1, .62, 0xd9d2bf, a);
        blob(x, 1.36, z, .17, .17, .17, 0xe7e1cf, 7);
        cylinder(x, z, 1.15, .06, .08, 0xd9d2bf, 6)
      }
      for (const a of run) {
        const b = a + 2 * PI / steps, m = (a + b) / 2;
        const x = C0[0] + cos(m) * r, z = C0[1] + sin(m) * r, w = 2 * r * sin(PI / steps) + .02;
        localFrame(x, z, m + PI / 2, () => {
          box(0, 0, 0, w, .42, .5, 0xe9e2d0);
          box(0, .42, -.04, w, .07, .58, 0xd8d0bc);
          box(0, .42, .24, w, .5, .12, 0xe9e2d0);
          tilePanel(0, .05, -.255, w, .34);
          if (detail) tilePanel(0, .5, .18, w, .38);
          box(0, .92, .24, w, .06, .16, 0xd8d0bc)
        })
      }
      run = []
    };
    for (let i = 0; i < steps; i++) {
      const a = i * 2 * PI / steps;
      if (gap(a + PI / steps)) flush();
      else run.push(a)
    }
    flush()
  });

  // --------------------------------------------------------- fountain --
  add(FOUNT[0], FOUNT[1], detail => {
    const [x, z] = FOUNT, stone = 0xd8ccb2, water = 0x5f8f9a;
    cylinder(x, z, 0, 3.75, .55, stone, 28);
    cylinder(x, z, .55, 3.85, .1, 0xe6dcc6, 28);
    cylinder(x, z, .1, 3.45, .38, water, 28);
    cylinder(x, z, .1, .9, .9, stone, 12);
    cylinder(x, z, 1, .5, .8, 0xe2d7bf, 12);
    cylinder(x, z, 1.8, 1.55, .22, stone, 18);
    cylinder(x, z, 1.82, 1.42, .14, water, 18);
    cylinder(x, z, 2.02, .22, .7, 0xe2d7bf, 8);
    blob(x, 2.85, z, .3, .22, .3, stone, 8);
    if (detail) {
      // Plumes rendered as pale cones.
      const plume = 0xdbeaee;
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3, ox = x + cos(a) * 2.4, oz = z + sin(a) * 2.4;
        tri([ox - .05, .48, oz], [ox + .05, .48, oz], [x + cos(a) * 1.6, 1.25, z + sin(a) * 1.6], plume, 1.1);
        tri([ox, .48, oz - .05], [ox, .48, oz + .05], [x + cos(a) * 1.6, 1.25, z + sin(a) * 1.6], plume, .95)
      }
      for (const s of [0, PI / 2]) localFrame(x, z, s, () => {
        tri([-.05, 2.9, 0], [.05, 2.9, 0], [0, 4.3, 0], plume, 1.15)
      })
    }
  });
  solidCircle(FOUNT[0], FOUNT[1], 3.9);

  // --------------------------------------------------- monuments --
  // Bust of General Castaños (1948) on a white stone pedestal.
  function bust(x, z, a, bronze = 0x4f4231) {
    localFrame(x, z, a, () => {
      box(0, 0, 0, 1.25, .3, 1.25, 0xc9c3b6);
      box(0, .3, 0, .82, 1.55, .72, 0xe9e7df);
      box(0, 1.85, 0, .95, .12, .85, 0xd2cec4);
      box(0, 1.25, .37, .52, .32, .02, 0xb9b3a5);
      blob(0, 2.3, 0, .42, .32, .28, bronze, 8);
      blob(0, 2.78, .03, .17, .22, .19, bronze, 7)
    })
  }
  add(-770.5, -457.2, () => bust(-770.5, -457.2, 2.6));
  solidBox(-770.5, -457.2, 1.3, 1.3, 2.6);

  // Stone figure of Alfonso XI by the Blas Infante gate.
  function standing(x, z, a, s, color, cloak = true) {
    localFrame(x, z, a, () => {
      const y = 0;
      for (const side of [-1, 1]) box(side * .12 * s, y, 0, .18 * s, .85 * s, .2 * s, color);
      if (cloak) {
        for (let i = 0; i < 8; i++) {
          const b = i * PI / 4, c = (i + 1) * PI / 4;
          quad([cos(b) * .42 * s, y + .1 * s, sin(b) * .3 * s], [cos(c) * .42 * s, y + .1 * s, sin(c) * .3 * s],
            [cos(c) * .25 * s, y + 1.45 * s, sin(c) * .17 * s], [cos(b) * .25 * s, y + 1.45 * s, sin(b) * .17 * s],
            color, .8 + .25 * cos(b - .6))
        }
      } else box(0, y + .85 * s, 0, .44 * s, .62 * s, .26 * s, color);
      box(0, y + 1.42 * s, 0, .52 * s, .12 * s, .3 * s, color);
      blob(0, y + 1.72 * s, 0, .13 * s, .17 * s, .14 * s, color, 7);
      for (const side of [-1, 1]) {
        const ax = side * .3 * s;
        quad([ax, y + 1.45 * s, -.06 * s], [ax, y + 1.45 * s, .06 * s], [ax + side * .06 * s, y + .9 * s, .14 * s],
          [ax + side * .06 * s, y + .9 * s, .02 * s], color, .9)
      }
    })
  }
  // It stands on the narrow median between the two Blas Infante carriageways.
  const ALFONSO = [-771.7, -374.9];
  add(...ALFONSO, () => localFrame(...ALFONSO, 0, () => {
    box(0, 0, 0, 1.75, .4, 1.75, 0xbdb4a2, .35);
    box(0, .4, 0, 1.25, 1.9, 1.25, 0xd8cfbd, .35);
    box(0, 2.3, 0, 1.45, .18, 1.45, 0xc7bea9, .35);
    localFrame(0, 0, 0, () => {
      const first = pos.length;
      standing(0, 0, PI + .35, 1.25, 0xc9bfa9);
      for (let i = first + 1; i < pos.length; i += 3) pos[i] += 2.48
    });
  }));
  solidCircle(...ALFONSO, .95);

  // Monument to the Legion: a legionnaire greeting a girl, by the flag.
  add(-759.5, -607.1, () => localFrame(-759.5, -607.1, -.12, () => {
    box(0, 0, 0, 3.4, .45, 2.2, 0xb9b2a4);
    box(0, .45, 0, 2.6, .7, 1.4, 0xd6d0c2);
    const bronze = 0x4a4436;
    localFrame(-.45, 0, .5, () => {
      const first = pos.length;
      standing(0, 0, PI, 1.05, bronze, false);
      for (let i = first + 1; i < pos.length; i += 3) pos[i] += 1.15
    });
    blob(-.45, 3.1, 0, .2, .07, .2, 0x2f3a2c, 7);
    localFrame(.55, 0, -.4, () => {
      const first = pos.length;
      standing(0, 0, PI, .62, bronze, true);
      for (let i = first + 1; i < pos.length; i += 3) pos[i] += 1.15
    });
    box(.05, 2.05, -.05, .55, .07, .07, bronze, .2)
  }));
  solidBox(-759.5, -607.1, 3.4, 2.2, -.12);

  function flag(x, z, h, colors, a = .4) {
    cylinder(x, z, 0, .07, h, 0xd9dcdc, 8);
    blob(x, h + .08, z, .1, .1, .1, 0xc8b26a, 6);
    localFrame(x, z, a, () => {
      const n = colors.length;
      for (let i = 0; i < n; i++) {
        const y0 = h - .25 - 1.1 * (i + 1) / n, y1 = h - .25 - 1.1 * i / n;
        for (let k = 0; k < 4; k++) {
          const u0 = .08 + k * .42, u1 = u0 + .42, w0 = .1 * sin(k * 1.3), w1 = .1 * sin((k + 1) * 1.3);
          quad([u0, y0, w0], [u1, y0, w1], [u1, y1, w1], [u0, y1, w0], colors[i], .9 + .12 * cos(k))
        }
      }
    })
  }
  const SPAIN = [0xb3201f, 0xe7b928, 0xe7b928, 0xb3201f], ANDALUCIA = [0x0b7a3e, 0xf2f2ee, 0x0b7a3e],
    EUROPE = [0x1d3f94, 0x1d3f94];
  add(-761.6, -609, () => flag(-761.6, -609, 9, SPAIN));
  solidCircle(-761.6, -609, .2);

  // ---------------------------------------- pergola, aviary, kiosk --
  const PARK_A = atan2(PARK[3][1] - PARK[2][1], PARK[3][0] - PARK[2][0]) - PI / 2;
  add(-760.1, -507.5, detail => localFrame(-760.1, -507.5, PARK_A, () => {
    // Timber pergola around the relocated remains of the Arab baths.
    const wood = 0x6a4a33, wx = 8.4, wz = 7;
    for (let u = -wx; u <= wx + .01; u += 2.8)
      for (const v of [-wz, wz]) box(u, 0, v, .18, 2.6, .18, wood);
    for (let v = -wz + 2.8; v < wz; v += 2.8)
      for (const u of [-wx, wx]) box(u, 0, v, .18, 2.6, .18, wood);
    for (const v of [-wz, wz]) box(0, 2.6, v, 2 * wx + .4, .2, .16, wood);
    for (const u of [-wx, wx]) box(u, 2.6, 0, .16, .2, 2 * wz + .4, wood, 0);
    if (detail)
      for (let u = -wx; u <= wx; u += 1.4) box(u, 2.8, 0, .08, .12, 2 * wz + .5, 0x7a5a3f);
    for (const [u, v, w, d, h] of [[-3, -1, 4.2, .55, .7], [-1, 1.8, .55, 3.4, .55], [2.6, -.4, 3.6, .55, .9],
        [4.4, 1.5, .55, 2.6, .6], [-4.6, 2.6, 2.2, .5, .45]])
      box(u, 0, v, w, h, d, 0xa8644a);
    box(.8, 0, -2.6, 2.4, 1.2, 1.6, 0xb88b6c);
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 6;
      box(.8 + 1.1 * cos(a + PI) * .9, 1.2 + .55 * sin(a), -2.6, .5, .18, 1.6, 0xb88b6c, 0)
    }
  }));
  for (const [x, z] of [[-768.6, -500.5], [-752, -500.6], [-767.8, -514.5], [-751.6, -514.4]]) solidCircle(x, z, .2);

  add(-757, -521, detail => localFrame(-757, -521, PARK_A, () => {
    // Aviary: a mesh cage on a low plinth under a pitched roof.
    const dark = 0x2e3533;
    box(0, 0, 0, 3.4, .45, 7, 0xe6dfcf);
    for (const s of [-1, 1]) {
      front([s * 1.7, .45, -3.5], [s * 1.7, .45, 3.5], [s * 1.7, 3, 3.5], [s * 1.7, 3, -3.5], 64, 6, 2, .9);
      front([-1.7, .45, s * 3.5], [1.7, .45, s * 3.5], [1.7, 3, s * 3.5], [-1.7, 3, s * 3.5], 64, 3, 2, .9);
      for (const t of [-3.5, 0, 3.5]) box(s * 1.7, .45, t, .1, 2.6, .1, dark)
    }
    quad([-2, 3, -3.7], [0, 3.8, -3.7], [0, 3.8, 3.7], [-2, 3, 3.7], 0x3f5146, .85);
    quad([2, 3, -3.7], [0, 3.8, -3.7], [0, 3.8, 3.7], [2, 3, 3.7], 0x3f5146, 1.05);
    if (detail) for (let i = 0; i < 5; i++) box(-.6 + .3 * i, 1.5 + .2 * (i % 2), -1 + i * .5, .05, .05, 1.6, 0x6a4a33, .5)
  }));
  solidBox(-757, -521, 3.6, 7.2, PARK_A);

  // Octagonal kiosk café in the playground corner.
  const KIOSK = [-866.5, -582.5];
  add(...KIOSK, () => {
    const [x, z] = KIOSK;
    const ring = (r, y) => Array.from({ length: 8 }, (_, i) => [x + r * cos(i * PI / 4 + .2), y, z + r * sin(i * PI / 4 + .2)]);
    const b = ring(2.6, 0), t = ring(2.6, 2.7), e = ring(3.7, 2.75), top = [x, 4.4, z];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      quad(b[i], b[j], [b[j][0], .9, b[j][2]], [b[i][0], .9, b[i][2]], 0xe9e4d6, .85 + .2 * cos(i));
      quad([b[i][0], .9, b[i][2]], [b[j][0], .9, b[j][2]], t[j], t[i], i % 4 === 1 ? 0xe9e4d6 : 0x41535a, .9 + .15 * cos(i));
      quad(t[i], t[j], e[j], e[i], 0x2f5f8c, .7);
      tri(e[i], e[j], top, 0x3a6c9b, .85 + .25 * cos(i + .7));
      box(b[i][0], 0, b[i][2], .14, 2.7, .14, 0xf2efe6, i * PI / 4)
    }
    blob(x, 4.5, z, .18, .18, .18, 0xd7c48a, 6)
  });
  solidCircle(...KIOSK, 2.7);

  // Public toilets and the park store by Ramón y Cajal.
  add(-808.9, -598.6, () => localFrame(-808.9, -598.6, -.112, () => {
    box(0, 0, 0, 5.4, 2.9, 3.6, 0xe7e1d2);
    box(0, 2.9, 0, 5.9, .25, 4.1, 0x8c7e6e);
    for (const u of [-1.4, 1.4]) box(u, .05, 1.81, .95, 2.1, .04, 0x2f5a46);
    box(0, 2.1, 1.82, .8, .4, .03, 0xdcdad2)
  }));
  solidBox(-808.9, -598.6, 5.4, 3.6, -.112);

  // Playground: climbing tower, slide, swings and spring riders.
  add(-848, -588.6, detail => localFrame(-848, -588.6, -.112, () => {
    const post = 0x9a6a43, red = 0xb3372c, green = 0x3f8a5b, blue = 0x2f6fa8;
    for (const u of [-1.2, 1.2])
      for (const v of [-1.2, 1.2]) box(u - 5, 0, v, .15, 3.4, .15, post);
    box(-5, 1.4, 0, 2.6, .12, 2.6, 0xb38a5f);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      tri([-5 + 1.45 * cos(a), 3.3, 1.45 * sin(a)], [-5 + 1.45 * cos(a + PI / 2), 3.3, 1.45 * sin(a + PI / 2)],
        [-5, 4.3, 0], red, .85 + .2 * cos(a))
    }
    tube([[-3.6, 1.55, 0], [-2.2, 1.1, 0], [-.9, .45, 0], [.2, .3, 0]], .38, blue);
    for (const u of [4, 7.6]) {
      for (const s of [-1, 1]) {
        quad([u - .1, 0, s * 1.2], [u + .1, 0, s * 1.2], [u + .05, 2.5, s * .2], [u - .05, 2.5, s * .2], 0x6b7778, 1);
      }
    }
    box(5.8, 2.45, 0, 4, .12, .12, 0x6b7778);
    if (detail) for (const u of [4.9, 6.7]) {
      box(u, .45, 0, .5, .06, .25, 0x222222);
      for (const s of [-.2, .2]) box(u + s, .5, 0, .02, 1.95, .02, 0x8a8f8d)
    }
    for (const [u, v, c] of [[-9, 3, green], [9.5, -3, red], [1.5, 3.4, 0xe0b52e]]) {
      cylinder(u, v, 0, .08, .35, 0x777777, 6);
      blob(u, .62, v, .35, .25, .18, c, 7)
    }
  }));
  solidBox(-853, -588, 2.8, 2.8, -.112);

  // Goals of the multi-sport court.
  add(-768.6, -598.6, () => localFrame(-768.6, -598.6, -.12, () => {
    for (const v of [-5.8, 5.8]) {
      for (const u of [-1.5, 1.5]) box(u, 0, v, .08, 2, .08, 0xe8e8e2);
      box(0, 2, v, 3.08, .08, .08, 0xe8e8e2)
    }
  }));

  // ------------------------------------------------ enclosure --------
  // Iron railings on a rendered plinth, cream piers with ball finials, a
  // plain wall against the backs of the Fuerzas Armadas blocks.
  const fenceRuns = [];
  {
    const n = FENCE.length;
    for (let i = 0; i < n; i++) {
      const a = FENCE[i], b = FENCE[(i + 1) % n];
      const wall = i >= 10 || i === 2; // west side and the stretch by the pergola
      fenceRuns.push([a, b, wall])
    }
  }
  const gateAt = (x, z) => GATES.find(([p, w]) => hypot(x - p[0], z - p[1]) < w / 2);
  function fencePiece(a, b, wall, detail) {
    const ga = G(...a), gb = G(...b), d = hypot(b[0] - a[0], b[1] - a[1]);
    const u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, nx = v * .16, nz = -u * .16;
    const P = (p, y, s) => [p[0] + nx * s, y, p[1] + nz * s];
    if (wall) {
      for (const s of [1, -1])
        quad(P(a, ga - .5, s), P(b, gb - .5, s), P(b, gb + 2.4, s), P(a, ga + 2.4, s), 0xe6dccb, s > 0 ? .95 : .8);
      quad(P(a, ga + 2.4, 1.4), P(b, gb + 2.4, 1.4), P(b, gb + 2.4, -1.4), P(a, ga + 2.4, -1.4), 0xc5a77c, 1.1);
      quad(P(a, ga + 2.32, 1.4), P(b, gb + 2.32, 1.4), P(b, gb + 2.4, 1.4), P(a, ga + 2.4, 1.4), 0xb8996f, .9);
      // Rendered panels: ochre dado, a pier at each joint and rain marks.
      for (const s of [1, -1])
        quad(P(a, ga - .5, s * 1.15), P(b, gb - .5, s * 1.15), P(b, gb + .7, s * 1.15), P(a, ga + .7, s * 1.15), 0xc9a873, s > 0 ? .95 : .82);
      box(a[0], ga - .5, a[1], .42, 3.05, .46, 0xefe6d6, atan2(v, u));
      box(a[0], ga + 2.55, a[1], .54, .1, .58, 0xc5a77c, atan2(v, u));
      if (detail) for (const s of [1, -1]) for (let k = 0; k < 3; k++) {
        const t = .15 + .27 * k + .1 * abs(sin(a[0] * 7 + k * 3 + s)), w = .1 / d, h = .5 + .9 * abs(sin(a[1] * 5 + k * 2 - s));
        const p = lerp(a, b, t), q = lerp(a, b, t + w), o = s * 1.05, g = ga + (gb - ga) * t;
        quad(P(p, g + 2.3 - h, o), P(q, g + 2.3 - h, o), P(q, g + 2.3, o), P(p, g + 2.3, o), 0xcfc4b1, s > 0 ? .95 : .82)
      }
      return
    }
    for (const s of [1, -1])
      quad(P(a, ga - .5, s * 1.3), P(b, gb - .5, s * 1.3), P(b, gb + .55, s * 1.3), P(a, ga + .55, s * 1.3), 0xe6dccb,
        s > 0 ? .95 : .82);
    quad(P(a, ga + .55, 1.7), P(b, gb + .55, 1.7), P(b, gb + .55, -1.7), P(a, ga + .55, -1.7), 0xc9ad82, 1.1);
    front([a[0], ga + .6, a[1]], [b[0], gb + .6, b[1]], [b[0], gb + 2.25, b[1]], [a[0], ga + 2.25, a[1]], 64,
      max(1, Math.round(d / 1.1)), 1, .8);
    if (detail) {
      // Spear tips on the top rail.
      quad([a[0], ga + 2.23, a[1]], [b[0], gb + 2.23, b[1]], [b[0], gb + 2.3, b[1]], [a[0], ga + 2.3, a[1]], 0x2a2f2e, 1)
    }
  }
  function pier(x, z, a, big) {
    const g = G(x, z), w = big ? .7 : .48, h = big ? 2.9 : 2.5;
    box(x, g - .5, z, w, h + .5, w, 0xebe3d3, a);
    box(x, g + h, z, w + .12, .12, w + .12, 0xc9ad82, a);
    blob(x, g + h + .3, z, w * .3, w * .3, w * .3, 0xd8cfbe, 7)
  }
  for (const [a, b, wall] of fenceRuns) {
    const d = hypot(b[0] - a[0], b[1] - a[1]), steps = max(1, Math.round(d / 3.2));
    for (let k = 0; k < steps; k++) {
      const p = lerp(a, b, k / steps), q = lerp(a, b, (k + 1) / steps), m = lerp(p, q, .5);
      if (gateAt(...m)) continue;
      site(...m, detail => fencePiece(p, q, wall, detail));
      localObstacle([...p, ...q]);
      if (!wall) site(...p, () => pier(...p, atan2(b[1] - a[1], b[0] - a[0]), false))
    }
  }
  // Gate piers and open iron leaves.
  for (const [[x, z], w] of GATES) {
    let best = null;
    for (const [a, b] of fenceRuns) {
      const d = segDist(x, z, a, b);
      if (!best || d < best.d) best = { d, a, b }
    }
    const { a, b } = best, l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l;
    const t = (x - a[0]) * u + (z - a[1]) * v, cx = a[0] + u * t, cz = a[1] + v * t;
    const ang = atan2(v, u);
    for (const s of [-1, 1]) {
      const px = cx + u * s * w / 2, pz = cz + v * s * w / 2;
      site(px, pz, detail => {
        pier(px, pz, ang, true);
        if (!detail) return;
        const g = G(px, pz), nx = v, nz = -u, len = w / 2 - .3;
        const hx = px - u * s * .35, hz = pz - v * s * .35;
        const ex = hx + nx * len * .95 - u * s * len * .3, ez = hz + nz * len * .95 - v * s * len * .3;
        front([hx, g + .05, hz], [ex, g + .05, ez], [ex, g + 2.2, ez], [hx, g + 2.2, hz], 64, max(1, Math.round(len / 1.1)), 1, .75)
      });
      solidBox(px, pz, .7, .7, ang)
    }
  }
  const PARK_LIGHTS = lamps.length;

  // --------------------------------------------- Plaza Mayor (block) --
  const PM_B = 15.8, PM_TOP = PM_B + 25, PM_GF = PM_B + 4.1;
  // One paved deck per side of the ring round the court.
  function roofWithHole(outer, inner, y, color) {
    const close = o => inner.reduce((m, q) => hypot(q[0] - o[0], q[1] - o[1]) < hypot(m[0] - o[0], m[1] - o[1]) ? q : m);
    outer.forEach((o, i) => {
      const q = outer[(i + 1) % outer.length];
      terrace([o, q, close(q), close(o)].flat(), y, color)
    })
  }

  function plazaMayor(detail) {
    const cream = 0xe9dfcc, brick = 0xa65c42, stone = 0xd7cdb9;
    roofWithHole(PM_OUT, PM_IN, PM_TOP - .2, 0xd9cdb8);
    for (const [ring, court] of [[PM_OUT, false], [PM_IN, true]]) {
      for (const e of edges(ring, court)) {
        const { d, pt, light } = e;
        const cols = max(1, Math.round(d / 3.55)), bay = d / cols;
        const ground = t => G(e.x + e.u * t, e.z + e.v * t);
        // Stone plinth following the pavement.
        quad(pt(0, ground(0) - .6, .03), pt(d, ground(d) - .6, .03), pt(d, ground(d) + .32, .03), pt(0, ground(0) + .32, .03),
          0x8f8576, light);
        for (let k = 0; k < cols; k++) {
          const a = k * bay, b = a + bay, g = min(ground(a), ground(b)) + .32;
          const shop = !court && (k + e.i) % 5 !== 2;
          const id = shop ? 24 + (k * 3 + e.i) % 8 : 16 + (k + e.i) % 8;
          front(pt(a, g), pt(b, g), pt(b, PM_GF), pt(a, PM_GF), id, 1, 1, light, court);
          if (detail && shop && (k + e.i) % 3 === 0) {
            const Y = PM_GF - .7;
            quad(pt(a + .15, Y), pt(b - .15, Y), pt(b - .15, Y - .3, .9), pt(a + .15, Y - .3, .9),
              [0x852f25, 0x166b54, 0x35526f, 0xaa6829][(k + e.i) % 4], 1)
          }
        }
        // Cornice over the shops.
        quad(pt(0, PM_GF, .45), pt(d, PM_GF, .45), pt(d, PM_GF + .38, .45), pt(0, PM_GF + .38, .45), stone, light);
        quad(pt(0, PM_GF + .38), pt(d, PM_GF + .38), pt(d, PM_GF + .38, .45), pt(0, PM_GF + .38, .45), stone, 1.1);
        quad(pt(0, PM_GF), pt(d, PM_GF), pt(d, PM_GF, .45), pt(0, PM_GF, .45), 0xa9a090, .7);
        // Seven residential floors in the shared facade atlas.
        front(pt(0, PM_GF + .38), pt(d, PM_GF + .38), pt(d, PM_TOP - 1.05), pt(0, PM_TOP - 1.05), court ? 2 : 13, cols, 7,
          light, court);
        // Brick piers every third bay and at the corners.
        for (let k = 0; k <= cols; k += 3) {
          const t = min(d - .35, max(.35, k * bay));
          for (const [o, w] of [[.18, .7]])
            quad(pt(t - w / 2, PM_GF + .38, o), pt(t + w / 2, PM_GF + .38, o), pt(t + w / 2, PM_TOP - 1.05, o),
              pt(t - w / 2, PM_TOP - 1.05, o), brick, light * .97);
          if (detail && !low)
            for (const s of [-1, 1])
              quad(pt(t + s * .35, PM_GF + .38), pt(t + s * .35, PM_GF + .38, .18), pt(t + s * .35, PM_TOP - 1.05, .18),
                pt(t + s * .35, PM_TOP - 1.05), brick, .78)
        }
        // Projecting balconies on the street fronts.
        if (!court && detail) {
          const step = (PM_TOP - 1.05 - PM_GF - .38) / 7;
          for (let f = 1; f < 7; f++) {
            const y = PM_GF + .38 + f * step - .06;
            for (let k = 1; k < cols; k += 3) {
              const a = k * bay + .25, b = (k + 2) * bay - .25;
              if (b > d - .3) continue;
              quad(pt(a, y), pt(b, y), pt(b, y, .95), pt(a, y, .95), 0xe4dccb, 1.08);
              quad(pt(a, y - .14, .95), pt(b, y - .14, .95), pt(b, y, .95), pt(a, y, .95), cream, light);
              if (!low) front(pt(a, y, .95), pt(b, y, .95), pt(b, y + 1, .95), pt(a, y + 1, .95), 64, 2, 1, light)
            }
          }
        }
        // Top cornice and parapet.
        quad(pt(0, PM_TOP - 1.05, .5), pt(d, PM_TOP - 1.05, .5), pt(d, PM_TOP - .55, .5), pt(0, PM_TOP - .55, .5), cream, light);
        quad(pt(0, PM_TOP - 1.05), pt(d, PM_TOP - 1.05), pt(d, PM_TOP - 1.05, .5), pt(0, PM_TOP - 1.05, .5), 0x9e9586, .7);
        quad(pt(0, PM_TOP - .55, .5), pt(d, PM_TOP - .55, .5), pt(d, PM_TOP - .55), pt(0, PM_TOP - .55), cream, 1.1);
        quad(pt(0, PM_TOP - .55), pt(d, PM_TOP - .55), pt(d, PM_TOP + .5), pt(0, PM_TOP + .5), brick, light);
        quad(pt(0, PM_TOP + .5, .06), pt(d, PM_TOP + .5, .06), pt(d, PM_TOP + .5, -.3), pt(0, PM_TOP + .5, -.3), stone, 1.1);
        quad(pt(0, PM_TOP - .2, -.3), pt(d, PM_TOP - .2, -.3), pt(d, PM_TOP + .5, -.3), pt(0, PM_TOP + .5, -.3), 0xc0b2a1, .8)
      }
    }
    // Lift rooms, water tanks and aerials.
    const rnd = generator(1990);
    for (let i = 0; i < 8; i++) {
      const t = i / 8, [a, b] = [PM_OUT[floor(t * 4)], PM_OUT[(floor(t * 4) + 1) % 4]];
      const [c, e] = [PM_IN[floor(t * 4)], PM_IN[(floor(t * 4) + 1) % 4]];
      const f = (t * 4) % 1 * .7 + .15;
      const o = lerp(a, b, f), n = lerp(c, e, f), m = lerp(o, n, .5);
      const ang = atan2(b[1] - a[1], b[0] - a[0]);
      box(m[0], PM_TOP - .2, m[1], 3.2, 2.6, 3.6, cream, ang);
      box(m[0], PM_TOP + 2.4, m[1], 3.4, .15, 3.8, 0xb5aa98, ang);
      if (detail) {
        cylinder(m[0] + 3 * cos(ang), m[1] + 3 * sin(ang), PM_TOP - .2, .7, 1.5, 0xd5d5cf, 10);
        if (rnd() < .5) cylinder(m[0] - 2.4 * cos(ang), m[1] - 2.4 * sin(ang), PM_TOP - .2, .03, 3.5, 0x5c5f5d, 4)
      }
    }
  }
  site(-690, -595, detail => plazaMayor(detail));

  // The garden court: raised planter, palms and shade trees, benches.
  site(-689, -593, detail => {
    const ring = PM_GARDEN;
    for (const e of edges(ring)) {
      const g0 = G(e.x, e.z), g1 = G(e.X, e.Z);
      quad(e.pt(0, g0 - .3), e.pt(e.d, g1 - .3), e.pt(e.d, g1 + .45), e.pt(0, g0 + .45), 0x9c5642, e.light);
      quad(e.pt(0, g0 + .45), e.pt(e.d, g1 + .45), e.pt(e.d, g1 + .45, -.3), e.pt(0, g0 + .45, -.3), 0xd4c7b1, 1.1)
    }
  });
  for (const [x, z, k] of [[-681.7, -601.7, 'evergreen'], [-678.9, -587, 'shade'], [-694, -575, 'phoenix'],
      [-699, -598, 'phoenix'], [-688, -611, 'shade'], [-691, -590, 'washingtonia']]) {
    add(x, z, detail => {
      const rnd = generator(x * 7 + z);
      if (k === 'phoenix') palm(x, z, 8 + 2 * rnd());
      else if (k === 'washingtonia') fanPalm(x, z, 13, 1, 1);
      else broadTree(x, z, SPECIES[k](rnd), rnd, detail);
      if (detail) {
        const s = generator(x + z);
        for (let i = 0; i < 4; i++) shrub(x + (s() - .5) * 6, .45, z + (s() - .5) * 6, .8, .7, detail)
      }
    })
  }

  function avenueLampLow(x, z) {
    cylinder(x, z, 0, .09, 4.2, 0x34393a, 8);
    box(x, 4.2, z, .4, .5, .4, 0x2d3233);
    box(x, 4.25, z, .32, .38, .32, 0xe8e2c6);
    tri([x - .25, 4.7, z - .25], [x + .25, 4.7, z - .25], [x, 4.95, z], 0x2d3233);
    tri([x + .25, 4.7, z + .25], [x - .25, 4.7, z + .25], [x, 4.95, z], 0x2d3233, .8)
  }

  // --------------------------------------------- Escuela de Arte --
  function school(detail) {
    if (!SCHOOL) return;
    const ring = [];
    for (let i = 0; i < SCHOOL.length; i += 2) ring.push([SCHOOL[i], SCHOOL[i + 1]]);
    const white = 0xf1efe8, glass = 0x33434c, roof = 0xbfae98;
    const vs = ring.map(([x, z]) => new T.Vector2(x, z));
    const faces = T.ShapeUtils.triangulateShape(vs, []);
    const pts = vs.map(v => [v.x, v.y]); // the contour may have been reversed in place
    // Terraces step down with the hillside, one storey at a time, from the
    // upper street to Avenida Virgen del Carmen.
    const tops = faces.map(f => {
      const cx = (pts[f[0]][0] + pts[f[1]][0] + pts[f[2]][0]) / 3, cz = (pts[f[0]][1] + pts[f[1]][1] + pts[f[2]][1]) / 3;
      return Math.round(G(cx, cz) / 3.3) * 3.3 + 9.9
    });
    const owners = new Map();
    faces.forEach((f, i) => {
      for (let k = 0; k < 3; k++) {
        const a = f[k], b = f[(k + 1) % 3], id = min(a, b) * 1000 + max(a, b);
        if (!owners.has(id)) owners.set(id, []);
        owners.get(id).push([i, a, b])
      }
    });
    const side = (a, b, fi) => {
      const [x, z] = pts[a], [X, Z] = pts[b], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
      const f = faces[fi], cx = (pts[f[0]][0] + pts[f[1]][0] + pts[f[2]][0]) / 3, cz = (pts[f[0]][1] + pts[f[1]][1] + pts[f[2]][1]) / 3;
      const s = ((x - cx) * v - (z - cz) * u) > 0 ? 1 : -1, nx = v * s, nz = -u * s;
      return { x, z, X, Z, d, u, v, nx, nz, light: .9 + .14 * (nz - nx * .6), pt: (t, y, r = 0) => [x + u * t + nx * r, y, z + v * t + nz * r] }
    };
    const ribbon = (e, from, to, color, detail) => {
      for (let y0 = from; y0 + 1.6 < to; y0 += 3.3) {
        const ya = y0 + .95, yb = min(to - .45, y0 + 2.75);
        if (yb - ya < .6 || e.d < 1.4) continue;
        quad(e.pt(.3, ya, .03), e.pt(e.d - .3, ya, .03), e.pt(e.d - .3, yb, .03), e.pt(.3, yb, .03), color, 1);
        if (detail && !low) {
          const n = max(2, Math.round(e.d / 1.25));
          for (let k = 1; k < n; k++) {
            const t = .3 + (e.d - .6) * k / n;
            quad(e.pt(t - .035, ya, .05), e.pt(t + .035, ya, .05), e.pt(t + .035, yb, .05), e.pt(t - .035, yb, .05), 0xe4e3dd, 1)
          }
          quad(e.pt(.25, ya - .12, .14), e.pt(e.d - .25, ya - .12, .14), e.pt(e.d - .25, ya - .12), e.pt(.25, ya - .12), white, 1.12)
        }
      }
    };
    faces.forEach((f, i) => tri(...f.map(k => [pts[k][0], tops[i], pts[k][1]]), roof, 1));
    for (const list of owners.values()) {
      if (list.length === 1) {
        const [fi, a, b] = list[0], e = side(a, b, fi), top = tops[fi];
        const g0 = G(e.x, e.z), g1 = G(e.X, e.Z), lowG = min(g0, g1);
        const patio = hypot((e.x + e.X) / 2 - SC[0], (e.z + e.Z) / 2 - SC[1]) < 14.5;
        quad(e.pt(0, g0 - .6), e.pt(e.d, g1 - .6), e.pt(e.d, top + .6), e.pt(0, top + .6), white, e.light);
        quad(e.pt(0, top + .6), e.pt(e.d, top + .6), e.pt(e.d, top + .6, -.25), e.pt(0, top + .6, -.25), 0xdcd9d0, 1.1);
        // Glazed ribbons between rendered bands on the toothed outline.
        const first = top - 9.9;
        ribbon(e, max(first, Math.floor((max(g0, g1) - first) / 3.3) * 3.3 + first), top, patio ? 0x3b4a52 : glass, detail);
        if (patio && detail) {
          // Gallery slabs shading the arcaded patio.
          for (let y = first + 3.3; y < top; y += 3.3)
            if (y > lowG + 1) quad(e.pt(0, y), e.pt(e.d, y), e.pt(e.d, y, 1.2), e.pt(0, y, 1.2), white, 1.08)
        }
        if (detail && !low && !patio && e.d > 2)
          front(e.pt(0, top + .6), e.pt(e.d, top + .6), e.pt(e.d, top + 1.5), e.pt(0, top + 1.5), 64, max(1, Math.round(e.d / 1.3)), 1, e.light)
      } else {
        const [[f0, a, b], [f1]] = list;
        if (abs(tops[f0] - tops[f1]) < .1) continue;
        const hi = tops[f0] > tops[f1] ? f0 : f1, lo = hi === f0 ? f1 : f0;
        // The riser between two terraces faces the lower one.
        const e = side(a, b, hi);
        const flipped = side(b, a, lo);
        quad(e.pt(0, tops[lo]), e.pt(e.d, tops[lo]), e.pt(e.d, tops[hi] + .6), e.pt(0, tops[hi] + .6), white, .95);
        quad(flipped.pt(0, tops[lo]), flipped.pt(flipped.d, tops[lo]), flipped.pt(flipped.d, tops[hi] + .6), flipped.pt(0, tops[hi] + .6), white, .95);
        ribbon(flipped, tops[lo], tops[hi], glass, detail)
      }
    }
    // The two curved vertical blades of the central volume.
    const blade = (r, a0, span, h0, h1, t) => {
      const n = 14;
      for (let i = 0; i < n; i++) {
        const A = a0 + span * i / n, B = a0 + span * (i + 1) / n;
        const hA = h0 + (h1 - h0) * Math.pow(i / n, 1.6), hB = h0 + (h1 - h0) * Math.pow((i + 1) / n, 1.6);
        for (const [rr, f] of [[r, 1.02], [r + t, .86]]) {
          const pa = [SC[0] - 9 + rr * cos(A), SC[1] - 14 + rr * sin(A)], pb = [SC[0] - 9 + rr * cos(B), SC[1] - 14 + rr * sin(B)];
          const ga = G(...pa) - .5, gb = G(...pb) - .5;
          quad([pa[0], ga, pa[1]], [pb[0], gb, pb[1]], [pb[0], ga + .5 + hB, pb[1]], [pa[0], ga + .5 + hA, pa[1]], white,
            f * (.9 + .15 * cos(A - .6)))
        }
        const pa = [SC[0] - 9 + r * cos(A), SC[1] - 14 + r * sin(A)], pb = [SC[0] - 9 + r * cos(B), SC[1] - 14 + r * sin(B)];
        const qa = [SC[0] - 9 + (r + t) * cos(A), SC[1] - 14 + (r + t) * sin(A)], qb = [SC[0] - 9 + (r + t) * cos(B), SC[1] - 14 + (r + t) * sin(B)];
        const ga = G(...pa), gb = G(...pb);
        quad([pa[0], ga + hA, pa[1]], [pb[0], gb + hB, pb[1]], [qb[0], gb + hB, qb[1]], [qa[0], ga + hA, qa[1]], 0xe2e0d8, 1.1)
      }
    };
    blade(7.2, -.35, 1.15, 11, 27, .45);
    blade(9.4, -.15, .95, 10, 21, .45);
    // Triangular entrance canopy at the end of the spiral.
    const C = [[-675.5, -772.5], [-664.5, -767.5], [-674.5, -760.5]];
    const gC = G(-672, -767) + 3.5;
    for (const y of [gC, gC + .38]) polygon(C.flat(), y, y > gC ? 0xf4f2ec : 0xd4d2cb);
    for (let i = 0; i < 3; i++) {
      const a = C[i], b = C[(i + 1) % 3];
      quad([a[0], gC, a[1]], [b[0], gC, b[1]], [b[0], gC + .38, b[1]], [a[0], gC + .38, a[1]], white, .9 + .1 * i)
    }
    for (const [x, z] of [[-668, -767.6], [-673.4, -763.5]]) cylinder(x, z, G(x, z) - .3, .12, 3.85, 0xe7e6e0, 8)
  }
  site(-702, -785, detail => school(detail));
  for (const [x, z] of [[-668, -767.6], [-673.4, -763.5]]) solidCircle(x, z, .2);
  for (const [x, z, c] of [[-693.1, -777.7, SPAIN], [-693.9, -777.4, ANDALUCIA], [-692.1, -777.9, EUROPE]])
    add(x, z, () => flag(x, z, 8.2, c, -1.2));
  add(-698.5, -771, detail => {
    broadTree(-698.5, -771, SPECIES.evergreen(generator(71)), generator(71), detail)
  });
  add(-692.8, -789.4, detail => broadTree(-692.8, -789.4, SPECIES.shade(generator(72)), generator(72), detail));

  // "Don Quijote en moto": a welded steel rider by the roundabout.
  add(-691, -828.9, () => localFrame(-691, -828.9, .7, () => {
    const steel = 0x5b5650;
    box(0, 0, 0, 2.6, .5, 1.1, 0xbcb6aa);
    for (const u of [-.75, .75]) {
      for (let i = 0; i < 10; i++) {
        const a = i * PI / 5, b = (i + 1) * PI / 5;
        quad([u + .38 * cos(a), .88 + .38 * sin(a), -.05], [u + .38 * cos(b), .88 + .38 * sin(b), -.05],
          [u + .38 * cos(b), .88 + .38 * sin(b), .05], [u + .38 * cos(a), .88 + .38 * sin(a), .05], steel)
      }
    }
    box(0, 1, 0, 1.3, .3, .3, steel);
    box(.65, 1.2, 0, .1, .6, .7, steel);
    box(-.15, 1.3, 0, .35, .9, .3, steel);
    box(-.1, 2.2, 0, .22, .3, .22, steel);
    box(.25, 2.0, 0, 1.4, .05, .05, steel, -.5)
  }));
  solidBox(-691, -828.9, 2.6, 1.1, .7);

  // ------------------------------------- Centro Documental José Luis Cano --
  // A low hall in grey stone under a broad hipped roof of dark copper-brown
  // slates, with the rendered archive and library blocks rising behind it.
  function documental(detail) {
    const stone = 0xd3d3cd, render = 0xe2e3df, slate = 0x7d6c5f, glassC = 0x34434a;
    // Archive and library blocks (local -z is the depth of the plot, which
    // leans towards +x: corners (-18.3, 0), (18.3, 0), (28.5, -28.8), (-2.7, -39.7)).
    box(1, 0, -23, 14, 16.2, 18, render);
    box(14, 0, -22, 12, 13.4, 12, render);
    box(21.75, 0, -20.5, 3.5, 10.8, 11, 0xcfd0cc);
    for (const [x, y, z, w, d] of [[1, 16.2, -23, 14.3, 18.3], [14, 13.4, -22, 12.3, 12.3], [21.75, 10.8, -20.5, 3.8, 11.3]])
      box(x, y, z, w, .45, d, 0xe9e9e6);
    box(3, 16.6, -28, 2.4, 1.6, 2.2, 0xa8513c);
    cylinder(5, -25, 16.6, .03, 5.5, 0x6d6f6e, 4);
    // Windows of the upper blocks, in four-light frames.
    for (const [x, y, z, w] of [[-2.5, 6.6, -13.95, 3], [3.5, 6.6, -13.95, 3], [-2.5, 9.6, -13.95, 3], [3.5, 9.6, -13.95, 3],
        [-2.5, 12.6, -13.95, 3], [14, 8.4, -15.95, 3.4], [14, 11.2, -15.95, 3.4]]) {
      box(x, y, z, w + .2, 1.5, .06, 0xf3f3f1);
      box(x, y + .08, z + .03, w, 1.34, .05, glassC);
      if (detail) for (let k = 1; k < 4; k++) box(x - w / 2 + w * k / 4, y + .08, z + .06, .05, 1.34, .03, 0xf3f3f1)
    }
    // The hall.
    box(2.5, 0, -6.5, 33, 4.9, 13, stone);
    if (detail) for (let y = .6; y < 4.8; y += .6) box(2.5, y, -.02, 33.04, .025, .04, 0xa5a59f);
    box(12, .2, .02, 5.6, 3.3, .08, glassC);
    for (const u of [9.5, 12, 14.5]) box(u, .2, .06, .08, 3.3, .06, 0x2d3132);
    box(5.5, .2, .02, 1.9, 2.6, .08, 0x3f3b37);
    for (const u of [-10, -5, 0, 17]) cylinder(u, .06, 3.3, .18, .04, 0x2b2f30, 10);
    // Hipped roof with overhanging eaves.
    const e = .9, y0 = 4.9, y1 = 12.4, x0 = -14 - e, x1 = 19 + e, z0 = e, z1 = -13 - e;
    const r0 = [-3, y1, -6.5], r1 = [8, y1, -6.5];
    quad([x0, y0, z0], [x1, y0, z0], r1, r0, slate, 1.05);
    quad([x1, y0, z1], [x0, y0, z1], r0, r1, slate, .78);
    tri([x1, y0, z0], [x1, y0, z1], r1, slate, .9);
    tri([x0, y0, z1], [x0, y0, z0], r0, slate, .86);
    quad([x0, y0 - .25, z0], [x1, y0 - .25, z0], [x1, y0, z0], [x0, y0, z0], 0x5e5147, 1);
    quad([x0, y0 - .25, z0], [x0, y0 - .25, z1], [x1, y0 - .25, z1], [x1, y0 - .25, z0], 0x8c8a84, .6);
    if (detail && !low) {
      // Verdigris streaks and slate courses.
      for (let k = 1; k < 9; k++) {
        const t = k / 9, a = [x0 + (r0[0] - x0) * t, y0 + (y1 - y0) * t, z0 + (r0[2] - z0) * t],
          b = [x1 + (r1[0] - x1) * t, y0 + (y1 - y0) * t, z0 + (r1[2] - z0) * t];
        quad([a[0], a[1], a[2] + .02], [b[0], b[1], b[2] + .02], [b[0], b[1] + .06, b[2] - .02], [a[0], a[1] + .06, a[2] - .02], 0x6a5c51, 1)
      }
      for (const [u, t] of [[-4, .3], [3, .55], [12, .2], [-9, .5]])
        quad([u, y0 + (y1 - y0) * t, z0 - (z0 + 6.5) * t + .03], [u + .5, y0 + (y1 - y0) * t, z0 - (z0 + 6.5) * t + .03],
          [u + .5, y0 + (y1 - y0) * (t + .12), z0 - (z0 + 6.5) * (t + .12) + .03], [u, y0 + (y1 - y0) * (t + .12), z0 - (z0 + 6.5) * (t + .12) + .03],
          0x5f7564, 1)
    }
    // Low railing along the pavement.
    if (detail) front([-17.5, .05, 1.2], [19, .05, 1.2], [19, 1.25, 1.2], [-17.5, 1.25, 1.2], 64, 24, 1, .95)
  }
  add(DOC_FRAME[0], DOC_FRAME[1], detail => localFrame(...DOC_FRAME, () => documental(detail)));
  waterfrontLabel(...DOC_FRAME, 5, 3.75, .08, 11, .62, 'CENTRO DOCUMENTAL JOSÉ LUIS CANO', '#e9e9e4', 'bold');
  localObstacle(DOC.flat());

  // Facultad de Ciencias del Trabajo: anthracite cladding with ribbon windows.
  function faculty(detail) {
    for (const p of buildings) {
      const [h, f] = p;
      if (!FACULTY.some(([a, b]) => abs(f[0] - a) < .05 && abs(f[1] - b) < .05)) continue;
      const ring = [];
      for (let i = 0; i < f.length; i += 2) ring.push([f[i], f[i + 1]]);
      const base = min(...ring.map(q => G(...q))), top = base + h;
      terrace(f, top + .5, 0xb7b9b6);
      for (const e of edges(ring)) {
        const g0 = G(e.x, e.z), g1 = G(e.X, e.Z);
        quad(e.pt(0, g0 - .6), e.pt(e.d, g1 - .6), e.pt(e.d, top + .5), e.pt(0, top + .5), 0x585e64, e.light);
        quad(e.pt(0, top + .5), e.pt(e.d, top + .5), e.pt(e.d, top + .5, -.3), e.pt(0, top + .5, -.3), 0x6b7075, 1.1);
        if (e.d < 2) continue;
        for (let y = base + 1.1; y + 1.6 < top; y += 3.15) {
          if (y < max(g0, g1) + .3) continue;
          quad(e.pt(.4, y, .03), e.pt(e.d - .4, y, .03), e.pt(e.d - .4, y + 1.55, .03), e.pt(.4, y + 1.55, .03), 0x26333b, 1);
          if (detail && !low) for (let t = 1.6; t < e.d - .5; t += 1.6)
            quad(e.pt(t - .03, y, .05), e.pt(t + .03, y, .05), e.pt(t + .03, y + 1.55, .05), e.pt(t - .03, y + 1.55, .05), 0x8d9396, 1)
        }
      }
    }
  }
  site(-700, -708, detail => faculty(detail));

  // Flag at the gate of the Residencia Militar Fuerte Santiago (OSM 12142807119).
  add(-769.5, -646.1, () => flag(-769.5, -646.1, 8, SPAIN, 1.4));
  solidCircle(-769.5, -646.1, .2);

  // Newspaper and lottery kiosks, phone and post box on the Blas Infante pavement.
  for (const [x, z] of [[-822, -371.5], [-812.9, -367.4], [-799.2, -372.7]].map(p => clear(p, 1.7))) {
    const n = nearest(x, z), a = atan2(n.s.dx, -n.s.dz);
    add(x, z, detail => localFrame(x, z, a, () => {
      box(0, 0, 0, 2.6, 2.5, 1.9, 0x2f5d4e);
      box(0, 2.5, 0, 3.1, .18, 2.4, 0x243f37);
      box(0, .9, .96, 2.2, 1.3, .04, 0xd8dccd);
      if (detail) for (let k = 0; k < 4; k++) box(-.8 + k * .53, 1, .99, .4, .55, .02, [0xc6463a, 0x2f6fae, 0xe2c25a, 0xe9e7df][k])
    }));
    solidBox(x, z, 2.7, 2, a)
  }
  add(-818.2, -365.7, () => {
    box(-818.2, 0, -365.7, .5, 1.1, .42, 0xf2c200);
    blob(-818.2, 1.12, -365.7, .26, .12, .22, 0xf2c200, 7)
  });
  add(-809.9, -368.7, () => {
    box(-809.9, 0, -368.7, .18, 2, .18, 0x47515a);
    box(-809.9, 1.2, -368.7, .6, .7, .3, 0x5e6f7a)
  });
  // Shelter of the "Parque María Cristina" bus stop (OSM 11468756862).
  {
    const h = nearest(-738.9, -454.8), s = h.s, side = (-738.9 - h.x) * (-s.dz) + (-454.8 - h.z) * s.dx > 0 ? 1 : -1;
    const w = roadWidth(s) * .5 + 2.35, a = atan2(s.dx, -s.dz) + (side > 0 ? 0 : PI);
    const x = h.x - side * s.dz * w + s.dx * 3, z = h.z + side * s.dx * w + s.dz * 3;
    add(x, z, detail => localFrame(x, z, a + PI / 2, () => {
      const steel = 0x5a6266, glassC = 0x9fb7bf;
      for (const u of [-1.9, 1.9]) box(u, 0, -.6, .1, 2.5, .1, steel);
      box(0, .1, -.62, 3.8, 2.1, .04, glassC);
      box(-1.9, .1, 0, .04, 2.1, 1.1, glassC);
      box(0, 2.5, -.15, 4.1, .1, 1.6, 0x3d4a52);
      if (detail) box(0, .45, -.4, 3, .08, .38, 0x8a8f8f)
    }));
    solidBox(x, z, 4, 1.4, a + PI / 2)
  }

  // ------------------------------------------- Audiencia Provincial --
  // Salmon walls, surrounds in the same tone, a tiled roof over the cornice and the
  // curved entrance gable with the shield facing Virgen del Carmen.
  function court(detail) {
    const pink = 0xeaa883, ochre = 0xe09d78, darkOchre = 0xc4825f, glassC = 0x2c3438;
    const B = 2.15, top = B + 10.2;
    for (const p of buildings) {
      const [h, f] = p;
      if (!COURT_KEYS.some(([a, b]) => abs(f[0] - a) < .05 && abs(f[1] - b) < .05)) continue;
      const ring = [];
      for (let i = 0; i < f.length; i += 2) ring.push([f[i], f[i + 1]]);
      const tall = h > 5, Y = tall ? top : B + 4.2 + max(0, G(f[0], f[1]) - B - 1);
      terrace(f, Y + .4, 0xd2c0aa);
      for (const e of edges(ring)) {
        const g0 = G(e.x, e.z), g1 = G(e.X, e.Z);
        quad(e.pt(0, g0 - .5), e.pt(e.d, g1 - .5), e.pt(e.d, g0 > Y - 3 ? Y : B + .9), e.pt(0, g0 > Y - 3 ? Y : B + .9),
          0xcfa999, e.light * .95);
        quad(e.pt(0, max(g0, B + .9)), e.pt(e.d, max(g1, B + .9)), e.pt(e.d, Y), e.pt(0, Y), pink, e.light);
        // Ochre cornice and parapet.
        quad(e.pt(0, Y - .45, .35), e.pt(e.d, Y - .45, .35), e.pt(e.d, Y, .35), e.pt(0, Y, .35), ochre, e.light);
        quad(e.pt(0, Y, .35), e.pt(e.d, Y, .35), e.pt(e.d, Y), e.pt(0, Y), ochre, 1.1);
        quad(e.pt(0, Y - .45), e.pt(e.d, Y - .45), e.pt(e.d, Y - .45, .35), e.pt(0, Y - .45, .35), darkOchre, .7);
        // Tiles all round, falling to the eaves.
        const slope = min(3, e.d * .4);
        quad(e.pt(-.3, Y, .55), e.pt(e.d + .3, Y, .55), e.pt(e.d - slope, Y + 1.5, -slope), e.pt(slope, Y + 1.5, -slope), 0xb0684a, e.light * 1.05);
        if (!tall || e.d < 2.4) continue;
        // Floor bands and quoins.
        for (const y of [B + 3.55, B + 6.85]) {
          quad(e.pt(0, y, .07), e.pt(e.d, y, .07), e.pt(e.d, y + .26, .07), e.pt(0, y + .26, .07), ochre, e.light);
          quad(e.pt(0, y + .26), e.pt(e.d, y + .26), e.pt(e.d, y + .26, .07), e.pt(0, y + .26, .07), ochre, 1.1)
        }
        for (const t of [.3, e.d - .3])
          quad(e.pt(t - .3, max(g0, B), .05), e.pt(t + .3, max(g0, B), .05), e.pt(t + .3, Y - .45, .05), e.pt(t - .3, Y - .45, .05),
            ochre, e.light * .96);
        const bays = max(1, Math.round(e.d / 3.4));
        for (let k = 0; k < bays; k++) {
          const t = e.d * (k + .5) / bays;
          for (let f = 0; f < 3; f++) {
            const y0 = B + .95 + f * 3.3, y1 = y0 + 1.75, g = G(e.x + e.u * t, e.z + e.v * t);
            if (y0 < g + .4) continue;
            quad(e.pt(t - .82, y0 - .2, .05), e.pt(t + .82, y0 - .2, .05), e.pt(t + .82, y1 + .2, .05), e.pt(t - .82, y1 + .2, .05),
              ochre, e.light);
            quad(e.pt(t - .6, y0, .07), e.pt(t + .6, y0, .07), e.pt(t + .6, y1, .07), e.pt(t - .6, y1, .07), glassC, 1);
            if (detail) {
              quad(e.pt(t - .02, y0, .08), e.pt(t + .02, y0, .08), e.pt(t + .02, y1, .08), e.pt(t - .02, y1, .08), 0xe9e4d8, 1);
              quad(e.pt(t - .95, y0 - .2, .22), e.pt(t + .95, y0 - .2, .22), e.pt(t + .95, y0 - .08, .22), e.pt(t - .95, y0 - .08, .22),
                darkOchre, 1.05);
              quad(e.pt(t - .95, y0 - .08), e.pt(t + .95, y0 - .08), e.pt(t + .95, y0 - .08, .22), e.pt(t - .95, y0 - .08, .22),
                ochre, 1.15);
              if (f === 0 && !low) for (let j = -2; j <= 2; j++)
                quad(e.pt(t + j * .27 - .02, y0, .16), e.pt(t + j * .27 + .02, y0, .16), e.pt(t + j * .27 + .02, y1, .16),
                  e.pt(t + j * .27 - .02, y1, .16), 0x2a2d2c, 1)
            }
          }
        }
      }
    }
    // Entrance pavilion on the avenue front.
    localFrame(...DOOR, () => {
      const g = B;
      box(0, g - .6, -.25, 9.4, 11.5 + .6, 1, pink);
      box(0, g - .6, .2, 10.2, .9, 1.9, 0xb9b0a3);
      box(0, g + .3, .45, 9.4, .25, 1.5, 0xc8c0b3);
      // Door, lintel, window, balcony slab.
      box(0, g + .55, .26, 2.3, 3.2, .1, 0x4f6566);
      for (let j = 0; j < 4; j++) box(-.85 + j * .57, g + .75, .32, .4, 2.8, .04, 0x5b7273);
      box(0, g + .55, .24, 3.1, 3.45, .06, ochre);
      box(0, g + 4, .3, 3.4, .32, .5, ochre);
      box(0, g + 4.4, .24, 2.1, 2.1, .06, glassC);
      box(0, g + 4.25, .24, 2.6, 2.4, .04, ochre);
      box(0, g + 6.6, .5, 3.6, .35, 1.3, ochre);
      box(0, g + 7, .24, 2.1, 2.3, .06, glassC);
      box(0, g + 6.95, .22, 2.6, 2.6, .04, ochre);
      // Curved gable: a scroll stepping down to each side, with the shield.
      const y0 = g + 10.9;
      for (let i = 0; i < 12; i++) {
        const a = -4.7 + 9.4 * i / 12, b = -4.7 + 9.4 * (i + 1) / 12;
        const h = t => 2.4 * Math.pow(cos(t / 4.7 * PI / 2), .7) + .25 * cos(t * 1.4);
        quad([a, y0, .26], [b, y0, .26], [b, y0 + h(b), .26], [a, y0 + h(a), .26], pink, 1);
        quad([a, y0 + h(a), .26], [b, y0 + h(b), .26], [b, y0 + h(b) + .28, .36], [a, y0 + h(a) + .28, .36], ochre, 1.1)
      }
      for (const s of [-1, 1]) {
        box(s * 4.75, y0 - .2, .3, .5, 1, .5, ochre);
        box(s * 4.75, y0 + .8, .3, .4, .5, .4, 0xe1c785)
      }
      box(0, y0 + .7, .3, 1.5, 1.9, .2, 0xc9b27a);
      box(0, y0 + .95, .41, 1, 1.35, .06, 0xa8322c);
      box(0, y0 + 1.35, .45, .5, .5, .05, 0xd8b23f);
      box(0, y0 - .6, .27, 6.6, .9, .08, 0xf1efe8);
      box(0, y0 - 1.05, .3, 7.2, .3, .55, ochre)
    });
    // Flags over the balcony.
    localFrame(...DOOR, () => {
      for (const [s, c] of [[-1, SPAIN], [1, ANDALUCIA]]) {
        const bx = s * 1.2, by = B + 6.9;
        quad([bx - .03, by, .5], [bx + .03, by, .5], [bx + .03 + s * .6, by + 2.2, 2.1], [bx - .03 + s * .6, by + 2.2, 2.1], 0xdedede, 1);
        for (let i = 0; i < c.length; i++) {
          const y = by + 2.15 - .9 * (i + 1) / c.length, Y = by + 2.15 - .9 * i / c.length;
          quad([bx + s * .6, y, 2.1], [bx + s * .6, Y, 2.1], [bx + s * .45, Y - .1, 3.4], [bx + s * .45, y - .1, 3.4], c[i], 1)
        }
      }
    })
  }
  site(-560, -580, detail => court(detail));
  // Steps at the door.
  add(DOOR[0], DOOR[1], () => localFrame(...DOOR, () => {
    box(0, 0, .95, 4.4, .32, 1.1, 0xcfc9bd);
    box(0, 0, 1.55, 4.8, .16, .7, 0xc4beb1)
  }));
  waterfrontLabel(...DOOR, 0, 2.15 + 10.31 - G(DOOR[0], DOOR[1]), .32, 6.3, .78, 'AUDIENCIA PROVINCIAL', '#3a3631', 'bold');

  const planted = (x, z) => inPark(x, z) || insideRing(x, z, PM_IN.flat()) || hypot(x - SC[0], z - SC[1]) < 12;
  return { park: inPark, planted, FENCE, lamps: PARK_LIGHTS, trees: parkTrees.length }
})();

export { cristina };
