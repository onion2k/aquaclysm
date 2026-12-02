// A piece (src/levels/pieces/index.js): the stepped funnel over a glass jar, its throat a grate two tiles wide, the jar the `pit` a scored level is scored by. Every bonus
// level has one. The jar stands on the floor at row `floor`; its lower `h - 1` rows are the vessel (the top row is film's, not the player's to lose).
import { TILE, GLASS, GRATE, METAL, EMPTY } from '../grid.js';

export const CARD = {
  says: 'a stream two tiles wide falling into the throat from straight over it is caught: the vessel holds what a box of its size holds at rest',
  takes: { width: [1, 2], over: 'the throat, within a tile' },
  gives: { caught: [0.97, 1.0] },
  measured: '2026-12-02, the GPU, speed 4, tools/pieces/pour.mjs: 0.993, 0.993, 0.995 of what left the tank, a jar 13 by 9 under a two-wide stream falling 36 rows',
  from: 'Cascade (3,430 to 3,439 of 3,744 in the jar, 13 to 20 in the funnel); every bonus level after it',
};

// `throat` is the west tile of the throat; `floor` the row the jar stands on; `w` by `h` the jar's inside, `steps` the funnel's; `id` the pit's.
export function draw(s, { throat, floor, w = 13, h = 9, steps = 6, west = 6, id = 'vessel' }) {
  const cut = (x0, y0, x1, y1) => s.fill(x0, y0, x1, y1, EMPTY);
  const j = { x: throat - west, y: floor - h - 1, w, h };
  s.fill(j.x - 1, j.y - 1, j.x + j.w, j.y + j.h, GLASS);
  cut(j.x, j.y, j.x + j.w - 1, j.y + j.h - 1);
  s.fill(throat, j.y - 1, throat + 1, j.y - 1, GRATE);
  const top = j.y - 1 - steps;
  s.fill(j.x - 1, top, j.x + j.w, j.y - 2, METAL);
  for (let k = 0; k < steps; k++) cut(throat - (steps - 1 - k), top + k, throat + 1 + (steps - 1 - k), top + k);
  return {
    parts: [{ kind: 'pit', id, x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 }],
    blocks: [],
    in: { x: throat, y: top, w: 2 },
    out: [],
    stands: [],
    rooms: [
      { name: 'vessel', x: j.x, y: j.y, w: j.w, h: j.h },
      { name: 'funnel', x: throat - steps, y: top, w: 2 * steps + 2, h: j.y - top },
    ],
    jar: j,
    top,
  };
}
