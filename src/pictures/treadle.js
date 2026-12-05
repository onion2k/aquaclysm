// What is seen of a treadle: a slab of steel in a notch in the floor, its top flush with the floor
// beside it. Up, it is pale, with a white lip along its top, a row of yellow dashes down its middle
// and a red lamp; pressed, it is a cell lower and dark, the dashes worn to steel, a dark gap
// above it where it has gone down, and a green lamp that gives a little light. So the two are told
// by lightness and by the lip and the gap, and not by the colour of the lamp. It goes down when
// the rule says it has (`down`), on a cell, where it is solid; its light follows `out`.
import { TILE, CELL, CPT } from '../level.js';
import { C } from '../palette.js';
import { seen, snap } from './common.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it: a
// small green one on the lamp while it is pressed, so a plate is read in the dark.
const LIGHTS = {
  treadleOn: { radius: 26, strength: 0.5, rgb: [0.55, 1, 0.35] },
};

export default {
  // The middle of the top of its plate.
  mark: (t) => ({ x: (t.x + t.w / 2) * TILE, y: t.y * TILE }),
  knobs: { lights: LIGHTS },
  depth: 30,
  // The states a player must tell apart, for tools/shapes.mjs: up and pressed.
  pairs: [{ name: 'up and pressed', a: (t) => Object.assign(t, { out: 0, down: false }), b: (t) => Object.assign(t, { out: 1, down: true }) }],
  front(ctx, t, game, view) {
    const x = t.x * TILE;
    const w = t.w * TILE;
    const floor = t.y * TILE;
    const top = snap((t.y * CPT + (t.down ? 1 : 0)) * CELL);
    if (!seen(view, x, floor, w, TILE)) return;
    // The gap over a plate that has gone down: dark.
    if (t.down) {
      ctx.fillStyle = C.pitch;
      ctx.fillRect(x, floor, w, top - floor);
    }
    const h = floor + TILE - top;
    ctx.fillStyle = t.down ? C.slate : C.steel;
    ctx.fillRect(x, top, w, h);
    // The lip along its top and the shade along its foot and ends.
    ctx.fillStyle = t.down ? C.steel : C.white;
    ctx.fillRect(x, top, w, 1);
    ctx.fillStyle = t.down ? C.steel : C.silver;
    ctx.fillRect(x, top + 1, w, 1);
    ctx.fillStyle = t.down ? C.night : C.slate;
    ctx.fillRect(x, top + h - 1, w, 1);
    ctx.fillRect(x, top, 1, h);
    ctx.fillRect(x + w - 1, top, 1, h);
    // Its dashes, yellow while it is up and worn to steel while pressed.
    ctx.fillStyle = t.down ? C.steel : C.yellow;
    for (let dx = 4; dx + 3 < w - 3; dx += 6) ctx.fillRect(x + dx, top + 3, 3, 1);
    // The lamp in the middle of it: red, then green. A glow is not stuff, so it is left out of the ink.
    if (view.inking) return;
    const mx = x + Math.floor(w / 2) - 1;
    ctx.fillStyle = C.slate;
    ctx.fillRect(mx - 1, top + 4, 4, 2);
    ctx.fillStyle = t.down ? C.lime : C.red;
    ctx.fillRect(mx, top + 4, 2, 2);
  },
  // A tank it opens draws no rod to it: its box is in tiles, and is no valve's place in pixels.
  rod: false,
  lights(t, game, put) {
    if (t.out > 0) put(t.x * TILE + (t.w * TILE) / 2, t.y * TILE + (t.down ? CELL : 0) - 2, LIGHTS.treadleOn, t.out);
  },
};
