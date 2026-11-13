// What is seen of the way out: a doorway with its name over it and a spark moving in its dark,
// and a light that breathes, and blazes once the exit is reached.
import { C } from '../palette.js';
import { drawText } from '../font.js';
import { seen } from './common.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it.
// The exit breathes, and blazes once it is reached.
const LIGHTS = {
  exit: { radius: 70, strength: 1, breath: 0.15, won: 1.5, rgb: [0.5, 1, 0.5] },
};

export default {
  knobs: { lights: LIGHTS },
  depth: 100,
  front(ctx, e, game, view) {
    const time = game.time;
    if (!seen(view, e.x, e.y - 10, e.w, e.h + 10)) return;
    ctx.fillStyle = C.green;
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillStyle = C.night;
    ctx.fillRect(e.x + 3, e.y + 3, e.w - 6, e.h - 3);
    ctx.fillStyle = C.lime;
    ctx.fillRect(e.x, e.y, e.w, 1);
    ctx.fillRect(e.x + 3 + ((Math.floor(time * 6) * 5) % (e.w - 7)), e.y + 6 + ((Math.floor(time * 6) * 11) % (e.h - 10)), 1, 1);
    drawText(ctx, 'EXIT', e.x + 5, e.y - 8, C.lime);
  },
  lights(e, game, put) {
    put(e.x + e.w / 2, e.y + e.h / 2, LIGHTS.exit, (game.won ? LIGHTS.exit.won : 1) * (1 + LIGHTS.exit.breath * Math.sin(game.time * 2.2)));
  },
  keep: (e) => ({ mushrooms: [{ x: e.x - 16, y: e.y - 16, w: e.w + 32, h: e.h + 32 }] }),
};
