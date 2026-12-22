// One table for every weapon: hub.weapon indexes into it. The pose picks
// the hand layout in driver.js, snd the effect in sfx.js. dmg is the car
// damage per bullet or punch (a street car has 100 hp, a van 140).
// mag: rounds before a reload, which takes `load` seconds.
export const WEAPONS = [
  {name: 'Puños', dmg: 4, cool: .45, melee: true, pose: 'fist', snd: 'punch'},
  {name: 'Pistola', mag: 15, load: 1.2, dmg: 15, cool: .2, spread: .006, pellets: 1, range: 120, pose: 'pistol', snd: 'pistol', kick: .012, push: 2},
  {name: 'Subfusil', mag: 30, load: 1.6, dmg: 7, cool: .065, auto: true, spread: .07, pellets: 1, range: 45, pose: 'smg', snd: 'smg', kick: .006, push: 2},
  {name: 'Escopeta', mag: 6, load: 2.2, dmg: 9, cool: 1, spread: .1, pellets: 8, range: 30, pose: 'long', snd: 'shotgun', kick: .05, push: 7},
  {name: 'Fusil', mag: 30, load: 1.9, dmg: 12, cool: .1, auto: true, spread: .024, pellets: 1, range: 120, pose: 'long', snd: 'rifle', kick: .012, push: 3},
  {name: 'Francotirador', mag: 5, load: 2.4, dmg: 75, cool: 1.5, spread: 0, pellets: 1, range: 250, pose: 'long', snd: 'sniper', kick: .05, push: 5, zoom: 20},
  {name: 'RPG', mag: 1, load: 1.8, cool: 1.2, rocket: true, pose: 'rpg', snd: 'launch'},
  {name: 'Granadas', cool: 1, grenade: true, pose: 'throw', snd: 'whoosh'},
  {name: 'Bombas lapa', cool: .6, sticky: true, pose: 'throw', snd: 'whoosh'}
];
