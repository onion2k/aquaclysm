// A made-up liquid for the water toys' checks in Node: water standing level at a surface the
// check sets, moving sideways at a speed the check sets, in the open cells of the level, read
// into every box a part or the player asks for (`probeRects`) as the real liquid reads it, a
// particle count and summed velocity, and handed to the game late: each reading is of the boxes
// as they were between 2 and 12 steps before, as the real ones are, never older than the last.
// Standing water is `dense` times the resting density, as the real liquid is near its surface.
// It is not a check, which is why it is not an .mjs: `npm run check` runs every .mjs here.
import { createGame, step, probeRects, PROBES } from '../../src/game.js';
import { CELL, GW, GH, SOLID_WATER, mulberry32 } from '../../src/level.js';
import { T } from '../../src/tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function rig(level, { kinds, lag = [2, 12], seed = 3, dense = 0.95 } = {}) {
  const g = kinds ? createGame(level, kinds) : createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const rects = new Float32Array(PROBES * 4);
  const rnd = mulberry32(seed);
  // `surface` in level pixels, or null for none; `vx` the water's speed across, pixels a second;
  // `x0` and `x1` the span it stands in, in level pixels.
  const water = { surface: null, vx: 0, x0: 0, x1: GW * CELL };
  const past = [];
  let last = 0;
  // The particles in a box of cells, and their summed velocity across, for water as it stands.
  const count = (x0, y0, x1, y1) => {
    if (water.surface === null) return 0;
    let n = 0;
    for (let cy = Math.max(0, y0); cy < Math.min(GH, y1); cy++) {
      const under = clamp(((cy + 1) * CELL - water.surface) / CELL, 0, 1);
      if (!under) continue;
      for (let cx = Math.max(0, x0); cx < Math.min(GW, x1); cx++) {
        const mid = (cx + 0.5) * CELL;
        if (mid > water.x0 && mid < water.x1 && !(level.base[cy * GW + cx] & SOLID_WATER)) n += T.rest * dense * under;
      }
    }
    return n;
  };
  const tick = (input = {}) => {
    probeRects(g, rects);
    const read = new Float32Array(PROBES * 4);
    for (let i = 0; i < PROBES; i++) {
      const n = count(rects[i * 4], rects[i * 4 + 1], rects[i * 4 + 2], rects[i * 4 + 3]);
      read[i * 4] = n;
      read[i * 4 + 1] = n * water.vx;
    }
    past.push({ read, rects: rects.slice() });
    const now = past.length - 1;
    const late = lag[0] + Math.floor(rnd() * (lag[1] - lag[0] + 1));
    last = Math.max(last, now - late, 0);
    sensors.set(past[last].read);
    seen.set(past[last].rects);
    step(g, input, sensors, seen, T.step);
    return g;
  };
  return { g, water, tick, sensors, seen };
}
