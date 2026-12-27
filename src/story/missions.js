// La historia como datos: cuatro actos, uno por archivo (acto1.js a acto4.js).
// Módulo sin efectos. Lo interpreta play/story.js; el formato de misiones, pasos
// y escenas está en docs/FORMATO_MISIONES.md y el guion en docs/historia/.
import {missions as uno} from './acto1.js';
import {missions as dos} from './acto2.js';
import {missions as tres} from './acto3.js';
import {missions as cuatro} from './acto4.js';

// Se sube al cambiar los pasos de una misión publicada: quien la tenía a medias
// la empieza de nuevo. Con el 3 llegó la historia nueva y se olvidó la anterior.
export const FORMAT = 3;

// Cada misión pide la anterior si no dice otra cosa.
export const missions = [uno, dos, tres, cuatro].flatMap((list, i) => list.map(m => ({act: i + 1, sets: [], fail: [], cast: [], reward: {}, intro: [], outro: [], ...m})));
missions.forEach((m, i) => { m.requires ??= i ? [missions[i - 1].id] : [] });
export const byId = Object.fromEntries(missions.map(m => [m.id, m]));
