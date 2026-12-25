// What people outside the story say aloud: speaker -> situation -> lines.
// play/street.js decides who speaks and when; tools/voices.py reads them.
// The player may be Nerea or Saúl, so no line says he or she.
//
// People:  pass (someone walks by), shove (shoulder), dodge (a car just missed
//          them), horn, gun (aimed at them or beside them), shots, stolen (car).
// Police:  halt (by body), drop (the gun), aim, foot and drive (chases), sea,
//          backup, lost (out of sight), arrest.
// Shops:   hello, buy, poor (not enough money), idle, bye.
export const street = {
  'Señora': {
    pass: ['A ver por dónde vamos, que la acera es de todos.', 'Tú no eres de este bloque, ¿verdad?', 'Qué cara traes. Come algo.'],
    shove: ['¡Oye, que no soy una farola!', 'Empuja, empuja. Así llegas antes al médico.'],
    dodge: ['¡Ay, que me lleva por delante!', '¡A ti el carné te lo regalaron!'],
    horn: ['Pita, pita, que me voy a dar más prisa.', '¡Ya voy, hombre, ya voy!'],
    gun: ['Guarda eso, criatura, que se dispara solo.', 'Yo ya no tengo edad para estos sustos.'],
    shots: ['¡Eso no son cohetes!', '¡Al portal, todos al portal!'],
    stolen: ['¡Que llevo la compra en el maletero!']
  },
  'Mujer': {
    pass: ['Perdona, ¿me dejas pasar?', 'Me mira como si le debiera dinero.', 'Hoy no, gracias. Lo que sea, no.'],
    shove: ['La acera mide tres metros. Tres.', 'Oye, pedir perdón tampoco cuesta tanto.'],
    dodge: ['¡Estás fatal de lo tuyo!', '¡Que esto es una acera, no un carril!'],
    horn: ['¿Qué quieres, que vuele?', 'Ya me aparto. Qué prisas.'],
    gun: ['Vale. Tranquilidad. Las manos, aquí.', 'No he visto nada. Ni pienso verlo.'],
    shots: ['¡Están disparando! ¡Corred!', '¡Agachaos! ¡No, mejor corred!'],
    stolen: ['¡Que no he terminado de pagarlo!']
  },
  'Hombre': {
    pass: ['Si buscas aparcamiento, suerte.', 'Buenas. O lo que sean.', 'Cuánta prisa para no llegar a ningún sitio.'],
    shove: ['Cuidado, que uno también pesa.', '¿Te pido cita para el siguiente empujón?'],
    dodge: ['¡Frena, que el pedal está para algo!', '¡Por un pelo, y me quedan pocos!'],
    horn: ['Te oigo. Te oye todo el barrio.', 'Pita más fuerte, que en Ceuta no te han oído.'],
    gun: ['Eh, eh. Hablando se entiende la gente.', 'La cartera está vacía, te lo juro.'],
    shots: ['¡Tiros! ¡Fuera de aquí!', '¡Corre, que no es una traca!'],
    stolen: ['¡Eh! ¡Que ese coche es mío!']
  },
  'Abuelo': {
    pass: ['Aquí antes se veía el mar.', 'Cincuenta años andando por aquí y nadie me adelanta.', 'A mi edad, salir ya es un plan.'],
    shove: ['Despacio, que me desmontas.', 'Esta cadera es nueva, ¿eh?'],
    dodge: ['¡He sobrevivido a cosas peores que tú!', '¡Casi me jubilas del todo!'],
    horn: ['Más alto, que del oído ando regular.', 'Yo también tengo prisa, y no se me nota.'],
    gun: ['Baja eso, que me sube la tensión.', 'Si es por la pensión, llegas tarde.'],
    shots: ['¡Otra vez no, que hoy tenía dominó!', '¡A cubierto, que esto no es la feria!'],
    stolen: ['¡Cuidado con el embrague, que es delicado!']
  },
  'Chaval': {
    pass: ['¿Tienes hora? Da igual, llego tarde seguro.', 'Bonito peinado. Valiente.', 'Se me ha olvidado a qué salía.'],
    shove: ['¡Eh, que llevo los apuntes!', 'Vale, vale. Pasa tú primero.'],
    dodge: ['¡Casi no llego ni al examen!', '¡Eh! ¡Mira por dónde vas!'],
    horn: ['¡Que sí, que me quito!', '¿Eso es el claxon o una oveja?'],
    gun: ['No, no, no. A mí no me apuntes.', 'Te doy el móvil. Está roto, pero te lo doy.'],
    shots: ['¡Que están pegando tiros!', '¡Corre, corre, corre!'],
    stolen: ['¡Que es el coche de mi madre!']
  },
  'Policía': {
    halt: {policia: '¡Alto, policía!', guardia: '¡Alto, Guardia Civil!'},
    drop: ['¡Baja el arma!'],
    aim: ['¡Las manos donde yo las vea!', '¡Ni un paso más!'],
    foot: ['¡Deja de correr, que te cansas tú antes!', '¡No me hagas correr, que acabo el turno!'],
    drive: ['Detenga el vehículo. No se lo pido por favor.', 'Pare a la derecha. A la otra derecha.'],
    backup: ['Aquí patrulla. Necesito refuerzos, ya.', 'Mandad a alguien más, que esto se complica.'],
    lost: ['Aquí no hay nadie. ¿Alguien tiene algo?', 'He perdido el contacto. Sigo buscando.'],
    arrest: ['Se acabó. Te vienes con nosotros.', 'Tienes derecho a guardar silencio. Úsalo.']
  },
  'Guardia': {
    halt: {policia: '¡Alto, policía!', guardia: '¡Alto, Guardia Civil!'},
    drop: ['¡Suelta el arma!'],
    aim: ['¡Manos arriba y sin bromas!', '¡No te muevas! ¡Ni para rascarte!'],
    foot: ['¡Que te pares, te digo!', '¡No corras, que la bahía no es tan grande!'],
    drive: ['Pare el motor y salga despacio.', 'Reduzca y pare en el arcén. Ahora.'],
    sea: ['Embarcación, pare máquinas. Guardia Civil.', 'Aquí la Guardia Civil. Detenga el barco ahora mismo.'],
    backup: ['Solicito apoyo en mi posición. Cuanto antes.', 'Que vengan más. Y que no pregunten.'],
    lost: ['Nada. Como si se lo hubiera llevado el viento.', 'Sin contacto visual. Peinad la zona.'],
    arrest: ['Ya está. Despacio y al coche.', 'Fin del paseo. Las manos a la espalda.']
  },
  // Cotán's men, in a gunfight.
  'Matón': {
    spot: ['¡Ahí está! ¡Ahí!', '¡Lo tengo! ¡Detrás de eso!'],
    flank: ['¡Rodea, rodea por el lado!', '¡Voy por el otro lado!'],
    reload: ['¡Cargando!', '¡Cubridme, que recargo!'],
    hit: ['¡Me ha dado! ¡Me ha dado!', '¡Ah! ¡La pierna!'],
    rout: ['¡Vámonos! ¡Vámonos de aquí!', '¡Que le den al jefe! ¡Al coche!'],
    yield: ['¡Vale, vale! ¡Ya está! ¡Para ti!'],
    seek: ['¿Dónde se ha metido?', 'Mira tú por ahí. Con cuidado.']
  },
  'Recadero': {
    spot: ['¡Aquí! ¡Está aquí!', '¡Lo veo! ¡Lo veo!'],
    flank: ['¡Yo por la derecha!', '¡Entretenlo, que voy!'],
    reload: ['¡Espera, que no me quedan!', '¡Recargo!'],
    hit: ['¡Que me han dado!', '¡Esto no venía en el trato!'],
    rout: ['¡Yo me voy! ¡Yo a esto no vengo!', '¡Corre! ¡Déjalo y corre!'],
    yield: ['¡No tires! ¡No tires, que lo suelto!'],
    seek: ['No está. Aquí no hay nadie.', '¿Tú oyes algo?']
  },
  // El Levantazo, Tío Curro and La Perdiz.
  'Armera': {
    hello: ['Buenas. Toca lo que quieras, pero sin apuntar.', '¿Qué, ha saltado el levante? Pasa, pasa.', 'Lo que cuelga de la pared está a la venta.'],
    buy: ['Buena elección. El tique, por si acaso.', 'Eso es. Y con la cabeza fría, ¿eh?'],
    poor: ['Te falta dinero, y a mí me falta paciencia.', 'Con eso te llevas el cartel, si acaso.'],
    idle: ['Si necesitas ayuda, estoy justo aquí. Llevo un rato.', '¿Miras o haces inventario?'],
    bye: ['Hasta luego. Y sin prisa por volver.']
  },
  'Maestro': {
    hello: ['Pasa, y cierra, que se va el fresco.', 'Eso de ahí lo he engrasado esta mañana.', 'Mirar es gratis. Preguntar, según.'],
    buy: ['Buena mano tienes para escoger.', 'Ahí lo llevas. Devoluciones, no hay.'],
    poor: ['No alcanza. Y fiar, ya has visto el cartel.', 'Cuenta otra vez, que faltan billetes.'],
    idle: ['Se me va a hacer de noche mirándote mirar.', 'A mí me sobra el tiempo. A ti, no sé.'],
    bye: ['Con Dios. Y cierra la puerta.']
  },
  'Cazador': {
    hello: ['¡Buenas! Límpiate las botas y como en casa.', 'La perdiz de la entrada no se vende. Ni se mira mal.', 'Si buscas alcance, al fondo a la derecha.'],
    buy: ['¡Así da gusto abrir la tienda!', 'Envuelto no te lo doy, que no es un jamón.'],
    poor: ['Con ese dinero, ni las plumas.', '¿Y si vuelves con la cartera llena?'],
    idle: ['Si es por el fuego, trae leña.', 'La perdiz lleva un rato mirándote.'],
    bye: ['¡Buena caza! Es una forma de hablar.']
  }
};
