// Acto III, H17 a H19: misiones y cinemáticas. El guion está en docs/historia/acto3.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS} from './comun.js';

const {PI} = Math, S = 'Saúl', N = 'Nerea', G = 'Grillo', T = 'Toñi', CH = 'Chano', E = 'Encarna', Q = 'Quiroga', M = 'Medrano', QU = 'Quini';

// El coche de Toñi, aparcado y ardiendo en la calle de la Trucha.
const FUEGO = {kind: 'hatchback', x: -291, z: 2887.1, a: 3.81, from: 'fuego', to: 'sube'}, SETO = {x: -298.5, z: 2887.8, a: PI / 2};

// H18: la lancha de Chano, la flota con flores, el muelle de El Saladillo y la huida de Quini.
const GALA = {x: -126, z: 1196, a: PI, gala: true, from: 'barco', to: 'tierra'};
const FLOTA = {from: 'barco', to: 'procesion', boats: [
  ['pesquero', 178, 1180, PI / 2, 0x2f6fae, ['FiestaPatron'], true], ['pesquero', 146, 1174, PI / 2, 0x3f7a52, ['FiestaBenitez']], ['lancha', 116, 1168, PI / 2, 0xd8a62a, ['FiestaPaqui']], ['pesquero', 84, 1160, PI / 2, 0xb3473a, ['FiestaMontero']]]};
const RUTA = [[180, 1180], [232, 1228], [300, 1290], [375, 1235], [480, 1180], [620, 1190], [760, 1180]];
const VUELTA = {from: 'corre', to: 'caza', boats: [
  ['pesquero', 1010, 1150, -PI / 2, 0x2f6fae, ['FiestaPatron'], true], ['pesquero', 830, 1160, -PI / 2, 0x3f7a52, ['FiestaBenitez']], ['lancha', 640, 1165, -PI / 2, 0xd8a62a, ['FiestaPaqui']], ['pesquero', 440, 1200, -PI / 2, 0xb3473a, ['FiestaMontero']]]};
const HUIDA = {x: -79, z: 1213, a: 0, from: 'corre', to: 'caza'}, OTRA = {name: 'otra', x: -90, z: 1215, a: 0, from: 'corre', to: 'caza'};
// H19: la lancha de Saúl y la de Grillo en la orilla de La Atunara.
const SUYA = {type: 'semirrigida', x: 9329, z: -4622, a: PI / 2, from: 'costa', to: 'foco'}, GRILLA = {x: 9330, z: -4606, a: PI / 2, from: 'costa', to: 'playa'}, GC = 'GrilloChaleco';
const VECINOS = [['FiestaMontero', -141, 1226, -.4], ['FiestaPaqui', -146.5, 1218.5, .5], ['Tendero', -139.5, 1211.5, -.8], ['FiestaBenitez', -148.5, 1207, 1.2], ['Señora', -142.6, 1202.4, 2.6]];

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
      {id: 'volver', type: 'drive', save: true, calm: true, x: -141, z: 1289, r: 14, text: 'Vuelve al taller', chat: [
        [12, [[N, 'Avería de motor. Tres palabras. Once años.']]],
        [50, [[N, '¿Alguien lo miró? Yo lo miré. Lo miré para taparlo.']]],
        [88, [[N, 'Lo monté con diecisiete años. Me ayudaba él a sujetar la linterna, y la sujetaba fatal.']]]
      ]},
      {id: 'motor', type: 'desmontar', save: true, calm: true, hour: 3.3, x: -137, z: 1290, r: 6, enter: 'Entrar en el taller', text0: 'Entra en el taller', text1: 'Quita la lona del motor', text: 'Desmonta el motor, pieza a pieza', text2: 'Mira lo que hay en la sábana',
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
  },
  {
    id: 'H18', title: 'La Virgen del Carmen', player: 'saul', giver: CH, via: 'persona',
    start: SITIOS.carmen, hour: 17.4, weather: 'despejado', rate: .1,
    home: {x: -500, z: -300}, eve: '16 de julio',
    hail: [[CH, 'Saúl, hijo. ¿Tú has visto qué hora es?'], [S, 'Las cinco y diez.'], [CH, 'Pues súbete a casa, que hoy te hago yo el nudo. Hoy no se llega tarde.']],
    traje: true,
    intro: [
      [CH, '¿Tampoco esto te sale?'],
      [S, 'Es un cabo con más tela.'],
      [CH, 'Cabo. Hace meses que no te lo oigo.'],
      [CH, 'Hoy lo digo. Delante de todos. Me voy, Saúl.'],
      [S, '¿Adónde?'],
      [CH, 'A mi casa. A arreglar relojes. Tengo sesenta y un años, la rodilla hecha polvo y nadie que me espere, y no me importaría que alguien me esperara. He pensado mucho a quién se lo dejo.'],
      [S, 'Yo no sé hacer lo que hace usted.'],
      [CH, 'Tú lo haces mejor. Yo nunca he devuelto a los tres.'],
      [CH, 'Está todo aquí. El hotel, la naviera, las naves. Gonzalo lo ha puesto a tu nombre. No es un regalo, es para que nadie te lo pueda quitar cuando yo no esté.'],
      [S, '¿Puedo leerlo antes?'],
      [CH, 'Claro. Son doscientas páginas. Nos esperan a las seis.'],
      [CH, 'Como tú veas, hijo.']
    ],
    fail: [],
    steps: [
      {id: 'coche', type: 'steal', spawnAt: 200, text: 'Coge el coche', vehicle: {kind: 'saloon', paint: 0x15181c, x: -500, z: -250, a: 1.2, loose: true}, say: [[CH, 'Conduce tú. Hoy me llevas tú a mí.']]},
      {id: 'ir', type: 'drive', x: -141, z: 1289, r: 15, text: 'Lleva a Chano al muelle de El Saladillo', chat: [
        [5, [[S, '¿Y Medrano sabe que se va?'], [CH, 'Gonzalo sabe lo que le hace falta para sonreír.']]],
        [26, [[CH, 'Cuando te den la mano, aprieta tú primero. Y no mires al suelo, que no se te ha caído nada.']]],
        [50, [[S, '¿Y usted qué va a hacer por las mañanas?'], [CH, 'Tengo once relojes parados. Con uno al mes, me da para casi un año.']]],
        [78, [[CH, 'De chico, el día del Carmen mi madre me ponía zapatos. El único del año.'], [S, 'A mí, la mía, colonia.']]]
      ]},
      {id: 'barco', type: 'gala', save: true, berth: GALA, fleet: FLOTA, verb: 'Subir al barco de Chano', text: 'Sube al barco de Chano',
        say: [[CH, 'Mírala. Ochenta claveles me han cobrado. Y el nudo del amarre, que lo haga alguien que sepa.'], [S, 'Eso sí me sale.']]},
      {id: 'procesion', type: 'procesion', boat: {name: 'barco', ...GALA}, fleet: FLOTA, path: RUTA, v: 5.4, text: 'Ve en la procesión, detrás del último barco', join: 'Ponte detrás del último barco de la procesión', lost: 'La procesión ha seguido sin vosotros',
        bell: {x: 232, z: 1228, r: 46, verb: 'Tocar la bocina a la Virgen', say: [[CH, 'Así. Que se entere de quién viene detrás.']]},
        throw: {x: 625, z: 1192, r: 60, verb: 'Echar el ramo al agua', say: [[S, 'Por los que no han vuelto.'], [CH, 'Por los que no han vuelto.']]},
        bump: [[CH, 'Con cuidado, hijo, que llevan a la Virgen.'], [S, 'Perdón. Perdón, ha sido la ola.'], [CH, 'Otra así y nos excomulgan.']],
        say: [[CH, 'La Virgen va delante. Nosotros, detrás del último, sin empujar.']],
        chat: [
          [16, [[S, 'Aquel es el barco de Montero. Mi padre salía con él a la sardina.'], [CH, 'Salúdalo.'], [S, 'Ya lo he saludado.']]],
          [44, [[CH, '¿Te has fijado? Van todos despacio, y nadie les ha dicho que vayan despacio.'], [S, 'Es que van juntos.']]],
          [74, [[S, 'Mi hermano la llevaba a hombros. A la Virgen, desde la iglesia hasta la playa.'], [CH, 'Lo sé. Era alto.']]],
          [104, [[CH, '¿Qué viento hace?'], [S, 'Poniente. Flojo. Creo.'], [CH, 'Antes no decías «creo».']]]
        ]},
      {id: 'tierra', type: 'cut', title: 'Al caer la tarde', below: 'Muelle de El Saladillo', hour: 19.9, x: -139.5, z: 1234, a: 0},
      {id: 'saludos', type: 'saludosMuelle', save: true, text: 'Recorre el muelle y saluda a la gente',
        say: [[CH, 'Ve tú delante. Es tu fiesta. Saluda, que te vean.']],
        people: [
          {who: 'FiestaMontero', name: 'Montero', say: [[S, 'Montero. Qué bonito llevabais el barco.']]},
          {who: 'FiestaPaqui', name: 'Paqui', say: [[S, 'Buenas tardes, Paqui. ¿Y los niños?']]},
          {who: 'Tendero', name: 'Paco', say: [[S, '¡Paco! ¿Este año no hay melones?']]},
          {who: 'FiestaBenitez', name: 'Benítez', say: [[S, 'Benítez, ¿qué? ¿Cómo va el muelle?']]},
          {who: 'Señora', name: 'la peluquera', say: [[S, 'Al final me corté los rizos. Ya ve.']]}
        ]},
      {id: 'busca', type: 'goto', on: 'foot', x: -138.3, z: 1198.4, r: 2.6, text: 'Acércate a Nerea', say: [[S, 'Nerea. Ha venido Nerea.']]},
      {id: 'nerea', type: 'talk', text: 'Habla con Nerea', say: [
        [N, 'Necesito cinco minutos.'],
        [S, 'Nere. Has venido. ¿Has visto el barco? Quiero que lo lleves tú, el mantenimiento, todo, te pago lo que…'],
        [N, 'Saúl, he abierto el motor.'],
        [N, 'Está perfecto. No se averió. Está apagado y falta la llave. Alguien lo apagó y se la llevó.'],
        [S, 'Ya te dije que no había sido el motor.'],
        [N, 'Me dijiste que fue Cotán, que lo dejó allí. Pero Dani tenía el barco. Tenía el motor bien. ¿Por qué se iba a quedar quieto esperando, con ese mar? ¿Quién le quitó la llave?'],
        [S, 'Cotán.'],
        [N, '¿Te lo dijo Cotán?'],
        [S, 'Cotán está muerto. Ya está. ¿Por qué no lo dejas?'],
        [N, '¿Y tú por qué no preguntas?'],
        [M, '¡Que te están buscando para el brindis, figura!'],
        [S, 'Hoy no, Nere. Mañana. Te llamo mañana.'],
        [N, 'Casi le queman la casa a Toñi.'],
        [S, 'Llegué tarde.'],
        [N, 'Ya sé que llegaste tarde. Yo estaba allí. Te tuve a tres metros.'],
        [N, 'Y no quise que me vieras.'],
        [CH, 'Buenas tardes a todos. Voy a ser breve, que tengo al lado a un muchacho que se pone malo si hay más de cuatro mirándolo.'],
        [CH, 'Cuando lo conocí, su hermano le llamaba Cabo. Yo le voy a cambiar una letra.'],
        ['Hombre', '¡Capo!'],
        ['Tendero', '¡Capo!'],
        ['Señora', '¡Capo!']
      ]},
      {id: 'derribar', type: 'derribar', save: true, calm: true, at: [-144.3, 1181.2, -PI / 2], who: CH, as: 'ChanoGala', gun: {who: QU, as: 'QuiniCamarero'}, seconds: 4.5, verb: 'Tirar a Chano al suelo', text: '¡El camarero tiene una pistola! Tira a Chano al suelo', after: '¡Que se escapa!', why: 'No has llegado a tiempo a Chano',
        say: [[S, '¡Al suelo!']], out: [[-139, 1190], [-137.5, 1200]]},
      {id: 'corre', type: 'corre', who: QU, boat: HUIDA, mine: OTRA, text: 'Corre detrás de Quini', gone: 'Quini se ha perdido entre la gente',
        path: [[-138, 1200], [-136, 1240], [-136, 1284], [-104.5, 1290], [-81, 1302], [-83, 1260], [-83, 1221]],
        say: [[M, '¡Es Quini! ¡Es el Quini!'], [CH, 'Ve tú, Saúl. Tú solo.']], chat: [[8, [[S, '¡Quini! ¡Párate!']]]]},
      {id: 'zarpa', type: 'gala', save: true, berth: OTRA, verb: 'Saltar a la lancha', text: 'Coge la lancha del pantalán', say: [[S, 'Ha cogido una lancha. Tiene que haber otra.']]},
      {id: 'caza', type: 'caza', as: 'QuiniCamarero', boat: HUIDA, mine: OTRA, fleet: VUELTA, back: [[620, 1170], [480, 1186], [375, 1236], [300, 1291], [232, 1229], [170, 1182], [60, 1156]],
        path: [[-79, 1200], [-20, 1186], [60, 1182], [170, 1190], [232, 1228], [300, 1292], [375, 1237], [480, 1185], [620, 1130], [780, 1190], [940, 1120], [1120, 1175], [1330, 1130], [1560, 1160], [1660, 1080], [1660, 940]],
        text: 'Persigue a Quini por la bahía, entre los barcos con flores', gone: 'Quini se ha escapado por la bahía', verb: 'Engancharte a su lancha',
        bump: [['Hombre', '¡Que llevamos a la Virgen, animal!'], [S, '¡Aparta! ¡Aparta!'], ['Señora', '¡Barea! ¡Qué vergüenza!']],
        near: [[[S, '¡Para el motor, Quini!']], [[QU, '¡Déjame! ¡Vuélvete a tu fiesta!']], [[S, '¡Ahí fuera no hay nada!']]],
        stop: [[S, 'Se le ha calado. Ya está.']]}
    ],
    cast: [
      {who: CH, as: 'ChanoGala', x: -503, z: -259, a: 1, from: 'coche', to: 'coche'},
      {who: CH, as: 'ChanoGala', ride: true, from: 'ir', to: 'ir'},
      {who: CH, as: 'ChanoGala', follow: true, from: 'barco', to: 'barco'},
      {who: CH, as: 'ChanoGala', ride: true, from: 'procesion', to: 'procesion'},
      {who: CH, as: 'ChanoGala', x: -148, z: 1178.8, a: PI, from: 'saludos', to: 'corre'},
      ...VECINOS.map(([who, x, z, a]) => ({who, x, z, a, from: 'saludos', to: 'corre'})),
      {who: N, x: -138.3, z: 1196.6, a: PI, from: 'saludos', to: 'busca'},
      {who: M, x: -150.6, z: 1180.6, a: PI * .9, from: 'saludos', to: 'corre'},
      {who: 'Hombre', x: -150.5, z: 1185.4, a: .1, from: 'saludos', to: 'corre'},
      {who: 'FiestaRosario', x: -152.6, z: 1186.6, a: .3, from: 'saludos', to: 'corre'},
      {who: 'FiestaPatrona', x: -144.4, z: 1186.2, a: -.3, from: 'saludos', to: 'corre'},
      {who: 'FiestaPatron', x: -147.4, z: 1188.4, a: 0, from: 'saludos', to: 'corre'},
      {who: QU, as: 'QuiniCamarero', x: -147.2, z: 1185, a: 0, from: 'derribar', to: 'corre'}
    ],
    outro: [
      [QU, 'Venga. Hazlo. Ya que me jodiste las manos, termina.'],
      [S, 'Yo no te hice nada en las manos.'],
      [QU, '¿Quién le dio mi nombre?'],
      [QU, 'No puedo abrocharle el abrigo a mi hija. Me lo abrocha ella a mí.'],
      [CH, '¿Lo tienes?'],
      [S, 'Sí.'],
      [CH, 'Ya sabes lo que hay que hacer. Hoy te está mirando todo el mundo. Un jefe no perdona el primer día. El segundo, si quiere.'],
      [S, 'Vale.'],
      [S, 'Te has ahogado. Vete a Marruecos, a Portugal, me da igual. Si te ven aquí, nos mata a los dos.'],
      [QU, '¿Por qué?'],
      [S, 'Cómprale un abrigo con cremallera.']
    ],
    sets: []
  },
  {
    id: 'H19', title: 'Una hora', player: 'saul', giver: M, via: 'persona',
    start: SITIOS.atunara, hour: 23, weather: 'despejado', rate: .1,
    home: {x: 9190, z: -4742}, eve: '20 de agosto',
    hail: [[M, 'Saúl, figura. Estoy en la nave de La Atunara, con Grillo y con unos números.'], [S, '¿Qué les pasa a los números?'], [M, 'Que son números. Vente antes de las once.']],
    intro: [
      [M, 'Entre nóminas, abogados y lo de Tánger, un millón doscientos. Para el lunes.'],
      [S, '¿Y en la caja?'],
      [M, 'En la caja hay una caja.'],
      [S, '¿Dónde está el dinero, Gonzalo?'],
      [M, 'Chano se llevó lo suyo. Es lo normal en una jubilación.'],
      [M, 'Tienes a la señora de Marruecos con doble carga preparada. Sale esta noche o no sale. Con eso lo cubres. ¿Qué dice el viento?'],
      [S, 'Calma hasta las cinco.'],
      [G, 'No has sacado la libreta.'],
      [S, 'No me hace falta.'],
      [G, 'Antes la sacabas para saber si tender la ropa.'],
      [S, 'Llevo haciendo esto doce años. ¿Vas a venir o no?'],
      [G, 'Ya voy, ya voy.'],
      [G, 'Es la última, ¿eh? Mañana me ponen el rótulo. Al final el muñeco no lleva gorro. Lleva bombo.'],
      [S, '¿Y vas a vender hamburguesas con un bombo?'],
      [G, 'Voy a avisar a la gente. ¡Pom! Ya está la tuya.'],
      [G, '¿Tú estás bien? De verdad te lo pregunto.'],
      [S, 'Estoy cansado.'],
      [G, 'Pues mañana te vienes y te hago una con doble de todo. Y no hablamos de nada de esto.']
    ],
    fail: [],
    steps: [
      {id: 'costa', type: 'costa', save: true, boat: SUYA, other: GRILLA, text: 'Baja a la playa con Grillo y sube a tu lancha',
        say: [[G, 'La mía es la vieja. La tuya, la que no hace ruidos.'], [S, 'Pues cámbiamela.'], [G, 'Quita, quita. A esta ya la conozco.']]},
      {id: 'cruce', type: 'cruce', x: 9600, z: -2300, r: 70, boat: SUYA, other: GRILLA, text: 'Sal al Estrecho con Grillo al lado', why: 'La patrullera os ha visto',
        patrol: {path: [[9840, -3300], [9380, -3420]], v: 7, say: [[S, 'Una patrullera. A oscuras y sin correr.'], [G, 'Yo a oscuras estoy más guapo.']], clear: [[G, 'Adiós, guapa. Otra noche te saludo.'], [G, 'Oye. Cuando tengas un rato, me miras el viento del sitio. Para saber dónde pongo el toldo.'], [S, 'Eso sí te lo miro.']]},
        say: [[S, 'No te despegues, Grillo.'], [G, 'Como una lapa.']],
        chat: [
          [5, [[G, 'Mira qué plato. Esto no es el Estrecho, es la bañera de mi madre.'], [S, 'Mejor.']]],
          [15, [[G, 'El del rótulo me preguntó de qué color lo quería. Le dije que del color del hambre.'], [S, '¿Y de qué color es?'], [G, 'Naranja.']]]
        ]},
      {id: 'mitad', type: 'lejos', x: 9320, z: 4440, a: PI, clock: .6, title: 'Pasadas las doce y media', below: 'Mitad del Estrecho', boat: SUYA, other: GRILLA},
      {id: 'encuentro', type: 'cargar', x: 9300, z: 4600, a: .5, who: ['PatrónAlba', 'Matón'], count: 6, boat: SUYA, other: GRILLA, verb: 'Pasar la carga', text: 'Arrímate a la lancha que espera', text2: 'Carga a bordo',
        say: [[S, 'Ahí están. Despacio, y por la popa.']],
        meet: [['Hombre', '¿Cuál es Barea?'], [S, 'Yo.'], ['Hombre', 'La señora dice que es el doble. Que si os cabe.'], [S, 'Cabe.'], [G, 'Apretadito, como en el autobús.']],
        lines: [[[S, 'Una.']], [[G, 'Los dedos, cuidado con los dedos.']], [['Hombre', 'Mucho peso para tan poca lancha.'], [S, 'Hay calma.']], [[G, 'Hasta las cinco, ha dicho el jefe.']], [[S, 'Esa a la de Grillo.']], [['Hombre', 'La última. Id con Dios.']]],
        slip: [['Hombre', '¡Espera a que suba!'], [G, '¡Que te llevas la borda!'], [S, 'Ahora no. A la siguiente.']]},
      {id: 'regreso', type: 'lejos', x: 9385, z: 1900, a: 0, clock: 1.4, title: 'De vuelta', below: 'La una y veinticinco', boat: SUYA, other: GRILLA},
      {id: 'levante', type: 'levante', path: [[9395, 1250], [9400, 600]], boat: SUYA, other: GRILLA, text: 'Vuelve hacia La Atunara con Grillo',
        say: [[G, 'Va cargada como un burro. Pero va.'], [S, 'Tú detrás de mí. Por la estela.']],
        call: [[G, 'Saúl. El mar se ha puesto negro.'], [S, 'Es una racha.'], [G, 'Es la una y media, Saúl. Y esto es levante.']],
        slow: [[.5, [[G, 'Voy detrás. Muy detrás, pero voy.'], [S, 'Te veo. No sueltes el gas.']]], [.76, [[G, 'Me entra agua por popa. No mucha. Bueno, sí.'], [S, 'Aguanta. Estoy aquí al lado.']]]],
        stop: [[G, 'Se ha parado. ¡Saúl, que se ha parado!'], [S, 'Voy. No te muevas. Voy.']],
        back: [[G, 'Saúl, no te veo. ¿Dónde estás?'], [S, 'Doy la vuelta.']]},
      {id: 'agua', type: 'talk', text: 'Habla con Grillo', say: [
        [G, '¡Se ha ahogado el motor! ¡No tira!'],
        [S, '¡Pásame la carga!'],
        [G, '¿Qué?'],
        [S, '¡La carga, que te está hundiendo! ¡Pásamela!'],
        [S, '¡Espera! ¡Espera, que no cabemos! ¡Nos vamos los dos al fondo!'],
        [G, '¡Pues tira algo!'],
        [S, '¡Quédate con la luz apagada para que no te vean! ¡La descargo y vuelvo a por ti!'],
        [S, '¡En una hora vuelvo!'],
        [G, '¡Vale! ¡Una hora! ¡Corre!']
      ]},
      {id: 'playa', type: 'playa', calm: true, x: 9298, z: -4385, r: 24, top: 25, boat: SUYA, other: GRILLA, hours: [1.87, 2.3], text: 'Lleva la carga a la playa', radio: [
        [.01, [[G, 'Saúl, ¿me copias? Esto es como un jacuzzi, pero con peor servicio.'], [S, 'Te copio. Apaga la luz.'], [G, 'Si está apagada, hombre. Lo que brilla soy yo.']]],
        [.09, [[G, 'Ha pasado un pez y me ha mirado con pena. Te lo juro.'], [S, 'Achica, Grillo. No te sientes.'], [G, 'Estoy achicando con la gorra. Mañana la lavo.']]],
        [.18, [[G, 'Ya sé cómo se llama la tuya, la de doble de todo. La Barea. Viene con cara de enfado.'], [S, 'A mí no me pongas en la carta.'], [G, 'Tarde. Está en el rótulo.']]],
        [.28, [[G, '¿Te acuerdas de la bici de tu hermano? Dani a los pedales, tú detrás y yo en el manillar.'], [S, 'Frenabas tú, con los zapatos.'], [G, 'Los de la comunión. Mi madre todavía me los saca.']]],
        [.38, [[G, 'Tu madre me daba la merienda. Me preguntaba si había merendado, y yo decía que no. Y había merendado.'], [S, 'Lo sabíamos, Nico. Te ponía dos.']]],
        [.48, [[G, 'He vaciado una garrafa y la tengo abrazada. Flota mejor que yo.'], [S, 'No la sueltes.'], [G, 'No, si ya le he puesto nombre.']]],
        [.58, [[G, '¿Cuánto falta?'], [S, 'Poco. Ya veo las luces de La Línea.'], [G, 'Qué suerte. Yo no me veo los pies. Ni me los noto.']]],
        [.68, [[G, 'Saúl. ¿Cuánto falta?'], [S, 'Menos. Tú sigue hablando. Dime la carta.'], [G, 'La carta. Pues… hamburguesa. Con queso. Y…'], [S, '¿Y qué más?']]],
        [.78, [[G, 'Ya no hace tanto frío.'], [S, 'Nico, no te duermas. ¿Me oyes?'], [G, 'Que no. Estoy… descansando la voz.']]],
        [.87, [[G, '¿Cuánto…?'], [S, 'Ya llego. Un minuto. Grillo, un minuto.']]],
        [.95, [[S, 'Grillo. Contesta.']]]
      ]},
      {id: 'descarga', type: 'descargar', calm: true, x: 9298, z: -4385, count: 6, boat: SUYA, crew: ['Recadero', 'Matón'], verb: 'Soltar la carga', text: 'Descarga', lines: [
        [['Recadero', '¡Echa, echa, que hay mar!']], [['Matón', '¿Y el otro? ¿No erais dos?']], [[S, 'Coge y calla.']], [[S, 'Grillo, estoy descargando. Contesta.']], [['Recadero', 'Con este levante no se sale, jefe.']], [[S, 'Ya está. Apartaos. ¡Apartaos!']]]},
      {id: 'volver', type: 'playa', calm: true, empty: true, x: 9450, z: -2500, r: 160, boat: SUYA, hours: [2.32, 2.45], text: 'Vuelve a por Grillo', radio: [
        [.02, [[S, 'Grillo, ya está descargado. Voy para allá.']]],
        [.3, [[S, 'Nico, contéstame. Aunque sea para insultarme.']]],
        [.62, [[S, 'Enciende la luz. Ya puedes encenderla. Enciéndela.']]]
      ]},
      {id: 'alli', type: 'lejos', x: 9410, z: 380, a: PI, clock: 2.6, title: '', below: 'Las dos y treinta y seis', boat: SUYA},
      {id: 'foco', type: 'foco', calm: true, x: 9250, z: 600, r: 420, boat: SUYA, text: 'Busca a Grillo con el foco',
        say: [[S, 'Era aquí. Lo dejé aquí.']],
        clues: [{x: 9345, z: 560, what: 'gorra', say: [[S, 'La gorra. Es su gorra.']]}, {x: 9268, z: 622, what: 'remo', say: [[S, 'El remo de su lancha.']]}, {x: 9188, z: 584, what: 'fardo', say: [[S, 'Tiró lo que le quedaba. No, no, no.']]}],
        wreck: {x: 9105, z: 606}, found: [[S, 'La lancha.']],
        hint: [S, ['El levante se lo ha llevado {lado}.', 'Tiene que estar {lado}. Tiene que estar.', '¡Grillo!']]}
    ],
    cast: [
      {who: G, as: GC, follow: true, from: 'costa', to: 'costa'},
      {who: 'Recadero', x: 9281, z: -4388, a: PI / 2, from: 'playa', to: 'descarga'},
      {who: 'Matón', x: 9279, z: -4381, a: PI / 2, from: 'playa', to: 'descarga'}
    ],
    outro: [
      [S, 'Ya está. Ya estoy aquí. He vuelto. ¿Me oyes?'],
      [S, 'He vuelto, Grillo. Te he dicho que volvía. Mírame.'],
      [S, 'Nico. Nico, mírame.'],
      [S, 'Que mañana te ponen el rótulo.']
    ],
    sets: []
  }
];

export const scenes = {
  H17: {
    open: {
      set: 'taller', hour: 23.5, stage: {motor: 'lona', puerta: 'abierta'},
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
  },
  H18: {
    open: {
      set: 'atico', hour: 17.3, traje: true,
      people: {Saúl: {x: -3.0, z: -3.3, a: -PI / 2, eyes: [-4.5, 1.55, -3.3]}, Chano: {as: 'ChanoGala', x: -3.72, z: -3.18, a: PI / 2 - .12, pose: 'corbata', eyes: [-3.1, 1.32, -3.3]}},
      things: {pluma: {kind: 'pluma', x: .5, z: -2.95, y: .755, a: .4}},
      acts: {
        1: {do: {Saúl: {eyes: CH}}},
        2: {do: {Chano: {eyes: S}}, wait: .5},
        3: {do: {Chano: {pose: 'rest', eyes: S}, Saúl: {eyes: CH}}, wait: 1.1},
        5: {do: {Chano: {eyes: [0, 1.4, -9]}}, wait: .7},
        6: {do: {Saúl: {eyes: [-1, .6, -2]}}, wait: .6},
        7: {do: {Chano: {eyes: S}}},
        8: {stage: {carpeta: true}, do: {Saúl: {eyes: [.9, .75, -3.1]}}, wait: .7},
        9: {do: {Saúl: {eyes: [1.1, .75, -3.05]}}, wait: 1.4},
        10: {do: {Saúl: {eyes: CH}, Chano: {eyes: S}}, wait: 1.3},
        11: {things: {pluma: {held: CH, hide: false}}, do: {Chano: {pose: 'give', eyes: S}}, wait: 1.2}
      },
      shots: [
        {cam: [3.9, 1.7, -.5], look: [-2.2, 1.15, -4.0], lens: 20, t: 5, title: true, move: [-.5, -.1, 1.0]},
        {cam: [-1.75, 1.5, -2.5], look: [-3.45, 1.36, -3.25], lens: 40, say: [0], move: [0, .02, .2]},
        {cam: [-3.05, 1.34, -2.78], look: [-3.3, 1.3, -3.25], lens: 40, t: 1.6},
        {on: S, over: CH, side: 1, lens: 48, say: [1], alt: [{from: [-24, 1.4, 0]}]},
        {on: CH, over: S, side: -1, lens: 52, say: [2], alt: [{from: [24, 1.4, 0]}]},
        {on: CH, from: [-34, 1.5, .02], lens: 56, lensTo: 66, say: [3], set: {Chano: {x: -3.6, z: -2.75, a: 1.9, pose: 'rest', eyes: S}}},
        {on: S, from: [-26, 1.4, .02], lens: 60, say: [4]},
        {cam: [-3.6, 1.6, -.9], look: [-.4, 1.35, -7.2], lens: 28, say: [5], move: [.7, 0, 1.1], set: {Chano: {x: -2.2, z: -4.0, a: .9, pose: 'rest'}, Saúl: {x: -2.7, z: -3.0, a: .5, eyes: CH}}, do: {Chano: {walk: [[-.6, -5.2], [.1, -7.5]], v: .8, eyes: null}}},
        {on: S, from: [24, 1.45, 0], lens: 54, say: [6], set: {Saúl: {x: -.9, z: -5.0, a: .5}, Chano: {x: .3, z: -7.6, a: .1, pose: 'rail', eyes: [2, 0, -40]}}},
        {cam: [1.9, 1.5, -8.2], look: [.1, 1.45, -6.9], lens: 38, say: [7], do: {Chano: {face: S, eyes: S, pose: 'rest'}}},
        {cam: [2.75, 1.65, -1.2], look: [.6, .95, -3.3], lens: 30, say: [8], set: {Chano: {x: .55, z: -4.05, a: PI, pose: 'stoop', eyes: [.9, .75, -3.1]}, Saúl: {x: 1.1, z: -2.2, a: 0, pose: 'rest', eyes: CH}}, move: [-.4, 0, .4]},
        {cam: [1.45, 1.22, -2.75], look: [.95, .76, -3.12], lens: 44, t: 2.6, move: [-.1, -.05, .12]},
        {on: S, from: [-20, 1.35, -.02], lens: 58, lensTo: 68, say: [9]},
        {on: CH, from: [18, 1.4, 0], lens: 60, say: [10], set: {Chano: {pose: 'rest', eyes: S}}},
        {cam: [-1.9, 1.45, -2.9], look: [.95, 1.12, -3.15], lens: 32, say: [11], hold: .8},
        {cam: [1.75, 1.2, -3.5], look: [1.05, .8, -2.9], lens: 40, t: 3.6, things: {pluma: {held: S, hide: false}}, set: {Saúl: {x: 1.1, z: -2.45, a: 0, pose: 'firma', eyes: [1.05, .77, -3.0]}}, do: {Chano: {pose: 'rest', eyes: [1.05, .77, -3.0]}}, move: [-.15, -.05, .15]},
        {cam: [-3.5, 1.9, -7.9], look: [.8, 1.1, -3.0], lens: 26, t: 3, move: [0, .1, -.5], fade: .8}
      ]
    },
    at: {
      nerea: {
        at: {x: -140, z: 1194}, hour: 20, traje: true, fiesta: true, noCar: true,
        people: {
          Saúl: {x: -138.4, z: 1198.3, a: 0, eyes: N}, Nerea: {x: -138.3, z: 1196.7, a: PI, eyes: S},
          Medrano: {x: -146.5, z: 1196, a: PI / 2, pose: 'rest'}, Chano: {as: 'ChanoGala', x: -148, z: 1178.8, a: PI, pose: 'hold'},
          Quini: {as: 'QuiniCamarero', x: -143.4, z: 1186.4, a: -.5, pose: 'hold'},
          Hombre: {x: -150.5, z: 1185.4, a: .1, eyes: CH}, FiestaRosario: {x: -152.6, z: 1186.6, a: .3, eyes: CH}, FiestaPatrona: {x: -144.6, z: 1187.6, a: -.3, eyes: CH}, FiestaPatron: {x: -147.4, z: 1188.6, a: 0, eyes: CH},
          FiestaMontero: {x: -150.4, z: 1189.2, a: .1, eyes: CH}, FiestaPaqui: {x: -145.2, z: 1190.6, a: -.2, eyes: CH}, Tendero: {x: -152.8, z: 1190.4, a: .2, eyes: CH}, FiestaBenitez: {x: -148.6, z: 1191.6, a: 0, eyes: CH}, Señora: {x: -149.0, z: 1186.6, a: 0, eyes: CH}
        },
        things: {bandeja: {kind: 'bandeja', held: QU, drop: -.02, x: 0, z: 0}, copa: {kind: 'copaCava', x: 0, z: 0, held: CH, drop: -.05}, pistola: {kind: 'pistola', x: 0, z: 0, hide: true}},
        acts: {
          1: {do: {Saúl: {eyes: N}}, wait: .3},
          2: {wait: .4},
          3: {do: {Saúl: {pose: 'rest'}}, wait: 1.5},
          6: {do: {Saúl: {eyes: [-140, 1.0, 1192]}}, wait: .6},
          8: {do: {Saúl: {eyes: [-146, 1.5, 1194]}}, wait: 1},
          9: {do: {Saúl: {eyes: N}, Nerea: {eyes: S}}, wait: .5},
          10: {do: {Medrano: {eyes: S}}},
          13: {do: {Saúl: {eyes: [-138.4, 0, 1197.4]}}, wait: .9},
          14: {do: {Nerea: {eyes: S}, Saúl: {eyes: N}}, wait: .9},
          15: {wait: 1.2},
          17: {wait: .3},
          18: {wait: .5}
        },
        shots: [
          {cam: [-131.8, 2.3, 1206.5], look: [-141.5, 1.5, 1188], lens: 26, t: 3.8, move: [-.8, -.2, 1.2]},
          {on: N, over: S, side: 1, lens: 46, say: [0]},
          {on: S, over: N, side: -1, lens: 46, say: [1]},
          {on: N, from: [-20, 1.4, .02], lens: 46, say: [2]},
          {on: S, from: [18, 1.3, 0], lens: 48, lensTo: 56, t: 2},
          {on: N, over: S, side: 1, lens: 54, say: [3]},
          {cam: [-134.4, 1.5, 1197.4], look: [-138.6, 1.35, 1197.5], lens: 40, say: [4]},
          {on: N, from: [22, 1.5, 0], lens: 46, lensTo: 54, say: [5]},
          {on: S, from: [-24, 1.4, 0], lens: 62, say: [6]},
          {on: N, from: [-12, 1.4, 0], lens: 50, say: [7]},
          {on: S, over: N, side: 1, lens: 56, say: [8]},
          {on: N, from: [16, 1.4, 0], lens: 52, lensTo: 58, say: [9], hold: .5},
          {cam: [-134.6, 1.6, 1197.5], look: [-139.3, 1.35, 1197.5], lens: 32, say: [10], set: {Medrano: {x: -141.6, z: 1196.9, a: PI / 2, pose: 'rest'}}, do: {Medrano: {walk: [[-138.95, 1197.5]], v: 2.4, pose: 'abrazo', eyes: S}}},
          {on: S, from: [-28, 1.4, .02], lens: 50, say: [11], set: {Medrano: {x: -138.95, z: 1197.5, a: PI / 2, pose: 'abrazo', eyes: S}}},
          {on: N, from: [14, 1.45, 0], lens: 46, say: [12]},
          {on: S, from: [12, 1.35, 0], lens: 50, say: [13]},
          {on: N, over: S, side: -1, lens: 50, lensTo: 58, say: [14]},
          {on: N, from: [-10, 1.4, 0], lens: 50, lensTo: 58, say: [15], set: {Nerea: {x: -137.7, z: 1196.4, a: PI + .35, eyes: S}}},
          {cam: [-139.6, 1.65, 1195.2], look: [-137.6, 1.35, 1201], lens: 32, t: 3.2, set: {Saúl: {x: -138.4, z: 1198.3, a: .3, eyes: N}}, do: {Nerea: {walk: [[-136.9, 1199], [-136.6, 1212]], v: 1.7, eyes: null}, Medrano: {pose: 'rest', eyes: N}}},
          {cam: [-147.1, 1.62, 1180.3], look: [-147.95, 1.4, 1178.9], lens: 42, t: 2, sound: 'clink', set: {Chano: {x: -148, z: 1178.8, a: PI, pose: 'hold', eyes: [-148, 1.5, 1188]}, Saúl: {x: -146.2, z: 1178.6, a: PI, pose: 'rest', eyes: [-147, 0, 1183]}, Medrano: {x: -150.6, z: 1179.4, a: PI * .9, pose: 'rest', eyes: CH}, Nerea: {hide: true, x: -136.6, z: 1214}}},
          {cam: [-152.6, 2.2, 1193.6], look: [-147.4, 1.35, 1179], lens: 32, say: [16], move: [.6, -.1, .8]},
          {cam: [-146.6, 1.6, 1182.4], look: [-147.2, 1.42, 1178.7], lens: 38, say: [17], move: [-.2, 0, .3]},
          {cam: [-145.6, 1.9, 1180.6], look: [-149.8, 1.4, 1187.4], lens: 32, say: [18], do: {Hombre: {pose: 'up'}, Señora: {pose: 'cheer'}}},
          {on: 'Tendero', from: [24, 1.7, .05], lens: 46, say: [19], do: {Tendero: {pose: 'cheer'}}},
          {cam: [-147.6, 1.7, 1182.6], look: [-149.2, 1.45, 1187], lens: 42, say: [20], do: {FiestaPatron: {pose: 'cheer'}, FiestaBenitez: {pose: 'cheer'}, FiestaMontero: {eyes: [-150, 0, 1188]}}},
          {on: S, from: [20, 1.3, 0], lens: 60, lensTo: 70, t: 2.4},
          {cam: [-149.3, 1.35, 1183.2], look: [-147.2, 1.3, 1185.0], lens: 38, t: 2.4, set: {Quini: {x: -147.2, z: 1185, a: 0, pose: 'hold', eyes: [-147.2, .9, 1184]}}},
          {cam: [-146.55, 1.72, 1183.75], look: 'bandeja', lens: 46, t: 2.2, do: {Quini: {eyes: 'bandeja'}}},
          {cam: [-145.6, 1.45, 1183.6], look: [-147.2, 1.4, 1185.0], lens: 38, t: 1.7, sound: 'clink', things: {bandeja: {x: -146.4, z: 1185.5, y: .02, hide: false}}, do: {Quini: {pose: 'rest', eyes: CH}}},
          {cam: [-146.5, 1.62, 1186.3], look: [-147.6, 1.3, 1178.8], lens: 40, t: 1.8, things: {pistola: {held: QU, hide: false}}, do: {Quini: {pose: 'point', eyes: CH}}, hold: .1}
        ]
      }
    },
    close: {
      at: {x: 1640, z: 960}, hour: 21.9, traje: true, noCar: true,
      boats: {quini: {kind: 'lancha', x: 1660, z: 940, a: .5, paint: 0x3a4148, sea: .55}, mia: {kind: 'lancha', x: 1662.9, z: 942.3, a: .62, sea: .55}},
      people: {Quini: {as: 'QuiniCamarero', on: 'quini', x: 0, z: 1.3, y: .26, a: PI / 2, pose: 'notes', eyes: 'pistola'}, Saúl: {on: 'mia', x: -.3, z: 1.0, y: .26, a: -PI / 2, pose: 'rest', eyes: QU}},
      things: {pistola: {kind: 'pistola', held: QU, x: 0, z: 0}, suya: {kind: 'pistola', x: 0, z: 0, hide: true}, movil: {kind: 'movilNerea', x: 0, z: 0, hide: true}, cartera: {kind: 'cartera', x: 0, z: 0, hide: true}, eco: {kind: 'eco', x: 3.5, z: 5, hide: true, abs: true}, fuegos: {kind: 'fuegos', x: 1190, z: 985, abs: true, hide: true}},
      acts: {
        0: {do: {Quini: {pose: 'rest', eyes: S}}, wait: .7},
        1: {wait: .8},
        2: {do: {Quini: {eyes: S}}},
        3: {do: {Quini: {pose: 'manos', eyes: [1662, .9, 941, 1]}}, wait: 1.4},
        4: {sound: 'ring', things: {movil: {held: S, hide: false}}, do: {Saúl: {pose: 'give', eyes: 'movil'}}, wait: 2.4},
        5: {do: {Saúl: {eyes: 'movil'}}, wait: .8},
        6: {do: {Quini: {eyes: S}}, wait: .3},
        7: {do: {Saúl: {eyes: QU}}, wait: 2.8},
        8: {do: {Saúl: {eyes: QU, pose: 'rest'}}, wait: 1.8},
        9: {do: {Quini: {eyes: S}}, wait: 2.2},
        10: {wait: .4}
      },
      shots: [
        {cam: [1672, 3.4, 953], look: [1661.2, .9, 941], lens: 30, t: 4, move: [-1.4, -.6, 1.2]},
        {boat: 'quini', cam: [1.45, 1.95, .1], look: [.05, 1.55, 1.25], lens: 36, t: 3},
        {boat: 'quini', cam: [-1.7, 1.7, 2.9], look: [.3, 1.3, 1.1], lens: 34, t: 1.8, things: {pistola: {x: 0, z: 0, hide: true}}, do: {Quini: {pose: 'rest'}}},
        {on: QU, from: [20, 1.5, .02], lens: 44, say: [0]},
        {on: S, from: [-20, 1.5, .02], lens: 52, say: [1]},
        {on: QU, over: S, side: 1, lens: 52, say: [2], alt: [{from: [-24, 1.6, 0]}]},
        {on: QU, from: [-16, 1.7, .05], low: .15, lens: 36, say: [3], hold: .8},
        {boat: 'mia', cam: [-1.9, 1.75, -.4], look: [-.3, 1.4, 1.0], lens: 38, say: [4]},
        {on: S, from: [24, 1.45, 0], lens: 48, say: [5]},
        {cam: [1668.5, 1.9, 936.5], look: [1661.6, 1.35, 941.2], lens: 34, say: [6], move: [-.7, 0, .5]},
        {on: S, from: [-8, 1.4, 0], lens: 48, lensTo: 58, say: [7], hold: .7},
        {boat: 'mia', cam: [2.2, 1.8, 3.4], look: [-.2, 1.3, .8], lens: 32, t: 2.2, things: {movil: {x: 0, z: 0, hide: true}, suya: {held: S, hide: false}}, do: {Saúl: {pose: 'agua', eyes: [1666, 0, 947, 1]}}},
        {cam: [1650.5, 1.6, 948.5], look: [1662, 1.0, 941.6], lens: 32, t: 3, things: {eco: {x: 3.5, z: 5, hide: false}}},
        {on: S, from: [-18, 1.4, .02], lens: 56, say: [8], things: {suya: {x: 0, z: 0, hide: true}}},
        {on: QU, from: [16, 1.35, 0], lens: 52, lensTo: 60, say: [9]},
        {boat: 'mia', cam: [1.4, 1.7, .2], look: [-1.6, 1.25, 1.1], lens: 36, say: [10], do: {Saúl: {pose: 'give'}}, things: {cartera: {held: S, hide: false}}},
        {cam: [1666.5, 2.2, 947], look: [1652, 1, 930], lens: 30, t: 4, things: {cartera: {x: 0, z: 0, hide: true}}, boats: {quini: {path: [[1640, 905], [1600, 820]], v: 7}}, set: {Quini: {on: 'quini', x: .45, z: .7, y: .26, a: 0, pose: 'steer', eyes: null}}, do: {Saúl: {pose: 'rest', eyes: QU}}},
        {boat: 'mia', cam: [2.6, 1.9, 1.2], look: [-1.2, 1.5, .8], lens: 32, t: 5.4, set: {Saúl: {on: 'mia', x: -.45, z: .7, y: .36, a: -PI / 2, pose: 'sitSlump', eyes: [1190, 60, 985, 1]}}, things: {fuegos: {x: 1190, z: 985, hide: false}}, move: [.4, .2, 0]},
        {on: S, from: [12, 1.5, 0], low: .16, lens: 44, t: 4.6, do: {Saúl: {pose: 'sitBolsillo', eyes: [1662, .8, 943, 1]}}, things: {fuegos: {x: 1190, z: 985, hide: false}}},
        {cam: [1673, 3.4, 946], look: [1640, 6.5, 948], lens: 24, t: 5, things: {fuegos: {x: 1190, z: 985, hide: false}}, move: [0, .8, -1.5], fade: 1.6}
      ]
    }
  },
  H19: {
    open: {
      set: 'nave', hour: 23, stage: {chaleco: true},
      people: {
        Saúl: {x: -1.75, z: -4.55, a: 0, pose: 'rest', eyes: [-2.1, .77, -5.4]}, Medrano: {x: -2.5, z: -6.35, a: PI, pose: 'notes', eyes: [-2.2, .8, -5.4]},
        Grillo: {x: 2.6, z: -4.4, y: .2, a: -PI / 2, pose: 'sitMece', eyes: S},
        GrilloChaleco: {x: 1.1, z: -2.0, a: -2.4, hide: true}
      },
      things: {papeles: {kind: 'carta', held: M, x: 0, z: 0}},
      acts: {
        1: {do: {Saúl: {eyes: [-1.35, .8, -5.6]}}},
        2: {do: {Medrano: {eyes: S}}, wait: .5},
        3: {do: {Saúl: {eyes: M}}, wait: .7},
        4: {do: {Medrano: {eyes: [-2.2, .8, -5.4]}}, wait: .4},
        5: {do: {Medrano: {eyes: S}}},
        6: {wait: 2.2},
        7: {wait: .5},
        9: {do: {Saúl: {eyes: [1, 2, 20]}}},
        10: {do: {Saúl: {face: G, eyes: G}}, wait: .3},
        12: {wait: .4},
        13: {do: {Saúl: {eyes: G}}, wait: 1.3},
        15: {do: {Grillo: {pose: 'rest', eyes: S}}, wait: 1.5},
        16: {do: {Saúl: {eyes: [0, 1.2, -9]}}, wait: 1.2},
        17: {do: {Grillo: {eyes: S}}, wait: .3}
      },
      shots: [
        {cam: [5.9, 2.5, -.9], look: [-1.6, 1.0, -6.2], lens: 22, t: 5, title: true, move: [-.6, -.3, .9]},
        {cam: [-3.7, 1.45, -4.1], look: [-2.2, 1.2, -6.2], lens: 34, say: [0], move: [.3, 0, .1]},
        {on: S, from: [22, 1.35, .02], lens: 52, say: [1]},
        {cam: [-1.0, 1.28, -4.95], look: [-1.4, .8, -5.65], lens: 40, t: 1.8, move: [0, .02, .08]},
        {on: M, over: S, side: 1, lens: 48, say: [2], alt: [{from: [-24, 1.5, 0]}]},
        {on: S, from: [-20, 1.3, .02], lens: 58, lensTo: 64, say: [3]},
        {cam: [-3.9, 1.6, -7.4], look: [-1.9, 1.3, -4.6], lens: 32, say: [4], do: {Medrano: {pose: 'work'}}},
        {on: G, from: [30, 1.7, -.1], lens: 44, t: 2.2, do: {Grillo: {eyes: S}}},
        {on: M, from: [-18, 1.4, 0], lens: 50, say: [5], do: {Medrano: {pose: 'hold', eyes: S}}},
        {cam: [3.6, 1.5, -5.6], look: [-1.0, 1.35, -3.0], lens: 26, t: 3.4, do: {Saúl: {walk: [[-1.0, -3.4], [0, -.7]], v: 1.2, eyes: null}, Medrano: {face: S, eyes: S}, Grillo: {eyes: S}}},
        {cam: [1.7, 1.35, 1.9], look: [-.2, 1.55, -1.2], lens: 34, say: [6], set: {Saúl: {x: 0, z: -.6, a: PI, pose: 'rest', eyes: [2, 14, 60]}, Medrano: {x: -1.2, z: -4.3, a: 2.6, pose: 'hold', eyes: S}}, move: [-.2, 0, .5]},
        {cam: [-1.5, 1.7, -2.6], look: [.6, 1.5, 6], lens: 26, t: 2.4, set: {Medrano: {hide: true}}},
        {cam: [-2.0, 1.5, -.9], look: [2.2, 1.3, -3.6], lens: 34, say: [7], set: {Grillo: {x: 2.0, z: -3.7, y: 0, a: -2.2, pose: 'rest', eyes: S}}, do: {Grillo: {walk: [[1.0, -1.7]], v: 1}}},
        {on: S, from: [-30, 1.4, 0], lens: 52, say: [8], set: {Grillo: {x: 1.0, z: -1.7, y: 0, a: -2.4, eyes: S}}},
        {on: G, from: [16, 1.35, 0], lens: 50, say: [9]},
        {on: S, over: G, side: -1, lens: 48, say: [10], set: {Saúl: {a: 2.4, eyes: G}}, alt: [{from: [24, 1.4, 0]}]},
        {cam: [2.4, 1.55, -1.2], look: [5.6, 1.25, -3.5], lens: 30, say: [11], set: {Grillo: {x: 4.2, z: -2.9, a: PI / 2 + .35, pose: 'rest', eyes: [6.8, 1.5, -3.8]}}, do: {Grillo: {walk: [[6.1, -3.75]], v: 1.3}}, hold: .8},
        {on: GC, from: [-14, 1.5, 0], lens: 44, say: [12], stage: {chaleco: false}, set: {Grillo: {x: 1.1, z: -2.0, a: -2.4, y: 0, hide: true}, GrilloChaleco: {x: 1.1, z: -2.0, a: -2.4, pose: 'hips', eyes: S, hide: false}}},
        {on: S, from: [-22, 1.35, .02], lens: 54, lensTo: 62, say: [13]},
        {cam: [-1.5, 1.45, -2.9], look: [.8, 1.3, -1.5], lens: 32, say: [14], do: {GrilloChaleco: {pose: 'overhead', eyes: S}}},
        {on: GC, over: S, side: 1, lens: 54, say: [15], do: {GrilloChaleco: {pose: 'rest', eyes: S}}, alt: [{from: [20, 1.35, 0]}]},
        {on: S, from: [12, 1.3, -.02], lens: 62, lensTo: 70, say: [16]},
        {on: GC, from: [-20, 1.35, 0], lens: 52, say: [17]},
        {cam: [-1.4, 1.8, -5.2], look: [.3, 1.2, 4], lens: 26, t: 3.4, do: {GrilloChaleco: {walk: [[.6, -.4], [.9, 3.5]], v: 1.3, eyes: null}, Saúl: {walk: [[.1, 0], [-.2, 3]], v: 1.1, eyes: null}}, fade: 1}
      ]
    },
    at: {
      agua: {
        at: {x: 9401, z: 600}, hour: 1.85, weather: 'levante', noCar: true,
        boats: {mia: {kind: 'semirrigida', paint: 0x1d2226, x: 9400, z: 600, a: 0, sea: 1.1}, suya: {kind: 'lancha', paint: 0x7d8f96, x: 9402.6, z: 600.5, a: .06, sea: 1.2, sink: .26, list: .05}},
        people: {Saúl: {on: 'mia', x: .55, z: 1.7, y: .5, a: PI / 2, pose: 'grita', eyes: G}, Grillo: {as: GC, on: 'suya', x: 0, z: 1.7, y: .26, a: PI, pose: 'stoop', eyes: [9402.6, .3, 603.6, 1]}},
        things: {
          agua: {kind: 'anegada', on: 'suya', x: 0, z: 0, y: .6}, barrido: {kind: 'barrido', x: 9720, z: 930, y: 6, abs: true, from: -.75, wide: .45, hide: true}, esfera152: {kind: 'esfera152', x: 9380, z: 590, y: 4, abs: true, hide: true}, apagado: {kind: 'apagado', on: 'suya', x: 0, z: 0, hide: true},
          m1: {kind: 'fardoGoma', on: 'mia', x: -.4, z: -1.6, y: .5}, m2: {kind: 'fardoGoma', on: 'mia', x: .35, z: -1.6, y: .5}, m3: {kind: 'fardoGoma', on: 'mia', x: -.02, z: -1.55, y: .9}, m4: {kind: 'fardoGoma', on: 'mia', x: -.4, z: 3.0, y: .5}, m5: {kind: 'fardoGoma', on: 'mia', x: .4, z: 3.0, y: .5},
          a: {kind: 'fardoGoma', on: 'suya', x: -.35, z: -.2, y: .45}, b: {kind: 'fardoGoma', on: 'suya', x: .4, z: -.2, y: .45}, c: {kind: 'fardoGoma', on: 'suya', x: .02, z: -.8, y: .45}, d: {kind: 'fardoGoma', on: 'suya', x: .02, z: -.35, y: .85}
        },
        acts: {
          0: {do: {Grillo: {pose: 'grita', face: S, eyes: S}}, wait: .3},
          2: {wait: .2},
          4: {do: {Saúl: {pose: 'handsUp', eyes: G}}},
          5: {do: {Grillo: {eyes: S}}},
          6: {do: {Saúl: {pose: 'grita', eyes: G}}, wait: .9},
          7: {do: {Saúl: {eyes: G}}, wait: .7},
          8: {wait: 2.6}
        },
        shots: [
          {cam: [9388, 3.6, 612], look: [9401.4, 1.0, 600], lens: 30, t: 3.4, move: [1, -.4, 1.2], hand: 1.2},
          {boat: 'suya', cam: [1.5, 2.1, -.8], look: [-.1, 1.0, 1.9], lens: 32, t: 1.8, hand: 1.2, sound: 'thud'},
          {on: G, from: [20, 1.6, .05], lens: 42, say: [0], hand: 1.2, set: {Grillo: {on: 'suya', x: -.2, z: .7, y: .26, a: -PI / 2, pose: 'grita', eyes: S}}},
          {on: S, from: [-20, 1.5, .02], lens: 42, say: [1], hand: 1.2},
          {on: G, over: S, side: 1, lens: 48, say: [2], hand: 1.1, alt: [{from: [-22, 1.6, 0]}]},
          {on: S, from: [16, 1.4, .05], lens: 48, say: [3], hand: 1.3},
          {boat: 'mia', cam: [-1.7, 2.6, -.9], look: [1.4, 1.05, 1.1], lens: 28, t: 2.4, hand: 1.1, sound: 'thud', set: {Grillo: {on: 'suya', x: -.35, z: .5, y: .26, a: -PI / 2, pose: 'give', eyes: S}, Saúl: {on: 'mia', x: .55, z: .9, y: .5, a: PI / 2, pose: 'reach', eyes: G}}, things: {a: {held: G, drop: .2}}},
          {boat: 'suya', cam: [1.9, 2.3, 1.7], look: [-1.5, 1.0, .5], lens: 28, t: 2.2, hand: 1.1, sound: 'thud', things: {a: {on: 'mia', x: -.4, z: 2.4, y: .5}, d: {held: S, drop: .2}}, do: {Grillo: {pose: 'stoop'}}},
          {cam: [9392, 2.4, 592.5], look: [9440, 2.2, 640], lens: 30, t: 3.4, hand: 1, things: {d: {on: 'mia', x: .4, z: 2.4, y: .5}, b: {on: 'mia', x: 0, z: 3.0, y: .9}, barrido: {x: 9720, z: 930, hide: false}}},
          {boat: 'mia', cam: [-1.7, 1.9, 3.6], look: [1.2, 1.1, .6], lens: 30, t: 2.2, hand: 1.1, sound: 'thud', things: {c: {held: G, drop: .2}}, do: {Grillo: {pose: 'give', eyes: S}, Saúl: {pose: 'reach'}}},
          {boat: 'suya', cam: [1.7, 1.9, -1.2], look: [-1.3, 1.1, .9], lens: 30, t: 1.8, hand: 1.2, things: {c: {on: 'mia', x: 0, z: 2.4, y: .9}}, boats: {mia: {sink: .2, sea: 1.5}}, do: {Grillo: {pose: 'reach'}}},
          {on: S, from: [-14, 1.45, .02], lens: 44, say: [4], hand: 1.4},
          {on: G, from: [18, 1.6, .02], lens: 42, say: [5], hand: 1.2, set: {Grillo: {pose: 'enaire', eyes: S}}},
          {boat: 'mia', cam: [-1.5, 1.95, .2], look: [.1, .8, 2.7], lens: 30, t: 1.8, hand: .9, do: {Saúl: {pose: 'rest', eyes: [9400, .9, 602.6, 1]}}},
          {on: S, from: [30, 1.4, 0], lens: 58, t: 1.6, hand: .9, do: {Saúl: {eyes: [9700, 6, 900, 1]}}},
          {on: S, from: [-24, 1.35, -.02], lens: 62, t: 1.5, hand: .9, do: {Saúl: {pose: 'hora', eyes: [9400.9, 1.6, 600.9, 1]}}},
          {on: S, over: G, side: -1, lens: 44, say: [6], hand: 1.2, alt: [{from: [-18, 1.45, 0]}]},
          {on: S, from: [10, 1.4, 0], lens: 48, lensTo: 54, say: [7], hand: .7, hold: .5},
          {on: G, from: [-12, 1.5, .02], lens: 40, lensTo: 48, say: [8], hand: .7, hold: .5},
          {boat: 'suya', cam: [1.3, 1.85, 1.9], look: [-3, 1.5, -1.6], lens: 28, t: 3, hand: .9, set: {Saúl: {on: 'mia', x: 0, z: .55, y: .5, a: 0, pose: 'steer', eyes: null}}, boats: {mia: {path: [[9402, 540], [9410, 300]], v: 9}}},
          {cam: [9380, 4.32, 590.13, 1], look: [9380.005, 4, 590, 1], lens: 60, t: 2.8, hand: 1.2, things: {esfera152: {x: 9380, z: 590, y: 4, hide: false}}},
          {cam: [9400.3, 2.5, 596.6], look: [9402.8, 1.35, 601], lens: 32, t: 4.2, hand: .9, move: [0, .8, -4.5], things: {esfera152: {hide: true}, apagado: {on: 'suya', x: 0, z: 0, hide: false}}, boats: {suya: {sink: .32}}, set: {Grillo: {on: 'suya', x: -.2, z: .3, y: .26, a: .1, pose: 'enaire', eyes: [9410, 1.5, 480, 1]}}, fade: 1}
        ]
      }
    },
    close: {
      at: {x: 9105, z: 602}, hour: 2.81, weather: 'levante', noCar: true,
      boats: {mia: {kind: 'semirrigida', paint: 0x1d2226, x: 9099.6, z: 600.2, a: .5, sea: 1.3}, volcada: {kind: 'lancha', paint: 0x7d8f96, x: 9105, z: 606, a: 1.2, sea: 1.5, list: PI, sink: -.34}},
      people: {
        Saúl: {on: 'mia', x: .7, z: 1.2, y: .5, a: PI / 2, pose: 'reach', eyes: [9105, .4, 606, 1]},
        Grillo: {as: GC, on: 'volcada', x: -1.95, z: 1.0, y: -1.42, a: .6, pose: 'agarrado', eyes: null}
      },
      things: {chapuzon: {kind: 'chapuzon', x: 9103, z: 603.6, hide: true}, garrafa: {kind: 'vacia', on: 'volcada', x: -1.85, z: .55, y: -.14}, esfera249: {kind: 'esfera249', x: 9080, z: 590, y: 4, abs: true, hide: true}},
      acts: {
        0: {do: {Saúl: {eyes: G}}, wait: 1.2},
        1: {wait: 1.2},
        2: {do: {Saúl: {eyes: G}}, wait: 1.6},
        3: {wait: 2.4}
      },
      shots: [
        {cam: [9090, 3.4, 614], look: [9103.6, .8, 604.4], lens: 30, t: 4, move: [.8, -.6, 1.2], hand: .9},
        {boat: 'volcada', cam: [-3.6, 1.0, 2.7], look: [-1.8, .3, .8], lens: 34, t: 2.8, hand: .9},
        {on: S, from: [-16, 1.45, 0], lens: 50, t: 1.4, hand: 1, do: {Saúl: {pose: 'rest', eyes: G}}},
        {cam: [9099.6, 1.3, 608.6], look: [9104.2, .5, 604.6], lens: 32, t: 2.8, hand: 1.1, things: {chapuzon: {x: 9103, z: 603.6, hide: false}}, set: {Saúl: {on: 'volcada', x: -2.75, z: .55, y: -1.42, a: 1.9, pose: 'reach', eyes: G}}},
        {boat: 'volcada', cam: [-4.1, 1.4, -1.0], look: [-2.2, .2, .75], lens: 38, t: 2.8, hand: 1, do: {Saúl: {pose: 'sostiene', eyes: G}}},
        {boat: 'mia', cam: [1.8, 2.35, -4.5], look: [-.2, .8, -2.8], lens: 32, say: [0], hand: .8, set: {Grillo: {on: 'mia', x: .02, z: -3.2, y: .25, a: 0, pose: 'sitLie', eyes: null}, Saúl: {on: 'mia', x: -.5, z: -2.75, y: .5, a: PI / 2, pose: 'sitAcuna', eyes: G}}, things: {garrafa: {on: 'mia', x: .55, z: -3.0, y: .5}}},
        {boat: 'mia', cam: [.8, 1.15, -3.35], look: [-.28, 1.12, -2.78], lens: 38, say: [1], hand: .7, do: {Saúl: {eyes: G}}},
        {boat: 'mia', cam: [-1.2, 2.1, -4.0], look: [-.1, .95, -2.8], lens: 34, say: [2], hand: .6},
        {boat: 'mia', cam: [.72, 1.4, -2.2], look: [-.3, 1.12, -2.76], lens: 42, lensTo: 48, say: [3], hand: .5, hold: 1.4},
        {boat: 'mia', cam: [1.75, 1.95, -3.7], look: [-.2, .85, -2.75], lens: 36, t: 4.4, hand: .5, do: {Saúl: {pose: 'sitAbraza', eyes: null}}, move: [.2, .1, 0]},
        {cam: [9080, 4.32, 590.13, 1], look: [9080.005, 4, 590, 1], lens: 60, t: 3.6, hand: .8, things: {esfera249: {x: 9080, z: 590, y: 4, hide: false}}},
        {cam: [9089, 6.5, 613], look: [9100, .6, 601], lens: 34, t: 8, hand: .6, move: [0, 5, -9], things: {esfera249: {hide: true}}, boats: {mia: {path: [[9102, 594], [9096, 593], [9093, 599], [9097, 604], [9101, 600], [9100, 594]], v: 1}}, fade: 2.4}
      ]
    }
  }
};
