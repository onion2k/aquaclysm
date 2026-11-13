// A tank: liquid held behind a plug in its floor until the part it is wired to (`from`, a valve
// in level one) says 1. Its box is its inside and its plug the gap in its floor, both in tiles.
// It is a source: the liquid is laid in it at the start, denser than rest and nearly to the top.
//
//   { kind: 'tank', id, from, x, y, w, h, plug: { x, y, w } }
import { TILE, CELL, CPT, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

export default {
  source: true,
  create: (def) => ({ ...def, open: false }),
  // It follows its `from` in the same step, after it in the level's list, so a valve flown into
  // and the plug it opens are one step and not two.
  step(t, ctx) {
    t.open = ctx.signal(t.from) >= 1;
    t.out = t.open ? 1 : 0;
  },
  // The still water it holds while it is shut, for tools/reach.mjs to float a player in who drops
  // into it from above: laid as `lay` lays it, its surface where that much water stands at rest.
  // Opened, it is taken as empty, since it soon is.
  water: (t) => (t.open ? null : { x0: t.x * TILE, x1: (t.x + t.w) * TILE, surface: Math.max(t.y * TILE, (t.y + t.h) * TILE - t.h * TILE * T.tankFill * T.tankDensity), bed: (t.y + t.h) * TILE }),
  solids: (t, put) => put(t.plug.x * CPT, t.plug.y * CPT, t.open ? 0 : t.plug.w * CPT, CPT, SOLID_WATER | SOLID_PLAYER),
  // Laid as `src/tuning.js` says a tank starts, so that the particles are the same in number and
  // place as they were before tanks were parts, and a seed lays the same liquid it always did.
  lay(t, rnd, put) {
    const spacing = Math.sqrt((CELL * CELL) / (T.rest * T.tankDensity));
    const x0 = t.x * TILE + 0.7;
    const x1 = (t.x + t.w) * TILE - 0.7;
    const y1 = (t.y + t.h) * TILE - 0.7;
    const y0 = y1 - t.h * TILE * T.tankFill;
    for (let y = y1; y > y0; y -= spacing) {
      for (let x = x0; x < x1; x += spacing) put(x + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.5);
    }
  },
};
