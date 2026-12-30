# Sonido de Levante

Los efectos y ambientes se sintetizan en directo con Web Audio. La excepción son los disparos, que desde el 30 de diciembre de 2026 usan grabaciones de armas reales (ver «Disparos grabados»). No hay más bibliotecas de muestras ni música externas. El HTML portátil lleva el mismo código y los mismos disparos. Las voces y la música de inicio mantienen sus ficheros, ajustes y rutas anteriores.

## Inventario de partida

- El motor compartía escape y admisión para todos los vehículos. Al soltar el acelerador quedaban viento y rodadura. Existían derrape, choque, claxon, bocina de tren y sirena. Faltaban puertas y el paso de los motores del tráfico.
- Ya había perfiles de armas, acciones de recarga cronometradas, impactos en metal, cristal, agua, tierra, paredes y cuerpos, y explosiones. El humo reutilizaba el disparo silenciado y el fuego combinaba cristal y aire. Los disparos tenían una segunda reverberación además de la del lugar.
- Había pasos breves de peatones y golpes. Faltaban pisadas de la protagonista, brazadas, aterrizajes y un fondo propio de cada sitio. Las voces, llamadas, música y avisos de misión ya existían.

## Mezcla y entorno

El motor modula el sonido según régimen, carga, marcha, tipo y vista. El rotor y las cadenas usan el reloj de audio. Tres motores de tráfico siguen los vehículos más cercanos y limitan la velocidad radial a 40 m/s. La posición y las pisadas se actualizan cada 90 ms. La búsqueda de suelo y ambiente se hace cada 380 ms como mínimo. Los materiales se estiman con la carretera, la costa y la sala. El metal de los muelles y la madera de la iglesia son aproximaciones.

La tabla SITES de soundscape.js combina un fondo grave, una banda media y viento o lluvia con detalles espaciados. Incluye iglesia, mercado, hospital, comisaría, estación marítima, galería comercial, terminal de Gibraltar, ayuntamiento, armerías, casa, puerto, playa, campo, calle, plaza, barrio, túnel y Tánger. El reloj reduce el fondo nocturno exterior y activa grillos en campo y barrio. Las bandas se funden al cambiar de lugar.

Los efectos situados comparten atenuación, filtro de aire y eco con las voces. La mezcla directa va al máster. El envío adicional de reflejos sigue su volumen. El compresor y la curva suave de techo reciben el máster y la reverberación. La voz directa conserva su ruta. Hay hasta 86 capas de efectos breves de sfx.js, con las últimas 32 reservadas a fuentes a 12 m o menos. El tráfico, la sirena y los fondos tienen sus propios nodos acotados.

## Escucha y comprobación

Las dos comparativas WAV de control duran 19,2 s cada una. Cada 1,6 s cambia el efecto, en este orden.

1. Turismo
2. Camión
3. Helicóptero
4. Claxon
5. Sirena
6. Paso
7. Pistola
8. Revólver
9. Recortada
10. Ametralladora
11. Pistola eléctrica
12. Explosión

Se usó Chrome con OfflineAudioContext mono a 24 kHz y volumen 1, sin normalización individual. Los ambientes de 6 s adelantan dos detalles para facilitar la escucha. Las muestras se entregan aparte del juego.

En la comparación con 6582131, seis renders de 2 s con motor, ocho disparos de fusil simultáneos, choque y explosión dieron una mediana de 189 ms antes y 141,5 ms después, incluyendo la creación del grafo. El pico absoluto máximo bajó de 1,151 a 0,741. Un lote de 500 llamadas a updateSound tardó 17,3 y 12,7 ms respectivamente. Son pruebas sintéticas con ruido aleatorio y carga variable del equipo. No miden FPS ni latencia de altavoces.

En los cortes finales, la recortada alcanzó un pico de 0,293 y un centroide espectral de 2727 Hz, la carabina 0,127 y 3562 Hz y la eléctrica 0,114 y 5205 Hz. Duraciones aproximadas sobre el umbral de 0,0005 en amplitud de 0,60, 0,52 y 0,66 s. Conviene escuchar la separación de armas en ráfagas, el nivel del rotor y las voces en playa e iglesia.

## Segunda tanda

### Música, voces y transporte (1–4, 21)

La música de partida es original y se programa por adelantado en el reloj de Web Audio. La persecución gana velocidad y capas con las estrellas. Hay bases para combate, misión y sigilo, y frases breves para punto de control, éxito y fallo. El control Música se comparte entre inicio y pausa. En un coche se puede elegir Dársena Baja, Luz del Patio o silencio desde los controles de conducción. La cookie de opciones conserva la emisora. La música de juego, las conversaciones de historia, las cinemáticas y la llamada de Tánger tienen prioridad sobre la radio.

El único recurso sonoro nuevo es ambiente-murmullo.mp3, 95 448 bytes. Para reproducirlo, ejecutar `python tools/crowd.py` en el entorno local de voces. Usa exclusivamente recortes de 85 a 190 ms de calle-*.mp3, con inversión parcial, fundidos, variación de velocidad, superposición y filtrado. Son 19 s de fondo. Cambia de nivel según el lugar, la hora y la gente cercana. La radio tiene un locutor por emisora, con cuatro saludos cada uno (src/story/radio.js), leídos con tools/voices.py.

Las fuentes de barcos, ferris, patrulleras, aviones, helicópteros, trenes y blindados se agrupan en tres canales móviles con Doppler. Se liberan al quedarse sin fuente. El tren añade juntas, tracción y frenado al pitido que ya existía. Hay campanas de barrera ferroviaria y del aeropuerto. Los sonidos breves y las notas nuevas tienen un cupo común de 40 capas. Los detalles normales ceden sitio a partir de 24 y las alertas tienen prioridad.

### Acciones, peligro y vehículos (5–9, 14–20, 22–32, 36)

- La protagonista agarra bordes, trepa, rueda, salta de coches, forcejea o rompe un cristal al robar. A veces salta una alarma. El agua responde a la caída. Hay inmersión con filtro sobre los efectos, burbujas, aviso de aire, salida a flote y hundimiento de coche o barco. Los diálogos directos conservan su claridad.
- Los coches ya tenían golpe frontal y aterrizaje fuerte. Se añaden contactos sin salida, roce, suspensión, cambios de suelo, traqueteo tras un golpe, motor averiado, reducción, quemado de rueda, freno de mano y aire de frenos. Se aproxima el bordillo por el cambio de firme. El daño grave usa el desgaste real del motor. El juego no simula un ciclo de incendio y explosión por desgaste del coche propio.
- Hay latidos, respiración, jadeo, estrellas, fuga, detención, muerte, atraco, teléfono de testigo, golpes en cuerpo, chaleco o chapa, giro de torreta, disparo y cadenas. El impacto al jugador no distingue cristal de chapa. La caída de casquillos depende del suelo. Se posiciona el escape de aire de neumáticos alcanzados y se añade un zumbido al estallar algo al lado.
- Se diferencian funda, armas largas y mira. La bomba adhesiva ya pitaba y ahora golpea donde se pega. Hay rebote de granada, vuelo de cohete, fijación de blanco, suelta y reposición de bombas. Se oyen arranque, parada, tren, frenos, poscombustión, toma y avisos de pérdida o descenso rápido. Se añaden rachas por altura y velocidad, choque de olas, jarcias y lona.
- No se encontraron intermitentes accionables ni limpiaparabrisas animados. La rueda de armas y la navegación dan confirmaciones breves. En pausa y mapa se mantiene el silencio, con confirmación al volver. El evento loot cubre tesoros. El dinero del atraco tiene su propia caja.

### Sonido local (10–13, 33–35, 37–42)

Fuentes, saltos de delfines, lluvia de techo, trueno retrasado, viento entre casas, hojas, jarcias, pisadas y rodadura mojadas. Radio breve de patrulla que deja espacio a las voces policiales existentes. Sin megáfono de voz adicional. Se usan las posiciones de campanario, grúas, zona de vuelo de gaviotas y buques cercanos. Se incluyen perro, gato, chicharras, pájaros, persianas, industria, taller, bocina en Punta Carnero con lluvia, bancos de luces, semáforos de peatones, colegio, parque, terrazas, artesanos, terminales y embarque. Algunas son aproximaciones por zona. Quedan sin fuente específica las gasolineras, los aerogeneradores en marcha, los cuadros eléctricos, las antorchas y los charcos individuales.

En Tánger, seis alminares se sitúan en las coordenadas de medina.js y tanger.js. Se oye una voz sintética sin palabras por torre, con resonancias y deslizamientos continuos, sin grabaciones ni acompañamiento. Las dos más próximas pueden sonar con 3,9 s de separación. El horario usa el arco solar de agosto del juego, con cinco cruces al día. No es un calendario religioso. Un salto de hora o una carga no dispara la llamada. Cede ante conversación, escena o acción musical. Revisar de oído su naturalidad y el cruce entre dos voces.

### Interacciones y misiones (43–46)

Las salas tienen puertas, café, moneda, vela, turno, teléfono, colchón, papeles y taquilla. Hay sonidos de verja, entrada en casa, taller, ruta, llegada, viaje y cámara. No se avisa de cada guardado automático. Las misiones usan loadBox e inflateBalloon con el evento chore; folletos, barrer, fregar y la guantera suenan por su rótulo. Quedan sin uso tieKnot, rollCan y openBackpack.

### Muestras y prueba

En la carpeta tanda2, las capturas mono de la salida de efectos del juego compilado son radio, mercado, robo, agua, misión y persecución. Robo, agua y los tres avisos de misión se dispararon con eventos. La persecución usó el cambio real de estrellas. Murmullo es el MP3 aislado. Los pases de tren y helicóptero y las dos distancias de la llamada son renders estéreo en Chrome con el código del juego y posiciones controladas. La llamada a 70 y 470 m dio niveles eficaces de −27,8 y −43,8 dBFS. No se han escuchado las muestras.

Tensión y sigilo se renderizaron por separado en una muestra de 16 s. En Chrome se comprobó la compilación con ?debug, aceleración, salida a pie, entrada y salida de mercado, armería y La Palma, modo tienda, persecución y pausa. Sin errores de consola observados. La tienda conservó el contexto activo y la pausa lo suspendió. Se comprobó que el HTML portátil contiene el murmullo y las dos voces. No se jugó una partida completa en ese formato.

La primera prueba durante la carga dio 19,5 FPS con sonido y 26,0 sin él. Tras liberar canales de transporte desocupados se repitió en Chrome a 720 × 480 con Intel Graphics y Direct3D 11. Se alternó el botón en la misma página durante seis ventanas de tres segundos. En orden, sin/con sonido, 23,4/25,9, 50,0/57,0 y 56,3/57,3 FPS. La carga de escena y del equipo varió mucho. El último par no muestra una caída apreciable. La comparación no permite atribuir una mejora al sonido.

## Disparos grabados (30 de diciembre de 2026)

Fuente: [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), de Ben Jaszczak, Brian Nelson, Kevin Heras y Matthew Nanney, CC0. `tools/gunshots.py` hace los 27 archivos de `public/armas` (630 KB): dos tomas de cerca y una de lejos por arma.

| Arma del juego | Grabación |
|---|---|
| Pistola | Walther PPQ, 9 mm |
| Subfusil | Carl Gustav M45, 9 mm |
| Fusil | AK-47, 7,62 × 39 |
| Carabina | AR-15, 5,56 |
| Ametralladora | Mosin Nagant, 7,62 × 54R (aproximación: es un fusil) |
| Revólver | Smith & Wesson 642, .38, y Colt 1911, .45, más graves (aproximación al .44) |
| Escopeta | Benelli Nova, calibre 12 |
| Recortada | Mossberg 190, calibre 12, más grave (aproximación) |
| Francotirador | Tikka T3, .30-06 (aproximación al .308) |

Cada toma mezcla el micrófono junto al arma con el del campo de tiro y el grave de un Springfield .30-06, con una caída continua: en crudo, el eco del talud se oiría como un segundo disparo. `src/scene/guns.js` pasa de la toma cercana a la lejana entre 15 y 80 m. Dentro de un edificio la cola se corta y responde el eco de la sala. El silenciador, el lanzagranadas y las explosiones usan las mismas grabaciones, filtradas, junto a la síntesis. El arma propia tiene además una vía que no pasa por el limitador. Si una grabación no carga, suena el disparo sintético de antes.
