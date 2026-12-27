// Las cinemáticas de todos los actos, por misión. El formato está en
// docs/FORMATO_MISIONES.md; las interpreta play/cinema.js.
import {scenes as uno} from './acto1.js';
import {scenes as dos} from './acto2.js';
import {scenes as tres} from './acto3.js';
import {scenes as cuatro} from './acto4.js';

export const scenes = {...uno, ...dos, ...tres, ...cuatro};
