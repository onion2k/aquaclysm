// Hints (plans/hints.md, part 1): which room a game has come to, what that room wants worked next, and how long the player has played in it.
// A rule with no browser global, no clock and no chance; it reads the game and never writes it, and names no kind (a kind is found by what
// it says of itself: `gift`, `box`, `goal`, `work`, `ends`). The page (part 2) hands it the game once a live step and shows what it says.
//
// A level's STEPS are, for each stage of its `stages` that is not `aside`, in order:
//   - if the stage says `hint: [{ id, at?, show? }]`, those and nothing else (an empty list is no room);
//   - else the part that gives each gift the stage's `holds` adds (a gift the level assumes, or an earlier stage held, is not added again),
//     then each id its `worked` adds (not in an earlier stage's) that has a reading and whose kind has a `box`.
// A part has a reading as `readersOf` in tools/wander/ask.js has it, said again here because the tools are not the game's: a goal is worked
// once its `out` is not what it was in a fresh game, a kind with a `work` once its `out` is 0.98 of what `work` gives a fresh copy. A kind
// whose `work` lays a field of cells and moves no `out` reads as `out` at 0.98, and none in the game is so (the wander's 'field' reading is not said).
// After every stage's steps comes one last step, the part whose kind says `ends: true` (src/parts/index.js): the way out. A stage with no
// steps is no room; a room is its stage's name, and the way out is a room of its own, `THE_WAY_OUT`.
//
// A step is { room, id, kind, how, box, show?, at?, gift? }: `how` is 'goal' or 'out' (the part's `out`), 'gift' (the kit has it),
// 'place' (the mask's cell at tile `at` stops water, as a set block's does) or 'end'. `box` is in level pixels, the part's own `box`, or for
// an `at` step the two tiles square at that tile.
import { createGame } from './game.js';
import { TILE, SOLID_WATER, CPT } from './levels/grid.js';

export const HINT = {
  // Seconds of play in one room (the game's clock, `dt` handed to `tick`) after which a hint is offered.
  after: 90,
  // Seconds a hint's card stays up once shown; the page reads it (the marker stays until the part is worked).
  cardFor: 12,
};

// A reading is as worked at this share of what `work` gives, as the proof's reading of a vessel is.
const NEAR = 0.98;
export const THE_WAY_OUT = 'the way out';
const BLOCK = 2;

const copy = (b) => ({ x: b.x, y: b.y, w: b.w ?? 0, h: b.h ?? 0 });

// How each part of a fresh game is read as worked: { how: 'goal' | 'out' | 'none', read(part) }, by id.
function readersOf(g, kinds) {
  const by = new Map();
  for (const fresh of g.parts) {
    const k = kinds[fresh.kind] ?? {};
    if (k.goal) by.set(fresh.id, { how: 'goal', read: (p) => p.out !== fresh.out });
    else if (!k.work) by.set(fresh.id, { how: 'none', read: () => false });
    else {
      const done = structuredClone(fresh);
      k.work(done);
      const bar = done.out !== fresh.out ? done.out * NEAR : NEAR;
      by.set(fresh.id, { how: 'out', read: (p) => p.out >= bar });
    }
  }
  return by;
}

// The steps of a level, and what was left out and why: { steps, left, readers }.
export function planOf(level, kinds) {
  const g = createGame(level, kinds);
  const readers = readersOf(g, kinds);
  const exit = g.parts.find((p) => kinds[p.kind]?.ends);
  const boxOf = (p) => copy(kinds[p.kind].box(p));
  const steps = [];
  const left = [];
  const held = new Set(level.assumes ?? []);
  const worked = new Set();
  const said = new Set();
  for (const stage of level.stages ?? []) {
    if (stage.aside) continue;
    const room = stage.name;
    const here = [];
    if (Array.isArray(stage.hint)) {
      for (const item of stage.hint) {
        const p = g.byId[item.id];
        if (!p) continue;
        const how = item.at ? 'place' : p.gift ? 'gift' : (readers.get(p.id)?.how ?? 'none');
        const step = { room, id: p.id, kind: p.kind, how };
        if (item.at) step.at = [...item.at];
        if (how === 'gift') step.gift = p.gift;
        step.box = item.at ? { x: item.at[0] * TILE, y: item.at[1] * TILE, w: BLOCK * TILE, h: BLOCK * TILE } : kinds[p.kind].box ? boxOf(p) : null;
        if (item.show) step.show = item.show;
        here.push(step);
      }
    } else {
      for (const gift of stage.holds ?? []) {
        if (held.has(gift)) continue;
        const p = g.parts.find((q) => q.gift === gift && kinds[q.kind].box);
        if (!p) {
          left.push({ room, id: gift, kind: null, why: `no part with a box gives ${gift}` });
          continue;
        }
        if (!said.has(p.id)) here.push({ room, id: p.id, kind: p.kind, how: 'gift', gift, box: boxOf(p) });
        said.add(p.id);
      }
      for (const id of stage.worked ?? []) {
        if (worked.has(id) || said.has(id)) continue;
        const p = g.byId[id];
        if (!p || p === exit) continue;
        const how = readers.get(id).how;
        if (how === 'none') continue;
        if (!kinds[p.kind].box) {
          left.push({ room, id, kind: p.kind, why: 'its kind has no box to point at' });
          continue;
        }
        said.add(id);
        here.push({ room, id, kind: p.kind, how, box: boxOf(p) });
      }
    }
    for (const gift of stage.holds ?? []) held.add(gift);
    for (const id of stage.worked ?? []) worked.add(id);
    steps.push(...here);
  }
  if (exit && kinds[exit.kind].box) steps.push({ room: THE_WAY_OUT, id: exit.id, kind: exit.kind, how: 'end', box: boxOf(exit) });
  return { steps, left, readers };
}

export const stepsOf = (level, kinds) => planOf(level, kinds).steps;

export function createHints(level, kinds, entryFor, knobs = HINT) {
  const { steps: plain, readers } = planOf(level, kinds);
  const steps = plain.map((s) => ({ ...s, entry: entryFor ? entryFor(s.kind, s.show) : null }));
  const limit = steps.length && steps.at(-1).how === 'end' ? steps.length - 1 : steps.length;
  const seconds = new Map();
  const state = { room: null, step: null, seconds: 0, offered: false, asked: false, since: null, done: [], passed: [], steps };
  let at = -1;

  // Whether a step is done in the game as it is now.
  function doneOf(s, game) {
    if (s.how === 'gift') return game.kit.has(s.gift);
    if (s.how === 'place') {
      const cell = s.at[1] * CPT * game.size.gw + s.at[0] * CPT;
      return (game.mask[cell] & SOLID_WATER) !== 0;
    }
    const p = game.byId[s.id];
    return !!p && !!readers.get(s.id)?.read(p);
  }

  function forget() {
    at = -1;
    Object.assign(state, { room: null, step: null, seconds: 0, offered: false, asked: false, since: null, done: [], passed: [] });
  }

  return {
    state,
    steps,
    rooms: [...new Set(steps.map((s) => s.room))],
    secondsOf: (room) => seconds.get(room) ?? 0,
    tick(game, dt) {
      if (!steps.length) return;
      const d = steps.map((s) => doneOf(s, game));
      let last = -1;
      for (let i = 0; i < limit; i++) if (d[i]) last = i;
      let cur = -1;
      for (let i = last + 1; i < limit && cur < 0; i++) if (!d[i]) cur = i;
      for (let i = 0; i < last && cur < 0; i++) if (!d[i]) cur = i;
      if (cur < 0 && limit < steps.length) cur = limit;
      state.done = d.flatMap((v, i) => (v ? [i] : []));
      state.passed = d.flatMap((v, i) => (!v && i < last ? [i] : []));
      if (cur < 0) {
        Object.assign(state, { room: null, step: null, seconds: 0, offered: false, asked: false, since: null });
        at = -1;
        return;
      }
      const s = steps[cur];
      if (s.room !== state.room) Object.assign(state, { asked: false, since: null });
      const now = (seconds.get(s.room) ?? 0) + dt;
      seconds.set(s.room, now);
      if (cur !== at && state.asked && s.room === state.room) state.since = now;
      const live = kinds[s.kind]?.box && game.byId[s.id] && !s.at ? copy(kinds[s.kind].box(game.byId[s.id])) : s.box;
      at = cur;
      Object.assign(state, {
        room: s.room,
        seconds: now,
        offered: now >= knobs.after,
        step: { room: s.room, id: s.id, kind: s.kind, how: s.how, box: live, entry: s.entry, index: cur, show: s.show ?? null },
      });
    },
    ask() {
      if (!state.offered) return false;
      state.asked = true;
      state.since = state.seconds;
      return true;
    },
    reset() {
      forget();
    },
    clear() {
      seconds.clear();
      forget();
    },
  };
}
