// The best run, kept in the browser between visits. What is read back is treated as if anyone
// had written it: a record that is not the shape below is ignored, never trusted.
const KEY = 'sluice.best.v1';
const EMPTY = { time: null, gems: 0, blooms: 0 };

const count = (v) => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : 0);

export function loadBest(store = globalThis.localStorage) {
  try {
    const raw = JSON.parse(store?.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return { ...EMPTY };
    const time = typeof raw.time === 'number' && Number.isFinite(raw.time) && raw.time > 0 ? raw.time : null;
    return { time, gems: count(raw.gems), blooms: count(raw.blooms) };
  } catch {
    return { ...EMPTY };
  }
}

// Folds a finished run into the best: the quickest time, the most gems, the most blooms, each on its own.
export function saveBest(best, run, store = globalThis.localStorage) {
  const next = {
    time: best.time === null ? run.time : Math.min(best.time, run.time),
    gems: Math.max(best.gems, count(run.gems)),
    blooms: Math.max(best.blooms, count(run.blooms)),
  };
  try {
    store?.setItem(KEY, JSON.stringify(next));
  } catch {
    // A full or forbidden store loses the record and nothing else.
  }
  return next;
}
