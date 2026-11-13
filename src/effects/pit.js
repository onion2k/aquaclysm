// What answers a pit: the water heard flooding it, and spray where the flood pours in. Its rule
// is in `src/parts/pit.js`.
import { TILE, CPT } from '../levels/grid.js';
import { pixels } from './where.js';

const SITE = { f: 520, q: 0.5, level: 0.26, wobble: 120 };
// A pit is flooded over its near rim, so the spray is thrown up across this much of its near end.
const MOUTH = 28;

export default {
  knobs: { sound: { sites: { pit: SITE } } },
  voice: (pit) => ({ timbre: SITE, ...pixels(pit), slot: pit.slot }),
  spray(pit, game, fx) {
    fx.stream(pit.slot, pit.x * TILE, pit.x * TILE + MOUTH, pit.y * TILE, (pit.y + pit.h) * TILE, pit.w * pit.h * CPT * CPT);
  },
};
