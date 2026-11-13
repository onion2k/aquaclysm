// What is seen of a wall lamp: a lantern on its bracket, its flame flickering, behind the water;
// and the light it gives, wavering a little, each lamp to its own time. The lamps cast shadows:
// they are what gives the cave its shape.
import { buildLevel } from '../level.js';
import { C } from '../palette.js';
import { LIGHTS } from '../lights.js';

// The lamps of level one, as `src/lights.js` listed them when they were a constant there, for
// `src/fx.js` and `tools/sparks.mjs`, which read them from there until they read the level's
// parts. It goes when they do, with the game's other old names.
export const LAMPS = buildLevel('one').parts.filter((p) => p.kind === 'lamp');

export default {
  // Last of all behind the water, where the effects drew it, so that whatever is drawn behind it
  // is not over it.
  depth: 110,
  // Drawn as `src/fx.js` drew it, rectangle for rectangle, and only where all of it is well
  // inside the screen, as there.
  back(ctx, l, game, view) {
    const lx = Math.round(l.x);
    const ly = Math.round(l.y);
    const sx = lx - view.x;
    const sy = ly - view.y;
    if (sx < 4 || sy < 8 || sx >= view.w - 4 || sy >= view.h - 4) return;
    ctx.fillStyle = C.steel;
    ctx.fillRect(lx, ly - 6, 1, 2);
    ctx.fillRect(lx - 2, ly - 4, 5, 1);
    ctx.fillStyle = C.orange;
    ctx.fillRect(lx - 1, ly - 3, 3, 4);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(lx - 1, ly - 3, 3, 3);
    ctx.fillStyle = C.white;
    ctx.fillRect(lx, ly - 2 + (Math.floor(game.time * 7 + l.index * 3) % 3 === 0 ? 1 : 0), 1, 2);
    ctx.fillStyle = C.slate;
    ctx.fillRect(lx - 2, ly + 1, 5, 1);
  },
  lights(l, game, put) {
    const t = game.time;
    const i = l.index;
    put(l.x, l.y, LIGHTS.lamp, 1 + LIGHTS.lamp.waver * (Math.sin(t * 7.3 + i * 1.9) + Math.sin(t * 17.1 + i * 4.3)) * 0.5);
  },
};
