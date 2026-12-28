// Acto III, en dos partes: cada una con sus misiones y sus cinemáticas.
import {missions as una, scenes as deUna} from './acto3-1.js';
import {missions as otra, scenes as deOtra} from './acto3-2.js';

export const missions = [...una, ...otra];
export const scenes = {...deUna, ...deOtra};
