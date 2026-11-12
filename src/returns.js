// Where water goes back to. Water that leaves the level (down a drain, or dried up as a film
// on a floor) is not lost: the liquid lays it back in the source it was first poured from,
// so a flow sent the wrong way can always be sent again and the player is never stuck for
// want of water. This is the table the liquid is handed: one inlet for each of the level's
// sources, in the order `sources(level)` numbers them, which is the order the particles
// were told their source in.
import { TILE, sources } from './level.js';

export const RETURNS = {
  // The inlet is a band this many pixels deep along the top of the source, so returning water
  // falls in from above like rain into a butt, and is seen to.
  band: 12,
  // It is kept this far in from the walls, so nothing is laid inside one.
  inset: 2,
};

// An entry is { x, y, w, h, vx, vy } in level pixels and pixels a second: see `reset` in liquid.js.
export function returnTable(level) {
  return sources(level).map((s) => ({
    x: s.x * TILE + RETURNS.inset,
    y: s.y * TILE + RETURNS.inset,
    w: s.w * TILE - RETURNS.inset * 2,
    h: Math.min(RETURNS.band, s.h * TILE - RETURNS.inset * 2),
    vx: 0,
    vy: 0,
  }));
}
