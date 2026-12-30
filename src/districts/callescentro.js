import { hub, register } from '../core/hub.js';
import { PI, atan2, cos, hypot, nearest, routes, sin } from '../core/network.js';
import { solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cylinder } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, grove, shrub } from '../scene/vegetation.js';
import { roadWidth } from '../scene/markings.js';
import { centro } from './centrohistorico.js';
import { luck, roadGap } from './campo.js';
import { SANROQUE_STREETS } from './callessanroque.js';
register({ get callescentro() { return callescentro } });

// The streets of the old centre as they are underfoot: pavements in grey and
// white squares or red tile, calle Prim tiled from wall to wall, and what
// stands along the kerb: black bollards with a white ring, orange trees and
// painted boxes with box shrubs, a colour for each street. Noted street by street in Google Street View (images of 2014 to 2025,
// by eye) and drawn here from scratch; the setts themselves are in
// roads/cobbles.js. The kind of thing and the side are real, the exact place
// of each bollard, tree and pot is not.
const callescentro = (() => {
  // way: [pavement, bollards every, trees every, pots every, colour of the pots]
  const GREY = 'grey', RED = 'red', MIXED = 'mixed', ROSE = 'rose', BLUE = 0x2f62a8, SCARLET = 0xa83a34, CLAY = 0xa8603f, LIME = 0x5f8f3f;
  const STREETS = {
    ...SANROQUE_STREETS,
    1124: [RED, 3.2], 1127: [RED, 3.2, 0, 16, SCARLET], 1148: [RED, 3.2, 0, 16, SCARLET], 1141: [GREY, 3.2], 1150: [RED, 0, 0, 12, SCARLET],
    1167: [GREY, 3], 1171: [RED, 3.6, 0, 12, BLUE], 1219: [RED, 0, 0, 10, LIME], 1220: [RED, 3.4], 1447: [RED, 3.6],
    3346: [RED, 3.2], 1440: [GREY, 3.2, 12], 1162: [ROSE, 0, 11, 12, CLAY], 956: [GREY, 4, 11], 957: [GREY, 3.6, 8],
    1349: [GREY, 3.4, 13], 1126: [GREY], 1353: [GREY], 1990: [GREY], 1991: [GREY], 3325: [GREY], 1138: [GREY, 3.6, 9],
    1129: [MIXED, 3.4], 1152: [GREY, 3.2], 1154: [GREY, 3.2], 1166: [GREY, 3.2, 9, 10, CLAY], 1336: [GREY, 3],
    1144: [GREY, 3.2], 1443: [GREY, 3], 1149: [GREY, 3.4], 1157: [GREY, 3.4], 1221: [RED, 0, 0, 11, LIME], 1286: [GREY, 3.2],
    1296: [GREY, 3.2, 0, 12, CLAY], 1348: [GREY, 3.4], 1441: [GREY, 3.4], 1442: [GREY, 3.4], 2035: [GREY, 3], 2891: [GREY, 3.2],
    2927: [RED],
    2907: [RED, 3.4], 2928: [RED, 3.4, 0, 18, CLAY], 2929: [RED, 3.4, 0, 18, CLAY]
  };
  // Streets on foot, by their first corner: Regino Martínez in dark red tile
  // with pale bands and a row of trees on each side, Alfonso XI in squares.
  const ONFOOT = [[-814, -343, 'band', 9], [-733, -118, 'band', 0], [-739, -147, 'band', 0], [-711, -268, 'grey', 0], [-682, -229, 'grey', 0]];
  const walks = ONFOOT.flatMap(([x, z, kind, trees]) => centro.walkways.filter(l => hypot(l[0][0] - x, l[0][1] - z) < 1.5).map(line => ({ line, kind, trees })));
  // Characters of the story wait here.
  const WAITING = [[-600, -62], [-601.2, -66], [-606, -78], [-607.4, -80]];
  const own = route => STREETS[route.from ?? route.id], mine = routes.filter(own);
  // These run along a square that has a floor of its own.
  const OPEN = new Set([1126, 1353, 1990, 1991, 3325]);

  // -------------------------------------------------------------- paving --
  // Colours stay warm: the ground shader takes neutral greys for asphalt.
  const tiles = {}, DRAW = {
    // San Roque: calle General Lacy, San Nicolás, and its two squares whole.
    chess: [1.6, 4, (c, i, j) => { c.fillStyle = (i + j) % 2 ? '#e6dfd0' : '#584c3e'; c.fillRect(i, j, 1, 1) }],
    slab: [2.4, 4, (c, i, j) => { c.fillStyle = ['#b9b0a0', '#a39a8b', '#c6beae'][(i * 3 + j) % 3]; c.fillRect(i, j, 1, 1) }],
    dama: [4.6, 4, (c, i, j) => { c.fillStyle = (i + j) % 2 ? '#cfc5b2' : '#7f6f5c'; c.fillRect(i, j, 1, 1) }],
    plaza: [3.2, 4, (c, i, j) => { c.fillStyle = (i * 5 + j * 3) % 4 ? '#bdb3a2' : '#b3a998'; c.fillRect(i, j, 1, 1) }],
    grey: [1.6, 4, (c, i, j) => { c.fillStyle = (i + j) % 2 ? '#d6cbb8' : '#9a9080'; c.fillRect(i, j, 1, 1) }],
    red: [1.6, 4, (c, i, j) => { c.fillStyle = (i * 3 + j) % 4 ? '#a35c4b' : '#ae6a57'; c.fillRect(i, j, 1, 1) }],
    // General Castaños: red squares, each in a frame of cream ones.
    mixed: [1.8, 6, (c, i, j) => { c.fillStyle = i % 3 && j % 3 ? '#a8584a' : (i + j) % 2 ? '#d9c6ab' : '#cdb79c'; c.fillRect(i, j, 1, 1) }],
    band: [4.2, 14, (c, i, j) => { c.fillStyle = !(i % 7) || !(j % 7) ? '#b9ab98' : (i * 3 + j * 5) % 4 ? '#8d5a4e' : '#976355'; c.fillRect(i, j, 1, 1) }],
    // Prim: fields of red tile between cream bands.
    rose: [4.8, 12, (c, i, j) => { c.fillStyle = !(i % 12) || !(j % 6) ? '#dcc7a6' : (i * 5 + j * 3) % 7 ? '#b67868' : '#a96a5c'; c.fillRect(i, j, 1, 1) }]
  };
  function pattern(c, kind, a, b) {
    let t = tiles[kind];
    const [size, n, draw] = DRAW[kind], px = 192;
    if (!t) {
      t = tiles[kind] = document.createElement('canvas');
      t.width = t.height = px;
      const g = t.getContext('2d');
      g.scale(px / n, px / n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) draw(g, i, j);
      g.strokeStyle = '#6f64553a'; g.lineWidth = .05;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke() }
    }
    const p = c.createPattern(t, 'repeat'), turn = atan2(b[1] - a[1], b[0] - a[0]) * 180 / PI;
    p.setTransform(new DOMMatrix().translate(...a).rotate(turn).scale(size / px));
    return p
  }
  const laid = (c, kind, route) => kind === 'dama' ? pattern(c, kind, [4990, -8860], [4991, -8859.93]) : pattern(c, kind, [route.parts[0].x, route.parts[0].z], [route.parts.at(-1).X, route.parts.at(-1).Z]);
  const near = (route, x, z) => route.parts.some(s => Math.max(s.x, s.X) > x - 12 && Math.min(s.x, s.X) < x + 132 && Math.max(s.z, s.Z) > z - 12 && Math.min(s.z, s.Z) < z + 132);
  function pave(c, x, z, extra) {
    c.save();
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (const route of mine) {
      if (!near(route, x, z) || extra > 4 && OPEN.has(route.from ?? route.id)) continue;
      c.strokeStyle = laid(c, own(route)[0], route);
      c.lineWidth = roadWidth(route) + extra;
      c.stroke(route.path)
    }
    c.restore()
  }
  // As far as the walls below everything, and again over the plain pavement
  // that every street gets.
  const under = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => { 
    pave(c, x, z, 8); under(c, x, z, detail);
    if (x > -600 || x + 120 < -830 || z > -50 || z + 120 < -360) return;
    c.save(); c.lineJoin = 'round'; c.lineWidth = 8.5;
    for (const { line, kind } of walks) {
      c.strokeStyle = pattern(c, kind, line[0], line.at(-1));
      c.beginPath(); for (const [a, b] of line) c.lineTo(a, b); c.stroke()
    }
    c.restore()
  };
  hub.paintPavements = (c, x, z) => pave(c, x, z, 3.8);
  const PAVED = { [ROSE]: ROSE, dama: 'dama', plaza: 'plaza' };
  hub.pavedAs = (c, route) => { const k = PAVED[own(route)?.[0]]; return k && laid(c, k, route) };

  // In San Roque the rounded corners take the paving of the street they join.
  hub.cornerAs = (c, q) => {
    const route = q.z < -8560 && q.x > 4240 && q.x < 5345 && nearest(q.x, q.z)?.s.route;
    return route && (hub.pavedAs(c, route) || route.setts && '#a79f91')
  };

  // The map gives these streets one width from wall to wall, but the
  // carriageway is narrower: the pavement covers both edges of it, level with
  // the road, and stops where another street comes in.
  const WHOLE = new Set([...OPEN, 956, 1162]);
  hub.pavementInside = (c, s, line) => {
    const route = s.route, look = own(route), w = roadWidth(s);
    if (!look || PAVED[look[0]] || WHOLE.has(route.from ?? route.id) || route.structure || route.lane) return;
    const n = route.oneWay ? 4.2 : 5;
    if (w - n < .7) return;
    const p = laid(c, look[0], route);
    for (const side of [-1, 1]) {
      line(s, (w - n) / 2 + .1, p, side * (w + n) / 4);
      line(s, .2, '#d3cbbb', side * (n / 2 + .06));
      line(s, .1, '#4d4a44', side * (n / 2 - .08))
    }
  };

  // --------------------------------------------------------- on the kerb --
  const taken = [], count = { bollards: 0, trees: 0, pots: 0 };
  const open = (x, z, r, gap, apart) => roadGap(x, z) >= gap && !blockedAt(x, z, r) && !hub.crossingNear(x, z, 3.4) &&
    !WAITING.some(([a, b]) => hypot(a - x, b - z) < 2) &&
    !centro.inPlaza?.(x, z) && !taken.some(([a, b, q]) => hypot(a - x, b - z) < q + apart);
  function along(route, step, offset, first, put) {
    if (!step) return;
    for (const side of [-1, 1]) {
      let rest = first + (side > 0 ? step / 2 : 0);
      for (const s of route.parts) {
        const off = side * (roadWidth(s) / 2 + offset);
        for (; rest < s.d; rest += step) put(s.x + s.dx * rest - s.dz * off, s.z + s.dz * rest + s.dx * off, atan2(s.dz, s.dx));
        rest -= s.d
      }
    }
  }
  for (const { line, trees } of walks) if (trees) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], d = hypot(bx - ax, bz - az), u = (bx - ax) / d, v = (bz - az) / d;
    for (let t = 5; t < d - 3; t += trees) for (const side of [-2.7, 2.7]) {
      const x = ax + u * t - v * side, z = az + v * t + u * side;
      if (!open(x, z, .7, 2, 3) || !centro.free(x, z, .7)) continue;
      taken.push([x, z, .8]); count.trees++; centro.claim(x, z, .8);
      solidCircle(x, z, .16);
      add(x, z, detail => grove(x, z, true, 0, detail))
    }
  }
  for (const route of mine) {
    const [, posts, trees, pots, colour] = own(route);
    along(route, trees, 1.12, 5, (x, z) => {
      if (!open(x, z, .85, 1, 3.5) || !centro.free(x, z, .8)) return;
      taken.push([x, z, .8]); count.trees++; centro.claim(x, z, .8);
      solidCircle(x, z, .16);
      add(x, z, detail => grove(x, z, true, 0, detail))
    });
    along(route, pots, 1.05, 9, (x, z, a) => {
      if (!open(x, z, .5, .7, 1.2) || !centro.free(x, z, .45)) return;
      taken.push([x, z, .5]); count.pots++; centro.claim(x, z, .5);
      solidCircle(x, z, .34);
      const k = luck(x, z);
      add(x, z, detail => {
        if (colour !== LIME) localFrame(x, z, a, () => { box(0, -.1, 0, .95, .62, .5, colour); box(0, .5, 0, .86, .05, .41, 0x4a3b2c) });
        else { cylinder(x, z, -.05, .3, .55, colour, detail ? 8 : 5); cylinder(x, z, .46, .34, .08, colour, detail ? 8 : 5) }
        shrub(x, .42, z, .42 + .12 * k, .6 + .3 * k, detail)
      })
    });
    along(route, posts, .5, 2.2, (x, z) => {
      if (!open(x, z, .22, .42, .35)) return;
      taken.push([x, z, .12]); count.bollards++;
      solidCircle(x, z, .1);
      add(x, z, detail => {
        if (!detail || low) return;
        cylinder(x, z, -.05, .07, .92, 0x1f2224, 6);
        cylinder(x, z, .66, .078, .07, 0xe9e7df, 6);
        cylinder(x, z, .87, .092, .07, 0x1f2224, 6)
      })
    })
  }
  return { count }
})();

export { callescentro };
