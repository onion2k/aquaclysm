// What gives light this frame, for the post pass to light the picture with. A light is eight
// floats: x, y, radius, strength, red, green, blue, and one spare. Positions are level pixels.
import { T } from './tuning.js';

export const MAX_LIGHTS = 24;
export const LIGHT_FLOATS = 8;

// Fills `out` (a Float32Array of MAX_LIGHTS * LIGHT_FLOATS) and returns how many lights it wrote.
export function collectLights(game, fx, out) {
  let n = 0;
  const put = (x, y, radius, strength, r, g, b) => {
    if (n >= MAX_LIGHTS) return;
    out.set([x, y, radius, strength, r, g, b, 0], n++ * LIGHT_FLOATS);
  };
  const p = game.player;
  put(p.x + T.playerW / 2, p.y + T.playerH / 2, 46, 0.55, 1, 0.95, 0.85);
  if (p.thrusting) put(p.x + T.playerW / 2, p.y + T.playerH + 4, 60, 1.2 + 0.2 * Math.sin(game.time * 50), 1, 0.6, 0.25);
  for (const v of game.valves) put(v.x + v.w / 2, v.y + v.h / 2, 34, 0.9, v.open ? 0.5 : 1, v.open ? 1 : 0.25, 0.3);
  const e = game.level.exit;
  put(e.x + e.w / 2, e.y + e.h / 2, 70, 1, 0.5, 1, 0.5);
  return n;
}
