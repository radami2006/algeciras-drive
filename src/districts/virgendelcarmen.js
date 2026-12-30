import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, buildings, floor, hypot, max, min } from '../core/network.js';
import { insideRing, solids, solidLists } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, box, camera, quad, scene } from '../scene/world.js';
import { ID, planOf, sheet, terrace } from '../scene/barrios.js';
import { luck } from './campo.js';
register({ get virgendelcarmen() { return virgendelcarmen } });

// The town side of avenida Virgen del Carmen, from the Cámara de Comercio to
// the Moroccan consulate, block by block. Consulted in December 2026, only by
// eye, in Google Street View (google.com/maps, images up to 2026), face on
// every 25 m. What was taken from there: storeys, the colours of each block,
// how its terraces, bays and piers alternate, and what kind of shop is below.
// Outlines are those of the cadastre; measures are approximate, and the trade
// names are of this game except those of the buildings themselves.

// A front is a run of bays, repeated along the wall:
// P pier with a window, standing out · N the same, blind · W window in the
// flat wall · T terrace · G glazed bay · F thin fin · H zigzag white pier.
const soft = k => { const c = [k >> 16, k >> 8 & 255, k & 255], hi = max(...c), lo = min(...c), f = .34 * (hi - lo) / 255 + .1; return c.reduce((s, v) => s * 256 + Math.round(v + (255 - v) * f), 0) };
const WIDTH = { P: 3, N: 1.1, W: 3, T: 4.4, G: 4, F: .45, H: 1.2, O: 2.6 };
const IRON = 'iron', GLASS = 'glass';
const SHOP = { veleta: 52, fruta: 53, pelo: 54, ferreteria: 55, horno: 56, ultramarinos: 57, cierre: 25, reja: 33, luna: 27, puerta: 24 };
const { cierre, reja, luna, puerta, veleta, fruta, pelo, ferreteria, horno, ultramarinos } = SHOP;

// Key: first corner of the outline. h: height; base: height of the ground
// floor and its mezzanine; run: bays; shops: panels along the pavement;
// fascia: colours over them; all: the front turns every street corner.
const FRONTS = {
  // ---- calle Pérez Arriete
  '-711.7,-1366.1': { base: 4, run: 'WTW', wall: 0xf0e2b0, rail: IRON, trim: 0xd9a77e, side: 0xeedfae, shops: [cierre, luna, reja], ground: 0xe6d9b8, attic: 0xc97f5c },
  '-696,-1336.9': { base: 4, run: 'WTWW', wall: 0xeac09c, rail: 0xd59a78, trim: 0xb8694c, side: 0xe9bf9d, shops: [luna, veleta, reja], fascia: [0x7b8a8c], ground: 0xd9d2c4, attic: 0xc97f5c },
  '-698.3,-1290.6': { h: 18.6, base: 4.1, run: 'WWGW', wall: 0xc9c5ba, trim: 0xb7b3a8, side: 0xd9d6cc, shops: [luna, luna, puerta], fascia: [0x2f7d5a, 0x2f7d5a, 0xc9c5ba], ground: 0xb9b5ab },
  '-699.2,-1290.6': { base: 4.1, run: 'TT', wall: 0xf1f0ea, rail: 0xeceae2, trim: 0xf4f3ee, side: 0xecebe4, shops: [luna, ferreteria], fascia: [0x3d6f8f], ground: 0xd6d3c8 },
  '-675.2,-1265.3': { base: 3.9, run: 'WW', wall: 0xb8674e, trim: 0x9c5440, side: 0xb8674e, shops: [veleta, luna], ground: 0x9a9184 },
  '-680.6,-1253.4': { base: 4, run: 'WTP', wall: 0xf0ddb0, alt: 0xd89470, rail: GLASS, trim: 0xe9d9b6, side: 0xdd9c78, shops: [luna, puerta, luna], fascia: [0xe8e6de, 0x2f9d52], ground: 0xeceae2 },
  '-679.5,-1241.4': { base: 4.2, run: 'NWNWNW', wall: 0xeceae6, alt: 0xa39c96, trim: 0xd8d5cf, side: 0xe2dfd8, shops: [luna, luna, puerta], fascia: [0xd55f98, 0xc9c6bd, 0xd55f98], ground: 0xb7b2aa },
  '-694.8,-1237.7': { base: 3.9, run: 'WTGW', wall: 0xf1e3ae, rail: 0xe9dba9, trim: 0xf6edcb, side: 0xf2dcae, shops: [ultramarinos, luna, luna, fruta], fascia: [0x24382c, 0x24408c, 0x24408c, 0x2f7d3c], ground: 0xc8bda2 },
  '-719.4,-1217.1': { base: 3.9, run: 'WTW', wall: 0xf3c27c, rail: IRON, trim: 0xe2a95f, side: 0xf0ba72, shops: [reja, puerta], ground: 0xd9cba8 },
  // ---- the great roundabout
  '-727.5,-834.4': { base: 4.4, run: 'PTTP', wall: 0xf0dfae, rail: 0x7a4f38, trim: 0x8a5a40, side: 0xf0dfae, shops: [luna, puerta, luna, cierre], fascia: [0x17714c, 0x17714c, 0xeeece2], ground: 0xeeebe0, all: 1 },
  '-600.3,-765.3': { base: 4.2, run: 'TWGWT', wall: 0xf0e2b8, rail: 0xb39d88, trim: 0xd8c39c, side: 0xf1e4bd, bands: 0xd9c49b, shops: [puerta, luna, reja], ground: 0xb5aa9b, all: 1 },
  '-572.3,-715.2': { base: 4.2, run: 'TWGWT', wall: 0xf0e2b8, rail: 0xb39d88, trim: 0xd8c39c, side: 0xf1e4bd, bands: 0xd9c49b, shops: [luna, puerta, reja], ground: 0xb5aa9b, all: 1 },
  // ---- from the glorieta to calle Tarifa
  '-530,-536': { h: 18.9, base: 4.3, run: 'GTG', wall: 0xdfe1e2, rail: IRON, trim: 0xf0f0ec, side: 0xdcdedf, shops: [puerta, luna], ground: 0x4a4b4e, all: 1 },
  '-530.8,-542.8': { base: 4.3, run: 'TTTW', wall: 0xe4e6e6, rail: IRON, trim: 0xf0f0ec, side: 0xdcdedf, shops: [luna, luna, pelo], fascia: [0x2c2624], ground: 0x3a3230, all: 1 },
  '-521.2,-460.6': { base: 4.3, run: 'WTTTW', wall: 0xf0dcae, rail: IRON, trim: 0xe5cc98, side: 0xf0ddb2, laundry: 1, shops: [luna, horno, luna, puerta], fascia: [0x8a8792, 0xc8559a, 0xb9403a, 0x8a8792], ground: 0x9d9aa3 },
  '-537.3,-438.1': { base: 4.1, run: 'PTTP', wall: 0xd2936a, rail: 0xa9603f, trim: 0xb06a47, side: 0xd2936a, laundry: 1, shops: [horno, luna, puerta, cierre], fascia: [0xd9cbb2, 0xc77a50, 0xe0a24a], ground: 0xcf8a60, awn: 0xe6ddc9 },
  '-548.5,-377.7': { base: 4.4, run: 'HTHG', wall: 0xf4f4f0, rail: 0x5b6063, trim: 0xf4f4f0, side: 0xf0f0ec, shops: [cierre, luna, puerta], ground: 0xeeeeea },
  '-550.9,-365.9': { base: 4.4, run: 'HTHG', wall: 0xf4f4f0, rail: IRON, trim: 0xf4f4f0, side: 0xf0f0ec, shops: [luna, puerta, cierre], fascia: [0xf4f4f0, 0x3b73a8], ground: 0xeeeeea, sign: 'COLEGIO DE ENFERMERÍA' },
  '-540.8,-333.8': { base: 4.3, run: 'TTT', wall: 0xd9d6d4, rail: IRON, trim: 0xb9675c, side: 0xd9d6d2, laundry: 1, shops: [luna, cierre, puerta], fascia: [0x3c4650, 0xb03a3a, 0xc9c5c0], ground: 0xa8a5a3 },
  '-528.4,-317': { base: 4.3, run: 'TTT', wall: 0xd9d6d4, rail: IRON, trim: 0xb9675c, side: 0xd9d6d2, laundry: 1, shops: [puerta, luna, horno], fascia: [0xc9c5c0, 0x3b73a8, 0xd77b2f], ground: 0xa8a5a3 },
  '-555.1,-311.6': { base: 4.2, run: 'WTTWP', wall: 0xf5d98d, alt: 0xf4ecd2, rail: IRON, trim: 0xefcf83, side: 0xf0cd80, shops: [luna, puerta, cierre, luna, veleta], fascia: [0x5a6b84, 0xe9e2cc, 0x5a6b84, 0x2c2b2a, 0xb3322a], ground: 0xd9cfb6, awn: 0x35507c },
  // ---- from calle Tarifa to the works
  '-529.8,-451.2': { patio: 0xd9b48c }, '-530.1,-438.1': { patio: 0xcf8a60 }, '-525.1,-429.3': { patio: 0xcf8a60 }, '-527,-397.6': { patio: 0xcf8a60 }, '-539.6,-392.3': { patio: 0xcf8a60 },
  '-536.5,-100.6': { patio: 0xe9ebef }, '-529.3,-109.4': { patio: 0xe9ebef }, '-695.1,-1184.2': { kiosk: 1, h: 3.2 }, '-675.3,-1191.9': { kiosk: 1, h: 3.2 }, '-705.3,-910.3': { kiosk: 1, h: 2.8, wall: 0x9a3a2c },
  '-662.1,-750.6': { base: 3.6, run: 'WTW', wall: 0xf0f0ec, rail: 0xe9e9e4, trim: 0xf6f6f2, side: 0xefefeb, shops: [reja, cierre], ground: 0xd9d8d2, all: 1 },
  '-546.9,-255.9': { base: 4.6, run: 'WTW', wall: 0xeeeeec, rail: IRON, trim: 0xf4f4f1, side: 0xececea, shops: [luna], ground: 0x8d8f91 },
  '-536.1,-255.1': { base: 4.8, run: 'WGGW', wall: 0xf3f3f1, rail: IRON, trim: 0xf4f4f1, side: 0xf0f0ee, all: 1, shops: [luna, puerta, luna], fascia: [0x23262a, 0xdfe0df], ground: 0x2b2e33, blinds: 0x3a63a8 },
  '-546.4,-229': { base: 4.2, run: 'WGWG', wall: 0xb98a68, rail: IRON, trim: 0xece8dd, side: 0xb98a68, bands: 0xece8dd, shops: [cierre, ultramarinos, reja, luna], fascia: [0x23262a, 0xe6e3d8, 0xb9403a], ground: 0xc9c5ba, blinds: 0x3a63a8 },
  '-550.5,-210.5': { base: 4.2, run: 'PTTP', wall: 0xb07f5e, rail: IRON, trim: 0x8d5f45, side: 0xb07f5e, shops: [veleta, luna, reja, cierre], fascia: [0x2c2624, 0xc9a24a, 0xd9e04a], ground: 0x8f8a80 },
  '-547.5,-188.9': { base: 4.2, run: 'GWWG', wall: 0xb98a68, rail: IRON, trim: 0xece8dd, side: 0xb98a68, bands: 0xece8dd, shops: [luna, veleta, fruta, cierre], fascia: [0x23262a, 0x23262a, 0xeceae2, 0xb9403a], ground: 0xc9c5ba, blinds: 0x3a63a8 },
  '-525.6,-130.9': { base: 6.6, mezz: 1, run: 'TTTT', wall: 0xe8d8ae, rail: 0xe0cf9f, trim: 0xd3c08e, side: 0xe7d7ad, solid: 1, shops: [luna, luna, puerta, luna], fascia: [0xb9302e, 0xd8c79a, 0xd8c79a, 0x2f7d6a], ground: 0xe2d2a6, all: 1 },
  '-538.6,-106': { base: 16.6, mezz: 4, run: 'TT', wall: 0xe9ebef, rail: IRON, trim: 0x4b4d52, side: 0xe2e4e8, shops: [cierre, luna, reja], ground: 0xe6e8ec, awn: 0x3f63ae, sign: 'PUENTE EUROPA' },
  '-505.6,-77.2': { split: -77.2, base: 10.2, mezz: 2, run: 'NTNTP', wall: 0xf0e4c4, alt: 0xc67a5b, rail: 0xefe2c0, trim: 0xb4694d, side: 0xf0e4c4, shops: [luna, luna, puerta, horno], fascia: [0xb4694d, 0x3b63a8, 0x6d4b8f, 0xe9e1cc], ground: 0xd8c8a8,
    south: { base: 7.4, mezz: 1, run: 'TNTN', wall: 0xe8d8b8, alt: 0x7a5748, rail: 0xeadbb9, trim: 0x7a5748, side: 0xe8d8b8, shops: [luna, puerta, cierre], fascia: [0x5e463c], ground: 0x6f5b4f } },
  '-495.5,-59': { base: 7, mezz: 1, run: 'WGWG', wall: 0xa23a33, rail: IRON, trim: 0xb8554c, side: 0xa23a33, shops: [horno, luna, puerta, luna], fascia: [0xe6e2d6, 0xc93a2e, 0x2a2c33, 0xe6e2d6], ground: 0xb9b4aa, sign: 'MERCAMAR', ink: ['#f3f3ee', '#2f63b0'] },
  '-484.4,-36.8': { base: 7, mezz: 1, run: 'GTWGT', wall: 0xe3bda3, alt: 0xa5493f, rail: IRON, trim: 0xb0584c, side: 0xe0b9a0, shops: [ultramarinos, luna, reja, luna], fascia: [0xc93a2e, 0xc93a2e, 0xd9cdb8], ground: 0xc9b9a4 },
  '-472.1,-17.9': { base: 6.6, mezz: 1, run: 'GWT', wall: 0xe8c8b0, rail: IRON, trim: 0xb0584c, side: 0xe3bfa6, shops: [luna, cierre, puerta], fascia: [0x2b2c30, 0x2c4f8f], ground: 0xc9bcaa },
  '-464.6,-4.7': { base: 6.6, mezz: 1, run: 'GWT', wall: 0xb4594c, rail: IRON, trim: 0xe3bfa6, side: 0xb4594c, shops: [luna, puerta, luna], fascia: [0x23508f, 0xd9d2c2, 0x2b2c30], ground: 0xc9bcaa },
  '-464.4,-1.4': { base: 6.6, mezz: 1, run: 'GWT', wall: 0xe3bda3, rail: IRON, trim: 0xb0584c, side: 0xe3bfa6, shops: [luna, reja], fascia: [0x2b2c30], ground: 0xc9bcaa },
  '-456.4,8.2': { base: 5.4, run: 'WTTW', wall: 0xe9e2cc, rail: IRON, trim: 0xd9d2bc, side: 0xd3cfc4, shops: [luna, puerta, veleta], fascia: [0xcfc8b6, 0x1f6b4a], ground: 0xb9b4a8, all: 1 },
  // ---- the last blocks, up to calle Segismundo Moret
  '-458.8,28.1': { base: 6.2, run: 'WTTT', wall: 0xaab4bf, rail: 0xdfe2e4, trim: 0x8e98a4, side: 0xaeb7c1, shops: [reja, cierre, luna], ground: 0xb1663f, plain: 1, all: 1 },
  '-439.9,47.1': { base: 7.4, mezz: 1, run: 'WWGWW', wall: 0xdc8f62, rail: IRON, trim: 0xb96f48, side: 0xe0a27a, shops: [luna, puerta, luna, cierre], fascia: [0xf1efe8, 0xf1efe8, 0xb03a34, 0x2c3a6b], ground: 0xa0583a },
  '-433.4,65.6': { base: 5.6, run: 'WTTW', wall: 0xf1c57c, rail: IRON, trim: 0xe0a65a, side: 0xf0cc94, shops: [luna, luna, puerta], fascia: [0x2a63c0], ground: 0xaab0b6 },
  '-442.3,83.9': { base: 6.2, run: 'WGOGW', wall: 0xdcbf8c, rail: IRON, trim: 0xcbab76, side: 0xdcc191, shops: [luna, luna, puerta], fascia: [0xcc2a2a], ground: 0xb7b2a4 },
  '-436.4,114': { h: 18.4, base: 4.4, run: 'FWFWFW', wall: 0xe8e4d8, alt: 0xf3f0e6, rail: IRON, trim: 0x5f8fc0, bands: 0x6f9dca, side: 0xe6dfca, shops: [luna, luna, puerta], fascia: [0x24408c, 0x24408c, 0xdfe0dc], ground: 0xc9a07a },
  '-423.7,111.8': { none: 1 },
  '-425.6,112.1': { base: 7.4, mezz: 1, run: 'TTT', wall: 0x6e675c, rail: 0x8d8676, trim: 0xb7b0a0, side: 0x8f897e, shops: [puerta, luna, luna], fascia: [0x2f8a3c], ground: 0xdedbd0 },
  '-418.8,137.2': { base: 4.6, run: 'WPWGWP', wall: 0xc08d6c, alt: 0xb98464, rail: 0xb07a5a, trim: 0xa36d50, side: 0xbf8b6a, shops: [luna, puerta, luna], fascia: [0x4a4a4c], ground: 0x55504b, all: 1, sign: 'TRANSCOMA', ink: ['#f2f3f5', '#2b52a0'] },
  '-433.2,173.1': { base: 4, run: 'WWW', wall: 0xb9493f, trim: 0xd9d6cc, side: 0xc05a4c, shops: [luna, cierre], fascia: [0x3a4a72], ground: 0x3b3b3e, all: 1 },
  '-423.1,174.4': { base: 4.2, run: 'WWW', wall: 0xcfccc4, trim: 0xb9493f, side: 0xcfccc4, bands: 0xb9493f, green: 1, shops: [luna, luna, puerta], ground: 0x4a4b4e, all: 1 },
  '-409.6,189.1': { tiers: 1, base: 4.6, run: 'S', wall: 0xf3f3f0, trim: 0xf6f6f3, side: 0xf1f1ee, shops: [luna, luna, puerta, luna, horno], fascia: [0xe6e6e2, 0x2c4f9c, 0xd9d9d4, 0xb94a2c], ground: 0xdedcd6, all: 1 },
  '-398.1,229.6': { base: 7.2, mezz: 1, run: 'TTT', wall: 0xf0e2b4, rail: 0x7da3cf, trim: 0xdba052, side: 0xefe0b4, shops: [luna, puerta, luna], fascia: [0xd3a04e, 0x4a6ea8], ground: 0xc9a468 },
  '-408.3,246.7': { base: 7.2, mezz: 1, run: 'TT', wall: 0xb95b41, rail: 0xc56a4e, trim: 0xa34c35, side: 0xb95b41, shops: [luna, puerta], fascia: [0x23508f], ground: 0xb95b41 },
  '-393,251.9': { base: 4.6, run: 'OTTO', wall: 0x7cb4dc, rail: 0xf5f5f2, trim: 0xf5f5f2, side: 0xf0efeb, shops: [luna, puerta, luna], fascia: [0x9c2a26], ground: 0xeeeae0, frame: 0xf5f5f2, blind: 1, sign: 'HOTEL MARINA VICTORIA', ink: ['#c02a26', '#f4f3ee'] },
  // ---- avenida Villanueva and paseo de la Conferencia
  '-342.7,433.8': { base: 7.4, mezz: 1, run: 'WGWT', wall: 0xe8b741, alt: 0x7b5038, rail: 0x7b5038, trim: 0x7b5038, side: 0xe3b54a, shops: [luna, luna, puerta], fascia: [0xc7282e], ground: 0x75645a, all: 1 },
  '-343,387.7': { base: 7.4, mezz: 1, run: 'WGWT', wall: 0xe8b741, alt: 0x7b5038, rail: 0x7b5038, trim: 0x7b5038, side: 0xe3b54a, shops: [luna, luna, puerta], fascia: [0xc7282e], ground: 0x75645a, all: 1 },
  '-381.1,385.7': { base: 3.5, run: 'WTW', wall: 0xf1f0ea, rail: 0xf7f6f1, trim: 0xf7f6f1, side: 0xe9e7df, shops: [reja, cierre, reja], ground: 0xeceae2, all: 1 },
  '-405.5,378.2': { base: 7.2, mezz: 1, run: 'WTOW', wall: 0xa9bbca, rail: 0xe6e8ea, trim: 0x7d8792, side: 0xb4c3cf, shops: [luna, luna, puerta], fascia: [0xb9332f, 0x2b4f9b, 0x2a8a8c], ground: 0x8d9298, all: 1 },
  '-413.3,397.5': { base: 3.6, run: 'W', wall: 0xb4c3cf, trim: 0x7d8792, side: 0xb4c3cf, shops: [cierre, reja], ground: 0x8d9298, all: 1 },
  '-320.2,365.2': { base: 3.6, run: 'WWW', wall: 0xf4f3ee, alt: 0xc3aa82, trim: 0xc3aa82, side: 0xf0efe9, shops: [reja, reja, puerta], ground: 0xf0efe9, all: 1 },
  // ---- calle Segismundo Moret and the square of the consulate
  '-384.8,343': { base: 3.6, run: 'W', wall: 0xc86a42, trim: 0xe0a07c, side: 0xc86a42, shops: [luna, luna, puerta], fascia: [0x3b2a24], awn: 0xd98a3a, ground: 0xc86a42, all: 1 },
  '-358.4,369': { base: 3.6, run: 'W', wall: 0xa34f38, trim: 0xd9cbb4, side: 0xa34f38, shops: [luna, cierre, puerta], ground: 0xcbb994, all: 1 },
  '-380.6,368.7': { base: 3.6, run: 'W', wall: 0xa34f38, trim: 0xd9cbb4, side: 0xa34f38, shops: [cierre, luna], ground: 0xcbb994, all: 1 },
  '-419,362.5': { base: 3.4, run: 'W', wall: 0xdc9079, trim: 0xb9563f, side: 0xdc9079, shops: [reja, puerta], ground: 0xdc9079, all: 1 },
  '-432,285.4': { base: 3.9, run: 'W', wall: 0xf3f3f0, trim: 0xf6f6f3, side: 0xf0f0ec, shops: [cierre, puerta, reja], ground: 0xf0efe9, all: 1 },
  '-441.5,271.7': { base: 3.9, run: 'W', wall: 0xe8cd8c, trim: 0xf2e6c4, side: 0xe6cc90, shops: [reja, puerta, reja], ground: 0xe3c786, all: 1 },
  '-456.8,276.8': { h: 17.2, base: 4.8, run: 'WNWN', wall: 0xeacb84, alt: 0xf1dba4, rail: IRON, trim: 0xf3e3b8, side: 0xe6c988, shops: [reja, puerta, reja], ground: 0xe4c47e, all: 1, ornate: 1 },
  '-480.7,294.6': { base: 3.9, run: 'TT', wall: 0xb54b3c, rail: 0xf3efe6, trim: 0xf3efe6, side: 0xb8574a, shops: [cierre, cierre, puerta], ground: 0xa8483b, all: 1 },
  '-487.4,306.7': { base: 4, run: 'WW', wall: 0xeeeff0, trim: 0x9ba1a8, side: 0xe4e5e7, shops: [puerta, cierre], ground: 0xc57a5c, all: 1 },
  '-500.5,296.6': { base: 4, run: 'WW', wall: 0xeeeff0, trim: 0x9ba1a8, side: 0xe4e5e7, shops: [cierre, puerta], ground: 0xc57a5c, all: 1 },
};
for (const k in FRONTS) if (FRONTS[k].skip) delete FRONTS[k];

// The obstacle of a building follows its new height.
const settleHeight = hub.settleHeight = (p, h) => { for (const list of solidLists(p)) for (const o of list) if (o.p === p) { o.rise = h; o.roof = undefined } };
for (const S of Object.values(FRONTS)) for (const Q of [S, S.south]) if (Q) for (const k of ['wall', 'alt', 'side', 'ground', 'patio', 'trim']) if (Q[k] !== undefined) Q[k] = soft(Q[k]);
const specs = new Map(), own = hub.ownFronts ||= new Set();
for (const b of buildings) {
  const S = FRONTS[b[1][0] + ',' + b[1][1]];
  if (!S) continue;
  specs.set(b[1], S); own.add(b[1]);
  if (S.h) settleHeight(b[1], b[0] = S.h)
}

// ------------------------------------------------------------------ lettering
const board = (e, t, y, w, h, text, [ink, back], r = .16) => {
  const c = document.createElement('canvas'); c.height = 96; c.width = min(1024, Math.round(96 * w / h));
  const g = c.getContext('2d');
  if (back) { g.fillStyle = back; g.fillRect(0, 0, c.width, 96) }
  g.fillStyle = ink; g.font = '700 70px Verdana, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 50, c.width * .94);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), hub.lightMaterial(new T.MeshBasicMaterial({ map, alphaTest: back ? 0 : .4 }), 'sign'));
  m.position.set(e.x + e.u * t + e.nx * r, y, e.z + e.v * t + e.nz * r);
  m.rotation.y = Math.atan2(e.nx, e.nz);
  m.layers.set(2); // no shadow of its own
  scene.add(m);
  return m
};

// ------------------------------------------------------------------- drawing
function dress(h, p, detail, style, S0) {
  h = S0.h ?? h;
  const plan = planOf(h, p, style), level = elevation(p[0], p[1]), flip = plan.n > 0;
  if (S0.patio !== undefined) S0 = { base: 9, wall: S0.patio, side: S0.patio, ground: S0.patio, trim: S0.patio, shops: [horno, luna, puerta], run: 'W' };
  // The low transformer house under the plane trees, with its posters.
  if (S0.kiosk) S0 = { base: 3, wall: S0.wall ?? 0xd9cc9f, side: S0.wall ?? 0xd9cc9f, ground: S0.wall ?? 0xd9cc9f, trim: S0.wall ?? 0xb8ac86, shops: [reja], run: 'W', low: 1 };
  if (S0.tiers) h = 21.4;
  terrace(p, h, 0xd9d2c6);
  // One level for the first floor, over the pavement of the avenue.
  let sum = 0, long = 0, peak = -1e9;
  for (const e of plan.edges) if (e.d > 2.4 && (e.kind === 'front' || e.kind === 'party' && e.from < 6) && e.nx > .45) { const y = elevation(e.mx, e.mz) - level; sum += y * e.d; long += e.d; peak = max(peak, y) }
  const B0 = long ? max(sum / long, peak - 1) : 0;
  for (const e of plan.edges) {
    if (e.kind === 'none' || e.kind === 'hidden' && !S0.tiers) continue;
    const S = S0.split !== undefined && e.mz > S0.split ? S0.south : S0;
    const { x, z, u, v, nx, nz, d } = e, light = .8 + .24 * (v - u * .65) * plan.n;
    const pt = (t, y, r = 0) => [x + u * t + nx * r, y, z + v * t + nz * r];
    const wall = (a, b, y, Y, k, r = 0, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), k, light * f);
    const flat = (a, b, y, r, R, k, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, y, R), pt(a, y, R), k, light * f);
    const cheek = (t, y, Y, r, R, k, f = .8) => quad(pt(t, y, r), pt(t, y, R), pt(t, Y, R), pt(t, Y, r), k, light * f);
    const pane = (a, b, y, Y, id, n, m, k, r = 0) => sheet(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), id, n, m, k, light, flip, luck(x + a, z));
    const block = (a, b, y, Y, R, k) => { wall(a, b, y, Y, k, R); flat(a, b, Y, 0, R, k, 1.1); flat(a, b, y, 0, R, k, .6); cheek(a, y, Y, 0, R, k); cheek(b, y, Y, 0, R, k, .72) };
    const street = t => elevation(x + u * t, z + v * t) - level;
    const foot = min(street(0), street(d)) - .6;
    // The patios between the piers of a tower are closed below by a shop.
    const patio = e.kind === 'party' && e.from > -1e9 && e.from < 7 && h > 14 && nx > .45;
    if (!patio && (e.kind === 'party' || e.kind === 'hidden')) {
      const y = e.from > -1e9 ? max(foot, e.from - .4) : foot;
      if (y < h) { wall(0, d, y, h, S.side); block(0, d, h - .1, h + .8, .06, S.side) }
      continue
    }
    const high = max(street(0), street(d)), B = S.base + B0, front = patio || d > 2.4 && e.kind !== 'rear' && (nx > .45 || S.all);
    if (S.blind && nz > .6) { wall(0, d, foot, h, S.side); block(0, d, h - .1, h + .9, .08, S.side); continue }
    if (h < 5 || S.low) { wall(0, d, foot, h, S.ground); const s = high + .08; if (d > 1.5 && nx > .45) pane(.2, d - .2, s, min(h - .3, s + 2.75), S.shops[floor(luck(x, z) * 3)], max(1, Math.round(d / 4)), 1, 0xffffff, .04); block(0, d, h - .2, h + .5, .1, S.trim); continue }
    const floors = max(1, Math.round((h - B) / 3.02)), H = (h - B) / floors;
    // Coping of the roof.
    block(-.05, d + .05, h - .12, h + .95, .1, S.attic ?? S.trim);
    if (d <= 2.4) { wall(0, d, foot, h, S.wall); continue }
    // ---- ground floor
    wall(0, d, foot, B, S.ground);
    const street2 = !patio && (e.kind === 'front' || front);
    if (street2) {
      const n = max(1, Math.round(d / 4.3)), w = d / n;
      for (let k = 0; k < n; k++) {
        const a = k * w + .22, b = (k + 1) * w - .22, s = max(street(a), street(b)) + .08, top = min(B - .5, s + 2.75);
        const q = front ? k : k * 2 + 1, id = front || S.all || luck(x + k, z) < .4 ? S.shops[q % S.shops.length] : cierre;
        if (top - s < 1.6) continue;
        pane(a, b, s, top, id, 1, 1, 0xffffff, .04);
        const f = S.fascia?.[q % S.fascia.length];
        if (f !== undefined && front) block(a - .1, b + .1, top, min(B - .12, top + .72), .16, f);
        if (S.awn !== undefined && front && k % 2 === 0 && detail) {
          quad(pt(a, top, .1), pt(b, top, .1), pt(b, top - .5, 1.3), pt(a, top - .5, 1.3), S.awn);
          wall(a, b, top - .72, top - .5, S.awn, 1.3)
        }
      }
      if (S.mezz) {
        const s = high + 3.7, rows = S.mezz;
        if (B - s > 1.6) pane(0, d, s, B - .15, S.plain ? ID.lisa : rows > 1 ? ID.lisa : ID.corrida, max(1, Math.round(d / 3.3)), max(1, rows), S.ground, .03)
      }
    }
    block(0, d, B - .16, B + .06, front ? .3 : .08, S.trim);
    // ---- storeys
    if (!front) {
      wall(0, d, B, h, S.side);
      const m = max(1, Math.round(d / 5.2)), w = d / m;
      if (d > 4) for (let k = 0; k < m; k++) pane((k + .5) * w - 1.6, (k + .5) * w + 1.6, B, h - .15, e.kind === 'rear' && k % 2 ? ID.ventanuco : ID.lisa, 1, floors, S.side, .02);
      continue
    }
    if (S.tiers) {
      // Ribbon windows between white bands, stepping back at the sixth floor.
      const m = max(1, Math.round(d / 3.4));
      for (let j = 0; j < floors; j++) {
        const y = B + j * H;
        pane(0, d, y, y + H, ID.corrida, m, 1, S.wall);
        block(0, d, y - .1, y + .22, .16, S.trim)
      }
      continue
    }
    let len = 0; for (const c of S.run) len += WIDTH[c];
    const reps = max(1, Math.round(d / len)), bays = [];
    if (reps === 1 && d < len * .62) { const m = max(1, Math.round(d / 3.6)); for (let i = 0; i < m; i++) bays.push([S.run.includes('T') && i % 2 === 0 ? 'T' : 'W', 1]) }
    else for (let r = 0; r < reps; r++) for (const c of S.run) bays.push([c, WIDTH[c]]);
    const sum = bays.reduce((s, b) => s + b[1], 0), out = 1.05;
    let a = 0;
    bays.forEach(([c, w0], i) => {
      const b = a + w0 * d / sum, w = b - a, own = luck(x + a, z + i), alt = S.alt ?? S.wall, k = 'PNF'.includes(c) ? alt : S.wall;
      if (c === 'P' || c === 'N') {
        if (c === 'P') pane(a, b, B, h - .1, ID.lisa, 1, floors, k, out); else wall(a, b, B, h - .1, k, out);
        cheek(a, B, h, 0, out, k); cheek(b, B, h, 0, out, k, .72); flat(a, b, B, 0, out, k, .6)
      } else if (c === 'W' || c === 'O') {
        pane(a, b, B, h - .1, c === 'O' ? ID.ventanuco : ID.lisa, 1, floors, k);
        if (S.frame && detail) for (let j = 0; j < floors; j++) { const m = (a + b) / 2, y = B + j * H + .75; for (const [p0, p1, q0, q1] of [[-.75, -.55, 0, 1.5], [.55, .75, 0, 1.5], [-.75, .75, 1.3, 1.5], [-.75, .75, -.12, .1]]) block(m + p0, m + p1, y + q0, y + q1, .1, S.frame) }
        if (S.green) for (let j = 0; j < floors; j++) wall(a + .5, b - .5, B + j * H + 1.02, B + j * H + 2.35, 0x9cc9b4, .03)
      } else if (c === 'F') {
        block(a, b, B, h + .5, .5, k)
      } else if (c === 'H') {
        // White prefabricated piers whose edge zigzags from floor to floor.
        wall(a, b, B, h, S.wall, out * .5);
        for (let j = 0; j < floors; j++) {
          const y = B + j * H, m = (a + b) / 2, s = w * .32, l = w * .95;
          for (const [y0, y1, A, C] of [[0, .3, s, s], [.3, .5, s, l], [.5, .8, l, l], [.8, 1, l, s]])
            quad(pt(m - A, y + H * y0, out + .12), pt(m + A, y + H * y0, out + .12), pt(m + C, y + H * y1, out + .12), pt(m - C, y + H * y1, out + .12), j % 2 ? 0xf6f6f3 : 0xeceef0, light)
        }
      } else if (c === 'G') {
        pane(a, b, B, h - .1, ID.galeria, 1, floors, S.wall, .7);
        cheek(a, B, h, 0, .7, S.wall); cheek(b, B, h, 0, .7, S.wall, .72); flat(a, b, B, 0, .7, S.trim, .6);
        if (S.blinds && detail) for (let j = 0; j < floors; j++) if (luck(own * 99, j) < .2) {
          const y = B + j * H + H * .9;
          quad(pt(a + .1, y, .72), pt(b - .1, y, .72), pt(b - .1, y - .6, 1.35), pt(a + .1, y - .6, 1.35), S.blinds)
        }
      } else {
        // Terrace: dark back wall, slab and rail; some were glazed in later.
        pane(a, b, B, h - .1, ID.fondo, 1, floors, S.wall, .02);
        const solid = typeof S.rail === 'number';
        for (let j = 0; j < floors; j++) {
          const y = B + j * H, r = out, q = luck(own * 97, j * 3 + 1);
          wall(a, b, y - .08, y + .14, S.trim, r);
          flat(a, b, y - .08, 0, r, S.trim, .55);
          if (!detail) { if (solid) wall(a, b, y + .14, y + 1.05, S.rail, r); else hub.front(pt(a, y + .14, r), pt(b, y + .14, r), pt(b, y + 1.05, r), pt(a, y + 1.05, r), 64, max(1, Math.round(w / 1.9)), 1, light); continue }
          flat(a, b, y + .14, 0, r, 0xc9b9a4);
          if (q < (S.solid ? .22 : .3)) pane(a, b, y + .14, y + H - .08, ID.galeria, 1, 1, solid ? 0xffffff : S.wall, r - .02);
          if (solid) { wall(a, b, y + .14, y + 1.02, S.rail, r); flat(a, b, y + 1.02, r - .14, r + .03, S.rail, 1.1); wall(a, b, y + .14, y + 1.02, S.rail, r - .14, .7) }
          else if (S.rail === GLASS) { wall(a, b, y + .14, y + 1, 0x9dbcbf, r); wall(a, b, y + 1, y + 1.06, 0xe3e6e3, r + .02) }
          else hub.front(pt(a, y + .14, r), pt(b, y + .14, r), pt(b, y + 1.05, r), pt(a, y + 1.05, r), 64, max(1, Math.round(w / 1.9)), 1, light);
          if (low) continue;
          if (q > .84) {
            // A rolled-down awning, green, blue or striped.
            const kk = [0x3f7d5c, 0x3b67a6, 0xb98a5c, 0x8c3b34][floor(q * 997) % 4], Y = y + H - .2;
            quad(pt(a + .15, Y, r - .1), pt(b - .15, Y, r - .1), pt(b - .15, Y - .85, r + .55), pt(a + .15, Y - .85, r + .55), kk)
          } else if (S.laundry && q > .6 && q < .74) pane(a + .5, b - .6, y + .5, y + 1.25, ID.cloth, 1, 1, 0xffffff, r + .22)
        }
        const next = bays[i + 1]?.[0], prev = bays[i - 1]?.[0];
        if (prev !== 'P' && prev !== 'N') cheek(a, B, h, 0, prev === 'T' ? out - .1 : out, S.wall);
        if (next !== 'T' && next !== 'P' && next !== 'N') cheek(b, B, h, 0, out, S.wall, .72);
        flat(a, b, h - .02, 0, out + .1, S.trim)
      }
      a = b
    });
    if (S.ornate) {
      // Heavy cornices, and a parapet with crests over every other bay.
      block(0, d, h - 3.5, h - 3.2, .7, S.trim); block(0, d, h - .5, h + .1, 1.25, S.trim); block(0, d, h + .1, h + 1.3, .25, S.alt);
      if (detail) for (let k = 0, n = max(1, Math.round(d / 4.2)); k < n; k++) {
        const m = (k + .5) * d / n; block(m - .3, m + .3, h + 1.3, h + 2.3, .3, S.trim);
        if (k % 3 === 1) { block(m - 1.5, m + 1.5, h + 1.3, h + 2.1, .3, S.wall); block(m - .8, m + .8, h + 2.1, h + 3, .3, S.trim) }
        for (let j = 0; j < floors; j++) block(m - 1.1, m + 1.1, B + j * H - .05, B + j * H + .12, 1.35, S.trim)
      }
    }
    if (S.bands) for (let j = 1; j <= floors; j++) wall(0, d, B + j * H - .42, B + j * H - .12, S.bands, .03)
  }
  if (S0.tiers) {
    // The tower of the offices, set back over the podium: a grid of small windows.
    const { box: q } = plan, W = min(30, q.len * .62), D = min(15, q.dep * .5), P = (u, v, y) => [q.cx + u * q.c - v * q.s, y, q.cz + u * q.s + v * q.c], c = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]];
    c.forEach(([a, b], i) => { const [A, B] = c[(i + 1) % 4], l = hypot(A - a, B - b); sheet(P(a, b, h), P(A, B, h), P(A, B, 40), P(a, b, 40), ID.lisa, Math.round(l / 2.5), 6, S0.wall, [.8, .95, 1.03, .86][i]) });
    box(q.cx, 40, q.cz, W + .4, .7, D + .4, S0.trim, q.a)
  }
  if (!detail) return;
  // Lift houses and tanks.
  const { box: q } = plan, c = (a, b) => [q.cx + a * q.c - b * q.s, q.cz + a * q.s + b * q.c];
  for (const [a, w] of [[-.22, 5], [.24, 3.6]]) {
    const [X, Z] = c(a * q.len, 0);
    if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => { const [x, z] = c(a * q.len + i * w * .6, j * 2.2); return insideRing(x, z, p) })) continue;
    box(X, h, Z, w, 2.7, 4, S0.side ?? S0.wall, q.a); box(X, h + 2.7, Z, w + .3, .16, 4.3, 0xd3cdc0, q.a)
  }
}

const before = hub.building;
hub.building = (h, p, detail, style) => {
  const S = specs.get(p);
  if (S?.none) return;
  if (S) dress(h, p, detail, style, S); else before(h, p, detail, style)
};

// Names over the longest front towards the avenue.
for (const [p, S] of specs) {
  if (!S.sign) continue;
  const b = buildings.find(b => b[1] === p), plan = planOf(b[0], p, b[2]), front = plan.edges.filter(e => e.d > 5 && e.nx > .45 && e.kind === 'front').sort((a, b) => b.d - a.d)[0];
  if (!front) continue;
  const H = S.sign.length > 16 ? .95 : 1.15, w = min(front.d - 1, S.sign.length * H * .72), y = elevation(front.mx, front.mz) + (S.mezz > 1 ? 7.6 : S.base - .75);
  board(front, front.d / 2, y, w, H, S.sign, S.ink ?? ['#f4f5f7', '#2d5fae'], S.mezz > 1 ? .14 : .4);
  // The blind end of the hotel carries its name again, high up.
  if (S.sign.startsWith('HOTEL')) { const e = plan.edges.filter(e => e.nz > .6).sort((a, b) => b.d - a.d)[0]; if (e) board(e, e.d * .45, elevation(p[0], p[1]) + 25, min(22, e.d * .7), 1.5, S.sign, ['#5b9bd0', null], .1) }
}

const virgendelcarmen = { FRONTS, specs, board };
export { virgendelcarmen, board };
