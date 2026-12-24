// La historia como datos: el prólogo de Nerea (P01 a P06) y el acto I de Saúl (M07 a M12).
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
//   choice   preguntar con un panel. phone: suena el teléfono antes.
//            options: [{text, note, say, tag, reward, sets, to}]; to 'end' acaba la misión
//   visit    varios sitios en cualquier orden: spots [{x, z, say, cash}], r, seconds en cada uno
//   cut      fundido en negro: title, below; hour y {x, z, y, a} si cambia de hora o de sitio
//   watch    vigilar desde minY y avisar solo de los coches de `law`; pasan `cars` por `path`
//   tail     seguir a `vehicle` por `path` entre near y far metros
//   sneak    llegar a pie a {x, z, r} sin que te vean los `cast` con `eye` ni espantar a los `birds`
//   branch   varios destinos a la vez: el primero al que se llega decide.
//            options: [{id, x, z, r, on, text, say, reward, sets, tag}]; con `stay`,
//            se elige quedándose quieto esos segundos
// drive admite `block` (un control: esperar, rodearlo o que te sigan) y `drop`
// (alejarse del vehículo lo abandona). `soft` en un paso con limit: agotarlo no falla.
// En la misión: `cargo` (carga que se derrama), `gusts` (rachas), `props` (coches
// parados), `cans` (latas), `home`, `eve` y `hail` (al cambiar de personaje) y
// `ends`: el primero cuyo `if(tags)` se cumple añade reward y sets y cambia outro.
//
// ESCENAS. Las cinemáticas están en scenes.js, por misión: `open` (apertura; dice
// `intro`), `at: {paso: escena}` (dice el `say` de ese paso), `option: {id: escena}`
// (dice el `say` de la opción de un branch), `close` (cierre; dice `outro`, y puede ser
// una función del primer `sets` del final) y `live: {paso o id de opción: [órdenes por
// línea]}`, gestos sin quitar el control. Las interpreta play/cinema.js con un doble del
// jugador: no cambian la lógica de los pasos. Si una escena no puede verse (policía
// encima, en barco o avión, en un interior, un error o hub.cinema.off = true), sus líneas
// se dicen como siempre. Un reintento no repite la apertura ni las escenas ya vistas.
//   at        {x, z}: lugar que se carga; sin él, donde está el jugador
//   hour, weather  solo para la escena; al acabar vuelven los que había
//   phone     quien no está en el plano se oye por teléfono
//   noCar     oculta el coche del jugador (si estorba se oculta solo)
//   people    {quién: {x, z, y (absoluta, si no es el suelo), a, pose, eyes, face}}; poses en
//             POSES de cinema.js. Nerea y Saúl llevan la figura del jugador
//   cars      {id: {kind, paint, x, z, a, path, v}}
//   things    {id: {kind, x, z, y, a, held: quién, drop, hide, fly: [vx, vy, vz]}}
//   shots     lista de planos:
//     cámara  cam + look (coordenadas [x, altura sobre el suelo, z]; con un cuarto valor,
//             altura absoluta) | on + from: [grados desde el frente, distancia, altura] |
//             on + over: contraplano por encima del hombro de `over` (side: -1 el otro)
//     lens    focal en mm; lensTo, para cerrar o abrir
//     move    [derecha, arriba, adelante] en metros durante el plano; o `to` y `lookTo`
//     follow  la mirada sigue a alguien o a un coche; con ride, también la cámara
//     hand    pulso de la cámara en mano (0 a 1,5); alt: otros encuadres si está tapado
//     say     líneas: su número en la lista de la misión, o [quién, texto]
//     t       segundos como mínimo; con voz, dura lo que la voz. hold: pausa al final
//     do, set órdenes a la gente: pose, eyes, face, walk: [[x, z], …], v, hide; set coloca
//     cars, things   cambios de coches y objetos al empezar el plano
//     title   sale el título de la misión. fade: segundos de fundido a negro al acabar
//     each    {quién: plano o planos}: un plano por línea, según quien habla
//
// Las coordenadas salen de hub.places, de los ejes de calle de data/city.js, de
// los pantalanes de scene/harbour.js y de la ruta de la grúa de
// districts/puertovivo.js. Se han cotejado con el relieve y las plantas de los
// edificios, no jugando: hay que recorrer cada misión antes de darla por buena.

// Taller de Nerea: vial del muelle de El Saladillo, al este de la Glorieta Varadero.
const TALLER = {x: -137, z: 1290, r: 9};
const N = 'Nerea', S = 'Saúl', E = 'Encarna', C = 'Curro', T = 'Toñi', B = 'Bea', G = 'Grillo', H = 'Chano';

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
  },
  // ------------------------------------------------ Acto I: El parte (Saúl) --
  {
    id: 'M07', title: 'No hay sitio', player: 'saul', giver: T, via: 'persona',
    home: {x: -162, z: 2500}, eve: 'El Saladillo, antes de que abran los turnos',
    hail: [[S, 'Las cinco y media. A ver si hoy suena mi nombre.']],
    start: {x: -48, z: -315, r: 9, place: 'Zona de camiones del puerto'},
    requires: ['P06'], hour: 5.75, rate: .1, weather: 'poniente',
    intro: [
      [T, 'Doce puestos y cuarenta y un nombres. El tuyo no, Saúl.'],
      [S, '¿Y mañana?'],
      [T, 'Vuelve mañana. Y mañana te diré que vuelvas mañana, pero con cariño.']
    ],
    cast: [{who: T, x: -44.5, z: -318, a: 2.4, from: 0, to: 0}, {who: G, x: -512, z: -252, a: 0, from: 1, to: 1}, {who: G, x: -533.5, z: -137.5, y: 16.2, a: 1.57, from: 3, to: 4}],
    steps: [
      {type: 'visit', on: 'foot', r: 7, seconds: 4, text: 'Busca trabajo a pie por el centro', spots: [
        {x: -474, z: 80, cash: 12, say: [[S, 'Descargar melones en el mercado. Doce euros y una hernia.']]},
        {x: -586, z: -36, cash: 10, say: [[S, 'Repartir folletos de un gimnasio. Me los han devuelto casi todos.']]},
        {x: -624, z: -150, cash: 8, say: [[S, 'Vigilar un puesto de globos en la Plaza Alta. Ocho euros. Se me ha ido un delfín.']]}
      ]},
      {type: 'goto', on: 'foot', save: true, x: -508, z: -254, r: 6, hour: 12.5, text: 'Grillo te espera en la Avenida Virgen del Carmen', say: [
        [G, 'primo sube que tengo una cosa que no es nada malo que es mirar']
      ]},
      {type: 'cut', title: 'Mediodía', below: 'Cuatro plantas por la escalera del portal', hour: 12.7, x: -533, z: -141, y: 16.2, a: 1.57},
      {type: 'talk', text: 'Escucha a Grillo', say: [
        [G, 'que es mirar tío que te pagan por mirar que eso lo haces tú gratis'],
        [S, '¿Mirar qué?'],
        [G, 'los de azul oscuro y los verdes esos me los cantas los municipales no que esos van a poner multas']
      ]},
      {type: 'watch', text: 'Avisa solo de la Policía Nacional y la Guardia Civil', minY: 16.2, reach: 95, every: 9,
        path: [[-505, -509], [-476, 207]], law: ['nacional', 'guardia'],
        cars: ['taxi', 'nacional', 'saloon', 'police', 'guardia', 'ambulance', 'van', 'nacional', 'police', 'delivery', 'guardia', 'taxi'],
        right: [[G, 'ese ese apuntado'], [G, 'visto oído y avisado'], [G, 'qué ojo tienes parece que naciste en una farola']],
        wrong: [[G, 'eso no es nada primo no me gastes la voz'], [G, 'ahí no hay nadie Saúl por favor']],
        local: [G, 'que ese es municipal que va a por un vado'],
        missed: [[G, 'ha pasado uno y no has dicho ni mu'], [G, 'primo ese era ese era']]},
      {type: 'cut', title: '', below: 'De vuelta en la calle', x: -512, z: -112}
    ],
    outro: [[G, 'ochenta pavos por tomar el sol']],
    ends: [
      {if: t => t.limpio, reward: {cash: 80, nombre: 3}, sets: ['buen_vigia'], outro: [
        [G, 'ochenta pavos por tomar el sol y ni un fallo que el jefe quiere saber quién eres'],
        [S, 'Dile que miro el viento. Lo demás se me cruza.']]},
      {reward: {cash: 60, nombre: 1}, sets: ['se_le_escapo_uno'], outro: [
        [G, 'se te ha ido uno así que son sesenta pero vamos que sesenta es más que lo de los globos'],
        [S, 'Es más que los tres trabajos juntos.']]}
    ],
    fail: [], reward: {rastro: 1}, sets: [], unlocks: ['M08']
  },
  {
    id: 'M08', title: 'El hombre del tiempo', player: 'saul', giver: H, via: 'llamada',
    start: {x: -162, z: 2500, r: 9, place: 'Casa de Curro, Calle de la Trucha'},
    requires: ['M07'], hour: 17.2, rate: .1, weather: 'despejado',
    intro: [
      [H, 'Me dicen que tú miras el cielo. Yo miro relojes. Dime a qué hora cambia el viento esta tarde.'],
      [S, '¿Para qué lo quiere?'],
      [H, 'Para saber si aciertas.']
    ],
    steps: [
      {type: 'visit', on: 'any', r: 26, seconds: 4, text: 'Lee las tres señales: el mar, la nube y la bandera', spots: [
        {x: -433, z: 3646, say: [[S, 'Mar de fondo del este, y aquí no sopla nada. Lo que venga, viene de levante.']]},
        {x: -2252, z: -66, say: [[S, 'Ya se le agarra la nube al Peñón. Eso son dos horas y pico, no más.']]},
        {x: -391, z: -397, say: [[S, 'La bandera, floja y dando vueltas. El poniente se está muriendo. Pasadas las ocho, ni antes ni después.']]}
      ]},
      {type: 'choice', save: true, phone: true, small: 'Chano', title: '¿A qué hora?', about: 'Chano espera al teléfono.', options: [
        {text: 'A las ocho y diez', tag: 'hora', say: [[S, 'A las ocho y diez.'], [H, 'Me gusta la gente que se equivoca con minutos.']]},
        {text: 'A las seis', say: [[S, 'A las seis.'], [H, 'Pronto me parece.']]},
        {text: 'De madrugada', say: [[S, 'De madrugada.'], [H, 'De madrugada no me sirve. Pero apuntado queda.']]},
        {text: 'Cuando a usted le venga bien', tag: 'pelota', say: [[S, 'Cuando a usted le venga bien.'], [H, 'Para que me digan eso ya tengo gente.']]}
      ]},
      {type: 'choice', small: 'Chano', title: '¿Y de dónde?', options: [
        {text: 'Levante', tag: 'viento', say: [[S, 'Levante. Y del que tira macetas.']]},
        {text: 'Poniente', say: [[S, 'Poniente.']]},
        {text: 'No va a cambiar', say: [[S, 'Se queda como está.']]}
      ]},
      {type: 'cut', title: 'Las ocho', below: 'Dos horas mirando banderas', hour: 20},
      {type: 'goto', on: 'any', x: 1175, z: 5708, r: 16, weather: 'levante', text: 'Ve a Punta Carnero y mira si se cumple', say: [
        [S, 'Ocho y poco. Venga. Sopla.']
      ]}
    ],
    outro: [],
    ends: [
      {if: t => t.hora && t.viento, reward: {cash: 600, nombre: 6}, sets: ['acerto_el_parte'], outro: [
        [H, 'Ocho y once. Vas un minuto mal.'], [S, 'Su reloj adelanta.'], [H, 'Mañana te llamo. Y pasado también.']]},
      {if: t => t.pelota, reward: {cash: 50, nombre: -3}, sets: ['dijo_lo_que_querian_oir'], outro: [
        [H, 'Ha cambiado cuando ha querido él, no cuando he querido yo. Que no se te olvide a quién le preguntas.']]},
      {if: t => t.hora || t.viento, reward: {cash: 250, nombre: 2}, sets: ['acerto_a_medias'], outro: [
        [H, 'Media razón, media paga. Yo pago como las relojerías: por piezas.'], [S, 'La próxima, entera.']]},
      {reward: {cash: 0, nombre: -2}, sets: ['fallo_el_parte'], outro: [
        [H, 'No has dado ni una. Pero no has inventado excusas, y eso no lo hace nadie. Te llamaré.']]}
    ],
    fail: [], reward: {}, sets: [], unlocks: ['M09']
  },
  {
    id: 'M09', title: 'Aguas arriba', player: 'saul', giver: H, via: 'llamada',
    start: {x: 560, z: -5180, r: 10, place: 'Palmones'},
    requires: ['M08'], hour: 21, rate: .1, weather: 'despejado',
    intro: [
      [H, 'Hay una furgoneta blanca en la depuradora. Es mía, y sale todas las noches a un recado que yo no he mandado.'],
      [S, '¿Y qué hago?'],
      [H, 'Lo que sabes hacer. Mirar. De lejos.']
    ],
    cast: [
      {who: 'Quini', x: -806, z: -5094, a: -1.2, from: 4, to: 5}, {who: 'Comprador', x: -808.4, z: -5095, a: 1.9, from: 4, to: 5},
      {who: 'Vigía', x: -590, z: -5196, a: 1.4, from: 4, to: 5, eye: {reach: 24, sweep: 1.1}},
      {who: 'Vigía2', x: -715, z: -5158, a: 1.7, from: 4, to: 5, eye: {reach: 22, sweep: 1.0}}
    ],
    steps: [
      {type: 'goto', on: 'car', x: 440, z: -6890, r: 30, text: 'Ve a la carretera de la depuradora'},
      {type: 'tail', save: true, text: 'Sigue a la furgoneta sin acercarte ni perderla', spawnAt: 150, near: 20, far: 170, speed: 12.5,
        vehicle: {kind: 'van', paint: 0xf2f2ef, x: 422, z: -6960}, path: [[-397, -5337]], go: [[S, 'Ahí va. Dos coches por medio y las manos quietas.']]},
      {type: 'goto', on: 'any', save: true, x: -400, z: -5345, r: 45, text: 'Acércate a donde ha parado'},
      {type: 'exit', text: 'Baja del coche: por la marisma se sigue a pie'},
      {type: 'sneak', x: -789, z: -5106, r: 11, text: 'Cruza la marisma agachado y sin espantar a los pájaros',
        birds: [[-520, -5215], [-655, -5175], [-760, -5190]], scare: [[S, 'Los flamencos. Muy bien, Saúl. Quédate quieto.']], say: [
          [S, 'Hay dos mirando. Agachado y por detrás.']]},
      {type: 'talk', text: 'Escucha', say: [
        ['Quini', 'Chano está viejo. Lo que no le cuentas no le duele.'],
        ['Comprador', '¿Y si se entera?'],
        ['Quini', 'Chano solo se entera de la hora.']
      ]},
      {type: 'goto', on: 'foot', x: -450, z: -5320, r: 14, text: 'Vuelve al coche'},
      {type: 'choice', phone: true, small: 'Chano', title: '¿Quién es?', about: 'Es Quini. Lleva doce años con él.', options: [
        {text: 'Es Quini', note: 'Chano paga por nombres', tag: 'nombre', say: [[S, 'Es Quini.'], [H, 'Doce años. Le regalé yo el reloj que lleva.']]},
        {text: 'No he podido verlo', note: 'Alguien te deberá una', tag: 'callar', say: [[S, 'Estaba oscuro. No he visto la cara.'], [H, 'Ya. Tú, que ves un poniente a cuarenta kilómetros.']]}
      ]}
    ],
    outro: [],
    ends: [
      {if: t => t.nombre, reward: {cash: 500, nombre: 5, casa: -2}, sets: ['quini_delatado'], outro: [
        [G, 'han llevado a Quini al hospital que se ha caído dice por una escalera dice'], [S, 'En la marisma no hay escaleras.']]},
      {reward: {cash: 500, casa: 3}, sets: ['quini_te_debe_una'], outro: [
        [G, 'pero había guardias o no había guardias'], [S, 'Era un flamenco, Grillo.'], [G, 'pues tenía cara de guardia']]}
    ],
    fail: [], reward: {rastro: 1}, sets: [], unlocks: ['M10']
  },
  {
    id: 'M10', title: 'Latas', player: 'saul', giver: E, via: 'persona',
    start: {x: -624, z: -150, r: 9, place: 'Plaza Alta'},
    requires: ['M09'], hour: 17, rate: .1, weather: 'poniente',
    intro: [
      [E, 'Cinco de enero y sin latas. Tú de chico ibas el primero, y con las de los demás.'],
      [S, 'Era para hacer más ruido, Encarna.'],
      [E, 'El que hace más ruido es al que los Reyes oyen antes. No lo apliques a lo demás.']
    ],
    cast: [{who: E, x: -621, z: -146, a: 2.6, from: 0, to: 1}, {who: N, follow: true, from: 0, to: 9}, {who: E, x: -621, z: -146, a: 2.6, from: 8, to: 9}],
    cans: {from: 2, to: 9},
    steps: [
      {type: 'visit', on: 'foot', r: 7, seconds: 3, text: 'Reúne latas por los bares con Nerea', spots: [
        {x: -629, z: -38, say: [[N, 'Dos de tomate y una de melva. La de melva huele.'], [S, 'Mejor. Así nos oyen y nos huelen.']]},
        {x: -739, z: -146, say: [[N, 'De este bar me echaron con quince años.'], [S, 'Y a mí contigo.']]},
        {x: -571, z: -145, say: [[S, 'Con estas van siete. Siete es buen número.']]}
      ]},
      {type: 'goto', on: 'foot', save: true, x: -624, z: -150, r: 8, text: 'Vuelve con Encarna a la Plaza Alta'},
      {type: 'talk', text: 'Ata las latas', say: [
        [S, 'As de guía. Vuelta, por dentro y tiro.'], [N, '¿Desde cuándo sabes hacer un nudo?'], [S, 'Desde que nadie me mira.']
      ]},
      {type: 'goto', on: 'foot', x: -629, z: -38, r: 8, text: 'Arrastra las latas por el centro'},
      {type: 'choice', phone: true, small: 'Llama Chano', title: 'Suena el teléfono', options: [
        {text: 'Dejar que suene', say: [[N, '¿Quién es?'], [S, 'Nadie. Publicidad.']]},
        {text: 'Contestar', tag: 'cogida', note: 'Encarna sigue andando', say: [[H, 'Necesito el viento de esta noche.'], [S, 'Poniente flojo hasta las tres. Tengo que colgar.'], [N, 'Mi madre va ya por la esquina.']]}
      ]},
      {type: 'goto', on: 'foot', x: -474, z: 80, r: 8, text: 'Sigue hasta el mercado'},
      {type: 'choice', phone: true, small: 'Llama Chano', title: 'Otra vez el teléfono', options: [
        {text: 'Dejar que suene', say: [[E, 'Ese cacharro tuyo suena más que las latas.']]},
        {text: 'Contestar', tag: 'cogida', note: 'Son trescientos euros', say: [[H, 'Dime también el de mañana.'], [S, 'Mañana rola. A mediodía.'], [N, 'Saúl. Que es un rato.']]}
      ]},
      {type: 'goto', on: 'foot', x: -508, z: -258, r: 8, text: 'Baja por la Avenida Virgen del Carmen'},
      {type: 'choice', phone: true, small: 'Llama Chano', title: 'Tercera llamada', options: [
        {text: 'Apagar el teléfono', tag: 'apagado', say: [[S, 'Ya está. Apagado.'], [N, 'Mira. Si hasta sabes.']]},
        {text: 'Contestar', tag: 'cogida', note: 'Son trescientos euros', say: [[H, 'Baja al paseo. Es un minuto.'], [S, 'Ahora voy.'], [N, 'Un minuto, dice.']]}
      ]},
      {type: 'goto', on: 'foot', x: -624, z: -150, r: 8, text: 'Termina la vuelta en la Plaza Alta'}
    ],
    outro: [],
    ends: [
      {if: t => !t.cogida, reward: {casa: 12}, sets: ['latas_hasta_el_final'], outro: [
        [E, 'Pide algo.'], [S, 'Ya lo he pedido.'], [E, 'Pues no lo digas, que se queda en lata.']]},
      {if: t => t.cogida >= 3, reward: {cash: 900, casa: -6}, sets: ['encarna_siguio_sola'], outro: [
        [N, 'Ha terminado ella sola. Con tus latas.'], [S, 'Eran tres llamadas.'], [N, 'Era una tarde.']]},
      {if: t => t.cogida === 1, reward: {cash: 300, casa: 5}, outro: [
        [E, 'Has llegado al final, que ya es más que el año pasado.'], [S, 'El año pasado llovía.']]},
      {reward: {cash: 600}, outro: [
        [E, 'Quien mucho abarca… Anda, sujétame el bolso.'], [N, 'Le has hecho andar media vuelta sola.']]}
    ],
    fail: [], reward: {}, sets: ['noche_de_reyes'], unlocks: ['M11']
  },
  {
    id: 'M11', title: 'Líquido inflamable', player: 'saul', giver: H, via: 'llamada',
    start: {x: 1168, z: -6379, r: 12, place: 'Polígono de Guadacorte, Los Barrios'},
    requires: ['M10'], hour: 3, rate: .1, weather: 'levante',
    intro: [
      [H, 'La furgoneta está cargada. No fumes, no corras y no me llames.'],
      [S, '¿Qué lleva?'],
      [H, 'Prisa. Y se derrama.']
    ],
    cast: [{who: C, x: 4090, z: -5771, a: -1.2, from: 2, to: 9}],
    cargo: true, gusts: true,
    steps: [
      {type: 'steal', spawnAt: 150, text: 'Sube a la furgoneta', vehicle: {kind: 'van', paint: 0xb9bec4, x: 1190, z: -6410, a: 0}},
      {type: 'drive', save: true, x: 1560, z: -7820, r: 22, text: 'Sal del polígono hacia Taraguilla, sin golpes ni frenazos',
        say: [[S, 'Se menea sola con el viento. Suave, Saúl. Como si fuera durmiendo alguien.']]},
      {type: 'drive', save: true, x: 4085, z: -5766, r: 13, text: 'Lleva la carga a Puente Mayorga sin golpes ni frenazos',
        block: {x: 2255, z: -6700, seconds: 40, off: [2267, -7292],
          say: [[S, 'Luces. Un control en mitad de la recta. A estas horas.']],
          caught: [['Agente', '¡Alto, Guardia Civil! Pare el motor.'], [S, 'Ahora no. Ahora no.']],
          clear: [[S, 'Se van. Cuarenta segundos y se van.']]},
        drop: {id: 'deja', to: 'end', tag: 'abandona', say: [[S, 'Ahí se queda. Que la encuentre quien la tenga que encontrar.']]}},
      {type: 'lose', text: 'Que no te sigan hasta aquí'},
      {type: 'exit', x: 4085, z: -5766, r: 40, text: 'Baja y entrega las llaves'}
    ],
    outro: [],
    ends: [
      {if: t => t.abandona, reward: {cash: 0, nombre: -4, casa: 2}, sets: ['carga_abandonada'], outro: [
        [H, 'Me has costado una furgoneta.'], [S, 'Le he ahorrado un conductor.'], [H, 'Ya veremos qué era más caro.']]},
      {reward: {cash: 1500, rastro: 6}, sets: ['curro_descargo_gasolina'], outro: [
        [S, '¿Papá? ¿Qué haces tú aquí?'], [C, 'Lo mismo que tú. Pagar un motor.'],
        [S, 'Tú no tenías que estar.'], [C, 'Tú me llenaste el depósito. Yo solo quise saber de qué.']]}
    ],
    fail: ['vehicleDestroyed'], reward: {}, sets: [], unlocks: ['M12']
  },
  {
    id: 'M12', title: 'El Remedios', player: 'saul', giver: N, via: 'llamada', closing: 'Fin del Acto I',
    start: {x: -222, z: -3525, r: 10, place: 'El Rinconcillo'},
    requires: ['M11'], hour: 7, rate: .1, weather: 'despejado',
    intro: [
      [N, 'Saúl. Están en el muelle. Vente ya.'],
      [S, '¿Quién está en el muelle?'],
      [N, 'Vente ya.']
    ],
    cast: [
      {who: C, x: -151, z: 995.1, a: -1.57, from: 0, to: 3}, {who: 'Agente', x: -154.6, z: 992.6, a: 1.9, from: 0, to: 3}, {who: 'Agente2', x: -154.8, z: 997.6, a: 1.2, from: 0, to: 3},
      {who: N, x: -178, z: 984, a: 1.9, from: 0, to: 3}
    ],
    props: [{kind: 'guardia', x: -172, z: 1004, a: 1.9, from: 0, to: 3}, {kind: 'guardia', x: -168, z: 974, a: 1.2, from: 0, to: 3}],
    steps: [
      {type: 'goto', on: 'any', x: -206, z: 992, r: 20, limit: 330, soft: true, text: 'Cruza Algeciras hasta el muelle de El Saladillo',
        late: [[N, 'Ya están subiendo al barco. Da igual, Saúl. Ven igual.']]},
      {type: 'exit', text: 'Baja del coche'},
      {type: 'branch', save: true, text: 'Tu padre está en el barco', say: [
        [N, 'Han encontrado las garrafas. No te acerques, que te están mirando.']
      ], options: [
        {id: 'avanza', tag: 'avanza', on: 'foot', x: -161, z: 995, r: 5.5, text: 'Acércate', say: [
          ['Agente', '¿Quién más iba en este barco?'],
          [C, 'Este barco es mío y aquí no hay nadie más. ¿Me oye? Nadie más.'],
          [S, 'Papá.'],
          [C, 'No conozco a ese muchacho.']]},
        {id: 'quieto', tag: 'quieto', stay: 14, text: 'Quédate donde estás', say: [
          ['Agente', '¿Quién más iba en este barco?'],
          [C, 'Este barco es mío y aquí no hay nadie más.'],
          [N, 'Lo ha dicho mirando para acá, Saúl.']]}
      ]},
      {type: 'talk', text: ''}
    ],
    outro: [],
    ends: [
      {if: t => t.avanza, reward: {casa: 4}, sets: ['saul_se_acerco'], outro: [
        [N, 'Te ha visto. Y ha dicho que no te conoce para que te puedas ir.'], [S, 'Ya lo sé.'], [N, 'Pues vete. Y que no haya sido para nada.']]},
      {reward: {casa: -3}, sets: ['saul_se_quedo_lejos'], outro: [
        [N, 'Era a ti a quien estaba buscando con la mirada.'], [S, 'Lo he visto.'], [N, 'No. Te ha visto él. Quieto.']]}
    ],
    fail: [], reward: {rastro: 4}, sets: ['curro_en_prision', 'acto1_terminado'], unlocks: ['M13']
  }
];

export const byId = Object.fromEntries(missions.map(m => [m.id, m]));

// La llamada que abre la historia, antes de la primera misión.
export const hint = ['Encarna', 'Nerea, hija, vente para el taller. Tengo que hablar contigo de Saúl.'];
