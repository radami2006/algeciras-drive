import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, col, cover, cylinder, polygon, quad, tri } from '../scene/world.js';
import { fanPalm, grove, palm, shrub } from '../scene/vegetation.js';
import { barrios, partySkin, terrace } from '../scene/barrios.js';
import { front, frontQuad, solidFaces } from '../scene/facades.js';
import { crossingNear, parked, parkingColors } from '../scene/streets.js';
import { seat } from '../scene/waterfront.js';
import { roadWidth } from '../scene/markings.js';
import { cypress } from './paseo.js';
import { roundaboutSign } from '../scene/streetlife.js';
import { lightMaterial } from '../scene/daylight.js';
register({ get principe() { return principe } });

// La Reconquista west of Plaza de la Constitución: the Las Palomas bullring
// (1969) and its stairway, the Miguelín monument, the Recinto Ferial, the
// Millennium fountain (2001, Nacho Falgueras) and the housing estates on both
// sides of Avenida Príncipe de España. Footprints and storeys come from the
// cadastre, ground plans from the IGN PNOA orthophoto and OpenStreetMap (ways
// 542328476, 656585914, 960965520, 51349386, 1306250139, 960966311). Colours
// and facade rhythm follow Wikimedia Commons and cadastre facade photographs,
// used only as references. No photograph or texture is included.
const principe = (() => {
  // A private generator: the shared sequence places the rest of the city.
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
  // Vegetation and furniture whose helpers assume ground at y = 0.
  const tree = (x, z, small = false) => add(x, z, detail => grove(x, z, small, 0, detail));
  const palmAt = (x, z, h) => add(x, z, () => palm(x, z, h));
  const cypressAt = (x, z, h) => add(x, z, detail => cypress(x, z, 0, h, detail));

  // ---------------------------------------------------------------- zone --
  // North: Calle de la Pulsera and the frontage of Virgen del Carmen. East:
  // x = -1135 on Príncipe de España (the Constitución model begins there).
  // South: Calle Maestre Santiago and Salvador Cabrera. West: the A-7.
  const ZONE = [-1135, -1185, -1212, -1215, -1306, -1245, -1424, -1262, -1470, -1262, -1510, -1240,
    -1570, -1200, -1650, -1195, -1700, -1240, -1760, -1300, -1830, -1300, -1830, -690, -1276, -690, -1135, -818
  ];
  const inZone = (x, z) => x > -1830 && x < -1135 && z > -1300 && z < -690 && insideRing(x, z, ZONE);
  const centre = p => {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) {
      x += p[i] * 2 / p.length;
      z += p[i + 1] * 2 / p.length
    }
    return [x, z]
  };

  // ---------------------------------------------------------------- signs --
  // All lettering shares one locally drawn sheet and one mesh per cell.
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 2048;
  const sc = sheet.getContext('2d');
  const slots = new Map();
  let signPos = [], signUV = [], signColor = [], signTexture, signMaterial;

  function slot(text, bg, fg, style, aspect) {
    const id = text + bg + fg + style + aspect;
    let s = slots.get(id);
    if (s !== undefined) return s;
    s = slots.size;
    slots.set(id, s);
    const x = (s % 2) * 512, y = floor(s / 2) * 64;
    if (bg) {
      sc.fillStyle = bg;
      sc.fillRect(x, y, 512, 64)
    }
    sc.fillStyle = fg;
    sc.font = style + ' 46px Arial';
    sc.textAlign = 'center';
    sc.textBaseline = 'middle';
    // The slot is 8:1; squeeze the letters so they keep their shape on the panel.
    sc.save();
    sc.translate(x + 256, y + 34);
    sc.scale(8 / aspect, 1);
    sc.fillText(text, 0, 0, 492 * aspect / 8);
    sc.restore();
    if (signTexture) signTexture.needsUpdate = true;
    return s
  }

  // Corners run bottom left, bottom right, top right, top left as read.
  function sign(a, b, c, d, text, bg = '#20394f', fg = '#f5f2e6', style = 'bold') {
    const aspect = max(1, Math.round(hypot(b[0] - a[0], b[2] - a[2]) / (d[1] - a[1]) * 2) / 2);
    const s = slot(text, bg, fg, style, aspect);
    const u = (s % 2) * .5 + .002, U = u + .496;
    const v = 1 - floor(s / 2) / 32 - .0006, V = 1 - (floor(s / 2) + 1) / 32 + .0006;
    signPos.push(...a, ...b, ...c, ...a, ...c, ...d);
    signUV.push(u, V, U, V, U, v, u, V, U, v, u, v);
    for (let i = 0; i < 18; i++) signColor.push(1)
  }

  const baseFlush = hub.flushFronts;
  hub.flushFronts = parent => {
    baseFlush(parent);
    if (!signPos.length) return;
    if (!signMaterial) {
      signTexture = new T.CanvasTexture(sheet);
      signTexture.colorSpace = T.SRGBColorSpace;
      signTexture.anisotropy = 4;
      signMaterial = new T.MeshBasicMaterial({
        map: signTexture, vertexColors: true, alphaTest: .4, side: T.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -1
      });
      lightMaterial(signMaterial, 'architecture')
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(signPos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(signUV, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(signColor, 3));
    parent.add(new T.Mesh(g, signMaterial));
    signPos = [];
    signUV = [];
    signColor = []
  };

  // ---------------------------------------------------------- ground paint --
  // Painted on the terrain tiles below the street layer, so kerbs stay on top.
  function paint(flat, color) {
    let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
    const path = new Path2D();
    for (let i = 0; i < flat.length; i += 2) {
      x = min(x, flat[i]);
      X = max(X, flat[i]);
      z = min(z, flat[i + 1]);
      Z = max(Z, flat[i + 1]);
      path.lineTo(flat[i], flat[i + 1])
    }
    path.closePath();
    cover(x, z, X, Z, 'zones', { path, color })
  }
  // An empty walk raises a tile without streets to the finer canvas.
  function sharpen(x, z, X, Z) {
    cover(x, z, X, Z, 'walks', { path: new Path2D(), kind: 0 })
  }
  function paintStrip(a, b, w, color) {
    const d = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u = (b[1] - a[1]) / d * w / 2, v = (a[0] - b[0]) / d * w / 2;
    paint([a[0] + u, a[1] + v, b[0] + u, b[1] + v, b[0] - u, b[1] - v, a[0] - u, a[1] - v], color)
  }
  function paintDisc(x, z, r, color, n = 40) {
    const p = [];
    for (let i = 0; i < n; i++) p.push(x + r * cos(i * 2 * PI / n), z + r * sin(i * 2 * PI / n));
    paint(p, color)
  }
  function paintAnnulus(x, z, r0, r1, color, from = 0, to = 2 * PI) {
    const n = Math.ceil((to - from) / .2);
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n + .004;
      paint([x + r0 * cos(a), z + r0 * sin(a), x + r1 * cos(a), z + r1 * sin(a),
        x + r1 * cos(b), z + r1 * sin(b), x + r0 * cos(b), z + r0 * sin(b)], color)
    }
  }

  // A vertical face between two plan points; base null follows the ground.
  function face(a, b, y0, y1, color, light = 1) {
    const l0 = y0 === null ? G(a[0], a[1]) - .4 : y0, l1 = y0 === null ? G(b[0], b[1]) - .4 : y0;
    quad([a[0], l0, a[1]], [b[0], l1, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], color, light)
  }
  // A wall that follows the slope, with a coping, split in short lengths.
  function wall(points, height, color, cap = 0xd8d2c2, thickness = .3, solid = true) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [X, Z] = points[i], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const n = Math.ceil(d / 4), angle = atan2(Z - z, X - x);
      if (solid) solidBox((x + X) / 2, (z + Z) / 2, d, thickness, angle);
      for (let k = 0; k < n; k++) {
        const a = [x + (X - x) * k / n, z + (Z - z) * k / n], b = [x + (X - x) * (k + 1) / n, z + (Z - z) * (k + 1) / n];
        site(a[0], a[1], () => {
          const u = -sin(angle) * thickness / 2, v = cos(angle) * thickness / 2;
          const y = G(...a) + height, Y = G(...b) + height;
          for (const s of [-1, 1]) {
            const p = [a[0] + u * s, a[1] + v * s], q = [b[0] + u * s, b[1] + v * s];
            quad([p[0], G(...a) - .4, p[1]], [q[0], G(...b) - .4, q[1]], [q[0], Y, q[1]], [p[0], y, p[1]], color,
              s > 0 ? .95 : .78)
          }
          quad([a[0] - u, y, a[1] - v], [b[0] - u, Y, b[1] - v], [b[0] + u, Y, b[1] + v], [a[0] + u, y, a[1] + v],
            cap, 1.08);
          for (const [p, Y1] of k ? [] : [[a, y]])
            quad([p[0] - u, G(...p) - .4, p[1] - v], [p[0] + u, G(...p) - .4, p[1] + v],
              [p[0] + u, Y1, p[1] + v], [p[0] - u, Y1, p[1] - v], color, .86);
          if (k === n - 1)
            quad([b[0] - u, G(...b) - .4, b[1] - v], [b[0] + u, G(...b) - .4, b[1] + v],
              [b[0] + u, Y, b[1] + v], [b[0] - u, Y, b[1] - v], color, .86)
        })
      }
    }
  }

  // ===================================================== Plaza de Toros ==
  // Ring centre, outer radius and arena from the orthophoto. The Puerta Grande
  // faces the fairground, a little north of east.
  const BX = -1749, BZ = -1019.8, R = 50.2, ARENA = 26.5, GATE = -.185;
  const BASE = 39.4, TOP = BASE + 10;
  const ringPoint = (r, a) => [BX + r * cos(a), BZ + r * sin(a)];
  const P3 = (r, a, y) => [BX + r * cos(a), y, BZ + r * sin(a)];
  const GN = [cos(GATE), sin(GATE)];
  // Local frame of the gate: u runs to the viewer's left, r is the radius.
  const gp = (u, y, r) => [BX + GN[0] * r - GN[1] * u, y, BZ + GN[1] * r + GN[0] * u];

  function ringBand(a, b, r, y0, y1, color, light) {
    quad(P3(r, a, y0), P3(r, b, y0), P3(r, b, y1), P3(r, a, y1), color, light)
  }
  function ringFlat(a, b, r0, r1, y0, y1, color, light = 1) {
    quad(P3(r0, a, y0), P3(r0, b, y0), P3(r1, b, y1), P3(r1, a, y1), color, light)
  }

  // A raised flat polygon on a wall chord: s along the chord, v upwards.
  function emblem(a, b, r, s0, y0, points, color, light) {
    const A = ringPoint(r, a), B = ringPoint(r, b), d = hypot(B[0] - A[0], B[1] - A[1]);
    const pts = points.map(([s, v]) => new T.Vector2(s, v));
    for (const f of T.ShapeUtils.triangulateShape(pts, []))
      tri(...f.map(i => {
        const t = (s0 + points[i][0]) / d;
        return [A[0] + (B[0] - A[0]) * t, y0 + points[i][1], A[1] + (B[1] - A[1]) * t]
      }), color, light)
  }
  // Own drawing of the bull reliefs that alternate with the window groups.
  const BULL = [[-1.45, 1.5], [-1.2, 1.82], [-.75, 2.02], [-.35, 1.76], [.45, 1.66], [1, 1.72], [1.42, 1.5],
    [1.52, .8], [1.38, 1.26], [1.22, 1.2], [1.3, .2], [1.08, .2], [.9, .92], [.5, .84], [.42, .2], [.2, .2],
    [.12, .86], [-.38, .9], [-.55, .2], [-.78, .2], [-.7, .98], [-.95, 1.08], [-1.3, .9], [-1.62, 1.02], [-1.5, 1.3]
  ];
  const HORN = [[-1.34, 1.66], [-1.62, 2.06], [-1.3, 1.86], [-1.12, 1.74]];

  function bullringSector(i, n, detail) {
    const a = GATE + PI / n + i * 2 * PI / n, b = a + 2 * PI / n, mid = (a + b) / 2;
    const light = .86 + .18 * sin(mid + .9);
    const chord = 2 * R * sin((b - a) / 2);
    const behindGate = abs(atan2(sin(mid - GATE), cos(mid - GATE))) < .145;
    // Ochre plinth, white drum, exposed brick belt and white attic.
    for (const [y0, y1, color] of [[null, BASE + 1.35, 0xd8a737], [BASE + 1.35, BASE + 3.45, 0xf2efe6],
        [BASE + 3.45, BASE + 8.15, 0xa45139], [BASE + 8.15, TOP, 0xf3f0e7]])
      face(ringPoint(R, a), ringPoint(R, b), y0, y1, color, light);
    face(ringPoint(R + .22, a), ringPoint(R + .22, b), TOP - .08, TOP + .3, 0xded9cb, light);
    ringFlat(a, b, R - .1, R + .22, TOP + .3, TOP + .3, 0xd8d2c2, 1.05);
    if (detail && !behindGate) {
      if (i % 2 === 0) {
        // Three tall latticed windows with white surrounds.
        for (let k = -1; k <= 1; k++) {
          const s = chord / 2 + k * 1.22;
          const frame = (w, y, h, r, color, f) => emblem(a, b, r, s - w / 2, y,
            [[0, 0], [w, 0], [w, h], [0, h]], color, f);
          frame(.72, BASE + 3.9, 3.85, R + .05, 0xeeeadf, light);
          frame(.46, BASE + 4.04, 3.56, R + .08, 0x353b3c, light);
          if (low) continue;
          frame(.05, BASE + 4.04, 3.56, R + .1, 0xd9d6c9, light);
          for (let j = 1; j < 6; j++) emblem(a, b, R + .1, s - .23, BASE + 4.04 + j * .59,
            [[0, 0], [.46, 0], [.46, .05], [0, .05]], 0xd9d6c9, light)
        }
      } else {
        emblem(a, b, R + .05, chord / 2 - 2.05, BASE + 3.9, [[0, 0], [4.1, 0], [4.1, 3.85], [0, 3.85]], 0xd9ccae, light);
        const flip = i % 4 === 1 ? 1 : -1;
        const place = pts => pts.map(([s, v]) => [s * flip, v]);
        emblem(a, b, R + .09, chord / 2, BASE + 4.65, place(BULL), 0xa9603a, light);
        emblem(a, b, R + .1, chord / 2, BASE + 4.65, place(HORN), 0x57372a, light)
      }
      // Numbered access doors in the plinth.
      if (i % 5 === 2) {
        emblem(a, b, R + .05, chord / 2 - 1.25, BASE - .1, [[0, 0], [2.5, 0], [2.5, 2.75], [0, 2.75]], 0xc8952c, light);
        emblem(a, b, R + .08, chord / 2 - 1.02, BASE - .1, [[0, 0], [2.04, 0], [2.04, 2.5], [0, 2.5]], 0x5b2a22, light);
        emblem(a, b, R + .1, chord / 2 - .035, BASE - .1, [[0, 0], [.07, 0], [.07, 2.5], [0, 2.5]], 0x2a1712, light)
      }
    }
    // The crown: one open concrete shell per bay, resting on short posts.
    const steps = detail && !low ? 8 : 4, spring = TOP + .34;
    const arch = t => [a + (b - a) * (.045 + .91 * t), spring + 1.78 * sin(PI * t)];
    for (let k = 0; k < steps; k++) {
      const [p, y] = arch(k / steps), [q, Y] = arch((k + 1) / steps);
      quad(P3(R + .2, p, y), P3(R + .2, q, Y), P3(R - 3.5, q, Y), P3(R - 3.5, p, y), 0xbdb8aa,
        .93 + .12 * sin(PI * (k + .5) / steps));
      quad(P3(R + .22, p, y - .3), P3(R + .22, q, Y - .3), P3(R + .22, q, Y), P3(R + .22, p, y), 0xcfcabd, light);
      if (detail && !low)
        quad(P3(R - 3.52, p, y - .24), P3(R - 3.52, q, Y - .24), P3(R - 3.52, q, Y), P3(R - 3.52, p, y), 0xa9a498)
    }
    for (const r of detail ? [R - .02, R - 3.3] : [R - .02])
      box(...[BX + r * cos(a), TOP - 1.2, BZ + r * sin(a)], .42, 1.62, .42, 0xc4bfb1, a);
    // Inside: stepped stone tendidos, barrera, callejón and ochre sand.
    const rows = detail && !low ? 13 : 4, r0 = 28.7, r1 = 45.8, y0 = BASE + 2.6, y1 = BASE + 8.4;
    for (let j = 0; j < rows; j++) {
      const r = r0 + (r1 - r0) * j / rows, q = r0 + (r1 - r0) * (j + 1) / rows,
        y = y0 + (y1 - y0) * j / rows, Y = y0 + (y1 - y0) * (j + 1) / rows;
      ringBand(a, b, r, y, Y, 0x777269, .9);
      ringFlat(a, b, r, q, Y, Y, j % 2 ? 0x9d978b : 0xa7a194, light * .9 + .1)
    }
    ringFlat(a, b, r1, R - .45, y1, y1, 0x8e877a);
    ringBand(a, b, R - .42, y1, TOP, 0xd9a83f, .9);
    ringBand(a, b, r0, BASE + 1.3, y0, 0xe0ae38, .95);
    ringFlat(a, b, ARENA, r0, BASE + 1.3, BASE + 1.3, 0x8a5a3c);
    ringBand(a, b, ARENA, BASE + .7, BASE + 2.15, 0x8e2b24, .98);
    ringBand(a, b, ARENA - .06, BASE + 1.04, BASE + 1.12, 0xeeeade, 1);
    ringFlat(a, b, 0, ARENA, BASE + .72, BASE + .72, 0xcc9b55);
    ringFlat(a, b, 17.2, 17.45, BASE + .735, BASE + .735, 0xe8d3a6);
    ringFlat(a, b, 19.2, 19.45, BASE + .735, BASE + .735, 0xe8d3a6);
    if (!detail || low) return;
    emblem(a, b, r0 - .05, 0, BASE + 1.55, [[1.1, .2], [1.6, 0], [2.1, .2], [2.2, .55], [2.1, .9], [1.6, 1.05],
      [1.1, .9], [1, .55]], 0x9a3429, 1);
    // Vomitorios in yellow with black rails, and radial stair aisles.
    if (i % 5 === 1) {
      const y = y0 + (y1 - y0) * .45, r = r0 + (r1 - r0) * .45;
      ringBand(a + .012, b - .012, r - .15, y, y + 1.15, 0xd9a634, 1);
      ringBand(a + .028, b - .028, r - .18, y, y + .92, 0x1d1c19, 1);
      ringBand(a + .012, b - .012, r - .3, y + .5, y + .57, 0x222220, 1)
    }
    if (i % 5 === 3)
      quad(P3(r0, a + .02, y0 + .06), P3(r0, a + .037, y0 + .06), P3(r1, a + .037, y1 + .06), P3(r1, a + .02, y1 + .06),
        0xc4beb0, 1.04);
    if (i % 4 === 0) {
      const [x, z] = ringPoint(R - 3.4, a);
      box(x, spring + .1, z, .12, 1.9, .12, 0x6f7475);
      box(x, spring + 1.9, z, .9, .42, .34, 0xe9ecea, a + PI / 2)
    }
  }

  function puertaGrande(detail) {
    const white = 0xf5f2e9, gold = 0xc99b31, top = BASE + 10.55, ground = BASE - 1.1;
    const panel = (u0, u1, y0, y1, r, color, light = 1) =>
      quad(gp(u0, y0, r), gp(u1, y0, r), gp(u1, y1, r), gp(u0, y1, r), color, light);
    panel(-8.6, -4.35, ground, top, R + 1.5, white);
    panel(4.35, 8.6, ground, top, R + 1.5, white);
    panel(-4.35, 4.35, ground, top - .1, R + 1.2, white, .98);
    for (const u of [-8.6, -4.35, 4.35, 8.6])
      quad(gp(u, ground, R - .6), gp(u, ground, R + 1.5), gp(u, top, R + 1.5), gp(u, top, R - .6), white, .8);
    for (const [u0, u1, r] of [[-8.6, -4.35, R + 1.5], [4.35, 8.6, R + 1.5], [-4.35, 4.35, R + 1.2]]) {
      quad(gp(u0, top, r), gp(u1, top, r), gp(u1, top, R - .6), gp(u0, top, R - .6), 0xd8d2c2, 1.05);
      panel(u0, u1, top - .16, top + .03, r + .04, 0xc7a05a)
    }
    // Gilded frame around the iron gate.
    panel(-3.25, 3.25, ground, BASE + 4.75, R + 1.27, gold);
    panel(-2.45, 2.45, ground, BASE + 3.95, R + 1.3, 0x191816);
    if (detail) {
      for (let u = -2.2; u <= 2.21; u += low ? .88 : .34) panel(u - .03, u + .03, ground, BASE + 3.9, R + 1.34, 0x45423c);
      for (const y of [.35, 1.6, 2.85]) panel(-2.45, 2.45, BASE + y, BASE + y + .09, R + 1.36, 0x45423c);
      // Incised courses above the door.
      for (let y = 4.95; y < 10.2; y += .47) panel(-4.33, 4.33, BASE + y, BASE + y + .035, R + 1.215, 0xcfcbbf);
      // Staggered gilded studs on the two pilaster bays.
      for (const s of [-1, 1])
        for (let j = 0; j < 9; j++)
          for (const k of j % 2 ? [0] : [-1, 1]) {
            const u = s * 6.48 + k * 1.33, y = BASE + 1.15 + j * .93;
            for (const [p, q, f] of [[[-1, -1], [1, -1], .75], [[1, -1], [1, 1], .9], [[1, 1], [-1, 1], 1.2],
                [[-1, 1], [-1, -1], 1.05]])
              tri(gp(u + p[0] * .25, y + p[1] * .25, R + 1.52), gp(u + q[0] * .25, y + q[1] * .25, R + 1.52),
                gp(u, y, R + 1.68), gold, f)
          }
    }
    // Municipal shield: crown, escutcheon and the castle.
    const shield = (points, r, color) => {
      const pts = points.map(([u, y]) => new T.Vector2(u, y));
      for (const f of T.ShapeUtils.triangulateShape(pts, []))
        tri(...f.map(i => gp(points[i][0], BASE + points[i][1], r)), color)
    };
    shield([[-1.05, 8.25], [1.05, 8.25], [1.05, 7.2], [.65, 6.75], [-.65, 6.75], [-1.05, 7.2]], R + 1.27, gold);
    shield([[-1.05, 8.3], [-1.15, 9.15], [-.6, 8.75], [-.3, 9.35], [0, 8.85], [.3, 9.35], [.6, 8.75], [1.15, 9.15],
      [1.05, 8.3]], R + 1.27, gold);
    shield([[-.6, 7.1], [.6, 7.1], [.6, 7.65], [.42, 7.65], [.42, 8.02], [.16, 8.02], [.16, 7.82], [-.16, 7.82],
      [-.16, 8.02], [-.42, 8.02], [-.42, 7.65], [-.6, 7.65]], R + 1.3, white);
    shield([[-.13, 7.1], [.13, 7.1], [.13, 7.45], [-.13, 7.45]], R + 1.33, gold);
    panel(-.78, .78, BASE + 4.8, BASE + 6.1, R + 1.3, 0xbd9029);
    sign(gp(.74, BASE + 5.55, R + 1.34), gp(-.74, BASE + 5.55, R + 1.34), gp(-.74, BASE + 5.98, R + 1.34),
      gp(.74, BASE + 5.98, R + 1.34), 'AÑO', '#bd9029', '#3f2c10');
    sign(gp(.74, BASE + 4.98, R + 1.34), gp(-.74, BASE + 4.98, R + 1.34), gp(-.74, BASE + 5.46, R + 1.34),
      gp(.74, BASE + 5.46, R + 1.34), '1969', '#bd9029', '#3f2c10');
    const [x, , z] = gp(0, 0, R + 1.62);
    box(x, BASE + 9.6, z, .09, 4.4, .09, 0x4b4b48)
  }

  site(BX, BZ, detail => {
    const n = detail && !low ? 60 : 40;
    for (let i = 0; i < n; i++) bullringSector(i, n, detail);
    puertaGrande(detail)
  });
  solidCircle(BX, BZ, R + .35);
  {
    const [x, , z] = gp(0, 0, R + .7);
    solidBox(x, z, 1.8, 17.3, GATE)
  }

  // Corrals and stables behind the ring, from the orthophoto.
  const CORRALS = [[-1811, -1070], [-1803, -1073], [-1763, -1087], [-1735, -1096], [-1718.5, -1089.5],
    [-1715.5, -1078], [-1725.5, -1076], [-1770, -1067.5], [-1793.5, -1058], [-1807, -1055]];
  site(-1760, -1075, detail => {
    const yard = 39.1, top = yard + 3.3;
    for (let i = 0; i < CORRALS.length; i++) {
      const a = CORRALS[i], b = CORRALS[(i + 1) % CORRALS.length];
      face(a, b, null, top, 0xece8dc, i % 2 ? .82 : .97);
      face(a, b, top, top + .2, 0xa44a36, 1)
    }
    if (!detail) {
      polygon(CORRALS.flat(), top - .2, 0xc6a582);
      return
    }
    polygon(CORRALS.flat(), yard + .25, 0xc3a77c);
    const roof = (x, z, w, d, color) => {
      box(x, yard, z, w, 2.75, d, 0xe6e1d3, -.33);
      box(x, yard + 2.75, z, w + .4, .28, d + .4, color, -.33)
    };
    roof(-1777, -1076.5, 25, 5.6, 0xb66a58);
    roof(-1797, -1066.5, 9, 6.5, 0xbb775f);
    roof(-1746, -1087, 10, 5, 0xb66a58);
    // Pen walls.
    for (let i = 0; i < 6; i++) {
      const x = -1795 + i * 13.5, z = -1064.5 - i * 4.55;
      box(x, yard, z, .35, 2.3, 10.5, 0xd9cfb9, -.33);
      box(x + 6.7, yard, z - 2.2 + 3, 13.6, 2.3, .35, 0xd9cfb9, -.33)
    }
  });
  localObstacle(CORRALS.flat());

  // ------------------------------------------------ terrace around the ring --
  // Brick-red paving with the pale saw teeth seen from the air.
  paintAnnulus(BX, BZ, R, 61, '#b98572');
  sharpen(BX - 62, BZ - 62, BX + 62, BZ + 62);
  for (let i = 0; i < 40; i++) {
    const a = i * PI / 20;
    paint([...ringPoint(R, a - .07), ...ringPoint(R + 7.2, a), ...ringPoint(R, a + .07)], '#c5a684')
  }
  for (let i = 0; i < 15; i++) {
    const a = .62 + i * .066;
    paintStrip(ringPoint(55.5, a), ringPoint(60.4, a), .12, '#e6ddcb')
  }
  for (let i = 0; i < 12; i++) paintStrip([-1806.5, -1030 + i * 2.6], [-1801.5, -1030 + i * 2.6], .12, '#e6ddcb');
  {
    const r = generator(1969);
    for (let i = 0; i < 15; i++) {
      const a = .65 + i * .066;
      if (r() < .45) continue;
      const [x, z] = ringPoint(57.8, a);
      parked(x, z, a + PI / 2, parkingColors[floor(r() * parkingColors.length)])
    }
    for (let i = 0; i < 11; i += 2)
      parked(-1804, -1028.7 + i * 2.6, PI / 2, parkingColors[floor(r() * parkingColors.length)])
  }
  // Parapet above the fall towards the A-7 and the road below.
  {
    const rim = [];
    for (let a = 1.75; a <= 3.55; a += .12) rim.push(ringPoint(62, a));
    wall(rim, 1.05, 0xd9b267, 0xe7dfca)
  }
  // Cedars on the terrace edge, as next to the monument.
  for (const [x, z, h] of [[-1696, -1053, 10.5], [-1693, -1058, 9], [-1699, -1064, 11], [-1704, -1070, 8.5],
      [-1694, -1008, 11.5], [-1691, -1001, 9.5], [-1696, -994, 10], [-1704, -982, 8], [-1712, -975, 9]])
    cypressAt(x, z, h);
  for (const [x, z] of [[-1698, -1088], [-1703, -1096], [-1711, -1106], [-1688, -1077], [-1681, -1068], [-1720, -1113],
      [-1686, -1010], [-1679, -1003], [-1674, -993], [-1686, -988], [-1669, -1004], [-1699, -973]])
    tree(x, z, true);

  // ------------------------------------------------- monumental staircase --
  // From the gate down to the fairground; the level follows the IGN slope.
  const ST0 = -1687.5, ST1 = -1650, SN = -1048.5, SS = -1020.5;
  const stairY = x => max(G(x, -1035), G(x, -1026), G(x, -1022)) + .08;
  {
    const rise = .17, stairs = [];
    let x = ST0, y = stairY(ST0);
    while (x < ST1) {
      let X = x + .3;
      while (X < ST1 && stairY(X) > y - rise) X += .1;
      stairs.push([x, min(X, ST1), y]);
      x = X;
      y = stairY(min(X, ST1))
    }
    // The last riser closes the flight down to the fairground.
    const last = stairs.at(-1);
    site(ST1, -1035, () => {
      for (let z = SN; z < SS; z += 4) {
        const Z = min(SS, z + 4);
        quad([ST1, G(ST1, z) - .4, z], [ST1, G(ST1, Z) - .4, Z], [ST1, last[2], Z], [ST1, last[2], z], 0xd4a532, .9)
      }
    });
    for (let k = 0; k < stairs.length; k += 8) {
      const part = stairs.slice(k, k + 8);
      site(part[0][0], -1035, detail => {
        for (const [x, X, y] of part) {
          const next = stairY(X);
          quad([x, y, SN], [X, y, SN], [X, y, SS], [x, y, SS], 0xded9cc, 1.02);
          quad([X, next - .02, SN], [X, next - .02, SS], [X, y, SS], [X, y, SN], 0xd4a532, .96);
          quad([X + .012, y - .045, SN], [X + .012, y - .045, SS], [X + .012, y, SS], [X + .012, y, SN], 0xf1ede2, 1.05);
          if (detail && !low)
            for (let z = SN + .5; z < SS; z += 1.17)
              quad([X + .014, next + .05, z], [X + .014, next + .05, z + .11], [X + .014, y - .085, z + .11],
                [X + .014, y - .085, z], 0x8d6b22, 1);
          // Yellow cheek walls closing the fill on both sides.
          for (const z of [SN, SS]) {
            quad([x, G(x, z) - .4, z], [X, G(X, z) - .4, z], [X, y + .95, z], [x, y + .95, z], 0xd7a93e, z === SS ? .95 : .76);
            quad([x, y + .95, z - .22], [X, y + .95, z - .22], [X, y + .95, z + .22], [x, y + .95, z + .22], 0xe9e2cf, 1.06)
          }
        }
      })
    }
    // Brick planters stepping diagonally down the flight, with palms.
    for (let i = 0; i < 6; i++) {
      const x = -1683 + i * 5.4, z = -1035.5 - i * 1.55, y = stairY(x - 1.9);
      site(x, z, detail => {
        box(x, y - 2.6, z, 4.3, 3.35, 3.4, 0x8d3d2b);
        box(x, y + .75, z, 4.55, .14, 3.65, 0x6f3226);
        box(x, y + .89, z, 3.9, .05, 3, 0x4c4032);
        if (detail && !low)
          for (let j = 0; j < 8; j++) box(x + 2.16, y - 2.4 + j * .39, z, .02, .03, 3.4, 0xb4806a);
        for (let j = 0; j < 3; j++) shrub(x - 1.2 + j * 1.2, y + .9, z + (j % 2 ? .7 : -.6), .85, .85, detail);
        if (i % 2 === 0) fanPalm(x, z, y + 3.1, i * 2.1, .72)
      })
    }
  }
  solidBox((ST0 + ST1) / 2, (SN + SS) / 2, ST1 - ST0 + .5, SS - SN + .6, 0);
  paint([ST1, SN - 2, -1640, SN - 2, -1640, SS + 2, ST1, SS + 2], '#8f8d88');
  for (let i = 0; i < 6; i++) {
    tree(-1683 + i * 5.8, SN - 3.6, i % 2 === 0);
    if (i < 5) tree(-1680 + i * 6, SS + 3.4, i % 2 === 1)
  }

  // ------------------------------------------ Miguelín, matador (bronze) --
  const MX = -1689.6, MZ = -1031.6;
  site(MX, MZ, detail => {
    const y = G(MX - 2.5, MZ) + .02, bronze = 0x3f423b, dark = 0x2f312c;
    const oval = (a, b, y0, h, color) => {
      const n = 24;
      for (let i = 0; i < n; i++) {
        const p = i * 2 * PI / n, q = (i + 1) * 2 * PI / n;
        quad([MX + a * cos(p), y0, MZ + b * sin(p)], [MX + a * cos(q), y0, MZ + b * sin(q)],
          [MX + a * cos(q), y0 + h, MZ + b * sin(q)], [MX + a * cos(p), y0 + h, MZ + b * sin(p)], color, .85 + .2 * sin(p + 1));
        tri([MX, y0 + h, MZ], [MX + a * cos(p), y0 + h, MZ + b * sin(p)], [MX + a * cos(q), y0 + h, MZ + b * sin(q)], color, 1.05)
      }
    };
    oval(1.85, 3.1, y - .6, 1.45, 0xd9d0b8);
    oval(1.8, 3.02, y + .85, .09, 0xd3ad45);
    const Y = y + .94;
    // The matador, south of the bull, sweeping the capote.
    for (const s of [-1, 1]) box(MX + s * .15, Y, MZ + 1.35, .17, 1, .2, bronze);
    box(MX, Y + 1, MZ + 1.35, .52, .72, .34, bronze);
    blob(MX, Y + 1.96, MZ + 1.3, .17, .2, .18, bronze, 8);
    box(MX, Y + 1.62, MZ + 1.35, .7, .14, .36, dark);
    const hand = [MX + .32, Y + 1.22, MZ + 1.02];
    const hem = [[.95, .05, .25], [.55, .02, -.35], [-.1, .06, -.55], [-.7, .12, -.15], [-.85, .3, .55]];
    for (let i = 1; i < hem.length; i++) {
      const a = hem[i - 1], b = hem[i];
      tri(hand, [MX + a[0], Y + a[1], MZ + .85 + a[2]], [MX + b[0], Y + b[1], MZ + .85 + b[2]], i % 2 ? bronze : dark, 1.04)
    }
    // The bull, head low into the cape.
    blob(MX, Y + 1.05, MZ - .85, .52, .55, 1.05, bronze, detail ? 10 : 6);
    blob(MX, Y + 1.25, MZ - .35, .46, .5, .5, bronze, 8);
    blob(MX + .02, Y + .93, MZ + .32, .27, .3, .42, dark, 8);
    for (const s of [-1, 1]) {
      for (const t of [-1.6, -.25]) box(MX + s * .3, Y, MZ + t, .17, .82, .19, dark);
      tri([MX + s * .18, Y + 1.12, MZ + .28], [MX + s * .55, Y + 1.2, MZ + .38], [MX + s * .2, Y + 1.22, MZ + .42], 0x8d7a55);
      tri([MX + s * .55, Y + 1.2, MZ + .38], [MX + s * .5, Y + 1.48, MZ + .5], [MX + s * .45, Y + 1.18, MZ + .42], 0x8d7a55)
    }
    box(MX, Y + 1.02, MZ - 1.92, .07, .5, .07, dark)
  });
  solidBox(MX, MZ, 3.8, 6.3, 0);

  // ================================================ Fuente del Milenio ==
  const FX = -1459, FZ = -1218.75, COL = [-1461.7, -1220.8];
  paintAnnulus(FX, FZ, 16.1, 20.6, '#696969');
  paintDisc(FX, FZ, 16.2, '#6f8d47', 56);
  paintAnnulus(FX, FZ, 11.3, 12.1, '#9a9a8c');
  const basinY = (x, z, h) => G(x, z) + h;
  // A vertical ribbon along a plan polyline that follows the ground.
  function ribbon(points, y0, y1, color, light = 1) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i];
      quad([a, basinY(a, b, y0), b], [c, basinY(c, d, y0), d], [c, basinY(c, d, y1), d], [a, basinY(a, b, y1), b],
        color, light * (.88 + .12 * sin(i * .35)))
    }
  }
  function band(outer, inner, y, color) {
    for (let i = 1; i < outer.length; i++) {
      const [a, b] = outer[i - 1], [c, d] = outer[i], [e, f] = inner[i], [g, h] = inner[i - 1];
      quad([a, basinY(a, b, y), b], [c, basinY(c, d, y), d], [e, basinY(e, f, y), f], [g, basinY(g, h, y), h], color, 1.04)
    }
  }
  const circle = (r, n = 48) => Array.from({ length: n + 1 }, (_, i) =>
    [FX + r * cos(i * 2 * PI / n), FZ + r * sin(i * 2 * PI / n)]);
  // The two curved walls that split the basin into three crescents.
  const curve = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [0, 1].map(k => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k])
  });
  const ARCS = [
    [[-1461.7, -1229.6], [-1455, -1219.4], [-1463, -1208.4]],
    [[-1457.4, -1229.6], [-1449, -1217.8], [-1459.6, -1208]]
  ];
  site(FX, FZ, detail => {
    const n = detail && !low ? 56 : 28;
    // Tiled floor, draped on the roundabout.
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const p = i * 2 * PI / n, q = (i + 1) * 2 * PI / n, r = 11.2 * j / 4, s = 11.2 * (j + 1) / 4;
        const at = (u, a) => [FX + u * cos(a), G(FX + u * cos(a), FZ + u * sin(a)) + .09, FZ + u * sin(a)];
        quad(at(r, p), at(s, p), at(s, q), at(r, q), 0x58a9dc, 1.02 + .05 * sin(i * 2.3 + j))
      }
    ribbon(circle(11.45, n), -.4, .82, 0xa6a69d);
    ribbon(circle(11.1, n), 0, .82, 0x2f7fd0, .95);
    band(circle(11.5, n), circle(11.05, n), .82, 0xc9c8bd);
    for (const [a, b, c] of ARCS) {
      const k = detail ? 20 : 10;
      const outer = curve(a, [b[0] + .32, b[1]], c, k), inner = curve(a, [b[0] - .32, b[1]], c, k);
      ribbon(outer, .05, 1.02, 0x2d78cc);
      ribbon(inner, .05, 1.02, 0x3a8cdc);
      band(outer, inner, 1.02, 0xf1f2ee)
    }
  });
  localObstacle(circle(11.55, 24).slice(0, 24).flat());

  // The column: blue drum base, twenty-one relief rings and a fluted finial.
  site(...COL, detail => {
    const [x, z] = COL, y = G(x, z) + .09, stone = 0xcbc6b9, shade = 0xb3ada0;
    cylinder(x, z, y - .4, .98, 1.3, 0x2b6fc0, 14);
    let h = y + .9;
    const rnd = generator(2001);
    for (let i = 0; i < 21; i++) {
      const r = .64 - i * .0065;
      cylinder(x, z, h, r, .41, i % 2 ? stone : 0xc4beb0, 14);
      cylinder(x, z, h + .41, r + .07, .075, shade, 14);
      if (detail && !low) {
        // Carved relief and the numeral facing east.
        for (let k = 0; k < 8; k++) {
          const a = .75 + k * .66 + rnd() * .2;
          box(x + r * cos(a), h + .08 + rnd() * .1, z + r * sin(a), .05, .1 + rnd() * .17, .14 + rnd() * .18, shade, a)
        }
        const digits = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV',
          'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'][i];
        let w = 0;
        for (const d of digits) w += d === 'I' ? .07 : .14;
        let p = w / 2;
        for (const d of digits) {
          const mark = (u, tilt) => {
            const at = (du, dv) => [x + r + .025, h + .11 + dv, z + u - du];
            quad(at(-.012 - tilt, 0), at(.012 - tilt, 0), at(.012 + tilt, .19), at(-.012 + tilt, .19), 0x6f695d)
          };
          if (d === 'I') { mark(p - .035, 0); p -= .07 } else {
            mark(p - .07, d === 'X' ? .045 : .022);
            mark(p - .07, d === 'X' ? -.045 : -.022);
            p -= .14
          }
        }
      }
      h += .485
    }
    cylinder(x, z, h, .72, .2, stone, 16);
    cylinder(x, z, h + .2, .4, .85, 0xd6d1c4, 12);
    if (detail)
      for (let k = 0; k < 12; k++) box(x + .405 * cos(k * PI / 6), h + .24, z + .405 * sin(k * PI / 6), .03, .76, .07, 0x928d81, k * PI / 6);
    cylinder(x, z, h + 1.05, .55, .16, stone, 16);
    if (detail)
      for (let k = 0; k < 16; k++) box(x + .46 * cos(k * PI / 8), h + 1.21, z + .46 * sin(k * PI / 8), .04, .19, .04, 0x55504a)
  });
  // Clipped balls in beds of red flowers at the four points of the lawn.
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + .12, x = FX + 13.8 * cos(a), z = FZ + 13.8 * sin(a);
    paintDisc(x, z, 1.75, '#5a4434', 14);
    site(x, z, detail => {
      const y = G(x, z), rnd = generator(31 + i);
      for (let k = 0; k < (detail && !low ? 46 : 16); k++) {
        const r = .75 + rnd() * .9, b = rnd() * 2 * PI, X = x + r * cos(b), Z = z + r * sin(b);
        box(X, G(X, Z), Z, .24, .13 + rnd() * .11, .24, k % 4 ? 0xb52a2e : 0x3f6a2c, b)
      }
      blob(x - .28, y + .52, z - .2, .66, .6, .66, 0x3d6330, detail ? 9 : 6);
      blob(x + .6, y + .34, z + .45, .42, .4, .42, 0x4a7137, detail ? 8 : 6)
    })
  }
  // Yellow kerb around the lawn.
  for (let i = 0; i < 56; i += 4) site(FX + 16.3 * cos(i * PI / 28), FZ + 16.3 * sin(i * PI / 28), () => {
    for (let k = i; k < i + 4; k++) {
      const p = k * PI / 28, q = (k + 1) * PI / 28;
      const at = (r, a, h) => [FX + r * cos(a), G(FX + r * cos(a), FZ + r * sin(a)) + h, FZ + r * sin(a)];
      quad(at(16.42, p, -.05), at(16.42, q, -.05), at(16.4, q, .17), at(16.4, p, .17), 0xe5c734, .9);
      quad(at(16.4, p, .17), at(16.4, q, .17), at(16.08, q, .18), at(16.08, p, .18), 0xefd446, 1.05)
    }
  });
  for (const a of [.55, 2.1, 3.75, 5.25]) roundaboutSign(FX + 15.2 * cos(a), FZ + 15.2 * sin(a), a - PI / 2);

  // ==================================================== Recinto Ferial ==
  paint([-1668, -1168, -1640, -1155, -1612, -1146, -1586, -1145, -1560, -1152, -1540, -1162, -1520, -1178, -1488, -1185,
    -1478, -1170, -1470, -1100, -1458, -1040, -1455, -1018, -1486, -1025, -1530, -1029, -1563, -1018, -1640, -996,
    -1655, -1000, -1656, -1045, -1666, -1085, -1692, -1120, -1704, -1140, -1735, -1172, -1796, -1256, -1782, -1277,
    -1756, -1270, -1712, -1212, -1690, -1186
  ], '#bcb6a8');
  sharpen(-1800, -1280, -1450, -995);
  // Sand lots for the casetas, between the paved avenues.
  const px = (x, y) => [x / 5 - 1720, y / 5 - 1200];
  const nw = (x, y) => [x / 6 - 1820, y / 6 - 1310];
  for (const [frame, q] of [
      [px, [600, 312, 700, 295, 722, 432, 636, 445]], [px, [743, 283, 1135, 200, 1165, 345, 772, 425]],
      [px, [345, 578, 745, 498, 778, 678, 385, 765]], [px, [785, 480, 1178, 405, 1212, 585, 822, 668]],
      [px, [402, 832, 792, 745, 825, 892, 432, 967]], [px, [838, 735, 1230, 655, 1262, 800, 868, 870]],
      [nw, [208, 298, 322, 220, 405, 335, 290, 415]], [nw, [312, 440, 428, 368, 510, 485, 395, 560]],
      [nw, [415, 590, 530, 512, 615, 630, 500, 705]], [nw, [520, 738, 640, 660, 718, 772, 600, 852]],
      [nw, [625, 885, 760, 805, 835, 915, 700, 960]]
    ]) {
    const p = [];
    for (let i = 0; i < 8; i += 2) p.push(...frame(q[i], q[i + 1]));
    paint(p, '#d3c097')
  }
  function lane(points) {
    for (let i = 1; i < points.length; i++) paintStrip(points[i - 1], points[i], 2.3, '#62806a');
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [X, Z] = points[i], d = hypot(X - x, Z - z);
      for (let t = 1; t + 1.4 < d; t += 3)
        paintStrip([x + (X - x) * t / d, z + (Z - z) * t / d], [x + (X - x) * (t + 1.4) / d, z + (Z - z) * (t + 1.4) / d],
          .14, '#e9e7dc')
    }
  }
  lane([[-1454, -1019], [-1466, -1028], [-1472, -1024], [-1500, -1029], [-1520, -1028], [-1540, -1024], [-1612, -1006],
    [-1641, -1000], [-1649, -1026], [-1654, -1048], [-1660, -1054], [-1674, -1060], [-1688, -1079], [-1698, -1093],
    [-1712, -1111], [-1730, -1120]]);
  // Trees planted along the avenues.
  for (const [x, y] of [[363, 525], [412, 548], [463, 540], [563, 478], [567, 515], [610, 465], [617, 505], [655, 455],
      [705, 445], [995, 420], [1050, 405], [1100, 400], [1155, 390], [1000, 638], [1012, 675], [1070, 668], [1100, 665],
      [1145, 615], [1195, 600], [1205, 637], [1158, 655], [910, 705], [963, 690], [620, 765], [670, 755], [700, 707]])
    tree(...px(x, y), true);
  for (let i = 0; i < 10; i++) tree(-1634 + i * 8.6, -996.5 - i * 2.5, i % 3 === 0);
  for (let i = 0; i < 7; i++) tree(-1474 + (i % 2) * 4, -1138 + i * 10.5, i % 3 === 1);
  for (const [x, y] of [[420, 240], [455, 290], [483, 322], [530, 382], [565, 432], [593, 480], [183, 238], [150, 330],
      [165, 390], [195, 437], [258, 545], [315, 565], [372, 662], [435, 795], [470, 830], [445, 870], [495, 870]])
    tree(...nw(x, y), x < 480);
  // Tall white lamp posts down the avenues.
  function mast(x, z) {
    add(x, z, detail => {
      cylinder(x, z, 0, .09, 8.4, 0xd5d8d4, 7);
      box(x, 8.4, z, .9, .08, .12, 0xcfd2ce, .3);
      for (const s of [-1, 1]) box(x + s * .46 * cos(.3), 8.18, z + s * .46 * sin(.3), .34, .24, .3, 0xeeeade, .3);
      if (detail) cylinder(x, z, 0, .16, .7, 0x6f7678, 8)
    });
    solidCircle(x, z, .18)
  }
  for (let i = 0; i < 8; i++) {
    mast(-1640 + i * 24, -1066.5 - i * 4.55);
    mast(-1640 + i * 24, -1017.5 - i * 4.7);
    if (i > 1) mast(-1640 + i * 24, -1114 - i * 4.4)
  }

  // Fenced playground with its splash pad (OSM node 12926508602).
  const PLAY = [[-1659.6, -1125], [-1600.6, -1137.4], [-1594, -1109], [-1653, -1096]];
  const playPoint = (x, y) => px(x, y);
  const quadOf = (x0, y0, x1, y1) => [...playPoint(x0, y0), ...playPoint(x1, y0 - (x1 - x0) * .205),
    ...playPoint(x1, y1 - (x1 - x0) * .205), ...playPoint(x0, y1)];
  paint(PLAY.flat(), '#d8c79c');
  paint(quadOf(322, 385, 405, 508), '#6f8f57');
  paint(quadOf(520, 335, 608, 438), '#9fa7a0');
  paint(quadOf(452, 455, 622, 488), '#b4705e');
  paint(quadOf(443, 392, 508, 452), '#3f74b4');
  for (const [x, y, color] of [[490, 467, '#c9a06a'], [572, 447, '#d8b98a']])
    paintDisc(...playPoint(x, y), 2.1, color, 16);
  for (let i = 0; i < PLAY.length; i++) {
    const a = PLAY[i], b = PLAY[(i + 1) % PLAY.length], d = hypot(b[0] - a[0], b[1] - a[1]);
    const angle = atan2(b[1] - a[1], b[0] - a[0]);
    solidBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d, .16, angle);
    site((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, detail => {
      const n = Math.ceil(d / (detail && !low ? .9 : 4));
      for (let k = 0; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
        box(x, G(x, z) - .1, z, .07, 1.2, .07, k % 7 ? 0x6e8f9a : 0x3f5f70, angle);
        if (!k) continue;
        const X = a[0] + (b[0] - a[0]) * (k - 1) / n, Z = a[1] + (b[1] - a[1]) * (k - 1) / n;
        for (const h of [.34, 1])
          quad([X, G(X, Z) + h, Z], [x, G(x, z) + h, z], [x, G(x, z) + h + .07, z], [X, G(X, Z) + h + .07, Z], 0x6e8f9a)
      }
    })
  }
  site(-1618, -1117, detail => {
    // Slide tower, swings and the aeroplane climbing frame.
    const at = (x, y) => playPoint(x, y);
    const [sx, sz] = at(548, 398), y = G(sx, sz);
    for (const u of [-1, 1])
      for (const v of [-1, 1]) box(sx + u, y, sz + v, .14, 2.6, .14, 0xd8a12f);
    box(sx, y + 1.35, sz, 2.3, .16, 2.3, 0x9a6a3c);
    for (let i = 0; i < 2; i++) tri([sx - 1.3, y + 2.6, sz - 1.3 + i * 2.6], [sx + 1.3, y + 2.6, sz - 1.3 + i * 2.6], [sx, y + 3.5, sz - 1.3 + i * 2.6], 0xb8432f);
    quad([sx - 1.3, y + 2.6, sz - 1.3], [sx, y + 3.5, sz - 1.3], [sx, y + 3.5, sz + 1.3], [sx - 1.3, y + 2.6, sz + 1.3], 0xc24a34);
    quad([sx + 1.3, y + 2.6, sz - 1.3], [sx, y + 3.5, sz - 1.3], [sx, y + 3.5, sz + 1.3], [sx + 1.3, y + 2.6, sz + 1.3], 0xa53c2b);
    quad([sx + 1.1, y + 1.42, sz - .4], [sx + 1.1, y + 1.42, sz + .4], [sx + 3.4, y + .28, sz + .4], [sx + 3.4, y + .28, sz - .4], 0x3b78b8);
    const [ax, az] = at(580, 372), Y = G(ax, az);
    box(ax, Y + .9, az, 5.2, .85, .9, 0xe5e2da, .75);
    box(ax, Y + 1.15, az, 1.1, .14, 5, 0xc23b32, .75);
    box(ax - 1.85, Y + 1.7, az - 1.7, .18, 1, .9, 0xc23b32, .75);
    box(ax, Y, az, .3, .95, .3, 0x66727a);
    if (!detail) return;
    const [bx, bz] = at(352, 440), h = G(bx, bz);
    box(bx, h + 2.35, bz, 4.2, .13, .13, 0xc9512f, -.2);
    for (const s of [-1, 1]) {
      box(bx + s * 2 * cos(-.2), h, bz + s * 2 * sin(-.2), .13, 2.4, .13, 0xc9512f);
      box(bx + s * .8 * cos(-.2), h + .55, bz + s * .8 * sin(-.2), .55, .09, .24, 0x2f4550, -.2);
      box(bx + s * .8 * cos(-.2), h + .6, bz + s * .8 * sin(-.2), .03, 1.75, .03, 0x70797d)
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = at(345 + i * 11, 492 - i * 2);
      box(x, G(x, z), z, .6, .5, .6, [0x2e6fb4, 0x3b9a68, 0xd0a23a][i % 3])
    }
    const [kx, kz] = at(416, 405), k = G(kx, kz);
    box(kx, k, kz, 3.6, 2.6, 4.4, 0xc9b495, -.2);
    box(kx, k + 2.6, kz, 4.1, .35, 4.9, 0x9d5340, -.2)
  });
  for (const [x, y] of [[300, 392], [405, 373], [508, 362], [428, 478]]) tree(...px(x, y), true);

  // ================================================== housing estates ==
  // Each family of blocks is drawn from its cadastre facade photograph.
  // Keys are footprint centroids.
  const STYLE = {
    // Mariana Pineda towers: white with olive stripes; block 3 is yellow.
    pineda: { wall: 0xece9e0, accent: 0x76855c, pattern: 'stripes', balcony: 'rail', every: 3, ground: 'base', base: 0xd9d4c6 },
    pinedaO: { wall: 0xe8b73f, accent: 0xf0ece0, pattern: 'stripes', balcony: 'rail', every: 3, ground: 'base', base: 0xd4a63c },
    mpLow: { wall: 0xebe8df, pattern: 'plain', ground: 'garage' },
    // Parque Bolonia: golden and tan towers.
    bolonia: { wall: 0xe5a52f, accent: 0xf1d488, pattern: 'bays', balcony: 'rail', every: 2, ground: 'base', base: 0xb98a3e },
    boloniaPale: { wall: 0xd9b56a, accent: 0xc49a52, pattern: 'bays', balcony: 'rail', every: 2, ground: 'base', base: 0xa89a80 },
    feria: { wall: 0xeeeee9, pattern: 'plain', balcony: 'solid', every: 4, ground: 'porch', base: 0xe4e4de },
    atenea: { wall: 0xd7d3c8, accent: 0xc3beb0, pattern: 'fins', ground: 'porch', base: 0xc9c4b5 },
    alfa: { wall: 0xe4e3de, accent: 0xc2c4c4, pattern: 'fins', ground: 'shops', base: 0xc06a38 },
    // Las Mimosas: sage cream with dark window strips.
    mimosas: { wall: 0xd8d6bc, accent: 0x55664c, pattern: 'stripes', balcony: 'solid', every: 3, ground: 'garage' },
    isla1: { wall: 0xe9b531, accent: 0xb8562e, pattern: 'core', balcony: 'solid', every: 3, ground: 'shops', base: 0x4a4e52 },
    isla2: { wall: 0xe9b426, accent: 0xc94a28, pattern: 'lattice', balcony: 'box', every: 2, ground: 'shops', base: 0xe8e6df },
    aurora9: { wall: 0xebe9e0, accent: 0xe3b33c, pattern: 'bays', balcony: 'solid', every: 3, ground: 'shops', base: 0x8c7a62 },
    // Gil de Albornoz and Fray Bartolomé.
    gilTower: { wall: 0xcf8a3f, accent: 0xefe3c8, pattern: 'slabs', balcony: 'solid', every: 2, ground: 'base', base: 0x9d6030 },
    gilWhite: { wall: 0xe6e2d8, accent: 0xbdb9ae, pattern: 'slabs', balcony: 'rail', every: 2, ground: 'base', base: 0xcfcabd },
    banded: { wall: 0xeee9dc, accent: 0xd98a5c, pattern: 'bands', balcony: 'rail', every: 3, ground: 'base', base: 0xd7a233 },
    gilCream: { wall: 0xe6c87e, accent: 0x9c3f34, pattern: 'spandrel', ground: 'flats', base: 0xd8b96c },
    gilSalmon: { wall: 0xd9925e, accent: 0xb4602f, pattern: 'spandrel', ground: 'flats', base: 0xc47d4b },
    gilGrey: { wall: 0xd9d5c2, accent: 0x9b4a44, pattern: 'spandrel', ground: 'flats', base: 0xcbc7b4 },
    fray: { wall: 0xc99a58, accent: 0xecdcb4, pattern: 'spandrel', balcony: 'solid', every: 4, ground: 'flats', base: 0xa97a3f },
    maestre: { wall: 0xeeeae0, accent: 0xd8a23e, pattern: 'bays', balcony: 'solid', every: 3, ground: 'flats', base: 0xcfc4a6 },
    // Avenida de la Guardia Civil and Virgen del Carmen.
    arcade: { wall: 0xe8ddb8, accent: 0xd8cb9e, pattern: 'plain', balcony: 'rail', every: 4, ground: 'arcade', base: 0xc7b88e },
    cuartel: { wall: 0xf0eee8, pattern: 'plain', ground: 'flats', base: 0xd9d5ca, roof: 'hip', blind: true },
    office: { wall: 0xe7e1d0, accent: 0xb3a489, pattern: 'fins', ground: 'flats', base: 0xa89c86 },
    inss: { wall: 0xbfc0bc, accent: 0xe8e8e2, pattern: 'louvres', ground: 'base', base: 0x8d8e8a },
    corner: { wall: 0xd8ad3f, accent: 0x8e3a2e, pattern: 'bays', balcony: 'solid', every: 3, ground: 'shops', base: 0xc9b98e, crown: 0x8e3a2e },
    anchor: { wall: 0xe0aa45, accent: 0xf0e4c0, pattern: 'bays', balcony: 'rail', every: 2, ground: 'shops', base: 0x6d7076 },
    // Schools.
    school: { wall: 0xd9a843, accent: 0xf0eadc, pattern: 'ribbon', ground: 'flats', base: 0xb6603f, roof: 'hip' },
    schoolFlat: { wall: 0xe8e3d4, accent: 0xd9a843, pattern: 'ribbon', ground: 'flats', base: 0xb6603f },
    // Low and mixed.
    ladera: { wall: 0xdc9f63, accent: 0xb4502f, pattern: 'house', ground: 'house', base: 0xb98a63, roof: 'gable' },
    baelo: { wall: 0xe3e4e2, accent: 0x9ea2a2, pattern: 'ribbon', ground: 'garage', base: 0x9ea2a2 },
    aurora: { wall: 0xeee6d6, accent: 0xc26b45, pattern: 'bands', balcony: 'solid', every: 2, ground: 'shops', base: 0xc26b45 },
    ochre5: { wall: 0xd9a43c, accent: 0xecd8a8, pattern: 'plain', balcony: 'rail', every: 3, ground: 'flats', base: 0xa87c33 },
    lowShop: { wall: 0xe8e2d2, pattern: 'plain', ground: 'shops', base: 0xb9b0a0 }
  };
  const NAMED = [
    [-1483, -987, 'pineda'], [-1441, -978, 'pineda'], [-1446, -932, 'pineda'], [-1519, -957, 'pinedaO'], [-1481, -947, 'pineda'],
    [-1545, -990, 'mpLow'], [-1594, -928, 'atenea'], [-1641, -951, 'feria'], [-1596, -970, 'alfa'],
    [-1632, -868, 'boloniaPale'], [-1696, -914, 'boloniaPale'], [-1670, -897, 'boloniaPale'],
    [-1737, -916, 'bolonia'], [-1720, -854, 'bolonia'], [-1719, -904, 'bolonia'], [-1736, -871, 'bolonia'], [-1712, -829, 'bolonia'],
    [-1679, -838, 'lowShop'], [-1619, -714, 'ochre5'],
    [-1554, -769, 'aurora'], [-1513, -737, 'aurora'], [-1573, -774, 'aurora'], [-1517, -749, 'aurora'],
    [-1603, -775, 'baelo'], [-1589, -748, 'baelo'],
    [-1378, -827, 'mimosas'], [-1379, -798, 'mimosas'], [-1355, -743, 'mimosas'], [-1384, -747, 'mimosas'],
    [-1433, -745, 'isla1'], [-1423, -807, 'isla2'], [-1402, -867, 'aurora9'],
    [-1496, -883, 'school'], [-1469, -875, 'schoolFlat'], [-1520, -891, 'school'], [-1534, -831, 'schoolFlat'],
    [-1579, -834, 'school'], [-1724, -764, 'schoolFlat'],
    [-1393, -1186, 'office'], [-1369, -1193, 'office'], [-1348, -1193, 'office'], [-1390, -1032, 'inss'],
    [-1424, -1192, 'corner'], [-1423, -1186, 'corner'],
    [-1253, -1120, 'cuartel'], [-1321, -1121, 'cuartel'], [-1308, -1101, 'cuartel'], [-1358, -1098, 'cuartel'], [-1375, -1089, 'cuartel'],
    [-1423, -1066, 'arcade'], [-1426, -1109, 'arcade'], [-1434, -1135, 'arcade'], [-1429, -1101, 'arcade'], [-1434, -1154, 'arcade'],
    [-1139, -1124, 'banded'], [-1157, -829, 'banded'], [-1152, -1068, 'gilTower'], [-1352, -998, 'gilWhite'],
    [-1190, -1085, 'gilGrey'], [-1197, -1067, 'gilCream'], [-1204, -1048, 'gilCream'], [-1220, -1068, 'gilGrey'],
    [-1241, -1034, 'gilSalmon'], [-1248, -1015, 'gilSalmon']
  ];

  function styleOf(x, z, floors, area) {
    for (const [a, b, s] of NAMED) if (abs(x - a) < 3.5 && abs(z - b) < 3.5) return s;
    // Terraced houses of La Ladera.
    if (x > -1420 && x < -1240 && z > -1200 && z < -1125 && floors <= 3) return 'ladera';
    if (x > -1395 && x < -1240 && z > -1145 && z < -1070) return 'cuartel';
    if (x > -1395 && z > -1110 && z < -955) return floors >= 8 ? 'gilTower' : ['gilCream', 'gilSalmon', 'gilGrey'][
      floor(abs(x * .11 + z * .07)) % 3];
    if (x > -1215 && z > -990 && z < -905) return floors >= 8 ? 'gilTower' : 'fray';
    if (x > -1215 && z > -872) return floors >= 8 ? 'banded' : 'maestre';
    if (floors >= 9) return 'gilWhite';
    if (floors <= 2) return area > 300 ? 'lowShop' : 'mpLow';
    return ['ochre5', 'maestre', 'fray', 'gilCream', 'gilGrey'][floor(abs(x * .093 + z * .061)) % 5]
  }

  // Shop positions from OpenStreetMap and the cadastre photographs, with
  // invented names: [name, x, z, board, letters].
  const SHOPS = [
    ['LA BARRA LARGA · BAR CAFÉ', -1469, -987, '#e9ddc0', '#4a2417'], ['NÁUTICA EL NORAY', -1474, -996, '#f2f1ea', '#1f4f93'],
    ['FARMACIA DEL PUENTE', -1476, -996, '#f4f3ec', '#1a7a47'], ['FARMACIA', -1720, -831, '#f4f3ec', '#1a7a47'],
    ['HELADERÍA POLO SUR', -1541, -1205, '#2b7f8c', '#fdf6e4'], ['PIZZERÍA LA LEÑA', -1442, -1167, '#c5241f', '#ffffff'],
    ['RECAMBIOS BIELA Y MANIVELA', -1440, -1150, '#1f3f86', '#ffffff'], ['ELECTRICIDAD CHISPA', -1438, -1115, '#f0efe8', '#1d3c78'],
    ['MATERIAL ELÉCTRICO VOLTIO', -1436, -1103, '#1e5c9b', '#ffffff'], ['PELUQUERÍA RIZO Y OLA', -1437, -1078, '#3a2b35', '#f4dfe4'],
    ['MUEBLES CUATRO PATAS', -1423, -798, '#f3f2ee', '#44484c'], ['papel y tinta', -1415, -806, '#f6f5f0', '#222a35'],
    ['PANADERÍA LA HOGAZA', -1536, -778, '#8a5a2b', '#fff1cf'], ['TABERNA EL TONEL', -1526, -777, '#4e1f18', '#f1dfb8'],
    ['ACADEMIA TAMESIS', -1545, -779, '#1b2f6b', '#ffffff'], ['REGISTRO DE LA PROPIEDAD', -1605, -782, '#39433f', '#eee8d6'],
    ['CAFÉ DOÑA MAREA', -1718, -821, '#6b2c4a', '#fbeadd'], ['LIBRERÍA', -1729, -842, '#24546b', '#ffffff'],
    ['ALIMENTACIÓN', -1727, -808, '#2f6b3a', '#ffffff'], ['CERVECERÍA LA ESPUMA', -1714, -862, '#7a1f1c', '#f8e6b0'],
    ['CAFÉ ENTRETANTO', -1443, -737, '#3b2a20', '#f2d9a8'], ['BANCO BAHÍA SUR', -1443, -753, '#0b2f73', '#ffffff'],
    ['Súper Rompeolas', -1507, -717, '#d9231d', '#ffffff'], ['PINTURAS BROCHA AZUL', -1498, -738, '#1d5b3b', '#ffffff'],
    ['RESTAURANTE CHINO LOTO DE JADE', -1495, -749, '#a81d1d', '#f9d66a'], ['PESCADERÍA · ALIMENTACIÓN', -1501, -729, '#1d6c8f', '#ffffff'],
    ['BAZAR MIL COSAS', -1491, -760, '#c9481f', '#fff4d0'], ['GIGANTES Y CABEZUDOS', -1515, -775, '#e7c4dd', '#5a2a63'],
    ['GIMNASIO MANCUERNA', -1298, -909, '#151515', '#f3b51b'], ['AGENCIA TRIBUTARIA', -1388, -1198, '#e9e6da', '#1c3361'],
    ['TESORERÍA DE LA SEGURIDAD SOCIAL', -1384, -1022, '#5b5e60', '#ffffff'], ['FARMACIA', -1721, -832, '#f4f3ec', '#1a7a47']
  ].filter((s, i, all) => all.findIndex(t => t[0] === s[0]) === i);

  const zoneBlocks = [];
  for (const [h, p] of buildings) {
    const [x, z] = centre(p);
    if (inZone(x, z)) zoneBlocks.push(p)
  }
  // Outward edges of a footprint, in the convention of building().
  function edgesOf(p) {
    let sum = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      sum += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    const n = Math.sign(sum), out = [];
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, x = p[i], z = p[i + 1], d = hypot(p[j] - x, p[j + 1] - z);
      if (d < .2) continue;
      const u = (p[j] - x) / d, v = (p[j + 1] - z) / d, nx = v * n, nz = -u * n;
      out.push({ x, z, d, u, v, n, nx, nz, i: i / 2, light: .8 + .24 * (v - u * .65) * n,
        pt: (t, y, r = 0) => [x + u * t + nx * r, y, z + v * t + nz * r] })
    }
    return out
  }
  // An edge is a party wall when another footprint sits just outside it.
  function exposed(e, t, self) {
    const x = e.x + e.u * t + e.nx * .7, z = e.z + e.v * t + e.nz * .7;
    for (const q of zoneBlocks) {
      if (q === self || abs(q[0] - x) > 70 || abs(q[1] - z) > 70) continue;
      if (insideRing(x, z, q)) return false
    }
    return true
  }
  function streetward(e) {
    const x = e.x + e.u * e.d / 2 + e.nx * 7, z = e.z + e.v * e.d / 2 + e.nz * 7, h = nearest(x, z);
    return !!h && h.dist < h.s.w / 2 + 7
  }

  // Each business takes the closest open frontage, preferably on a street.
  const shopsAt = new Map();
  for (const shop of SHOPS) {
    const [, x, z] = shop;
    let best = 22, hit;
    for (const p of zoneBlocks) {
      if (abs(p[0] - x) > 90 || abs(p[1] - z) > 90) continue;
      for (const e of edgesOf(p)) {
        if (e.d < 4.2) continue;
        const t = max(2.1, min(e.d - 2.1, (x - e.x) * e.u + (z - e.z) * e.v));
        const score = hypot(x - e.x - e.u * t, z - e.z - e.v * t) + (streetward(e) ? 0 : 7);
        if (score >= best || !exposed(e, t, p)) continue;
        best = score;
        hit = { p, edge: e.i, t }
      }
    }
    if (!hit) continue;
    if (!shopsAt.has(hit.p)) shopsAt.set(hit.p, []);
    const list = shopsAt.get(hit.p);
    // Neighbouring businesses sit side by side.
    let t = hit.t;
    for (let step = 0; step < 6 && list.some(o => o.edge === hit.edge && abs(o.t - t) < 4.3); step++)
      t = hit.t + (step % 2 ? -1 : 1) * 4.35 * (floor(step / 2) + 1);
    const e = edgesOf(hit.p).find(e => e.i === hit.edge);
    if (t < 2 || t > e.d - 2 || list.some(o => o.edge === hit.edge && abs(o.t - t) < 4.3)) continue;
    list.push({ edge: hit.edge, t, name: shop[0], bg: shop[3], fg: shop[4] })
  }

  // Clay tiles from the sheet of the quarters, laid down the slope from c-d to a-b.
  function tileQuad(a, b, c, d, tint, f) {
    const u = (barrios.FIRST + 48) * 128, first = hub.frontTint.length;
    const w = hypot(b[0] - a[0], b[2] - a[2]), h = hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    hub.frontQuad(a, b, c, d, hub.solidFaces, u, u + max(.3, min(66, w / 2.6)), max(.4, h / 4), 0, f * .86, f);
    const k = col(tint), t = hub.frontTint;
    for (let i = first; i < t.length; i += 3) { t[i] *= k.r; t[i + 1] *= k.g; t[i + 2] *= k.b }
  }

  // A window or balcony door from the facade sheet, without its stucco margin,
  // so the block keeps its own paint. Blinds and reflections vary per flat.
  function glazing(e, t0, t1, y0, y1, r, tall, bay, level, light) {
    const cell = tall ? 8 : 0, u0 = tall ? .12 : .205, u1 = tall ? .88 : .795, v0 = .145, v1 = tall ? .89 : .75;
    const a = e.pt(t0, y0, r), b = e.pt(t1, y0, r), c = e.pt(t1, y1, r), d = e.pt(t0, y1, r);
    const U = cell * 128 + bay;
    const flip = e.n > 0, L = U + (flip ? u1 : u0), Rr = U + (flip ? u0 : u1), B = level + v1, Tp = level + v0;
    frontQuad(a,b,c,d,solidFaces,L,Rr,B,Tp,light,light)
  }
  const panel = (e, t0, t1, y0, y1, r, color, f = 1) =>
    quad(e.pt(t0, y0, r), e.pt(t1, y0, r), e.pt(t1, y1, r), e.pt(t0, y1, r), color, e.light * f);
  // A horizontal slab with its front, underside and returns.
  function slab(e, t0, t1, y, h, depth, color) {
    panel(e, t0, t1, y, y + h, depth, color);
    quad(e.pt(t0, y + h, 0), e.pt(t1, y + h, 0), e.pt(t1, y + h, depth), e.pt(t0, y + h, depth), color, 1.08);
    quad(e.pt(t0, y, 0), e.pt(t1, y, 0), e.pt(t1, y, depth), e.pt(t0, y, depth), color, .6);
    for (const t of [t0, t1])
      quad(e.pt(t, y, 0), e.pt(t, y, depth), e.pt(t, y + h, depth), e.pt(t, y + h, 0), color, e.light * .85)
  }
  function railing(e, t0, t1, y, depth) {
    front(e.pt(t0, y, depth), e.pt(t1, y, depth), e.pt(t1, y + .95, depth), e.pt(t0, y + .95, depth), 64,
      max(1, Math.round((t1 - t0) / 1.4)), 1, e.light);
    for (const t of [t0, t1])
      front(e.pt(t, y, 0), e.pt(t, y, depth), e.pt(t, y + .95, depth), e.pt(t, y + .95, 0), 64, 1, 1, e.light)
  }
  function awning(e, t0, t1, y, depth, color) {
    quad(e.pt(t0, y, .02), e.pt(t1, y, .02), e.pt(t1, y - .42, depth), e.pt(t0, y - .42, depth), color, 1.05);
    quad(e.pt(t0, y - .42, depth), e.pt(t1, y - .42, depth), e.pt(t1, y - .62, depth), e.pt(t0, y - .62, depth), color, e.light * .9)
  }
  // Security grille over a ground-floor opening.
  function grille(e, t0, t1, y0, y1, r) {
    for (let t = t0 + .12; t < t1; t += .24) panel(e, t, t + .035, y0, y1, r, 0x34383a);
    for (const y of [y0 + .08, (y0 + y1) / 2, y1 - .1]) panel(e, t0, t1, y, y + .05, r + .005, 0x34383a)
  }

  function shopfront(e, s, gy, L0) {
    const t0 = s.t - 2.05, t1 = s.t + 2.05;
    panel(e, t0, t1, gy - .1, gy + 3.25, .05, 0x3b3d3e);
    // Glazing, a door and a lit interior suggestion.
    panel(e, t0 + .16, s.t + .55, gy + .35, gy + 2.45, .075, 0x2b3a42, 1.05);
    panel(e, t0 + .16, s.t + .55, gy + .35, gy + .95, .078, 0x6b5a48);
    for (let t = t0 + .16; t <= s.t + .56; t += 1.02) panel(e, t, t + .05, gy + .35, gy + 2.45, .085, 0xc9ccc6);
    panel(e, s.t + .72, t1 - .16, gy + .02, gy + 2.45, .075, 0x222b30);
    panel(e, s.t + 1.28, s.t + 1.33, gy + .02, gy + 2.45, .085, 0xc9ccc6);
    panel(e, s.t + .72, t1 - .16, gy + 2.45, gy + 2.53, .09, 0xc9ccc6);
    slab(e, t0 - .03, t1 + .03, gy + 2.55, .66, .16, col(s.bg).getHex());
    // The lettering reads from the pavement.
    const a = e.n > 0 ? t1 : t0, b = e.n > 0 ? t0 : t1;
    const corner = (t, y) => e.pt(t, y + L0, .175);
    sign(corner(a, gy + 2.6), corner(b, gy + 2.6), corner(b, gy + 3.16), corner(a, gy + 3.16), s.name, s.bg, s.fg)
  }

  const AWNINGS = [0x2f6a4a, 0xb4632e, 0xc7b285, 0x8d2f2a, 0x39617f, 0xd8d3c4];

  function block(h, p, detail) {
    const [cx, cz] = centre(p);
    const floors = max(1, Math.round((h - .6) / 3.05));
    let area = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      area += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    area = abs(area) / 2;
    const key_ = styleOf(cx, cz, floors, area), S = STYLE[key_];
    const rnd = generator(Math.round(cx * 31 + cz * 977) | 0);
    const L0 = elevation(p[0], p[1]);
    // Storeys rise from the mean pavement; plinths take up the slope.
    let ground = 0, low_ = Infinity;
    for (let i = 0; i < p.length; i += 2) {
      const y = G(p[i], p[i + 1]) - L0;
      ground += y * 2 / p.length;
      low_ = min(low_, y)
    }
    const top = ground + max(floors * 3.05 + .35, 3.4);
    const full = detail && !low, shops = shopsAt.get(p) || [];
    const edges = edgesOf(p);
    const roofColor = S.roof === 'hip' || S.roof === 'gable' ? 0xbb6a48 : floors > 6 ? 0xc9c6bd : [0xbf8d72, 0xc9c2b4, 0xa9a69f][floor(rnd() * 3)];
    let wallColor = S.wall;
    if (key_ === 'ladera') wallColor = [0xdc9f63, 0xe3b574, 0xcf8660, 0xe6c98f][floor(abs(cx * .19 + cz * .13)) % 4];
    const blindTone = [0xe9e6dc, 0xcdb894, 0x7d8c74][floor(rnd() * 3)];
    let flat = !(S.roof === 'gable' || S.roof === 'hip' && p.length <= 16);
    if (flat) terrace(p, top, { 0xbb6a48: 0xc08a70, 0xbf8d72: 0xcba58e, 0xc9c6bd: 0xe6e2d8, 0xc9c2b4: 0xe0d4c6 }[roofColor] || 0xc4c1ba);

    for (const e of edges) {
      const { d } = e;
      const open = d > 1.4 && exposed(e, d / 2, p);
      const gy = t => G(e.x + e.u * t, e.z + e.v * t) - L0;
      const seg = max(1, Math.ceil(d / 6));
      for (let k = 0; k < seg; k++) {
        const a = d * k / seg, b = d * (k + 1) / seg;
        quad(e.pt(a, min(gy(a), ground) - .6), e.pt(b, min(gy(b), ground) - .6), e.pt(b, top), e.pt(a, top), wallColor, e.light);
        // Painted plinth that follows the pavement.
        if (open && S.base) quad(e.pt(a, gy(a) - .3, .02), e.pt(b, gy(b) - .3, .02), e.pt(b, gy(b) + .85, .02), e.pt(a, gy(a) + .85, .02), S.base, e.light)
      }
      // Coping and shadow line at the roof.
      if (flat) {
        panel(e, -.04, d + .04, top - .12, top + .12, .09, S.accent && S.pattern !== 'stripes' ? S.accent : 0xe9e5da);
        if (detail && floors > 1) {
          panel(e, 0, d, top + .12, top + .75, .0, wallColor, .96);
          panel(e, 0, d, top + .75, top + .86, .04, 0xe4e0d4)
        }
      }
      if (S.crown) panel(e, 0, d, top - 2.6, top - .12, .04, S.crown);
      // Party walls show patches, pipes and small windows above the shops.
      if (!open && d > 2.4 && floors > 2) partySkin({ ax: e.x, az: e.z, bx: e.x + e.u * d, bz: e.z + e.v * d, d, nx: e.nx, nz: e.nz }, ground + 3, top - .12, wallColor, floors, detail);
      if (!open || d < 2.2) continue;

      const bays = max(1, Math.round(d / (key_ === 'school' || S.pattern === 'ribbon' ? 2.6 : 3.3))), w = d / bays;
      const street = d > 3.6 && streetward(e);
      // Which bays carry balconies, the same on every floor.
      const hasBalcony = Array.from({ length: bays }, (_, k) =>
        !!S.balcony && w > 2.4 && (bays === 1 ? d > 3 && e.i % S.every === 0 : (k + e.i) % S.every === 0));
      // Vertical elements of the composition.
      if (S.pattern === 'stripes')
        for (let k = e.i % 2; k < bays; k += 2)
          panel(e, k * w + w * .16, k * w + w * .84, ground + 3.1, top - .12, .015, S.accent);
      if (S.pattern === 'core' && d > 5.5) panel(e, d / 2 - 1.5, d / 2 + 1.5, ground + 3.1, top - .12, .02, S.accent);
      const lattice = S.pattern === 'lattice' && d > 7.5 || S.pattern === 'spandrel' && bays >= 3 && e.i % 3 === 0;
      const latticeBay = floor(bays / 2);
      if (S.pattern === 'lattice' && lattice) {
        panel(e, d / 2 - 1.05, d / 2 + 1.05, ground + 3.1, top - .12, .06, 0xa9522f);
        if (detail) for (let t = d / 2 - .95; t < d / 2 + 1; t += full ? .21 : .5)
          panel(e, t, t + .07, ground + 3.2, top - .25, .075, 0x6c2f1d)
      }
      if (S.pattern === 'fins' && detail)
        for (let k = 0; k <= bays; k++) {
          const t = max(.08, min(d - .08, k * w));
          panel(e, t - .11, t + .11, ground + 3.1, top - .12, .24, S.accent, 1.05);
          quad(e.pt(t + .11, ground + 3.1, 0), e.pt(t + .11, ground + 3.1, .24), e.pt(t + .11, top - .12, .24), e.pt(t + .11, top - .12, 0), S.accent, e.light * .75)
        }
      if (S.pattern === 'bays' && d > 6)
        for (let k = 1; k < bays; k += 3) panel(e, k * w + .06, k * w + .34, ground + .9, top - .12, .025, S.accent);

      // ---------------------------------------------------- upper floors --
      for (let level = 1; level < floors; level++) {
        const y = ground + level * 3.05;
        if (S.pattern === 'bands') panel(e, 0, d, y + .02, y + .9, .02, S.accent);
        if (S.pattern === 'slabs') panel(e, 0, d, y - .14, y + .16, .03, S.accent);
        if (!detail) {
          panel(e, w * .18, d - w * .18, y + .95, y + 2.3, .03, S.pattern === 'ribbon' ? 0x45525c : 0x77767a);
          if (S.balcony) panel(e, 0, d, y, y + .22, .1, 0xd9d5ca);
          continue
        }
        for (let k = 0; k < bays; k++) {
          const t = k * w + w / 2;
          const bay = e.i * 11 + k;
          if (lattice && S.pattern === 'spandrel' && k === latticeBay) {
            // Stairwell screen of pierced blocks.
            panel(e, t - .95, t + .95, y + .35, y + 2.45, .03, 0x63594b);
            const step = full ? .38 : .76;
            for (let s = -.95; s <= .96; s += step) panel(e, t + s - .06, t + s + .06, y + .35, y + 2.45, .05, 0xe7e2d3);
            for (let s = .35; s <= 2.46; s += step) panel(e, t - .95, t + .95, y + s - .05, y + s + .05, .05, 0xe7e2d3);
            continue
          }
          if (S.pattern === 'lattice' && lattice && abs(t - d / 2) < 1.9) continue;
          if (S.pattern === 'ribbon') {
            panel(e, k * w + .12, (k + 1) * w - .12, y + .92, y + 2.42, .03, 0xe7e6e0);
            glazing(e, k * w + .2, (k + 1) * w - .2, y + .98, y + 2.36, .045, false, bay, level, e.light);
            continue
          }
          const balcony = hasBalcony[k];
          if (balcony) {
            const t0 = t - min(1.5, w * .48), t1 = t + min(1.5, w * .48);
            const depth = S.balcony === 'box' ? .75 : .92;
            glazing(e, t - .95, t + .95, y + .14, y + 2.45, .03, true, bay, level, e.light);
            slab(e, t0, t1, y - .1, .2, depth, S.balcony === 'box' ? S.accent : 0xded9cd);
            if (S.balcony === 'rail') railing(e, t0, t1, y + .1, depth);
            else {
              const solid = S.balcony === 'box' ? S.accent : key_ === 'gilTower' ? 0xefe3c8 : wallColor;
              panel(e, t0, t1, y + .1, y + .98, depth, solid);
              for (const s of [t0, t1]) quad(e.pt(s, y + .1, 0), e.pt(s, y + .1, depth), e.pt(s, y + .98, depth), e.pt(s, y + .98, 0), solid, e.light * .85);
              panel(e, t0, t1, y + .98, y + 1.06, depth + .02, 0x6c6f70)
            }
            if (!full) continue;
            const r = rnd();
            if (r < .17) awning(e, t0 + .1, t1 - .1, y + 2.75, depth + .1, AWNINGS[floor(rnd() * AWNINGS.length)]);
            else if (r < .27) // Washing lines.
              for (let j = 0; j < 4; j++) panel(e, t0 + .25 + j * .55, t0 + .65 + j * .55, y + 1.05 + rnd() * .15, y + 1.62,
                depth + .08, [0xf1efe8, 0x54708f, 0xb5555a, 0x8aa08a][floor(rnd() * 4)]);
            else if (r < .36) box(...e.pt(t0 + .5, y + .1, depth * .55), .34, .5, .34, 0x4d6b35)
          } else {
            const narrow = S.pattern === 'stripes' && (k % 2) === (e.i % 2) || w < 2.7 || S.blind;
            const half = narrow ? .55 : .78;
            if (w < 1.9) continue;
            if (S.pattern === 'spandrel') panel(e, t - half - .1, t + half + .1, y + .16, y + .98, .025, S.accent);
            glazing(e, t - half, t + half, y + 1, y + 2.38, .035, false, bay, level, e.light);
            if (!full) continue;
            const r = rnd();
            if (r < .07) awning(e, t - half - .1, t + half + .1, y + 2.55, .62, AWNINGS[floor(rnd() * AWNINGS.length)]);
            else if (r < .17) { // Outside roller blind, half down.
              panel(e, t - half + .05, t + half - .05, y + 1.55 + rnd() * .4, y + 2.38, .09, blindTone)
            } else if (r < .23) {
              slab(e, t + half + .12, t + half + .82, y + .55, .5, .28, 0xe6e7e2);
              panel(e, t + half + .26, t + half + .68, y + .62, y + .98, .285, 0x8c9296)
            } else if (level === 1 && r < .55 && (S.ground === 'flats' || S.ground === 'garage'))
              grille(e, t - half, t + half, y + 1, y + 2.38, .09)
          }
        }
      }

      // ---------------------------------------------------- ground floor --
      if (floors === 1 && S.ground !== 'shops' && S.ground !== 'garage' && S.ground !== 'house') {
        for (let k = 0; k < bays; k++) {
          const t = k * w + w / 2, y = gy(t);
          if (detail && w > 2) glazing(e, t - .7, t + .7, y + 1.05, y + 2.35, .03, false, e.i * 11 + k, 0, e.light)
        }
        continue
      }
      if (!detail) {
        panel(e, .5, d - .5, ground + .4, ground + 2.4, .03, 0x55514c);
        continue
      }
      for (let k = 0; k < bays; k++) {
        const t = k * w + w / 2, y = gy(t);
        if (y > ground + 1.9 || w < 2.2 || shops.some(s => s.edge === e.i && abs(s.t - t) < 2.05 + w / 2 - .25)) continue;
        const bay = e.i * 11 + k, entry = k === floor(bays / 2) && d > 7 && (e.i % 4 === 0 || street);
        if (entry && S.ground !== 'house' && S.ground !== 'arcade') {
          // Portal with a small canopy and number plate.
          panel(e, t - 1.05, t + 1.05, y - .1, y + 2.75, .04, 0x7a746a);
          panel(e, t - .82, t + .82, y - .1, y + 2.45, .06, 0x2b3236);
          for (const s of [-.82, -.02, .78]) panel(e, t + s, t + s + .05, y - .05, y + 2.45, .075, 0x8b9092);
          panel(e, t - .82, t + .82, y + 1.95, y + 2, .08, 0x8b9092);
          slab(e, t - 1.35, t + 1.35, y + 2.8, .14, .85, 0xd9d5ca);
          continue
        }
        if (S.ground === 'garage' || S.ground === 'house' && street) {
          const half = min(1.3, w / 2 - .22);
          panel(e, t - half - .1, t + half + .1, y - .1, y + 2.52, .035, 0xd8d2c2);
          panel(e, t - half, t + half, y - .1, y + 2.4, .05, [0x4a3a30, 0x2f4a3c, 0x55585a, 0xe4e2dc][floor(rnd() * 4)]);
          if (full) for (let s = .25; s < 2.35; s += .3) panel(e, t - half, t + half, y + s, y + s + .025, .058, 0x25282a);
          continue
        }
        if (S.ground === 'shops' && (street || floors === 1)) {
          // Unnamed units stay with their shutter down.
          panel(e, k * w + .16, (k + 1) * w - .16, y - .1, y + 2.9, .035, 0xc9c5ba);
          const shutter = [0x8f9498, 0xa9aba6, 0x777d80, 0x9b3f2c][floor(rnd() * 4)];
          panel(e, k * w + .3, (k + 1) * w - .3, y - .1, y + 2.45, .05, shutter);
          if (full) for (let s = .2; s < 2.4; s += .2) panel(e, k * w + .3, (k + 1) * w - .3, y + s, y + s + .03, .058, 0x666a6c);
          if (full && rnd() < .3) awning(e, k * w + .25, (k + 1) * w - .25, y + 3, .9, AWNINGS[floor(rnd() * AWNINGS.length)]);
          continue
        }
        if (S.ground === 'porch' && street) {
          panel(e, k * w + .25, (k + 1) * w - .25, y - .1, y + 2.75, .02, 0x6e6a62);
          panel(e, k * w, k * w + .28, y - .2, y + 2.9, .4, 0xe8e5dc);
          continue
        }
        if (S.ground === 'arcade') {
          panel(e, k * w + .2, (k + 1) * w - .2, y - .1, y + 2.75, .02, 0x4b4a46);
          if (full) grille(e, k * w + .4, (k + 1) * w - .4, y - .05, y + 2.3, .045);
          continue
        }
        const half = min(.75, w / 2 - .3);
        glazing(e, t - half, t + half, y + 1.05, y + 2.35, .04, false, bay, 0, e.light);
        if (full) grille(e, t - half, t + half, y + 1.05, y + 2.35, .09)
      }
      if (S.ground === 'house' && street && floors > 1) slab(e, .1, d - .1, ground + 2.72, .16, .55, S.accent);
      if (S.ground === 'arcade' && street && d > 5) {
        // White pillars and the lattice beam in front of the shop arcade.
        for (let t = .2; t <= d; t += max(3.2, (d - .4) / max(1, Math.round((d - .4) / 3.6)))) {
          const q = e.pt(t, 0, 1.55);
          box(q[0], gy(t) - .3, q[2], .42, 4.1, .42, 0xf1efe8, atan2(e.v, e.u))
        }
        slab(e, 0, d, ground + 3.72, .24, 1.75, 0xece9e0);
        if (full) for (let t = .3; t + 1.2 < d; t += 1.35) {
          quad(e.pt(t, ground + 2.95, 1.55), e.pt(t + .09, ground + 2.95, 1.55), e.pt(t + 1.2, ground + 3.72, 1.55), e.pt(t + 1.11, ground + 3.72, 1.55), 0xf4f3ee);
          quad(e.pt(t + 1.11, ground + 2.95, 1.55), e.pt(t + 1.2, ground + 2.95, 1.55), e.pt(t + .09, ground + 3.72, 1.55), e.pt(t, ground + 3.72, 1.55), 0xf4f3ee)
        }
        if (detail) panel(e, 0, d, ground + 2.9, ground + 2.98, 1.56, 0xf4f3ee)
      }
      if (S.pattern === 'louvres' && d > 6)
        for (let t = .7; t < d - .5; t += full ? .9 : 2.2) {
          panel(e, t, t + .22, ground + 3.5, top - .7, .42, 0xecece6, 1.04);
          quad(e.pt(t + .22, ground + 3.5, 0), e.pt(t + .22, ground + 3.5, .42), e.pt(t + .22, top - .7, .42), e.pt(t + .22, top - .7, 0), 0xecece6, e.light * .72)
        }
      // Downpipes and a drying bracket break the long plain walls.
      if (full && floors > 2 && d > 5 && e.i % 3 === 1) panel(e, .35, .45, ground + .3, top - .2, .07, 0x8c8a82)
    }
    for (const s of shops) {
      const e = edges.find(e => e.i === s.edge);
      if (detail && e) shopfront(e, s, G(e.x + e.u * s.t, e.z + e.v * s.t) - L0, L0)
    }

    // ------------------------------------------------------------ roofs --
    if (!flat) {
      // Ridge along a row, across a single narrow house.
      let longest = edges[0];
      for (const e of edges) if (e.d > longest.d) longest = e;
      let ux = longest.u, uz = longest.v;
      const spread = (ax, az) => {
        let a = Infinity, b = -Infinity;
        for (let i = 0; i < p.length; i += 2) {
          const t = (p[i] - cx) * ax + (p[i + 1] - cz) * az;
          a = min(a, t);
          b = max(b, t)
        }
        return [a, b]
      };
      let along = spread(ux, uz), across = spread(-uz, ux);
      if (key_ === 'ladera' && along[1] - along[0] < (across[1] - across[0]) * 2.4) {
        [ux, uz] = [-uz, ux];
        along = spread(ux, uz);
        across = spread(-uz, ux)
      }
      const at = (t, s, y) => [cx + ux * t - uz * s, y, cz + uz * t + ux * s];
      const [a, b] = along, [c, f] = across, mid = (c + f) / 2;
      const rise = min(2.1, (f - c) * .19), o = .35;
      const ha = S.roof === 'hip' ? min((f - c) / 2, (b - a) / 3) : 0;
      tileQuad(at(a - o, c - o, top), at(b + o, c - o, top), at(b - ha + (ha ? 0 : o), mid, top + rise), at(a + ha - (ha ? 0 : o), mid, top + rise), 0xc99a80, 1.1);
      tileQuad(at(a - o, f + o, top), at(b + o, f + o, top), at(b - ha + (ha ? 0 : o), mid, top + rise), at(a + ha - (ha ? 0 : o), mid, top + rise), 0xc99a80, .96);
      for (const [t, q] of [[a, a + ha], [b, b - ha]]) {
        const out = t === a ? t - o : t + o;
        if (ha) tileQuad(at(out, c - o, top), at(out, f + o, top), at(q, mid + .01, top + rise), at(q, mid - .01, top + rise), 0xc99a80, 1.02);
        else tri(at(t, c, top), at(t, f, top), at(t, mid, top + rise), wallColor, .86)
      }
      if (detail) {
        for (const [y0, y1] of [[c - o, c - o], [f + o, f + o]])
          quad(at(a - o, y0, top - .14), at(b + o, y1, top - .14), at(b + o, y1, top), at(a - o, y0, top), 0x8d4b34, .9);
        quad(at(a, mid - .12, top + rise + .06), at(b, mid - .12, top + rise + .06), at(b, mid + .12, top + rise + .06), at(a, mid + .12, top + rise + .06), 0xcf8a66, 1.05)
      }
      if (full && key_ === 'ladera') {
        const q = at((a + b) / 2 + 1, (c + mid) / 2, top);
        box(q[0], top + rise * .25, q[2], .7, 1, .55, wallColor, atan2(uz, ux))
      }
      return
    }
    if (!detail || floors < 3) return;
    // Lift houses, stair heads, tanks and aerials.
    const units = floors >= 8 ? 2 : 1;
    for (let i = 0; i < units * 3; i++) {
      const x = cx + (rnd() - .5) * 11, z = cz + (rnd() - .5) * 11;
      if (!insideRing(x, z, p) || !insideRing(x + 2.2, z, p) || !insideRing(x - 2.2, z, p) || !insideRing(x, z + 2.2, p)) continue;
      const angle = atan2(edges[0].v, edges[0].u);
      if (i < units) {
        box(x, top, z, 3.6, 2.5, 3.2, wallColor, angle);
        box(x, top + 2.5, z, 3.9, .16, 3.5, 0xbdb6a6, angle)
      } else {
        box(x, top, z, 1.3, .9, 1, 0xd7d8d2, angle);
        box(x + .7, top, z + .7, .06, 2.6, .06, 0x5f6466);
        box(x + .7, top + 2.3, z + .7, 1.1, .04, .04, 0x5f6466, angle);
        box(x + .7, top + 2.0, z + .7, .8, .04, .04, 0x5f6466, angle)
      }
    }
  }

  const beforeZone = hub.building;
  hub.building = (h, p, detail, style) => {
    const [x, z] = centre(p);
    if (!inZone(x, z)) return beforeZone(h, p, detail, style);
    return block(h, p, detail)
  };

  // ============================================= streets and furniture ==
  const taken = [];
  const free = (x, z, r) => !taken.some(q => hypot(q[0] - x, q[1] - z) < q[2] + r);
  const take = (x, z, r) => taken.push([x, z, r]);
  // Off every carriageway by the given margin and outside every footprint.
  function clear(x, z, r) {
    const h = nearest(x, z);
    if (h && h.dist < roadWidth(h.s) / 2 + r) return false;
    for (const q of zoneBlocks) {
      if (abs(q[0] - x) > 110 || abs(q[1] - z) > 110) continue;
      if (insideRing(x, z, q) || insideRing(x + r, z, q) || insideRing(x - r, z, q) ||
          insideRing(x, z + r, q) || insideRing(x, z - r, q)) return false
    }
    return true
  }
  function plant(x, z, kind) {
    if (!clear(x, z, kind === 'small' ? .55 : .8) || !free(x, z, 1.6)) return false;
    take(x, z, 1.6);
    if (kind === 'palm') palmAt(x, z, 6.6 + abs(sin(x + z)) * 1.8);
    else tree(x, z, kind === 'small');
    solidCircle(x, z, kind === 'small' ? .2 : .32);
    return true
  }
  const plain = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const zoneSegments = segments.filter(s => inZone((s.x + s.X) / 2, (s.z + s.Z) / 2) &&
    !/Autovia|A-7/.test(plain(s.name)));
  // The closest point beside a street: position, direction and outward side.
  function kerbside(x, z, out) {
    const h = nearest(x, z);
    if (!h) return null;
    const s = h.s, d = hypot(s.X - s.x, s.Z - s.z), u = (s.X - s.x) / d, v = (s.Z - s.z) / d;
    const side = (x - h.x) * -v + (z - h.z) * u > 0 ? 1 : -1;
    const o = roadWidth(s) / 2 + out;
    return { x: h.x - v * side * o, z: h.z + u * side * o, u, v, nx: -v * side, nz: u * side }
  }

  // Bus shelters where OpenStreetMap maps one (shelter=yes).
  function shelterAt(px_, pz_) {
    let k = null;
    for (let out = 1.25; out < 4.5 && !k; out += .4) {
      const c = kerbside(px_, pz_, out);
      if (c && clear(c.x, c.z, .85) && clear(c.x + c.u * 1.6, c.z + c.v * 1.6, .7) &&
          clear(c.x - c.u * 1.6, c.z - c.v * 1.6, .7)) k = c
    }
    if (!k) return;
    const { x, z, u, v, nx, nz } = k, a = atan2(v, u);
    take(x, z, 2.4);
    solidBox(x + nx * .62, z + nz * .62, 3.7, .25, a);
    site(x, z, detail => {
      const y = G(x, z);
      const at = (t, r) => [x + u * t + nx * r, z + v * t + nz * r];
      for (const t of [-1.75, 1.75]) for (const r of [-.55, .65]) {
        const [X, Z] = at(t, r);
        box(X, G(X, Z) - .2, Z, .09, y - G(X, Z) + 2.75, .09, 0x3f4c4a, a)
      }
      box(x, y + 2.52, z, 3.95, .12, 1.75, 0x2f6d4f, a);
      const [bx, bz] = at(0, .66);
      box(bx, y + .35, bz, 3.45, 2.05, .035, 0x9fb9be, a);
      if (!detail) return;
      box(bx, y + 2.4, bz, 3.45, .07, .07, 0x3f4c4a, a);
      const [sx, sz] = at(-.45, .38);
      box(sx, y + .43, sz, 2.2, .07, .38, 0x8d9698, a);
      const [ax, az] = at(1.35, .6);
      box(ax, y + .55, az, .72, 1.7, .09, 0xe8e6dc, a)
    })
  }
  for (const [x, z] of [[-1441, -784], [-1455, -809], [-1337, -1223], [-1150, -1108], [-1765, -938]]) shelterAt(x, z);

  // Sets of the four municipal containers.
  function binsAt(px_, pz_) {
    let k = null;
    for (let out = .75; out < 3.6 && !k; out += .4) {
      const c = kerbside(px_, pz_, out);
      if (c && clear(c.x, c.z, .5) && clear(c.x + c.u * 2.4, c.z + c.v * 2.4, .45) &&
          clear(c.x - c.u * 2.4, c.z - c.v * 2.4, .45) && free(c.x, c.z, 2.7)) k = c
    }
    if (!k) return;
    const { x, z, u, v } = k, a = atan2(v, u);
    take(x, z, 2.7);
    solidBox(x, z, 5.2, .95, a);
    site(x, z, detail => {
      const lids = [0x5c6163, 0xe2b720, 0x2c5fae, 0x2f7d46];
      for (let i = 0; i < 4; i++) {
        const t = (i - 1.5) * 1.32, X = x + u * t, Z = z + v * t, y = G(X, Z);
        // Tapered tub on wheels, rolled lid, lifting pins and the coloured slot.
        const at = (p, h, q) => [X + u * p - v * q, y + h, Z + v * p + u * q];
        const tub = i ? 0x7d8485 : 0x5f6769, w0 = .5, w1 = .6, d0 = .34, d1 = .45;
        for (const q of [1, -1]) {
          quad(at(-w0 * q, .1, d0 * q), at(w0 * q, .1, d0 * q), at(w1 * q, 1.12, d1 * q), at(-w1 * q, 1.12, d1 * q), tub, q > 0 ? 1 : .86);
          quad(at(w0 * q, .1, d0 * q), at(w0 * q, .1, -d0 * q), at(w1 * q, 1.12, -d1 * q), at(w1 * q, 1.12, d1 * q), tub, .92);
          quad(at(-.62 * q, 1.1, .5 * q), at(.62 * q, 1.1, .5 * q), at(.6 * q, 1.3, .27 * q), at(-.6 * q, 1.3, .27 * q), lids[i], q > 0 ? 1 : .85);
          quad(at(.62 * q, 1.1, .5 * q), at(.62 * q, 1.1, -.5 * q), at(.6 * q, 1.3, -.27 * q), at(.6 * q, 1.3, .27 * q), lids[i], .8)
        }
        quad(at(-.6, 1.3, .27), at(.6, 1.3, .27), at(.6, 1.3, -.27), at(-.6, 1.3, -.27), lids[i], 1.05);
        if (detail && !low) {
          for (const p of [-.38, .38]) for (const q of [-.26, .26]) box(...at(p, -.02, q), .1, .16, .16, 0x25282a, a);
          for (const q of [1, -1]) {
            quad(at(-.3 * q, .62, (.405) * q), at(.3 * q, .62, .405 * q), at(.3 * q, .9, .437 * q), at(-.3 * q, .9, .437 * q), i ? lids[i] : 0xdfe2dc, 1);
            box(...at(.64 * q, .84, 0), .14, .1, .1, 0x3a4042, a)
          }
        }
      }
    })
  }
  for (const [x, z] of [[-1190, -991], [-1280, -993], [-1318, -951], [-1226, -925], [-1493, -973], [-1575, -940],
      [-1456, -976], [-1600, -792], [-1690, -801], [-1752, -842], [-1650, -970], [-1540, -1008], [-1470, -1026],
      [-1437, -1068], [-1400, -1167], [-1360, -1157], [-1290, -1156], [-1260, -1190], [-1405, -930], [-1360, -780],
      [-1520, -1203], [-1640, -1165]]) binsAt(x, z);

  // Parking lanes: marked bays outside the running lanes, cars in most of them.
  const carRandom = generator(4471);
  function bays(nameTest, side, occupancy = .72) {
    for (const s of zoneSegments) {
      if (!nameTest(plain(s.name), s)) continue;
      const d = hypot(s.X - s.x, s.Z - s.z);
      if (d < 15) continue;
      const u = (s.X - s.x) / d, v = (s.Z - s.z) / d, w = roadWidth(s);
      for (const q of side ? [side] : [1, -1]) {
        const nx = -v * q, nz = u * q, o = w / 2 + 1.08;
        for (let t = 7; t < d - 6.5; t += 5.15) {
          const x = s.x + u * t + nx * o, z = s.z + v * t + nz * o;
          if (!clear(x, z, .84) || !clear(x + u * 2.2, z + v * 2.2, .78) || !clear(x - u * 2.2, z - v * 2.2, .78)) continue;
          if (!free(x, z, 1.7) || crossingNear(x, z, 6) || !inZone(x, z)) continue;
          if (abs(G(x + u * 2, z + v * 2) - G(x - u * 2, z - v * 2)) > .75) continue;
          take(x, z, 1.9);
          site(x, z, detail => {
            const at = (a, b, h = .045) => {
              const X = x + u * a + nx * b, Z = z + v * a + nz * b;
              return [X, G(X, Z) + h, Z]
            };
            for (let k = 0; k < 2; k++) {
              const a = -2.57 + k * 2.57;
              quad(at(a, -1.03), at(a + 2.57, -1.03), at(a + 2.57, 1.03), at(a, 1.03), 0x55585b)
            }
            if (!detail) return;
            quad(at(-2.57, -1.03, .06), at(-2.46, -1.03, .06), at(-2.46, 1.03, .06), at(-2.57, 1.03, .06), 0xe4e2d8)
          });
          if (carRandom() < occupancy)
            parked(x, z, atan2(-u, v) + (q > 0 ? 0 : PI), parkingColors[floor(carRandom() * parkingColors.length)])
        }
      }
    }
  }
  bays(n => /Guardia Civil/.test(n), 0, .8);
  bays(n => /Volantes/.test(n), 0, .65);
  bays(n => /Fray Bartolome/.test(n), 0, .78);
  bays(n => /Gil de Albornoz/.test(n), 0, .8);
  bays(n => /Julia Guerra/.test(n), 0, .75);
  bays(n => /Salvador Cabrera/.test(n), 0, .7);
  bays(n => /Mariana Pineda|La Ladera|Mezquita|Sevillana|Travesia|Maestre Santiago/.test(n), 1, .75);
  bays((n, s) => !n && roadWidth(s) < 7, 1, .7);
  bays(n => /Pulsera/.test(n), 1, .5);

  // Off-street car parks seen on the orthophoto.
  function lot(x, z, X, Z, total, turn = 0, occupancy = .78) {
    const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    for (let i = 0; i < total; i++) {
      const t = (i + .5) * d / total, px_ = x + u * t, pz_ = z + v * t;
      if (!clear(px_, pz_, 1.3) || !free(px_, pz_, 1.1)) continue;
      take(px_, pz_, 1.2);
      site(px_, pz_, () => {
        const c = cos(turn), sn = sin(turn), lx = -v * c - u * sn, lz = u * c - v * sn;
        const at = b => [px_ - u * d / total / 2 + lx * b, G(px_ - u * d / total / 2 + lx * b, pz_ - v * d / total / 2 + lz * b) + .06, pz_ - v * d / total / 2 + lz * b];
        const a = at(-2.3), b = at(2.3);
        quad(a, b, [b[0] + u * .1, b[1], b[2] + v * .1], [a[0] + u * .1, a[1], a[2] + v * .1], 0xe4e2d8)
      });
      if (carRandom() < occupancy)
        parked(px_, pz_, atan2(-u, v) + PI / 2 + turn, parkingColors[floor(carRandom() * parkingColors.length)])
    }
  }
  lot(-1372, -1063.5, -1256, -1100, 42);
  lot(-1340, -1053, -1258, -1079, 28);
  lot(-1313, -1189.5, -1248, -1170, 24, -.5);
  lot(-1466, -946, -1466, -925, 7);
  lot(-1482, -984, -1520, -988, 13);

  // Street trees, by street. Palms on the two avenues that have them.
  function rows(test, spacing, kinds) {
    for (const s of zoneSegments) {
      if (!test(plain(s.name))) continue;
      const d = hypot(s.X - s.x, s.Z - s.z), u = (s.X - s.x) / d, v = (s.Z - s.z) / d;
      for (let t = 5; t < d; t += spacing) {
        for (const q of [1, -1]) {
          const at = t + (q > 0 ? 0 : spacing / 2);
          if (at > d) continue;
          const bent = sin(s.x * 3.7 + t * 1.9 + q);
          if (bent > .8) continue; // Empty tree pits.
          for (const o of [2.7, .95]) {
            const x = s.x + u * at - v * q * (roadWidth(s) / 2 + o), z = s.z + v * at + u * q * (roadWidth(s) / 2 + o);
            if (inZone(x, z) && plant(x, z, kinds[abs(floor(x * .71 + z * .37)) % kinds.length])) break
          }
        }
      }
    }
  }
  // Lamp posts go in first so the trees leave them room.
  function lampsAlong(test, spacing) {
    for (const s of zoneSegments) {
      if (!test(plain(s.name), s)) continue;
      const d = hypot(s.X - s.x, s.Z - s.z), u = (s.X - s.x) / d, v = (s.Z - s.z) / d;
      for (let t = 8, i = 0; t < d; t += spacing, i++) {
        const q = i % 2 ? -1 : 1, nx = -v * q, nz = u * q, o = roadWidth(s) / 2 + .48;
        const x = s.x + u * t + nx * o, z = s.z + v * t + nz * o;
        if (!clear(x, z, .28) || !free(x, z, 6) || !inZone(x, z)) continue;
        take(x, z, .7);
        solidCircle(x, z, .16);
        site(x, z, detail => {
          const y = G(x, z), a = atan2(-nz, -nx);
          box(x, y - .3, z, .15, 8.3, .15, 0x8f9696, a);
          box(x - nx * .75, y + 7.9, z - nz * .75, 1.55, .1, .1, 0x8f9696, a);
          box(x - nx * 1.6, y + 7.78, z - nz * 1.6, .68, .2, .3, 0xd9dcd6, a);
          if (detail && !low) box(x, y - .1, z, .27, .65, .27, 0x6c7373, a)
        })
      }
    }
  }
  lampsAlong(n => /Principe|Virgen del Carmen|Guardia Civil|Volantes|Malaga|Ramon Puyol|Pulsera|Salvador|Fray|Gil de|Julia Guerra/.test(n), 27);
  lampsAlong((n, s) => !n && roadWidth(s) < 7 && s.d > 30, 34);
  rows(n => /Principe de Espana/.test(n), 8.5, ['tree', 'small', 'tree']);
  rows(n => /Virgen del Carmen/.test(n), 10, ['palm', 'small', 'tree']);
  rows(n => /Ramon Puyol/.test(n), 12, ['palm', 'tree']);
  rows(n => /Guardia Civil/.test(n), 11.5, ['small', 'tree', 'small']);
  rows(n => /Volantes/.test(n), 10.5, ['tree', 'tree', 'small']);
  rows(n => /Malaga/.test(n), 11, ['tree', 'small']);
  rows(n => /Salvador Cabrera/.test(n), 9.5, ['small', 'small', 'tree']);
  rows(n => /Fray Bartolome|Gil de Albornoz|Julia Guerra/.test(n), 12.5, ['small', 'small', 'tree']);
  rows(n => /Pulsera/.test(n), 14, ['tree', 'small']);

  // Gardens between the terraces of La Ladera, the wooded bank behind
  // Guardia Civil, and the two parks mapped south of Ramón Puyol.
  function garden(flat, color, count, kinds, seed, seats = 0) {
    if (color) {
      paint(flat, color);
      let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
      for (let i = 0; i < flat.length; i += 2) {
        x = min(x, flat[i]);
        X = max(X, flat[i]);
        z = min(z, flat[i + 1]);
        Z = max(Z, flat[i + 1])
      }
      sharpen(x, z, X, Z)
    }
    const rnd = generator(seed);
    let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
    for (let i = 0; i < flat.length; i += 2) {
      x = min(x, flat[i]);
      X = max(X, flat[i]);
      z = min(z, flat[i + 1]);
      Z = max(Z, flat[i + 1])
    }
    for (let i = 0, n = 0; i < count * 8 && n < count; i++) {
      const a = x + rnd() * (X - x), b = z + rnd() * (Z - z);
      if (insideRing(a, b, flat) && plant(a, b, kinds[floor(rnd() * kinds.length)])) n++
    }
    for (let i = 0, n = 0; i < seats * 12 && n < seats; i++) {
      const a = x + rnd() * (X - x), b = z + rnd() * (Z - z);
      if (!insideRing(a, b, flat) || !clear(a, b, 1.2) || !free(a, b, 1.3)) continue;
      take(a, b, 1.3);
      solidCircle(a, b, .75);
      add(a, b, detail => { if (detail) seat(a, b, a * .14) });
      n++
    }
  }
  garden([-1350, -1156, -1330, -1167, -1303, -1164, -1318, -1152, -1342, -1146], '#77894c', 9, ['palm', 'tree', 'small'], 31, 2);
  garden([-1303, -1149, -1281, -1149, -1256, -1162, -1262, -1168, -1290, -1158], '#77894c', 7, ['palm', 'tree', 'small'], 32);
  garden([-1413, -1116, -1391, -1116, -1378, -1066, -1400, -1054, -1412, -1080], '#97905f', 16, ['tree', 'tree', 'small'], 33);
  garden([-1282, -727, -1274, -739, -1285, -769, -1331, -755, -1335, -720, -1298, -718], '#77894c', 17, ['tree', 'small', 'palm'], 34, 6);
  garden([-1349, -834, -1350, -785, -1329, -777, -1295, -788, -1311, -822], '#77894c', 14, ['tree', 'small', 'tree'], 35, 5);
  // School grounds.
  for (const [x, z] of [[-1535, -943], [-1517, -937], [-1498, -937], [-1526, -912], [-1483, -918], [-1513, -866],
      [-1500, -848], [-1490, -852], [-1502, -835], [-1453, -835], [-1516, -796], [-1498, -798], [-1490, -798],
      [-1473, -796], [-1549, -798], [-1452, -862], [-1522, -815], [-1533, -809], [-1472, -925], [-1440, -910],
      [-1425, -908], [-1467, -921]]) plant(x, z, (x + z) % 3 ? 'tree' : 'small');

  // Benches and litter bins along the fairground edge and the ring terrace.
  for (const [x, z, a] of [[-1474, -1052, 1.45], [-1477, -1082, 1.45], [-1480, -1112, 1.45], [-1483, -1150, 1.45],
      [-1560, -1014, -.35], [-1600, -1000, -.35], [-1690, -1000, 1.2], [-1697, -1045, 1.9], [-1520, -1172, -.6]]) {
    if (!clear(x, z, 1) || !free(x, z, 1)) continue;
    take(x, z, 1.2);
    solidCircle(x, z, .75);
    add(x, z, detail => {
      if (!detail) return;
      seat(x, z, a);
      cylinder(x + 1.5, z, 0, .27, .87, 0x2f5c3b, 9);
      cylinder(x + 1.5, z, .87, .29, .085, 0x23402b, 10)
    })
  }

  // ------------------------------------------- school courts and fences --
  function court(flat, color, hoops = true) {
    paint(flat, color);
    const n = flat.length / 2, p = [];
    for (let i = 0; i < n; i++) p.push([flat[i * 2], flat[i * 2 + 1]]);
    const c = centre(flat), inset = p.map(q => [c[0] + (q[0] - c[0]) * .9, c[1] + (q[1] - c[1]) * .9]);
    for (let i = 0; i < n; i++) paintStrip(inset[i], inset[(i + 1) % n], .14, '#eceade');
    paintDisc(c[0], c[1], 1.9, '#eceade', 28);
    paintDisc(c[0], c[1], 1.75, color, 28);
    let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
    for (const q of p) {
      x = min(x, q[0]);
      X = max(X, q[0]);
      z = min(z, q[1]);
      Z = max(Z, q[1])
    }
    sharpen(x, z, X, Z);
    if (!hoops || n !== 4) return;
    const mids = p.map((q, i) => [(q[0] + p[(i + 1) % 4][0]) / 2, (q[1] + p[(i + 1) % 4][1]) / 2]);
    const long = hypot(mids[2][0] - mids[0][0], mids[2][1] - mids[0][1]) > hypot(mids[3][0] - mids[1][0], mids[3][1] - mids[1][1]) ? [0, 2] : [1, 3];
    for (const k of long) {
      const m = mids[k], hx = c[0] + (m[0] - c[0]) * .93, hz = c[1] + (m[1] - c[1]) * .93, a = atan2(c[1] - hz, c[0] - hx);
      solidCircle(hx, hz, .14);
      site(hx, hz, detail => {
        const y = G(hx, hz);
        box(hx, y - .2, hz, .14, 3.4, .14, 0x58656a, a);
        box(hx + cos(a) * .55, y + 2.75, hz + sin(a) * .55, .06, 1.05, 1.7, 0xe9e9e2, a);
        if (detail) box(hx + cos(a) * .85, y + 3.0, hz + sin(a) * .85, .45, .05, .45, 0xc9512f, a)
      })
    }
  }
  court([-1503.6, -815.9, -1483.2, -835.6, -1472.5, -825.8, -1492.6, -805.3], '#9fab9f');
  court([-1680.7, -877.1, -1656.3, -880.5, -1650.5, -838.4, -1674.9, -835.1], '#a7604f');
  court([-1674.9, -835.1, -1693.6, -832.5, -1695.6, -846.5, -1676.8, -849.1], '#4f7ea6');
  court([-1549, -944, -1523, -935, -1533, -906, -1559, -915], '#b7b3a6');
  court([-1563, -903, -1537, -894, -1547, -864, -1573, -873], '#b7b3a6');

  // Perimeter walls of the three schools (OSM ways 266064854, 266221721 and
  // 266064819): rendered base with a green railing, broken at the gates.
  function fence(flat) {
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const x = flat[i], z = flat[i + 1], X = flat[i + 2], Z = flat[i + 3], d = hypot(X - x, Z - z);
      const n = Math.ceil(d / 3);
      let run = [];
      const flush = () => {
        if (run.length > 1) {
          const line = run.slice();
          wall(line, .85, 0xe3d9bd, 0xc9bfa2, .25);
          const [a, b] = [line[0], line.at(-1)], L = hypot(b[0] - a[0], b[1] - a[1]);
          site(a[0], a[1], detail => {
            const m = max(1, Math.ceil(L / (detail && !low ? .55 : 3)));
            const at = k => [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m];
            for (let k = 0; k <= m; k++) {
              const [px_, pz_] = at(k);
              box(px_, G(px_, pz_) + .85, pz_, .05, 1.25, .05, 0x2f6a4a);
              if (!k) continue;
              const [qx, qz] = at(k - 1);
              quad([qx, G(qx, qz) + 1.98, qz], [px_, G(px_, pz_) + 1.98, pz_],
                [px_, G(px_, pz_) + 2.06, pz_], [qx, G(qx, qz) + 2.06, qz], 0x2f6a4a)
            }
          })
        }
        run = []
      };
      for (let k = 0; k <= n; k++) {
        const px_ = x + (X - x) * k / n, pz_ = z + (Z - z) * k / n;
        const gate = d > 40 && abs(k - n / 2) < 1.2;
        if (clear(px_, pz_, .45) && !gate) run.push([px_, pz_]);
        else flush()
      }
      flush()
    }
  }
  fence([-1593.8, -861.2, -1508.6, -850.7, -1464.8, -845.7, -1445.7, -843.5, -1422.8, -902.8, -1551.7, -954.9, -1560.9, -952.5, -1593.8, -861.2]);
  fence([-1445.7, -843.5, -1452.7, -822.2, -1456.8, -811.5, -1463.3, -799.5, -1475.7, -793.6, -1486.5, -790.4, -1495.2, -790.4, -1535.8, -793.8, -1610.6, -800.1, -1616.2, -802.3, -1593.8, -861.2]);
  fence([-1636, -790.6, -1652.3, -792.5, -1667.9, -793.9, -1699.5, -796.7, -1718.5, -803.3, -1731.7, -811.1, -1746.5, -825.1, -1771.1, -782.3, -1775, -736.6, -1716.5, -713.9, -1663.6, -743.5, -1636, -790.6]);

  // --------------------------------------- public stairs (OSM steps) --
  function stairs(a, b, width) {
    if (G(...a) < G(...b)) [a, b] = [b, a];
    const d = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d;
    const drop = G(...a) - G(...b), n = max(3, min(Math.floor(d / .3), Math.round(drop / .16)));
    solidBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d, width + .5, atan2(v, u));
    take((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / 2);
    site((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, detail => {
      const m = detail && !low ? n : max(3, Math.ceil(n / 4));
      const at = (t, s, y) => [a[0] + u * t - v * s, y, a[1] + v * t + u * s];
      const h = t => {
        let y = -Infinity;
        for (const s of [-width / 2, 0, width / 2]) y = max(y, G(a[0] + u * t - v * s, a[1] + v * t + u * s));
        return y
      };
      for (let k = 0; k < m; k++) {
        const t = d * k / m, T1 = d * (k + 1) / m, y = h(t) + .05, Y = h(T1) + .05, w = width / 2;
        quad(at(t, -w, y), at(T1, -w, y), at(T1, w, y), at(t, w, y), 0xcfcabd, 1.02);
        quad(at(T1, -w, Y - .03), at(T1, w, Y - .03), at(T1, w, y), at(T1, -w, y), 0x9d988b, .9);
        for (const s of [-w, w]) {
          const e = s + Math.sign(s) * .25;
          quad(at(t, s, G(...[a[0] + u * t - v * s, a[1] + v * t + u * s]) - .4), at(T1, s, G(...[a[0] + u * T1 - v * s, a[1] + v * T1 + u * s]) - .4),
            at(T1, s, y + .5), at(t, s, y + .5), 0xe0d8c4, s > 0 ? .95 : .78);
          quad(at(t, e, G(...[a[0] + u * t - v * e, a[1] + v * t + u * e]) - .4), at(T1, e, G(...[a[0] + u * T1 - v * e, a[1] + v * T1 + u * e]) - .4),
            at(T1, e, y + .5), at(t, e, y + .5), 0xe0d8c4, s > 0 ? .78 : .95);
          quad(at(t, s, y + .5), at(T1, s, y + .5), at(T1, e, y + .5), at(t, e, y + .5), 0xc4bca6, 1.07)
        }
      }
    })
  }
  stairs([-1743.9, -1146.9], [-1727.3, -1158.3], 3.2);
  stairs([-1771.7, -1200.3], [-1759.7, -1208.5], 2.6);
  stairs([-1470.5, -1175.6], [-1483.5, -1172.6], 2.4);
  stairs([-1464.6, -1068.5], [-1457.9, -1073.4], 1.8);
  stairs([-1166.5, -1005.4], [-1153.2, -991.9], 2.2);

  // ------------------- footbridge over the A-7 and its ramp to the fair --
  {
    const W0 = -1885, TOPX = -1833, FOOT = -1779, deck = 47.2;
    const zAt = x => -1120.3 - (x - W0) * .1016;
    const yAt = x => x <= TOPX ? deck : deck + (G(FOOT, zAt(FOOT)) + .05 - deck) * (x - TOPX) / (FOOT - TOPX);
    solidBox((TOPX + 3 + FOOT) / 2, zAt((TOPX + 3 + FOOT) / 2), FOOT - TOPX - 3, 5.3, atan2(-.1016, 1));
    for (let x0 = W0; x0 < FOOT; x0 += 9) {
      const x1 = min(FOOT, x0 + 9);
      site(x0, zAt(x0), detail => {
        const p = (x, s, y) => [x, y, zAt(x) + s], y = yAt(x0), Y = yAt(x1);
        const ramp = x0 >= TOPX;
        quad(p(x0, -2.5, y), p(x1, -2.5, Y), p(x1, 2.5, Y), p(x0, 2.5, y), 0xd3d0c6, 1.04);
        for (const s of [-2.5, 2.5]) {
          const b0 = ramp ? G(x0, zAt(x0) + s) - .4 : y - 1.05, b1 = ramp ? G(x1, zAt(x1) + s) - .4 : Y - 1.05;
          quad(p(x0, s, min(b0, y)), p(x1, s, min(b1, Y)), p(x1, s, Y), p(x0, s, y), 0xc7c2b4, s > 0 ? .96 : .76);
          quad(p(x0, s, y + .98), p(x1, s, Y + .98), p(x1, s, Y + 1.08), p(x0, s, y + 1.08), 0x5d6b6c, 1);
          const m = detail && !low ? 7 : 2;
          for (let k = 0; k < m; k++) {
            const x = x0 + (x1 - x0) * k / m;
            box(x, yAt(x), zAt(x) + s, .06, 1.05, .06, 0x5d6b6c)
          }
        }
        if (!ramp) quad(p(x0, -2.5, y - 1.05), p(x1, -2.5, Y - 1.05), p(x1, 2.5, Y - 1.05), p(x0, 2.5, y - 1.05), 0x8f8b80, .6)
      })
    }
    // One pier on each verge of the motorway.
    for (const x of [-1872, -1834]) {
      site(x, zAt(x), () => box(x, G(x, zAt(x)) - .5, zAt(x), 1, deck - 1 - G(x, zAt(x)), 3.2, 0xb9b4a7));
      solidBox(x, zAt(x), 1, 3.2, 0)
    }
  }

  return { inZone, centre, site, sign, paint, paintDisc, paintStrip, wall, face, generator, tree, palmAt, cypressAt, BX, BZ }
})();

export { principe };
