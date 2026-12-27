// Acto II: misiones y cinemáticas. El guion está en docs/historia/acto2.md y el
// formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const S = 'Saúl', G = 'Grillo', C = 'Curro', N = 'Nerea', E = 'Encarna', H = 'Chano', A = 'Cotán', Q = 'Quiroga', R = 'Rovira', {PI} = Math;
const NEGRO = 0x15181c, GRIS = 0x4a4f55, BLANCO = 0xf2f2ef;

export const missions = [
  // --------------------------------------------- H08. Líquido inflamable --
  {
    id: 'H08', title: 'Líquido inflamable', player: 'saul', giver: H, via: 'llamada',
    hail: [[H, 'Viernes de madrugada. La furgoneta está en Guadacorte, cargada. Grillo ya ha ido para allá.'], [S, '¿Qué lleva?'], [H, 'Lo que beben las lanchas. No fumes cerca.']],
    start: {x: 1168, z: -6379, r: 12, place: 'Guadacorte'},
    hour: 2.5, rate: .1, weather: 'lluvia', cargo: true, gusts: true, fail: ['vehicleDestroyed'],
    intro: [
      [G, 'Huele que alimenta.'],
      [S, 'No enciendas nada.'],
      [G, '¿Tú me ves cara de encender algo?'],
      [G, '¿Tú sabes a quién se la llevamos?'],
      [S, 'A la playa de Guadarranque. Hay un hombre esperando para descargar.'],
      [G, '¿Y de dónde sale ese hombre?'],
      [S, 'No lo sé. Uno nuevo. Don Chano me ha dicho que no preguntara el nombre.'],
      [G, '«Don Chano».'],
      [G, 'Te ha cambiado hasta la voz. ¿Te has dado cuenta? Antes hablabas como yo.'],
      [S, 'Como tú no habla nadie.'],
      [G, 'Es verdad.'],
      [G, 'Oye. Hay una cosa ahí dentro. Me la han dado para ti.'],
      [S, '¿Qué cosa?'],
      [G, 'Ábrelo tú, que a mí me da repelús.'],
      [S, 'Esto no.'],
      [G, 'Eso he dicho yo. Y me han dicho que desde lo de Quini, Cotán está muy quemado, y que es por si acaso.'],
      [S, '¿Tú tienes?'],
      [G, 'Yo tengo pipas.'],
      [S, 'No la vamos a usar.'],
      [G, 'Claro que no.'],
      [G, '¿Tú sabes cómo se usa?'],
      [S, 'No.'],
      [G, 'Pues mejor me lo pones.']
    ],
    cast: [
      {who: G, ride: true, from: 'furgo', to: 'cola'},
      {who: C, x: 2602.6, z: -5705, a: 2.6, from: 'padre', to: 'pistola'},
      {who: G, x: 2596.6, z: -5716, a: 1.2, from: 'padre', to: 'pistola'},
      {who: C, x: 2602.4, z: -5707, a: PI, path: [[2608, -5691], [2602.2, -5707.4]], v: 1.5, stop: 1.6, loop: true, from: 'tiroteo', to: 'tiroteo'},
      {who: G, x: 2597.6, z: -5706, a: PI, from: 'tiroteo', to: 'tiroteo'}
    ],
    gear: [{from: 'pistola', to: 'tiroteo', list: [['boat', 2591, -5718, .5], ['boat', 2611, -5716, -.7], ['pallets', 2599.5, -5722.5, .2], ['drums', 2586, -5706, 0], ['block', 2617, -5704, .3], ['wall', 2606, -5727, 1.5]]}],
    steps: [
      {id: 'furgo', type: 'steal', inside: true, vehicle: {kind: 'van', paint: BLANCO, x: 1168, z: -6379, a: 0}, spawnAt: 200, text: 'Sube a la furgoneta'},
      {id: 'recta', type: 'carga', x: 2257, z: -7296, r: 30, pass: true, text: 'Lleva la carga a Guadarranque, sin golpes ni frenazos',
        say: [[G, 'Tú como si llevaras a mi abuela en brazos.'], [S, 'Tu abuela pesa menos.']],
        chat: [[16, [[G, 'Sopla de lado. Agarra bien eso, que esto es una vela con ruedas.']]], [38, [[G, 'Se ha movido algo ahí detrás.'], [S, 'No mires.'], [G, 'Si no miro. Lo huelo.']]], [66, [[G, '¿Le echas una pipa al nervio? Son de las saladas.'], [S, 'Conduzco.'], [G, 'Pues me las como por los dos.']]]],
        control: {x: 1950, z: -7319, seconds: 22, off: [2900, -7250],
          say: [[G, 'Para, para. Azules, en la recta. Un control.'], [S, 'Ya los veo.'], [G, 'Podemos esperar aquí a oscuras, o buscar otra calle. O pasar, si tienes la sangre fría.']],
          clear: [[G, 'Se van. Les ha llovido encima y se van.'], [S, 'Respira.'], [G, 'Llevo rato sin acordarme de cómo era.']],
          nerves: [[G, 'Me ha mirado. El alto me ha mirado.'], [S, 'Le has dicho buenas noches.'], [G, 'Es que soy educado, Saúl. Es lo único que me sale con miedo.']],
          round: [[G, 'Vale. Más largo, pero sin saludar a nadie.'], [S, 'Así mejor.']]}},
      {id: 'cola', type: 'carga', save: true, x: 2600, z: -5712, r: 9, text: 'Sigue hasta la playa sin derramar la carga',
        chase: {tail: true, slack: true, wait: 9, cars: [{kind: 'saloon', paint: NEGRO, arm: null}, {kind: 'saloon', paint: GRIS, arm: null}], say: [[G, 'Llevamos dos coches detrás. Desde la rotonda.'], [S, '¿Policía?'], [G, 'La policía no lleva los faros así.']], off: {x: 2560, z: -5790, r: 420, say: [[G, 'Se han parado. Ya no los veo.'], [S, 'Eso no me gusta más.']]}},
        chat: [[34, [[G, 'No se acercan.'], [S, 'No corras tú tampoco.'], [G, 'Si conduces tú.'], [S, 'Pues me lo digo a mí.']]], [62, [[S, 'Si quisieran pararnos, ya estaríamos parados.'], [G, 'Eso lo dices para tranquilizarme y me sienta fatal.']]]]},
      {id: 'padre', type: 'talk', chase: false, text: 'Guadarranque', say: [
        [S, '¿Papá?'],
        [C, 'Ayúdame, que esto pesa.'],
        [S, '¿Qué haces tú aquí?'],
        [C, 'Descargar.'],
        [S, '¡Papá!'],
        [C, 'Fui a verlo. El día del reloj. Le dije: deja a mi hijo y yo te hago lo que me pidas.'],
        [C, 'Lo que haga falta, con el barco o sin él. Y me dijo que sí, muy educado. Que en cuanto acabara el mes te daba puerta.'],
        [S, 'A mí no me ha dicho nada.'],
        [C, 'Ya lo veo.'],
        [G, 'Perdonad. Es que vienen luces.']]},
      {id: 'pistola', type: 'guantera', save: true, verb: 'Coger la pistola de la guantera', text: 'Coge lo que hay en la guantera', limit: 40, soft: true,
        say: [[G, '¡Son los dos coches! ¡Saúl, la guantera!']], late: [[C, '¡Saúl, muévete!']]},
      {id: 'tiroteo', type: 'susto', scare: 16, text: 'Cubre a tu padre mientras descarga. Tira a las ruedas, a los faros o al suelo', after: 'Se van. Baja el arma',
        guard: [{who: C, hurt: [[C, '¡Estoy bien, estoy bien! Me ha pasado rozando.'], [C, '¡Que me van a dar, hijo!']]}],
        fight: {max: 3, wide: 1.35, waves: [
          {at: 0, say: [[C, 'Quieren pegarle fuego. Si esto arde con nosotros aquí, no queda ni el nombre.'], [S, '¡Suéltalo y vete!'], [C, 'Cuando no quede ninguna.']], car: {kind: 'saloon', paint: NEGRO, path: [[2715, -5741], [2632, -5733]], v: 13}, foes: [{arm: 'pistol', hp: 1000}, {arm: 'pistol', hp: 1000}]},
          {at: 22, say: [[G, '¡El otro viene por la calle Redes!']], car: {kind: 'saloon', paint: GRIS, path: [[2520, -5770], [2578, -5738]], v: 13}, foes: [{arm: 'pistol', hp: 1000}, {arm: 'pistol', hp: 1000}]}]},
        chat: [[12, [[G, '¡A las ruedas! ¡Tírales a las ruedas, que eso no llora!']]], [30, [[C, 'Quedan diez garrafas. ¡Nueve!']]], [44, [[S, '¡Papá, agáchate!'], [C, '¡Si me agacho no me levanto!']]]],
        hurt: [[[S, 'Le he dado. ¡Le he dado!'], [G, '¡En la pierna! ¡Va andando, va andando!']], [[G, '¡Otro que cojea!']]],
        half: [[G, 'Se lo están pensando. ¡Dales otro motivo!']],
        rout: [[G, '¡Se largan! ¡Se largan, Saúl!']]}
    ],
    outro: [
      [C, 'Ya está. Suéltala. Ya está.'],
      [S, '¿Le he dado a alguien?'],
      [C, 'A uno en la pierna. Se ha ido andando.'],
      [S, 'Me iba a dar a mí.'],
      [C, 'Lo sé. Lo he visto.'],
      [C, 'Escúchame, Saúl. Tengo que contarte una cosa y no te la puedo contar aquí, oliendo a gasolina.'],
      [C, 'Ven mañana al barco. Temprano, a las siete, antes de que haya gente.'],
      [S, 'Cuéntamela ahora.'],
      [C, 'Mañana. Con luz. Llevo once años sin poder, déjame dormir una noche sabiendo que voy a hacerlo.'],
      [S, '¿Es de Dani?'],
      [C, 'Trae churros.'],
      [G, 'Todo bien, don Chano… Sí, el padre también… No, si van a hablar mañana los dos, a las siete, en el barco. A ver si se arreglan de una vez…']
    ],
    reward: {cash: 900, nombre: 1, rastro: 1}, sets: ['playa_guadarranque']
  }
];

// ---- lo que se repite en las escenas ----
const conductor = {x: -.4, z: 0, a: 0, pose: 'sitDrive'}, copiloto = {x: .4, z: 0, a: 0, pose: 'sit'};
const VAN = {x: 2600, z: -5712};

export const scenes = {
  H08: {
    open: {set: 'cabina', hour: 2.5, stage: {carga: 'garrafas', lluvia: true, marcha: 0, fuera: 'calle', coche: false},
      people: {Saúl: {...conductor, pose: 'sit', eyes: [0, 1.2, -6]}, Grillo: {...copiloto, pose: 'sitEat', eyes: [.3, 1.1, -5]}},
      things: {pipas: {kind: 'pipas', held: G}, tapa: {kind: 'guantera', x: .52, y: .74, z: -.6, hide: true}, bulto: {kind: 'envuelta', x: .5, y: .75, z: -.56, hide: true}, arma: {kind: 'pistola', held: S, hide: true}, trapo: {kind: 'trapo', held: S, hide: true}},
      acts: {
        1: {do: {Saúl: {eyes: G}}}, 2: {do: {Grillo: {eyes: S}}}, 3: {wait: 1.4, do: {Saúl: {eyes: [0, 1.2, -6]}, Grillo: {eyes: S, pose: 'sit'}}}, 5: {do: {Grillo: {pose: 'sitEat', eyes: S}}},
        6: {do: {Saúl: {eyes: [-3, 1.1, -5]}}}, 8: {wait: .9, do: {Grillo: {eyes: S}}}, 9: {do: {Saúl: {eyes: G}}},
        10: {do: {Grillo: {pose: 'sitGive', eyes: [.5, .75, -.6]}, Saúl: {eyes: [-2, 1, -5]}}, things: {tapa: {hide: false}, pipas: {hide: true}, bulto: {hide: false}}},
        11: {wait: .8, do: {Grillo: {pose: 'sit', eyes: S}}, things: {tapa: {hide: true}, bulto: {hide: true}, pipas: {hide: true}}}, 12: {do: {Saúl: {eyes: G}}},
        14: {wait: 2.2, do: {Saúl: {eyes: [0, .8, -.6]}, Grillo: {eyes: [0, .9, -.6]}}}, 15: {do: {Grillo: {eyes: S}, Saúl: {eyes: [.05, .85, -.6]}}}, 16: {do: {Saúl: {eyes: G}}},
        17: {do: {Grillo: {pose: 'sitEat'}}, things: {pipas: {held: G, hide: false}}},
        18: {wait: 1.6, do: {Saúl: {pose: 'sitDrive', eyes: [0, 1.2, -6]}}, things: {arma: {hide: true}, trapo: {hide: true}, bulto: {hide: true}}}, 20: {wait: 1.5, do: {Grillo: {eyes: S}}}, 22: {do: {Grillo: {eyes: [0, 1.2, -6]}}, wait: .4}},
      shots: [
        {cam: [0, 1.5, -2.7], look: [0, 1.12, .2], lens: 32, move: [0, -.1, .7], t: 4.5, title: true, hand: .2},
        {cam: [1.5, 1.28, -.55], look: [-.1, 1.15, .1], lens: 36, say: [0, 1], hand: .3},
        {on: G, from: [18, 1.05, .04], lens: 42, say: [2, 3], hand: .3},
        {on: S, from: [-26, 1.05, .02], lens: 42, say: [4], hand: .3},
        {cam: [.02, 1.36, .74], look: [.1, 1.12, -2], lens: 28, say: [5, 6]},
        {on: G, from: [-34, 1.1, .03], lens: 50, say: [7, 8], hand: .3},
        {cam: [-1.45, 1.22, -.6], look: [.25, 1.15, 0], lens: 38, say: [9], hand: .3},
        {cam: [.02, 1.18, -.15], look: [.55, .75, -.68], lens: 28, say: [10], t: 1.8},
        {on: G, from: [14, .95, .02], lens: 48, say: [11], hand: .3},
        {on: S, from: [-14, 1, .05], lens: 48, say: [12, 13], lensTo: 56},
        {cam: [-.2, 1.42, .1], look: [.02, .84, -.5], lens: 34, set: {Saúl: {pose: 'sitGive', eyes: [0, .8, -.6]}}, things: {trapo: {held: S, hide: false}, arma: {held: S, drop: -.05, hide: false}, bulto: {hide: true}, tapa: {hide: false}, pipas: {hide: true}}, t: 3.2, move: [0, 0, .12]},
        {on: S, from: [-20, .95, 0], lens: 58, say: [14]},
        {cam: [0, 1.32, -1.7], look: [.08, 1.12, 0], lens: 40, say: [15, 16], hand: .3, move: [.1, 0, .25]},
        {on: G, from: [22, 1, .02], lens: 52, say: [17], hold: .8},
        {cam: [1.45, 1.2, -.7], look: [-.25, 1.14, 0], lens: 40, say: [18, 19], hand: .3},
        {on: G, from: [-20, .9, .02], lens: 58, say: [20]},
        {on: S, from: [24, .95, .02], lens: 58, say: [21]},
        {cam: [0, 1.42, -2.3], look: [0, 1.12, 0], lens: 34, say: [22], move: [0, .05, -.5], fade: .8}]},
    at: {
      padre: {at: {x: 2600, z: -5706}, noCar: true, hour: 3.6, weather: 'lluvia',
        people: {Saúl: {x: 2597.5, z: -5716.2, a: PI}, Curro: {x: 2602.2, z: -5708.2, a: -.4, pose: 'carry'}, Grillo: {x: 2597.6, z: -5712.6, a: 2.6, pose: 'pockets'}},
        cars: {furgo: {kind: 'van', paint: BLANCO, ...VAN, a: 0}, negro: {kind: 'saloon', paint: NEGRO, x: 2524, z: -5769, a: 2}, gris: {kind: 'saloon', paint: GRIS, x: 2512, z: -5773, a: 2}},
        things: {dos: {kind: 'garrafas', held: C}, monton: {kind: 'jerry', x: 2602.6, z: -5706.6, a: .3}, orilla: {kind: 'jerry', x: 2608, z: -5691, a: 1}, orilla2: {kind: 'jerry', x: 2609.2, z: -5690.4, a: .2}, una: {kind: 'garrafa', held: C, hide: true}},
        acts: {
          0: {do: {Curro: {eyes: S}}, wait: .6}, 1: {wait: 1.6, do: {Curro: {walk: [[2603.2, -5703.8]], v: .9}, Saúl: {walk: [[2598, -5707.4], [2601.6, -5703.2]], v: 1.7}}},
          2: {do: {Saúl: {eyes: C, face: C}}}, 3: {do: {Curro: {eyes: [2608, -5691], face: S}}}, 4: {do: {Saúl: {face: C, eyes: C}}},
          5: {wait: .6, do: {Curro: {face: S, eyes: S, pose: 'give'}, Saúl: {pose: 'give'}}, things: {dos: {hide: true}, una: {held: C, hide: false}}},
          8: {wait: .7}, 9: {wait: 1.8, do: {Grillo: {eyes: [2545, 1.4, -5758], face: [2545, 1.4, -5758]}}}},
        shots: [
          {cam: [2614, 3.4, -5696], look: [2601, 1.1, -5709], lens: 28, move: [-1.5, -.6, 1], t: 3.4},
          {on: S, from: [-20, 1.5, .05], lens: 55, say: [0], hand: .4},
          {cam: [2599.6, 1.6, -5702.4], look: C, follow: C, lens: 40, say: [1], t: 2.6, hand: .4},
          {cam: [2606.4, 1.6, -5699.6], look: [2602.2, 1.25, -5703.6], lens: 34, say: [2, 3], hand: .5},
          {on: S, over: C, side: 1, lens: 52, say: [4], hand: .5},
          {on: C, over: S, side: -1, lens: 58, say: [5], hand: .3, alt: [{from: [22, 1.7, 0]}]},
          {on: C, from: [-24, 1.5, .02], lens: 55, lensTo: 64, say: [6], hand: .3},
          {on: S, from: [-32, 1.4, 0], lens: 62, say: [7], hand: .3},
          {cam: [2598.6, 1.35, -5700], look: [2602.5, 1.15, -5703.5], lens: 48, say: [8], t: 2.4},
          {on: G, from: [26, 1.6, .05], lens: 48, set: {Grillo: {a: -.86}}, say: [9], hand: .6},
          {cam: [2580, 1.5, -5728], look: [2546, 1, -5757], lens: 50, cars: {negro: {path: [[2562, -5752]], v: 7}, gris: {path: [[2550, -5758]], v: 7}}, t: 3, hand: .7}]}
    },
    close: {at: {x: 2606, z: -5695}, noCar: true, hour: 4.9, weather: 'poniente',
      people: {Saúl: {x: 2606, z: -5698, a: 0, pose: 'aim', eyes: [2620, 1, -5725]}, Curro: {x: 2602, z: -5694, a: .8, pose: 'rest', eyes: S}, Grillo: {x: 2598, z: -5712.4, a: 2.4, pose: 'pockets'}},
      cars: {furgo: {kind: 'van', paint: BLANCO, ...VAN, a: 0}},
      things: {arma: {kind: 'pistola', held: S}, m1: {kind: 'jerry', x: 2608.6, z: -5691, a: 1}, m2: {kind: 'jerry', x: 2609.8, z: -5690.2, a: .2}, m3: {kind: 'jerry', x: 2607.6, z: -5689.8, a: 2}},
      acts: {
        0: {wait: 2.4, do: {Curro: {walk: [[2605.1, -5698.3]], v: 1.1}}}, 1: {wait: 3.2, do: {Curro: {face: S, eyes: S, pose: 'hold'}, Saúl: {face: C, eyes: [2605.4, 1.1, -5698.6], pose: 'hold'}}, things: {arma: {held: C}}},
        2: {do: {Curro: {pose: 'rest'}, Saúl: {pose: 'rest', eyes: C}}}, 3: {do: {Saúl: {eyes: [2612, 1, -5720]}}}, 4: {do: {Saúl: {eyes: C}}},
        5: {wait: 2.6, do: {Curro: {pose: 'rest', eyes: S, face: S}, Saúl: {eyes: C}}}, 10: {wait: 3, do: {Curro: {pose: 'give'}, Saúl: {eyes: C}}}},
      shots: [
        {on: S, from: [-32, 1.6, 0], lens: 52, t: 2.2, hand: .7},
        {cam: [2606.4, 1.6, -5700.4], look: [2605.9, 1.36, -5697.5], lens: 38, say: [0], hand: .5, alt: [{on: S, from: [40, 1.8, -.2]}]},
        {cam: [2603.4, 1.5, -5700.6], look: [2605.6, 1.15, -5698.1], lens: 46, say: [1], move: [0, 0, .5], hand: .4},
        {on: C, over: S, side: 1, lens: 50, say: [2], hand: .3},
        {on: S, from: [-24, 1.35, 0], lens: 64, say: [3], hand: .3},
        {on: C, from: [20, 1.4, .02], lens: 58, say: [4], hand: .3},
        {cam: [2598, 1.6, -5702.5], look: [2606.5, 1.4, -5692], lens: 30, set: {Curro: {pose: 'overhead', a: PI}}, things: {arma: {x: 2605.2, y: 1.9, z: -5697.6, fly: [.6, 5.4, 11]}}, t: 1.9},
        {cam: [2609.8, 1.55, -5695.4], look: [2605.5, 1.3, -5698.1], lens: 36, say: [5], move: [-.8, 0, .9], hand: .3},
        {on: C, from: [-22, 1.5, .02], lens: 56, say: [6], hand: .2},
        {on: S, over: C, side: -1, lens: 50, say: [7]},
        {on: C, over: S, side: 1, lens: 54, lensTo: 66, say: [8], hand: .2},
        {on: S, from: [-18, 1.2, .02], lens: 68, say: [9], hold: .4},
        {on: C, from: [30, 1.7, 0], lens: 55, say: [10], hold: .8},
        {cam: [2600, 1.7, -5700.5], look: [2618, 1.2, -5688], lens: 28, do: {Curro: {pose: 'rest', walk: [[2612, -5694], [2645, -5691]], v: 1.25}, Saúl: {face: [2645, 1, -5691], eyes: C}}, t: 4},
        {on: G, from: [-24, 1.5, .05], lens: 46, set: {Grillo: {pose: 'phone', eyes: [2606, 1.4, -5698]}}, say: [11], move: [0, 0, -.5], hand: .2, hold: 1, fade: 1.2}]}
  }
};

// Los coches en venta de Cortijo Real: tipo, color, x, z, rumbo y precio.
export const LOTE = [];
