// A person's hands, as numbers, for the checks that ask what a real player would find (tools/novice.mjs, plans/novice.md). Read off the sessions in recordings/ on
// 2026-12-01 (five sessions, about fifteen minutes, on keys): every hold of a control paired from the step it went down to the step it came up. `node
// tools/novice.mjs --hands` reads them again where recordings/ is (git ignores it, so these stand where it is not).
//   the jet        421 holds: 12 steps at the tenth part, 50 at the middle
//   left or right  6 at the tenth part, 18 at the middle
//   place          33 presses: 4 at the tenth part, 8 at the middle
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { BIT, readSamples, cleanRecording } from '../../src/record.js';
import { sizeOfLevel } from '../../src/levels/index.js';

export const HUMAN = {
  // The fewest steps a person holds the jet before changing it, and so how often a person-fine flight changes its mind.
  chunk: 12,
  // A press is made within this many steps of when it was meant: each change of a flight's controls comes this much early or late.
  jitter: 3,
  // A place in the air is one a person can press at if the body stays in its cell for this many steps on end.
  dwell: 4,
  // A hop is tried this many times with its timing off, and is a person's if it comes off in this many of them.
  tries: 10,
  pass: 8,
  // The share of a tank a hop out and back may burn.
  fuel: 0.8,
  // A hop is over in this many steps, or it is no hop.
  steps: 300,
};

// Every recording there is, clean, with its file's name: none where there is no recordings/.
export function recordings(dir = new URL('../../recordings/', import.meta.url)) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ file: f, ...cleanRecording(JSON.parse(readFileSync(new URL(f, dir), 'utf8')), sizeOfLevel) }))
    .filter((r) => r.recording)
    .map((r) => ({ file: r.file, ...r.recording }));
}

// The lengths of every hold of a control in a run, in steps: from each step it went down to the step it came up (a hold still down at the run's end is left out).
export function holdsOf(run, control) {
  const bit = 1 << BIT[control];
  const out = [];
  let down = null;
  for (const [n, bits] of run.held) {
    if (bits & bit && down === null) down = n;
    else if (!(bits & bit) && down !== null) {
      out.push(n - down);
      down = null;
    }
  }
  return out;
}
export const partOf = (list, share) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * share)] ?? null;

// Where the player of a run came to rest: every sample on the ground, or afloat (more than four tenths wet) and not burning, that the one before it was within two
// pixels of, as squares of `SQUARE` pixels by the middle of the feet, each once.
export const SQUARE = 32;
export function restsOf(run) {
  const seen = new Map();
  const s = readSamples(run);
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1];
    const b = s[i];
    if (!(b.ground || b.wet > 0.4) || b.burn) continue;
    if (Math.abs(a.x - b.x) > 2 || Math.abs(a.y - b.y) > 2) continue;
    const k = `${Math.floor((b.x + 5) / SQUARE)},${Math.floor((b.y + 14) / SQUARE)}`;
    if (!seen.has(k)) seen.set(k, { x: b.x, y: b.y, ground: b.ground });
  }
  return [...seen.values()];
}
