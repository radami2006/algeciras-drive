// Load group: these modules evaluate in this order when boot.js imports it.
import * as THREE from 'three';
import { register } from '../core/hub.js';
import * as landformData from '../data/landform.js';
import * as aerialData from '../data/aerial.js';
import * as southPhotoData from '../data/aerial2.js';
import * as surfacesData from '../data/surfaces.js';
import * as masonryData from '../data/masonry.js';
import * as floraData from '../data/flora.js';
import * as leavesData from '../data/leaves.js';
import '../scene/photography.js';
register(landformData);
register(aerialData);
register(southPhotoData);
register(surfacesData);
register(masonryData);
register(floraData);
register(leavesData);
register({ THREE });
