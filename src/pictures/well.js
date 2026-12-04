// What is seen of a well: a float riding its water, with a flag on a mast that turns from red to
// yellow to green as the well fills. The float is eased towards the well's reading, so it rides
// and does not jump: the one thing this picture remembers, in the art, moved on only when the
// game's clock is, and wiped when the clock goes back, as it does on a restart.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { seen, snap, inTiles, wantsPlate, wantsPairs } from './common.js';

// Its number of the drawing, kept here and lent to `DRAW` in src/draw.js, where the tuning panel
// finds it: how quickly the well's float is eased to its level.
const DRAW = {
  floatEase: 4,
};

function ease(own, level, time) {
  if (time === own.time) return;
  const at = own.time ?? -1;
  const dt = at < 0 || time < at ? 0 : Math.min(0.1, time - at);
  if (time < at) own.float = null;
  own.float = own.float === null || own.float === undefined ? level : own.float + (level - own.float) * Math.min(1, DRAW.floatEase * dt);
  own.time = time;
}

export default {
  // The middle of its rim.
  mark: (w) => ({ x: (w.x + w.w / 2) * TILE, y: w.y * TILE }),
  knobs: { picture: DRAW },
  depth: 60,
  // The states a player must tell apart, for tools/shapes.mjs: how full it is.
  pairs: [
    { name: 'empty and half full', a: (w) => void (w.out = 0), b: (w) => void (w.out = 0.5) },
    { name: 'half full and full', a: (w) => void (w.out = 0.5), b: (w) => void (w.out = 1) },
    ...wantsPairs,
  ],
  front(ctx, wl, game, view) {
    const full = wl.out;
    ease(view.own, full, game.time);
    const inside = wl.w * TILE;
    const bottom = (wl.y + wl.h) * TILE;
    const span = wl.h * TILE - 14;
    const y = bottom - 6 - snap(Math.max(0, Math.min(1, view.own.float ?? 0)) * span);
    const x = wl.x * TILE + Math.floor(inside / 2) - 5;
    if (!seen(view, x, y - 21, 12, 29)) return;
    // What it wants, if it wants one liquid, on the top of its mast, over the flag.
    if (wl.wants) wantsPlate(ctx, wl.wants, x + 1, y - 19);
    ctx.fillStyle = C.silver;
    ctx.fillRect(x + 5, y - 9, 1, 9);
    ctx.fillStyle = full >= 1 ? C.lime : full > 0 ? C.yellow : C.red;
    ctx.fillRect(x + 6, y - 9, 3, 2);
    ctx.fillStyle = C.red;
    ctx.fillRect(x + 1, y, 9, 2);
    ctx.fillStyle = C.white;
    ctx.fillRect(x, y + 2, 11, 2);
    ctx.fillStyle = C.red;
    ctx.fillRect(x + 1, y + 4, 9, 2);
    ctx.fillStyle = C.orange;
    ctx.fillRect(x + 2, y, 3, 1);
  },
  keep: (w) => ({ chains: [inTiles(w.x - 3, w.y - 6, w.w + 6, w.h + 12)], mushrooms: [inTiles(w.x - 1, w.y - 1, w.w + 2, w.h + 2)] }),
};
