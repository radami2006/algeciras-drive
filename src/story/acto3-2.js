// Acto III, H17 a H19: misiones y cinemáticas. El guion está en docs/historia/acto3.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const {PI} = Math, S = 'Saúl', N = 'Nerea', G = 'Grillo', T = 'Toñi', CH = 'Chano', E = 'Encarna', Q = 'Quiroga', M = 'Medrano', QU = 'Quini';

// El coche de Toñi, aparcado y ardiendo en la calle de la Trucha.
const FUEGO = {kind: 'hatchback', x: -291, z: 2887.1, a: 3.81, from: 'fuego', to: 'sube'}, SETO = {x: -298.5, z: 2887.8, a: PI / 2};

export const missions = [
  {
    id: 'H17', title: 'La misma noche', player: 'nerea', giver: N, via: 'llamada',
    start: SITIOS.taller, hour: 23.5, weather: 'poniente', rate: .1,
    home: {x: -150, z: 1262}, eve: 'La misma noche',
    hail: [[T, 'Nerea, ¿tú estás en el taller todavía?'], [N, 'He salido a que me dé el aire. Ahora vuelvo a entrar. ¿Por qué?'], [T, 'Por nada. Por saber que hay alguien despierto.']],
    intro: [
      [T, 'Hay un coche en la puerta de mi casa. Lleva media hora.'],
      [N, '¿Has llamado a la policía?'],
      [T, 'Me han dicho que manden a alguien. Un inspector muy amable. Me ha preguntado si estaba sola.'],
      [N, 'No estás sola. Apaga las luces y vete a la cocina.'],
      [T, 'Nerea. Ha sido Saúl. Vino a pedírmelo él.'],
      [N, 'Vete a la cocina.']
    ],
    fail: ['vehicleDestroyed'],
    steps: [
      {id: 'furgo', type: 'steal', spawnAt: 200, text: 'Coge la furgoneta del taller', vehicle: {kind: 'van', paint: 0xd9d4c4, x: -141, z: 1289, a: -1.2, loose: true}},
      {id: 'ir', type: 'drive', x: -300, z: 2763, r: 16, limit: 330, text: 'Llega a San García, a la calle de detrás de la casa de Toñi', chat: [
        [4, [[N, 'No cuelgues. No hace falta que hables, pero no cuelgues.'], [T, 'Estoy en el suelo de la cocina, con la gata. Qué vergüenza, a mi edad.']]],
        [28, [[N, '¿Cuántos son?'], [T, 'Dos. Uno fuma. El otro ha dado la vuelta por el jardín, como quien mira un piso.']]],
        [58, [[T, 'A Saúl le dije que no. Y él me dijo que no iban a mandar a nadie a pedírmelo más.'], [N, 'No pienses en eso ahora.'], [T, 'Pues dime en qué pienso, hija.']]],
        [92, [[N, '¿Tienes la llave de la puerta de atrás?'], [T, 'En la mano. Se me ha quedado marcada.']]],
        [124, [[T, 'Han sacado algo del maletero. Una garrafa.'], [N, 'Ya casi estoy. Voy sin luces.']]]
      ]},
      {id: 'jardines', type: 'sneak', save: true, x: -297.5, z: 2856.6, r: 2.6, text: 'Cruza los jardines a pie hasta la puerta de atrás sin que te vean', why: 'Los dos hombres te han visto entrar en el jardín',
        say: [[N, 'Dejo la furgoneta aquí. Lo que queda, andando y callada.']], chat: [[9, [[N, 'Toñi, veo el seto. No enciendas nada.'], [T, 'No enciendo ni el móvil.']]]]},
      {id: 'toni', type: 'talk', text: 'Habla con Toñi, en voz baja', say: [
        [T, '¿Nerea? Ay, Dios mío. Que traes grasa hasta en las cejas.'],
        [N, 'Zapatos. ¿Llevas zapatos?'],
        [T, 'Los del puerto.'],
        [N, 'Perfecto. Agáchate y pégate a mí. Vamos hasta el seto de la esquina.']
      ]},
      {id: 'fuego', type: 'incendio', fire: FUEGO, hedge: SETO, x: -300.2, z: 2888, r: 2, text: 'Lleva a Toñi detrás del seto de la esquina sin que os vean', why: 'Os han visto salir de la casa',
        say: [[T, 'Mi coche. Eso es mi coche.'], [N, 'Es un coche. No mires. Mírame los talones.'], [T, 'Me quedan once letras.']]},
      {id: 'saul', type: 'tresmetros', fire: FUEGO, hedge: SETO, ward: {who: T, as: 'ToñiCasa', x: -299.55, z: 2887.1}, x: -300.2, z: 2888, r: 2, text: 'No te muevas', hand: 'Taparle la boca a Toñi', why: 'Os ha visto',
        say: [[N, 'Viene un coche. Al suelo.'], [T, 'Viene muy deprisa.']],
        car: {kind: 'sports', paint: 0x23303c, x: -235, z: 2817, path: [[-256, 2843], [-270, 2862]], v: 16},
        walk: [
          [-276, 2873, 1.2, [[S, '¡Toñi!']], 4.8],
          [-286, 2891.6, 3.4, [[S, '¡Toñi! ¡Toñi, soy yo!']], 4.6],
          [-296.7, 2889.6, 6, [[S, '¡Contéstame! ¡Toñi, por favor!']], 3],
          [-289, 2893, 2.6, [[S, 'Les dije que no. Yo les dije que no.']], 2]
        ],
        away: [[-283, 2887], [-277, 2876], [-262, 2856], [-240, 2828]],
        open: [[N, 'Chsss. No. No contestes.']], loud: [[T, '¡Saúl!']]},
      {id: 'sube', type: 'board', who: [T], car: true, clear: true, text: 'Vuelve a la furgoneta con Toñi',
        say: [[T, 'Era él. Estaba llorando, Nerea.'], [N, 'Ya lo he visto.'], [T, '¿Y por qué no hemos salido?'], [N, 'No lo sé. Anda, que está ahí la furgoneta.']]},
      {id: 'cuartel', type: 'drive', save: true, x: -1447, z: -1105, r: 14, clear: true, text: 'Lleva a Toñi al cuartel de la Guardia Civil',
        say: [[T, '¿Adónde vamos? A la comisaría no.'], [N, 'No. Hay una sargento. Me dio su tarjeta la mañana del muelle, cuando lo de Curro.']],
        chase: {wait: 14, tail: true, slack: true, cars: [{kind: 'saloon', paint: 0x15181c, arm: null}], say: [[T, 'Ese coche ha girado donde nosotras.'], [N, 'Agárrate a la puerta.']], off: {x: -1447, z: -1105, r: 330, say: [[T, 'Se han quedado en la esquina.'], [N, 'Han visto la bandera.']]}},
        chat: [
          [40, [[N, 'Sargento Quiroga. Soy Nerea, la mecánica. Me dijo que llamara a cualquier hora.'], [Q, '¿Está usted conduciendo?'], [N, 'Llevo a una mujer a la que le acaban de quemar el coche.'], [Q, 'Venga por la puerta lateral. Bajo yo a abrir.']]],
          [85, [[T, 'Me he dejado a la gata.'], [N, 'La gata sabe más que nosotras. Mañana voy yo.']]],
          [120, [[T, 'Le guardé un sitio cuatro años. Todas las mañanas miraba si estaba.'], [N, 'Yo también, Toñi.']]]
        ]},
      {id: 'despacho', type: 'talk', chase: false, hour: 1, text: 'Habla con la sargento Quiroga', say: [
        [Q, 'Ha hecho bien en no esperar a la policía. ¿El inspector le dijo su nombre?'],
        [N, 'Rovira.'],
        [Q, '¿Usted qué quiere, Nerea?'],
        [N, 'Que Toñi esté bien.'],
        [Q, 'Eso ya está. ¿Qué más?'],
        [N, 'Usted lo que quiere es que le hable de Saúl.'],
        [Q, 'A Saúl Barea lo tengo en fotos desde febrero. No me hace falta que me hable de él.'],
        [Q, 'Quería conocerla por otra cosa. Yo en 2015 acababa de llegar aquí. Me pusieron en la radio, de noche. Estaba de guardia el cuatro de noviembre.'],
        [Q, 'Hubo una llamada. No aparece en ningún informe. Yo la apunté, la entregué y a la semana me dijeron que era una broma y me mandaron a Almería. He pedido volver cuatro veces.'],
        [N, '¿Qué decía la llamada?'],
        [Q, 'Se la pondré cuando pueda protegerla. Ahora mismo no puedo ni protegerme yo de ese inspector. Pero hay una cosa que sí le puedo decir, porque en el informe pone lo contrario.'],
        [Q, 'En el informe pone «avería de motor». ¿Alguien miró el motor?'],
        [N, 'Lo tengo yo.']
      ]},
      {id: 'volver', type: 'drive', save: true, x: -141, z: 1289, r: 14, text: 'Vuelve al taller', chat: [
        [12, [[N, 'Avería de motor. Tres palabras. Once años.']]],
        [50, [[N, '¿Alguien lo miró? Yo lo miré. Lo miré para taparlo.']]],
        [88, [[N, 'Lo monté con diecisiete años. Me ayudaba él a sujetar la linterna, y la sujetaba fatal.']]]
      ]},
      {id: 'motor', type: 'desmontar', save: true, hour: 3.3, x: -137, z: 1290, r: 6, enter: 'Entrar en el taller', text0: 'Entra en el taller', text1: 'Quita la lona del motor', text: 'Desmonta el motor, pieza a pieza', text2: 'Mira lo que hay en la sábana',
        tarp: [
          [[N, 'A ver. Que no muerde.']],
          [[N, 'Hola. Cuánto polvo te he dejado coger.'], [N, 'La sábana, en el suelo. Y todo en orden, según sale.']]
        ],
        lines: [
          [[N, 'La correa. Tensa, sin grietas. Si se hubiera partido, aquí no habría correa.']],
          [[N, 'El filtro del aire. Tiene sal, como todo en esta casa. Pero respiraba.']],
          [[N, 'Los cables de las bujías. Uno, dos, tres. Ninguno suelto. Ninguno quemado.']],
          [[N, 'Las bujías, secas y color café. Este motor iba fino.']],
          [[N, 'La tapa de balancines. Hay aceite debajo. Limpio. Se lo cambié yo ese domingo.']],
          [[N, 'La bomba de agua gira. Con un dedo. No se calentó.']],
          [[N, 'El carburador. Ni una mota en el flotador. Le entraba gasolina de sobra.']],
          [[N, 'El colector. Tornillo a tornillo, en cruz. Así me enseñaron.']],
          [[N, 'La culata. Pesa como una mentira. Y ni una marca, ni una.']],
          [[N, 'Queda la junta. Esta la corté yo con unas tijeras de costura de mi madre. No ha fugado.']],
          [[N, 'Y el racor del combustible. Tú. Contigo llevo soñando desde los diecisiete.']]
        ]}
    ],
    cast: [
      {who: 'Recadero', x: -279, z: 2874, a: -2.3, from: 'jardines', to: 'toni', eye: {reach: 17, sweep: .8}},
      {who: 'Matón', x: -309.5, z: 2866, a: -.5, from: 'jardines', to: 'toni', eye: {reach: 19, sweep: 1}},
      {who: 'Recadero', x: -274, z: 2869, a: 2.6, from: 'fuego', to: 'fuego', eye: {reach: 15, sweep: .5}},
      {who: 'Matón', x: -312, z: 2893, a: -.9, from: 'fuego', to: 'fuego', eye: {reach: 15, sweep: .7}},
      {who: 'Matón', x: -312, z: 2893, path: [[-322, 2886], [-347, 2886]], v: 4.6, from: 'saul', to: 'saul'},
      {who: T, as: 'ToñiCasa', x: -296.6, z: 2857.8, a: -.6, from: 'jardines', to: 'toni'},
      {who: T, as: 'ToñiCasa', follow: [-.7, .9], from: 'fuego', to: 'fuego'},
      {who: T, as: 'ToñiCasa', x: -300.4, z: 2886.9, a: PI / 2, from: 'saul', to: 'saul'},
      {who: T, as: 'ToñiCasa', follow: [-.7, .9], from: 'sube', to: 'sube'},
      {who: T, as: 'ToñiCasa', ride: true, from: 'cuartel', to: 'cuartel'}
    ],
    props: [{kind: 'saloon', paint: 0x15181c, x: -272.5, z: 2866, a: 2.42, from: 'jardines', to: 'fuego'}],
    outro: [
      [N, 'Bujías, bien. Bomba, bien… Junta, bien. La junta la puse yo. Está bien.'],
      [N, 'Esta es la que yo decía. Once años diciendo: es esta, la apreté poco.'],
      [N, 'Está apretada. Está perfecta.'],
      [N, 'No se paró, mamá. No se paró. No le pasaba nada.'],
      [E, 'Ya, mi vida. Ya.'],
      [N, 'Yo no fui.'],
      [E, 'Claro que no fuiste tú.'],
      [N, 'Entonces, ¿por qué no volvió? Si arrancaba, ¿por qué no volvió?'],
      [N, 'Está apagado. No se paró. Lo apagaron.'],
      [N, '¿Y la llave?']
    ],
    sets: []
  }
];

export const scenes = {
  H17: {
    open: {
      set: 'taller', hour: 23.5, phone: true, stage: {motor: 'lona', puerta: 'abierta'},
      people: {Nerea: {x: 1.1, z: -3.2, a: .1, pose: 'overhead', eyes: [1.6, 1.9, -4.7]}},
      things: {movil: {kind: 'movilNerea', x: -.55, z: -2.45, y: .76, a: .5}, llaves: {kind: 'llaves', x: -1.05, z: -2.1, y: .77, a: -.6}},
      acts: {
        1: {do: {Nerea: {eyes: null}}},
        2: {do: {Nerea: {eyes: [-2, 1.2, 0]}}},
        3: {do: {Nerea: {walk: [[-1.6, -1.55]], v: 1.6, eyes: 'llaves'}}},
        4: {things: {llaves: {hide: true}}, sound: 'clink', do: {Nerea: {face: [0, 1.4, 3], eyes: [0, 1.2, 5]}}},
        5: {wait: 1.9, do: {Nerea: {eyes: [-1, .4, -2]}}}
      },
      shots: [
        {cam: [3.6, 1.1, 4.4], look: [-.5, 1.5, -4], lens: 24, t: 4.6, title: true, move: [-1.4, .25, 1.3]},
        {cam: [.35, 1.15, -1.75], look: [-.55, .77, -2.5], lens: 46, t: 1.8, sound: 'ring', move: [-.1, -.05, .15]},
        {cam: [-.9, 1.25, -1.5], look: [1.5, 1.45, -4.3], lens: 34, t: 1.7, do: {Nerea: {walk: [[.5, -3.0]], v: 1.7, pose: 'rest', eyes: 'movil'}}},
        {on: N, from: [28, 1.35, -.02], lens: 48, say: [0], set: {Nerea: {x: .45, z: -2.75, a: -PI / 2, pose: 'phone'}}, things: {movil: {hide: true}}},
        {cam: [-3.5, 1.5, -3.6], look: [.4, 1.3, -2.6], lens: 36, say: [1], move: [0, 0, .5]},
        {on: N, from: [-20, 1.25, .02], lens: 54, lensTo: 62, say: [2]},
        {cam: [-3.9, 1.35, -.7], look: [-.6, 1.2, -2.2], lens: 28, say: [3]},
        {on: N, from: [14, 1.25, -.05], lens: 58, lensTo: 74, say: [4, 5], set: {Nerea: {x: -1.6, z: -1.5, a: PI * .82}}, hold: .8},
        {cam: [-3.4, 1.7, -6.3], look: [0, 1.2, .5], lens: 26, t: 2.6, do: {Nerea: {pose: 'rest', walk: [[-.6, -.6], [.6, 3.5]], v: 3.4, eyes: null, face: null}}, move: [0, -.3, .4], fade: .7}
      ]
    },
    at: {
      despacho: {
        set: 'cuartel', hour: 1, stage: {puerta: 'abierta', chaqueta: true},
        people: {Quiroga: {x: -.9, z: -3.55, a: PI, pose: 'sitTable', eyes: N}, Nerea: {x: -.9, z: -2.0, a: 0, pose: 'sit', eyes: Q}, Toñi: {as: 'ToñiCasa', x: 2.12, z: -2.62, y: .02, a: PI, pose: 'sitDuerme'}},
        things: {cuaderno: {kind: 'apunte', x: -.95, z: -2.98, y: .765, a: PI}},
        acts: {
          1: {do: {Nerea: {eyes: Q}}, wait: .5},
          2: {do: {Quiroga: {pose: 'sitGive', eyes: 'cuaderno'}}, wait: 1.5},
          3: {do: {Nerea: {eyes: T}, Quiroga: {pose: 'sitTable', eyes: N}}, wait: .5},
          4: {do: {Quiroga: {eyes: N}}},
          5: {do: {Nerea: {eyes: Q}}, wait: .6},
          6: {do: {Quiroga: {eyes: N}}},
          7: {do: {Quiroga: {eyes: N, face: N}}, wait: .5},
          8: {do: {Nerea: {eyes: [-.9, .9, -2.9]}}, wait: 1.6},
          9: {do: {Nerea: {eyes: Q}}, wait: .7},
          11: {do: {Quiroga: {eyes: N}}, wait: .8},
          12: {do: {Nerea: {eyes: [-.4, .95, -3]}}, wait: 2}
        },
        shots: [
          {cam: [2.4, 1.6, 1.5], look: [.3, 1.0, -3.0], lens: 22, t: 3.4, move: [0, -.05, .8]},
          {cam: [1.0, 1.25, -1.35], look: [2.2, .62, -2.85], lens: 34, t: 2.8, move: [-.3, 0, .1]},
          {on: Q, over: N, side: 1, lens: 40, say: [0]},
          {on: N, from: [-28, 1.05, .02], lens: 50, say: [1]},
          {cam: [-1.35, 1.32, -3.35], look: [-.9, .78, -2.88], lens: 52, t: 1.9, do: {Quiroga: {pose: 'sitGive', eyes: 'cuaderno'}}},
          {on: Q, from: [-22, 1.35, -.02], lens: 54, say: [2]},
          {cam: [2.35, 1.3, -4.1], look: [-.7, 1.0, -2.1], lens: 32, say: [3, 4]},
          {on: N, over: Q, side: -1, lens: 44, say: [5]},
          {cam: [-1.4, 1.55, -1.15], look: [-2.62, 1.52, -1.85], lens: 28, t: 2.6, move: [-.3, 0, .25], say: [6]},
          {cam: [-2.3, 1.55, -2.6], look: [1.5, 1.2, -1.0], lens: 26, t: 3.4, set: {Quiroga: {x: .35, z: -3.45, a: PI * .7, pose: 'rest'}}, do: {Quiroga: {walk: [[.8, -2.9], [1.45, -.75]], v: 1.25, eyes: null}, Nerea: {eyes: Q}}},
          {on: Q, from: [-16, 1.75, 0], lens: 42, say: [7], stage: {puerta: 'cerrada'}, sound: 'thud', set: {Quiroga: {x: 1.4, z: -.75, a: -PI * .34, pose: 'behind', eyes: N}}},
          {on: N, from: [-16, 1.05, 0], lens: 66, lensTo: 78, t: 2.6, do: {Nerea: {eyes: [-.9, .9, -2.9]}}},
          {on: Q, from: [24, 1.35, -.02], lens: 50, lensTo: 58, say: [8]},
          {cam: [-.2, 1.35, -3.1], look: [-1.0, 1.1, -2.0], lens: 44, say: [9]},
          {cam: [-2.2, 1.35, -.6], look: [.2, 1.15, -2.1], lens: 32, say: [10], set: {Quiroga: {x: 1.2, z: -1.3, a: -PI * .4, pose: 'rest', eyes: N}}, move: [.3, -.1, .3]},
          {cam: [1.35, 1.2, -3.35], look: [-.45, .9, -2.15], lens: 34, t: 1.6, set: {Quiroga: {x: .02, z: -2.35, a: -1.9, pose: 'sit', eyes: N}}, do: {Nerea: {eyes: Q}}},
          {on: Q, over: N, side: -1, lens: 52, say: [11]},
          {on: N, from: [-12, 1.1, -.03], lens: 54, lensTo: 66, say: [12], hold: 2, fade: 1.2}
        ]
      }
    },
    close: {
      set: 'taller', hour: 5, stage: {motor: 'despiece', piezas: 11, puerta: 'abierta'},
      people: {Nerea: {x: -2.25, z: -3.5, a: 0, pose: 'sitSuelo', eyes: [-2.6, .05, -5.1]}, Encarna: {as: 'EncarnaBata', x: 9, z: 3.4, a: -.6, pose: 'rest'}},
      things: {racor: {kind: 'racor', x: -1.8, z: -4.83, y: .035, hide: true}},
      acts: {
        0: {do: {Nerea: {eyes: [-2.2, .05, -5.6]}}, wait: .8},
        1: {do: {Nerea: {pose: 'sitMira', eyes: 'racor'}}, stage: {mano: true}, things: {racor: {held: N, hide: false}}, sound: 'clink', wait: 1.6},
        2: {wait: 1.6},
        3: {wait: .8},
        4: {do: {Encarna: {pose: 'sitMece', eyes: N}}, wait: .6},
        5: {wait: 1},
        7: {do: {Nerea: {pose: 'sitSuelo', eyes: [-2.6, .4, -5.6]}}, wait: 1.4},
        8: {wait: 1.4},
        9: {do: {Nerea: {eyes: [-2.12, .77, -7.1]}}, wait: 1.9}
      },
      shots: [
        {cam: [-2.75, 3.5, -4.4], look: [-2.75, 0, -5.0], lens: 26, t: 4.6, move: [.25, -.35, 0]},
        {cam: [-3.75, .5, -4.3], look: [-2.2, .06, -5.5], lens: 34, say: [0], lookTo: [-1.9, .05, -4.8], move: [.9, 0, 0]},
        {on: N, from: [30, 1.5, .12], lens: 44, lensTo: 54, say: [1]},
        {cam: [-2.75, .95, -4.6], look: 'racor', lens: 62, t: 2.4, do: {Nerea: {eyes: 'racor'}}},
        {on: N, from: [16, 1.2, .02], lens: 66, lensTo: 78, say: [2]},
        {cam: [-4.6, 1.2, -6.4], look: [-2.1, .6, -3.6], lens: 30, t: 4.2, do: {Nerea: {pose: 'sitLlora', eyes: null}}, things: {racor: {x: -1.95, z: -3.95, y: .035}}, move: [.4, -.15, .3]},
        {cam: [-3.7, 1.0, -5.0], look: [-.5, 1.1, -.4], lens: 34, t: 4.2, set: {Encarna: {x: 1.4, z: 1.6, a: -.5, pose: 'rest', eyes: N}}, do: {Encarna: {walk: [[.5, -.7], [-1.25, -3.1]], v: 1.05}}},
        {cam: [-1.55, .95, -5.5], look: [-1.95, .68, -3.4], lens: 40, say: [3], move: [0, 0, .3], set: {Encarna: {x: -1.62, z: -3.28, a: -1.2, pose: 'sitMece', eyes: N}, Nerea: {x: -2.2, z: -3.5, a: 1.1, pose: 'sitLlora'}}},
        {on: E, from: [28, 1.25, .1], lens: 56, say: [4]},
        {on: N, from: [38, 1.25, .1], lens: 54, say: [5]},
        {cam: [-.2, 1.35, -5.4], look: [-1.95, .7, -3.4], lens: 34, say: [6], move: [-.4, -.1, .2]},
        {on: N, from: [-20, 1.15, .05], lens: 60, say: [7], set: {Nerea: {x: -2.25, z: -3.5, a: .25}}},
        {cam: [-3.95, .75, -7.0], look: [-1.5, .62, -6.2], lens: 30, t: 3.2, set: {Nerea: {x: -1.05, z: -5.4, a: -.3, pose: 'crouch', eyes: [-2.12, .77, -7.1]}, Encarna: {x: -1.55, z: -3.4, a: -.2, pose: 'sitSuelo', eyes: N}}, do: {Nerea: {walk: [[-1.35, -6.2], [-1.98, -6.5]], v: .6}}},
        {cam: [-1.72, .95, -6.55], look: [-2.12, .775, -7.15], lens: 50, t: 2.6, move: [-.12, -.03, .1]},
        {cam: [-1.2, 1.05, -7.6], look: [-2.2, .88, -6.85], lens: 36, say: [8], set: {Nerea: {x: -2.02, z: -6.52, a: 0, pose: 'toca', eyes: [-2.12, .77, -7.15]}}},
        {cam: [-1.62, 1.12, -6.5], look: [-2.12, .77, -7.15], lens: 50, lensTo: 72, say: [9], set: {Nerea: {x: -2.55, z: -6.5, a: .5, pose: 'toca', eyes: [-2.12, .77, -7.15]}}, hold: 2.4, fade: 1.6}
      ]
    }
  }
};
