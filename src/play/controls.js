import { hub } from '../core/hub.js';
import { $ } from '../core/network.js';

// Every control in one place, opened with F1 or from the pause menu.
const GROUPS = [
  ['A pie', [['W A S D', 'Andar'], ['Mayús', 'Correr'], ['Mayús ×2', 'Esprintar'], ['Espacio', 'Saltar y trepar'], ['Z', 'Agacharse'],
    ['Clic', 'Disparar'], ['Clic der.', 'Apuntar'], ['F', 'Subir a un coche'], ['R', 'Volver a tu coche']]],
  ['Colgado y en el agua', [['Espacio', 'Subir por el borde'], ['S', 'Soltarse del borde'], ['Z', 'Bucear'], ['Espacio', 'Salir a flote']]],
  ['Al volante', [['W S', 'Acelerar y frenar'], ['A D', 'Girar'], ['Espacio', 'Freno de mano'], ['Mayús', 'Turbo'], ['X', 'Reducir marcha'],
    ['J', 'Saltar'], ['B', 'Modo barco'], ['P', 'Abrir o plegar las alas'], ['Q E', 'Mirar a los lados'], ['Clic', 'Disparar por la ventanilla'],
    ['F', 'Bajar o saltar en marcha'], ['R', 'Volver a la calle']]],
  ['Armas', [['Tab', 'Elegir arma'], ['Rueda', 'Cambiar de arma'], ['X', 'Detonar bombas lapa']]],
  ['Cámara libre', [['G', 'Entrar y salir'], ['W A S D', 'Moverse'], ['E Q', 'Subir y bajar'], ['Mayús', 'Ir más rápido'], ['H', 'Ocultar todo']]],
  ['General', [['M', 'Mapa y viaje rápido'], ['C', 'Cambiar cámara'], ['K', 'Puertas y mostradores'], ['V', 'Sonido'], ['Esc', 'Pausa'], ['F1', 'Controles']]]
];
$('bindings').innerHTML = GROUPS.map(([title, rows]) => '<section><h2>' + title + '</h2>' + rows.map(([keys, what]) =>
  '<p><span>' + (keys.includes(' ') && !/[×.]/.test(keys) ? keys.split(' ') : [keys]).map(k => '<kbd>' + k + '</kbd>').join('') + '</span>' + what + '</p>').join('') + '</section>').join('');

$('showControls').onclick = () => hub.menu('controls');
$('controlsBack').onclick = () => hub.menu('pause');
addEventListener('keydown', e => {
  if (e.key !== 'F1') return;
  e.preventDefault();
  if (!e.repeat) hub.menu('controls')
});
