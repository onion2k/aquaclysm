// What is seen of a valve: a handle on a stem, red and blinking until it is flown into, then
// turning and green; and a light that beats with the blink, and is steady once it is open.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { LIGHTS } from '../lights.js';
import { sprite, seen, around } from './common.js';

const VALVE = [
  ['....XXXX....', '..XX.XX.XX..', '.X...XX...X.', '.X...XX...X.', 'X....XX....X', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'X....XX....X', '.X...XX...X.', '.X...XX...X.', '..XX.XX.XX..', '....XXXX....'],
  ['....XXXX....', '..XX....XX..', '.XXX....XXX.', '.X.XX..XX.X.', 'X...XXXX...X', 'X....XX....X', 'X....XX....X', 'X...XXXX...X', '.X.XX..XX.X.', '.XXX....XXX.', '..XX....XX..', '....XXXX....'],
];

export default {
  depth: 80,
  front(ctx, v, game, view) {
    if (!seen(view, v.x, v.y - TILE, v.w, v.h + TILE)) return;
    // Each valve blinks out of step with the one before it.
    const i = v.index;
    const turning = v.open && v.spin < 1;
    const frame = turning ? Math.floor(v.spin * 8) % 2 : 0;
    const blink = !v.open && Math.floor(game.time * 2.5 + i) % 2 === 0;
    ctx.fillStyle = C.steel;
    ctx.fillRect(v.x + 7, v.y - TILE, 2, TILE + 2);
    ctx.fillStyle = C.silver;
    ctx.fillRect(v.x + 7, v.y - TILE, 1, TILE + 2);
    sprite(ctx, VALVE[frame], v.x + 2, v.y + 2, false, v.open ? C.lime : blink ? C.orange : C.red);
    ctx.fillStyle = C.slate;
    ctx.fillRect(v.x + 6, v.y + 6, 4, 4);
    ctx.fillStyle = C.white;
    ctx.fillRect(v.x + 7, v.y + 7, 2, 2);
  },
  lights(v, game, put) {
    if (v.open) put(v.x + v.w / 2, v.y + v.h / 2, LIGHTS.valveOpen);
    else put(v.x + v.w / 2, v.y + v.h / 2, LIGHTS.valveShut, 1 - LIGHTS.valveShut.beat * (Math.floor(game.time * 2.5 + v.index) % 2));
  },
  keep: (v) => ({ mushrooms: [around(v.x + v.w / 2, v.y + v.h / 2, 24)] }),
};
