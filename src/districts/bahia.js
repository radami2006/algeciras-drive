import { bayRunway } from '../core/network.js';
import { paintRunway, raise } from '../scene/monument.js';

// The runway of the bay, level with the road that crosses it. Industry is in
// industria.js; the border, the Rock and the harbour of Gibraltar, in
// gibraltar.js, rock.js and lalinea.js.
paintRunway(bayRunway);
const bahia = raise();

export { bahia };
