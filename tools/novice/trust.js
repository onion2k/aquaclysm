// The instrument trusted first (plans/novice.md): where a real player came to rest in a recorded run, the search must come too, flying no finer than a person
// does. A square the player rested in that no resting place of the search is near says the search is too strict, or that it does not model what carried them there.
import { buildLevel } from '../../src/level.js';
import { explore } from '../reach.mjs';
import * as KINDS from '../../src/parts/index.js';
import { restsOf } from './human.js';
import { shapeNow } from '../watch/read.js';

// How near a resting place of the search must be to where the player rested, in pixels, each way.
const NEAR = 24;

// Every resting place the search comes to in any stage of the level, its flights holding their controls `least` steps or more.
export function restingOf(level, least) {
  const out = [];
  for (const stage of level.stages) for (const p of explore(level, stage, KINDS, 7, { least }).rested) out.push({ x: p.x, y: p.y });
  return out;
}

// For the runs of one level: how many of the squares the player rested in the search also comes to, and which it does not.
export function trust(id, runs, least) {
  const level = buildLevel(id);
  const now = shapeNow(level);
  const same = runs.filter((r) => r.shape === now);
  if (!same.length) return { id, runs: 0, changed: runs.length };
  const found = restingOf(level, least);
  const squares = new Map();
  for (const run of same) for (const r of restsOf(run)) squares.set(`${Math.floor((r.x + 5) / 32)},${Math.floor((r.y + 14) / 32)}`, r);
  const missed = [...squares.values()].filter((r) => !found.some((f) => Math.abs(f.x - r.x) <= NEAR && Math.abs(f.y - r.y) <= NEAR));
  return { id, runs: same.length, changed: runs.length - same.length, squares: squares.size, reached: squares.size - missed.length, missed: missed.map((m) => ({ x: m.x, y: m.y, ground: m.ground })), places: found.length };
}
