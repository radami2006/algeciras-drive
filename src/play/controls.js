import { hub } from '../core/hub.js';
import { $ } from '../core/network.js';

// Every control in one place, opened with F1 or from the pause menu.
const GROUPS = [
  ['A pie', [['W A S D', 'Andar'], ['Mayús', 'Correr'], ['Mayús ×2', 'Esprintar'], ['Espacio', 'Saltar y trepar'], ['Z', 'Agacharse'],
    ['Clic', 'Disparar'], ['Clic der.', 'Apuntar'], ['R', 'Recargar'], ['F', 'Subir a un vehículo'], ['B', 'Volver a tu coche']]],
  ['Colgado y en el agua', [['Espacio', 'Subir por el borde'], ['S', 'Soltarse del borde'], ['Z', 'Bucear'], ['Espacio', 'Salir a flote']]],
  ['Al volante', [['W S', 'Acelerar y frenar'], ['A D', 'Girar'], ['Espacio', 'Freno de mano'], ['X', 'Reducir marcha'],
    ['Q E', 'Mirar a los lados'], ['B', 'Mirar atrás'], ['H', 'Claxon'], ['Clic', 'Disparar por la ventanilla'],
    ['F', 'Bajar o saltar en marcha'], ['R', 'Volver a la calle']]],
  ['Lanchas y moto de agua', [['W S', 'Gas y marcha atrás'], ['A D', 'Timón'], ['Espacio', 'Parar'], ['F', 'Bajar o echarse al agua'], ['R', 'Volver al amarre']]],
  ['Velero', [['W S', 'Izar y arriar velas'], ['A D', 'Timón'], ['W', 'Motor, sin viento'], ['Espacio', 'Parar'], ['F', 'Bajar o echarse al agua']]],
  ['Aviones', [['W S', 'Más y menos potencia'], ['E Q', 'Subir y bajar el morro'], ['A D', 'Virar'], ['Espacio', 'Frenar en tierra, aerofreno en vuelo'], ['S', 'Marcha atrás, parado y sin potencia'], ['F', 'Bajar, ya parado'], ['R', 'Volver a su sitio']]],
  ['Aviones militares', [['B', 'Soltar bombas, mantenida']]],
  ['Caza', [['Mayús', 'Poscombustión'], ['Clic', 'Cañón'], ['Clic der.', 'Misil guiado']]],
  ['Helicópteros', [['E Q', 'Subir y bajar'], ['W S', 'Avanzar y retroceder'], ['A D', 'Girar'], ['Clic', 'Disparar, si va armado'], ['F', 'Bajar, ya posado'], ['R', 'Volver a su sitio']]],
  ['Armas', [['Tab', 'Elegir arma'], ['Rueda', 'Cambiar de arma'], ['1 – 9', 'Tipo de arma · otra vez, la siguiente'], ['Tab + rueda', 'Otra del mismo tipo'], ['X', 'Detonar bombas lapa'], ['C', 'Primera o tercera persona'], ['K', 'Entrar en la armería']]],
  ['Cámara libre', [['G', 'Entrar y salir'], ['W A S D', 'Moverse'], ['E Q', 'Subir y bajar'], ['Mayús', 'Ir más rápido'], ['H', 'Ocultar todo']]],
  ['General', [['M', 'Mapa, ruta y viaje'], ['C', 'Cambiar cámara'], ['K', 'Puertas y mostradores'], ['V', 'Sonido'], ['Esc', 'Pausa'], ['Espacio', 'Saltar una escena, mantenido'], ['F1', 'Controles']]]
];
$('bindings').innerHTML = GROUPS.map(([title, rows]) => '<section><h2>' + title + '</h2>' + rows.map(([keys, what]) =>
  '<p><span>' + (keys.includes(' ') && !/[×.–]/.test(keys) ? keys.split(' ') : [keys]).map(k => '<kbd>' + k + '</kbd>').join('') + '</span>' + what + '</p>').join('') + '</section>').join('');

$('showControls').onclick = () => hub.menu('controls');
$('controlsBack').onclick = () => hub.menu('pause');
addEventListener('keydown', e => {
  if (e.key !== 'F1') return;
  e.preventDefault();
  if (!e.repeat) hub.menu('controls')
});
