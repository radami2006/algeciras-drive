# Levante: misiones

32 principales y 14 secundarias. La historia, los personajes y las fuentes están en
`docs/HISTORIA.md`.

**Estado.** Las doce primeras (P01–P06 y M07–M12) están **programadas**, largas y con tiroteos,
en `src/story/missions.js`. Donde el juego se aparta de este guion lo dice «Lo que cambió al
programarlas», más abajo. De M13 en adelante el guion no ha cambiado y no está hecho.

**Por decidir.** Cotán como rival y como quien informa sobre Curro; ocho misiones con tiroteo de
doce; que Nerea dispare ya en el prólogo; y los 29 minutos de M08. Está programado como se lee
aquí, pero son datos de `missions.js` y se cambian sin tocar el intérprete.

**Cómo leerlo.** *Mecánicas*: lo que va sin marca ya existía; **+** delante, es lo que se
añadió para esta versión (en las doce primeras, hecho). **★** es un punto de control: morir, ser detenido
o fallar devuelve al último ★, con la munición que se tenía allí. *Mal*: lo que puede
torcerse. Los tres medidores (Casa, Nombre, Rastro) se explican en HISTORIA §8. Las
coordenadas son metros locales y solo se dan dentro del mapa actual. Las de las doce
primeras se han comprobado dentro del juego: nadie ni nada queda dentro de un edificio.

**Duración.** Son **estimaciones**, no partidas cronometradas: distancia por calles a 50 km/h
de media, tramos a pie corriendo, y un tiempo fijo por diálogo, tarea y combate. «Antes» es la
misma cuenta aplicada a la versión corta anterior. No incluyen reintentos.

**Diálogos.** Solo figuran los nuevos. Las frases que ya tiene cada misión se conservan,
salvo que se diga otra cosa.

| Misión | Antes | Ahora | Tiroteo | Enemigos |
|---|---|---|---|---|
| P01 Primer levante | 6 min | 12 min | — | — |
| P02 Lo que se llevó el levante | 12 min | 18 min | — | 2, sin disparos |
| P03 Cuarenta y siete metros | 10 min | 14 min | Contenedores del muelle | 2 |
| P04 Factura pendiente | 11 min | 15 min | Patio de Cortijo Real y huida | 4 + 2 coches |
| P05 Haz ruido | 9 min | 21 min | Playa de El Rinconcillo | 8 + 2 coches |
| P06 Lo que pesa | 5 o 18 min | 8 o 22 min | El taller | 6 + 1 coche |
| M07 No hay sitio | 8 min | 13 min | — | — |
| M08 El hombre del tiempo | 24 min | 29 min | Faro de Punta Carnero | 6 |
| M09 Aguas arriba | 15 min | 24 min | Marisma de Palmones | 6 + 2 coches |
| M10 Latas | 8 min | 14 min | — | — |
| M11 Líquido inflamable | 12 min | 20 min | Naves de Guadacorte y playa de Guadarranque | 15 + 2 coches |
| M12 El Remedios | 8 min | 13 min | Calle Cabo Salou | 6 + 2 coches |

P06 depende de adónde se lleve la mochila: a la casa de Curro o a Punta Carnero.

## Lo que une las doce: el coche negro

Hoy las misiones van sueltas. En esta versión hay un rival desde el primer día:
**Abelardo Cotán**, 50 años, vendedor de coches de ocasión. Es el Comprador que ya aparece en
M09, ahora con nombre. Quiere las rutas de Chano y, para eso, al chico que sabe cuándo se
puede cruzar. Va en una berlina negra, habla bajo y pide las cosas por favor.

- **P01–P03**: el coche negro está al fondo y nadie lo explica.
- **P05–P06**: su gente va a por Saúl y a por el dinero. Primera sangre.
- **M07–M09**: Saúl ya sabe quién es y descubre quién le vende información.
- **M10**: se sienta en un banco y da las buenas tardes. No pasa nada, y es lo peor.
- **M11**: le quita la carga a Chano y Saúl se la quita a él.
- **M12**: pierde, y en la derrota cuenta lo que ha hecho: la llamada que manda a Curro a
  prisión la hizo él, por lo de M11. Lo que Saúl ganó disparando lo paga su padre.

Medrano no tiene que ver con Cotán. Sus vigilantes salen solo en P04.

**Normas de los tiroteos.** Todos los atacantes son adultos y nadie dispara a vecinos. Son
torpes, breves y dejan consecuencias. Cuando cae la mitad de una cuadrilla, los demás huyen
(**+**): no hay que matar a nadie más para seguir, y perseguir al que corre no da nada.
Disparar a un agente hace fallar la misión. Los barrios no son guaridas: los combates van en
patios de naves, muelles y playas de noche. Quien no tenga arma puede usar la que suelten o
pasar antes por una armería.

## Prólogo. La que arregla motores (Nerea)

### P01 · Primer levante
- **Dónde:** taller de El Saladillo (-137, 1290) → Calle de la Trucha (-162, 2500) → Llano Amarillo (-391, -397) → Estación Marítima (-94, 37) → zona de camiones (-48, -315). **Cuándo:** 06:12, levante.
- **La da:** Encarna, por teléfono. **Dura:** 6 → 12 min.
- **Fases:**
  1. Coger un coche.
  2. Ir a casa de Curro, por si Saúl ha pasado la noche allí. Curro está en la puerta, remendando, y no sabe nada. ★
  3. Llegar al Llano Amarillo antes de las seis y media (con límite de tiempo). Saúl está hablando con dos hombres junto a una berlina negra. Al ver a Nerea, se callan y se van.
  4. Bajar y hablar con Saúl. Lee la bandera: el juego enseña aquí a mirar el viento.
  5. Camino del puerto, Saúl pide parar «un minuto» en la Estación Marítima. ★ Baja, entrega un papel por la ventanilla de la berlina y vuelve. Se puede mirar desde el coche o tocar el claxon para que se dé prisa.
  6. Llegar a la zona de camiones antes de las siete.
  7. Acompañarlo a pie hasta el listín de Toñi (-44,5, -318).
- **Giro:** Saúl no está en el listín. Lleva dos semanas sin presentarse y Toñi lo suelta delante de Nerea.
- **Tiroteo:** no hay. Primero hay que querer a esta gente.
- **Mal:** se acaba el tiempo; el coche queda inservible.
- **Recompensa:** Casa +4. **Abre:** P02 y P04.
- **Mecánicas:** conducir, ir a pie, límite de tiempo, copiloto. **+** persona que baja del coche, hace algo y vuelve a subir.
- *Curro:* «Aquí no ha dormido. Aquí ha cenado, que es distinto: para cenar siempre viene.»
- *Nerea:* «¿Quiénes eran esos?» *Saúl:* «Uno que vende coches.» *Nerea:* «¿A las seis de la mañana?» *Saúl:* «Es que son de ocasión.»
- *Toñi:* «Hombre, el desaparecido. Dos semanas llevo tachándote.» *Nerea:* «Me dijo que venía todos los días.» *Toñi:* «Y viene, hija. Hasta la puerta.»

### P02 · Lo que se llevó el levante
- **Dónde:** Calle Ballena, Getares (-433, 3646) → orilla (-250, 3600) → boya (-170, 3600) → orilla norte (-262, 3560) → muelle del *Remedios* (-155, 995). **Cuándo:** 09:30, poniente.
- **La da:** Curro. **Dura:** 12 → 18 min.
- **Fases:**
  1. Conducir a Getares.
  2. Bajar a la playa. Dos hombres con zapatos de calle le preguntan de quién es la boya. Tres respuestas: «De un amigo», «De nadie», «¿Tú qué quieres, comprarla?». Cambian lo que dicen y una frase de P03. ★
  3. Nadar a la boya.
  4. Bucear y soltar el cabo. Pesa demasiado.
  5. Bucear otra vez: atado al cabo hay un bidón precintado que no es de Curro. Cortarlo y dejarlo en el fondo. ★
  6. Los dos hombres siguen en la arena, mirando con prismáticos. Volver por la orilla norte, bajo el agua y agachada entre las barcas, sin que la vean.
  7. Llevar el cabo al *Remedios*.
  8. Probar el motor: vuelta corta con una lancha de El Saladillo entre dos balizas, con Curro escuchando.
- **Giro:** alguien usa la boya de Curro para guardar cosas, y Curro ya tiene el depósito lleno.
- **Tiroteo:** no hay. Si la ven, le cierran el paso y le quitan el cabo: se repite desde el bidón.
- **Mal:** quedarse sin aire o sin fuerzas; que la vean.
- **Recompensa:** 40 €, Casa +5. **Abre:** P03.
- **Mecánicas:** nadar, bucear, elección, sigilo, lancha (ya existe). **+** paso de misión en barco, **+** balizas.
- *Hombre:* «Buenos días. ¿Esa boya tiene dueño?» *Nerea:* «Todas. Por eso flotan.»
- *Nerea:* «Esto no es una nasa. Y esto no lo ha atado Curro, que hace los nudos bien.»
- *Curro:* «Acelera. Ahora no. Ahora. ¿Lo oyes? Tose.» *Nerea:* «Tose porque lleva gasolina buena, Curro. No está acostumbrado.»

### P03 · Cuarenta y siete metros
- **Dónde:** muelle de la grúa (93, -447), contenedores (118, -444) y (150, -430), punta de la grúa (240,2, -389,1), a 47 m. **Cuándo:** 02:20, despejado.
- **La da:** Toñi. **Dura:** 10 → 14 min.
- **Fases:**
  1. Dejar el coche fuera del muelle.
  2. Pasar por detrás de la garita sin que la vea el vigilante. Si la ve, no falla: el aviso de la fase 6 llega antes.
  3. Trepar por los contenedores de borde amarillo hasta la punta de la grúa. ★
  4. Mirar el muelle. Saúl habla con los de la berlina negra.
  5. Uno de ellos levanta la vista. Al bajar, dos hombres esperan al pie, entre los contenedores. ★
  6. Salir viva de ahí: disparar, rodearlos o correr al coche.
  7. La berlina la sigue por el muelle hasta que aparece una patrulla. El coche negro se va; la patrulla se queda con Nerea.
  8. Despistarla y volver al taller.
- **Giro:** esa noche la salva la policía de la que tiene que huir.
- **Tiroteo:** el primero del juego, y se puede evitar. **2 hombres con pistola**, uno en (172, -436) y otro en (140, -442). Cobertura: contenedores a los dos lados, y se puede pasar por encima. El primero grita antes de disparar, para que se entienda qué pasa. Si uno cae, el otro huye.
- **Mal:** caerse; morir; que la detengan.
- **Recompensa:** Nerea sabe qué hace Saúl. Casa -2, Rastro +1. **Abre:** P05.
- **Mecánicas:** trepar, mirador, sigilo, una estrella, escapar. **+** enemigos de misión, **+** coche que persigue.
- *Hombre:* «¡Baja, que hablamos!» *Nerea:* «¡Si quisieras hablar no traerías eso!»
- *Nerea:* «Toñi, me han disparado.» *Toñi:* «¿Te han dado?» *Nerea:* «No.» *Toñi:* «Pues entonces te han avisado. Vete a tu casa.»
- *Saúl (cierre, nuevo):* «¿Estabas tú arriba?» *Nerea:* «¿Arriba de qué?» *Saúl:* «De nada.»

### P04 · Factura pendiente
- **Dónde:** polígono Cortijo Real: calle (-2680, 1676), entrada por Calle Plata (-2660, 1645), calle este (-2645, 1716), patio (-2670, 1718) → Acceso Sur (-705, 1685) → taller. **Cuándo:** 13:00, poniente.
- **La da:** Nerea, a sí misma. **Dura:** 11 → 15 min.
- **Fases:**
  1. Ir al polígono y dejar el coche lejos del patio.
  2. Entrar en el patio, donde está el deportivo. Tres maneras: colarse por la calle este cuando el vigilante se gira; hacer saltar la alarma de un coche en la entrada para que salgan dos; o entrar disparando. ★
  3. Subir al deportivo. Suena la alarma pase lo que pase.
  4. Huir con dos coches de los vigilantes detrás, disparando a las ruedas y a la chapa.
  5. En el Acceso Sur los vigilantes se paran y llaman a la policía: dos estrellas. ★
  6. Perderlas y entrar en el taller con el coche entero. Cada agujero se descuenta de la paga, hasta 200 €.
- **Giro:** Medrano paga esa misma tarde, en efectivo y a Saúl.
- **Tiroteo:** **4 vigilantes con pistola**: (-2664, 1712), (-2676, 1724), (-2658, 1726) y uno que hace la ronda por la calle este. Cobertura: coches en venta y pilas de palés del patio. Si se entra sin ser vista no hay combate a pie. En la huida, **2 coches con conductor y tirador**.
- **Mal:** destrozar el deportivo; que la detengan.
- **Recompensa:** 700 €, menos los agujeros; Nombre +2, Rastro +2. **Abre:** P05, con P03.
- **Mecánicas:** robar un coche, sigilo, dos estrellas, daños. **+** enemigos de misión, **+** coches que persiguen y disparan, **+** alarma que distrae.
- *Vigilante:* «¡Señora, que eso es del jefe!» *Nerea:* «¡Y lo mío también!»
- *Nerea:* «Siete meses de factura y me disparan a mí. Este país está mal montado.»
- *Saúl:* «¿Eso son balazos?» *Nerea:* «Extras.»

### P05 · Haz ruido
- **Dónde:** Carretera del Rinconcillo (-735, -1445) → lejos de El Rinconcillo → final de Calle Cabo San Ceprián (-90, -3628) y la playa (-60, -3600) → Calle Estadio (-684, -949). **Cuándo:** 22:30, levante.
- **La da:** Saúl, asustado. **Dura:** 9 → 21 min.
- **Fases:**
  1. Coger una patrulla vacía. ★
  2. Atraer a la policía 75 segundos lejos de la playa, sin que la cojan ni la pierdan de vista.
  3. Ahora sí, escapar. ★
  4. Saúl vuelve a llamar. Sin policía ya no hay quien frene a los del coche negro, que estaban esperando. Volver a por ellos.
  5. Defender a Saúl y a Grillo en el final de la calle, tres oleadas. ★
  6. Sacarlos en la patrulla, Grillo tumbado detrás. Dos coches los persiguen hasta la entrada de la ciudad. ★
  7. Dejar la patrulla bien aparcada en la Calle Estadio e irse andando.
- **Giro:** el favor sale demasiado bien. Al vaciar la playa de policía, Nerea se la ha dejado libre a los otros.
- **Tiroteo:** **8 hombres en tres oleadas.** Primera: 3 con pistola, por el paseo (-105, -3640) y (-115, -3650). Segunda: 3 más, uno con recortada, bajan de una pickup que corta la calle. Tercera: 2 con subfusil por la arena, desde (-70, -3575), para coger el flanco. Unos veinte segundos entre oleadas para moverse y recoger munición. Cobertura: la patrulla, las barcas varadas y el murete del paseo. Saúl se agacha detrás del coche; si le dan tres veces, se falla. Al llegar la tercera, Grillo encuentra las llaves.
- **Mal:** escapar demasiado pronto; que la detengan; que caiga Saúl; destrozar la patrulla.
- **Recompensa:** Nombre +4, Casa -3, Rastro +5. Bea lo sabe y se lo apunta. **Abre:** P06.
- **Mecánicas:** persecución al revés, estrellas. **+** oleadas, **+** proteger a alguien, **+** pasajeros, **+** coches que disparan.
- *Saúl:* «Nere, se han ido los guardias.» *Nerea:* «¡Pues sal!» *Saúl:* «Es que no estaban solos los guardias.»
- *Grillo:* «que nos disparan Saúl que nos están disparando a nosotros que yo ni siquiera he cenado»
- *Nerea:* «¡Abajo los dos! ¡Y tú, Grillo, deja de contar lo que pasa!»
- *Grillo (en el coche):* «en un coche de policía voy la primera vez que voy y voy huyendo»

### P06 · Lo que pesa
- **Dónde:** taller (-137, 1290), frente (-150, 1300), glorieta (-190, 1330), muelle (-196, 1240) → Punta Carnero (1175, 5708) **o** Calle de la Trucha (-162, 2500). **Cuándo:** 04:48, lluvia.
- **La da:** Nerea. **Dura:** 5 → 8 min si se devuelve; 18 → 22 min si se tira al mar.
- **Fases:**
  1. Encontrar en el taller la mochila de Saúl, con 6.000 € y un cortavientos verde.
  2. Se apagan las farolas del muelle. Vienen a por ella. Defender el taller, dos oleadas. ★
  3. Meter la mochila en un coche y salir. La berlina negra la sigue sin disparar: hay que perderla o irá detrás todo el camino.
  4. Elegir **conduciendo**: el mar o Saúl. ★
  5. Volver y barrer los cristales antes de que amanezca. Nadie dice nada en un minuto.
- **Giro:** el dinero no era un sueldo. Era el anticipo de Cotán, y Saúl aún no había dicho que sí.
- **Tiroteo:** **6 hombres en dos oleadas de 3**, de noche y con lluvia. Primera, 3 con pistola desde la glorieta. Segunda, 1 con recortada por el frente y 2 con pistola por el muelle, a la espalda. Cobertura: el elevador, dos cascos en seco y el coche de Nerea, que si queda inservible obliga a coger el de ellos.
- **Mal:** morir. La elección no tiene respuesta mala.
- **Recompensa:** al mar, Casa +8, y Saúl arranca debiendo 6.000 €; devuelta, 500 €, Nombre +4 y Casa -4. **Abre:** M07 y a Saúl.
- **Mecánicas:** dos destinos a la vez, lluvia. **+** oleadas, **+** coche que sigue, **+** tarea de barrer.
- *Hombre:* «¡Señorita! ¡La mochila y nos vamos! ¡Que está lloviendo!»
- *Nerea:* «Un compresor. Un compresor nuevo cuesta novecientos euros, desgraciados.»
- *Saúl (si se la devuelve):* «¿Qué te ha pasado en la mano?» *Nerea:* «Tu trabajo.»

## Acto I. El parte (Saúl)

### M07 · No hay sitio
- **Dónde:** zona de camiones (-48, -315) → mercado (-474, 80) → (-586, -36) → Plaza Alta (-624, -150) → Avenida Virgen del Carmen (-508, -254) y su azotea. **Cuándo:** 05:45 y mediodía, poniente.
- **La da:** Toñi primero; Grillo después. **Dura:** 8 → 13 min.
- **Fases:**
  1. Presentarse al listín y oír que hoy tampoco.
  2. Tres trabajos a pie, en cualquier orden, y esta vez se hacen: llevar cuatro cajas de melones sin que se caigan; repartir diez folletos a peatones que los rechazan; y vigilar un puesto de globos hasta que se escapa un delfín y hay que perseguirlo hasta (-600, -120). ★
  3. Grillo lo sube a la azotea. Primer turno: avisar solo de los coches que importan.
  4. Descanso. Bea entra en el portal por una queja de ruido: quedarse quieto y agachado hasta que se vaya. ★
  5. Segundo turno, más rápido y con dos avenidas. Pasa la berlina negra, que no está en la lista. Se puede decir o callar.
  6. Bajar a cobrar.
- **Giro:** si avisa del coche negro, Grillo palidece: es el coche de Cotán, y a Cotán no se le apunta. Si calla, el coche se para justo debajo y alguien saluda hacia arriba.
- **Tiroteo:** no hay. Es la misión que explica por qué dice que sí.
- **Mal:** tres avisos falsos y lo echan; que Bea lo vea.
- **Recompensa:** 80 € o 60 €, y lo que saquen los tres trabajos. **Abre:** M08, S13.
- **Mecánicas:** visitas, vigilancia, elección. **+** cargar objetos, **+** entregar a peatones, **+** globo.
- *Tendero:* «Doce euros.» *Saúl:* «Dijo quince.» *Tendero:* «Quince eran con los melones enteros.»
- *Señora:* «¿Un gimnasio? ¿Tú me has visto?» *Saúl:* «Por eso, señora. Le hacen descuento.»
- *Grillo:* «el negro ese no me lo cantes primo el negro ese como si no lo hubieras visto»

### M08 · El hombre del tiempo
- **Dónde:** casa de Curro (-162, 2500) → Getares (-433, 3646), El Cobre (-2252, -66), Llano Amarillo (-391, -397) → Punta Carnero (1175, 5708), puerta del faro (1200, 5790), faro (1220, 5868). **Cuándo:** 17:12–20:11; empieza despejado y acaba en levante.
- **La da:** Chano, que quiere ver si es verdad. **Dura:** 24 → 29 min.
- **Fases:**
  1. Recoger tres señales: mar, nube y bandera. En el trayecto llama Chano y Saúl habla de su padre, para que el coche no sea tiempo muerto.
  2. En El Cobre, dos hombres de Cotán ofrecen 1.000 € por el mismo parte. Rechazar, mentirles o no contestar. ★
  3. Llamar a Chano y decir hora y viento, como ahora. ★
  4. Ir a Punta Carnero a ver si se cumple.
  5. Si les mintió, vienen a cobrar la mentira; si no, a que no se lo venda a otro. Aguantar en el faro hasta las 20:11. ★
  6. Entra el levante. Con el polvo nadie acierta y los hombres se van. Contestar al teléfono.
- **Giro:** el viento es lo que lo salva. Quien acertó la hora ve la cuenta atrás; quien falló aguanta sin saber cuánto queda.
- **Tiroteo:** **6 hombres, 3 y 3.** Primeros: pistolas, desde la puerta del faro. Segundos: 1 con carabina que se queda lejos, en (1206, 5818), y 2 con recortada que suben por (1240, 5892). Cobertura: murete, casa del faro y coches. Desde las 20:11, el viento baja la puntería de todos, también la del jugador.
- **Mal:** morir. Fallar el parte no falla la misión: cambia trato y sueldo.
- **Recompensa:** la de ahora, según aciertos, hasta 600 € y Nombre +6. **Abre:** M09.
- **Mecánicas:** clima, visitas, elección. **+** aguantar por tiempo, **+** viento que resta puntería, **+** llamada mientras se conduce.
- *Hombre:* «Mi jefe paga el doble que el viejo.» *Saúl:* «El viejo todavía no me ha pagado.» *Hombre:* «Pues más a mi favor.»
- *Chano (en el coche):* «¿Tu padre pesca?» *Saúl:* «Mi padre sale. Pescar es otra cosa.»
- *Saúl:* «Un minuto. Un minuto más. Sopla, por tu madre.»

### M09 · Aguas arriba
- **Dónde:** Palmones (560, -5180) → depuradora (440, -6890) → acceso a Palmones (-400, -5345) → marisma (-789, -5106) → salida a pie (-450, -5320) → Comisaría (-1312, -3030). **Cuándo:** 21:00, despejado.
- **La da:** Chano. **Dura:** 15 → 24 min.
- **Fases:**
  1. Seguir a la furgoneta blanca. Hace una parada en falso y da media vuelta: apartarse y dejarla pasar.
  2. Dejar el coche y cruzar la marisma agachado, sin espantar a los pájaros. ★
  3. Escuchar a Quini vender a Chano. El Comprador es Cotán, el del coche negro.
  4. Suena el teléfono de Saúl. Es Chano, a su hora, puntual. Todos se giran.
  5. Huir a pie entre los juncos, con linternas detrás. ★
  6. Su coche tiene las ruedas pinchadas. La furgoneta blanca, no: llevársela. ★
  7. Dos coches lo siguen hasta la Comisaría. Allí dan la vuelta: no entran.
  8. Aparcado delante de la policía, Chano pregunta quién era. Dar el nombre de Quini o callarlo.
- **Giro:** lo delata la puntualidad de Chano, lo único que Quini decía que el viejo sabía hacer.
- **Tiroteo:** **6 hombres.** 3 con linterna y pistola en la marisma: (-590, -5196), (-715, -5158) y (-660, -5180). La linterna enseña dónde están y los deja ciegos fuera del haz. 3 junto al coche de Saúl, uno con subfusil, a cubierto tras la furgoneta. Luego, **2 coches con tirador**. En la marisma apenas hay cobertura, solo juncos que tapan si se va agachado: conviene correr.
- **Mal:** que lo vean antes de escuchar; perder la furgoneta; morir.
- **Recompensa:** 500 €. Dar el nombre: Nombre +5, Casa -2 y un hombre con el brazo roto. Callarlo: Casa +3 y un aliado en M14. **Abre:** M10.
- **Mecánicas:** seguimiento, sigilo, elección. **+** linternas, **+** enemigos de misión, **+** coches que disparan.
- *Cotán:* «No quiero su dinero, Quini. Quiero su reloj.»
- *Quini:* «¿Quién anda ahí?» *Saúl:* «Nadie. Un flamenco.» *Cotán:* «Pues tráigame al flamenco, haga el favor.»
- *Chano:* «Te noto sofocado.» *Saúl:* «Es que me ha llamado usted en mal momento.» *Chano:* «Yo llamo a mi hora.»

### M10 · Latas
- **Dónde:** Plaza Alta (-624, -150) y centro, mercado (-474, 80), Avenida Virgen del Carmen (-508, -258). **Cuándo:** 5 de enero, 17:00.
- **La da:** Encarna. **Dura:** 8 → 14 min.
- **Fases:**
  1. Reunir latas por tres bares con Nerea. En cada uno se hace algo: ganar una apuesta de memoria, fregar cuatro vasos, saludar a quien ya no saluda. ★
  2. Atarlas: elegir el orden del nudo. Sale bien a la segunda.
  3. Arrastrarlas por el centro. El ruido marca el ritmo: si se corre, se enganchan; si se para, dejan de sonar. ★
  4. Una lata se suelta y baja la cuesta. Correr detrás entre la gente.
  5. En el mercado, un señor sentado en un banco (-466, 86) felicita a Encarna por sus latas y le cede el sitio. Es Cotán. Saúl lo reconoce; Encarna, no.
  6. Terminar la vuelta. El teléfono suena tres veces en el recorrido, como ahora. ★
- **Giro:** Cotán no amenaza. Solo deja ver que sabe quién es Encarna.
- **Tiroteo:** no hay, ni delito, ni violencia. Va entre dos misiones con tiros para que se eche de menos.
- **Mal:** cada llamada atendida deja a Encarna sola un tramo. A la tercera, sigue sin él.
- **Recompensa:** Casa hasta +12, o 900 € y Casa -6. **Abre:** M11.
- **Mecánicas:** ir a pie, latas, elección. **+** ritmo del arrastre, **+** lata que rueda.
- *Cotán:* «Qué bonito que se conserve esto. ¿Es su hijo?» *Encarna:* «Como si lo fuera.» *Cotán:* «Entonces cuídelo, Encarna, que hace frío.» Ella no le ha dicho su nombre.
- *Encarna:* «Qué hombre más educado.» *Saúl:* «Sí.» *Encarna:* «Se te ha puesto una cara…»
- *Nerea:* «¿Era él?» *Saúl:* «Tira de la lata.»

### M11 · Líquido inflamable
- **Dónde:** Guadacorte (1168, -6379), patio de naves (925, -6205) a (985, -6235) → Taraguilla (1560, -7820) → control (2255, -6700) → playa de Guadarranque (4085, -5766). **Cuándo:** 03:00, levante fuerte.
- **La da:** Chano. **Dura:** 12 → 20 min.
- **Fases:**
  1. Llegar a por la furgoneta. No está. Huellas y una cancela abierta: se la han llevado dos calles más allá.
  2. Recuperarla en el patio de naves. ★
  3. Conducir la carga sin golpes ni frenazos, con rachas de lado y dos coches de Cotán detrás hasta Taraguilla. Las balas también la hacen perder. ★
  4. El control en la recta. Los perseguidores desaparecen al ver las luces. Esperar, rodear, saltárselo o abandonar la carga, como ahora. ★
  5. Entregar en la playa. Quien descarga es Curro.
  6. Los de Cotán llegan por la arena. Defender a Curro unos 90 segundos, mientras vacía la furgoneta. ★
  7. Padre e hijo, a solas.
- **Giro:** Curro sigue descargando bajo los tiros porque sabe lo que pasa si una de esas garrafas se queda allí.
- **Tiroteo 1:** **6 hombres** en el patio: 3 con pistola a la vista, 1 con recortada que avanza, 1 con subfusil que rodea por (930, -6240) y 1 con carabina al fondo, en (985, -6235). Cobertura: esquinas de nave, camiones y palés. Junto a la furgoneta nadie debe disparar: tres impactos en la carga y se falla. Eso obliga a rodear.
- **Tiroteo 2:** **9 hombres en tres oleadas de 3**: por el sur (4060, -5722), por el norte (4096, -5800) y por los dos lados a la vez, con un veterano de fusil en (4130, -5760). Cobertura: barcas, muros bajos y la furgoneta, que cada vez lleva menos carga.
- **Mal:** el medidor de sacudidas llega al rojo; que caiga Curro; morir. Abandonar la carga cuesta dinero, pero es una salida válida y se salta la playa.
- **Recompensa:** 1.500 €, Rastro +6; si abandona, Nombre -4 y Casa +2. **Abre:** San Roque y su costa, M12.
- **Mecánicas:** carga frágil, rachas, control. **+** despejar una zona, **+** oleadas, **+** proteger, **+** impactos en la carga.
- *Saúl:* «Aquí no hay furgoneta.» *Chano:* «Ayer había.» *Saúl:* «Pues alguien ha madrugado.» *Chano:* «Son las tres. Eso no es madrugar, eso es robar.»
- *Curro:* «¡No tires para acá, que esto prende!» *Saúl:* «¡Pues agáchate!» *Curro:* «¡Agachado no se descarga!»
- *Curro (cierre):* «Tienes buena puntería. Ojalá no lo supiera.»

### M12 · El Remedios
- **Dónde:** El Rinconcillo (-222, -3525), Calle Cabo Salou (-235, -3530) → muelle de El Saladillo (-206, 992) y (-155, 995). **Cuándo:** 07:00, despejado.
- **La da:** nadie. Suena el teléfono y es Nerea. **Dura:** 8 → 13 min.
- **Fases:**
  1. Saúl y Grillo desayunan en el coche. Antes de que suene el teléfono, la berlina negra corta la calle.
  2. Tiroteo en la calle, con Grillo al lado: no dispara, pero avisa de por dónde vienen. ★
  3. Cotán, herido en una pierna, deja el arma en el suelo. Se ríe: llamó a la Guardia Civil hace una hora y dio el nombre de un barco. Suena el teléfono. Es Nerea.
  4. Cruzar Algeciras. Dos coches detrás al principio; si llega con ellos pegados, el muelle no se activa. ★
  5. Dejar el arma en la guantera. El juego lo pide una vez y espera.
  6. El muelle, como ahora: avanzar o quedarse. ★
  7. Cuando se van, subir al *Remedios* vacío. Está la radio encendida, dando el parte.
- **Giro:** Saúl gana la guerra con Cotán a la misma hora en que pierde a su padre, y una cosa viene de la otra. Al volver a la calle, Cotán ya no está; reaparecerá si hace falta en el acto II.
- **Tiroteo:** **6 hombres y Cotán.** 3 con pistola tras la berlina, en (-216, -3512); 1 con recortada que avanza por (-228, -3536); 2 con subfusil que cierran la calle por detrás, en (-262, -3528). Cobertura: coches aparcados y muros de los chalés. Es el combate más difícil del acto y dura unos dos minutos. Cotán se rinde siempre: dispararle después no hace nada útil, y Grillo lo dice.
- **Mal:** morir en la calle. La detención de Curro no se puede evitar, y llegar tarde no hace fallar.
- **Recompensa:** ninguna; Casa +4 o -3 y Rastro +4. Curro entra en prisión. Fin del acto I. **Abre:** M13.
- **Mecánicas:** límite de tiempo, elección sin cortar el control. **+** enemigos que se rinden, **+** aliado que avisa, **+** coches que persiguen, **+** guardar el arma.
- *Grillo:* «por la derecha Saúl por la derecha no por tu derecha por la mía»
- *Cotán:* «¿Sabe usted qué hora es?» *Saúl:* «Las siete.» *Cotán:* «Entonces ya estarán en el muelle. Su padre madruga mucho.»
- *Grillo:* «déjalo primo que ya está en el suelo déjalo vamos vámonos»
- *Radio:* «Poniente flojo en el Estrecho. Buen día para salir a la mar.»

## Acto II. Cabotaje

### M13 · El Volador
- **Dónde:** La Atunara y paseo de Levante, La Línea. **Cuándo:** 19:00, levante suave.
- **La da:** Chano, en su peña.
- **Pasos:** 1) llegar puntual, ni antes ni después; 2) jugar una mano de dominó en la que lo importante es escuchar; 3) correr contra el mejor conductor de la peña por el paseo, con arena en el asfalto; 4) perder o ganar y saber llevarlo.
- **Mal:** ganar humillando crea un enemigo para M20.
- **Recompensa:** 2.000 € y un piso prestado en La Línea. **Abre:** La Línea, M14, S05.
- **Mecánicas:** conducción por modelo. **+** interior, **+** carrera, **+** dominó.
- *Chano:* «Aquí vivíamos de una reja. La quitan, nos aplauden, y nadie pregunta de qué come mañana el que la saltaba.»

### M14 · Nómina
- **Dónde:** toda La Línea. **Cuándo:** un viernes de 17:00 a 23:00.
- **La da:** Chano, que no contesta.
- **Pasos:** 1) cuarenta vigías adultos sin cobrar se plantan; 2) hay dinero para veintiséis; 3) recorrer la ciudad y negociar uno a uno: pagar, aplazar, prometer o poner de lo propio; 4) llegar a las once con la calle tranquila.
- **Mal:** quien no cobra apaga el teléfono justo cuando hace falta (M19). Mentir funciona una vez.
- **Recompensa:** Nombre +10. Desde aquí Saúl gestiona las nóminas. **Abre:** M15.
- **Mecánicas:** conducir, dinero, hora. **+** diálogos con elección, **+** estado de la banda.
- *Vigía:* «Yo por mirar cobro. Por mirar cómo no me pagas, el doble.»

### M15 · Prueba de mar (Nerea)
- **Dónde:** taller y aguas de la bahía. **Cuándo:** 08:00, calma.
- **La da:** un cliente que paga por adelantado.
- **Pasos:** 1) montar un motor siguiendo el oído; 2) sacar la barca legal del *Remedios* y aprender a llevarla entre boyas; 3) reconocer, en una nave, el casco para el que era en realidad la pieza; 4) quedarse o irse antes de que llegue Quiroga.
- **Mal:** forzar el motor en frío; acercarse a un mercante.
- **Recompensa:** 1.200 €; primer contacto con Quiroga. **Abre:** la barca de Nerea, S01, M16.
- **Mecánicas:** nadar. **+** lancha, **+** oleaje según viento, **+** minijuego del motor.
- *Quiroga:* «No le pregunto si lo sabía. Le pregunto si quiere saberlo.»

### M16 · La reja que no está
- **Dónde:** antigua Verja, pista del aeropuerto y Main Street, Gibraltar. **Cuándo:** 11:00, poniente.
- **La da:** Tessa, que lo ha citado sin decir quién es.
- **Pasos:** 1) cruzar a pie el sitio donde estaba la frontera; 2) acompañar a Charlie, a su paso, mientras cuenta 1969; 3) dejar que Tessa le enseñe, paseando, que conoce cada uno de sus movimientos; 4) llegar a un acuerdo en el que ella pone las condiciones.
- **Mal:** meterle prisa a Charlie: se sienta.
- **Recompensa:** contacto de Tessa. **Abre:** Gibraltar, M17, M18, S12.
- **Mecánicas:** ir a pie. **+** diálogos caminando, **+** acompañante. No hay un solo tiro.
- *Charlie:* «Here. Aquí mismo le gritaba yo a la Mari Carmen. Con levante no me oía, y se enfadaba igual.»

### M17 · Turno de noche
- **Dónde:** oficinas de Halyard Play. **Cuándo:** 03:00.
- **La da:** Tessa; el plan es suyo.
- **Pasos:** 1) entrar como personal de limpieza; 2) Tessa guía por teléfono y abre puertas desde su mesa; 3) esperar a que un compañero termine de quejarse del trabajo; 4) sacar el informe que le han enterrado tres veces; 5) salir con el cubo y los guantes puestos.
- **Mal:** alarma si se corre; si Saúl improvisa, Tessa cuelga y hay que ganarse otra llamada.
- **Recompensa:** 5.000 €; Tessa guarda una copia para ella (M29). **Abre:** M19.
- **Mecánicas:** agacharse. **+** interior, **+** sigilo, **+** guía por voz.
- *Tessa:* «Tercera puerta. No, third from the lift. Ay, Saúl, count like a person.»

### M18 · El macaco no negocia
- **Dónde:** parte alta del Peñón. **Cuándo:** 18:00, nube de levante sobre la cima.
- **La da:** la mala suerte.
- **Pasos:** 1) un macaco le quita el móvil con la agenda entera; 2) perseguirlo por muros, terrazas y escaleras; 3) no se le puede hacer daño: hay que cansarlo y cambiarle el teléfono por algo de comer; 4) bajar antes de que oscurezca.
- **Mal:** el móvil cae al vacío y se pierden dos contactos hasta M20.
- **Recompensa:** Nombre -1 y la mejor anécdota de la partida; Grillo la cuenta en la radio. **Abre:** S04 en el Peñón.
- **Mecánicas:** trepar, saltar, resistencia, niebla. **+** animal con rutas.
- *Saúl:* «Dame el teléfono.» *(El macaco cuelga una llamada.)* *Saúl:* «…Pues ha hecho bien.»

### M19 · Puerto cerrado
- **Dónde:** mirador de San Roque y toda la bahía. **Cuándo:** 26 horas de levante fuerte; el puerto cierra.
- **La da:** Saúl.
- **Pasos:** 1) anunciar que habrá una calma de cuarenta minutos que nadie espera; 2) desde el mirador, mandar a tres equipos por el mapa; 3) acudir en persona al que se atasque; 4) recogerlo todo antes de que vuelva el viento.
- **Mal:** los vigías mal pagados en M14 no avisan; si se apura el último minuto, un equipo no vuelve hasta el día siguiente.
- **Recompensa:** 40.000 € (sucios), Nombre +15, Rastro +10. **Abre:** M20.
- **Mecánicas:** clima, conducción. **+** órdenes a equipos, **+** dinero sucio.
- *Saúl:* «Cuarenta minutos. Al cuarenta y uno, el que esté en el agua es de su madre.»

### M20 · Cabo
- **Dónde:** peña El Volador y naves de La Atunara. **Cuándo:** 23:00, levante cayendo.
- **La da:** Chano, que quiere quedarse con la noche entera.
- **Pasos:** 1) entrar en la peña; 2) convencer a la mitad de la sala, uno por uno, según lo hecho en M13 y M14; 3) si no basta, salir a tiros por las naves; 4) hablar con Chano a solas, con su reloj sobre la mesa.
- **Mal:** el tiroteo gana la peña y pierde a tres amigos.
- **Recompensa:** nace **El Cabotaje**. Nombre +20; Casa -5 si hay disparos. Rovira se presenta. **Abre:** M21, compra de locales.
- **Mecánicas:** armas, agacharse, escapar. **+** interior, **+** diálogos con memoria, **+** enemigos a pie.
- *Chano:* «Tú no me quitas nada. Tú me relevas. Ya verás qué turno más largo.»

## Acto III. La otra orilla

### M21 · Levantá
- **Dónde:** Tarifa, puerto y almadraba. **Cuándo:** mayo, 06:30, calma.
- **La da:** un viejo compañero de Curro.
- **Pasos:** 1) embarcar con una cuadrilla a jornal; 2) tirar de la red al compás de los demás; 3) ganarse el bocadillo; 4) descubrir que la mujer que observa desde el otro barco es Samira, que quería verlo trabajar.
- **Mal:** ir por libre: la red se escapa y los demás lo miran.
- **Recompensa:** 90 € limpios, los primeros en meses. **Abre:** Tarifa, M22.
- **Mecánicas:** **+** minijuego de ritmo, **+** diálogos.
- *Samira:* «Los que mandan desde lejos me aburren. Usted tira mal de la red, pero tira.»

### M22 · Ferri de las nueve
- **Dónde:** Estación Marítima (-94, 37) → ferri → Tánger. **Cuándo:** finales de junio, colas de verano.
- **La da:** Dris.
- **Pasos:** 1) ayudar a tres familias en la cola: agua, una rueda, un niño que quiere ver el barco; 2) embarcar; 3) recorrer la cubierta y reconocer entre los pasajeros a quien lo sigue; 4) desembarcar por delante.
- **Mal:** encararse a bordo: el capitán da parte y toca volver.
- **Recompensa:** Casa +3. **Abre:** Tánger, el viaje en ferri, S03.
- **Mecánicas:** ir a pie. **+** diálogos, **+** ferri como viaje, **+** interior, **+** observación.
- *Dris:* «Catorce kilómetros, amigo. He tardado más en aparcar.»

### M23 · Marshan
- **Dónde:** medina, azoteas y casa de Samira, Tánger. **Cuándo:** 17:00–21:00, poniente.
- **La da:** Samira.
- **Pasos:** 1) seguir a Yunes por las azoteas, que va presumiendo; 2) ver el astillero y a la gente que vive de él; 3) negociar: ella habla primero y Saúl decide cuándo callar; 4) aceptar una temporada, no un imperio.
- **Mal:** regatear de más: ella sirve el té y se acaba la reunión. Se vuelve al día siguiente, más caro.
- **Recompensa:** suministro y un consejo gratis. **Abre:** M24, S10 en Tánger.
- **Mecánicas:** trepar, saltar. **+** negociación, **+** acompañante.
- *Samira:* «Le vendo un verano. En septiembre cierro. Hágame caso y cierre también.»

### M24 · La cuarta vez
- **Dónde:** terminal de contenedores, muelle (327, -900 aprox.). **Cuándo:** 01:00, lluvia.
- **La da:** Leonor.
- **Pasos:** 1) cenar con Leonor y entender que no es una invitación; 2) entrar en la terminal; 3) moverse entre las máquinas en marcha; 4) encontrar a Toñi y pedirle que mire a otro lado. Se puede pedir, amenazar o darse la vuelta.
- **Mal:** cualquier opción acaba igual: Toñi ya se había ido. Saúl no sabe por qué.
- **Recompensa:** 25.000 €; amenazar, Casa -15. **Abre:** M25.
- **Mecánicas:** trepar, vehículos portuarios. **+** sigilo, **+** diálogos con elección.
- *Leonor:* «Yo no compro a nadie, Saúl. Yo hago regalos. Luego la gente es agradecida.»

### M25 · La misma noche (Nerea)
- **Dónde:** el mismo sitio, la misma hora.
- **La da:** Toñi.
- **Pasos:** 1) ver llegar el coche de Saúl desde el otro lado de la valla; 2) guiar a Toñi por la ruta que el jugador acaba de vigilar; 3) cruzarse con Saúl a tres metros, sin que la vea; 4) llevar a Toñi con Quiroga; 5) contestar a la pregunta de la sargento.
- **Mal:** el recorrido de Saúl es el que hizo el jugador en M24: si fue minucioso, ahora cuesta más.
- **Recompensa:** Casa +10. Se revela que Nerea colabora con Quiroga. **Abre:** M26.
- **Mecánicas:** agacharse, conducir. **+** sigilo, **+** repetición grabada, **+** acompañante.
- *Quiroga:* «¿Qué quiere usted, Nerea?» *Nerea:* «Que me lo devuelvan vivo. Lo demás se lo queda usted.»

### M26 · Hombre al agua
- **Dónde:** mitad del Estrecho. **Cuándo:** 04:30, niebla y mar de fondo.
- **La da:** Yunes, al timón.
- **Pasos:** 1) cruzar con la niebla, atentos a los mercantes; 2) oír voces: una barca de juguete con cinco personas; 3) avisar a Salvamento, siempre; 4) quedarse dando luz hasta que lleguen, y perder la carga, o seguir después de avisar; 5) quien se queda, sube a los cinco uno a uno.
- **Mal:** acercarse deprisa levanta ola. No hay versión en la que se les haga daño.
- **Recompensa:** quedarse: -30.000 €, Casa +15, y Yunes amigo para siempre. Irse: se salvan igual, pero Yunes no vuelve a hablarle. **Abre:** S09, M27.
- **Mecánicas:** nadar. **+** lancha, **+** niebla y tráfico marítimo, **+** rescate.
- *Una mujer de la barca:* «Me llamo Aminata. Apúntalo. Por si acaso, apúntalo.»

### M27 · Grillo
- **Dónde:** costa de San García y Getares. **Cuándo:** 02:00, el levante entra tres horas antes.
- **La da:** Saúl a Grillo, por mensaje, sin levantar la vista.
- **Pasos:** 1) una llamada: Grillo ha salido con gasolina, porque Saúl dijo que habría calma; 2) correr a la costa por carretera; 3) ver el resplandor en el agua; 4) nadar hasta él; 5) llegar.
- **Mal:** Saúl se ha equivocado con el viento por primera vez. No se puede cambiar.
- **Recompensa:** ninguna. La radio de Grillo queda encendida en su coche y desde aquí sale en el mapa libre. Fin del acto III. **Abre:** M28.
- **Mecánicas:** conducir, nadar, clima. **+** fuego sobre el agua, **+** escena sin cortar el control.
- *Grillo, en el contestador:* «que sí que voy que esto está plato tú tranquilo que lo has dicho tú».

## Acto IV. Capo

### M28 · Firme aquí
- **Dónde:** muelle, notaría y hotel Mar de Fondo. **Cuándo:** 16 de julio, Virgen del Carmen.
- **La da:** Leonor.
- **Pasos:** 1) vestirse para el acto; el cortavientos se queda en una silla; 2) seguir en barco la procesión marítima junto a gente que ya no lo saluda; 3) firmar siete veces, con una frase de Leonor entre firma y firma; 4) recorrer la fiesta y buscar a alguien conocido. No hay nadie.
- **Mal:** leer los papeles antes de firmar es posible. Leonor sonríe y espera. Hay que firmar.
- **Recompensa:** 250.000 €, ático, empresas; Nombre 100, Rastro +25. **Abre:** M29.
- **Mecánicas:** dinero. **+** interior, **+** ropa, **+** propiedades.
- *Leonor:* «En esta casa siempre ha habido un capo. Lo que no ha habido nunca es una capa. Curioso, ¿verdad?»

### M29 · Letra pequeña (Nerea)
- **Dónde:** Gibraltar y La Línea. **Cuándo:** 21:00, poniente.
- **La da:** Tessa.
- **Pasos:** 1) cruzar los papeles de Tessa con los que Medrano deja en su despacho; 2) atar siete nombres hasta que todos lleven a Saúl; 3) salir del hotel con el original; 4) persecución por el paseo con Tessa al volante y Nerea sacando medio cuerpo.
- **Mal:** sin la copia de M17 hay que robar otra; que Medrano la reconozca adelanta M31.
- **Recompensa:** las cuentas completas. Casa +5. **Abre:** M30.
- **Mecánicas:** conducción, disparo desde la ventanilla. **+** interior, **+** tablero de pruebas, **+** conductor no jugable.
- *Tessa:* «Capo significa jefe.» *Nerea:* «Aquí significa el que firma.»

### M30 · Persianas
- **Dónde:** El Saladillo y Plaza Alta (-634, -153). **Cuándo:** 19:30, calma.
- **La da:** nadie. Encarna ha convocado una marcha.
- **Pasos:** 1) *Saúl*: ir a casa de Encarna un domingo y encontrar puesto un plato menos; 2) bajar la calle mientras se cierran las persianas; 3) *Nerea*: subir la pancarta a la plaza; 4) *Saúl*: caminar dentro de la marcha hasta oír el nombre de Grillo; 5) dos hombres de Rovira esperan a Encarna en una esquina: apartarlos sin que nadie se entere.
- **Mal:** que la multitud se asuste. Si se dispara, la marcha se acaba y Casa cae a la mitad.
- **Recompensa:** Encarna lo ha visto. Casa +10. **Abre:** M31.
- **Mecánicas:** ir a pie, puños. **+** multitud, **+** cambio de personaje, **+** sigilo.
- *Encarna:* «No he puesto tu plato. No es castigo, es que ya no sé cuántos somos.»

### M31 · Protección
- **Dónde:** El Cobre, Río de la Miel y carretera del Cobre. **Cuándo:** 23:00, tormenta seca.
- **La da:** Rovira, que propone verse «para arreglarlo».
- **Pasos:** 1) reconocer la trampa antes de bajarse; 2) huir monte abajo, a pie, con linternas detrás; 3) recuperar un coche; 4) aguantar la persecución de una patrulla que no ha dado aviso; 5) llegar a donde hay testigos: allí Rovira tiene que guardar el arma, y los suyos lo están esperando a él.
- **Mal:** matar a un policía dispara el Rastro y cierra el final «Amarrar» con condena corta.
- **Recompensa:** Leonor se queda sin escudo. **Abre:** M32.
- **Mecánicas:** correr, trepar, conducir, estrellas, escapar. **+** persecución a pie con linternas, **+** enemigos a pie.
- *Rovira:* «Llevo veinte años protegiendo a gente como tú.» *Saúl:* «Y ninguno puede decirlo.»

### M32 · El último levante
- **Dónde:** toda la bahía. **Cuándo:** septiembre. El puerto cierra a las 00:00.
- **La da:** el viento.
- **Pasos:** 1) *Nerea*: reunir a quien quede (Toñi, Bea, Tessa, Charlie) y preparar el muelle; 2) *Saúl*: leer por última vez las tres señales de M08; esta vez no hay a quién llamar; 3) una hora de juego y tres destinos: **el taller, el ático o la playa**; 4) cruzar la ciudad con el temporal encima y lo que cada decisión trae detrás; 5) llegar.
- **Mal:** no elegir. A medianoche, si sigue dando vueltas, lo detienen en la carretera, solo.
- **Recompensa:** uno de los tres finales (HISTORIA §5) y su epílogo. **Abre:** mapa libre con las consecuencias.
- **Mecánicas:** todo lo existente. **+** lancha, solo en «Cruzar»; **+** cambio de personaje; **+** epílogos.
- *Saúl:* «Entra a las doce. Clavado.» *Nerea:* «¿Y tú?» *Saúl:* «Eso no lo he sabido nunca.»

## Secundarias y actividades

| Código | Título y lugar | Quién | Qué se hace | Mal / premio | Mecánicas |
|---|---|---|---|---|---|
| **S01** | A domicilio · muelles y calles de Algeciras | Nerea | Averías en coches y barcos: diagnosticar por el sonido, traer la pieza, arreglar | Diagnóstico errado, cliente perdido / dinero limpio, Casa | **+** minijuego del motor |
| **S02** | Mantas · playas y centro | Halima | Repartir material de noche con ruta propia y tiempo justo | Llegar tarde / Casa. No acepta dinero sucio | Conducir, tiempo |
| **S03** | Canal 9 · A-7 y puerto | Dris | Escoltar o adelantar camiones y dar aviso de atascos; con levante, cola infinita y café | Golpear un camión / rumores que abren trabajos | Conducir, clima |
| **S04** | Hierro alto · grúa, contenedores y Peñón | Yunes, por mensaje | Rutas de trepar contra el reloj | Caída / marcas y ropa | Trepar, tiempo |
| **S05** | Arena en la curva · La Línea y Tarifa | La peña | Carreras nocturnas; el levante cambia el agarre | Siniestro / coches | **+** carrera |
| **S06** | Se enfría · centro y Bajadilla | Bar Musgo | Reparto de comida sin que se vuelque la bolsa | Sacudidas / propina y conversación | Conducir, **+** carga frágil |
| **S07** | Falta el bombo · febrero, centro | La chirigota de Grillo | Localizar a cinco componentes perdidos antes de la actuación; luego cantan lo que ha hecho el jugador | Que falte uno / un cuplé distinto según los actos. Tras M27, el bombo lo lleva otro | Conducir, ir a pie, **+** diálogos |
| **S08** | Caseta doce · junio, feria | Encarna | Montar, servir y cerrar una caseta sin discutir con Nerea | Faltar / Casa | **+** evento de calendario |
| **S09** | Nombres · cementerio y centro | Halima y Nerea | Con cuatro objetos y varias llamadas, devolver el nombre a una persona sin identificar | Error en la familia: se corrige pidiendo perdón / Casa. Sin música | **+** investigación |
| **S10** | Baterías · Parque del Centenario, San García, Peñón, Tánger | Charlie | Explorar fortificaciones y fotografiar inscripciones | Ninguno / historias | Ir a pie, trepar, **+** cámara de fotos |
| **S11** | Con dueño · toda la bahía | Un tratante de La Línea | Lista de modelos por traer intactos; algunos llevan a alguien dentro que protesta con gracia | Daños, estrellas / dinero sucio, Rastro | Robar coches, escapar |
| **S12** | Lo que cruzó la reja · Gibraltar y La Línea | Charlie | Encontrar doce objetos que pasaron la frontera entre 1969 y su apertura | Ninguno / la última es una carta de Mari Carmen | Ir a pie, **+** objetos |
| **S13** | El parte de las ocho · puntos altos | Maribel, de Onda Levante | Leer el viento de mañana y apostar contra la radio | Perder / prestigio. Mejora la lectura para M19 y M32 | Clima, **+** lectura del viento |
| **S14** | Farolas · Avenida de España y La Piñera | Marea Alta | Acompañar rondas vecinales, llevar sillas, reparar luces, calmar una discusión | Presentarse con el coche caro / el barrio cambia: más luz, más gente fuera | Ir a pie, **+** estado del barrio |

## Cómo deben moverse y disparar los NPC armados

**Qué falla hoy.** Visto leyendo `src/play/gunmen.js`; no se ha medido jugando.

- Andan tanteando siete direcciones, sin buscar camino. Un muro en L o una nave los deja clavados.
- Siempre saben dónde está el jugador, aunque no lo vean, y caminan hacia él.
- Se cubren tras coches o en puntos al azar a su alrededor. No conocen las esquinas y para asomarse solo se levantan en el sitio.
- Cada uno va por su cuenta: nadie cubre, rodea ni retrocede.
- La bala acierta por sorteo y la línea de tiro se comprueba cada 0,3–0,5 s, así que puede dar con un muro ya en medio.
- Fuera de los cuatro alijos y de las patrullas no hay enemigos, y los alijos se apagan durante las misiones.

**Cómo deben ir.**

1. **Moverse.** Buscar camino en una cuadrícula pequeña alrededor del combate (unos 80 m, celdas de 1 m), calculada una vez al cargar la zona y otra si se mueve un coche. Correr a la cobertura y andar al buscar; nunca disparar a la carrera con buena puntería. Si uno no avanza en un segundo, recalcula.
2. **Cubrirse.** Puestos calculados sobre esquinas, coches y muretes, cada uno con el lado por el que asomarse. Un puesto, un hombre. Cambian de puesto si les dan, si el jugador los rodea o tras dos o tres ráfagas.
3. **Asomarse.** Un paso al lado o ponerse en pie, apuntar entre 0,4 y 0,8 s, ráfaga y dentro. Ese gesto es el aviso para el jugador. Recargan a cubierto y lo gritan.
4. **Ver y recordar.** Van a la última posición en que lo vieron, no a la real. Si no está, buscan por parejas. Un disparo o un grito descubre al jugador a los cercanos, no a todo el mapa.
5. **Repartirse.** Como mucho dos disparan a la vez en el prólogo y tres en el acto I; los demás se mueven. Uno cubre mientras otro avanza y otro rodea.
6. **Disparar.** La bala sigue una línea real: si hay algo en medio, da en eso. El primer tiro tras asomarse falla más. La puntería baja con la distancia, la carrera del jugador, la oscuridad, el humo y el levante. No disparan a través de un compañero ni a la carga de M11, y paran si se cruza un vecino.
7. **Romperse.** Con la mitad de la cuadrilla en el suelo, el resto huye; un herido solo puede rendirse. Se quedan fuera de la misión.
8. **Aparecer.** Siempre por una calle, bajando de un coche o detrás de una esquina, a más de 40 m y fuera de la vista. Nunca a la espalda sin un aviso.

| Papel | Arma | Hace | Desde |
|---|---|---|---|
| Vigilante | Pistola | Se cubre y espera | P03 |
| Matón | Recortada | Avanza de cobertura en cobertura; peligroso a menos de 10 m | P05 |
| Subfusil | Subfusil | Cubre a los demás y rodea | P05 |
| Veterano | Carabina o fusil | Se queda lejos, pocos tiros y buenos; cambia de sitio | M08 |

**Dificultad.** Un hombre solo no debe matar a un jugador con la vida entera en menos de seis
u ocho segundos a la vista. La vida sube al ponerse a cubierto unos segundos. Tras dos muertes
en el mismo ★, los enemigos aciertan un 15 % menos, sin decirlo.

**Rendimiento.** Máximo nueve hombres a la vez, en M11, y dos coches en persecución. Los
cálculos se reparten entre fotogramas: dos búsquedas de camino por fotograma como tope. Con
la gráfica integrada de referencia no debe bajar de los 90 fps que hay hoy conduciendo. Medido: 107–120 en P03, 90–101 en M12, 105–120
en M11 con nueve hombres.

## Mecánicas nuevas de las doce primeras

Mismo criterio de coste que la tabla siguiente: **S**, un módulo pequeño; **M**, un sistema con
varias partes; **L**, un sistema grande. En orden de construcción.

| N.º | Necesidad | Coste | Desbloquea | Nota |
|---|---|---|---|---|
| A | **Enemigos que se mueven y disparan bien**: camino, puestos, memoria, reparto de papeles, bala con línea real | L | Los ocho tiroteos | Es la base. Mejora también los alijos |
| B | **Enemigos de misión**: aparecer en un sitio, despejar, oleadas, huida y rendición | M | P03 a P06, M08, M09, M11, M12 | Tres pasos nuevos: despejar, aguantar oleadas, aguantar por tiempo |
| C | **Coches que persiguen y disparan** | M | P03 a P06, M09, M11, M12 | La persecución policial sirve de base. En P06 solo siguen |
| D | **Punto de control guardado** | S | Todas | Hoy, al cerrar el juego, se pierde la misión a medias. Guardar misión, paso y elecciones en la cookie, con número de versión: si no coincide, se empieza esa misión y no se toca lo demás |
| E | **Proteger a alguien** y aliados que avisan | M | P05, M11, M12 | Se agachan solos; vida visible en su objetivo |
| F | **Pasajeros** que suben, bajan y hablan en marcha | S–M | P01, P05, M08, M12 | El copiloto ya existe |
| G | **Colarse mejor**: distraer con ruido, linternas de noche | S–M | P02, P03, P04, M09 | Amplía el sigilo de M09 |
| H | **Impactos en la carga** y agujeros que se descuentan | S | P04, M11 | Amplía la carga frágil |
| I | **Viento y oscuridad que restan puntería** | S | M08, M09, M11 | |
| J | **Tareas con las manos**: cajas, folletos, globo, nudo, barrer, lata que rueda | S cada una | P06, M07, M10 | Se pueden recortar sin romper la historia |
| K | **Paso de misión en lancha** con balizas | S | P02 | Las lanchas ya se conducen |
| L | **Voces y escenas**: frases nuevas, voz de los hombres de Cotán, cinemáticas reajustadas | M | Todas | Las escenas van enganchadas al número de paso: al añadir pasos hay que renumerarlas todas |

Hechas las doce, de la A a la L.

## Lo que hay hoy en el juego

P01 a P06 y M07 a M12 se juegan enteras en su versión larga. Datos en `src/story/missions.js`
(el formato, en su cabecera), escenas en `src/story/scenes.js`, intérprete en
`src/play/story.js`, tiroteos, persecuciones y parapetos en `src/play/battle.js`, hombres armados
en `src/play/gunmen.js` y `src/play/tactics.js`, atrezo en `src/play/staging.js`, voces en
`src/play/voices.js`. `node tools/check_missions.mjs` revisa los datos. De la tabla de abajo están
hechos el 1, el 2, el 3, el 4, la parte de M09 del 5, las rachas y la lectura del viento del 10 y
la carga frágil del 11. Casa, Nombre y Rastro se guardan, pero aún no cambian nada.

La partida guarda la misión a medias: paso, sitio, hora, armas y elecciones, con el número
`FORMAT.steps`. **Hay que subirlo al cambiar los pasos de una misión**: quien la tuviera a medias
la empieza de nuevo y no pierde nada más.

- **M07**: a la azotea se sube con un fundido, no por una escalera. Es la de un edificio
  de cuatro plantas sobre la Avenida Virgen del Carmen, elegida por la vista.
- **M09**: la marisma es la orilla de Palmones a la que se llega andando.
- **Voces**: sintéticas, con un archivo por frase. `docs/GUION.md` es el guion para grabar.

### Lo que cambió al programarlas

- **Sitios movidos** porque caían dentro de un edificio o en mitad del tráfico: los puestos de
  P05, M08, M11 y M12; en M07, el puesto de los melones, los folletos y los globos, que ahora
  están dentro de la Plaza Alta (el delfín se escapa por la plaza y no hasta (-600, -120)); en
  M10, la lata baja por la calle de verdad.
- **P04**: cada agujero en el coche descuenta 25 €, hasta 200.
- **M07**: a Bea solo se la oye. Las tres frases en que Saúl contaba sus trabajos se quitan,
  porque ahora se hacen.
- **M09**: la parada falsa es en (560, -5960) y la furgoneta va a 14 m/s.
- **M11**: las balas que recibe la furgoneta en marcha suben el derrame; aparcada, a la tercera
  se pierde.
- **M12**: abre con el desayuno y la llamada de Nerea llega después del tiroteo. La detención de
  Curro es una escena, y luego se sube al *Remedios*.
- **Rótulos**: los hombres de Cotán salen como «Matón» y «Recadero», porque «Hombre» ya es una
  voz de la calle. El «Comprador» de M09 desaparece: es Cotán, con voz propia.

## Lo que falta por construir en el resto

Los números 1 a 4 ya están hechos, igual que las partes que se citan arriba.

Orden de necesidad: cuántas misiones dependen de cada pieza y cuánto bloquea. Coste
relativo: **S**, un módulo pequeño; **M**, un sistema con varias partes; **L**, un sistema
grande que toca física, dibujo y guardado.

| N.º | Necesidad | Coste | Desbloquea | Nota |
|---|---|---|---|---|
| 1 | **Intérprete de misiones**: pasos, marca en mapa y minimapa, objetivo, fallo y repetición, guardado | M | Todo, incluido el prólogo | `hub.police.onEnd` ya tiene dueño (`play/action.js`): pasar el resultado a un suceso, p. ej. `policeEnd`. La cookie ronda 4 KB: guardar solo ids y marcas |
| 2 | **Diálogos**: líneas en pantalla, elección, memoria; personajes parados con nombre | M | Desde M07 | Para el prólogo basta el rótulo de líneas, sin elección ni figuras |
| 3 | **Saúl** jugable y cambio de personaje | M | Desde M07 | Reutiliza esqueleto y poses |
| 4 | **Seguimiento y vigilancia**: distancia, visión, sospecha | M | M07, M09, S13 | El tráfico ya sigue la red viaria; hace falta fijar una ruta y que ese coche no se borre a 280 m |
| 5 | **Sigilo y enemigos a pie** | L | M09, M17, M20, M24, M25, M31 | Lo cubren en buena parte A, B y G de la tabla anterior |
| 6 | **Lancha** con oleaje según el viento | L | M15, M26, M32 | Ya se conducen lanchas y patrulleras; falta el oleaje. Las patrulleras no se pueden embestir: la misión falla |
| 7 | **Interiores**: peña, oficina, hotel, ferri | L; S cada uno después | M13, M17, M20, M22, M28, M29 | Hay un interior hecho (`districts/interior.js`) que sirve de base |
| 8 | **Acompañantes** a pie y conductor no jugable | M | M16, M23, M25, M29 | |
| 9 | **Casa, Nombre, Rastro**, dinero sucio y nóminas | M | Consecuencias desde M14 | Se pueden guardar desde el prólogo aunque aún no actúen |
| 10 | **Lectura del viento** y rachas sobre el coche | S–M | M08, M11, M19, M32, S13 | Identidad del juego: conviene pronto. `hub.weather` ya existe |
| 11 | **Carrera** y **carga frágil** | S | M11, M13, S05, S06 | |
| 12 | **Equipos a los que dar órdenes** | M | M19 | Se puede resolver sobre el mapa |
| 13 | **Multitud, calendario y barrio que cambia** | M | M10, M30, S07, S08, S14 | |
| 14 | **Minijuegos**: motor, red, dominó, tablero de pruebas | S cada uno | M13, M15, M21, M29, S01 | |
| 15 | **Escenas**: fuego en el agua, repetición grabada, macaco, epílogos | M en conjunto | M18, M25, M27, M32 | |
| 16 | **Ferri como viaje**, propiedades, ropa, cámara de fotos, objetos | S–M cada uno | M22, M28, S10, S12 | |

**Mapa necesario por acto.** Acto I: Palmones, Los Barrios, Guadarranque y Puente
Mayorga. Acto II: La Línea, San Roque y Gibraltar. Acto III: Tarifa, Tánger y el
Estrecho entre ambas. El acto IV no necesita zonas nuevas.
