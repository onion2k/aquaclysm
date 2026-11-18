// A lever: a handle on a pivot that the player flies into to throw it. Its `out` is 1 while it
// is on and 0 while it is off, which is what a flap is swung by. Its box is two tiles square in
// tiles from its top-left, and its foot stands on the bottom of that box. `on` is how it starts.
//
//   { kind: 'lever', id, x, y, on }
import { TILE } from '../levels/grid.js';

// Seconds after a throw before it can be thrown again, so a lever hit on the way past is one
// throw and not a flutter.
const REST = 0.5;

export default {
  // A made-up one, for the tools that build a level of every kind: on the floor. Moved, it is
  // thrown, as `work` throws it.
  sample: {
    size: [4, 4],
    make: (r) => [{ kind: 'lever', id: r.id('lever'), x: r.x + 1, y: r.y + 2 }],
    move: 'work',
  },
  events: { lever: '{x, y, on} a lever was thrown, and is now on (1) or off (0)' },
  // What its builders learnt: a lever that no part is wired to does nothing when it is thrown, and a
  // stage of the proof that works it proves nothing (level three's first lever, taken off the feed's
  // `pump`, was still "worked" at the stage it begins, and the level passed its proof with the lever
  // wired to nothing).
  lint(l, level) {
    const wired = level.parts.some((p) => p !== l && (p.from === l.id || p.pump === l.id));
    return wired ? [] : [`the lever "${l.id}" at tile ${l.x}, ${l.y} drives nothing: no part is wired to it (a part's \`from\`, or a pipe's \`pump\`), so throwing it changes nothing and a stage that works it proves nothing`];
  },
  // The player must always be able to get back to it, so that water sent one way can always be
  // sent the other.
  goal: true,
  create: (def) => ({
    ...def,
    on: !!def.on,
    out: def.on ? 1 : 0,
    // Seconds before it can be thrown again, whether the player was in its box last step, and how
    // far the handle has gone over, from 0 (off) to 1 (on), for the picture.
    rest: 0,
    inside: false,
    swing: def.on ? 1 : 0,
    box: { x: def.x * TILE, y: def.y * TILE, w: 2 * TILE, h: 2 * TILE },
  }),
  box: (l) => l.box,
  // Thrown in the step before the player moves, as a valve is opened, so that what it swings
  // moves in the same step. A visit is the steps the player's box overlaps the lever's: only the
  // first step of one can throw it, so standing in it does not flap it, and one that begins
  // within half a second of a throw does not throw it at all.
  step(l, ctx) {
    const touching = ctx.touching(l.box);
    if (touching && !l.inside && l.rest <= 0) {
      l.on = !l.on;
      l.out = l.on ? 1 : 0;
      l.rest = REST;
      ctx.emit({ type: 'lever', x: l.box.x + TILE, y: l.box.y + TILE, on: l.out, id: l.id });
    }
    l.inside = touching;
    l.rest = Math.max(0, l.rest - ctx.dt);
    l.swing = l.on ? Math.min(1, l.swing + ctx.dt * 8) : Math.max(0, l.swing - ctx.dt * 8);
  },
  // Worked without the liquid, as tools/reach.mjs needs: thrown once from where it starts.
  work(l) {
    l.on = !l.on;
    l.out = l.on ? 1 : 0;
    l.swing = l.out;
  },
};
