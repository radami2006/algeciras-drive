// Acto I: misiones y cinemáticas. El guion está en docs/historia/acto1.md y el
// formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const {PI} = Math, S = 'Saúl', C = 'Curro', N = 'Nerea', G = 'Grillo', T = 'Toñi', CH = 'Chano', E = 'Encarna', K = 'Cotán';

export const missions = [
  {
    id: 'H01', title: 'No hay sitio', player: 'saul', giver: C, via: 'persona',
    start: SITIOS.casa, hour: 5.25, weather: 'poniente', rate: .1,
    hail: [[S, 'Las cinco y diez. Los cordones, y a por la furgoneta de mi padre.']],
    intro: [
      [C, 'No enciendas la grande, que me dejas ciego.'],
      [S, '¿Has dormido algo?'],
      [C, 'Un rato. Quería ver si se podía salir, pero hay mar de fondo.'],
      [S, 'Ayer tampoco saliste.'],
      [C, 'Ayer no tenía gasoil.'],
      [S, 'Eso no me lo dijiste.'],
      [C, 'Te lo estoy diciendo.'],
      [S, '¿Esto qué es?'],
      [C, 'Propaganda. Déjalo ahí.'],
      [S, 'Papá, pone «segundo aviso».'],
      [C, 'Que lo dejes.'],
      [S, 'Dieciocho mil cuatrocientos euros. «El 9 de octubre se procederá al embargo de la embarcación Remedios»… ¿Desde cuándo tienes esto?'],
      [C, 'Desde el jueves.'],
      [S, '¿Y el primer aviso?'],
      [C, 'Ese lo tiré.'],
      [S, '¿Y me lo pensabas contar cuando viniera la grúa?'],
      [C, 'Pensaba contártelo cuando supiera qué hacer. Y ya lo sé. Lo vendo antes de que me lo quiten, pago lo que pueda y se acabó. Un barco es un barco.'],
      [S, 'Ese no. Ese se llama como mamá.'],
      [C, '¿Te crees que no sé cómo se llama? Lo pagó tu madre fregando portales. Lo sé mejor que tú.'],
      [C, 'Toma. Por si hoy te llaman.'],
      [S, 'Me van a llamar.'],
      [C, 'Claro que sí.'],
      [S, 'No lo digas así.'],
      [C, '¿Así cómo?'],
      [S, 'Como cuando me decías que el perro se había ido a vivir al campo.'],
      [C, 'Le cuesta la segunda. No la fuerces. Y no corras, que llegas igual.']
    ],
    fail: ['vehicleDestroyed'],
    steps: [
      {id: 'furgo', type: 'steal', spawnAt: 200, text: 'Coge la furgoneta de tu padre', vehicle: {kind: 'van', paint: 0x8fa9b8, x: -165, z: 2478, a: 0, loose: true}},
      {id: 'puerto', type: 'drive', x: -48, z: -315, r: 42, limit: 400, text: 'Llega al puerto antes de las seis', chat: [
        [5, [[S, 'Segunda. Venga, bonita, segunda. No te fuerzo.']]],
        [20, [[C, 'Saúl. El intermitente de la izquierda no va. Saca la mano.'], [S, 'Son las cinco de la mañana, papá. No hay nadie.'], [C, 'Pues la sacas para nadie.']]],
        [55, [['Radio', 'Buenos días, Algeciras. Poniente flojo en el Estrecho, y mar de fondo hasta el mediodía.'], [S, 'Hasta la una y media.']]],
        [95, [[S, 'Dieciocho mil cuatrocientos. Entre treinta y dos días.']]],
        [130, [[S, 'Que hoy me llame. Hoy. Aunque sea para barrer.']]]
      ]},
      {id: 'lista', type: 'lista', x: -48, z: -315, r: 9, crew: 27, out: [-24, -352], text: 'Escucha la lista', calls: [
        {say: [[T, 'Buenos días. No empujéis, que no repito ningún nombre.']]},
        {go: 3, say: [[T, 'Grúa dos: Montero, Vela y Santi el Rubio.'], ['Hombre', 'Montero, tercera vez esta semana. ¿A quién le llevas tú jamones?']]},
        {go: 3, say: [[T, 'Grúa cuatro: los dos Ortega y Paqui.']]},
        {go: 3, say: [[T, 'Trincaje: Lolo, Andrés y Benítez. Benítez, esas botas no son de seguridad.'], ['Hombre', 'Son de su cuñado.']]},
        {go: 3, say: [[T, 'Y para la campa: Romero, Cárdenas y Quique. Ya está. No hay más hoja.'], [S, 'Le ha dado la vuelta a la hoja. Por si acaso.']]}
      ]},
      {id: 'toni', type: 'talk', text: 'Habla con Toñi', say: [
        [T, 'Saúl, no me mires con esa cara, que la lista no la hago yo.'],
        [S, 'La lees tú.'],
        [T, 'La leo yo, y te juro que cada mañana empiezo por el final a ver si estás. Doce puestos. Había cuarenta y uno.'],
        [S, 'Llevo cuatro años viniendo.'],
        [T, 'Ya lo sé. Desde que tenías granos.'],
        [S, 'Me hace falta de verdad. No es para mí. Es por el barco.'],
        [T, '¿Tan mal está tu padre?'],
        [S, 'Tenemos un mes.'],
        [T, 'Madre mía. Mira, en diciembre se jubilan dos. Te tengo apuntado el primero. Si aguantas hasta diciembre…'],
        [S, 'El barco no aguanta hasta diciembre.'],
        [T, 'Pues ve al mercado y pregunta por Paco, el de la fruta. Dile que vas de mi parte. No es gran cosa, pero paga en el día.']
      ]},
      {id: 'trabajos', type: 'jobs', save: true, hour: 8.6, text: 'Haz los trabajos del día en el orden que quieras: mercado, Plaza Alta y avenida',
        say: [[S, 'Paco en el mercado, los folletos de la peluquería y lo del frigorífico. Hoy cobro tres veces.']], jobs: [
          {x: -479, z: 82, r: 5, name: 'El mercado', cash: 15, done: [['Tendero', 'Quince, y un melón que está para hoy. Dile a Toñi que ahora me debe una.']], steps: [
            {type: 'carry', x: -470, z: 118, r: 4, tag: 'fruta', text: 'Lleva las cajas de fruta al otro puesto sin correr',
              say: [[S, '¿Paco? Vengo de parte de Toñi.'], ['Tendero', '¿De Toñi? Entonces sabes madrugar. Esas cajas, al puesto de mi hermana. Y no me corras, que ruedan.']], oops: [['Tendero', '¡La sandía! Esa me la cobro en saliva.'], ['Tendero', 'Otra al suelo. Tranquilo, hijo, que tengo un cerdo contentísimo.']]},
            {type: 'goto', on: 'foot', x: -479, z: 82, r: 4, text: 'Vuelve a por las que quedan', say: [['Señora', '¿Tú eres nuevo? El anterior las tiraba en la puerta. Déjalas ahí, corazón.']]},
            {type: 'carry', x: -470, z: 118, r: 4, tag: 'fruta', text: 'Lleva las últimas cajas',
              say: [['Tendero', 'Estas son las gordas. Se cogen con las piernas, no con los riñones. Mira los míos.']], oops: [['Tendero', '¡Que eso son mangos! ¡Que valen más que tú y que yo!'], ['Tendero', 'Déjalo, que ya hago yo macedonia.']]}
          ]},
          {x: -634, z: -170, r: 6, name: 'Los folletos', cash: 8, done: [['Señora', 'Ocho euros. Y si te quieres cortar esos rizos, te hago precio.']], steps: [
            {type: 'hand', count: 8, text: 'Reparte los folletos de la peluquería a quien pase', say: [['Señora', 'Toma, ocho folletos. A las señoras, no; esas ya vienen. Tú, a los que llevan gorra.'], [S, 'A los que llevan gorra. Vale.']], told: [
              ['Hombre', '¿Peluquería? Me quedan nueve pelos, y los tengo con nombre.'], ['Mujer', 'Si es gratis, sí. Si no, también, que me hace falta para apuntar.'], ['Abuelo', 'Ahí me pelaba yo en el sesenta y ocho. Con otra señora, claro.'], ['Chaval', '¿Hacen degradado?'],
              ['Mujer', 'Gracias. El tercero de hoy.'], ['Hombre', 'Dámelo, que calzo la mesa.'], ['Abuelo', '¿Y esto a ti te da para comer, hijo?'], ['Chaval', 'Se lo doy a mi hermano. A ver si pilla la indirecta.']]}
          ]},
          {x: -529, z: -255, r: 5, name: 'El frigorífico', cash: 20, done: [['Abuelo', 'Veinte euros. Y un vaso de agua, que estás blanco como el aparato.']], steps: [
            {type: 'llevar', what: 'nevera', car: true, verb: 'Meterlo en la furgoneta', text: 'Lleva el frigorífico a la furgoneta',
              say: [['Hombre', 'Ese. Va de pie, siempre de pie. Si lo tumbas, se le sube el gas y no enfría ni un saludo.'], [S, '¿Adónde va?'], ['Hombre', 'A Getares. Un cuarto. Y antes de que me lo preguntes: no, no hay ascensor.']], oops: [['Hombre', '¡Que va con ruedas, hijo, no con motor!'], [S, 'Quieto. Quieto ahí.']]},
            {type: 'fragil', x: -529, z: 3637, r: 11, name: 'El frigorífico', text: 'Lleva el frigorífico a Getares sin que se caiga', lose: 'El frigorífico ha llegado en tres piezas',
              say: [[S, 'De pie. Siempre de pie. Curvas de señora mayor.']], warn: [[S, 'Lo oigo bailar ahí atrás.'], [S, 'Tranquilo, tranquilo, que ya enderezo.'], [S, 'Esa la he cogido como mi padre las cuestas.']],
              fall: [[S, 'Ya está. Ya se ha tumbado.'], [S, 'Otra vez. Como lo vea el de la tienda, me cobra él a mí.']], up: [[S, 'Arriba. No le ha pasado nada. A ti no te ha pasado nada.']],
              chat: [[30, [[N, '¿Dónde andas? He visto pasar la furgoneta de tu padre a quince por hora.'], [S, 'Llevo un frigorífico de pie.'], [N, 'Pues salúdalo de mi parte.']]], [75, [[S, 'Quince más ocho más veinte. Cuarenta y tres. Entre dieciocho mil cuatrocientos.'], [S, 'Mejor no divido.']]]]},
            {type: 'llevar', what: 'nevera', x: -528, z: 3632.4, r: 3.2, verb: 'Entrar en el portal', text: 'Llévalo hasta el portal', say: [['Abuelo', '¡Eh! ¡Aquí arriba! ¡El cuarto! ¡El de la persiana rota!']], oops: [['Abuelo', '¡Que lo quiero entero!'], [S, 'Por poco.']]},
            {type: 'escalera', what: 'nevera', x: -528, z: 3632.4, floors: 4, text: 'Sube el frigorífico al cuarto', say: [[S, 'Un tramo, respirar. Un tramo, respirar.']], slip: [[S, '¡Que se va! ¡Que se va!'], ['Señora', '¡La pared, que está pintada de mayo!'], [S, 'Uno para atrás. Muy bien, Saúl.']], floor: [
              [['Señora', '¿Eso es para Manolo? Ya era hora. Lleva desde julio con la leche en el balcón.']], [[S, 'Dos. La mitad. Esto está hecho.']], [['Chaval', 'Te ayudaría, pero tengo un examen.'], [S, 'Suerte.']], [['Abuelo', 'Pasa, pasa. Ahí, donde la mancha del otro.']]]}
          ]}
        ]},
      {id: 'noche', type: 'cut', title: 'Anochece', below: 'Llano Amarillo', hour: 20.45, x: -371.5, z: -391, a: PI / 2}
    ],
    cast: [
      {who: T, x: -48, z: -315, a: PI, from: 'puerto', to: 'toni'},
      {who: 'Tendero', x: -480.4, z: 80.6, a: PI * .6, from: 'trabajos'},
      {who: 'Señora', x: -636, z: -171, a: PI / 2, from: 'trabajos'},
      {who: 'Hombre', x: -530.6, z: -254, a: PI / 2, from: 'trabajos'}
    ],
    outro: [
      [N, 'Si las cuentas otra vez no salen más.'],
      [S, 'Cuarenta y tres. He probado también al revés.'],
      [N, 'Échate a un lado.'],
      [N, 'Me ha llamado mi madre. Se lo ha dicho tu padre a ella, porque decírtelo a ti ha debido de parecerle muy directo.'],
      [S, 'Me he enterado por un sobre.'],
      [N, 'Son iguales los dos. ¿Cuánto es?'],
      [S, 'Dieciocho mil cuatrocientos.'],
      [N, 'Yo tengo dos mil en el banco y debo tres.'],
      [S, 'No te estoy pidiendo nada.'],
      [N, 'Ya lo sé, por eso te lo digo. Lo que sí tengo es faena. Mañana me hacen falta cuatro manos y tengo dos. Sesenta euros y comes en casa.'],
      [S, '¿De qué?'],
      [N, 'De mojarte. ¿Todavía apuntas eso?'],
      [S, 'Todos los días.'],
      [N, '¿Y qué dice hoy?'],
      [S, 'Poniente flojo. Mañana, por la tarde, levante.'],
      [N, 'La radio ha dicho que no.'],
      [S, 'La radio no la apunta.']
    ],
    sets: []
  },
  {
    id: 'H02', title: 'El motor de la lona', player: 'saul', giver: N, via: 'persona',
    start: SITIOS.taller, hour: 9, weather: 'poniente', rate: .1,
    hail: [[N, 'Saúl, que son las nueve y estoy debajo de un barco. Vente al taller, y tráete bañador.'], [S, 'Voy. ¿Agua fría?'], [N, 'Agua gratis.']],
    intro: [
      [N, 'Pásame la del trece.'],
      [S, '¿Esta?'],
      [N, 'Esa es una del quince.'],
      [S, 'Pone trece.'],
      [N, 'Pues te estaba probando. A ver. El temporal del viernes le soltó a tu padre la boya de las redes. Está en Getares, a cien metros de la orilla. Si la pierde, son cuatrocientos euros más que no tiene. Yo te llevo en la lancha, tú buceas, sueltas el cabo y lo traemos.'],
      [S, '¿Y por qué no va él?'],
      [N, 'Porque no puede con la espalda. Y porque no te lo va a decir. Otra vez os habláis por mí. Me voy a poner un quiosco.'],
      [N, 'Ahí no.'],
      [S, 'Perdona. No me he dado cuenta.'],
      [N, 'No pasa nada.'],
      [S, 'Es el del barco. El de esa noche.'],
      [N, 'Tu padre me dijo que lo tirara.'],
      [S, '¿Y por qué no lo has tirado?'],
      [N, 'Porque pesa ochenta kilos.'],
      [S, 'Nere.'],
      [N, 'Fue el primero que monté yo sola. Tenía diecinueve años. Se lo enseñé a tu hermano arrancado, ahí mismo, y me dijo que sonaba como una moto. Estaba tan contento que fue a comprar cervezas. Tres días después salió con él. No lo he abierto nunca. Ya está. Coge las gafas.']
    ],
    fail: [],
    buoy: {x: -170, z: 3600, to: 'recoger'}, tow: {what: 'buoy', from: 'vuelta', to: 'vuelta'},
    steps: [
      {id: 'sube', type: 'embarcar', boat: [-120, 1230], text: 'Sube a la lancha con Nerea', say: [[N, 'La lancha está en el pantalán. Llévala tú, que a mí me hacen falta las manos para señalar.']]},
      {id: 'aprende', type: 'gates', save: true, boat: [-120, 1230], board: 'Vuelve a la lancha', text: 'Lleva la lancha entre las balizas',
        say: [[N, 'Esto es como la furgoneta de tu padre, pero sin freno. Suelta gas antes, no cuando ya la tienes encima.']], spots: [
          {x: -20, z: 1204, r: 16, say: [[N, 'Despacito aquí dentro, que hay gente durmiendo. Bien. Ahora, al hueco entre las dos piedras.']]},
          {x: 200, z: 1204, r: 18, say: [[N, 'Gira antes de lo que crees. El culo va por su cuenta.'], [S, '¿El de la lancha?'], [N, 'El de la lancha, Saúl.']]},
          {x: 290, z: 1260, r: 18, say: [[N, 'Eso es. Y ahora por la bocana, por el medio.']]},
          {x: 445, z: 1246, r: 22, say: [[N, 'Ya estás fuera. Ahora sí: dale.'], [S, '¿Cuánto?'], [N, 'Hasta que me calle.']]},
          {x: 600, z: 1830, r: 32, say: [[N, 'Coge la ola con la proa, un poco de lado. De frente te parte la espalda, y ya tenemos a uno.']]},
          {x: 800, z: 2560, r: 34, say: [[S, '¿Y tú dónde aprendiste?'], [N, 'Con tu hermano. Me dejó el timón a los quince y se echó a dormir. Se lo hizo, eh. Tenía un ojo abierto.']]},
          {x: 560, z: 2960, r: 34, say: [[N, 'Pasada la punta ya es Getares. Busca una cosa naranja que no sea una señora.']]}
        ]},
      {id: 'agua', type: 'tirarse', x: -160, z: 3591, r: 26, who: N, away: [[-60, 3560], [260, 3380], [760, 3060], [900, 2700]], v: 15, text: 'Acércate a la boya de tu padre',
        chat: [[4, [[N, 'Allí. La naranja. Tu padre la pintó con lo que sobró de la barandilla.']]], [14, [[N, 'Yo te dejo en el agua y me voy detrás de la punta a probar el motor, que hace un ruido que no me gusta.'], [S, '¿Y si me pasa algo?'], [N, 'Pues gritas. Pero gritas flojo, que hay bañistas.']]]]},
      {id: 'cabo', type: 'fondo', save: true, x: -170, z: 3600, r: 2.4, times: 3, verb: 'Soltar una vuelta del cabo', doing: 'Soltando la vuelta…', text: 'Bucea junto a la boya: abajo está el cabo de tu padre',
        say: [[N, '¡Veinte minutos! ¡Y no me traigas un pulpo!'], [S, 'Coger aire arriba. Soltarlo abajo, despacio. Una vuelta cada vez.']], done: [
          [[S, 'Una. Cómo aprieta este hombre.']], [[S, 'Dos. Esto lo ató de mal humor.']], [[S, 'Y tres. Suelto.']]]},
      {id: 'bidon', type: 'fondo', x: -168, z: 3600.8, r: 2.2, times: 1, verb: 'Mirar qué es', doing: 'Mirando el bidón…', text: 'Hay otra cosa atada al cabo: mírala de cerca',
        say: [[S, 'Aquí hay otro nudo. Este no es suyo.']], done: [[[S, 'Un bidón. Precintado. Mi padre no ha precintado nada en su vida.']]]},
      {id: 'esconder', type: 'esconder', save: true, rock: [-184, 3613], come: [[170, 3440], [20, 3560], [-160, 3596]], leave: [[-60, 3680], [300, 3700], [900, 3600]], crew: ['GrilloMar', 'Peón2', 'Peón3'], stay: 26, text: 'Viene otra lancha',
        air: [[S, 'Un motor. Ese no es el de Nerea.'], [S, 'Vienen derechos aquí. La roca.']], take: [['Hombre', '¡Arriba con él! ¡Y sin arañarlo!']]},
      {id: 'grillo', type: 'talk', text: 'Mira quién la lleva', say: []},
      {id: 'recoger', type: 'recoger', from: [50, 3540], who: N, text: 'Espera a que Nerea vuelva a por ti', say: [[S, 'No. No, no, no. Tú no.']]},
      {id: 'vuelta', type: 'gates', boat: [-170, 3600], board: 'Vuelve a la lancha', text: 'Saca la lancha de Getares con la boya a remolque', say: [
        [N, 'Vienes blanco. ¿Está fría?'], [S, 'Un poco.'], [N, 'Me he cruzado con una lancha que iba como si le debieran dinero. ¿La has visto?'], [S, 'De lejos. Vámonos, Nere.']], spots: [
          {x: 60, z: 3470, r: 30, say: [[N, 'Suave, que llevamos la boya detrás y tu padre la quiere con el mismo color.']]},
          {x: 420, z: 3110, r: 34, say: [[N, 'Estás muy callado.'], [S, 'Estoy conduciendo.'], [N, 'Has venido todo el camino hablando y conduciendo.']]}
        ]},
      {id: 'tarde', type: 'cut', title: 'Al atardecer', below: 'Muelle de El Saladillo', hour: 20.1, x: -134.4, z: 1188, a: PI / 2}
    ],
    cast: [
      {who: N, x: -106, z: 1234.6, a: -PI / 2, from: 'sube'},
      {who: N, ride: true, from: 'aprende', to: 'agua'},
      {who: N, ride: true, from: 'vuelta'}
    ],
    outro: [
      [C, 'Está entero. Está entero, mira. ¿Tú sabes lo que es esto?'],
      [S, 'Cuatrocientos euros.'],
      [C, 'Es un mes. Gracias, hijo.'],
      [S, 'Papá, ¿a ti te suena que alguien use tu boya para dejar cosas?'],
      [C, '¿Qué cosas?'],
      [S, 'Un bidón. Se lo han llevado delante de mí.'],
      [C, '¿Te han visto?'],
      [S, 'No.'],
      [C, 'Pues tú tampoco has visto nada. Mañana la cambio de sitio.'],
      [S, 'Pero ¿quién…?'],
      [C, 'Que mañana la cambio de sitio, Saúl.'],
      [N, '¿Quién era?'],
      [S, 'No lo sé. Estaba lejos.']
    ],
    reward: {cash: 60}, sets: []
  },
  {
    id: 'H03', title: 'Mirar', player: 'saul', giver: G, via: 'persona',
    start: {x: -1291, z: 1582.5, r: 7, place: 'La Piñera'}, hour: 12, weather: 'despejado', rate: .1,
    hail: [['Radio', 'Y pedimos disculpas a los oyentes: el levante del martes se nos adelantó unas horas.'], [S, 'Unas horas, dice. A ver qué dice Grillo del martes. Estará en La Piñera, desayunando. Siempre está desayunando.']],
    intro: [
      [G, '¡Hombre! El desaparecido. Coge, que están recién hechos de esta mañana.'],
      [S, 'Son las doce.'],
      [G, 'Por eso digo de esta mañana.'],
      [S, '¿Qué hacías el martes en Getares?'],
      [G, '¿El martes? El martes estuve en mi casa. Con mi madre. Pregúntale.'],
      [S, 'Llevabas la camiseta de la chirigota.'],
      [G, '¿Dónde estabas tú?'],
      [S, 'Debajo.'],
      [G, '¿Debajo de qué?'],
      [S, 'Del agua, Grillo. Es la boya de mi padre.'],
      [G, '¡No! Te lo juro por mi madre que no lo sabía. A mí me dicen: ve a la boya naranja. ¡Son todas naranjas!'],
      [S, '¿Quién te lo dice?'],
      [G, 'Una gente. A ver, no me mires así, que no soy un asesino. Llevo y traigo. No pregunto. Me dan ciento cincuenta. ¿Sabes cuánto me daban en el almacén? Treinta y ocho, y me descontaban los guantes.'],
      [S, '¿Y si te cogen?'],
      [G, 'Si me cogen, me cogen con guantes. Escúchame. Ya sé lo del barco. Lo sabe todo el barrio.'],
      [S, 'Genial.'],
      [G, 'Yo te conozco, tú para lo de la lancha no vales, que te pones serio y se te nota todo. Pero hay otra cosa que es mirar. Te subes a una azotea, y si ves pasar un coche de los que tú y yo sabemos, llamas y lo dices. Ya está. No tocas nada. No llevas nada. Ochenta euros por una tarde al sol.'],
      [S, 'Por mirar.'],
      [G, '¡Que tú eso lo haces gratis! Llevas toda la vida mirando. En el recreo mirabas las nubes, te daban balonazos y seguías mirando.'],
      [S, 'Una tarde.'],
      [G, 'Una tarde. Y si no te gusta, te vienes conmigo a lo de la hamburguesa.'],
      [S, '¿Qué hamburguesa?'],
      [G, '¿Cómo que qué hamburguesa? ¡Mi furgoneta! «El Grillo». Con el muñeco en la puerta, y el muñeco con un gorro. Te lo he contado veinte veces. Eso sí que no lo apuntas en la libreta.']
    ],
    fail: [],
    cielo: [['ir', {}], ['tarde', {nube: .75, giro: .4}], ['senales', {nube: .95, giro: 1}], ['viento', {nube: 1, giro: 2}]],
    barcos: [{kind: 'semirrigida', x: -128.1, z: 1150, a: PI, paint: 0x23272b, from: 'bajar', to: 'viento'}],
    atrezo: [
      {que: 'sombrilla', x: -138.4, z: 1159.6, from: 'bajar', to: 'espera'}, {que: 'mesita', x: -138.4, z: 1160.4, from: 'bajar', to: 'coche'},
      {que: 'sombrilla', x: -139.2, z: 1166, from: 'bajar', to: 'espera'}, {que: 'mesita', x: -139.2, z: 1166.8, from: 'bajar', to: 'coche'},
      {que: 'sombrilla', x: -139.4, z: 1172, from: 'bajar', to: 'espera'}, {que: 'jerry', x: -131.8, z: 1148, a: .6, from: 'bajar', to: 'espera'}
    ],
    steps: [
      {id: 'ir', type: 'goto', on: 'any', x: -512, z: -112, r: 11, text: 'Lleva a Grillo a la avenida Virgen del Carmen', say: [[G, 'Conduce tú, que yo tengo las manos de azúcar.']], chat: [
        [9, [[G, 'Lo de la hamburguesa va en serio, eh. Tengo hasta la salsa. No te digo de qué es.'], [S, 'De mayonesa.'], [G, '¡Quién te lo ha dicho!']]],
        [34, [[G, 'Mira: verde guardia, azul oscuro nacional. Esos me los cantas. El municipal, no. Ese va a poner multas, el hombre, que también tiene que comer.']]],
        [62, [[S, '¿Y qué lleva la lancha?'], [G, 'La carga.'], [S, '¿Qué carga?'], [G, 'La que cargan. Saúl, tú pregúntame de fútbol.']]],
        [95, [[G, 'Y en la furgoneta, el muñeco baila. Con un motorcito. Eso no te lo había contado.'], [S, 'Eso también me lo habías contado.']]]
      ]},
      {type: 'cut', title: 'Mediodía', below: 'Cuatro plantas por la escalera del portal', hour: 12.8, x: -533, z: -141, y: 16.2, a: PI / 2},
      {id: 'turno1', type: 'watch', save: true, lentes: true, text: 'Avisa solo de la Policía Nacional y la Guardia Civil (prismáticos: botón derecho o L)', verb: 'Llamar a Grillo', minY: 16.2, reach: 95, every: 7.5, path: [[-507, -390], [-484, 90]], law: ['nacional', 'guardia'],
        say: [[G, 'Yo te espero en el teléfono, que en las azoteas me mareo. Azul oscuro y verde. Lo demás, como si fueran palomas.']],
        cars: ['taxi', 'nacional', 'saloon', 'police', 'guardia', 'delivery', 'nacional'],
        right: [[G, 'Azul, sí. Apuntado. Qué ojo, primo.'], [G, 'Ese era. Ya se lo digo a estos.'], [G, 'Oído. ¿Ves como no es tan difícil? Es como ver la tele.']],
        wrong: [[G, 'Eso no es nada, Saúl. Que me has asustado al de la lancha.'], [G, 'Ese es un señor que va a por el pan.']],
        local: [G, 'Ese es municipal. Va a por un vado. Déjalo vivir.'],
        missed: [[G, 'Me dicen que ha pasado uno. ¿Estabas mirando para arriba?'], [G, 'Saúl, primo, el coche. La nube luego.']]},
      {id: 'tarde', type: 'watch', save: true, lentes: true, hour: 16.4, text: 'La tarde: vienen más seguidos. Avisa solo de la Nacional y la Guardia Civil', verb: 'Llamar a Grillo', minY: 16.2, reach: 95, every: 6.5, speed: 14, path: [[-507, -390], [-484, 90]], paths: [[-484, 90], [-507, -390]], law: ['nacional', 'guardia'],
        say: [[S, 'Las cuatro y pico. Qué raro está el Peñón.'], [G, '¿El Peñón es azul oscuro? No. Pues no me lo cantes.']],
        cars: ['guardia', 'taxi', 'nacional', 'delivery', 'police', 'guardia'],
        right: [[G, 'Bien visto. Ese llevaba prisa.'], [G, 'Vale, vale. Se lo digo.'], [G, 'Otro. Hoy están todos de paseo.']], wrong: [[G, 'Una ambulancia no, hombre. Esas las queremos.'], [G, 'Frío, frío.']],
        local: [G, 'Municipal otra vez. Es el mismo. Es que no encuentra sitio.'], missed: [[G, '¿Y ese que acaba de pasar? ¿Era de adorno?'], [G, 'Que se te ha ido el santo a la nube.']]},
      {id: 'senales', type: 'mirar', save: true, lentes: true, x: -533, z: -141, r: 14, minY: 16.2, hour: 17.3, text: 'Algo no cuadra. Mira con los prismáticos lo que mirarías para la libreta', back: 'Vuelve a la azotea', say: [[S, 'Ya no pasa nadie. Y ahí hay algo que no me gusta.']], list: [
        {at: 'nube', name: 'la cima del Peñón, al este', doing: 'Mira la nube', wide: .07, say: [[S, 'Se ha agarrado. No pasa por encima: se queda. Como un perro en una puerta.']]},
        {at: 'bandera', name: 'la bandera del Llano, al noreste', doing: 'Mira la bandera', wide: .06, say: [[S, 'La bandera da vueltas. Eso es que se están peleando arriba, y el que gana entra.']]},
        {at: [-60, 3, -160], name: 'el agua del puerto, detrás del Llano', doing: 'Mira el agua', wide: .12, say: [[S, 'Y el agua, lisa. Lisa del todo. El dieciséis de septiembre de hace tres años, igual. A las ocho y cinco.'], [S, 'Grillo sale esta tarde.']]}
      ]},
      {id: 'azotea', type: 'talk', hour: 18.4, text: 'Habla con Grillo', say: [
        [S, '¿A qué hora sales?'],
        [G, 'A las siete. Es ir y volver.'],
        [S, 'No salgas.'],
        [G, 'No empieces.'],
        [S, 'Mira el Peñón. A las ocho tienes aquí un levante que no vas a poder ni atracar.'],
        [G, 'Está el mar como un plato, Saúl. Hay señoras nadando.'],
        [S, 'A las ocho.'],
        [G, '¿Y qué les digo yo a estos? ¿Que mi amigo ha visto una nube?'],
        [S, 'Diles que se ha roto el motor. Diles lo que quieras. Pero no te subas.'],
        [G, 'Como a las ocho haya señoras nadando, te mato.']
      ]},
      {id: 'bajar', type: 'cut', title: 'Las seis y media', below: 'Salen a las siete', hour: 18.5, x: -512, z: -112},
      {id: 'muelle', type: 'goto', on: 'any', save: true, x: -147, z: 1176, r: 12, limit: 270, text: 'Cruza la ciudad con Grillo hasta el muelle de El Saladillo antes de las siete', say: [[G, 'Yo les he dicho que voy. Que voy ya. Que estoy yendo. Corre, pero que no parezca que corremos.']], chat: [
        [10, [[G, 'Si no voy yo, salen ellos dos. ¿Eso lo has pensado?'], [S, 'Lo estoy pensando.'], [G, 'Pues piénsalo en tercera.']]],
        [30, [[S, '¿Tú sabes algo de motores?'], [G, 'Que hacen ruido.'], [S, 'El tubo de la gasolina va a presión. Si se afloja, aquello tose y se para. No se rompe nada.'], [G, 'Eso te lo ha enseñado Nerea.'], [S, 'Eso se lo he visto hacer a Nerea.']]],
        [58, [[G, 'Yo los entretengo. Es lo único que sé hacer, entretener.'], [S, 'Y las hamburguesas.'], [G, 'Y las hamburguesas. Gracias.']]]
      ]},
      {id: 'manguito', type: 'manguito', save: true, x: -131.7, z: 1145.6, r: 2.2, times: 4, verb: 'Aflojar el manguito', text: 'Acércate a los motores de la lancha mientras Grillo los entretiene', say: [[G, 'Tú, por detrás. Yo, a hacer el tonto. Cada uno a lo suyo.']], jokes: [
          [[G, '¡Buenas! Que traigo hielo. Bueno, no lo traigo. Pero he pensado en vosotros.']],
          [[G, 'Entra uno en una gasolinera y dice: lleno. Y el otro: ya lo veo.']],
          [[G, 'Mi madre me ha puesto tortilla para el viaje. ¿Quién quiere tortilla? Es de ayer, pero de ayer por la noche.']],
          [[G, '¿Os he contado lo del muñeco? Pues baila. Con un motorcito.']],
          [[G, '¡Mira, un delfín! No, espera. Una bolsa.']]
        ], look: [['El de la lancha', '¿Qué suena ahí?'], ['El de la lancha', 'Voy a mirar la lancha.'], ['El de la lancha', 'Calla un momento, Grillo.']], done: [[S, 'Suelto. No se nota nada. Me voy.']]},
      {id: 'espera', type: 'goto', on: 'foot', x: -139.5, z: 1163, r: 4, text: 'Vuelve con Grillo como si vinieras de otro sitio', say: [['El de la lancha', 'Venga, que nos vamos. ¿Y este?'], [G, 'Este es Saúl, que entiende mucho. Dale, dale al contacto.'], ['El de la lancha', '¿Qué le pasa ahora a esto? Si iba como un reloj.'], [G, 'Pues hoy es un reloj parado. Qué lástima. Con las ganas que tenía yo.']]},
      {id: 'viento0', type: 'cut', title: 'Las ocho y cinco', below: 'La lancha sigue en el muelle', hour: 20.08, x: -134.6, z: 1160, a: PI / 2},
      {id: 'viento', type: 'talk', text: 'Mira el agua', say: [
        ['El de la lancha', 'Oye, fenómeno. ¿Esto es el temporal?'],
        [G, 'Dale cinco minutos, hombre. Vendrá con el tráfico.'],
        ['El de la lancha', 'Nos coge en medio.'],
        [G, 'Saúl. Que me iba a subir.']
      ]},
      {id: 'coche', type: 'enter', weather: 'levante', gale: .5, text: 'Métete en un coche con Grillo, que no se puede estar aquí', say: [[G, 'Invito yo. A un bocadillo. A dos. A lo que quieras.'], [S, 'Vamos al coche, que nos tira.']]}
    ],
    cast: [
      {who: G, ride: true, from: 'ir'}, {who: G, ride: true, from: 'muelle'},
      {who: G, x: -138.6, z: 1157.4, a: .3, from: 'manguito', to: 'espera'}, {who: 'El de la lancha', x: -137.2, z: 1159, a: -1.2, from: 'muelle', to: 'espera'}, {who: 'Peón3', x: -140, z: 1159.4, a: 1.2, from: 'muelle', to: 'espera'},
      {who: G, x: -136, z: 1161, a: PI / 2, follow: true, from: 'coche'}
    ],
    outro: [
      [G, '¿Desde cuándo sabes hacer eso?'],
      [S, 'Desde siempre. No sé.'],
      [G, 'Desde lo de Dani.'],
      [G, 'Sí… Sí, soy yo… No, el motor estaba bien, es que… Es mi jefe. El jefe de mi jefe. Quiere saber quién es el de la nube.']
    ],
    reward: {cash: 80}, sets: []
  },
  {
    id: 'H04', title: 'El parte', player: 'saul', giver: CH, via: 'persona',
    start: {x: 8190, z: -4000, r: 8, place: 'La Línea'}, hour: 16, weather: 'despejado', rate: .1,
    hail: [[G, 'Saúl. El jefe de mi jefe, que te quiere ver. A las cuatro, en La Línea, en una relojería.'], [S, '¿En una relojería?'], [G, 'Tú llega puntual. Ni antes ni después. Y no toques nada, que allí todo hace tictac.']],
    intro: [
      [CH, 'Las cuatro. Siéntate, que en un minuto estoy contigo.'],
      [S, '¿Esto también es un reloj?'],
      [CH, 'Eso es una llave. De un barco que tuve.'],
      [S, '¿Lo vendió?'],
      [CH, 'Se me perdió. Bueno. Así que tú eres el de la nube.'],
      [S, 'Me dijo Grillo que quería verme.'],
      [CH, 'Quería ver si venías a la hora. La gente que sabe mucho suele llegar tarde. ¿Un café?'],
      [S, 'No, gracias.'],
      [CH, 'Cógelo, que es bueno. El otro día me ahorraste dos hombres y una lancha. Un café es lo mínimo. ¿Cómo lo haces?'],
      [S, 'Miro.'],
      [CH, 'Todos miramos.'],
      [S, 'Hay una nube que se pone en el Peñón. Pero la nube sola no vale, hay que ver la bandera del Llano, y cómo huele el agua en Getares. Y luego está lo que pasó otros años el mismo día. Lo tengo apuntado.'],
      [CH, '¿Apuntado dónde?'],
      [CH, 'Esto son años.'],
      [S, 'Once. Casi todos los días.'],
      [CH, 'Aquí la letra es de niño.'],
      [S, 'Es que era un niño.'],
      [CH, '¿Y qué niño hace esto, en vez de jugar a la pelota?'],
      [S, 'Mi hermano salió una noche y le entró el levante. Yo pensaba que si alguien lo hubiera sabido… Nada. Cosas de crío.'],
      [CH, '¿Cómo te llamas? Grillo te llama de seis maneras.'],
      [S, 'Saúl. Saúl Barea.'],
      [CH, '¿De los Barea del Remedios?'],
      [S, '¿Conoce a mi padre?'],
      [CH, 'De vista. Le compré pescado alguna vez. Mira, Saúl. Yo tengo gente en el agua. La radio me dice una cosa, el teléfono me dice otra y la gente se me moja. Si tú eres capaz de decirme a qué hora entra el viento, con los minutos, te pago mejor que a los que lo cruzan. Hoy. A ver si fue suerte.'],
      [S, '¿Y si fallo?'],
      [CH, 'Si fallas, te has tomado un café.']
    ],
    fail: [],
    cielo: [['vuelta', {nube: .85, giro: 1}], ['parte', {nube: 1, giro: 1}]],
    traer: {at: 'vuelta', x: -391, z: -397, a: 0},
    steps: [
      {id: 'vuelta', type: 'cut', title: 'De vuelta en Algeciras', below: 'Las cinco y cuarto', hour: 17.25, x: -386.5, z: -392, a: PI / 2},
      {id: 'senales', type: 'jobs', save: true, text: 'Reúne las tres señales del viento, en el orden que quieras', say: [[S, 'Agua, nube y bandera. En el orden que sea, pero las tres.']], jobs: [
        {x: -391, z: -397, r: 12, name: 'La bandera del Llano', steps: [
          {type: 'mirar', lentes: true, x: -391, z: -397, r: 60, text: 'Mira cómo se mueve la bandera (prismáticos: botón derecho o L)', back: 'Vuelve al Llano', say: [[S, 'A ver si se para en algún lado.']], list: [{at: 'bandera', name: 'la bandera, en lo alto del mástil', doing: 'Cuenta las vueltas', wide: .14, seconds: 9, say: [[S, 'Una vuelta. Otra. Y otra. No se para en ningún lado.'], [S, 'Si se parara, media hora más. Así, un minuto. Lo apunté con catorce años y no ha fallado.']]}]}
        ], done: [[S, 'Bandera: un minuto de propina.']]},
        {x: -290, z: 3612, r: 14, name: 'El agua en Getares', steps: [
          {type: 'visit', on: 'foot', text: 'Baja a la orilla y lee el agua', verb: 'Mirar el agua', seconds: 2.4, r: 2.6, say: [[S, 'La orilla de Getares, la de siempre. Aquí el agua no miente.']], spots: [
            {x: -235.8, z: 3580, verb: 'Mirar hasta la punta', doing: 'Mira hasta la punta', start: [[S, 'Lisa. Y al fondo, oscura, como si allí ya fuera de noche.']]},
            {x: -239, z: 3590, verb: 'Olerla', doing: 'Huele el agua', start: [[S, 'Alga y hierro. En junio puse: «huele a moneda». Pues hoy huele a moneda.']]},
            {x: -241, z: 3600, verb: 'Meter la mano', doing: 'Mete la mano en el agua', start: [[S, 'Fría. Ha cambiado por debajo. Con el agua así no ha entrado nunca antes de las ocho.']]}
          ]}
        ], done: [[S, 'Agua: después de las ocho, seguro.']]},
        {x: -2283, z: -810, r: 14, name: 'La nube, desde El Cobre', steps: [
          {type: 'mirar', lentes: true, x: -2283, z: -810, r: 26, text: 'Mira la nube del Peñón (prismáticos: botón derecho o L)', back: 'Vuelve al alto de El Cobre', say: [[S, 'Desde aquí arriba se ve entera. Y se ve lo que tapa.']], list: [{at: 'nube', name: 'la nube, al este, al otro lado de la bahía', doing: 'Mira qué parte de la cresta tapa', wide: .07, seconds: 5, say: [[S, 'La cresta entera. A las cinco y diez todavía se veían las antenas.'], [S, 'Desde que la tapa entera, tres horas justas. Cinco y diez, y tres.']]}]}
        ], done: [[S, 'Nube: tres horas desde las cinco y diez.']]}
      ], chat: [
        [25, [['Grillo', '¿Te ha dado café? A mí nunca me ha dado café.'], [S, 'Estoy trabajando, Grillo.'], ['Grillo', '¿Trabajando? ¡Si estás mirando una bandera!']]],
        [120, [[N, 'Dice tu madre que si cenas.'], [S, 'Dile que sí. Que tarde.'], [N, '¿Y dónde estás?'], [S, 'Mirando el agua.'], [N, 'Eso ya lo sabía, Saúl. Te preguntaba en qué playa.']]]
      ]},
      {id: 'parte', type: 'parte', save: true, hour: 19.2, text: 'Llama a Chano y dale la hora', title: '¿A qué hora entra el viento?', about: 'La libreta dice: con el agua así, nunca antes de las ocho. La nube tapó la cresta a las cinco y diez, y desde ahí son tres horas justas. Si la bandera se para, media hora más; si no se para, un minuto.', good: 2,
        say: [[CH, 'Dime, Saúl. Y con los minutos.']],
        options: [
          ['Las siete y cuarenta', [[S, 'Las siete y cuarenta.'], [CH, 'Las siete y cuarenta. Apuntado queda.']]],
          ['Las ocho en punto', [[S, 'Las ocho. En punto.'], [CH, 'En punto no llega nada en esta bahía. Pero apuntado queda.']]],
          ['Las ocho y once', [[S, 'Las ocho y once.'], [CH, 'Las ocho y once. No y diez, ni y cuarto.'], [S, 'Y once.'], [CH, 'Estoy en el faro de Punta Carnero. Ven, que esto hay que verlo de pie.']]],
          ['Las nueve menos veinte', [[S, 'Las nueve menos veinte.'], [CH, 'Las nueve menos veinte. Apuntado queda.']]]
        ], why: 'El viento no entró a esa hora. Te has tomado un café'},
      {id: 'faro', type: 'goto', on: 'any', save: true, hour: 19.35, x: 1212, z: 5856, r: 16, limit: 440, text: 'Llega al faro de Punta Carnero antes que el viento', say: [[S, 'Ocho y once. Lo he dicho. Ya está dicho.']], chat: [
        [22, [[S, '¿Y si la bandera era otra cosa? No. La bandera era la bandera.']]],
        [70, [[G, 'Me han dicho que le has dado una hora. ¡Con minutos! Yo a ese hombre no le doy ni los buenos días sin pensarlo.'], [S, 'No me pongas más nervioso.'], [G, 'No, si yo estoy tranquilo. Yo estoy en mi casa.']]],
        [150, [['Radio', 'Buenas tardes, bahía. Cielo despejado y mar en calma para toda la noche. Una noche estupenda para cenar fuera.'], [S, 'Para cenar fuera. Madre mía.']]],
        [230, [[S, 'Todavía no se mueve ni una hoja. Vale. Todavía no tiene que moverse.']]]
      ]},
      {id: 'murete', type: 'goto', on: 'foot', x: 1238, z: 5885, r: 4, limit: 150, text: 'Busca a Chano en el murete, detrás del faro', say: [[CH, 'Por aquí, Saúl. Deja el coche, que no se lo va a llevar el viento. Todavía.']]}
    ],
    cast: [{who: CH, x: 1246.2, z: 5887.7, a: 2.55, from: 'faro'}],
    outro: [
      [CH, 'Faltan dos minutos.'],
      [S, 'Ya.'],
      [CH, '¿Estás nervioso?'],
      [S, 'No.'],
      [CH, 'Llevas un rato haciéndole un nudo a la chaqueta.'],
      [S, 'Mi hermano me llamaba Cabo. Porque nunca me salía ninguno.'],
      [CH, '¿Lo echas de menos?'],
      [S, 'Tenía once años. A veces no sé si me acuerdo de él o de las fotos.'],
      [CH, '¡Las ocho y once! ¡La madre que te parió! ¡Las ocho y once!'],
      [S, 'Aquí hay mucho.'],
      [CH, 'Hay lo que vale. Tú nunca has cobrado lo que vales, por eso te parece mucho. Vete a casa, que te vas a quedar helado. Y mañana me llamas y me dices qué hace el viento. Todos los días, a las ocho. ¿Te viene bien?'],
      [S, 'Sí, señor.'],
      [CH, 'Chano. Don Chano, si te da vergüenza.']
    ],
    reward: {cash: 3000}, sets: []
  },
  {
    id: 'H05', title: 'Un plato más', player: 'saul', giver: E, via: 'llamada',
    start: {x: -162, z: 2500, r: 7, place: 'Casa de los Barea'}, hour: 12.2, weather: 'despejado', rate: .1,
    hail: [[E, 'Saúl, hijo, que hoy es domingo. Coméis todos en mi casa, y cuando digo todos es todos.'], [S, '¿Mi padre también?'], [E, 'Tu padre el primero. Tú coge el coche y me lo traes, que solo no viene.']],
    intro: [[E, 'Saúl, estoy en el mercado con el carro hasta arriba. Ven a por mí, que esto pesa más que tu primo Grillo.'], [S, 'Voy, Encarna.'], [S, 'Y papá en el barco. Un domingo. Con tres mil euros en el bolsillo y no se lo he dicho todavía.']],
    fail: [],
    traer: {at: 'noche', x: -161.6, z: 2494, a: 0},
    atrezo: [
      {que: 'puesto', x: -476.9, z: 99.6, a: 1.35, from: 'mercado', to: 'subir'}, {que: 'puesto', x: -473.4, z: 110.6, a: 1.35, from: 'mercado', to: 'subir'}, {que: 'puesto', x: -483.6, z: 78.4, a: 1.2, from: 'mercado', to: 'subir'}
    ],
    steps: [
      {id: 'mercado', type: 'goto', on: 'any', x: -470, z: 96, r: 15, text: 'Recoge a Encarna en el mercado Torroja', chat: [
        [18, [[N, 'Dice mi madre que traigas pan. Y que no traigas a Grillo.'], [S, 'Grillo ya está invitado.'], [N, 'Eso le he dicho yo. Dice que entonces dos de pan.']]],
        [58, [[S, 'Papá, esto es para el barco. No. Papá, he ganado esto. No. Papá, siéntate. Está sentado siempre.']]]
      ]},
      {id: 'compra', type: 'visit', on: 'foot', r: 2.6, seconds: 2, verb: 'Comprar', text: 'A Encarna le faltan tres cosas: cómpralas en los puestos', say: [[E, 'Ay, menos mal. Me faltan los tomates, el pan y unas gambas. Tres cosas, Saúl. No me traigas cuatro.']], spots: [
        {x: -475.2, z: 98, verb: 'Comprar los tomates', doing: 'Escoge los tomates', start: [['Tendero', '¿Maduros o para guardar?'], [S, 'Para Encarna.'], ['Tendero', 'Entonces los buenos.']]},
        {x: -471.8, z: 109.1, verb: 'Comprar el pan', doing: 'Pide el pan', start: [[S, 'Dos barras. No, tres, que viene Grillo.'], ['Señora', 'Pues cinco, hijo. A ese lo conozco.']]},
        {x: -482, z: 80, verb: 'Comprar las gambas', doing: 'Pesa las gambas', start: [['Hombre', '¿El hijo de Curro comprando pescado? Se está acabando el mundo.'], [S, 'Hoy es para comerlo, no para venderlo.']]}
      ]},
      {id: 'carro', type: 'llevar', own: true, what: 'carrito', text: 'Lleva el carro de Encarna al coche', verb: 'Meter la compra', say: [[E, 'Con cuidado, que debajo van los huevos. Siempre van debajo. No sé por qué lo hago.']], oops: [[E, '¡Los huevos, Saúl!'], [E, 'Que eso no es una moto.']]},
      {id: 'subir', type: 'board', who: [E], text: 'Que suba Encarna', say: [[E, 'Yo delante, que detrás me mareo. Y ahora, a por tu padre.']]},
      {id: 'muelle', type: 'goto', on: 'any', save: true, x: -153, z: 1000, r: 13, text: 'Ve con Encarna al muelle, a buscar a Curro', chat: [
        [6, [[E, '¿Tú comes? Te veo la cara de comer de lata.'], [S, 'Como.'], [E, 'De lata.']]],
        [24, [[E, 'Dani se subía ahí detrás y me cantaba. Fatal. Pero con unas ganas…'], [S, 'No sabía que cantaba.'], [E, 'Es que cantar, cantar, no cantaba.']]],
        [50, [[E, 'Tu padre va a decir que tiene que mirar la bomba. Tú no le discutas la bomba. La bomba es suya.'], [S, '¿Y qué le digo?'], [E, 'Lo que sea verdad. Con ese hombre funciona lo que es verdad.']]],
        [84, [[E, 'Nerea me ha dicho que trabajas. No me ha dicho en qué. Yo te lo digo para que sepas que no me lo ha dicho.'], [S, 'Vale, Encarna.']]]
      ]},
      {id: 'curro', type: 'convencer', save: true, x: -151, z: 995.4, r: 3.4, need: 2, text: 'Baja y convence a Curro de que venga a comer', verb: 'Hablar con tu padre', say: [[C, 'Hoy no puedo. Tengo que mirar la bomba.']],
        rounds: [
          {title: '«Tengo que mirar la bomba»', about: 'No levanta la cabeza. Encarna espera en el coche.', options: [
            ['«Es domingo, papá»', [[S, 'Es domingo, papá.'], [C, 'Los barcos no saben qué día es.']], 0],
            ['«Encarna está en el coche. Al sol»', [[S, 'Encarna está en el coche. Al sol.'], [C, '¿Y la has dejado ahí? Pero ¿tú eres tonto?']], 1],
            ['«La bomba lleva así un año»', [[S, 'La bomba lleva así un año.'], [C, 'Por eso.']], 0]]},
          {title: 'Se limpia las manos. Despacio', about: 'Se está buscando una excusa. Todavía no la tiene.', options: [
            ['«Ha hecho arroz para siete y somos cinco»', [[S, 'Ha hecho arroz para siete y somos cinco.'], [C, 'Siempre hace de más. Por si viene alguien.']], 1],
            ['«Tú verás»', [[S, 'Tú verás.'], [C, 'Yo veré, sí.']], 0],
            ['«Nerea te quiere ver»', [[S, 'Nerea te quiere ver.'], [C, 'A Nerea la veo todos los días. Me riñe todos los días.']], 0]]},
          {title: '«¿Quién va?»', about: 'Eso ya es casi un sí.', options: [
            ['«Los de siempre»', [[S, 'Los de siempre.'], [C, 'Los de siempre. Bueno.']], 1],
            ['«Grillo trae una tarta»', [[S, 'Grillo trae una tarta.'], [C, '¿Grillo? ¿Con dinero de quién?']], 1]]}
        ], end: [[E, '¡Curro Barea! ¡O subes al coche o me bajo yo!'], [C, 'Ya voy, mujer, ya voy.']]},
      {id: 'arriba', type: 'board', who: [C], text: 'Que suba Curro', say: [[C, 'Una hora. Como y me vuelvo.']]},
      {id: 'tarta', type: 'goto', on: 'any', save: true, x: -509, z: -231, r: 13, text: 'Recoge a Grillo y la tarta en la avenida Virgen del Carmen', say: [[E, '¡Curro! ¿Tú no tenías otra camisa?'], [C, 'Tenía otra. Está peor.']], chat: [
        [14, [[E, 'Ponte el cinturón, Curro.'], [C, 'Llevo cuarenta años en la mar sin cinturón.'], [E, 'Y así te huele la ropa.']]],
        [40, [[C, 'Vas largo de marcha.'], [S, 'Voy bien.'], [C, 'Yo no digo nada.'], [E, 'Lo has dicho, Curro.']]],
        [72, [[E, '¿Os acordáis de cuando Dani metió un pulpo en mi bañera?'], [C, 'Lo quería enseñar a dar la mano.'], [S, '¿Y aprendió?'], [E, 'Dani, no. El pulpo, sí.']]]
      ]},
      {id: 'grillo', type: 'board', who: [G], text: 'Que suba Grillo con la tarta', say: [[G, '¡Familia! Tres pisos de tarta. La he pagado yo, que conste. Bueno, la mitad. Bueno, la vela.']]},
      {id: 'reparto', type: 'fragil', own: true, save: true, x: -1243, z: -1377, r: 14, name: 'La tarta', text: 'Lleva a todos a casa de Encarna sin que se caiga la tarta', say: [[E, 'Saúl, tú como si lleváramos a un niño.'], [G, 'Más blandito. A un niño con nata.']],
        warn: [[G, '¡Que se va, que se va! Ya. Ya la tengo.'], [E, 'Esa curva no estaba tan lejos, hijo.'], [C, 'Frena antes. Antes. Eso.']],
        fall: [[G, 'Se ha sentado el piso de abajo. Para, que la pongo derecha.'], [G, 'La vela ya no sale en la foto. Para un momento.']],
        up: [[G, 'Ya está. Como nueva. No la miréis por la izquierda.']], lose: 'De la tarta solo ha llegado la caja',
        chat: [
          [8, [[G, 'Curro, ¿usted sabe que voy a poner una furgoneta?'], [C, 'Me lo dijiste en agosto.'], [G, '¿Y qué me dijo usted?'], [C, 'Nada.'], [G, '¿Ves, Saúl? ¡Le gustó!']]],
          [36, [[E, 'Una casa sin gente es un armario. Eso decía mi madre.'], [G, 'La mía dice que cierre la puerta.']]],
          [62, [[C, 'Huele a arroz desde aquí.'], [E, 'Desde aquí huele a gasolina, Curro. Pero gracias.']]]
        ]},
      {id: 'portal', type: 'goto', on: 'foot', x: -1230.6, z: -1376, r: 4, text: 'Entra en casa de Encarna', say: [[E, 'Venga, arriba, que se pasa. Grillo, límpiate los pies. Los dos.']]},
      {id: 'comida', type: 'talk', hour: 14.2, text: 'Come con la familia', say: [
        [E, 'Curro, pásame el plato, que con eso no come ni un gato.'],
        [C, 'Que está bien, mujer.'],
        [E, 'Estará bien para el gato. Grillo, los codos.'],
        [G, 'Son que no me caben, Encarna. Yo con los codos he hecho lo que he podido.'],
        [N, '¿Cuándo te vas a comprar una mesa más grande, mamá?'],
        [E, 'Cuando seamos menos. Quiero decir cuando os caséis y me dejéis tranquila.'],
        [S, 'Papá. Para el barco. Son tres mil.'],
        [G, '¡Olé!'],
        [C, '¿De dónde ha salido esto?'],
        [S, 'De trabajar.'],
        [C, '¿Dónde?'],
        [S, 'Le digo a un hombre el tiempo que va a hacer. Me paga por eso.'],
        [E, 'Anda, como la de la tele.'],
        [C, '¿A qué hombre?'],
        [S, 'Tiene barcos. Una tienda en La Línea.'],
        [C, '¿Una tienda de qué?'],
        [S, '¿Qué más da de qué?'],
        [C, '¿De qué es la tienda, Saúl?'],
        [S, 'De relojes.'],
        [C, 'Devuélveselo.'],
        [S, '¿Qué?'],
        [C, 'Se lo devuelves hoy y no vuelves a hablar con él.'],
        [S, '¿Lo conoces?'],
        [C, 'Sé quién es.'],
        [S, 'Él también sabe quién eres tú. Y habló bien de ti. ¿Qué ha hecho?'],
        [C, 'Con ese hombre, no.'],
        [S, '¡Pero dime por qué!'],
        [C, 'Porque te lo digo yo, que soy tu padre.'],
        [S, '¡Eso no es un motivo! Llevo dos semanas cargando cajas para que no te quiten el barco. Traigo tres mil euros en un día, ¿y los tiro porque tú sabes algo y no me lo quieres contar?'],
        [N, 'Saúl, baja la voz.'],
        [S, '¡Es que es siempre igual! En esta casa hay cosas que no se pueden tocar. El motor no se toca. Dani no se toca. Tu padre se levanta de la mesa y ya se sabe que hoy no se habla. ¡Yo también era su hermano!'],
        [E, 'Curro, siéntate. Por favor te lo pido.'],
        [C, 'Estaba todo muy bueno, Encarna.']
      ]},
      {id: 'noche', type: 'cut', title: 'Las diez y cuarto', below: 'Curro no ha vuelto a casa', hour: 22.25, x: -157.4, z: 2500.3, a: PI},
      {id: 'pantalan', type: 'goto', on: 'any', save: true, ring: true, x: -122, z: 1238, r: 20, text: 'Corre al pantalán de El Saladillo, a por la lancha de Nerea', say: [
        [N, 'Saúl. El Remedios no está en el muelle.'],
        [S, '¿Cómo que no está?'],
        [N, 'Que no está. Ha salido solo, y no coge la radio.'],
        [S, 'A las once entra viento, Nerea.'],
        [N, 'Lo sé. Coge mi lancha. Las llaves están puestas. Yo me quedo en la radio.']
      ], chat: [[34, [[S, 'Me he pasado la tarde sin llamarlo. Toda la tarde.']]], [60, [[N, 'Tiene gasoil para poco. Nunca le echa. Dice que para qué.']]]]},
      {id: 'zarpar', type: 'embarcar', save: true, boat: [-120, 1230], text: 'Sube a la lancha de Nerea', say: [[N, 'Sales por la bocana y tiras al sudeste. Siempre cala por ahí cuando no quiere hablar con nadie.']]},
      {id: 'buscar', type: 'buscar', weather: 'levante', gale: .35, x: 1050, z: 2050, r: 620, limit: 460, spots: [[1150, 2350], [1300, 2050], [900, 1900], [1200, 1800]], who: N, text: 'Busca entre las olas la luz del Remedios: tres destellos y un descanso',
        say: [[N, 'Ya ha entrado. Lo oigo en los mástiles. Cógelas de frente, Saúl, no de lado.']],
        hints: ['Lo cojo a trozos por la radio. Mira {lado}.', 'La señal es más fuerte {lado}. ¿No ves nada?', 'Tres destellos y un descanso. Prueba {lado}.', 'Por el ruido, está {lado}. Date prisa.'],
        call: [[S, '¡Papá! ¡Papá!'], [C, 'Se ha parado el motor. No te acerques tanto.'], [S, 'Coge el cabo.'], [C, 'Que no te acerques tanto, te digo.']]},
      {id: 'remolcar', type: 'remolcar', x: 455, z: 1262, r: 26, max: 8.5, limit: 420, text: 'Remolca el Remedios hasta la bocana de El Saladillo', say: [[S, 'Lo tengo, Nerea. Lo tengo atado.'], [N, 'Pues ahora despacio. Un cabo aguanta un barco. No aguanta un tirón.']],
        strain: [[C, '¡Afloja, que se parte!'], [C, '¡Menos, Saúl, menos!'], [N, 'Más despacio, que lo oigo desde aquí.']],
        snap: [[C, 'Se ha partido. Dame otro. Y ve más despacio.'], [C, 'Otro. Es el último que tengo.']], again: [[C, 'Hecho. Tira.']], lose: 'Sin cabo, el Remedios se ha ido contra la escollera',
        chat: [[26, [[N, 'Os veo las luces. Las dos.']]], [58, [[S, '¿Vas bien ahí atrás?'], [C, 'Voy.']]], [92, [[C, 'Cuando entremos, paso yo al timón. Y tú te pasas aquí.']]]]},
      {id: 'dentro', type: 'cut', title: 'Dentro de la bocana', below: 'Los dos en el Remedios, despacio', hour: 23.4, x: -136, z: 1180, a: PI / 2}
    ],
    cast: [
      {who: E, x: -473.7, z: 97.2, a: 1.5, from: 'mercado', to: 'subir'}, {who: 'Tendero', x: -477.6, z: 98.4, a: 1.5, from: 'mercado', to: 'subir'}, {who: 'Señora', x: -474.2, z: 109.8, a: 1.5, from: 'mercado', to: 'subir'}, {who: 'Hombre', x: -484.4, z: 79.6, a: 1.4, from: 'mercado', to: 'subir'},
      {who: E, ride: true, from: 'muelle', to: 'reparto'}, {who: C, x: -151, z: 994, a: PI, from: 'subir', to: 'arriba'}, {who: C, ride: true, from: 'tarta', to: 'reparto'},
      {who: G, x: -504.6, z: -230.6, a: -PI / 2, from: 'arriba', to: 'grillo'}, {who: G, ride: true, from: 'reparto', to: 'reparto'}
    ],
    outro: [
      [C, 'No tenías que haber salido.'],
      [S, 'Tú tampoco.'],
      [C, 'Yo llevo cuarenta años en esto.'],
      [S, 'Y yo once mirando cómo te vas.'],
      [C, 'Este contacto es nuevo. La llave de antes se la llevó tu hermano.'],
      [S, 'Nunca me cuentas nada de esa noche.'],
      [C, 'Fue en noviembre. No hacía frío. Vino aquí, al muelle, y me pidió el barco. Me dijo que iba a calar unas redes. Y yo sabía que no. Le vi la cara y sabía que no, y le di la llave.'],
      [S, '¿Y adónde iba?'],
      [C, 'Agárrate.'],
      [S, 'Papá. ¿Adónde iba?'],
      [C, '…A ganar dinero para arreglar el barco. Como tú.'],
      [S, 'Esa tarde me preguntó si iba a soplar. Era un juego que teníamos. Y le dije que no.'],
      [C, '¿Cómo?'],
      [S, 'Le dije: «Hoy no sopla». Y se fue.'],
      [C, 'Hijo, tenías once años.'],
      [S, 'Ya. Pero se lo dije yo.']
    ],
    reward: {}, sets: []
  },
  {
    id: 'H06', title: 'Aguas arriba', player: 'saul', giver: CH, via: 'persona',
    start: {x: 560, z: -5180, r: 10, place: 'Palmones'}, hour: 20.5, weather: 'despejado', rate: .1,
    hail: [[C, '¿Se lo has devuelto?'], [S, 'Cuando paguemos lo del banco, lo dejo. Te lo prometo.'], [C, 'No me prometas cosas, Saúl.'], [CH, 'Saúl. El sábado, al anochecer, te necesito en Palmones. A la orilla del río. Pásate antes por la tienda.']],
    intro: [
      [CH, 'Llevas doce días seguidos acertando. ¿Has hablado con tu padre?'],
      [S, '¿Por qué lo dice?'],
      [CH, 'Porque hoy no me miras.'],
      [S, 'No le gusta que trabaje para usted.'],
      [CH, 'A mí tampoco me gustaría, si fuera él. ¿Te ha dicho por qué?'],
      [S, 'No.'],
      [CH, 'Bueno. Los padres tienen derecho a no explicarse. Quiero pedirte otra cosa. No es del tiempo, así que me puedes decir que no. En el último mes me han esperado tres veces donde no me tenían que esperar. No era la Guardia Civil. Era alguien que sabía la hora. Mi hora la sabemos cinco.'],
      [S, 'Y uno la está contando.'],
      [CH, 'Creo que es Quini. Lleva conmigo nueve años, estuve en su boda. Quiero que me digan que no es él. Pero a mis hombres los conoce a todos, y a ti no.'],
      [S, '¿Solo seguirlo?'],
      [CH, 'Solo mirar. Que es lo que tú sabes hacer. Y si lo ves hablar con alguien, me dices con quién. Mil euros.'],
      [S, '¿Qué le va a pasar si es él?'],
      [CH, 'Que tendré una conversación muy triste.']
    ],
    fail: [],
    atrezo: [
      {que: 'junco', x: -786, z: -5104, a: .4, from: 'marisma', to: 'huida'}, {que: 'junco', x: -790.4, z: -5102.6, a: 1.4, from: 'marisma', to: 'huida'}, {que: 'junco', x: -784, z: -5108.6, a: 2.2, from: 'marisma', to: 'huida'},
      {que: 'junco', x: -745, z: -5126, a: .9, from: 'marisma', to: 'huida'}, {que: 'junco', x: -702, z: -5147, a: 2.1, from: 'marisma', to: 'huida'}, {que: 'junco', x: -668, z: -5190, a: .2, from: 'marisma', to: 'huida'},
      {que: 'junco', x: -612, z: -5226, a: 1.2, from: 'marisma', to: 'huida'}, {que: 'junco', x: -560, z: -5240, a: 2.7, from: 'marisma', to: 'huida'}, {que: 'junco', x: -512, z: -5280, a: .5, from: 'marisma', to: 'huida'}
    ],
    steps: [
      {id: 'espera', type: 'goto', on: 'car', x: 440, z: -6890, r: 34, text: 'Ve río arriba, a la carretera de la depuradora: la furgoneta de Quini sale de ahí', chat: [
        [8, [[CH, 'Una furgoneta blanca. Él conduce mal, con una mano. No te hará falta mirar la matrícula.']]],
        [40, [[S, 'Nueve años. Fue a su boda. ¿Qué se le regala a uno que luego te cuenta la hora?']]],
        [68, [[G, 'Primo, ¿te vienes a ver el partido?'], [S, 'Estoy trabajando.'], [G, '¿De noche? Pero si de noche no hay nubes.']]]
      ]},
      {id: 'quini', type: 'tail', save: true, text: 'Sigue a la furgoneta de Quini sin acercarte ni perderla', spawnAt: 150, near: 20, far: 170, speed: 16,
        vehicle: {kind: 'van', paint: 0xf2f2ef, x: 422, z: -6960}, path: [[581, -6852], [-397, -5337]], go: [[S, 'Con una mano. Es él.']],
        feint: {path: [[650, -6794]], seconds: 6, say: [[S, 'Se para. ¿Por qué se para, si ahí no hay nada?']], back: [[S, 'Vuelve. Viene hacia mí. Soy un coche aparcado. Un coche aparcado.']]},
        chat: [[62, [[S, 'Mira mucho por el espejo. O sabe que voy, o hace siempre esto. No sé qué es peor.']]], [108, [[S, 'Que vaya a cenar. Que vaya a ver a su hermana. Que sea una tontería.']]]]},
      {id: 'aparcar', type: 'goto', on: 'any', save: true, x: -400, z: -5345, r: 45, text: 'Acércate a donde ha parado', say: [[S, 'Ha dejado la furgoneta y se ha metido por la marisma. A pie. A cenar no va.']]},
      {id: 'bajar', type: 'exit', text: 'Baja del coche: por la marisma se sigue a pie'},
      {id: 'marisma', type: 'sneak', save: true, x: -789, z: -5106, r: 9, text: 'Cruza la marisma agachado (Z) y sin espantar a los flamencos', why: 'Te han visto en la marisma',
        birds: [[-520, -5215], [-655, -5175], [-760, -5150]], scare: [[S, 'Los flamencos. Muy bien, Saúl. Quédate quieto.']],
        say: [[S, 'Hay dos vigilando. Agachado y por fuera del foco.']], chat: [[24, [[S, 'Papá decía que el flamenco duerme con un ojo. Yo también, desde hace dos semanas.']]], [52, [[S, 'Hay una luz ahí delante. Un coche.']]]]},
      {id: 'escucha', type: 'talk', hour: 20.9, text: 'Escucha desde los juncos', say: [
        ['Quini', 'El jueves no sale. El jueves que viene, a las cuatro. Pero esta es la última, Abelardo, te lo digo en serio.'],
        [K, 'Eso me dijiste la otra vez.'],
        ['Quini', 'Es que tiene uno nuevo. Un chaval que le dice el viento. No falla. Se ha puesto muy puntual todo, me van a pillar.'],
        [K, '¿Qué chaval?'],
        ['Quini', 'Uno de Algeciras. El hijo de un pescador, Barea.'],
        [K, 'Repite eso.'],
        ['Quini', 'Barea. Saúl, creo.'],
        [K, 'El pequeño. Será hijo de puta. Ha cogido al pequeño.']
      ]},
      {id: 'huida', type: 'huida', save: true, x: -412, z: -5342, r: 8, text: 'Corre hacia la carretera. Agachado entre los juncos te pierden', why: 'Te han cogido en la marisma',
        men: [[-801, -5120], [-812, -5088], [-776, -5080]], say: [['Matón', '¡Ahí! ¡En los juncos!'], [S, 'Un pájaro. Me ha vendido un pájaro.']],
        shout: [['Matón', '¡Lo tengo! ¡Por aquí!'], ['Matón', '¡Corre hacia la carretera!'], ['Matón', '¡Tú, quieto!']], lost: [['Matón', '¿Dónde está?'], ['Matón', 'Alumbra por ahí. No puede ir lejos.'], ['Matón', 'Que no se mueva nadie. Escuchad.']]},
      {id: 'carretera', type: 'talk', hour: 20.98, text: 'El coche negro', say: [
        [K, 'Soltadlo. Que lo soltéis. Tienes los ojos de tu madre. Tu hermano los tenía igual.'],
        [S, '¿Quién es usted?'],
        [K, 'Abelardo Cotán. ¿No te ha hablado de mí?'],
        [S, '¿Quién?'],
        [K, 'Ninguno de los dos, entonces. Ni tu padre ni el otro. ¿Tú sabes para quién trabajas?'],
        [S, 'Para quien me paga.'],
        [K, 'Eso decía yo a tu edad. Escúchame, y luego haz lo que quieras. Vete a tu casa. Hoy. Dile a tu padre que Abelardo Cotán pregunta por él, y que te cuente lo que le quise contar yo hace once años en la puerta de su casa, y me la cerró.'],
        [S, 'Cuéntemelo usted.'],
        [K, 'No me vas a creer. A mí no.'],
        [K, 'Siempre a su hora. Cógelo, anda, que se enfada. Y ten cuidado con las curvas.'],
        [CH, '¿Era él?'],
        [S, '…Sí. Era Quini. Hablaba con un tal Cotán.'],
        [CH, '¿Has hablado tú con Cotán?'],
        [S, 'No. No me ha visto nadie.']
      ]},
      {id: 'domingo', type: 'cut', title: 'Al día siguiente', below: 'Hospital Punta de Europa', hour: 11.4, x: -424, z: 2162.5},
      {id: 'hospital', type: 'talk', text: 'Mira', say: []}
    ],
    cast: [
      {who: 'Quini', x: -809.88, z: -5091.82, a: -.59, from: 'marisma', to: 'marisma'},
      {who: 'Peón6', x: -590, z: -5196, a: 1.4, from: 'marisma', to: 'marisma', eye: {reach: 24, sweep: 1.1}}, {who: 'Peón5', x: -715, z: -5158, a: 1.7, from: 'marisma', to: 'marisma', eye: {reach: 22, sweep: 1}}
    ],
    props: [{kind: 'crossover', paint: 0x15181c, x: -811, z: -5093, a: .5, from: 'marisma', to: 'huida'}],
    outro: [],
    reward: {cash: 1000}, sets: []
  },
  {
    id: 'H07', title: 'Lunes', player: 'saul', giver: T, via: 'llamada',
    start: {x: -162, z: 2500, r: 7, place: 'Casa de los Barea'}, hour: 5.5, weather: 'despejado', rate: .1,
    hail: [[N, 'Mañana es lunes. ¿Vas a la lista?'], [S, 'Como todos los lunes.'], [N, 'Duerme algo, anda. Llevas una semana mirando la puerta.'], [S, 'Vuelvo a casa ya.']],
    intro: [
      [T, '¿Estás sentado?'],
      [S, 'Estoy acostado.'],
      [T, 'Pues levántate. Se ha roto una pierna uno de la noche. Tres meses de baja, y en diciembre se jubilan los que te dije. Es tuyo, Saúl. Contrato, nómina, vacaciones y un casco que te va a quedar fatal. Empiezas en una hora.'],
      [T, '¿Se ha cortado?'],
      [S, 'No. No, no. Gracias. Voy. ¡Voy!'],
      [S, '¡Me han llamado! ¡Papá, que me han llamado! Fijo. Con contrato.'],
      [C, '¿Del puerto?'],
      [S, '¡Del puerto!'],
      [C, 'Ya está. ¿Lo ves? Ya está. Ahora llamas a ese hombre, le das las gracias y se acabó.'],
      [S, 'Falta más de la mitad de la deuda, papá.'],
      [C, 'Con una nómina el banco espera. Se lo he preguntado. Con una nómina, espera.'],
      [S, '¿Se lo has preguntado?'],
      [C, 'Todos los días.'],
      [S, 'Lo llamo luego. A mediodía, en el descanso.']
    ],
    fail: [],
    cielo: [['puerto', {}], ['tercero', {nube: .8, giro: 1}], ['pila', {nube: 1, giro: 1}], ['llano', {nube: 1, giro: 2}]],
    tractora: {from: 'cabeza', to: 'llano'},
    traer: {at: 'casa', x: -161.6, z: 2494, a: 0},
    steps: [
      {id: 'puerto', type: 'goto', on: 'any', x: 104, z: -497, r: 14, text: 'Ve al puerto: hoy entras por la puerta', chat: [
        [6, [[S, 'Contrato, nómina, vacaciones. Vacaciones. ¿Y yo qué hago con unas vacaciones?']]],
        [30, [[N, '¡Saúl! ¡Que me lo ha dicho tu padre! ¡Que me ha llamado él! ¡Por teléfono!'], [S, '¿Papá sabe llamar por teléfono?'], [N, 'Ha colgado sin despedirse. Pero ha llamado.']]],
        [62, [[S, 'Luego llamo a Chano. Le doy las gracias. Gracias por todo, don Chano, y me voy. ¿Qué me va a decir?']]]
      ]},
      {id: 'chapa', type: 'visit', on: 'foot', r: 2.6, seconds: 1.2, verb: 'Ponerte el casco', text: 'Toñi te espera al lado de la cabeza tractora', say: [[T, 'Cinco minutos antes. Apunta: cinco minutos antes, siempre. Y ese casco es tuyo.']], spots: [
        {x: 108.6, z: -505, verb: 'Ponerte el casco', doing: 'Ajusta el casco', start: [[S, '¿Cómo me queda?'], [T, 'Fatal. Ya te lo dije.']]}
      ]},
      {id: 'cabeza', type: 'steal', spawnAt: 400, text: 'Súbete a la cabeza tractora', vehicle: {kind: 'pickup', paint: 0xe0a21f, x: 116, z: -513, a: PI / 2, exact: true, loose: true}, say: [[T, 'Esto es una cabeza tractora. Detrás no lleva nada hasta que tú se lo pongas. Te hablo por la radio.']]},
      {id: 'primero', type: 'remolque', hour: 7.4, save: true, from: [150, -566, PI], bay: {x: 214, z: -545, a: 0}, tone: 0x2f6f8a, text: 'Ve a por el contenedor azul', drop: 'Lleva el remolque a las líneas amarillas, junto a la grúa',
        say: [[T, 'El azul, a la grúa. Te pones delante, marcha atrás hasta que haga clac, y tiras.']], hooked: [[S, 'Ha hecho clac.'], [T, 'Lo he oído desde aquí. Ahora abre las curvas, que lo de detrás también dobla.']],
        slow: [[T, 'Aquí se va a treinta, Saúl. Lo pone hasta en el suelo.']]},
      {id: 'segundo', type: 'remolque', hour: 8.6, save: true, from: [170, -566, PI], bay: {x: 106, z: -470, a: 0}, tone: 0xa8432f, text: 'Vuelve a por el contenedor rojo', drop: 'Deja el rojo al pie de la pila, entre las líneas',
        say: [[T, 'Bien puesto. El rojo va al otro lado, al pie de la pila. Y no saludes a los de la grúa, que se distraen.']], hooked: [[S, 'Lo tengo. Toñi, ¿esto lo sabe hacer todo el mundo?'], [T, 'No. Por eso te he guardado el sitio.']],
        slow: [[T, 'Despacio. El que corre aquí acaba en la enfermería o en la bahía.']], chat: [[44, [[S, 'Mi hermano quería trabajar aquí. Me traía a ver las grúas.'], [T, 'Ya lo sé. Se colaba por la valla de atrás.']]]]},
      {id: 'tercero', type: 'remolque', hour: 9.7, save: true, from: [190, -566, PI], bay: {x: 60, z: -522, a: PI / 2}, tone: 0x5f7a46, text: 'El último de la mañana: el contenedor verde', drop: 'Deja el verde junto al almacén, entre las líneas',
        say: [[T, 'Dos de dos. El verde, al almacén. Ese lleva televisores, así que bésalo si hace falta, pero no lo roces.']], hooked: [[S, 'Suave. Suave. Como con la tarta.'], [T, '¿Qué tarta?'], [S, 'Nada.']],
        slow: [[T, 'Que son televisores, Saúl.']], chat: [[40, [[T, 'Se te da bien. Te lo digo una vez y no te lo vuelvo a decir en un año.']]], [70, [[S, 'Cuatro horas y no he mirado el viento ni una vez.']]]]},
      {id: 'descanso', type: 'cut', title: 'Media mañana', below: 'Quince minutos de descanso', hour: 10.6, x: 116, z: -447, a: PI / 2},
      {id: 'pila', type: 'goto', on: 'foot', save: true, x: 157.9, z: -478, r: 2.6, minY: 11.4, text: 'Sube a lo alto de la pila de contenedores (Espacio para saltar y trepar)', say: [[T, 'Quince minutos. Los demás se lo comen en el bordillo, pero tú haz lo que quieras.'], [S, 'Desde ahí arriba se tiene que ver toda la bahía.']]},
      {id: 'nube', type: 'mirar', lentes: true, save: true, x: 157.9, z: -478, r: 3.2, minY: 11, text: 'Mira el Peñón (prismáticos: botón derecho o L)', back: 'Vuelve a la esquina de la pila', say: [[S, 'Qué bien se está aquí. Qué bien se…']], list: [
        {at: 'nube', name: 'el Peñón', seconds: 2.6, wide: .07, say: [
          [S, 'La nube. Agarrada. Las ocho. Eran a las ocho y no he llamado.'],
          [S, '¿Don Chano? Hoy no puede salir nadie. Entra levante, y entra fuerte.'],
          [CH, 'Son las once menos veinte, Saúl. La lancha salió hace media hora. Sin ti.'],
          [S, '¿Quién va?'],
          [CH, 'Dos de los míos. Y tu primo, que dijo que él también sabía de vientos.'],
          [S, 'Grillo no sabe ni nadar.']
        ]}
      ]},
      {id: 'bajar', type: 'goto', on: 'foot', x: 113, z: -446, r: 5, text: 'Baja de la pila. ¡Corre!', say: [[S, 'Grillo, cógelo. Cógelo, cógelo, cógelo.']]},
      {id: 'casco', type: 'talk', hour: 10.7, text: 'Toñi te para', say: [
        [T, '¿Adónde vas? Te quedan cuatro horas.'],
        [S, 'Tengo que salir. Una hora. Media.'],
        [T, 'Saúl, es tu primer día. Si sales por esa puerta, no te puedo volver a meter.'],
        [S, 'Es Grillo. Está en el agua y va a entrar levante.'],
        [T, 'Llama a Salvamento.'],
        [T, 'Ah. No puedes llamar a Salvamento.'],
        [S, 'Si llamo, lo detienen.'],
        [T, 'Y si no llamas, se ahoga. ¿Tú te estás oyendo? Cuatro años guardándote el sitio, Saúl. Cuatro.'],
        [S, 'Lo siento, Toñi.']
      ]},
      {id: 'llano', type: 'goto', on: 'any', save: true, x: -386, z: -292, r: 14, limit: 260, text: 'Coge una lancha en el Llano Amarillo antes de que sea tarde', chat: [
        [4, [[S, 'La Virgen. Cuatro años. Cuatro años esperando una mañana.']]],
        [20, [[CH, 'Se les ha parado el motor. A dos millas de la bocana, al este.'], [S, '¿Llevan chalecos?'], [CH, 'Llevan prisa.']]]
      ]},
      {id: 'lancha', type: 'embarcar', save: true, boat: [-373.6, -288.8], text: 'Súbete a la semirrígida', say: [[S, 'Perdone, quien sea. Se la devuelvo.']]},
      {id: 'salir', type: 'travesia', save: true, boat: [-366, -330, 0], weather: 'levante', gale: .6, limit: 420, r: 70, lee: 1050, via: [[-290, -640], [-280, -1950], [-180, -2140], [1000, -2120], [1950, -2235]], text: 'Sal del puerto por la bocana norte y busca la lancha de Grillo',
        say: [[S, 'Por dentro del dique, hasta la bocana. Y fuera, la proa siempre a la ola.']], over: 'La ola ha volcado la lancha', sway: [[S, 'De lado no. De lado no.'], [S, '¡Proa a la ola!'], [S, 'Que me la vuelca. Que me la vuelca.']],
        chat: [[12, [[G, '¡Primo! ¡Que se oye fatal! ¡Que tenemos agua dentro!'], [S, '¡Grillo! ¡Ponte lo que flote! ¡Lo que sea!'], [G, '¿La nevera flota?'], [S, '¡Abrázate a la nevera!']]], [48, [[S, 'Tenía que haber llamado a las ocho. Eran dos minutos. Dos minutos.']]], [84, [[CH, 'Saúl. Si no llegas, no llegues. ¿Me entiendes?'], [S, 'No.']]]]},
      {id: 'rescate', type: 'rescate', save: true, boat: [1930, -2235, PI / 2], x: 2100, z: -2250, r: 60, limit: 330, text: 'Busca a los tres en el agua', over: 'La ola ha volcado la lancha', sway: [[S, 'Media vuelta. Proa a la ola, y otra vez.'], [S, 'Que no me pille de lado.']],
        dump: [['El de la lancha', '¡Tira, tira! ¡Todo al agua, que nos vamos al fondo!'], [G, '¡Primo! ¡Aquí! ¡Que no hago pie!']],
        men: [
          {who: 'Grillo', look: 'GrilloMar', name: 'Grillo', slip: [[S, '¡La mano! ¡Dame la mano!'], [G, '¡Que se me va! ¡Saúl!'], [S, '¡Doy la vuelta! ¡No te muevas!'], [G, '¿Y adónde voy a ir?']], up: [[S, 'Te tengo. Te tengo, te tengo.'], [G, 'He perdido un zapato, primo.']]},
          {who: 'Peón5', name: 'el de la gorra', up: [['El de la lancha', '¡Que está ahí al lado, flotando! ¡Cógela, que son cien mil euros!'], [S, 'Agárrate al asiento.']]},
          {who: 'Peón6', name: 'el último', up: [['Matón', 'El viejo nos mata.'], [S, 'Pero os mata secos.']]}
        ]},
      {id: 'volver', type: 'travesia', save: true, boat: [2070, -2240, -PI / 2], r: 90, lee: 1050, sea: .75, via: [[1000, -2120], [560, -2135]], text: 'Llévalos detrás del dique, donde no hay ola', over: 'La ola ha volcado la lancha con los cuatro dentro', sway: [[G, '¡Primo, que se inclina!'], [S, '¡Todos al otro lado!']],
        chat: [[4, [[G, 'Yo quería que vieras que servía para esto.'], [S, 'Sirves para esto, Grillo. Mira qué bien lo has hecho.'], [G, '¿Tú crees?']]], [22, [[G, 'Me estaba acordando de tu hermano. Ahí abajo. Bueno, ahí arriba, flotando.'], [S, 'Cállate, Grillo. Por favor.']]], [44, [[S, 'Ya está. Ya no hay ola. Respira.']]]]},
      {id: 'noche', type: 'cut', title: 'Esa noche', below: 'La trastienda de La Línea', hour: 21.6, x: 8190, z: -4000},
      {id: 'trastienda', type: 'talk', hour: 21.6, text: 'La trastienda', say: [
        [CH, 'Doscientos mil euros hay en el fondo.'],
        [S, 'Ya lo sé.'],
        [CH, 'Podías haber salvado la mitad. Me han dicho que estaba al lado, flotando.'],
        [S, 'Estaba él también.'],
        [CH, '¿Y ni te lo pensaste?'],
        [S, '¿Qué había que pensar? Estaba ahí.'],
        [CH, 'Yo no habría vuelto. Te lo digo para que lo sepas. Yo habría cogido la carga y me habría dicho por el camino que al chico lo recogería alguien.'],
        [S, 'Eso no lo sabe usted.'],
        [CH, 'No. Claro. He pagado tu deuda. La de tu padre. Esta mañana, entera. El barco es vuestro.'],
        [S, 'Don Chano, yo… le he hecho perder doscientos mil.'],
        [CH, 'Y me has traído a tres hombres. De los que cogen la carga tengo muchos. A los que salen al agua por mí les doy uno. Lo monto yo, no lo venden en ningún sitio.'],
        [CH, 'A la hora. Es lo único que pido. ¿Has perdido el trabajo del puerto?'],
        [S, 'Sí.'],
        [CH, 'Pues ya tienes otro.']
      ]},
      {id: 'casa', type: 'cut', title: 'Más tarde', below: 'Casa de los Barea', hour: 23.3, x: -157.4, z: 2500.3, a: PI}
    ],
    cast: [
      {who: T, x: 108.4, z: -507.2, a: PI, from: 'puerto', to: 'tercero'}, {who: 'Peón4', x: 208.5, z: -538, a: -PI / 2, from: 'puerto', to: 'tercero'},
      {who: T, x: 109.4, z: -443.6, a: PI / 2, from: 'pila', to: 'bajar'}, {who: 'Peón4', x: 112.6, z: -441.4, a: -1, from: 'pila', to: 'bajar'},
      {who: G, ride: true, from: 'volver', to: 'volver'}, {who: 'Peón5', ride: true, from: 'volver', to: 'volver'}, {who: 'Peón6', ride: true, from: 'volver', to: 'volver'}
    ],
    outro: [
      [C, 'Me ha llamado Toñi.'],
      [S, 'Iba a contártelo.'],
      [C, 'Un día. Has durado un día.'],
      [S, 'El barco está pagado. ¿No lo has leído? Está pagado entero. Ya no te lo quita nadie. ¿Qué más quieres?'],
      [C, 'Quítate eso.'],
      [S, 'Es un regalo.'],
      [C, 'Que te lo quites.'],
      [S, '¿Pero qué te pasa? ¡Es un reloj!'],
      [C, 'Saúl. Por favor. Por favor te lo pido. Quítatelo.'],
      [S, 'Dime por qué.'],
      [S, 'Ya. Lo de siempre.']
    ],
    reward: {}, sets: []
  }
];

export const scenes = {
  H01: {
    open: {
      set: 'cocina', hour: 5.25, stage: {luz: 'campana'},
      people: {Curro: {x: -1.22, z: -1.9, a: PI / 2, pose: 'sitTable', eyes: [-.8, .8, -1.9]}, Saúl: {x: 1.85, z: -1.32, a: -PI / 2, pose: 'kneel', eyes: [1.5, .1, -1.32]}},
      things: {cafe: {kind: 'taza', x: -.78, z: -1.78, y: .755, a: .5}, sobre: {kind: 'sobre', x: -.05, z: -1.73, y: .756, a: .5}, carta: {kind: 'carta', x: 0, z: 0, held: S, hide: true}, mug: {kind: 'taza', x: -.58, z: -3.98, y: 1.5, hide: true}, bocadillo: {kind: 'bocadillo', x: -1.75, z: -3.9, y: .91}, llaves: {kind: 'llaves', x: -1.9, z: -3.75, y: .91}},
      acts: {
        1: {do: {Saúl: {pose: 'rest', eyes: C, face: C}, Curro: {eyes: S}}},
        3: {do: {Saúl: {walk: [[1.2, -2.75], [-.4, -3.3]], v: 1.1, face: [-.5, -4.2], eyes: [-.5, 1.5, -4]}, Curro: {eyes: [-.8, .8, -1.9]}}, wait: 1.2},
        5: {do: {Saúl: {eyes: C, face: C}}},
        6: {do: {Curro: {pose: 'sitEat', eyes: [-.6, .8, -1.9]}}},
        8: {do: {Curro: {pose: 'sitTable', eyes: S}}},
        11: {do: {Saúl: {pose: 'notes', eyes: 'carta'}, Curro: {eyes: [-1, .7, -1.2]}}, wait: .8},
        12: {do: {Saúl: {eyes: C}}},
        14: {do: {Curro: {eyes: 'cafe'}}},
        16: {do: {Curro: {eyes: S}}},
        17: {do: {Saúl: {pose: 'rest', eyes: 'carta'}}, things: {carta: {x: -.12, z: -2.14, y: .757, a: 3.1}}, wait: .6},
        18: {do: {Curro: {eyes: S}}, wait: .5},
        20: {do: {Saúl: {eyes: 'bocadillo'}}, wait: .4},
        23: {do: {Curro: {face: S, eyes: S}}},
        24: {wait: .4}
      },
      shots: [
        {cam: [1.5, 1.75, -.22], look: [-.75, 1.0, -2.3], lens: 23, t: 6, title: true, move: [-.25, -.1, .35], hand: .2, wait: 1.6},
        {on: C, from: [-34, 1.7, .1], lens: 46, t: 2.2, hand: .2},
        {cam: [.35, 1.25, -.75], look: [1.75, .95, -1.35], lens: 26, say: [0, 1], lookTo: [1.7, 1.35, -1.4]},
        {on: C, from: [-30, 1.35, .05], lens: 48, say: [2]},
        {cam: [-1.75, 1.55, -.9], look: [.2, 1.25, -3.0], lens: 26, say: [3, 4], follow: S},
        {on: S, from: [35, 1.6, .1], lens: 42, say: [5], alt: [{from: [-35, 1.4, .1]}]},
        {on: C, from: [38, 1.5, .1], lens: 52, say: [6]},
        {cam: [-1.05, 1.42, -3.35], look: [-.5, 1.55, -4.0], lens: 40, t: 2.6, do: {Saúl: {pose: 'reach'}}, things: {mug: {x: -.58, z: -4.1, y: 1.5}}},
        {cam: [-.62, 1.12, -1.02], look: [.02, .8, -1.78], lens: 44, t: 2.8, move: [.08, -.03, .12], set: {Saúl: {x: -.12, z: -2.68, a: PI, pose: 'hold', eyes: [.1, .8, -1.8]}}, things: {mug: {held: S}}},
        {cam: [.35, 1.35, -.8], look: [-.15, 1.2, -2.6], lens: 34, say: [7], do: {Saúl: {pose: 'give', eyes: 'sobre'}}, things: {mug: {x: -.5, z: -2.2, y: .756}, sobre: {held: S}}},
        {on: C, over: S, side: -1, lens: 44, say: [8], alt: [{from: [24, 1.7, 0]}]},
        {cam: [-.12, 1.42, -2.5], look: [-.12, .8, -2.12], lens: 34, say: [9], set: {Saúl: {x: -.12, z: -2.68, a: PI, pose: 'notes', eyes: 'carta', hide: true}}, things: {sobre: {x: -.34, z: -2.12, y: .756, a: .2}, carta: {hide: false, x: -.08, z: -2.12, y: .757, a: 3.2}}},
        {on: C, from: [-14, 1.5, .04], lens: 58, say: [10], do: {Saúl: {hide: false}}, things: {carta: {held: S}}},
        {on: S, from: [18, 1.5, -.05], lens: 42, lensTo: 60, say: [11]},
        {each: {Curro: [{on: C, over: S, side: 1, lens: 50, alt: [{from: [-24, 1.5, 0]}]}, {on: C, from: [30, 1.55, .05], lens: 54}], Saúl: [{on: S, over: C, side: -1, lens: 46, alt: [{from: [24, 1.5, 0]}]}, {on: S, from: [-26, 1.5, .02], lens: 50}]}, first: 12, last: 16},
        {cam: [1.75, 1.35, -3.4], look: [-.7, 1.05, -2.1], lens: 30, say: [16], move: [-.55, -.05, .5], ease: false},
        {on: S, from: [-12, 1.5, .02], lens: 58, say: [17]},
        {on: C, from: [12, 1.45, .02], lens: 50, lensTo: 72, say: [18], hold: 1.8},
        {cam: [1.35, 1.6, -.5], look: [-.8, 1.1, -2.6], lens: 26, t: 3.6, do: {Curro: {pose: 'rest', walk: [[-1.42, -2.55], [-1.5, -3.25]], v: .95, eyes: [-1.75, .9, -3.9]}, Saúl: {eyes: C}}},
        {cam: [-.95, 1.25, -1.5], look: [-.35, 1.05, -2.55], lens: 40, say: [19], set: {Curro: {x: -.92, z: -2.72, a: PI * .62, pose: 'give', eyes: S}}, do: {Saúl: {face: C, eyes: 'bocadillo'}}, things: {bocadillo: {held: C}}},
        {on: S, over: C, side: 1, lens: 50, say: [20], do: {Saúl: {pose: 'hold', eyes: C}, Curro: {pose: 'rest'}}, things: {bocadillo: {held: S}}},
        {on: C, over: S, side: -1, lens: 50, say: [21]},
        {cam: [.5, 1.45, -4.0], look: [-.5, 1.35, -2.6], lens: 34, say: [22, 23], alt: [{cam: [.4, 1.5, -3.7]}]},
        {on: S, from: [26, 1.3, .02], lens: 46, say: [24], hold: .5},
        {on: C, from: [-32, 1.3, .03], lens: 52, t: 2.4, do: {Curro: {eyes: [-1.2, .9, -3], pose: 'hips'}}},
        {cam: [.2, 1.5, -.3], look: [-.25, 1.2, -2.7], lens: 25, t: 1.4, set: {Curro: {x: -1.35, z: -3.0, a: PI * .72, pose: 'give', eyes: S}, Saúl: {x: .7, z: -2.75, a: -PI / 2, pose: 'hold', eyes: C}}, things: {llaves: {x: -1.1, z: -2.75, y: 1.15, fly: [2.7, 3.4, .05]}}},
        {on: S, from: [16, 1.35, -.02], lens: 48, say: [25], things: {llaves: {held: S}}, do: {Saúl: {eyes: 'llaves'}, Curro: {pose: 'rest'}}, hold: .6},
        {cam: [-1.9, 1.5, -3.9], look: [.4, 1.2, -1.8], lens: 26, t: 3.2, set: {Saúl: {x: 1.1, z: -2.6, a: PI}}, do: {Saúl: {walk: [[1.2, -.6], [-1.2, -.5], [-1.3, .9]], v: 1.6}, Curro: {eyes: S, face: S}}, things: {llaves: {hide: true}, bocadillo: {hide: true}}, fade: .8}
      ]
    },
    at: {
      toni: {
        at: {x: -48, z: -315}, noCar: true, hour: 6.35,
        people: {
          Toñi: {x: -48, z: -315.6, a: PI, pose: 'notes', eyes: [-48, 1, -315]}, Saúl: {x: -47.7, z: -314, a: 0, eyes: 'Toñi'},
          Peón: {x: -51.5, z: -313.2, a: PI * .75, pose: 'pockets'}, Peón5: {x: -52.4, z: -314.2, a: PI * .3, pose: 'crossed'}, Peón3: {x: -44.6, z: -317.5, a: .7, pose: 'pockets'}, Peón4: {x: -45.4, z: -318.9, a: .7}, Peón5: {x: -53, z: -319, a: -.6, pose: 'rest'}
        },
        things: {carpeta: {kind: 'carpeta', held: 'Toñi', x: 0, z: 0}},
        acts: {
          0: {do: {Toñi: {pose: 'crossed', eyes: S}, Peón4: {walk: [[-38, -332]]}, Peón3: {walk: [[-37, -330]]}}, wait: .6},
          3: {do: {Peón: {walk: [[-60, -300]]}, Peón5: {walk: [[-62, -301]]}}},
          6: {wait: .5},
          8: {do: {Toñi: {pose: 'notes', eyes: [-48, 1, -314.6]}}, wait: .5},
          9: {do: {Toñi: {eyes: S}}},
          10: {do: {Toñi: {pose: 'crossed'}}, wait: .8}
        },
        shots: [
          {cam: [-58, 3.4, -304], look: [-46, 1.6, -318], lens: 26, t: 3.6, move: [1.6, -.7, 1.6], do: {Peón5: {walk: [[-40, -336]]}}},
          {on: 'Toñi', from: [22, 1.7, .05], lens: 46, say: [0]},
          {on: S, over: 'Toñi', side: 1, lens: 46, say: [1]},
          {on: 'Toñi', over: S, side: -1, lens: 50, say: [2]},
          {on: S, from: [-24, 1.4, 0], lens: 58, say: [3]},
          {cam: [-43.6, 1.6, -311.6], look: [-48.2, 1.35, -315], lens: 38, say: [4, 5], move: [-.5, 0, .3]},
          {on: 'Toñi', from: [26, 1.4, .02], lens: 56, say: [6], set: {Toñi: {x: -47.85, z: -315.05, pose: 'rest', eyes: S}}},
          {on: S, from: [-16, 1.4, .02], lens: 60, say: [7]},
          {on: 'Toñi', over: S, side: 1, lens: 48, say: [8]},
          {on: S, over: 'Toñi', side: -1, lens: 52, say: [9], hold: .8},
          {on: 'Toñi', from: [-20, 1.4, .02], lens: 55, say: [10]},
          {cam: [-49.5, 2.6, -309], look: [-47, 1.6, -330], lens: 30, t: 2.6, do: {Saúl: {walk: [[-49.6, -306]], v: 1.3}, Toñi: {eyes: S}}, fade: .7}
        ]
      }
    },
    close: {
      at: {x: -371, z: -391}, hour: 20.45, weather: 'poniente', noCar: true, crowd: false,
      people: {Saúl: {x: -367.7, z: -390.6, y: 2.28, a: PI / 2, pose: 'sitTable', eyes: [-367.2, 2.9, -390.6, 1]}, Nerea: {x: -379, z: -395, a: PI / 2, hide: true}},
      cars: {furgo: {kind: 'van', paint: 0xdfe6e2, x: -381, z: -409, a: PI * .9}},
      things: {libreta: {kind: 'libreta', x: -367.95, z: -390.05, y: 0, a: .4}, bocata: {kind: 'bocadillo', x: 0, z: 0, held: N, hide: true}},
      acts: {
        1: {do: {Saúl: {eyes: 'furgo'}}},
        3: {do: {Nerea: {pose: 'sitGive', eyes: S}}, things: {bocata: {held: N, hide: false}}, wait: 1},
        4: {do: {Saúl: {pose: 'sitEat', eyes: [-360, 2, -391, 1]}, Nerea: {pose: 'sitTable'}}, things: {bocata: {held: S}}},
        5: {do: {Nerea: {eyes: [-350, 3, -385, 1]}}},
        6: {do: {Saúl: {pose: 'sitTable', eyes: N}}},
        7: {do: {Nerea: {eyes: [-360, 6, -385, 1], pose: 'sitBack'}}, wait: 1.1},
        9: {do: {Nerea: {eyes: S, pose: 'sitTable'}}},
        11: {do: {Nerea: {eyes: 'libreta'}}, things: {libreta: {held: S}, bocata: {hide: true}}},
        12: {do: {Saúl: {eyes: 'libreta'}}},
        14: {do: {Saúl: {eyes: [-350, 8, -380, 1]}}, wait: .5},
        16: {do: {Saúl: {eyes: N}, Nerea: {eyes: S}}, wait: .7}
      },
      shots: [
        {cam: [-352, 3.6, -379, 1], look: [-369, 3, -391, 1], lens: 34, t: 4.5, move: [1.8, .1, 1.5], hand: .2},
        {cam: [-366.5, 3.95, -391.5, 1], look: [-367.6, 3.3, -390.5, 1], lens: 36, t: 2.6, do: {Saúl: {pose: 'sitTable', eyes: 'libreta'}}, things: {libreta: {held: S}}},
        {cam: [-364, 3.6, -388.4, 1], look: [-373, 3.4, -395, 1], lens: 30, t: 4.6, cars: {furgo: {path: [[-377.5, -399], [-375.6, -391]], v: 5.5}}, things: {libreta: {x: -368, z: -391.1, y: 0, a: .4}}},
        {cam: [-369.4, 4.1, -389.3, 1], look: [-375.5, 4.0, -391.2, 1], lens: 36, say: [0], set: {Nerea: {x: -374.9, z: -392.3, a: PI / 2, hide: false}}, do: {Saúl: {pose: 'sitTable'}, Nerea: {walk: [[-372.4, -390.9]], v: 1.1, eyes: S}}},
        {on: S, from: [38, 1.5, .1], lens: 50, say: [1]},
        {cam: [-363.4, 3.1, -392.6, 1], look: [-369, 3.3, -390.4, 1], lens: 36, say: [2], hold: 1.6, set: {Nerea: {x: -373.4, z: -390, a: PI / 2, hide: false}}, do: {Nerea: {walk: [[-368.8, -389.75]], v: 1.5}, Saúl: {eyes: N}}},
        {cam: [-364.2, 3.2, -390.1, 1], look: [-367.8, 3.05, -390.1, 1], lens: 40, say: [3], set: {Nerea: {x: -367.7, z: -389.72, y: 2.28, a: PI / 2, pose: 'sitTable', eyes: S}}, move: [.4, 0, .2]},
        {on: S, from: [-32, 1.5, .05], lens: 50, say: [4]},
        {on: N, over: S, side: 1, lens: 48, say: [5], alt: [{from: [30, 1.4, 0]}]},
        {on: S, over: N, side: -1, lens: 48, say: [6], alt: [{from: [-30, 1.4, 0]}]},
        {on: N, from: [34, 1.3, .02], lens: 58, say: [7]},
        {cam: [-373.6, 4.9, -390.2, 1], look: [-362, 2.7, -389.6, 1], lens: 30, say: [8, 9], move: [0, .1, .9]},
        {on: S, from: [-24, 1.45, .03], lens: 54, say: [10]},
        {cam: [-366.0, 3.5, -389.0, 1], look: [-367.6, 3.0, -390.3, 1], lens: 40, say: [11, 12]},
        {on: N, from: [28, 1.5, .03], lens: 54, say: [13]},
        {on: S, from: [-20, 1.35, .03], lens: 48, lensTo: 62, say: [14]},
        {on: N, over: S, side: 1, lens: 52, say: [15], alt: [{from: [24, 1.3, 0]}]},
        {on: S, from: [-14, 1.4, .02], lens: 58, say: [16], hold: .9},
        {cam: [-375, 5.2, -391.2, 1], look: [-340, 5, -386, 1], lens: 28, t: 4, move: [0, 1.2, -1.2], fade: 1}
      ]
    }
  },
  H02: {
    open: {
      set: 'taller', hour: 9, stage: {motor: 'lona'},
      people: {Nerea: {x: 1.6, z: -4.3, a: 0, pose: 'overhead', eyes: [1.6, 1.9, -4.7]}, Saúl: {x: -.35, z: -3.15, a: PI / 2, pose: 'pockets', eyes: N}},
      things: {trece: {kind: 'fija', x: -1.02, z: -2.55, y: .77, a: .4}, gafas: {kind: 'gafas', x: -4.35, z: -3.1, y: .94, a: 1.2}},
      acts: {
        0: {do: {Nerea: {eyes: [1.6, 1.9, -4.7]}}},
        1: {do: {Saúl: {pose: 'give', eyes: N}}},
        2: {do: {Nerea: {eyes: 'trece'}}},
        3: {do: {Saúl: {eyes: 'trece'}}},
        4: {do: {Nerea: {pose: 'overhead'}, Saúl: {pose: 'rest'}}, things: {trece: {held: N}}},
        5: {do: {Saúl: {eyes: N}}},
        8: {do: {Saúl: {eyes: N}}, wait: .4},
        11: {do: {Nerea: {eyes: [-2.9, .9, -7.6]}}, wait: .5},
        13: {wait: .3},
        14: {wait: .7},
        15: {do: {Nerea: {eyes: [-2.9, .8, -7.6]}}, wait: .8},
      },
      shots: [
        {cam: [4.6, 1.7, -.6], look: [-.6, 1.05, -4.6], lens: 22, t: 4.6, title: true, move: [-.7, -.1, .5]},
        {cam: [-4.3, 1.5, -1.6], look: [-2.7, .75, -7.4], lens: 34, t: 2.6, move: [.4, 0, .5]},
        {on: N, from: [28, 1.5, -.25], lens: 40, say: [0], alt: [{from: [-32, 1.5, -.2]}]},
        {cam: [1.1, 1.45, -4.6], look: [-.4, 1.28, -3.0], lens: 32, say: [1], things: {trece: {held: S}}},
        {cam: [-.95, 1.55, -2.45], look: [1.5, 1.25, -4.4], lens: 34, say: [2, 3]},
        {on: N, from: [-26, 1.5, .02], lens: 42, lensTo: 52, say: [4], set: {Nerea: {x: 1.1, z: -4.3, a: -PI / 2, pose: 'rest', eyes: S}}, do: {Saúl: {walk: [[-1.2, -4.5], [-1.95, -6.0]], v: .55}}, things: {trece: {held: N}}},
        {cam: [-3.9, 1.6, -4.4], look: [-1.6, 1.15, -6.6], lens: 32, say: [5], set: {Saúl: {x: -1.7, z: -5.9, a: PI * .6, pose: 'rest', eyes: N}}},
        {cam: [2.9, 1.65, -2.4], look: [-1.2, 1.1, -6.6], lens: 28, say: [6], set: {Saúl: {x: -1.95, z: -6.9, a: PI * .72, pose: 'crossed', eyes: N}}, do: {Nerea: {pose: 'overhead'}}},
        {cam: [-4.1, 1.45, -5.4], look: [-2.5, .95, -7.4], lens: 30, t: 1.9, stage: {motor: 'resbala'}, sound: 'thud', do: {Saúl: {pose: 'rest', eyes: [-2.8, .9, -7.4]}}},
        {on: N, from: [-20, 1.35, .02], lens: 60, say: [7], set: {Nerea: {x: 1.2, z: -3.7, a: -PI * .7, pose: 'rest', eyes: [-2.8, .9, -7.4]}}},
        {cam: [-.4, 1.6, -4.0], look: [-2.8, .95, -7.4], lens: 30, t: 3.6, set: {Saúl: {x: -1.35, z: -6.5, a: -PI * .3, pose: 'rest'}, Nerea: {x: -.6, z: -5.4}}, do: {Nerea: {walk: [[-2.1, -6.35], [-2.9, -6.55]], v: 1.1}, Saúl: {walk: [[-.75, -6.4]], v: .8, eyes: N, face: N}}},
        {cam: [-4.6, 1.55, -5.7], look: [-2.2, 1.15, -6.9], lens: 27, t: 2.4, set: {Nerea: {x: -2.9, z: -6.6, a: 0, pose: 'stoop', eyes: [-2.9, .8, -7.6]}}, say: [8]},
        {cam: [-1.3, 1.6, -5.2], look: [-2.8, 1.1, -7.2], lens: 32, say: [9], stage: {motor: 'lona'}, do: {Nerea: {pose: 'reach'}}},
        {on: S, from: [22, 1.45, .02], lens: 52, say: [10]},
        {on: N, from: [34, 1.4, .02], lens: 50, say: [11], do: {Nerea: {pose: 'rest', eyes: [-2.9, .8, -7.6]}}},
        {on: S, from: [-18, 1.4, .02], lens: 58, say: [12]},
        {on: N, over: S, side: 1, lens: 46, say: [13], alt: [{from: [-34, 1.45, 0]}]},
        {cam: [-3.1, 1.5, -4.0], look: [-1.8, 1.15, -6.7], lens: 38, say: [14], hold: .5},
        {on: N, from: [26, 1.5, .02], lens: 46, lensTo: 66, say: [15]},
        {on: S, from: [12, 1.35, .02], lens: 48, lensTo: 64, t: 3.2, things: {trece: {hide: true}}, do: {Nerea: {walk: [[-3.6, -4.8], [-4.0, -3.4]], v: 1}, Saúl: {eyes: N, face: N}}},
        {cam: [-1.6, 1.6, -2.2], look: [-3.0, 1.1, -7.0], lens: 26, t: 2.6, set: {Nerea: {hide: true}}, do: {Saúl: {eyes: [-2.9, .8, -7.6], face: [-2.9, .8, -7.6]}}, fade: .7}
      ]
    },
    at: {
      grillo: {
        at: {x: -184, z: 3617}, noCar: true, crowd: false,
        people: {Saúl: {x: -186.4, z: 3616.2, y: -1.36, a: PI / 2, eyes: 'otra'}, GrilloMar: {on: 'otra', x: 0, z: 1.15, y: .5, a: 0, pose: 'steer'}, Peón5: {on: 'otra', x: -.5, z: 2.6, y: .5, a: PI / 2, pose: 'stoop'}, Peón3: {on: 'otra', x: .45, z: 3.4, y: .5, a: -.4, pose: 'hips'}},
        boats: {otra: {kind: 'semirrigida', paint: 0x23272b, x: -163, z: 3601, a: 1.9, sea: .7}},
        things: {bidon: {kind: 'bidon', on: 'otra', x: 0, z: 2.9, y: .5}},
        shots: [
          {on: S, from: [-24, 1.7, .05], lens: 40, t: 2.6, hand: .4},
          {cam: [-181.6, .55, 3611.4, 1], look: [-163, 1.3, 3601, 1], lens: 50, t: 2.6, hand: .5, do: {Peón5: {pose: 'rest'}}},
          {boat: 'otra', cam: [-2.6, 1.9, -1.9], look: [0, 1.75, 1.15], lens: 48, t: 2.4, do: {GrilloMar: {eyes: [-220, 3, 3640, 1], pose: 'rest'}}, hand: .3},
          {on: S, from: [10, 1.3, .04], lens: 55, lensTo: 74, t: 2.8, hand: .3},
          {cam: [-190.4, 1.0, 3619.2, 1], look: [-150, .9, 3602, 1], lens: 38, t: 4, boats: {otra: {path: [[-120, 3640], [200, 3700]], v: 13}}, do: {GrilloMar: {pose: 'steer', eyes: null}}, fade: .5}
        ]
      }
    },
    close: {
      at: {x: -134, z: 1186}, hour: 20.1, weather: 'poniente', noCar: true, crowd: false,
      boats: {remedios: {kind: 'pesquero', berth: true, sea: .3}},
      people: {Curro: {x: -133.2, z: 1186.2, a: PI, pose: 'notes', eyes: 'cabo'}, Saúl: {x: -133.6, z: 1187.8, a: 0, eyes: 'cabo'}, Nerea: {x: -136.2, z: 1185.6, a: PI / 2, pose: 'crossed', eyes: C}},
      things: {cabo: {kind: 'cabo', held: C, x: 0, z: 0}, boya: {kind: 'buoy', x: -132.6, z: 1184.6, a: .4}, radio: {kind: 'radio', x: -138.1, z: 1186.9, y: .46, a: 1.9}, cajon: {kind: 'caja', x: -138.1, z: 1186.9, a: .2}, libreta: {kind: 'libreta', held: S, x: 0, z: 0, hide: true}},
      acts: {
        1: {do: {Saúl: {eyes: C}, Curro: {eyes: S}}},
        2: {do: {Curro: {pose: 'give', eyes: S}}, wait: .3},
        3: {do: {Curro: {pose: 'point'}}},
        4: {do: {Curro: {pose: 'give'}}, wait: .9},
        6: {do: {Curro: {pose: 'rest'}}},
        8: {do: {Curro: {eyes: 'boya'}}},
        10: {do: {Curro: {eyes: S}}, wait: .3},
        11: {do: {Saúl: {eyes: N}, Nerea: {eyes: S}}, wait: 1},
        12: {do: {Saúl: {eyes: [-120, 2.4, 1190, 1]}}, wait: .8}
      },
      shots: [
        {cam: [-141, 2.6, 1192.5], look: [-130, 1.2, 1184.5], lens: 28, t: 4, move: [1.2, -.2, 1.2], boats: {remedios: {x: -128.7, z: 1184.6, a: PI}}},
        {cam: [-132.5, 1.45, 1187.2], look: [-133.2, 1.1, 1186.2], lens: 44, say: [0], move: [0, -.05, .1]},
        {on: S, over: C, side: 1, lens: 46, say: [1]},
        {on: C, from: [24, 1.5, .02], lens: 50, say: [2], things: {cabo: {x: -132.9, z: 1185.2, y: 0}}},
        {on: S, from: [-22, 1.4, .02], lens: 54, say: [3]},
        {cam: [-134.4, 1.75, 1188.6], look: [-133.4, 1.42, 1186.8], lens: 46, say: [4], alt: [{on: C, from: [30, 1.4, 0]}]},
        {on: S, over: C, side: -1, lens: 50, say: [5]},
        {on: C, from: [-16, 1.35, .02], lens: 60, say: [6]},
        {on: S, from: [20, 1.4, .02], lens: 56, say: [7]},
        {on: C, over: S, side: 1, lens: 48, say: [8]},
        {cam: [-138.4, 1.6, 1183.2], look: [-133.2, 1.25, 1187], lens: 36, say: [9, 10]},
        {cam: [-137.2, 1.9, 1190.2], look: [-131, 1.5, 1184.6], lens: 28, t: 3.4, do: {Curro: {walk: [[-132, 1185.4], [-131.4, 1184.6]], v: 1.1, eyes: null}, Saúl: {eyes: C}, Nerea: {eyes: C}}},
        {on: N, from: [-20, 1.45, .02], lens: 50, say: [11], set: {Curro: {hide: true}, Saúl: {x: -133.8, z: 1187.4, a: -PI * .6}}},
        {on: S, from: [20, 1.4, .02], lens: 54, say: [12], hold: .8, weather: 'levante'},
        {cam: [-137.1, .95, 1187.9], look: [-138.2, .5, 1186.8], lens: 42, t: 2.4, sound: 'beep', move: [.1, 0, .15]},
        {cam: [-135.3, 1.75, 1188.5], look: [-133.9, 1.3, 1187.4], lens: 40, t: 2.8, do: {Saúl: {pose: 'notes', eyes: 'libreta'}}, things: {libreta: {held: S, hide: false}}},
        {cam: [-143, 3.2, 1194], look: [-126, 2, 1183], lens: 28, t: 4.2, move: [-1, .8, -1], fade: 1}
      ]
    }
  },
  H03: {
    open: {
      at: {x: -1292, z: 1580.5}, hour: 12, weather: 'despejado', noCar: true, crowd: false,
      people: {Grillo: {x: -1294.75, z: 1578.85, y: 51.78, a: PI / 2, pose: 'sitEat', eyes: 'cucurucho'}, Saúl: {x: -1290.4, z: 1590.5, a: 0, eyes: G}},
      cars: {ajeno: {kind: 'saloon', paint: 0xb9bec2, x: -1295.6, z: 1580.5, a: 0}},
      things: {cucurucho: {kind: 'churros', x: -1294.95, z: 1578.25, y: 52.22, a: .3}, churro: {kind: 'churro', held: G, x: 0, z: 0}},
      acts: {
        0: {do: {Grillo: {pose: 'sitGive', eyes: S}, Saúl: {eyes: G}}},
        2: {do: {Grillo: {pose: 'sitEat'}}},
        3: {do: {Saúl: {pose: 'crossed'}}, wait: .5},
        4: {do: {Grillo: {eyes: 'cucurucho'}}},
        5: {do: {Grillo: {eyes: S, pose: 'sit'}}},
        6: {wait: .9},
        8: {wait: .3},
        10: {do: {Grillo: {pose: 'sitGive'}}},
        12: {do: {Grillo: {eyes: [-1296, 52.5, 1570.5, 1], pose: 'sit'}}, wait: .4},
        14: {do: {Grillo: {eyes: S}}},
        15: {do: {Saúl: {eyes: [-1291, 51.5, 1577.5, 1]}}},
        16: {do: {Saúl: {eyes: G}}},
        19: {do: {Saúl: {pose: 'pockets'}}, wait: .8},
        22: {do: {Grillo: {pose: 'hips'}}}
      },
      shots: [
        {cam: [-1298, 1.75, 1574.6], look: [-1293.4, 1.15, 1581], lens: 28, t: 4.6, title: true, move: [.5, 0, .5], do: {Saúl: {walk: [[-1292.2, 1580.1]], v: 1.5}}},
        {on: G, from: [18, 1.7, .05], lens: 46, say: [0], do: {Saúl: {walk: [[-1292.6, 1579.2]], v: 1.4}}},
        {on: S, over: G, side: 1, lens: 44, say: [1], set: {Saúl: {x: -1292.7, z: 1579, a: -PI / 2, eyes: G}}, alt: [{from: [20, 1.6, 0]}]},
        {on: G, from: [-26, 1.4, .04], lens: 52, say: [2]},
        {on: S, from: [18, 1.4, .02], lens: 56, say: [3]},
        {cam: [-1291.4, 1.5, 1576.3], look: [-1294, 1.15, 1579.1], lens: 34, say: [4, 5]},
        {on: G, from: [10, 1.3, .03], lens: 52, lensTo: 66, say: [6]},
        {on: S, from: [-14, 1.35, .02], lens: 60, say: [7]},
        {on: G, over: S, side: -1, lens: 48, say: [8]},
        {on: S, over: G, side: -1, lens: 48, say: [9]},
        {on: G, from: [24, 1.5, .04], lens: 46, say: [10]},
        {on: S, from: [16, 1.35, .02], lens: 58, say: [11]},
        {cam: [-1290.9, 1.7, 1574.8], look: [-1293.7, 1.2, 1578.9], lens: 34, say: [12], set: {Grillo: {x: -1294.05, z: 1578.8, a: PI / 2, pose: 'rest', eyes: S}}, things: {churro: {x: -1295, z: 1578.45, y: 52.2}}, move: [-.3, 0, .3]},
        {on: S, over: G, side: 1, lens: 48, say: [13]},
        {on: G, from: [-18, 1.4, .02], lens: 54, say: [14]},
        {on: S, from: [22, 1.4, .02], lens: 56, say: [15]},
        {cam: [-1296.8, 1.75, 1576.3], look: [-1293.2, 1.3, 1579.1], lens: 34, lensTo: 44, say: [16]},
        {on: S, from: [-10, 1.35, .02], lens: 58, say: [17]},
        {on: G, over: S, side: -1, lens: 46, say: [18]},
        {on: S, over: G, side: -1, lens: 54, say: [19]},
        {on: G, from: [20, 1.4, .02], lens: 52, say: [20]},
        {on: S, from: [14, 1.5, .02], lens: 50, say: [21]},
        {cam: [-1291, 1.6, 1584.6], look: [-1293.6, 1.3, 1579], lens: 32, lensTo: 38, say: [22], hold: .6, fade: .6}
      ]
    },
    at: {
      azotea: {
        at: {x: -533, z: -141}, hour: 18.4, noCar: true,
        people: {Saúl: {x: -531.4, z: -141.4, y: 16.2, a: PI / 2, eyes: [-400, 22, -160, 1]}, Grillo: {x: -533.6, z: -139.6, y: 16.2, a: PI * .7, pose: 'hold', eyes: 'chaleco'}},
        things: {chaleco: {kind: 'chaleco', held: G, x: 0, z: 0}, prism: {kind: 'prismaticos', held: S, x: 0, z: 0}},
        acts: {
          0: {do: {Saúl: {eyes: G, face: G}}},
          1: {do: {Grillo: {eyes: 'chaleco'}}},
          3: {do: {Grillo: {eyes: S}}},
          4: {do: {Saúl: {pose: 'point', eyes: [-400, 24, -160, 1], face: [-400, 24, -160, 1]}, Grillo: {eyes: [-400, 24, -160, 1]}}},
          5: {do: {Saúl: {pose: 'rest', eyes: G, face: G}, Grillo: {pose: 'hold'}}},
          7: {do: {Grillo: {eyes: S}}},
          9: {do: {Grillo: {eyes: S}}, wait: 1.6}
        },
        shots: [
          {cam: [-537.4, 18.6, -136.6, 1], look: [-529, 17.1, -143.6, 1], lens: 26, t: 3.6, move: [.6, -.2, .7]},
          {on: S, from: [-24, 1.5, .03], lens: 48, say: [0]},
          {on: G, from: [22, 1.6, .02], lens: 42, say: [1]},
          {on: S, over: G, side: 1, lens: 48, say: [2]},
          {on: G, over: S, side: -1, lens: 48, say: [3]},
          {cam: [-534.4, 17.9, -141.9, 1], look: [-520, 18.2, -142.6, 1], lens: 32, say: [4], move: [0, .1, .5]},
          {on: G, from: [-18, 1.4, .02], lens: 52, say: [5]},
          {on: S, from: [12, 1.35, .02], lens: 60, say: [6]},
          {cam: [-530.2, 17.8, -138.4, 1], look: [-533, 17.35, -140.8, 1], lens: 34, say: [7]},
          {on: S, over: G, side: -1, lens: 52, say: [8]},
          {on: G, from: [10, 1.35, .02], lens: 56, t: 2.6},
          {on: G, from: [-22, 1.5, .02], lens: 44, say: [9], things: {chaleco: {x: -533.1, z: -140.6, y: 16.2, a: .5}}, do: {Grillo: {pose: 'rest', eyes: S}}, hold: .5},
          {cam: [-534.6, 17.5, -140.2, 1], look: [-505, 21, -146, 1], lens: 30, t: 3, move: [0, .3, .4], fade: .5}
        ]
      },
      viento: {
        at: {x: -134, z: 1160}, hour: 20.08, weather: 'despejado', noCar: true, crowd: false,
        boats: {suya: {kind: 'semirrigida', paint: 0x23272b, x: -128.1, z: 1150, a: PI, sea: .15}, chico: {kind: 'lancha', x: 20, z: 1175, a: -1.7, sea: 1, hide: true}},
        people: {'El de la lancha': {x: -132.4, z: 1158.6, a: PI / 2, pose: 'hips', eyes: [-60, 2, 1158, 1]}, Peón3: {x: -132.3, z: 1156.9, a: PI / 2, pose: 'crossed', eyes: [-60, 2, 1150, 1]}, Grillo: {x: -132.5, z: 1160.3, a: PI / 2, pose: 'pockets', eyes: [-60, 2, 1160, 1]}, Saúl: {x: -132.3, z: 1162, a: PI / 2, eyes: [-60, 2, 1164, 1]}},
        things: {noray: {kind: 'noray', x: -131.7, z: 1154.4}, s1: {kind: 'sombrilla', x: -138.4, z: 1159.6}, s2: {kind: 'sombrilla', x: -139.2, z: 1166}, s3: {kind: 'sombrilla', x: -139.4, z: 1172}, m1: {kind: 'mesita', x: -138.4, z: 1160.4}, m2: {kind: 'mesita', x: -139.2, z: 1166.8}, vaso: {kind: 'taza', x: -138.4, z: 1160.4, y: .74}},
        acts: {
          0: {do: {'El de la lancha': {face: S, eyes: S}, Saúl: {eyes: 'El de la lancha'}}},
          1: {do: {Grillo: {face: 'El de la lancha', eyes: 'El de la lancha', pose: 'rest'}}},
          2: {do: {'El de la lancha': {eyes: [-60, 1.4, 1150, 1]}}, wait: 1.8},
          3: {do: {Grillo: {eyes: S, face: S}}, wait: 1}
        },
        shots: [
          {cam: [-120.5, 3.4, 1168.4, 1], look: [-133, 3.9, 1158.6, 1], lens: 30, t: 4.2, move: [-1.2, .1, .6]},
          {cam: [-135.6, 4.5, 1160.6, 1], look: [-110, 2.2, 1158.6, 1], lens: 26, t: 3.4},
          {on: 'El de la lancha', from: [20, 1.6, .02], lens: 46, say: [0]},
          {cam: [-133.9, 4.5, 1163.6, 1], look: [-132.2, 4.15, 1160.4, 1], lens: 40, say: [1]},
          {on: S, from: [-12, 1.35, .02], lens: 50, lensTo: 64, t: 3, do: {Saúl: {eyes: [-60, 3, 1160, 1]}}},
          {cam: [-134.8, 3.9, 1163.8, 1], look: [-139, 3.6, 1160, 1], lens: 34, t: 2, weather: 'levante', sound: 'thud', things: {s1: {fly: [-1.6, .6, .8]}}, do: {'El de la lancha': {eyes: 's1', face: 's1'}, Grillo: {eyes: 's1'}}},
          {cam: [-133.4, 4.6, 1174.6, 1], look: [-140, 3.8, 1166, 1], lens: 30, t: 2.2, sound: 'crash', things: {s2: {fly: [-4.5, 1.6, 1.4]}, s3: {fly: [-3.2, 1.1, 1.2]}, s1: {hide: true}}},
          {cam: [-136.4, 5.2, 1157.2, 1], look: [-90, 1.6, 1166, 1], lens: 26, t: 4, weather: 'levante', now: true, hand: 1.1, boats: {chico: {hide: false, path: [[-60, 1190]], v: 5}, suya: {sea: 1}}, do: {Peón3: {pose: 'rest'}}},
          {cam: [-60, 2.6, 1168, 1], look: [10, 1.6, 1178, 1], lens: 50, t: 3, hand: 1.2, sound: 'beep'},
          {on: G, from: [-16, 1.4, .02], lens: 54, t: 2.2, hand: .8, do: {Grillo: {eyes: [-40, 2, 1170, 1], pose: 'rest'}}},
          {cam: [-128.4, 3.9, 1152.8, 1], look: [-131.7, 3.5, 1155, 1], lens: 36, say: [2], hand: .8, set: {'El de la lancha': {x: -131.75, z: 1154.4, y: 2.76, a: PI / 2, pose: 'sitSlump', eyes: [-60, 1.4, 1150, 1]}}, hold: .8},
          {on: G, over: S, side: -1, lens: 54, say: [3], hand: .7, hold: 1},
          {on: S, from: [14, 1.35, .02], lens: 56, t: 2.6, hand: .7, do: {Saúl: {eyes: G}}},
          {cam: [-141.6, 6.4, 1170, 1], look: [-126, 2.4, 1156, 1], lens: 26, t: 3.4, hand: 1, move: [-.6, .6, -.8], fade: .7}
        ]
      }
    },
    close: {
      set: 'cabina', hour: 20.3, weather: 'levante', stage: {marcha: 0, coche: true, fuera: 'mar'},
      people: {Saúl: {x: -.4, z: 0, a: 0, pose: 'sitEat', eyes: [-.4, 1.0, -.9]}, Grillo: {x: .4, z: 0, a: 0, pose: 'sitEat', eyes: [.4, 1, -.9]}},
      things: {b1: {kind: 'bocadillo', held: S, x: 0, z: 0}, b2: {kind: 'bocadillo', held: G, x: 0, z: 0}},
      acts: {
        0: {do: {Grillo: {eyes: S, pose: 'sit'}}, wait: .6},
        1: {do: {Saúl: {eyes: [-.4, 1.1, -3], pose: 'sit'}}},
        2: {do: {Grillo: {eyes: [.4, 1.1, -3]}}, wait: 1},
        3: {do: {Grillo: {pose: 'sitPhone', eyes: [.4, 1.1, -3]}, Saúl: {eyes: G}}, things: {b2: {x: .1, z: -.86, y: .86}}, wait: .5},
      },
      shots: [
        {cam: [0, 1.38, -1.8], look: [0, 1.1, 0], lens: 24, t: 3.4, hand: 1.3},
        {cam: [.1, 1.3, -1.6], look: [.36, 1.15, .02], lens: 34, say: [0], hand: 1.1},
        {cam: [1.4, 1.25, -.55], look: [-.32, 1.15, .02], lens: 32, say: [1], hand: 1.1},
        {cam: [-.15, 1.3, -1.5], look: [.42, 1.18, .02], lens: 40, say: [2], hand: 1},
        {cam: [.72, 1.25, -1.3], look: [-.4, 1.16, .02], lens: 42, lensTo: 52, t: 3.6, hand: 1, do: {Saúl: {eyes: [-.6, .95, -1.2]}}},
        {cam: [0, 1.32, .8], look: [.1, 1.05, -2], lens: 26, t: 1.8, sound: 'ring', hand: 1.2, do: {Grillo: {eyes: [.4, .6, -.3]}}},
        {cam: [.12, 1.3, -1.5], look: [.42, 1.17, .02], lens: 38, lensTo: 46, say: [3], hand: 1},
        {cam: [.9, 1.22, -1.15], look: [-.4, 1.17, .02], lens: 40, lensTo: 50, t: 3, hand: 1, do: {Saúl: {eyes: G}}, fade: .9}
      ]
    }
  },
  H04: {
    open: {
      set: 'relojeria', hour: 16, stage: {llave: true},
      people: {Chano: {x: -.3, z: -3.45, y: .16, a: PI, pose: 'sitTable', eyes: [-.3, 1.0, -2.55]}, Saúl: {x: .1, z: -.55, a: 0, eyes: CH}},
      things: {lupa: {kind: 'lupa', x: -.62, z: -2.6, y: 1.02}, mec: {kind: 'maquina', x: -.3, z: -2.5, y: 1.022}, cafe: {kind: 'taza', x: -1.2, z: -2.3, y: 1.0, hide: true}, libreta: {kind: 'libreta', held: S, x: 0, z: 0, hide: true}, abierta: {kind: 'abierta', x: -.28, z: -2.68, y: 1.022, a: PI, hide: true}},
      acts: {
        0: {wait: .4},
        2: {do: {Chano: {eyes: S}}},
        3: {do: {Saúl: {face: CH, eyes: CH}}},
        4: {do: {Chano: {eyes: [-.3, 1.0, -2.55]}}, sound: 'clink'},
        5: {do: {Chano: {eyes: S}}},
        6: {do: {Saúl: {walk: [[.1, -1.72]], face: CH}}},
        8: {do: {Chano: {pose: 'sitGive'}}, things: {cafe: {hide: false, x: -.05, z: -2.25}}, sound: 'clink'},
        9: {do: {Chano: {pose: 'sitTable'}}, wait: .5},
        11: {do: {Saúl: {eyes: [1.9, 1.7, -4.4]}}},
        12: {do: {Saúl: {eyes: CH}}},
        13: {wait: 1.2},
        14: {do: {Saúl: {eyes: 'libreta'}}},
        17: {do: {Chano: {eyes: S}}},
        18: {do: {Saúl: {eyes: [-.2, 1.0, -2.4]}}},
        19: {do: {Chano: {eyes: S}}, wait: .6},
        20: {do: {Saúl: {eyes: CH}}},
        22: {do: {Saúl: {eyes: CH}}},
        24: {do: {Saúl: {pose: 'pockets'}}}
      },
      shots: [
        {cam: [2.05, 1.95, -.4], look: [-.5, 1.25, -3.2], lens: 22, t: 4.4, title: true, move: [-.35, -.1, .1], sound: 'tick', do: {Saúl: {walk: [[.1, -1.5]], v: .8}}},
        {cam: [-1.35, 1.95, -2.5], look: [-2.4, 1.95, -2.1], lens: 34, t: 2.2, move: [.5, 0, 0], sound: 'tick'},
        {on: CH, from: [16, 1.35, .03], lens: 56, say: [0]},
        {cam: [1.75, 1.5, -3.6], look: [.75, 1.3, -1.6], lens: 30, t: 2.4, do: {Saúl: {walk: [[1.1, -1.65]], v: .9, eyes: [1.15, 1.1, -2.45]}}},
        {cam: [1.3, 1.62, -1.98], look: [1.15, 1.08, -2.5], lens: 48, lensTo: 60, t: 3, say: [1], set: {Saúl: {x: 1.1, z: -1.62, a: 0, eyes: [1.15, 1.1, -2.45]}}},
        {on: CH, from: [-26, 1.3, .06], lens: 56, say: [2]},
        {cam: [.35, 1.55, -3.0], look: [1.08, 1.5, -1.62], lens: 46, say: [3]},
        {cam: [1.7, 1.6, -1.25], look: [-.3, 1.22, -3.4], lens: 40, say: [4], things: {lupa: {x: -.05, z: -2.62}}},
        {on: S, from: [14, 1.4, .02], lens: 54, say: [5]},
        {cam: [-2.0, 1.75, -1.0], look: [.2, 1.2, -2.7], lens: 27, say: [6, 7], move: [.3, 0, .2]},
        {cam: [.62, 1.5, -2.0], look: [-.12, 1.06, -2.42], lens: 40, t: 1.8, say: [8]},
        {on: S, over: CH, side: 1, lens: 50, say: [9], alt: [{from: [18, 1.4, .02]}]},
        {on: CH, from: [10, 1.3, .03], lens: 60, say: [10]},
        {on: S, from: [-20, 1.45, .02], lens: 48, lensTo: 62, say: [11]},
        {on: CH, over: S, side: -1, lens: 50, say: [12], alt: [{from: [-14, 1.35, .03]}]},
        {on: S, from: [26, 1.3, -.1], lens: 44, t: 2.6, do: {Saúl: {pose: 'notes', eyes: 'libreta'}}, things: {libreta: {held: S, hide: false}}},
        {cam: [1.5, 1.7, -1.5], look: [-.25, 1.15, -2.95], lens: 34, t: 3, do: {Chano: {pose: 'sitTable', eyes: [-.3, .95, -2.7]}, Saúl: {pose: 'give', eyes: CH}}},
        {cam: [-.95, 1.7, -2.55], look: [-.28, 1.03, -2.62], lens: 44, t: 2.6, say: [13], do: {Saúl: {pose: 'rest'}, Chano: {eyes: [-.28, 1.0, -2.65]}}, things: {libreta: {held: undefined, x: -.28, z: -2.68, y: 1.025, a: PI, hide: true}, abierta: {hide: false}}},
        {on: S, from: [16, 1.4, .02], lens: 56, say: [14]},
        {on: CH, from: [-18, 1.25, .02], lens: 56, say: [15]},
        {on: S, over: CH, side: -1, lens: 52, say: [16], alt: [{from: [-16, 1.4, .02]}]},
        {on: CH, from: [12, 1.3, .02], lens: 60, say: [17]},
        {on: S, from: [-10, 1.35, .02], lens: 52, lensTo: 70, say: [18]},
        {on: CH, from: [6, 1.25, .02], lens: 60, lensTo: 72, t: 2.8, do: {Chano: {eyes: [-.28, 1.0, -2.65]}}},
        {cam: [1.4, 1.65, -1.6], look: [-.2, 1.15, -2.9], lens: 36, t: 2, do: {Chano: {pose: 'sitGive', eyes: S}, Saúl: {pose: 'give', eyes: CH}}, things: {abierta: {hide: true}, libreta: {held: S, hide: false}}, say: [19]},
        {on: S, from: [18, 1.4, .02], lens: 56, say: [20], do: {Saúl: {pose: 'rest'}}},
        {cam: [-1.1, 2.0, -3.3], look: [-2.4, 1.9, -3.0], lens: 40, t: 2, move: [0, 0, .25], sound: 'tick'},
        {cam: [1.1, 2.1, -3.2], look: [.6, 2.0, -4.6], lens: 36, t: 2, move: [-.4, 0, 0], sound: 'tick'},
        {on: CH, from: [0, 1.2, .02], lens: 62, lensTo: 76, t: 3, sound: 'tick', do: {Chano: {pose: 'sitTable', eyes: [.4, 1.1, -1.8]}}},
        {on: CH, from: [-14, 1.25, .02], lens: 60, say: [21], do: {Chano: {eyes: S}}},
        {on: S, from: [12, 1.35, .02], lens: 58, say: [22]},
        {cam: [1.9, 1.7, -2.0], look: [-1.0, 1.4, -3.9], lens: 30, lensTo: 38, say: [23], set: {Chano: {x: -.5, z: -3.35, y: 0, a: -PI * .8, pose: 'rest', eyes: [-1, 1.75, -4.5]}}, do: {Chano: {walk: [[-1.0, -3.55]], v: .7, pose: 'rest', eyes: [-1.2, 1.8, -4.5]}}},
        {on: S, from: [-16, 1.4, .02], lens: 54, say: [24], set: {Chano: {x: -.5, z: -3.05, y: 0, a: PI * .92, pose: 'rest', eyes: S}}},
        {cam: [.75, 1.6, -1.15], look: [-.5, 1.5, -3.05], lens: 38, lensTo: 48, say: [25], hold: 1, fade: .8}
      ]
    },
    close: {
      at: {x: 1244, z: 5886}, hour: 20.15, weather: 'despejado', noCar: true, crowd: false,
      people: {Chano: {x: 1246.22, z: 5887.69, a: 2.55, pose: 'rail', eyes: [1290, 12, 5960, 1]}, Saúl: {x: 1245.3, z: 5888.3, a: 2.55, pose: 'hold', eyes: [1290, 12, 5960, 1]}},
      things: {reloj: {kind: 'reloj', held: CH, x: 0, z: 0}, sobre: {kind: 'sobre', held: CH, x: 0, z: 0, hide: true}},
      acts: {
        0: {do: {Chano: {eyes: 'reloj'}}},
        2: {do: {Chano: {eyes: S}}},
        4: {do: {Chano: {eyes: S, pose: 'rest', face: S}}},
        5: {do: {Saúl: {pose: 'rest'}}},
        6: {do: {Chano: {eyes: S}}},
        7: {wait: .5},
        10: {do: {Chano: {pose: 'give', eyes: S}}},
        11: {do: {Chano: {pose: 'rest'}}},
        12: {wait: .3}
      },
      shots: [
        {cam: [1239.6, 1.9, 5882.6], look: [1248.4, 1.2, 5890.4], lens: 26, t: 4, move: [.5, 0, .5]},
        {on: CH, from: [-34, 1.35, .02], lens: 52, say: [0]},
        {on: S, from: [26, 1.35, .02], lens: 56, say: [1]},
        {cam: [1243.2, 1.6, 5889.3], look: [1246, 1.35, 5887.9], lens: 38, say: [2, 3], move: [.2, 0, 0]},
        {on: CH, over: S, side: 1, lens: 50, say: [4], alt: [{from: [24, 1.4, .02]}]},
        {on: S, from: [22, 1.0, -.38], lens: 52, t: 2, do: {Saúl: {eyes: [1245.7, 24.6, 5889, 1]}}},
        {on: S, from: [-18, 1.4, .02], lens: 52, lensTo: 62, say: [5], do: {Saúl: {eyes: [1290, 12, 5960, 1]}}},
        {on: CH, from: [20, 1.35, .02], lens: 58, say: [6]},
        {on: S, from: [12, 1.3, .02], lens: 58, lensTo: 68, say: [7]},
        {cam: [1245.2, 2.3, 5887.4], look: [1290, -8, 5950], lens: 24, t: 4, weather: 'levante', move: [0, .2, .3], do: {Chano: {face: [1290, 20, 5950, 1], eyes: [1290, 12, 5950, 1]}}},
        {cam: [1241.4, 1.7, 5885.2], look: [1247.4, 1.25, 5889.4], lens: 30, t: 3, weather: 'levante', now: true, hand: 1.2, sound: 'whoosh', do: {Saúl: {pose: 'brow'}, Chano: {pose: 'rest'}}},
        {on: CH, from: [16, 1.2, -.1], lens: 50, t: 1.8, hand: .8, do: {Chano: {pose: 'hold', eyes: 'reloj'}}},
        {on: CH, from: [-22, 1.5, .02], lens: 42, say: [8], hand: .9, do: {Chano: {eyes: S, face: S, pose: 'rest'}}},
        {on: S, from: [14, 1.35, .02], lens: 54, t: 1.8, hand: .7, do: {Saúl: {pose: 'rest', eyes: CH, face: CH}}},
        {cam: [1244.0, 1.45, 5886.3], look: [1245.8, 1.2, 5888.1], lens: 38, say: [9], hand: .7, things: {reloj: {hide: true}, sobre: {held: CH, hide: false}}, do: {Chano: {pose: 'give'}}},
        {on: CH, over: S, side: -1, lens: 46, say: [10], hand: .6, things: {sobre: {held: S}}, alt: [{from: [-24, 1.5, .02]}]},
        {on: S, from: [-14, 1.35, .02], lens: 56, say: [11], hand: .6},
        {on: CH, from: [18, 1.4, .02], lens: 54, say: [12], hand: .6},
        {cam: [1247.0, 1.9, 5889.0], look: [1238, 1.0, 5881], lens: 28, t: 3.4, hand: .8, things: {sobre: {hide: true}}, do: {Saúl: {walk: [[1234, 5882.6]], v: 2.1, eyes: null}, Chano: {eyes: [1236, 25, 5883, 1]}}},
        {on: CH, from: [24, 1.7, .04], lens: 42, lensTo: 60, t: 5, hand: .6, set: {Chano: {x: 1246.22, z: 5887.69, a: 2.75, pose: 'rail', eyes: [1240, 20, 6400, 1]}, Saúl: {hide: true}}, hold: .8, fade: 1.2}
      ]
    }
  },
  H05: {
    at: {
      comida: {
        set: 'comedor', hour: 14.2, stage: {platos: 'llenos', puerta: 'cerrada'},
        people: {Encarna: {x: .1, z: -3.7, a: PI, pose: 'hold', eyes: C}, Curro: {x: -.92, z: -2.2, a: PI / 2, pose: 'sitTable', eyes: E}, Nerea: {x: 1.12, z: -2.45, a: -PI / 2, pose: 'sitTable', eyes: E}, Grillo: {x: 1.12, z: -1.85, a: -PI / 2, pose: 'sitEat', eyes: [.6, .8, -1.85]}, Saúl: {x: .1, z: -1.22, a: 0, pose: 'sitTable', eyes: C}},
        things: {sobre: {kind: 'sobre', held: S, x: 0, z: 0, hide: true}, plato: {kind: 'plato', held: E, x: 0, z: 0}, tenedor: {kind: 'tenedor', x: -.62, z: -2.02, y: .766}},
        acts: {
          0: {do: {Encarna: {pose: 'give', eyes: C}}},
          1: {do: {Curro: {eyes: E}}},
          2: {do: {Encarna: {pose: 'hips', eyes: G}}},
          3: {do: {Grillo: {pose: 'sitTable', eyes: E}}},
          4: {do: {Nerea: {eyes: E}}},
          5: {do: {Encarna: {eyes: N}}},
          7: {do: {Grillo: {pose: 'sitGive', eyes: 'sobre'}}},
          8: {do: {Curro: {eyes: 'sobre'}, Grillo: {pose: 'sitTable'}}, wait: .5},
          9: {do: {Curro: {eyes: S}}},
          12: {do: {Encarna: {eyes: S}}},
          15: {do: {Grillo: {eyes: [.62, .78, -1.85]}, Nerea: {eyes: S}}, wait: .4},
          17: {do: {Curro: {eyes: S}}, wait: .3},
          18: {wait: .7},
          20: {do: {Saúl: {eyes: C}}},
          26: {do: {Saúl: {pose: 'sitGive'}}},
          27: {do: {Saúl: {pose: 'sitTable'}}},
          29: {do: {Nerea: {eyes: S}}},
          30: {do: {Curro: {eyes: [-.4, .78, -2.2]}, Encarna: {eyes: S}, Grillo: {eyes: S}}},
          31: {do: {Encarna: {eyes: C}, Grillo: {eyes: C}, Nerea: {eyes: C}}}
        },
        shots: [
          {cam: [-2.2, 2.05, -.35], look: [.35, 1.0, -2.5], lens: 22, t: 4, move: [.4, -.1, .2]},
          {on: E, from: [16, 1.6, .02], lens: 42, say: [0]},
          {on: C, from: [-18, 1.3, .06], lens: 52, say: [1]},
          {cam: [-.75, 1.5, -.75], look: [.6, 1.1, -2.6], lens: 32, say: [2]},
          {on: G, from: [14, 1.25, .04], lens: 50, say: [3]},
          {on: N, from: [-16, 1.3, .04], lens: 54, say: [4], set: {Encarna: {x: .1, z: -3.05, a: PI, pose: 'sitTable', eyes: N}}, things: {plato: {hide: true}}},
          {on: E, from: [8, 1.4, .03], lens: 48, lensTo: 60, say: [5], hold: .4},
          {cam: [-1.7, 1.65, -1.1], look: [.6, 1.05, -2.2], lens: 30, t: 2.4, do: {Encarna: {eyes: [.1, .78, -2.6]}, Grillo: {eyes: E}, Curro: {eyes: [-.4, .78, -2.2]}, Saúl: {eyes: [2.3, 1.13, -.75]}}},
          {cam: [1.25, 1.42, -.85], look: [2.3, 1.12, -.75], lens: 40, lensTo: 56, t: 3},
          {on: S, from: [-20, 1.3, .03], lens: 54, t: 2.6, do: {Saúl: {eyes: [.1, .8, -1.7], pose: 'sitGive'}}, things: {sobre: {held: S, hide: false}}},
          {cam: [.55, 1.35, -1.2], look: [-.3, .8, -2.05], lens: 42, say: [6], things: {sobre: {x: -.3, z: -1.95, y: .765, a: .4, hide: false}}, do: {Saúl: {eyes: C}, Curro: {eyes: 'sobre'}}},
          {on: G, from: [-14, 1.3, .04], lens: 50, say: [7]},
          {on: C, from: [12, 1.3, .05], lens: 56, say: [8]},
          {on: S, from: [16, 1.25, .03], lens: 54, say: [9]},
          {on: C, from: [-10, 1.25, .04], lens: 62, say: [10]},
          {on: S, over: C, side: 1, lens: 46, say: [11], alt: [{from: [-18, 1.3, .03]}]},
          {on: E, from: [-12, 1.35, .03], lens: 52, say: [12]},
          {on: C, from: [20, 1.3, .04], lens: 54, say: [13]},
          {on: S, from: [-14, 1.25, .03], lens: 56, say: [14]},
          {cam: [-.2, 1.4, -1.0], look: [1.12, 1.12, -1.95], lens: 42, say: [15]},
          {on: S, from: [10, 1.2, .03], lens: 60, say: [16]},
          {on: C, from: [4, 1.2, .04], lens: 60, lensTo: 72, say: [17]},
          {on: S, from: [-6, 1.2, .03], lens: 62, say: [18]},
          {cam: [.35, 1.35, -1.35], look: [-.5, .8, -2.1], lens: 44, t: 2.6, sound: 'clink', do: {Curro: {pose: 'sitGive', eyes: 'sobre'}}, things: {sobre: {x: -.02, z: -1.75, y: .765, a: .1}}},
          {on: C, over: S, side: -1, lens: 46, say: [19], do: {Curro: {pose: 'sitTable', eyes: S}}, alt: [{from: [22, 1.3, .04]}]},
          {on: S, from: [18, 1.2, .03], lens: 58, say: [20]},
          {on: C, from: [-16, 1.25, .04], lens: 58, say: [21]},
          {on: S, over: C, side: -1, lens: 48, say: [22], alt: [{from: [12, 1.25, .03]}]},
          {on: C, from: [8, 1.2, .04], lens: 64, say: [23]},
          {cam: [1.9, 1.75, -3.6], look: [-.1, 1.0, -1.6], lens: 28, say: [24], move: [0, 0, .3]},
          {on: C, from: [-4, 1.2, .04], lens: 66, say: [25]},
          {on: S, from: [-20, 1.25, .03], lens: 54, say: [26]},
          {on: C, from: [14, 1.2, .04], lens: 60, say: [27]},
          {on: S, from: [6, 1.25, .03], lens: 50, lensTo: 64, say: [28], set: {Saúl: {x: .1, z: -1.0, a: 0, pose: 'rest', y: 0, eyes: C}}},
          {on: N, from: [18, 1.3, .04], lens: 54, say: [29]},
          {cam: [.75, 1.35, -3.35], look: [.05, 1.4, -1.0], lens: 36, lensTo: 50, say: [30], hand: .3},
          {cam: [2.0, 1.8, -3.9], look: [-.9, 1.05, -1.8], lens: 27, t: 2.4, sound: 'thud', set: {Curro: {x: -1.5, z: -1.75, a: PI * .7, pose: 'rest', eyes: [-2.6, 1.2, -.55]}}, stage: {platos: 'medias', puerta: 'cerrada'}, things: {tenedor: {x: -1.1, z: -1.5, y: .01}}},
          {on: E, from: [-14, 1.35, .03], lens: 50, say: [31]},
          {cam: [-.3, 1.6, -1.5], look: [-2.2, 1.4, -.65], lens: 32, say: [32], set: {Curro: {x: -1.95, z: -.75, a: 1.9, pose: 'rest', eyes: E}}, do: {Saúl: {eyes: C}}},
          {cam: [-.2, 1.55, -1.7], look: [-2.6, 1.1, -.55], lens: 34, t: 2.2, stage: {platos: 'medias', puerta: 'abierta'}, sound: 'thud', do: {Curro: {walk: [[-3.3, -.55]], v: 1.3, eyes: null}}},
          {cam: [-.9, 1.45, -3.3], look: [.2, .8, -2.0], lens: 30, t: 3, stage: {platos: 'medias', puerta: 'cerrada'}, sound: 'thud', set: {Curro: {hide: true}}, do: {Encarna: {eyes: [-.4, .78, -2.2]}, Nerea: {eyes: E}}},
          {cam: [-2.0, 1.15, -.5], look: [-.8, .62, -1.4], lens: 24, t: 3, set: {Grillo: {x: -.75, z: -1.3, a: -2.4, pose: 'crouch', eyes: 'tenedor'}}},
          {cam: [-1.9, 1.7, -3.7], look: [.3, 1.05, -1.6], lens: 30, lensTo: 40, t: 4, set: {Grillo: {x: -.8, z: -1.45, a: 1.2, pose: 'hold', eyes: 'tenedor'}}, things: {tenedor: {held: G}}, do: {Saúl: {eyes: 'sobre'}, Encarna: {eyes: [-.4, .78, -2.2]}}, fade: 1}
        ]
      }
    },
    close: {
      at: {x: 330, z: 1236}, hour: 23.4, weather: 'levante', noCar: true, crowd: false,
      boats: {remedios: {kind: 'pesquero', x: 352, z: 1238, a: -1.883, path: [[284, 1260]], v: .7, sea: .85}},
      people: {Curro: {on: 'remedios', x: 0, z: -1.3, y: .5, a: 0, pose: 'steer', eyes: [-200, 3, 1190, 1]}, Saúl: {on: 'remedios', x: .72, z: .5, y: .5, a: 1.3, pose: 'stoop', eyes: [352, 0, 1238, 1]}},
      things: {cubo: {kind: 'cubo', on: 'remedios', x: 1.05, z: .15, y: .5}, llavin: {kind: 'contacto', on: 'remedios', x: .32, z: -1.92, y: 1.42}},
      acts: {
        0: {do: {Curro: {eyes: [-200, 3, 1190, 1]}}},
        1: {do: {Saúl: {eyes: [352, 1, 1238, 1]}}},
        2: {do: {Curro: {eyes: S}}},
        3: {do: {Saúl: {pose: 'rest', eyes: C}}, wait: .3},
        4: {wait: 2.4},
        5: {do: {Saúl: {pose: 'rest', eyes: C}}, wait: .6},
        6: {do: {Curro: {eyes: [-200, 3, 1190, 1]}}},
        7: {wait: .4},
        8: {wait: 1.3, sound: 'crash'},
        10: {do: {Curro: {eyes: S}}, wait: 1},
        11: {wait: .8},
        12: {wait: 1.2},
        14: {wait: .4},
        15: {wait: .5}
      },
      shots: [
        {boat: 'remedios', cam: [7.5, 3.4, -9], look: [0, 1.4, 0], lens: 28, t: 4.4, move: [-1, 0, .6]},
        {boat: 'remedios', cam: [2.6, 2.3, 2.6], look: [.2, 1.45, -.9], lens: 30, t: 2.6, hand: .8},
        {boat: 'remedios', cam: [-.6, 2.08, -2.5], look: [0, 1.98, -1.3], lens: 30, say: [0], hand: .6},
        {boat: 'remedios', cam: [.2, 2.1, -1.55], look: [.72, 1.98, .5], lens: 34, say: [1], hand: .6},
        {boat: 'remedios', cam: [1.7, 2.05, 1.7], look: [.05, 1.85, -1.2], lens: 36, say: [2], hand: .6},
        {boat: 'remedios', cam: [1.45, 2.1, -.75], look: [.74, 2.02, .5], lens: 42, say: [3], hand: .6},
        {boat: 'remedios', cam: [.62, 2.05, -1.05], look: [.3, 1.45, -1.95], lens: 40, t: 2, say: [4], hand: .5},
        {boat: 'remedios', cam: [.2, 2.1, -1.55], look: [.72, 1.98, .5], lens: 44, say: [5], hand: .6},
        {boat: 'remedios', cam: [-.6, 2.08, -2.5], look: [0, 1.82, -1.3], lens: 32, lensTo: 42, say: [6], hand: .5},
        {boat: 'remedios', cam: [0, 2.15, -2.45], look: [.45, 1.9, .3], lens: 32, say: [7], hand: .6},
        {boat: 'remedios', cam: [.62, 2.05, -2.35], look: [0, 2.0, -1.3], lens: 44, t: 2.2, hand: .5, do: {Curro: {eyes: S}}},
        {boat: 'remedios', cam: [7.5, 2.2, -4], look: [0, 1.7, -.4], lens: 34, say: [8], hand: 1.6, sound: 'crash', do: {Saúl: {pose: 'rail'}}},
        {boat: 'remedios', cam: [1.45, 2.1, -.75], look: [.74, 2.02, .5], lens: 48, say: [9], hand: .7, do: {Saúl: {pose: 'rest', eyes: C}}},
        {boat: 'remedios', cam: [-.6, 2.08, -2.5], look: [0, 1.98, -1.3], lens: 40, say: [10], hand: .5},
        {boat: 'remedios', cam: [.2, 2.1, -1.55], look: [.72, 1.98, .5], lens: 46, lensTo: 58, say: [11], hand: .5, do: {Saúl: {eyes: 'cubo'}}},
        {boat: 'remedios', cam: [.62, 2.05, -2.35], look: [0, 2.0, -1.3], lens: 50, say: [12], hand: .5},
        {boat: 'remedios', cam: [1.45, 2.1, -.75], look: [.74, 2.02, .5], lens: 52, say: [13], hand: .5},
        {boat: 'remedios', cam: [.75, 2.1, -.15], look: [0, 1.95, -1.3], lens: 40, say: [14], hand: .5},
        {boat: 'remedios', cam: [.2, 2.1, -1.55], look: [.72, 1.98, .5], lens: 52, lensTo: 64, say: [15], hand: .5},
        {boat: 'remedios', cam: [1.9, 2.1, .9], look: [.1, 1.75, -1.2], lens: 36, t: 3.6, hand: .5, set: {Saúl: {x: .5, z: -.95, y: .5, a: 0, pose: 'rest', eyes: [-200, 2, 1190, 1]}, Curro: {x: 0, z: -1.3, y: .5, a: .25, pose: 'give', eyes: S}}},
        {boat: 'remedios', cam: [-2.6, 3.2, 7.5], look: [0, 1.8, -8], lens: 28, t: 4.6, move: [0, .8, -.6], fade: 1.4}
      ]
    }
  },
  H06: {
    open: {
      set: 'relojeria', hour: 18.2, stage: {llave: true},
      people: {Chano: {x: -1.55, z: -7.5, a: -.4, pose: 'give', eyes: [-1.9, 1.5, -8.1]}, Saúl: {x: .15, z: -5.75, a: -.35, pose: 'pockets', eyes: [.4, .8, -6.8]}},
      things: {pipas: {kind: 'pipas', held: CH, x: 0, z: 0}, vaso: {kind: 'taza', x: .28, z: -6.62, y: .76}},
      acts: {
        0: {do: {Chano: {pose: 'give', eyes: [-1.9, 1.5, -8.1]}}, wait: .5},
        1: {do: {Saúl: {eyes: CH}}},
        2: {do: {Chano: {eyes: S}, Saúl: {eyes: [.4, .8, -6.8]}}},
        4: {do: {Chano: {pose: 'rest'}}},
        5: {do: {Saúl: {eyes: CH}}, wait: .3},
        6: {wait: .8, sound: 'clink'},
        8: {do: {Chano: {eyes: [0, .8, -6.7]}}, wait: .5},
        10: {do: {Chano: {eyes: S}}},
        11: {wait: .7},
        12: {do: {Chano: {eyes: [0, .8, -6.7]}}, wait: 1}
      },
      shots: [
        {cam: [-.95, 1.62, -8.2], look: [-1.8, 1.5, -8.02], lens: 34, t: 3.2, move: [.12, 0, 0], title: true},
        {cam: [1.7, 1.95, -5.0], look: [-1.0, 1.15, -7.4], lens: 24, t: 2.6, move: [-.3, 0, .1]},
        {cam: [-.45, 1.58, -6.5], look: [-1.5, 1.45, -7.5], lens: 36, say: [0]},
        {on: S, from: [16, 1.4, .02], lens: 52, say: [1]},
        {on: CH, over: S, side: 1, lens: 48, say: [2], do: {Chano: {face: S}}, alt: [{from: [-20, 1.5, .02]}]},
        {on: S, from: [-14, 1.35, .02], lens: 58, say: [3]},
        {on: CH, from: [18, 1.4, .02], lens: 54, say: [4]},
        {on: S, from: [8, 1.3, .02], lens: 60, say: [5]},
        {cam: [-1.2, 1.55, -7.2], look: [-1.9, 1.5, -8.1], lens: 46, t: 1.6, sound: 'clink', do: {Chano: {pose: 'reach', face: [-1.9, 1.5, -8.1], eyes: [-1.9, 1.5, -8.1]}}},
        {cam: [1.7, 1.75, -7.9], look: [-.5, .5, -6.6], lens: 27, say: [6], set: {Chano: {x: -.75, z: -6.7, a: PI / 2, pose: 'sitTable', eyes: S}, Saúl: {x: .75, z: -6.7, a: -PI / 2, pose: 'sitTable', eyes: CH}}, things: {pipas: {x: -.2, z: -6.85, y: .76}}},
        {on: S, from: [18, 1.3, .03], lens: 54, say: [7]},
        {on: CH, from: [-14, 1.3, .03], lens: 50, lensTo: 62, say: [8]},
        {on: S, over: CH, side: -1, lens: 50, say: [9], alt: [{from: [-16, 1.3, .03]}]},
        {on: CH, from: [20, 1.3, .03], lens: 54, say: [10]},
        {on: S, from: [-8, 1.25, .03], lens: 62, say: [11]},
        {on: CH, from: [6, 1.25, .03], lens: 62, lensTo: 74, say: [12], hold: .8},
        {cam: [-2.15, 1.75, -7.0], look: [.1, 1.05, -6.6], lens: 26, t: 2.6, move: [0, 0, -.1], sound: 'tick', fade: .8}
      ]
    },
    at: {
      escucha: {
        at: {x: -800, z: -5100}, hour: 20.9, weather: 'despejado', noCar: true, crowd: false,
        cars: {negro: {kind: 'crossover', paint: 0x15181c, x: -811, z: -5093, a: .5}},
        people: {Quini: {x: -809.88, z: -5091.82, a: -.59, pose: 'pockets', eyes: K}, Cotán: {x: -810.62, z: -5092.92, y: 1.32, a: 1.5, pose: 'sitEat', eyes: 'naranja'}, Matón: {x: -812.8, z: -5096.8, a: 2.2, pose: 'crossed'}, Saúl: {x: -789, z: -5106, a: -1.1, pose: 'crouch', eyes: 'Quini'}},
        things: {naranja: {kind: 'naranja', held: K, x: 0, z: 0}, luz: {kind: 'farol', x: -811, z: -5093, y: 1.58}, j1: {kind: 'junco', x: -790.7, z: -5104.2, a: .6}, j2: {kind: 'junco', x: -790.2, z: -5103.1, a: 2.1}, j3: {kind: 'junco', x: -791.6, z: -5107.4, a: 1.1}, garza: {kind: 'garza', x: -787.4, z: -5104.2, y: .1, a: 1.2, hide: true}},
        acts: {
          0: {do: {Quini: {eyes: K}}},
          1: {do: {Cotán: {eyes: 'naranja'}}, wait: .4},
          3: {do: {Cotán: {eyes: 'naranja'}}},
          5: {do: {Cotán: {pose: 'sit', eyes: 'Quini'}}, wait: 1.2},
          7: {do: {Cotán: {eyes: [-830, 2, -5110, 1]}}, wait: .8}
        },
        shots: [
          {cam: [-786.6, 1.5, -5107.9], look: [-806, 1.1, -5095], lens: 34, t: 3.6, move: [.3, 0, 0]},
          {cam: [-807.3, 1.75, -5092.6], look: [-810.3, 1.25, -5092.5], lens: 32, say: [0]},
          {cam: [-809.0, 1.5, -5095.2], look: [-810.55, 1.2, -5092.9], lens: 44, say: [1]},
          {cam: [-808.2, 1.6, -5094.0], look: [-809.8, 1.45, -5091.9], lens: 52, say: [2]},
          {on: S, from: [-20, 1.5, .1], lens: 48, t: 2.2, do: {Saúl: {eyes: 'Quini'}}},
          {cam: [-808.75, 1.45, -5092.5], look: [-810.55, 1.2, -5092.92], lens: 44, say: [3]},
          {cam: [-808.0, 1.65, -5093.0], look: [-809.85, 1.5, -5091.85], lens: 56, say: [4]},
          {cam: [-809.0, 1.45, -5095.2], look: [-810.6, 1.22, -5092.92], lens: 66, lensTo: 76, say: [5]},
          {cam: [-808.2, 1.6, -5094.0], look: [-809.88, 1.52, -5091.85], lens: 66, say: [6]},
          {cam: [-808.75, 1.45, -5092.5], look: [-810.6, 1.22, -5092.92], lens: 54, lensTo: 66, say: [7]},
          {on: S, from: [10, 1.3, .1], lens: 56, t: 1.8},
          {cam: [-783.6, 1.1, -5101.4], look: [-787.6, 1.5, -5104.6], lens: 30, t: 2, sound: 'whoosh', things: {garza: {hide: false}}, do: {Saúl: {eyes: 'garza'}}},
          {cam: [-800.5, 1.8, -5098.2], look: [-810, 1.3, -5093.4], lens: 34, t: 2.4, sound: 'thud', do: {Quini: {face: S, eyes: S, pose: 'rest'}, Cotán: {eyes: S}, Matón: {face: S, eyes: S, pose: 'point'}}, fade: .4}
        ]
      },
      carretera: {
        at: {x: -412, z: -5340}, hour: 20.98, weather: 'despejado', noCar: true, crowd: false,
        cars: {negro: {kind: 'crossover', paint: 0x15181c, x: -401.5, z: -5347, a: -2.14}},
        people: {Saúl: {x: -410, z: -5341.5, a: 1, pose: 'cuffed', eyes: [-403, 2.9, -5346, 1]}, Matón: {x: -409.75, z: -5340.85, a: 1.35, pose: 'reach'}, Peón6: {x: -410.55, z: -5342.0, a: .65, pose: 'reach'}, Cotán: {x: -404.6, z: -5347.2, a: -2.14, pose: 'work', eyes: S}},
        things: {faros: {kind: 'faros', x: -401.5, z: -5347}, panuelo: {kind: 'panuelo', held: K, x: 0, z: 0}, movil: {kind: 'movil', x: -409.62, z: -5341.75, y: 1.22, a: 1, hide: true}},
        acts: {
          0: {do: {Cotán: {pose: 'point', eyes: 'Matón'}, Matón: {eyes: K}}, wait: .8},
          1: {do: {Saúl: {pose: 'rest', eyes: K}}, wait: .4},
          2: {do: {Cotán: {pose: 'pockets', eyes: S}}},
          4: {wait: .5},
          6: {do: {Cotán: {pose: 'rest'}}},
          8: {do: {Cotán: {eyes: [-404, 1.2, -5338]}}, wait: .6},
          9: {do: {Cotán: {eyes: 'movil'}}},
          11: {do: {Saúl: {eyes: [-384, 2.6, -5309, 1]}}, wait: 1.6},
          12: {wait: 2.2},
          13: {do: {Saúl: {eyes: [-404, .4, -5338]}}, wait: .7}
        },
        shots: [
          {cam: [-411.6, 1.75, -5339.9], look: [-403.6, 1.15, -5346], lens: 28, t: 2.6, sound: 'whoosh'},
          {on: S, from: [0, 1.6, .02], lens: 40, t: 2.2, hand: .9},
          {cam: [-407.6, 1.5, -5340.4], look: [-404.4, 1.4, -5346.6], lens: 34, t: 3.2, do: {Cotán: {walk: [[-408.15, -5342.75]], v: 1.1}}},
          {on: K, from: [18, 1.3, .02], lens: 50, t: 2.4, set: {Cotán: {x: -408.15, z: -5342.75, a: -2.14, pose: 'work', eyes: S}}},
          {cam: [-405.4, 1.6, -5342.0], look: [-409.7, 1.3, -5341.6], lens: 34, say: [0]},
          {on: S, over: K, side: 1, lens: 44, say: [1], set: {Matón: {x: -410.6, z: -5339.7, a: 1.6, pose: 'crossed', eyes: S}, Peón6: {x: -411.7, z: -5342.4, a: .8, pose: 'rest', eyes: K}}, things: {panuelo: {hide: true}}, alt: [{from: [16, 1.4, .02]}]},
          {on: K, from: [-16, 1.35, .02], lens: 52, say: [2]},
          {on: S, from: [14, 1.3, .02], lens: 56, say: [3]},
          {on: K, over: S, side: -1, lens: 46, say: [4], alt: [{from: [20, 1.4, .02]}]},
          {on: S, from: [-10, 1.25, .02], lens: 60, say: [5]},
          {on: K, from: [10, 1.3, .03], lens: 48, lensTo: 66, say: [6]},
          {on: S, from: [18, 1.25, .02], lens: 60, say: [7]},
          {on: K, from: [-22, 1.3, .02], lens: 60, say: [8]},
          {cam: [-409.86, 1.62, -5341.6], look: [-409.62, 1.22, -5341.75], lens: 44, t: 2.6, sound: 'ring', things: {movil: {hide: false}}, do: {Saúl: {eyes: 'movil', pose: 'give'}}},
          {on: K, from: [8, 1.3, .02], lens: 52, say: [9], things: {movil: {hide: true}}, sound: 'ring'},
          {cam: [-413.2, 1.9, -5338.6], look: [-400, 1.3, -5342], lens: 30, t: 4, sound: 'thud', set: {Cotán: {hide: true}, Matón: {hide: true}, Peón6: {hide: true}, Saúl: {x: -410, z: -5341.5, a: 1.4, pose: 'hold', eyes: [-390, 2.6, -5325, 1]}}, cars: {negro: {x: -403.6, z: -5343, a: 2.6, path: [[-399.1, -5335.5], [-392.5, -5328.4], [-388.4, -5316.5], [-382.8, -5306.8], [-374, -5290]], v: 9}}},
          {on: S, from: [24, 1.35, .02], lens: 50, say: [10], do: {Saúl: {pose: 'phone', eyes: [-384, 2.6, -5309, 1]}}},
          {on: S, from: [-20, 1.3, .02], lens: 54, lensTo: 64, say: [11]},
          {cam: [-411.2, 1.7, -5343], look: [-396, 1.5, -5333], lens: 32, say: [12]},
          {on: S, from: [6, 1.2, .02], lens: 60, lensTo: 74, say: [13], hold: 1},
          {cam: [-419, 3.4, -5350], look: [-408, 1.2, -5340], lens: 28, t: 4, move: [0, .8, -.8], do: {Saúl: {pose: 'rest', eyes: [-404, .2, -5338]}}, fade: 1}
        ]
      },
      hospital: {
        at: {x: -424, z: 2162.5}, hour: 11.4, weather: 'despejado', noCar: true, crowd: false,
        people: {Quini: {x: -413.6, z: 2150.4, a: PI, pose: 'steer', eyes: [-414, 44, 2175, 1]}},
        things: {vendaD: {kind: 'vendas', held: 'Quini', x: 0, z: 0}, vendaI: {kind: 'vendas', x: -413.6, z: 2150.4, y: 1}},
        acts: {},
        shots: [
          {cam: [-427, 2.2, 2174], look: [-413.6, 1.7, 2152], lens: 40, t: 4.2, move: [.4, 0, 0], do: {Quini: {walk: [[-414, 2160]], v: .8}}},
          {cam: [-412.6, 1.55, 2164.6], look: [-414, 1.25, 2159], lens: 44, t: 2.8, set: {Quini: {x: -413.9, z: 2157.4, a: PI, pose: 'steer', eyes: 'vendaD'}}, do: {Quini: {walk: [[-414, 2160]], v: .7}}},
          {cam: [-413.3, 1.6, 2161.5], look: [-414, 1.02, 2160.35], lens: 36, t: 2.6, set: {Quini: {x: -414, z: 2160, a: PI, pose: 'steer', eyes: 'vendaD'}}},
          {cam: [-415.6, 1.6, 2163.4], look: [-414, 1.5, 2160], lens: 52, lensTo: 66, t: 3.4, do: {Quini: {eyes: [-424, 44.8, 2168, 1]}}}
        ]
      }
    },
    close: {
      set: 'cabina', hour: 11.45, stage: {fuera: 'calle'},
      people: {Saúl: {x: -.4, z: 0, a: 0, pose: 'sitDrive', eyes: [-6, 1.4, -9]}},
      acts: {},
      shots: [
        {on: S, from: [-24, 1.2, .02], lens: 40, lensTo: 52, t: 4.4},
        {on: S, from: [32, 1.2, .02], lens: 50, t: 3, do: {Saúl: {eyes: [-.4, .9, -.6]}}},
        {on: S, from: [-8, 1.1, .02], lens: 58, t: 4, do: {Saúl: {eyes: [0, 1.3, -12]}}, sound: 'thud', fade: 1.6}
      ]
    }
  },
  H07: {
    open: {
      set: 'cocina', hour: 5.5, stage: {luz: 'campana', cama: 'dentro', puerta: 'cerrada'},
      people: {Saúl: {x: 4.4, z: -3.02, y: .03, a: PI, pose: 'sitLie', eyes: [4.4, 2.6, -2.4]}, Curro: {x: .3, z: -3.3, a: 0, pose: 'work', eyes: [.3, 1, -4]}},
      things: {movil: {kind: 'movil', x: 5.0, z: -3.75, y: .56, a: -.4, hide: true}, cafe: {kind: 'taza', x: -.55, z: -1.8, y: .755}},
      acts: {
        0: {do: {Saúl: {eyes: [4.4, 2.6, -2.4]}}},
        2: {do: {Saúl: {eyes: [3.2, 1.6, -2.4]}}, wait: .3},
        3: {wait: 1.6},
        4: {do: {Saúl: {eyes: [3, 1.5, -1.6]}}, wait: .4},
        5: {do: {Curro: {face: S, eyes: S, pose: 'rest'}}},
        6: {wait: .6},
        8: {wait: .5},
        9: {do: {Saúl: {eyes: C}}},
        11: {wait: .5},
        12: {do: {Curro: {eyes: [-2.2, 1.6, -.95]}}, wait: .6},
        13: {do: {Saúl: {pose: 'rest'}}, wait: .3}
      },
      shots: [
        {cam: [3.0, 1.5, -1.0], look: [4.4, .75, -3.3], lens: 26, t: 4.4, title: true, move: [.2, -.1, .3], hand: .2},
        {cam: [4.2, 1.35, -2.5], look: [4.4, .66, -3.55], lens: 38, t: 2.6, sound: 'ring', do: {Saúl: {eyes: [5, .6, -3.7]}}},
        {cam: [3.75, 1.2, -2.75], look: [4.4, .72, -3.6], lens: 40, say: [0, 1], set: {Saúl: {x: 4.4, z: -3.02, y: .03, a: PI, pose: 'sitLie', eyes: [4.2, 2.4, -2.8]}}},
        {cam: [2.75, 1.45, -2.1], look: [3.95, .93, -2.78], lens: 32, lensTo: 36, say: [2], things: {movil: {held: S, hide: false}}, set: {Saúl: {x: 3.95, z: -2.75, a: -PI / 2, pose: 'sitPhone', eyes: [3, .9, -2.7]}}, stage: {luz: 'campana', cama: 'hecha', puerta: 'cerrada'}},
        {cam: [3.05, 1.25, -2.65], look: [3.95, 1.1, -2.76], lens: 46, lensTo: 58, t: 3.4},
        {cam: [3.0, 1.2, -2.2], look: [3.95, 1.1, -2.76], lens: 48, say: [3]},
        {cam: [2.75, 1.4, -1.9], look: [3.95, 1.15, -2.75], lens: 36, say: [4], do: {Saúl: {eyes: [2.4, 1.4, -1.4]}}},
        {cam: [-1.9, 1.7, -.4], look: [1.4, 1.25, -1.9], lens: 27, say: [5], sound: 'thud', things: {movil: {hide: true}}, stage: {luz: 'campana', cama: 'hecha', puerta: 'abierta'}, set: {Saúl: {x: 2.7, z: -1.32, a: -PI / 2, pose: 'rest', eyes: C}, Curro: {x: .3, z: -3.2, a: .4, pose: 'hold', eyes: S}}, do: {Saúl: {walk: [[1.35, -1.6], [.75, -2.55]], v: 1.9, face: C}}},
        {on: C, from: [16, 1.4, .03], lens: 50, say: [6], set: {Saúl: {x: .72, z: -2.5, a: -.5, pose: 'rest', eyes: C}, Curro: {x: .28, z: -3.25, a: PI * .82, pose: 'rest', eyes: S}}},
        {on: S, from: [-20, 1.35, .03], lens: 50, say: [7]},
        {on: C, from: [-10, 1.3, .03], lens: 58, lensTo: 66, t: 2.2},
        {cam: [-1.5, 1.55, -1.9], look: [.4, 1.3, -2.85], lens: 34, t: 3.2, move: [.1, 0, .2], set: {Curro: {x: .38, z: -3.02, a: PI * .82, pose: 'steer', eyes: [.9, 1.3, -2.2]}, Saúl: {x: .57, z: -2.71, a: -.56, pose: 'steer', eyes: [.1, 1.2, -3.4]}}},
        {cam: [1.75, 1.6, -2.1], look: [.42, 1.45, -2.98], lens: 50, say: [8], hand: .3},
        {on: S, from: [-16, 1.35, .03], lens: 54, say: [9], set: {Saúl: {x: .78, z: -2.4, a: -.5, pose: 'rest', eyes: C}, Curro: {x: .28, z: -3.2, a: PI * .82, pose: 'rest', eyes: S}}},
        {on: C, over: S, side: 1, lens: 46, say: [10], alt: [{from: [18, 1.4, .03]}]},
        {on: S, from: [14, 1.3, .03], lens: 58, say: [11]},
        {on: C, from: [-14, 1.3, .03], lens: 58, say: [12], hold: .5},
        {cam: [1.7, 1.5, -.7], look: [.5, 1.2, -2.6], lens: 32, t: 3, do: {Saúl: {pose: 'phone', eyes: [0, 1, -2]}, Curro: {eyes: S}}, sound: 'beep'},
        {on: C, from: [-34, 1.3, .03], lens: 56, lensTo: 64, t: 1.8, do: {Saúl: {pose: 'rest'}}},
        {on: S, from: [-12, 1.3, .03], lens: 52, lensTo: 62, say: [13], do: {Saúl: {pose: 'rest', eyes: C}}, hold: .5},
        {cam: [-1.95, 1.75, -3.8], look: [.6, 1.1, -1.6], lens: 25, t: 3, do: {Saúl: {walk: [[1.2, -.6], [-1.2, -.5], [-1.3, .8]], v: 1.7}, Curro: {eyes: S}}, fade: .8}
      ]
    },
    at: {
      casco: {
        at: {x: 110, z: -446}, hour: 10.7, weather: 'despejado', noCar: true, crowd: false,
        people: {Saúl: {x: 113.6, z: -448.6, a: -.9, pose: 'rest', eyes: 'Toñi'}, Toñi: {x: 109.2, z: -445.6, a: 2.1, pose: 'notes', eyes: [109.8, 5, -445]}, Peón4: {x: 104.8, z: -440.2, a: 1.9, pose: 'sitEat'}},
        things: {casco: {kind: 'casco', held: S, x: 0, z: 0}, carpeta: {kind: 'carpeta', held: 'Toñi', x: 0, z: 0}},
        acts: {
          0: {do: {Toñi: {pose: 'hips', eyes: S, face: S}}},
          1: {do: {Saúl: {pose: 'hold', eyes: T}}},
          3: {do: {Saúl: {pose: 'point'}}},
          4: {do: {Saúl: {pose: 'hold'}}},
          5: {wait: 1.8},
          7: {do: {Saúl: {eyes: [110, 3.6, -447, 1]}}},
          8: {do: {Saúl: {eyes: 'casco'}}, wait: 1}
        },
        shots: [
          {cam: [104.6, 1.9, -440.6], look: [112.4, 1.2, -447.6], lens: 28, t: 1.8, do: {Saúl: {walk: [[110.9, -446.6]], v: 3.2}, Toñi: {face: S, eyes: S, pose: 'point'}}},
          {on: T, from: [20, 1.5, .02], lens: 46, say: [0], set: {Saúl: {x: 110.9, z: -446.6, a: -1.05, pose: 'hold', eyes: T}}, things: {carpeta: {hide: true}}},
          {on: S, over: T, side: 1, lens: 44, say: [1], alt: [{from: [18, 1.4, .02]}]},
          {on: T, over: S, side: -1, lens: 48, say: [2], alt: [{from: [-16, 1.4, .02]}]},
          {on: S, from: [-14, 1.35, .02], lens: 54, say: [3], hand: .6},
          {on: T, from: [12, 1.35, .02], lens: 56, say: [4]},
          {on: S, from: [8, 1.25, .02], lens: 62, lensTo: 72, t: 2.6, do: {Saúl: {eyes: [110, 4.2, -446, 1]}}},
          {on: T, from: [-12, 1.3, .02], lens: 60, lensTo: 68, say: [5]},
          {on: S, from: [18, 1.3, .02], lens: 56, say: [6], do: {Saúl: {eyes: T}}},
          {on: T, from: [16, 1.3, .02], lens: 54, lensTo: 66, say: [7], do: {Toñi: {pose: 'rest'}}},
          {cam: [108.2, 1.6, -448.8], look: [110.1, 1.15, -446.1], lens: 38, say: [8], do: {Saúl: {pose: 'give'}, Toñi: {pose: 'reach'}}},
          {cam: [109.6, 1.75, -447.6], look: [109.5, 1.05, -445.75], lens: 40, t: 2.4, things: {casco: {held: T}}, do: {Saúl: {walk: [[116, -441], [122, -432]], v: 4.4, eyes: null}, Toñi: {pose: 'hold', eyes: 'casco'}}},
          {cam: [106.4, 1.8, -448.4], look: [112.4, 1.35, -442.6], lens: 30, t: 3.6, do: {Toñi: {eyes: [120, 5, -434, 1]}}, fade: .8}
        ]
      },
      trastienda: {
        set: 'relojeria', hour: 21.6, stage: {llave: true, persiana: true},
        people: {Chano: {x: .55, z: -7.75, a: PI * 1.15, pose: 'pockets', eyes: S}, Saúl: {x: -.75, z: -6.7, a: PI / 2, pose: 'sitTable', eyes: [0, .8, -6.7]}, Grillo: {x: 1.72, z: -5.75, a: -PI / 2, pose: 'sitSlump', eyes: [.6, .3, -5.7]}},
        things: {sillon: {kind: 'sillon', x: 1.86, z: -5.75, a: -PI / 2}, manta: {kind: 'manta', x: -.75, z: -6.7, a: PI / 2}, vaso: {kind: 'taza', x: -.28, z: -6.55, y: .76}, estuche: {kind: 'estuche', x: 0, z: 0, held: CH, hide: true}, acero: {kind: 'acero', x: -.12, z: -6.78, y: .8, a: PI / 2, hide: true}, dorso: {kind: 'dorso', x: -.2, z: -6.7, y: .8, a: PI / 2, hide: true}, pulsera: {kind: 'pulsera', x: -.3, z: -6.6, y: .8, hide: true}},
        acts: {
          0: {wait: .6},
          1: {do: {Saúl: {eyes: [0, .8, -6.7]}}},
          3: {do: {Saúl: {eyes: G}}, wait: .4},
          5: {do: {Saúl: {eyes: CH}}},
          6: {wait: 1.4},
          8: {do: {Chano: {eyes: [0, .8, -6.7]}}, wait: 1},
          9: {do: {Saúl: {eyes: CH}}, wait: .5},
          10: {wait: .3},
          11: {wait: .6},
          12: {do: {Saúl: {eyes: 'acero'}}, wait: .8},
          13: {wait: .5}
        },
        shots: [
          {cam: [-2.1, 1.85, -4.95], look: [.5, .95, -7.0], lens: 23, t: 4.2, move: [.25, -.1, .1], sound: 'tick'},
          {cam: [.55, 1.25, -5.35], look: [1.75, .95, -5.75], lens: 34, t: 2.6},
          {on: CH, from: [14, 1.5, .02], lens: 48, say: [0]},
          {on: S, from: [-20, 1.35, .03], lens: 48, say: [1]},
          {on: CH, over: S, side: 1, lens: 42, say: [2], alt: [{from: [-18, 1.4, .02]}]},
          {on: S, from: [22, 1.3, .03], lens: 54, say: [3]},
          {on: CH, from: [-10, 1.35, .02], lens: 56, say: [4]},
          {on: S, from: [-8, 1.25, .03], lens: 60, say: [5]},
          {on: CH, from: [16, 1.35, .02], lens: 52, lensTo: 64, t: 2.8},
          {cam: [-1.7, 1.55, -7.7], look: [.4, 1.0, -6.5], lens: 28, t: 2.6, set: {Chano: {x: .75, z: -6.7, a: -PI / 2, pose: 'sitTable', eyes: [0, .8, -6.7]}}, sound: 'thud'},
          {on: CH, from: [-16, 1.3, .03], lens: 50, lensTo: 64, say: [6]},
          {on: S, from: [16, 1.25, .03], lens: 58, say: [7]},
          {on: CH, from: [8, 1.25, .03], lens: 62, say: [8]},
          {on: S, from: [-14, 1.25, .03], lens: 56, lensTo: 66, say: [9]},
          {cam: [-1.0, 1.5, -5.75], look: [.45, .78, -6.75], lens: 38, say: [10], do: {Chano: {pose: 'sitGive', eyes: S}}, things: {estuche: {hide: false}}},
          {cam: [-.42, 1.13, -6.62], look: [-.13, .8, -6.78], lens: 58, t: 3.2, move: [.03, 0, .04], sound: 'clink', things: {estuche: {held: undefined, x: .12, z: -6.8, y: .76, a: PI / 2, hide: false}, acero: {hide: false, y: .765}}, do: {Chano: {pose: 'sitTable', eyes: 'acero'}, Saúl: {eyes: 'acero'}}},
          {cam: [-.36, 1.02, -6.7], look: [-.2, .8, -6.7], lens: 70, t: 3.4, things: {acero: {hide: true}, dorso: {hide: false, y: .765}}, sound: 'tick'},
          {on: CH, over: S, side: -1, lens: 46, say: [11], things: {dorso: {hide: true}, acero: {hide: false, y: .765}}, alt: [{from: [12, 1.3, .03]}]},
          {on: S, from: [-6, 1.2, .03], lens: 62, say: [12]},
          {on: CH, from: [-8, 1.25, .03], lens: 60, lensTo: 70, say: [13]},
          {cam: [-2.0, 1.9, -5.0], look: [.4, .9, -6.8], lens: 25, t: 4, move: [0, .1, -.2], sound: 'tick', do: {Saúl: {eyes: G}, Chano: {eyes: G}}, fade: 1}
        ]
      }
    },
    close: {
      set: 'cocina', hour: 23.3, stage: {luz: 'grande', cama: 'hecha', puerta: 'abierta'},
      people: {Curro: {x: -.2, z: -2.62, a: PI, pose: 'notes', eyes: 'carta'}, Saúl: {x: -1.3, z: .7, a: 0, pose: 'rest', eyes: C, hide: true}},
      things: {carta: {kind: 'cancelada', held: C, x: 0, z: 0}, sobre: {kind: 'sobre', x: .35, z: -2.0, y: .756, a: .5}, pulsera: {kind: 'pulsera', held: S, x: 0, z: 0, hide: true}, letra: {kind: 'cancelada', x: -.2, z: -2.1, y: .757, a: PI, hide: true}},
      acts: {
        0: {wait: .8},
        1: {do: {Saúl: {eyes: [-.4, .8, -2]}}},
        3: {wait: .4},
        4: {wait: .9},
        5: {do: {Saúl: {eyes: C, face: C}}},
        8: {wait: .7},
        9: {do: {Saúl: {eyes: C}}, wait: .8},
        10: {wait: 1.2}
      },
      shots: [
        {cam: [1.7, 1.75, -.5], look: [-.3, 1.1, -2.6], lens: 26, t: 3.6, move: [-.2, 0, .3]},
        {cam: [-.24, 1.4, -2.46], look: [-.2, .78, -2.12], lens: 40, t: 3.2, do: {Curro: {hide: true}}, things: {letra: {hide: false}}},
        {cam: [-1.9, 1.55, -3.7], look: [-.9, 1.25, -.6], lens: 28, t: 2.4, sound: 'thud', things: {letra: {hide: true}}, set: {Curro: {x: -.2, z: -2.62, a: PI, pose: 'notes', eyes: 'carta', hide: false}, Saúl: {x: -1.3, z: .7, a: 0, pose: 'rest', eyes: C, hide: false}}, do: {Saúl: {walk: [[-1.35, -.75]], v: 1.1}}},
        {on: C, from: [-22, 1.15, -.28], lens: 46, say: [0], set: {Saúl: {x: -1.35, z: -.75, a: .3, pose: 'rest', eyes: C}}, do: {Curro: {eyes: 'carta'}}},
        {on: S, from: [18, 1.35, .03], lens: 50, say: [1]},
        {on: C, from: [14, 1.3, .03], lens: 58, say: [2], do: {Curro: {eyes: S}}},
        {on: S, from: [-14, 1.3, .03], lens: 50, lensTo: 60, say: [3], do: {Saúl: {pose: 'point'}}},
        {cam: [.9, 1.55, -1.0], look: [-1.1, 1.05, -3.1], lens: 30, t: 2.8, set: {Saúl: {x: -1.35, z: -1.2, a: 0, pose: 'rest', eyes: [-1.2, 1, -4]}}, do: {Saúl: {walk: [[-1.55, -2.4], [-1.2, -3.32]], v: 1.4, face: [-1.2, -4.2]}, Curro: {eyes: 'carta'}}},
        {cam: [-1.3, 1.68, -3.9], look: [-1.0, 1.05, -3.75], lens: 38, lensTo: 46, t: 3.2, sound: 'whoosh', set: {Saúl: {x: -1.2, z: -3.32, a: 0, pose: 'work', eyes: [-1.2, .95, -3.9]}}, things: {pulsera: {held: S, hide: false}}},
        {on: C, from: [16, 1.35, .03], lens: 50, lensTo: 70, t: 3, set: {Curro: {x: -.2, z: -2.62, a: PI, pose: 'notes', eyes: 'pulsera'}}},
        {cam: [.95, 1.55, -3.3], look: [-.8, 1.12, -3.0], lens: 31, say: [4], set: {Curro: {x: -.3, z: -2.62, a: -.9, pose: 'rail', eyes: 'pulsera'}}, things: {carta: {held: undefined, x: .1, z: -2.1, y: .757, a: 3}}},
        {on: S, from: [-24, 1.35, .03], lens: 46, say: [5], set: {Saúl: {x: -1.2, z: -3.3, a: 2.2, pose: 'hold', eyes: C}}},
        {on: C, from: [20, 1.3, .03], lens: 54, say: [6], set: {Curro: {x: -.4, z: -2.68, a: -.95, pose: 'rest', eyes: S}}},
        {on: S, from: [12, 1.3, .03], lens: 52, say: [7]},
        {on: C, from: [-12, 1.25, .03], lens: 60, lensTo: 72, say: [8]},
        {on: S, from: [-10, 1.25, .03], lens: 60, say: [9], things: {pulsera: {hide: true}}, do: {Saúl: {pose: 'rest'}}},
        {on: C, from: [10, 1.25, .03], lens: 62, t: 2.2, do: {Curro: {eyes: [-2.27, 1.6, -.95]}}},
        {cam: [-1.35, 1.6, -1.05], look: [-2.27, 1.6, -.95], lens: 40, lensTo: 54, t: 3.2},
        {on: S, from: [8, 1.25, .03], lens: 62, say: [10], do: {Saúl: {eyes: [-2.27, 1.6, -.95]}}},
        {cam: [-1.9, 1.7, -.4], look: [1.3, 1.1, -1.9], lens: 26, t: 3, set: {Saúl: {x: .2, z: -.75, a: PI / 2, pose: 'rest', eyes: null}, Curro: {x: -.4, z: -2.68, a: 2.2, pose: 'rest', eyes: S}}, do: {Saúl: {walk: [[1.5, -1.25], [3.0, -1.32]], v: 1.5}}},
        {cam: [-1.95, 1.65, -3.8], look: [1.5, 1.15, -1.5], lens: 27, t: 3.4, sound: 'thud', stage: {luz: 'grande', cama: 'hecha', puerta: 'cerrada'}, set: {Saúl: {hide: true}, Curro: {x: -.2, z: -2.62, a: 2.1, pose: 'notes', eyes: [2.38, 1.3, -1.32]}}, things: {carta: {held: C}}},
        {cam: [.55, 1.45, -1.5], look: [2.38, 1.2, -1.32], lens: 34, lensTo: 50, t: 4.6, sound: 'tick'},
        {on: C, from: [14, 1.35, .03], lens: 46, lensTo: 58, t: 4.4, sound: 'tick', do: {Curro: {eyes: 'carta'}}, fade: 1.8}
      ]
    }
  }
};
