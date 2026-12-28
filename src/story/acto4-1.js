// Acto IV, H20 a H22: misiones y cinemáticas. El guion está en docs/historia/acto4.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const S = 'Saúl', N = 'Nerea', H = 'Chano', L = 'Loli', E = 'Encarna';
const {PI} = Math, r2 = v => Math.round(v * 100) / 100;

// ---- H20: el cementerio y la calle de Loli ----
// Dentro del cementerio: `u` metros hacia el este desde la puerta, `v` metros al sur del paseo que
// va de la puerta a la capilla (ancho: v de -3 a 3). `al(x, z)`, lo mismo en una lista.
const cem = (u, v = 0) => ({x: r2(-686.22 + .9849 * (u - 2.5) + .173 * v), z: r2(-1567.66 - .173 * (u - 2.5) + .9849 * v)});
const al = (u, v = 0) => { const p = cem(u, v); return [p.x, p.z] };
const cam = (u, h, v = 0) => { const p = cem(u, v); return [p.x, h, p.z] };
const ESTE = 1.397, OESTE = ESTE + PI;
const CALLE = 2.734;                                        // rumbo de la calle de Loli, hacia el sur
const PORTAL = {x: -749.5, z: -1315.9}, FURGO = {x: -742.1, z: -1312.6, a: CALLE};
const chirigota = [[44.6, -2.5], [45.6, 2.5], [43.2, -1.6], [43.4, 1.7], [42, -2.7], [41.6, 2.6], [46.8, -2.9], [46.9, 2.9], [40.6, -1.8]];
const deLuto = {
  ...Object.fromEntries(chirigota.map(([u, v], i) => ['Chirigota' + (i + 1), {...cem(u, v), a: ESTE + (v > 0 ? -.35 : .35), pose: ['manosJuntas', 'pockets', 'rest', 'behind', 'manosJuntas', 'pockets', 'behind', 'manosJuntas', 'pockets'][i], eyes: 'bombo'}])),
  Chiqui: {...cem(45.2, .9), a: ESTE, pose: 'manosJuntas', eyes: 'bombo'}, TíaLoli: {...cem(48.4, -1.6), a: OESTE + .5, pose: 'crossed', eyes: L}, AbuelaLoli: {...cem(48.9, 1.7), a: OESTE - .5, pose: 'manosJuntas', eyes: 'bombo'}
};

export const missions = [
  {
    id: 'H20', title: 'El bombo', player: 'saul', giver: H, via: 'llamada',
    start: {x: -694.6, z: -1566.2, r: 8, place: 'Cementerio de Algeciras'}, hour: 11, weather: 'despejado', rate: .1,
    hail: [['Toñi', 'Saúl. Es a las once, en el cementerio viejo. Va todo el muelle.'], [S, 'Ya.'], ['Toñi', 'Ven. Aunque te quedes atrás del todo.']],
    intro: [
      [L, 'Me han dicho que lo sacaste tú.'],
      [S, 'Sí.'],
      [L, '¿Estaba solo?'],
      [L, 'Es que él no podía estar solo. Con veintidós años dormía con la tele puesta. Le decía yo: Nico, apaga eso. Y él: mamá, si es para que haya gente.'],
      [L, '¿Habló contigo?'],
      [S, 'Por la radio. Todo el rato.'],
      [L, '¿Y qué decía?'],
      [S, 'Que… que el muñeco iba a llevar un bombo.'],
      [L, 'Ayer vino el hombre del rótulo. No sabía a quién cobrarle.']
    ],
    fail: [],
    rotulo: {...FURGO, w: 2.35, out: .975, y: 1.12, back: .72, from: 'camino', to: 'linea'},
    steps: [
      {id: 'coger', type: 'cogerBombo', ...cem(47.6), a: -.17, verb: 'Coger el bombo', text: 'Coge el bombo de Grillo', say: [['Chiqui', 'Loli lo quiere en su casa. Y aquí nadie se atreve a cogerlo.'], [S, 'Lo llevo yo.'], ['Chiqui', 'Por debajo. Si lo coges por arriba, suena.']]},
      {id: 'camino', type: 'persianas', save: true, x: -746.6, z: -1317.6, r: 4.5, leave: [PORTAL.x, PORTAL.z, 5], path: [[-712, -1377], [-740, -1363], [-760, -1353], [-746, -1319]], text: 'Lleva el bombo a casa de Loli', calm: true,
        chat: [[24, [[S, 'Pesa menos de lo que decías.']]], [62, [[S, 'Lo subías por esta cuesta tocando. A las dos de la mañana. Y te tiraban zapatillas.']]]],
        first: [[S, 'Buenos días.']], half: [[S, 'Ya. Ya lo sé.']],
        hit: [[[S, 'Uno.']], [[S, 'Perdón.']]]},
      {id: 'puerta', type: 'posarBombo', save: true, ...PORTAL, a: .6, verb: 'Dejar el bombo en la puerta', text: 'Deja el bombo en la puerta de Loli', done: [[S, 'Ya estás en casa.']]},
      {id: 'mirarla', type: 'visit', on: 'foot', r: 2.6, seconds: 3, verb: 'Mirar el rótulo', text: 'La furgoneta de Grillo está en la puerta', spots: [{x: -744.8, z: -1312.6, doing: 'Está recién pintado', start: [[S, '«El Grillo». Con gorro.']], say: [[S, 'Se lo ha puesto. El del rótulo le ha puesto el bombo.']]}]},
      {id: 'llamada', type: 'talk', ring: true, text: 'Suena el teléfono', say: [[H, 'Saúl. No te pregunto cómo estás. Vente para acá.'], [S, 'Ahora no, don Chano.'], [H, 'Ahora es cuando no hay que estar solo. Tengo café hecho.'], [S, '…Voy.']]},
      {id: 'furgo', type: 'steal', spawnAt: 200, text: 'Coge la furgoneta de tu padre', vehicle: {kind: 'van', paint: 0x8fa9b8, x: -736.6, z: -1294, a: CALLE, loose: true}, say: [[S, 'Mi padre me ha dejado la suya. No ha dicho nada. Me ha dado las llaves y se ha ido.']]},
      {id: 'linea', type: 'goto', on: 'any', save: true, x: 8190, z: -4000, r: 14, text: 'Conduce hasta la relojería, en La Línea', chat: [
        [12, [['Radio', 'Las doce y cuarto. Poniente flojo y cielo despejado en todo el Estrecho.'], [S, 'Hoy sí. Hoy, claro.']]],
        [44, [[N, 'Saúl, soy yo. Me has visto en el entierro y te has ido por el otro lado. Llámame. O no me llames, pero come.']]],
        [92, [[S, 'Cincuenta y siete minutos. Dije una hora y fueron cincuenta y siete minutos.']]],
        [140, [[S, 'Llegué antes. Es que llegué antes.']]],
        [205, [['Toñi', 'Saúl, que he llegado bien y que lo han dejado precioso. Han cantado los de la chirigota. Bajito. Nada más que eso.']]]
      ]},
      {id: 'cafe', type: 'talk', save: true, hour: 13.5, text: 'Habla con Chano', say: [
        [H, '¿Has comido?'],
        [S, 'No.'],
        [H, '¿La carga?'],
        [S, 'Entera.'],
        [H, 'Lo digo porque hay que pagar el lunes. Ya sé que suena mal. Pero si no se paga el lunes, hay otros tres entierros. Eso no te lo explica nadie cuando empiezas.'],
        [H, 'La primera vez es la peor. No se te quita. Aprendes a ponerla en un sitio.'],
        [S, '¿A usted le pasó?'],
        [H, 'A todos nos pasa una vez.'],
        [S, '¿Y qué hizo?'],
        [H, 'Seguir. ¿Qué vas a hacer? Tú no tienes la culpa del viento. Había una patrulla, no cabíais, tomaste una decisión. Le dijiste que en una hora volvías, y volviste. Otros no vuelven.'],
        [S, '¿Cómo sabe usted lo que le dije?'],
        [H, '¿El qué?'],
        [S, 'Lo de la hora.'],
        [H, 'Me lo contarías tú.'],
        [S, 'No se lo he contado a nadie.'],
        [H, 'Pues es lo que se dice, hijo. Es lo que se dice siempre. Una hora es lo que aguanta un hombre sin ponerse nervioso.'],
        [S, 'Tiene razón. Es lo que se dice.'],
        [H, 'Vete a dormir.'],
        [S, 'Sí. Gracias, don Chano.']
      ]},
      {id: 'esquina', type: 'talk', text: 'Sal de ahí', say: []},
      {id: 'volante', type: 'enter', save: true, text: 'Vuelve al volante', say: [[S, 'La llave. Había una llave.'], [S, 'Estaba en medio. Desde el primer día.']]},
      {id: 'noche', type: 'salto', x: -304, z: 1120, a: PI, title: 'El Saladillo', below: 'Ha dado vueltas hasta que se ha hecho de noche', clock: 22.4},
      {id: 'taller', type: 'goto', on: 'any', save: true, x: SITIOS.taller.x, z: SITIOS.taller.z, r: 9, text: 'Ve al taller de Nerea', chat: [[3, [[S, 'Tiene la luz encendida.']]], [16, [[S, 'Una cosa nada más. Le pregunto una cosa y me voy.']]]]}
    ],
    cast: [
      {who: 'Chiqui', ...cem(45.2, .9), a: ESTE, from: 'coger', to: 'camino'}, {who: 'Chirigota1', ...cem(44.6, -2.5), a: ESTE, from: 'coger', to: 'camino'}, {who: 'Chirigota2', ...cem(45.6, 2.5), a: ESTE, from: 'coger', to: 'camino'},
      {who: 'Chirigota4', ...cem(42.4, 1.9), a: ESTE, from: 'coger', to: 'camino'}, {who: 'Chirigota5', ...cem(41, -2.4), a: ESTE, from: 'coger', to: 'camino'},
      {who: 'VecinaPortal', x: -754.9, z: -1331.4, a: 2, from: 'camino', to: 'furgo'}, {who: 'VecinoPortal', x: -735.6, z: -1370.2, a: PI, from: 'camino', to: 'furgo'}
    ],
    props: [{kind: 'van', paint: 0xf6f4ee, ...FURGO, from: 'camino', to: 'linea'}],
    outro: [
      [N, 'He estado a punto de no abrirte.'],
      [S, 'Ya.'],
      [N, 'Si vienes a que te diga que no fue culpa tuya, no puedo. Hoy no.'],
      [S, 'No vengo a eso.'],
      [S, 'La llave que falta. ¿Cómo era?'],
      [N, '¿Ahora quieres saberlo?'],
      [S, 'Por favor.'],
      [N, 'Pues una llave. Con un corcho, para que flotara si se caía al agua. Lo pinté yo con esmalte de uñas, porque tu hermano la perdía por toda la casa. De verde. Un verde horroroso.'],
      [S, 'Estaba en la vitrina.'],
      [N, '¿Qué vitrina?'],
      [S, 'El primer día. Lo primero que vi. Le pregunté qué era, y me dijo que era de un barco que se le había perdido.'],
      [S, 'Ha estado ahí un año. Al lado de mi café. Le he dado las gracias todos los días, Nere.']
    ],
    sets: ['llave_vitrina']
  }
];

export const scenes = {
  H20: {
    // El paseo del cementerio: la corona y el bombo al fondo (48), Saúl junto a la puerta (21).
    open: {at: cem(30), noCar: true, crowd: false, hour: 11, weather: 'despejado',
      people: {...deLuto, Loli: {as: 'LoliLuto', ...cem(47.2, -.9), a: ESTE, pose: 'manosJuntas', eyes: 'bombo'}, Saúl: {...cem(21), a: ESTE, pose: 'behind', eyes: 'bombo'}, Encarna: {as: 'EncarnaLuto', ...cem(39.6, .7), a: ESTE, pose: 'crossed', eyes: L}, Nerea: {...cem(38.6, 1.5), a: ESTE, pose: 'crossed', eyes: 'bombo'}, Toñi: {as: 'ToñiLuto', ...cem(38.8, -1.9), a: ESTE, pose: 'pockets', eyes: 'bombo'}},
      things: {corona: {kind: 'corona', ...cem(49.8), y: 0, a: OESTE}, bombo: {kind: 'bomboSuelo', ...cem(48.6, .75), y: 0, a: OESTE + .25}},
      acts: {
        0: {wait: 1.4}, 1: {wait: 1.2}, 2: {wait: .7},
        3: {wait: 3.4, do: {Loli: {eyes: [...cam(20, 1.1, .4)]}}},
        4: {wait: 1.2, do: {Loli: {pose: 'cuello', eyes: S}}},
        5: {wait: 1, do: {Loli: {pose: 'rest'}}},
        6: {wait: .8}, 7: {wait: 1.3, do: {Saúl: {eyes: 'bombo'}}},
        8: {wait: 2.2, do: {Loli: {pose: 'weep', eyes: null}, Saúl: {eyes: L}}}
      },
      shots: [
        {cam: cam(9, 4.6, -1.8), look: cam(46, 1.1), lens: 30, to: cam(13, 3.2, -1.4), t: 6, title: true, wait: 2, hand: .15},
        {cam: cam(46.4, .75, .2), look: cam(48.7, .42, .7), lens: 40, t: 3.4, move: [.15, .05, .2], hand: .15},
        {cam: cam(47.4, 1.35, -.2), look: cam(43.6, 1.15, 1.8), lens: 34, t: 3.2, lookTo: cam(43.2, 1.1, -1.9), hand: .3, do: {Chirigota3: {pose: 'crossed'}, Chirigota2: {pose: 'manosJuntas'}, Chirigota4: {pose: 'pockets'}}},
        {cam: cam(24.6, 1.5, -1.1), look: cam(21, 1.45), lens: 46, t: 2.8, hand: .25},
        // Loli lo ve, y la gente se aparta.
        {cam: cam(44.9, 1.5, -.55), look: cam(46.6, 1.38), lens: 46, t: 2.8, set: {Loli: {...cem(46.6, 0), a: ESTE, eyes: 'bombo', pose: 'manosJuntas'}}, do: {Loli: {eyes: S, face: S, pose: 'rest'}}},
        {cam: cam(19.2, 1.75, .85), look: cam(40, 1.25), lens: 36, t: 6.6, wait: 6, do: {
          Loli: {face: null, walk: [al(40, 0), al(22.4, .05)], v: 3.1}, Encarna: {walk: [al(39.4, 1.9)], face: L, eyes: L}, Nerea: {walk: [al(38.4, 2.5)], face: L, eyes: L}, Toñi: {walk: [al(38.6, -2.6)], eyes: L}, Chirigota9: {walk: [al(40.4, -2.8)], face: L}, Chirigota3: {walk: [al(43, -2.7)], face: L}, Chirigota4: {walk: [al(43.2, 2.7)], face: L}, Chiqui: {walk: [al(45.2, 2.2)], face: L}, Saúl: {pose: 'rest', eyes: L}}},
        {on: L, over: S, side: 1, lens: 50, set: {Loli: {...cem(22.35, .05), a: OESTE, eyes: S, pose: 'rest'}, Saúl: {...cem(21), a: ESTE, eyes: L}}, say: [0], alt: [{from: [24, 1.6, 0]}]},
        {on: S, from: [-18, 1.4, .02], lens: 62, say: [1]},
        {on: L, from: [20, 1.25, .02], lens: 62, say: [2]},
        // Saúl no puede contestar.
        {on: S, from: [-12, 1.2, .02], lens: 66, lensTo: 80, t: 3.6, do: {Saúl: {eyes: cam(24, .2)}}, hand: .2},
        {cam: cam(21.9, 1.5, 2.7), look: cam(21.7, 1.4), lens: 46, say: [3], move: [.5, 0, .5], hand: .2},
        {cam: cam(21.75, 1.5, -1.75), look: cam(21.68, 1.36), lens: 44, say: [4], hand: .25},
        {on: S, over: L, side: -1, lens: 52, say: [5], alt: [{from: [22, 1.5, 0]}]},
        {on: L, from: [-20, 1.2, .02], lens: 64, say: [6]},
        {on: S, from: [16, 1.2, 0], lens: 66, lensTo: 74, say: [7], hold: .6},
        {on: L, over: S, side: -1, lens: 56, say: [8], hold: 1.2, alt: [{from: [-22, 1.4, 0]}]},
        {cam: cam(20.2, 1.5, 1.8), look: cam(21.6, 1.4), lens: 42, t: 3, set: {Loli: {...cem(21.62, .02), a: OESTE, pose: 'cuello', eyes: S}}, do: {Saúl: {eyes: L}}, hand: .2},
        // Encarna pasa por delante y no puede.
        {cam: cam(17.6, 1.6, -1.5), look: cam(24, 1.35, .3), lens: 34, t: 5.6, set: {Loli: {...cem(24.5, -1), a: ESTE, pose: 'rest', eyes: null}, Encarna: {...cem(29, 1.7), a: OESTE, pose: 'crossed', eyes: null}}, do: {Loli: {walk: [al(40, -.8)], v: 1.1}, Encarna: {walk: [al(22.6, 1.25)], v: 1.15, eyes: S}, Saúl: {eyes: E}}},
        {cam: cam(20.75, 1.5, .1), look: cam(22.4, 1.36, 1.25), lens: 50, t: 3.4, set: {Encarna: {...cem(22.4, 1.25), a: OESTE + .7, eyes: S, pose: 'manosJuntas'}, Saúl: {eyes: E, face: E}}, hand: .2},
        {on: S, from: [-14, 1.3, .02], lens: 60, t: 2.2},
        {cam: cam(27, 1.5, -.6), look: cam(20, 1.35, .3), lens: 36, t: 4.6, set: {Encarna: {...cem(22.2, 1.25), a: OESTE, eyes: null, face: null}}, do: {Encarna: {walk: [al(9, 1.4)], v: 1.05, pose: 'rest'}, Saúl: {eyes: E}}, fade: .9}
      ]},
    at: {
      // Dos taburetes ante el mostrador; la vitrina queda a la derecha de Saúl.
      cafe: {set: 'relojeria', hour: 13.5, stage: {llave: false},
        people: {Saúl: {x: .3, z: -1.76, y: .16, a: 0, pose: 'sitTable', eyes: [.3, 1, -2.3]}, Chano: {x: -.55, z: -3.12, a: PI, pose: 'work', eyes: [-.45, 1.05, -2.4]}},
        things: {t1: {kind: 'taburete', x: .3, z: -1.74}, t2: {kind: 'taburete', x: -.52, z: -1.74}, c1: {kind: 'taza', x: .3, z: -2.36, y: 1.0, a: .4}, c2: {kind: 'taza', x: -.45, z: -2.36, y: 1.0, a: 2.4}, az: {kind: 'azucarero', x: -.12, z: -2.5, y: 1.0}, caf: {kind: 'cafetera', x: -.95, z: -2.6, y: 1.0, a: .5}, cu: {kind: 'cucharilla', x: -.33, z: -2.32, y: 1.012, a: .3}},
        acts: {
          0: {wait: 1.6, do: {Chano: {eyes: S}}}, 1: {wait: .8}, 2: {wait: 1, do: {Chano: {pose: 'work', eyes: 'c2'}}}, 3: {wait: 1.6, do: {Saúl: {eyes: H}}},
          4: {wait: .6, do: {Chano: {pose: 'rail', eyes: S}, Saúl: {eyes: 'c1'}}}, 5: {wait: 1}, 6: {wait: 1.4, do: {Saúl: {eyes: H}}}, 7: {wait: .9, do: {Chano: {eyes: 'c2'}}}, 8: {do: {Saúl: {eyes: H}}}, 9: {wait: .5, do: {Chano: {eyes: S}, Saúl: {eyes: 'c1'}}},
          10: {wait: 3.4}, 11: {wait: .5}, 12: {wait: .5}, 13: {wait: 1.9, sound: 'clink'}, 14: {wait: .9}, 15: {wait: 1.2, do: {Chano: {eyes: 'c2'}}},
          16: {wait: 2.2}, 17: {wait: .8, do: {Chano: {eyes: S}}}, 18: {wait: .7}
        },
        shots: [
          {cam: [2.05, 2.3, -3.2], look: [2.36, 1.95, -1.7], lens: 42, lookTo: [1.2, 1.7, -4.5], t: 3.6, hand: .1},
          {cam: [1.95, 1.75, -.35], look: [-.35, 1.12, -2.6], lens: 25, t: 3, move: [-.2, -.05, .25], hand: .15},
          {cam: [-.1, 1.32, -2.75], look: [-.45, 1.04, -2.36], lens: 38, t: 2, hand: .2},
          {on: H, from: [18, 1.35, .02], lens: 50, say: [0]},
          {on: S, from: [-20, 1.3, .02], lens: 56, say: [1]},
          {cam: [-1.75, 1.5, -1.5], look: [-.1, 1.25, -2.4], lens: 34, say: [2]},
          {on: S, from: [14, 1.15, .02], lens: 62, say: [3], hold: 1.2},
          {on: H, over: S, side: 1, lens: 44, say: [4], alt: [{from: [-20, 1.4, 0]}]},
          // Rodea el mostrador y se sienta a su lado.
          {cam: [1.5, 1.55, -.5], look: [-.9, 1.2, -2.5], lens: 28, t: 4.4, follow: H, set: {Chano: {pose: 'rest', eyes: null}}, do: {Chano: {walk: [[-2.02, -3.1], [-2.02, -1.75], [-.95, -1.55]], v: 1.05}, Saúl: {eyes: 'c1'}}},
          {cam: [-.05, 1.42, -3.55], look: [-.12, 1.3, -1.76], lens: 38, set: {Chano: {x: -.52, z: -1.76, y: .16, a: 0, pose: 'sitTable', eyes: 'c2'}}, say: [5], move: [0, 0, .25]},
          {on: S, from: [26, 1.25, .02], lens: 58, say: [6]},
          {on: H, from: [-28, 1.25, .02], lens: 56, say: [7], hold: .5},
          {on: S, from: [-16, 1.1, .02], lens: 62, say: [8]},
          {cam: [-1.15, 1.42, -3.1], look: [-.2, 1.26, -1.8], lens: 38, say: [9], move: [.12, 0, .3], do: {Chano: {pose: 'sitGive'}}},
          // Algo le ha cambiado en los ojos; Chano echa azúcar.
          {on: S, from: [-10, .95, .02], lens: 66, lensTo: 84, t: 3.4, do: {Saúl: {eyes: [.3, 1.2, -3.4]}, Chano: {pose: 'sitGive', eyes: 'az'}}, hand: .12},
          {cam: [-.78, 1.4, -2.75], look: [-.4, 1.02, -2.36], lens: 46, t: 2.4, things: {cu: {x: -.45, z: -2.36, y: 1.075, a: .9}}, do: {Chano: {eyes: 'c2'}}, sound: 'clink', hand: .15},
          {on: S, from: [-22, 1.05, .02], lens: 66, say: [10], do: {Saúl: {eyes: H}}},
          {on: H, from: [42, 1.15, .02], lens: 56, say: [11], do: {Chano: {eyes: S}}},
          {on: S, over: H, side: 1, lens: 54, say: [12], alt: [{from: [-30, 1.2, .02]}]},
          {cam: [-.12, 1.26, -2.78], look: [-.43, 1.04, -2.35], lens: 52, say: [13], hand: .12},
          {on: S, from: [-14, .95, .02], lens: 74, say: [14]},
          {on: H, from: [-18, 1.1, .02], lens: 62, say: [15], hold: 1},
          // Asiente, bebe y mira la vitrina.
          {on: S, from: [22, 1.1, .02], lens: 58, t: 3.4, do: {Saúl: {pose: 'sitEat', eyes: 'c1'}}, things: {c1: {held: S, drop: .02}}},
          {cam: [.55, 1.62, -1.75], look: [1.15, 1.08, -2.45], lens: 40, to: [.95, 1.5, -2.02], lensTo: 58, t: 5, hand: .1, set: {Saúl: {pose: 'sitTable', eyes: [1.15, 1.08, -2.45]}}, things: {c1: {x: .3, z: -2.34, y: 1.0}}},
          {cam: [1.62, 1.42, -2.95], look: [.3, 1.22, -1.8], lens: 52, say: [16], hold: .7},
          {on: H, from: [40, 1.25, .02], lens: 52, say: [17]},
          {cam: [-1.9, 1.6, -3.5], look: [.3, 1.25, -1.5], lens: 34, set: {Saúl: {x: .45, z: -1.35, y: 0, a: -.5, pose: 'rest', eyes: H}}, do: {Chano: {eyes: S}}, say: [18]},
          {cam: [-.4, 1.5, -3.7], look: [.1, 1.3, -.4], lens: 34, t: 3.8, do: {Saúl: {eyes: null, walk: [[.1, -.7], [0, .8]], v: 1.05}, Chano: {eyes: 'c2'}}, fade: .8}
        ]},
      // Sale andando normal, dobla la esquina y vomita.
      esquina: {at: {x: 8172, z: -4000}, noCar: true, hour: 13.7,
        people: {Saúl: {x: 8190, z: -3993, a: -PI / 2, eyes: null}},
        shots: [
          {cam: [8176, 1.6, -3989.5], look: [8188, 1.4, -3993], lens: 42, follow: S, t: 5.2, do: {Saúl: {walk: [[8171.6, -3993]], v: 1.5}}, hand: .3},
          {on: S, from: [12, 1.7, .02], lens: 50, t: 2.6, ride: true, follow: S, hand: .5},
          {cam: [8167, 1.7, -4001], look: [8171, 1.2, -3995], lens: 32, follow: S, t: 4, set: {Saúl: {x: 8175, z: -3993.2, a: -PI / 2}}, do: {Saúl: {walk: [[8171.2, -3993.4], [8170.8, -3998]], v: 2.3}}, hand: .7},
          {cam: [8163.5, 1.3, -3995], look: [8171, .95, -3999], lens: 44, t: 4.4, set: {Saúl: {x: 8171.2, z: -3999, a: PI / 2, pose: 'pared', eyes: null}}, hand: .6},
          {cam: [8168.8, 1.15, -4003], look: [8171.2, 1.05, -3999.2], lens: 50, t: 3.6, hand: .5, set: {Saúl: {pose: 'pared'}}, fade: 1}
        ]}
    },
    // El motor, sin lona, contra la pared del fondo: [-2.9, .9, -7.6].
    close: {set: 'taller', hour: 22.7, stage: {motor: 'montado', casco: false},
      people: {Nerea: {x: -2.15, z: -6.35, a: .5, pose: 'work', eyes: [-2.8, .95, -7.4]}, Saúl: {x: .1, z: .7, a: 0, pose: 'pockets', eyes: N}},
      things: {trapo: {kind: 'trapoAceite', held: N, drop: .04}},
      acts: {
        0: {wait: 1.8, do: {Nerea: {eyes: [-2.9, .9, -7.6]}}}, 1: {wait: 1}, 2: {wait: 1.2, do: {Nerea: {face: S, eyes: S, pose: 'hold'}}}, 3: {wait: .8},
        4: {wait: .6, do: {Saúl: {pose: 'point', eyes: [-2.9, .9, -7.6]}, Nerea: {eyes: [-2.9, .9, -7.4]}}}, 5: {wait: 1.3, do: {Nerea: {eyes: S}, Saúl: {pose: 'rest', eyes: N}}}, 6: {wait: .6},
        7: {wait: 1, do: {Nerea: {pose: 'rest'}}}, 8: {wait: 3, do: {Saúl: {eyes: [-.5, .1, -5.6]}}}, 9: {wait: .9, do: {Nerea: {eyes: S, face: S}}}, 10: {wait: 1.1}, 11: {wait: 1.4, do: {Saúl: {eyes: N}}}
      },
      shots: [
        {cam: [3.6, 2.3, -1.2], look: [-2.2, .9, -6.6], lens: 24, t: 4.6, move: [-.4, -.2, .5], hand: .12},
        {cam: [-3.95, 1.5, -6.2], look: [-2.75, .95, -7.2], lens: 36, t: 3, move: [.15, 0, .1], hand: .12},
        {cam: [-2.3, 1.5, -5.4], look: [.1, 1.35, .7], lens: 46, t: 2.8, do: {Nerea: {pose: 'work'}}, hand: .15},
        {on: N, from: [28, 1.6, .05], lens: 50, say: [0], alt: [{from: [-60, 1.6, .05]}]},
        {on: S, from: [-16, 1.5, .02], lens: 52, say: [1], hand: .2},
        {on: N, from: [-20, 1.5, .02], lens: 54, set: {Nerea: {x: -2.0, z: -6.2, a: PI - .35, pose: 'hold', eyes: S}}, say: [2]},
        {on: S, from: [18, 1.4, .02], lens: 58, set: {Saúl: {x: -.2, z: -.9, a: -.2}}, say: [3]},
        {cam: [.75, 1.6, -.1], look: [-2.2, 1.0, -7], lens: 34, say: [4], move: [0, 0, .3]},
        {on: N, from: [16, 1.35, .02], lens: 60, say: [5]},
        {on: S, from: [-14, 1.25, .02], lens: 62, say: [6]},
        {on: N, from: [-24, 1.3, .02], lens: 52, lensTo: 62, say: [7], hold: .6},
        // Se sienta en el suelo.
        {on: S, from: [10, 1.3, 0], lens: 58, lensTo: 66, t: 2.8, do: {Saúl: {eyes: [-.5, .4, -5]}}, hand: .12},
        {cam: [-3.4, 1.7, -2.6], look: [-1, .8, -4.4], lens: 30, t: 3.6, set: {Saúl: {x: -1.0, z: -4.5, a: -.7, pose: 'crouch', eyes: [-1.9, .1, -5.5]}, Nerea: {x: -1.9, z: -5.6, a: PI - .6, pose: 'rest', eyes: S}}, do: {Saúl: {pose: 'sitFloor'}}, hand: .2},
        {on: S, from: [20, 1.5, -.05], lens: 52, set: {Saúl: {pose: 'sitFloor'}}, say: [8], hand: .12},
        {on: N, from: [18, 1.4, -.05], lens: 58, say: [9]},
        {cam: [-1.5, .95, -6.1], look: [-1.0, .74, -4.5], lens: 46, say: [10], move: [.15, 0, .15], hand: .12},
        {on: S, from: [-18, 1.2, -.02], lens: 60, lensTo: 74, say: [11], hold: 1.4, hand: .1},
        {cam: [-3.9, 1.45, -8.1], look: [-1.3, .7, -4.6], lens: 32, t: 4.2, set: {Nerea: {x: -1.75, z: -4.75, a: PI / 2 - .3, y: 0, pose: 'crouch', eyes: S}}, do: {Saúl: {eyes: [-1.6, .1, -5.2]}}, move: [0, .1, -.2], fade: 1.2}
      ]}
  }
};
