import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, hypot, key, max, nearest, sin } from '../core/network.js';
import { T, col, material, renderer, scene } from '../scene/world.js';
import { waterfrontSigns } from '../scene/waterfront.js';
import { laneGap } from '../scene/streets.js';

// Spanish road signs for the trunk roads and the N-357 tunnel portals.
//
// * Destination boards of the A-7, N-350 and N-340 (blue on autovías and
//   vías rápidas, green on the conventional N-340). Placed by hand from
//   raw.json: the board text is the `destination`/`destination:ref` of the
//   exit or the way itself, the pole stands on the right-hand verge of the
//   carriageway with the matching `oneway` direction, and the lower edge of
//   cantilever boards is >= 5.7 m above the asphalt (gálibo).
// * drawTunnelSigns(sections): entrance signage of the two N-357 portals
//   (40 km/h, 4,7 m clearance, dipped headlights, name plate with N-357 and
//   the length, destination board).
//
// Cost: one 2048x2048 atlas shared by every board and disc, one decal mesh per
// board (layer 2, no shadows) and one small lit pole mesh per sign group. All
// of it is registered in waterfrontSigns, so world.js hides whatever is
// outside the loaded neighbourhood. Nothing runs per frame.
(() => {
  const AW = 2048, AH = 2048;
  const atlas = document.createElement('canvas');
  atlas.width = AW;
  atlas.height = AH;
  const g = atlas.getContext('2d');
  let cursorX = 0, cursorY = 0, rowH = 0;
  const tiles = {};

  // Shelf packer with a small gutter so mipmaps do not bleed between tiles.
  function reserve(name, w, h) {
    if (cursorX + w > AW) {
      cursorX = 0;
      cursorY += rowH + 8;
      rowH = 0
    }
    if (cursorY + h > AH) throw Error('Road sign atlas overflow: ' + name);
    const t = { x: cursorX, y: cursorY, w, h };
    cursorX += w + 8;
    rowH = Math.max(rowH, h);
    tiles[name] = t;
    return t
  }

  function rounded(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath()
  }

  const BLUE = '#0b4a9a', GREEN = '#00683a', RED = '#c1121f';
  const FONT = 'bold %px "Helvetica Neue", Arial, sans-serif';
  const font = px => FONT.replace('%', px);

  function pill(x, y, w, h, text) {
    const fill = /^N-/.test(text) ? '#c8102e' : /^E-/.test(text) ? '#0a7a3d' : '#0b3d91';
    g.fillStyle = fill;
    rounded(x, y, w, h, 10);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    rounded(x + 3, y + 3, w - 6, h - 6, 8);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = font(Math.round(h * .62));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x + w / 2, y + h / 2 + 3, w - 14)
  }

  function arrowUp(cx, cy, s) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(cx, cy - s);
    g.lineTo(cx + s * .62, cy - s * .08);
    g.lineTo(cx + s * .2, cy - s * .08);
    g.lineTo(cx + s * .2, cy + s);
    g.lineTo(cx - s * .2, cy + s);
    g.lineTo(cx - s * .2, cy - s * .08);
    g.lineTo(cx - s * .62, cy - s * .08);
    g.closePath();
    g.fill()
  }

  // Destination board 1024x320: route plates, up to three lines, ahead arrow.
  function board(name, back, plates, lines, note) {
    const t = reserve(name, 1016, 320);
    g.save();
    g.translate(t.x, t.y);
    g.scale(t.w / 1024, 1);
    g.fillStyle = back;
    rounded(0, 0, 1024, 320, 26);
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = '#ffffff';
    rounded(11, 11, 1002, 298, 18);
    g.stroke();
    plates.forEach((text, i) => pill(46, 44 + i * 84, 138, 66, text));
    const n = lines.length, size = n === 1 ? 104 : n === 2 ? 86 : 68;
    g.fillStyle = '#ffffff';
    g.font = font(size);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((line, i) => g.fillText(line, 556, 160 + (i - (n - 1) / 2) * size * 1.12, 640));
    arrowUp(948, 160, 92);
    if (note) {
      g.font = font(40);
      g.textAlign = 'right';
      g.fillText(note, 1000, 292)
    }
    g.restore()
  }

  board('s2', BLUE, ['A-7', 'N-340'], ['Tarifa', 'Cádiz']);
  board('s3', BLUE, ['A-7', 'E-15'], ['Algeciras (Centro Urbano)', 'Málaga · San Roque']);
  board('s4', BLUE, ['N-350'], ['Puerto (Sur)', 'Estación Marítima']);
  board('s5', BLUE, ['A-7', 'E-15'], ['San Roque · Sevilla', 'Málaga']);
  board('s6', GREEN, ['N-340', 'E-5'], ['Algeciras · Puerto', 'Málaga']);
  board('s7', GREEN, ['N-340'], ['Cádiz', 'Tarifa']);
  // Tags of the N-357 ways at each mouth: Puerto (norte) / Centro Ciudad on
  // the A-7 side, San Roque / Málaga "por túnel" on the port side.
  board('tw', BLUE, ['N-357', 'N-350'], ['Puerto (Norte)', 'Algeciras (Norte)']);
  board('te', BLUE, ['A-7', 'E-15'], ['Málaga · San Roque', 'por túnel']);

  function disc(name, ring, paint) {
    const t = reserve(name, 256, 256);
    g.save();
    g.translate(t.x, t.y);
    g.fillStyle = ring;
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
    paint();
    g.restore()
  }
  const inner = fill => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(128, 128, 90, 0, Math.PI * 2);
    g.fill()
  };
  disc('v40', RED, () => {
    inner('#ffffff');
    g.fillStyle = '#111111';
    g.font = font(118);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('40', 128, 134, 150)
  });
  disc('h47', RED, () => {
    inner('#ffffff');
    g.fillStyle = '#111111';
    g.font = font(62);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('4,7 m', 128, 150, 140);
    // Double vertical arrow above the figure.
    g.strokeStyle = '#111111';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(128, 56);
    g.lineTo(128, 106);
    g.moveTo(106, 76);
    g.lineTo(128, 54);
    g.lineTo(150, 76);
    g.moveTo(106, 86);
    g.lineTo(128, 108);
    g.lineTo(150, 86);
    g.stroke()
  });
  disc('luz', '#ffffff', () => {
    g.fillStyle = '#0b4a9a';
    g.beginPath();
    g.arc(128, 128, 114, 0, Math.PI * 2);
    g.fill();
    // Dipped headlamp with three beams.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(100, 128, 40, 50, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b4a9a';
    g.beginPath();
    g.ellipse(94, 128, 20, 32, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath();
    for (const dy of [-34, 0, 34]) {
      g.moveTo(158, 128 + dy);
      g.lineTo(212, 128 + dy + dy * .28)
    }
    g.stroke()
  });

  // "Túnel" panel with the length from the OSM way (234 m).
  (() => {
    const t = reserve('tun', 512, 256);
    g.save();
    g.translate(t.x, t.y);
    g.fillStyle = BLUE;
    rounded(0, 0, 512, 256, 22);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#ffffff';
    rounded(9, 9, 494, 238, 15);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(52, 206);
    g.lineTo(52, 108);
    g.arc(124, 108, 72, Math.PI, 0);
    g.lineTo(196, 206);
    g.closePath();
    g.fill();
    g.fillStyle = '#222222';
    g.beginPath();
    g.moveTo(86, 206);
    g.lineTo(86, 112);
    g.arc(124, 112, 38, Math.PI, 0);
    g.lineTo(162, 206);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = font(70);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TÚNEL', 362, 102, 240);
    g.font = font(64);
    g.fillText('234 m', 362, 172, 240);
    g.restore()
  })();

  // Name plate above the mouth: N-357 plate + tunnel name.
  (() => {
    const t = reserve('plate', 1536, 150);
    g.save();
    g.translate(t.x, t.y);
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 1536, 150);
    g.lineWidth = 8;
    g.strokeStyle = '#ffffff';
    g.strokeRect(8, 8, 1520, 134);
    pill(40, 30, 190, 90, 'N-357');
    g.fillStyle = '#ffffff';
    g.font = font(86);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TÚNEL DE ACCESO NORTE', 900, 80, 1240);
    g.restore()
  })();

  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
  const decalMaterial = new T.MeshBasicMaterial({
    map: texture,
    alphaTest: .4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });

  // ------------------------------------------------------------- geometry
  // Frame: origin (ox,oy,oz), local Z points to the oncoming driver and local
  // X to the driver's right, so a decal with u along +X reads correctly.
  const frameOf = (x, y, z, hx, hz) => {
    const n = hypot(hx, hz) || 1, dx = hx / n, dz = hz / n;
    const a = atan2(dx, -dz);
    return { ox: x, oy: y, oz: z, a, ca: cos(a), sa: sin(a) }
  };
  const world = (F, X, Y, Z) => [F.ox + X * F.ca - Z * F.sa, F.oy + Y, F.oz + X * F.sa + Z * F.ca];

  function Mesher() {
    return { p: [], c: [], i: [] }
  }

  function face(M, a, b, c, d, color, f) {
    const k = col(color), n = M.p.length / 3;
    M.p.push(...a, ...b, ...c, ...d);
    for (let j = 0; j < 4; j++) M.c.push(k.r * f, k.g * f, k.b * f);
    M.i.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }

  function solid(M, F, X, Y, Z, w, h, d, color) {
    const xs = [X - w / 2, X + w / 2], zs = [Z - d / 2, Z + d / 2];
    const base = [[xs[0], zs[0]], [xs[1], zs[0]], [xs[1], zs[1]], [xs[0], zs[1]]];
    const lo = base.map(([x, z]) => world(F, x, Y, z)), hi = base.map(([x, z]) => world(F, x, Y + h, z));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(M, lo[i], lo[j], hi[j], hi[i], color, [.63, .8, 1, .52][i])
    }
    face(M, hi[0], hi[1], hi[2], hi[3], color, 1.12)
  }

  function pole(M, F, X, Y, Z, r, h, color) {
    const n = 8, ring = (y, i) => world(F, X + r * cos(i * 2 * PI / n), y, Z + r * sin(i * 2 * PI / n));
    for (let i = 0; i < n; i++)
      face(M, ring(Y, i), ring(Y, i + 1), ring(Y + h, i + 1), ring(Y + h, i), color, .83 + .23 * sin(i * 2 * PI / n + .7));
    face(M, ring(Y + h, 0), ring(Y + h, 2), ring(Y + h, 4), ring(Y + h, 6), color, 1.1)
  }

  const registered = [];

  function flush(M, x, z) {
    if (!M.p.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(M.p, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(M.c, 3));
    geo.setIndex(M.i);
    const m = new T.Mesh(geo, material);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    waterfrontSigns.push({ label: m, cell: key(x, z) });
    scene.add(m)
  }

  // Textured face of an atlas tile, centred at local (X,Y,Z), w x h metres.
  function decal(F, tile, X, Y, Z, w, h, cellX, cellZ) {
    const t = tiles[tile], e = 1.5;
    const u0 = (t.x + e) / AW, u1 = (t.x + t.w - e) / AW;
    const v1 = 1 - (t.y + e) / AH, v0 = 1 - (t.y + t.h - e) / AH;
    const geo = new T.PlaneGeometry(w, h);
    geo.setAttribute('uv', new T.Float32BufferAttribute([u0, v1, u1, v1, u0, v0, u1, v0], 2));
    const m = new T.Mesh(geo, decalMaterial);
    m.rotation.y = -F.a;
    m.position.set(...world(F, X, Y, Z));
    m.layers.set(2);
    m.updateMatrix();
    m.matrixAutoUpdate = false;
    waterfrontSigns.push({ label: m, cell: key(cellX, cellZ) });
    scene.add(m)
  }

  const STEEL = 0x8d9391, DARK = 0x5b6260, BACK = 0x646b70;

  // Destination board on the right verge. Cantilever boards hang over the lane
  // with 5.7 m of clearance; side boards stand beside the road.
  function destination(px, pz, hx, hz, tile, mode) {
    const road = nearest(px, pz);
    if (road && road.dist < road.s.w * .5 + .5) return;
    const n = hypot(hx, hz), rx = -hz / n, rz = hx / n;
    const ge = elevation(px, pz), gr = elevation(px - rx * 6.7, pz - rz * 6.7);
    const F = frameOf(px, ge, pz, hx, hz), M = Mesher();
    if (mode === 'arm') {
      const W = 6.4, H = 2, yb = max(gr - ge, 0) + 5.7, cx = -(W / 2 + .55);
      pole(M, F, 0, -.4, -.12, .17, yb + H + .7, STEEL);
      solid(M, F, 0, -.4, -.12, .7, .35, .7, DARK);
      for (const y of [yb + .3, yb + H - .42]) solid(M, F, -(W + .55) / 2, y, -.1, W + .55, .12, .12, STEEL);
      solid(M, F, cx, yb, 0, W, H, .16, BACK);
      for (const k of [-.4, 0, .4]) solid(M, F, cx + k * W * .9, yb + H, -.1, .1, .5, .1, STEEL);
      decal(F, tile, cx, yb + H / 2, .1, W - .08, H - .08, px, pz)
    } else {
      const W = 4.8, H = 1.5, yb = 2.5, cx = W / 2 + .2;
      pole(M, F, 0, -.4, -.12, .1, yb + H + .6, STEEL);
      solid(M, F, 0, -.4, -.12, .5, .3, .5, DARK);
      solid(M, F, cx, yb, 0, W, H, .12, BACK);
      solid(M, F, W / 2 + .1, yb + .25, -.1, W + .2, .09, .09, STEEL);
      solid(M, F, W / 2 + .1, yb + H - .34, -.1, W + .2, .09, .09, STEEL);
      decal(F, tile, cx, yb + H / 2, .08, W - .06, H - .06, px, pz)
    }
    flush(M, px, pz)
  }

  // [pole x, pole z, heading x, heading z (direction of travel), tile, mode]
  // Poles are 6.7 m right of the axis of the one-way carriageway of raw.json.
  const boards = [
    // A-7 southbound, way 615 (70 km/h): 'Tarifa;Cádiz' A-7;N-340, link 10976.
    [-2105.3, 395.1, .354, .935, 's2', 'arm'],
    // A-7 northbound, way 616 (70 km/h): 'Algeciras (Centro Urbano);Málaga;San Roque' A-7;E-15, link 10980.
    [-1870.8, 715.4, -.272, -.962, 's3', 'arm'],
    // N-350 Nuevo Acceso Sur, way 213 (50 km/h, to the port): 'Puerto (Sur);Estación Marítima'.
    [-1040.6, 1881.7, 1, -.02, 's4', 'post'],
    // N-350 way 214 (50 km/h, to the A-7): 'San Roque;Sevilla;Málaga' of link 351.
    [-903.3, 1816, -.765, .644, 's5', 'post'],
    // N-340 Carretera a Cádiz, way 12349 (80 km/h, towards Algeciras): 'Algeciras;Puerto;Málaga' E-5;N-340.
    [-2171.5, 3149.1, .474, -.881, 's6', 'post'],
    // N-340 way 17148 (80 km/h, towards Cádiz): 'Cádiz;Tarifa'.
    [-2104.6, 2910.9, -.332, .943, 's7', 'post']
  ];
  for (const b of boards) destination(...b);

  // ------------------------------------------------------------- tunnel
  const done = new Set();
  // Where the ramp has reached the street, its verge can be another lane.
  const inLanes = q => q.y > elevation(q.x, q.z) - 1.5 && laneGap(q.x, q.z) < .1;

  // sections: [{x, z, y, dx, dz, half}] with y the absolute road level at the
  // mouth and (dx,dz) pointing into the tunnel. Signs face the approaching
  // traffic: a name plate on the lintel (1.4 m above the 5.2 m roof) and two
  // posts before the mouth on the verges.
  window.drawTunnelSigns = function drawTunnelSigns(sections) {
    for (const s of sections || []) {
      const id = Math.round(s.x) + ',' + Math.round(s.z);
      if (done.has(id)) continue;
      done.add(id);
      const n = hypot(s.dx, s.dz) || 1, dx = s.dx / n, dz = s.dz / n, half = s.half || 5.1;
      // Mouth in the west heads east to the port, the eastern one heads west to the A-7.
      const toPort = dx >= 0, dest = toPort ? 'tw' : 'te';
      // Name plate on the lintel, between 5.45 and 6.45 m.
      {
        const F = frameOf(s.x, s.y, s.z, dx, dz), M = Mesher(), W = half * 2 - .5;
        solid(M, F, 0, 5.4, .04, W, 1.1, .08, BACK);
        flush(M, s.x, s.z);
        decal(F, 'plate', 0, 5.95, .1, W - .1, (W - .1) * 150 / 1536, s.x, s.z)
      }
      // Pole with the three prohibitions/obligations and the tunnel panel.
      for (const side of [1, -1]) {
        const q=s.approach(22,side*(half-.27)), {x:px,z:pz}=q;
        if (inLanes(q)) continue;
        const F = frameOf(px, q.y, pz, q.dx, q.dz), M = Mesher();
        pole(M, F, 0, -.4, -.1, .06, 5.6, STEEL);
        solid(M, F, 0, -.4, -.1, .4, .3, .4, DARK);
        for (const [tile, yc, w, h] of [['tun', 4.85, 1.3, .65], ['v40', 3.8, .9, .9], ['h47', 2.85, .9, .9], ['luz', 1.9, .9, .9]]) {
          solid(M, F, 0, yc - h / 2, .0, w + .04, h + .04, .05, BACK);
          decal(F, tile, 0, yc, .05, w, h, px, pz)
        }
        flush(M, px, pz)
      }
      // Cantilever above the inbound lane, clear of the cutting wall.
      const q=s.approach(55,half-.23);
      if (!inLanes(q)) {
        const {x:px,z:pz}=q;
        const F = frameOf(px, q.y, pz, q.dx, q.dz), M = Mesher(), W = 4.8, H = 1.5, yb = 5.7, cx = -W / 2;
        pole(M, F, 0, -.4, -.12, .1, yb + H + .6, STEEL);
        solid(M, F, 0, -.4, -.12, .5, .3, .5, DARK);
        solid(M, F, cx, yb, 0, W, H, .12, BACK);
        solid(M, F, cx, yb + .25, -.1, W + .2, .09, .09, STEEL);
        solid(M, F, cx, yb + H - .34, -.1, W + .2, .09, .09, STEEL);
        flush(M, px, pz);
        decal(F, dest, cx, yb + H / 2, .08, W - .06, H - .06, px, pz)
      }
    }
  }
})();
