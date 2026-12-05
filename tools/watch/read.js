// A recording read back, as a run of a level: its samples and events and presses placed in the
// game's seconds, which parts had worked at each step, and which stage the game had come to. Nothing
// here says it in words (tools/watch/say.js) or judges it (tools/watch/find.js). It is not a check,
// which is why it is not an .mjs, and it runs in Node on the level as it is built today.
import { buildLevel } from '../../src/level.js';
import { createGame } from '../../src/game.js';
import { EVERY } from '../../src/levels/index.js';
import { readSamples, HELD, BIT, framesOf } from '../../src/record.js';
import { cleanRecording } from '../bound.js';
import { loadPlay } from '../beats.js';
import { workedIn, readingsOf } from '../wander/ask.js';
import { WATCH, findings } from './find.js';

// A recording's text, read as if anyone had written it: `{ recording }` or `{ refused }`.
export function loadRecording(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { refused: 'the file is not JSON, so it is not a recording' };
  }
  return cleanRecording(raw);
}

// Whether the game has a level of this id.
export const hasLevel = (id) => EVERY.some((l) => l.id === id);

// A level built once and kept, so that what is learnt of it (how its parts read as worked) is
// learnt once: `workedIn` keeps what it works out against the level object it was given.
const built = new Map();
export function levelFor(id) {
  if (!built.has(id)) built.set(id, buildLevel(id));
  return built.get(id);
}

// The level's shape as `src/record.js` sums it (an FNV-1a sum of the mask and the parts' ids, which
// that file does not export), so that a run recorded of another shape is known to be.
export function shapeNow(level) {
  const game = createGame(level);
  let h = 2166136261;
  const base = game.level.base;
  for (let i = 0; i < base.length; i++) h = Math.imul(h ^ base[i], 16777619);
  const ids = game.parts.map((p) => p.id).join(',');
  for (let i = 0; i < ids.length; i++) h = Math.imul(h ^ ids.charCodeAt(i), 16777619);
  return h >>> 0;
}

// The stages a player meets in a level, in the order they meet them: `[{ name, def, aside }]`. A
// level with a play (tools/plays/<id>.mjs) names them in its beats; one without has its stages that
// start nowhere of their own (no `from`) and are not aside. The proof's what-if stages, which set
// the player down somewhere (level one's last three), are no part of the line a play does not name.
export async function lineOf(levelId) {
  const level = levelFor(levelId);
  const stages = level.stages ?? [];
  const play = await loadPlay(levelId, stages.map((s) => s.name));
  const pick = play.stages ? play.stages.map((n) => stages.find((s) => s.name === n)) : stages.filter((s) => !s.from && s.aside !== true);
  return pick.map((def) => ({ name: def.name, def, aside: def.aside === true }));
}

const at = (list, step) => {
  // The last entry of a list sorted by `.step` at or before `step`, or -1.
  let lo = 0;
  let hi = list.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].step <= step) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
};

// A clean run, read in seconds. `dt` is the recording's own clock (its `step`), handed in. `first` is the number the
// run's first note takes (notes are counted from 1 through the session's runs, in order, which a run alone cannot know).
// A note's `stage` is null here: the stage a run had come to is told from the run read (`stagesOf`), and `analyse` writes it in.
export function readRun(run, level, dt, { first = 1, firstError = 1 } = {}) {
  const samples = readSamples(run).map((s) => ({ ...s, t: s.step * dt }));
  const events = run.events.map(([step, x, y, type, fields]) => ({ ...fields, step, t: step * dt, x, y, type }));
  const held = run.held.map(([step, bits]) => ({ step, bits }));
  const presses = [];
  let before = 0;
  for (const h of held) {
    for (const control of HELD) {
      const bit = 1 << BIT[control];
      if (!(h.bits & bit) || before & bit) continue;
      const k = Math.max(0, at(samples, h.step));
      const s = samples[k];
      presses.push({ step: h.step, t: h.step * dt, control, x: s?.x ?? 0, y: s?.y ?? 0 });
    }
    before = h.bits;
  }
  // A note is a mark named `note`: where the player stood on its step, as a press is placed.
  const notes = run.marks
    .filter(([, , what]) => what === 'note')
    .map(([step, wall], i) => {
      const s = samples[Math.max(0, at(samples, step))];
      return { n: first + i, step, wall, x: s?.x ?? 0, y: s?.y ?? 0, stage: null };
    });
  // An error is a mark named `error` (the page counted something thrown outside a frame, `src/fault.js`), placed and numbered as a note is.
  const errors = run.marks
    .filter(([, , what]) => what === 'error')
    .map(([step, wall], i) => {
      const s = samples[Math.max(0, at(samples, step))];
      return { n: firstError + i, step, wall, x: s?.x ?? 0, y: s?.y ?? 0, stage: null };
    });
  // A hint is a mark named `hint` (a room's hint came on offer) or `hinted` (the player asked for it): placed as a note is, never numbered.
  const hints = run.marks
    .filter(([, , what]) => what === 'hint' || what === 'hinted')
    .map(([step, wall, what]) => {
      const s = samples[Math.max(0, at(samples, step))];
      return { what, step, wall, x: s?.x ?? 0, y: s?.y ?? 0, stage: null };
    });
  const steps = run.end ? run.end.step : (samples.at(-1)?.step ?? 0);
  return {
    level: run.level,
    shape: run.shape,
    at: run.at,
    dt,
    samples,
    events,
    held,
    presses,
    outs: run.outs.map(([step, id, out]) => ({ step, id, out })),
    marks: run.marks.map(([step, wall, what]) => ({ step, wall, what })),
    notes,
    errors,
    hints,
    steps,
    seconds: steps * dt,
    end: run.end ?? null,
    frames: framesOf(run),
    changed: run.shape !== shapeNow(level),
    levelId: level.id,
  };
}

// Every part's `out` at a step: `{ at(step) → Map id → out, steps }`, `steps` the steps (ascending)
// at which any `out` changed. A part not yet written is at 0.
export function outsAt(run) {
  const by = new Map();
  const steps = new Set();
  for (const o of run.outs) {
    if (!by.has(o.id)) by.set(o.id, []);
    by.get(o.id).push(o);
    steps.add(o.step);
  }
  return {
    steps: [...steps].sort((a, b) => a - b),
    ids: [...by.keys()],
    at(step) {
      const now = new Map();
      for (const [id, list] of by) {
        const i = at(list, step);
        now.set(id, i < 0 ? 0 : list[i].out);
      }
      return now;
    },
    of(id, step) {
      const list = by.get(id);
      const i = list ? at(list, step) : -1;
      return i < 0 ? 0 : list[i].out;
    },
  };
}

// A fresh game's parts, cloned once, to be given the `out`s a recording says and asked what reads
// as worked (`workedIn`).
const snaps = new WeakMap();
function snapOf(level) {
  if (!snaps.has(level)) snaps.set(level, { parts: structuredClone(createGame(level).parts) });
  return snaps.get(level);
}

// What a stage adds to the one before it (`before`, or nothing): the parts it works that the other
// did not, and the gifts it holds, as the recording can tell them.
function addsOf(def, before, level, readings) {
  const had = new Set(before?.worked ?? []);
  const held = new Set(before?.holds ?? []);
  const parts = (def.worked ?? []).filter((id) => !had.has(id));
  const gifts = (def.holds ?? []).filter((g) => !held.has(g));
  const readable = parts.filter((id) => readings.get(id) === 'goal' || readings.get(id) === 'out');
  return { parts, gifts, readable, unreadable: parts.filter((id) => !readable.includes(id)) };
}

// Which stage the game had come to at each step. Gives `[{ name, aside, from, to, seconds, guessed,
// passed }]` for every stage of the line (an aside's `during` is the main stage it was taken in),
// with `stageAt(step)` (the main stage's name), `workedAt` (each readable part's first step worked,
// or null) and `firstSteps` on the list.
//
// The main line is the line's stages that are not aside, and a run begins in the first. Each next
// one is come to when everything it adds is true (each part it works that the one before did not,
// as `workedIn` reads it from the recording's `out`s; each gift it holds that the one before did
// not, from an `upgrade` event or the level's `assumes`), each latched; and never before the one
// before it. One that adds nothing readable is come to by `from` (the player's first sample within
// `fromNear` of it, after the one before), or, with no `from`, not told apart: it is `guessed` and
// has no time, which belongs to the stage before it. A later stage come to before an earlier is
// told means the earlier is `passed`, at that step, with no time. A stage aside is told by the same
// rule against the main stage before it in the line, and takes no time from the line.
export function stagesOf(run, level, line) {
  const readings = readingsOf(level);
  const outs = outsAt(run);
  const snap = snapOf(level);
  const index = new Map(snap.parts.map((p, i) => [p.id, i]));

  // The first step each part that reads as worked did: the game's parts given the recording's
  // `out`s at each step at which one changed, and asked.
  const workedAt = new Map();
  for (const [id, how] of readings) if (how === 'goal' || how === 'out') workedAt.set(id, null);
  const reading = (step) => {
    const now = outs.at(step);
    for (const [id, out] of now) if (index.has(id)) snap.parts[index.get(id)].out = out;
    for (const id of workedIn(level, snap)) if (workedAt.has(id) && workedAt.get(id) === null) workedAt.set(id, step);
  };
  // Every part's `out` back to what the game makes it with, so the snapshot is as it was found.
  const fresh = createGame(level).parts;
  const rest = () => fresh.forEach((p, i) => (snap.parts[i].out = p.out));
  reading(0);
  for (const step of outs.steps) if (step > 0) reading(step);
  rest();

  const giftAt = (gift) => {
    if ((level.assumes ?? []).includes(gift)) return 0;
    const e = run.events.find((ev) => ev.type === 'upgrade' && ev.gift === gift);
    return e ? e.step : null;
  };
  // When a requirement of a stage first held: a step, or null for never.
  const firstOf = (adds) => {
    const all = [...adds.readable.map((id) => workedAt.get(id)), ...adds.gifts.map(giftAt)];
    return all.some((v) => v === null) ? null : Math.max(0, ...all);
  };
  const nearFrom = (def, from) => run.samples.find((s) => s.step >= from && Math.hypot(s.x - def.from.x, s.y - def.from.y) <= WATCH.fromNear);

  const mains = line.map((s, i) => ({ s, i })).filter((m) => !m.s.aside);
  const prevMain = (i) => {
    for (let k = i - 1; k >= 0; k--) if (!line[k].aside) return line[k];
    return null;
  };
  const addsFor = (i) => addsOf(line[i].def, prevMain(i)?.def, level, readings);

  // What each main stage reads at on its own, `undefined` where it has nothing to read.
  const r = mains.map((m, k) => {
    if (k === 0) return undefined;
    const adds = addsFor(m.i);
    return adds.readable.length || adds.gifts.length ? firstOf(adds) : undefined;
  });

  const came = new Map(); // line index -> { from, guessed, passed }
  let cur = 0;
  mains.forEach((m, k) => {
    if (k === 0) {
      came.set(m.i, { from: 0, guessed: false, passed: false });
      return;
    }
    // The earliest any later stage that can be read is come to.
    let later = Infinity;
    for (let j = k + 1; j < mains.length; j++) if (typeof r[j] === 'number') later = Math.min(later, r[j]);
    const def = m.s.def;
    const stuck = [...came.entries()].filter(([i]) => i < m.i && !line[i].aside).at(-1)?.[1].from === null;
    if (r[k] !== undefined) {
      if (r[k] !== null && r[k] <= later) {
        cur = Math.max(r[k], cur);
        came.set(m.i, { from: cur, guessed: false, passed: false });
      } else if (later !== Infinity) {
        cur = Math.max(later, cur);
        came.set(m.i, { from: cur, guessed: false, passed: true });
      } else came.set(m.i, { from: null, guessed: false, passed: false });
    } else if (def.from) {
      const s = stuck ? null : nearFrom(def, cur);
      if (s && s.step < later) {
        cur = s.step;
        came.set(m.i, { from: cur, guessed: false, passed: false });
      } else if (later !== Infinity) {
        cur = Math.max(later, cur);
        came.set(m.i, { from: cur, guessed: false, passed: true });
      } else came.set(m.i, { from: null, guessed: false, passed: false });
    } else {
      // Nothing to read and nowhere it begins: not told apart from the one before.
      const before = [...came.entries()].filter(([i]) => i < m.i && !line[i].aside).at(-1)?.[1];
      came.set(m.i, { from: before?.from ?? null, guessed: before?.from !== null && before?.from !== undefined, passed: false });
    }
  });

  // A stage's time: from where it was come to to where the next stage that is told apart was.
  const list = line.map((s, i) => {
    const c = came.get(i);
    if (!s.aside) return { name: s.name, aside: false, from: c.from, to: null, seconds: 0, guessed: c.guessed, passed: c.passed };
    return { name: s.name, aside: true, from: null, to: null, seconds: 0, guessed: false, passed: false };
  });
  mains.forEach((m) => {
    const e = list[m.i];
    if (e.from === null || e.guessed || e.passed) {
      e.to = e.from;
      return;
    }
    const next = mains.find((n) => n.i > m.i && list[n.i].from !== null && !list[n.i].guessed);
    e.to = next ? list[next.i].from : run.steps;
    e.seconds = Math.max(0, e.to - e.from) * run.dt;
  });

  const stageAt = (step) => {
    let name = list[mains[0].i].name;
    for (const m of mains) {
      const e = list[m.i];
      if (e.from !== null && !e.guessed && !e.passed && e.from <= step) name = e.name;
    }
    return name;
  };

  // An aside: told by the same rule, measured against the main stage before it, and no sooner than
  // that stage was come to.
  line.forEach((s, i) => {
    if (!s.aside) return;
    const before = prevMain(i);
    const e = list[i];
    const entry = before ? list[line.indexOf(before)] : null;
    const base = entry ? entry.from : 0;
    if (base === null) return;
    const adds = addsOf(s.def, before?.def, level, readings);
    let step = null;
    if (adds.readable.length || adds.gifts.length) {
      const f = firstOf(adds);
      if (f !== null) step = Math.max(f, base);
    } else if (s.def.from) step = nearFrom(s.def, base)?.step ?? null;
    else e.guessed = true;
    e.from = step;
    if (step !== null) e.during = stageAt(step);
  });

  list.stageAt = stageAt;
  list.workedAt = workedAt;
  list.outs = outs;
  list.line = line;
  return list;
}

// What the report is made of for a recording: for each level in it (in the order it was first
// played), its runs read, staged and searched for what a player was stuck on.
export async function analyse(recording, { level: only = null } = {}) {
  const order = [];
  for (const run of recording.runs) if (!order.includes(run.level)) order.push(run.level);
  // Notes are numbered through the session's runs in the order they were played, whatever level each was of.
  const firstNote = [];
  const firstError = [];
  let counted = 0;
  let countedErrors = 0;
  for (const run of recording.runs) {
    firstNote.push(counted + 1);
    firstError.push(countedErrors + 1);
    counted += run.marks.filter(([, , what]) => what === 'note').length;
    countedErrors += run.marks.filter(([, , what]) => what === 'error').length;
  }
  const out = [];
  for (const id of order.filter((id) => only === null || id === only)) {
    if (!hasLevel(id)) {
      out.push({ id, known: false, runs: [], count: recording.runs.filter((r) => r.level === id).length });
      continue;
    }
    const level = levelFor(id);
    const line = await lineOf(id);
    const runs = [];
    recording.runs.forEach((run, index) => {
      if (run.level !== id) return;
      const read = readRun(run, level, recording.step, { first: firstNote[index], firstError: firstError[index] });
      const stages = stagesOf(read, level, line);
      for (const note of read.notes) note.stage = stages.stageAt(note.step);
      for (const error of read.errors) error.stage = stages.stageAt(error.step);
      for (const hint of read.hints) hint.stage = stages.stageAt(hint.step);
      runs.push({ n: runs.length + 1, index, run, read, stages, found: findings(read, stages, level, line) });
    });
    out.push({ id, known: true, level, line, runs, count: runs.length });
  }
  return out;
}
