// One table for every weapon: hub.weapon indexes into it. `pose` picks how it
// is held (vehicle/driver.js) and `snd` its sound (scene/sfx.js).
//
// mag: rounds before a reload, which takes `load` seconds (`shells`: loaded
// one by one, `load` each). keep: the most spare rounds that can be carried.
// dmg: per pellet up to `range`×.35, falling to dmg×`far` at the full range.
// kick: how far the muzzle climbs per shot (radians), side: how far it
// wanders. noise: metres at which a shot is heard. draw: seconds to bring up.
// price and box: euros for the weapon and for `lot` rounds.
export const WEAPONS = [
  {id: 'fists', name: 'Puños', kind: 'Cuerpo a cuerpo', melee: true, dmg: 13, cool: .42, pose: 'fist', kick: 0, draw: .1},
  {id: 'pistol', name: 'Pistola', kind: '9 mm · semiautomática', mag: 15, keep: 120, load: 1.45, dmg: 15, far: .6, cool: .16, spread: .012, pellets: 1, range: 110, pose: 'pistol', snd: 'pistol', kick: .017, side: .006, push: 2,
    noise: 75, draw: .32, price: 450, box: 30, lot: 30, mods: [1, 2, 8]},
  {id: 'smg', name: 'Subfusil', kind: '9 mm · automático', mag: 30, keep: 240, load: 1.9, dmg: 9, far: .45, cool: .072, auto: true, spread: .034, pellets: 1, range: 75, pose: 'smg', snd: 'smg', kick: .0085, side: .006, push: 2,
    noise: 75, draw: .42, price: 1500, box: 50, lot: 60, mods: [1, 2, 4, 8]},
  {id: 'shotgun', name: 'Escopeta', kind: 'Calibre 12 · corredera', mag: 7, keep: 56, load: .5, shells: true, dmg: 9, far: .2, cool: .85, spread: .085, pellets: 9, range: 38, pose: 'long', snd: 'shotgun', kick: .062, side: .014, push: 7,
    noise: 105, draw: .55, price: 1900, box: 40, lot: 14, mods: [4]},
  {id: 'rifle', name: 'Fusil', kind: '7,62 · automático', mag: 30, keep: 240, load: 2.2, dmg: 14, far: .7, cool: .1, auto: true, spread: .018, pellets: 1, range: 160, pose: 'long', snd: 'rifle', kick: .0135, side: .0065, push: 3,
    noise: 120, draw: .55, price: 3600, box: 90, lot: 60, mods: [1, 2, 4, 8]},
  {id: 'sniper', name: 'Francotirador', kind: '.308 · cerrojo', mag: 5, keep: 40, load: 2.7, dmg: 80, far: .9, cool: 1.35, spread: .05, aimed: .02, pellets: 1, range: 320, pose: 'long', snd: 'sniper', kick: .055, side: .008, push: 5, zoom: 16,
    noise: 140, draw: .7, price: 6500, box: 80, lot: 10, mods: [1, 2]},
  {id: 'rpg', name: 'RPG', kind: 'Lanzacohetes', mag: 1, keep: 6, load: 2.8, cool: .9, pose: 'rpg', rocket: true, kick: .05, side: .01, spread: .02, noise: 150, draw: .8, price: 12000, box: 700, lot: 1},
  {id: 'grenade', name: 'Granadas', kind: 'De mano · 2,5 s', mag: 1, keep: 8, load: .35, cool: .8, pose: 'throw', grenade: true, kick: 0, noise: 0, draw: .3, price: 160, box: 160, lot: 1, thrown: true},
  {id: 'sticky', name: 'Bombas lapa', kind: 'A distancia', mag: 1, keep: 5, load: .35, cool: .8, pose: 'throw', sticky: true, kick: 0, noise: 0, draw: .3, price: 280, box: 280, lot: 1, thrown: true}
];
// What can be fitted: a bit each, so a weapon's fittings are one number.
export const MODS = {
  1: {name: 'Silenciador', note: 'Se oye a 16 m', price: 700},
  2: {name: 'Cargador ampliado', note: '+50 % de balas', price: 450},
  4: {name: 'Empuñadura', note: '−30 % de retroceso', price: 380},
  8: {name: 'Visor', note: 'Más aumento y precisión', price: 520}
};
