// What a vessel that wants one liquid is told of the water in it. It is not a kind of part, and
// `src/parts/index.js` does not list it: it is what the bucket, the well and the wheel share, as
// `icefield.js` is what the kinds that hold ice share, so that "wants green" is one rule and not three.
//
// A vessel's entry may say `wants: 'water' | 'yellow' | 'green'` (the names of `LIQUIDS` in
// src/levels/grid.js). It then counts only that liquid of what its sensor reads, and nothing else: the wrong
// liquid does not hurt, it is simply not counted. An entry that says nothing counts every liquid, and
// its count is the reading's first number exactly, as it was before there was more than one.
//
// A reading is `[count, vx, vy, yellow, green]`: `count` is every particle in the box, and the last two
// are how many of them are yellow and how many are green, so water is what is left. A reading from a
// hand-made sensor array or from a level with only water in it has no colours (they read as nought),
// and is all water.
import { LIQUIDS } from '../levels/grid.js';

const COLUMN = { yellow: 3, green: 4 };

// How many particles of the wanted liquid a reading holds: all of them if `wants` is not said, the
// yellow or the green as counted, and for water what is neither, never less than nothing (a reading
// is a few steps old, and the colours it says are from the same step as the count, but a hand-made
// one need not agree).
export function amount(reading, wants) {
  if (wants === undefined) return reading[0];
  if (wants === 'water') return Math.max(0, reading[0] - (reading[3] ?? 0) - (reading[4] ?? 0));
  return Math.max(0, reading[COLUMN[wants]] ?? 0);
}

// What share of a reading is the liquid wanted, from 0 to 1: 1 if nothing is wanted, 0 of an empty
// box. A wheel's fall, which is a sum of velocities and has no colour of its own, is scaled by it.
export function share(reading, wants) {
  if (wants === undefined) return 1;
  return reading[0] > 0 ? Math.min(1, amount(reading, wants) / reading[0]) : 0;
}

// Which liquid is the most of a reading, as a number from `LIQUIDS` (0 water, 1 yellow, 2 green): water if there is no colour in it, and
// when it ties for the most, the earlier of them. For a part that shows what is in it, the pipe's glass.
export function most(reading) {
  const yellow = reading[3] ?? 0;
  const green = reading[4] ?? 0;
  const water = reading[0] - yellow - green;
  if (yellow > water && yellow >= green) return 1;
  return green > water && green > yellow ? 2 : 0;
}

// Whether ice in the vessel counts: only for one that wants nothing, since ice holds the particles
// it was made of, and which liquid they were is not known of a cell of it.
export const iceCounts = (wants) => wants === undefined;

// A reading a part's `work` gives in place of the liquid, of `count` particles of the liquid it
// wants (water if it wants nothing), as the proof has no liquid and the part's own step reads this.
export function reads(count, wants) {
  return [count, 0, 0, wants === 'yellow' ? count : 0, wants === 'green' ? count : 0];
}

// Refuses an entry that wants what there is not, by the part's name, as the game is made.
export function refuse(def, level) {
  if (def.wants === undefined) return;
  if (typeof def.wants !== 'string' || !Object.hasOwn(LIQUIDS, def.wants)) throw new Error(`level "${level?.id ?? 'unnamed'}": the ${def.kind} "${def.id}" wants ${JSON.stringify(def.wants)}, and the liquids there are ${Object.keys(LIQUIDS).join(', ')}`);
}

// What the lint says of a vessel that wants a liquid, from what feeds it (`look.feeds`): green comes
// of a green source, or of a yellow one and a water one meeting; yellow, of a yellow source; water, of a
// water one, and whether another liquid that reaches it too is kept out is the level's to see to. `name`
// is how the kind is said ("bucket") and `where` where it is ("tile 33, 44"), for the sentence.
export function fedBy(def, name, fed, where = '') {
  if (def.wants === undefined) return [];
  const has = (liquid) => fed.sources.some((s) => (s.def?.liquid ?? 'water') === liquid);
  const by = fed.sources.map((s) => `"${s.id}"`).join(' and ');
  const at = where ? ` at ${where}` : '';
  if (def.wants === 'water' && !has('water')) return [`the ${name} "${def.id}"${at} wants water, and what feeds it (${by}) pours none: feed it from a source that pours water`];
  if (def.wants === 'yellow' && !has('yellow')) return [`the ${name} "${def.id}"${at} wants yellow, and what feeds it (${by}) pours none: let a source of it pour \`liquid: 'yellow'\``];
  if (def.wants === 'green' && !has('green') && !(has('yellow') && has('water')))
    return [`the ${name} "${def.id}"${at} wants green, and what feeds it (${by}) does not bring both yellow and water, or green: feed it from a yellow source and a water one that meet over it, or from a green one`];
  return [];
}
