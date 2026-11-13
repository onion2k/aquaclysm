// Every level there is, in the order they are played. A level is a module in this folder whose
// default export is `{ id, name, build() }`, and `build()` gives back `{ tiles, base, start,
// parts, stages }`: the tiles and the mask they make, where the player starts, the list of
// parts, and what tools/reach.mjs proves of it. A new level is a new file and one line here.
import one from './one.js';

export const LEVELS = [one];

// The level with this id. One that is not there is refused by name, not quietly swapped for another.
export function levelById(id) {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`there is no level "${id}": the levels are ${LEVELS.map((l) => `"${l.id}"`).join(', ')}`);
  return level;
}
