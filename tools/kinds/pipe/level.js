// The made-up levels the pipe is proved in, each a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/pipe.mjs, and served to the page by
// tools/kinds/lab.js for tools/kinds/pipe/liquid.mjs. None is a real level, and none is kept. The
// page loads this file, so it imports nothing a page cannot.
//
//   pipe-lift   a tank at the bottom pours into a pipe's mouth in a sump on the floor, and the pipe
//               runs up the room to a spout at the top that pours into a basin, the place a second
//               tank would have. The page's address may say `pump=1` (the pipe is pumped by the lamp
//               "crank", which a check turns by setting its `out`), `rate=N` (its rate), and
//               `drain=1` (the basin's floor is a drain, so what the spout pours goes back)
//   pipe-pair   two tanks over two mouths side by side, a wall between them, each pipe to a basin
//               of its own; a wall between the sumps from the tanks down, and the basins' walls
//               higher than the spouts
import { sheet, maskOf, TILE, W, H, ROCK, METAL } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

// What the page's address says, in the browser; the fallback in Node.
const asked = (name, fallback) => {
  const v = globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null;
  return v === null ? fallback : Number(v);
};

// A room 58 tiles wide, its floor the top of row 56, walled on every side.
const shell = () => {
  const s = sheet();
  s.fill(0, 0, W - 1, 1, ROCK);
  s.fill(0, 56, W - 1, H - 1, ROCK);
  s.fill(0, 0, 1, H - 1, ROCK);
  s.fill(60, 0, W - 1, H - 1, ROCK);
  return s;
};
const plain = { stages: [], medals: [], splits: [] };
// Lamps that do nothing, for parts to be wired from: a check sets an `out` to throw one.
const lamp = (id, x) => ({ kind: 'lamp', id, x: x * TILE, y: 30 * TILE });
// The player stands well clear of the water, on the floor at the right.
const start = { x: 52 * TILE, y: 56 * TILE - T.playerH };

// A sump on the floor, `x0` to `x1` inside, walled up to row 51: the mouth is its floor row.
function sump(fill, x0, x1) {
  fill(x0 - 1, 51, x0 - 1, 55, METAL);
  fill(x1 + 1, 51, x1 + 1, 55, METAL);
  return { x: x0, y: 55, w: x1 - x0 + 1, h: 1 };
}
// A basin walled with metal, its inside `x0` to `x1` and `y0` to `y1`, its floor the row under, its
// walls standing up to row `top`.
function basin(fill, x0, y0, x1, y1, top = y0) {
  fill(x0 - 1, top, x0 - 1, y1 + 1, METAL);
  fill(x1 + 1, top, x1 + 1, y1 + 1, METAL);
  fill(x0, y1 + 1, x1, y1 + 1, METAL);
  return { x0, y0, x1, y1 };
}

// Where things are in pipe-lift, in tiles: the tank's inside, the sump, the spout and the basin, and the
// row its walls stand up to (`rim`). They stand over the spout, as pipe-pair's do: with them only as high
// as the basin (row 12), the tank's whole pour let out of the spout at once threw four to nineteen
// particles over a rim in most runs, on either side, and they lay on the room's floor for good, in
// clumps too thick to dry.
export const LIFT = { tank: { x: 5, y: 39, w: 11, h: 11 }, mouth: { x: 7, y: 55, w: 6, h: 1 }, spout: { x: 33, y: 8, to: 'down' }, basin: { x0: 28, y0: 12, x1: 39, y1: 25 }, rim: 5 };

export const lift = {
  id: 'pipe-lift',
  name: 'Pipe lift',
  build() {
    const { tiles, fill, tank, drain } = shell();
    const a = tank(4, 38, 16, 50, 9, 10);
    const mouth = sump(fill, 7, 12);
    const b = basin(fill, LIFT.basin.x0, LIFT.basin.y0, LIFT.basin.x1, LIFT.basin.y1, LIFT.rim);
    if (asked('drain', 0)) drain(b.x0, b.x1, b.y1);
    const pumped = asked('pump', 0) ? { pump: 'crank' } : {};
    const rate = asked('rate', 0) ? { rate: asked('rate', 0) } : {};
    const parts = [
      lamp('tap', 20),
      lamp('crank', 24),
      { kind: 'tank', id: 'tank', from: 'tap', ...a },
      { kind: 'pipe', id: 'pipe', mouth, spout: { ...LIFT.spout }, path: [{ x: 22, y: 55 }, { x: 22, y: 8 }], ...pumped, ...rate },
    ];
    return { tiles, base: maskOf(tiles), start, parts, ...plain };
  },
};

// Where things are in pipe-pair: each tank's inside, and each basin.
export const PAIR = {
  tanks: [
    { x: 5, y: 39, w: 6, h: 11 },
    { x: 14, y: 39, w: 6, h: 11 },
  ],
  basins: [
    { x0: 26, y0: 14, x1: 33, y1: 25 },
    { x0: 38, y0: 14, x1: 45, y1: 25 },
  ],
};

export const pair = {
  id: 'pipe-pair',
  name: 'Pipe pair',
  build() {
    const { tiles, fill, tank } = shell();
    const t1 = tank(4, 38, 11, 50, 7, 8);
    const t2 = tank(13, 38, 20, 50, 16, 17);
    // Two sumps side by side, a wall between them from the tanks' floors down, so that nothing
    // splashed off it can cross.
    const m1 = sump(fill, 5, 10);
    fill(11, 38, 12, 55, METAL);
    const m2 = { x: 13, y: 55, w: 6, h: 1 };
    fill(19, 51, 19, 55, METAL);
    // Their walls stand over the spouts, so that a splash out of one cannot land in the other.
    for (const b of PAIR.basins) basin(fill, b.x0, b.y0, b.x1, b.y1, 5);
    const parts = [
      lamp('tap', 24),
      { kind: 'tank', id: 'tank1', from: 'tap', ...t1 },
      { kind: 'tank', id: 'tank2', from: 'tap', ...t2 },
      { kind: 'pipe', id: 'pipe1', mouth: m1, spout: { x: 29, y: 10, to: 'down' }, path: [{ x: 23, y: 55 }, { x: 23, y: 10 }] },
      { kind: 'pipe', id: 'pipe2', mouth: m2, spout: { x: 41, y: 9, to: 'down' }, path: [{ x: 24, y: 55 }, { x: 24, y: 9 }] },
    ];
    return { tiles, base: maskOf(tiles), start, parts, ...plain };
  },
};

export const LABS = [lift, pair];
export default LABS;
