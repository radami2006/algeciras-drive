// What only act 2 needs in the game: its sets (addSet), its steps (addStep), its
// props (addThings) and the looks of its people (addLooks). Its data is in
// story/acto2.js. No other act touches this file.
import { addLooks } from '../staging.js';
import { POSES } from '../cinema.js';
import { addThings } from '../platos/util.js';
import './acto2-locutorio.js';
import './acto2-oficina.js';
import './acto2-furgon.js';
import './acto2-playa.js';
import { leave, board } from './acto2-pasos.js';
import { LOTE } from '../../story/acto2.js';

const { PI, sin, cos } = Math;

// A hand to the side, standing and on the ground; folded over; a hand to somebody's
// chin from the seat in front. In the order of cinema.js.
Object.assign(POSES, {
  wound: [[.42, -.3, 1.75, 0], [.2, .12, .5, .5], -.34, -.12],
  sitWound: [[.42, -.32, 1.8, 0], [.3, .3, .35, 0], -.04, -.05, .78], sitFallen: [[.62, .3, .12, 0], [.4, .22, .3, 0], -.62, -.5, .78],
  sitChin: [[1.32, -.02, .28, 0], [.62, -.05, 1.0, 0], -.1, 0, .43]
});

addLooks({
  // Chano's four, and the officer behind Curro in the visiting room.
  Lolo: {kind: 'jacket', skin: 0xb97f58, top: 0x2f3b46, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 1.03, wide: 1.1},
  Chema: {kind: 'jacket', skin: 0xcb9068, top: 0x4b4238, bottom: 0x2b3036, hair: 0x241813, face: 6, tall: .98, wide: 1.02},
  Paco: {kind: 'flatcap', skin: 0xbf8259, top: 0x3a4a3e, bottom: 0x2d3138, hair: 0x8a857c, face: 7, tall: .99, wide: 1.08},
  Nando: {kind: 'jacket', skin: 0xa9704c, top: 0x33363c, bottom: 0x3a4658, hair: 0x15110f, face: 1, tall: 1.05, wide: 1},
  Funcionario: {colour: '#b8b0a0', kind: 'policia', skin: 0xc88d68, top: 0x5a7a94, bottom: 0x23304a, hair: 0x241813, face: 6, tall: 1.01, wide: 1.06, idle: true},
  Castañera: {colour: '#c9b38a', kind: 'office', skin: 0xc88d68, top: 0x7a3a34, bottom: 0x2b3036, hair: 0x6b655c, face: 3, tall: .94, wide: 1.12, idle: true},
  // Neighbours Encarna greets on the way.
  Vecina: {kind: 'office', skin: 0xcf9470, top: 0x9a4a5a, bottom: 0x2f4a70, hair: 0x3a241a, face: 4, tall: .98, wide: 1, idle: true},
  Vecino: {kind: 'elder', skin: 0xd3a07c, top: 0x6d6a5a, bottom: 0x3a3d42, hair: 0xb8b4ad, face: 7, tall: .96, wide: 1.05, idle: true}
});

const string = (n, k) => Array.from({ length: n }, (_, i) => [((i * 7) % 3 - 1) * .035, -.1 - i * .085, ((i * 5) % 3 - 1) * .03, .075, .1, .075, k[i % k.length]]);
addThings({
  // Held by the top, hanging.
  garrafa: () => [[0, -.24, 0, .17, .4, .3, 0x2f5f9a], [0, -.025, 0, .05, .03, .18, 0x24303a], [0, -.06, -.1, .06, .05, .06, 0x24303a]],
  // One in each hand of whoever carries them.
  garrafas: () => [0, -.62].flatMap(x => [[x, -.24, 0, .17, .4, .3, 0x2f5f9a], [x, -.025, 0, .05, .03, .18, 0x24303a], [x, -.06, -.1, .06, .05, .06, 0x24303a]]),
  // The lid of the glove box, open.
  guantera: () => [[0, 0, 0, .34, .02, .2, 0x2b3036], [0, .06, -.1, .34, .13, .02, 0x101315]],
  trapo: () => [[0, .02, 0, .3, .03, .26, 0xd8cfb4], [.05, .04, -.02, .2, .02, .2, 0xcfc4a2]],
  envuelta: () => [[0, .035, 0, .16, .06, .27, 0xd8cfb4], [.03, .06, .02, .1, .03, .2, 0xc6ba96]],
  bolsaPipas: () => [[0, 0, 0, .11, .17, .04, 0xd8a62a], [0, .02, .021, .08, .07, .004, 0xf2efe6]],
  papelon: () => [[0, .07, 0, .2, .16, .13, 0xe9e2cf], [-.05, .17, 0, .03, .1, .03, 0xc98a3a], [.0, .18, .02, .03, .12, .03, 0xd29a48], [.05, .165, -.02, .03, .09, .03, 0xc08034], [0, .05, .066, .14, .06, .003, 0xd9c79a]],
  cafe: () => [[0, .055, 0, .07, .11, .07, 0xf2efe6], [0, .115, 0, .076, .012, .076, 0x5a3820]],
  caldo: () => [[0, .008, 0, .24, .016, .24, 0xf2efe6], [0, .05, 0, .16, .07, .16, 0xf2efe6], [0, .087, 0, .14, .004, .14, 0xc9983a], [.14, .02, .02, .025, .008, .17, 0xb8bec4]],
  auricular: () => [[0, .02, 0, .034, .17, .03, 0x1d2226], [0, .095, -.022, .04, .036, .04, 0x1d2226], [0, -.055, -.022, .04, .036, .04, 0x1d2226]],
  telefono: () => [[0, 0, 0, .072, .145, .01, 0x15181b], [0, 0, .006, .064, .128, .002, 0x8fc0d8]],
  latas: () => [[0, -.05, 0, .008, .12, .008, 0xd9cfb8], ...string(8, [0xb8bec4, 0xc0392b, 0xd8a62a, 0xb8bec4, 0x2f7d6b])],
  // Round, in slices, with the strap over it.
  bombo: () => [...Array.from({ length: 10 }, (_, i) => { const y = -.27 + i * .06, w = 2 * Math.sqrt(.3 * .3 - y * y); return [[0, y, 0, w, .062, .3, 0xb23a2c], [0, y, 0, w * .9, .062, .33, 0xefe8d4], [0, y, 0, w + .02, .062, .05, 0xd8a62a]] }).flat(), [-.2, .3, -.1, .04, .2, .04, 0x4a2c1a], [.2, .3, -.1, .04, .2, .04, 0x4a2c1a]],
  cucurucho: () => [[0, 0, 0, .08, .11, .08, 0xe4dcc4], [0, .065, 0, .09, .03, .09, 0xefe8d4], [-.02, .09, .01, .035, .03, .035, 0x5a3420], [.022, .09, -.012, .035, .03, .035, 0x6b3f22]],
  taburete: () => [[0, .58, 0, .36, .06, .36, 0x4a2c1a], [0, .28, 0, .06, .56, .06, 0x4a2c1a], [0, .02, 0, .34, .04, .34, 0x4a2c1a], [0, .22, 0, .3, .03, .3, 0x3b2314]],
  cinta: () => [...[-4, 0, 4].flatMap(x => [[x, .5, 0, .05, 1, .05, 0x59646a], [x, .02, 0, .3, .04, .3, 0x3b4448]]), ...Array.from({ length: 16 }, (_, i) => [-3.75 + i * .5, .93, 0, .5, .09, .012, i % 2 ? 0xf2efe6 : 0x2f7a4a])],
  escoba: () => [[0, .75, 0, .025, 1.4, .025, 0xb98d56], [0, .06, 0, .32, .14, .06, 0xc9a24a]],
  guantes: () => [[-.03, .02, 0, .08, .025, .18, 0x23262d], [.035, .035, .01, .08, .025, .18, 0x2b3036]],
  // Only a mark: acto2-playa.js fires the shot when it appears.
  fogonazo: () => [[0, 0, 0, .001, .001, .001, 0x000000]],
  vidrios: () => Array.from({ length: 16 }, (_, i) => [.7 * sin(i * 2.4) * (i / 16), .006, .5 * cos(i * 2.4) * (i / 16), .04 + .02 * (i % 3), .006, .03, 0xcfe6ea])
});

// ---- left in the street while a mission lasts ----
// The churros van, by the pavement of Calle Sirius.
const steel = 0xd5d8d8, red = 0xb23a2c, cream = 0xefe8d4;
leave('H09', -119.7, 1708.2, 2.63, [[0, 1.35, 0, 3.6, 1.9, 2, cream], [0, .42, 0, 3.4, .2, 1.8, 0x59646a], [-1.1, .3, 0, .6, .6, 2.05, 0x23262d], [1.1, .3, 0, .6, .6, 2.05, 0x23262d], [0, 2.35, 0, 3.8, .12, 2.2, red], [0, 1.55, 1.01, 2.6, 1, .04, 0x3a2a20], [0, 1.02, 1.2, 2.7, .06, .45, steel], [0, 2.12, 1.45, 2.8, .05, .9, red], [-.7, 1.1, 1.15, .5, .1, .3, 0xc98a3a], [.3, 1.1, 1.15, .7, .1, .3, 0xd29a48], [0, 1.35, 1.04, .3, .5, .02, 0xffd9a0]], [3.7, 2.1, 2.3]);
board('H09', -119.16, 1709.13, 2.63, 2.6, .4, 2.27, (g, w, h) => { g.fillStyle = '#b23a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4ecdb'; g.font = `800 ${h * .7}px Verdana`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHURROS', w / 2, h * .54, w * .9) });
// The chestnut stall, in Plaza Alta.
leave('H11', -670.4, -119.2, PI / 2, [[0, .5, 0, 1.1, .7, .7, 0x2b3036], [0, .9, 0, 1, .1, .62, 0x4a4f52], [-.2, .97, 0, .4, .05, .4, 0x5a3420], [.3, 1, .05, .16, .14, .16, cream], [-.4, .15, 0, .12, .3, .6, 0x15181b], [.4, .15, 0, .12, .3, .6, 0x15181b], [-.45, 1.4, -.25, .09, 1, .09, 0x59646a]], [1.1, .7, 1]);

// ---- the cars for sale in Cortijo Real, each with its price ----
// The list is the one of the mission: [kind, paint, x, z, a, price].
const price = (text, k) => (g, w, h) => { g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#c0281c'; g.font = `800 ${h * .42}px Verdana`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * .38, w * .94); g.fillStyle = '#23262d'; g.font = `700 ${h * .18}px Verdana`; g.fillText('OCASIÓN', w / 2, h * .78, w * .9) };
LOTE.forEach(([kind, , x, z, a, text], i) => {
  // Against the windscreen: ahead of the middle of the car, leaning back.
  const tall = kind === 'van' ? 1.45 : kind === 'crossover' ? 1.32 : 1.12, out = kind === 'van' ? 1.75 : .98;
  board('H12', x + sin(a) * out, z - cos(a) * out, a, .95, .5, tall, price(text, i % 3 ? '#fff6d0' : '#ffffff'), -.5)
});
const sign = (g, w, h) => { g.fillStyle = '#23304a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4ecdb'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * .4}px Verdana`; g.fillText('AUTOMÓVILES COTÁN', w / 2, h * .36, w * .94); g.font = `600 ${h * .2}px Verdana`; g.fillStyle = '#e6a92f'; g.fillText('Compra · Venta · Confianza', w / 2, h * .76, w * .9) };
board('H12', -2686.2, 1775.4, 2.68, 7, 1.4, 4.2, sign);
