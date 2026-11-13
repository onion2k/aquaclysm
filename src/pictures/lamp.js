// What is seen of a wall lamp: a lantern on its bracket, its flame flickering, behind the water;
// and the light it gives, wavering a little, each lamp to its own time. The lamps cast shadows:
// they are what gives the cave its shape.
import { C } from '../palette.js';

// Its light, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds it.
// The wall lamps waver a little, each to its own time. They cast shadows: they are what gives
// the cave its shape. The wall behind them is kept a step darker than the rock, so that the rock
// reads as what can be stood on, and the lamps are bright enough to show that wall's masonry
// around them anyway.
const LIGHTS = {
  lamp: { radius: 70, strength: 1.3, waver: 0.08, shadow: 1, rgb: [1, 0.78, 0.45] },
};

export default {
  knobs: { lights: LIGHTS },
  // Last of all behind the water, where the effects drew it, so that whatever is drawn behind it
  // is not over it.
  depth: 110,
  // Drawn as `src/fx.js` drew it, rectangle for rectangle, and only where all of it is well
  // inside the screen, as there. Its flame flickers by the picture's clock, which runs on the
  // title as the effects' clock did when they drew it, and not by the game's, which stands still there.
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
    ctx.fillRect(lx, ly - 2 + (Math.floor(view.clock * 7 + l.index * 3) % 3 === 0 ? 1 : 0), 1, 2);
    ctx.fillStyle = C.slate;
    ctx.fillRect(lx - 2, ly + 1, 5, 1);
  },
  lights(l, game, put) {
    const t = game.time;
    const i = l.index;
    put(l.x, l.y, LIGHTS.lamp, 1 + LIGHTS.lamp.waver * (Math.sin(t * 7.3 + i * 1.9) + Math.sin(t * 17.1 + i * 4.3)) * 0.5);
  },
};
