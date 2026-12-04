// What is seen of a fountain: a pipe down through its grate into the drain, a nozzle's collar on
// the grate with a pilot lamp beside it, lime while it runs and red while it is held, and while it
// runs the white of its plume's foot boiling over the mouth. Its column is the liquid's.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { seen, around } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them.
// Running, the nozzle glows the water's colour and the glow breathes with the plume; held, its
// pilot is a small red point, so a fountain that is off is still found in the dark.
const LIGHTS = {
  fountainOn: { radius: 30, strength: 0.7, breathe: 0.15, rgb: [0.45, 0.94, 0.96] },
  fountainOff: { radius: 14, strength: 0.5, rgb: [1, 0.25, 0.3] },
};

// The plume's foot: the white over the mouth, a few pixels that boil by the picture's clock, so
// that it is alive on the title too, where the liquid runs and the game's clock stands still.
const FOAM = [
  [1, 1, C.white],
  [4, 1, C.white],
  [2, 2, C.cyan],
  [5, 2, C.white],
  [0, 3, C.cyan],
  [3, 3, C.white],
  [2, 4, C.cyan],
  [4, 5, C.white],
];

export default {
  // The nozzle.
  mark: (f) => ({ x: f.x * TILE + TILE / 2, y: f.y * TILE - 1 }),
  knobs: { lights: LIGHTS },
  depth: 20,
  // The pipe the water comes back up, from the drain's pit through the grate, which never moves.
  paint({ front }, f) {
    const x = f.x * TILE + 2;
    const y = f.y * TILE + 1;
    front.fillStyle = C.slate;
    front.fillRect(x - 1, y, 6, 2 * TILE - 1);
    front.fillStyle = C.steel;
    front.fillRect(x, y, 4, 2 * TILE - 1);
    front.fillStyle = C.silver;
    front.fillRect(x, y, 1, 2 * TILE - 1);
    // Bands where it is bolted through the grate and into the pit's floor.
    front.fillStyle = C.slate;
    front.fillRect(x - 1, y + 4, 6, 1);
    front.fillRect(x - 1, y + 2 * TILE - 3, 6, 1);
  },
  front(ctx, f, game, view) {
    const x = f.x * TILE;
    const y = f.y * TILE;
    if (!seen(view, x - 2, y - 12, TILE + 6, 14)) return;
    // The collar: a flange on the grate, the nozzle on it, its mouth dark.
    ctx.fillStyle = C.slate;
    ctx.fillRect(x - 1, y - 1, TILE + 2, 1);
    ctx.fillStyle = C.steel;
    ctx.fillRect(x, y - 3, TILE, 2);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x, y - 3, TILE, 1);
    ctx.fillStyle = C.night;
    ctx.fillRect(x + 2, y - 3, TILE - 4, 1);
    // The pilot lamp on its post, right of the collar.
    ctx.fillStyle = C.slate;
    ctx.fillRect(x + TILE + 1, y - 4, 1, 4);
    ctx.fillRect(x + TILE, y - 6, 3, 3);
    ctx.fillStyle = f.on ? C.lime : C.red;
    ctx.fillRect(x + TILE + 1, y - 5, 1, 1);
    if (!f.on) return;
    const k = Math.floor(view.clock * 18);
    for (let i = 0; i < FOAM.length; i++) {
      const [dx, dy, colour] = FOAM[(i + k) % FOAM.length];
      if ((i + k) % 3 === 0) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(x + 1 + dx, y - 4 - dy, 1, 1);
    }
  },
  // A wire from a lever ends on the nozzle's collar.
  socket: (f) => ({ x: f.x * TILE + TILE / 2, y: f.y * TILE - 1 }),
  lights(f, game, put) {
    const x = f.x * TILE + TILE / 2;
    const y = f.y * TILE - 4;
    if (f.on) put(x, y, LIGHTS.fountainOn, 1 + LIGHTS.fountainOn.breathe * Math.sin(game.time * 9 + f.index * 2.1));
    else put(f.x * TILE + TILE + 1, f.y * TILE - 5, LIGHTS.fountainOff);
  },
  // Nothing hangs in its column, from the roof down to the nozzle, and nothing grows at its foot.
  keep: (f) => ({
    chains: [{ x: f.x * TILE - 4 * TILE, y: 0, w: 9 * TILE, h: f.y * TILE }],
    mushrooms: [around(f.x * TILE + TILE / 2, f.y * TILE, 3 * TILE)],
  }),
};
