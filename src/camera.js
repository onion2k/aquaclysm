// Where the screen looks. It follows the player, and is the one place a shake or a lurch is
// added, so the picture and anything fixed to it never disagree about where the level is.
import { PX_W, PX_H } from './level.js';
import { T } from './tuning.js';

export function createCamera(viewW, viewH) {
  const c = {
    x: 0,
    y: 0,
    // How hard the screen is shaking, from 0 to 1. The post pass reads it too.
    shake: 0,
    placed: false,
    reset() {
      c.placed = false;
      c.shake = 0;
    },
    // Told of everything that happens in the game, to shake or lurch at what deserves it.
    event(e, game) {},
    follow(game, dt) {
      const p = game.player;
      const tx = Math.max(0, Math.min(PX_W - viewW, p.x + T.playerW / 2 - viewW / 2));
      const ty = Math.max(0, Math.min(PX_H - viewH, p.y + T.playerH / 2 - viewH * 0.55));
      const k = c.placed ? Math.min(1, 7 * dt) : 1;
      c.x += (tx - c.x) * k;
      c.y += (ty - c.y) * k;
      c.placed = true;
    },
    // The top-left corner of what is on screen, in whole level pixels.
    view() {
      return { x: Math.round(c.x), y: Math.round(c.y) };
    },
  };
  return c;
}
