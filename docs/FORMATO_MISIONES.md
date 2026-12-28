# Formato de las misiones y las cinemáticas

La historia son datos. Cada acto tiene su archivo, `src/story/actoN.js`, con dos listas: `missions` y `scenes`. Las interpretan `src/play/story.js` y `src/play/cinema.js`. El guion de cada acto está en `docs/historia/actoN.md`.

| Archivo | Qué es |
|---|---|
| `src/story/actoN.js` | Datos del acto: misiones y escenas. Sin importaciones, salvo `comun.js` |
| `src/story/comun.js` | `SITIOS` (lugares con sus coordenadas) y `cara(a, b)` (planos y contraplanos de dos que hablan) |
| `src/play/actos/actoN.js` | Lo que solo ese acto necesita en el juego: decorados, pasos propios, objetos, personajes |
| `src/play/platos/comunes.js` | Decorados compartidos: `relojeria`, `taller`, `cabina`. Las marcas de cada sitio están escritas encima de cada uno |
| `src/play/platos/util.js` | `boxes()`, `thing()` y `addThings()` para hacer decorados y objetos |

Coordenadas en metros locales: +X este, +Z sur. `a`: rumbo en radianes; 0 mira al norte (-z), `Math.PI / 2` al este. Los id de misión son `H01` a `H25`.

## Misiones

```
MISIÓN
  id, title      código y título
  player         'saul' | 'nerea': a quién se controla
  giver          quién la encarga; `via`: 'llamada' o 'persona'
  start          {x, z, r, place}: dónde se activa y nombre del sitio
  requires       ids que deben estar terminadas; sin él, la misión anterior
  hour, weather  se fijan al empezar. weather: 'despejado', 'levante', 'poniente' o 'lluvia'
  rate           factor sobre el ritmo normal del reloj durante la misión.
                 Una hora dura 60 s: sin frenar el reloj (hub.clock.rate), una
                 misión de madrugada acabaría a mediodía. Restaurar al salir
  intro, outro   líneas [quién, texto]
  steps          lista ordenada; se cumple una y se pasa a la siguiente
  fail           fallos que valen para toda la misión ('vehicleDestroyed': el
                 vehículo de la misión acaba destruido), además de morir o ser
                 detenida (hub.police.onEnd con 'dead' o 'arrest')
  reward         {cash, casa, nombre, rastro}; todo opcional
  sets           marcas de historia que se guardan
  cast           gente en escena: {who, x, z, a, from, to} en pasos from..to;
                 con `ride`, va de copiloto; un número es su asiento (2 y 3, detrás)
  buoy           boya {x, z, to} visible hasta el paso `to`

```

### Pasos

```
PASO. `save`: un reintento empieza aquí. Campos comunes: type, text (objetivo en pantalla), say (líneas al
empezar el paso), limit (segundos reales; al agotarse, falla), police
(estrellas que se ponen al empezar el paso, con hub.police.setStars).
  talk     solo líneas; termina cuando se han leído
  goto     llegar a {x, z, r}. on: 'car' | 'foot' | 'swim' | 'any'.
           minY: altura mínima de los pies, en metros
  enter    subir a un vehículo. Sin `vehicle`, vale cualquiera
  steal    subir al vehículo de la misión, que aparece vacío en `vehicle`:
           {kind, paint, x, z, a}. kind es un nombre de vehicle/kinds.js y se
           coloca con loosen(), como hace el panel de play/admin.js ('police'
           es el coche de la Policía Local). Crearlo cuando el jugador esté a menos de `spawnAt` metros: el
           tráfico borra lo que queda a más de 280 m
  drive    como goto, pero hay que llegar en el vehículo de la misión
  exit     bajarse; con {x, z, r}, dentro de ese círculo
  dive     bucear a menos de r metros de {x, z} (suceso 'swim', state 'dive')
  wait     quedarse `seconds` dentro de {x, z, r}; minY como en goto
  hold     aguantar `seconds` con policía detrás y a más de `away.r` metros de
           {away.x, away.z}. Si la pierde antes, `relight` repone estrellas
  lose     quedarse sin estrellas (hub.police.stars === 0)
  choice   preguntar con un panel. phone: suena el teléfono antes.
           options: [{text, note, say, tag, reward, sets, to}]; to 'end' acaba la misión
  visit    varios sitios en cualquier orden: spots [{x, z, say, cash}], r, seconds en cada uno
  cut      fundido en negro: title, below; hour y {x, z, y, a} si cambia de hora o de sitio
  watch    vigilar desde minY y avisar solo de los coches de `law`; pasan `cars` por `path`
  tail     seguir a `vehicle` por `path` entre near y far metros
  sneak    llegar a pie a {x, z, r} sin que te vean los `cast` con `eye` ni espantar a los `birds`
  branch   varios destinos a la vez: el primero al que se llega decide.
           options: [{id, x, z, r, on, text, say, reward, sets, tag}]; con `stay`,
           se elige quedándose quieto esos segundos
drive admite `block` (un control: esperar, rodearlo o que te sigan) y `drop`
(alejarse del vehículo lo abandona). `soft` en un paso con limit: agotarlo no falla.

```

```
Cualquier paso puede llevar `id`: un nombre por el que lo citan scenes.js y los from/to
de cast, props, gear, cans y buoy. Pasos añadidos con la versión larga:
  fight    un combate: `fight`; con `escape` {x, z, r}, también vale irse. `seconds` y
           `timer` (true, o la etiqueta que lo enseña) si es aguantar un tiempo
  jobs     trabajos en cualquier orden: [{x, z, r, name, steps, done, cash}]
  ride     seguir `seconds` al volante
  errand   el copiloto `who` baja, va por `path`, espera `seconds` y vuelve; horn, si se pita
  board    `who` suben al coche (`car`: al de la misión)
  carry    llevar cajas a {x, z, r} sin correr; `tag` cuenta las que caen
  hand     dar `count` folletos a quien pase; catch: alcanzar `toy` que va por `path` a `v`
  still    `seconds` agachado y quieto; gates: `spots` en orden, en barco; unarm: guardar el arma
Campos que valen en cualquier paso: chat [[segundo, líneas]], ifs [[marca, líneas]] (frases
según lo ya vivido), hour, gale (0 a 1, polvo que estropea la puntería), ring, clear (no se
cumple con perseguidores cerca), y estos:
  fight    {waves: [{foes, say, car, at}], gap, seconds, max, wide, near: [x, z, r]}. foes:
           {x, z, arm, role, idle, hot, beat, torch, hp}. idle: aún no sabe nada, y hot es a
           cuántos metros se fija. Con car: {kind, paint, path, v} llegan en él. keepFight, el
           combate sigue en el paso siguiente
  chase    {cars: [{kind, paint, arm, from}], say, off: {x, z, r, say}}: coches detrás, hasta
           un paso con chase: false. arm: null, solo siguen
  guard    a quién hay que proteger: [{who, at: [x, z], hurt: [líneas]}]; a la tercera, falla
  lure     {x, z, r, verb, say}: ruido que atrae a dos de los que no saben nada
visit admite `verb` (se hace con la tecla de acción) y `ask` en cada sitio. sneak con
`soft: etiqueta` no falla si te ven. En la misión: gear (parapetos), holes [euros por
agujero, máximo], buoy, y `cargo` (carga que se derrama), `gusts` (rachas), `props` (coches
parados), `cans` (latas), `home`, `eve` y `hail` (al cambiar de personaje) y
`ends`: el primero cuyo `if(tags)` se cumple añade reward y sets y cambia outro.
```

Además:

- `hail`: llamada que se oye unos segundos (`wait`, 9) después de acabar la misión anterior, o al empezar la partida. Dice dónde ir. También se dice al cambiar de personaje, tras `eve` (rótulo) en `home`.
- `cast` con `follow: true` va al lado del jugador; con `follow: [derecha, detrás]`, en metros, varios lo acompañan sin pisarse.
- `steal` con `inside: true`: el jugador empieza ya al volante, porque la escena de antes lo dejó dentro.
- `drive` y `steal`: `back` es el aviso para volver al volante; en `watch`, `verb` es lo que hace la tecla.
- `hero: 'nerea'` en un paso: desde ahí se controla a esa persona, también al reintentar. Lo usa el paso `relevo` de `acto4-2-pasos.js`, que además lleva al sitio tras un fundido.
- `when: 'marca'` en un paso: solo se juega si la misión tiene esa marca (`tag`); si no, se salta. Sirve para los dos finales de H25.
- `title: 'TEXTO'` en un plano: ese texto en grande y en el centro. `as` en Saúl o Nerea deja la figura del jugador y usa la de `LOOKS`.
- `leaves: {x, z, a}` en un final de `ends`: tras la última escena, el jugador sigue a pie desde ahí y su barco vuelve al amarre.
- `calm: true` en un paso: sin la música de las misiones.
- `as` en alguien de `cast` o de `people`: la misma persona con otra ropa (`{who: 'Toñi', as: 'ToñiCasa'}`), que es otro nombre de `LOOKS`.
- `fail('texto')` y los motivos de `WHY` en `play/story.js` valen para fallar una misión.
- Embestir a la Guardia Civil o disparar a un agente falla la misión.
- El *Remedios* se puede llevar: barco `pesquero`, amarrado en El Saladillo.

### Pasos propios de un acto

Si ningún tipo sirve, se añade otro con `addStep` (`src/play/pasos.js`, que explica cómo) desde `src/play/actos/actoN.js`. No se toca `play/story.js`.

## Escenas

En `scenes`, por misión: `open` (dice `intro`), `at: {paso: escena}` (dice el `say` de ese paso), `option: {id: escena}` (el `say` de la opción de un `branch`), `close` (dice `outro`; puede ser una función del primer `sets` del final) y `live: {paso u opción: [órdenes por línea]}`, gestos sin quitar el control.

Un paso `talk` con escena en `at` es una cinemática a mitad de misión. Una misión puede tener las que hagan falta. Si una escena no puede verse (policía encima, en avión), sus líneas se oyen igual. Un reintento no repite las ya vistas.

```
  at        {x, z}: lugar que se carga; sin él, donde está el jugador
  hour, weather  solo para la escena; al acabar vuelven los que había
  phone     quien no está en el plano se oye por teléfono
  noCar     oculta el coche del jugador (si estorba se oculta solo)
  people    {quién: {x, z, y (absoluta, si no es el suelo), a, pose, eyes, face, as}}; as: la
            figura de addLooks con otra ropa que lleva en esta escena; poses en
            POSES de cinema.js. Nerea y Saúl llevan la figura del jugador
  cars      {id: {kind, paint, x, z, a, path, v, crew: {quién: asiento}}}; 0 conduce
  things    {id: {kind, x, z, y, a, held: quién, drop, hide, fly: [vx, vy, vz]}}
  then      otra escena que sigue a ésta sin volver al juego (un exterior y luego un
            decorado). Las líneas son las mismas: cada una dice las suyas
  shots     lista de planos:
    cámara  cam + look (coordenadas [x, altura sobre el suelo, z]; con un cuarto valor,
            altura absoluta) | on + from: [grados desde el frente, distancia, altura] |
            on + over: contraplano por encima del hombro de `over` (side: -1 el otro)
    lens    focal en mm; lensTo, para cerrar o abrir
    move    [derecha, arriba, adelante] en metros durante el plano; o `to` y `lookTo`
    follow  la mirada sigue a alguien o a un coche; con ride, también la cámara
    hand    pulso de la cámara en mano (0 a 1,5); alt: otros encuadres si está tapado
    say     líneas: su número en la lista de la misión, o [quién, texto]
    t       segundos como mínimo; con voz, dura lo que la voz. hold: pausa al final
    do, set órdenes a la gente: pose, eyes, face, walk: [[x, z], …], v, hide; set coloca
    cars, things   cambios de coches y objetos al empezar el plano
    title   sale el título de la misión. fade: segundos de fundido a negro al acabar
```

### Diálogos largos

- `acts: {n: {...}}` en la escena: lo que pasa al empezar la línea `n`. `do: {quién: {pose, eyes, face, walk, x, z, a}}`, `things`, `cars`, `boats`, `stage`, `weather` (entra poco a poco; con `now: true`, de golpe), `sound` (un ruido de `scene/sfx.js`: `'ring'`, `'thud'`, `'clink'`…) y `wait` (segundos de silencio antes de decirla). `weather` y `sound` valen también en un plano. Es la manera de poner las acotaciones del guion sin cortar el plano.
- `{each: cara('Saúl', 'Curro'), first: 2, last: 9}`: de la línea 2 a la 8, un plano para quien hable, alternando los suyos. Se mezcla con planos escritos a mano (`say: [0, 1]`) para que no sea siempre lo mismo.
- Con tres o más: `each: {Curro: [plano, plano], Saúl: plano, else: plano general}`.

### Decorados (`set`)

```js
open: {set: 'relojeria', hour: 16, stage: {llave: true},
  people: {Chano: {x: -.3, z: -3.45, y: .16, a: Math.PI, pose: 'sitTable'}, Saúl: {x: 0, z: -1.6, a: 0}},
  shots: [{cam: [2, 1.9, -.35], look: [-.4, 1.2, -3.2], lens: 24, t: 3, title: true}, {each: cara('Saúl', 'Chano')}]}
```

Con `set`, las coordenadas son las del decorado, con el suelo en 0. `stage` lo viste; lo que no se diga queda como estaba, y un plano o un `acts` lo puede cambiar. También vale cualquier interior de `src/districts/interiores/` por su `id` (`mercado`, `hospital`, `comisaria`, `maritima`, `ayuntamiento`…).

Un decorado nuevo es `addSet({id, build(kit), stage(opciones)})` (`src/play/rooms.js`) y se hace con `workshop(kit)` de `src/districts/interiores/piezas.js`, que tiene paredes, muebles, ventanas, luces, carteles y gente de relleno (`t.person`). `build` tiene que dejar el taller en `this.t` y acabar en `t.done()`.

Posturas sentadas: `sit`, `sitTable`, `sitEat`, `sitGive`, `sitPhone`, `sitDrive`, `sitSlump` (hundido), `sitBack`, `sitFloor` (en el suelo; sin asiento). El asiento va a unos 45 cm; si es más alto, `y`.

### Barcos en escena (`boats`)

```js
boats: {remedios: {kind: 'pesquero', berth: true}, lancha: {kind: 'semirrigida', x: -300, z: 1300, a: 1.2, path: [[-400, 1350]], v: 6, sea: .8}},
people: {Curro: {on: 'remedios', x: -.2, z: 1.6, y: .5, a: 1.2}},
shots: [{boat: 'remedios', cam: [9, 4, 6], look: [0, 1.2, 0], lens: 28, t: 3}]
```

- `kind`: `pesquero` (el *Remedios*; cubierta en y .5, puente en z -2.6 a -1, timón en {x: 0, z: -1.3, a: 0}), `lancha` (y .26), `semirrigida` (y .5), `patrullera`, `velero`, `motoagua`. `berth: true` lo pone donde está amarrado el que se puede llevar.
- Con `berth: true` y además `x, z, a`, se esconde el que lleva el jugador y el de la escena sale en ese punto, en alta mar.
- `swell`: cuánto sube y baja con las olas de verdad (1, entero). Hace falta fuera de puerto con temporal.
- `sea`: cuánto se mueve (.35 en puerto, 1 con temporal). `list`: escora. `sink`: metros hundido.
- La gente y los objetos con `on` usan las coordenadas del barco (-z es la proa) y se mueven con él. Un plano con `boat` da `cam`, `look`, `to` y `lookTo` en esas coordenadas.

### Objetos (`things`)

`sobre`, `libreta`, `carta`, `taza`, `plato`, `llaves`, `llave` (la del corcho verde), `reloj`, `bocadillo`, `carpeta`, `foto`, `radio`, `pistola`, `linterna`, `bidon`, `caja`, `bag`, `cash`, `note`, `rope`, `buoy`, `can`, `jerry`. En la mano con `held: 'Saúl'`; si no, en `x, z, y`. Los de un acto se añaden con `addThings`.

### Personajes

Los de la historia están en `src/play/staging.js` (`LOOKS`, `COLOURS`) y su voz en `tools/voices.py` (`CAST`). Un personaje de un solo acto se añade con `addLooks` desde `src/play/actos/actoN.js`; si habla, hace falta también una voz en `CAST`.

## Comprobar

```
node tools/check_missions.mjs 1        datos del acto 1: nombres, líneas mudas, posturas, objetos
npx vite build                         un segundo; hace falta antes de lo siguiente
python tools/film.py H04               una hoja de fotos por escena, sin jugar; avisa de cámaras tapadas
```

`film.py` tarda cerca de un minuto; con varias misiones, se lanzan a la vez dos o tres. Las hojas van a la carpeta temporal, no al repositorio.

Las voces se graban después, con todo el acto integrado: `tools/voices.py`. Sin grabación, la línea se lee en pantalla.
