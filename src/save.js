// What is kept in the browser between visits: the best there has been, and the ghost of the
// quickest run. One record in `localStorage` under `sluice.save.v2`:
//
//   { v: 2, time, gems, blooms, splits: [valve, gateOpen, liftTop, doorOpen, win], ghost: { every, data } }
//
// `time` is the quickest clock in seconds or null, `gems` and `blooms` the most ever taken in
// a run (each kept on its own), `splits` the quickest run's clock at each event of SPLITS
// (null where it never happened) and `ghost` that run's path as `src/ghost.js` records it, or
// null. The record before this one, `{ time, gems, blooms }` under `sluice.best.v1`, still
// loads, with no splits and no ghost, and is left where it is.
//
// What is read back is treated as if anyone had written it: whatever is not the shape above
// is refused field by field, never trusted.
import { SPLITS } from './shell.js';
import { cleanGhost } from './ghost.js';

const KEY = 'sluice.save.v2';
const OLD_KEY = 'sluice.best.v1';
// No run lasts a day: a clock beyond it was not written by this game.
const LONGEST = 86400;

const count = (v) => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : 0);
const clock = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < LONGEST ? v : null);
const noSplits = () => SPLITS.map(() => null);
// Splits are exactly one for each event, each a clock or null: anything else is none at all.
const splits = (v) => (Array.isArray(v) && v.length === SPLITS.length ? v.map(clock) : noSplits());
const empty = () => ({ best: { time: null, gems: 0, blooms: 0, splits: noSplits() }, ghost: null });

const parse = (store, key) => {
  const raw = JSON.parse(store?.getItem(key) ?? 'null');
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
};

// Gives back `{ best: { time, gems, blooms, splits }, ghost }`, from the new record if there
// is a sound one, from the old one if not, and empty otherwise.
export function loadSave(store = globalThis.localStorage) {
  try {
    const raw = parse(store, KEY);
    if (raw && raw.v === 2) {
      const time = clock(raw.time);
      // Splits and a ghost belong to the quickest run, so without its clock they mean nothing.
      return {
        best: { time, gems: count(raw.gems), blooms: count(raw.blooms), splits: time === null ? noSplits() : splits(raw.splits) },
        ghost: time === null ? null : cleanGhost(raw.ghost),
      };
    }
  } catch {
    // A record that does not parse is no record: the old one is tried next.
  }
  try {
    const old = parse(store, OLD_KEY);
    if (old) return { best: { time: clock(old.time), gems: count(old.gems), blooms: count(old.blooms), splits: noSplits() }, ghost: null };
  } catch {
    // Nor is this one.
  }
  return empty();
}

// Folds a finished run, `{ time, gems, blooms, splits, ghost }`, into what is saved: the
// quickest time, the most gems and the most blooms, each on its own, and the splits and the
// ghost of whichever run is the quickest. A run with no sound clock changes nothing.
export function saveRun(save, run, store = globalThis.localStorage) {
  const time = clock(run.time);
  if (time === null) return save;
  const quicker = save.best.time === null || time < save.best.time;
  const next = {
    best: {
      time: quicker ? time : save.best.time,
      gems: Math.max(save.best.gems, count(run.gems)),
      blooms: Math.max(save.best.blooms, count(run.blooms)),
      splits: quicker ? splits(run.splits) : save.best.splits,
    },
    ghost: quicker ? cleanGhost(run.ghost) : save.ghost,
  };
  const write = (ghost) => store?.setItem(KEY, JSON.stringify({ v: 2, ...next.best, ghost }));
  try {
    write(next.ghost);
  } catch {
    try {
      // A store too full for the ghost may still take the record without it.
      write(null);
    } catch {
      // A full or forbidden store loses the record and nothing else.
    }
  }
  return next;
}
