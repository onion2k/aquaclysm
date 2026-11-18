// The made-up level a level of another size is proved in: 64 tiles across and 180 down, the shape
// the plan's tall levels will have, and the one a ghost's ten bits of y and a liquid made for 180 by 64 get wrong. It is
// a registry entry `{ id, name, build() }` as src/levels/index.js has them: imported in Node by tools/tall.mjs and
// served to the page by tools/kinds/lab.js for tools/tall/liquid.mjs. It is no real level and none is kept. The
// page loads this file, so it imports nothing a page cannot.
//
// Two shafts side by side from the top to the foot, a wall between them. In the left one a tank hangs at the top, its
// plug opened by the lamp "tap" (a check sets its `out`), and what it pours falls a hundred and fifty tiles to a floor of
// grate over a drain, past a well that counts it a little above the grate. In the right one a stair of ledges, each a fall of
// twenty-six tiles to the next, goes down from the ledge the player starts on to the floor and the exit at the foot: the
// proof's flights are under three seconds, so a tall level wants a place to rest at least that often. In the last row of
// tiles, in a niche cut into the floor, is a field of ice, to be stamped there.
import { sheet, maskOf, TILE, ROCK, METAL, EMPTY, sizeOf } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

export const SIZE = sizeOf(64, 180);
// Where things are, in tiles.
export const TALL = {
  tank: { x: 15, y: 9, w: 10, h: 11 },
  // The well is a box over the grate where the stream comes down, so it is counted at the foot of the level, below row 64.
  well: { x: 16, y: 164, w: 9, h: 8 },
  drain: { x0: 3, x1: 26, y: 172 },
  // The ledges of the stair, from the top: each reaches under the end of the one above, on the far side from where it ends.
  ledges: [
    { x0: 28, x1: 46, y: 22 },
    { x0: 44, x1: 61, y: 48 },
    { x0: 28, x1: 46, y: 74 },
    { x0: 44, x1: 61, y: 100 },
    { x0: 28, x1: 46, y: 126 },
    { x0: 44, x1: 61, y: 152 },
  ],
  floe: { x: 40, y: 179, w: 4, h: 1 },
  exit: { x: 36, y: 167, w: 3, h: 5 },
};

export const tall = {
  id: 'tall',
  name: 'Tall',
  build() {
    const { tiles, fill, tank, drain, size } = sheet(64, 180);
    fill(0, 0, 63, 179, ROCK);
    fill(2, 2, 61, 171, EMPTY);
    // A niche in the very last row of the level, which a field of ice is laid in.
    fill(TALL.floe.x, 178, TALL.floe.x + TALL.floe.w - 1, 179, EMPTY);
    fill(27, 2, 27, 171, ROCK);
    for (const l of TALL.ledges) fill(l.x0, l.y, l.x1, l.y + 1, ROCK);
    const held = tank(14, 8, 25, 20, 19, 20);
    drain(TALL.drain.x0, TALL.drain.x1, TALL.drain.y);
    const parts = [
      { kind: 'lamp', id: 'tap', x: 40 * TILE, y: 12 * TILE },
      { kind: 'tank', id: 'tank', from: 'tap', ...held },
      { kind: 'well', id: 'well', ...TALL.well },
      { kind: 'ice', id: 'floe', ...TALL.floe },
      { kind: 'exit', id: 'exit', x: TALL.exit.x * TILE, y: TALL.exit.y * TILE, w: TALL.exit.w * TILE, h: TALL.exit.h * TILE },
    ];
    return { tiles, size, base: maskOf(tiles, size.w, size.h), start: { x: 30 * TILE, y: TALL.ledges[0].y * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
  },
};

export default tall;
