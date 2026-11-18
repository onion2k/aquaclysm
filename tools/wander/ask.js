// The question tools/wander.mjs asks, in Node: from a snapshot of the game as the page had it and a
// map of where its water lay, can every goal still due be got to? It is asked on worker threads
// (this file is the worker too), so that the wander goes on playing while it is answered, and it is
// asked again from a finding's saved files alone by `node tools/wander.mjs --load <folder>`. It is
// not a check, which is why it is not an .mjs.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createGame } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { exploreFrom } from '../reach.mjs';
import { parsePlain, relink, waterOf } from './plain.js';

// Which parts are worked in the game as a snapshot has it, by the ids of the level's parts. A goal
// is worked once its `out` is not what it was when the game was made (a valve opened, a lever thrown,
// the exit come to). A part that is no goal is worked when its state says it is as its kind's `work`
// puts it for the proof, read the way that `work` says it:
//   - a kind whose `work` sets its `out` (ice melted, a flap over, a fountain on) is worked when its
//     `out` is that, or within a fiftieth of it;
//   - a kind whose `work` lays a field of cells (standing where the stage's proof stands it) is
//     worked when its field holds every cell the worked one adds, and none of those it takes away:
//     a few cells a player has made are not the proof's, and are no reading of it. No kind in the
//     game lays one now, and the reading is kept for one that does;
//   - any other kind with a `work` (a vessel filled and sunk, a wheel wound, a well or a pit full)
//     says how far worked it is by its `out`, which is then 0.98 or more, as the carry waits for it.
// A part whose kind has no `work` has no reading, and is never taken as worked by a guess.
const near = 0.98;
const readers = new WeakMap();
function readersOf(level, kinds) {
  if (readers.has(level)) return readers.get(level);
  const g = createGame(level, kinds);
  const list = g.parts.map((fresh) => {
    const k = kinds[fresh.kind] ?? {};
    if (k.goal) return { how: 'goal', read: (p) => p.out !== fresh.out };
    if (!k.work) return { how: 'none', read: () => false };
    const done = structuredClone(fresh);
    k.work(done);
    if (done.out !== fresh.out) return { how: 'out', read: (p) => p.out >= done.out * near };
    if (k.field) {
      const add = cellsOf(k.field(done), k.field(fresh));
      const take = cellsOf(k.field(fresh), k.field(done));
      if (add.length || take.length)
        return {
          how: 'field',
          read: (p) => {
            const at = cellAt(k.field(p));
            return add.every((c) => at(c)) && take.every((c) => !at(c));
          },
        };
    }
    return { how: 'out', read: (p) => p.out >= near };
  });
  readers.set(level, list);
  return list;
}
// The cells, as [x, y] in cells, a field holds that another does not.
function cellsOf(a, b) {
  const inB = cellAt(b);
  const out = [];
  if (a?.cells) for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) if (a.cells[j * a.w + i] && !inB([a.x + i, a.y + j])) out.push([a.x + i, a.y + j]);
  return out;
}
const cellAt = (f) => ([x, y]) => !!f?.cells && x >= f.x && y >= f.y && x < f.x + f.w && y < f.y + f.h && !!f.cells[(y - f.y) * f.w + (x - f.x)];

// How each part of the level is read as worked, by its id: 'goal', 'out' (by its `out`), 'field'
// (by its field of cells) or 'none' (no reading).
export function readingsOf(level, kinds = KINDS) {
  const list = readersOf(level, kinds);
  return new Map(level.parts.map((def, i) => [def.id, list[i].how]));
}

export function workedIn(level, snap, kinds = KINDS) {
  const list = readersOf(level, kinds);
  return new Set(level.parts.filter((def, i) => list[i].read(snap.parts[i])).map((def) => def.id));
}

// Which goals are due: those not yet met that the level's own stages say can be got to at the stage
// the game has come to. The stage the game has come to is the one every part of whose `worked` is
// worked in the game as it is (`workedIn`), goal or not, with the most of them; a stage that sets
// the player down somewhere of its own (`from`) is about that place and is left out, and so is one
// that says it is aside (`aside: true`, off the main line): with its parts worked, the game has come
// to the main line's stage under it, whose goals are what a player must still get to. A stage worked
// by a part with no honest reading (see `workedIn`) is not come to by this guess, so what it reaches
// is not asked for here; along a play the play says where it is (`askedAt` in tools/wander/along.js).
// The goals after the due ones wait on water that has yet to move, which the stages' own proof
// answers for (tools/reach.mjs): the water as it lies cannot. A level with no stages has every goal
// not yet met due.
export function dueGoals(level, snap, kinds = KINDS) {
  const worked = workedIn(level, snap, kinds);
  const goals = level.parts.filter((p) => kinds[p.kind]?.goal).map((p) => p.id);
  const ids = new Set(goals);
  const met = new Set(goals.filter((id) => worked.has(id)));
  const stages = (level.stages ?? []).filter((s) => !s.from && s.aside !== true);
  if (!stages.length) return { met: [...met], due: goals.filter((id) => !met.has(id)), stages: [] };
  const open = stages.filter((s) => s.worked.every((id) => worked.has(id)));
  const most = Math.max(...open.map((s) => s.worked.length));
  const at = open.filter((s) => s.worked.length === most);
  const due = new Set(at.flatMap((s) => s.reach.filter((t) => typeof t === 'string' && ids.has(t) && !met.has(t))));
  return { met: [...met], due: [...due], stages: at.map((s) => s.name) };
}

// One asking, from the plain texts the page gave: the snapshot, and the water map as bytes.
export function askOnce(level, snapText, cells, { wanted, seed, trials }, kinds = KINDS) {
  const snap = relink(level, parsePlain(snapText).snapshot, kinds);
  const began = performance.now();
  const r = exploreFrom(level, snap, { cells }, { wanted, seed, trials }, kinds);
  return { ...r, ms: Math.round(performance.now() - began) };
}

// A finding's folder, read back: what tools/wander.mjs saved, and the level as the page had it.
export function readFinding(dir) {
  const read = (f) => readFileSync(join(dir, f), 'utf8');
  const finding = JSON.parse(read('finding.json'));
  const level = parsePlain(read('level.json'));
  const snapText = read('snapshot.json');
  const water = waterOf(JSON.parse(read('water.json')));
  // What was asked for, as targets, where a finding asked for a place: a part by its id, a place as
  // the stages name it. A finding that asked only for goals has none, and its `wanted` is that.
  const targets = existsSync(join(dir, 'targets.json')) ? parsePlain(read('targets.json')) : null;
  return { finding, level, snapText, water, targets };
}

// Workers, each holding the level once, handed askings one at a time. `free()` says how many are
// idle, so a wander never queues more askings than it has threads to answer them; one handed over
// with none idle waits for the next to be.
export function createPool(levelText, n) {
  const idle = [];
  const all = [];
  for (let i = 0; i < n; i++) {
    const w = new Worker(new URL(import.meta.url), { workerData: { levelText } });
    w.unref();
    all.push(w);
    idle.push(w);
  }
  const waiting = [];
  let next = 0;
  return {
    free: () => idle.length,
    // An asking handed over while every worker is busy waits for the first to be free, in the order
    // handed over: a caller that saw `free()` and then awaited something else before asking may find
    // that another has taken the worker meanwhile.
    async ask(snapText, cells, opts) {
      const w = idle.pop() ?? (await new Promise((take) => waiting.push(take)));
      const id = next++;
      return new Promise((done, fail) => {
        const on = (m) => {
          if (m.id !== id) return;
          w.off('message', on);
          w.off('error', bad);
          const take = waiting.shift();
          if (take) take(w);
          else idle.push(w);
          done(m);
        };
        const bad = (e) => {
          w.off('message', on);
          fail(e);
        };
        w.on('message', on);
        w.once('error', bad);
        w.postMessage({ id, snapText, cells, opts });
      });
    },
    close: () => Promise.all(all.map((w) => w.terminate())),
  };
}

if (!isMainThread && workerData?.levelText) {
  const level = parsePlain(workerData.levelText);
  parentPort.on('message', ({ id, snapText, cells, opts }) => {
    try {
      parentPort.postMessage({ id, ...askOnce(level, snapText, cells, opts) });
    } catch (e) {
      parentPort.postMessage({ id, error: e.stack ?? String(e) });
    }
  });
}
