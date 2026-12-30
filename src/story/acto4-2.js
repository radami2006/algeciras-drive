// Acto IV, H23 a H25: misiones y cinemáticas. El guion está en docs/historia/acto4.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const {PI} = Math, S = 'Saúl', C = 'Curro', N = 'Nerea', T = 'Toñi', CH = 'Chano', E = 'Encarna', TE = 'Tessa', R = 'Rovira', Q = 'Quiroga', L = 'Loli', U = 'Uno de los hombres';

// La ladera de El Cobre: alcornoques y matas, [x, z, tamaño].
const ARBOLES = [[-3632,1853,.88],[-3580,1932,1.2],[-3664,1616,.94],[-3624,1878,1.26],[-3613,1592,.9],[-3591,1823,1.23],[-3681,1569,1.14],[-3651,1732,.84],[-3612,1547,.95],[-3638,1561,1.22],[-3630,1732,1.02],[-3604,1890,.82],[-3556,1933,1.07],[-3633,1754,.9],[-3641,1776,.94],[-3585,1798,1.08],[-3681,1553,.91],[-3628,1613,.97],[-3592,1874,1.15],[-3602,1564,1.28],[-3582,1953,1.19],[-3572,1777,1.21],[-3630,1827,.87],[-3568,1786,.8],[-3598,1939,.98],[-3638,1835,1.01],[-3633,1861,.88],[-3666,1650,1.05],[-3551,1843,1.06],[-3647,1618,1.04],[-3604,1846,1.01],[-3561,1852,1.05],[-3588,1938,.9],[-3529,1934,1.3],[-3617,1604,.85],[-3559,1870,1.26],[-3591,1812,1.12],[-3638,1596,1.14],[-3675,1664,.86],[-3631,1527,.88],[-3625,1677,1.26],[-3640,1867,.81],[-3604,1608,1.24],[-3576,1867,1.25],[-3641,1612,.81],[-3633,1570,.98],[-3611,1580,1.07],[-3584,1786,.92],[-3577,1736,.86],[-3596,1681,1.02],[-3617,1572,1.24],[-3610,1876,1.01],[-3671,1605,.89],[-3584,1890,1.07],[-3625,1552,.96],[-3626,1717,1.04],[-3596,1927,.98],[-3594,1617,1.14]];
const MATAS = [[-3647,1691,1.03],[-3662,1560,1.19],[-3594,1793,.84],[-3556,1890,1.25],[-3603,1791,1.11],[-3584,1921,.89],[-3524,1950,1.2],[-3600,1593,1.09],[-3614,1742,1.18],[-3680,1534,1.14],[-3627,1629,.95],[-3653,1550,1.25],[-3652,1640,.96],[-3588,1683,1],[-3584,1777,1.01],[-3590,1950,1.15],[-3661,1674,1.29],[-3611,1526,.96],[-3596,1913,1.26],[-3619,1559,.92],[-3563,1821,1.2],[-3596,1838,.85],[-3581,1937,.83],[-3666,1528,1.15],[-3623,1636,1.24],[-3631,1639,1.16],[-3625,1707,1.22],[-3658,1738,1.24],[-3607,1847,1.23],[-3615,1811,.81],[-3685,1575,.88],[-3590,1855,1.16],[-3561,1882,1.15],[-3606,1550,1.22],[-3634,1582,1.11],[-3635,1556,1.12],[-3566,1847,.95],[-3607,1591,1.24],[-3615,1665,1.06],[-3660,1520,1.16],[-3617,1737,.92],[-3630,1873,1.25],[-3669,1652,1.21],[-3650,1743,1.25],[-3610,1621,.99],[-3609,1652,1.02],[-3630,1885,1.27],[-3577,1835,1.11],[-3657,1585,.93],[-3592,1906,1.3],[-3597,1658,1.22],[-3569,1873,1.18],[-3615,1872,.96],[-3562,1814,.98]];

// La lancha de Chano, medio hundida, a dos metros del Remedios: lo mismo antes y después de decidir.
const MAR = o => ({
  at: {x: 1300, z: 8300}, hour: 3, weather: 'levante', noCar: true, crowd: false, phone: [Q],
  boats: {remedios: {kind: 'pesquero', berth: true, x: 1300, z: 8300, a: PI / 2, sea: .6, swell: 1}, suya: {kind: 'semirrigida', paint: 0x23272b, x: 1297.4, z: 8304.5, a: PI / 2 + .25, sea: .6, swell: 1, list: .28, sink: .85}},
  luz: ['remedios', 2.4, 3.4, 1.2, 1.25],
  people: {Saúl: {on: 'remedios', x: 1.05, z: 2.5, y: .5, a: PI / 2, pose: 'hold', face: CH, eyes: CH}, Chano: {as: 'ChanoMojado', on: 'suya', x: -.15, z: .1, y: .5, a: -PI / 2, pose: 'rail', face: S, eyes: S}},
  things: {cabo: {kind: 'rollo', held: S, drop: .1}, puesto: {kind: 'relojPuesto', held: S, drop: .01}, llave: {kind: 'llave', held: CH, hide: true}, soga: {kind: 'soga', on: 'remedios', x: 1.4, z: 2.4, y: 1.2, a: 0, hide: true}, manta: {kind: 'chaqueta', on: 'remedios', x: .5, z: 3, y: 1, hide: true}, bufanda: {kind: 'bufanda', on: 'remedios', x: 1.05, z: 2.5, y: 1.9}, haz: {kind: 'foco', on: 'remedios', x: .8, z: -1.9, y: 3.1}},
  ...o
});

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
      {who: TE, x: -151.2, z: 1262, a: PI / 2, from: 'trastos', to: 'oleada'}, {who: T, as: 'ToñiCalle', x: -151.4, z: 1266, a: PI / 2, from: 'trastos', to: 'oleada'},
      {who: TE, x: -151.2, z: 1262, a: PI / 2, from: 'ultimas'}, {who: T, as: 'ToñiCalle', x: -151.4, z: 1266, a: PI / 2, from: 'ultimas'}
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
  },
  {
    id: 'H24', title: 'Lo que no dije', player: 'saul', giver: E, via: 'llamada',
    start: {x: -603, z: -78, r: 9, place: 'Portal de Encarna'}, hour: 14, weather: 'despejado', rate: .06,
    hail: [[E, 'Saúl, son cincuenta y cuatro días durmiendo en mi sofá y hoy es el último. A las dos se come.'], [S, 'Voy, Encarna.'], [E, 'Ponte la chaqueta vieja, que la otra no me gusta. Y no traigas nada, que bastante traes ya.']],
    intro: [
      [TE, '¿Falta alguien?'],
      [E, 'El de Nicolás.'],
      [E, 'Es una manía. Se lo come luego el gato.'],
      [T, 'Se ha jubilado otro. En la terminal.'],
      [S, 'Toñi, yo voy a ir a la cárcel.'],
      [T, 'Ya lo sé. Digo que cuando salgas. No me mires así, que no te he perdonado. Es que se me queda la lista coja.'],
      [S, 'Mañana declaro. Todo. Lo del puerto, lo de Cotán, lo de Grillo. Quiero que me lo oigáis antes a mí.'],
      [E, 'Eso está bien.'],
      [S, 'Y Quiroga me ha conseguido una visita para hoy.'],
      [E, 'Croquetas. No le dejan pasarlas. Tú inténtalo.']
    ],
    fail: ['vehicleDestroyed'],
    props: [{kind: 'guardia', x: 552, z: -5186, a: .6, from: 'huida', to: 'entrega'}, {kind: 'guardia', x: -152, z: 1296, a: -1.2, from: 'medrano', to: 'azotea'}],
    steps: [
      {id: 'coche', type: 'steal', spawnAt: 200, text: 'Coge el coche del taller', vehicle: {kind: 'saloon', paint: 0x8c3b2e, x: -603.4, z: -87.4, a: 2.8}, say: [[N, 'Llévate el del taller. Y ve despacio, que hoy no tienes prisa, tienes miedo. No es lo mismo.']]},
      {id: 'carretera', type: 'drive', save: true, x: -3853, z: -1558, r: 12, text: 'Ve a la cárcel de Botafuegos', back: 'Vuelve al coche', chat: [
        [16, [[Q, 'Barea, soy Quiroga. Tiene cuarenta minutos con su padre. Después lo necesito.'], [S, '¿Quién falta?'], [Q, 'Dos. Los que más han visto y los que menos quieren verme.']]],
        [46, [[S, 'Hola, papá. No. Papá, soy yo. Eso ya lo ve, que eres tú.'], [S, 'Hola, papá. Ya está. Hola, y luego lo que salga.']]]]},
      {id: 'entrada', type: 'visit', on: 'foot', save: true, r: 4, text: 'Entra a la visita', verb: 'Enseñar el táper', doing: 'Está mirando las croquetas', seconds: 4,
        spots: [{x: -3891.4, z: -1554.6, start: [['Vigilante', 'Eso no pasa.'], [S, 'Son croquetas.'], ['Vigilante', 'Ya veo que son croquetas.']], say: [['Vigilante', 'No pasan. Se quedan aquí, conmigo.'], [S, 'Son de puchero.'], ['Vigilante', 'Cabina dos. Y dígale a su madre que gracias.'], [S, 'No es mi madre. Bueno. Se lo digo.']]}]},
      {id: 'visita', type: 'talk', save: true, hour: 15.4, text: 'Cabina dos', say: [
        [S, 'Hola, papá.'],
        [C, 'Hola, hijo.'],
        [S, 'El barco está bien. Lo arranca Nerea los domingos.'],
        [C, 'Me lo cuenta Encarna.'],
        [S, 'El año pasado te colgué.'],
        [C, 'Sí.'],
        [S, 'Me ibas a decir quién te dio el dinero.'],
        [C, 'Sí.'],
        [S, 'Fue Chano.'],
        [S, 'Dímelo ahora. Aunque ya lo sepa. Quiero que me lo cuentes tú.'],
        [C, 'Vino a casa. Tú estabas durmiendo. Me dijo que Dani trabajaba para él, que se lo había tragado el mar y que lo sentía. Y yo le creí. No sabía que lo habían dejado allí. Eso me lo quiso contar Cotán un mes después y no lo dejé entrar, porque ya había firmado, y si lo dejaba entrar…'],
        [C, 'Te vi dormir con la libreta esa encima. Pensé: con esto come un año. Eso pensé. Y luego ya no supe cómo decírtelo. Cada año que pasaba era más feo. Y cuando te vi el reloj… Tenía que haberte contado todo en ese momento. Preferí ir a pedírselo a él antes que decírtelo a ti. A él, Saúl. Me daba menos vergüenza.'],
        [S, 'Yo tampoco te lo ponía fácil.'],
        [C, 'Eras un crío.'],
        [S, 'Papá, lo he encontrado.'],
        [S, 'Está en Tánger. Está enterrado, hay flores. Se ve la bahía. Lo vamos a traer.'],
        [S, 'Y dejó dicho que lo sentía por el barco.'],
        [C, 'El barco… Me cago en el barco.'],
        [S, 'Tengo que contarte una cosa de Grillo. Y luego igual no quieres que venga más.'],
        [C, 'Cuéntamela. Yo no cuelgo.']
      ]},
      {id: 'garaje', type: 'drive', save: true, limit: 330, x: -4520, z: -6018, r: 11, text: 'Llega al taller de Los Barrios antes que los hombres de Medrano', back: 'Vuelve al coche', say: [[Q, 'El primero es Quini. Ha vuelto a escondidas, con su mujer y su hija. Trabaja en un taller de Los Barrios, con la persiana bajada.']], chat: [
        [18, [[S, '¿Y cómo lo sabe usted?'], [Q, 'Porque lo saben ellos. Los últimos de Medrano van para allá. Dos coches.'], [S, '¿Tiene a alguien más cerca?'], [Q, 'A usted.']]],
        [58, [[S, 'No ha colgado. Se lo he contado entero y no ha colgado.']]],
        [100, [[Q, 'Barea, ya han pasado la estación. Se le acaba el rato.']]]]},
      {id: 'quini', type: 'talk', save: true, text: 'Habla con Quini', say: [
        ['Quini', 'No. Otra vez no. Por favor, que está la niña.'],
        [S, 'Vengo solo. Los que vienen detrás no son míos.'],
        ['Quini', '¿Y cómo sé yo que no son tuyos?'],
        [S, 'Porque la otra vez te di la espalda para que corrieras. Hoy he venido a buscarte de frente.'],
        ['Rosa', 'Joaquín. Que suba la niña.'],
        ['Quini', '¿Adónde?'],
        [S, 'Con una guardia civil. A contarlo.'],
        ['Quini', 'Contarlo. Llevo tres meses durmiendo con una llave inglesa.'],
        ['Rosa', 'Pues lo cuentas. Y luego duermes.']
      ]},
      {id: 'familia', type: 'board', who: ['Quini', 'Rosa', 'La niña'], text: 'Que suban Quini, su mujer y su hija', say: [['Rosa', 'Cinturón, cariño. Fuerte.']]},
      {id: 'huida', type: 'drive', save: true, x: 548, z: -5176, r: 12, text: 'Que no os saquen de la carretera: llévalos con Quiroga, a Palmones', back: 'Vuelve al coche, que están dentro', chase: {cars: [{kind: 'crossover', paint: 0x15181c, arm: null}, {kind: 'saloon', paint: 0x2b2f36, arm: null}], say: [['Matón', 'Ese es el coche. Pégate, que lleva a la niña y no va a correr.']], off: {x: 548, z: -5176, r: 430, say: [[Q, 'Barea, los veo detrás de usted. Siga recto. A esos dos los paro yo.']]}},
        say: [['Quini', '¡Ya están ahí! ¡Los dos de atrás!']], chat: [
          [12, [['Rosa', 'No mires para atrás. Tú cuéntame los árboles.'], ['Quini', 'Saúl. Por lo que más quieras.']]],
          [34, [['Quini', 'Aquella noche dejaste la puerta sin echar.'], [S, 'Sí.'], ['Quini', 'Pensé que era una trampa. Corrí igual.']]],
          [62, [['Rosa', 'Dice la niña que si tú eres el del barco.'], [S, 'Mi hermano era el del barco.'], ['Rosa', 'Dice que vale.']]],
          [96, [['Quini', 'Me regaló un reloj en mi boda. Chano. Lo tengo en un cajón y lo oigo.']]]]},
      {id: 'entrega', type: 'talk', save: true, text: 'Déjalos con Quiroga', say: [
        [Q, 'Joaquín, suba a ese coche. Y usted, señora. La niña delante, que hoy manda ella.'],
        ['Quini', 'Yo lo cuento todo. Pero una vez. No me lo haga contar dos.'],
        [Q, 'Una vez.'],
        ['Rosa', 'Tú. El del barco. Gracias.'],
        [Q, 'Queda Medrano. Un vecino del puerto deportivo de El Saladillo dice que hay un señor con traje insultando a un velero.']
      ]},
      {id: 'puerto', type: 'drive', save: true, x: -152, z: 1288, r: 14, text: 'Busca a Medrano en El Saladillo', back: 'Vuelve al coche', chat: [
        [20, [[S, 'Un velero. ¿Sabe navegar?'], [Q, 'Según el vecino, no sabe ni bajar la escalera.']]],
        [52, [[N, '¿Has comido algo desde el potaje?'], [S, 'No.'], [N, 'Mamá pregunta por las croquetas.'], [S, 'Se las ha quedado el de la puerta.'], [N, 'Le va a encantar.']]]]},
      {id: 'cabos', type: 'visit', on: 'foot', save: true, r: 2.6, seconds: 3, verb: 'Asegurar el cabo', doing: 'Vuelta, vuelta y otra vuelta', text: 'Medrano tira de los cabos con el motor a fondo: asegúralos antes de que arranque un noray', say: [['Medrano', '¡Suéltate! ¡Suéltate, barco!'], [S, 'Lo va a partir por la mitad.']], spots: [
        {x: -128.6, z: 1273.4, say: [[S, 'El nudo no me sale. Nunca me ha salido. Le doy vueltas y ya está.'], ['Medrano', '¡Eh! ¡Eh, tú! ¿Me lo estás soltando?']]},
        {x: -128.6, z: 1263, say: [[S, 'Este tampoco. Pero aguanta.'], ['Medrano', '¡Dale, dale, que ya casi! ¡Noto que se mueve!'], [S, 'Es el muelle, Medrano.']]}
      ]},
      {id: 'medrano', type: 'talk', save: true, hour: 17.9, text: 'Habla con Medrano', say: [
        ['Medrano', 'No me sale. Arrancar, arranca. Lo que no hace es irse.'],
        [S, 'Está amarrado.'],
        ['Medrano', '¿Por dónde?'],
        [S, 'Por delante y por detrás.'],
        ['Medrano', 'A mí me dijeron que era muy intuitivo.'],
        ['Medrano', 'Chano sale mañana por la noche.'],
        [S, 'No le he preguntado nada.'],
        ['Medrano', 'Ya. Es que si espero a que me preguntes me pongo nervioso. Por mar, desde La Atunara. Dos lanchas, y lo que queda del dinero en bolsas. A mí no me lo ha dicho: me pidió billetes pequeños. ¿Para qué quiere billetes pequeños un hombre que no coge taxis?'],
        [S, '¿Con quién va?'],
        ['Medrano', 'Con los que quedan. Y no se fía de ninguno. Duerme en la tienda, con la persiana echada y todos los relojes en marcha. De mí tampoco se fía, y ahí ha estado fino.'],
        [S, 'Baje de ahí, ande.'],
        ['Medrano', '¿Me vas a pegar?'],
        [S, 'Le voy a dar la mano. Que hay un escalón.'],
        ['Medrano', 'Eres buen chico. Yo siempre lo he dicho. Bueno, lo dije una vez, y bajito.']
      ]},
      {id: 'azotea', type: 'goto', on: 'any', save: true, hour: 19.3, x: -512, z: -112, r: 9, text: 'Ve a la azotea de la primera vez, en la avenida, antes de las ocho', say: [[Q, 'Ya lo tenemos todo menos a él. Y él ya no llama a nadie.'], [S, 'A mí me va a llamar. A las ocho.'], [Q, '¿Cómo lo sabe?'], [S, 'Porque yo también miraría el teléfono.']], chat: [
        [30, [[Q, '¿Dónde lo espera?'], [S, 'Donde empecé. En una azotea de la avenida, con unos prismáticos y ochenta euros.']]]]},
      {id: 'plantas', type: 'cut', title: 'Las ocho menos diez', below: 'Cuatro plantas por la escalera del portal, como la primera vez', hour: 19.83, x: -533, z: -141, y: 16.2, a: PI / 2},
      {id: 'viento', type: 'mirar', save: true, lentes: true, x: -533, z: -141, r: 14, minY: 16.2, text: 'Apunta el viento de mañana en la libreta', back: 'Vuelve a la azotea', say: [[S, 'Venga. Como siempre. Nube, bandera y agua.']], list: [
        {at: 'nube', name: 'la cima del Peñón, al este', doing: 'Mira la nube', wide: .07, say: [[S, 'Limpia. Ni una hebra. Demasiado limpia.']]},
        {at: 'bandera', name: 'la bandera del Llano, al noreste', doing: 'Mira la bandera', wide: .06, say: [[S, 'Colgando. No le entra ni gota por ningún lado.']]},
        {at: [-60, 3, -160], name: 'el agua del puerto, detrás del Llano', doing: 'Mira el agua', wide: .12, say: [[S, 'Un plato. Esto ya lo he visto. Lo tengo apuntado, con letra de once años.']]}
      ]}
    ],
    cast: [
      {who: 'Quini', x: -4512, z: -6026, a: -1.6, from: 'garaje', to: 'familia'}, {who: 'Rosa', x: -4511.4, z: -6028, a: -1.4, from: 'garaje', to: 'familia'}, {who: 'La niña', x: -4511, z: -6029, a: -1.4, from: 'garaje', to: 'familia'},
      {who: 'Quini', ride: true, from: 'familia', to: 'huida'}, {who: 'Rosa', ride: true, from: 'familia', to: 'huida'}, {who: 'La niña', ride: true, from: 'familia', to: 'huida'},
      {who: Q, x: 555, z: -5181, a: 2.6, from: 'huida', to: 'entrega'}, {who: 'Agente', x: 550, z: -5189, a: 2.4, from: 'huida', to: 'entrega'},
      {who: 'Quini', x: 552.6, z: -5180.6, a: 1.2, from: 'entrega', to: 'entrega'}, {who: 'Rosa', x: 551.4, z: -5182, a: 1.2, from: 'entrega', to: 'entrega'}, {who: 'La niña', x: 550.8, z: -5181, a: 1.2, from: 'entrega', to: 'entrega'},
      {who: 'Medrano', x: -121.2, z: 1272.1, y: 1.05, a: -PI / 2, from: 'puerto', to: 'cabos'}
    ],
    outro: [
      [CH, 'Son las ocho.'],
      [S, 'Ya.'],
      [CH, 'A las ocho me dabas el parte. He probado con la radio y no es lo mismo.'],
      [CH, '¿Has ido a verlo?'],
      [S, 'Tiene una fecha y un número. Tenía.'],
      [CH, 'Yo pagué la piedra. Eso no te lo ha dicho Samira.'],
      [S, '¿Qué quiere?'],
      [CH, 'Mañana por la noche. ¿A qué hora entra?'],
      [S, 'Como aquella noche. Igual. A la una y media. Va a estar en calma y a la una y media se cierra de golpe. No salga.'],
      [CH, '«No salga».'],
      [S, 'No salga, don Chano.'],
      [CH, 'Si quisieras cogerme aquí en tierra, me dirías eso.'],
      [S, 'Y si fuera verdad, también.'],
      [CH, '¿Ves? Ese es el problema. Te he enseñado yo.'],
      [CH, 'Cuídate, hijo.'],
      [Q, '¿Es verdad lo que le ha dicho?'],
      [S, 'Clavado.'],
      [Q, '¿Y se lo ha creído?'],
      [S, 'No.']
    ],
    sets: ['testigos', 'parte_final']
  },
  {
    id: 'H25', title: 'El último levante', player: 'saul', giver: Q, via: 'llamada',
    start: {x: -138, z: 1190, r: 9, place: 'Muelle de El Saladillo'}, hour: 21, weather: 'despejado', rate: .04,
    hail: [[N, 'Saúl, baja al muelle. Lo he montado.'], [S, '¿El qué?'], [N, 'El rojo. En el Remedios. Ven antes de que me arrepienta.'], [S, 'Son casi las nueve.'], [N, 'Ya. Hoy todos sabemos qué hora es.']],
    intro: [
      [S, '¿Por qué ese?'],
      [N, 'Porque funciona.'],
      [N, 'Suena como una moto.'],
      [S, 'Fatal.'],
      [N, 'Fatal, sí.'],
      [N, 'Quiroga tiene gente en el puerto, en la carretera y en el aeropuerto. Tú has hecho tu parte. ¿Qué haces mirando el agua?'],
      [S, 'Va a salir.'],
      [N, 'Pues que salga.'],
      [S, 'Hoy tengo la edad de Dani y un año más. ¿Lo has pensado? Ya soy mayor que él.'],
      [N, 'Llevo todo el día sin pensar en otra cosa.'],
      [Q, 'A todas las unidades. Dos lanchas en La Atunara, cargando en la orilla. Repito: dos lanchas en La Atunara.']
    ],
    closing: 'Fin', fail: [],
    ramas: {from: 'istmo', to: 'bahia', cada: 4.6},
    vendaval: {from: 'istmo', golpe: 'bahia', a: 42, to: 'cabo', mar: 1.9, escena: .42, say: [[S, 'La una y media.'], [S, 'Clavado.']]},
    silencio: {from: 'cabo', to: 'cabo'},
    gear: [{from: 'vigias', to: 'agua', list: [
      ['boat', 9284, -4528, .5], ['pallets', 9268, -4546, .2], ['boat', 9292, -4566, 1.9], ['drums', 9276, -4590, 0], ['pallets', 9262, -4604, 1.4],
      ['block', 9268, -4632, 1.5], ['boat', 9288, -4640, .9], ['pallets', 9279, -4662, .1], ['drums', 9298, -4668, 0], ['block', 9262, -4676, 1.6], ['boat', 9294, -4700, 2.4], ['pallets', 9272, -4712, .9], ['block', 9284, -4738, 1.5], ['drums', 9300, -4752, 0], ['pallets', 9290, -4772, .3],
      ['block', 9308, -4794, 1.5], ['boat', 9318, -4812, .4], ['pallets', 9300, -4818, 0], ['drums', 9322, -4834, 0], ['block', 9306, -4840, 1.6], ['pallets', 9326, -4856, 1.2], ['boat', 9330, -4884, 2.2]]}],
    steps: [
      {id: 'lancha', type: 'timon', save: true, cual: 'lancha', x: -120, z: 1230, verb: 'Subir a la lancha', text: 'Coge la lancha, amarrada al lado del Remedios', say: [[N, 'En el cofre de la lancha está lo que les quitamos la otra noche. No me preguntes cuánto es.'], [S, 'Con Quiroga a la escucha.'], [N, 'Quiroga está mirando para otro lado. Se lo he pedido por favor.']]},
      {id: 'bocana', type: 'rumbo', save: true, cual: 'lancha', barco: [-100, 1207, 1.55], via: [[60, 1203], [210, 1202], [256, 1234], [292, 1258], [375, 1248], [420, 1236], [500, 1238]], r: 20, text: 'Sal por la bocana de El Saladillo', say: [[S, 'Ni una ola. Ni una. Así estaba.']], chat: [
        [9, [[Q, 'Barea, le estoy viendo salir. No le estoy viendo salir. ¿Me entiende?'], [S, 'Sí, mi sargento.'], [Q, 'Mi gente tarda veinte minutos en llegar allí. Usted no haga nada en veinte minutos.']]],
        [32, [[N, 'Saúl. A la una y media te quiero en tierra. Donde sea, pero en tierra.'], [S, 'A la una y media estoy en tierra.']]]]},
      {id: 'europa', type: 'doblar', cual: 'lancha', barco: [9560, -4400, -1.2], clock: .55, title: 'La Atunara', below: 'Las doce y media. Al otro lado del Peñón, sin una luz'},
      {id: 'arena', type: 'desembarco', save: true, cual: 'lancha', barco: [9560, -4400, -1.2], x: 9306, z: -4496, r: 17, armas: [[1, 60], [4, 90], [3, 28], [7, 3], [16, 2]], text: 'Arrímate a la playa de La Atunara sin hacer ruido', back: 'Ve a la orilla', say: [[S, 'Ahí están las naves. Y ahí, los que miran.'], [Q, '¿Cuántos?'], [S, 'Todos los que le quedan.']]},
      {id: 'vigias', type: 'fight', save: true, x: 9282, z: -4540, r: 90, text: 'Quita de en medio a los que vigilan la playa. Si no te oyen, mejor', say: [[S, 'Cuatro. De espaldas al mar. Nadie mira al mar.']],
        lure: {x: 9268, z: -4546, r: 3.4, verb: 'Tirar una piedra', say: [['Recadero', '¿Quién anda ahí?'], ['Matón', 'Será un gato. Ve a verlo.']]},
        fight: {gap: 2, max: 4, waves: [{foes: [{x: 9294, z: -4536, idle: true, hot: 13, torch: true}, {x: 9272, z: -4562, idle: true, hot: 14, torch: true}, {x: 9287, z: -4584, idle: true, hot: 14, arm: 'smg'}, {x: 9258, z: -4596, idle: true, hot: 13}]}]}},
      {id: 'paseo', type: 'fight', save: true, x: 9276, z: -4660, r: 95, text: 'Ábrete paso entre las barcas, hacia las naves', say: [['Matón', '¡El de Peralta! ¡Está en la playa!'], [S, 'Ya no soy el de nadie.']], chat: [[30, [[Q, 'Doce minutos, Barea.'], [S, '¡Que vengan por la rotonda!']]], [64, [[S, 'De barca en barca. Como los críos.']]]],
        fight: {gap: 4, max: 6, wide: true, waves: [
          {foes: [{x: 9282, z: -4694}, {x: 9296, z: -4712, arm: 'smg'}, {x: 9264, z: -4702, arm: 'shotgun'}, {x: 9274, z: -4726}]},
          {car: {kind: 'crossover', paint: 0x15181c, path: [[9268, -4770], [9252, -4712], [9247, -4676]], v: 16}, foes: [{arm: 'smg'}, {arm: 'pistol'}, {arm: 'shotgun'}], say: [['Recadero', '¡Por la carretera! ¡Tapadle la carretera!']]},
          {foes: [{x: 9290, z: -4752, arm: 'rifle'}, {x: 9300, z: -4744}, {x: 9276, z: -4760, arm: 'smg'}, {x: 9304, z: -4764}], say: [['Matón', 'Aguantad diez minutos. Diez y nos vamos todos.'], [S, 'Os ha dicho que os lleva a todos. ¿A que sí?']]}
        ]}},
      {id: 'naves', type: 'fight', save: true, x: 9306, z: -4820, r: 95, text: 'Asalta las naves: son los últimos', say: [[S, 'Última caja de balas. Y ahí, la nave.']], chat: [[34, [[Q, 'Ocho minutos. Oigo los tiros por el teléfono.'], [S, 'Pues yo no la oigo a usted.']]], [80, [['Recadero', '¿Y las lanchas? ¿Por qué están arrancando las lanchas?'], [S, 'Porque se van sin vosotros.']]]],
        fight: {gap: 4, max: 7, wide: true, waves: [
          {foes: [{x: 9304, z: -4846}, {x: 9318, z: -4852, arm: 'smg'}, {x: 9326, z: -4862, arm: 'shotgun'}, {x: 9286, z: -4837.5, arm: 'smg'}]},
          {car: {kind: 'saloon', paint: 0x2b2f36, path: [[9308, -4990], [9294, -4920], [9284, -4862]], v: 17}, foes: [{arm: 'smg'}, {arm: 'pistol'}, {arm: 'pistol'}], say: [['Matón', '¡Los del coche, por detrás de la nave!']]},
          {foes: [{x: 9322, z: -4880, arm: 'rifle'}, {x: 9334, z: -4872, arm: 'smg'}, {x: 9285, z: -4852}, {x: 9328, z: -4896, arm: 'shotgun'}, {x: 9336, z: -4890}], say: [['Uno de los hombres', 'No hay sitio para todos. Yo me voy a mi casa.'], ['Matón', '¡Tú no te vas a ningún lado!']]}
        ]}},
      {id: 'agua', type: 'goto', on: 'foot', save: true, limit: 55, hour: 1.05, x: 9339, z: -4872, r: 5, text: 'Las lanchas están arrancando: llega al agua', say: [[S, '¡Motores! ¡Se va! ¡Se va!']]},
      {id: 'lanchas', type: 'talk', save: true, hour: 1.08, text: 'La orilla', say: [
        [S, '¡Don Chano!'],
        [S, 'La una y cinco.'],
        [Q, '¿Se ha ido?'],
        [S, 'Dos lanchas. Rumbo sur. Le quedan veinticinco minutos de mar.'],
        [Q, 'Vuelva por carretera. Por mar no. ¿Me oye? Por mar, no.']
      ]},
      {id: 'coche', type: 'steal', save: true, spawnAt: 240, vehicle: {kind: 'crossover', paint: 0x3a4148, x: 9283, z: -4842, a: PI}, text: 'Coge un coche de los suyos, junto a la rotonda', say: [[S, 'Las llaves puestas. También se iban a ir corriendo.']]},
      {id: 'istmo', type: 'drive', save: true, hour: 1.15, x: 8130, z: -4006, r: 24, text: 'Sal de La Línea antes de que se cierre el cielo', back: 'Vuelve al coche', apagon: [.55, .7], say: [[S, 'Se está cerrando. Por el este, como siempre.']], chat: [
        [13, [[N, '¿Dónde estás?'], [S, 'En La Línea. En tierra.'], [N, 'Aquí se ha ido la luz en el Saladillo. No hay viento y se ha ido la luz.'], [S, 'Ahora viene.']]],
        [40, [[S, 'Las gaviotas están en el suelo. Todas.']]]]},
      {id: 'curva', type: 'salto', x: -640.7, z: -2614.4, a: 3.57, title: 'Algeciras', below: 'La una y veintiocho', clock: 1.47},
      {id: 'bahia', type: 'drive', save: true, x: -140, z: 1202, r: 14, text: 'Llega al muelle de El Saladillo', back: 'Vuelve al coche', apagon: [0, .12], say: [[S, 'Venga. Venga, venga. Una rama. Otra.']], chat: [
        [16, [[Q, 'He mandado volver a la patrullera. Han cerrado el puerto.'], [S, '¿Y ellos?'], [Q, 'Una de las lanchas ha entrado en Ceuta. La otra no.']]],
        [66, [[N, 'Saúl, aquí no se puede estar de pie. ¿Vienes?'], [S, 'Voy por el Llano.'], [N, 'Date prisa. Hay alguien en la radio. No se le entiende.']]],
        [104, [[S, 'Doce años. La misma noche y la misma hora.']]]]},
      {id: 'muelle', type: 'talk', save: true, hour: 1.8, text: 'El muelle', say: [
        [CH, '…canal dieciséis. ¿Me oye alguien?'],
        [Q, 'Le recibo. ¿Cuál es su posición?'],
        [CH, 'Al sur de Punta Carnero. Dos millas. Estoy… estoy solo. Se ha parado el motor. Los míos se han llevado las bolsas a la otra lancha. Han dicho que ahora vuelven.'],
        [Q, 'No puede salir nadie. Ni el helicóptero. Hasta que afloje, nadie.'],
        [N, 'No.'],
        [S, 'El barco es de aquí. Aguanta esto.'],
        [N, '¿Por él? ¿Vas a salir por él?'],
        [S, 'No es por él.'],
        [N, '¿Desde cuándo te sale?'],
        [S, 'Desde hoy.'],
        [N, 'Vuelve.'],
        [S, 'Vuelvo.']
      ]},
      {id: 'zarpar', type: 'timon', save: true, hour: 1.85, cual: 'pesquero', x: -120, z: 1185, verb: 'Subir al Remedios', text: 'Sube al Remedios', say: [[N, 'El motor rojo no se para. Se pararán otras cosas. Ese no.']]},
      {id: 'salida', type: 'rumbo', save: true, cual: 'pesquero', barco: [-100, 1207, 1.55], via: [[60, 1203], [210, 1202], [256, 1234], [292, 1258], [375, 1248], [420, 1236], [470, 1238]], r: 20, text: 'Sal por el canal, hacia la bocana', say: [[S, 'Dentro no se nota. Es fuera. Es al pasar la bocana.']]},
      {id: 'fuera', type: 'temporal', save: true, cual: 'pesquero', barco: [480, 1238, 1.6], x: 860, z: 1330, r: 60, abrigo: 430, fuerza: .68, espera: 2, calma: 11, text: 'Aléjate de la bocana, con la proa al este', why: 'Demasiada agua a bordo: las olas, de proa y despacio',
        primera: [[S, 'Ahí vienen. De tres en tres, como en la libreta. La tercera es la mala.']], vienen: [[S, 'Otra tanda. Tres.'], [S, 'Ya las veo. Lo blanco es lo que rompe.']], ahora: [[S, 'Ahora. Ahora descansa.'], [S, 'Ya está. Hasta la siguiente.']],
        bien: [[S, 'Así. De cara y despacio.'], [S, 'Por encima. Muy bien, Remedios.']], lado: [[S, '¡De lado no! ¡Proa, proa!'], [S, '¡Me la he comido entera!']], popa: [[S, '¡Por detrás! ¡Se mete por detrás!']], deprisa: [[S, '¡Muy rápido! ¡Se clava!'], [S, 'Suelta gas al subir. Suelta gas.']],
        chat: [[7, [[Q, 'Don Chano, le habla la sargento Quiroga. No se me duerma. Dígame qué ve.'], [CH, 'Nada. Agua. Se ha apagado todo.']]], [30, [[CH, '¿Quién viene?'], [Q, 'Le voy a decir la verdad. Va uno.'], [CH, '¿Un helicóptero?'], [Q, 'Uno. Un barco de pesca de once metros, con un hombre dentro.']]], [58, [[CH, '¿Quién sale con esto?'], [Q, 'Usted sabe quién.'], [CH, '…'], [Q, 'Saúl Barea. Va él solo.']]]]},
      {id: 'carnero', type: 'doblar', cual: 'pesquero', barco: [1180, 7320, 1.9], clock: 2.5, title: 'Punta Carnero', below: 'Cuarenta minutos después. El faro, por detrás, cada seis segundos'},
      {id: 'mar', type: 'temporal', save: true, cual: 'pesquero', barco: [1180, 7320, 1.9], x: 1320, z: 7890, r: 110, espera: 6, calma: 15, text: 'Baja al sur entre tanda y tanda. Cuando lleguen, proa al este', why: 'Demasiada agua a bordo: las olas, de proa y despacio',
        say: [[S, 'Al sur. Dos millas. Y ellas vienen del este.']],
        primera: [[S, 'Tres. Más grandes que las de antes. Proa.']], vienen: [[S, 'Tanda. Proa al este.'], [S, 'Vienen otra vez. Se oye antes que se ve.'], [S, 'Tres. Cuéntalas. Una, dos y la mala.']], ahora: [[S, 'Ahora. Al sur, al sur.'], [S, 'Hueco. Dale.'], [S, 'Esto es lo que dura. Aprovéchalo.']],
        bien: [[S, 'Arriba. Arriba. Ya.'], [S, 'Esa era la mala. Pasó.'], [S, 'Con esto come un año.']], lado: [[S, '¡Atravesado no!'], [S, '¡Que me tumba! ¡Proa!']], popa: [[S, '¡No le des la espalda! ¡Nunca!']], deprisa: [[S, '¡Afloja, que cae a plomo!'], [S, 'Despacio. Despacio, que ella pasa sola.']],
        chat: [[12, [[CH, '¿Me va a coger usted o me va a coger él?'], [Q, 'Primero lo tiene que encontrar.'], [CH, 'Ese me encuentra. Lee el agua desde los once años.']]],
          [44, [[Q, 'Hace doce años yo estaba en esta misma radio. Una voz pidió ayuda y mandaron volver a la patrullera.'], [CH, 'Lo sé.'], [Q, 'Y yo me callé.'], [CH, 'Todos nos callamos, sargento. Salía más barato.']]],
          [84, [[CH, '¿Él sabe a por quién viene?'], [Q, 'Sí.'], [CH, '¿Y viene?'], [Q, 'Le he dicho que no podía salir nadie. Me ha quitado la bufanda.']]]]},
      {id: 'busca', type: 'temporal', save: true, cual: 'pesquero', barco: [1320, 7890, 1.9], x: 1340, z: 8260, r: 240, naufrago: [1395, 8340], cerca: 150, espera: 9, calma: 16, text: 'Busca una luz pequeña, casi en el agua', why: 'Demasiada agua a bordo, a un paso de encontrarlo', encima: 'Has pasado por encima de su lancha',
        say: [[Q, 'Tiene que estar ahí. Don Chano, encienda lo que tenga.'], [CH, 'Una linterna. Tengo una linterna. La estoy moviendo.']],
        primera: [[S, 'Primero esto. Proa.']], vienen: [[S, 'Tanda. Proa al este.'], [S, 'Vienen otra vez. Aguanta, viejo.']], ahora: [[S, 'Ahora. ¿Dónde estás?'], [S, 'Desde arriba se ve más. Mira desde arriba.']],
        bien: [[S, 'Pasó. Sigue.'], [S, 'Arriba. Ya.']], lado: [[S, '¡Atravesado no!']], popa: [[S, '¡No le des la espalda!']], deprisa: [[S, '¡Afloja!']],
        visto: [[S, 'Una luz. ¡Una luz!'], [Q, '¿Es él?'], [S, 'Es él.']],
        donde: {n: [[CH, 'Veo un foco. Al norte. Estoy más al sur.']], s: [[CH, 'Te veo al sur. Te has pasado. Más al norte.']], e: [[CH, 'Hay una luz al este. Yo estoy a poniente de ti.']], o: [[CH, 'Te veo a poniente. Yo estoy más al este.']]}},
      {id: 'final', type: 'talk', save: true, hour: 3, text: 'La lancha', say: [
        [CH, '¡A la una y media!'],
        [S, 'Te lo dije.'],
        [CH, 'Un año mintiéndote, y la única vez que te tenía que creer…'],
        [CH, '¡Échame el cabo!'],
        [S, '¿Qué hora era?'],
        [CH, '¿Qué?'],
        [S, 'Cuando lo dejaste. Miraste el reloj. ¿Qué hora era?'],
        [CH, 'Las dos menos ocho.'],
        [S, '¿Y a qué hora volviste?'],
        [CH, 'Saúl…'],
        [S, '¿A qué hora volviste?'],
        [CH, 'No volví.'],
        [CH, 'Llegamos a la playa. Descargamos. Y estaba Abelardo con la lancha en marcha, llamándome. Y yo tenía frío. Pensé: cinco minutos, me tomo un café y voy. Y me lo tomé. Y luego pensé que ya era tarde. Y miré la hora, y no era tarde. Llegaba de sobra.'],
        [CH, 'Llegaba de sobra, y no fui.'],
        [S, '¿Por qué le quitaste la llave?'],
        [CH, 'Porque tenía miedo de que arrancara y nos vieran. Un minuto de miedo.'],
        [CH, 'La llevo encima desde que murió tu amigo. Antes la tenía en la tienda para obligarme a mirarla. Tú la viste el primer día y me preguntaste si era un reloj.'],
        [S, '¿Por qué me cogiste?'],
        [CH, 'Al principio, para saber qué sabías. Luego me acostumbré a que me llamaras a las ocho.'],
        [CH, 'Todo lo que te he dicho de ti era verdad. Lo único.'],
        [S, 'Me pusiste los papeles.'],
        [CH, 'Alguien se tiene que quedar. Siempre se queda alguien. ¡Tú lo sabes! ¡Tú también lo hiciste!'],
        [S, 'Sí.'],
        [S, 'Se llamaba Nicolás. Iba a vender hamburguesas.'],
        [CH, 'No me dejes aquí. Hijo. No me dejes aquí.']
      ]},
      {id: 'cabo', type: 'choice', save: true, calm: true, title: '', text: 'El cabo, en una mano. El reloj, en la otra muñeca', options: [{text: 'Lanzar el cabo', tag: 'vuelvo'}, {text: 'Mirar el reloj', tag: 'hora'}]},
      {id: 'vuelvo', type: 'talk', when: 'vuelvo', save: true, calm: true, text: 'Vuelvo', say: [
        [Q, 'Con lo que nos ha dado, el juez lo va a tener en cuenta.'],
        [S, 'Apunte otra cosa. Nicolás Vela. Agosto. No se perdió. Lo dejé yo.'],
        [L, '¿Volviste?'],
        [S, 'Tarde.'],
        [L, 'Vale. Vale. Ahora lo sé.'],
        [N, 'Me la ha dejado Loli. Los domingos la abre a las ocho, así que hay que devolverla. Y me ha dado esto para ti.']
      ]},
      {id: 'domingo', type: 'cut', when: 'vuelvo', title: 'El muelle', below: 'Esa misma tarde', hour: 15.4, x: -139, z: 1189, a: PI / 2},
      {id: 'embarque', type: 'timon', when: 'vuelvo', save: true, calm: true, hour: 15.4, cual: 'pesquero', x: -120, z: 1185, verb: 'Subir al Remedios', text: 'Coge el timón del Remedios', say: [[C, 'Venga, que yo de copiloto me mareo menos.'], [N, 'Tú no te has mareado en tu vida.'], [C, 'Por eso.']]},
      {id: 'paseo2', type: 'rumbo', when: 'vuelvo', save: true, calm: true, cual: 'pesquero', barco: [-100, 1207, 1.55], via: [[60, 1203], [210, 1202], [256, 1234], [292, 1258], [375, 1248], [420, 1236], [500, 1238]], r: 20, text: 'Saca el Remedios por la bocana. Sin prisa', chat: [
        [8, [[C, 'Suena fatal este motor.'], [N, 'Suena como una moto.'], [S, 'Funciona.']]],
        [34, [[C, 'Aquí le enseñé a gobernar. A tu hermano. Tú ibas debajo de esa tapa, durmiendo.'], [S, 'No iba durmiendo.']]]]},
      {id: 'altura', type: 'doblar', when: 'vuelvo', cual: 'pesquero', barco: [1560, 5700, 2.9], clock: 15.8, title: '', below: 'Punta Carnero'},
      {id: 'ultimo', type: 'rumbo', when: 'vuelvo', save: true, calm: true, cual: 'pesquero', barco: [1560, 5700, 2.9], via: [[1640, 6250], [1570, 6760]], r: 60, text: 'Llévalo al sur de Punta Carnero', chat: [
        [10, [[N, 'He traído flores. De las del mercado. A él le daban alergia.'], [C, 'Que estornude.']]],
        [40, [[S, 'Papá. Cógelo tú un rato.'], [C, 'No. Lo llevas bien.']]],
        [74, [[C, 'Tu madre decía que el mar no devuelve nada. Mira tú.']]]]},
      {id: 'hora', type: 'talk', when: 'hora', save: true, calm: true, text: 'Una hora', say: [
        [S, 'En una hora vuelvo.'],
        [Q, '¿Lo tiene? Saúl, ¿lo tiene?'],
        [N, '¿Y él?'],
        [S, 'No lo he encontrado.']
      ]},
      {id: 'lunes', type: 'cut', when: 'hora', title: 'Un lunes', below: 'Años después', hour: 16, x: -139, z: 1194, a: PI / 2}
    ],
    cast: [{who: C, ride: true, from: 'paseo2', to: 'ultimo'}, {who: N, as: 'NereaBlanca', ride: true, from: 'paseo2', to: 'ultimo'}, {who: C, x: -134.6, z: 1183.6, a: 1.6, from: 'embarque', to: 'embarque'}, {who: N, as: 'NereaBlanca', x: -135.2, z: 1186.4, a: 1.6, from: 'embarque', to: 'embarque'}, {who: N, x: -134.6, z: 1188, a: 1.7, from: 'lancha', to: 'lancha'}, {who: N, x: -134.6, z: 1188, a: 1.7, from: 'zarpar', to: 'zarpar'}, {who: Q, x: -136, z: 1185.4, a: 1.7, from: 'zarpar', to: 'zarpar'}],
    ends: [
      {if: t => t.vuelvo, sets: ['final_vuelvo'], leaves: {x: -139, z: 1189, a: PI / 2}, outro: [[C, '¿Va a soplar?'], [S, 'A las cinco. Levante.'], [C, 'Pues son las cuatro.'], [S, 'Da tiempo.'], [S, 'Echamos un rato y volvemos.']]},
      {sets: ['final_hora'], outro: [[S, 'Las cuatro. Siéntate, que en un minuto estoy contigo.'], ['Chico', '¿Esto también es un reloj?'], [S, 'Eso es una llave. De un barco que tuve.'], ['Chico', '¿Lo vendió?'], [S, '¿Un café?']]}
    ],
    reward: {}, sets: ['fin_levante']
  }
];

const NOCHE = {
  Nerea: {x: -9.4, z: -1.2, a: PI / 2, pose: 'enarbola', eyes: U}, Tessa: {x: -12.4, z: -.4, a: PI / 2, eyes: U}, Toñi: {as: 'ToñiCalle', x: -12.2, z: -2.2, a: PI / 2, pose: 'hips', eyes: U},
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
        people: {Nerea: {x: -1.55, z: -2.3, a: PI / 2, pose: 'sitTable', eyes: TE}, Tessa: {x: .15, z: -2.3, a: -PI / 2, pose: 'sitTable'}, Toñi: {as: 'ToñiCalle', x: 1.6, z: -.6, a: 0, pose: 'crossed', face: N}},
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
  },
  H24: {
    open: {
      set: 'comedor', hour: 14, stage: {platos: 'llenos', puerta: 'cerrada'},
      people: {Encarna: {x: 1.02, z: -1.28, a: -.35, pose: 'give', eyes: [.6, .8, -1.85]}, Toñi: {as: 'ToñiCasa', x: -.92, z: -2.2, a: PI / 2, pose: 'sitTable', eyes: [.6, .8, -1.85]}, Tessa: {x: -.94, z: -1.58, a: PI / 2, pose: 'sitTable', eyes: E}, Nerea: {x: 1.12, z: -2.45, a: -PI / 2, pose: 'sitTable', eyes: [.6, .8, -1.85]}, Saúl: {x: .1, z: -1.22, a: 0, pose: 'sitTable', eyes: [.6, .8, -1.85]}},
      things: {banco: {kind: 'taburete', x: -.94, z: -1.58, y: -.12}, taper: {kind: 'taper', held: E, hide: true}, suyo: {kind: 'plato', x: -.44, z: -1.6, y: .76}},
      acts: {
        1: {wait: .7, sound: 'clink'}, 2: {wait: .5, do: {Encarna: {eyes: TE}}},
        3: {do: {Toñi: {eyes: [-.42, .78, -2.2]}}, wait: 1.8}, 4: {do: {Saúl: {eyes: T}}, wait: .6}, 5: {wait: .3},
        6: {do: {Saúl: {eyes: E}, Encarna: {eyes: S}, Toñi: {eyes: S}, Nerea: {eyes: S}, Tessa: {eyes: S}}, sound: 'clink', wait: 1.2}, 7: {wait: 1}, 8: {wait: .4},
        9: {wait: 1}
      },
      shots: [
        {cam: [-2.25, 2.1, -.3], look: [.45, .95, -2.2], lens: 23, move: [.5, -.2, .3], t: 4, title: true},
        {cam: [1.75, 1.3, -2.6], look: [.62, .8, -1.8], lens: 46, move: [-.2, .1, .1], t: 2.6},
        {on: TE, from: [18, 1.3, .03], lens: 50, say: [0]},
        {cam: [-.45, 1.45, -2.75], look: [.95, 1.15, -1.45], lens: 36, say: [1, 2]},
        {cam: [-.1, 1.55, -3.6], look: [.1, .9, -1.6], lens: 26, move: [.3, 0, .2], t: 3.6, set: {Encarna: {x: .1, z: -3.05, a: PI, pose: 'sitTable', eyes: [.1, .78, -2.6]}, Saúl: {pose: 'sitEat', eyes: [.1, .8, -1.68]}, Nerea: {pose: 'sitEat', eyes: [.6, .8, -2.45]}, Tessa: {eyes: [-.44, .8, -1.6]}, Toñi: {pose: 'sitEat', eyes: [-.42, .8, -2.2]}}, sound: 'clink'},
        {on: T, from: [-20, 1.25, .04], lens: 54, say: [3], do: {Toñi: {pose: 'sitTable'}}},
        {on: S, from: [16, 1.25, .03], lens: 54, say: [4], do: {Saúl: {pose: 'sitTable'}}},
        {on: T, from: [10, 1.2, .04], lens: 60, lensTo: 68, say: [5]},
        {cam: [.62, 1.12, -1.18], look: [.1, .8, -1.72], lens: 50, t: 1.8, do: {Saúl: {eyes: [.1, .8, -1.68]}}},
        {on: S, from: [-14, 1.2, .03], lens: 58, say: [6]},
        {cam: [-1.9, 1.6, -.6], look: [.5, 1, -2.4], lens: 30, move: [.25, 0, .1], t: 2.8},
        {on: E, from: [8, 1.35, .03], lens: 56, say: [7]},
        {on: S, over: E, side: 1, lens: 46, say: [8], alt: [{from: [14, 1.25, .03]}]},
        {cam: [-1.35, 1.6, -1.3], look: [.45, 1.15, -1.75], lens: 32, t: 2.4, do: {Encarna: {pose: 'rest', x: .75, z: -3.4, a: 2.8, walk: [[1.72, -3], [1.75, -1.1], [.95, -.75]], v: 1.5}, Saúl: {eyes: E}}},
        {cam: [-.95, 1.55, -2.1], look: [.5, 1.32, -.95], lens: 34, say: [9], set: {Encarna: {x: .74, z: -.72, a: -1.1, pose: 'give', eyes: S}, Saúl: {pose: 'sitGive', eyes: 'taper'}}, things: {taper: {hide: false}}},
        {cam: [.72, 1.4, -1.95], look: [.36, .8, -1.52], lens: 42, t: 2.6, things: {taper: {held: null, x: .42, z: -1.52, y: .77, a: .1}}, do: {Saúl: {pose: 'sitTable', eyes: 'taper'}}, set: {Encarna: {pose: 'hips'}}},
        {cam: [-.35, 1.5, -2.95], look: [1.0, 1.12, -1.75], lens: 34, move: [.2, -.15, .3], t: 3, fade: .8}
      ]
    },
    at: {
      visita: {
        set: 'locutorio', hour: 15.4, stage: {visita: true, preso: true, mano: false},
        people: {Saúl: {x: 0, z: .82, a: 0, pose: 'sit', eyes: C}, Curro: {x: -2.5, z: -3.3, a: PI, eyes: null}, Funcionario: {x: -1.5, z: -3.1, a: PI, pose: 'crossed'}},
        things: {t1: {kind: 'auricular', held: S, hide: true}, t2: {kind: 'auricular', held: C, hide: true}},
        acts: {
          0: {wait: 2.2, do: {Saúl: {pose: 'sitPhone'}, Curro: {pose: 'sitPhone'}}, stage: {visita: false, preso: false}, things: {t1: {held: S, hide: false}, t2: {held: C, hide: false}}},
          1: {wait: .8}, 3: {wait: .3}, 4: {wait: 1.4, do: {Saúl: {eyes: [0, 1.02, .1]}}}, 5: {wait: .6}, 6: {do: {Saúl: {eyes: C}}}, 7: {wait: .5}, 8: {wait: .9},
          9: {wait: 1.8, do: {Curro: {eyes: [0, .98, .1]}}}, 10: {wait: 2.4, do: {Curro: {eyes: [.3, 1.05, .2]}}},
          11: {wait: 1.8, do: {Curro: {eyes: S}}}, 12: {wait: 1.2}, 14: {wait: 1.6}, 15: {wait: .8},
          16: {wait: 1.4}, 17: {wait: 1.2, do: {Curro: {pose: 'sitPhone', eyes: S}}, stage: {preso: false}, things: {t2: {held: C, hide: false}}}, 18: {wait: 2.2, do: {Saúl: {eyes: [0, 1, .1]}}}, 19: {wait: 1.4, do: {Curro: {eyes: S}, Saúl: {eyes: C}}}
        },
        shots: [
          // Entra, ve quién es, y se queda de pie.
          {cam: [2.2, 1.7, 2.7], look: [-1, 1.2, -1.6], lens: 28, move: [-.5, -.1, -.4], t: 3.2, do: {Curro: {walk: [[-1.4, -2.2], [-.3, -1.35]], v: .8}}},
          {cam: [.35, 1.35, .45], look: [-.35, 1.45, -1.6], lens: 40, t: 2.6, do: {Curro: {eyes: S, face: S}}},
          {on: S, from: [-10, .85, 0], lens: 42, t: 2, do: {Saúl: {eyes: C}}},
          {cam: [.62, 1.55, 2.3], look: [-.05, 1.1, -.6], lens: 38, say: [0], set: {Curro: {x: 0, z: -.82, y: 0, a: PI, pose: 'sit', eyes: S}}},
          {on: C, from: [10, .85, 0], lens: 44, say: [1]},
          {cam: [0, 1.25, -.5], look: [0, 1.15, .8], lens: 42, say: [2]},
          {on: C, over: S, side: 1, lens: 46, say: [3]},
          {on: S, from: [-16, .85, 0], lens: 44, say: [4], hold: .3},
          {cam: [0, 1.25, .5], look: [0, 1.15, -.8], lens: 44, say: [5]},
          {on: S, over: C, side: -1, lens: 48, say: [6]},
          {on: C, from: [-14, .82, 0], lens: 46, say: [7]},
          {on: S, from: [6, .8, .02], lens: 48, say: [8]},
          {on: C, from: [4, .8, 0], lens: 46, lensTo: 54, t: 2.6, do: {Curro: {eyes: [0, .98, .1]}}},
          {cam: [-.55, 1.5, -2.2], look: [.05, 1.12, .6], lens: 40, say: [9]},
          {on: C, from: [14, .84, 0], lens: 44, lensTo: 52, say: [10]},
          {on: S, from: [20, .85, 0], lens: 46, t: 1.8},
          {on: C, from: [-8, .8, 0], lens: 48, lensTo: 58, say: [11], hold: .6},
          {on: S, over: C, side: 1, lens: 50, say: [12]},
          {on: C, over: S, side: -1, lens: 50, say: [13]},
          {on: S, from: [-4, .8, 0], lens: 50, say: [14]},
          {on: C, from: [6, .82, 0], lens: 46, t: 2.8, do: {Curro: {pose: 'sit', eyes: S}}, stage: {preso: true}, things: {t2: {hide: true}}},
          {cam: [-.6, 1.5, 1.9], look: [.05, 1.12, -.6], lens: 42, say: [15], move: [.2, 0, .3]},
          // La frente en el cristal, y la mano al otro lado.
          {cam: [.6, 1.42, .62], look: [-.02, 1.1, -.3], lens: 34, move: [-.12, 0, .05], t: 4.4, do: {Curro: {pose: 'sitCristal', eyes: null}, Saúl: {pose: 'sitGive'}}, stage: {mano: true}},
          {on: S, from: [14, .82, 0], lens: 46, say: [16]},
          {cam: [-.58, 1.3, -.02], look: [0, 1.14, -.55], lens: 36, say: [17], hold: 1.4},
          {cam: [-.9, 1.6, -1.7], look: [-1.5, 1.45, -3.1], lens: 42, t: 2.6, do: {Funcionario: {pose: 'brow', eyes: [-1.2, 1.2, -2.6]}}},
          {on: S, from: [12, .82, 0], lens: 48, say: [18], do: {Saúl: {pose: 'sitPhone'}, Funcionario: {pose: 'crossed', eyes: null}}, stage: {mano: false}, hold: .4},
          {on: C, from: [4, .8, 0], lens: 48, lensTo: 60, say: [19], hold: 1.2, fade: 1}
        ]
      },
      quini: {
        at: {x: -4513, z: -6024}, hour: 16.3, noCar: true,
        people: {Quini: {x: -4511.2, z: -6027.6, a: -PI / 2, pose: 'handsUp', eyes: S}, Rosa: {x: -4510.4, z: -6029.4, a: -1.3, eyes: S}, 'La niña': {x: -4512.4, z: -6029.4, a: -1.2, eyes: S}, Saúl: {x: -4517.4, z: -6024.6, a: 1.9, eyes: 'Quini'}},
        cars: {nuestro: {kind: 'saloon', paint: 0x8c3b2e, x: -4520.4, z: -6022, a: .3}},
        acts: {1: {do: {Quini: {eyes: [-4524, 1.2, -6060]}}}, 2: {do: {Quini: {pose: 'rest', eyes: S}}}, 3: {wait: .5}, 4: {do: {Rosa: {eyes: 'Quini'}}, wait: .4}, 5: {do: {Quini: {eyes: S}}}, 7: {do: {Quini: {pose: 'brow'}}, wait: .4}, 8: {do: {Rosa: {eyes: 'Quini', face: 'Quini'}, Quini: {pose: 'rest', eyes: 'Rosa'}}}},
        shots: [
          {cam: [-4524, 3, -6018], look: [-4511, 1.3, -6028], lens: 30, move: [.8, -.4, 1], t: 2.8, do: {Saúl: {walk: [[-4514.2, -6026.4]], v: 1.3}}},
          {on: 'Quini', from: [14, 1.6, .02], lens: 46, say: [0]},
          {on: S, from: [-18, 1.7, .02], lens: 42, say: [1]},
          {on: 'Quini', over: S, side: 1, lens: 48, say: [2], alt: [{from: [-20, 1.5, 0]}]},
          {on: S, over: 'Quini', side: -1, lens: 50, say: [3], alt: [{from: [16, 1.5, 0]}]},
          {cam: [-4513.4, 1.3, -6032.4], look: [-4510.6, 1.1, -6028.8], lens: 38, say: [4]},
          {on: 'Quini', from: [22, 1.5, .02], lens: 50, say: [5]},
          {on: S, from: [10, 1.4, .02], lens: 56, say: [6]},
          {on: 'Quini', from: [-10, 1.35, .02], lens: 58, say: [7]},
          {on: 'Rosa', from: [-22, 1.4, .02], lens: 50, say: [8]},
          {cam: [-4516.6, 1.5, -6030.6], look: [-4512, 1, -6026.4], lens: 32, t: 1.8, do: {'La niña': {walk: [[-4515.6, -6025.4], [-4519, -6023.6]], v: 2}, Rosa: {walk: [[-4515.6, -6026], [-4518.6, -6024.6]], v: 1.9}}}
        ]
      },
      medrano: {
        at: {x: -128, z: 1268}, hour: 17.9, noCar: true,
        boats: {velero: {kind: 'velero', berth: true}},
        people: {Medrano: {on: 'velero', x: 0, z: 4.1, y: .88, a: 1.2, pose: 'steer', eyes: [-126, 1, 1262]}, Saúl: {x: -127.9, z: 1270.4, a: PI / 2, pose: 'pockets', eyes: 'Medrano'}, Agente: {x: -140, z: 1284, a: .6}, Agente2: {x: -141.6, z: 1283, a: .6}},
        acts: {
          0: {do: {Medrano: {pose: 'rest', eyes: S, face: S}}}, 2: {do: {Medrano: {eyes: [-119, 1.4, 1262]}}, wait: .4}, 3: {do: {Medrano: {eyes: S}}, wait: .4}, 4: {wait: .9}, 5: {wait: 1.4}, 6: {wait: .5},
          8: {wait: .3}, 10: {do: {Saúl: {pose: 'rest'}}}, 11: {do: {Medrano: {pose: 'handsUp'}}, wait: .3}, 12: {do: {Saúl: {pose: 'give'}, Medrano: {pose: 'rest'}}}, 13: {do: {Medrano: {eyes: S}}}
        },
        shots: [
          {cam: [-137, 3.4, 1280], look: [-120, 1.4, 1267], lens: 28, move: [.8, -.4, 1.2], t: 3},
          {cam: [-127.8, 2.1, 1268.4], look: 'Medrano', lens: 52, say: [0]},
          {on: S, from: [-20, 1.7, 0], lens: 44, say: [1]},
          {cam: [-126.8, 1.9, 1272.4], look: 'Medrano', lens: 74, say: [2]},
          {cam: [-122.4, 2.6, 1273.6], look: S, lens: 40, say: [3]},
          {cam: [-126.6, 1.8, 1270], look: 'Medrano', lens: 88, say: [4], hold: .4},
          {cam: [-131, 1.9, 1271.4], look: 'Medrano', lens: 38, say: [5]},
          {on: S, from: [16, 1.5, 0], lens: 54, say: [6]},
          {cam: [-127.2, 1.9, 1268.2], look: 'Medrano', lens: 72, lensTo: 90, say: [7]},
          {on: S, from: [-24, 1.5, 0], lens: 50, say: [8]},
          {cam: [-129.4, 2.1, 1273], look: 'Medrano', lens: 56, say: [9]},
          {cam: [-122.6, 2.7, 1268.6], look: S, lens: 44, say: [10]},
          {cam: [-126.8, 1.9, 1271.8], look: 'Medrano', lens: 84, say: [11]},
          {on: S, from: [12, 1.6, 0], lens: 48, say: [12]},
          {cam: [-131.4, 2, 1266.2], look: [-124.4, 1.6, 1271], lens: 32, say: [13], hold: .6, do: {Agente: {walk: [[-131, 1273.6]], v: 1.5, eyes: 'Medrano'}, Agente2: {walk: [[-132.4, 1272.2]], v: 1.5, eyes: 'Medrano'}}, fade: .6}
        ]
      }
    },
    close: {
      at: {x: -533, z: -141}, hour: 20, weather: 'despejado', noCar: true, phone: [CH],
      people: {Saúl: {x: -530.95, z: -141.4, y: 16.2, a: PI / 2, pose: 'notes', eyes: 'cuaderno'}, Quiroga: {x: -533.4, z: -139.7, y: 16.2, a: 1.9, pose: 'pockets', eyes: S}},
      things: {cuaderno: {kind: 'abierta', x: -530.3, z: -141.42, y: 17.12, a: PI / 2, abs: true}, hoja: {kind: 'hojaVieja', x: -530.3, z: -141.42, y: 17.12, a: PI / 2, abs: true, hide: true}},
      acts: {
        0: {wait: 1.2, do: {Saúl: {pose: 'phone', eyes: [-400, 20, -160]}}}, 1: {wait: .8}, 2: {wait: .6},
        3: {wait: 3, sound: 'tick'}, 4: {wait: .8}, 5: {wait: .6}, 7: {wait: .4},
        8: {wait: 3.4, do: {Saúl: {eyes: [-400, 21, -165]}}}, 9: {wait: .9}, 11: {wait: 1}, 13: {wait: .6}, 14: {wait: 1.8, sound: 'tick'},
        15: {wait: 2, do: {Saúl: {pose: 'rest', eyes: [-400, 19, -150]}}}, 16: {do: {Saúl: {eyes: Q}}, wait: .4}, 17: {wait: .7}, 18: {wait: 1.4, do: {Saúl: {eyes: [-400, 21, -165]}}}
      },
      shots: [
        {cam: [-538, 18.8, -136.2, 1], look: [-526, 17.2, -144, 1], lens: 27, move: [.7, -.2, .8], t: 4},
        {cam: [-531.5, 18.1, -140.75, 1], look: [-530.4, 17.2, -141.45, 1], lens: 40, t: 2.4},
        {on: Q, from: [20, 1.5, 0], lens: 48, t: 2.6, sound: 'ring', do: {Quiroga: {eyes: S, pose: 'give'}}},
        {on: S, from: [-26, 1.5, .02], lens: 50, t: 2.2, sound: 'ring', do: {Saúl: {eyes: Q}, Quiroga: {pose: 'rest'}}, things: {cuaderno: {hide: true}}},
        {on: S, from: [18, 1.4, .02], lens: 54, say: [0, 1]},
        {cam: [-529.2, 17.7, -139.2, 1], look: [-532, 17.4, -141, 1], lens: 40, say: [2]},
        {on: S, from: [-40, 1.3, .02], lens: 60, say: [3]},
        {on: S, from: [8, 1.3, .02], lens: 62, say: [4]},
        {cam: [-533.2, 17.9, -142.6, 1], look: [-515, 18.4, -141, 1], lens: 32, move: [.1, .1, .5], say: [5, 6]},
        {on: S, from: [-14, 1.25, .02], lens: 64, say: [7]},
        {on: Q, from: [-14, 1.4, 0], lens: 58, t: 2.2, do: {Saúl: {eyes: Q}, Quiroga: {eyes: S}}},
        {cam: [-532.6, 18.4, -141.9, 1], look: [-480, 26, -152, 1], lens: 40, t: 2.4, do: {Saúl: {eyes: [-400, 22, -165]}}},
        {cam: [-530.85, 17.65, -141.42, 1], look: [-530.3, 17.12, -141.44, 1], lens: 60, move: [0, 0, .12], t: 3.2, things: {cuaderno: {hide: true}, hoja: {hide: false}}},
        {on: S, from: [20, 1.35, .02], lens: 58, say: [8], things: {hoja: {hide: true}}},
        {on: S, from: [-20, 1.2, .02], lens: 70, say: [9, 10]},
        {cam: [-535, 17.9, -140.6, 1], look: [-531, 17.3, -141.4, 1], lens: 34, move: [0, 0, .5], say: [11]},
        {on: S, from: [10, 1.25, .02], lens: 66, say: [12]},
        {on: S, from: [-30, 1.3, .02], lens: 62, say: [13, 14], hold: .8},
        {on: Q, from: [16, 1.4, 0], lens: 54, say: [15]},
        {on: S, over: Q, side: 1, lens: 50, say: [16], alt: [{from: [14, 1.4, 0]}]},
        {on: Q, over: S, side: -1, lens: 52, say: [17], alt: [{from: [-16, 1.4, 0]}]},
        {on: S, from: [-8, 1.25, .02], lens: 62, lensTo: 72, say: [18], hold: 1},
        {cam: [-534.8, 18.2, -140.4, 1], look: [-500, 20.5, -146, 1], lens: 28, move: [0, .5, -.6], t: 4, fade: 1.2}
      ]
    }
  },
  H25: {
    open: {
      at: {x: -134, z: 1186}, hour: 21, weather: 'despejado', noCar: true, crowd: false, phone: [Q],
      boats: {remedios: {kind: 'pesquero', berth: true, x: -128.7, z: 1184.6, a: PI, sea: .12}},
      luz: ['remedios', -.6, 3.4, 1.6, .85],
      people: {Nerea: {on: 'remedios', x: .05, z: 1.4, y: .5, a: 0, pose: 'kneel', eyes: 'motor'}, Saúl: {on: 'remedios', x: .4, z: 2.35, y: .5, a: 0, pose: 'rest', eyes: 'motor'}},
      things: {motor: {kind: 'motorRojo', on: 'remedios', x: 0, z: .2, y: .69}, llave: {kind: 'llaveInglesa', held: N, drop: .06}, cables: {kind: 'cables', on: 'remedios', x: .1, z: .42, y: 1.45, hide: true}, puesto: {kind: 'relojPuesto', held: S, drop: .01, hide: true}},
      acts: {
        0: {wait: .6}, 2: {wait: 3.2}, 3: {wait: .5}, 4: {do: {Nerea: {pose: 'rest', face: S, eyes: S}}, wait: .3},
        5: {wait: .9}, 8: {wait: .7}, 9: {wait: 2.2}, 10: {wait: 1.2, sound: 'beep'}
      },
      shots: [
        {cam: [-108, 4.6, 1168], look: [-129, 1.4, 1185], lens: 30, t: 5, move: [-1.4, -.8, 3], title: true},
        {boat: 'remedios', cam: [-1.1, 1.9, 1.35], look: [.05, 1.12, .3], lens: 40, t: 2.8, move: [.1, -.05, .2], sound: 'clink'},
        {boat: 'remedios', cam: [-.7, 1.75, -.75], look: [.05, 1.5, 1.3], lens: 40, t: 2.4, sound: 'clink'},
        {boat: 'remedios', cam: [-.5, 2.1, .9], look: [.35, 1.98, 2.35], lens: 50, say: [0]},
        {on: N, over: S, side: -1, lens: 44, say: [1], set: {Nerea: {pose: 'work', eyes: S}}},
        {boat: 'remedios', cam: [-.55, 1.85, .95], look: [.08, 1.42, .3], lens: 50, t: 2.6, things: {cables: {on: 'remedios', x: .1, z: .42, y: 1.45, hide: false}, llave: {held: N, hide: true}}, sound: 'crack', move: [0, 0, .12]},
        {boat: 'remedios', cam: [-3.4, 2.4, 3.8], look: [.2, 1.35, 1.2], lens: 36, say: [2], move: [.4, 0, .3], sound: 'thud'},
        {boat: 'remedios', cam: [-.35, 2.0, 1.1], look: [.38, 1.98, 2.35], lens: 58, say: [3]},
        {boat: 'remedios', cam: [-.65, 2.05, 2.9], look: [.05, 1.92, 1.45], lens: 52, say: [4, 5]},
        {boat: 'remedios', cam: [-4, 2.1, 1.2], look: [.2, 1.7, 2], lens: 40, say: [6, 7], do: {Saúl: {face: [-60, 1.5, 1210], eyes: [-60, 1.5, 1210]}}, move: [-.4, .1, 0]},
        {on: S, over: N, side: -1, lens: 50, say: [8], set: {Saúl: {face: N, eyes: N}}, move: [0, 0, .15]},
        {boat: 'remedios', cam: [-.75, 2.15, 1.75], look: [.22, 1.74, 2.05], lens: 46, t: 3, set: {Nerea: {on: 'remedios', x: .15, z: 1.62, y: .5, a: PI, pose: 'give', face: S, eyes: 'puesto'}, Saúl: {on: 'remedios', x: .3, z: 2.4, y: .5, a: 0, pose: 'give', face: N, eyes: 'puesto'}}, things: {puesto: {held: S, drop: .01, hide: false}}, sound: 'clink'},
        {boat: 'remedios', cam: [-.6, 2.0, 2.75], look: [.15, 1.92, 1.62], lens: 60, say: [9], set: {Nerea: {eyes: S}}, hold: .6},
        {boat: 'remedios', cam: [.1, 1.95, -1.15], look: [.58, 1.52, -2.45], lens: 40, say: [10], move: [.05, 0, .2]},
        {boat: 'remedios', cam: [-.4, 2.0, 1.0], look: [.3, 1.98, 2.4], lens: 60, t: 2, set: {Saúl: {pose: 'rest', eyes: N}, Nerea: {on: 'remedios', x: .7, z: 1.3, y: .5, a: PI, pose: 'rest', eyes: S}}},
        {cam: [-122, 3.2, 1174], look: [-100, 2, 1215], lens: 26, t: 3.6, move: [1, .4, 2], fade: .9}
      ]
    },
    at: {
      lanchas: {
        at: {x: 9338, z: -4872}, hour: 1.08, weather: 'despejado', noCar: true, crowd: false, phone: [Q], luz: [null, 9331, 6, -4869, .75],
        boats: {una: {kind: 'semirrigida', paint: 0x23272b, x: 9362, z: -4868, a: 1.9, sea: .5, path: [[9420, -4850], [9620, -4760], [9900, -4500]], v: 12}, otra: {kind: 'semirrigida', paint: 0x15181c, x: 9354, z: -4878, a: 1.9, sea: .5, path: [[9410, -4862], [9610, -4780], [9900, -4540]], v: 9}},
        people: {Saúl: {x: 9335.6, z: -4871.6, a: PI / 2, pose: 'rest', eyes: 'otra'}, Chano: {on: 'otra', x: .1, z: 1.2, y: .5, a: PI, pose: 'rail', eyes: S}, 'El de la lancha': {on: 'otra', x: 0, z: -.5, y: .5, a: 0, pose: 'steer'}, Patrón: {on: 'una', x: 0, z: -.4, y: .5, a: 0, pose: 'steer'}, Patrón2: {on: 'una', x: 0, z: 1.6, y: .5, a: 0, pose: 'crouch'}},
        things: {bolsa: {kind: 'fardo', on: 'otra', x: .2, z: 2.4, y: .5}, bolsa2: {kind: 'fardo', on: 'una', x: 0, z: 2.6, y: .5}, puesto: {kind: 'relojPuesto', held: S, drop: .01}},
        acts: {0: {wait: .4}, 1: {wait: 2.2, do: {Saúl: {pose: 'notes', eyes: 'puesto'}}}, 2: {wait: 1}, 3: {do: {Saúl: {pose: 'phone', eyes: 'otra'}}, wait: .3}},
        shots: [
          {cam: [9326, 3.4, -4878], look: [9360, .8, -4868], lens: 30, t: 2.6, say: [0], hand: .9, move: [0, -.4, 2]},
          {on: CH, from: [8, 3.2, .3], lens: 50, t: 3.4, hand: .8},
          {on: S, from: [-22, 1.4, .02], lens: 54, say: [1], hand: .3},
          {cam: [9333.8, 1.9, -4870.2], look: [9420, .6, -4855], lens: 44, say: [2], follow: 'otra'},
          {on: S, from: [26, 1.35, .02], lens: 56, say: [3], hand: .3},
          {cam: [9322, 6, -4886], look: [9400, 1, -4840], lens: 26, say: [4], move: [0, 1.2, -1], fade: .7}
        ]
      },
      muelle: {
        at: {x: -134, z: 1186}, hour: 1.8, weather: 'levante', noCar: true, crowd: false, phone: [CH],
        boats: {remedios: {kind: 'pesquero', berth: true, x: -128.7, z: 1184.6, a: PI, sea: .5}}, luz: ['remedios', .3, 3.6, .6, .85],
        people: {Quiroga: {on: 'remedios', x: .5, z: -.8, y: .5, a: 0, pose: 'rail', eyes: 'aparato'}, Nerea: {on: 'remedios', x: -.3, z: 1.15, y: .5, a: 0, pose: 'crossed', eyes: 'aparato'}, Saúl: {x: -140.6, z: 1188.2, a: 1.4, pose: 'down', eyes: N}},
        things: {aparato: {kind: 'radio', on: 'remedios', x: .3, z: -2.46, y: 1.44, a: PI}, micro: {kind: 'auricular', held: Q, hide: true}, cabo: {kind: 'cabo', held: N, hide: true}, nudo: {kind: 'nudo', x: -132.2, z: 1186.6, y: .46, hide: true}, noray: {kind: 'noray', x: -132.2, z: 1186.6}, bufanda: {kind: 'bufanda', on: 'remedios', x: .5, z: -.8, y: 1.9}, hojas: {kind: 'ramita', x: -140, z: 1190, y: .4, fly: [-9, 2, 1.4]}, hojas2: {kind: 'ramita', x: -130, z: 1182, y: .8, fly: [-10, 2.4, 1]}, puesto: {kind: 'relojPuesto', held: S, drop: .01}},
        acts: {
          0: {wait: .8, sound: 'crack'}, 1: {wait: 3, do: {Quiroga: {pose: 'phone'}}, things: {micro: {held: Q, hide: false}}}, 2: {wait: 1}, 3: {wait: 1.8, do: {Quiroga: {pose: 'rest', eyes: N}}},
          4: {wait: .8, do: {Nerea: {eyes: S}}}, 5: {wait: .5}, 7: {wait: 1.4}, 8: {wait: .9}, 9: {wait: .5}, 10: {wait: 1.2}, 11: {wait: .8}
        },
        shots: [
          {cam: [-152, 3.4, 1201], look: [-129, 1.8, 1184], lens: 30, t: 4, hand: 1.4, move: [1, -.4, 2], do: {Saúl: {walk: [[-134.4, 1186.6]], v: 2}}},
          {boat: 'remedios', cam: [-.1, 1.95, -1.1], look: [.5, 1.52, -2.45], lens: 40, say: [0], hand: .9, move: [-.1, 0, -.25]},
          {boat: 'remedios', cam: [-.3, 2.05, -2.3], look: [.5, 1.98, -.8], lens: 42, say: [1], hand: .7, set: {Saúl: {x: -133, z: 1185.4, a: PI / 2, pose: 'rest', eyes: Q}}},
          {boat: 'remedios', cam: [-.75, 2.05, -.4], look: [-.28, 1.95, 1.15], lens: 50, say: [2], hand: .7, move: [0, 0, .2]},
          {boat: 'remedios', cam: [-.35, 2.15, .75], look: [.48, 1.98, -.8], lens: 52, say: [3], hand: .7, set: {Quiroga: {on: 'remedios', x: .5, z: -.8, y: .5, a: PI, face: N, eyes: N, pose: 'rest'}}},
          {boat: 'remedios', cam: [.35, 2.0, .1], look: [-.28, 1.98, 1.15], lens: 54, say: [4], hand: .5},
          {on: S, from: [22, 1.4, .02], lens: 54, say: [5], hand: .8, do: {Nerea: {face: S}}},
          {on: N, from: [26, 1.3, .03], lens: 58, say: [6], hand: .8, set: {Nerea: {on: null, x: -133.6, z: 1183.9, a: PI, pose: 'rest', face: S, eyes: S}, Saúl: {x: -133.4, z: 1185.7, a: 0, pose: 'rest', face: N, eyes: N}}},
          {on: S, over: N, side: -1, lens: 54, say: [7], hand: .5, hold: 1.2},
          {cam: [-136.9, 1.7, 1186.7], look: [-133.4, 1.45, 1185], lens: 44, t: 3, hand: .8, set: {Nerea: {x: -133.5, z: 1184.8, pose: 'hug', face: S, eyes: S}}, things: {bufanda: {on: null, x: -133.4, z: 1185.66, y: 1.42}}},
          {cam: [-133.4, 1.0, 1187.8], look: [-132.2, .5, 1186.6], lens: 50, t: 3.2, hand: .5, set: {Saúl: {x: -132.9, z: 1186, a: 2.4, pose: 'stoop', eyes: N}, Nerea: {x: -134.3, z: 1185.2, pose: 'rest', eyes: 'noray'}}, things: {bufanda: {on: null, x: -132.9, z: 1186, y: 1.2, hide: true}, nudo: {x: -132.2, z: 1186.6, y: .46, hide: false}}, sound: 'clink', move: [0, -.05, .25]},
          {on: N, from: [-24, 1.3, .02], lens: 62, say: [8], hand: .5},
          {on: S, from: [24, 1.3, .02], lens: 58, say: [9], hand: .5, set: {Saúl: {x: -133.1, z: 1185.9, a: -1.04, pose: 'rest', face: N, eyes: N}}, things: {bufanda: {on: null, x: -133.1, z: 1185.9, y: 1.42, hide: false}}},
          {on: N, over: S, side: 1, lens: 58, say: [10], hand: .5},
          {on: S, over: N, side: -1, lens: 62, say: [11], hand: .4, hold: 1.4},
          {cam: [-146, 5.2, 1176], look: [-112, 1.4, 1192], lens: 28, t: 3.4, hand: 1.3, fade: .9}
        ]
      },
      final: MAR({
        acts: {
          0: {wait: 1.2, do: {Chano: {pose: 'wave'}}}, 1: {wait: 1}, 2: {wait: .6, do: {Chano: {pose: 'reach'}}}, 3: {wait: 1.2, do: {Chano: {pose: 'give'}}, sound: 'crash'},
          4: {wait: 2.6}, 5: {wait: .5}, 6: {wait: .6}, 7: {wait: 2.4, do: {Chano: {pose: 'rail'}}}, 8: {wait: .8}, 9: {wait: .8}, 10: {wait: 1}, 11: {wait: 1.8, do: {Chano: {eyes: [1300, .4, 8306]}}}, 12: {wait: 1.4, do: {Chano: {eyes: S}}},
          13: {wait: 1.6, do: {Chano: {pose: 'down'}}}, 14: {wait: 1.6}, 15: {wait: 1, do: {Chano: {pose: 'rail'}}}, 16: {wait: 1.6, do: {Chano: {pose: 'give', eyes: S}}, things: {llave: {held: CH, hide: false}}},
          17: {wait: 1}, 18: {wait: .9}, 19: {wait: 1, do: {Chano: {pose: 'give'}}}, 20: {wait: .6}, 21: {wait: .8}, 22: {wait: 2.4}, 23: {wait: 2, do: {Saúl: {eyes: CH}}}, 24: {wait: 1.8, do: {Chano: {pose: 'give'}}, boats: {suya: {sink: 1.35, list: .42}}}
        },
        shots: [
          {cam: [1276, 6.5, 8322], look: [1300, 1, 8302], lens: 30, t: 4.4, hand: 1.2, move: [2, -.6, 3]},
          {boat: 'remedios', cam: [.3, 3.2, 3.9], look: [4.6, .4, 2.2], lens: 34, say: [0], hand: 1, move: [.1, 0, .3]},
          {on: S, from: [-16, 1.7, -.1], lens: 48, say: [1], hand: .8},
          {on: CH, from: [12, 2.1, .35], lens: 50, say: [2], hand: .9},
          {on: CH, from: [-20, 1.6, .5], lens: 52, say: [3], hand: 1.2},
          {boat: 'remedios', cam: [2.2, 2.1, 3.3], look: [1.35, 1.6, 2.5], lens: 46, t: 2.4, hand: .4, move: [0, -.05, .1]},
          {on: S, from: [18, 1.5, -.08], lens: 58, say: [4], hand: .5},
          {on: CH, from: [16, 1.5, .3], lens: 58, say: [5], hand: .6},
          {on: S, over: CH, side: 1, lens: 46, up: .25, say: [6], hand: .6},
          {on: CH, from: [-14, 1.3, .25], lens: 64, say: [7], hand: .5},
          {on: S, from: [-24, 1.4, -.05], lens: 62, say: [8], hand: .4},
          {on: CH, from: [22, 1.4, .25], lens: 62, say: [9], hand: .5},
          {on: S, from: [10, 1.15, -.03], lens: 70, say: [10], hand: .35},
          {on: CH, from: [-10, 1.5, .3], lens: 56, lensTo: 78, say: [11, 12], hand: .4},
          {on: CH, from: [24, 1.25, .2], lens: 72, say: [13], hand: .4, hold: .6},
          {boat: 'remedios', cam: [-3.4, 3.4, 4.6], look: [2.8, 1.1, 2.3], lens: 34, say: [14], hand: .7, move: [.5, 0, 0]},
          {on: CH, from: [-22, 1.4, .25], lens: 62, say: [15], hand: .4},
          {on: CH, from: [6, 1.45, .25], lens: 56, say: [16], hand: .4, move: [0, 0, .2]},
          {on: S, from: [20, 1.25, -.04], lens: 66, say: [17], hand: .35},
          {on: CH, over: S, side: -1, lens: 58, up: .3, say: [18], hand: .4},
          {on: CH, from: [18, 1.3, .22], lens: 68, say: [19], hand: .4, hold: .5},
          {on: S, from: [-20, 1.3, -.04], lens: 64, say: [20], hand: .4},
          {on: CH, from: [-16, 1.7, .4], lens: 50, say: [21], hand: 1},
          {on: S, from: [6, 1.05, -.02], lens: 74, say: [22, 23], hand: .3, hold: .8},
          {on: CH, from: [10, 1.4, .5], lens: 56, lensTo: 72, say: [24], hand: .6},
          {boat: 'remedios', cam: [2.5, 2.35, 1.95], look: [1.25, 1.75, 2.5], lens: 48, t: 3.4, hand: .3, move: [-.1, 0, .15], do: {Saúl: {pose: 'notes', eyes: 'puesto'}}}
        ]
      }),
      vuelvo: MAR({
        acts: {0: {wait: 1}, 1: {wait: 1.2}, 2: {wait: 2.2}, 3: {wait: 1.4}, 4: {wait: 2}, 5: {wait: .8}},
        shots: [
          {boat: 'remedios', cam: [-1.4, 2.9, 4.4], look: [4.6, .7, 2.3], lens: 36, t: 2.2, hand: .8, do: {Saúl: {pose: 'enarbola'}}, sound: 'whoosh', things: {cabo: {on: 'remedios', x: 1.9, z: 2.4, y: 1.9, fly: [0, 3.2, 4.4]}}},
          {on: CH, from: [10, 1.9, .4], lens: 50, t: 2.4, hand: .8, do: {Chano: {pose: 'hold'}}, things: {soga: {hide: false}, llave: {held: CH, hide: true}}},
          {boat: 'remedios', cam: [-3.6, 2.8, 1.0], look: [2, 1.1, 2.5], lens: 38, t: 3.6, hand: .8, do: {Saúl: {pose: 'reach'}}, set: {Chano: {on: 'remedios', x: 2.2, z: 2.5, y: -.45, a: -PI / 2, pose: 'reach', eyes: S}}, boats: {suya: {sink: 3.2, list: .7}}, things: {soga: {hide: true}}, sound: 'thud'},
          {boat: 'remedios', cam: [2.0, 3.0, 4.3], look: [.15, 1.25, 2.2], lens: 30, t: 3.2, hand: .5, set: {Chano: {on: 'remedios', x: .55, z: 2.75, y: .5, a: -.5, pose: 'sitFloor', eyes: [1300, .6, 8301]}, Saúl: {on: 'remedios', x: -.15, z: 1.75, y: .5, a: 2.4, pose: 'stoop', eyes: CH}}, things: {bufanda: {on: 'remedios', x: -.15, z: 1.75, y: 1.5, hide: true}, manta: {kind: 'chaqueta', on: 'remedios', x: .55, z: 2.8, y: 1.0, a: -.5, hide: false}, llave: {on: 'remedios', x: .3, z: 1.35, y: .52, a: 1, hide: false}}},
          {boat: 'remedios', cam: [.95, 1.15, 1.0], look: [.3, .54, 1.35], lens: 50, t: 2.6, hand: .3, do: {Saúl: {eyes: 'llave'}}, sound: 'clink', move: [0, -.05, .1]},
          {boat: 'remedios', cam: [-.55, 1.95, -1.35], look: [.3, 1.44, -2.15], lens: 50, t: 3, hand: .3, set: {Saúl: {on: 'remedios', x: .5, z: -1.45, y: .5, a: 0, pose: 'give', eyes: [1302, 2, 8300]}}, things: {llave: {on: 'remedios', x: .3, z: -2.16, y: 1.43, a: 0}}, sound: 'crack'},
          {cam: [1290, 9, 8330], look: [1302, 1, 8300], lens: 34, t: 3.8, hand: 1, boats: {remedios: {path: [[1290, 8220], [1200, 7900]], v: 4}}, fade: 1.2}
        ],
        then: {
          at: {x: -134, z: 1186}, hour: 7.9, weather: 'despejado', noCar: true, crowd: false,
          boats: {remedios: {kind: 'pesquero', berth: true, x: -128.7, z: 1184.6, a: PI, sea: .3}},
          cars: {amb: {kind: 'ambulance', x: -146.5, z: 1177.5, a: .5}, gc: {kind: 'guardia', x: -154, z: 1204, a: -1.3}},
          people: {
            Saúl: {x: -134.6, z: 1188.4, a: PI / 2, pose: 'down', eyes: [-118, 1, 1190]}, Quiroga: {x: -139.6, z: 1182.8, a: -.9, eyes: CH}, Chano: {x: -141, z: 1181.9, a: -.9, pose: 'cuffed', eyes: S}, Agente: {x: -142.2, z: 1182.8, a: -.9, pose: 'rest', eyes: CH},
            Nerea: {x: -134, z: 1191.6, a: -2.2, pose: 'crossed', eyes: S}, Loli: {as: 'LoliBarrio', x: -145.2, z: 1190.6, a: 1.7, pose: 'crossed', eyes: S}, Encarna: {x: -146.6, z: 1192, a: 1.7, pose: 'hold', eyes: S}, Toñi: {as: 'ToñiCalle', x: -147, z: 1189.2, a: 1.7, pose: 'hips', eyes: S}, Tessa: {x: -148.2, z: 1190.8, a: 1.6, eyes: S},
            Vecina: {x: -148.4, z: 1193, a: 1.7, eyes: CH}, Vecino: {x: -149.6, z: 1188.4, a: 1.6, pose: 'behind', eyes: CH}, Señora: {x: -150.2, z: 1191.6, a: 1.6, pose: 'crossed', eyes: S}, Hombre: {x: -151, z: 1189.6, a: 1.6, eyes: S}, Peón: {x: -149.6, z: 1194.6, a: 1.8, pose: 'pockets', eyes: S}, Peón2: {x: -151.4, z: 1193.2, a: 1.7, eyes: CH}, Peón5: {x: -147.2, z: 1186.8, a: 1.7, pose: 'pockets', eyes: CH}, Rosa: {x: -152.4, z: 1191, a: 1.6, eyes: S}, Castañera: {x: -152.6, z: 1188.2, a: 1.6, eyes: S}
          },
          things: {esp: {kind: 'esposas', held: S, hide: true}, bufanda: {kind: 'bufanda', x: -134.6, z: 1188.4, y: 1.44}},
          shots: [
            {cam: [-164, 6.4, 1207], look: [-134, 1.4, 1186], lens: 30, t: 5, open: 1.2, move: [2, -1, 5]},
            {cam: [-140.2, 1.65, 1182.6], look: [-143.4, 1.4, 1180.2], lens: 40, t: 3.4, set: {Chano: {x: -142.6, z: 1180.8}, Quiroga: {x: -143.8, z: 1181.9}, Agente: {x: -143.8, z: 1179.8}}, do: {Chano: {walk: [[-144, 1179.8]], v: .5}, Quiroga: {walk: [[-145.2, 1180.9]], v: .5}, Agente: {walk: [[-145.2, 1178.8]], v: .5}}},
            {on: CH, from: [30, 1.4, .02], lens: 60, t: 2.6, do: {Chano: {eyes: S}}},
            {cam: [-142, 1.75, 1182.6], look: [-134.6, 1.4, 1188.4], lens: 52, t: 3, move: [0, 0, .3]},
            {cam: [-133.2, 1.6, 1186.2], look: [-137.4, 1.35, 1188.8], lens: 40, t: 2.6, set: {Chano: {x: -200, z: 1100, hide: true}, Agente: {x: -148, z: 1181, a: 1}, Quiroga: {x: -138.4, z: 1187.6, a: 1.2, pose: 'rest', face: S, eyes: S}, Saúl: {a: -PI / 2, pose: 'rest', face: Q, eyes: Q}}, things: {bufanda: {x: -136.4, z: 1188.4, y: 1.44, hide: true}}, do: {Saúl: {walk: [[-136.6, 1188.3]], v: .9}}},
            {cam: [-137.4, 1.25, 1189.6], look: [-137, 1.02, 1188.1], lens: 50, t: 2, set: {Saúl: {x: -136.6, z: 1188.3, a: -PI / 2, pose: 'hold', face: Q, eyes: Q}}, sound: 'clink', things: {esp: {held: null, x: -137.2, z: 1188.3, y: 1.14, a: PI / 2, hide: false}}},
            {on: Q, from: [-24, 1.35, .02], lens: 58, say: [0]},
            {on: S, over: Q, side: 1, lens: 54, say: [1], hold: .7},
            {cam: [-140.4, 1.7, 1186.2], look: [-146, 1.35, 1190.6], lens: 40, t: 4, hand: .3, do: {Loli: {walk: [[-138.2, 1189.3]], v: 1.4, pose: 'rest', face: S}, Quiroga: {eyes: L}}, move: [.4, 0, 0]},
            {on: L, from: [-20, 1.25, .02], lens: 64, say: [2], set: {Loli: {x: -138, z: 1189.2, a: 1, pose: 'rest', face: S, eyes: 'esp'}, Saúl: {face: L, eyes: L}, Quiroga: {x: -139.6, z: 1186.6}}},
            {on: S, from: [18, 1.2, .02], lens: 66, say: [3]},
            {on: L, over: S, side: 1, lens: 58, say: [4], hold: 1, set: {Loli: {eyes: S}}},
            {cam: [-131, 3.2, 1181.4], look: [-141, 1.3, 1189.6], lens: 30, t: 4, move: [-1, .7, -1.2], fade: 1.4}
          ],
          then: {
            at: {x: -3853, z: -1558}, hour: 9.2, weather: 'despejado', noCar: true, crowd: false,
            cars: {furgo: {kind: 'van', paint: 0xf2f2ef, x: -3858, z: -1548, a: PI / 2}},
            people: {Saúl: {as: 'SaúlBarba', x: -3890.6, z: -1553.4, a: 2.2, pose: 'rest', eyes: 'muneco'}, Nerea: {as: 'NereaBlanca', x: -3860.2, z: -1551.1, a: -1.2, pose: 'crossed', eyes: S}},
            things: {muneco: {kind: 'munecoBombo', x: -3859.2, z: -1548, y: 1.8, a: -PI / 2}, petate: {kind: 'bag', x: -3890, z: -1553, hide: true}},
            shots: [
              {cam: [-3869, 3.8, -1546.6], look: [-3888, 1.6, -1554], lens: 30, t: 4.6, open: 1.2, title: 'Domingo, 4 de noviembre de 2029', do: {Saúl: {walk: [[-3884, -1549.6], [-3866, -1550.4]], v: 1.3}}},
              {on: S, from: [-20, 1.7, .02], lens: 50, t: 3, ride: true, follow: S},
              {cam: [-3866.4, 2.1, -1544.2], look: [-3859, 2.2, -1548.2], lens: 40, t: 3, move: [.5, .1, .3], sound: 'thud'},
              {cam: [-3863.8, 1.7, -1554.8], look: [-3861.6, 1.4, -1551], lens: 38, t: 3, set: {Saúl: {x: -3863.6, z: -1551, a: PI / 2, face: N, eyes: N}, Nerea: {pose: 'rest', face: S}}, do: {Nerea: {pose: 'hug'}, Saúl: {walk: [[-3861.2, -1551.3]], v: .8}}, fade: .6}
            ],
            then: {
              set: 'cabina', hour: 9.5, weather: 'despejado', stage: {marcha: 9, fuera: 'mar'},
              people: {Nerea: {as: 'NereaBlanca', x: -.4, z: 0, a: 0, pose: 'sitDrive', eyes: [0, 1.1, -6]}, Saúl: {as: 'SaúlBarba', x: .4, z: 0, a: 0, pose: 'sit', eyes: 'burger'}},
              things: {burger: {kind: 'envuelta', held: S, drop: -.02}, dedos: {kind: 'hamburguesa', held: S, drop: -.05, hide: true}},
              shots: [
                {cam: [.05, 1.4, -1.75], look: [0, 1.12, 0], lens: 34, say: [5], move: [0, 0, .12]},
                {cam: [1.3, 1.3, -.7], look: [.35, 1.0, -.1], lens: 46, t: 2.8, set: {Saúl: {pose: 'sitTable', eyes: 'dedos'}}, things: {burger: {held: S, hide: true}, dedos: {held: S, drop: -.05, hide: false}}},
                {cam: [.75, 1.32, -1.2], look: [.4, 1.15, 0], lens: 56, t: 4.6, set: {Saúl: {pose: 'sitEat', eyes: [.4, .8, -1.2]}}, hand: .3, move: [0, 0, .1]},
                {cam: [-1.35, 1.3, -.6], look: [-.3, 1.15, 0], lens: 50, t: 2.6, do: {Nerea: {eyes: S}}},
                {cam: [0, 1.32, .8], look: [0, 1.05, -2.2], lens: 30, t: 3.4, set: {Nerea: {eyes: [0, 1.1, -6]}}, fade: .8}
              ],
              then: {
                at: {x: -660, z: -1588}, hour: 11, weather: 'despejado', noCar: true, crowd: false,
                people: {Curro: {x: -660.5, z: -1586.3, a: 0, pose: 'stoop', eyes: 'dani'}, Encarna: {x: -659.2, z: -1585.7, a: -.2, pose: 'hold', eyes: 'dani'}, Saúl: {as: 'SaúlBarba', x: -662.8, z: -1582.4, a: .4, pose: 'pockets', eyes: 'dani'}, Nerea: {as: 'NereaBlanca', x: -665, z: -1581.6, a: .5, pose: 'crossed', eyes: S}},
                things: {dani: {kind: 'lapidaDani', x: -660, z: -1587.6}, nico: {kind: 'lapidaNicolas', x: -658, z: -1587.6}, trapo: {kind: 'trapo', held: C}, reloj: {kind: 'reloj', x: -660, z: -1586.95, y: .1, hide: true}, puesto: {kind: 'reloj', held: S}, f1: {kind: 'flores', x: -660.5, z: -1587.1}, f2: {kind: 'flores', x: -658.4, z: -1587.1}},
                shots: [
                  {cam: [-655, 2.4, -1583], look: [-661, .8, -1587.2], lens: 26, t: 4.6, open: 1, move: [-.5, -.2, -.3]},
                  {cam: [-660, 1.15, -1584.7], look: [-660, .72, -1587.6], lens: 50, t: 4, set: {Curro: {x: -661.3, z: -1586.9, a: .9}, Encarna: {x: -658.6, z: -1584.9}}, move: [0, 0, .2]},
                  {cam: [-658, 1.15, -1584.7], look: [-658, .72, -1587.6], lens: 50, t: 3.4, set: {Curro: {x: -656.8, z: -1586.9, a: -.9, eyes: 'nico'}, Encarna: {x: -660.8, z: -1585.6}}, move: [0, 0, .2]},
                  {on: E, from: [28, 1.35, .02], lens: 54, t: 3, set: {Encarna: {x: -659.4, z: -1585.8, a: -.2, pose: 'give'}}},
                  {cam: [-659.1, .75, -1585.7], look: [-660, .15, -1587], lens: 52, t: 3.4, set: {Encarna: {x: -662.6, z: -1584.6, a: .6, pose: 'rest', eyes: S}, Curro: {x: -663.8, z: -1584.8, a: .8, pose: 'rest', eyes: S}, Saúl: {x: -660.6, z: -1586.3, a: .5, pose: 'kneel', eyes: 'reloj'}}, things: {puesto: {held: S, hide: true}, reloj: {x: -660, z: -1586.95, y: .1, hide: false}}, sound: 'clink'},
                  {cam: [-655.6, 1.5, -1584.4], look: [-658.2, 1, -1586.4], lens: 44, t: 5.4, set: {Saúl: {x: -658.1, z: -1585.6, a: 0, pose: 'down', eyes: 'nico'}}, move: [-.3, 0, .2]},
                  {cam: [-664.6, 3.2, -1583.2], look: [-658.6, .6, -1587], lens: 26, t: 4, move: [-.2, 1, .3], fade: 1.3}
                ]
              }
            }
          }
        }
      }),
      hora: MAR({
        acts: {0: {wait: 3.4}, 1: {wait: 1.6, sound: 'beep'}, 2: {wait: .8}, 3: {wait: 2.2}},
        shots: [
          {boat: 'remedios', cam: [2.5, 2.35, 1.95], look: [1.25, 1.75, 2.5], lens: 48, t: 3, hand: .2, set: {Saúl: {pose: 'notes', eyes: 'puesto'}}, things: {cabo: {on: 'remedios', x: .5, z: 2.4, y: .6}}},
          {on: S, from: [-12, 1.15, -.02], lens: 72, say: [0], hand: .2, hold: 1.4, do: {Saúl: {eyes: CH}}},
          {on: CH, from: [8, 1.3, .22], lens: 66, t: 3.6, hand: .3, do: {Chano: {pose: 'rail', eyes: S}}},
          {boat: 'remedios', cam: [-1.6, 3, 4.3], look: [4.4, .7, 2.3], lens: 38, t: 2, hand: .5, do: {Chano: {pose: 'give'}}, things: {llave: {on: 'suya', x: 0, z: -.4, y: 1.9, hide: false, fly: [.2, 3.6, -4]}}},
          {boat: 'remedios', cam: [.95, 1.2, 1.0], look: [.3, .54, 1.35], lens: 50, t: 2.4, hand: .3, things: {llave: {on: 'remedios', x: .3, z: 1.35, y: .52, a: 1, fly: null, hide: false}}, sound: 'clink'},
          {cam: [1290, 5.5, 8322], look: [1303, .8, 8303], lens: 32, t: 5, hand: 1, set: {Saúl: {on: 'remedios', x: 0, z: -1.3, y: .5, a: 0, pose: 'steer', eyes: null}}, things: {llave: {held: S, hide: true}, haz: {hide: true}, bufanda: {hide: true}}, boats: {remedios: {path: [[1330, 8270], [1290, 8180], [1200, 7900]], v: 4}, suya: {sink: 1.7, list: .5}}},
          {on: S, from: [-24, 1.5, .02], lens: 54, say: [1], hand: .6, hold: .6},
          {boat: 'remedios', cam: [.8, 2.0, -1.2], look: [.5, 1.52, -2.45], lens: 36, t: 2.4, hand: .5, sound: 'switchClick', fade: 1.2}
        ],
        then: {
          at: {x: -134, z: 1186}, hour: 7.9, weather: 'poniente', noCar: true, crowd: false,
          boats: {remedios: {kind: 'pesquero', berth: true, x: -128.7, z: 1184.6, a: PI, sea: .3}},
          people: {Saúl: {on: 'remedios', x: .5, z: 2.2, y: .5, a: PI, pose: 'down', eyes: 'llave'}, Nerea: {x: -146.6, z: 1194, a: 1.9, eyes: S}, Quiroga: {x: -148, z: 1196.4, a: 1.9, eyes: S}},
          things: {llave: {kind: 'llave', held: S}, bufanda: {kind: 'bufanda', on: 'remedios', x: .5, z: 2.2, y: 1.92}},
          shots: [
            {cam: [-154, 4.6, 1172], look: [-130, 1.4, 1186], lens: 30, t: 3.6, open: 1.2, move: [1, -.4, 2], do: {Nerea: {walk: [[-137, 1187.6], [-133.2, 1186.6]], v: 3.6}}},
            {cam: [-131.4, 2, 1181.8], look: [-133.4, 1.4, 1186.4], lens: 38, t: 2.6, hand: .8, set: {Nerea: {x: -135.4, z: 1187.4, a: PI / 2, eyes: 'bufanda'}}, do: {Nerea: {walk: [[-132.8, 1186.6]], v: 2.4}}},
            {on: N, from: [22, 1.35, .02], lens: 58, say: [2], hand: .5, set: {Nerea: {x: -132.8, z: 1186.6, a: PI / 2, pose: 'rest', face: S, eyes: [-128.7, .8, 1184]}}},
            {boat: 'remedios', cam: [.3, 2.35, 4.3], look: [.5, 2.0, 2.2], lens: 42, say: [3], do: {Saúl: {eyes: N}, Nerea: {eyes: S}}},
            {boat: 'remedios', cam: [.15, 2.45, 3.3], look: [.5, 1.75, 2.4], lens: 40, t: 3, set: {Saúl: {pose: 'notes', eyes: 'llave'}}, move: [-.05, 0, .1]},
            {on: N, from: [-16, 1.15, .02], lens: 70, t: 3.4, do: {Nerea: {eyes: 'llave'}}},
            {cam: [-130.4, 2.1, 1183.2], look: [-134.4, 1.4, 1187.4], lens: 40, t: 5, set: {Nerea: {eyes: S}}, do: {Nerea: {walk: [[-133.7, 1186.9]], v: .5, face: S}}, move: [0, 0, -.4]},
            {cam: [-128.4, 5.5, 1176], look: [-134, 1, 1188], lens: 28, t: 4.4, set: {Nerea: {x: -134.8, z: 1187.4, a: PI / 2, face: S, eyes: S}}, do: {Nerea: {walk: [[-136.4, 1188]], v: .5, face: S}}, move: [0, 1.2, -1.6], fade: 1.4}
          ]
        }
      })
    },
    close: end => end === 'final_hora' ? {
      set: 'relojeria', hour: 16, stage: {llave: true},
      people: {Saúl: {as: 'SaúlCanas', x: -.3, z: -3.45, y: .16, a: PI, pose: 'sitTable', eyes: [-.3, 1.0, -2.55]}, Chico: {x: .1, z: -.55, a: 0, pose: 'behind', eyes: S}},
      things: {lupa: {kind: 'lupa', x: -.62, z: -2.6, y: 1.02}, mec: {kind: 'maquina', x: -.3, z: -2.5, y: 1.022}, taza: {kind: 'taza', x: -1.2, z: -2.3, y: 1.0}},
      acts: {0: {wait: 1.4, sound: 'tick'}, 1: {wait: 2.4, do: {Chico: {eyes: [1.15, 1.2, -2.45]}}}, 2: {wait: .9}, 3: {wait: .6, do: {Chico: {eyes: S}}}, 4: {wait: 4.2, sound: 'tick', do: {Saúl: {eyes: 'Chico'}}}},
      shots: [
        {cam: [2, 1.9, -.35], look: [-.4, 1.2, -3.2], lens: 24, t: 4.2, open: 1.2, move: [-.3, -.1, -.3], sound: 'tick'},
        {cam: [-.95, 1.25, -2.0], look: [-.3, 1.05, -2.9], lens: 48, t: 2.8, move: [.1, 0, -.1], sound: 'clink'},
        {on: S, from: [-24, 1.4, .02], lens: 50, say: [0]},
        {cam: [-.9, 1.65, -3.3], look: [.1, 1.4, -.8], lens: 36, t: 3, do: {Chico: {walk: [[1.1, -1.65]], v: .8}}},
        {cam: [1.55, 1.5, -1.7], look: [1.15, 1.18, -2.45], lens: 56, t: 3, set: {Chico: {x: .75, z: -1.55, a: .1}}, move: [-.05, 0, -.15]},
        {on: 'Chico', from: [-26, 1.4, .02], lens: 54, say: [1], set: {Chico: {x: 1.05, z: -1.6, a: 0, eyes: [1.15, 1.2, -2.45]}}},
        {on: S, from: [20, 1.3, .02], lens: 58, say: [2]},
        {on: 'Chico', from: [18, 1.35, .02], lens: 56, say: [3]},
        {cam: [-1.3, 1.9, -1.0], look: [-.2, 1.9, -4.5], lens: 34, t: 3.4, move: [.5, .1, 0], sound: 'tick'},
        {on: S, from: [-12, 1.2, .02], lens: 62, lensTo: 72, say: [4], hold: 1.4},
        {cam: [1.5, 1.45, -1.75], look: [1.15, 1.18, -2.45], lens: 60, t: 6, title: 'LEVANTE', move: [-.05, 0, -.2], sound: 'tick', fade: 1.8}
      ]
    } : {
      at: {x: 1480, z: 7120}, hour: 16, weather: 'despejado', noCar: true, crowd: false,
      boats: {remedios: {kind: 'pesquero', berth: true, x: 1480, z: 7120, a: 1, sea: .4, swell: 1}},
      people: {Curro: {on: 'remedios', x: -.7, z: 1.9, y: .5, a: PI, pose: 'pockets', eyes: S}, Saúl: {as: 'SaúlBarba', on: 'remedios', x: .75, z: 2.3, y: .5, a: -.4, pose: 'notes', eyes: 'abierta'}, Nerea: {as: 'NereaBlanca', on: 'remedios', x: -1.05, z: 3.7, y: .5, a: -PI / 2, pose: 'hold', eyes: 'ramo'}},
      things: {abierta: {kind: 'libreta', held: S}, ramo: {kind: 'flores', held: N, drop: .1}, llave: {kind: 'llave', on: 'remedios', x: .3, z: -2.16, y: 1.43}},
      acts: {0: {wait: 1}, 1: {wait: 4.6, do: {Saúl: {eyes: [8510, 470, -1200, 1]}}}, 2: {wait: 1}, 3: {wait: .8, do: {Saúl: {eyes: C}}}, 4: {wait: 1.4, do: {Saúl: {pose: 'rest'}}, things: {abierta: {held: S, drop: .02}}}},
      shots: [
        {cam: [1466, 5, 7136], look: [1480, 1.2, 7120], lens: 32, t: 4.6, open: 1.2, move: [1.4, -.5, 2]},
        {on: N, from: [-30, 1.6, .05], lens: 48, t: 2.4},
        {boat: 'remedios', cam: [1.5, 2.4, 4.9], look: [-3, 1.2, 3.2], lens: 30, t: 3.2, do: {Nerea: {pose: 'give'}}, things: {ramo: {on: 'remedios', x: -1.6, z: 3.6, y: 1.5, fly: [-1.6, 1.6, 1]}}},
        {on: C, from: [24, 1.4, .02], lens: 54, say: [0]},
        {on: S, from: [-20, 1.7, .02], lens: 52, say: [1], hold: .4},
        {on: C, over: S, side: -1, lens: 52, say: [2]},
        {on: S, over: C, side: 1, lens: 56, say: [3, 4], hold: 1},
        {boat: 'remedios', cam: [-4.6, 2.4, 6.2], look: [0, 1.6, 1.4], lens: 34, t: 3, set: {Nerea: {on: 'remedios', x: -.3, z: 3.5, y: .5, a: 0, pose: 'rest', eyes: C}, Curro: {eyes: [1600, 2, 7000]}}},
        {cam: [1440, 26, 7196], look: [1490, 0, 7090], lens: 28, t: 8, title: 'LEVANTE', move: [2, 12, -26], fade: 2.2}
      ]
    }
  }
};
