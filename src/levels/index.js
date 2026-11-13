// Every level there is, in the order they are played. A level is a module in this folder whose
// default export is `{ id, name, build() }`. A new level is a new file and one line here.
//
// `build()` gives back a new object each time it is called, and every member of it is needed:
//
//   tiles    the level's tiles, one byte each, W by H (`sheet()` in grid.js makes and fills them)
//   base     the mask the tiles make, at the liquid's grid, before any part stamps its solids
//            (`maskOf(tiles)`)
//   start    where the player stands at the start, { x, y }, the top-left of their box in pixels
//   parts    the list of parts, in the order the game steps them, stamps them and hands out their
//            sensors: each `{ kind, id, ... }`, its kind one of `src/parts/index.js`
//   stages   what tools/reach.mjs proves of the level, stage by stage: see `stages` in one.js
//   medals   [{ name, time }, ...], best first, each the clock a run has to beat for it; [] for none
//   splits   [{ event, id, say }, ...], where a run is split, in the order the level meets them:
//            the event, the id of the part it must come from, and the short name the readouts
//            show; [] for none, and no more than the saved record keeps
//
// and it may give back as well:
//
//   assumes  the gifts the player holds from the first step, as names: the game starts with them
//            in `game.kit`, whatever the saved record says, and each kind's `begin` hands over
//            what holding them does. Left out, the player holds nothing. A stage in `stages` may
//            say `holds`, the gifts held while tools/reach.mjs searches it.
//
// `checkLevel` says what is wrong with one, and tools/rules.mjs runs it over the registry.
import one from './one.js';
import two from './two.js';
import three from './three.js';

export const LEVELS = [one, two, three];

// What every level's `build()` must give back.
export const LEVEL_HAS = ['tiles', 'base', 'start', 'parts', 'stages', 'medals', 'splits'];

// The level with this id. One that is not there is refused by name, not quietly swapped for another.
export function levelById(id) {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`there is no level "${id}": the levels are ${LEVELS.map((l) => `"${l.id}"`).join(', ')}`);
  return level;
}

// What is wrong with a level, each said as a sentence naming it and what is missing or wrong;
// none for a level that is whole. `most` is the most splits the saved record keeps.
export function checkLevel(entry, most = Infinity) {
  const name = `level "${entry?.id ?? 'unnamed'}"`;
  if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || typeof entry.build !== 'function') return [`${name} is not { id, name, build() }`];
  let built;
  try {
    built = entry.build();
  } catch (e) {
    return [`${name} does not build: ${e.message}`];
  }
  const wrong = LEVEL_HAS.filter((k) => built?.[k] === undefined || built[k] === null).map((k) => `${name} gives back no ${k}`);
  if (wrong.length) return wrong;
  for (const k of ['parts', 'stages', 'medals', 'splits']) if (!Array.isArray(built[k])) wrong.push(`${name} gives back ${k} that is not a list`);
  if (wrong.length) return wrong;
  const ids = new Set(built.parts.map((p) => p.id));
  if (built.splits.length > most) wrong.push(`${name} has ${built.splits.length} splits, and the saved record keeps ${most}`);
  built.splits.forEach((s, i) => {
    if (typeof s?.event !== 'string' || !s.event) wrong.push(`${name}: split ${i + 1} names no event`);
    if (!ids.has(s?.id)) wrong.push(`${name}: split ${i + 1} comes from "${s?.id}", which is not one of its parts`);
    if (typeof s?.say !== 'string' || !s.say) wrong.push(`${name}: split ${i + 1} has no name to show`);
  });
  const same = built.splits.filter((s, i) => built.splits.findIndex((t) => t.event === s.event && t.id === s.id) !== i);
  if (same.length) wrong.push(`${name}: two splits are the same event from the same part`);
  return wrong;
}
