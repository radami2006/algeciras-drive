// Acto IV, H20 a H22: misiones y cinemáticas. El guion está en docs/historia/acto4.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const S = 'Saúl', N = 'Nerea', H = 'Chano', L = 'Loli', E = 'Encarna', QJ = 'Quiroga joven', SM = 'Samira', Q = 'Quiroga';
const {PI} = Math, r2 = v => Math.round(v * 100) / 100;

// ---- H20: el cementerio y la calle de Loli ----
// Dentro del cementerio: `u` metros hacia el este desde la puerta, `v` metros al sur del paseo que
// va de la puerta a la capilla (ancho: v de -3 a 3). `al(x, z)`, lo mismo en una lista.
const cem = (u, v = 0) => ({x: r2(-686.22 + .9849 * (u - 2.5) + .173 * v), z: r2(-1567.66 - .173 * (u - 2.5) + .9849 * v)});
const al = (u, v = 0) => { const p = cem(u, v); return [p.x, p.z] };
const cam = (u, h, v = 0) => { const p = cem(u, v); return [p.x, h, p.z] };
const ESTE = 1.397, OESTE = ESTE + PI;
const CALLE = 2.734;                                        // rumbo de la calle de Loli, hacia el sur
const alto = (x, y, z) => [x, y, z, 1];                       // a esa altura absoluta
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
  },
  // --------------------------------------------- H21. El otro reloj --
  {
    id: 'H21', title: 'El otro reloj', player: 'saul', giver: SM, via: 'persona',
    start: {x: -133, z: 1262, r: 8, place: 'Muelle de El Saladillo'}, hour: 4, weather: 'poniente', rate: .08,
    hail: [[N, 'La lancha está en El Saladillo, llena hasta arriba. ¿Para qué la quieres a las cuatro de la mañana?'], [S, 'Para preguntar una cosa.'], [N, '¿A quién?'], [S, 'A alguien que me dijo que volviera solo.']],
    intro: [[S, 'Siete de septiembre. Hace un año, a esta hora, estaba aquí mismo contando nudos.']],
    steps: [
      {id: 'dejar', type: 'visit', on: 'foot', r: 2.4, seconds: 2, text: 'Deja el móvil y el reloj en la caja de herramientas', spots: [{x: -131.6, z: 1252.6, verb: 'Dejar el móvil y el reloj', doing: 'Solo. Y sin eso puesto', say: [[S, 'Sin teléfono. Y sin «A la hora».']]}]},
      {id: 'lancha', type: 'embarcar', boat: [-120, 1230], text: 'Sube a la lancha de Nerea', say: [[S, 'La libreta sí. La libreta se viene.']]},
      {id: 'bocana', type: 'goto', on: 'boat', save: true, x: 450, z: 1247, r: 40, text: 'Sal de El Saladillo, con las luces apagadas', chat: [[9, [[S, 'Poniente flojo. La bajamar, a las cinco y veinte.']]], [24, [[S, 'Papá decía que el Estrecho no se cruza. Se le pide paso.']]]]},
      {id: 'afuera', type: 'cut', title: 'El Estrecho', below: 'Sin luces, sin teléfono y sin reloj'},
      {id: 'estrecho', type: 'cruzar', save: true, from: [2480, 9250, PI], x: 3090, z: 14700, r: 130, text: 'Cruza hasta Tánger: donde el mar rompe, no se pasa',
        say: [[S, 'Ahí está. Se oye antes de verse.'], [S, 'Dos corrientes que se encuentran. Donde se pelean, rompe. Donde se ponen de acuerdo, hay paso.']],
        rompe: [[S, '¡Fuera, fuera! ¡Aquí no!']],
        filas: [
          {z: 10150, d: 230, pasos: [[2130, 170], [3010, 90]], nota: [[S, '«Bajando la marea, la primera raya se abre por poniente.» A la derecha, entonces.']]},
          {z: 11100, d: 240, pasos: [[2720, 150]], nota: [[S, '«A mitad del canal, vuelve a levante. El agua buena brilla, no blanquea.»']]},
          {z: 12100, d: 240, pasos: [[2260, 100], [3260, 170]], nota: [[S, 'Dos pasos. «El de fuera es ancho. El de dentro es para quien tenga prisa.»']]},
          {z: 13200, d: 250, pasos: [[2900, 130]], nota: [[S, 'Esta la escribí yo. Me la contó Dani: «En la última, espera. Siempre hay una puerta».']]}],
        chat: [[52, [[S, 'Un mercante a babor. Que pase él.']]], [96, [[S, 'Ya huele a tierra. No es la nuestra.']]]]},
      {id: 'darsena', type: 'atracar', save: true, from: [3090, 14700, PI], near: 900, x: 1852, z: 15934, r: 24, text: 'Entra en el puerto pesquero y arrímate al muelle', say: [[S, 'Por detrás del espigón. Despacio, como si volviera de pescar.']]},
      {id: 'tierra', type: 'exit', x: 1840, z: 15930, r: 42, text: 'Salta al muelle'},
      {id: 'sigilo', type: 'sneak', save: true, x: 1598, z: 15998, r: 3, text: 'Llega a casa de Samira sin que te vean', why: 'Te han visto los hombres de Rovira', say: [[S, 'Uno en la garita, otro en la avenida. Y seguro que hay alguien en su puerta.'], [S, 'La vigilan a ella. Todavía no saben que vengo yo.']], chat: [[26, [[S, 'La puerta de madera vieja, dentro de la muralla.']]]]},
      {id: 'samira', type: 'talk', save: true, text: '', say: [
        [SM, 'Ha tardado usted seis meses.'],
        [S, 'Se me ha muerto un amigo.'],
        [SM, 'El simpático.'],
        [S, 'Sí.'],
        [SM, 'Lo siento mucho. Me rompió un vaso y me mandó seis.'],
        [SM, 'Venga. Póngase algo en la cabeza, que allí hace viento.']]},
      {id: 'colina', type: 'talk', text: '', say: [
        [SM, 'Lo encontraron unos pescadores míos. Llevaba chaleco. Llevaba un mes en el agua. No había manera de saber quién era, salvo por esto.'],
        [S, 'Las cinco y diez. El levante entró a la una y media. Lo tengo apuntado.'],
        [SM, 'Lo siento.'],
        [S, 'Estuvo toda la noche.'],
        [SM, 'Era un chico fuerte.'],
        [S, '¿Él lo sabe? Chano. ¿Sabe que está aquí?'],
        [SM, 'Lo llamé el mismo día. Le dije: Peralta, tengo aquí a un muchacho con un reloj tuyo. Y me dijo que no le faltaba nadie.'],
        [S, 'Mi padre ha estado doce años bajando al muelle por si aparecía.'],
        [SM, 'Lo sé.'],
        [S, '¿Por qué no se lo dijo a nadie? ¿Por qué no me lo dijo a mí en marzo?'],
        [SM, 'Porque me faltaba un verano.'],
        [SM, 'Podría decirle que lo protegía a usted. No sería verdad. Yo necesitaba vender, y si usted lo sabía, no compraba. No soy mejor que él, señor Barea. Solo soy más educada.'],
        [SM, 'Le he traído flores doce años. Ya ve usted de qué sirve.'],
        [SM, '¿Qué ha puesto?'],
        [S, 'El nombre.']]},
      {id: 'salida', type: 'cut', title: 'La medina', below: 'A la salida del cementerio esperan los hombres de Rovira', hour: 7.8, x: 1295, z: 15875, a: PI / 2},
      {id: 'medina', type: 'goto', on: 'foot', save: true, x: 1596, z: 15994, r: 7, text: 'Huye por la medina, calle abajo', say: [['Matón', '¡Barea! ¡El inspector quiere saber de quién es la tumba!'], [S, 'De nadie que os importe.']],
        chat: [[15, [[S, 'Cuesta abajo. Siempre cuesta abajo, hasta la muralla.']]], [38, [['Matón', '¡Cortadle por los arcos! ¡Que no llegue al puerto!']]]],
        fight: {max: 3, gap: 3, waves: [
          {foes: [{x: 1283, z: 15875, arm: 'pistol'}, {x: 1276, z: 15873, arm: 'pistol'}]},
          {at: 14, foes: [{x: 1415, z: 15868, arm: 'pistol'}, {x: 1436, z: 15886, arm: 'pistol'}], say: [[S, 'Dos delante.']]},
          {at: 34, foes: [{x: 1532, z: 15920, arm: 'pistol'}, {x: 1544, z: 15934, arm: 'smg', hp: 50}]}]}},
      {id: 'avenida', type: 'goto', on: 'foot', save: true, keepFight: true, x: 1752, z: 16034, r: 8, text: 'Cruza la avenida hasta el astillero de Samira', say: [[S, 'El astillero. Allí me conocen. Creo.']]},
      {id: 'astillero', type: 'asalto', save: true, ammo: 90, text: 'Abre paso hasta la lancha con la gente del astillero', allies: [['Hamido', 1761, 16027], ['Calafate1', 1766, 16044], ['Calafate2', 1771, 16007]],
        say: [['Hamido', '¡Tú! ¡El de la señora! ¡Agáchate y ven!'], [S, '¿Cómo sabes que vengo de verla?'], ['Hamido', 'Ha llamado. Ha dicho: que salga. Y lo que ella dice, sale.']],
        chat: [[16, [['Hamido', '¡Detrás del casco azul! ¡Ese aguanta, que lo he hecho yo!']]], [34, [['Hamido', '¡En este astillero no se dispara a los barcos, hijos de perra! ¡Que me los vais a pagar!']]]],
        fight: {max: 4, gap: 2.5, waves: [
          {foes: [{x: 1794, z: 16004, arm: 'pistol'}, {x: 1808, z: 16021, arm: 'pistol'}, {x: 1790, z: 15988, arm: 'pistol'}]},
          {foes: [{x: 1824, z: 16008, arm: 'smg', hp: 50}, {x: 1812, z: 15982, arm: 'pistol'}, {x: 1828, z: 16032, arm: 'pistol'}], say: [['Matón', '¡La lancha! ¡Que no llegue a la lancha!']]},
          {foes: [{x: 1836, z: 15962, arm: 'pistol'}, {x: 1829, z: 15985, arm: 'smg', hp: 50}], say: [['Hamido', '¡Quedan los del muelle!']]}]}},
      {id: 'barca', type: 'zarpar', save: true, boat: [1854.6, 15934, 0], text: 'Corre a la lancha', say: [['Hamido', '¡Vete! ¡Y vuelve un día a tomar té, no a esto!'], [S, 'Dale las gracias a ella.'], ['Hamido', 'Dáselas tú. Está viva.']]},
      {id: 'espigon', type: 'goto', on: 'boat', x: 3080, z: 15290, r: 80, text: 'Sal del puerto por la punta del espigón', chat: [[10, [[S, 'Las cinco y diez. Lleva doce años siendo las cinco y diez.']]]]},
      {id: 'vuelta', type: 'acosado', save: true, from: [3080, 15290, 0], lejos: 420, x: 2700, z: 10900, r: 400, text: 'Piérdelos: que se metan donde rompe',
        lanchas: [{from: [2960, 15490], crew: 'RoviraLancha1 RoviraLancha2', v: 32.5}, {from: [3130, 15560], crew: 'RoviraLancha3 RoviraLancha4', v: 31.5}],
        say: [[S, 'Dos. De las grandes.'], [S, 'Pero no llevan libreta.']], tiros: [[S, '¡Que voy vacío! ¡Que no llevo nada!']], cerca: [['Matón', '¡Para, Barea! ¡Para, que es peor!']], rompe: [[S, 'Aguanta, bonita. Un poco más.']],
        lost: [[[S, 'Uno menos. Se ha clavado en la raya.']], [[S, 'Ya está. Ya no ven más que espuma.']]],
        filas: [{z: 14350, d: 240, pasos: [[2740, 130]]}, {z: 13250, d: 260, pasos: [[3150, 130]]}, {z: 12150, d: 260, pasos: [[2600, 130]]}, {z: 11300, d: 200, pasos: [[2950, 150]]}]},
      {id: 'espera', type: 'cut', title: 'Punta Carnero', below: 'Ha esperado a que se hiciera de noche para volver a casa', hour: 20.7},
      {id: 'muelle', type: 'atracar', save: true, from: [430, 1247, -1.5], near: 300, x: -121, z: 1228, r: 20, text: 'Vuelve al muelle de El Saladillo', chat: [[6, [[S, 'Papá. Lo he encontrado. No. Así no.']]], [16, [[S, 'Papá. Ya puedes dejar de bajar.']]]]}
    ],
    cast: [
      {who: 'RoviraMuelle', x: 1757, z: 15984, a: PI / 2, from: 'tierra', to: 'sigilo', eye: {reach: 26, sweep: 1}},
      {who: 'RoviraAvenida', x: 1700, z: 15972, a: PI, path: [[1700, 16012], [1700, 15972]], loop: true, v: 1.3, stop: 2, from: 'tierra', to: 'sigilo', eye: {reach: 19, sweep: .7}},
      {who: 'RoviraPuerta', x: 1612, z: 15988, a: PI / 2, path: [[1623, 15987], [1629, 15999], [1616, 16015], [1611, 16024], [1616, 16015], [1629, 15999], [1623, 15987], [1613, 15988]], loop: true, v: 1.25, from: 'tierra', to: 'sigilo', eye: {reach: 15, sweep: .6}},
      {who: 'Hamido', x: 1758, z: 16031, a: PI / 2, from: 'avenida', to: 'barca'}, {who: 'Calafate1', x: 1762, z: 16046, a: PI / 2, from: 'avenida', to: 'barca'}, {who: 'Calafate2', x: 1764, z: 16009, a: PI / 2, from: 'avenida', to: 'barca'}
    ],
    outro: [
      [N, 'Antes de que salgas corriendo. Llevo hablando con ella desde mayo.'],
      [S, '¿Desde mayo?'],
      [N, 'Le pedí que no te detuviera hasta que oyeras una cosa.'],
      [N, '¿Dónde está?'],
      [S, 'En un sitio con vistas. Se ve su casa.']
    ],
    sets: ['reloj_dani', 'nerea_quiroga']
  },
  {
    id: 'H22', title: 'Canal 16', player: 'saul', giver: N, via: 'taller',
    start: {...SITIOS.taller}, hour: 22, weather: 'despejado', rate: .05,
    hail: [[N, 'El jueves a las diez, en el taller. Viene Quiroga.'], [S, '¿Qué trae?'], [N, 'La noche entera. Diecinueve minutos.']],
    intro: [
      ['Quiroga', 'Son diecinueve minutos. He quitado los silencios. Si quieren que pare, paro.'],
      [N, 'Póngalo.'],
      ['Dani', '…canal dieciséis, aquí el Remedios. El Remedios. ¿Me oye alguien?'],
      [QJ, 'Adelante, Remedios. Le recibo. ¿Qué le ocurre?'],
      ['Dani', 'Hola. Buenas noches. Mira, estoy a unas dos millas al sur de Punta Carnero, estoy yo solo, y está entrando agua.'],
      [QJ, '¿Tiene motor?'],
      ['Dani', 'El motor va bien. El motor está perfecto. Es que no tengo la llave.'],
      [QJ, '¿La ha perdido?'],
      ['Dani', 'No. Se la han llevado. Me han dicho que apagara todo y que en una hora volvían.'],
      ['Dani', 'Y de eso hace ya una hora y pico.'],
      [QJ, '¿Quién se la ha llevado?'],
      ['Dani', 'Un amigo.'],
      ['Dani', 'Oye, yo no quiero buscarle un lío a nadie. ¿Podéis mandar algo?'],
      [QJ, 'Ya he avisado. Ya van para allá. ¿Cómo te llamas?'],
      ['Dani', 'Dani.'],
      [QJ, 'Yo soy Marta. ¿Llevas chaleco, Dani?'],
      ['Dani', 'Sí. Es el de mi padre. Me está enorme.'],
      ['Dani', 'Marta. ¿Falta mucho?'],
      [QJ, 'Ya van.'],
      ['Dani', 'Vale. Es que ya me da en la cintura.'],
      ['Dani', 'Oye, ¿esto se graba?'],
      [QJ, 'Sí. Se graba.'],
      ['Dani', 'Pues por si acaso. Que seguro que no, pero por si acaso. A la Nere, que no ha sido el motor.'],
      ['Dani', 'Que la conozco, y se va a creer que ha sido el motor. Dile que suena como una moto.'],
      ['Dani', 'A mi padre, que lo siento por el barco. Que se lo iba a arreglar. Y a mi hermano…'],
      ['Dani', 'Tengo un hermano, se llama Saúl. Tiene once años. Le pregunté si iba a soplar y me dijo que no, y ahora va a estar pensando que…'],
      ['Dani', 'Díselo bien, ¿eh? Díselo despacio. Que no ha sido el viento. Que con este viento se vuelve de sobra.'],
      ['Dani', 'Que falló por un rato de nada y que eso le pasa a cualquiera. Que lo siga apuntando, que un día no va a fallar.'],
      ['Dani', 'Y que aprenda a hacer un cabo, que ya le vale.'],
      ['Dani', '¿Lo has apuntado?'],
      [QJ, 'Se lo dices tú, Dani. En un rato se lo dices tú.'],
      ['Dani', 'Sí. Es verdad. Se lo digo yo. ¿Ya vienen?'],
      [QJ, 'Ya van.'],
      ['Quiroga', 'No iba nadie. Yo no lo sabía. A los diez minutos llamó el inspector Rovira. Dijo que era una operación suya, que tenía un barco llegando.'],
      ['Quiroga', 'Mi jefe hizo volver al de Salvamento. Y yo le seguí diciendo a su hermano que ya iban, hasta que dejó de preguntar.'],
      ['Quiroga', 'Llevo doce años queriendo decírselo despacio. Así que ya está. No fue el viento.'],
      [S, 'Yo le dije a Grillo que en una hora volvía.'],
      [N, '…¿Qué?'],
      [S, 'No cabíamos. Había mucha carga. Le dije que apagara la luz, y que en una hora volvía. Lo mismo. Con las mismas palabras. Y me dijo que vale.'],
      [N, 'Lo de Dani no fue culpa tuya. Tenías once años, y te lo voy a repetir todas las veces que haga falta. Lo de Grillo sí.'],
      [S, 'Ya lo sé.'],
      [N, 'Vale. Pues con eso hay que hacer algo.'],
      ['Quiroga', 'Con la grabación tengo a Rovira. A Peralta, no: no dice su nombre. Y hay algo peor.'],
      ['Quiroga', 'Todo lo que tenía Peralta está a nombre de una sola persona. Si mañana detengo a alguien, es a usted.']
    ],
    fail: [],
    steps: [
      {id: 'furgo', type: 'steal', spawnAt: 200, text: 'Coge la furgoneta con Nerea', vehicle: {kind: 'van', paint: 0x8fa9b8, x: -150.5, z: 1291.5, a: -1.2, loose: true}, say: [[N, 'La que firmó los papeles contigo. La inglesa.'], [S, 'Tessa. Se guardó una copia de todo.'], [N, 'Pues es la única que puede decir de quién es ese dinero. Llámala.'], [S, 'No lo coge.'], [N, 'Entonces vamos.']]},
      {id: 'verja', type: 'salto', x: 8040, z: -2897, a: PI / 2, title: 'La frontera', below: 'Cinco llamadas. No coge ninguna', clock: 23.4},
      {id: 'casemates', type: 'goto', on: 'any', save: true, x: 7826, z: -1712, r: 13, text: 'Cruza la frontera y ve hasta Casemates, en Gibraltar', chat: [
        [2, [['Quiroga', 'Barea, soy Quiroga. Yo allí no puedo entrar. Si los paran al otro lado, no los conozco.'], [N, 'Qué novedad.']]],
        [22, [[N, 'Medrano lo ha tenido que oler. Si yo fuera él, esta noche limpiaba.'], [S, 'Ella se queda siempre hasta tarde. Dice que de noche no la interrumpe nadie.']]],
        [44, [[N, 'Conduce. No me mires. Ya hablaremos de Grillo.'], [S, '¿Cuándo?'], [N, 'Toda la vida, Saúl. Lo vamos a hablar toda la vida.']]]
      ]},
      {id: 'aparca', type: 'exit', x: 7826, z: -1712, r: 24, text: 'Aparca y baja', say: [[N, 'Déjala aquí. Lo que queda, andando.']]},
      {id: 'callejon', type: 'sneak', save: true, x: 7787, z: -1461, r: 3, text: 'Llega a la puerta de servicio de la oficina sin que te vean', why: 'Os han visto llegar a la oficina', say: [[N, 'Luz en el segundo. Y uno en la puerta, fumando.'], [S, 'Hay otra puerta, por la calle de atrás. La de las basuras.'], [N, 'Por esa.']],
        chat: [[20, [[N, 'Agáchate. Y no corras, que aquí suena todo.']]]]},
      {id: 'oficina', type: 'talk', save: true, text: 'Sube a por Tessa', say: [
        ['Matón', 'Las cajas, al pasillo. Lo que no quepa, a la trituradora.'],
        ['Recadero', '¿Y la inglesa?'],
        ['Matón', 'Medrano ha dicho vacía. Y vacía es vacía. Búscala.'],
        ['Tessa', 'Un paso más y le grapo la cara.'],
        [S, 'Soy yo.'],
        ['Tessa', 'Ya sé que eres tú. Me lo sigo pensando.'],
        [N, '¿Tiene los papeles?'],
        ['Tessa', 'Tengo todo lo que cabía. ¿Y esta quién es?'],
        [S, 'Mi hermana.'],
        ['Recadero', '¡Eh! ¡Está aquí! ¡En la escalera!'],
        ['Tessa', 'Good evening. Cerramos a las seis.'],
        [N, '¡Abajo! ¡Corred!']
      ]},
      {id: 'calle', type: 'asalto', save: true, ammo: 72, allies: [], text: 'Abre paso hasta Main Street', guard: [{who: 'Tessa', at: [7779.5, -1463], hurt: [['Tessa', '¡Que son originales!'], ['Tessa', '¡Me han dado en el bolso! ¡Haz algo!']]}, {who: N, at: [7777.8, -1463], hurt: [[N, '¡Nos dan, Saúl!'], [N, '¡Quítamelos de encima!']]}],
        say: [[N, '¡Están en la esquina!'], ['Tessa', 'Me he dejado la tetera encendida.'], [N, '¿En serio?']],
        chat: [[18, [['Tessa', 'Doce años de facturas. Doce. Y ni una mal sumada.']]]],
        fight: {max: 3, gap: 2, waves: [
          {foes: [{x: 7806, z: -1461, arm: 'pistol'}, {x: 7814, z: -1466, arm: 'pistol'}, {x: 7815, z: -1455, arm: 'pistol'}]},
          {foes: [{x: 7814, z: -1490, arm: 'smg', hp: 55}, {x: 7815, z: -1445, arm: 'pistol'}, {x: 7817, z: -1462, arm: 'pistol', hp: 55}], say: [['Matón', '¡El bolso! ¡Que no se lleve el bolso!'], ['Tessa', 'Pues que venga a por él.']]}]}},
      {id: 'main', type: 'goto', on: 'foot', save: true, x: 7815, z: -1652, r: 9, text: 'Sal a Main Street y corre hacia Casemates', say: [[S, 'Ahora. Por el medio de la calle, hasta el arco.'], ['Tessa', 'Yo con estos zapatos no corro.'], [N, 'Pues anda deprisa.']],
        chat: [[14, [['Tessa', 'Esa tienda es mía. Bueno, tuya. Está a tu nombre.'], [S, '¿Qué vende?'], ['Tessa', 'Nada. Nunca.']]]],
        fight: {max: 3, gap: 4, waves: [{at: 5, foes: [{x: 7812, z: -1438, arm: 'pistol'}, {x: 7814, z: -1432, arm: 'pistol'}], say: [[N, '¡Detrás! ¡Por detrás!']]}, {at: 20, foes: [{x: 7803, z: -1628, arm: 'pistol'}, {x: 7836, z: -1660, arm: 'smg', hp: 55}], say: [[S, '¡Hay dos en la plaza!']]}]}},
      {id: 'aeropuerto', type: 'cut', x: 8262, z: -2262, a: 0, title: 'El aeropuerto', below: 'La avenida está cortada: hay dos coches de Medrano en la barrera'},
      {id: 'pista', type: 'pista', save: true, x: 8246, z: -2492, r: 7, from: [8262, -2262], text: 'Cruza la pista a pie, sin que os dé la luz',
        say: [[N, 'La furgoneta, olvídala. Está rodeada.'], [S, '¿Y por dónde salimos?'], ['Tessa', 'Por ahí. Son doscientos metros. Los domingos lo cruza todo el mundo.'], [N, '¿Con dos focos?'], ['Tessa', 'Los domingos, no.']],
        lit: [[N, '¡La luz! ¡Fuera de la luz!']],
        half: [['Tessa', '¡Mi zapato!'], [N, 'Déjelo.'], ['Tessa', 'Es italiano.'], [N, 'Tessa. Déjelo.']],
        lights: [{from: [8349, 3.2, -2318], a: [8222, -2322], b: [8300, -2338], r: 12, v: .62}, {from: [8178, 3.2, -2372], a: [8300, -2368], b: [8212, -2384], r: 13, v: .74, t: 2}, {from: [8330, 3.2, -2440], a: [8208, -2432], b: [8290, -2418], r: 12, v: .68, t: 4}]},
      {id: 'robo', type: 'steal', save: true, spawnAt: 400, text: 'Roba un coche en la terminal', back: 'Vuelve al coche', vehicle: {kind: 'hatchback', paint: 0xd8a62a, x: 8268, z: -2652, a: 0, loose: true}, say: [['Tessa', 'El amarillo. El amarillo es de mi casero.'], [N, '¿Y las llaves?'], ['Tessa', 'Nunca lo cierra. Es muy confiado, para lo que cobra.']]},
      {id: 'huida', type: 'drive', save: true, x: 8190, z: -3700, r: 26, clear: false, text: 'Cruza a España y piérdelos en La Línea',
        chase: {wait: 2, cars: [{kind: 'saloon', paint: 0x15181c, arm: 'pistol', from: [8222, -2420]}, {kind: 'crossover', paint: 0x3a3d42, arm: 'pistol', from: [8228, -2380]}, {kind: 'taxi', arm: null, from: [8230, -2340]}], say: [[N, '¡Dos coches! No, tres. ¿Ese es un taxi?'], ['Tessa', 'Medrano paga muy bien.']], off: {x: 8190, z: -3700, r: 300, say: [[N, 'Se han parado en la rotonda. No siguen.'], [S, 'Aquí ya no es su calle.']]}},
        chat: [[16, [['Tessa', 'No tengo nada que declarar. Nunca había dicho eso siendo verdad.']]], [34, [[N, 'Mete tercera. ¡Tercera, Saúl!'], [S, '¡Que ya va!']]]]}
    ],
    cast: [
      {who: N, ride: true, from: 'furgo', to: 'aparca'},
      {who: N, follow: [-1.6, 1.2], x: 7824, z: -1710, from: 'callejon', to: 'callejon'},
      {who: 'LimpiaPuerta', x: 7813, z: -1530, a: 0, from: 'callejon', to: 'callejon', eye: {reach: 24, sweep: .8}},
      {who: 'LimpiaRonda', x: 7760, z: -1461, a: PI / 2, path: [[7804, -1461.5], [7758, -1461.5]], loop: true, v: 1.2, stop: 2.5, from: 'callejon', to: 'callejon', eye: {reach: 15, sweep: .5}},
      {who: 'LimpiaEsquina', x: 7750, z: -1532, a: 0, from: 'callejon', to: 'callejon', eye: {reach: 20, sweep: 1.2}},
      {who: N, x: 7777.8, z: -1463, a: PI / 2, from: 'calle', to: 'calle'}, {who: 'Tessa', x: 7779.5, z: -1463, a: PI / 2, from: 'calle', to: 'calle'},
      {who: N, follow: [-1.5, 1.3], from: 'main', to: 'robo'}, {who: 'Tessa', follow: [1.4, 1.7], from: 'main', to: 'robo'},
      {who: N, ride: true, from: 'huida', to: 'huida'}, {who: 'Tessa', ride: true, from: 'huida', to: 'huida'}
    ],
    props: [{kind: 'pickup', paint: 0xe9ebe4, x: 8351, z: -2317, a: -PI / 2, from: 'pista', to: 'pista'}, {kind: 'pickup', paint: 0xe9ebe4, x: 8176, z: -2371, a: PI / 2, from: 'pista', to: 'pista'}, {kind: 'pickup', paint: 0xe9ebe4, x: 8332, z: -2441, a: -PI / 2, from: 'pista', to: 'pista'}],
    outro: [
      ['Tessa', 'I quit. Por si no ha quedado claro. Lo dejo.'],
      [N, '¿Tiene las copias?'],
      ['Tessa', 'Tengo las copias, los originales y la grapadora.'],
      ['Tessa', 'Tú no te guardaste nada, ¿verdad?'],
      [S, 'No.'],
      ['Tessa', 'Nadie lo hace.'],
      ['Tessa', 'Mira. Doscientas páginas. Hotel, naviera, naves: tuyo. Deudas: tuyas. Todos los delitos desde 2019, con fecha cambiada: tuyos.'],
      ['Tessa', 'Y aquí, en la última, una orden de transferencia. Todo lo que vale algo sale de tus empresas y se va muy lejos. El cuatro de noviembre.'],
      [N, '¿Por qué ese día?'],
      [S, 'Porque se acuerda.'],
      ['Tessa', 'Te pusieron capo y te reíste, ¿no? Me lo contó Medrano. Pues en este papel capo significa «el que firma».']
    ],
    sets: ['grabacion', 'papeles_tessa']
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
          {cam: [1.0, 1.5, -3.2], look: [-.28, 1.24, -1.8], lens: 40, say: [9], move: [.12, 0, .3], do: {Chano: {pose: 'sitGive'}}},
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
  },
  H21: {
    at: {
      // Ella en bata, en el diván, antes de que sea de día. La puerta queda a la derecha.
      samira: {set: 'patio', hour: 5.7, stage: {te: false, puerta: 'abierta'},
        people: {[SM]: {as: 'SamiraBata', x: -1.6, z: -4.6, a: PI / 2 + .3, pose: 'crossed', eyes: S}, [S]: {x: 2.6, z: -.7, a: -.75, eyes: SM}},
        acts: {
          0: {wait: 1.2}, 1: {wait: 1.4, do: {[S]: {eyes: [-1, .2, -3]}}}, 2: {wait: 1.5}, 3: {wait: .9, do: {[S]: {eyes: SM}}},
          4: {wait: 2.6, do: {[SM]: {eyes: null, pose: 'down'}}}, 5: {wait: 1.5, do: {[SM]: {pose: 'rest', eyes: S}}}
        },
        shots: [
          {cam: [3.4, 4.6, -.6], look: [-.4, .5, -4], lens: 24, t: 3.6, move: [0, -.5, .5], hand: .1, set: {[S]: {x: 2.6, z: .1}}, do: {[S]: {walk: [[2.45, -1.05], [1.15, -2.0]], v: 1}}},
          {cam: [-2.7, 1.55, -5.5], look: [1.2, 1.25, -1.9], lens: 34, t: 2.6, hand: .15},
          // La muñeca desnuda.
          {cam: [.35, 1.0, -2.75], look: [.84, .84, -1.94], lens: 66, t: 2.6, move: [0, -.04, .1], hand: .15, set: {[S]: {x: 1.15, z: -2.05, a: -.85, pose: 'rest'}}},
          {on: SM, over: S, side: 1, lens: 46, say: [0], alt: [{from: [-20, 1.7, 0]}]},
          {on: S, from: [-18, 1.35, .02], lens: 60, say: [1]},
          {on: SM, from: [16, 1.2, .02], lens: 62, say: [2]},
          {on: S, over: SM, side: -1, lens: 54, say: [3], hold: .6, alt: [{from: [22, 1.4, 0]}]},
          {on: SM, from: [-14, 1.1, .02], lens: 66, lensTo: 76, say: [4], hand: .1},
          {cam: [1.75, 1.5, -7.2], look: [-.3, 1.1, -3.2], lens: 32, t: 2.4, do: {[SM]: {pose: 'rest', eyes: S, walk: [[-.35, -4.2]], v: .8}}},
          {cam: [-1.9, 1.5, -2.9], look: [.4, 1.3, -2.9], lens: 32, say: [5], follow: SM, do: {[SM]: {walk: [[.35, -3.4], [.8, -1.4], [2.3, -.9]], v: 1.05}, [S]: {face: SM, eyes: SM}}, fade: .9}
        ]},
      // La tumba, con el número: [0, .36, -5.96]. Detrás, el mar y España.
      colina: {set: 'cementerio', hour: 7.3, stage: {reverso: false, hoja: false},
        people: {[SM]: {as: 'SamiraPañuelo', x: -.2, z: 1.2, a: 0, eyes: null}, [S]: {x: 1.2, z: 2.2, a: 0, eyes: [0, .3, -5]}},
        things: {cerrada: {kind: 'cajaCerrada', held: SM, hide: true}, caja: {kind: 'cajaReloj', held: SM, hide: true}, detalle: {kind: 'cajaReloj', x: -.22, y: 1.02, z: -3.42, a: .12, hide: true}, reloj: {kind: 'relojDani', held: S, hide: true}, pagina: {kind: 'hojaSuelta', held: S, hide: true}},
        acts: {
          0: {wait: 1}, 1: {wait: 2.4}, 2: {wait: 1.6}, 3: {wait: 1.4, do: {[S]: {eyes: [0, .8, -40]}}}, 4: {wait: 1.2}, 5: {wait: 3.6},
          6: {wait: 1.6}, 7: {wait: 2.2, do: {[S]: {eyes: [-6, 1.6, -60]}}}, 8: {wait: 1}, 9: {wait: 1.4, do: {[S]: {eyes: SM, face: SM}}}, 10: {wait: 1.8, do: {[SM]: {eyes: S}}},
          11: {wait: .9}, 12: {wait: 1, do: {[SM]: {eyes: [.2, .4, -5.8]}}}, 13: {wait: 1.4}, 14: {wait: 1.6}
        },
        shots: [
          {cam: [-3.4, 3.1, 6.6], look: [1.6, .7, -7], lens: 24, t: 5, move: [.9, -.25, .5], hand: .1, open: .8, do: {[SM]: {walk: [[-.9, -3.45]], v: .75}, [S]: {walk: [[.45, -3.3]], v: .8}}},
          {cam: [1.5, .8, -8.4], look: [-.2, 1.25, -3], lens: 36, t: 3.6, hand: .15, set: {[SM]: {x: -.92, z: -3.2}, [S]: {x: .5, z: -2.9}}, do: {[SM]: {walk: [[-.92, -3.5]], v: .6, eyes: [0, .4, -5.9]}, [S]: {walk: [[.4, -3.3]], v: .6, eyes: [0, .4, -5.9]}}},
          {cam: [.12, .85, -4.5], look: [0, .36, -6], lens: 34, to: [.06, .62, -4.95], t: 3.8, hand: .08},
          {on: SM, from: [-24, 1.45, .02], lens: 50, say: [0], hand: .12},
          // La caja, y dentro el reloj parado a las cinco y diez.
          {cam: [-1.55, 1.6, -4.55], look: [-.3, 1.05, -3.3], lens: 38, t: 3, set: {[SM]: {x: -.75, z: -3.45, a: PI / 2 - .5, pose: 'hold', eyes: [-.3, 1.05, -3.4]}, [S]: {x: .35, z: -3.35, a: -PI / 2 + .3, eyes: [-.3, 1.05, -3.4]}}, things: {cerrada: {hide: false, held: SM}}, hand: .15},
          {on: S, from: [-16, 1.3, .02], lens: 62, t: 2.2, things: {cerrada: {hide: true}, caja: {hide: false, held: SM}}, sound: 'clink'},
          {cam: [-.2, 1.2, -3.3], look: [-.22, 1.035, -3.42], lens: 44, t: 3.6, things: {detalle: {hide: false}, caja: {hide: true}}, move: [0, -.01, .03], hand: .06},
          {cam: [0, 1.006, -2.075], look: [0, .998, -2.2], lens: 40, t: 4.2, stage: {reverso: true}, move: [0, 0, .012], hand: .05, things: {detalle: {hide: true}, reloj: {hide: false, held: S}}, set: {[S]: {pose: 'hold', eyes: [.1, 1.05, -3.45]}, [SM]: {pose: 'rest', eyes: S}}},
          {on: S, from: [20, 1.15, .02], lens: 64, stage: {reverso: false}, say: [1], hand: .1},
          {cam: [-2.4, 1.4, -5.3], look: [.1, 1.2, -3.2], lens: 40, say: [2, 3], hand: .12},
          {on: SM, over: S, side: 1, lens: 54, say: [4], alt: [{from: [18, 1.5, 0]}]},
          // Se arrodilla. Pone la mano en la tierra. Tarda en hablar.
          {cam: [3.6, 1.05, -3.1], look: [.3, .75, -5.1], lens: 36, t: 4.6, move: [-.3, -.05, 0], hand: .1, set: {[S]: {x: .7, z: -4.75, a: -PI / 2, pose: 'arrodillado', eyes: [0, .1, -4.9], face: null}, [SM]: {x: -1.0, z: -3.55, a: .5, eyes: S}}, things: {reloj: {hide: true}}},
          {cam: [-.62, .42, -4.35], look: [.25, .12, -4.95], lens: 48, t: 3, hand: .1},
          {cam: [-.8, .72, -5.5], look: [.25, .92, -4.78], lens: 50, say: [5], hand: .1},
          {cam: [1.7, .85, -5.7], look: [-.75, 1.3, -3.6], lens: 46, say: [6], hand: .12},
          {cam: [2.5, 1.0, -2.0], look: [-.7, .95, -8], lens: 32, say: [7], move: [.3, 0, .1], hand: .1},
          {on: SM, from: [20, 1.4, .02], lens: 66, say: [8]},
          {cam: [-.95, 1.2, -4.15], look: [.3, 1.0, -4.78], lens: 50, say: [9], set: {[S]: {pose: 'arrodilladoMira', eyes: SM, face: null}}, hand: .12},
          {on: SM, from: [-12, 1.35, .02], lens: 70, say: [10], hold: .8},
          {on: SM, from: [14, 1.1, .02], lens: 58, lensTo: 72, say: [11], hand: .1},
          {cam: [-.25, .5, -4.7], look: [.2, .32, -5.9], lens: 44, say: [12], move: [.05, 0, -.1], hand: .08},
          // Arranca la hoja, escribe, la dobla y la deja bajo una piedra.
          {cam: [-.55, 1.0, -5.25], look: [.7, .62, -4.75], lens: 42, t: 4.4, set: {[S]: {pose: 'escribe', eyes: [.45, .5, -4.75]}, [SM]: {eyes: S}}, things: {pagina: {hide: false, held: S}}, hand: .12},
          {cam: [-.42, .5, -4.35], look: [.08, .14, -4.75], lens: 46, t: 3.4, stage: {hoja: true}, things: {pagina: {hide: true}}, set: {[S]: {pose: 'arrodillado', eyes: [.05, .1, -4.75]}}, move: [.05, -.03, -.08], hand: .08},
          {on: SM, from: [-20, 1.3, .02], lens: 60, say: [13]},
          {cam: [-.75, .85, -5.3], look: [.28, .98, -4.78], lens: 56, say: [14], hold: 1.2, set: {[S]: {pose: 'arrodilladoMira', eyes: [0, .4, -5.9]}}},
          {cam: [2.6, 1.7, -.6], look: [-.4, .9, -9], lens: 28, to: [3.1, 2.5, .8], t: 5, hand: .08, fade: 1.2}
        ]}
    },
    // Costado de la lancha contra el muelle, con la proa al norte. El muelle está a 2,7 m del agua: ella se
    // agacha en el borde y él, de pie en la lancha, levanta la mano. `alto(x, y, z)`: altura absoluta.
    close: {at: {x: -128, z: 1236}, hour: 20.8, weather: 'poniente', noCar: true, crowd: false,
      boats: {lancha: {kind: 'lancha', x: -126.2, z: 1236, a: 0, sea: .3}},
      people: {[N]: {x: -128.5, z: 1236.6, a: PI / 2, pose: 'crossed', eyes: S}, [Q]: {as: 'QuirogaPaisano', x: -130, z: 1235, a: PI / 2, pose: 'pockets', eyes: S}, [S]: {on: 'lancha', x: -.1, z: .5, y: .26, a: -PI / 2, eyes: N}},
      things: {reloj: {kind: 'relojDani', held: S, hide: true}},
      acts: {0: {wait: 1.4}, 1: {wait: 1.2, do: {[S]: {eyes: Q}}}, 2: {wait: .8}, 3: {wait: 3}, 4: {wait: 1.8, do: {[S]: {eyes: [60, 1, 1500]}}}},
      shots: [
        {cam: alto(-119.5, 4.8, 1246), look: alto(-128, 2.7, 1236), lens: 30, t: 4.4, move: [.5, -.4, .6], hand: .15},
        {cam: alto(-125.4, 2.5, 1238.6), look: alto(-129.2, 4.0, 1235.8), lens: 36, t: 2.8, hand: .25},
        {on: Q, from: [16, 1.6, .02], lens: 56, t: 1.9, hand: .15},
        {on: S, from: [-16, 1.6, .02], lens: 56, t: 2, hand: .3, do: {[S]: {eyes: Q}}},
        {on: N, from: [18, 1.4, .02], lens: 54, say: [0], hand: .2},
        {on: S, from: [20, 1.75, .02], lens: 54, say: [1], hand: .25},
        {cam: alto(-127.9, 4.25, 1233.6), look: alto(-129.1, 4.1, 1236.4), lens: 38, say: [2], hand: .2},
        // La mano abierta, y dentro el reloj de Dani.
        {cam: alto(-124.9, 3.1, 1239.4), look: alto(-127.5, 2.45, 1236.5), lens: 34, t: 3.6, set: {[N]: {x: -128.1, z: 1236.5, y: 2.7, pose: 'agachada', eyes: [-127.3, 0, 1236.5]}, [S]: {x: -.62, z: .5, pose: 'alza', eyes: N}}, things: {reloj: {hide: false, held: S}}, hand: .2},
        {cam: alto(-126.95, 2.12, 1236.62), look: alto(-127.27, 1.77, 1236.33), lens: 52, t: 2.6, hand: .1},
        {on: N, from: [-14, 1.3, .02], lens: 60, t: 2.6, hand: .15},
        {on: N, from: [26, 1.15, .02], lens: 62, t: 3.6, set: {[N]: {pose: 'besaReloj', eyes: null}, [S]: {pose: 'rest'}}, things: {reloj: {held: N}}, hand: .15},
        {cam: alto(-125.6, 3.75, 1238.9), look: alto(-128.1, 3.35, 1236.4), lens: 40, say: [3], do: {[N]: {eyes: S}}, hand: .2},
        {on: S, from: [-20, 1.15, .02], lens: 64, say: [4], hold: 1, hand: .2},
        {cam: alto(-134.5, 5.2, 1231), look: alto(-126, 3, 1238), lens: 30, t: 4, to: alto(-135.4, 6.2, 1229.6), hand: .12, fade: 1.2}
      ]}
  },
  H22: {
    // Alrededor de la mesa: Nerea a la izquierda, Saúl a la derecha, Quiroga al fondo. El tablero está a .75
    // y el aparato en el medio. El lado de la puerta queda libre para la cámara. `cinta` y `mar`: ver canal16.
    open: {set: 'taller', hour: 22.1, stage: {motor: 'montado', casco: false, puerta: 'cerrada'}, cinta: [2, 32],
      people: {Nerea: {x: -1.56, z: -2.3, a: PI / 2, pose: 'sitTable', eyes: 'g1'}, Saúl: {x: .16, z: -2.3, a: -PI / 2, pose: 'sitTable', eyes: 'g1'}, Quiroga: {as: 'QuirogaPaisano', x: -.7, z: -3.06, a: PI, pose: 'sitTable', eyes: 'g1'}},
      things: {g1: {kind: 'grabadora', x: -.7, z: -2.36, y: .75, a: .1}, g2: {kind: 'grabadoraViva', x: -.7, z: -2.36, y: .75, a: .1, hide: true}, cabo: {kind: 'caboCorto', x: -.36, z: -2.08, y: .75, a: .5}, libreta: {kind: 'libreta', x: -.3, z: -2.6, y: .75, a: -1.3}, taza: {kind: 'taza', x: -1.12, z: -2.0, y: .75, a: 2}, carpeta: {kind: 'carpeta', x: -.98, z: -2.66, y: .75, a: .2, hide: true}},
      acts: {
        0: {wait: 2.4, do: {Quiroga: {eyes: 'g1'}}}, 1: {wait: 2.2},
        2: {wait: 2.6, mar: .45}, 3: {wait: 1.4, mar: .4, do: {Nerea: {pose: 'sitAgarra'}, Quiroga: {eyes: [-.7, .72, -2.0]}}}, 4: {wait: .7, mar: .45}, 5: {wait: .4, mar: .4}, 6: {wait: .6, mar: .4}, 7: {wait: .5, mar: .4}, 8: {wait: .9, mar: .5, do: {Saúl: {eyes: 'g2'}}}, 9: {wait: 2.2, mar: 1}, 10: {wait: .5, mar: .5}, 11: {wait: 1.6, mar: .4}, 12: {wait: 1.7, mar: .45},
        13: {wait: .4, mar: .45}, 14: {wait: .5, mar: .4}, 15: {wait: .6, mar: .4}, 16: {wait: .5, mar: .4},
        17: {wait: 1.4, mar: .7}, 18: {wait: .9, mar: .65}, 19: {wait: 1.3, mar: .7}, 20: {wait: 1.8, mar: .75}, 21: {wait: .7, mar: .6}, 22: {wait: 1, mar: .6, do: {Nerea: {eyes: 'g2'}}}, 23: {wait: .5, mar: .55}, 24: {wait: 1.6, mar: .65}, 25: {wait: 1.1, mar: .6}, 26: {wait: 1.5, mar: .6}, 27: {wait: .9, mar: .6}, 28: {wait: 1.3, mar: .7}, 29: {wait: 1.8, mar: .75}, 30: {wait: 1.8, mar: .65}, 31: {wait: 1.4, mar: .75}, 32: {wait: .9, mar: .8},
        33: {wait: 1.5, do: {Quiroga: {eyes: [-.7, .75, -2.1]}}}, 34: {wait: 1.2, do: {Quiroga: {eyes: 'g1'}}}, 35: {wait: 1.6, do: {Quiroga: {eyes: S}}},
        36: {wait: 1.2}, 37: {wait: 1.9, do: {Nerea: {eyes: S}}}, 38: {wait: 1.4, do: {Saúl: {eyes: [-1, 1.02, -2.2]}}}, 39: {wait: 3.6, do: {Nerea: {eyes: S}}}, 40: {wait: 1.7, do: {Saúl: {eyes: N}}}, 41: {wait: 1.8}, 42: {wait: 1.6, do: {Quiroga: {eyes: N}}}, 43: {wait: 1, do: {Quiroga: {eyes: S}}}
      },
      shots: [
        // Nadie se decide.
        {cam: [3.4, 2.5, -1.0], look: [-1.1, .95, -3.2], lens: 24, t: 6, title: true, wait: 2, move: [-.5, -.35, .7], hand: .12},
        {cam: [-.35, 1.12, -1.75], look: [-.7, .77, -2.4], lens: 46, t: 3.4, move: [-.08, 0, .1], hand: .12},
        {on: 'Quiroga', from: [16, 1.25, .04], lens: 50, say: [0]},
        {on: S, from: [-14, 1.15, .02], lens: 56, t: 2.2},
        {on: N, from: [12, 1.1, .02], lens: 58, say: [1], hold: .5},
        {cam: [-.98, 1.0, -2.02], look: [-.7, .77, -2.4], lens: 52, t: 2.8, hand: .15, do: {Quiroga: {pose: 'sitPulsa', eyes: 'g1'}}},
        {cam: [-.62, .96, -1.95], look: [-.7, .765, -2.37], lens: 66, t: 2.4, mar: .4, things: {g1: {hide: true}, g2: {hide: false}}, do: {Quiroga: {pose: 'sitTable'}}, hand: .1},
        // La voz.
        {cam: [-.7, 1.42, -.35], look: [-.7, .98, -2.6], lens: 34, say: [2], move: [0, -.08, .45], hand: .1},
        {on: N, from: [-16, 1.1, .02], lens: 64, t: 2.4, mar: .4, do: {Nerea: {eyes: 'g2'}}},
        {cam: [-.6, .98, -2.0], look: [-1.18, .78, -2.3], lens: 56, say: [3], hand: .1},
        {on: S, from: [10, 1.25, .02], lens: 54, lensTo: 66, say: [4], hand: .1},
        {on: 'Quiroga', from: [-18, 1.1, .02], lens: 62, say: [5]},
        // El motor está ahí mismo, limpio.
        {cam: [-1.9, 1.25, -5.0], look: [-2.9, .9, -7.5], lens: 38, lensTo: 52, say: [6], move: [-.15, 0, .5], hand: .1},
        {on: N, from: [30, 1.1, .02], lens: 62, say: [7], do: {Nerea: {eyes: [-2.9, .9, -7.5]}}},
        {cam: [.75, 1.3, -1.1], look: [-.85, .98, -2.5], lens: 40, say: [8], move: [-.25, -.05, .15], hand: .12},
        {on: S, from: [-8, 1.0, .02], lens: 70, lensTo: 84, say: [9], hold: 1.2, hand: .08},
        {cam: [-.7, 1.18, -2.02], look: [-.7, .77, -2.37], lens: 50, lensTo: 62, say: [10], hand: .08},
        {on: N, from: [-6, 1.0, .02], lens: 74, say: [11], do: {Nerea: {eyes: 'g2'}}, hand: .08},
        {cam: [-2.7, 1.3, -1.35], look: [-.55, 1.0, -2.55], lens: 38, say: [12], move: [.25, 0, .1], hand: .1},
        {on: 'Quiroga', from: [8, 1.0, .02], lens: 66, lensTo: 78, say: [13], do: {Quiroga: {eyes: [-.7, .74, -2.2]}}, hand: .08},
        {on: S, from: [22, 1.1, .02], lens: 60, say: [14]},
        {cam: [-.2, 1.5, -4.2], look: [-.75, .95, -2.2], lens: 36, say: [15], move: [-.2, 0, .1], hand: .1},
        {on: N, over: S, side: -1, lens: 56, say: [16], alt: [{from: [-14, 1.2, .02]}]},
        // Un corte en la cinta; ha pasado un rato.
        {cam: [-.52, .92, -2.14], look: [-.7, .765, -2.38], lens: 70, t: 2.6, mar: .75, open: .5, hand: .08},
        {cam: [-.7, 2.9, -2.2], look: [-.7, .7, -2.42], lens: 30, say: [17], move: [0, -.3, 0], hand: .06},
        {on: 'Quiroga', from: [-10, .95, .02], lens: 74, say: [18], hand: .08},
        {on: S, from: [-20, 1.0, .02], lens: 66, say: [19], do: {Saúl: {eyes: 'g2', pose: 'sitAgarra'}}, hand: .08},
        {on: N, from: [18, 1.0, .02], lens: 68, say: [20], hand: .08},
        {cam: [.9, 1.12, -3.3], look: [-.9, .98, -2.4], lens: 42, say: [21], hand: .1},
        {on: N, from: [-4, .95, .02], lens: 70, lensTo: 86, say: [22], hold: .4, hand: .06},
        // Se dobla sobre la mesa sin hacer ruido.
        {cam: [-2.35, 1.3, -5.7], look: [-1.3, 1.0, -2.5], lens: 36, say: [23], move: [.1, 0, .35], do: {Nerea: {pose: 'sitDobla', eyes: null}}, hand: .1},
        {cam: [-.55, 1.02, -1.55], look: [-1.22, .9, -2.3], lens: 52, t: 3.2, mar: .6, hand: .08},
        {on: S, from: [36, 1.1, .02], lens: 58, say: [24], hand: .08},
        {on: S, from: [-4, .95, .02], lens: 68, lensTo: 80, say: [25], do: {Saúl: {pose: 'sitTable', eyes: 'g2'}}, hand: .06},
        {cam: [-.55, 1.0, -2.85], look: [.1, 1.1, -2.3], lens: 56, lensTo: 68, say: [26], do: {Saúl: {pose: 'sitCara', eyes: null}}, hand: .06},
        // La libreta, en la mesa, junto a sus codos.
        {cam: [-.62, 1.0, -2.3], look: [-.27, .78, -2.58], lens: 48, lensTo: 58, say: [27], move: [.06, 0, .04], hand: .06},
        {cam: [-.58, .98, -1.72], look: [-.36, .77, -2.08], lens: 54, say: [28], hand: .06},
        {cam: [-.7, 1.35, -.6], look: [-.7, 1.0, -2.5], lens: 40, say: [29], hand: .08},
        {on: 'Quiroga', from: [6, .92, .02], lens: 76, lensTo: 88, say: [30], do: {Quiroga: {eyes: 'g2', pose: 'sitAgarra'}}, hand: .05},
        {cam: [-.86, 1.0, -2.05], look: [-.7, .77, -2.38], lens: 60, lensTo: 74, say: [31], hand: .05},
        {on: 'Quiroga', from: [-14, .95, .02], lens: 78, say: [32], hold: .5, hand: .05},
        // Mucho rato de ruido.
        {cam: [-.7, 1.6, .1 - .7], look: [-.7, .95, -2.55], lens: 38, lensTo: 48, t: 5.5, mar: 1, hand: .05},
        {on: N, from: [0, 1.25, -.2], lens: 58, t: 3.6, mar: .95, hand: .05},
        {on: S, from: [14, 1.1, -.04], lens: 62, t: 3.6, mar: 1, hand: .05},
        {cam: [-.95, .98, -2.0], look: [-.7, .77, -2.4], lens: 58, t: 2.6, mar: .9, do: {Quiroga: {pose: 'sitPulsa', eyes: 'g2'}}, hand: .08},
        {cam: [-.95, .98, -2.0], look: [-.7, .77, -2.4], lens: 58, t: 1.8, agua: true, things: {g2: {hide: true}, g1: {hide: false}}, hand: .08},
        // El agua del muelle, al otro lado de la puerta.
        {cam: [-3.4, 1.5, 3.4], look: [2.5, .1, 12], lens: 30, t: 4.2, agua: true, move: [.3, 0, 0], hand: .1},
        {cam: [2.6, 1.9, -5.9], look: [-.7, .9, -2.4], lens: 30, t: 3.6, agua: true, do: {Quiroga: {pose: 'sitTable'}}, hand: .08},
        {on: 'Quiroga', from: [12, 1.15, .02], lens: 56, lensTo: 66, say: [33], hand: .08},
        {cam: [-1.05, 1.25, -1.2], look: [-.55, 1.05, -2.8], lens: 46, say: [34], move: [.12, 0, .12], hand: .08},
        {on: 'Quiroga', from: [-20, 1.0, .02], lens: 68, say: [35], hold: 1, hand: .06},
        {on: S, from: [-12, 1.1, .02], lens: 58, t: 3.6, do: {Saúl: {pose: 'sitGive', eyes: [-.9, 1.02, -2.2]}}, hand: .06},
        // La mano por encima de la mesa.
        {cam: [-.62, 1.38, -.7], look: [-.62, .92, -2.3], lens: 38, t: 4, set: {Nerea: {x: -1.42, z: -2.36, a: PI / 2, eyes: S}}, do: {Nerea: {pose: 'sitMano'}}, hand: .08},
        {cam: [-.74, 1.2, -1.35], look: [-.74, .86, -2.35], lens: 44, t: 3, do: {Saúl: {pose: 'sitRetira'}}, hand: .08},
        {on: S, from: [8, 1.0, .02], lens: 64, say: [36], do: {Saúl: {eyes: [-1, 1.0, -2.0]}}, hand: .06},
        {on: N, from: [-10, 1.0, .02], lens: 62, say: [37], set: {Nerea: {x: -1.56, z: -2.3, a: PI / 2, pose: 'sitTable', eyes: S}}},
        {on: S, from: [-10, .95, .02], lens: 66, lensTo: 80, say: [38], hold: .6, hand: .05},
        {on: N, from: [6, .95, .02], lens: 72, t: 4, hand: .05},
        {on: N, over: S, side: 1, lens: 54, say: [39], hold: .8, alt: [{from: [16, 1.05, .02]}], hand: .08},
        {on: S, from: [20, 1.0, .02], lens: 66, say: [40], hold: .5},
        {on: N, from: [-18, 1.1, .02], lens: 58, say: [41]},
        {on: 'Quiroga', from: [14, 1.2, .04], lens: 48, say: [42]},
        {cam: [-1.3, 1.2, -1.75], look: [-.8, .82, -2.7], lens: 46, t: 2.4, things: {carpeta: {hide: false}}, do: {Quiroga: {pose: 'sitGive', eyes: 'carpeta'}, Nerea: {eyes: 'carpeta'}, Saúl: {eyes: 'carpeta'}}, sound: 'thud', hand: .1},
        {on: 'Quiroga', over: S, side: -1, lens: 50, say: [43], alt: [{from: [-14, 1.1, .02]}], hold: .6},
        {cam: [-.7, 2.0, .1 - .5], look: [-.7, .9, -2.5], lens: 32, t: 4, do: {Saúl: {eyes: N}, Nerea: {eyes: S}}, move: [0, .2, -.2], hand: .08, fade: 1.2}
      ]},
    at: {
      // La oficina a medio vaciar. Tessa, en el pasillo, detrás de la planta.
      oficina: {set: 'oficinaGib', hour: 23.7, stage: {papeles: 'monton', estor: true, luz: false, cajon: true},
        people: {Matón: {x: -1.55, z: -1.7, a: -PI / 2, pose: 'work', eyes: [-2.2, 1.2, -1.8]}, Recadero: {x: .75, z: -1.9, a: -.6, pose: 'carry', eyes: 'Matón'}, Tessa: {x: -2.75, z: .8, a: PI / 2, pose: 'abrazaBolso', eyes: [-1, 1.3, -.4]}, Saúl: {x: -4.2, z: 1.0, a: PI / 2, pose: 'rest', eyes: 'Tessa', hide: true}, Nerea: {x: -4.25, z: .75, a: PI / 2, pose: 'rest', eyes: 'Tessa', hide: true}},
        things: {bolso: {kind: 'bolsoLleno', held: 'Tessa', drop: .24}, grapa: {kind: 'grapadora', x: -.1, z: -2.3, y: .75, hide: true}, c1: {kind: 'caja', x: 1.2, z: -.9, y: 0, a: .2}, c2: {kind: 'caja', x: 1.75, z: 1.1, y: 0, a: 1.4}, c3: {kind: 'caja', x: .6, z: -1.1, y: 0, a: -.3}, h1: {kind: 'hoja', x: -.6, z: -1.2, y: .002, a: .7}, h2: {kind: 'hoja', x: .15, z: -.8, y: .002, a: 2}, h3: {kind: 'hoja', x: -1.2, z: -.7, y: .002, a: -.4}},
        acts: {0: {wait: .8}, 1: {wait: .5, do: {Recadero: {pose: 'hips'}}}, 2: {wait: .4, do: {Matón: {face: 'Recadero', eyes: 'Recadero', pose: 'point'}}}, 3: {wait: .9}, 4: {wait: .6}, 5: {wait: 1}, 6: {wait: .3}, 7: {wait: .6}, 8: {wait: .3}, 9: {wait: .4}, 10: {wait: .5}, 11: {wait: .2}},
        shots: [
          {cam: [-1.6, 1.75, 1.7], look: [-.1, .95, -2.2], lens: 26, t: 4, move: [.3, -.1, .1], hand: .3},
          {cam: [-.9, 1.3, -3.6], look: [-1.75, 1.32, -1.7], lens: 38, say: [0]},
          {on: 'Recadero', from: [14, 1.6, .02], lens: 48, say: [1]},
          {on: 'Matón', over: 'Recadero', side: 1, lens: 46, say: [2], alt: [{from: [20, 1.6, .02]}]},
          {cam: [-1.3, 1.45, 1.6], look: [-2.8, 1.2, .8], lens: 40, t: 3, do: {Tessa: {eyes: [-1.2, 1.4, -.5]}, Recadero: {eyes: null, walk: [[1.75, -.9], [1.75, .8]], v: .8}}, hand: .4},
          {cam: [-1.75, 1.6, .45], look: [-3.8, 1.3, .95], lens: 34, t: 2.4, set: {Saúl: {x: -4.05, z: 1.2, a: PI / 2 - .2, hide: false}, Nerea: {x: -4.15, z: .5, a: PI / 2 + .2, hide: false}}, do: {Tessa: {pose: 'aim', face: S, eyes: S}}, things: {bolso: {x: -2.75, z: .5, y: .17}, grapa: {hide: false, held: 'Tessa'}}, sound: 'thud', hand: .5},
          {cam: [-3.9, 1.5, .84], look: [-2.75, 1.36, .8], lens: 42, say: [3]},
          {on: S, from: [22, 1.0, .02], lens: 48, say: [4]},
          {cam: [-3.85, 1.45, .95], look: [-2.75, 1.47, .8], lens: 52, say: [5]},
          {on: N, from: [-16, 1.2, .02], lens: 48, say: [6], do: {Saúl: {pose: 'rest'}}},
          {cam: [-3.95, 1.5, 1.0], look: [-2.75, 1.3, .8], lens: 40, say: [7], do: {Tessa: {pose: 'abrazaBolso', eyes: N}}, things: {grapa: {hide: true}, bolso: {held: 'Tessa', drop: .24}}},
          {on: S, from: [24, .95, .02], lens: 48, say: [8]},
          {cam: [-2.8, 1.5, 1.6], look: [1.6, 1.3, .7], lens: 30, say: [9], set: {Recadero: {x: 1.7, z: .7, a: -PI / 2, pose: 'point', eyes: 'Tessa'}}, do: {Tessa: {face: 'Recadero', eyes: 'Recadero'}}, hand: .6},
          {cam: [-1.35, 1.5, .95], look: [-2.75, 1.36, .8], lens: 44, say: [10]},
          {cam: [-1.5, 1.6, 1.4], look: [-3.9, 1.2, .8], lens: 30, say: [11], do: {Tessa: {face: null, walk: [[-4.5, .95]], v: 2.6}, Nerea: {face: 'Tessa', eyes: 'Tessa', pose: 'reach'}, Saúl: {eyes: 'Recadero'}}, hand: .8}
        ]}
    },
    close: {set: 'cabina', hour: .4, stage: {coche: true, marcha: 13, fuera: 'calle'},
      people: {Saúl: {x: -.4, z: 0, a: 0, pose: 'sitDrive', eyes: [-.2, 1.1, -8]}, Nerea: {x: .4, z: 0, a: 0, pose: 'sit', eyes: [.2, 1.1, -8]}, Tessa: {x: .1, z: 1.05, a: 0, pose: 'sitAbraza', eyes: [0, 1.1, -8]}},
      things: {bolso: {kind: 'bolsoLleno', held: 'Tessa', drop: .22}, zapato: {kind: 'zapatoTessa', x: -.36, z: .98, y: .46, a: .7}, papel: {kind: 'papelTessa', x: .1, z: .72, y: .8, hide: true}, grapa: {kind: 'grapadora', x: .42, z: .92, y: .46, a: 1.1, hide: true}},
      acts: {
        0: {wait: 1.8}, 1: {wait: .9, do: {Nerea: {eyes: 'Tessa'}}}, 2: {wait: .5}, 3: {wait: 1, do: {Tessa: {eyes: S}}}, 4: {wait: .7}, 5: {wait: .6}, 6: {wait: 1.2, do: {Tessa: {pose: 'sitGive', eyes: 'papel'}}, things: {papel: {hide: false, held: 'Tessa'}}}, 7: {wait: .7}, 8: {wait: 2.2, do: {Nerea: {eyes: S}, Saúl: {eyes: N}}}, 9: {wait: 1.2, do: {Saúl: {eyes: [-.2, 1.1, -8]}}}, 10: {wait: 1.4, do: {Tessa: {eyes: S}}}
      },
      shots: [
        {cam: [0, 1.38, -1.8], look: [0, 1.1, .3], lens: 28, t: 4, move: [0, 0, .12], hand: .5},
        {cam: [-.1, 1.0, .72], look: [-.36, .5, .98], lens: 34, t: 2.2, hand: .5},
        {on: 'Tessa', from: [-12, .72, .02], lens: 34, say: [0]},
        {cam: [1.45, 1.25, -.4], look: [-.2, 1.13, .35], lens: 34, say: [1]},
        {on: 'Tessa', from: [14, .85, .02], lens: 42, say: [2]},
        {cam: [-1.45, 1.25, -.45], look: [.1, 1.13, .5], lens: 34, say: [3]},
        {on: S, from: [-20, 1.1, .02], lens: 50, say: [4]},
        {on: 'Tessa', from: [-8, .8, .02], lens: 46, say: [5]},
        {cam: [.05, 1.42, .42], look: [.12, .86, .74], lens: 30, say: [6], hand: .5, alt: [{cam: [0, 1.35, -.2]}]},
        {cam: [.62, 1.3, -1.35], look: [.02, 1.1, .8], lens: 38, say: [7], move: [-.12, 0, .1]},
        {cam: [0, 1.32, -1.5], look: [0, 1.13, 0], lens: 34, t: 2.4, do: {Nerea: {eyes: S}, Saúl: {eyes: N}}},
        {on: N, from: [22, 1.1, .02], lens: 50, say: [8]},
        {on: S, from: [-14, 1.0, .02], lens: 58, lensTo: 68, say: [9], hold: .9},
        {on: 'Tessa', from: [6, .85, .02], lens: 46, say: [10], hold: .8},
        {cam: [0, 1.3, .72], look: [0, 1.08, -2.4], lens: 28, t: 3.8, do: {Tessa: {hide: true}, Nerea: {eyes: [.2, 1.1, -8]}}, things: {bolso: {hide: true}, papel: {hide: true}}, hand: .5, fade: 1.2}
      ]}
  }
};
