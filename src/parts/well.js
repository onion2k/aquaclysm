// A well: a box of tiles whose water is counted, and whose `out` is how full it is, from 0 to 1
// between `T.wellEmpty` and `T.wellFull`. It drives a lift in level one. The box is in tiles.
//
//   { kind: 'well', id, x, y, w, h }
import { CPT } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export default {
  probes: (w) => [[w.x * CPT, w.y * CPT, (w.x + w.w) * CPT, (w.y + w.h) * CPT]],
  // The well does not move, so a late reading is still a reading of the right box.
  step(w, ctx) {
    w.out = clamp((ctx.readings[0][0] - T.wellEmpty) / (T.wellFull - T.wellEmpty), 0, 1);
  },
  // Worked without the liquid, as tools/reach.mjs needs: its box reads full, step after step.
  work: () => ({ readings: [[T.wellFull, 0, 0]] }),
};
