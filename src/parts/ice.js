// Ice, there from the start, that the jetpack's flame melts: a box of tiles that is ice in the
// mask, or the tiles of it that `rows` marks, one string a row and '#' for ice. It stops the
// player and the water until it melts; the flame melts it from above, so it is a floor, a lid, a
// plug or the top of a frozen fall, and is never made again once gone. With `wet` it has water
// frozen into it: the kind is a source, laid at resting density in every cell of ice, and the
// liquid holds each particle where it lies until its cell thaws. Water from it that is lost (down
// a drain, or dried) comes back as rain over the ice's top, `back` tiles above it (2 if not said),
// so a store burnt open over the wrong chute can be burnt again; `back: null` lets it go. Its
// `out` is how much of it has melted, from 0 to 1. How it melts is `src/parts/icefield.js`.
//
//   { kind: 'ice', id, x, y, w, h, wet?, rows?, back? }
import { TILE, CELL, CPT, GW, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';
import { iceField, thaw, meltAll, HEAT } from './icefield.js';

// Whether a tile of the level, in tiles, is ice in this entry.
const tileIn = (def, tx, ty) => {
  if (tx < def.x || ty < def.y || tx >= def.x + def.w || ty >= def.y + def.h) return false;
  return !def.rows || def.rows[ty - def.y]?.[tx - def.x] === '#';
};
const cellIn = (def, cx, cy) => tileIn(def, Math.floor(cx / CPT), Math.floor(cy / CPT));

export default {
  // A made-up one, for the tools that build a level of every kind: a slab of dry ice in the air.
  // Moved, it is melted, as `work` melts it.
  sample: {
    size: [8, 4],
    make: (r) => [{ kind: 'ice', id: r.id('ice'), x: r.x + 1, y: r.y + 1, w: 6, h: 2 }],
    move: 'work',
  },
  // How fast the flame melts it, lent to the tuning panel at `rules.heat`; the frost lends the same.
  knobs: { heat: HEAT },
  // Only wet ice lays water, and so only wet ice is a source: dry ice takes none of the liquid's
  // sixteen sources, and gives nothing back.
  source: (def) => !!def.wet,
  events: { melt: '{x, y} ice is melting under the flame here, said a few times a second while it goes' },
  // Ice laid over the player's start, or in the rock, is refused by name: one would hold the
  // player inside it, and the other would freeze water inside a wall.
  create(def, level) {
    const p = { ...def };
    const s = level.start;
    const x0 = Math.floor(s.x / CELL);
    const y0 = Math.floor(s.y / CELL);
    for (let cy = y0; cy < Math.ceil((s.y + T.playerH) / CELL); cy++)
      for (let cx = x0; cx < Math.ceil((s.x + T.playerW) / CELL); cx++)
        if (cellIn(def, cx, cy)) throw new Error(`level "${level.id}": the ice "${def.id}" is laid over the player's start`);
    for (let ty = def.y; ty < def.y + def.h; ty++)
      for (let tx = def.x; tx < def.x + def.w; tx++)
        if (tileIn(def, tx, ty) && level.base[ty * CPT * GW + tx * CPT] & (SOLID_WATER | SOLID_PLAYER)) throw new Error(`level "${level.id}": the ice "${def.id}" is laid in the rock at tile ${tx},${ty}`);
    p.f = iceField({ x: def.x * CPT, y: def.y * CPT, w: def.w * CPT, h: def.h * CPT }, (cx, cy) => cellIn(def, cx, cy), level.base);
    return p;
  },
  field: (p) => p.f,
  // While the flame is on it, where it is melting is said a few times a second.
  step(p, ctx) {
    const said = thaw(p.f, ctx.player, ctx.dt);
    if (said) ctx.emit({ type: 'melt', x: said.x, y: said.y, id: p.id });
    p.out = p.f.total ? 1 - p.f.left / p.f.total : 1;
  },
  // Worked without the liquid, as tools/reach.mjs needs: melted, all of it.
  work(p) {
    meltAll(p.f);
    p.out = 1;
  },
  // Two particles a cell, which is resting density, each laid somewhere in its cell, so that the
  // water stands as still once it thaws as it did while it was frozen.
  lay(def, rnd, put) {
    if (!def.wet) return;
    const each = Math.max(1, Math.round(T.rest));
    for (let cy = def.y * CPT; cy < (def.y + def.h) * CPT; cy++)
      for (let cx = def.x * CPT; cx < (def.x + def.w) * CPT; cx++) {
        if (!cellIn(def, cx, cy)) continue;
        for (let n = 0; n < each; n++) put((cx + 0.15 + 0.7 * rnd()) * CELL, (cy + 0.15 + 0.7 * rnd()) * CELL);
      }
  },
  // Its water comes back as rain over its top, unless it is let go (`back: null`).
  inlet(def) {
    if (def.back === null) return null;
    const above = (def.back ?? 2) * TILE;
    return { x: def.x * TILE + 2, y: def.y * TILE - above, w: def.w * TILE - 4, h: Math.min(12, above - 2), vx: 0, vy: 0 };
  },
};
