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
//
// Cualquier paso puede llevar `id`: un nombre por el que lo citan scenes.js y los from/to
// de cast, props, gear, cans y buoy. Pasos añadidos con la versión larga:
//   fight    un combate: `fight`; con `escape` {x, z, r}, también vale irse. `seconds` y
//            `timer` (true, o la etiqueta que lo enseña) si es aguantar un tiempo
//   jobs     trabajos en cualquier orden: [{x, z, r, name, steps, done, cash}]
//   ride     seguir `seconds` al volante
//   errand   el copiloto `who` baja, va por `path`, espera `seconds` y vuelve; horn, si se pita
//   board    `who` suben al coche (`car`: al de la misión)
//   carry    llevar cajas a {x, z, r} sin correr; `tag` cuenta las que caen
//   hand     dar `count` folletos a quien pase; catch: alcanzar `toy` que va por `path` a `v`
//   still    `seconds` agachado y quieto; gates: `spots` en orden, en barco; unarm: guardar el arma
// Campos que valen en cualquier paso: chat [[segundo, líneas]], ifs [[marca, líneas]] (frases
// según lo ya vivido), hour, gale (0 a 1, polvo que estropea la puntería), ring, clear (no se
// cumple con perseguidores cerca), y estos:
//   fight    {waves: [{foes, say, car, at}], gap, seconds, max, wide, near: [x, z, r]}. foes:
//            {x, z, arm, role, idle, hot, beat, torch, hp}. idle: aún no sabe nada, y hot es a
//            cuántos metros se fija. Con car: {kind, paint, path, v} llegan en él. keepFight, el
//            combate sigue en el paso siguiente
//   chase    {cars: [{kind, paint, arm, from}], say, off: {x, z, r, say}}: coches detrás, hasta
//            un paso con chase: false. arm: null, solo siguen
//   guard    a quién hay que proteger: [{who, at: [x, z], hurt: [líneas]}]; a la tercera, falla
//   lure     {x, z, r, verb, say}: ruido que atrae a dos de los que no saben nada
// visit admite `verb` (se hace con la tecla de acción) y `ask` en cada sitio. sneak con
// `soft: etiqueta` no falla si te ven. En la misión: gear (parapetos), holes [euros por
// agujero, máximo], buoy, y `cargo` (carga que se derrama), `gusts` (rachas), `props` (coches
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
// La gente de Cotán: su coche, sus colores y quién habla por ellos.
const K = 'Cotán', M = 'Matón', R = 'Recadero', V = 'Vigilante';
const NEGRO = 0x15181c, BERLINA = {kind: 'saloon', paint: NEGRO};
const man = (x, z, arm = 'pistol', more) => ({x, z, arm, ...more});

// Cambia cuando cambian los pasos: una partida guardada a medias con otro número
// empieza esa misión desde el principio, y nada más.
export const FORMAT = 2;

export const missions = [
  {
    id: 'P01', title: 'Primer levante', player: 'nerea', giver: E, via: 'llamada',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: [], hour: 6.2, rate: .06, weather: 'levante',
    intro: [
      [E, 'Nerea, hija. La cama de Saúl está hecha. Y ese niño no ha hecho una cama en su vida.'],
      [N, 'Ese niño tiene veintidós años, mamá.'],
      [E, 'Pues por eso. Hoy le toca puerto a las siete. Tú verás.']
    ],
    cast: [
      {who: C, x: -157, z: 2500.1, a: -1.57, from: 0, to: 'cena'},
      {who: S, x: -391, z: -401, a: 1.6, from: 'llano', to: 'vuelve'}, {who: S, ride: true, from: 'estacion', to: 'zona'}, {who: S, follow: true, from: 'listin', to: 'tacha'},
      {who: M, x: -388.6, z: -403, a: -1.2, from: 'llano', to: 'baja'}, {who: R, x: -389.4, z: -399.4, a: -1.9, from: 'llano', to: 'baja'},
      {who: M, x: -388.6, z: -403, a: 1, from: 'lee', to: 'lee', path: [[-383.4, -405]], v: 1.5}, {who: R, x: -389.4, z: -399.4, a: 1, from: 'lee', to: 'lee', path: [[-384.4, -409.4]], v: 1.4, wait: .6},
      {who: T, x: -44.5, z: -318, a: 2.4, from: 'zona', to: 'tacha'}
    ],
    props: [{...BERLINA, x: -382, z: -407, a: .6, from: 'llano', to: 'lee'}, {...BERLINA, x: -82, z: 31, a: 2.2, from: 'estacion', to: 'papel'}],
    steps: [
      {type: 'enter', text: 'Sube a un coche'},
      {id: 'curro', type: 'goto', on: 'any', x: -162, z: 2500, r: 14, text: 'Pregunta en casa de Curro, en la Calle de la Trucha', chat: [[14, [[N, 'Si ha dormido en casa de su padre, me doy la vuelta y desayuno.']]]]},
      {id: 'cena', type: 'talk', text: 'Habla con Curro', say: [
        [N, 'Curro. ¿Ha dormido aquí Saúl?'],
        [C, 'Aquí no ha dormido. Aquí ha cenado, que es distinto: para cenar siempre viene.'],
        [N, '¿Y no te ha dicho adónde iba?'],
        [C, 'A mirar el viento. Yo a su edad también decía eso, pero ella se llamaba Viento.']
      ]},
      {id: 'llano', type: 'goto', on: 'car', save: true, x: -391, z: -397, r: 14, limit: 330, text: 'Busca a Saúl en el Llano Amarillo antes de las seis y media'},
      {id: 'baja', type: 'exit', x: -391, z: -397, r: 30, text: 'Baja del coche'},
      {id: 'lee', type: 'wait', x: -391, z: -401, r: 5, seconds: 6, text: 'Acércate a Saúl', say: [
        [N, '¿Quiénes eran esos?'], [S, 'Uno que vende coches.'], [N, '¿A las seis de la mañana?'], [S, 'Es que son de ocasión.'],
        [S, 'Mira la bandera. En una hora no sale ni un ferri.'],
        [N, 'En una hora no sales tú, que te mata mi madre. Sube.']
      ]},
      {id: 'vuelve', type: 'enter', text: 'Vuelve al coche'},
      {id: 'estacion', type: 'goto', on: 'car', x: -94, z: 37, r: 12, text: 'Lleva a Saúl al puerto', say: [
        [S, 'Hoy no me van a llamar. Pero si no voy, encima es culpa mía.'],
        [N, 'Tú preséntate. Lo otro ya es cosa de ellos.'],
        [S, 'Para un momento en la Estación Marítima. Un minuto.'], [N, 'Tus minutos los conozco yo.']
      ]},
      {id: 'papel', type: 'errand', save: true, who: S, path: [[-85.6, 32.6]], seconds: 7, text: 'Espera a Saúl. Si tarda, pita', horn: [[S, '¡Que ya voy, que ya voy!']], back: [[N, '¿Qué le has dado?'], [S, 'Un papel. Con la hora.'], [N, '¿La hora de qué?'], [S, 'Del viento, Nere. De qué va a ser.']]},
      {id: 'zona', type: 'goto', on: 'car', x: -48, z: -315, r: 14, limit: 170, text: 'Deja a Saúl en la zona de camiones antes de las siete'},
      {id: 'listin', type: 'goto', on: 'foot', x: -46, z: -316.5, r: 4, text: 'Acompáñalo a pie hasta el listín de Toñi'},
      {id: 'tacha', type: 'talk', text: 'Escucha a Toñi', say: [
        [T, 'Hombre, el desaparecido. Dos semanas llevo tachándote.'],
        [N, 'Me dijo que venía todos los días.'],
        [T, 'Y viene, hija. Hasta la puerta.']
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
    cast: [
      {who: M, x: -254, z: 3603, a: -1.2, from: 0, to: 'duda'}, {who: R, x: -255.4, z: 3600.6, a: -1.4, from: 0, to: 'duda'},
      {who: M, x: -245, z: 3606, a: 1.57, from: 'nada', to: 'orilla', eye: {reach: 46, sweep: .75}}, {who: R, x: -249, z: 3588, a: 1.2, from: 'nada', to: 'orilla', eye: {reach: 30, sweep: .9}},
      {who: C, x: -151, z: 995.1, a: -1.57, from: 'muelle', to: 'vuelta'}
    ],
    buoy: {x: -170, z: 3600, to: 'orilla'},
    gear: [{from: 'nada', to: 'orilla', list: [['boat', -262, 3571, .5], ['boat', -258, 3580, 1.2], ['boat', -268, 3566, .1]]}],
    steps: [
      {type: 'goto', on: 'car', x: -433, z: 3646, r: 12, text: 'Conduce hasta la Calle Ballena, en Getares'},
      {id: 'baja', type: 'goto', on: 'foot', save: true, x: -250, z: 3600, r: 8, text: 'Baja a la orilla'},
      {id: 'duda', type: 'choice', small: 'Dos hombres con zapatos de calle', title: '¿De quién es la boya?', text: 'Contéstales', say: [
        [M, 'Buenos días. ¿Esa boya tiene dueño?'], [N, 'Todas. Por eso flotan.'], [R, 'Le ha preguntado de quién es.']], options: [
        {text: 'De un amigo', tag: 'amigo', sets: ['boya_de_un_amigo'], say: [[N, 'De un amigo.'], [M, 'Pues su amigo tiene buen sitio. Dígaselo.']]},
        {text: 'De nadie', tag: 'nadie', sets: ['boya_de_nadie'], say: [[N, 'De nadie. La trae el mar y se la lleva el mar.'], [M, 'Eso mismo pensábamos nosotros.']]},
        {text: '¿Tú qué quieres, comprarla?', tag: 'venta', sets: ['boya_en_venta'], say: [[N, '¿Tú qué quieres, comprarla?'], [R, 'Mi jefe compra coches.'], [N, 'Pues esto no tiene ruedas.']]}
      ]},
      {id: 'nada', type: 'goto', on: 'swim', save: true, x: -170, z: 3600, r: 6, text: 'Nada hasta la boya'},
      {type: 'dive', x: -170, z: 3600, r: 10, text: 'Bucea para soltar el cabo', say: [
        [N, 'Mira cómo está esto de alga. No me extraña que no pesque.']
      ]},
      {type: 'talk', text: 'El cabo pesa demasiado', say: [[N, 'Esto no sube. Aquí abajo hay algo más que un ancla.']]},
      {type: 'dive', x: -170, z: 3600, r: 10, text: 'Vuelve a bajar y mira qué hay atado al cabo'},
      {id: 'orilla', type: 'sneak', on: 'any', save: true, why: 'caught', x: -262, z: 3560, r: 9, text: 'Vuelve por la orilla norte sin que te vean: bajo el agua y agachada entre las barcas', say: [
        [N, 'Esto no es una nasa. Y esto no lo ha atado Curro, que hace los nudos bien.'],
        [N, 'Precintado. Aquí te quedas, bonito, en el fondo.'],
        [N, 'Siguen en la arena. Y ahora con prismáticos.']
      ]},
      {id: 'muelle', type: 'goto', on: 'any', save: true, x: -155, z: 995, r: 10, text: 'Lleva el cabo al muelle, al Remedios'},
      {id: 'prueba', type: 'gates', boat: [-120, 1230], board: 'Prueba el motor: sube a la lancha de El Saladillo', text: 'Pasa entre las balizas con Curro al teléfono', say: [
        [C, 'Coge la lancha del pantalán, que lleva mi motor de repuesto, y dime cómo respira.']], spots: [
        {x: -60, z: 1180, say: [[C, 'Acelera. Ahora no. Ahora. ¿Lo oyes? Tose.']]},
        {x: 30, z: 1130, say: [[N, 'Tose porque lleva gasolina buena, Curro. No está acostumbrado.']]},
        {x: -60, z: 1200}
      ]},
      {id: 'vuelta', type: 'goto', on: 'any', x: -155, z: 995, r: 12, text: 'Vuelve con Curro'}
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
    cast: [{who: V, x: 107, z: -437, a: -2.2, from: 0, to: 'trepa', eye: {reach: 13, sweep: 1.3}}],
    gear: [{from: 'pie', to: 'corre', list: [['pallets', 128, -437, .2], ['block', 152, -447, 1.2], ['pallets', 160, -433, .5]]}],
    steps: [
      {type: 'goto', on: 'car', x: 93, z: -447, r: 12, text: 'Conduce hasta el muelle de la grúa y deja el coche fuera'},
      {id: 'garita', type: 'sneak', soft: 'visto', save: true, x: 118, z: -444, r: 7, text: 'Pasa por detrás de la garita sin que te vea el vigilante', seen: [[V, '¡Eh! ¡Ahí no se puede estar!'], [N, 'Ya me iba. Hacia arriba.']]},
      {id: 'trepa', type: 'goto', on: 'foot', x: 240.2, z: -389.1, r: 7, minY: 46, text: 'Trepa por los contenedores de borde amarillo hasta la punta de la grúa'},
      {id: 'mira', type: 'wait', save: true, x: 240.2, z: -389.1, r: 9, minY: 46, seconds: 12, text: 'Mira el muelle', say: [
        [N, 'Ahí estás. Y ese coche no es de la estiba.'],
        [N, 'No llevas nada, Saúl. Solo miras. ¿Qué estás mirando?']
      ]},
      {id: 'pie', type: 'fight', save: true, text: 'Sal viva de ahí: dispara, rodéalos o corre al coche', escape: {x: 95, z: -447, r: 9, tag: 'esquiva'}, chat: [[1, [[N, 'Uno ha mirado para arriba. Abajo, Nerea. Ya.']]]],
        fight: {max: 2, near: [156, -437, 58], waves: [{foes: [man(172, -436), man(140, -442)], say: [[M, '¡Baja, que hablamos!'], [N, '¡Si quisieras hablar no traerías eso!']]}]}},
      {id: 'corre', type: 'enter', text: 'Corre al coche'},
      {id: 'sigue', type: 'ride', save: true, seconds: 34, text: 'La berlina negra te sigue: sal del muelle', chase: {cars: [{...BERLINA, arm: null}], gap: 15},
        ifs: [['boya_de_un_amigo', [[N, 'Estos son los de la boya. Los del amigo.']]], ['boya_de_nadie', [[N, 'Estos son los de la playa. Los de la boya de nadie.']]], ['boya_en_venta', [[N, 'Los de los coches. Ahora entiendo qué compran.']]]]},
      {id: 'patrulla', type: 'lose', save: true, police: 1, chase: false, text: 'Una patrulla: el coche negro se va y tú te quedas. Despístala', say: [
        [T, 'Te han visto desde la garita. Sal ya, y no me conoces.'],
        [N, 'Y los otros, tan tranquilos. Muy bien.']
      ]},
      {id: 'casa', type: 'goto', on: 'any', ...TALLER, text: 'Vuelve al taller', say: [
        [N, 'Toñi, me han disparado.'], [T, '¿Te han dado?'], [N, 'No.'], [T, 'Pues entonces te han avisado. Vete a tu casa.']
      ]}
    ],
    outro: [
      [N, 'Saúl. ¿Qué hacías en el puerto a las dos?'],
      [S, 'Mirar el viento.'],
      [N, 'El viento se mira gratis desde tu casa.'],
      [S, '¿Estabas tú arriba?'], [N, '¿Arriba de qué?'], [S, 'De nada.']
    ],
    fail: [], reward: {cash: 0, casa: -2, rastro: 1}, sets: ['nerea_sabe_del_muelle'], unlocks: ['P05']
  },
  {
    id: 'P04', title: 'Factura pendiente', player: 'nerea', giver: N, via: 'persona',
    start: {...TALLER, place: 'Taller de El Saladillo'},
    requires: ['P01'], hour: 13, rate: .1, weather: 'poniente', holes: [25, 200],
    intro: [
      [N, 'Siete meses arreglándole el barco a Medrano. Siete. Y me manda una foto del coche nuevo.'],
      [S, 'Está en el polígono Cortijo Real, con las llaves puestas. Me lo ha dicho un pajarito.'],
      [N, 'Tus pajaritos me empiezan a preocupar.']
    ],
    props: [{kind: 'hatchback', paint: 0x8d939a, x: -2660, z: 1702, a: 1.2, from: 0, to: 'cobra'}, {kind: 'crossover', paint: 0x39505f, x: -2680, z: 1713, a: .3, from: 0, to: 'cobra'}, {kind: 'van', paint: 0xd9dcd8, x: -2654, z: 1732, a: 1.6, from: 0, to: 'cobra'}],
    gear: [{from: 0, to: 'cobra', list: [['pallets', -2667, 1709, .3], ['pallets', -2675, 1730, .1], ['drums', -2650, 1722, 0], ['block', -2683, 1724, 1.4]]}],
    steps: [
      {type: 'goto', on: 'any', x: -2688, z: 1664, r: 34, text: 'Ve al polígono Cortijo Real y deja el coche lejos del patio'},
      {id: 'cobra', type: 'steal', save: true, spawnAt: 170, text: 'Llévate el deportivo de Medrano: por la calle este, con ruido o por las malas',
        vehicle: {kind: 'sports', paint: 0xe0b21a, x: -2670, z: 1719, a: 0, exact: true}, say: [[N, 'Cuatro vigilantes para un coche. Para pagarme a mí no había nadie.']],
        lure: {x: -2660, z: 1650, r: 13, verb: 'Hacer saltar la alarma de un coche', say: [[V, '¿Y esa alarma? Ve tú a mirar.']]},
        fight: {max: 2, waves: [{foes: [
          man(-2664, 1712, 'pistol', {idle: true, hot: 17, a: 0}), man(-2676, 1724, 'pistol', {idle: true, hot: 17, a: -1.6}), man(-2658, 1726, 'pistol', {idle: true, hot: 16, a: 1.8}),
          man(-2645, 1716, 'pistol', {idle: true, hot: 15, beat: [[-2645, 1716], [-2652, 1692], [-2645, 1735]], stop: 4})]}]}},
      {id: 'huye', type: 'drive', pass: true, save: true, x: -705, z: 1685, r: 45, text: 'Llega al Acceso Sur con los vigilantes detrás',
        say: [[V, '¡Señora, que eso es del jefe!'], [N, '¡Y lo mío también!']],
        chat: [[16, [[N, 'Siete meses de factura y me disparan a mí. Este país está mal montado.']]]],
        chase: {cars: [{kind: 'crossover', paint: 0x2b3036}, {kind: 'saloon', paint: 0x8d939a}], gap: 14}},
      {id: 'aviso', type: 'lose', save: true, police: 2, chase: false, text: 'Los vigilantes se paran y han llamado a la policía: despístala', say: [
        [N, 'Que no es robar. Es cobrar con prisa.']
      ]},
      {type: 'drive', ...TALLER, text: 'Lleva el deportivo al taller sin destrozarlo'}
    ],
    outro: [
      [N, 'Dile a tu jefe que cuando pague se lo devuelvo lavado.'],
      [S, 'Ya ha pagado. En efectivo. Con propina.'],
      [N, '¿Y a ti por qué te ha pagado a ti?']
    ],
    ends: [{if: t => t.agujero, sets: ['deportivo_agujereado'], outro: [
      [S, '¿Eso son balazos?'], [N, 'Extras.'],
      [N, 'Dile a tu jefe que cuando pague se lo devuelvo lavado.'],
      [S, 'Ya ha pagado. En efectivo. Con propina.'],
      [N, '¿Y a ti por qué te ha pagado a ti?']]}],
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
    cast: [{who: S, x: -66, z: -3627, a: -1.2, from: 'corre', to: 'sube'}, {who: G, x: -63, z: -3624.5, a: -1.4, from: 'corre', to: 'sube'}, {who: S, ride: true, from: 'sacalos', to: 'aparca'}, {who: G, ride: true, from: 'sacalos', to: 'aparca'}],
    gear: [{from: 'corre', to: 'sube', list: [['boat', -71, -3632, .5], ['boat', -61, -3619, 1.2], ['wall', -76, -3626, 0], ['boat', -58, -3630, .9], ['wall', -86, -3621, .5], ['boat', -55, -3606, 1.5]]}],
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
      {type: 'lose', save: true, text: 'Ahora, piérdelas'},
      {id: 'corre', type: 'drive', save: true, pass: true, x: -90, z: -3628, r: 24, text: 'Vuelve a por ellos: final de la Calle Cabo San Ceprián', say: [
        [S, 'Nere, se han ido los guardias.'], [N, '¡Pues sal!'], [S, 'Es que no estaban solos los guardias.'],
        [G, 'que hay un coche negro en la punta y que no es de nadie de aquí que lo he mirado yo']
      ]},
      {id: 'playa', type: 'fight', save: true, x: -72, z: -3627, r: 42, text: 'Defiende a Saúl y a Grillo', say: [
        [N, '¡Abajo los dos! ¡Y tú, Grillo, deja de contar lo que pasa!']],
        guard: [{who: S, at: [-66, -3626.5], hurt: [[S, '¡Nere! ¡Que me han dado!'], [S, 'No puedo. No puedo más, Nere.']]}, {who: G, at: [-63.4, -3623.8], hurt: [[G, 'en el brazo en el brazo que me han dado en el brazo'], [G, 'que me muero Saúl que esta vez es de verdad']]}],
        fight: {max: 2, gap: 18, waves: [
          {foes: [man(-105, -3640), man(-115, -3650), man(-118, -3642)], say: [[M, '¡El chico! ¡Queremos hablar con el chico!']]},
          {car: {kind: 'pickup', paint: 0x23262d, path: [[-190, -3660], [-112, -3646]], v: 14}, foes: [man(0, 0, 'sawnoff', {hp: 55}), man(0, 0), man(0, 0)], say: [[G, 'que nos disparan Saúl que nos están disparando a nosotros que yo ni siquiera he cenado']]},
          {foes: [man(-60, -3588, 'smg'), man(-63, -3592, 'smg')], say: [[S, '¡Por la arena! ¡Vienen por la arena!'], [G, 'las llaves que las tenía yo que las tenía en el bolsillo de atrás']]}]}},
      {id: 'sube', type: 'board', car: true, who: [S, G], text: 'Coge la patrulla y sácalos de ahí'},
      {id: 'sacalos', type: 'drive', save: true, clear: true, x: -684, z: -949, r: 14, text: 'Deja la patrulla en la Calle Estadio, sin nadie detrás', say: [
        [G, 'en un coche de policía voy la primera vez que voy y voy huyendo'], [N, 'Agáchate, que no te vean la cara de huir.']],
        chat: [[26, [[N, '¿Quiénes son, Saúl?'], [S, 'Los que venden coches.'], [N, 'No me lo digas ahora, que conduzco.']]]],
        chase: {cars: [BERLINA, {kind: 'crossover', paint: 0x23262d}], gap: 14, off: {x: -700, z: -1330, r: 190, say: [[S, 'Dan la vuelta. Nere, dan la vuelta.']]}}},
      {id: 'aparca', type: 'exit', x: -684, z: -949, r: 20, chase: false, save: true, text: 'Bien aparcada. Bájate y vete andando'}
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
    cast: [{who: S, x: -157, z: 2500.1, a: -1.57, from: 'mochila', to: 'decide'}],
    gear: [{from: 0, to: 'mochila', list: [['boat', -146, 1283, .5], ['boat', -160, 1278, 1.2], ['pallets', -152, 1291, .2], ['drums', -166, 1284, 0], ['block', -140, 1299, 1.2]]}],
    steps: [
      {id: 'defiende', type: 'fight', x: -148, z: 1284, r: 45, text: 'Se ha ido la luz del muelle. Defiende el taller', say: [
        [N, 'Las farolas. Las cinco a la vez no se funden.'], [M, '¡Señorita! ¡La mochila y nos vamos! ¡Que está lloviendo!']],
        fight: {max: 2, gap: 14, wait: 5, waves: [
          {foes: [man(-190, 1330), man(-184, 1334), man(-178, 1328)]},
          {foes: [man(-120, 1312, 'sawnoff', {hp: 55}), man(-196, 1240), man(-190, 1236)], say: [[N, 'Un compresor. Un compresor nuevo cuesta novecientos euros, desgraciados.'], [R, '¡Por detrás! ¡Id por detrás, por el muelle!']]}]}},
      {id: 'mochila', type: 'enter', save: true, text: 'Mete la mochila en un coche', say: [[N, 'Esto se va de aquí esta noche. Y yo con ello.']]},
      {id: 'decide', type: 'branch', save: true, clear: true, text: 'Pierde al coche negro y decide', say: [[N, 'Ahí está el negro. Ni dispara ni adelanta. Espera a ver dónde paro.']],
        chase: {cars: [{...BERLINA, arm: null}], tail: true, slack: true, gap: 26}, options: [
        {id: 'mar', on: 'any', x: 1175, z: 5708, r: 14, text: 'Tíralo al mar en Punta Carnero',
          say: [
            [N, 'Que se lo quede el levante, que es de donde viene.'],
            [S, 'Eso no era mío todavía. Ahora lo debo.']
          ],
          reward: {cash: 0, casa: 8, nombre: -4}, sets: ['mochila_al_mar', 'saul_debe_6000']},
        {id: 'saul', on: 'any', x: -162, z: 2500.4, r: 12, text: 'Devuélveselo a Saúl en la Calle de la Trucha',
          say: [
            [N, 'Toma. Y no me lo escondas en el taller. Escóndete tú.'],
            [S, 'Es para el barco de mi padre. Solo hasta que salga el barco.'],
            [S, '¿Qué te ha pasado en la mano?'], [N, 'Tu trabajo.']
          ],
          reward: {cash: 500, casa: -4, nombre: 4}, sets: ['mochila_devuelta']}
      ]},
      {type: 'goto', on: 'any', chase: false, save: true, ...TALLER, text: 'Vuelve al taller antes de que amanezca'},
      {id: 'barre', type: 'visit', on: 'foot', r: 3.4, seconds: 9, verb: 'Barrer', doing: 'Barriendo', text: 'Barre los cristales antes de que amanezca', spots: [{x: -150, z: 1281}, {x: -157, z: 1275.5}, {x: -164, z: 1271}]}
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
    cast: [{who: T, x: -44.5, z: -318, a: 2.4, from: 0, to: 0}, {who: G, x: -512, z: -252, a: 0, from: 'grillo', to: 'grillo'}, {who: G, x: -533.5, z: -137.5, y: 16.2, a: 1.57, from: 'mirar', to: 'turno2'}, {who: B, x: -512, z: -112, a: -1.57, from: 'bea', to: 'bea'}],
    steps: [
      {id: 'trabajos', type: 'jobs', hour: 9, text: 'Busca trabajo a pie por el centro', jobs: [
        {x: -474, z: 80, name: 'Mercado', steps: [
          {type: 'carry', x: -470, z: 120, r: 4, tag: 'melon', text: 'Lleva las cuatro cajas de melones al otro puesto sin correr', say: [['Tendero', 'Cuatro cajas, de aquí allí. Quince euros. Y no me corras, que ruedan.']], oops: [['Tendero', '¡El melón! ¡Que ese ya no lo vendo!'], ['Tendero', 'Otro. Tú sigue, que hago gazpacho.']]}],
         done: [['Tendero', 'Doce euros.'], [S, 'Dijo quince.'], ['Tendero', 'Quince eran con los melones enteros.']], cash: 12},
        {x: -634, z: -170, name: 'Folletos', steps: [
          {type: 'hand', count: 10, text: 'Reparte los folletos del gimnasio', say: [[S, 'Diez folletos de un gimnasio. A ver quién tiene ganas.']], told: [
            ['Señora', '¿Un gimnasio? ¿Tú me has visto?'], [S, 'Por eso, señora. Le hacen descuento.'], ['Señora', 'Dáselo a mi yerno, que está en el sofá desde marzo.'], [S, 'El primer mes es gratis. El segundo, se arrepiente.'], ['Señora', 'Ponlo en ese banco, hijo, que ya lo leerá alguien.']]}],
         done: [[S, 'Me los han devuelto casi todos.']], cash: 10},
        {x: -648, z: -151, name: 'Globos', steps: [
          {type: 'wait', x: -648, z: -151, r: 7, seconds: 9, text: 'Vigila el puesto de globos', say: [[S, 'Ocho euros por mirar globos. Esto sí que es mirar gratis.']]},
          {type: 'catch', toy: 'balloon', v: 4.4, path: [[-646, -148], [-640, -140], [-637, -130], [-640, -122], [-652, -121]], text: 'Se ha escapado un delfín. ¡Cógelo!', say: [[S, '¡El delfín! ¡Eh, el delfín!']]}],
         done: [[S, 'Ocho euros. Y casi se me va un delfín.']], cash: 8}
      ]},
      {id: 'grillo', type: 'goto', on: 'foot', save: true, x: -508, z: -254, r: 6, hour: 12.5, text: 'Grillo te espera en la Avenida Virgen del Carmen', say: [
        [G, 'primo sube que tengo una cosa que no es nada malo que es mirar']
      ]},
      {type: 'cut', title: 'Mediodía', below: 'Cuatro plantas por la escalera del portal', hour: 12.7, x: -533, z: -141, y: 16.2, a: 1.57},
      {id: 'mirar', type: 'talk', text: 'Escucha a Grillo', say: [
        [G, 'que es mirar tío que te pagan por mirar que eso lo haces tú gratis'],
        [S, '¿Mirar qué?'],
        [G, 'los de azul oscuro y los verdes esos me los cantas los municipales no que esos van a poner multas']
      ]},
      {id: 'turno1', type: 'watch', text: 'Avisa solo de la Policía Nacional y la Guardia Civil', minY: 16.2, reach: 95, every: 9,
        path: [[-505, -509], [-476, 207]], law: ['nacional', 'guardia'],
        cars: ['taxi', 'nacional', 'saloon', 'police', 'guardia', 'van', 'delivery', 'nacional'],
        right: [[G, 'ese ese apuntado'], [G, 'visto oído y avisado'], [G, 'qué ojo tienes parece que naciste en una farola']],
        wrong: [[G, 'eso no es nada primo no me gastes la voz'], [G, 'ahí no hay nadie Saúl por favor']],
        local: [G, 'que ese es municipal que va a por un vado'],
        missed: [[G, 'ha pasado uno y no has dicho ni mu'], [G, 'primo ese era ese era']]},
      {id: 'bea', type: 'still', save: true, seconds: 24, text: 'Bea ha entrado en el portal. Agáchate y no hagas ruido', say: [
        [G, 'la Bea la Bea que ha entrado la Bea en el portal al suelo primo al suelo']],
        chat: [[7, [[B, 'Policía Local. Me han llamado por ruido en la azotea.']]], [13, [[B, 'Pues yo no oigo nada. Será el viento, señora.']]], [19, [[B, 'Si suben otra vez, me llama. O cierra la puerta, que también funciona.']]]]},
      {id: 'turno2', type: 'watch', save: true, text: 'Segundo turno, más rápido y con dos avenidas', minY: 16.2, reach: 95, every: 6, speed: 14,
        path: [[-505, -509], [-476, 207]], paths: [[-476, 207], [-505, -509]], law: ['nacional', 'guardia'], say: [[G, 'que ya se ha ido que venga que ahora vienen más seguidos']],
        cars: ['ambulance', 'guardia', 'police', 'nacional', 'taxi', 'delivery', 'guardia', 'van', 'nacional', 'police'],
        special: {after: 3, kind: 'saloon', paint: NEGRO, say: [[S, 'Un coche negro. Despacio.'], [G, 'el negro ese no me lo cantes primo el negro ese como si no lo hubieras visto'], [S, '¿De quién es?'], [G, 'de un señor que da las gracias por todo que esos son los peores']],
          quiet: [[S, 'Ese coche negro se ha parado justo debajo.'], [G, '¿qué coche?'], [S, 'Ese. Ha saludado para acá.']]},
        right: [[G, 'ese ese apuntado'], [G, 'visto oído y avisado'], [G, 'qué ojo tienes parece que naciste en una farola']],
        wrong: [[G, 'eso no es nada primo no me gastes la voz'], [G, 'ahí no hay nadie Saúl por favor']],
        local: [G, 'que ese es municipal que va a por un vado'],
        missed: [[G, 'ha pasado uno y no has dicho ni mu'], [G, 'primo ese era ese era']]},
      {type: 'cut', title: '', below: 'De vuelta en la calle', x: -512, z: -112}
    ],
    outro: [[G, 'ochenta pavos por tomar el sol']],
    ends: [
      {if: t => !t.fallo, reward: {cash: 80, nombre: 3}, sets: ['buen_vigia'], outro: [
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
    cast: [{who: M, x: -2267, z: -65.4, a: 1.4, from: 'senales', to: 'senales'}, {who: R, x: -2264.6, z: -65, a: 1.2, from: 'senales', to: 'senales'}],
    props: [{...BERLINA, x: -2261, z: -68, a: 1.57, from: 'senales', to: 'senales'}],
    gear: [{from: 'faro', to: 'sopla', list: [['wall', 1213, 5852, 1.2], ['wall', 1228, 5880, .4], ['block', 1227, 5858, .2], ['pallets', 1228, 5875, .5]]}],
    steps: [
      {id: 'senales', type: 'visit', on: 'any', r: 26, seconds: 4, text: 'Lee las tres señales: el mar, la nube y la bandera',
        chat: [[45, [[H, '¿Tu padre pesca?'], [S, 'Mi padre sale. Pescar es otra cosa.'], [H, 'El mío arreglaba relojes. Decía que la gente no compra un reloj, compra no preguntar.']]]], spots: [
        {x: -433, z: 3646, say: [[S, 'Mar de fondo del este, y aquí no sopla nada. Lo que venga, viene de levante.']]},
        {x: -2252, z: -66, say: [[S, 'Ya se le agarra la nube al Peñón. Eso son dos horas y pico, no más.']],
          start: [[M, 'Mi jefe paga el doble que el viejo.'], [S, 'El viejo todavía no me ha pagado.'], [M, 'Pues más a mi favor.']],
          ask: {small: 'Los del coche negro', title: 'Mil euros por el mismo parte', about: 'Quieren saber a qué hora cambia el viento. Antes que Chano.', options: [
            {text: 'Decirles que no', tag: 'rechazo', say: [[S, 'Ya tengo quien me pregunte la hora.'], [M, 'Usted mismo. Aquí las horas son largas.']]},
            {text: 'Mentirles: «A medianoche»', tag: 'mentira', cash: 1000, say: [[S, 'A medianoche. Clavado.'], [R, 'Apuntado. Y si no, ya volvemos.']]},
            {text: 'No contestar', tag: 'silencio', say: [[S, '…Perdonen, que tengo que mirar una nube.'], [M, 'Mírela, mírela. Que nosotros le miramos a usted.']]}]}},
        {x: -391, z: -397, say: [[S, 'La bandera, floja y dando vueltas. El poniente se está muriendo. Pasadas las ocho, ni antes ni después.']]}
      ]},
      {type: 'choice', save: true, phone: true, small: 'Chano', title: '¿A qué hora?', about: 'Chano espera al teléfono.', text: 'Contesta a Chano', options: [
        {text: 'A las ocho y diez', tag: 'hora', say: [[S, 'A las ocho y diez.'], [H, 'Me gusta la gente que se equivoca con minutos.']]},
        {text: 'A las seis', say: [[S, 'A las seis.'], [H, 'Pronto me parece.']]},
        {text: 'De madrugada', say: [[S, 'De madrugada.'], [H, 'De madrugada no me sirve. Pero apuntado queda.']]},
        {text: 'Cuando a usted le venga bien', tag: 'pelota', say: [[S, 'Cuando a usted le venga bien.'], [H, 'Para que me digan eso ya tengo gente.']]}
      ]},
      {type: 'choice', small: 'Chano', title: '¿Y de dónde?', text: 'Contesta a Chano', options: [
        {text: 'Levante', tag: 'viento', say: [[S, 'Levante. Y del que tira macetas.']]},
        {text: 'Poniente', say: [[S, 'Poniente.']]},
        {text: 'No va a cambiar', say: [[S, 'Se queda como está.']]}
      ]},
      {type: 'cut', title: 'Las ocho menos veinte', below: 'Dos horas mirando banderas', hour: 19.6},
      {id: 'carnero', type: 'goto', on: 'any', save: true, x: 1200, z: 5790, r: 16, text: 'Ve al faro de Punta Carnero y mira si se cumple', say: [
        [S, 'Ocho y poco. Venga. Sopla.']
      ]},
      {id: 'faro', type: 'fight', save: true, hour: 20.01, x: 1220, z: 5868, r: 40, seconds: 105, timer: 'hora', galeAt: 86, text: 'Aguanta en el faro hasta que cambie el viento',
        chat: [[52, [[S, 'Un minuto. Un minuto más. Sopla, por tu madre.']]], [88, [[S, 'Ahí. Ahí está. Levante.']]]],
        ifs: [['tag:mentira', [[M, '¡A medianoche, decías! ¡Mil euros a medianoche!'], [S, '¡Todavía no son las doce!']]], ['*', [[M, '¡Que se lo venda a otro no, decía el jefe! ¡Que no se lo venda a nadie!'], [S, 'Pero si solo es el viento.']]]],
        fight: {seconds: 105, max: 3, waves: [
          {foes: [man(1200, 5790), man(1196, 5796), man(1206, 5792)]},
          {at: 42, foes: [man(1206, 5818, 'carbine', {role: 'far', hp: 50, brave: true}), man(1240, 5892, 'sawnoff', {hp: 55}), man(1246, 5886, 'sawnoff', {hp: 55})], say: [[R, '¡Subid por detrás, por las piedras!']]}]}},
      {id: 'sopla', type: 'talk', gale: 1, weather: 'levante', text: 'Entra el levante: con el polvo nadie acierta', say: [
        [M, '¡No se ve nada! ¡Vámonos, que esto es polvo!'], [S, 'Las ocho y once. Buenas noches.']]}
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
      {who: 'Quini', x: -806, z: -5094, a: -1.2, from: 'marisma', to: 'suena'}, {who: K, x: -808.4, z: -5095, a: 1.9, from: 'marisma', to: 'suena'},
      {who: 'Vigía', x: -590, z: -5196, a: 1.4, from: 'marisma', to: 'suena', eye: {reach: 24, sweep: 1.1}},
      {who: 'Vigía2', x: -715, z: -5158, a: 1.7, from: 'marisma', to: 'suena', eye: {reach: 22, sweep: 1.0}}
    ],
    steps: [
      {type: 'goto', on: 'car', x: 440, z: -6890, r: 30, text: 'Ve a la carretera de la depuradora'},
      {type: 'tail', save: true, text: 'Sigue a la furgoneta sin acercarte ni perderla', spawnAt: 150, near: 20, far: 170, speed: 14,
        vehicle: {kind: 'van', paint: 0xf2f2ef, x: 422, z: -6960}, path: [[-397, -5337]], go: [[S, 'Ahí va. Dos coches por medio y las manos quietas.']],
        feint: {path: [[560, -5960]], seconds: 6, say: [[S, 'Se para. ¿Por qué se para?']], back: [[S, 'Da la vuelta. Quieto. Eres un coche aparcado, Saúl.']]}},
      {type: 'goto', on: 'any', save: true, x: -400, z: -5345, r: 45, text: 'Acércate a donde ha parado'},
      {type: 'exit', text: 'Baja del coche: por la marisma se sigue a pie'},
      {id: 'marisma', type: 'sneak', save: true, x: -789, z: -5106, r: 11, text: 'Cruza la marisma agachado y sin espantar a los pájaros',
        birds: [[-520, -5215], [-655, -5175], [-760, -5190]], scare: [[S, 'Los flamencos. Muy bien, Saúl. Quédate quieto.']], say: [
          [S, 'Hay dos mirando. Agachado y por detrás.']]},
      {id: 'escucha', type: 'talk', text: 'Escucha', say: [
        ['Quini', 'Chano está viejo. Lo que no le cuentas no le duele.'],
        [K, '¿Y si se entera?'],
        ['Quini', 'Chano solo se entera de la hora.'],
        [K, 'No quiero su dinero, Quini. Quiero su reloj.']
      ]},
      {id: 'suena', type: 'talk', ring: true, text: 'Tu teléfono. Chano, a su hora', say: [
        ['Quini', '¿Quién anda ahí?'], [S, 'Nadie. Un flamenco.'], [K, 'Pues tráigame al flamenco, haga el favor.']]},
      {id: 'juncos', type: 'goto', on: 'foot', save: true, x: -450, z: -5320, r: 14, text: 'Huye entre los juncos hacia el coche: agachado no te ven',
        fight: {max: 2, waves: [{foes: [man(-590, -5196, 'pistol', {torch: true}), man(-715, -5158, 'pistol', {torch: true}), man(-660, -5180, 'pistol', {torch: true})]}]}},
      {id: 'blanca', type: 'steal', save: true, spawnAt: 150, lame: 'Te han pinchado las ruedas: así no llegas. La furgoneta blanca', text: 'Te han pinchado las ruedas. La furgoneta blanca, no: llévatela',
        vehicle: {kind: 'van', paint: 0xf2f2ef, x: -428, z: -5338, a: 1.2, exact: true}, say: [[S, 'Las cuatro. Me han pinchado las cuatro.'], [S, 'La de Chano, en cambio, está perfecta.']],
        fight: {max: 3, waves: [{foes: [man(-424, -5346), man(-434, -5344), man(-416, -5340, 'smg')], say: [[M, '¡Ahí viene el flamenco!']]}]}},
      {id: 'comisaria', type: 'drive', save: true, pass: true, x: -1312, z: -3030, r: 26, text: 'Escapa con la furgoneta: aparca delante de la Comisaría', say: [
        [S, 'Delante de la policía. Ahí no entran.']],
        chase: {cars: [BERLINA, {kind: 'crossover', paint: 0x23262d}], gap: 14, off: {x: -1312, z: -3030, r: 170, say: [[S, 'Se dan la vuelta. Claro que se dan la vuelta.']]}}},
      {id: 'quien', type: 'choice', save: true, phone: true, chase: false, small: 'Chano', title: '¿Quién es?', about: 'Es Quini. Lleva doce años con él.', text: 'Contesta a Chano',
        say: [[H, 'Te noto sofocado.'], [S, 'Es que me ha llamado usted en mal momento.'], [H, 'Yo llamo a mi hora.']], options: [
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
    fail: ['vehicleDestroyed'], reward: {rastro: 1}, sets: [], unlocks: ['M10']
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
    cast: [
      {who: E, x: -621, z: -146, a: 2.6, from: 0, to: 'ata'}, {who: N, follow: true, from: 0, to: 'final'},
      {who: E, x: -469, z: 83.4, a: 1, from: 'mercado', to: 'llama2'}, {who: K, x: -466, z: 86, a: -1, from: 'mercado', to: 'llama2'},
      {who: E, x: -621, z: -146, a: 2.6, from: 'carmen', to: 'final'}
    ],
    cans: {from: 'arrastra', to: 'final', snag: [[N, 'Que se enganchan. Sin correr, que esto no es una carrera.']]},
    steps: [
      {id: 'bares', type: 'visit', on: 'foot', r: 6, seconds: 5, text: 'Reúne latas por los bares con Nerea', spots: [
        {x: -629, z: -38, verb: 'Aceptar la apuesta', doing: 'Memorizando la barra', start: [[N, 'Dice que si aciertas lo que han pedido los del fondo, te las regala.'], [S, 'Dos cafés, un manchado y un poleo.']],
          ask: {small: 'El bar', title: '¿Qué han pedido los del fondo?', options: [
            {text: 'Dos cafés, un manchado y un poleo', say: [[N, 'Clavado. Si es que miras hasta lo que no hace falta.']]},
            {text: 'Un café, dos manchados y un poleo', say: [[N, 'Casi. Nos las da por pena, que también vale.']]},
            {text: 'Dos poleos y un café', say: [[N, 'Ni una. Nos las da por pena, que también vale.']]}]},
          say: [[N, 'Dos de tomate y una de melva. La de melva huele.'], [S, 'Mejor. Así nos oyen y nos huelen.']]},
        {x: -739, z: -146, verb: 'Fregar los vasos', doing: 'Fregando cuatro vasos', seconds: 8, start: [[S, 'Cuatro vasos a cambio de las latas. Trato hecho.']], say: [[N, 'De este bar me echaron con quince años.'], [S, 'Y a mí contigo.']]},
        {x: -571, z: -145, verb: 'Saludar', doing: 'Saludando', seconds: 3, start: [[S, 'Buenas, don Matías.'], [N, 'Don Matías ya no saluda a nadie, Saúl.'], [S, 'Ya. Pero yo sí.']], say: [[S, 'Con estas van siete. Siete es buen número.']]}
      ]},
      {type: 'goto', on: 'foot', save: true, x: -624, z: -150, r: 8, text: 'Vuelve con Encarna a la Plaza Alta'},
      {id: 'nudo', type: 'choice', small: 'As de guía', title: '¿En qué orden?', text: 'Ata las latas', first: [[N, 'Eso se ha soltado antes de atarse.'], [S, 'Espera. Otra vez.']], options: [
        {text: 'Vuelta, por dentro y tiro'}, {text: 'Por dentro, vuelta y tiro'}, {text: 'Tiro, y que Dios reparta'}]},
      {id: 'ata', type: 'talk', text: 'Ata las latas', say: [
        [S, 'As de guía. Vuelta, por dentro y tiro.'], [N, '¿Desde cuándo sabes hacer un nudo?'], [S, 'Desde que nadie me mira.']
      ]},
      {id: 'arrastra', type: 'goto', drag: true, save: true, on: 'foot', x: -629, z: -38, r: 8, text: 'Arrastra las latas por el centro, a paso tranquilo'},
      {type: 'choice', phone: true, small: 'Llama Chano', title: 'Suena el teléfono', options: [
        {text: 'Dejar que suene', say: [[N, '¿Quién es?'], [S, 'Nadie. Publicidad.']]},
        {text: 'Contestar', tag: 'cogida', note: 'Encarna sigue andando', say: [[H, 'Necesito el viento de esta noche.'], [S, 'Poniente flojo hasta las tres. Tengo que colgar.'], [N, 'Mi madre va ya por la esquina.']]}
      ]},
      {id: 'lata', type: 'catch', toy: 'can', v: 4.6, path: [[-627, -41], [-620, -45], [-615, -48], [-607, -51], [-598, -54], [-592, -50], [-588, -42], [-586, -35], [-555, -15], [-547, -9], [-525, 17], [-504, 42]], text: 'Se ha soltado una lata y baja la cuesta. ¡Corre!', say: [[N, '¡La de melva! ¡Que se va la de melva!']]},
      {id: 'mercado', type: 'goto', drag: true, on: 'foot', save: true, x: -474, z: 80, r: 7, text: 'Sigue hasta el mercado', say: [[S, 'Ya está. Las siete. No falta ninguna.']]},
      {id: 'banco', type: 'talk', text: 'Un señor le cede el banco a Encarna', say: [
        [K, 'Qué bonito que se conserve esto. ¿Es su hijo?'], [E, 'Como si lo fuera.'], [K, 'Entonces cuídelo, Encarna, que hace frío.'],
        [E, 'Qué hombre más educado.'], [S, 'Sí.'], [E, 'Se te ha puesto una cara…']]},
      {id: 'llama2', type: 'choice', phone: true, small: 'Llama Chano', title: 'Otra vez el teléfono', options: [
        {text: 'Dejar que suene', say: [[E, 'Ese cacharro tuyo suena más que las latas.']]},
        {text: 'Contestar', tag: 'cogida', note: 'Son trescientos euros', say: [[H, 'Dime también el de mañana.'], [S, 'Mañana rola. A mediodía.'], [N, 'Saúl. Que es un rato.']]}
      ]},
      {id: 'carmen', type: 'goto', drag: true, on: 'foot', save: true, x: -508, z: -258, r: 8, text: 'Baja por la Avenida Virgen del Carmen', say: [[N, '¿Era él?'], [S, 'Tira de la lata.']]},
      {type: 'choice', phone: true, small: 'Llama Chano', title: 'Tercera llamada', options: [
        {text: 'Apagar el teléfono', tag: 'apagado', say: [[S, 'Ya está. Apagado.'], [N, 'Mira. Si hasta sabes.']]},
        {text: 'Contestar', tag: 'cogida', note: 'Son trescientos euros', say: [[H, 'Baja al paseo. Es un minuto.'], [S, 'Ahora voy.'], [N, 'Un minuto, dice.']]}
      ]},
      {id: 'final', type: 'goto', drag: true, on: 'foot', x: -624, z: -150, r: 8, text: 'Termina la vuelta en la Plaza Alta'}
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
    fail: [], reward: {}, sets: ['noche_de_reyes', 'cotan_sabe_de_encarna'], unlocks: ['M11']
  },
  {
    id: 'M11', title: 'Líquido inflamable', player: 'saul', giver: H, via: 'llamada',
    start: {x: 1168, z: -6379, r: 12, place: 'Polígono de Guadacorte, Los Barrios'},
    requires: ['M10'], hour: 3, rate: .1, weather: 'levante', gale: .25,
    intro: [
      [H, 'La furgoneta está cargada. No fumes, no corras y no me llames.'],
      [S, '¿Qué lleva?'],
      [H, 'Prisa. Y se derrama.']
    ],
    cast: [{who: C, x: 4090, z: -5771, a: -1.2, from: 'playa', to: 'llaves'}, {who: C, x: 4088, z: -5769, a: -1.2, path: [[4096, -5774], [4087, -5768]], v: 2.1, loop: true, stop: 2.4, from: 'descarga', to: 'descarga'}],
    props: [{kind: 'delivery', paint: 0x5a6a72, x: 940, z: -6212, a: .3, from: 0, to: 'patio'}, {kind: 'van', paint: 0x3b4650, x: 966, z: -6212, a: 1.5, from: 0, to: 'patio'}, {kind: 'delivery', paint: 0x7a4a34, x: 969, z: -6238, a: .9, from: 0, to: 'patio'}],
    gear: [{from: 0, to: 'patio', list: [['pallets', 948, -6216, .2], ['pallets', 932, -6222, .1], ['block', 967, -6221, .9], ['drums', 935, -6210, 0], ['pallets', 978, -6226, .4], ['block', 951, -6211, 1.5]]},
      {from: 'llaves', to: 'descarga', list: [['boat', 4078, -5758, .7], ['boat', 4094, -5782, 2], ['wall', 4072, -5770, .3], ['wall', 4100, -5764, 1.2], ['boat', 4104, -5778, 1.1]]}],
    cargo: true, gusts: true,
    steps: [
      {type: 'goto', on: 'any', x: 1190, z: -6410, r: 12, text: 'Ve a por la furgoneta'},
      {type: 'talk', text: 'La furgoneta no está', say: [
        [S, 'Aquí no hay furgoneta.'], [H, 'Ayer había.'], [S, 'Pues alguien ha madrugado.'], [H, 'Son las tres. Eso no es madrugar, eso es robar.'],
        [S, 'Hay rodadas. Y una cancela abierta dos calles más allá.']]},
      {id: 'patio', type: 'steal', save: true, spawnAt: 170, text: 'Recupera la furgoneta en el patio de naves. No dispares cerca: prende', vehicle: {kind: 'van', paint: 0xb9bec4, x: 955, z: -6222, a: 1.2, exact: true},
        frail: [[S, 'La furgoneta no. La furgoneta no, que ardemos todos.'], [S, 'Gotea. Está goteando.']],
        fight: {max: 3, keep: true, near: [955, -6222, 95], waves: [{say: [[M, 'El viejo ya no manda aquí. Díselo cuando te pregunte la hora.']], foes: [
          man(944, -6214, 'pistol', {idle: true, hot: 26}), man(960, -6214, 'pistol', {idle: true, hot: 26, a: 2}), man(961, -6236, 'pistol', {idle: true, hot: 24, a: -1}),
          man(964, -6226, 'sawnoff', {idle: true, hot: 24, hp: 55}), man(930, -6240, 'smg', {idle: true, hot: 22}), man(985, -6235, 'carbine', {idle: true, hot: 34, role: 'far', hp: 50, a: -1.5})]}]}},
      {id: 'taraguilla', type: 'drive', save: true, keepFight: true, x: 1560, z: -7820, r: 26, pass: true, text: 'Sal hacia Taraguilla sin golpes ni frenazos, con dos coches detrás',
        say: [[S, 'Se menea sola con el viento. Suave, Saúl. Como si fuera durmiendo alguien.']],
        chase: {cars: [BERLINA, {kind: 'crossover', paint: 0x23262d}], gap: 16}},
      {id: 'recta', type: 'drive', save: true, chase: false, x: 4085, z: -5766, r: 13, text: 'Lleva la carga a Puente Mayorga sin golpes ni frenazos',
        chat: [[4, [[S, 'Han visto algo y se han dado la vuelta. Eso no me gusta.']]]],
        block: {x: 2255, z: -6700, seconds: 40, off: [2267, -7292],
          say: [[S, 'Luces. Un control en mitad de la recta. A estas horas.']],
          caught: [['Agente', '¡Alto, Guardia Civil! Pare el motor.'], [S, 'Ahora no. Ahora no.']],
          clear: [[S, 'Se van. Cuarenta segundos y se van.']]},
        drop: {id: 'deja', to: 'end', tag: 'abandona', say: [[S, 'Ahí se queda. Que la encuentre quien la tenga que encontrar.']]}},
      {id: 'playa', type: 'lose', text: 'Que no te sigan hasta aquí'},
      {id: 'llaves', type: 'exit', leaves: true, x: 4085, z: -5766, r: 40, text: 'Baja y entrega las llaves'},
      {id: 'descarga', type: 'fight', save: true, x: 4086, z: -5768, r: 40, seconds: 95, timer: true, text: 'Defiende a Curro mientras descarga', say: [
        [S, '¿Papá?'], [C, 'Luego. Ahora agáchate, que vienen.']],
        guard: [{who: C, hurt: [[C, 'No es nada. Me ha rozado.'], [C, 'Saúl. Date prisa, hijo.']]}],
        chat: [[24, [[C, '¡No tires para acá, que esto prende!'], [S, '¡Pues agáchate!'], [C, '¡Agachado no se descarga!']]], [70, [[C, 'Cuatro garrafas. Me quedan cuatro.']]]],
        fight: {seconds: 95, max: 3, waves: [
          {at: 3, foes: [man(4060, -5722), man(4054, -5726), man(4066, -5720)], say: [[M, '¡La gasolina es del jefe! ¡Fuera de la furgoneta!']]},
          {at: 32, foes: [man(4096, -5806), man(4102, -5802), man(4090, -5808, 'smg')], say: [[S, '¡Por el norte!']]},
          {at: 62, foes: [man(4130, -5760, 'rifle', {role: 'far', hp: 55}), man(4056, -5724), man(4100, -5804, 'sawnoff', {hp: 55})], say: [[R, '¡Por los dos lados! ¡Ahora!']]}]}},
      {type: 'talk', text: '', say: [[C, 'Ya está. Vacía. Ya no se queda aquí nada que prenda.']]}
    ],
    outro: [],
    ends: [
      {if: t => t.abandona, reward: {cash: 0, nombre: -4, casa: 2}, sets: ['carga_abandonada'], outro: [
        [H, 'Me has costado una furgoneta.'], [S, 'Le he ahorrado un conductor.'], [H, 'Ya veremos qué era más caro.']]},
      {reward: {cash: 1500, rastro: 6}, sets: ['curro_descargo_gasolina'], outro: [
        [S, '¿Papá? ¿Qué haces tú aquí?'], [C, 'Lo mismo que tú. Pagar un motor.'],
        [S, 'Tú no tenías que estar.'], [C, 'Tú me llenaste el depósito. Yo solo quise saber de qué.'],
        [C, 'Tienes buena puntería. Ojalá no lo supiera.']]}
    ],
    fail: ['vehicleDestroyed'], reward: {}, sets: [], unlocks: ['M12']
  },
  {
    id: 'M12', title: 'El Remedios', player: 'saul', giver: N, via: 'llamada', closing: 'Fin del Acto I',
    start: {x: -222, z: -3525, r: 10, place: 'El Rinconcillo'},
    requires: ['M11'], hour: 7, rate: .1, weather: 'despejado',
    intro: [
      [G, 'un café con leche y media tostada que me la he comido yo las dos medias'],
      [S, 'Las siete menos cinco. Mira el agua, Grillo. Hoy sale todo el mundo.'],
      [G, 'pues ese que viene no sale ese entra']
    ],
    cast: [
      {who: G, x: -227, z: -3521, a: 1.2, from: 'calle', to: 'suelo'}, {who: K, x: -205, z: -3520.4, a: -1.7, from: 'suelo', to: 'suelo'},
      {who: C, x: -151, z: 995.1, a: -1.57, from: 'cruza', to: 'muelle'}, {who: 'Agente', x: -154.6, z: 992.6, a: 1.9, from: 'cruza', to: 'muelle'}, {who: 'Agente2', x: -154.8, z: 997.6, a: 1.2, from: 'cruza', to: 'muelle'},
      {who: N, x: -178, z: 984, a: 1.9, from: 'cruza', to: 'barco'}
    ],
    props: [{kind: 'guardia', x: -172, z: 1004, a: 1.9, from: 'cruza', to: 'muelle'}, {kind: 'guardia', x: -168, z: 974, a: 1.2, from: 'cruza', to: 'muelle'},
      {...BERLINA, x: -208, z: -3519, a: .47, from: 'calle', to: 'suelo'}, {kind: 'hatchback', paint: 0x9a3a2a, x: -229, z: -3524, a: 1.2, from: 'calle', to: 'suelo'}],
    gear: [{from: 'calle', to: 'suelo', list: [['wall', -233, -3520, .3], ['block', -238, -3515, 1], ['wall', -243, -3523, .2]]}],
    steps: [
      {id: 'calle', type: 'fight', x: -224, z: -3522, r: 40, text: 'Os han cortado la calle: quítatelos de encima',
        guard: [{who: G, at: [-235.4, -3518.6], hurt: [[G, 'que me han dado primo que me han dado y duele'], [G, 'ya no me hace gracia Saúl ya no me hace gracia']]}],
        calls: {right: [[G, 'por la derecha Saúl por la derecha no por tu derecha por la mía'], [G, 'derecha derecha derecha']], left: [[G, 'por la izquierda que viene uno por la izquierda'], [G, 'a la izquierda primo la de escribir no la otra']], back: [[G, 'detrás detrás que los tienes detrás'], [G, 'date la vuelta Saúl date la vuelta']], front: [[G, 'de frente que vienen de frente'], [G, 'ese ese el de delante']]},
        fight: {max: 3, wait: 1.5, waves: [
          {foes: [man(-204.6, -3519.4, 'pistol', {here: true}), man(-204, -3515, 'pistol', {here: true}), man(-199, -3516.6, 'pistol', {here: true})], say: [[K, 'Buenos días, Saúl. Perdone que le corte el desayuno.']]},
          {at: 16, foes: [man(-262, -3528, 'smg'), man(-266, -3522, 'smg'), man(-236, -3500, 'sawnoff', {hp: 60})], say: [[M, '¡Cerradle por detrás!']]}]}},
      {id: 'suelo', type: 'talk', save: true, text: 'Cotán ha soltado el arma', say: [
        [K, '¿Sabe usted qué hora es?'], [S, 'Las siete.'], [K, 'Entonces ya estarán en el muelle. Su padre madruga mucho.'],
        [S, '¿Qué ha hecho?'], [K, 'Una llamada. Hace una hora, a la Guardia Civil. Di el nombre de un barco. Usted me quitó una carga; yo soy educado, pero no soy tonto.'],
        [G, 'déjalo primo que ya está en el suelo déjalo vamos vámonos'],
        [N, 'Saúl. Están en el muelle. Vente ya.'], [S, '¿Quién está en el muelle?'], [N, 'Vente ya.']]},
      {id: 'cruza', type: 'goto', on: 'any', save: true, clear: true, x: -206, z: 992, r: 20, limit: 360, soft: true, text: 'Cruza Algeciras hasta el muelle de El Saladillo, sin nadie detrás',
        chase: {cars: [{kind: 'crossover', paint: 0x23262d}, {kind: 'saloon', paint: 0x3a3d42}], gap: 14, off: {seconds: 75}},
        late: [[N, 'Ya están subiendo al barco. Da igual, Saúl. Ven igual.']]},
      {type: 'exit', chase: false, text: 'Baja del coche'},
      {type: 'unarm', verb: 'Dejar el arma en la guantera', text: 'Deja el arma en el coche: al muelle, con las manos vacías', say: [[S, 'Con esto encima no. Con esto encima, no me acerco.']]},
      {id: 'muelle', type: 'branch', save: true, text: 'Tu padre está en el barco', say: [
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
      {type: 'talk', text: ''},
      {id: 'barco', type: 'goto', on: 'foot', save: true, x: -154, z: 995, r: 5, text: 'Sube al Remedios'},
      {id: 'radio', type: 'talk', text: 'La radio sigue encendida', say: [
        ['Radio', 'Poniente flojo en el Estrecho. Buen día para salir a la mar.'], [S, 'Buen día, sí.']]}
    ],
    outro: [],
    ends: [
      {if: t => t.avanza, reward: {casa: 4}, sets: ['saul_se_acerco'], outro: [
        [N, 'Te ha visto. Y ha dicho que no te conoce para que te puedas ir.'], [S, 'Ya lo sé.'], [N, 'Pues vete. Y que no haya sido para nada.']]},
      {reward: {casa: -3}, sets: ['saul_se_quedo_lejos'], outro: [
        [N, 'Era a ti a quien estaba buscando con la mirada.'], [S, 'Lo he visto.'], [N, 'No. Te ha visto él. Quieto.']]}
    ],
    fail: [], reward: {rastro: 4}, sets: ['curro_en_prision', 'acto1_terminado', 'cotan_perdio'], unlocks: ['M13']
  }
];

export const byId = Object.fromEntries(missions.map(m => [m.id, m]));

// La llamada que abre la historia, antes de la primera misión.
export const hint = ['Encarna', 'Nerea, hija, vente para el taller. Tengo que hablar contigo de Saúl.'];
