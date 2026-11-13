// Where things are, for the effects: a part's box of tiles in level pixels, and the mouth of the
// tank that pours into a part. Not a kind: it is what more than one kind's effect needs to know.
import { TILE } from '../levels/grid.js';

// A box of tiles, in level pixels, as the sound and the sparks want it.
export const pixels = (r) => ({ x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: (r.h ?? 1) * TILE });

// The part whose plug (a gap in a floor, in tiles) hangs over this box of tiles, which is where
// its stream comes down, or null. A level says which tank is over which bucket only by where they
// are, so it is found by looking, once for each part.
const OVER = new WeakMap();
export function pourer(part, game) {
  if (OVER.has(part)) return OVER.get(part);
  const over = game.parts.find((p) => p.plug && p.plug.x < part.x + part.w && p.plug.x + p.plug.w > part.x && p.plug.y <= part.y) ?? null;
  OVER.set(part, over);
  return over;
}

// Where a stream lands across a box of tiles, in level pixels: under the mouth of whatever pours
// into it, or all of its inside when nothing does.
export function landing(part, game) {
  const over = pourer(part, game);
  if (over) return [over.plug.x * TILE, (over.plug.x + over.plug.w) * TILE];
  return [(part.x + 1) * TILE, (part.x + part.w - 1) * TILE];
}
