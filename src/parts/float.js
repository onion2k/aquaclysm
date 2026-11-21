// A float valve: a chamber of tiles whose water is counted, and a latch that says 1 or 0 by how full it
// is. A tank wired `from` one that calls for water fills the basin it pours into up to a line, stops, and
// comes on again when the basin is drained; a floor of `bars` wired from one that calls when it is full
// opens when the basin is full and shuts when it is empty, and with a tank running into the basin all the
// while that is a tide.
//
//   { kind: 'float', id, x, y, w, h, high?, low?, calls?, wants? }
//
// The box is in tiles and is the basin's water, counted by one sensor. `high` and `low` are how full it
// is, from 0 to 1 of what its box holds at rest (`T.rest` a cell), `FLOAT.high` and `FLOAT.low` if the
// entry says nothing; deep water is pressed denser than rest, so a basin reads a little more than its
// height says. `calls: 'fill'` (the default) is 1 from when it is under `low` until it passes `high`;
// `calls: 'drain'` is 1 from when it passes `high` until it is under `low`. `wants` is the one liquid it
// counts, 'water', 'yellow' or 'green' (src/parts/liquids.js); it counts them all if the entry says
// nothing. The count is smoothed, so a splash does not turn it, and it is a few steps old as any
// reading is: a basin overshoots its line by what pours in over them.
import { TILE, CPT } from '../levels/grid.js';
import { T } from '../tuning.js';
import { amount, iceCounts, refuse, reads, fedBy } from './liquids.js';

// Its numbers, lent to the tuning panel under `rules.float`.
export const FLOAT = {
  // How full it is when it is full, and when it is empty, if the entry says nothing.
  high: 0.8,
  low: 0.25,
  // How fast its count follows what its sensor reads, a second.
  smooth: 6,
  // A tide's floor must be at least this many times as wide as the mouths of the tanks that pour into its
  // basin. Measured on the GPU, 2026-11-21 (tools/kinds/float/liquid.mjs): under a mouth two tiles wide a
  // floor of one never empties the basin and the float calls once and never stops, and a floor of two turns it
  // every 5.9 s (open 3 s) and one of eight every 4.4 s (open 1.1 s); under a mouth of four a floor of four
  // does, every 4.7 s. A floor a little under the mouth turned it in fits when tried (a mouth of four with a
  // floor of three did, a mouth of three with a floor of two did only every 12 to 20 s), so the rule is
  // the floor as wide as the mouth, which is held, and a floor under it is not.
  tide: 1,
};

const boxOf = (f) => [f.x * CPT, f.y * CPT, (f.x + f.w) * CPT, (f.y + f.h) * CPT];
// What its box holds at rest, in particles.
export const capacity = (f) => f.w * f.h * CPT * CPT * T.rest;
export const highOf = (def) => def.high ?? FLOAT.high;
export const lowOf = (def) => def.low ?? FLOAT.low;
// Where its mouth is, in level pixels: the line it turns at, which the ball seats against.
export const mouthOf = (f) => (f.y + f.h - highOf(f) * f.h) * TILE;
const callsOf = (def) => def.calls ?? 'fill';

export default {
  knobs: { float: FLOAT },
  // A made-up one, for the tools that build a level of every kind: a basin of its own, which the float
  // watches. Moved, it is full to its line and shut.
  sample: {
    size: [10, 12],
    make: (r) => [{ kind: 'float', id: r.id('float'), x: r.x + 1, y: r.y + 1, w: 8, h: 11 }],
    move: (f, k) => Object.assign(f, { level: k, count: k * capacity(f), calling: k < 1, out: k < 1 ? 1 : 0 }),
  },
  events: { floatTurned: '{x, y, calling} a float valve began to call (1) or stopped calling (0)' },
  // What its builders learnt: it wants a bounded line, something pouring into its basin, a tide's floor to
  // drive, and a floor wide enough to empty the basin while the tank pours into it.
  lint(def, level, look) {
    const said = [];
    const at = `tile ${def.x}, ${def.y}`;
    const high = highOf(def);
    const low = lowOf(def);
    const calls = callsOf(def);
    if (calls !== 'fill' && calls !== 'drain') said.push(`the float "${def.id}" at ${at} calls ${JSON.stringify(def.calls)}, and a float calls 'fill' or 'drain'`);
    if (!(low >= 0 && high <= 1 && low < high)) said.push(`the float "${def.id}" at ${at} has low ${low} and high ${high}: a float's lines are fractions of its box with 0 <= low < high <= 1, or it has no state to rest in`);
    const fed = look.feeds(boxOf(def));
    if (!fed.sources.length) said.push(`the float "${def.id}" at ${at} is fed by nothing: no source's water, let go, comes into its box; put a tank's mouth over it`);
    else said.push(...fedBy(def, 'float', fed, at));
    const driven = level.parts.filter((p) => p.from === def.id);
    if (calls === 'drain') {
      if (!driven.length) said.push(`the float "${def.id}" at ${at} calls 'drain' and drives nothing: wire a floor of bars to it (\`from: '${def.id}'\`), which it opens when the basin is full`);
      // A tide: every floor it opens must let go as fast as the tanks over the basin pour in, which is as wide a
      // floor as their mouths, or the basin is never emptied to its `low`, and the float stays calling for ever.
      const poured = fed.sources.map((s) => s.def?.plug?.w ?? 0).reduce((a, b) => a + b, 0);
      for (const bars of driven) {
        if (!(bars.w > 0) || !(poured > 0)) continue;
        if (bars.w < FLOAT.tide * poured) said.push(`the float "${def.id}" at ${at} drives "${bars.id}", a floor ${bars.w} tiles wide, under tanks whose mouths are ${poured} tiles wide: a tide's floor is at least ${FLOAT.tide === 1 ? 'as wide as' : FLOAT.tide + ' times as wide as'} what pours in, ${FLOAT.tide * poured} tiles here, or the basin is not emptied and it does not turn`);
      }
    }
    return said;
  },
  create(def, level) {
    refuse(def, level);
    const calls = callsOf(def);
    return { ...def, calls, high: highOf(def), low: lowOf(def), count: 0, level: 0, calling: calls === 'fill', out: calls === 'fill' ? 1 : 0 };
  },
  probes: (f) => [boxOf(f)],
  // The float does not move, so a late reading is still a reading of the right box. Water frozen in it
  // is as full as it was, for a float that wants nothing in particular, as a well's is.
  step(f, ctx) {
    const raw = amount(ctx.readings[0], f.wants) + (iceCounts(f.wants) ? ctx.ice(boxOf(f)) * T.rest : 0);
    f.count += (raw - f.count) * Math.min(1, FLOAT.smooth * ctx.dt);
    f.level = f.count / capacity(f);
    const was = f.calling;
    if (f.calls === 'fill') {
      if (f.level < f.low) f.calling = true;
      else if (f.level >= f.high) f.calling = false;
    } else if (f.level >= f.high) f.calling = true;
    else if (f.level < f.low) f.calling = false;
    f.out = f.calling ? 1 : 0;
    if (f.calling !== was) ctx.emit({ type: 'floatTurned', x: (f.x + f.w / 2) * TILE, y: mouthOf(f), calling: f.out, id: f.id });
  },
  // Worked without the liquid, as tools/reach.mjs needs: its basin is full, and a player dropped into it
  // floats in still water to its top. A tide is seen by the proof only at rest at either end.
  work(f) {
    const full = capacity(f);
    Object.assign(f, { count: full, level: 1, calling: f.calls === 'drain', out: f.calls === 'drain' ? 1 : 0 });
    return { readings: [reads(full, f.wants)], water: { x0: f.x * TILE, x1: (f.x + f.w) * TILE, surface: f.y * TILE, bed: (f.y + f.h) * TILE } };
  },
};
