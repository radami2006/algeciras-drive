// Load group: these modules evaluate in this order when boot.js imports it.
import { register } from '../core/hub.js';
import '../core/events.js';
import * as cityData from '../data/city.js';
import * as heightsData from '../data/heights.js';
import '../core/network.js';
import * as boundaryData from '../data/boundary.js';
import '../core/roam.js';
import '../core/graphics.js';
import * as transportData from '../data/transport.js';
register(cityData);
register(heightsData);
register(boundaryData);
register(transportData);
