// Acto III, H17 a H19: misiones y cinemáticas. El guion está en docs/historia/acto3.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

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
    home: {x: -500, z: -268}, eve: '16 de julio',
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
      {id: 'saludos', type: 'saludos', save: true, text: 'Recorre el muelle y saluda a la gente',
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
        things: {bandeja: {kind: 'bandeja', held: QU, drop: -.02, x: 0, z: 0}, copa: {kind: 'copa', x: 0, z: 0, held: CH, drop: -.05}, pistola: {kind: 'pistola', x: 0, z: 0, hide: true}},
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
  }
};
