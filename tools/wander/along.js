// The sweep carried along a level's play. A level whose stages the plain carry cannot all come to
// (tools/wander/carry.js: ice to be melted, a gift to be held) is come to stage by stage by its own
// play-through, tools/plays/<id>.mjs, which brings the real game to each stage with the real water
// and the real controls and says so (`await stage(name)`). tools/wander.mjs stops the play there,
// keeps the game, sweeps the stage, puts the kept game back and lets the play go on. This is what it decides in Node:
// which stage a name is, what is asked for at a stage, which places a sweep must leave alone so as
// not to undo what the play has done, and what changed if one did. It is not a check, which is why
// it is not an .mjs.
import * as KINDS from '../../src/parts/index.js';
import { createGame, restore, step, probeRects, hits, PROBES } from '../../src/game.js';
import { CELL, ICE, SOLID_PLAYER } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { met } from '../reach.mjs';
import { workedIn } from './ask.js';

// A target as tools/reach.mjs says it: a part by its id, a place by its `say`.
export const nameOf = (t) => (typeof t === 'string' ? t : (t.say ?? JSON.stringify(t)));

// The stage a play names, by its place in the level's list. A name the level does not list is
// refused by name, with the names it does list: a play that says it has come to a stage the level
// does not have is wrong about the level, and nothing is swept on its word.
export function stageIndex(level, name) {
  const stages = level.stages ?? [];
  const i = stages.findIndex((s) => s.name === name);
  if (i < 0) throw new Error(`the play names a stage "${name}" that the level does not list: its stages are ${stages.map((s) => `"${s.name}"`).join(', ') || 'none'}`);
  return i;
}

// Whether a target in a stage's `reach` can be asked for from a snapshot: a place (a stage's
// `rest` or `past`), or a part the player works by flying into it, which is a goal or has a box it
// is touched in, and is not one of a tally (a gem): a valve, a lever, a gift's plinth, the way out.
// A gem is the stage's to give and not where the level goes on from.
export function askable(level, target, kinds = KINDS) {
  if (typeof target !== 'string') return target.rest !== undefined || target.past !== undefined;
  const part = (level.parts ?? []).find((p) => p.id === target);
  const k = part && kinds[part.kind];
  return !!k && !k.tally && (!!k.goal || (!!k.touch && !!k.box));
}

// The level's stages with every part askable at any stage watched by each stage's proof as well,
// so that whether it can be got to at all at that stage is known (`found.reached`). Watching a part
// changes nothing the search does but what it notes.
export function watchedStages(level, kinds = KINDS) {
  const stages = level.stages ?? [];
  const ids = [...new Set(stages.flatMap((s) => s.reach).filter((t) => typeof t === 'string' && askable(level, t, kinds)))];
  return stages.map((s) => {
    const named = new Set([...s.reach, ...s.not].filter((t) => typeof t === 'string'));
    return { ...s, not: [...s.not, ...ids.filter((id) => !named.has(id))] };
  });
}

const firstOuts = new WeakMap();
const outsAtFirst = (level, kinds) => {
  if (!firstOuts.has(level)) firstOuts.set(level, createGame(level, kinds).parts.map((p) => p.out));
  return firstOuts.get(level);
};

// What is asked for at the level's stage `i`, from a snapshot of the game there, given what the
// proof's own search found at that stage (`proof`, as tools/reach.mjs's `explore` gives it, having
// watched what `watchedStages` says).
//
// The play says which stage it has come to, and that is believed: what is due is the goals in this
// stage's own `reach` not yet met that its proof got to, and not what `dueGoals` in
// tools/wander/ask.js would guess from the game as it is (a stage worked by a field of cells standing has
// no reading it could be come to by, and the guess once took such a stage as come to from the first
// step). Where they give nothing, the
// question is whether the player can get to where the level goes on from: every target askable in
// the `reach` of this stage and of each stage after it in the level's list, a part not yet worked
// and a place, as far as the proof's search at this stage got to it at all, so that nothing the
// proof says cannot yet be got to is asked for. If that is nothing too, there is nothing to ask,
// which is said so and is not the same as having found nothing.
//
// Gives back `asked`, the targets, and `by`: 'due' for the stage's goals, 'on' for where the level
// goes on from, 'nothing' for nothing to ask; and `met`, the goals met.
export function askedAt(level, i, snap, proof, kinds = KINDS) {
  const parts = level.parts ?? [];
  const now = workedIn(level, snap, kinds);
  const isGoal = (t) => typeof t === 'string' && !!kinds[parts.find((p) => p.id === t)?.kind]?.goal;
  const done = parts.filter((p) => isGoal(p.id) && now.has(p.id)).map((p) => p.id);
  const due = ((level.stages ?? [])[i]?.reach ?? []).filter((t) => isGoal(t) && !done.includes(t) && (!proof || met(t, proof)));
  if (due.length) return { asked: due, by: 'due', met: done };
  const outs = outsAtFirst(level, kinds);
  const index = new Map(parts.map((p, k) => [p.id, k]));
  const worked = (id) => index.has(id) && snap.parts[index.get(id)].out !== outs[index.get(id)];
  const seen = new Set();
  const asked = [];
  // What an aside stage after this one reaches (a golden gem's shaft, a route for the quick) is not
  // where the level goes on from, and is not asked for.
  for (const [k, s] of (level.stages ?? []).slice(i).entries()) {
    if (k > 0 && isAside(s)) continue;
    for (const t of s.reach) {
      const name = nameOf(t);
      if (seen.has(name) || !askable(level, t, kinds)) continue;
      seen.add(name);
      if (typeof t === 'string' && worked(t)) continue;
      if (!proof || !met(t, proof)) continue;
      asked.push(t);
    }
  }
  return { asked, by: asked.length ? 'on' : 'nothing', met: done };
}

// A stage that says `aside: true` proves something off the main line (src/levels/index.js).
export const isAside = (s) => s?.aside === true;

// Whose question is asked at the level's stage `i`: its own, unless it is aside; then the main
// line's, the last stage before it that is not aside. Before it in the play's order where the play
// has said which stages it came to (`cameFrom`, their indices in the order it came to them, this one
// left out): level three's play comes to "the well full" after "along the corridor",
// though the list has "the door wound" between, and asking at the well for the door wound's
// door would ask for a door the play has not yet wound. With nothing come to, the last before it in
// the level's list; with none there either, its own.
export function questionOf(level, i, cameFrom = []) {
  const stages = level.stages ?? [];
  if (!isAside(stages[i])) return i;
  const played = cameFrom.filter((k) => k !== i && !isAside(stages[k]));
  if (played.length) return played.at(-1);
  for (let k = i - 1; k >= 0; k--) if (!isAside(stages[k])) return k;
  return i;
}

// What is asked at stage `i` along a play, `proofs` each stage's proof in the level's order: what
// `askedAt` asks at the stage whose question it is (`questionOf`), gated by that stage's proof, and
// `question`, that stage's index. The places swept are still stage `i`'s, with the water as the play
// left it there: a player who went for the aside's prize can still go on, or is stuck.
export function askedAlong(level, i, snap, proofs, cameFrom = [], kinds = KINDS) {
  const j = questionOf(level, i, cameFrom);
  return { ...askedAt(level, j, snap, proofs?.[j], kinds), question: j };
}

// What a sweep must not change: of every part the player works by being there (a goal, a part with
// a touch or a tally), its `out` and where it is (a gem drawn by the magnet moves before it is
// taken); what is held, what has been counted, and whether the run is over; and how many cells of
// each field (ice) are left. As text, a key for each, to be compared.
export function touchState(level, snap, kinds = KINDS) {
  const out = {};
  snap.parts.forEach((p, i) => {
    const k = kinds[level.parts[i].kind] ?? {};
    if (k.goal || k.touch || k.tally) out[p.id] = `out ${p.out}${p.x !== undefined ? ` at ${Math.round(p.x)},${Math.round(p.y)}` : ''}`;
    // What a part holds as a list of places it has set (a block's): a set-down that takes one back at a touch has changed what the play depends on.
    if (Array.isArray(p.set)) out[`${p.id} set`] = p.set.map((s) => `${s.tx},${s.ty}`).join(' ') || 'none';
    if (k.field) {
      const f = k.field(p);
      let n = 0;
      if (f?.cells) for (const c of f.cells) if (c) n++;
      out[`${p.id} cells`] = String(n);
    }
  });
  out.kit = [...snap.kit].sort().join(',') || 'nothing';
  out.tally = Object.entries(snap.tally)
    .map(([name, t]) => `${name} ${t.got}`)
    .join(', ');
  out.won = String(!!snap.won);
  return out;
}

// What differs between two such states: each `{ what, was, now }`.
export function stateChanges(was, now) {
  return [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((k) => was[k] !== now[k]).map((k) => ({ what: k, was: was[k] ?? null, now: now[k] ?? null }));
}
export const sayChanges = (list) => list.map((c) => `${c.what}: ${c.was} to ${c.now}`).join('; ');

// The cells open to the player from where they are now, with the game as the snapshot has it: every
// cell not solid to them (ice is) that can be come to from the cell their middle is in, a cell at a
// time up, down or sideways. It knows nothing of the jetpack, so it says too much is open and never
// too little: a cell it leaves out is sealed off from the player by rock, ice the play has not
// melted, or a gate still shut. The proof's search melts ice as it flies, so it finds places to rest
// that the play has not yet opened the way to (under a lid of ice, behind the ice of a floor), and
// a player set down there would be somewhere nobody could be at this stage.
export function openFrom(game, snap) {
  restore(game, snap);
  const { gw, gh } = game.size;
  const open = new Uint8Array(gw * gh);
  const p = game.player;
  const start = Math.floor((p.y + T.playerH / 2) / CELL) * gw + Math.floor((p.x + T.playerW / 2) / CELL);
  const free = (k) => !(game.mask[k] & SOLID_PLAYER);
  if (!free(start)) return open;
  const todo = [start];
  open[start] = 1;
  while (todo.length) {
    const k = todo.pop();
    const x = k % gw;
    for (const n of [x > 0 ? k - 1 : -1, x < gw - 1 ? k + 1 : -1, k - gw, k + gw]) {
      if (n < 0 || n >= gw * gh || open[n] || !free(n)) continue;
      open[n] = 1;
      todo.push(n);
    }
  }
  return open;
}
export const openAt = (open, place, size) => !!open[Math.floor((place.y + T.playerH / 2) / CELL) * size.gw + Math.floor((place.x + T.playerW / 2) / CELL)];

// Whether setting the player down at a place would change anything the play depends on: the game
// as the snapshot had it, put in Node, the player set down there and left alone for as long as the
// page gives a place to come to rest (two seconds, and a little more), with the water as it lies
// read by every sensor as tools/reach.mjs reads it; and beside it the same span of the same game
// with the player left where the play left them (`settleSpan`). Only what differs between the two
// is the set-down's doing: a machine that moves by itself (a tipper swinging as it throws, ice
// crumbling) moves in both, and was once taken for the player's doing at all 49 places of a stage.
// Gives back `solid` (the player's box at the place is inside something solid now: ice the play has
// not melted, a shut gate), `sealed` (given `open`, what `openFrom` gives, the place is sealed off
// from where the player is) and `changes` (what `touchState` says the set-down moved: a valve
// opened, a gem taken, a gift picked up, the way out come to). `game` is a game of the level to do
// it in, made once and put back each time; the span with the player left is run once a snapshot.
export function predictSettle(level, game, snap, cells, place, kinds = KINDS, steps = 150, open = null) {
  restore(game, snap);
  game.won = snap.won;
  const p = game.player;
  Object.assign(p, { x: place.x, y: place.y, vx: 0, vy: 0 });
  if (hits(game, p.x, p.y)) return { solid: true, sealed: false, changes: [] };
  if (open && !openAt(open, place, game.size)) return { solid: false, sealed: true, changes: [] };
  const left = settleSpan(level, game, snap, cells, kinds, steps);
  restore(game, snap);
  game.won = snap.won;
  Object.assign(p, { x: place.x, y: place.y, vx: 0, vy: 0 });
  const now = runSpan(level, game, cells, kinds, steps);
  return { solid: false, sealed: false, changes: stateChanges(left, now), at: { x: Math.round(p.x), y: Math.round(p.y) } };
}

// The span of the game from the snapshot with the player left where they are: what `touchState` says
// at its end. Kept for each snapshot, the water and the span, since every place of a stage is put
// against the same one.
const spans = new WeakMap();
export function settleSpan(level, game, snap, cells, kinds = KINDS, steps = 150) {
  const had = spans.get(snap);
  if (had && had.cells === cells && had.steps === steps && had.kinds === kinds) return had.state;
  restore(game, snap);
  game.won = snap.won;
  const state = runSpan(level, game, cells, kinds, steps);
  spans.set(snap, { cells, steps, kinds, state });
  return state;
}

// Steps the game as it stands, nothing held, with the water as it lies read by every sensor; what
// `touchState` says at the end.
function runSpan(level, game, cells, kinds, steps) {
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const rects = new Float32Array(PROBES * 4);
  const count = (x0, y0, x1, y1) => {
    let n = 0;
    const { gw, gh } = game.size;
    for (let y = Math.max(0, Math.trunc(y0)); y < Math.min(gh, Math.trunc(y1)); y++)
      for (let x = Math.max(0, Math.trunc(x0)); x < Math.min(gw, Math.trunc(x1)); x++) if (!(game.mask[y * gw + x] & ICE)) n += cells[y * gw + x];
    return n;
  };
  for (let i = 0; i < steps && !game.won; i++) {
    probeRects(game, rects);
    for (let k = 0; k < PROBES; k++) {
      sensors[k * 4] = count(rects[k * 4], rects[k * 4 + 1], rects[k * 4 + 2], rects[k * 4 + 3]);
      sensors[k * 4 + 1] = 0;
      sensors[k * 4 + 2] = 0;
    }
    seen.set(rects);
    step(game, {}, sensors, seen, T.step);
  }
  return touchState(level, { ...snapOf(game), parts: game.parts }, kinds);
}
const snapOf = (g) => ({ kit: g.kit, tally: g.tally, won: g.won });

// A sweep leaves the game as it found it. The page keeps the whole game and every particle at the
// start of a stage's sweep (`keep`, `sluice.kept.take()`); a place whose set-down changed anything
// the play depends on is followed by the kept game put back (`undo`) before the next place is set
// down at; and at the end of the sweep the kept game is put back whatever was seen to change, so
// that the play goes on from exactly the game it had. A set-down can change what no forecast in
// Node sees (the real fountain's column carried a player set down beside it into the first lever,
// which turns each time it is walked into, and the fountain slept for the rest of the play).
//
// A stage the play did not truly come to is not swept: when one of the play's own checks failed in
// the beat that led to it (`failed`, its name, or null), what was asked there would be about a game
// the level never has, and every place after it lost. Given what the page does:
//
//   keep()       keeps the game and gives back what was kept
//   put(kept)    puts that back into the page
//   sweep(undo)  sweeps the stage, calling `undo()` after a place that changed what the play depends on
//
// gives back `{ swept, why, entry, puts }`.
export async function sweepAlong({ failed = null, keep, put, sweep }) {
  if (failed) return { swept: false, why: `not swept: the play's own check failed before it: ${failed}`, entry: null, puts: 0 };
  const kept = await keep();
  let puts = 0;
  const undo = async () => {
    await put(kept);
    puts++;
  };
  let entry;
  try {
    entry = await sweep(undo);
  } finally {
    await put(kept);
    puts++;
  }
  return { swept: true, why: null, entry, puts };
}

// What the sweep of a stage along a play is guarded by: `before(place)`, why a place is to be left
// alone before the player is set down there (or null), and `after(cap)`, what being set down there
// changed of what the play depends on (`stateOf(cap)` against the game as it was kept, `start`),
// with the kept game put back (`undo`) before it says so whenever anything did; and `back()`, the
// kept game put back whatever changed (the way out reached).
export function alongGuard({ before, stateOf, start, undo }) {
  let last = start;
  return {
    before,
    async after(cap) {
      const now = stateOf(cap);
      const changed = stateChanges(last, now);
      if (changed.length) {
        await undo();
        last = start;
      } else last = now;
      return changed;
    },
    async back() {
      await undo();
      last = start;
    },
  };
}

// Since a sweep keeps the game and puts it back after any real change, a place whose set-down the
// forecast says would change something is asked from and put back, not left alone. A place is left
// alone only where no player can be (inside something solid now, sealed off from where the play is)
// or where the set-down would take what putting the game back cannot give back. `kept.put` puts back
// the whole game, every particle, the inlets, the readings, the splits and the log, so nothing a
// set-down changes in the game is in that class: `BEYOND` names none. What the put back leaves is the
// page's own record outside the game (a best time and a ghost the way out writes to the save, a gift
// added to the gifts ever found), which no play's check reads but as at least what its own run gives.
export const BEYOND = [];
export function leaveAlone(forecast) {
  if (forecast.solid) return 'inside something solid now (ice not melted, a gate shut)';
  if (forecast.sealed) return 'sealed off from where the play is (by ice not melted, a gate shut)';
  const lost = (forecast.changes ?? []).filter((c) => BEYOND.some((beyond) => beyond(c)));
  if (lost.length) return `being set down there would change ${sayChanges(lost)}, which putting the game back does not give back`;
  return null;
}

// One place of a sweep along a play, given what the page does: `setDown(place)` sets the player down
// and lets them come to rest, giving back { came, state } (the shell's state after); `capture()` takes
// all that an asking needs. A place left alone (`guard.before`) is not set down at. A set-down that
// reaches the way out is put back like any other change and counted as asked: the way out is reached
// from there, so it is no place to be stuck. Any other set-down is captured and then compared, the
// kept game put back if it changed anything, and asked from all the same, as it was when captured.
// Gives back `{ row, cap }`: the row for the table, and the capture to ask, or null.
export async function visitAlong(place, { guard, setDown, capture }) {
  const why = guard.before(place);
  if (why) return { row: { came: null, asked: false, kept: true, why }, cap: null };
  const at = await setDown(place);
  if (at.state !== 'playing') {
    await guard.back();
    return { row: { came: at.came, asked: true, won: true, putBack: true, why: 'the way out is reached from here' }, cap: null };
  }
  const cap = await capture();
  const changed = await guard.after(cap);
  return { row: { came: at.came, asked: true, putBack: changed.length > 0, ...(changed.length ? { changes: changed, why: `set down there, it changed ${sayChanges(changed)}, and the kept game was put back` } : {}) }, cap };
}

// The first of the play's checks (`{ name, ok }`, in the order it made them) to fail since the
// `from`th, which is where the beat that led to the stage now come to began; its name, or null.
export const failedSince = (checks, from) => checks.slice(from).find((c) => !c.ok)?.name ?? null;
