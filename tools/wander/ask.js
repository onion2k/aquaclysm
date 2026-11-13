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

// Which goals are due: those not yet met that the level's own stages say can be got to at the stage
// the game has come to. A goal is met once its `out` is not what it was when the game was made (a
// valve opened, a lever thrown, the exit come to). The stage the game has come to is the one whose
// worked goals are all met, with the most of them; a stage that sets the player down somewhere of its
// own (`from`) is about that place and is left out. The goals after the due ones wait on water that
// has yet to move, which the stages' own proof answers for (tools/reach.mjs): the water as it lies
// cannot. A level with no stages has every goal not yet met due.
export function dueGoals(level, snap, kinds = KINDS) {
  const g = createGame(level, kinds);
  const goals = g.parts.map((p, i) => [p, i]).filter(([p]) => kinds[p.kind].goal);
  const ids = new Set(goals.map(([p]) => p.id));
  const met = new Set(goals.filter(([p, i]) => snap.parts[i].out !== p.out).map(([p]) => p.id));
  const stages = (level.stages ?? []).filter((s) => !s.from);
  if (!stages.length) return { met: [...met], due: [...ids].filter((id) => !met.has(id)), stages: [] };
  const worked = (s) => s.worked.filter((id) => ids.has(id));
  const open = stages.filter((s) => worked(s).every((id) => met.has(id)));
  const most = Math.max(...open.map((s) => worked(s).length));
  const at = open.filter((s) => worked(s).length === most);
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

// Workers, each holding the level once, handed askings one at a time. `free()` says whether one is
// idle, so a wander never queues more askings than it has threads to answer them.
export function createPool(levelText, n) {
  const idle = [];
  const all = [];
  for (let i = 0; i < n; i++) {
    const w = new Worker(new URL(import.meta.url), { workerData: { levelText } });
    w.unref();
    all.push(w);
    idle.push(w);
  }
  let next = 0;
  return {
    free: () => idle.length,
    ask(snapText, cells, opts) {
      const w = idle.pop();
      if (!w) throw new Error('no worker is free to ask');
      const id = next++;
      return new Promise((done, fail) => {
        const on = (m) => {
          if (m.id !== id) return;
          w.off('message', on);
          w.off('error', bad);
          idle.push(w);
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
