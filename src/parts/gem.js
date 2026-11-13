// A gem, at { x, y }, the middle of it in level pixels. It is taken when the player's box comes
// within `T.gemReach` of that, once, and counted with the level's other gems. `gold` marks the
// one that is more than a gem, for the drawing; it is counted as any gem is. Its `out` is 1
// once it is taken.
//
//   { kind: 'gem', id, x, y, gold? }
import { T } from '../tuning.js';

const near = { x: 0, y: 0, w: 0, h: 0 };

export default {
  // Its count is kept by the game as `game.tally.gems`, so the readouts can say so many of so many.
  tally: 'gems',
  events: { gem: '{x, y, got} a gem was picked up' },
  create: (def) => ({ ...def, taken: false }),
  // Asked each step, so that the reach in `src/tuning.js` can be changed while the game runs. A
  // box is looked at once and let go, so every gem's is the same object, filled in afresh: there
  // are many gems, and a new box for each, every step, is work for nothing.
  box(m) {
    near.x = m.x - T.gemReach;
    near.y = m.y - T.gemReach;
    near.w = T.gemReach * 2;
    near.h = T.gemReach * 2;
    return near;
  },
  touch(m, player, ctx) {
    if (m.taken) return;
    m.taken = true;
    m.out = 1;
    ctx.emit({ type: 'gem', x: m.x, y: m.y, got: ctx.score(), id: m.id });
  },
};
