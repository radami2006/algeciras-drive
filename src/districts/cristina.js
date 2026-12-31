import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, cylinder, polygon, pos, quad, tri } from '../scene/world.js';
import { fanPalm, leafQuad, palm, shrub, spray, tuft } from '../scene/vegetation.js';
import { ID, sheet, terrace } from '../scene/barrios.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame, tilePanel } from '../scene/landmarks.js';
import { tube, waterfrontLabel } from '../scene/waterfront.js';
import { urbanData } from '../data/urban.js';
import { roadWidth } from '../scene/markings.js';
import { cypress, foliageTint } from './paseo.js';
register({ get cristina() { return cristina } });

// Parque María Cristina and the blocks around it: the Edificio Plaza Mayor
// (closed eight-storey block on Capitán Ontañón), the Escuela de Arte (1971
// spiral "caracola" by Fernando Garrido Rodríguez) and the provincial court
// building on Avenida Virgen del Carmen 55. Plaza Marqués de Verboom is in verboom.js.
// Footprints come from the cadastre and OpenStreetMap (park way 22740561, its
// footways, trees, monuments and flagpoles; school way 51341341, court ways
// 1211368173 and 1312223045). Heights follow the cadastral storeys and the IGN
// surface. The park was traced again in December 2026 on the PNOA orthophoto
// (IGN, CC BY 4.0) and checked by eye in Google Street View and the panoramas
// visitors left there: kerbed beds of clipped hedge and flowers, black railings,
// brick piers on Ramón y Cajal, the chequered tiles of the glorieta. No
// photograph or texture is included. The Plaza Mayor is in plazamayor.js.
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

  const C0 = [-798.6, -493.2], RG = 16.6; // glorieta central (1929)
  const NORTH_PLAZA = [-808, -545.4], EAST_PLAZA = [-768.6, -537.2];
  const FOUNT = [-765, -494.1], BUST = [-769.7, -456.9], OVAL = [-767.4, -449.9], IRON_FOUNT = [-809.4, -444.6];
  const SOUTH_GATE = [-777.6, -388.2], EAST_GATE = [-744.6, -474.5];
  // Walks: [points, width]. Main paseo "Voluntarios de Algeciras en Bailén".
  const paseo = [[-777.8, -389.5], [-794.5, -451.7], C0];
  const pd = [paseo[1][0] - paseo[0][0], paseo[1][1] - paseo[0][1]], pl = hypot(...pd);
  const pn = [-pd[1] / pl, pd[0] / pl];
  const WALKS = [
    [paseo, 9.4],
    [[C0, [-802.4, -514], NORTH_PLAZA, [-814.3, -566.5]], 8.6],
    [[EAST_GATE, [-794.5, -451.7], [-812.6, -443]], 5],
    [[[-749.5, -508], C0, [-826.1, -486.4]], 4],
    [[C0, [-829, -517.5], [-840.1, -530.4]], 3.4],
    [[C0, EAST_PLAZA, [-776.8, -546], [-778.8, -558], [-774, -583]], 3.4],
    [[EAST_PLAZA, [-762.5, -549], [-757.4, -560.5]], 2.6],
    [[NORTH_PLAZA, [-832.5, -541.5], [-836, -553.5]], 2.8],
    [[NORTH_PLAZA, [-790.5, -537.6], EAST_PLAZA], 2.6],
    [[OVAL, [-765.6, -430.5], [-758.6, -403.5]], 3.2],
    [[[-817.4, -428.3], [-789, -431], [-748.5, -426.5]], 3],
    // Round the enclosure, a few steps inside the railings.
    [[[-778.5, -392.5], [-799.6, -382.8], [-815.2, -453], [-826.9, -486], [-840.6, -530], [-847.6, -561.8], [-814.3, -566.5]], 3.2],
    [[[-778.5, -392.5], [-759, -402.4], [-752.4, -409.5], [-747.6, -434], [-748.7, -473.6], [-753.4, -508.7], [-763.2, -576.5], [-774, -583]], 2.8]
  ];
  const PLAZAS = [[C0, RG], [NORTH_PLAZA, 7], [EAST_PLAZA, 4.4], [FOUNT, 5.6], [OVAL, 5.4], [IRON_FOUNT, 4.2]];
  const PLAY = [[-874, -594.6], [-774.6, -603.8], [-774.2, -588.4], [-811, -569.6], [-846.5, -561.6], [-862, -568.5], [-872, -567.5]];
  const PITCH = [[-773.5, -604.8], [-765.1, -605.8], [-763.6, -593.3], [-772.3, -591.9]];
  const GATES = [[SOUTH_GATE, 8], [[-799.8, -377.6], 3.6], [EAST_GATE, 5], [[-749, -508], 4], [[-791, -603.6], 3.6],
    [[-768.4, -606.5], 3.6]];

  function onWalk(x, z, pad = 0) {
    for (const [p, w] of WALKS)
      for (let i = 1; i < p.length; i++)
        if (segDist(x, z, p[i - 1], p[i]) < w / 2 + pad) return true;
    for (const [c, r] of PLAZAS)
      if (hypot(x - c[0], z - c[1]) < r + pad) return true;
    return insideRing(x, z, PLAY.flat()) && pad >= 0
  }

  // --------------------------------------------------- Plaza Mayor block --
  // Drawn in plazamayor.js; its cadastral volumes go here.
  const PM_OUT = [[-725.9, -526.1], [-633.5, -573.8], [-647.6, -665.3], [-741.9, -615.1]];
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
    if (p === HUT) return true;
    return [...COURT_KEYS, ...FACULTY].some(([a, b]) => abs(p[0] - a) < .05 && abs(p[1] - b) < .05)
  }
  // The gardeners' white hut by the southern gate, one storey, under creepers.
  const HUT = buildings.find(([, p]) => p[0] === -801.7 && p[1] === -386.8)?.[1];
  if (HUT) site(-799.9, -389.5, detail => {
    const y = G(-799.9, -389.5), a = .31;
    box(-799.9, y - .4, -389.5, 4.9, 3.3, 4.1, 0xefece4, -a);
    box(-799.9, y + 2.9, -389.5, 5.3, .16, 4.5, 0xc9c2b4, -a);
    if (detail) for (let i = 0; i < 12; i++) shrub(-799.9 + 2.3 * cos(i * .52), y + 2.7, -389.5 + 1.9 * sin(i * .52), .8, .7, detail)
  });
  const clearBefore = hub.keepClear;
  hub.keepClear = (x, z) => x > -890 && x < -735 && z > -612 && z < -370 && inPark(x, z) && (onWalk(x, z, .2) || insideRing(x, z, PLAY.flat())) || !!clearBefore?.(x, z);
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
  const ALBERO = '#c9b48b', BED = '#5a5a3b', KERB = '#a7a294';

  const LAWNS = [
    [[[-836, -512], [-818, -505], [-817, -497], [-829, -490]], '#61713c'], [[[-796, -520], [-776, -528], [-783, -508]], '#5c6a3a'],
    [[[-783, -478], [-752, -478], [-752, -466], [-790, -452]], '#5b683a'], [[[-812, -424], [-799, -424], [-795, -399], [-805, -399]], '#5f6e3c']
  ];
  // Rubber floors of the children's area, as they lie on the orthophoto.
  const SOFT = [
    [[[-848, -600], [-834, -600.5], [-834, -596.8], [-848, -595.6]], '#6d7f58'],
    [[[-816.5, -600.4], [-774.8, -603.2], [-774.4, -590.4], [-782, -590.6], [-783, -595.2], [-816.5, -592]], '#7fb3ab'],
    [[[-858, -583.4], [-816, -587.6], [-815, -579], [-833, -574.2], [-846, -571.4], [-857, -572.4]], '#7a9fb8'],
    [[[-864, -580], [-858, -580], [-856, -567], [-868, -567.4], [-869, -574]], '#7fb3a4'],
    [[[-856, -577.4], [-845, -576.8], [-845, -574.6], [-856, -575]], '#c98f56']
  ];

  function paintZone(c, detail) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    // Dark earth under the plane trees, lawns by the glorieta, albero walks.
    fillRing(c, FENCE, BED);
    for (const [r, k] of LAWNS) fillRing(c, r, k);
    for (const [p, w] of WALKS) strokeLine(c, p, w + .5, KERB);
    for (const [p, r] of PLAZAS) disc2(c, p, r + .25, KERB);
    for (const [p, w] of WALKS) strokeLine(c, p, w, ALBERO);
    for (const [p, r] of PLAZAS) disc2(c, p, r, ALBERO);
    for (const [p, w] of GATES) disc2(c, p, w * .62, ALBERO);
    // The pale floor of the glorieta and the iron drains across the main walk.
    disc2(c, C0, RG - .6, '#d8cbb0');
    for (const t of [.42, .93]) {
      const x = paseo[0][0] + pd[0] * t, z = paseo[0][1] + pd[1] * t;
      strokeLine(c, [[x - pn[0] * 4.5, z - pn[1] * 4.5], [x + pn[0] * 4.5, z + pn[1] * 4.5]], .32, '#3b3a36')
    }
    // Children's area with soft surfacing and the multi-sport court.
    fillRing(c, PLAY, '#b9a88c');
    for (const [r, k] of SOFT) fillRing(c, r, k);
    fillRing(c, PITCH, '#3f6582');
    c.strokeStyle = '#e8ece7';
    c.lineWidth = .08;
    c.beginPath();
    for (const [x, z] of PITCH) c.lineTo(x, z);
    c.closePath();
    c.stroke();
    // Paving around the Centro Documental and court of the Plaza Mayor.
    fillRing(c, DOC.map(([x, z], i) => [x + (x + 701.5) * .12, z + (z + 669.4) * .12]), '#bdb8ad');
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
    // The bark of a plane is pale, grey and green; the rest keep their brown.
    const wood = frontTint.length;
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
    if (o.pale) foliageTint(wood, .97, 1.08, 1.22);
    cluster(fork[0], o.h - o.crown * .35, fork[2], o.crown * 1.1, o.type, o.tint * 1.08, rnd, dense ? 4 : 2);
    if (o.color) foliageTint(first, ...o.color)
  }

  const SPECIES = {
    // London plane along the main walk: pale mottled limbs, light canopy.
    plane: rnd => ({ h: 21 + 6 * rnd(), fork: 7 + 3 * rnd(), r: .52 + .2 * rnd(), spread: 6 + 2 * rnd(), crown: 4,
      limbs: 5, pale: 1, bark: 1.9, type: 0, tint: 1.02, lean: .4, color: [1, 1.04, .92] }),
    // Large evergreens with dark, dense crowns (ficus, laurel, holm oak).
    evergreen: rnd => ({ h: 11 + 4 * rnd(), fork: 3 + rnd(), r: .55, spread: 5.6 + 2 * rnd(), crown: 3.9,
      limbs: 6, bark: 1.25, type: 0, tint: .74, lean: .3, color: [.86, .96, .9] }),
    // Umbrella pines over the cars of Ramón y Cajal: a flat crown on a bare trunk.
    pine: rnd => ({ h: 10.6 + rnd(), fork: 6.6, r: .3, spread: 4.6, crown: 2.5, limbs: 7, bark: 1.05, type: 0, tint: .72, lean: 1,
      color: [.84, .95, .7] }),
    shade: rnd => ({ h: 9 + 3 * rnd(), fork: 3.2, r: .3, spread: 3.6 + rnd(), crown: 3.1, limbs: 4, bark: 1.1,
      type: rnd() < .5 ? 1 : 0, tint: .95, lean: .5 }),
    flowering: rnd => ({ h: 7.5 + 2 * rnd(), fork: 2.6, r: .24, spread: 3.4, crown: 2.8, limbs: 4, bark: 1.05,
      type: 9, tint: 1.05, lean: .6, color: [1.08, .9, 1.06] })
  };

  function speciesAt(x, z) {
    const near = segDist(x, z, paseo[0], paseo[1]) < 9.5 || segDist(x, z, paseo[1], paseo[2]) < 8;
    const r = abs(sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    if (z < -599 && x < -800) return 'pine';
    if (near) return r < .16 ? 'phoenix' : 'plane';
    if (hypot(x - C0[0], z - C0[1]) < RG + 3) return r < .5 ? 'phoenix' : 'evergreen';
    if (r < .17) return 'phoenix';
    if (r < .27) return 'washingtonia';
    if (r < .35) return 'cypress';
    if (r < .55) return 'evergreen';
    if (r < .64) return 'flowering';
    if (r < .9) return 'plane';
    return 'shade'
  }

  function parkTree(x, z, kind, seed) {
    add(x, z, detail => {
      const rnd = generator(seed);
      if (kind === 'phoenix') palm(x, z, 10 + 4 * rnd());
      else if (kind === 'washingtonia') fanPalm(x, z, 14 + 4 * rnd(), rnd() * 6.28, 1.05);
      else if (kind === 'cypress') cypress(x, z, 0, 11 + 4 * rnd(), detail);
      else broadTree(x, z, SPECIES[kind](rnd), rnd, detail)
    });
    const r = { plane: .55, evergreen: .7, phoenix: .5, shade: .32, flowering: .28, pine: .3 }[kind];
    if (r) solidCircle(x, z, r)
  }

  const parkTrees = [];
  {
    const t = urbanData.points.tree || [];
    for (let i = 0; i < t.length; i += 2)
      if (inPark(t[i], t[i + 1]) && !insideRing(t[i], t[i + 1], PLAY.flat()) && !onWalk(t[i], t[i + 1], .3))
        parkTrees.push([t[i], t[i + 1]])
  }
  for (const x of [-834, -827.4, -820.6, -813.8, -807]) parkTrees.push([x, -601.6 + sin(x) * .5]);
  // Fill the gaps of the mapped canopy along the main walk and the glorieta.
  {
    const rnd = generator(1834);
    for (let t = .06; t < 1; t += .085)
      for (const s of [-1, 1]) {
        const x = paseo[0][0] + pd[0] * t + pn[0] * s * 5.6, z = paseo[0][1] + pd[1] * t + pn[1] * s * 5.6;
        if (!onWalk(x, z, .1) && !parkTrees.some(([a, b]) => hypot(a - x, b - z) < 4.5)) parkTrees.push([x + rnd() - .5, z + rnd() - .5])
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
  // Black cast-iron column on a tiled block; a lantern on the wide walks and a
  // white globe on the rest.
  function lantern(x, z, globe) {
    const dark = 0x1c2022;
    box(x, 0, z, .56, .34, .56, 0xd8d5ca);
    for (let i = 0; i < 4; i++) localFrame(x, z, i * PI / 2, () => {
      for (let k = 0; k < 6; k++) box(-.2 + (k % 3) * .2, .04 + floor(k / 3) * .14 + (k % 2) * .001, .281, .1, .13, .004, dark)
    });
    cylinder(x, z, .34, .21, .3, dark, 8);
    cylinder(x, z, .64, .13, .5, dark, 8);
    cylinder(x, z, 1.14, .075, 2.75, dark, 8);
    cylinder(x, z, 3.7, .13, .12, dark, 8);
    if (globe) { blob(x, 4.12, z, .24, .27, .24, 0xf1efe4, 8); return }
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4, b = a + PI / 2, at = (q, r, y) => [x + r * cos(q), y, z + r * sin(q)];
      quad(at(a, .16, 3.84), at(b, .16, 3.84), at(b, .28, 4.4), at(a, .28, 4.4), 0xece4c4, .95 + .08 * cos(a));
      tri(at(a, .33, 4.4), at(b, .33, 4.4), [x, 4.68, z], dark, .85 + .2 * cos(a))
    }
    blob(x, 4.74, z, .05, .07, .05, dark, 5)
  }

  // Slatted benches of pale grey steel and perforated bins, all over the park.
  function bench(x, z, a) {
    const steel = 0xb9bdbc;
    localFrame(x, z, a, () => {
      for (const u of [-.84, .84]) {
        box(u, 0, .2, .06, .44, .06, steel);
        box(u, 0, -.2, .06, .86, .06, steel);
        box(u, .56, 0, .06, .05, .48, steel)
      }
      for (let k = 0; k < 4; k++) box(0, .43, -.16 + k * .12, 1.76, .035, .085, steel);
      for (let k = 0; k < 3; k++) box(0, .54 + k * .12, -.23, 1.76, .085, .035, steel)
    })
  }

  function bin(x, z) {
    cylinder(x, z, .12, .2, .62, 0x9da3a3, 9);
    cylinder(x, z, 0, .05, .14, 0x6d7272, 5);
    cylinder(x, z, .74, .215, .04, 0x7c8282, 9)
  }

  // Kerbs along every walk, with clipped hedges and flowers behind them.
  const hedgeTop = ID.seto;
  function hedge(a, b, w, h, light = 1) {
    const d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w / 2, nz = (b[0] - a[0]) / d * w / 2;
    const ya = G(...a), yb = G(...b), P = (p, y, s) => [p[0] + nx * s, y, p[1] + nz * s], n = max(1, Math.round(d / 1.2)), seed = abs(a[0] * 7 + a[1]) % 1;
    for (const s of [-1, 1]) sheet(P(a, ya - .1, s), P(b, yb - .1, s), P(b, yb + h, s), P(a, ya + h, s), hedgeTop, n, 1, 0xffffff, light * (s > 0 ? .95 : .8), false, seed);
    sheet(P(a, ya + h, -1), P(b, yb + h, -1), P(b, yb + h, 1), P(a, ya + h, 1), hedgeTop, n, 1, 0xffffff, light * 1.12, false, seed)
  }
  {
    const tiles = new Map();
    const put = (m, fn) => {
      const k = floor(m[0] / 24) + ',' + floor(m[1] / 24);
      if (!tiles.has(k)) tiles.set(k, { m, list: [] });
      tiles.get(k).list.push(fn)
    };
    const edgeOf = (a, b, out, side, salt) => {
      const m = lerp(a, b, .5);
      const luck = abs(sin(floor(m[0] / 9) * 12.99 + floor(m[1] / 9) * 78.2 + salt * 37.7) * 43758.5) % 1;
      const off = (p, r) => [p[0] + out[0] * r, p[1] + out[1] * r];
      const roomy = !onWalk(...off(m, 1.9), 0);
      put(m, detail => {
        const h = .2, ya = G(...a), yb = G(...b), A = off(a, .2), B = off(b, .2);
        quad([a[0], ya - .1, a[1]], [b[0], yb - .1, b[1]], [b[0], yb + h, b[1]], [a[0], ya + h, a[1]], 0xb3ada0, .9);
        quad([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], [B[0], yb + h, B[1]], [A[0], ya + h, A[1]], 0xc9c3b4, 1.05);
        quad([A[0], ya - .1, A[1]], [B[0], yb - .1, B[1]], [B[0], yb + h, B[1]], [A[0], ya + h, A[1]], 0x9a9488, .8);
        if (!roomy) return;
        if (luck < .46) hedge(off(a, .75), off(b, .75), .62, .52 + .12 * luck);
        if (!detail || luck < .3 || luck > .8) return;
        // Begonias, busy lizzies and salvias in long bands.
        const kind = floor(luck * 50) % 4, back = luck < .46 ? 1.45 : .75;
        for (let t = .2; t < 1; t += low ? .5 : .28) for (const r of [0, .5]) {
          const q = off(lerp(a, b, t), back + r + .2 * sin(t * 40 + m[0])), first = frontTint.length;
          spray(q[0], G(...q) + .02, q[1], .34, .34, q[0] * 5 + r, 9, 1.05, .1);
          foliageTint(first, ...[[3, .3, 1], [3, .55, 2.6], [3.2, .4, .4], [2.6, 1.3, 2.4]][kind])
        }
      })
    };
    // Sampled every quarter of a metre so that kerbs end where walks meet,
    // then joined into pieces of up to two metres and a half.
    const along = (length, at, out, side, salt) => {
      const step = .25, n = max(1, Math.round(length / step));
      let from = -1;
      for (let j = 0; j <= n; j++) {
        const t = (j + .5) / n, m = at(t), o = out(t);
        const kept = j < n && inPark(...m) && !onWalk(m[0] + o[0] * .12, m[1] + o[1] * .12, -.02) && !insideRing(...m, PLAY.flat());
        if (kept && from < 0) from = j;
        if (from >= 0 && (!kept || j - from >= 10)) { edgeOf(at(from / n), at(j / n), out((from + j) / 2 / n), side, salt); from = kept ? j : -1 }
      }
    };
    WALKS.forEach(([p, w], k) => {
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]], d = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d;
        for (const s of [-1, 1]) {
          const o = [-v * s, u * s];
          along(d, t => [a[0] + u * d * t + o[0] * w / 2, a[1] + v * d * t + o[1] * w / 2], () => o, s, k * 2 + (s > 0 ? 1 : 0))
        }
      }
    });
    PLAZAS.forEach(([c, r], k) => along(2 * PI * r, t => [c[0] + r * cos(t * 2 * PI), c[1] + r * sin(t * 2 * PI)], t => [cos(t * 2 * PI), sin(t * 2 * PI)], 1, 50 + k));
    for (const { m, list } of tiles.values()) site(...m, detail => { for (const fn of list) fn(detail) })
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
    for (const [p, w] of WALKS.slice(0, 11)) {
      const total = pointOn(p, 0).total;
      const step = w > 8 ? 15 : w > 4 ? 19 : 24;
      for (let d = 6; d < total - 3; d += step) {
        const q = pointOn(p, d / total);
        if (hypot(q.x - C0[0], q.z - C0[1]) < RG + 2.5 || !inPark(q.x, q.z)) continue;
        const s = (k++ % 2 ? 1 : -1) * (w / 2 + .45);
        const lx = q.x - q.v * s, lz = q.z + q.u * s;
        if (PLAZAS.some(([c, r]) => hypot(lx - c[0], lz - c[1]) < r + .6)) continue;
        if (onWalk(lx, lz, -.1)) continue;
        lamps.push([lx, lz, w < 6]);
        const bx = q.x + q.v * s * (w > 8 ? 1 : 1.12) + q.u * 4.2, bz = q.z - q.u * s * (w > 8 ? 1 : 1.12) + q.v * 4.2;
        // The seat faces local +z: turn it towards the walk.
        const ba = atan2(q.v, q.u) + (s > 0 ? 0 : PI);
        add(bx, bz, detail => {
          if (detail) bench(bx, bz, ba);
          if (detail) bin(bx + q.u * 1.8, bz + q.v * 1.8)
        })
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4 + PI / 8;
      lamps.push([C0[0] + cos(a) * (RG + 1.1), C0[1] + sin(a) * (RG + 1.1)])
    }
    for (const [c, r] of [[NORTH_PLAZA, 7]])
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + PI / 4;
        lamps.push([c[0] + cos(a) * (r + .5), c[1] + sin(a) * (r + .5)])
      }
  }
  for (const [x, z, globe] of lamps) {
    add(x, z, () => lantern(x, z, globe));
    solidCircle(x, z, .22)
  }

  // ------------------------------------------------- glorieta --
  // A low wall of black and white tiles curves round its northern half.
  function chequer(a, b, y, Y, out, detail) {
    const d = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, Math.round(d / .25)), rows = max(1, Math.round((Y - y) / .25));
    const o = [(b[1] - a[1]) / d * out, -(b[0] - a[0]) / d * out];
    const at = (t, h, r = 0) => { const p = lerp(a, b, t); return [p[0] + o[0] * r, G(...p) + h, p[1] + o[1] * r] };
    quad(at(0, y - .3), at(1, y - .3), at(1, Y), at(0, Y), 0xe9e8e1, detail ? 1 : .72);
    if (detail) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2)
      quad(at(i / n, y + (Y - y) * j / rows, .012), at((i + 1) / n, y + (Y - y) * j / rows, .012), at((i + 1) / n, y + (Y - y) * (j + 1) / rows, .012),
        at(i / n, y + (Y - y) * (j + 1) / rows, .012), 0x202425, 1)
  }
  site(...C0, detail => {
    const at = (r, a) => [C0[0] + r * cos(a), C0[1] + r * sin(a)], step = PI / 32;
    for (let a = -PI * 1.02; a < PI * .02; a += step) {
      const m = at(RG, a + step / 2);
      if (WALKS.some(([p, w]) => p.some((q, i) => i && segDist(...m, p[i - 1], q) < w / 2 + .35))) continue;
      const A = at(RG, a), B = at(RG, a + step), C = at(RG + .42, a), D = at(RG + .42, a + step);
      chequer(B, A, 0, .62, 1, detail);
      chequer(C, D, 0, .62, 1, detail && !low);
      const y = G(...m) + .62;
      quad([A[0], y, A[1]], [B[0], y, B[1]], [D[0], y, D[1]], [C[0], y, C[1]], 0xb9b2a2, 1.08);
      localObstacle([...A, ...B])
    }
  });

  // --------------------------------------------------------- fountains --
  add(FOUNT[0], FOUNT[1], () => {
    const [x, z] = FOUNT, stone = 0xd8ccb2, water = 0x5f8f9a;
    cylinder(x, z, 0, 2.75, .5, stone, 24);
    cylinder(x, z, .5, 2.85, .1, 0xe6dcc6, 24);
    cylinder(x, z, .12, 2.5, .36, water, 24);
    cylinder(x, z, .1, .6, .9, stone, 12);
    cylinder(x, z, 1, .36, .6, 0xe2d7bf, 12);
    cylinder(x, z, 1.6, 1.15, .18, stone, 18);
    cylinder(x, z, 1.62, 1.04, .12, water, 18);
    cylinder(x, z, 1.78, .16, .5, 0xe2d7bf, 8)
  });
  solidCircle(FOUNT[0], FOUNT[1], 2.95);
  // The little two-tier iron fountain in its ring of bricks, west of the walk.
  add(...IRON_FOUNT, detail => {
    const [x, z] = IRON_FOUNT, iron = 0x3a3f3a, n = detail ? 26 : 12;
    for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; box(x + 1.75 * cos(a), 0, z + 1.75 * sin(a), .34, .36, .4, i % 2 ? 0x9b5a41 : 0xae6b4e, a) }
    cylinder(x, z, .02, 1.6, .16, 0x5c8790, 18);
    cylinder(x, z, .1, .3, .3, iron, 10);
    cylinder(x, z, .4, .1, .75, iron, 8);
    cylinder(x, z, 1.15, .72, .1, iron, 14);
    cylinder(x, z, 1.25, .07, .6, iron, 8);
    cylinder(x, z, 1.85, .42, .08, iron, 12);
    cylinder(x, z, 1.93, .05, .4, iron, 6);
    blob(x, 2.4, z, .1, .16, .1, iron, 6)
  });
  solidCircle(...IRON_FOUNT, 1.95);
  // The oval bed before the bust: bricks on end over a band of tiles.
  site(...OVAL, detail => {
    const n = 32, at = (a, k = 1) => [OVAL[0] + 2.9 * k * cos(a), OVAL[1] + 2 * k * sin(a)], y = G(...OVAL);
    for (let i = 0; i < n; i++) {
      const a = at((i + 1) * 2 * PI / n), b = at(i * 2 * PI / n), m = (i + .5) * 2 * PI / n;
      chequer(a, b, 0, .2, 1, detail);
      const p = at(m), t = atan2(b[1] - a[1], b[0] - a[0]);
      box(p[0], y + .2, p[1], .5, .3, .22, i % 2 ? 0x9a5840 : 0xa9674c, t);
      const c = [OVAL[0], y + .4, OVAL[1]];
      tri([a[0], y + .4, a[1]], [b[0], y + .4, b[1]], c, 0x55613a, 1)
    }
    if (detail) for (let i = 0; i < 26; i++) { const p = at(i * 2.4, .3 + .55 * ((i * 7) % 10) / 10); spray(p[0], y + .36, p[1], .5, .5, i, 1, .85, .2) }
  });
  solidCircle(...OVAL, 2.3);
  // Clay jars and stone urns that mark the corners of the beds.
  for (const [x, z, clay] of [[-776.4, -468.6, 1], [-790.8, -457.6], [-787, -444.6], [-801.4, -524.5], [-797.6, -533.8], [-815.4, -536.6], [-775, -531.4, 1], [-762.8, -532.6, 1]]) {
    if (onWalk(x, z, .1)) continue;
    add(x, z, detail => {
      const k = clay ? 0xa5613f : 0xc8bfab, n = detail ? 10 : 6;
      cylinder(x, z, 0, .3, .3, k, n);
      for (const [y, r, R, h] of [[.3, .2, .42, .35], [.65, .42, .46, .2], [.85, .46, .3, .2]]) for (let i = 0; i < n; i++) {
        const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n;
        quad([x + r * cos(a), y, z + r * sin(a)], [x + r * cos(b), y, z + r * sin(b)], [x + R * cos(b), y + h, z + R * sin(b)], [x + R * cos(a), y + h, z + R * sin(a)], k, .85 + .2 * cos(a))
      }
      shrub(x, .95, z, .55, .7, detail)
    })
  }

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
  add(BUST[0], BUST[1], () => bust(BUST[0], BUST[1], 2.6));
  solidBox(BUST[0], BUST[1], 1.3, 1.3, 2.6);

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
  // Remains of the Arab baths brought here, under the trees by the brick hut.
  site(-767, -517, () => {
    for (const [x, z, w, d, h, a] of [[-769.4, -518.6, 4.2, .6, .7, .2], [-766.6, -515.4, .6, 3.4, .5, .2], [-764.4, -519.6, 2.6, .55, .95, .3], [-770.6, -514.6, .55, 2.2, .45, .1]])
      box(x, G(x, z) - .2, z, w, h + .2, d, 0xa67a5e, a)
  });
  // Brick hut with white gables behind the railings of Capitán Ontañón.
  add(-754.6, -516.2, detail => localFrame(-754.6, -516.2, PARK_A, () => {
    const brick = 0xa2553b, white = 0xece6d9, roof = 0xb98f78, w = 2.9, l = 4.3;
    box(0, -.3, 0, w * 2, 2.9, l * 2, brick);
    for (const s of [-1, 1]) {
      tri([-w - .2, 2.6, s * l], [w + .2, 2.6, s * l], [0, 4, s * l], white, s > 0 ? 1 : .85);
      quad([-w, 2.05, s * l * 1.004], [w, 2.05, s * l * 1.004], [w, 2.6, s * l * 1.004], [-w, 2.6, s * l * 1.004], white, s > 0 ? 1 : .85);
      quad([s * (w + .35), 2.5, -l - .3], [s * (w + .35), 2.5, l + .3], [0, 4.1, l + .3], [0, 4.1, -l - .3], roof, s > 0 ? 1.05 : .88);
      for (const v of [-2.6, 0, 2.6]) box(s * w, 2.1, v, .06, .4, .8, 0x2c3233)
    }
    if (detail) for (let k = 0; k < 9; k++) for (const s of [-1, 1]) box(s * w, .1 + k * .24, 0, .03, .02, l * 2, 0xc58a70)
  }));
  solidBox(-754.6, -516.2, 6, 8.8, PARK_A);
  // Slatted pergola on brick piers over the southern gate.
  add(-780.2, -394.2, detail => localFrame(-780.2, -394.2, -.42, () => {
    const wood = 0x5f432f;
    for (const u of [-4.6, 4.6]) for (const v of [-2.2, 2.2]) box(u, 0, v, .5, 2.7, .5, 0xa2553b);
    for (const v of [-2.2, 2.2]) box(0, 2.7, v, 10.6, .24, .2, wood);
    for (let u = -5; u <= 5; u += detail ? .5 : 1.5) box(u, 2.94, 0, .1, .14, 5.8, wood)
  }));
  for (const u of [-4.6, 4.6]) for (const v of [-2.2, 2.2]) solidCircle(-780.2 + u * cos(-.42) - v * sin(-.42), -394.2 + u * sin(-.42) + v * cos(-.42), .4);

  // Children's area: the blue gazebo, the long red-roofed store and the bar.
  const KIOSK = [-864.8, -572.4];
  add(...KIOSK, () => {
    const [x, z] = KIOSK, at = (r, y, i) => [x + r * cos(i * PI / 4 + .2), y, z + r * sin(i * PI / 4 + .2)];
    for (let i = 0; i < 8; i++) {
      const p = at(3.7, 0, i);
      box(p[0], 0, p[2], .14, 2.7, .14, 0xeef0ee, i * PI / 4);
      tri(at(4.3, 2.6, i), at(4.3, 2.6, i + 1), [x, 4.5, z], 0x35459a, .85 + .25 * cos(i * PI / 4 + .6));
      quad(at(4.3, 2.35, i), at(4.3, 2.35, i + 1), at(4.3, 2.6, i + 1), at(4.3, 2.6, i), 0xf1f1ec, .9 + .1 * cos(i))
    }
  });
  for (let i = 0; i < 8; i++) solidCircle(KIOSK[0] + 3.7 * cos(i * PI / 4 + .2), KIOSK[1] + 3.7 * sin(i * PI / 4 + .2), .15);
  add(-866.8, -588.4, detail => localFrame(-866.8, -588.4, -.06, () => {
    box(0, -.3, 0, 4.4, 3.2, 13.6, 0xeeece4);
    for (const s of [-1, 1]) quad([s * 2.7, 2.7, -7.1], [s * 2.7, 2.7, 7.1], [0, 3.5, 7.1], [0, 3.5, -7.1], 0xa9583f, s > 0 ? 1.05 : .9);
    if (detail) for (const v of [-4.6, -1.4, 2, 5]) { box(2.22, 0, v, .04, 2.1, .95, 0x3a5f8c); box(2.22, 1.2, v + 1.5, .04, .7, .8, 0x35424a) }
  }));
  solidBox(-866.8, -588.4, 4.6, 13.8, -.06);
  for (const [x, z, w, d, wall, roof] of [[-797.4, -601.6, 7.4, 3.6, 0x74503d, 0x8d6350], [-782, -601.4, 11.6, 4.6, 0xe3b23f, 0xf0eee6]]) {
    add(x, z, detail => localFrame(x, z, -.1, () => {
      box(0, -.2, -.6, w, 2.9, d - 1.4, wall);
      box(0, 2.7, 0, w + .5, .16, d + .5, roof);
      box(0, 1.05, d / 2 - 1.26, w * .74, 1.1, .05, 0x232a2c);
      box(0, .98, d / 2 - 1.1, w * .78, .07, .4, 0xcfcac0);
      if (detail) for (const u of [-.5, .5]) box(u * (w - .3), 0, d / 2, .08, 2.7, .08, 0x5a5f60)
    }));
    solidBox(x, z, w, d, -.1)
  }

  // Public toilets and the park store by Ramón y Cajal.
  add(-808.9, -598.6, () => localFrame(-808.9, -598.6, -.112, () => {
    box(0, 0, 0, 5.4, 2.9, 3.6, 0xe7e1d2);
    box(0, 2.9, 0, 5.9, .25, 4.1, 0x8c7e6e);
    for (const u of [-1.4, 1.4]) box(u, .05, 1.81, .95, 2.1, .04, 0x2f5a46);
    box(0, 2.1, 1.82, .8, .4, .03, 0xdcdad2)
  }));
  solidBox(-808.9, -598.6, 5.4, 3.6, -.112);

  // The red climbing castle with its slide, the net pyramid, the big swings and
  // the spring riders.
  add(-851.6, -575.6, detail => localFrame(-851.6, -575.6, .05, () => {
    const red = 0xb8322a, steel = 0x8f9698, yellow = 0xe0b52e;
    for (const u of [-1.3, 1.3]) for (const v of [-1.3, 1.3]) box(u, 0, v, .14, 3.3, .14, red);
    box(0, 1.5, 0, 2.7, .12, 2.7, 0x7a6a58);
    for (const [u, v, w, d] of [[0, -1.3, 2.6, .06], [-1.3, 0, .06, 2.6]]) box(u, 1.62, v, w, .8, d, red);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; tri([1.95 * cos(a), 3.2, 1.95 * sin(a)], [1.95 * cos(a + PI / 2), 3.2, 1.95 * sin(a + PI / 2)], [0, 4.4, 0], red, .85 + .2 * cos(a)) }
    tube([[1.4, 1.65, 0], [3, 1.3, 0], [5, .6, 0], [6.4, .3, 0]], .36, yellow);
    if (detail) for (let k = 0; k < 5; k++) box(0, .25 + k * .28, 1.36 + .02 * k, .8, .05, .08, steel)
  }));
  solidBox(-851.6, -575.6, 2.8, 2.8, .05);
  add(-835, -578.4, detail => localFrame(-835, -578.4, 0, () => {
    cylinder(0, 0, 0, .09, 4, 0xb8322a, 8);
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3, b = a + PI / 3;
      for (const h of detail ? [0, .8, 1.6, 2.4, 3.2] : [0]) {
        const r = 2.7 * (1 - h / 4), p = [r * cos(a), h + .05, r * sin(a)], q = [r * cos(b), h + .05, r * sin(b)];
        quad(p, q, [q[0], q[1] + .05, q[2]], [p[0], p[1] + .05, p[2]], 0xb8322a)
      }
      quad([2.7 * cos(a), 0, 2.7 * sin(a)], [2.7 * cos(a) + .06, 0, 2.7 * sin(a)], [.05, 4, 0], [0, 4, 0], 0xb8322a)
    }
  }));
  add(-857, -592, () => localFrame(-857, -592, -.1, () => {
    const pale = 0xd9dcd8;
    for (const u of [-3.4, 3.4]) for (const s of [-1, 1]) quad([u - .08, 0, s * 1.5], [u + .08, 0, s * 1.5], [u + .08, 4, s * .1], [u - .08, 4, s * .1], pale, 1);
    box(0, 3.95, 0, 7.1, .14, .14, pale);
    for (const u of [-1.8, 1.8]) { box(u, .5, 0, .6, .06, .3, 0x222222); for (const s of [-.26, .26]) box(u + s, .55, 0, .025, 3.4, .025, 0x8a8f8d) }
  }));
  for (const [x, z, c] of [[-826, -580.6, 0x3f8a5b], [-844, -580.4, 0xe0b52e], [-804, -596.6, 0xb8322a], [-790, -595.4, 0x2f6fa8], [-823, -583.2, 0xb8322a]])
    add(x, z, () => { cylinder(x, z, 0, .08, .35, 0x777777, 6); blob(x, .62, z, .36, .26, .18, c, 7) });
  // Low brick wall with piers between the park and the children's area.
  for (const line of [[[-846.6, -562.2], [-818.6, -568.4]], [[-810.4, -570.4], [-774.6, -588.6]]]) {
    const [a, b] = line, d = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(d / 3), t = atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k <= n; k++) {
      const p = lerp(a, b, k / n), q = lerp(a, b, min(1, (k + 1) / n)), m = lerp(p, q, .5);
      if (WALKS[5][0].some((r, i, l) => i && segDist(...m, l[i - 1], r) < 2.6)) continue;
      site(...p, () => {
        const y = G(...p);
        box(p[0], y - .3, p[1], .46, 1.6, .46, 0xa9603f, t);
        box(p[0], y + 1.3, p[1], .56, .1, .56, 0xc99b7e, t);
        if (k < n) { box(m[0], y - .3, m[1], d / n - .4, .85, .26, 0xa2573a, t); box(m[0], y + .55, m[1], d / n - .4, .07, .34, 0xb97a5b, t); for (const h of [.8, 1.05]) box(m[0], y + h, m[1], d / n - .4, .05, .05, 0x7d3a2b, t) }
      });
      if (k < n) localObstacle([...p, ...q])
    }
  }

  // Goals of the multi-sport court.
  add(-768.6, -598.6, () => localFrame(-768.6, -598.6, -.12, () => {
    for (const v of [-5.8, 5.8]) {
      for (const u of [-1.5, 1.5]) box(u, 0, v, .08, 2, .08, 0xe8e8e2);
      box(0, 2, v, 3.08, .08, .08, 0xe8e8e2)
    }
  }));

  // ------------------------------------------------ enclosure --------
  // Black iron railings on a stone kerb towards Capitán Ontañón and on a brick
  // plinth towards Blas Infante, brick piers with rust-red bars on Ramón y Cajal
  // and the white wall behind the Fuerzas Armadas blocks.
  const BRICK = 0xa4563b, INK = 0x1b1f20, RUST = 0x7a3427;
  const fenceRuns = FENCE.map((a, i) => [a, FENCE[(i + 1) % FENCE.length], i === 0 ? 'brick' : i === 8 ? 'south' : i >= 9 ? 'wall' : 'iron']);
  const gateAt = (x, z) => GATES.find(([p, w]) => hypot(x - p[0], z - p[1]) < w / 2);
  function fencePiece(a, b, kind, detail) {
    const ga = G(...a), gb = G(...b), d = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d;
    const at = (t, y, r = 0) => [a[0] + u * t - v * r, ga + (gb - ga) * t / d + y, a[1] + v * t + u * r], turn = atan2(v, u);
    const band = (y, Y, r, k, f = 1) => { for (const s of [-1, 1]) quad(at(0, y, r * s), at(d, y, r * s), at(d, Y, r * s), at(0, Y, r * s), k, s > 0 ? f : f * .82) };
    const cap = (y, r, k) => quad(at(0, y, -r), at(d, y, -r), at(d, y, r), at(0, y, r), k, 1.08);
    if (kind === 'wall') {
      band(-.5, 2.2, .13, 0xefece3, .97);
      band(2.2, 2.3, .18, 0xf5f3ec);
      cap(2.3, .18, 0xf5f3ec);
      box(a[0], ga - .5, a[1], .36, 2.75, .36, 0xf1eee6, turn);
      return
    }
    const foot = kind === 'iron' ? .42 : .62, plinth = kind === 'iron' ? 0xb7b2a6 : BRICK, ink = kind === 'brick' ? RUST : INK;
    band(-.5, foot, .17, plinth, .95);
    band(foot, foot + .08, .21, kind === 'iron' ? 0xc4bfb2 : 0xb9714f);
    cap(foot + .08, .21, kind === 'iron' ? 0xc4bfb2 : 0xb9714f);
    const y0 = foot + .14, y1 = kind === 'brick' ? 1.95 : 2.25;
    if (!detail) { front(at(0, y0), at(d, y0), at(d, y1), at(0, y1), 64, max(1, Math.round(d / 1.1)), 1, .5); return }
    const bar = (t, y, T, Y, w = .012) => quad(at(t - w, y), at(t + w, y), at(T + w, Y), at(T - w, Y), ink);
    for (const y of kind === 'brick' ? [y0, y1 - .12] : [y0, y0 + .3, y1 - .34, y1 - .12]) quad(at(0, y), at(d, y), at(d, y + .035), at(0, y + .035), ink);
    const n = max(3, Math.round(d / (low ? .26 : .15)));
    for (let k = 1; k < n; k++) bar(k * d / n, y0, k * d / n, y1 + (k % 2 ? .06 : 0));
    // The scrolled band at the foot and the crest, drawn as crossed bars.
    if (kind !== 'brick' && !low) for (let k = 0, m = Math.round(d / .3); k < m; k++) for (const [y, h] of [[y0, .3], [y1 - .34, .22]]) {
      bar(k * d / m, y, (k + 1) * d / m, y + h, .009); bar((k + 1) * d / m, y, k * d / m, y + h, .009)
    }
  }
  function pier(x, z, a, big, kind = 'iron') {
    const g = G(x, z);
    if (kind === 'brick' || big && kind === 'south') {
      const w = big ? .72 : .5, h = big ? 2.9 : 2.25;
      box(x, g - .5, z, w, h + .5, w, BRICK, a);
      box(x, g + h, z, w + .14, .1, w + .14, 0xb9714f, a);
      box(x, g + h + .1, z, w - .06, .12, w - .06, BRICK, a);
      return
    }
    const r = big ? .12 : .055, h = big ? 3 : 2.55;
    cylinder(x, z, g - .3, r * 1.7, .9, INK, 8);
    cylinder(x, z, g + .6, r, h - .6, INK, 8);
    cylinder(x, z, g + h, r * 1.6, .06, INK, 8);
    blob(x, g + h + .14, z, r * 1.5, r * 1.8, r * 1.5, INK, 6)
  }
  for (const [a, b, kind] of fenceRuns) {
    const d = hypot(b[0] - a[0], b[1] - a[1]), steps = max(1, Math.round(d / 3.2));
    for (let k = 0; k < steps; k++) {
      const p = lerp(a, b, k / steps), q = lerp(a, b, (k + 1) / steps), m = lerp(p, q, .5);
      if (gateAt(...m)) continue;
      site(...m, detail => fencePiece(p, q, kind, detail));
      localObstacle([...p, ...q]);
      if (kind !== 'wall') site(...p, () => pier(...p, atan2(b[1] - a[1], b[0] - a[0]), false, kind))
    }
  }
  // Gate piers and open iron leaves.
  for (const [[x, z], w] of GATES) {
    let best = null;
    for (const [a, b, kind] of fenceRuns) {
      const d = segDist(x, z, a, b);
      if (!best || d < best.d) best = { d, a, b, kind }
    }
    const { a, b, kind } = best, l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l;
    const t = (x - a[0]) * u + (z - a[1]) * v, cx = a[0] + u * t, cz = a[1] + v * t;
    const ang = atan2(v, u);
    for (const s of [-1, 1]) {
      const px = cx + u * s * w / 2, pz = cz + v * s * w / 2;
      site(px, pz, detail => {
        pier(px, pz, ang, true, kind);
        if (!detail) return;
        const g = G(px, pz), nx = v, nz = -u, len = w / 2 - .3;
        const hx = px - u * s * .35, hz = pz - v * s * .35;
        const ex = hx + nx * len * .95 - u * s * len * .3, ez = hz + nz * len * .95 - v * s * len * .3;
        front([hx, g + .05, hz], [ex, g + .05, ez], [ex, g + 2.2, ez], [hx, g + 2.2, hz], 64, max(1, Math.round(len / 1.1)), 1, .5)
      });
      solidBox(px, pz, .7, .7, ang)
    }
  }
  const PARK_LIGHTS = lamps.length;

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
  // The buildings that start at these corners, looked for only once.
  const known = new Map();
  function startingAt(keys) {
    if (!known.has(keys)) known.set(keys, buildings.filter(([, f]) => f[0] < -300 && f[0] > -1000 && keys.some(([a, b]) => abs(f[0] - a) < .05 && abs(f[1] - b) < .05)));
    return known.get(keys)
  }
  function faculty(detail) {
    for (const p of startingAt(FACULTY)) {
      const [h, f] = p;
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
    for (const p of startingAt(COURT_KEYS)) {
      const [h, f] = p;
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

  const planted = (x, z) => inPark(x, z) || insideRing(x, z, pmOut) || hypot(x - SC[0], z - SC[1]) < 12;
  return { park: inPark, planted, site, edges, onWalk, PM_OUT, tree: (x, z, kind, seed = floor(x * 131 + z * 17)) => parkTree(x, z, kind, seed), bench, bin, hedge, FENCE, lamps: PARK_LIGHTS, trees: parkTrees.length }
})();

export { cristina };
