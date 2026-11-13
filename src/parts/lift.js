// A lift: a slab at the foot of a shaft that rises as far as the part it is wired to (`from`)
// says, times its `travel`, and only with the player aboard: unridden it waits at the bottom.
// Its `charge` is that signal, kept for the readouts and the lamp on it; its `out` is how far it
// has risen, from 0 to 1. It is solid to the player and lets water through, so the shaft never
// has to be sealed. `x`, `y` and `w` are in tiles, with `y` the floor it rests on; `travel` is
// in pixels.
//
//   { kind: 'lift', id, from, x, y, w, travel }
import { TILE, CELL, CPT, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

export default {
  // A made-up one, for the tools that build a level of every kind: a lift on the floor, wired from
  // a well beside it, as its picture's pipe expects. Moved, it is half way up.
  sample: {
    size: [12, 12],
    make: (r) => [
      { kind: 'well', id: r.id('well'), x: r.x + 1, y: r.y + 2, w: 3, h: 10 },
      { kind: 'lift', id: r.id('lift'), from: r.id('well'), x: r.x + 5, y: r.y + r.h, w: 6, travel: 8 * r.tile },
    ],
    move: (l, k) => Object.assign(l, { rise: (l.travel * k) / 2, charge: 1, out: k / 2 }),
  },
  events: { liftTop: 'the lift arrived at the top' },
  // What its builders learnt: coming down it waits a tile over the head of a player under it, so a
  // player in its seat must be able to get out of it from there: the seat runs on two tiles past one
  // side of the lift with two tiles of air over its floor, to walk out under its edge and burn up
  // clear of it. A seat flush with the floor beside it is open to both sides.
  lint(l, level, look) {
    const mid = l.x + Math.floor(l.w / 2);
    let floor = l.y;
    while (floor < l.y + 8 && !(look.mask(mid * CPT + 1, floor * CPT) & SOLID_PLAYER)) floor++;
    const air = (tx) => [1, 2].every((up) => !(look.mask(tx * CPT + 1, (floor - up) * CPT + 1) & SOLID_PLAYER));
    const left = air(l.x - 1) && air(l.x - 2);
    const right = air(l.x + l.w) && air(l.x + l.w + 1);
    if (left || right) return [];
    return [`the lift "${l.id}" at tile ${l.x}, ${l.y} has a seat a player cannot get out of: coming down it waits a tile over their head, and its seat over row ${floor} is shut on both sides; run the seat on two tiles past one side, flush with its floor and two tiles high, as level one's runs under its wall`];
  },
  create: (def) => ({ ...def, rise: 0, charge: 0 }),
  step(lift, ctx) {
    const p = ctx.player;
    lift.charge = ctx.signal(lift.from);
    const top = lift.y * TILE - lift.rise;
    const cx = p.x + T.playerW / 2;
    const riding = cx > lift.x * TILE && cx < (lift.x + lift.w) * TILE && p.y + T.playerH <= top + 3;
    const target = riding ? lift.charge * lift.travel : 0;
    if (lift.rise < target) {
      lift.rise = Math.min(target, lift.rise + T.liftUp * ctx.dt);
      // Said from the middle of the platform's top, in level pixels, so it is answered where it happened.
      if (lift.rise >= lift.travel) ctx.emit({ type: 'liftTop', x: (lift.x + lift.w / 2) * TILE, y: lift.y * TILE - lift.rise, id: lift.id });
    } else if (lift.rise > target) {
      const next = Math.max(target, lift.rise - T.liftDown * ctx.dt);
      // It does not come down onto a player under it: on a step where its move down would bring
      // its platform into the player's box, or into the tile over their head, it stays where it
      // is, and goes on down once the way is clear. The tile is the depth of its seat: a player
      // caught in the seat must be able to rise out of it and walk away, and a lift that stopped
      // at their head would leave them a tile under the floor with no room to climb.
      const slab = { x: lift.x * TILE, y: lift.y * TILE - next, w: lift.w * TILE, h: 2 * TILE + CELL };
      if (!ctx.touching(slab)) lift.rise = next;
    }
    lift.out = lift.rise / lift.travel;
  },
  solids: (lift, put) => put(lift.x * CPT, lift.y * CPT - Math.round(lift.rise / CELL), lift.w * CPT, CPT, SOLID_PLAYER),
};
