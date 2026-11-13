// A pool: liquid standing open from the start, with nothing holding it but the walls it was
// laid between. It is a source and nothing else: its box, in tiles, is where it is laid.
//
//   { kind: 'pool', id, x, y, w, h }
import { TILE, CELL } from '../levels/grid.js';
import { T } from '../tuning.js';

export default {
  // A made-up one, for the tools that build a level of every kind: a trough, brim-full.
  sample: {
    size: [6, 4],
    make: (r) => [{ kind: 'pool', id: r.id('pool'), ...r.trough(r.x + 1, r.y + 1, r.x + 4, r.y + 2) }],
  },
  source: true,
  // It is laid to its brim at resting density, so it stands as still as it starts.
  lay(t, rnd, put) {
    const still = Math.sqrt((CELL * CELL) / T.rest);
    for (let y = (t.y + t.h) * TILE - 0.7; y > t.y * TILE + 0.3; y -= still) {
      for (let x = t.x * TILE + 0.7; x < (t.x + t.w) * TILE - 0.7; x += still) put(x + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.5);
    }
  },
};
