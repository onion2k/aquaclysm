// What is kept in the browser between visits: for each level, the best there has been and the
// ghost of its quickest run. One record in `localStorage` under `sluice.save.v2`:
//
//   { v: 2, levels: { [level]: { time, gems, blooms, gold, splits: [clock or null, ...], ghost: { every, data } } }, found: [name, ...] }
//
// A level that ranks its runs by a score (`score` in what its `build()` gives) keeps `score` as well, a share from 0 to 1 or null: the best
// run is the one with the higher score and, on a tie, the quicker, and `time`, `splits` and `ghost` are that run's. A record that says no score
// reads as it always did, and the version is still 2.
// `time` is the quickest clock in seconds or null, `gems` and `blooms` the most ever taken in
// a run (each kept on its own), `splits` the quickest run's clock at each of the level's splits,
// in the level's order (null where it never happened; `splits` in what a level's `build()` gives
// back says which they are, and level one's five are the five it always had), and `ghost` that
// run's path as `src/ghost.js` records it, or null. `gold` is true once a run has found the level's golden gem, and stays true, as the most
// gems do; it came after the record did, so a level without it has not found it, and it needs
// no new version. Levels sit side by side under their names, so a second level needs no third version.
// `found` is every gift the player has ever picked up, in any level and any run, finished or not,
// by its name, for the title to show: it came later still, so a record without it has found none.
// It is only ever shown: a level starts with what it assumes, whatever the record says.
// The record before this one, `{ time, gems, blooms }` under `sluice.best.v1`, was the first
// level's: it still loads for that level, with no splits and no ghost, and is left where it is.
//
// A ghost is held to the size of the level it belongs to, found by the level's id with `sizes`, a function from an id to a size
// (or null for a level not known, whose ghost is not kept) that the caller hands in: this module imports no level, and
// `src/main.js` hands in the registry's (`sizeOfLevel` in src/levels/index.js). A call that is handed none throws, naming it. A
// ghost of a level taller than it is wide says `tall: true` (src/ghost.js), and a record that says nothing is read as it was.
//
// What is read back is treated as if anyone had written it: whatever is not the shape above
// is refused field by field, never trusted.
import { cleanGhost, ghostLength } from './ghost.js';

export const SAVE = {
  key: 'sluice.save.v2',
  old: 'sluice.best.v1',
  // The level the old record belonged to: there was only one.
  oldLevel: 'one',
  // No run lasts a day: a clock beyond it was not written by this game.
  longest: 86400,
  // A record longer than this many characters was not written by this game, and is not even
  // parsed: a ghost of ten minutes is 24,000 of them, and a few levels of those fit well under.
  most: 400000,
  // At most this many levels are read back, each under a short plain name.
  levels: 32,
  // At most this many splits are kept for a level: a list longer than this was not written by this game.
  splits: 16,
  name: /^[a-z0-9-]{1,24}$/,
  // At most this many gifts are kept as found, each under a plain name as a level is.
  found: 16,
};

const count = (v) => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : 0);
const clock = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < SAVE.longest ? v : null);
// A score is a share from 0 to 1, or none: a level that says `score` is ranked by it and not by its clock (`saveRun`), and a record that says
// none, or a rubbish one, reads as it always did.
const unit = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null);
// No splits is an empty list: the record knows nothing of a level's splits but how many it kept.
const noSplits = () => [];
// Splits are a list of no more than SAVE.splits, each a clock or null: anything else is none at all.
const splits = (v) => (Array.isArray(v) && v.length <= SAVE.splits ? Array.from(v, clock) : noSplits());
const isRecord = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Only a plain true is found: the field is a later addition, and anything else in it was not written by this game.
const found = (v) => v === true;
// What has been found is a list of no more than SAVE.found plain names, each once: anything else in
// the list is left out, and anything but a list is none found.
const foundList = (v) => (Array.isArray(v) && v.length <= SAVE.found ? [...new Set(v.filter((n) => typeof n === 'string' && SAVE.name.test(n)))] : []);
// What a call without `sizes` does: it throws, so that a caller that forgets to hand them on is loud, not given a size in silence.
const sized = (sizes) => {
  if (typeof sizes !== 'function') throw new Error('The save holds a ghost to the size of its level, and was handed no `sizes`, a function from a level id to its size.');
  return sizes;
};
const empty = () => ({ best: { time: null, gems: 0, blooms: 0, splits: noSplits(), gold: false, score: null }, ghost: null });

// One level's entry, cleaned. Splits and a ghost belong to the quickest run, so without its
// clock they mean nothing, and a ghost that runs on for longer than that run is not its ghost.
// A golden gem is only ever found in a run that reached the exit, so without a clock it was not.
function cleanLevel(raw, size) {
  if (!isRecord(raw)) return null;
  const time = clock(raw.time);
  const ghost = time === null || !size ? null : cleanGhost(raw.ghost, size);
  return {
    best: { time, gems: count(raw.gems), blooms: count(raw.blooms), splits: time === null ? noSplits() : splits(raw.splits), gold: time !== null && found(raw.gold), score: time === null ? null : unit(raw.score) },
    ghost: ghost && ghostLength(ghost) <= time + 1 ? ghost : null,
  };
}

const parse = (store, key) => {
  const text = store?.getItem(key);
  if (typeof text !== 'string' || text.length > SAVE.most) return null;
  const raw = JSON.parse(text);
  return isRecord(raw) ? raw : null;
};

// The whole record, cleaned: `{ v: 2, levels: { [level]: { best, ghost } }, found }`, with every
// level that was sound in it and none that was not, and the gifts found that are plain names.
export function readRecord(store = globalThis.localStorage, sizes) {
  sized(sizes);
  const out = { v: 2, levels: {}, found: [] };
  try {
    const raw = parse(store, SAVE.key);
    if (raw?.v !== 2 || !isRecord(raw.levels)) return out;
    out.found = foundList(raw.found);
    for (const name of Object.keys(raw.levels).slice(0, SAVE.levels)) {
      if (!SAVE.name.test(name)) continue;
      const level = cleanLevel(raw.levels[name], sizes(name));
      if (level) out.levels[name] = level;
    }
  } catch {
    // A record that does not parse is no record.
  }
  return out;
}

// Gives back one level's `{ best: { time, gems, blooms, splits, gold }, ghost }`: from the record if
// it has the level, from the old record if the level is the one it belonged to, and empty
// otherwise. It never throws.
export function loadSave(level, store = globalThis.localStorage, sizes) {
  sized(sizes);
  const kept = readRecord(store, sizes).levels[level];
  if (kept) return kept;
  if (level === SAVE.oldLevel) {
    try {
      const old = cleanLevel(parse(store, SAVE.old), sizes(level));
      if (old) return { best: { ...old.best, splits: noSplits(), gold: false, score: null }, ghost: null };
    } catch {
      // Nor is this one.
    }
  }
  return empty();
}

// Whether a run is better than a level's best, which is what decides whose clock, splits and ghost are kept. A run that carries a score is
// better by it, and on a tie by its clock; one that carries none is better by its clock alone. A run with no sound clock is never better.
export function isBetter(best, run) {
  const time = clock(run?.time);
  if (time === null) return false;
  const quicker = best.time === null || best.time === undefined || time < best.time;
  const score = unit(run.score);
  const kept = unit(best.score);
  return score === null ? quicker : kept === null || score > kept || (score === kept && quicker);
}

// Folds a finished run, `{ time, gems, blooms, splits, ghost, gold }`, into one level's save: the
// quickest time, the most gems and the most blooms, each on its own, the golden gem once found, and the splits and the
// ghost of whichever run is the quickest. Writes it beside the other levels' and gives back
// the level's new save. A run with no sound clock changes nothing. When neither write was taken (a full or forbidden store, or
// none at all) the save it gives back says `unkept: true`, so that the page can say the run was not saved; it is the only
// thing it adds, and nothing persisted changes.
export function saveRun(level, save, run, store = globalThis.localStorage, sizes) {
  sized(sizes);
  const time = clock(run?.time);
  if (time === null) return save;
  const better = isBetter(save.best, run);
  const score = unit(run.score);
  const kept = unit(save.best.score);
  const next = {
    best: {
      time: better ? time : save.best.time,
      gems: Math.max(save.best.gems, count(run.gems)),
      blooms: Math.max(save.best.blooms, count(run.blooms)),
      splits: better ? splits(run.splits) : save.best.splits,
      gold: save.best.gold === true || found(run.gold),
      score: score !== null && better ? score : kept,
    },
    ghost: better && sizes(level) ? cleanGhost(run.ghost, sizes(level)) : better ? null : save.ghost,
  };
  const record = readRecord(store, sizes);
  const write = (ghost) => {
    if (!store) throw new Error('there is no store to write to');
    record.levels[level] = { best: next.best, ghost };
    writeRecord(record, store);
  };
  try {
    write(next.ghost);
  } catch {
    try {
      // A store too full for the ghost may still take the record without it.
      // The ghost is still raced for the rest of this visit: it is only not kept.
      write(null);
    } catch {
      // A full or forbidden store loses the record and nothing else, and the save says so.
      return { ...next, unkept: true };
    }
  }
  return next;
}

// Writes a cleaned record back whole, every level beside the gifts found.
function writeRecord(record, store) {
  const levels = {};
  for (const [name, l] of Object.entries(record.levels)) levels[name] = { ...l.best, ghost: l.ghost };
  store?.setItem(SAVE.key, JSON.stringify({ v: 2, levels, found: record.found }));
}

// The gifts ever found, by name: none from an empty store, an old record or one written before
// the field was. It never throws.
// The gifts are read apart from the ghosts, which are not looked at here, so no level has a size.
export const loadFound = (store = globalThis.localStorage) => readRecord(store, () => null).found;

// Takes note of what the player holds in a run: every gift in `kit` that the level did not hand
// them (`assumes`) and that is not already in `found` has just been found, and is added to the
// record and kept there. Gives back the gifts found, the same list if there was nothing new.
export function noteFound(found, kit, assumes = [], store = globalThis.localStorage, sizes) {
  sized(sizes);
  let fresh = null;
  for (const name of kit) if (!found.includes(name) && !assumes?.includes(name) && SAVE.name.test(name)) (fresh ??= []).push(name);
  if (!fresh) return found;
  const record = readRecord(store, sizes);
  const all = [...new Set([...record.found, ...found, ...fresh])];
  record.found = foundList(all.slice(0, SAVE.found));
  try {
    writeRecord(record, store);
  } catch {
    // A full or forbidden store forgets what was found, and the title shows it for this visit only.
  }
  // What could not be kept is still known for this visit, so it is not written again every step.
  return all;
}
