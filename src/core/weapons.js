// One table for every weapon: hub.weapon indexes into it. `pose` picks how it
// is held (vehicle/driver.js) and `snd` its sound (scene/sfx.js).
//
// mag: rounds before a reload, which takes `load` seconds (`shells`: loaded
// one by one, `load` each). keep: the most spare rounds that can be carried.
// dmg: per pellet up to `range`×.35, falling to dmg×`far` at the full range.
// kick: how far the muzzle climbs per shot (radians), side: how far it
// wanders. noise: metres at which a shot is heard. draw: seconds to bring up.
// price and box: euros for the weapon and for `lot` rounds.
// pat: how the muzzle wanders shot after shot, in units of `side`: the same
// every time, so it can be learnt. back: the share of the climb that comes
// down again, settle: how fast. jolt: how hard the hands and the picture feel
// it. ads: how fast it comes up to the eye, near: how much closer the view
// gets. bite: what it takes from the player in somebody else's hands.
// group: its place among GROUPS, for the wheel and the number keys.
// New ones go at the end: a saved game knows them by their index.
export const WEAPONS = [
  {id: 'fists', name: 'Puños', kind: 'Cuerpo a cuerpo', melee: true, group: 0, dmg: 13, cool: .42, pose: 'fist', kick: 0, draw: .1},
  {id: 'pistol', name: 'Pistola', kind: '9 mm · semiautomática', mag: 15, keep: 120, load: 1.45, dmg: 15, far: .6, cool: .16, spread: .012, pellets: 1, range: 110, pose: 'pistol', snd: 'pistol', kick: .019, side: .006, push: 2, group: 1, pat: [.4, -.7, .5, .8, -.6, -.3], back: .8, settle: 11, jolt: .75, ads: 13, bite: 7,
    noise: 75, draw: .32, price: 450, box: 30, lot: 30, mods: [1, 2, 8]},
  {id: 'smg', name: 'Subfusil', kind: '9 mm · automático', mag: 30, keep: 240, load: 1.9, dmg: 9, far: .45, cool: .072, auto: true, spread: .034, pellets: 1, range: 75, pose: 'smg', snd: 'smg', kick: .0085, side: .006, push: 2, group: 2, pat: [.2, .5, .9, .6, -.2, -.8, -1.1, -.7, .1, .8], back: .55, settle: 9, jolt: .42, ads: 12, bite: 4,
    noise: 75, draw: .42, price: 1500, box: 50, lot: 60, mods: [1, 2, 4, 8]},
  {id: 'shotgun', name: 'Escopeta', kind: 'Calibre 12 · corredera', mag: 7, keep: 56, load: .5, shells: true, dmg: 9, far: .2, cool: .85, spread: .085, pellets: 9, range: 38, pose: 'long', snd: 'shotgun', kick: .062, side: .014, push: 7, group: 3, pat: [.5, -.6], back: .85, settle: 6, jolt: 1.5, ads: 9, bite: 9,
    noise: 105, draw: .55, price: 1900, box: 40, lot: 14, mods: [4]},
  {id: 'rifle', name: 'Fusil', kind: '7,62 · automático', mag: 30, keep: 240, load: 2.2, dmg: 14, far: .7, cool: .1, auto: true, spread: .018, pellets: 1, range: 160, pose: 'long', snd: 'rifle', kick: .0135, side: .0068, push: 3, group: 4, pat: [0, .3, .7, 1, .9, .3, -.5, -1.1, -1.3, -.8, 0, .7], back: .6, settle: 8, jolt: .7, ads: 9.5, bite: 6,
    noise: 120, draw: .55, price: 3600, box: 90, lot: 60, mods: [1, 2, 4, 8]},
  {id: 'sniper', name: 'Francotirador', kind: '.308 · cerrojo', mag: 5, keep: 40, load: 2.7, dmg: 80, far: .9, cool: 1.35, spread: .05, aimed: .02, pellets: 1, range: 320, pose: 'long', snd: 'sniper', kick: .055, side: .008, push: 5, group: 5, pat: [.4, -.5], back: .9, settle: 5, jolt: 1.6, ads: 7, bite: 20, zoom: 16,
    noise: 140, draw: .7, price: 6500, box: 80, lot: 10, mods: [1, 2]},
  {id: 'rpg', name: 'RPG', kind: 'Lanzacohetes', mag: 1, keep: 6, load: 2.8, cool: .9, pose: 'rpg', rocket: true, kick: .05, side: .01, group: 6, back: .8, settle: 5, jolt: 1.4, ads: 6, spread: .02, noise: 150, draw: .8, price: 12000, box: 700, lot: 1},
  {id: 'grenade', name: 'Granadas', kind: 'De mano · 2,5 s', mag: 1, keep: 8, load: .35, cool: .8, pose: 'throw', grenade: true, group: 7, kick: 0, noise: 0, draw: .3, price: 160, box: 160, lot: 1, thrown: true},
  {id: 'sticky', name: 'Bombas lapa', kind: 'A distancia', mag: 1, keep: 5, load: .35, cool: .8, pose: 'throw', sticky: true, group: 8, kick: 0, noise: 0, draw: .3, price: 280, box: 280, lot: 1, thrown: true},
  {id: 'knife', name: 'Cuchillo', kind: 'De faena · en silencio', melee: true, blade: true, group: 0, dmg: 34, cool: .36, pose: 'knife', kick: 0, draw: .16},
  {id: 'revolver', name: 'Revólver', kind: '.44 · seis tiros', mag: 6, keep: 48, load: 2.3, dmg: 44, far: .7, cool: .42, spread: .010, pellets: 1, range: 130, pose: 'pistol', snd: 'revolver', kick: .05, side: .010, push: 6, group: 1, pat: [.6, -.8, .3], back: .85, settle: 7, jolt: 1.45, ads: 10, bite: 14, caseless: true,
    noise: 115, draw: .42, price: 1400, box: 45, lot: 12, mods: [8]},
  {id: 'sawnoff', name: 'Recortada', kind: 'Calibre 12 · dos cañones', mag: 2, keep: 40, load: 1.75, dmg: 9.5, far: .08, cool: .24, spread: .17, aimed: .8, pellets: 13, range: 20, pose: 'smg', snd: 'sawnoff', kick: .085, side: .02, push: 11, group: 3, pat: [-.7, .8], back: .8, settle: 6, jolt: 2, ads: 12, bite: 16, caseless: true,
    noise: 115, draw: .4, price: 1100, box: 40, lot: 14, mods: []},
  {id: 'carbine', name: 'Carabina', kind: '5,56 · ráfagas de tres', mag: 30, keep: 210, load: 1.95, dmg: 17, far: .75, cool: .34, burst: 3, gap: .058, spread: .014, aimed: .28, pellets: 1, range: 200, pose: 'long', snd: 'carbine', kick: .0095, side: .004, push: 3, group: 4, pat: [.2, .8, -1], back: .9, settle: 12, jolt: .5, ads: 12, near: .55, bite: 6,
    noise: 110, draw: .45, price: 4200, box: 95, lot: 60, mods: [1, 2, 4, 8]},
  {id: 'lmg', name: 'Ametralladora', kind: '7,62 · cinta de cien', mag: 100, keep: 300, load: 4.4, dmg: 17, far: .75, cool: .085, auto: true, steady: true, spread: .05, aimed: .5, pellets: 1, range: 190, pose: 'long', low: true, snd: 'lmg', kick: .0105, side: .011, push: 4, group: 4, pat: [.5, -.6, .9, -.2, -1, .7, .3, -.8], back: .45, settle: 6, jolt: .85, ads: 5.5, bite: 6,
    noise: 140, draw: .95, price: 8800, box: 210, lot: 100, mods: [4]},
  {id: 'launcher', name: 'Lanzagranadas', kind: '40 mm · tambor de cuatro', mag: 4, keep: 20, load: .72, shells: true, dmg: 0, cool: .62, lob: 'shell', pose: 'long', low: true, snd: 'thump', kick: .038, side: .012, group: 6, pat: [.5, -.4], back: .85, settle: 6, jolt: 1.5, ads: 8, spread: .012, pellets: 1, range: 150,
    noise: 85, draw: .7, price: 9500, box: 360, lot: 4, mods: [], caseless: true},
  {id: 'molotov', name: 'Cóctel molotov', kind: 'Fuego en el suelo · 9 s', mag: 1, keep: 6, load: .4, cool: .85, pose: 'throw', lob: 'fire', group: 7, kick: 0, noise: 0, draw: .35, price: 120, box: 120, lot: 1, thrown: true},
  {id: 'smoke', name: 'Granada de humo', kind: 'Tapa la vista · 16 s', mag: 1, keep: 6, load: .35, cool: .8, pose: 'throw', lob: 'smoke', group: 7, kick: 0, noise: 0, draw: .3, price: 90, box: 90, lot: 1, thrown: true},
  {id: 'shock', name: 'Pistola eléctrica', kind: 'Aturde seis segundos', mag: 1, keep: 24, load: 1.3, dmg: 1, far: 1, cool: .5, shock: true, spread: .008, pellets: 1, range: 11, pose: 'pistol', snd: 'zap', kick: .006, side: .004, push: 0, group: 1, back: 1, settle: 12, jolt: .4, ads: 13, caseless: true,
    noise: 14, draw: .3, price: 650, box: 40, lot: 6, mods: []}
];
// The sorts of weapon, in the order of the number keys.
export const GROUPS = ['Mano', 'Cortas', 'Subfusil', 'Escopetas', 'Automáticas', 'Precisión', 'Lanzadores', 'Granadas', 'Lapa'];
// What can be fitted: a bit each, so a weapon's fittings are one number.
export const MODS = {
  1: {name: 'Silenciador', note: 'Se oye a 16 m', price: 700},
  2: {name: 'Cargador ampliado', note: '+50 % de balas', price: 450},
  4: {name: 'Empuñadura', note: '−30 % de retroceso', price: 380},
  8: {name: 'Visor', note: 'Más aumento y precisión', price: 520}
};
