// Where a level is open to the sky, and how much daylight there is at a place in it. A level's
// `sky` is a list of boxes in tiles, `{ x, y, w, h, light }`, eight at most: inside one it is day,
// outside every one it is the cave, lit by its lamps, and the daylight eases off over `DAY.dusk`
// pixels beyond a box's edge, so a wall round a sunny chamber is sunlit and a doorway lets a
// little in. `light` is how much day a box has, from 0 to 1 (1 if it does not say), and is what a
// mechanic would move. It is the picture's alone: the game, its rules and the proof never read it.
// The drawing asks which world a tile is painted in, and the post pass asks what to light by.
// Without this file every level is the cave it always was.
import { TILE } from './levels/grid.js';

export const DAY = {
  // How far beyond a box's edge the daylight reaches before it is gone, in pixels.
  dusk: 24,
};
// As many boxes as the post pass is handed.
export const MAX_SKY = 8;

// A level's boxes in level pixels, `{ x, y, w, h, light }`, worked out once for each level.
const boxes = new WeakMap();
export function skyOf(level) {
  let got = boxes.get(level);
  if (!got) {
    got = (level.sky ?? []).slice(0, MAX_SKY).map((b) => ({ x: b.x * TILE, y: b.y * TILE, w: b.w * TILE, h: b.h * TILE, light: Math.max(0, Math.min(1, b.light ?? 1)) }));
    boxes.set(level, got);
  }
  return got;
}

// How much day one box gives a place: all of its light inside, easing to none `dusk` pixels out.
// The post pass says the same in its light shader, and the two must agree.
function from(box, px, py) {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.w));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.h));
  const k = Math.min(1, Math.hypot(dx, dy) / DAY.dusk);
  return box.light * (1 - k * k * (3 - 2 * k));
}

// The daylight at a place in the level, in level pixels: from 0, the cave, to 1, full day.
export function daylightAt(level, px, py) {
  let day = 0;
  for (const box of skyOf(level)) day = Math.max(day, from(box, px, py));
  return day;
}

// Whether a tile is painted as the sunny world is: more day than cave at its middle.
export const sunny = (level, tx, ty) => daylightAt(level, tx * TILE + TILE / 2, ty * TILE + TILE / 2) > 0.5;

// How much of a view is in daylight, from 0 to 1: the mean over a coarse grid of places in it.
// What is the whole screen's in the post pass (its glow, the water's body) is blended by this.
export function daylightIn(level, x, y, w, h) {
  if (!skyOf(level).length) return 0;
  let sum = 0;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) sum += daylightAt(level, x + ((i + 0.5) * w) / 8, y + ((j + 0.5) * h) / 5);
  return sum / 40;
}
