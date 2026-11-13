// What answers a well: the water heard filling it, and spray where its stream lands on the
// water already in it. Its rule is in `src/parts/well.js`.
import { TILE, CPT } from '../levels/grid.js';
import { pixels, landing } from './where.js';

const SITE = { f: 850, q: 1.6, level: 0.2, wobble: 150 };

export default {
  knobs: { sound: { sites: { well: SITE } } },
  voice: (w) => ({ timbre: SITE, ...pixels(w), slot: w.slot }),
  spray(w, game, fx) {
    const [x0, x1] = landing(w, game);
    fx.stream(w.slot, x0, x1, w.y * TILE, (w.y + w.h) * TILE, w.w * w.h * CPT * CPT);
  },
};
