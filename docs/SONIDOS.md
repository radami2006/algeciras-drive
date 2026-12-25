# Sonido de Levante

Los efectos y ambientes se sintetizan en directo con Web Audio. No se han incorporado grabaciones, bibliotecas de muestras ni música externas. El HTML portátil lleva el mismo código. Las voces y la música de inicio mantienen sus ficheros, ajustes y rutas anteriores.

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
