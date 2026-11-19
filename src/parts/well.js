// A well: a box of tiles whose water is counted, and whose `out` is how full it is, from 0 to 1
// between `T.wellEmpty` and `T.wellFull`. It drives a lift in level one. The box is in tiles.
//
//   { kind: 'well', id, x, y, w, h, wants? }
//
// `wants` is the one liquid it counts, 'water', 'yellow' or 'green' (src/parts/liquids.js); it counts
// them all if the entry says nothing.
import { CPT } from '../levels/grid.js';
import { T } from '../tuning.js';
import { amount, iceCounts, refuse, reads, fedBy } from './liquids.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const boxOf = (w) => [w.x * CPT, w.y * CPT, (w.x + w.w) * CPT, (w.y + w.h) * CPT];

export default {
  // A made-up one, for the tools that build a level of every kind: a well driving a lift beside
  // it. Moved, it is full.
  sample: {
    size: [14, 18],
    make: (r) => [
      { kind: 'well', id: r.id('well'), x: r.x + 1, y: r.y + 2, w: 5, h: 16 },
      { kind: 'lift', id: r.id('lift'), from: r.id('well'), x: r.x + 7, y: r.y + r.h, w: 6, travel: 10 * r.tile },
    ],
    move: (w, k) => (w.out = k),
  },
  // What its builders learnt of what it wants, from what feeds its box: the one rule the bucket and the wheel keep too.
  lint(w, level, look) {
    const fed = look.feeds(boxOf(w));
    return fed.sources.length ? fedBy(w, 'well', fed, `tile ${w.x}, ${w.y}`) : [];
  },
  create(def, level) {
    refuse(def, level);
    return { ...def };
  },
  probes: (w) => [boxOf(w)],
  // The well does not move, so a late reading is still a reading of the right box. Water frozen
  // in it is as full as it was, though no sensor counts a frozen particle: each cell of ice in the
  // box is a resting cell of water, for a well that wants nothing in particular.
  step(w, ctx) {
    w.out = clamp((amount(ctx.readings[0], w.wants) + (iceCounts(w.wants) ? ctx.ice(boxOf(w)) * T.rest : 0) - T.wellEmpty) / (T.wellFull - T.wellEmpty), 0, 1);
  },
  // Worked without the liquid, as tools/reach.mjs needs: its box reads full of the liquid it wants, step after step.
  work: (w) => ({ readings: [reads(T.wellFull, w.wants)] }),
};
