// Acto IV, en dos partes: cada una con sus misiones y sus cinemáticas.
import {missions as una, scenes as deUna} from './acto4-1.js';
import {missions as otra, scenes as deOtra} from './acto4-2.js';

export const missions = [...una, ...otra];
export const scenes = {...deUna, ...deOtra};
