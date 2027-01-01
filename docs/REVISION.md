# Revisión del mapa (22-12-2026)

Hecha sobre `main` (8363c5f): 20 zonas con captura a pie de calle y aérea, y
73.930 puntos comprobados en 558 km de calles.

## Grave, afecta a todo el mapa
1. **Suelo.** El terreno sin uso asignado se pinta con textura de acera, también
   en laderas y solares (Las Palomas, Mirador, La Juliana, Nudo Sur, Agua Marina).
2. **Vacío.** Grandes explanadas sin matorral, vallas, caminos ni mobiliario;
   árboles sueltos y repetidos a intervalos junto a las carreteras.
3. **Aparcamientos.** Los pasillos se dibujan como calles con extremos redondos y
   aceras propias (Estación Marítima, Mirador, El Rinconcillo).
4. **Edificios.** Medianeras y traseras lisas de gran altura; la misma casa con
   la misma puerta y persiana en Getares, La Juliana, Trucha y Acceso Norte.

## Carreteras
5. 101 puntos bloqueados. Más: Avenida Virgen de la Palma (7), Cambio de Sentido
   (7), Blas Infante (4), La Cañada (3), Carretera a Cádiz (3), 51 sin nombre.
6. 93 puntos con pendiente superior al 22 %. Más: Agua Marina (8, hasta 29 %),
   Oviedo (5), La Fortuna (5, hasta 30 %), Gerona (4, hasta 30 %).
7. Borde dentado en el inicio del muro de Agua Marina.
8. Ninguna calzada pasa por dentro de un edificio.

## Zonas concretas
9. Punta Carnero: las rocas son agujas verticales alineadas en el agua.
10. Llano Amarillo: borde del muelle en dientes de sierra; aparcamiento medio vacío.
11. Mirador: estadio de cajas lisas, sin gradas ni accesos.
12. Mercado Torroja: lóbulos y marquesinas irregulares.
13. Estación Marítima: fachadas ciegas.
14. Rótulos de comercios reales: sustituir por nombres inventados.
15. Peatones de bloques (en curso con los personajes).

Sin comprobar todavía: interiores, túneles por dentro, 2D, Lite y zonas fuera
de los 20 puntos, salvo el análisis automático de calles.

## Después de las correcciones (22-12-2026, misma prueba)

- Puntos bloqueados: de 102 a 55; quedan sobre todo isletas y bordillos.
- Pendiente superior al 22 %: de 98 a 21. Dentro de edificios: 0.
- Tráfico amontonado en Plaza Alta: de 22,2 % a 1,4 % de coches solapados.
- Arreglados: 7 (borde dentado), 10 (borde del muelle) y 14 (rótulos).
- Coches: modelos propios con interior y ocupantes, libreas oficiales y física por modelo.
- Siguen pendientes: 1 a 4, 9, 11 a 13, el transbordador, la nube rota sobre el
  puerto y los puestos del mercado.

## Lo que más se usa: conducción, armas e interfaz (22-12-2026)

Fallos encontrados y corregidos:
- Rozar un muro frenaba el coche en seco. Ahora conserva la velocidad que va a
  lo largo del muro; solo lo para un golpe de frente.
- El coche se quedaba encajado en esquinas: 24 de 7.916 choques al azar antes,
  0 de 6.665 ahora (`unwedge` en `game.js`).
- El freno de mano no giraba el coche. Da media vuelta en 1,2-1,4 s con turismos;
  los dos vehículos pesados de la prueba se paran antes de completarla.
- Los choques no tenían consecuencias: el motor se desgasta, humea y pierde
  fuerza; se repara parando en el taller.
- La retícula casi no se veía (una máscara antigua la recortaba).
- Munición sin fin por cargador, sin recarga, y la dispersión no cambiaba. Hay
  cargadores, recarga, retroceso y aviso de impacto.
- En Lite las armas no avanzaban sin peatones: la recarga no terminaba nunca.
- El mapa no permitía marcar una ruta y su lista no estaba agrupada.
- Faltaban ajustes de ratón y volumen.

Mapa, barrido de todas las calles (1.747 km, una muestra cada 8 m):
- Algeciras y la bahía: 6 puntos con obstáculo de 184.424. Tánger: 0 de 68.243.
- Pendiente superior al 22 %: 156 y 53 muestras. Varias están en rampas y muelles.
- Nuevo: escollera en Gibraltar y Tánger, puerto de Tánger pavimentado, casas y
  comercios propios en Gibraltar, barandillas lejanas sin rayas.
- Siguen pendientes: 1 a 4, 9, 11 a 13, el transbordador y los puestos del mercado.

## Algeciras, zona por zona (23-12-2026)

- Norte: Avenida Arriete con mediana plantada y patio del colegio, El Rinconcillo
  con terreno natural y orilla regular, pistas deportivas marcadas y parques.
- Sur: taller de El Saladillo (inventado), paseo de Getares en una sola línea,
  playa con arena y gente, casas con portal propio y medianeras con ventanas.
- Centro: escaparates con interior y rótulo inventado, azoteas del casco antiguo
  (faltaban por un choque de nombres), puestos del mercado, parque de las
  Murallas Meriníes y cubiertas con teja o baldosa.
- Puerto: Real Club Náutico y puerto deportivo de El Saladillo según la ortofoto,
  Estación Marítima con ventanas, Isla Verde con acopios, y barreras donde seis
  calles acababan en el agua.
- Oeste: puente de la A-7 sobre Sagrado Corazón, rampas de La Menacha del 25 % al
  11 %, medianeras con murales, uralita y ventanas, solares con huertos y obras,
  farolas y coches en los barrios, y barandillas lejanas sin rayas negras.
- Vehículos: embarcaciones, avioneta, helicópteros, blindados y tanque propios.
  La búsqueda 7 la cubre el Ejército.
- Barrido del norte del Estrecho (1.268 km): 1 punto de 184.424, el bordillo de
  una rotonda en (-276,312). Dentro de edificios: 0.

Pendiente en estas zonas: tres pistas irregulares sin marcar, el carril cortado
junto a la Cámara de Comercio, el descampado frente al taller, la cubierta de un
colegio y la explanada de una parroquia. La nube rota sobre las grúas no se ha
podido repetir.

## Resto de ciudades (23-12-2026)

- La bahía: plazas, iglesias y ayuntamientos de Los Barrios y San Roque, iglesias
  de Palmones y Campamento, y refinería con torres, tuberías, esferas y pantalán.
- La Línea: centro, plaza de toros, paseos, búnkeres, La Atunara y su puerto.
- Gibraltar: Main Street, Casemates, fachadas propias, el Peñón con estratos y
  matorral, teleférico y Catalan Bay.
- Tánger: medina, bulevar, Corniche, estación, aeropuerto y puerto con muelles
  a una sola cota; peatones y fachadas propios, y sin vallas en español.
- Barrido del norte (1.268 km): 1 punto, el bordillo de (-276,312). Tánger
  (476 km): 0 puntos y 7 cuestas de más del 22 % (antes 56).
- Peso: las piezas pequeñas de la refinería y de Tánger solo se dibujan de cerca
  (`raiseField`). En la salida, de 812.000 a unos 240.000 triángulos. La carga
  medida en la nube pasa de unos 30 s a unos 26 s; antes de Tánger eran 19 s.

Pendiente: afueras de Tánger secas (la explanada del puerto ya tiene aparcamiento y remolques), costa en
pico junto al cañón de Gibraltar, fachada de la iglesia de San Roque aproximada,
Santa Margarita casi sin cambios, y fluidez sin medir en un ordenador real.

## Fábricas de la bahía (23-12-2026)

Antes eran cajas de 7 m con ventanas de piso. Ahora están en `src/districts/fabricas.js`, con las piezas comunes en `planta.js`:

- **Acerinox:** naves de chapa sobre los contornos reales, acería, dos torres de recocido, filtros de humos, escorias, bobinas y el carguero del muelle.
- **Térmica de Los Barrios:** chimenea de unos 230 m, parque de carbón con cerchas rojas, caldera, cintas cubiertas y pantalán con descargador.
- **Ciclos combinados:** San Roque, Campo de Gibraltar y Bahía de Algeciras, con sus chimeneas, calderas y torres de refrigeración.
- **Guadarranque:** torres de resinas, silos y contenedores.
- **Astillero de Campamento:** dique seco con un barco, dique flotante, grúas y tres barcos atracados.

Los contornos salen de OpenStreetMap y la posición de las piezas, de la ortofoto. Las alturas y muchos colores son aproximados.

Comprobado: 0 puntos bloqueados en 100 km de calles de esa zona, las seis misiones del prólogo terminan con el piloto automático y la carga sigue en unos 26 s con WebGL por software.

## Lo que falta en Algeciras (censo del 23-12-2026)

1. **Parroquia de San José:** sin rótulo. No se ha encontrado su dirección; la iglesia de la barriada San José Artesano es la Santísima Trinidad, que ya lo tiene.
2. **Colegios:** quedan por confirmar el IES Levante y el CEIP Juan Sebastián Elcano. El IES Bahía de Algeciras está en la Avenida de Holanda, donde lo pone el juego.
3. **Alamillos:** la galería ya está, con altura y fachadas aproximadas.

## Cárcel y comercios (23-12-2026)

- **`src/districts/carcel.js`:** muro con garitas, doble valla, módulos con patio, torre de control, patio de entrada, aparcamiento de visitas y edificios anexos. Contornos de OpenStreetMap, trazado de muro y vallas de la ortofoto, torre y colores de fotos de prensa. Alturas aproximadas.
- **`src/districts/comercios.js`:** dos centros comerciales, nueve supermercados en su parcela, diecisiete en bajos de edificios y cinco locales de comida rápida. Las posiciones salen del censo de Overture; nombres, colores y escaparates son inventados.
- Las marquesinas de aparcamiento que el catastro da como edificios se dibujan ahora como marquesinas en Las Palomas, Sotorrebolo, la carretera de Málaga y La Gavia.
- `src/districts/naves.js` reúne las piezas que comparten fábricas, cárcel y comercios.

Comprobado: 373 km de calles alrededor, sin puntos bloqueados nuevos (queda el bordillo de la rotonda del puerto); las seis misiones terminan con el piloto automático; carga en unos 25 s con WebGL por software.

## Servicios públicos (23-12-2026)

- **`src/districts/publicos.js`:** comisaría de El Acebuchal, parque de bomberos con sus camiones, cinco gasolineras de marca inventada y rótulos con el nombre de colegios e institutos públicos, centros de salud y parroquias. Los colegios llevan banderas y, donde hay sitio llano, pista deportiva.
- Comisaría y bomberos siguen fotos de prensa y la ortofoto; las alturas son aproximadas.
- El Palacio de Justicia ya estaba hecho en `reconquista.js`; no se ha tocado.

Comprobado: 407 km de calles de Algeciras sin bloqueos nuevos; las seis misiones terminan con el piloto automático.

## Avenida Carlos Cano y acceso sur del puerto (23-12-2026)

- **`src/districts/carloscano.js`:** mediana con setos, palmeras y farolas, arbolado del lado este y parque; marquesina de control del acceso sur con oficinas, cabinas y barreras; grúa antigua sobre el césped; vallas del puerto, del taller y del solar junto a la rotonda del club náutico.
- La avenida figuraba con dos nombres en los datos y ahora tiene uno. Cada calzada pasa de 9 a 6,6 m, como en la ortofoto, para que quepa la mediana.
- La marquesina es blanca, como en la ortofoto; en las fotos de prensa de 2022 aún era granate. Alturas, rótulo y trazado exacto de algunas vallas son aproximados.

Comprobado: 29 km de calles alrededor sin puntos bloqueados; las seis misiones del prólogo terminan con el piloto automático.

## Puente del Acceso Sur y ramal de tren (23-12-2026)

- **`src/roads/accesosur.js`:** la N-350 sube por un terraplén y cruza en un tablero de 54 m la vía del puerto y la curva del acceso sur, que quedan a nivel del suelo. El relieve del IGN no tenía ni el puente ni la trinchera.
- **`src/districts/puentesur.js`:** vigas, dos pilas, estribos, acera, carril bici y barandilla azul.
- **`src/scene/railway.js` y `trainbodies.js`:** vía desde el túnel de El Chorruelo hasta la explanada de contenedores, pasos a nivel con barreras (`hub.levelCrossings`) y un tren de contenedores que entra y sale (`hub.train`).
- Trazados de OpenStreetMap y ortofoto. Alturas, pilas, tren y su decoración son aproximados; el ramal real sigue más allá del tope.

## Pulido: agua, coches lejanos y coste del mar (24-12-2026)

- **El Rinconcillo:** la franja plana de agua (`shallows`) solo se dibuja con el mar liso; con olas asomaba en los valles. La arena sigue 14 m bajo el agua, sin dientes a la vista.
- **Trama de olas:** la hoja de rizos que se repite cada 58 m cede el paso a la ancha desde los 130 m.
- **Coches:** `buildCar(kind, true)` da un modelo de unos 680 triángulos en vez de 2.200. `kind.far` es su lote y `batchFor` (`parking.js`) elige: 45 m en Alto, 32 en Medio, más lejos con zoom.
- **Mar:** la malla va en tres anillos (`BAND` 0, 1 y 2), cada uno con el sombreador justo. Frente al mar liso, con WebGL por software en Medio: de 1,52 a 1,42 veces desde una barca, de 1,42 a 1,35 desde la playa y de 1,20 a 1,13 desde 60 m. Sin medir en una gráfica real.

## La Bajadilla, El Cobre y las barriadas del oeste (25-12-2026)

- **`src/districts/ladera.js`:** cada casa mezcla ventanas, zócalo, cornisa y color según su barrio (La Bajadilla, Agua Marina, Los Arcos, La Cañada de los Tomates, El Cobre y Pastores). Puertas propias, escalones en las cuestas, toldos, ropa tendida, obras en las azoteas, cables entre fachadas, muretes en los taludes y rótulos inventados sobre los comercios. `plan.look` en `barrios.js` es lo que permite a un distrito vestir una casa.
- **`src/districts/plazuelas.js`:** 95 huecos entre casas con plazoleta, juegos, pista, tendederos, mesas, merendero o huerto. Los huecos salen del mapa; el uso de cada uno es una interpretación.
- Barrido de las calzadas de la zona: los mismos puntos con obstáculo antes y después.

Pendiente: solares grandes de la ladera de El Cobre casi vacíos y polígono Cortijo Real sin tocar.

## Virgen del Carmen, acceso central, Capitanía y parque Pepe Gázquez (29-12-2026)

- **`src/districts/accesocentral.js`:** marquesina del Acceso Central con sus dos puestos, barreras y verja del puerto; plazas a ambos lados con su arbolado, bancos y palmeras; isletas, mediana y las rotondas de la avenida.
- **`src/districts/capitania.js`:** torre de Capitanía Marítima con el edificio bajo, sus jardines y las dos rotondas del Saladillo. Antes había un bloque de ladrillo. Cotas de la sección publicada en «Arquitectura» 314.
- **`src/districts/llano.js`:** el Llano deja de ser césped: explanada de asfalto con marquesinas blancas, plazas arboladas, jardineras, bolardos, setos y aparcamiento junto a la avenida.
- **`src/districts/pepegazquez.js`:** unos 220 árboles, casi todos donde la ortofoto tiene una copa, suelo de tierra, sendas, pista y juegos.
- **`src/scene/shadetrees.js`:** árboles de sombra a partir del radio de la copa.
- Aproximado: especies, alturas de árboles y marquesinas, dibujo de la verja, textos de los rótulos, escudo de la torre (un ancla) y relieve del monumento de la rotonda de la bandera.

Comprobado: 20.565 puntos de calzada de las cuatro zonas sin obstáculos; `check_missions.mjs` sin errores. `smoke.py` no pasa de su primera espera, ni con estos cambios ni sin ellos: aguarda a que el juego deje de dibujar, y ya no lo hace.

## Arbolado, edificios que faltaban y Acacias (29-12-2026)

Comparación de todo el término urbano (x -2800 a 200, z -4200 a 3800) con la
ortofoto PNOA y el mapa LiDAR del IGN.

- **`src/districts/arboledas.js` y `arboledascopas.js`:** unas 49.900 copas medidas, las que no plantaba ningún otro módulo. Posición y radio reales; especie y altura aproximadas. Un tronco que caía en una calzada del juego se ha llevado al borde.
- **`src/core/buildingsmore.js`:** 95 edificios que faltaban en `city.js`. Contornos de Catastro y OpenStreetMap; los que no están en ninguno, dibujados sobre la ortofoto.
- **`src/districts/polideportivo.js`:** Polideportivo Juan Carlos Mateo, con sus dos naves azules y las pistas.
- **`src/districts/acacias.js`:** Parque de las Acacias como bosque con caminos de tierra, Villa Smith, y la piscina y las pistas del Hotel Reina Cristina. Sustituye a una glorieta con fuente y columpios que no existe. Las fachadas de Villa Smith son aproximadas.
- **`src/districts/publicos.js`:** colegios en su edificio y 16 rótulos nuevos.

Pendiente: patios de contenedores al oeste de la terminal (x -100 a 50, z -1800 a -700), un edificio
derruido dibujado con fachadas corrientes en (-538, 1273), marquesinas del antiguo aparcamiento de
camiones en (-1940, -1430), parcelas de El Cobre y polígono Cortijo Real. Hay muros
sobre la calzada del puerto cerca de (-75, 780) que ninguna de estas piezas ha puesto.

## Tejados, patios del puerto y Cortijo Real (29-12-2026)

- **`src/core/roofs.js`:** color real de la cubierta de unos 20.600 edificios de Algeciras, medido sobre la ortofoto PNOA y reducido a 36 tonos. Lo usan `barrios.js`, `facades.js`, `caridad.js` y `centrohistorico.js`. Las naves ya no tienen teja y las azoteas rojas, blancas y grises están donde tocan. En los edificios altos es aproximado, porque salen inclinados en la foto.
- **`src/districts/puertovivo.js`:** calle que cruza la primera explanada, tres filas de contenedores que faltaban al oeste, fila larga junto al vial, bloque de vacíos y doce grúas de patio aparcadas entre las naves.
- **`src/districts/patios.js`:** suelos de hormigón y asfalto del polígono Cortijo Real con semirremolques, placas solares en seis cubiertas, plazas al aire libre en Las Palomas, plaza de Alamillos y el corralón en ruinas de (-538, 1273).
- **`src/core/buildingsmore.js`:** galería de Alamillos. `GONE` quita doce edificios que ya no existen: dos en la explanada de contenedores y diez marquesinas de Las Palomas.
- **`src/districts/publicos.js`:** rótulos de Los Pinos y Los Milagros; García Lorca y Saladillo, en su sitio según OpenStreetMap.
- Los «muros» sobre la calzada del puerto cerca de (-75, 780) son la reserva de las vías del tren. Están desactivados y no frenan a nadie.
- Las parcelas vacías de El Cobre también lo están en la ortofoto.

## Los barrios como en la calle (29-12-2026)

Repaso calle a calle con Google Street View, solo como referencia visual: Sierra Morena (La Reconquista), Barbate (La Piñera), Murcia (La Bajadilla), Hernando de Soto (El Saladillo), Nazaret (La Granja), Maestro Luis Cano Toba (Pastores), carretera del Cobre, avenida del Hospital (San García), avenida de España (San José Artesano) y Cabo Ventós (El Rinconcillo).

- **Paneles de `src/scene/barrios.js`:** fuera los zócalos azules, las contraventanas turquesa y los azulejos de las casas bajas, que allí no existen. Ahora hay persianas enrollables, rejas blancas o negras, zócalos grises y gres pardo.
- **`src/districts/colores.js` (nuevo):** una paleta por barrio para casas y otra para bloques; rejas con relieve, aleros de teja entre plantas y bajo la azotea, tejadillos, zócalos de piedra o lisos, medianeras de cemento sin pintar y cables de fachada a fachada.
- **La Reconquista:** los bloques al este de x = -1000 usaban las fachadas del centro. Ahora son de ladrillo con remates verdes y testeros beis.
- **Laderas (`ladera.js`) y El Rinconcillo:** paletas nuevas, con más blanco, albero, teja y cemento.
- **Coches aparcados:** más plazas ocupadas en las calles de barrio.

Es aproximado: qué casa lleva cada color, reja o alero sale por sorteo, no retrata fachadas concretas. Se miró una calle por barrio.

Pendiente: en las calles más estrechas no caben coches aparcados sin invadir el carril del tráfico; en El Rinconcillo hay calles de tierra que el juego asfalta; la mitad norte se está repasando entera aparte.

Comprobado: 877.098 puntos de carril sin obstáculos, puntos de misión y guion de la historia sin fallos nuevos, unos 12 ms por fotograma.

## La mitad norte, barrio a barrio (29-12-2026)

La Reconquista, La Granja, Las Flores, San José Artesano, Las Colinas y El Rinconcillo, mirados enteros en Google Street View (unos 250 puntos), solo como referencia visual, y comparados con el juego desde los mismos sitios.

- **`src/districts/coloresnorte.js` (nuevo):** cada barriada con lo que comparten sus bloques: dos o tres colores, en columnas o en bandas, testeros y terrazas. Las hileras de adosados y las zonas de casas con jardín van aparte.
- **Paneles de `src/scene/barrios.js`:** ocho nuevos (168 a 175): ventanas con paños azules, verdes o rojos, bandas bajo las ventanas, cocheras, celosía y ventanucos de testero. Los que ya había no cambian.
- **San José Artesano:** torres de la avenida de España con sus paños de color y las cocheras en la planta baja.
- **La Reconquista:** las torres de Pedro Ponce eran de ladrillo; ahora son claras con bandas azules.
- **El Rinconcillo:** más ocre, alguna teja azul vidriada, recercos y tapias más variadas. Tierra en El Buitre (extremo este), El Búho, El Reyezuelo, El Abejaruco y una vía sin nombre; hormigón con juntas en diez calles, casi todas de los Cabos.
- **Las Colinas:** tapias más altas, algunas de bloque visto, y hormigón en Geranio, Nardo, Yedra y Azucena.
- **Las Flores:** tres bloques de la calle Verdiales salían como marquesinas del hipermercado (`comercios.js` cogía una caja demasiado ancha). Vuelven a ser pisos, con la parroquia de San José, baja, en el extremo de uno.
- **Situación comprobada en Google Maps:** parroquia de San José, IES Levante y CEIP Juan Sebastián Elcano. Los dos centros ya estaban en su sitio.

Es aproximado: los límites de cada barriada, las plantas de los bloques de Verdiales y dónde empieza la parroquia. Dentro de una barriada, qué bloque o casa lleva cada color sale por sorteo; no retrata fachadas.

Pendiente: algunas casas de Las Colinas siguen sin tapia; las calles de tierra y de hormigón solo cambian de aspecto, agarran y suenan como asfalto; quedan rincones sin imagen de Street View.

Comprobado, ya con la mitad sur: 877.098 puntos de carril sin obstáculos; misiones y guion sin fallos nuevos; portátil de 101 MB; mismo tiempo por fotograma que antes en San José Artesano, con las dos versiones recién cargadas.

## La mitad sur, barrio entero, y el acueducto (29-12-2026)

Nueve puntos repartidos por cada barrio en Google Street View (La Piñera, El Saladillo, San García, La Juliana, Getares, La Bajadilla, La Perlita, Los Arcos, El Cobre y Pastores), comparados con la misma vista en el juego. Cuatro de los noventa puntos no tenían imagen y otro, en Getares, no llegó a cargar.

- **`src/districts/acueducto.js` (nuevo):** el Acueducto de Algeciras, que faltaba. En El Cobre, la arquería con contrafuertes, su jardín y el muro del arranque, con el trazado de OpenStreetMap; las dos calles pasan por debajo. En La Bajadilla, el arco sobre la calle Vicente de Paul y los pilares altos junto a la avenida Agua Marina.
- **`src/districts/tapias.js` (nuevo):** unos 24 km de tapias de jardín en San García, Getares, La Juliana y El Saladillo: encaladas con teja, de piedra con seto, con pilares y reja, con celosía, cocheras, buganvillas y árboles detrás. Cada parcela tiene una puerta abierta para entrar a pie. También postes de madera u hormigón con sus cables en los barrios viejos.
- **`colores.js` y `ladera.js`:** mucho menos ladrillo visto en el sur; bloques blancos, rosas en La Juliana, granates y amarillos en La Piñera y La Bajadilla, medianeras con pintura impermeable roja.
- **Adosados:** las hileras largas de San García, La Juliana y Getares ya no parecen edificios públicos.
- **Coches aparcados:** más plazas ocupadas en el sur y el oeste.

Aproximado: luz, grosor y número de arcos del acueducto (ninguna fuente los da) y la posición de los pilares junto a las calzadas; qué parcela lleva cada tapia y qué casa cada color, por sorteo.

Pendiente: fachadas enteras de azulejo y solares con coches de La Piñera; caminos de tierra de El Cobre que el juego asfalta; coches en las calles más estrechas.

Comprobado: 877.098 puntos de carril sin obstáculos; puntos de misión y guion sin fallos nuevos; mismo tiempo por fotograma que antes en seis sitios del sur, medidos alternando las dos versiones.

## Carreteras y señalización de todo el mapa (29-12-2026)

Sección, sentido y marcas de los 1.747 km de calles, contrastados con OpenStreetMap
(encajan 15.790 de las 15.842 vías) y, en unas quince zonas de Algeciras, a ojo con la ortofoto PNOA.

- **`tools/lanes.py` → `src/roads/lanedata.js`:** clase, carriles por sentido, límite y anchura medida sobre la ortofoto. También trae pasos, semáforos, stops y cedas que no estaban.
- **`src/roads/profile.js`:** anchura y carriles de cada vía. Antes todas las principales medían 9 m y las dos calzadas de una avenida formaban una sola losa. Donde una fachada o un túnel no deja sitio, se queda en 9 m con los carriles que caben.
- **`src/roads/medians.js`:** entre dos calzadas, asfalto con doble línea, bordillo o parterre con seto, según el hueco. Cebreado donde se separan o se juntan ramales.
- **`src/scene/markings.js` y `src/roads/junctions.js`:** discontinuas de autovía, carretera y ciudad (8.2-IC); continua junto a cruces, pasos y curvas; línea doble con más de dos carriles; bordes; flechas por carril. Ningún ceda en el tronco de una autovía.
- **Pasos de cebra:** los de una avenida eran dos mitades, cada una con su ángulo. Ahora 280 parejas forman una banda recta de acera a acera; se han quitado los repetidos y los que se pisaban, y Fuerzas Armadas ya no los pinta dos veces.
- **`src/roads/signs.js`:** 1.758 señales de dirección prohibida y 582 de velocidad. La de glorieta cuelga del poste del ceda en todas las rotondas.
- **`src/roads/infrastructure.js`:** los puentes llevan las mismas líneas que la carretera.
- Sin coches aparcados en autovías, ramales ni contra una mediana.

Aproximado: la anchura donde el mapa no da carriles y la foto no se deja medir (árboles, sombras), las
plantas de las medianas, el punto exacto de cada poste y todo Tánger, que no tiene ortofoto comparable.

Pendiente: islotes pequeños dentro de algún cruce con ramales, como (-1650, -660), que salen como acera
sin pintar; siete parejas de pasos contiguos de calles distintas, sin alinear; el vial del puerto cerca
de (-76, -1629), que falta en los datos (770 m); y viales del puerto que cruzan bajo naves, ya de antes.

## Caminos de tierra, solares con coches y azulejos (29-12-2026)

- **`src/roads/unpaved.js` y `unpavedpaint.js`:** 66 vías de tierra (unos 14 km) y ocho de hormigón. El firme viene de OpenStreetMap y se comprobó vía a vía en la ortofoto; El Rinconcillo y Las Colinas, de Street View. Roderas, bordes comidos por la hierba, sin líneas. En la tierra el coche agarra menos y suena distinto.
- **`src/roads/carpark.js`:** dos solares de tierra y cuatro aparcamientos con coches en La Piñera, El Saladillo y el hospital, donde el juego tenía una pista inventada y dos marquesinas que ya no existen.
- **Azulejos (`barrios.js`, `colores.js`):** algunas casas de La Piñera y El Saladillo van alicatadas de arriba abajo, como en Paterna de Rivera. Cuáles, por sorteo.

Aproximado: las plazas de cada aparcamiento y cuántas están ocupadas. Pendiente: coches en las calles más estrechas, que cortarían el carril.

## Avenida Virgen del Carmen, de la Cámara al Consulado (30-12-2026)

Recorrida en Street View cada 25 m, por los dos lados, y contrastada con la ortofoto PNOA.

- **`src/districts/virgendelcarmen.js`:** fachada propia para unos 70 edificios: alturas, colores, orden de terrazas, miradores y pilares, bajos y entreplantas. Rótulos solo en los edificios con nombre; el resto de comercios son del juego.
- **`src/districts/avenidacarmen.js`:** mediana con setos, conos, bolas, cipreses y palmeras; aparcamiento en batería, jardineras y naranjos; tapias ocre, crema y roja; la obra parada del número 31 y la placita con las letras de ALGECIRAS.
- **`src/districts/moret.js`:** plaza del Consulado con una treintena de palmeras, céspedes, árboles, farolas de acero corten y oficina de turismo; cipreses en la mediana de Segismundo Moret y solar vallado junto al hotel.
- **Fuera:** la mediana de grava blanca, el jardín inventado del paseo, la fuente de la rotonda pequeña, los muretes junto al centro comercial y la verja del colegio, que es una tapia larga.

Aproximado: medidas de vuelos y bajos, número exacto de plantas y plazas, y altura de las palmeras.

## Pendientes de carreteras, Villanueva y Las Colinas (30-12-2026)

- **Avenida Villanueva y paseo de la Conferencia:** seis edificios con su fachada, la tapia de bloque blanco del solar y la verja del Consulado, vistos en Street View y situados con la ortofoto.
- **Coches en calles estrechas (`streetlife.js`, `lanes.js`):** 195 calles de sentido único (14 km, bahía incluida) tienen fila de coches en la calzada; el tráfico se arrima al otro lado. Cuáles y cuántos, por sorteo. En las de doble sentido no caben.
- **Las Colinas:** unos 820 m más de tapia, también en parcelas de fachada corta.
- **Puerto (`repairs.js`):** los 140 m que faltaban entre la calzada norte y el puente del acceso norte, trazados sobre la ortofoto. El resto de los 770 m apuntados es el propio puente, que ya estaba.
- **`src/roads/islets.js`:** 171 islotes de 2 a 16 m² que salían como acera son ahora calzada con cebreado.
- **Pasos de cebra:** unido el de (-1892, -998), que en la foto es una sola banda. El de (-2350, -1211) hace ángulo también en la realidad y se queda así.

Corrección: no hay viales del puerto bajo naves. Lo que se contaba como edificio son las losas del borde del muelle.

Esas losas tapan el asfalto de algún vial junto al cantil, como en (30, -313); revisado después: allí el suelo real es de hormigón.

## Cámara de Comercio, Zona Franca y polideportivo (30-12-2026)

Niveles del MDT de 5 m del IGN; plantas de la ortofoto PNOA y el catastro; frentes, a ojo, de Google Street View
(diciembre de 2026) y de la foto «Cámara comercio Algeciras.JPG» de Falconaumanni (Commons, CC BY-SA 3.0). Ninguna imagen va en el repositorio.

- **`src/districts/terraces.js`:** terreno hecho (taludes, rampas, patios hundidos) que el relieve de 6 m no puede guardar.
- **`camara.js`:** el edificio estaba subido a un montículo: el juego le ponía un talud inventado y el relieve suavizado daba 13-14,5 m donde el IGN da 12,6. Ahora la planta baja de piedra oscura queda a la altura de la calle y la de cristal, encima, sobre sus pilares. Escalera, rampa del garaje, verja, banderas y explanada.
- **`zonafranca.js`:** el edificio de al lado, el centro de negocios de la Zona Franca: antes era un bloque de pisos.
- **`cornisa.js`:** plaza de la Torre del Almirante con el bar, las pérgolas, el seto y los aparatos.
- **`polideportivo.js`:** rehecho entero: pista con cubierta de pirámide, piscina sobre su talud, piscina de ocho lados, pádel, baloncesto, valla y puertas.

Aproximado: los frentes que miran al mar y a los patios, y las alturas de las cubiertas interiores.

## Pabellones, campos, piscinas y parques infantiles (30-12-2026)

- **`src/districts/canchas.js` y `canchasdatos.js`:** 193 pistas, campos, piscinas y parques infantiles en su sitio, con su forma, su deporte y su color. Contornos de OpenStreetMap (ODbL); color medido en la ortofoto PNOA; nivel del MDT del IGN. Antes la mayoría eran una mancha verde y al norte los colores salían por sorteo. Nadie planta ni pone muebles encima.
- **`src/districts/deportes.js`:** pabellones municipales Andrés Mateo y Manuel Marín Grandy «Periquito», El Loren con sus tres patios en escalón, gradas y tapias de La Bombonera, San García y el campo de la calle Séneca, pista cubierta del CEIP Caetaria y las cuatro pistas de encima del supermercado de Fernando de Herrera.
- **Edificios que no lo eran:** 17 del catastro eran pistas o piscinas (`GONE`), entre ellos La Bombonera entera. El CEIP San García son cinco bloques y no uno; con eso desaparece el aviso «No building for CEIP San García».
- **Colegios:** los que tienen sus pistas en el mapa ya no llevan además un patio inventado.

Aproximado: porterías, canastas, redes, columpios, sombrillas y vallas son de tipo corriente; el lado de cada pabellón que no se ve desde la calle; todas las alturas.

Pendiente: nada (Bahía Park se hizo después, más abajo).

### Toda la ciudad contra el LiDAR y la ortofoto (30 de diciembre de 2026)

Fuentes: modelo de superficies normalizado de edificación del PNOA-LiDAR (MDSn, 2,5 m) y ortofoto PNOA, ambos del IGN (CC BY 4.0); catastro INSPIRE; Google Street View solo a ojo.

- **Alturas (`src/core/alturas.js`):** se comparó la altura de unos 23.000 edificios del municipio con la medida. Se corrigen 1.641 que se desviaban más de dos metros: 868 bajan y 773 suben. Patios de luces y franjas estrechas conservan las plantas del catastro, porque la malla de 2,5 m no los separa de sus vecinos.
- **Edificios que no existen:** 208 contornos del catastro son aparcamientos, piscinas, pistas, solares o casas derribadas. Entre ellos, los bloques de la calle Ebro y el pasaje Duero, en La Piñera, que hoy son un solar. Se revisaron uno a uno sobre la ortofoto.
- **Edificios que faltaban:** 23 volúmenes trazados sobre la ortofoto (`buildingsmore.js`), entre ellos el edificio de la glorieta de la plaza Pangea y la hilera de la calle Escritora Emilia Danero.
- **`src/districts/obras.js`:** los seis bloques en V y las cinco hileras de viviendas a medio construir de El Cobre, con sus forjados, pilares y ladrillo; cuatro marquesinas, dos de ellas las de los accesos del puerto; y los depósitos de contenedores y remolques de Cortijo Real, Los Pinos y Palmones.
- **`src/districts/retratos.js`:** fachadas de casas reales, una a una, con su tipo, color y alturas. Empieza por La Piñera.

Aproximado: el número de contenedores de cada fila, las fachadas de los edificios trazados y las alturas dentro de una planta. Pendiente: lo que el LiDAR no ve por ser posterior al vuelo.

### Barrio a barrio: tejados, fachadas, tapias y Bahía Park (30 de diciembre de 2026)

Fuentes: Google Street View a ojo, desde el mismo punto y rumbo en el juego; ortofoto PNOA (IGN, CC BY 4.0); contornos de piscinas de OpenStreetMap (ODbL).

- **Tejados de teja (`barrios.js`):** Getares, San García, La Juliana, El Rinconcillo, San José Artesano y las urbanizaciones de Las Flores salían con azotea en cuanto la planta tenía entrantes. Ahora toda planta lleva sus dos faldones si la ortofoto da un color cálido. Las hileras de más de 850 m² ya no se dibujan como edificio público.
- **Fachadas (`retratosdatos.js`):** unas 600 casas con el tipo, color y tejado que se ven en Street View, en todos los barrios: La Piñera, El Saladillo, La Bajadilla, La Reconquista, La Granja, San José Artesano, Las Flores, Las Colinas, El Rinconcillo, La Juliana, San García, Getares y El Cobre.
- **`src/districts/cercas.js`:** tapias largas de Vicente de Paul, Fray Junípero Serra, avenida Gesto por la Paz y calle Pastora; verja del parque de Juan Ramón Jiménez; la nave sin techo de la antigua corchera de la calle Pablo Díaz con su muro de mampostería; pérgola del parque de la calle Sevilla.
- **`src/districts/bahiapark.js`:** el parque acuático, que era un descampado: doce piscinas, nueve toboganes, río lento, castillo infantil, sombrillas y terrazas.
- **CEIP Juan Sebastián Elcano:** su rótulo estaba en una casa particular; pasa a su edificio.
- **Puerto:** camiones en la explanada junto al muelle de remolcadores. Las explanadas al oeste de la terminal coinciden con la ortofoto y no se tocan. La franja de (30, -313) es de hormigón también en la realidad: no era un fallo.

Aproximado: alturas y apoyos de los toboganes, el interior de la corchera, el reparto de puertas y ventanas de cada casa y los anuncios del muro, que son inventados. Pendiente: las casas sin anotar (ver la sección siguiente).

### El centro, La Bajadilla y el aparcamiento de la calle Aníbal (30 de diciembre de 2026)

Fuentes: Google Street View a ojo (unas 220 vistas); ortofoto PNOA (IGN, CC BY 4.0).

- **`src/districts/muestras.js` (nuevo):** lee la tabla de fachadas para todos los módulos. El casco antiguo (`centrohistorico.js`), la zona del mercado (`caridad.js`), Fuerzas Armadas (`fuerzasarmadas.js`) y el ensanche (`facades.js`) tenían sus propios colores por sorteo y no hacían caso a los retratos; ahora sí.
- **Fachadas (`retratosdatos.js`):** de unas 600 a 1.500, sobre todo en el centro, La Bajadilla, la zona de Agua Marina, El Rinconcillo, El Saladillo y El Cobre.
- **Casas sin retrato:** toman tipo y color de uno de los siete retratos más próximos de su tamaño, si hay al menos cuatro a menos de 200 m. Si no, sigue el sorteo del barrio. En las zonas con paleta propia (`colores.js`) solo cambia el color.
- **`src/districts/aparcamientos.js` (nuevo):** el aparcamiento de tierra entre la estación de autobuses y la calle Aníbal, que era un descampado: 212 coches en sus filas.
- **Bloques de la avenida de España junto al polideportivo:** blancos y crema, como son; salían anaranjados.

Aproximado: el color a ojo, qué plazas están vacías y los furgones del aparcamiento, que son turismos. Pendiente: las casas que solo siguen a sus vecinas no son retratos; las calles peatonales del centro llevan asfalto y no su enlosado; los solares tapiados del centro siguen dibujándose como casas bajas.

### Parque María Cristina, plazas y calles del centro (30 de diciembre de 2026)

Fuentes: ortofoto PNOA (IGN, CC BY 4.0); caminos, plazas y mobiliario de OpenStreetMap (ODbL); Google Street View a ojo, desde el mismo punto y rumbo en el juego.

- **Parque María Cristina (`cristina.js`):** paseos, plazoletas y parterres trazados de nuevo; bordillos, setos y flores; plátanos y pinos altos, glorieta, fuentes, busto, restos de los baños árabes, zona infantil, casetas y los cuatro tipos de cerramiento. Se quita el quiosco de música, que no existe.
- **Edificio Plaza Mayor (`plazamayor.js`, nuevo):** muros crema con balcones de ladrillo, bajos con celosías y locales, ático retranqueado, patio interior ajardinado y la avenida Capitán Ontañón peatonal, como figura en OpenStreetMap. Las fotos de Street View con coches en ella son anteriores.
- **Plaza Marqués de Verboom (`verboom.js`):** muro de la calle Tobalina con lajas y paneles oscuros, barandilla, escultura de acero corten, farolas, maceteros y rampa. Los bloques toman los colores de cada frente: el sur es de piedra clara con bandas asalmonadas hacia la calle Fuerte Santiago.
- **Calles del centro (`callescentro.js`, nuevo):** 43 tramos de calle con su acera real, en cuadros grises y blancos o en losa roja; calle Prim y Regino Martínez embaldosadas de pared a pared; bolardos, naranjos y maceteros del color de cada calle. Veintidós tramos pasan de asfalto a adoquín (`cobbles.js`). La calzada se pinta con unos 4 o 5 m; la anchura para conducir no cambia.
- **Fachadas (`retratosdatos.js`):** 258 casas más del centro, vistas una a una.

Aproximado: el lugar exacto de cada bolardo, naranjo y maceta; el reparto de puertas y ventanas de las casas; los frentes del patio de Plaza Mayor; la plantación del parque; los nombres de los locales, que son inventados. Pendiente: las casas del centro que no se ven desde la calle o no salen en las fotos siguen los colores de sus vecinas; los solares tapiados se dibujan como casas bajas.

### Barandilla del paseo frente al centro comercial (30 de diciembre de 2026)

Fuente: Google Street View a ojo. La balaustrada blanca de la avenida Juan Pérez Arriete (`arriete.js`) se montaba con cajas de 5,8 m, cada una a la altura de su propio suelo, y salía escalonada. Ahora zócalo, balaustres y pasamanos son una sola línea: los tramos comparten sus extremos y la altura es la media del suelo en 36 m. Aproximado: el número de balaustres por tramo.

### Algeciras sur y suroeste, lote 2: suelo real, recintos, aparcamientos y La Bajadilla (30 de diciembre de 2026)

Fuentes: ortofoto PNOA (IGN, CC BY 4.0) para el suelo, los muros y las filas de coches; caminos, recintos y aparcamientos de OpenStreetMap (ODbL); Google Street View solo a ojo, para colores, materiales y mobiliario.

- **Suelo (`src/data/suelosur.js`, `suelos.js`):** césped, tierra, hormigón y asfalto de todo el sur sacados de la ortofoto, en lugar de las plazas, pistas y tendederos que se repartían por sorteo entre los bloques (`barriadas.js`, `plazuelas.js`). El archivo pesa unos 213 KB: son contornos, y no hay forma de deducirlos en tiempo de ejecución.
- **Sendas:** 700 caminos, escaleras, calles peatonales y plazoletas de OpenStreetMap, pintados con su ancho.
- **Recintos (`recintos.js`, nuevo):** cierres de los institutos El Saladillo y García Lorca, los colegios Andalucía, Virgen del Pilar, San García, Montecalpe y Parque del Estrecho, la antigua cárcel, El Loren y los parques de Pomponio Mela, Segre, Sotorrebolo, La Carpa, plaza de Ceuta y Santa Teresa Jornet. Cada valla es una sola línea con extremos compartidos.
- **Aparcamientos (`aparcasur.js`, nuevo):** Sotorrebolo, hospital, playa de Getares, puerto deportivo, El Rodeo, 28 de Febrero, El Saladillo, La Piñera y La Bajadilla, fila a fila y con la ocupación de la foto aérea.
- **La Bajadilla (`bajadilla.js`, nuevo):** plaza de la calle San José, escultura de la plaza de España, rotonda de Agua Marina, centro de salud, almacén de la calle Cid Campeador, pista y solar vallado de Miguel Ángel Blanco, jardín triangular y césped del acueducto.
- **La Yesera, Los Pastores y El Cobre (`cobre.js`, nuevo):** huertos, plaza del laberinto, campo de fútbol y parque del barranco; campo Juan Gandiaga y sus tres colegios; CEIP Los Arcos; parque de bomberos con sus cinco puertas numeradas.
- **San García:** el supermercado cerrado de la avenida 28 de Febrero sustituye a un anillo del catastro que no era un edificio.
- **Fachadas (`retratosdatos.js`):** unas 550 casas más del sur. Las de la urbanización Algetares comparten la gama de ocres que se ve en doce fotos: no están miradas una a una.

Aproximado: alturas de muros y árboles, número de barrotes, qué plazas están ocupadas, el dibujo de la escultura y el reparto de los huertos.

### Algeciras sur y suroeste, lote 3: Villa Vieja, la Conferencia, Pescadores, San García y Getares (30 de diciembre de 2026)

Fuentes: ortofoto PNOA (IGN, CC BY 4.0) y OpenStreetMap (ODbL) para los trazados; Google Street View solo a ojo, para materiales, colores y mobiliario.

- **Nudo del acceso sur (`conferencia.js`, nuevo):** el óvalo de césped con sus setos, el abanico de tierra con arriates de adelfa, la rosaleda entre los ramales, el triángulo de césped y la franja de tierra de la calle Marina del Carmen con su quitamiedos. Se quita una losa de hormigón que no existe, en la ladera entre la vía y los ramales.
- **Paseo de la Conferencia:** muro bajo encalado con verja verde al norte, murete con barrotes al sur, tapia de mampostería bajo el hotel, buganvilla de la curva y la hilera de laureles frente a los bloques.
- **Villa Vieja:** tapia blanca de la calle Emilio Burgos, tapia ocre del colegio en San Nicolás, muro viejo de mampuesto y bolardos de la calle Aníbal.
- **Pescadores:** muro de bloque del descampado de Reyes Católicos, tapia turquesa de las pistas, tapia de ladrillo del campo de fútbol, muro de contención de Victoria Eugenia y Parque del Chumbo.
- **San García (`sangarcia.js`, `callessur.js`, nuevos):** colegio Puertoblanco, recinto policial de la CA-223, pórtico del final de la calle Delfín, caseta y vallas de los solares, y los naranjos de las calles Trucha y Pez Espada.
- **Getares:** acebuches de la ladera sobre el río, pinos de la calle Cielo y estación de bombeo del paseo.
- **Fachadas (`retratosdatos.js`):** unas 420 casas más, vistas en las fotos de cada calle.

- **Carretera del faro (`carreterafaro.js`, nuevo):** quitamiedos sobre el mar, muros de contención bajo la ladera, bolardos de piedra de la acera y matorral a los dos lados. Se quitan las tapias inventadas que salían junto a la calzada.
- **Jardines y patios (`jardinessur.js`, nuevo):** jardín con fuente donde acaba la avenida Gesto por la Paz, jardinera de barro de la glorieta de la calle Cielo, patio y valla del colegio de la calle José de Espronceda, y carril bici con su muro en la esquina de Paco de Lucía. En `callessur.js`, las letras de La Juliana y las adelfas de la calle Jarcia.
- **Más fachadas:** unas 230 casas nuevas o corregidas de El Saladillo, Pastora, Los Pastores, San García, Getares, El Cobre y La Miel.
- **Carriles:** farolas, árboles y bancos de esta zona se apartan de la calzada (`surkit.js`). `vegetation.js` pregunta a `hub.noPlots` antes de poner una valla inventada.

Aproximado: alturas de muros, número de barrotes, posición exacta de árboles, arbustos y bolardos. Las vallas publicitarias van en blanco. En la carretera del faro, el principio y el final de cada muro pueden variar unos diez metros.

Comprobado: misiones correctas; 670.425 puntos de carril sin ningún obstáculo nuevo respecto a la base; tiempo por fotograma en diez puntos, 49,2 ms sumados frente a 52,0 de la base; HTML portátil de 101.447.056 bytes, unos 235 KB más que al empezar la zona (casi todo son las filas de fachadas).

Qué queda: las casas que no salen en ninguna foto siguen con fachada deducida; el muro asalmonado junto a la calle Carteya, donde la avenida va elevada y el juego la tiene llana; y las obras del acceso sur, que cambian de un mes a otro.

### Algeciras sur y suroeste, lote 4: muros, tapias y puertas de valla (30 de diciembre de 2026)

Fuentes: las mismas. Los materiales se dibujan por código; no hay ninguna foto dentro del juego.

- **Materiales (`muros.js`, nuevo):** enlucido, mampostería, piedra encalada, piedra partida, bloque, ladrillo y hormigón; celosía blanca y de barro, tejas de remate, malla, barrotes y chapa. La malla, las rejas y las celosías son caladas.
- **Puertas:** de chapa, de barrotes, de chapa con barrotes arriba y de lamas de garaje, cerradas y entre pilares. Las hay en las tapias de las casas y en los recintos donde la foto las enseña.
- **Tapias de las casas (`tapias.js`):** unos 23 km de tapia en San García, La Juliana, El Saladillo y Getares, y además las de los jardines de `barrios.js` y `barriadas.js`, que eran lisas y no tenían puerta de verdad. Esos dos módulos solo entregan el trazado y dejan de dibujarlas cuando `tapias.js` se hace cargo.
- **Vallas vistas en foto:** colegio Puertoblanco con sus dos puertas, celosía y nombre; colegio de José de Espronceda con su puerta verde; paseo de la Conferencia, Pescadores y carretera del faro.
- **Laderas de El Cobre (`ladera.js`):** los muretes llevan enlucido, piedra, teja u hormigón.

Aproximado: 31 tapias de casas copian una foto de su calle; las demás llevan un tipo sacado de las que se ven en el barrio, con reparto inventado. Alturas y anchos de puerta, a ojo.

Comprobado: misiones correctas; 670.425 puntos de carril sin obstáculos nuevos; tiempo por fotograma en diez puntos, 71 y 85 ms sumados en dos pasadas frente a 79 y 76 de la base, medidos con suavizado de bordes; HTML portátil de 101.459.367 bytes.

Qué queda: las tapias con garaje de los adosados de la calle Cielo, donde la planta de las casas llega hasta la acera, y 21 tapias vistas en foto que no encuentran su parcela en el juego.
## Los Barrios, el pueblo (30-12-2026)

Fuentes: ortofoto PNOA y modelo de superficies PNOA-LiDAR, ambos del Instituto Geográfico Nacional (CC BY 4.0); calles, plazas, piscinas, setos, muros e hileras de árboles de OpenStreetMap (ODbL); catastro INSPIRE; Google Street View solo a ojo (imágenes de 2014 a 2025). En el repositorio no hay fotos ni texturas de terceros.

- **Edificios (`alturasbarrios.js`):** unas 970 alturas corregidas con el LiDAR, 26 contornos quitados porque hoy son pistas, piscinas o solares, y uno añadido.
- **Edificios públicos (`losbarrioshitos.js`):** ayuntamiento con su patio cubierto, policía local, colegios y pabellones, y la plaza de toros cubierta La Montera.
- **Plazas y parques (`losbarrios.js`):** plaza de la Iglesia, plaza del templete, fuente de Hércules, parque del mercado, avenida José Chamizo con sus arriates y vías de servicio, entorno de La Montera, polideportivo San Rafael, pérgola de la calle Alcaría y recinto ferial con su explanada, su arboleda central y las palmeras y cipreses de la avenida del III Centenario.
- **Árboles (`arbolesbarrios.js`):** 4.421 copas medidas una a una en la ortofoto y el LiDAR.
- **Aceras (`pavimentosbarrios.js`):** cuadros rojos y blancos en casi todo el pueblo; caminos del campo sin acera, y ocho de ellos de tierra (`unpaved.js`).
- **Parcelas del campo:** 183 piscinas medidas en la ortofoto, además de las de OpenStreetMap, y tapias con cancela junto a los caminos.
- **Fachadas (`retratosdatos.js`):** unas 2.530 casas con el tipo, el color y el tejado que se ven en Street View. Las demás siguen a sus vecinas. Los comercios llevan nombres inventados.

Aproximado: el reparto de puertas y ventanas de cada casa, los colores a ojo, el ancho de las parcelas del campo, sus cancelas y la altura de sus tapias, la forma de las piscinas medidas, y qué coches hay aparcados y dónde. La pérgola es algo menor que la real, para dejar libres los carriles del juego, y los bloques de bandas rojas y crema de la avenida Antonio Machado solo llevan el color de fondo y los remates.

Pendiente: casi la mitad de los edificios de la zona no tiene retrato propio, sobre todo casas del campo, traseras y calles sin fotos.
### Tánger: plano real, murallas, plazas, mezquitas y centro (30 de diciembre de 2026)

Fuentes: OpenStreetMap (© sus colaboradores, ODbL) para calles, contornos, mezquitas, puertas y árboles; Overture Maps, edición de diciembre de 2026 (OpenStreetMap y Microsoft ML Buildings, ODbL), para las casas de las afueras; Google Street View, solo a ojo, con las esferas de la oficina regional de turismo y de visitantes; Wikimedia Commons, solo a ojo (autores y licencias en `tangerplazas.js`). En Tánger casi no hay Street View de coche: muchas calles no tienen ninguna foto.

- **Casas (`tangerplots.js`, `tangerhouses.js`):** 13.941 casas reales en los barrios de fuera, que estaban vacíos. En la medina se quitan 368 parcelas inventadas que tapaban la ladera, la plaza de la kasba, la explanada y la Mendoubia, y se añaden 216 donde faltaban. Unas 970 parcelas al sur del bulevar son de relleno.
- **Murallas (`tangermurallas.js`):** lienzos continuos con extremos compartidos y almenas, en lugar de cajas sueltas; Bab Fahs, blanca y alta, con arco de herradura apuntado, recuadro y remate de teja verde (`medina.js`).
- **Plazas (`tangerplazas.js`):** plaza de la Kasba con palacio, museo y mezquita; Borj en-Nâam; Zoco Grande con Sidi Bou Abid, su arcada y su alminar de ladrillo rojizo; explanada bajo las murallas.
- **Mezquitas (`tangermezquitas.js`, `tangergreen.js`):** las de barrio en su sitio, con alminar, y unos 2.600 árboles de avenida.
- **Ciudad nueva (`tangerhitos.js`):** catedral, mezquita Mohammed V, Gran Mezquita, mezquita del Puerto, San Andrés, Correos, torres de la estación, bordillos rojos y blancos y aceras ajedrezadas del bulevar.
- **Calles de barrio (`tangercalles.js`, `tangerstreets.js`):** 558 km de calles pequeñas que faltaban, pintadas en el suelo con su acera, y cemento entre las casas en lugar de campo. No llevan tráfico.
- **Parques y bosques (`tangerbosques.js`, `tangercampo.js`):** parque de Villa Harris, bosques de Malabata, el gran parque al oeste de la plaza circular y los jardines de la plaza de las Naciones; 12 km de paseos y 36 plazas pequeñas.
- **Corniche (`tangerville.js`):** losa clara con franja de césped y palmeras junto a la avenida, cajas de vidrio de las escaleras del aparcamiento y dunas. Bordillos de la avenida en gris, sin pintar.
- **Plazas de Francia y de las Naciones (`tangerhitos.js`):** fuente en la rotonda; losas claras, césped, palmeras y macetones.
- **Puerto y Malabata:** solares de tierra del puerto nuevo; hoteles y bloques de Malabata con su altura, leída por la sombra en la vista aérea.
- **Color (`barrios.js`):** el enlucido de las tres familias de fachadas de Tánger es más blanco; las españolas no cambian.

La vista aérea es Esri World Imagery, mirada solo a ojo.

Aproximado por falta de fotos: alturas y ventanas de casi todas las casas; el dibujo de las parcelas de la medina; altura, color y esquina del alminar de cada mezquita de barrio; la especie y el lugar de cada árbol de los parques; el ancho de las calles de barrio; las alturas de Malabata; los lados no visibles de la catedral, las grandes mezquitas y San Andrés; Malabata, el aeropuerto y los barrios de fuera, que siguen el plano pero no tienen fachadas retratadas. Los rótulos de comercios y hoteles son inventados.
### Gibraltar: carreteras que faltaban, monumentos, muros y primeras fachadas (30 de diciembre de 2026)

Fuentes: trazados, contornos, muros, escaleras, piscinas y arbolado de OpenStreetMap (ODbL); Google Street View a ojo, desde el mismo punto y rumbo en el juego. La ortofoto PNOA no cubre Gibraltar.

- **Carreteras (`viasgibraltar.js`, `data/gibraltarvias.js`):** casi 8 km que no estaban: la costa este (Sir Herbert Miles), Dudley Ward Way y Keightley Way con sus túneles y Kingsway bajo la pista. Ya se puede dar la vuelta al Peñón.
- **Edificios singulares (`gibraltarobras.js`, `gibraltarpublicos.js`):** terminal acristalada con Kingsway por debajo, catedral de la Santísima Trinidad, King's Chapel, cuartel de Casemates con sus arcos, galería de Dudley Ward, ayuntamiento, el Convent con su cuerpo de guardia, Santa María la Coronada, el Sagrado Corazón y el bloque acristalado de Main Street. El faro de Punta Europa lleva su segundo cuerpo blanco y la linterna.
- **Fachadas (`gibraltarcasas.js`, `gibraltardatos.js`):** tipo, colores y altura casa a casa, leídos en la foto. Las casas que no se ven toman el aspecto de una de las tres vecinas anotadas más próximas de su tamaño. Las fachadas sin balcones ya no salen con balcón corrido en todas las plantas. Los bloques de Laguna llevan su cubierta gris volada.
- **Muros (`gibraltarmuros.js`, `data/gibraltarmuros.js`):** muros de contención, tapias, vallas, setos, escalinatas y piscinas sobre su trazado real, en cintas continuas con huecos en las puertas.
- **Arbolado (`gibraltarverde.js`):** unos 1.540 árboles en su sitio.

Aproximado: alturas y materiales de los muros, que el mapa no da; número de ventanas y sitio de cada mirador; especie y tamaño de los árboles; cubiertas y traseras de los monumentos; la torre del reloj de Santa María. Los comercios llevan nombre inventado.

### Gibraltar: segunda pasada, 867 fachadas, bloques, suelos y gasolineras (30 de diciembre de 2026)

Fuentes: las mismas (OpenStreetMap, ODbL; Google Street View a ojo). Los colores y las alturas se leen en la foto con una escala de metros encima.

- **Fachadas (`gibraltardatos.js`):** 867 de unos 2.120 edificios anotados uno a uno, con sus alturas: casco viejo, torres del relleno oeste, Rosia, Punta Europa, el pueblo de Catalan Bay, Devil's Tower Road y Halifax Road.
- **Sandy Bay (`gibraltarobras.js`):** las casas blancas de tablas con medio tejado rojo junto a la carretera y sus pisos de balcones hacia la playa, donde había un bloque.
- **Gasolineras y marquesina de la terminal (`gibraltarobras.js`):** cuatro contornos que salían como bloques de pisos son ahora cubiertas sobre postes, con surtidores, y se puede pasar por debajo.
- **Suelos (`gibraltarsuelos.js`, `data/gibraltarsuelos.js`):** 234 aparcamientos al aire libre con sus rayas, 33 plazas y 22 parques infantiles que se veían como hierba.
- **Mezquita de Punta Europa:** toda blanca, con el minarete rematado en aguja.
- **Calles y muros:** las calles nuevas se apartan de las casas y las estrechas llevan su ancho; los muros se corren fuera de la calzada en lugar de desaparecer. Las bocas de los túneles siguen la ladera.

Aproximado: los aproximadamente 1.250 edificios sin anotar toman el aspecto de sus vecinos; número y reparto de las plazas de aparcamiento, que se trazan a lo largo de los lados; sitio de postes y surtidores; número de casas y plantas de Sandy Bay; traseras y patios.

Queda: el resto de casas pequeñas, sobre todo las que no se ven desde ninguna calle; los bajos comerciales con arcos de Waterport Terraces; la estación inferior del teleférico, el astillero y el Parlamento, que siguen simplificados; mobiliario y barandillas de los paseos.
### Algeciras norte: Puerta Europa, Las Palomas, plazas y colegios (30 de diciembre de 2026)

Fuentes: ortofoto PNOA, MDT y LiDAR (IGN, CC BY 4.0); contornos de OpenStreetMap (ODbL); Google Street View a ojo, desde el mismo punto y rumbo en el juego.

- **Centro comercial junto a la salida 106 (`puertaeuropa.js`, `plataforma.js`, nuevos):** era una nave beis en una ladera. Ahora es una losa a cota 45 sobre dos plantas de aparcamiento de hormigón con lamas, y encima el edificio curvo con su frente de franjas de color, el tramo blanco de los rótulos, el frente rojo y los cines, blancos y más altos, en el extremo oeste. Rampa junto al pretil, puerta de las plantas bajas, placas solares, lucernarios y aparcamiento.
- **Centro comercial Las Palomas (`laspalomas.js`, nuevo):** esquina naranja, pirámide de vidrio, soportal de pilares blancos con pérgolas y paseo central de naranjos.
- **Plazas (`plazasnorte.js`, nuevo):** Picasso y Pangea, óvalos de albero con anillos de losa; Agua Clara, jardín cercado con pilares de ladrillo; El Querer, glorieta con setos.
- **Colegios y campos (`recintosnorte.js`, nuevo):** el cerramiento de dieciséis recintos según se ve desde la calle: ocre con barrotes en Adalides, blanco con barrotes de colores en Virgen de la Esperanza, gris con malla verde en la escuela infantil Clara Campoamor, rojo con malla en Isla Verde y Puerta del Mar.
- **`trazos.js` (nuevo):** muros, vallas y bandas continuas en alturas absolutas, con los extremos compartidos.

Aproximado: el largo de cada franja de color, el patio trasero y el interior del aparcamiento de Puerta Europa; todas las alturas de vallas; un solo tipo de cerramiento por recinto; el lugar de bancos y farolas de las plazas. El carril de entrada a las plantas bajas acaba en su puerta. Los nombres de los locales y de los cines son inventados.

### Algeciras norte: parques, aceras, tejados y fachadas (30 de diciembre de 2026)

Fuentes: ortofoto PNOA (IGN, CC BY 4.0); parques, caminos y gasolineras de OpenStreetMap (ODbL); Google Street View a ojo, desde el mismo punto y rumbo en el juego.

- **Parques (`parquesnorte.js`, nuevo):** eran suelo sin tratar. Ahora tienen sus caminos, con el suelo, las farolas y los bancos: jardín de la ermita de Los Milagros, Huerta de las Pilas, avenida de América, gradas de Torre Almirante y los bloques de La Trinidad. Las plazas Rafael Montoya y Comunitaria llevan su despiece de losas, y el recinto para perros de Las Flores, su arena, su valla y sus árboles.
- **Aceras por barrios (`acerasnorte.js`, nuevo):** adoquín ocre en San Bernabé, El Anteojo y Las Flores; baldosa en La Granja, San José Artesano, El Príncipe y junto a la bahía; cemento en las calles viejas de Las Colinas, La Juliana, Los Pinos y El Rinconcillo.
- **Monumentos (`monumentosnorte.js`, nuevo):** la pandereta de la rotonda, la ermita de Los Milagros, las palmeras y el bordillo azul de El Pajarete y la pérgola de ladrillo de La Trinidad. La baranda del colegio Virgen de la Esperanza lleva sus siete colores.
- **Pistas y juegos (`canchasdatos.js`):** pista y juegos de La Trinidad y los dos parques infantiles de Hermanos Portilla.
- **Piscinas (`piscinasnorte.js`, nuevo):** 527 piscinas de jardines, medidas en la ortofoto (sitio, tamaño, giro y tono) y pintadas en el suelo. Aproximado: las de forma libre salen rectangulares o redondas.
- **Prado seco:** el jardín de la ermita y dos descampados junto a la avenida ya no son césped.
- **Gasolineras (`publicos.js`):** la de Entrepinos con su lavadero, la de La Menacha junto al río y la del polígono Cortijo Real. El restaurante de Entrepinos ocupaba en el juego todo su aparcamiento; ahora tiene su planta.
- **Tejados (`roofs.js`):** los edificios añadidos a mano no tenían color medido y salían de teja. Se ha medido en la ortofoto el de los 58 del norte, colegios incluidos.
- **Campo de examen de La Menacha:** asfalto con sus marcas, sin plazas de aparcamiento encima.
- **Fachadas (`retratosdatos.js`):** más casas de todos los barrios.

Aproximado: una sola acera por barrio, aunque haya calles sueltas distintas; el lugar de farolas y bancos; las marquesinas de las gasolineras, con nombre inventado. La gasolinera de la A-7 junto a La Granja está en obras en las fotos y se deja como estaba.

### Algeciras norte: supermercado de El Pajarete, rampa de Puerta Europa y más fachadas (30 de diciembre de 2026)

Fuentes: ortofoto PNOA y MDT (IGN, CC BY 4.0); OpenStreetMap (ODbL); Google Street View a ojo, desde el mismo punto y rumbo en el juego.

- **Supermercado junto a la rotonda (`supernorte.js`, nuevo):** era una nave que flotaba sobre la ladera. Ahora es el edificio gris levantado sobre su aparcamiento, con la esquina acristalada, el muro blanco, las rocas, las palmeras y el muro de contención de atrás. La parcela se ha allanado a cota 48,4 (`plataforma.js`). Rótulo inventado.
- **El Pajarete (`monumentosnorte.js`):** césped, bordillo azul y las once palmeras que el mapa daba como árboles sin especie.
- **Rampa de Puerta Europa (`plataforma.js`, `puertaeuropa.js`):** ya no asoma tierra entre la rampa y el pretil ni queda un lomo de asfalto por fuera del muro.
- **Obstáculos fuera de los carriles:** muros de la rampa, valla de Las Palomas, un surtidor de Entrepinos y un poste de las explanadas.
- **Fachadas (`retratosdatos.js`):** unas 800 filas nuevas o revisadas en Las Colinas, La Granja, El Rinconcillo, La Juliana, Las Flores y El Cobre.
- **Tejados y paredes negros (`barrios.js`, `facades.js`, `architecture.js`, `vegetation.js`):** con la memoria de la tarjeta gráfica llena, el navegador perdía trozos de las láminas de dibujos y salían edificios negros. Ahora esas láminas se dibujan en la memoria principal.

Aproximado: medidas del supermercado, cuya ortofoto es anterior a la obra; reparto de huecos de cada fachada, que sigue uno de los tipos comunes. Queda: las casas del norte todavía sin anotar, que toman el aspecto de sus vecinas; las traseras; el interior de las plantas bajas de Puerta Europa; un trozo de bordillo claro en la punta este de El Pajarete.

### San Roque: el casco antiguo y el arco de la bahía desde el aire (30 de diciembre de 2026)

Fuentes: ortofoto PNOA y PNOA-LiDAR (IGN, CC BY 4.0); plantas del catastro (INSPIRE); calles y usos de OpenStreetMap (ODbL); Google Street View a ojo, desde el mismo punto y rumbo en el juego.

- **Alturas (`src/core/alturasbahia.js`, nuevo):** 1.371 edificios entre Palmones y La Línea y en San Roque, con las plantas que mide el LiDAR.
- **Tejados y árboles (`src/core/roofsbahia.js`, `src/districts/copasbahia.js`, nuevos):** color de cada cubierta y 1.721 copas con su sitio, alto y ancho. Se quitan los árboles al azar de los parques de esta zona.
- **San Roque (`src/districts/sanroque.js`, nuevo):** casas encaladas con zócalo, rejas y teja; Santa María la Coronada con su torre y su terraza; la plaza de la Iglesia ajedrezada con sus setos recortados y su farola; plaza de Armas; plaza de toros de 18 lados; cuartel y ayuntamiento; la Alameda con palmeras, fuente, pilares y verja de línea continua.
- **Calles (`src/districts/callessanroque.js`, nuevo):** adoquín, losa y ajedrezado de cada calle del casco; la calzada pintada es más estrecha, la anchura para conducir no cambia.

Aproximado: el reparto de puertas y ventanas de las casas, el interior de la plaza de toros y los setos uno a uno. Pendiente: las casas del casco no son retratos una a una, sino del tipo y color de su calle; las barriadas del oeste solo tienen alturas, tejados y nueve bloques vistos.
### Palmones: parque comercial, Guadacorte y el pueblo (30 de diciembre de 2026)

Fuentes: catastro INSPIRE; ortofoto PNOA y alturas PNOA-LiDAR (IGN, CC BY 4.0); OpenStreetMap (ODbL); Google Street View solo a ojo, desde el mismo punto y rumbo en el juego.

- **Escala de los mapas:** las capas del IGN y OpenStreetMap se leían con una constante de coordenadas algo desviada. Con la buena (`lon = -5.44 + x/90000`, `lat = 36.13 - z/111000`) se midieron otra vez tejados, alturas y árboles, y la gasolinera y su explanada se movieron tres metros. Ningún otro edificio se movió.
- **Bahía Plaza (`bahiaplaza.js`, `laminas.js`, nuevos):** centro comercial con su cine, tienda de electrónica, tienda de deportes, locales y gasolinera.
- **Guadacorte (`guadacorte.js`, nuevo):** hipermercado, almacenes de bricolaje, galería comercial, oficinas de cristal y unas 200 naves con sus portones; tres edificios que faltaban en el catastro.
- **Arbolado (`arboledaspalmones.js`, nuevo):** copas situadas con el LiDAR y la ortofoto.
- **El pueblo (`palmones.js`, nuevo):** iglesia con su espadaña, torre de Entrerríos en ruinas (salía entera y con almenas), colegio de la calle Almadraba, residencia de mayores, naves azules de la entrada, tapias de la acería y del campo de fútbol en una sola línea y filas de palmeras. Cincuenta tramos de calle pasan de asfalto a adoquín (`cobbles.js`); en los cruces entre calles de adoquín las esquinas ya no quedan de asfalto (`junctions.js`).
- **Orilla del río y playa (`orillapalmones.js`, nuevo):** paseo de losa gris y franja de ladrillo sobre su trazado real, letras de Palmones, aparcamientos con sus filas de plazas, plaza de la rosa de los vientos con su zona de juegos, polideportivo Las Marismas, bar de la playa, tablas y sombrillas, y las farolas negras de cuello de cisne de la avenida de Andalucía.
- **Pistas y piscinas (`canchasdatos.js`, `piscinaspalmones.js`):** las veinte pistas de tenis, los campos de fútbol (el grande es azul) y la piscina del club de Guadacorte, las pistas de los dos colegios de Palmones y unas 530 piscinas de jardín medidas en la ortofoto.
- **Aceras (`aceraspalmones.js`, nuevo):** cuadros rosas y blancos en las calles viejas, losa roja en las nuevas y ladrillo en la avenida de Andalucía.
- **Tapias (`tapias.js`):** las urbanizaciones de Guadacorte y Los Cortijillos tienen sus tapias de jardín con puertas, cocheras y setos; nueve son las de la foto y el resto se reparte por sorteo con la mezcla vista en cada barrio.
- **Fachadas (`retratosdatos.js`):** unas 770 de las 2.500 construcciones de la zona, del pueblo, de Los Cortijillos y de Guadacorte, vistas una a una desde la calle. Las que no se han visto toman el tipo y el color de las retratadas a menos de 200 metros (`retratos.js`).

Aproximado: los lados que no se ven desde la calle, la altura de las plantas del colegio (posterior al vuelo del LiDAR), el reparto de puertas y ventanas, la forma exacta de la ruina de la torre, el lugar de cada palmera y qué nave tiene cada color. Los nombres de los comercios son inventados.
### San Roque, segunda pasada: tapias, Campamento, Puente Mayorga, fachadas e Isla Verde (30 de diciembre de 2026)

Fuentes: ortofoto PNOA (IGN, CC BY 4.0); muros, vallas, setos y líneas eléctricas de OpenStreetMap (ODbL); Google Street View solo a ojo, desde el mismo punto y rumbo en el juego.

- **Tapias, vallas, setos y líneas eléctricas (`linderos.js`, `linderosdatos.js`, nuevos):** cada lindero entre San Roque, Puente Mayorga y Campamento va por su línea del mapa, en tramos continuos, y se corta donde pisaría un carril, una puerta o una casa. Líneas de 400, 220 y 66 kV con sus torres en su sitio.
- **Campamento y Puente Mayorga (`campamento.js`, nuevo):** explanadas del astillero, recinto ferial, parque de arena, pista de patinaje y paseo de las Palmeras con adoquín, barandilla, farolas y palmeras a los dos lados.
- **Puente Romano (`stoneBridge` en `infrastructure.js`):** arcos y pretiles de piedra y lomo de la calzada. El pretil del este se corta donde sale la calle Cádiz.
- **Fachadas (`retratosdatos.js`):** 397 más en Campamento, Puente Mayorga, Guadarranque, la Estación y el oeste de San Roque. Una casa sin anotar toma los rasgos de sus vecinas anotadas.
- **Isla Verde (`camiones.js`, nuevo; `puertovivo.js`, `carpark.js`):** aparcamientos de camiones con su contorno y sus filas. Se quitan las palas de aerogenerador, los cubos y la plataforma del extremo exterior, que eran inventados: allí hay suelo desnudo, matorral y dos bloques de contenedores.
- **Industria (`fabricas.js`):** tres balsas de decantación que faltaban. Refinería, Acerinox y central térmica se compararon con la ortofoto y no necesitaron más cambios.

Aproximado: altura y material de cada tapia (el mapa no los da), color de cada camión y qué plaza está libre, ventanas y puertas de las casas sin anotar, y el lugar exacto de cada palmera del paseo. Pendiente: retratar una a una las casas que quedan y el interior de las plantas industriales, que solo se conoce desde el aire.
Aproximado: las fachadas sin retrato, qué tapia tiene cada parcela, los lados que no se ven desde la calle, la altura de las plantas del colegio (posterior al vuelo del LiDAR), el reparto de puertas y ventanas, la forma exacta de la ruina de la torre, el lugar de cada palmera y de cada farola, cuántos coches hay aparcados, el interior del bar de la playa, y qué nave tiene cada color. Unas 60 piscinas del mapa no se distinguen en la ortofoto y no están. Los nombres de los comercios son inventados.
### La Línea de la Concepción (30 de diciembre de 2026)

Fuentes: catastro INSPIRE; ortofoto PNOA y alturas PNOA-LiDAR (IGN, CC BY 4.0); OpenStreetMap (ODbL, diciembre de 2026); Google Street View (2014 a 2025) solo a ojo, desde el mismo punto y rumbo en el juego. Ninguna foto ni textura de terceros está en el repositorio.

- **Edificio a edificio (`lalineadatos.js`, `lalinearows.js`):** plantas medidas con el LiDAR, color de cada cubierta, 537 edificios que faltaban y contornos que no lo eran fuera.
- **Edificios públicos (`lineacivil.js`, `lineaedificios.js`, `lalinea.js`):** ayuntamiento, museos, conservatorio, mercado, estadio, hospital, colegios y plaza de toros. La iglesia lleva su zócalo y su cornisa ocres también en los costados.
- **Fachadas (`retratosdatos.js`):** unas 2.600 casas anotadas una a una desde la calle: tipo, color del muro y del remate, zócalo, teja y locales.
- **Calles tan anchas como dejan sus casas (`profile.js`):** la calzada de las calles estrechas se ajusta a la pareja de fachadas más próxima, con 3,4 m como mínimo. Las tiras de balcones que el catastro da como edificio ya no pisan la calzada y se quita una mediana que cruzaba una vía de servicio.
- **Rotondas (`lineaglorietas.js`, nuevo):** 32 isletas con su bordillo pintado, su suelo, su plantación y su monumento (arcos de ladrillo con tinajas, mástil de Carlos III, panel de barro).
- **Aparcamientos (`aparcalinea.js`, nuevo):** 133, con unas 3.000 plazas pintadas, incluido el del estadio.
- **Plazas (`lineaplazas.js`, nuevo):** plaza de la Constitución con su losa y su césped, fuentes, estatuas, juegos infantiles y suelo del parque Princesa Sofía.
- **Mobiliario (`lineamobiliario.js`, nuevo):** contenedores, bancos, papeleras, marquesinas, quioscos, duchas de playa y bolardos donde los sitúa OpenStreetMap. Medianas azules y blancas en Pedreras, Cartagena, Virgen de Loreto, paseo del Mediterráneo y avenida de España; azul entera en la ronda del Norte, junto al hospital.
- **Paseo de Levante (`lineaplazas.js`):** la mitad sur estaba vacía; ahora lleva sus cuadros de losa roja, el murete blanco, bancos, farolas altas y árboles pelados por la sal.
- **Mercadillo de la calle Focona (`lineaedificios.js`):** 21 puestos con persiana y techo bajo donde el juego ponía casas de dos plantas.
- **Verde (`lineaosm.js`, `lineaverde.js`, `copaslinea.js`):** tapias, piscinas, pistas y 11.300 copas con el sitio y la altura del LiDAR.
- **Misión `atunara`:** empezaba dentro de una casa; el punto se mueve 17 m, a la calle.

Aproximado: el reparto de puertas y ventanas, los lados que no se ven desde la calle, las figuras de las estatuas, qué juegos hay en cada parque, la altura de las tapias y las plazas de los aparcamientos sin líneas visibles. Los nombres de los comercios son inventados. En las calles viejas de menos de 3,4 m la calzada roza alguna fachada (menos de 30 cm).

Tamaño: los datos nuevos (copas, aparcamientos y fachadas) son los que más pesan; el HTML portátil sigue por debajo del límite de 104.857.600 bytes.

Pendiente: el resto de casas de los barrios, que llevan altura y color de cubierta reales pero fachada genérica; el norte de Santa Margarita y La Alcaidesa, donde casi no hay fotos de calle; los búnkeres del parque y el puerto de La Atunara, sin segunda revisión; los toldos y rótulos de cada comercio.

### Obstáculos dentro de la calzada (30 de diciembre de 2026)

La medida anterior usaba el ancho de calle del mapa y no el de la calzada dibujada (`roadWidth`), y contaba como roce medianas y muros bien puestos. Con el ancho dibujado quedaban 61 puntos nuevos respecto a la base; ahora quedan dos lugares, los dos a propósito.

- **Árboles y mobiliario (`vegetation.js`, `fixtures.js`):** `clearOfRoads` y `clearOf` miran también el ancho dibujado. Salen de las avenidas de Tánger las palmeras y los árboles que estaban en el asfalto.
- **Calle Virgen de África:** los tres pinos pasan a la acera ajardinada, donde los da la ortofoto PNOA.
- **Plaza Guillermo José Chaminade:** el torno de las barcas ya no se pone en la calzada.
- **Calles estrechas (`profile.js`):** la calzada se ajusta al par de fachadas más cercano también en Altozano, Guzmán el Bueno, Baleares y Mayor (Los Barrios) y Cardenal Cisneros (La Línea), con un mínimo de 2,6 m.
- **Otros:** tapia de la plaza Agua Clara, un banco junto a la rotonda de El Saladillo y fuente de la place de France, medio metro más adentro.

Se dejan: la puerta del aparcamiento de Puerta Europa, donde acaba el carril, y las jambas del arco de Bab Fahs, que estrechan la calle a 4,5 m. El ancho de las calles estrechas sale de las fachadas del catastro y es aproximado.

### Niveles de detalle y rendimiento (30 de diciembre de 2026)

Sin fuentes nuevas: los datos y las formas de la ciudad son los mismos.

- **Niveles de detalle (`world.js`, `barrios.js`, `vegetation.js`):** cada celda de 120 m pasa por cuatro niveles: completa, dos intermedios desde 120 y 240 m, y solo edificios con sus muros, tejados y colores. El volumen simple queda para lo más lejano.
- **Dibujo (`ranges.js`, `shellpool.js`, nuevos):** los edificios lejanos comparten búferes y cada material se dibuja en una llamada. El recorte por la vista se hace por tramos, sin rehacer índices.
- **Suelo (`landcard.js`, `inkwell.js`, nuevos):** la tarjeta gráfica clasifica el suelo de la ortofoto y la pintura de cada celda se reparte entre fotogramas. Si la tarjeta no puede, lo hace el procesador como antes; los dos métodos deben cambiarse a la vez.
- **Carga:** cruces, medianas, vías, reparaciones y varios distritos buscan por cuadrícula en lugar de recorrer todo el mapa.

Medido en un ordenador, en calidad alta y antes de juntar las zonas nuevas: la carga baja de unos 35 a 22,5 s; las llamadas de dibujo, entre un 5 y un 17 %; el peor fotograma del procesador al recorrer el centro, de 90 a 21 ms. El tiempo medio de fotograma al conducir apenas cambia.

Aproximado: la máscara del suelo de la tarjeta difiere de la del procesador en 2/255 o menos en el 99,96 % de los píxeles, con un máximo de 13/255. Pendiente: la carga de los distritos más grandes y la espera de los sombreadores en el primer fotograma.

### Rendimiento, segundo lote (30 de diciembre de 2026)

Sin fuentes nuevas ni cambios en la ciudad: las imágenes de antes y después coinciden salvo en nubes y olas.

- **Matrices (`stillness.js`, nuevo):** three.js recalculaba en cada fotograma la posición de unos 1.700 objetos; ahora solo la de los que se mueven.
- **Muros y edificios fijos (`faraway.js`, nuevo):** unos 400 grupos con distancia máxima se miden una vez por fotograma y no en cada pasada. Lo que ocupa menos de un píxel no se dibuja.
- **Carga:** índices por cuadrícula en La Línea, aparcamientos y barriadas del norte; los sombreadores se compilan antes, mientras se colocan los edificios.

Medido en un ordenador en calidad alta: el procesador tarda unos 3 ms por fotograma en dibujo, bahía y sombras, frente a unos 6,5 ms antes de los dos lotes. Pendiente: la carga sigue repartida entre más de cien distritos, sin uno que destaque.

### Rendimiento, tercer lote (1 de enero de 2027)

Sin fuentes nuevas ni cambios en la ciudad. En calidad alta las imágenes de antes y después coinciden: diferencia media de 0,09 sobre 255 o menos en nueve vistas. Parte de dos revisiones completas, con 94 y 53 hallazgos.

- **Cada fotograma:** rutas con números en lugar de objetos (`network.js`), mapas y suelos pintados en otro hilo (`painter.js`), solo la gente que cabe en la imagen, una vista auxiliar por fotograma (sombra, espejo o reflejo) y sin espejo del mar cuando no se ve agua. Las tapias son una sola malla (`muros.js`). Las piezas largas de `world.js` pueden ser generadores y se reparten entre fotogramas.
- **Calidad automática (`graphics.js`):** empieza según la tarjeta gráfica, recuerda dónde se quedó, distingue un navegador limitado a 30 imágenes de un equipo lento y quita suavizado de bordes antes que resolución.
- **Medio y Ligero** usan dos muestras de suavizado en lugar de cuatro, y el nivel más bajo ninguna: los bordes se ven algo menos finos.
- **Memoria (`thrift.js`, nuevo):** monumentos con vértices compartidos y búferes que se sueltan cuando los tiene la tarjeta. En móviles y equipos de 4 GB o menos, también las hojas pintadas; si la tarjeta se reinicia, la página se recarga desde la partida guardada.
- **Carga:** fotos y relieve en archivos propios (`tools/data-files.mjs`), fotos al tamaño al que se pintan, `public/sw.js` para las visitas siguientes y el vídeo del título después del código.

Medido en un ordenador, antes y después:

| Equipo | Antes | Después |
| --- | --- | --- |
| Gráfica AMD integrada, Alto, avenida | 9,9 ms de procesador; 24 ms en el 5 % peor | 6,6 y 9,5 ms |
| Procesador cuatro veces más lento, Medio, avenida | 50,8 imágenes/s; 1 % peor, 47 ms entre imágenes | 56,6 imágenes/s y 27 ms |
| Sin tarjeta gráfica | 3,1 imágenes/s | 7 a 11 imágenes/s |
| RTX 2060, Alto | 60 imágenes/s (tope de la pantalla) | 60, con menos tirones |
| Descarga sin comprimir | 46,2 MB | 31,7 MB |
| Búferes de la página, Alto | 716 MB | 582 MB |

La carga apenas baja, de unos 28 a 25 s: es cálculo repartido entre más de cien distritos. Dejar los lejanos para después de empezar ahorraría unos 8 s, pero daría tirones de hasta 2 s al principio.

Sin probar: móviles, ARM, Intel, Safari y Firefox de verdad; lo de Firefox se comprobó quitando a Chrome la función que le falta. `smoke.py` es de una versión anterior del juego: pasa de la primera espera, pero falla en lo mismo antes y después de este lote, más una lectura del suelo que ahora se suelta.
