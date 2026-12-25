# Levante: contrato de diseño

Mundo abierto original ambientado en Algeciras. Título de trabajo: **Levante**.

## Identidad (obligatorio)

Es un juego nuevo. Del estilo de su época toma solo ideas generales: ciudad
abierta, pocos polígonos, texturas pequeñas, coches que se pueden coger.

- No se usan nombres, personajes, misiones, diálogos, mapas, bandas, marcas,
  logotipos, tipografías, música, sonidos ni composición de HUD de ningún
  juego existente. Tampoco variaciones reconocibles de ellos.
- Protagonista: **Nerea Luque**, 27 años, mecánica de barcos de El Saladillo.
  Mono de trabajo azul petróleo anudado a la cintura, camiseta mostaza,
  trenza oscura, botas claras.
- Negocios, emisoras, rótulos, bandas y personajes: todos inventados.
- Los textos del juego van en español de España. Nada de tópicos ofensivos
  sobre vecinos, migrantes o barrios. Ningún personaje retrata a una persona real.

## Aspecto

- Geometría de pocos polígonos con volúmenes claros. Personajes de 500 a 900
  triángulos; edificio singular, hasta 12.000; relleno, hasta 400.
- Texturas generadas en código, de 64 a 256 px, con suciedad y sombra pintadas.
- Paleta de la bahía: cal, ocre, azul petróleo, teja, óxido de contenedor.
  Tarde dorada, noche azul con farolas de sodio, calima en el horizonte.
- Debe leerse bien de lejos: silueta primero, detalle después.

## Fidelidad

- Plantas de Catastro/OSM (`src/data/city.js`), relieve del IGN
  (`elevation(x,z)`), orientación comprobada con ortofoto PNOA.
- Fotografías y Street View se consultan solo como referencia visual. No se
  descargan, calcan ni incluyen. Las URL consultadas se anotan en el módulo.
- Lo que no se pueda comprobar se marca como aproximado en el comentario.
- Metros locales: +X este, +Z sur, origen 36.13 N, 5.44 O.

## Interfaces compartidas

Luz: `sunUniforms` y `lightGLSL` (`scene/daylight.js`) añaden
`skyAmbient` vec3, `sunTint` vec3, `hazeTint` vec3 y `nightK` float (0 día, 1 noche).
`lightGLSL` los declara. Todo sombreador usa esos valores, sin colores de luz fijos.
`hub.clock = {hour, rate}` (0-24; 1 hora de juego = 60 s) y
`hub.weather = {kind, k}` con kind `despejado|levante|poniente|lluvia`.

Movimiento: `walking.js` escribe y `people.js` lee.
`walker.act`: idle walk run sprint crouch jump fall land roll vault climb hang
swim dive enter exit. `walker.actT`: progreso 0..1 de las acciones con duración.
`walker.speed`: m/s reales. `walker.stamina`: 0..1.
`poseDriver(p,h,visible)` y `driver.userData.{guns,muzzles,muzzle}` se conservan.

Eventos: `hub.emit(nombre, datos)` y `hub.on(nombre, fn)` en `core/events.js`.
Nombres: `steal`, `enter`, `exit`, `climb`, `swim`, `crime`, `money`, `zone`.

## Reglas de trabajo

- Cada agente edita solo sus archivos. Si necesita otro, lo pide en su informe.
- No hacer commit, no cambiar de rama, no tocar `src/data/`.
- Sin atribuciones de autoría automática en código ni commits.
- Mantener Lite y el HTML portátil funcionando. Sin peticiones de red.
- Presupuesto en High: +60 llamadas de dibujo como máximo por sistema.
- Comprobar en Chrome sin ventana con Playwright, en un puerto propio, y mirar
  las capturas antes de dar algo por terminado. Guardarlas fuera del repo.

## Decisiones del usuario

- Solo ordenador: no diseñar ni probar para móvil o táctil.
- Sin controles en pantalla: van en el menú Controles (F1 o desde la pausa).
- La partida y los ajustes se guardan en cookies (`src/core/save.js`).
- Los subagentes no usan Sonnet 5.5; heredan el modelo de la sesión.
- Commits y código sin atribución a Claude.
- Los coches ni vuelan ni navegan ni saltan ni llevan turbo. Cada modelo tiene su
  peso, potencia, frenos y agarre en `src/vehicle/kinds.js`.
- Policía Local, Policía Nacional, Guardia Civil, ambulancias y taxis van con sus
  colores y rótulos reales (`src/scene/liveries.js`). Es la única excepción a los
  nombres inventados. Los tres cuerpos salen de fotos de prensa (fuentes en el
  módulo) sobre un SUV propio, sin marca. Los escudos son esquemáticos. Sin foto,
  aproximados: trasera de la Guardia Civil, taxi y ambulancia.
- El mapa cubre la bahía entera: Algeciras, Los Barrios, Palmones, San Roque, La
  Línea y Gibraltar (`tools/bay.py`, `src/data/bay.js`, `relief.js`, `aerial.js`;
  hitos en `src/districts/bahia.js`). La Verja está retirada, como desde julio de
  2026, y la Winston Churchill Avenue sigue abierta sobre la pista: el túnel de
  Kingsway no existe en el juego. Pendiente: Tarifa.
- Tánger está en el mismo mundo, al sur (z > 10200), con un Estrecho más corto que
  el real (`tools/tanger.py`, `src/data/tanger.js`, `relief2.js`, `aerial2.js`; hitos
  en `src/districts/tanger.js`). Tiene su propia malla de relieve y comparte hoja de
  color con la bahía (`atlasUV` en `core/terrain.js`). Las normales se derivan de
  `vFine`, no de `vStreetPos`: a esa distancia del origen los metros no dan precisión.
- El Estrecho se cruza en lancha, en avioneta (`src/play/craft.js`, `hub.craft`) o en
  el ferri de pago, a pie o con el coche. Son vehículos aparte: los coches siguen sin
  volar ni navegar. Con R vuelven al amarre o a la pista.
- `KINDS` de `craft.js` reúne todo lo que navega o vuela (barcos, `sail`, velas en
  `breeze`; aviones, `fly`; helicópteros, `hover`) y `STANDS`, dónde espera. Los aviones
  de línea parados los presta `airfield.js` (`standing`, `release`). `guard` es el nivel
  de búsqueda al robarlo. `hub.summonCraft` los hace aparecer desde F2, con un tope de 8.
  Las motos y el quad son coches de calle (`heavies.js`).
- Misiones: `src/play/story.js` interpreta los datos de `src/story/missions.js`
  (el formato está explicado allí) y corre dentro de `hub.action.tick`. P01 a P06
  y M07 a M12 se juegan; de M13 en adelante solo existe el guion. El avance va en la cookie de
  la partida (`run.s`: `d` terminadas, `f` marcas, `c`/`n`/`r` Casa, Nombre y
  Rastro). `save: true` en un paso es punto de reintento. Con una misión en
  marcha no hay viaje rápido ni cámara libre.
  `hub.story` permite probar desde la consola: `begin('P03')`, `fail('quit')`.
- La historia está en `docs/HISTORIA.md` y `docs/MISIONES.md`: Saúl Barea, «Cabo»,
  asciende a capo; Nerea juega el prólogo. Las dos protagonistas son una propuesta
  sin confirmar por el usuario.
- En el tráfico siempre va alguien dentro; los coches aparcados están vacíos.
- Mar: `patrullera` en `police.js` persigue a quien va en barco o nadando; la
  semirrígida está prohibida y una patrullera de ronda la persigue si la ve 5 s.
- Ruta propia: `hub.setRoute({x, z, name})` y `hub.waypoint`. Una misión tiene prioridad.
- Armas: `mag` y `load` en `core/weapons.js`; `hub.reload`, `hub.ammo`, `hub.trigger`.
- Coche: `hub.wear` (100 nuevo, por debajo de 45 pierde fuerza) y `hub.jolt(v)`.
- Costa: `scene/seawall.js` pone escollera donde el relieve acaba en el agua.

## Imagen: pasada final y luz

`src/scene/post.js` pinta la escena en un destino propio con MSAA x4 y la termina en una pasada. `hub.post.draw(escena, cámara)` sustituye a `renderer.render` en todo lo que se ve en pantalla.

- Ligero: solo la curva de color.
- Medio: curva, bruma con sol, resplandor y sombras de contacto con 5 muestras.
- Alto: lo mismo con 8 muestras, relieve de cerca y, si se activa en la pausa, desenfoque de movimiento.
- Auto quita las sombras de contacto antes de bajar la resolución, y no repite durante un rato un nivel que ya fue lento.

La luz ambiente sale de `skyFill(normal)` en `skystate.js`: cielo, lado del sol y rebote del suelo. No hay mapa HDRI porque la hora y el tiempo cambian. El relieve (`relief` en `daylight.js`) se deduce de la propia textura.

Descartado para gráficas integradas: antialias temporal y reflejos en espacio de pantalla.

`?efectos=0` desactiva la pasada para comparar. «Medir rendimiento», en la pausa, muestra fps y milisegundos de GPU. Los tiempos con WebGL por software no valen. Presupuesto en una gráfica integrada: 3 ms para los efectos en Medio.

## Choques y tiros a coches

- `src/scene/bodies.js` reparte el golpe entre dos coches por masa, velocidad de ambos y punto de contacto; lo usan el jugador, el tráfico, los coches sueltos y la policía (`traffic.js`).
- Un coche golpeado resbala, rebota en las paredes y vuelve a su calle al pararse. Si el golpe fue fuerte, sus ocupantes se bajan.
- Los choques dejan un coche humeando, pero no lo hacen explotar. Hace falta fuego.
- `rayCar` y `shootCar` (`wrecks.js`): cristales, ocupantes, ruedas, motor y chapa. Las balas incendian un coche; a los 4,5 s explota.
- Los conductores aceleran si oyen tiros y salen corriendo si no pueden avanzar.

## Armas y tiroteos

- `core/weapons.js`: tabla de armas y mejoras (`MODS`, un bit cada una).
- `play/armoury.js` (`hub.armoury`): lo que se tiene, balas, mejoras y chaleco. Va en la cookie de la partida (`run.g`).
- `scene/gunmodels.js`: los modelos. De ellos salen también los dibujos de la rueda, el HUD y la tienda (`gunPicture`).
- `scene/viewmodel.js`: arma y manos en primera persona. En tercera, `carry()` en `vehicle/driver.js` coloca el arma y resuelve los brazos.
- `scene/gunplay.js`: disparo, recarga, retroceso, impactos, rueda y explosivos. `hub.shotFx` es el fogonazo y el ruido de los disparos ajenos.
- `play/gunmen.js` (`hub.gunmen`): vigilantes de los cuatro alijos y agentes que bajan del coche. No aparecen alijos durante una misión.
- `play/gunshops.js`: el mostrador. Los locales los levanta `districts/comercios.js` y deja las puertas en `hub.gunshops`; `play/gunrooms.js` hace los tres interiores y llena los expositores recorriendo `WEAPONS`.
- Las armas nuevas van al final de `WEAPONS`: las partidas guardan el índice. La rueda las agrupa en nueve tipos.
- `scene/shotfx.js`: chispas, humo, fuego y trazadoras, todo en un lote.
- Policía: un disparo no da estrellas por sí solo. Tiene que oírlo o verlo un agente, o llamar un testigo (`police.js`, `shot`, `witness`, `phone`), que tarda de 8 a 12 s y se puede evitar.

## Interiores

- `src/play/rooms.js` es la base: `addRoom` registra una sala con su puerta en la ciudad y la construye la primera vez que se entra. Se entra andando hacia la puerta o con la tecla de acción; durante una misión, solo con la tecla. Dentro solo se dibuja la sala.
- Salas: las ocho armerías y, en `src/districts/interiores/`, La Palma, Mercado Torroja, Estación Marítima, Ayuntamiento, comisaría, hospital, Plaza de Andalucía y aeropuerto de Gibraltar. La distribución y los muebles son aproximados.
- `hub.enterRoom('lapalma')` entra directamente si se va a pie.

## Cinemáticas

- `src/play/cinema.js` las reproduce con el motor del juego y `src/story/scenes.js` guarda los planos. El formato está en la cabecera de `src/story/missions.js`.
- Un doble ocupa el lugar del jugador y el juego queda congelado; al terminar o saltar, todo sigue como estaba. No se repiten en un reintento.
- `hub.cinema.off = true` las desactiva para pruebas.

## Voces de la calle

- `src/story/street.js` guarda las frases de peatones, policía y dependientes, por voz y situación. Ninguna dice si el jugador es hombre o mujer.
- `src/play/street.js` decide si algo se oye. El juego avisa con `hub.street.say(quien, situacion)`; las persecuciones las mira él solo. `RULES` fija distancia, descanso y prioridad.
- Dos voces a la vez como máximo. Un diálogo de misión o una cinemática las corta, y nunca bajan la música.
- La voz sale de la figura y la cara del peatón, así que no cambia. Callan los niños, el Ejército y Tánger, que necesitaría sus propias voces.
- Los dependientes también se leen en el aviso de la tienda. Los agentes, sobre la cabeza solo al dar el alto o pedir que se suelte el arma.
- `python tools/voices.py --cast` crea solo las voces, con su tono medio, para escucharlas antes de leer las frases.
