// A piece (src/levels/pieces/index.js): the way back up. A stair of ledges twelve rows apart in the rock beside the rooms, from the lowest room's door to the highest's, each
// door with a sill a tile high (level with the floor, a walk from the room went down the stair and the hole and onto the exit: tools/novice.mjs, first contact), and a hole in
// the lowest room's floor down to the hall, with a ledge in it and one in the hall under it. No water goes this way.
import { ROCK, EMPTY } from '../grid.js';

export const CARD = {
  says: 'a player in the hall comes back up to the lowest room and on to the highest, a flight a ledge, and down again; no water',
  takes: { rise: 'a ledge every 12 rows (a tank lifts 18)' },
  gives: {},
  measured: 'not poured: it holds no water; its check is the proof and the first-time player\'s tool',
  from: 'Cascade, Sluicegate, Deadweight, Waterworks, Catapult',
};

// `x0`, `x1` the stairwell's columns; `high` and `low` the rooms (`{ x0, floor }`) it joins, their doors on their west; `down` the hole's columns; `hall` the row the
// hall's ceiling is at.
export function draw(s, { x0, x1, high, low, down, hall, step = 12 }) {
  const cut = (a, b, c, d) => s.fill(a, b, c, d, EMPTY);
  cut(x0, high.floor - 6, x1, low.floor - 1);
  cut(x1 + 1, high.floor - 4, high.x0 - 1, high.floor - 2);
  cut(x1 + 1, low.floor - 4, low.x0 - 1, low.floor - 2);
  for (let row = low.floor - step, k = 0; row >= high.floor; row -= step, k++) s.fill(k % 2 ? x1 - 2 : x0, row, k % 2 ? x1 : x0 + 2, row, ROCK);
  if (down) {
    cut(down.x0, low.floor, down.x1, hall - 1);
    s.fill(down.x1 - 2, hall - 1, down.x1, hall - 1, ROCK);
    s.fill(down.x0 + 1, hall + 12, down.x1 - 1, hall + 12, ROCK);
  }
  return { parts: [], blocks: [], in: null, out: [], stands: [], rooms: [{ name: 'the stairs', x: x0, y: high.floor - 6, w: x1 - x0 + 1, h: low.floor - high.floor + 6 }] };
}
