// Where a crate can go, for the lints of the kinds that are about a crate and a place it is to be
// left (the crate's and the treadle's). It is no kind of part, so `src/parts/index.js` does not list
// it: what two kinds share is in a file of its own, as `liquids.js` and `icefield.js` are, so that
// neither imports the other. It only reads the level, as a lint does.
import { CELL, CPT, SOLID_WATER, SOLID_PLAYER, DRAIN, levelSize } from '../levels/grid.js';

// A crate is twelve pixels by eight: six cells by four.
const BW = 6;
const BH = 4;
const WALL = SOLID_WATER | SOLID_PLAYER;

// The crates of a level that are no lower than a plate's top: a crate lower than the plate is not
// one that comes to it by being shoved or floated along, and the rule asks of those at its height
// or above.
export const cratesFor = (level, plate) => level.parts.filter((p) => p.kind === 'crate' && p.y + 8 <= plate.y * CELL * CPT);

// Whether one of `crates` can come to rest on a plate (`{ x, y, w }` in tiles) with only the
// level's own walls in the way: it goes left and right as it is shoved, down as it falls, and up as
// water floats it, so the crate's box is moved a cell at a time any way through cells that stop
// neither the water nor the player, and the plate is reached where the box's foot comes to the
// plate's top over the plate's columns.
export function comes(level, look, plate, crates = cratesFor(level, plate)) {
  if (!crates.length) return false;
  const { gw: w, gh: h } = levelSize(level);
  // A running sum of the walls, so a box is asked in four reads.
  const row = w + 1;
  const sum = new Int32Array(row * (h + 1));
  for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) sum[(cy + 1) * row + cx + 1] = sum[cy * row + cx + 1] + sum[(cy + 1) * row + cx] - sum[cy * row + cx] + (look.mask(cx, cy) & WALL ? 1 : 0);
  const clear = (x, y) => x >= 0 && y >= 0 && x + BW <= w && y + BH <= h && sum[(y + BH) * row + x + BW] - sum[y * row + x + BW] - sum[(y + BH) * row + x] + sum[y * row + x] === 0;
  const seen = new Uint8Array(w * h);
  const queue = [];
  for (const c of crates) {
    const x = Math.round(c.x / CELL);
    const y = Math.round(c.y / CELL);
    if (clear(x, y) && !seen[y * w + x]) {
      seen[y * w + x] = 1;
      queue.push(y * w + x);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const x = i % w;
    const y = (i - x) / w;
    const foot = y + BH;
    if (foot >= plate.y * CPT && foot <= (plate.y + 1) * CPT && x < (plate.x + plate.w) * CPT && x + BW > plate.x * CPT) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!clear(nx, ny) || seen[ny * w + nx]) continue;
      seen[ny * w + nx] = 1;
      queue.push(ny * w + nx);
    }
  }
  return false;
}

// How far a wall that stops a crate along the floor is from either end of a plate, in cells, the
// nearer of the two, or Infinity for none: a wall is a cell that stops the player or the water in
// any of the four rows a crate standing on the floor is tall, and the floor line is the plate's top.
export function wallBeside(level, look, plate) {
  const { gw } = levelSize(level);
  const solid = (cx) => {
    for (let cy = plate.y * CPT - BH; cy < plate.y * CPT; cy++) if (cx < 0 || cx >= gw || look.mask(cx, cy) & WALL) return true;
    return false;
  };
  let left = 0;
  while (!solid(plate.x * CPT - 1 - left) && left < 200) left++;
  let right = 0;
  while (!solid((plate.x + plate.w) * CPT + right) && right < 200) right++;
  return Math.min(left, right);
}

// Whether the level has any drain in it, which is where its water leaves by.
export const drains = (level) => level.base.some((c) => c & DRAIN);

// How near a wall must be to a plate's end for a crate stopped by it to lie on the plate: a crate is
// six cells wide, and it must have a cell of itself over the plate.
export const HOLDS = BW - 1;
