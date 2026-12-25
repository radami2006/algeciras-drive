import { hub } from '../core/hub.js';
import { $ } from '../core/network.js';

// Opened with F1 or from the pause menu; the list is in bindings.js.
$('showControls').onclick = () => hub.menu('controls');
$('controlsBack').onclick = () => hub.menu('pause');
addEventListener('keydown', e => {
  if (e.key !== 'F1') return;
  e.preventDefault();
  if (!e.repeat) hub.menu('controls')
});
