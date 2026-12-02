// First contact (plans/novice.md): what does a player touch who only walks and falls? From the start, with left, right or nothing held and never the jet, every
// place they can come to rest is followed on in the same way, and what cannot be undone is noted where it is first touched: the exit (the run is over), and, in a
// level whose spilled water is lost, a valve (the tankful is poured). It is a finding when that comes before any place a block can be set from has been stood at.
import { T } from '../../src/tuning.js';
import { bench } from '../reach.mjs';
import * as KINDS from '../../src/parts/index.js';

const keyAt = (p) => `${Math.round(p.x / 12)},${Math.round(p.y / 8)}`;
const resting = (p) => (p.onGround || p.wet > 0.4) && !p.burning;
const WAYS = [
  ['left', { left: true }],
  ['right', { right: true }],
  ['nothing held', {}],
];

// `stood(key)` says whether a resting place is one a block can be set from. Gives the findings, and how many places walking and falling comes to.
export function first(level, stage, stood, { kinds = KINDS, most = 240, steps = 480 } = {}) {
  const b = bench(level, stage, kinds);
  const g = b.g;
  const lost = level.spilled === 'lost';
  const valves = g.parts.filter((p) => p.kind === 'valve');
  const seen = new Map();
  const queue = [{ s: b.take(), n: 0, by: [], stood: false }];
  seen.set(keyAt(g.player), true);
  const touched = new Map();
  while (queue.length && seen.size < most) {
    const from = queue.shift();
    for (const [name, hold] of WAYS) {
      b.put(from.s);
      const open = new Set(valves.filter((v) => v.open).map((v) => v.id));
      let still = 0;
      // Whether this walk has stood, at any step of it, where a block can be set from.
      let was = from.stood;
      let last = { x: g.player.x, y: g.player.y };
      for (let i = 1; i <= steps; i++) {
        b.tick(hold);
        if (!was && g.player.onGround && stood(keyAt(g.player))) was = true;
        const what = g.won ? 'the exit' : (lost && valves.find((v) => v.open && !open.has(v.id))?.id) || null;
        if (what) {
          const before = touched.get(what);
          if (!was && (!before || from.n + i < before.steps)) touched.set(what, { steps: from.n + i, by: [...from.by, name], at: { x: Math.round(g.player.x), y: Math.round(g.player.y) } });
          break;
        }
        still = Math.abs(g.player.x - last.x) < 0.01 && Math.abs(g.player.y - last.y) < 0.01 ? still + 1 : 0;
        last = { x: g.player.x, y: g.player.y };
        if (still >= 20 && resting(g.player)) break;
        // A place passed at rest on the way is one a player could stop and turn at.
        if (i % 20 === 0 && resting(g.player)) {
          const k = keyAt(g.player);
          if (!seen.has(k)) {
            seen.set(k, true);
            queue.push({ s: b.take(), n: from.n + i, by: [...from.by, name], stood: was || stood(k) });
          }
        }
      }
      if (!g.won && resting(g.player)) {
        const k = keyAt(g.player);
        if (!seen.has(k)) {
          seen.set(k, true);
          queue.push({ s: b.take(), n: from.n + steps, by: [...from.by, name], stood: was || stood(k) });
        }
      }
    }
  }
  const findings = [...touched.entries()].map(([what, t]) => ({
    ask: 'first contact',
    what,
    seconds: +(t.steps * T.step).toFixed(1),
    say: `a player who only walks and falls from the start (${t.by.join(', then ')}) touches ${what === 'the exit' ? 'the exit, and the run is over' : `the valve ${what}, and the tankful is poured`} ${(t.steps * T.step).toFixed(1)} s in, at ${t.at.x}, ${t.at.y}, before standing anywhere a block can be set from`,
  }));
  return { places: seen.size, findings };
}
