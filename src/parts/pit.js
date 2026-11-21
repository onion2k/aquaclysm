// A pit: a box of tiles to be flooded, where water lets the player swim to what they could not
// fly to. Nothing in it moves; its water is counted, and its `out` is how full it is, from 0
// to 1 of what the box holds at rest.
//
//   { kind: 'pit', id, x, y, w, h }
import { TILE, CPT } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const boxOf = (pit) => [pit.x * CPT, pit.y * CPT, (pit.x + pit.w) * CPT, (pit.y + pit.h) * CPT];

export default {
  // A made-up one, for the tools that build a level of every kind: a box of floor to be flooded,
  // with air over it for what a flood throws up.
  sample: {
    size: [8, 10],
    make: (r) => [{ kind: 'pit', id: r.id('pit'), x: r.x, y: r.y + 4, w: 8, h: 6 }],
  },
  // What its builders learnt: a pit has no floor, so the proof (tools/reach.mjs) takes a player over it and over the water of a float below it in
  // the same columns to be in the float's, whose bed is its own floor, and never floats them in the pit: level twelve's last lock, a pit over the
  // columns of the third lock's float, could not be floated up by the proof until it was made a float of its own, which drives nothing.
  lint(pit, level) {
    const said = [];
    for (const other of level.parts) {
      if (other === pit || other.kind !== 'float' || !(other.x < pit.x + pit.w && pit.x < other.x + other.w) || !(other.y + other.h > pit.y + pit.h)) continue;
      said.push(`the pit "${pit.id}" at tile ${pit.x}, ${pit.y} stands over the columns of the float "${other.id}" at tile ${other.x}, ${other.y}, which is below it: the proof takes a player over both to be in the float's water, whose bed is its own, and never floats them in the pit; make the pit a float of its own that drives nothing`);
    }
    return said;
  },
  probes: (pit) => [boxOf(pit)],
  // Water frozen in it is as full as it was, though no sensor counts a frozen particle: each cell
  // of ice in the box is a resting cell of water.
  step(pit, ctx) {
    pit.out = clamp((ctx.readings[0][0] + ctx.ice(boxOf(pit)) * T.rest) / (pit.w * pit.h * CPT * CPT * T.rest), 0, 1);
  },
  // Worked without the liquid, as tools/reach.mjs needs: still water to its brim, with no
  // floor to it, since what is under the pit is rock.
  work: (pit) => ({ water: { x0: pit.x * TILE, x1: (pit.x + pit.w) * TILE, surface: pit.y * TILE, bed: Infinity } }),
};
