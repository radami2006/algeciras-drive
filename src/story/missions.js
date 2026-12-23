// Primer bloque de la historia: el prólogo de Nerea (P01 a P06), como datos.
// El guion completo está en docs/HISTORIA.md y docs/MISIONES.md.
//
// Módulo sin importaciones ni efectos. Lo interpreta play/story.js.
// Coordenadas en metros locales (+X este, +Z sur, origen 36.13 N, 5.44 O).
//
// MISIÓN
//   id, title      código y título
//   player         'nerea' | 'saul': a quién se controla
//   giver          quién la encarga; `via`: 'llamada' o 'persona'
//   start          {x, z, r, place}: dónde se activa y nombre del sitio
//   requires       ids que deben estar terminadas
//   hour, weather  se fijan al empezar (hub.setHour, hub.setWeather)
//   rate           factor sobre el ritmo normal del reloj durante la misión.
//                  Una hora dura 60 s: sin frenar el reloj (hub.clock.rate), una
//                  misión de madrugada acabaría a mediodía. Restaurar al salir
//   intro, outro   líneas [quién, texto]
//   steps          lista ordenada; se cumple una y se pasa a la siguiente
//   fail           fallos que valen para toda la misión ('vehicleDestroyed': el
//                  vehículo de la misión acaba destruido), además de morir o ser
//                  detenida (hub.police.onEnd con 'dead' o 'arrest')
//   reward         {cash, casa, nombre, rastro}; todo opcional
//   sets           marcas de historia que se guardan
//   unlocks        ids que abre
//   cast           gente en escena: {who, x, z, a, from, to} en pasos from..to;
//                  con `ride`, va de copiloto
//   buoy           boya {x, z, to} visible hasta el paso `to`
//
// PASO. `save`: un reintento empieza aquí. Campos comunes: type, text (objetivo en pantalla), say (líneas al
// empezar el paso), limit (segundos reales; al agotarse, falla), police
// (estrellas que se ponen al empezar el paso, con hub.police.setStars).
//   talk     solo líneas; termina cuando se han leído
//   goto     llegar a {x, z, r}. on: 'car' | 'foot' | 'swim' | 'any'.
//            minY: altura mínima de los pies, en metros
//   enter    subir a un vehículo. Sin `vehicle`, vale cualquiera
//   steal    subir al vehículo de la misión, que aparece vacío en `vehicle`:
//            {kind, paint, x, z, a}. kind es un nombre de vehicle/kinds.js y se
//            coloca con loosen(), como hace el panel de play/admin.js ('police'
//            es el coche de la Policía Local). Crearlo cuando el jugador esté a menos de `spawnAt` metros: el
//            tráfico borra lo que queda a más de 280 m
//   drive    como goto, pero hay que llegar en el vehículo de la misión
//   exit     bajarse; con {x, z, r}, dentro de ese círculo
//   dive     bucear a menos de r metros de {x, z} (suceso 'swim', state 'dive')
//   wait     quedarse `seconds` dentro de {x, z, r}; minY como en goto
//   hold     aguantar `seconds` con policía detrás y a más de `away.r` metros de
//            {away.x, away.z}. Si la pierde antes, `relight` repone estrellas
//   lose     quedarse sin estrellas (hub.police.stars === 0)
//   branch   varios destinos a la vez: el primero al que se llega decide.
//            options: [{id, x, z, r, on, text, say, reward, sets}]
//
// Las coordenadas salen de hub.places, de los ejes de calle de data/city.js, de
// los pantalanes de scene/harbour.js y de la ruta de la grúa de
// districts/puertovivo.js. Se han cotejado con el relieve y las plantas de los
// edificios, no jugando: hay que recorrer cada misión antes de darla por buena.

// Taller de Nerea: vial del muelle de El Saladillo, al este de la Glorieta Varadero.
const TALLER = {x: -137, z: 1290, r: 9};
const N = 'Nerea', S = 'Saúl', E = 'Encarna', C = 'Curro', T = 'Toñi', B = 'Bea';

export const FORMAT = 1;

export const missions = [
  {
    id: 'P01', title: 'Primer levante', player: 'nerea', giver: E, via: 'llamada',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: [], hour: 6.2, rate: .1, weather: 'levante',
    intro: [
      [E, 'Nerea, hija. La cama de Saúl está hecha. Y ese niño no ha hecho una cama en su vida.'],
      [N, 'Ese niño tiene veintidós años, mamá.'],
      [E, 'Pues por eso. Hoy le toca puerto a las siete. Tú verás.']
    ],
    cast: [{who: S, x: -391, z: -401, a: 1.6, from: 0, to: 3}, {who: S, ride: true, from: 5, to: 9}],
    steps: [
      {type: 'enter', text: 'Sube a un coche'},
      {type: 'goto', on: 'car', x: -391, z: -397, r: 14, limit: 270, text: 'Busca a Saúl en el Llano Amarillo'},
      {type: 'exit', x: -391, z: -397, r: 30, text: 'Baja del coche'},
      {type: 'wait', x: -391, z: -401, r: 5, seconds: 6, text: 'Acércate a Saúl', say: [
        [S, 'Mira la bandera. En una hora no sale ni un ferri.'],
        [N, 'En una hora no sales tú, que te mata mi madre. Sube.']
      ]},
      {type: 'enter', text: 'Vuelve al coche'},
      {type: 'goto', on: 'car', x: -48, z: -315, r: 14, limit: 200, text: 'Deja a Saúl en la zona de camiones antes de las siete', say: [
        [S, 'Hoy no me van a llamar. Pero si no voy, encima es culpa mía.'],
        [N, 'Tú preséntate. Lo otro ya es cosa de ellos.']
      ]}
    ],
    outro: [
      [S, 'Oye. Si pregunta mi padre, he dormido en tu casa.'],
      [N, 'Has dormido en mi casa. ¿Y dónde has dormido?'],
      [S, 'Rola a poniente el jueves. Díselo al viejo.']
    ],
    fail: [], reward: {cash: 0, casa: 4}, sets: ['saul_no_durmio_en_casa'], unlocks: ['P02', 'P04']
  },
  {
    id: 'P02', title: 'Lo que se llevó el levante', player: 'nerea', giver: C, via: 'llamada',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: ['P01'], hour: 9.5, rate: .1, weather: 'poniente',
    intro: [
      [C, 'El temporal me ha soltado la boya de las nasas. Está en Getares, a la vista. A mi espalda no la puedes mandar a nadar.'],
      [N, 'Voy yo. Pero me debes un pescado que se pueda reconocer.']
    ],
    cast: [{who: C, x: -151, z: 995.1, a: -1.57, from: 4, to: 9}], buoy: {x: -170, z: 3600, to: 3},
    steps: [
      {type: 'goto', on: 'car', x: -433, z: 3646, r: 12, text: 'Conduce hasta la Calle Ballena, en Getares'},
      {type: 'goto', on: 'foot', save: true, x: -250, z: 3600, r: 10, text: 'Baja a la orilla'},
      {type: 'goto', on: 'swim', x: -170, z: 3600, r: 6, text: 'Nada hasta la boya'},
      {type: 'dive', x: -170, z: 3600, r: 10, text: 'Bucea para soltar el cabo', say: [
        [N, 'Mira cómo está esto de alga. No me extraña que no pesque.']
      ]},
      {type: 'goto', on: 'foot', x: -250, z: 3600, r: 12, text: 'Vuelve a la orilla'},
      {type: 'goto', on: 'car', x: -155, z: 995, r: 10, text: 'Lleva el cabo al muelle, al Remedios'}
    ],
    outro: [
      [C, 'El motor lo puedo pagar en enero. O en el enero siguiente.'],
      [N, 'El motor te lo miro el domingo. ¿Quién te ha llenado el depósito, Curro?'],
      [C, 'Saúl. Dice que se lo dieron en el trabajo.']
    ],
    fail: [], reward: {cash: 40, casa: 5}, sets: ['deposito_lleno'], unlocks: ['P03']
  },
  {
    id: 'P03', title: 'Cuarenta y siete metros', player: 'nerea', giver: T, via: 'llamada',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: ['P02'], hour: 2.3, rate: .1, weather: 'despejado',
    intro: [
      [T, 'No me preguntes cómo lo sé. Tu Saúl anda esta noche por el muelle con gente que no está en ninguna lista.'],
      [N, '¿Dónde?'],
      [T, 'Desde abajo no vas a ver nada. Desde la grúa se ve hasta la conciencia.']
    ],
    steps: [
      {type: 'goto', on: 'car', x: 93, z: -447, r: 12, text: 'Conduce hasta el muelle de la grúa'},
      {type: 'goto', on: 'foot', save: true, x: 118, z: -444, r: 7, text: 'Busca los contenedores con el borde amarillo'},
      {type: 'goto', on: 'foot', x: 240.2, z: -389.1, r: 7, minY: 46, text: 'Trepa hasta la punta de la grúa'},
      {type: 'wait', x: 240.2, z: -389.1, r: 9, minY: 46, seconds: 12, text: 'Mira el muelle', say: [
        [N, 'Ahí estás. Y ese coche no es de la estiba.'],
        [N, 'No llevas nada, Saúl. Solo miras. ¿Qué estás mirando?']
      ]},
      {type: 'goto', on: 'foot', x: 104, z: -445, r: 8, text: 'Baja de la grúa y vuelve al coche'},
      {type: 'lose', save: true, police: 1, text: 'Corre al coche y despista a la patrulla', say: [
        [T, 'Te han visto desde la garita. Sal ya, y no me conoces.']
      ]},
      {type: 'goto', on: 'any', ...TALLER, text: 'Vuelve al taller'}
    ],
    outro: [
      [N, 'Saúl. ¿Qué hacías en el puerto a las dos?'],
      [S, 'Mirar el viento.'],
      [N, 'El viento se mira gratis desde tu casa.']
    ],
    fail: [], reward: {cash: 0, casa: -2, rastro: 1}, sets: ['nerea_sabe_del_muelle'], unlocks: ['P05']
  },
  {
    id: 'P04', title: 'Factura pendiente', player: 'nerea', giver: N, via: 'persona',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: ['P01'], hour: 13, rate: .1, weather: 'poniente',
    intro: [
      [N, 'Siete meses arreglándole el barco a Medrano. Siete. Y me manda una foto del coche nuevo.'],
      [S, 'Está en el polígono Cortijo Real, con las llaves puestas. Me lo ha dicho un pajarito.'],
      [N, 'Tus pajaritos me empiezan a preocupar.']
    ],
    steps: [
      {type: 'goto', on: 'any', x: -2680, z: 1676, r: 45, text: 'Ve al polígono Cortijo Real'},
      {type: 'steal', save: true, spawnAt: 150, text: 'Llévate el deportivo de Medrano',
        vehicle: {kind: 'sports', paint: 0xe0b21a, x: -2680, z: 1676, a: 0}},
      {type: 'lose', police: 2, text: 'Medrano ha llamado a la policía: despístala', say: [
        [N, 'Que no es robar. Es cobrar con prisa.']
      ]},
      {type: 'drive', ...TALLER, text: 'Lleva el deportivo al taller sin destrozarlo'}
    ],
    outro: [
      [N, 'Dile a tu jefe que cuando pague se lo devuelvo lavado.'],
      [S, 'Ya ha pagado. En efectivo. Con propina.'],
      [N, '¿Y a ti por qué te ha pagado a ti?']
    ],
    fail: ['vehicleDestroyed'], reward: {cash: 700, nombre: 2, rastro: 2}, sets: ['medrano_conoce_a_nerea'], unlocks: ['P05']
  },
  {
    id: 'P05', title: 'Haz ruido', player: 'nerea', giver: S, via: 'llamada',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: ['P03', 'P04'], hour: 22.5, rate: .1, weather: 'levante',
    intro: [
      [S, 'Nere, estoy en El Rinconcillo con Grillo. Hay patrullas en las dos salidas y no puedo mover el coche.'],
      [N, '¿Qué hay en el coche?'],
      [S, 'Grillo. Y está llorando. Por favor.']
    ],
    steps: [
      {type: 'goto', on: 'any', x: -735, z: -1445, r: 40, text: 'Ve a la Carretera del Rinconcillo'},
      {type: 'steal', save: true, spawnAt: 150, text: 'Hay una patrulla vacía con las llaves puestas. Cógela',
        vehicle: {kind: 'police', paint: 0xf3f4f2, x: -735, z: -1445, a: 0}, say: [
          [N, 'Bea me va a matar. Y va a tener razón.']
        ]},
      {type: 'hold', police: 2, relight: 2, seconds: 75, away: {x: -148, z: -3530, r: 1300},
        text: 'Atrae a las patrullas lejos de El Rinconcillo', say: [
          [S, 'Se van. Nere, se van todas. ¿Qué has hecho?'],
          [N, '¡Arranca y calla!']
        ]},
      {type: 'lose', text: 'Ahora, piérdelas'},
      {type: 'drive', x: -684, z: -949, r: 14, text: 'Deja la patrulla en la Calle Estadio'},
      {type: 'exit', x: -684, z: -949, r: 20, text: 'Bájate y vete andando'}
    ],
    outro: [
      [B, 'Ha aparecido un coche nuestro bien aparcado y con el asiento adelantado. Tú eres bajita, ¿no, Nerea?'],
      [N, 'Media Algeciras es bajita.'],
      [B, 'Una. Te apunto una.']
    ],
    fail: ['vehicleDestroyed'], reward: {cash: 0, casa: -3, nombre: 4, rastro: 5}, sets: ['bea_apunta_una', 'nerea_cubre_a_saul'], unlocks: ['P06']
  },
  {
    id: 'P06', title: 'Lo que pesa', player: 'nerea', giver: N, via: 'persona',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: ['P05'], hour: 4.8, rate: .1, weather: 'lluvia',
    intro: [
      [N, 'Detrás del compresor. Una mochila. Seis mil euros y un cortavientos verde.'],
      [N, 'No se los guardas a nadie, Saúl. Son tuyos.']
    ],
    cast: [{who: S, x: -157, z: 2500.1, a: -1.57, from: 0, to: 1}],
    steps: [
      {type: 'enter', text: 'Mete la mochila en un coche'},
      {type: 'branch', text: 'Decide qué haces con el dinero', options: [
        {id: 'mar', on: 'any', x: 1175, z: 5708, r: 14, text: 'Tíralo al mar en Punta Carnero',
          say: [
            [N, 'Que se lo quede el levante, que es de donde viene.'],
            [S, 'Eso no era mío todavía. Ahora lo debo.']
          ],
          reward: {cash: 0, casa: 8, nombre: -4}, sets: ['mochila_al_mar', 'saul_debe_6000']},
        {id: 'saul', on: 'any', x: -162, z: 2500.4, r: 12, text: 'Devuélveselo a Saúl en la Calle de la Trucha',
          say: [
            [N, 'Toma. Y no me lo escondas en el taller. Escóndete tú.'],
            [S, 'Es para el barco de mi padre. Solo hasta que salga el barco.']
          ],
          reward: {cash: 500, casa: -4, nombre: 4}, sets: ['mochila_devuelta']}
      ]},
      {type: 'goto', on: 'any', ...TALLER, text: 'Vuelve al taller antes de que amanezca'}
    ],
    outro: [
      [N, 'Yo arreglo motores. Los oyes una vez y sabes cuándo se van a parar.'],
      [N, 'A Saúl lo oí esa noche. Y no dije nada.']
    ],
    fail: [], reward: {}, sets: ['prologo_terminado'], unlocks: ['M07']
  }
];

export const byId = Object.fromEntries(missions.map(m => [m.id, m]));
