// The sweep carried along a level's play. A level whose stages the plain carry cannot all come to
// (tools/wander/carry.js: ice to be melted, a gift to be held) is come to stage by stage by its own
// play-through, tools/plays/<id>.mjs, which brings the real game to each stage with the real water
// and the real controls and says so (`await stage(name)`). tools/wander.mjs stops the play there,
// sweeps the stage, puts the player back and lets the play go on. This is what it decides in Node:
// which stage a name is, what is asked for at a stage, which places a sweep must leave alone so as
// not to undo what the play has done, and what changed if one did. It is not a check, which is why
// it is not an .mjs.
import * as KINDS from '../../src/parts/index.js';
import { createGame, restore, step, probeRects, hits, PROBES } from '../../src/game.js';
import { CELL, GW, GH, ICE, SOLID_PLAYER } from '../../src/level.js';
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
// tools/wander/ask.js would guess from the game as it is (a stage worked by frost standing has no
// reading it could be come to by, and the guess once took such a stage as come to from the first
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
  for (const s of (level.stages ?? []).slice(i)) {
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

// What a sweep must not change: of every part the player works by being there (a goal, a part with
// a touch or a tally), its `out` and where it is (a gem drawn by the magnet moves before it is
// taken); what is held, what has been counted, and whether the run is over; and how many cells of
// each field (ice) are left. As text, a key for each, to be compared.
export function touchState(level, snap, kinds = KINDS) {
  const out = {};
  snap.parts.forEach((p, i) => {
    const k = kinds[level.parts[i].kind] ?? {};
    if (k.goal || k.touch || k.tally) out[p.id] = `out ${p.out}${p.x !== undefined ? ` at ${Math.round(p.x)},${Math.round(p.y)}` : ''}`;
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
  const open = new Uint8Array(GW * GH);
  const p = game.player;
  const start = Math.floor((p.y + T.playerH / 2) / CELL) * GW + Math.floor((p.x + T.playerW / 2) / CELL);
  const free = (k) => !(game.mask[k] & SOLID_PLAYER);
  if (!free(start)) return open;
  const todo = [start];
  open[start] = 1;
  while (todo.length) {
    const k = todo.pop();
    const x = k % GW;
    for (const n of [x > 0 ? k - 1 : -1, x < GW - 1 ? k + 1 : -1, k - GW, k + GW]) {
      if (n < 0 || n >= GW * GH || open[n] || !free(n)) continue;
      open[n] = 1;
      todo.push(n);
    }
  }
  return open;
}
export const openAt = (open, place) => !!open[Math.floor((place.y + T.playerH / 2) / CELL) * GW + Math.floor((place.x + T.playerW / 2) / CELL)];

// Whether setting the player down at a place would change anything the play depends on: the game
// as the snapshot had it, put in Node, the player set down there and left alone for as long as the
// page gives a place to come to rest (two seconds, and a little more), with the water as it lies
// read by every sensor as tools/reach.mjs reads it. Gives back `solid` (the player's box at the
// place is inside something solid now: ice the play has not melted, a shut gate), `sealed` (given
// `open`, what `openFrom` gives, the place is sealed off from where the player is) and `changes`
// (what `touchState` says moved: a valve opened, a gem taken, a gift picked up, the way out come
// to). `game` is a game of the level to do it in, made once and put back each time.
export function predictSettle(level, game, snap, cells, place, kinds = KINDS, steps = 150, open = null) {
  restore(game, snap);
  game.won = snap.won;
  const p = game.player;
  Object.assign(p, { x: place.x, y: place.y, vx: 0, vy: 0 });
  if (hits(game, p.x, p.y)) return { solid: true, sealed: false, changes: [] };
  if (open && !openAt(open, place)) return { solid: false, sealed: true, changes: [] };
  const was = touchState(level, snap, kinds);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const rects = new Float32Array(PROBES * 4);
  const count = (x0, y0, x1, y1) => {
    let n = 0;
    for (let y = Math.max(0, Math.trunc(y0)); y < Math.min(GH, Math.trunc(y1)); y++)
      for (let x = Math.max(0, Math.trunc(x0)); x < Math.min(GW, Math.trunc(x1)); x++) if (!(game.mask[y * GW + x] & ICE)) n += cells[y * GW + x];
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
  const now = touchState(level, { ...snapOf(game), parts: game.parts }, kinds);
  return { solid: false, sealed: false, changes: stateChanges(was, now), at: { x: Math.round(p.x), y: Math.round(p.y) } };
}
const snapOf = (g) => ({ kit: g.kit, tally: g.tally, won: g.won });
