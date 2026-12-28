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
  },
  H24: {
    open: {
      set: 'comedor', hour: 14, stage: {platos: 'llenos', puerta: 'cerrada'},
      people: {Encarna: {x: 1.02, z: -1.28, a: -.35, pose: 'give', eyes: [.6, .8, -1.85]}, Toñi: {x: -.92, z: -2.2, a: PI / 2, pose: 'sitTable', eyes: [.6, .8, -1.85]}, Tessa: {x: -.94, z: -1.58, a: PI / 2, pose: 'sitTable', eyes: E}, Nerea: {x: 1.12, z: -2.45, a: -PI / 2, pose: 'sitTable', eyes: [.6, .8, -1.85]}, Saúl: {x: .1, z: -1.22, a: 0, pose: 'sitTable', eyes: [.6, .8, -1.85]}},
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
  }
};
