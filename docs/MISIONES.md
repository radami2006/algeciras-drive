# Levante: misiones

32 principales y 14 secundarias. La historia, los personajes y las fuentes están en
`docs/HISTORIA.md`. El prólogo (P01–P06) está como datos en `src/story/missions.js`.

**Cómo leerlo.** *Mecánicas*: lo que va sin marca ya existe; **+** delante, es nueva y
aparece en la tabla de costes del final. *Mal*: lo que puede torcerse. Los tres
medidores (Casa, Nombre, Rastro) se explican en HISTORIA §8. Las coordenadas son
metros locales y solo se dan dentro del mapa actual; las zonas nuevas se situarán
cuando exista su modelado. Morir o ser detenido repite siempre la misión.

## Prólogo. La que arregla motores (Nerea) · PROGRAMABLE YA

Seis misiones hechas solo con mecánicas existentes. Lo único que falta es el
intérprete de misiones: marca en el mapa, texto de objetivo, líneas de diálogo
en pantalla y guardado del avance. Los personajes hablan por teléfono o de copiloto,
así que no hacen falta figuras nuevas en la calle.

### P01 · Primer levante
- **Dónde:** taller de El Saladillo (-137, 1290) → Llano Amarillo (-391, -397) → zona de camiones (-48, -315). **Cuándo:** 06:12, levante.
- **La da:** Encarna, por teléfono.
- **Pasos:** 1) coger un coche; 2) llegar al Llano Amarillo; 3) bajar y recoger a Saúl; 4) dejarlo en el puerto antes de las siete.
- **Mal:** acaba el tiempo y pierde el turno; el coche queda inservible.
- **Recompensa:** Casa +4. **Abre:** P02 y P04.
- **Mecánicas:** conducir, ir a pie, límite de tiempo, hora y clima.
- *Saúl:* «Mira la bandera. En una hora no sale ni un ferri.» *Nerea:* «En una hora no sales tú, que te mata mi madre. Sube.»

### P02 · Lo que se llevó el levante
- **Dónde:** Calle Ballena, Getares (-433, 3646) → orilla (-250, 3600) → boya (-170, 3600) → muelle (-155, 995). **Cuándo:** 09:30, poniente.
- **La da:** Curro.
- **Pasos:** 1) conducir a Getares; 2) bajar a pie a la playa; 3) nadar a la boya; 4) bucear y soltar el cabo; 5) volver y llevarlo al *Remedios*.
- **Mal:** quedarse sin aire o sin fuerzas.
- **Recompensa:** 40 €, Casa +5. Primera pista: alguien le ha llenado el depósito al barco. **Abre:** P03.
- **Mecánicas:** nadar, bucear, conducir.
- *Curro:* «El motor lo puedo pagar en enero. O en el enero siguiente.» *Nerea:* «¿Quién te ha llenado el depósito, Curro?»

### P03 · Cuarenta y siete metros
- **Dónde:** muelle de la grúa (93, -447) y su punta (240,2, -389,1), a 47 m. **Cuándo:** 02:20, despejado.
- **La da:** Toñi.
- **Pasos:** 1) entrar en el muelle; 2) trepar por los contenedores de borde amarillo hasta la grúa; 3) mirar desde arriba; 4) bajar; 5) al tocar el suelo salta la alarma: correr al coche, despistar a la patrulla y volver.
- **Mal:** caerse; quedarse al pie de la grúa hasta que llega la patrulla.
- **Recompensa:** Nerea sabe qué hace Saúl. Casa -2, Rastro +1. **Abre:** P05.
- **Mecánicas:** trepar, mirador de la grúa, una estrella, escapar.
- *Toñi:* «Desde abajo no vas a ver nada. Desde la grúa se ve hasta la conciencia.»

### P04 · Factura pendiente
- **Dónde:** polígono Cortijo Real (-2680, 1676) → taller. **Cuándo:** 13:00, poniente.
- **La da:** Nerea, a sí misma.
- **Pasos:** 1) ir al polígono; 2) llevarse el deportivo de Medrano, que debe siete meses; 3) perder a la policía; 4) llegar con el coche entero.
- **Mal:** destrozar el coche; que la detengan.
- **Recompensa:** 700 €, Nombre +2, Rastro +2. **Abre:** P05, con P03.
- **Mecánicas:** robar un coche aparcado, dos estrellas, escapar, daños del coche.
- *Nerea:* «Que no es robar. Es cobrar con prisa.»

### P05 · Haz ruido
- **Dónde:** Carretera del Rinconcillo (-735, -1445) → lejos de El Rinconcillo → Calle Estadio (-684, -949). **Cuándo:** 22:30, levante.
- **La da:** Saúl, asustado.
- **Pasos:** 1) coger una patrulla vacía; 2) atraer a la policía durante 75 segundos lejos de la playa, sin que la cojan ni la pierdan de vista; 3) entonces sí, escapar; 4) dejar el coche bien aparcado e irse andando.
- **Mal:** escapar demasiado pronto y tener que volver a llamar la atención; frenar y que la detengan.
- **Recompensa:** Nombre +4, Casa -3, Rastro +5. Bea lo sabe y se lo apunta. **Abre:** P06.
- **Mecánicas:** persecución al revés, estrellas, conducción.
- *Bea:* «Ha aparecido un coche nuestro bien aparcado y con el asiento adelantado. Tú eres bajita, ¿no, Nerea?» *Nerea:* «Media Algeciras es bajita.»

### P06 · Lo que pesa
- **Dónde:** Punta Carnero (1175, 5708) **o** Calle de la Trucha (-162, 2500). **Cuándo:** 04:48, lluvia.
- **La da:** Nerea.
- **Pasos:** 1) encontrar en el taller la mochila de Saúl, con 6.000 €; 2) elegir **conduciendo**: tirarla al mar o devolvérsela; 3) volver antes de que amanezca.
- **Mal:** nada. Es la única misión en la que solo puede fallar el jugador consigo mismo.
- **Recompensa:** al mar, Casa +8, y Saúl arranca debiendo 6.000 €; devuelta, 500 €, Nombre +4 y Casa -4. **Abre:** M07 y a Saúl.
- **Mecánicas:** dos destinos a la vez, conducir con lluvia.
- *Nerea:* «A Saúl lo oí esa noche. Y no dije nada.»

## Acto I. El parte (Saúl)

### M07 · No hay sitio
- **Dónde:** puerto y azoteas del centro, Plaza Alta (-634, -153). **Cuándo:** 05:45 y mediodía, poniente.
- **La da:** Toñi primero; Grillo después.
- **Pasos:** 1) presentarse al reparto de turnos y escuchar que hoy tampoco; 2) buscar tres trabajos del día a pie por el centro, a cuál peor; 3) subir con Grillo a una azotea; 4) vigilar veinte minutos de juego y avisar solo de los coches que importan.
- **Mal:** tres avisos falsos y lo echan; callarse uno bueno y se nota al día siguiente.
- **Recompensa:** 80 €, que son más que los tres trabajos juntos. **Abre:** M08, S13.
- **Mecánicas:** trepar, tráfico y libreas. **+** diálogos, **+** vigilancia.
- *Toñi:* «Vuelve mañana. Y mañana te diré que vuelvas mañana, pero con cariño.»
- *Grillo:* «que es mirar tío que te pagan por mirar que eso lo haces tú gratis».

### M08 · El hombre del tiempo
- **Dónde:** Llano Amarillo, Punta Carnero, cerro sobre El Cobre. **Cuándo:** 16:00–20:00; el cielo empieza despejado y acaba en levante.
- **La da:** Chano, que quiere ver si es verdad.
- **Pasos:** 1) recoger tres señales en tres sitios (bandera, mar, nubes sobre el Peñón); 2) decidir hora y viento; 3) llamar y decirlo; 4) esperar conduciendo y ver si se cumple.
- **Mal:** decir lo que Chano quiere oír. Se puede fallar y seguir: cambia el trato y el sueldo.
- **Recompensa:** 600 € si acierta, Nombre +6. **Abre:** M09.
- **Mecánicas:** clima dinámico, conducción. **+** diálogos con elección, **+** lectura del viento.
- *Chano:* «¿A qué hora?» *Saúl:* «A las ocho y diez.» *Chano:* «Me gusta la gente que se equivoca con minutos.»

### M09 · Aguas arriba
- **Dónde:** Palmones y Los Barrios (primera salida del municipio). **Cuándo:** 21:00, calima.
- **La da:** Chano.
- **Pasos:** 1) seguir a una furgoneta sin acercarse ni perderla; 2) dejar el coche y continuar a pie por la marisma; 3) averiguar quién compra a espaldas de Chano; 4) volver y decidir si da el nombre.
- **Mal:** que lo vean; perderla en la rotonda; espantar a los pájaros, que delatan.
- **Recompensa:** 500 €. Dar el nombre: Nombre +5 y un hombre con el brazo roto. Callarlo: Casa +3 y un aliado en M14. **Abre:** Palmones, Los Barrios, M10.
- **Mecánicas:** conducción, agacharse. **+** seguimiento, **+** sigilo.
- *Saúl:* «Era un flamenco, Grillo.» *Grillo:* «pues tenía cara de guardia».

### M10 · Latas
- **Dónde:** centro de Algeciras. **Cuándo:** 5 de enero, 17:00.
- **La da:** Encarna.
- **Pasos:** 1) reunir latas por los bares con Nerea; 2) atarlas bien, y esta vez el nudo sale; 3) recorrer el centro arrastrándolas, con la calle llena; 4) el teléfono suena tres veces: contestar o no.
- **Mal:** cada llamada atendida deja a Encarna sola un tramo. A la tercera, sigue sin él.
- **Recompensa:** Casa hasta +12, o 900 € y Casa -6. **Abre:** M11.
- **Mecánicas:** ir a pie, peatones. **+** diálogos, **+** eventos de calendario. Aquí no hay delito ni violencia: es la misión que después se echa de menos.
- *Encarna:* «El que hace más ruido es al que los Reyes oyen antes. No lo apliques a lo demás.»

### M11 · Líquido inflamable
- **Dónde:** Los Barrios → Guadarranque → Puente Mayorga. **Cuándo:** 03:00, levante fuerte.
- **La da:** Chano.
- **Pasos:** 1) llevar una furgoneta cargada sin golpes ni frenazos; 2) aguantar las rachas laterales; 3) encontrarse un control montado en la carretera y elegir: esperar, dar un rodeo largo o abandonar la carga; 4) entregar a Curro, que no debía estar allí.
- **Mal:** el medidor de sacudidas llega al rojo; abandonar la carga cuesta dinero, pero es una salida válida.
- **Recompensa:** 1.500 €, Rastro +6. **Abre:** San Roque y su costa, M12.
- **Mecánicas:** física de la furgoneta, clima, policía. **+** carga frágil, **+** viento sobre el coche.
- *Curro:* «Tú me llenaste el depósito. Yo solo quise saber de qué.»

### M12 · El Remedios
- **Dónde:** muelle de El Saladillo (-155, 995). **Cuándo:** 07:00, poniente limpio.
- **La da:** nadie. Suena el teléfono y es Nerea.
- **Pasos:** 1) cruzar Algeciras contra el reloj; 2) llegar cuando ya están subiendo al barco; 3) el juego devuelve el control a cincuenta metros: se puede avanzar o quedarse; 4) quien avance oye a su padre decir en voz alta que está solo.
- **Mal:** no hay forma de evitarlo. Avanzar o no cambia lo que Curro sabe, y sus cartas.
- **Recompensa:** ninguna. Curro entra en prisión. Fin del acto I. **Abre:** M13.
- **Mecánicas:** conducir, ir a pie. **+** diálogos, **+** escena sin cortar el control.
- *Curro:* «Este barco es mío y aquí no hay nadie más. ¿Me oye? Nadie más.»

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

## Construido: prólogo y acto I

P01 a P06 y M07 a M12 se juegan enteras. Datos en `src/story/missions.js`, intérprete en
`src/play/story.js`, atrezo (vigías, flamencos, latas, coches con ruta) en
`src/play/staging.js`, voces en `src/play/voices.js`. De la tabla de abajo están hechos el
1, el 2, el 3, el 4, la parte de M09 del 5, las rachas y la lectura del viento del 10 y la
carga frágil del 11. Casa, Nombre y Rastro se guardan, pero aún no cambian nada.

Lo que difiere del guion de arriba:

- **M07**: a la azotea se sube con un fundido, no por una escalera. Es la de un edificio
  de cuatro plantas sobre la Avenida Virgen del Carmen, elegida por la vista.
- **M09**: la marisma es la orilla de Palmones a la que se llega andando.
- **M11**: la carga sale de Guadacorte y se entrega junto a la playa de Guadarranque.
  Hay un punto de repetición a media ruta. El control se espera, se rodea o se paga; también
  se puede abandonar la furgoneta.
- **Voces**: sintéticas, con un archivo por frase. `docs/GUION.md` es el guion para grabar.

## Lo que falta por construir

Orden de necesidad: cuántas misiones dependen de cada pieza y cuánto bloquea. Coste
relativo: **S**, un módulo pequeño; **M**, un sistema con varias partes; **L**, un sistema
grande que toca física, dibujo y guardado.

| N.º | Necesidad | Coste | Desbloquea | Nota |
|---|---|---|---|---|
| 1 | **Intérprete de misiones**: pasos, marca en mapa y minimapa, objetivo, fallo y repetición, guardado | M | Todo, incluido el prólogo | `hub.police.onEnd` ya tiene dueño (`play/action.js`): pasar el resultado a un suceso, p. ej. `policeEnd`. La cookie ronda 4 KB: guardar solo ids y marcas |
| 2 | **Diálogos**: líneas en pantalla, elección, memoria; personajes parados con nombre | M | Desde M07 | Para el prólogo basta el rótulo de líneas, sin elección ni figuras |
| 3 | **Saúl** jugable y cambio de personaje | M | Desde M07 | Reutiliza esqueleto y poses |
| 4 | **Seguimiento y vigilancia**: distancia, visión, sospecha | M | M07, M09, S13 | El tráfico ya sigue la red viaria; hace falta fijar una ruta y que ese coche no se borre a 280 m |
| 5 | **Sigilo y enemigos a pie** | L | M09, M17, M20, M24, M25, M31 | Hoy la policía persigue en vehículo |
| 6 | **Lancha** con oleaje según el viento | L | M15, M26, M32 | Hoy el mar solo se nada. Las patrulleras no se pueden embestir: la misión falla |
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

## Antes de programar el prólogo

- El reloj corre a una hora por minuto. Cada misión del prólogo trae `rate: 0.1` para que
  la madrugada no se convierta en mediodía; hay que restaurarlo al terminar.
- Las coordenadas se han cotejado con calles, relieve y plantas de edificios, pero no
  jugando. Falta recorrer cada ruta y ajustar límites de tiempo.
- El coche de P04 y la patrulla de P05 se colocan en el eje de la calle: moverlos al
  borde y girarlos según la vía al integrarlos.
- `vehicleDestroyed` necesita saber cuándo se destruye el coche del jugador.
- Los puntos de encuentro son privados del juego; ningún rótulo señala domicilios reales.
