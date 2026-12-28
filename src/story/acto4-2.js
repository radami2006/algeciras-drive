// Acto IV, H23 a H25: misiones y cinemáticas. El guion está en docs/historia/acto4.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const {PI} = Math, S = 'Saúl', C = 'Curro', N = 'Nerea', T = 'Toñi', CH = 'Chano', E = 'Encarna', TE = 'Tessa', R = 'Rovira', Q = 'Quiroga', L = 'Loli', U = 'Uno de los hombres';

// La ladera de El Cobre: alcornoques y matas, [x, z, tamaño].
const ARBOLES = [[-3632,1853,.88],[-3580,1932,1.2],[-3664,1616,.94],[-3624,1878,1.26],[-3613,1592,.9],[-3591,1823,1.23],[-3681,1569,1.14],[-3651,1732,.84],[-3612,1547,.95],[-3638,1561,1.22],[-3630,1732,1.02],[-3604,1890,.82],[-3556,1933,1.07],[-3633,1754,.9],[-3641,1776,.94],[-3585,1798,1.08],[-3681,1553,.91],[-3628,1613,.97],[-3592,1874,1.15],[-3602,1564,1.28],[-3582,1953,1.19],[-3572,1777,1.21],[-3630,1827,.87],[-3568,1786,.8],[-3598,1939,.98],[-3638,1835,1.01],[-3633,1861,.88],[-3666,1650,1.05],[-3551,1843,1.06],[-3647,1618,1.04],[-3604,1846,1.01],[-3561,1852,1.05],[-3588,1938,.9],[-3529,1934,1.3],[-3617,1604,.85],[-3559,1870,1.26],[-3591,1812,1.12],[-3638,1596,1.14],[-3675,1664,.86],[-3631,1527,.88],[-3625,1677,1.26],[-3640,1867,.81],[-3604,1608,1.24],[-3576,1867,1.25],[-3641,1612,.81],[-3633,1570,.98],[-3611,1580,1.07],[-3584,1786,.92],[-3577,1736,.86],[-3596,1681,1.02],[-3617,1572,1.24],[-3610,1876,1.01],[-3671,1605,.89],[-3584,1890,1.07],[-3625,1552,.96],[-3626,1717,1.04],[-3596,1927,.98],[-3594,1617,1.14]];
const MATAS = [[-3647,1691,1.03],[-3662,1560,1.19],[-3594,1793,.84],[-3556,1890,1.25],[-3603,1791,1.11],[-3584,1921,.89],[-3524,1950,1.2],[-3600,1593,1.09],[-3614,1742,1.18],[-3680,1534,1.14],[-3627,1629,.95],[-3653,1550,1.25],[-3652,1640,.96],[-3588,1683,1],[-3584,1777,1.01],[-3590,1950,1.15],[-3661,1674,1.29],[-3611,1526,.96],[-3596,1913,1.26],[-3619,1559,.92],[-3563,1821,1.2],[-3596,1838,.85],[-3581,1937,.83],[-3666,1528,1.15],[-3623,1636,1.24],[-3631,1639,1.16],[-3625,1707,1.22],[-3658,1738,1.24],[-3607,1847,1.23],[-3615,1811,.81],[-3685,1575,.88],[-3590,1855,1.16],[-3561,1882,1.15],[-3606,1550,1.22],[-3634,1582,1.11],[-3635,1556,1.12],[-3566,1847,.95],[-3607,1591,1.24],[-3615,1665,1.06],[-3660,1520,1.16],[-3617,1737,.92],[-3630,1873,1.25],[-3669,1652,1.21],[-3650,1743,1.25],[-3610,1621,.99],[-3609,1652,1.02],[-3630,1885,1.27],[-3577,1835,1.11],[-3657,1585,.93],[-3592,1906,1.3],[-3597,1658,1.22],[-3569,1873,1.18],[-3615,1872,.96],[-3562,1814,.98]];

export const missions = [
  {
    id: 'H23', title: 'Sin luces', player: 'saul', giver: R, via: 'llamada',
    start: SITIOS.casa, hour: 23, weather: 'despejado', rate: .05,
    hail: [[R, 'Saúl. Soy Rovira, el de la comisaría. Han aparecido unos papeles de tu hermano y me falta una firma.'], [S, 'Son casi las once.'], [R, 'A mí también me pilla cenando. Te recojo en la puerta de tu casa. No hace falta que avises a nadie.']],
    intro: [
      [S, 'La comisaría está para el otro lado.'],
      [R, 'Está en obras.'],
      [R, '¿Tienes frío? Puedo poner la calefacción.'],
      [S, '¿Cuánto le pagó?'],
      [R, '¿Por esto?'],
      [S, 'Por mi hermano.'],
      [R, 'Cuarenta mil. A tu padre, veinte. Siempre me ha parecido injusto.'],
      [R, 'Yo tenía una niña en el hospital y una hipoteca. Todo el mundo tiene algo, ¿no? Fue una llamada. No llegó ni a un minuto. «Es nuestro, hay una unidad llegando». Colgué y seguí cenando. Al día siguiente vi la foto en el periódico y pensé: bueno, ya se me pasará.'],
      [S, '¿Y se le pasó?'],
      [R, 'Pues mira, sí. Eso es lo malo. Que se pasa.'],
      [R, 'A ti también se te habría pasado lo de tu amigo. Tenías madera.'],
      [S, '¿Y la niña?'],
      [R, 'Tiene veinte años. No me habla.'],
      [R, 'Baja, anda. No me lo hagas más difícil.']
    ],
    fail: [],
    monte: {from: 'ladera', to: 'coche', arboles: ARBOLES, matas: MATAS, choza: [-3634, 1662, .15], rio: [[-3730, 1470], [-3680, 1482], [-3620, 1486], [-3560, 1474], [-3500, 1478], [-3440, 1472], [-3380, 1478]]},
    oscuro: {from: 'apagon', to: 'muelle', x: -150, z: 1270, r: 620, casas: .12},
    gear: [{from: 'trastos', to: 'ultimas', list: [['boat', -139, 1272, 1.2], ['pallets', -147, 1279, .3], ['drums', -133, 1284, 0], ['block', -152, 1290, 1.4], ['block', -128, 1268, .1], ['pallets', -141, 1254, .7], ['drums', -150, 1246, 0]]}],
    steps: [
      {id: 'monte', type: 'relevo', hero: 'saul', x: -3560, z: 1957, a: -.35, clock: 23.4, title: 'Carretera de El Cobre', below: 'Baja la ventanilla del todo. Y cierra la puerta de una patada', guns: []},
      {id: 'ladera', type: 'monte', save: true, esposado: true, x: -3620, z: 1690, r: 9, text: 'Corre monte abajo, esposado, y que no te alcancen las linternas', men: [[R, -3541, 1975], ['Batidor1', -3532, 1968], ['Batidor2', -3549, 1981]], wait: 2.2, why: 'Te han cogido en el monte, donde no lo ve nadie',
        say: [[R, '¡Saúl! ¡Que ahí abajo no hay nada!'], ['Matón', 'Dejadlo, que va atado. A ver cuánto corre.']],
        shout: [['Matón', '¡Ahí! ¡Entre los árboles!'], ['Recadero', '¡Lo tengo, lo tengo! ¡Más abajo!'], [R, 'Alumbra ahí, hombre. Ahí.']],
        lost: [['Recadero', '¿Dónde se ha metido?'], ['Matón', 'Por aquí no. Abríos.'], [R, 'No corráis. Escuchad.']],
        trip: [[S, 'Arriba. Arriba, arriba, arriba.'], [S, 'Las manos no. Los pies. Mira los pies.'], [S, 'Otra vez. Muy bien. Muy bien, Saúl.']],
        chat: [[26, [[S, 'De día habrá cuesta. De noche hay lo que hay.']]], [58, [[R, 'Saúl, hijo. Que yo mañana madrugo.']]], [95, [[S, 'Un muro. Ahí hay un muro.']]]]},
      {id: 'esposas', type: 'monte', tarea: 'soltar', save: true, esposado: true, x: -3634, z: 1662, r: 2, times: 5, verb: 'Forcejear', text: 'Suéltate en la choza, sin que te oigan', men: [[R, -3598, 1716], ['Batidor1', -3612, 1722], ['Batidor2', -3650, 1719]], wait: 8, why: 'Te han oído y han venido por los dos lados',
        say: [[S, 'Un arado. Tiene que tener algo que corte. Algo, por favor.']],
        shout: [['Matón', '¡Aquí! ¡En la choza!'], ['Recadero', '¡Está dentro!']], lost: [['Recadero', 'Aquí no hay nadie. Una cabra.'], ['Matón', 'Sigue mirando.']], trip: [[S, 'Arriba.']],
        heard: [['Recadero', '¿Has oído eso?'], ['Matón', 'Calla. Ahí. Suena a hierro.'], [R, 'Mirad en la choza.']],
        done: [[[S, 'Cede. Poco, pero cede.']], [[S, 'Mi hermano estuvo tres horas esperando con frío. Esto no es nada.']], [[S, 'Venga. La segunda. No la fuerces.']], [[S, 'Una fuera.']]]},
      {id: 'taller', type: 'relevo', hero: 'nerea', x: -143, z: 1268, a: PI / 2, clock: 23.6, title: 'Nerea', below: 'A la misma hora, en El Saladillo', guns: [[1, 15, 60], [3, 7, 21]]},
      {id: 'apagon', type: 'talk', save: true, text: 'Taller de Nerea', say: [
        [TE, 'Van tres copias. La grabación, los papeles de Gibraltar y mi vida entera en una caja de zapatos.'],
        [T, 'Rovira ha ido a buscarlo a su casa. Me lo ha dicho la vecina. Sin aviso y sin nada.'],
        [N, 'Quiroga viene desde Tarifa. Cuarenta minutos.'],
        [T, 'Nerea. Las farolas.'],
        [N, 'Ya lo veo.'],
        [TE, '¿Eso lo hacen ellos?'],
        [N, 'En este muelle no se funden seis a la vez. Al fondo las dos, detrás del motor. Y no me salgáis.'],
        [T, 'Yo a ti no te dejo sola.'],
        [N, 'No me dejas sola. Me guardas la espalda, que es otra cosa.']
      ]},
      {id: 'trastos', type: 'visit', save: true, r: 4, seconds: 2.4, verb: 'Atravesar trastos', doing: 'Arrastrándolo hasta el paso', text: 'Cierra los pasos del taller antes de que lleguen', say: [[N, 'Lo gordo, delante. Lo que pese, delante.']], spots: [
        {x: -141.5, z: 1277, verb: 'Volcar los palés', say: [[N, 'Uno. Por aquí ya no pasa un coche.']]},
        {x: -130.6, z: 1282, verb: 'Cruzar los bidones', say: [[T, '¡Hay dos coches parados en la rotonda, sin luces!'], [N, 'Los veo. Pues que se bajen.']]},
        {x: -145, z: 1250, verb: 'Tapar por detrás', say: [[TE, '¿Y esto aguanta?'], [N, 'Esto aguanta lo que aguantemos nosotras.']]}
      ]},
      {id: 'oleada', type: 'fight', save: true, x: -143, z: 1268, r: 60, text: 'Defiende el taller a oscuras. Se les ve por las linternas', guard: [{who: TE, at: [-151.2, 1262], hurt: [[TE, '¡Me han dado! No. En la caja. Han dado en la caja.'], [N, '¡Tessa, abajo!']]}, {who: T, at: [-151.4, 1266], hurt: [[T, '¡Hijo de la gran…! Estoy bien. Estoy bien.'], [N, '¡Aguanta, Toñi!']]}],
        say: [[N, 'No se ve nada. Mejor. Ellos tampoco saben dónde estoy.']], chat: [[34, [[T, '¿Cuántos quedan?'], [N, 'No los cuento. Me pongo nerviosa.']]], [70, [[TE, 'Yo trabajaba en una oficina. Con moqueta.']]]],
        fight: {gap: 5, max: 3, waves: [
          {foes: [{x: -196, z: 1296, torch: true}, {x: -190, z: 1303, torch: true}, {x: -200, z: 1308, arm: 'shotgun', torch: true}], say: [['Matón', 'El motor, los papeles y la cinta. Lo demás, que arda.']]},
          {foes: [{x: -143, z: 1205, torch: true}, {x: -152, z: 1198, torch: true}, {x: -160, z: 1206, arm: 'smg', torch: true}], say: [['Recadero', '¡Por el muelle! ¡Por detrás!'], [N, 'Os oigo, desgraciados.']]},
          {foes: [{x: -88, z: 1318, torch: true}, {x: -82, z: 1312, arm: 'smg', torch: true}, {x: -192, z: 1290, torch: true}, {x: -198, z: 1299, torch: true}], say: [[T, '¡Por los dos lados, Nerea! ¡Por los dos!']]}
        ]}},
      {id: 'orilla', type: 'relevo', hero: 'saul', x: -3646, z: 1500, a: .2, clock: 23.8, title: 'Saúl', below: 'Río de la Miel', guns: []},
      {id: 'rio', type: 'monte', tarea: 'rio', save: true, x: -3424, z: 1470, r: 11, text: 'Métete en el río de la Miel', men: [['Batidor1', -3640, 1548], ['Batidor2', -3660, 1552], [R, -3622, 1556]], wait: 1, why: 'Han seguido tus huellas por la orilla',
        say: [[S, 'Libre. Y ahora, el río. Mi padre decía que el agua no guarda nada.']], dip: [[S, 'Está helada. Bien. Dentro no se ven pisadas.']], trip: [[S, 'Arriba.']],
        shout: [['Matón', '¡En el río! ¡Está en el río!'], ['Recadero', '¡Por la orilla, corred!']], lost: [['Recadero', 'Aquí se acaban las huellas.'], ['Matón', 'Tú por arriba y yo por abajo.']],
        chat: [[24, [[R, '¡Saúl! ¡Que al taller también han ido! ¿No lo sabías?'], [S, 'Nerea.']]], [44, [[S, 'No pares. No pares. Hay casas ahí abajo, donde hay casas hay coches.']]]]},
      {id: 'coche', type: 'steal', save: true, spawnAt: 220, text: 'Coge un coche en las casas de El Cobre', vehicle: {kind: 'hatchback', paint: 0x7a8f6a, x: -3420, z: 1320, a: 1.5, loose: true}, say: [[S, 'Perdóneme, quien sea. Mañana se lo devuelvo con el depósito lleno.']]},
      {id: 'bajada', type: 'drive', save: true, x: -1611, z: 1838, r: 40, pass: true, text: 'Baja a la ciudad. La patrulla no ha dado aviso a nadie', back: 'Vuelve al coche',
        chase: {cars: [{kind: 'nacional', arm: null, from: [-3480, 1330]}], say: [[R, '¡Es él! ¡Dale, dale! Y la radio, ni tocarla.']]},
        say: [[S, 'Cógelo, Nerea. Coge el teléfono. Cógelo.']], chat: [[14, [[T, '¡Saúl! ¿Dónde estás?'], [S, 'Bajando de El Cobre. ¿Y Nerea?'], [T, 'Fuera, con una escopeta. Date prisa. Date mucha prisa.']]], [36, [[S, 'Solo llevan un coche. No han llamado a nadie. Claro. ¿Qué iban a decir?']]], [62, [[E, 'Saúl. ¿Qué son esos tiros?'], [S, 'No baje, Encarna. Cierre la persiana y no baje.'], [E, 'Llevo toda la vida cerrando la persiana, hijo.']]]]},
      {id: 'vuelta', type: 'relevo', hero: 'nerea', leaves: true, chase: false, x: -145, z: 1270, a: -PI / 2, clock: 23.95, title: 'Nerea', below: 'Lo que queda en el cargador', guns: [[1, 12, 18], [3, 5, 0]]},
      {id: 'ultimas', type: 'ultimas', save: true, seconds: 105, text: 'Aguanta', guard: [{who: TE, at: [-151.2, 1262]}, {who: T, at: [-151.4, 1266]}],
        say: [[N, 'Vienen más. ¿De dónde sale tanta gente?'], [T, 'De la misma calle que nosotras, hija. Eso es lo que me duele.']], few: [[N, 'Quedan pocas. Muy pocas.']], dry: [[N, 'Ya está. No hay más.'], [TE, '¿Y ahora qué?'], [N, 'Ahora, la llave inglesa.']],
        fight: {gap: 1.5, max: 4, waves: [
          {foes: [{x: -192, z: 1296, torch: true}, {x: -188, z: 1304, torch: true}, {x: -148, z: 1206, torch: true}, {x: -156, z: 1200, torch: true}]},
          {foes: [{x: -90, z: 1316, torch: true}, {x: -196, z: 1292, arm: 'smg', torch: true}, {x: -200, z: 1301, torch: true}, {x: -86, z: 1322, torch: true}]},
          {foes: [{x: -150, z: 1202, torch: true}, {x: -142, z: 1208, torch: true}, {x: -194, z: 1300, torch: true}, {x: -200, z: 1306, torch: true}, {x: -86, z: 1312, torch: true}]},
          {foes: [{x: -192, z: 1296, torch: true}, {x: -188, z: 1304, torch: true}, {x: -90, z: 1316, torch: true}, {x: -156, z: 1200, torch: true}, {x: -196, z: 1310, torch: true}]}
        ]}},
      {id: 'cuesta', type: 'relevo', hero: 'saul', x: -820, z: 1560, a: 1.4, clock: 24 - .02, title: 'Saúl', below: 'A ochocientos metros', guns: [], coche: {kind: 'hatchback', paint: 0x7a8f6a}},
      {id: 'muelle', type: 'goto', save: true, on: 'car', pass: true, x: -176, z: 1312, r: 22, text: 'Llega al muelle con la patrulla detrás', chase: {cars: [{kind: 'nacional', arm: null}]},
        say: [[S, 'Está todo apagado. El barrio entero.']], chat: [[8, [[R, 'Para el coche, Saúl. Para el coche, que se va a hacer daño alguien.']]], [18, [[S, 'Aguanta. Aguanta, aguanta, aguanta.']]]]}
    ],
    cast: [
      {who: TE, x: -151.2, z: 1262, a: PI / 2, from: 'trastos', to: 'oleada'}, {who: T, x: -151.4, z: 1266, a: PI / 2, from: 'trastos', to: 'oleada'},
      {who: TE, x: -151.2, z: 1262, a: PI / 2, from: 'ultimas'}, {who: T, x: -151.4, z: 1266, a: PI / 2, from: 'ultimas'}
    ],
    outro: [
      [E, '¿Se os ha perdido algo?'],
      [U, 'Señora, métase en su casa.'],
      [E, 'Ya estoy en mi casa. Esta es mi calle.'],
      [E, 'A ti te conozco. Tú eres el de la Paqui. ¿Sabe tu madre que estás aquí?'],
      [R, 'Policía. Apártense. Este hombre es un detenido.'],
      [R, 'Señora, no sabe usted lo que ha hecho este muchacho.'],
      [E, 'Lo sé mejor que usted. Y ya lo arreglaremos nosotros. Pero su hermano ya se quedó en el mar por culpa de usted. Este se queda aquí.'],
      [Q, 'Buenas noches, inspector. Tengo una grabación que le va a sonar.'],
      [E, '¿Has cenado?'],
      [S, '…No.'],
      [E, 'Pues sube. Que estás muy flaco y tengo mucho que decirte.']
    ],
    sets: ['barrio']
  }
];

const NOCHE = {
  Nerea: {x: -9.4, z: -1.2, a: PI / 2, pose: 'enarbola', eyes: U}, Tessa: {x: -12.4, z: -.4, a: PI / 2, eyes: U}, Toñi: {x: -12.2, z: -2.2, a: PI / 2, pose: 'hips', eyes: U},
  [U]: {x: 17, z: -.4, a: -PI / 2, pose: 'aim'}, Sombra1: {x: 18.6, z: 1.2, a: -PI / 2, pose: 'aim'}, Sombra2: {x: 17.8, z: 3, a: -PI / 2, pose: 'baja'}, Sombra3: {x: 19.8, z: .2, a: -PI / 2, pose: 'baja'}, Sombra4: {x: 20, z: 3.6, a: -PI / 2, pose: 'baja'},
  Encarna: {as: 'EncarnaNoche', x: .4, z: -29, a: PI}, Loli: {as: 'LoliBarrio', x: -.6, z: -36, a: PI, pose: 'bombea', hide: true},
  Saúl: {x: 40, z: -40, a: -PI / 2, hide: true}, Rovira: {x: 40, z: -42, a: -PI / 2, hide: true}, Quiroga: {x: -2, z: -40, a: PI, hide: true}, Agente: {x: -3, z: -41, a: PI, hide: true}, Agente2: {x: -1, z: -42, a: PI, hide: true}
};

export const scenes = {
  H23: {
    open: {
      set: 'cabina', hour: 23, weather: 'despejado', stage: {coche: true, marcha: 13, fuera: 'campo', luz: 3},
      people: {Rovira: {x: -.4, z: 0, a: 0, pose: 'sitDrive'}, Saúl: {x: .4, z: 1.05, a: 0, pose: 'sitEsposado', eyes: R}},
      things: {esposas: {kind: 'esposas', x: .368, y: .735, z: .6}},
      acts: {
        2: {do: {Rovira: {pose: 'sitGive', eyes: [0, .7, -.7]}}, sound: 'clink', wait: .5},
        3: {do: {Rovira: {pose: 'sitDrive', eyes: null}}, wait: .6},
        6: {wait: 2.2}, 7: {wait: 1.1},
        8: {do: {Saúl: {eyes: [.9, 1.1, -3]}}, wait: .7}, 9: {wait: .8, do: {Saúl: {eyes: R}}},
        10: {do: {Rovira: {eyes: [0, 1.45, -.6]}}}, 11: {wait: .5}, 12: {do: {Rovira: {eyes: null}}, wait: 1},
        13: {stage: {marcha: 0, luz: 3, fuera: 'campo'}, sound: 'thud', wait: 1.6, do: {Rovira: {pose: 'sit', eyes: S}}}
      },
      shots: [
        {cam: [-1.9, 1.2, -3.6], look: [0, 1.1, .4], move: [.5, .2, 1.4], lens: 30, t: 3.6, title: true},
        {cam: [.75, 1.32, .35], look: [.38, 1.12, 1.05], lens: 40, t: 1.6, say: [0]},
        {cam: [.12, 1.3, -1.2], look: [-.34, 1.14, .1], lens: 46, say: [1, 2]},
        {cam: [.42, 1.2, .4], look: [.4, .7, .66], lens: 44, move: [.02, .05, .01], t: 1.2, say: [3]},
        {cam: [0, 1.42, -1.7], look: [0, 1.12, .5], lens: 38, say: [4, 5], move: [0, 0, .25]},
        {cam: [-.95, 1.2, -.75], look: [-.38, 1.16, 0], lens: 60, say: [6]},
        {cam: [.62, 1.36, -1.25], look: [-.3, 1.1, .3], move: [-.45, -.04, .15], lens: 40, say: [7]},
        {cam: [.72, 1.28, .3], look: [.4, 1.12, 1.05], lens: 62, say: [8]},
        {cam: [.35, 1.2, -.95], look: [-.4, 1.16, 0], lens: 58, say: [9]},
        {cam: [-.16, 1.4, -.95], look: [-.4, 1.19, 0], lens: 64, say: [10]},
        {cam: [-.1, 1.22, .3], look: [.4, 1.12, 1.05], lens: 56, say: [11]},
        {cam: [-.98, 1.22, -.7], look: [-.38, 1.16, 0], lens: 66, lensTo: 78, say: [12]},
        {cam: [0, 1.5, -2.2], look: [0, 1.1, .3], move: [0, .1, -.6], lens: 36, say: [13], hold: .8, fade: .8}
      ]
    },
    at: {
      apagon: {
        set: 'taller', hour: 23.6, stage: {motor: 'montado', casco: false},
        people: {Nerea: {x: -1.55, z: -2.3, a: PI / 2, pose: 'sitTable', eyes: TE}, Tessa: {x: .15, z: -2.3, a: -PI / 2, pose: 'sitTable'}, Toñi: {x: 1.6, z: -.6, a: 0, pose: 'crossed', face: N}},
        things: {caja: {kind: 'cajaZapatos', x: -.6, z: -2.5, y: .75, a: .2}, papeles: {kind: 'carpeta', x: -1.02, z: -2.1, y: .75, a: .4}},
        acts: {
          0: {do: {Tessa: {eyes: 'caja'}}}, 1: {do: {Nerea: {eyes: T}, Tessa: {eyes: T}}}, 2: {do: {Nerea: {eyes: T}}},
          3: {do: {Toñi: {face: [2, 9], eyes: [4, 1.6, 9]}}, sound: 'switchClick', wait: 1.6}, 4: {do: {Nerea: {pose: 'rest', walk: [[-1.6, -1], [.2, -.7]], v: 1.7}}, wait: 1.3},
          5: {do: {Tessa: {eyes: [2, 1.6, 6]}}}, 6: {do: {Nerea: {face: TE, eyes: TE}, Toñi: {face: N, eyes: N}}}, 7: {do: {Nerea: {face: T, eyes: T}}, wait: .3}, 8: {wait: .4}
        },
        shots: [
          {cam: [4.2, 2.6, 1.4], look: [-.8, 1, -3.4], move: [-1, -.4, .6], lens: 26, t: 2.6, say: [0]},
          {on: T, from: [20, 1.6, .02], lens: 50, say: [1], alt: [{from: [-24, 1.7, 0]}]},
          {on: N, over: TE, lens: 48, say: [2], alt: [{from: [-20, 1.6, 0]}]},
          {cam: [-.9, 1.7, -4.6], look: [2.6, 1.7, 7], lens: 30, t: 2.4, say: [3]},
          {cam: [2.4, 1.5, 1.3], look: N, follow: N, lens: 46, say: [4]},
          {on: TE, from: [-22, 1.4, .02], lens: 58, say: [5]},
          {cam: [2.9, 1.5, .9], look: [-.1, 1.3, -1.4], lens: 34, move: [-.5, 0, .2], say: [6]},
          {on: T, over: N, lens: 52, say: [7], alt: [{from: [22, 1.6, 0]}]},
          {on: N, over: T, side: -1, lens: 58, say: [8], hold: .9, alt: [{from: [-22, 1.5, 0]}]}
        ]
      }
    },
    close: {
      set: 'ventanas', hour: 23.99, weather: 'despejado', stage: {luces: 0, gente: 0, ollas: false, coches: null},
      people: NOCHE,
      things: {llave: {kind: 'llaveInglesa', held: N, drop: .06}, arma: {kind: 'pistola', held: U}, luz: {kind: 'linterna', held: E}, bombo: {kind: 'bombo', x: 0, z: -60, hide: true}, suya: {kind: 'pistola', held: R, hide: true}},
      acts: {
        0: {wait: .9},
        1: {do: {[U]: {eyes: E, face: E, pose: 'baja'}, Sombra1: {face: E, eyes: E, pose: 'baja'}, Sombra3: {face: E, eyes: E}}, wait: .8},
        2: {do: {Encarna: {walk: [[1.05, -2.2]], v: 1, eyes: U}}, wait: .5},
        3: {wait: .5},
        5: {wait: 1.4}, 6: {wait: .7},
        8: {wait: 1.2, do: {Encarna: {pose: 'rest'}}}, 9: {wait: 1.4}, 10: {wait: .5}
      },
      shots: [
        // La puerta, la llave inglesa y los cinco que vienen.
        {cam: [-6.4, 1.1, 2.6], look: [-10.4, 1.5, -1.2], move: [-1.1, .2, .6], lens: 32, t: 3},
        {on: N, from: [26, 1.5, -.05], lens: 55, t: 2.2, hand: .8},
        {cam: [-11.6, 1.75, -2.5], look: [14, 1.2, 1.4], lens: 36, t: 3.4, do: {[U]: {walk: [[3.2, -.5]], v: 1.15}, Sombra1: {walk: [[4.6, 1.2]], v: 1.15}, Sombra2: {walk: [[4.4, 3]], v: 1.15}, Sombra3: {walk: [[6.2, .2]], v: 1.15}, Sombra4: {walk: [[6.2, 3.4]], v: 1.15}}},
        // Una luz. Luego otra. Una cacerola.
        {cam: [6.5, 2.2, 2], look: [6, 8.3, -15], lens: 34, move: [0, .3, 1.6], t: 2.6, stage: {luces: 1}},
        {on: U, from: [-18, 1.7, -.1], lens: 55, t: 1.6, do: {[U]: {eyes: [6, 8, -15]}, Sombra3: {eyes: [6, 8, -15]}}},
        {cam: [-3, 1.8, 4], look: [-8.4, 4.8, -15], lens: 38, t: 2.2, stage: {luces: 2}},
        {cam: [3.2, 5.6, -8.6], look: [6.2, 7.7, -15], lens: 42, move: [.5, .5, .8], t: 3.6, stage: {luces: 'varias', ollas: true}, do: {Encarna: {walk: [[.6, -13], [.5, -5.4]], v: 1.35}}},
        // Las persianas del entierro, al revés.
        {cam: [15, 4.6, 9], look: [-1, 5.4, -15], move: [-5, 2, 0], lens: 24, t: 6.2, stage: {luces: 'todas', gente: 'baja'}, do: {Loli: {hide: false, walk: [[-1.2, -14], [-1.7, -5.2]], v: 1.7}}},
        {cam: [1.3, 1.5, -12], look: E, follow: E, lens: 42, t: 2.6, things: {bombo: {hide: true}}},
        {on: E, from: [18, 2.1, 0], lens: 45, t: 1.4, say: [0], set: {Encarna: {x: .6, z: -4.6, a: PI}}, alt: [{from: [-24, 2, 0]}]},
        {on: U, over: E, lens: 46, say: [1], alt: [{from: [20, 1.8, 0]}]},
        {cam: [2.5, 1.62, -.3], look: [.95, 1.42, -2.6], lens: 40, move: [-.25, 0, .1], say: [2]},
        {on: U, from: [-26, 1.25, .02], lens: 64, t: 1.8, stage: {foco: 'cara'}, do: {Encarna: {pose: 'alumbra', face: U}, [U]: {pose: 'brow'}}, sound: 'switchClick'},
        {on: E, over: U, side: -1, lens: 52, say: [3], hold: 1, stage: {foco: true}, alt: [{from: [24, 1.7, 0]}]},
        // Cuarenta, cincuenta, con los teléfonos levantados. Y Loli delante.
        {cam: [9.5, 1.5, 3.2], look: [-1, 1.6, -7], move: [-6, .3, .6], lens: 28, t: 5, stage: {foco: false}, set: {Loli: {x: -1.7, z: -4.6, a: PI * .8, pose: 'bombea', eyes: U}}, things: {bombo: {x: -1.52, z: -4.26, y: .95, a: 2.5, hide: false}}, do: {Encarna: {pose: 'rest'}}},
        {cam: [-.2, 1.35, -2.9], look: [-1.7, 1.2, -4.6], lens: 50, move: [.1, .1, .3], t: 2.4, hand: .5},
        {on: U, from: [16, 1.3, .02], lens: 66, t: 2.6, do: {[U]: {pose: 'baja', eyes: [3, 0, 0]}}, things: {arma: {x: 2.9, z: -.1, y: .03, a: 1}}, sound: 'clink'},
        {cam: [-3.4, 2.4, 1.4], look: [9, 1, 1.6], lens: 32, t: 2.8, do: {[U]: {walk: [[9, 7], [30, 7.6]], v: 1.9}, Sombra1: {walk: [[12, 8.4], [34, 8]], v: 2.4}, Sombra2: {walk: [[12, 9], [34, 9]], v: 2.6}, Sombra3: {walk: [[13, 7.4], [36, 7]], v: 2.4}, Sombra4: {walk: [[14, 9.4], [36, 9.4]], v: 2.6}}},
        // Saúl, y la patrulla detrás.
        {cam: [6.4, 1.1, 8.6], look: [17, 1, 3.4], lookTo: [11.4, .9, 3.4], lens: 26, t: 3.6, stage: {coches: 'llegan'}, hand: 1.1, set: {Saúl: {x: 9.9, z: 1.7, a: -PI / 2}, [U]: {x: 60, z: 30}, Sombra1: {x: 60, z: 31}, Sombra2: {x: 60, z: 32}, Sombra3: {x: 60, z: 33}, Sombra4: {x: 60, z: 34}}},
        {cam: [2.2, 1.7, 3.6], look: S, follow: S, lens: 38, t: 2.8, set: {Rovira: {x: 16.4, z: -.7, a: -PI / 2, pose: 'baja'}, Saúl: {x: 9.9, z: 1.7, a: -PI / 2, hide: false}}, do: {Saúl: {hide: false, walk: [[3.9, -.4]], v: 3, eyes: E}, Encarna: {face: S, eyes: S}}},
        {cam: [11.4, 1.6, -2.4], look: [15, 1.45, -.6], follow: R, lens: 40, t: 2.4, set: {Rovira: {x: 16.4, z: -.7, a: -PI / 2, pose: 'baja', hide: false}, Saúl: {x: 3.9, z: -.5, a: PI / 2}}, do: {Rovira: {hide: false, walk: [[9.6, -.6]], v: 1.3, eyes: [0, 8, -15]}, Saúl: {hide: false, face: R, eyes: R}}, things: {suya: {held: R, hide: false}}},
        {cam: [10.6, 1.75, .3], look: [-2, 5, -14], lens: 22, move: [.4, .3, .4], t: 3.6},
        {on: R, from: [-20, 1.5, 0], lens: 50, t: 1, say: [4], do: {Rovira: {pose: 'aim', eyes: S}, Encarna: {walk: [[5.1, -.55]], v: .9}}},
        // Nadie se mueve. Encarna, delante: no lo tapa ni a medias.
        {cam: [9, 1.45, -1.6], look: [4.4, 1.4, -.5], lens: 46, t: 3.6, do: {Encarna: {face: R, eyes: R}}, stage: {gente: 'cerca'}},
        {on: R, from: [18, 1.6, .02], lens: 60, say: [5], alt: [{from: [-20, 1.6, 0]}]},
        {on: E, from: [18, 1.5, .1], lens: 58, lensTo: 70, say: [6], set: {Quiroga: {x: 1.6, z: -5.2, a: PI, hide: false}, Agente: {x: .6, z: -6, a: PI, hide: false}, Agente2: {x: 2.4, z: -6.4, a: PI, hide: false}}, alt: [{from: [-20, 1.5, 0]}]},
        {cam: [9.8, 1.8, 2.4], look: [3.4, 1.4, -2.6], lens: 34, t: 2.6, do: {Quiroga: {hide: false, walk: [[6.3, -2.4]], v: 1.8, eyes: R}, Agente: {hide: false, walk: [[5.4, -3.5]], v: 1.7, eyes: R}, Agente2: {hide: false, walk: [[7.2, -3.6]], v: 1.7, eyes: R}}},
        {on: Q, from: [20, 1.5, 0], lens: 54, say: [7], set: {Quiroga: {x: 6.3, z: -2.4, a: PI / 2}}, do: {Quiroga: {face: R}, Rovira: {eyes: Q}}, alt: [{from: [-22, 1.5, 0]}]},
        // Las ventanas. El brazo. Casi aliviado.
        {on: R, from: [14, 1.35, -.05], lens: 62, lensTo: 74, t: 5, do: {Rovira: {eyes: [2, 9, -15]}}},
        {cam: [12.6, 1.2, 1.6], look: [8.4, 1.1, -1.4], lens: 40, t: 3.2, do: {Rovira: {pose: 'esposado', eyes: [7, 0, -1]}, Agente2: {walk: [[8.8, -1.5]], v: 1.2}, Agente: {walk: [[8.4, .4]], v: 1.2}}, things: {suya: {hide: true}}},
        {on: E, from: [-16, 1.6, 0], lens: 56, t: 1.2, say: [8], do: {Encarna: {eyes: null}, Saúl: {face: E, eyes: E}}, alt: [{from: [22, 1.5, 0]}]},
        {on: S, from: [22, 1.4, 0], lens: 58, say: [9], alt: [{from: [-22, 1.4, 0]}]},
        {cam: [7.4, 1.6, 2.4], look: [4.4, 1.3, -.8], lens: 42, say: [10], hold: .6, do: {Encarna: {face: S, eyes: S}}},
        {cam: [6, 2, 4], look: [3, 2, -6], to: [16, 10, 14], lookTo: [0, 5, -14], lens: 26, t: 6.5, do: {Encarna: {walk: [[1.5, -4], [.4, -16]], v: 1}, Saúl: {walk: [[2.4, -3.2], [1.2, -16]], v: 1.05}}, fade: 1.4}
      ]
    }
  }
};
