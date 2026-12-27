// Acto I: misiones y cinemáticas. El guion está en docs/historia/acto1.md y el
// formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {SITIOS, cara} from './comun.js';

const {PI} = Math, S = 'Saúl', C = 'Curro', N = 'Nerea', G = 'Grillo', T = 'Toñi';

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
      [N, 'Pues te estaba probando.'],
      [N, 'A ver. El temporal del viernes le soltó a tu padre la boya de las redes. Está en Getares, a cien metros de la orilla. Si la pierde, son cuatrocientos euros más que no tiene. Yo te llevo en la lancha, tú buceas, sueltas el cabo y lo traemos.'],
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
      [N, 'Fue el primero que monté yo sola. Tenía diecinueve años. Se lo enseñé a tu hermano arrancado, ahí mismo, y me dijo que sonaba como una moto. Estaba tan contento que fue a comprar cervezas.'],
      [N, 'Tres días después salió con él. No lo he abierto nunca. Ya está. Coge las gafas.']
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
          Peón: {x: -51.5, z: -313.2, a: PI * .75, pose: 'pockets'}, Peón2: {x: -52.4, z: -314.2, a: PI * .3, pose: 'crossed'}, Peón3: {x: -44.6, z: -317.5, a: .7, pose: 'pockets'}, Peón4: {x: -45.4, z: -318.9, a: .7}, Peón5: {x: -53, z: -319, a: -.6, pose: 'rest'}
        },
        things: {carpeta: {kind: 'carpeta', held: 'Toñi', x: 0, z: 0}},
        acts: {
          0: {do: {Toñi: {pose: 'crossed', eyes: S}, Peón4: {walk: [[-38, -332]]}, Peón3: {walk: [[-37, -330]]}}, wait: .6},
          3: {do: {Peón: {walk: [[-60, -300]]}, Peón2: {walk: [[-62, -301]]}}},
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
        6: {do: {Saúl: {eyes: N}}},
        9: {do: {Saúl: {eyes: N}}, wait: .4},
        12: {do: {Nerea: {eyes: [-2.9, .9, -7.6]}}, wait: .5},
        14: {wait: .3},
        15: {wait: .7},
        16: {do: {Nerea: {eyes: [-2.9, .8, -7.6]}}, wait: .8},
        17: {do: {Nerea: {eyes: [-2.6, .5, -7.2]}}, wait: 1.2}
      },
      shots: [
        {cam: [4.6, 1.7, -.6], look: [-.6, 1.05, -4.6], lens: 22, t: 4.6, title: true, move: [-.7, -.1, .5]},
        {cam: [-4.3, 1.5, -1.6], look: [-2.7, .75, -7.4], lens: 34, t: 2.6, move: [.4, 0, .5]},
        {on: N, from: [28, 1.5, -.25], lens: 40, say: [0], alt: [{from: [-32, 1.5, -.2]}]},
        {cam: [1.1, 1.45, -4.6], look: [-.4, 1.28, -3.0], lens: 32, say: [1], things: {trece: {held: S}}},
        {cam: [-.95, 1.55, -2.45], look: [1.5, 1.25, -4.4], lens: 34, say: [2, 3]},
        {on: N, over: S, side: 1, lens: 44, say: [4], alt: [{from: [30, 1.5, 0]}]},
        {on: N, from: [-26, 1.5, .02], lens: 42, lensTo: 52, say: [5], set: {Nerea: {x: 1.1, z: -4.3, a: -PI / 2, pose: 'rest', eyes: S}}, do: {Saúl: {walk: [[-1.2, -4.5], [-1.95, -6.0]], v: .55}}, things: {trece: {held: N}}},
        {cam: [-3.9, 1.6, -4.4], look: [-1.6, 1.15, -6.6], lens: 32, say: [6], set: {Saúl: {x: -1.7, z: -5.9, a: PI * .6, pose: 'rest', eyes: N}}},
        {cam: [2.9, 1.65, -2.4], look: [-1.2, 1.1, -6.6], lens: 28, say: [7], set: {Saúl: {x: -1.95, z: -6.9, a: PI * .72, pose: 'crossed', eyes: N}}, do: {Nerea: {pose: 'overhead'}}},
        {cam: [-4.1, 1.45, -5.4], look: [-2.5, .95, -7.4], lens: 30, t: 1.9, stage: {motor: 'resbala'}, sound: 'thud', do: {Saúl: {pose: 'rest', eyes: [-2.8, .9, -7.4]}}},
        {on: N, from: [-20, 1.35, .02], lens: 60, say: [8], set: {Nerea: {x: 1.2, z: -3.7, a: -PI * .7, pose: 'rest', eyes: [-2.8, .9, -7.4]}}},
        {cam: [-.4, 1.6, -4.0], look: [-2.8, .95, -7.4], lens: 30, t: 3.6, set: {Saúl: {x: -1.35, z: -6.5, a: -PI * .3, pose: 'rest'}, Nerea: {x: -.6, z: -5.4}}, do: {Nerea: {walk: [[-2.1, -6.35], [-2.9, -6.55]], v: 1.1}, Saúl: {walk: [[-.75, -6.4]], v: .8, eyes: N, face: N}}},
        {cam: [-4.6, 1.55, -5.7], look: [-2.2, 1.15, -6.9], lens: 27, t: 2.4, set: {Nerea: {x: -2.9, z: -6.6, a: 0, pose: 'stoop', eyes: [-2.9, .8, -7.6]}}, say: [9]},
        {cam: [-1.3, 1.6, -5.2], look: [-2.8, 1.1, -7.2], lens: 32, say: [10], stage: {motor: 'lona'}, do: {Nerea: {pose: 'reach'}}},
        {on: S, from: [22, 1.45, .02], lens: 52, say: [11]},
        {on: N, from: [34, 1.4, .02], lens: 50, say: [12], do: {Nerea: {pose: 'rest', eyes: [-2.9, .8, -7.6]}}},
        {on: S, from: [-18, 1.4, .02], lens: 58, say: [13]},
        {on: N, over: S, side: 1, lens: 46, say: [14], alt: [{from: [-34, 1.45, 0]}]},
        {cam: [-3.1, 1.5, -4.0], look: [-1.8, 1.15, -6.7], lens: 38, say: [15], hold: .5},
        {on: N, from: [26, 1.5, .02], lens: 46, lensTo: 66, say: [16]},
        {cam: [-2.0, 1.25, -8.2], look: [-2.7, 1.3, -6.5], lens: 34, say: [17], alt: [{cam: [-4.2, 1.4, -7.4]}, {on: N, from: [-30, 1.4, 0]}]},
        {on: S, from: [12, 1.35, .02], lens: 48, lensTo: 64, t: 3.2, things: {trece: {hide: true}}, do: {Nerea: {walk: [[-3.6, -4.8], [-4.0, -3.4]], v: 1}, Saúl: {eyes: N, face: N}}},
        {cam: [-1.6, 1.6, -2.2], look: [-3.0, 1.1, -7.0], lens: 26, t: 2.6, set: {Nerea: {hide: true}}, do: {Saúl: {eyes: [-2.9, .8, -7.6], face: [-2.9, .8, -7.6]}}, fade: .7}
      ]
    },
    at: {
      grillo: {
        at: {x: -184, z: 3617}, noCar: true, crowd: false,
        people: {Saúl: {x: -186.4, z: 3616.2, y: -1.36, a: PI / 2, eyes: 'otra'}, GrilloMar: {on: 'otra', x: 0, z: 1.15, y: .5, a: 0, pose: 'steer'}, Peón2: {on: 'otra', x: -.5, z: 2.6, y: .5, a: PI / 2, pose: 'stoop'}, Peón3: {on: 'otra', x: .45, z: 3.4, y: .5, a: -.4, pose: 'hips'}},
        boats: {otra: {kind: 'semirrigida', paint: 0x23272b, x: -163, z: 3601, a: 1.9, sea: .7}},
        things: {bidon: {kind: 'bidon', on: 'otra', x: 0, z: 2.9, y: .5}},
        shots: [
          {on: S, from: [-24, 1.7, .05], lens: 40, t: 2.6, hand: .4},
          {cam: [-181.6, .55, 3611.4, 1], look: [-163, 1.3, 3601, 1], lens: 50, t: 2.6, hand: .5, do: {Peón2: {pose: 'rest'}}},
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
  }
};
