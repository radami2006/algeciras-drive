// Lo que comparten los datos de todos los actos: sitios y encuadres de siempre.
// Sin importaciones ni efectos: también lo leen las herramientas de tools/.

// Sitios de la ciudad, en metros (+X este, +Z sur). r: radio para empezar una misión.
export const SITIOS = {
  casa: {x: -162, z: 2500, r: 7, place: 'Casa de los Barea'},          // calle de la Trucha
  taller: {x: -137, z: 1290, r: 8, place: 'Taller de Nerea'},          // muelle de El Saladillo
  remedios: {x: -155, z: 995, r: 8, place: 'Muelle de El Saladillo'},
  llano: {x: -391, z: -397, r: 8, place: 'Llano Amarillo'},
  lista: {x: -48, z: -315, r: 8, place: 'Zona de camiones'},           // donde Toñi lee la lista
  mercado: {x: -474, z: 80, r: 7, place: 'Mercado Torroja'},
  plazaAlta: {x: -624, z: -150, r: 8, place: 'Plaza Alta'},
  carmen: {x: -508, z: -258, r: 7, place: 'Avenida Virgen del Carmen'},
  getares: {x: -440, z: 3635, r: 8, place: 'Getares'},                 // orilla en (-250, 3600)
  carnero: {x: 1170, z: 5710, r: 8, place: 'Punta Carnero'},           // faro en (1220, 5868)
  palmones: {x: 560, z: -5180, r: 8, place: 'Palmones'},               // marisma en (-789, -5106)
  cortijoReal: {x: -2670, z: 1718, r: 8, place: 'Polígono Cortijo Real'},
  botafuegos: {x: -3850, z: -1560, r: 8, place: 'Cárcel de Botafuegos'},
  comisaria: {x: -1312, z: -3030, r: 8, place: 'Comisaría'},
  sanRoque: {x: 5040, z: -8900, r: 8, place: 'San Roque'},
  laLinea: {x: 8190, z: -4000, r: 8, place: 'La Línea'},
  atunara: {x: 9206, z: -4695, r: 8, place: 'La Atunara'},
  gibraltar: {x: 7860, z: -1610, r: 8, place: 'Gibraltar'},
  tanger: {x: 1985, z: 15640, r: 8, place: 'Puerto de Tánger'},
  medina: {x: 1130, z: 15660, r: 7, place: 'Medina de Tánger'}
};

// Dos que hablan: un plano de cada uno por encima del hombro del otro, y otro de
// frente, que se turnan. Para el `each` de una escena: {each: cara('Saúl', 'Curro')}.
export const cara = (a, b, {side = 1, lens = 50} = {}) => ({
  [a]: [{on: a, over: b, side, lens, alt: [{from: [-24, 1.8, 0]}]}, {on: a, from: [-22 * side, 1.35, .02], lens: lens + 15}],
  [b]: [{on: b, over: a, side: -side, lens, alt: [{from: [24, 1.8, 0]}]}, {on: b, from: [22 * side, 1.35, .02], lens: lens + 15}]
});
