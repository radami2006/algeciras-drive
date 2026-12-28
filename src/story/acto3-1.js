// Acto III, H13 a H16: misiones y cinemáticas. El guion está en docs/historia/acto3.md
// y el formato en docs/FORMATO_MISIONES.md. Sin importaciones ni efectos, salvo comun.js.
import {cara} from './comun.js';

const S = 'Saúl', H = 'Chano', M = 'Medrano', T = 'Tessa', F = 'Ferrer', {PI} = Math;
const NEGRO = 0x15181c;

export const missions = [
  // ------------------------------------------- H13. La reja que no está --
  {
    id: 'H13', title: 'La reja que no está', player: 'saul', giver: H, via: 'llamada',
    hail: [[H, 'Mañana a las diez, en La Línea, donde estaba la verja. Conduces tú.'], [S, '¿Adónde vamos?'], [H, 'A Gibraltar, a firmar una cosa. Ponte el abrigo bueno.']],
    start: {x: 8246, z: -2850, r: 13, place: 'La antigua frontera'},
    hour: 10, rate: .1, weather: 'despejado', fail: ['vehicleDestroyed'],
    intro: [
      [M, '¿Tú sabes lo que era esto antes? Dos horas de cola. ¡Dos horas! Yo tuve una novia aquí y la dejé por la cola.'],
      [H, 'Te dejó ella, Gonzalo.'],
      [M, 'Me dejó ella en la cola.'],
      [M, 'Oye, qué bien llevas el coche. Pareces notario.'],
      [S, '¿Qué hacemos hoy exactamente?'],
      [M, 'Hoy te hacemos persona. ¿Tú qué eres ahora mismo? Para Hacienda, digo.'],
      [S, 'Nada.'],
      [M, 'Nada. Un chico de veintidós años, con ese abrigo, este coche y cero euros declarados. Eso es un cartel luminoso. Así que vas a tener una empresa. Una pequeña, de alquiler de barcos. Tú firmas, yo la muevo, y a final de mes tienes una nómina y puedes pedir una hipoteca y ser desgraciado como todo el mundo.'],
      [S, '¿A usted qué le parece, don Chano?'],
      [H, 'Que tu padre no tuvo nunca un papel a su nombre que no fuera una deuda. Me gustaría que tú sí.']
    ],
    steps: [
      {id: 'volante', type: 'steal', inside: true, vehicle: {kind: 'crossover', paint: NEGRO, x: 8240.5, z: -2806, a: PI, exact: true, loose: true}, spawnAt: 200, text: 'Al volante'},
      {id: 'coche', type: 'drive', x: 7831, z: -556, r: 10, text: 'Lleva a Chano y a Medrano al final de Main Street', chat: [
        [6, [[M, 'Todo recto. Esto de aquí es la pista del aeropuerto. Antes bajaban una barrera y pasaba el avión por delante del coche.']]],
        [24, [[M, 'Mira el hotel ese. Me lo ofrecieron en 2009. Dije que no. Desde entonces no digo que no a nada.'], [H, 'Se te nota, Gonzalo.']]],
        [48, [[S, '¿Y yo qué tengo que decir allí dentro?'], [M, 'Tu nombre. Y despacio, que la muchacha lo apunta todo.']]],
        [74, [[H, 'Más suave en las curvas, Saúl. Nadie nos espera antes de las once.']]],
        [100, [[M, 'La oficina está en Main Street, pero el coche lo dejamos al final, que quiero saludar.'], [H, 'Que quiere que lo saluden.']]]]},
      {id: 'bajar', type: 'exit', text: 'Aparca y baja del coche', say: [[M, 'Aquí mismo. Vamos andando, que a mí en esta calle me conocen hasta las gaviotas.']]},
      {id: 'saludos', type: 'saludos', save: true, who: F, text: 'Acompaña a Medrano por Main Street', stops: [
        {x: 7819.5, z: -582, r: 4.5, greet: [[M, '¡Pitaluga! ¿Cómo va esa cadera?'], ['Pitaluga', 'Mejor que tus hoteles, Gonzalo. ¿Y este muchacho?'], [M, 'Un empresario. Todavía no lo sabe.']], foto: [7834, -577], off: [7835, -592], seen: [[S, 'Ese de ahí. Nos está haciendo fotos.'], [M, 'Será un turista, hombre. Aquí fotografían hasta los buzones.']]},
        {x: 7813.5, z: -637, r: 4.5, greet: [[M, 'Señora Bossano, cada día más joven.'], ['Bossano', 'Y usted cada día más embustero. Don Chano, buenos días.'], [H, 'Buenos días, Lourdes. ¿Anda bien el de pared?'], ['Bossano', 'Como el primer día.']], foto: [7824.3, -665], off: [7834, -668], seen: [[S, 'Otra vez el mismo. Y no está mirando los escaparates.'], [H, 'No te vuelvas tanto. Sigue andando.']]},
        {x: 7815.6, z: -683, r: 4.5, greet: [[M, 'Y aquí arriba, segundo piso, la oficina. ¿Ves? Sin letrero. Lo elegante no lleva letrero.'], [S, 'Chsss. ¿Lo han oído?']], foto: [7824.2, -653], off: [7815, -644], seen: [[S, 'Nos ha seguido desde el coche. Suban ustedes.'], [H, 'Saúl. Quiero esa cámara. Y a él no me lo toques.']]}]},
      {id: 'seguir', type: 'seguirle', save: true, who: F, text: 'Síguelo a pie sin que se dé cuenta', v: 2.35, near: 8, far: 62, stay: 3.4,
        path: [[7812.6, -654], [7814.5, -640], [7815, -626], [7818.5, -611], [7820.4, -603], [7823, -596], [7823, -590.5], [7823.5, -576], [7828.5, -568], [7833.5, -554], [7836, -537], [7838.5, -521], [7841, -505], [7841, -486], [7850.5, -465], [7852.4, -457], [7848.5, -449], [7842, -440], [7840, -431], [7862, -406], [7866, -396], [7874, -377], [7876, -361], [7882, -345], [7887, -335], [7900, -328], [7906, -326]], turns: [7, 11, 16, 20, 23],
        warn: [[[S, 'Se ha parado. Yo, a lo mío: un turista más.']], [], [[S, 'Mira mucho para atrás para estar de vacaciones.']], [], [[S, 'Va al teleférico.']]],
        chat: [[34, [[H, '¿Lo ves?'], [S, 'Va hacia el sur, por la acera. Lleva una mochila gris.'], [H, 'Que no te vea él.']]], [84, [[M, 'Oye, que soy yo. ¿Es rubio? Porque si es rubio es un marido.'], [S, 'No es rubio.'], [M, 'Ah. Entonces es peor.']]]]},
      {id: 'taquilla', type: 'goto', on: 'foot', x: 7906, z: -326, r: 3, text: 'Sube a la siguiente cabina', say: [[S, 'Se ha subido. Voy en la de detrás.']]},
      {id: 'subida', type: 'teleferico', up: true, seconds: 88, who: F, mates: 'Crucerista2 Crucerista3', looks: [12, 29, 44, 61, 74], to: {x: 8472, z: -442.5, a: PI}, title: 'Teleférico', below: 'Grand Parade', landed: 'La cumbre', under: 'Cuatrocientos metros', text: 'Vigila la cabina de delante',
        chat: [[7, [[S, 'Estoy en el teleférico. Va solo, en la cabina de delante.']]], [21, [[H, '¿Se ve La Línea desde ahí?'], [S, 'Se ve todo. Y el levante, que viene por detrás del Peñón.'], [H, 'Tú y el viento.']]], [38, [[M, 'Cuidado arriba con los monos. A mí uno me quitó un bocadillo de lomo y me miró como si fuera suyo.']]], [55, [[S, 'Está cambiando el objetivo. Un turista no trae dos.']]], [70, [[H, 'Saúl. La cámara, y nada más que la cámara.'], [S, 'Ya.']]]]},
      {id: 'camara', type: 'quitar', save: true, who: F, x: 8481, z: -388, bag: [8483, -389.8], monos: [[8475.5, -412], [8470, -403], [8475, -396]], place: {x: 8479.2, z: -400.5, a: -.4}, text: 'Acércate por detrás, junto al muro, y coge la cámara',
        say: [[S, 'Ahí está. Apuntando con el objetivo a la calle de abajo.']], turn: [[S, 'Mira para atrás. Al suelo.']], ape: [[S, 'Calla, bicho, calla.']],
        chat: [[24, [[S, 'Cuando apunta en la libreta, la deja encima de la mochila.']]]]},
      {id: 'fotos', type: 'talk', say: [
        [S, 'Esto es de enero.'],
        [S, 'Don Chano. Medrano. Grillo, cargando la furgoneta.'],
        [S, 'Y este soy yo.'],
        [S, 'Semanas. Lleva semanas.'],
        [S, 'No es de ningún periódico. Guardia Civil. De la gente de Quiroga.']], text: ''},
      {id: 'tarjeta', type: 'choice', small: 'La cámara de un guardia', title: '¿Qué te llevas?', about: 'Dentro hay semanas de fotos. En cuanto se vuelva, sabrá que has sido tú.', options: [
        {text: 'Solo la tarjeta', note: 'La cámara se queda en la mochila. Tardará en darse cuenta de qué falta.', tag: 'soloTarjeta', reward: {nombre: 1}, say: [[S, 'La tarjeta y ya está. La cámara es suya.']]},
        {text: 'La cámara entera', note: 'Vale dinero, y lleva un número de serie que acaba en un atestado.', tag: 'camaraEntera', reward: {cash: 900, rastro: 1}, say: [[S, 'Me la llevo entera. Que explique él cómo la ha perdido.']]}]},
      {id: 'salir', type: 'sintocar', who: F, from: [8475.5, -414], x: 8472, z: -443, r: 3.2, text: 'Vuelve al teleférico sin tocar a Ferrer', why: 'Lo has tocado: ya tiene por qué detenerte',
        say: [[F, 'Barea. Despacio. Soy guardia civil, y eso que llevas es una prueba.'], [S, 'Yo no llevo nada.']],
        lines: [[[F, 'Ponme una mano encima y esta noche duermes en el cuartel.']], [[F, 'Dámela y cada uno a su casa.'], [S, 'Usted a la suya.']], [[F, 'Tengo dos hijos y una hipoteca. No me hagas correr.']], [[F, '¿Tú sabes para quién trabajas, Barea? ¿Te lo ha contado alguien?']]]},
      {id: 'bajada', type: 'teleferico', up: false, seconds: 42, mates: 'Crucerista1 Crucerista4', to: {x: 7812.6, z: -640, a: 0}, title: 'Teleférico', below: 'La última cabina antes de comer', landed: 'Main Street', under: 'Un cuarto de hora después', text: 'Baja del Peñón',
        chat: [[3, [[H, 'Dime.'], [S, 'La tengo. No era un periodista. Era un guardia civil, de paisano.'], [H, '¿Le has puesto la mano encima?'], [S, 'No.'], [H, 'Bien. Entonces hoy no ha pasado nada.']]], [24, [[S, 'Sabía mi nombre, don Chano.'], [H, 'Pues que lo lea en un papel decente. Vente, que Tessa ya lo tiene todo preparado.']]]]},
      {id: 'oficina', type: 'goto', on: 'foot', x: 7815.4, z: -684, r: 2.4, text: 'Sube a la oficina de Main Street', say: [[M, '¡Hombre, el fotógrafo! Segundo piso. Yo bajo a fumar, que arriba está prohibido hasta suspirar.']]}
    ],
    outro: [
      [T, 'Aquí, aquí y aquí. Y tu inicial en todas las hojas.'],
      [S, '¿Cuántas son?'],
      [T, 'Treinta y dos.'],
      [T, '¿No lo vas a leer?'],
      [S, '¿Hay algo que tenga que leer?'],
      [T, 'En general, lo que pone.'],
      [S, 'Me fío de don Chano.'],
      [T, 'Mira, I just work here. Yo preparo lo que me mandan. Pero mi abuelo decía que cuando te ponen la pegatina para que sepas dónde firmar, es para que no mires el resto.'],
      [S, '¿Hay algo malo?'],
      [T, 'Hoy no. Hoy es una empresa de barcos.'],
      [T, '¿Cuántos años tienes?'],
      [S, 'Veintidós.'],
      [T, 'Administrador único. Suena bien, ¿eh? Único.'],
      [T, 'Guárdate una copia. De todo lo que firmes, siempre. Hazme ese favor, aunque sea para ponerla debajo de una mesa coja.'],
      [M, '¿Qué, ya es persona?'],
      [T, 'Congratulations.']
    ],
    reward: {cash: 1500, nombre: 1}, sets: ['empresa'],
    cast: [
      {who: M, ride: 3, from: 'coche', to: 'coche'}, {who: H, ride: 2, from: 'coche', to: 'coche'},
      {who: M, follow: [-1.5, .4], from: 'bajar', to: 'saludos'}, {who: H, follow: [1.4, 1.3], from: 'bajar', to: 'saludos'},
      {who: 'Pitaluga', x: 7817, z: -584.5, a: 1, from: 'coche', to: 'seguir'}, {who: 'Bossano', x: 7811.8, z: -639.5, a: .6, from: 'coche', to: 'seguir'},
      {who: 'Crucerista1', x: 7817.6, z: -579, a: 2.2, from: 'coche', to: 'seguir'}, {who: 'Crucerista2', x: 7816.4, z: -577.6, a: 1.2, from: 'coche', to: 'seguir'}, {who: 'Crucerista3', x: 7815.8, z: -605, a: .4, from: 'coche', to: 'saludos'},
      {who: 'Crucerista3', x: 7837.4, z: -532, a: 2.6, from: 'seguir', to: 'seguir'}, {who: 'Crucerista4', x: 7838.8, z: -533, a: -2, from: 'seguir', to: 'seguir'},
      {who: 'Crucerista5', x: 7850, z: -468, a: 2.8, from: 'seguir', to: 'seguir'},
      {who: 'Crucerista6', x: 7859.5, z: -407, a: 1.2, from: 'seguir', to: 'seguir'}, {who: 'Crucerista7', x: 7861, z: -408.4, a: -2.6, from: 'seguir', to: 'seguir'},
      {who: 'Crucerista8', x: 7873, z: -366, a: .8, from: 'seguir', to: 'seguir'}, {who: 'Crucerista9', x: 7874.6, z: -367.2, a: -2.2, from: 'seguir', to: 'seguir'},
      {who: 'Crucerista5', x: 8479, z: -436, a: 2.4, from: 'camara', to: 'salir'}, {who: 'Crucerista6', x: 8466, z: -430, a: -1.4, from: 'camara', to: 'salir'}, {who: M, x: 7815.6, z: -680, a: 2.6, from: 'oficina', to: 'oficina'}
    ]
  }
];

// ---- encuadres que se repiten ----
const detras = {x: -.42, z: 1.05, a: 0, pose: 'sit'}, detras2 = {x: .42, z: 1.05, a: 0, pose: 'sit'}, adelante = [0, 1.2, -8];

export const scenes = {
  H13: {
    open: {at: {x: 8243, z: -2815}, noCar: true, hour: 10,
      cars: {coche: {kind: 'crossover', paint: NEGRO, x: 8243, z: -2905, a: PI, path: [[8243, -2700]], v: 11, crew: {[S]: 0, [M]: 3, [H]: 2}}},
      shots: [
        {cam: [8247.5, 1.1, -2790], look: [8243, 5, -2860], lens: 26, move: [0, .7, 0], t: 3.6, title: true},
        {cam: [8247.4, 1.5, -2805], look: [8242.6, .1, -2813], lens: 30, t: 2.6, hand: .2, cars: {coche: {x: 8243, z: -2850, a: PI, path: [[8243, -2700]], v: 11}}},
        {cam: [8249, 2.2, -2812], look: 'coche', follow: 'coche', lens: 38, t: 3, cars: {coche: {x: 8243, z: -2822, a: PI, path: [[8243, -2640]], v: 11}}, fade: .5}],
      then: {set: 'cabina', hour: 10.05, stage: {marcha: 11, fuera: 'calle', coche: true, lluvia: false, carga: null},
        people: {[S]: {x: -.4, z: 0, a: 0, pose: 'sitDrive', eyes: adelante}, [H]: {...detras, pose: 'sit', eyes: [-3, 1.1, -4]}, [M]: {...detras2, pose: 'sit', eyes: [3, 1.2, -3]}},
        acts: {
          0: {do: {[M]: {eyes: [3, 1.2, -2]}}}, 1: {wait: .5, do: {[H]: {eyes: M}}}, 2: {do: {[M]: {eyes: H, pose: 'sitGive'}}}, 3: {wait: 1.1, do: {[M]: {eyes: S, pose: 'sit'}, [H]: {eyes: [-3, 1.1, -4]}}}, 4: {do: {[S]: {eyes: [.02, 1.43, -.6]}}},
          5: {do: {[M]: {pose: 'sitGive', eyes: S}}}, 6: {wait: .8, do: {[S]: {eyes: adelante}}}, 7: {do: {[M]: {pose: 'sit', eyes: S}, [H]: {eyes: S}}}, 8: {wait: 1.2, do: {[S]: {eyes: [.02, 1.43, -.6]}, [H]: {eyes: [0, 1.4, -.6]}}}, 9: {wait: 1.1, do: {[H]: {eyes: [0, 1.4, -.6]}, [M]: {eyes: H}}}},
        shots: [
          {cam: [0, 1.42, -1.75], look: [.02, 1.1, .7], lens: 27, say: [0], open: .5, move: [.12, 0, .2], hand: .4},
          {on: H, from: [-28, .95, .05], lens: 46, say: [1], hand: .3},
          {on: M, from: [24, .95, .04], lens: 44, say: [2], hand: .3},
          {cam: [1.5, 1.28, -.3], look: [-.35, 1.15, .1], lens: 36, say: [3, 4], hand: .4},
          {on: M, from: [-20, .9, .05], lens: 42, say: [5], hand: .3},
          {on: S, from: [-24, 1.05, .02], lens: 50, say: [6], hand: .3, hold: .4},
          {cam: [.02, 1.34, .2], look: [.4, 1.12, 1.05], lens: 38, lensTo: 50, say: [7], hand: .3},
          {cam: [.28, 1.3, .35], look: [.02, 1.42, -.62], lens: 48, say: [8], hand: .25},
          {on: H, from: [18, .85, .02], lens: 50, lensTo: 62, say: [9], hand: .2, hold: .9, fade: .5}]}},
    at: {
      fotos: {at: {x: 8479, z: -401}, noCar: true, hour: 11.6,
        people: {[S]: {x: 8478.6, z: -402, a: 2.6, pose: 'hold', eyes: [8478.9, .95, -401.4]}, [F]: {x: 8481, z: -388, a: -PI / 2, pose: 'notes'}},
        things: {cam: {kind: 'camara', held: S}},
        shots: [
          {cam: [8474.6, 1.5, -397.4], look: [8478.8, 1.15, -401.8], lens: 32, t: 2.4, move: [.5, 0, .4]},
          {on: S, from: [18, 1.05, .1], lens: 52, t: 1.6, hand: .3, fade: .25}],
        then: {at: {x: 8243, z: -2815}, noCar: true, visor: true, crowd: false,
          people: {[H]: {x: 8250.5, z: -2835, a: PI, walk: [[8250.3, -2818]], v: 1}, [M]: {x: 8251.6, z: -2834.6, a: PI, pose: 'phone', walk: [[8251.5, -2817]], v: 1}, Grillo: {x: 8246.2, z: -2792.4, a: -1.2, pose: 'carry', hide: true}, [S]: {x: 8250.4, z: -2776, a: 2.4, pose: 'phone', hide: true}},
          cars: {furgo: {kind: 'van', paint: 0xf2f2ef, x: 8248.6, z: -2791, a: .1}},
          things: {bulto: {kind: 'caja', held: 'Grillo', drop: .1, hide: true}},
          shots: [
            {cam: [8247, 1.9, -2797], look: H, follow: H, lens: 120, hand: .5, say: [0], t: 2.8, rec: 'IMG 0114|14/01  17:20', open: .3, hour: 17, alt: [{cam: [8240, 2.4, -2796]}]},
            {cam: [8238.5, 1.7, -2803], look: [8250.9, 1.35, -2822], lens: 120, hand: .5, t: 1.8, rec: 'IMG 0131|21/01  12:05', hour: 12, set: {[H]: {x: 8250.8, z: -2822, a: -2.4, eyes: M}, [M]: {x: 8252, z: -2821.4, a: -2, pose: 'point'}}, say: []},
            {cam: [8230, 2, -2806], look: [8246.4, 1.1, -2792.2], lens: 95, hand: .5, say: [1], t: 2.4, rec: 'IMG 0188|02/02  08:40', hour: 9, set: {Grillo: {x: 8246.2, z: -2792.4, a: -1.2, pose: 'carry'}}, do: {Grillo: {hide: false}}, things: {bulto: {held: 'Grillo', hide: false}}},
            {cam: [8243, 1.8, -2752], look: [8250.4, 1.4, -2776], lens: 110, lensTo: 150, hand: .5, say: [2], t: 2.6, rec: 'IMG 0240|11/02  18:10', hour: 18, do: {[S]: {hide: false, eyes: [8240, 1.6, -2770]}}, hold: .6, fade: .2}],
          then: {at: {x: 8479, z: -401}, noCar: true, hour: 11.62,
            people: {[S]: {x: 8478.6, z: -402, a: 2.6, pose: 'hold', eyes: [8478.9, .95, -401.4]}, [F]: {x: 8481, z: -388, a: -PI / 2, pose: 'notes'}},
            things: {cam: {kind: 'camara', held: S}, saco: {kind: 'mochilaGris', x: 8478.2, z: -400.9, a: .5}, carne: {kind: 'carne', held: S, hide: true}},
            acts: {4: {wait: 1.2, do: {[S]: {pose: 'give', eyes: [8478.9, 1.1, -401.3]}}, things: {cam: {hide: true}, carne: {held: S, hide: false}}}},
            shots: [
              {on: S, from: [-24, 1.2, .04], lens: 58, say: [3], hand: .3, open: .3},
              {cam: [8477.2, 1.9, -399.8], look: [8478.7, 1, -401.6], lens: 40, say: [4], hand: .3, move: [0, -.1, .4]},
              {cam: [8476.6, 1.5, -405.5], look: [8481, 1.2, -388], lens: 50, t: 2.6, set: {[F]: {a: 0, pose: 'rest', face: [8478, 1, -402]}}, do: {[S]: {eyes: F}}, hand: .5, hold: .3}]}}}
    },
    close: {set: 'oficinaGib', hour: 12.4, stage: {papeles: 'monton', luz: true, estor: false, cajon: false},
      people: {[T]: {x: -.4, z: -3.3, a: PI, pose: 'sitTable', eyes: [-.4, .8, -2.4]}, [S]: {x: -.4, z: -1.75, a: 0, pose: 'sitTable', eyes: T}, [H]: {x: -1.4, z: 1.45, a: 0, pose: 'sitSlump'}, [M]: {x: -4, z: .95, a: PI / 2, hide: true}},
      things: {hoja: {kind: 'hoja', x: -.38, y: .76, z: -2.22}, boli: {kind: 'boli', held: S, hide: true}, copia: {kind: 'copias', held: T, hide: true}, bolso: {kind: 'bolso', x: .75, z: -3.35}},
      acts: {
        0: {do: {[T]: {pose: 'sitGive', eyes: [-.38, .76, -2.2]}, [S]: {eyes: [-.38, .76, -2.2]}}}, 1: {do: {[S]: {eyes: T}}}, 2: {do: {[T]: {pose: 'sitTable', eyes: S}}},
        3: {wait: 1.8, do: {[S]: {pose: 'sitGive', eyes: [-.38, .76, -2.2]}, [T]: {eyes: S}}, things: {boli: {held: S, hide: false}}}, 4: {do: {[S]: {eyes: T}}}, 6: {do: {[S]: {eyes: [-.38, .76, -2.2]}}},
        7: {wait: 1.4, do: {[T]: {eyes: [-1.4, 1, 1.4]}}}, 8: {do: {[S]: {pose: 'sitTable', eyes: T}, [T]: {eyes: S}}}, 9: {do: {[T]: {pose: 'sitGive', eyes: [-.38, .76, -2.2]}}}, 10: {wait: .8, do: {[T]: {pose: 'sitTable', eyes: S}}}, 11: {do: {[S]: {pose: 'sitGive', eyes: [-.38, .76, -2.2]}}},
        13: {wait: 1.6, do: {[T]: {eyes: S}, [S]: {pose: 'sitTable', eyes: T}}}, 14: {wait: .3, do: {[M]: {hide: false, x: 1.75, z: 1.1, a: 0, walk: [[1.75, -.6]], v: 1.2, eyes: S}, [T]: {eyes: M}, [S]: {eyes: M}}, stage: {papeles: 'firmado'}, things: {boli: {hide: true}}}, 15: {wait: .4, do: {[T]: {eyes: M}}}},
      shots: [
        {cam: [-2.2, 1.6, 1.6], look: [-.2, 1, -2.6], lens: 26, t: 3.4, move: [.5, 0, .2]},
        {cam: [-.95, 1.35, -3.05], look: [-.38, .76, -2.2], lens: 36, say: [0], move: [.15, -.05, 0]},
        {on: S, over: T, lens: 48, say: [1]},
        {on: T, from: [-20, 1.3, .02], lens: 55, say: [2]},
        {cam: [-.05, 1.2, -1.95], look: [-.38, .76, -2.25], lens: 45, say: [3], move: [0, -.08, .05]},
        {on: S, from: [22, 1.25, .02], lens: 60, say: [4]},
        {on: T, over: S, side: -1, lens: 50, say: [5]},
        {on: S, from: [-20, 1.2, 0], lens: 62, say: [6]},
        {on: T, from: [18, 1.35, .04], lens: 48, lensTo: 64, say: [7]},
        {cam: [-1.9, 1.25, .35], look: [-1.4, .95, 1.45], lens: 38, t: 2.2, hand: .2},
        {on: S, over: T, side: 1, lens: 52, say: [8]},
        {on: T, from: [24, 1.2, .02], lens: 56, say: [9, 10]},
        {cam: [2.2, 1.85, -3.6], look: [-.5, .95, -2.2], lens: 32, say: [11]},
        {on: T, over: S, side: 1, lens: 56, lensTo: 66, say: [12, 13]},
        {cam: [-2.2, 1.65, -3.9], look: [.9, 1.15, -1], lens: 28, say: [14]},
        {on: T, from: [-16, 1.25, .02], lens: 58, say: [15], hold: .5},
        {cam: [2.2, 1.5, -2.9], look: [.4, 1.15, -1.3], lens: 34, t: 3, set: {[S]: {x: .45, z: -1.35, a: 1.1, pose: 'give', eyes: M}, [M]: {x: 1.25, z: -1.05, a: -1.95, pose: 'give', eyes: S}, [T]: {pose: 'sitTable', eyes: S}}},
        {cam: [1.95, 1.25, -2.1], look: [.35, .6, -3.3], lens: 36, t: 4, move: [0, 0, .3], set: {[T]: {pose: 'sitGive', a: 2.2, eyes: [.75, .4, -3.35]}}, things: {copia: {held: T, hide: false}, hoja: {hide: true}}, hold: .6, fade: 1}]}
  }
};
