import { elevation } from '../core/terrain.js';
import { PI, bayRunway, buildings, cos, hypot, nearest, sin } from '../core/network.js';
import { solidBox } from '../core/roam.js';
import { armour } from '../scene/seawall.js';
import { beam, block, free, paintRunway, raise, tube } from '../scene/monument.js';

// The landmarks of the bay outside Algeciras (industry is in industria.js): the
// airfield and the border, the castle, the cable car, the mosque and the
// lighthouse of Gibraltar. Positions come from OpenStreetMap; heights are
// published figures (Rock towers) or estimates. They are
// one mesh, drawn at any distance, because they are seen from across the bay.
// ---- the runway, level with the road that crosses it ----
paintRunway(bayRunway);

// ---- the border ----
// A canopy over the road, empty booths beside it and what is left of the fence.
{
  const gate = nearest(8252, -2782);
  if (gate) {
    const s = gate.s, a = Math.atan2(s.Z - s.z, s.X - s.x), x = gate.x, z = gate.z, y = elevation(x, z);
    const at = (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
    const span = [];
    for (const side of [-1, 1]) {
      // Stand clear of the parallel carriageway.
      let v = side * 8.2;
      while (Math.abs(v) < 26 && !free(...at(0, v), 8.6)) v += side;
      span.push(v);
      for (const u of [-6, 6]) {
        const [X, Z] = at(u, v);
        block(X, y - .3, Z, .45, 6, .45, 0xd6d6d0, a);
        solidBox(X, Z, .5, .5, 0)
      }
      const [X, Z] = at(0, v);
      block(X, y, Z, 3.6, 2.7, 1.9, 0xe7e5dc, a);
      block(X, y + 1.1, Z, 3.7, .9, 2, 0x31434b, a);
      solidBox(X, Z, 3.6, 1.9, 0)
    }
    const width = span[1] - span[0] + 4.6, [X, Z] = at(0, (span[0] + span[1]) / 2);
    block(X, y + 5.7, Z, 15, .9, width, 0xeeece4, a);
    block(X, y + 5.85, Z, 15.1, .5, width + .1, 0x1f3f6d, a);
    for (const v of [-4, 4]) { const [X, Z] = at(0, v); block(X, y + 5.6, Z, 2.4, .12, .4, 0xfff2cf, a, 1) }
  }
  // The fence came down in July 2026: its footing and a few cut posts remain.
  for (let x = 7660; x < 9060; x += 5) {
    const z = -2757 + 8 * sin((x - 7660) / 400), y = elevation(x, z);
    if (y < .3 || !free(x, z, 8) || !free(x + 5, z, 8)) continue;
    block(x + 2.5, y - .3, z, 5, .36, .5, 0xa8a79f);
    if (x % 3 === 0) block(x, y, z, .12, .5 + x % 7 * .09, .12, 0x7f8788)
  }
}

// ---- the Rock ----
{
  // Tower of Homage of the Moorish castle.
  let x = 8127, z = -1576, y = elevation(x, z) - 6;
  block(x, y, z, 21, 27, 19, 0xdcc6a0, .2);
  for (let i = -2; i <= 2; i++) for (const v of [-9, 9]) block(x + (i * 4.6) * cos(.2) - v * sin(.2), y + 27, z + (i * 4.6) * sin(.2) + v * cos(.2), 2.2, 1.7, 1, 0xd0b991, .2);
  solidBox(x, z, 21, 19, 0);
  // Europa Point lighthouse, 49 m above the sea.
  x = 8564; z = 2258; y = elevation(x, z) - .5;
  tube(x, y, z, 3.6, 3.2, 7, 0xefece2, 14);
  tube(x, y + 7, z, 3.2, 2.9, 5, 0xb23a2c, 14);
  tube(x, y + 12, z, 2.9, 2.6, 5, 0xefece2, 14);
  tube(x, y + 17, z, 3.5, 3.5, .5, 0xdedbd0, 14);
  tube(x, y + 17.5, z, 1.7, 1.7, 2.4, 0xfff0b8, 10, 0x39413f, 1);
  tube(x, y + 19.9, z, 2, .1, 1.5, 0x39413f, 10);
  // Minaret (71 m) and dome of the mosque.
  x = 8489; z = 2015; y = elevation(x, z) - .5;
  block(x, y, z, 6.4, 50, 6.4, 0xf0ede2);
  block(x, y + 50, z, 7.4, 1.2, 7.4, 0xc9b98f);
  block(x, y + 51.2, z, 4, 11, 4, 0xf0ede2);
  tube(x, y + 62.2, z, 2.3, .1, 6, 0x4b7c6c, 10);
  const dome = buildings.find(([, p]) => hypot(p[0] - 8495, p[1] - 1995) < 45);
  const roof = y + (dome ? dome[0] : 9);
  for (let k = 0; k < 4; k++) tube(8500, roof + 6 * sin(k * PI / 8), 1996, 7 * cos(k * PI / 8), 7 * cos((k + 1) * PI / 8), 6 * (sin((k + 1) * PI / 8) - sin(k * PI / 8)), 0xe8e3d4, 14);
  // Cable car: base by the Alameda gardens, one pylon and the top station.
  const low = [7982, -332], high = [8532, -468], stop = t => [low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t];
  const wire = [0, .56, 1].map(t => { const [u, v] = stop(t); return [u, elevation(u, v) + (t === .56 ? 32 : 9), v] });
  wire.forEach(([u, v, w], i) => {
    const b = elevation(u, w);
    if (i === 1) { block(u, b - 2, w, 2, v - b + 2, 2, 0x8d9492); block(u, v, w, 1.4, .8, 7, 0x8d9492) }
    else block(u, b - 5, w, 16, v - b + 7, 13, 0xd8d4c6)
  });
  for (let i = 0; i < 2; i++) for (const side of [-2.6, 2.6]) {
    const a = wire[i], b = wire[i + 1];
    for (let k = 0; k < 8; k++) {
      const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 14 * t * (1 - t), a[2] + (b[2] - a[2]) * t + side];
      beam(p(k / 8), p((k + 1) / 8), .14, 0x3b4040)
    }
    const t = side > 0 ? .4 : .7;
    block(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 14 * t * (1 - t) - 3.4, a[2] + (b[2] - a[2]) * t + side, 3.6, 2.6, 2, 0xc33f2e)
  }
  // Aerials on the summits.
  for (const [u, v, h] of [[8736, -1536, 44], [8737, -1460, 36], [8724, 664, 40], [8618, 172, 30], [8484, -349, 26]]) {
    tube(u, elevation(u, v) - 1, v, .8, .25, h, 0xc9c9c4, 6);
    block(u, elevation(u, v) + h - 1, v, .7, .7, .7, 0xff3a22, 0, 1)
  }
}

// The harbour of Gibraltar and its detached moles.
armour([6450, -2150, 8150, 1900]);

const bahia = raise();

export { bahia };
