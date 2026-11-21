// Where a level's fixtures are, worked out from its tiles and its parts once and kept, so the
// drawing and the lights agree and both follow the level wherever it puts things. It knows no
// kind: it asks each part's picture where liquid falls from it and what room it keeps clear.
//
//   at(tx, ty)       the tile there, rock outside the level
//   parts            the level's entries, in its order
//   byId             each entry by its id
//   driven(id)       the ids of the parts wired from that one, in the level's order: those whose
//                    `from` it is, and those whose picture says `wiredFrom` it
//   socket(id)       where a wire to that part ends, level pixels { x, y }, as its picture says, or
//                    null for a part that is not seen or says none
//   rods(id)         whether a tank it opens draws a rod to it: false for a part whose picture says `rod: false`,
//                    because its box is in tiles and no valve's place in pixels
//   streams          [{ x, y }]: where liquid falls from, in level pixels, in the level's order
//   clear            { wall, chains, mushrooms }: every part's `keep`, put together
//   mushrooms        [{ x, y, seed }]: the middle of a clump and the top of the floor it grows on
//   once(key, make)  what `make` gives, made the first time it is asked for under that key, so a
//                    picture works out where its own fixtures are once a level
import { levelSize, EMPTY, ROCK, TILE } from '../level.js';
import * as PICTURES from './index.js';
import { hash, around } from './common.js';
import { sunny } from '../places.js';

const NONE = Object.freeze([]);
const MUSHROOM_BAND = 12;
const placed = new WeakMap();

export function placeOf(level) {
  if (placed.has(level)) return placed.get(level);
  const size = levelSize(level);
  const at = (tx, ty) => (tx < 0 || ty < 0 || tx >= size.w || ty >= size.h ? ROCK : level.tiles[ty * size.w + tx]);
  const parts = level.parts;
  const byId = {};
  const driven = {};
  const streams = [];
  const clear = { wall: [], chains: [], mushrooms: [] };
  for (const p of parts) {
    byId[p.id] = p;
    if (p.from !== undefined && p.from !== null) (driven[p.from] ??= []).push(p.id);
    const pic = PICTURES[p.kind];
    if (!pic) continue;
    for (const id of pic.wiredFrom?.(p) ?? []) if (id !== p.from) (driven[id] ??= []).push(p.id);
    if (pic.pours) streams.push(...pic.pours(p));
    const keep = pic.keep?.(p, size);
    if (keep) for (const k of Object.keys(clear)) if (keep[k]) clear[k].push(...keep[k]);
  }
  const kept = new Map();
  const place = {
    size,
    at,
    parts,
    byId,
    driven: (id) => driven[id] ?? NONE,
    socket: (id) => (byId[id] && PICTURES[byId[id].kind]?.socket?.(byId[id])) || null,
    rods: (id) => PICTURES[byId[id]?.kind]?.rod !== false,
    streams,
    clear,
    mushrooms: findMushrooms(level, size, at, clear.mushrooms),
    once(key, make) {
      if (!kept.has(key)) kept.set(key, make());
      return kept.get(key);
    },
  };
  placed.set(level, place);
  return place;
}

// A clump on a flat floor with room above it, kept clear of the things the player is there for
// and of where the player starts, and at most one in each band of the level, the likeliest in
// it, so they are spread out.
function findMushrooms(level, size, at, keep) {
  const open = (tx, ty) => at(tx, ty) === EMPTY;
  const clear = [...keep, around(level.start.x, level.start.y, 24)];
  const free = (x, y) => !clear.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  const out = [];
  for (let band = 0; band * MUSHROOM_BAND < size.w; band++) {
    let best = null;
    for (let tx = band * MUSHROOM_BAND; tx < Math.min(size.w, (band + 1) * MUSHROOM_BAND); tx++) {
      for (let ty = 2; ty < size.h; ty++) {
        if (at(tx, ty) !== ROCK || at(tx - 1, ty) !== ROCK || at(tx + 1, ty) !== ROCK) continue;
        if (!open(tx, ty - 1) || !open(tx, ty - 2) || !open(tx - 1, ty - 1) || !open(tx + 1, ty - 1)) continue;
        const x = tx * TILE + TILE / 2;
        const y = ty * TILE;
        // They belong to the cave: none grows where it is sunny.
        if (!free(x, y - 4) || sunny(level, tx, ty - 1)) continue;
        const h = hash(tx, ty);
        if (h < 48 && (!best || h < best.seed)) best = { x, y, seed: h };
      }
    }
    if (best) out.push(best);
  }
  return out;
}
