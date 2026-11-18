// Where water goes back to. Water that leaves the level (down a drain, or dried up as a film
// on a floor) is not lost: the liquid lays it back in the source it was first poured from,
// so a flow sent the wrong way can always be sent again and the player is never stuck for
// want of water. This is the table the liquid is handed: one inlet for each of the level's
// sources, in the order `sources(level)` numbers them, which is the order the particles
// were told their source in. Each source's kind is asked for its inlet (`inlet(part)`, see
// src/parts/index.js), and one that says nothing has the band below. This file knows no kind.
import { TILE, sources } from './level.js';
import * as KINDS from './parts/index.js';

export const RETURNS = {
  // The inlet is a band this many pixels deep along the top of the source, so returning water
  // falls in from above like rain into a butt, and is seen to.
  band: 12,
  // It is kept this far in from the walls, so nothing is laid inside one.
  inset: 2,
};

// The inlet a source has if its kind says nothing: the band along the top of its box, which is
// in tiles, as `sources(level)` gives it and as the level's entry has it.
export function band(s) {
  return {
    x: s.x * TILE + RETURNS.inset,
    y: s.y * TILE + RETURNS.inset,
    w: s.w * TILE - RETURNS.inset * 2,
    h: Math.min(RETURNS.band, s.h * TILE - RETURNS.inset * 2),
    vx: 0,
    vy: 0,
  };
}

// An entry is { x, y, w, h, vx, vy, back, hold, rate, liquid } in level pixels and pixels a second, `liquid`
// a number from LIQUIDS (the table puts the source's own in, unless it is water's), or null for a source that takes
// nothing back: see `reset` in liquid.js. `rate`, if given, is the most
// particles a second it lays back, its own and what cells of the mask that name it swallow for it
// (LAID_BY in src/levels/grid.js); the rest wait their turn. `kinds` is every kind there
// is unless a tool hands it others besides, as `createGame` takes them.
export function returnTable(level, kinds = KINDS) {
  const byId = new Map(level.parts.map((p) => [p.id, p]));
  // A kind that gives back nothing (undefined) for a part has the band; null is no inlet at all.
  return sources(level, kinds).map((s) => {
    const said = kinds[s.kind].inlet?.(byId.get(s.id));
    const entry = said === undefined ? band(s) : said;
    // Water's entry says nothing of its liquid, as it never did.
    return entry && s.liquid ? { ...entry, liquid: s.liquid } : entry;
  });
}
