// A piece (src/levels/pieces/index.js): Catapult's throw. A shaft comes down into a cave onto a tipper standing on a ledge; it fills, tips west and throws across a chasm
// onto a landing slab two rows thick with a gap of `n` blocks in it, over the shaft to the hall; plugged, what lands runs west off the landing's end into a funnel the
// level puts there. The tipper throws once each time it fills: with water that is lost, `floor(what reaches it / need)` times, and what is under its need stays in it.
import { EMPTY } from '../grid.js';

export const CARD = {
  says: 'a tankful down a shaft into the tipper is thrown three times, about 175 of 360 a throw onto the landing and into the funnel at its west end; 150 to 160 stay in the bucket; the landing\'s gap open takes about a third',
  takes: { feed: 'a tank emptied in about ten seconds down a shaft over the bucket (a mouth one tile wide)', need: 360 },
  gives: { caught: [0.11, 0.21], open: [0.02, 0.07] },
  measured: '2026-12-02, the GPU, speed 4, tools/pieces/pour.mjs, in Catapult\'s rows drawn from pieces: the landing plugged 0.142 to 0.147 of what left the tank into the funnel and a jar of 6 by 3, its gap open 0.032 to 0.039; counted again 2026-12-05, 15 pours each way at that commit (757bd31) and on main turn about, as the card first said failed 1 pour in 10 at both: plugged 0.116 to 0.203 (median 0.144 and 0.145) and open 0.026 to 0.057, with 0.061 to 0.065 open and 0.171 to 0.191 plugged in landing runs; nothing moved, the first three pours were too few, and the card is widened to the count (plans/meantime.md part 2)',
  from: 'Catapult, Waterworks (Waterworks: fed by a stream smeared by three junctions it threw whenever it filled, and the catch ran 270 to 590; a tipper fed more than its jar wants hides every part upstream of it)',
};

// `cave` { x0, x1, y0, ledge }; `tipper` the part's fields ({ x, y, w, h, side, need }); `land` { y, gap, n }; `drain` the ledge's drain east of the tipper; `hall` the
// row the hall's ceiling is at, which the shaft under the gap goes down to.
export function draw(s, { cave, tipper, land, drain, hall, id = 'tipper1' }) {
  const cut = (x0, y0, x1, y1) => s.fill(x0, y0, x1, y1, EMPTY);
  cut(cave.x0, cave.y0, cave.x1, cave.ledge - 1);
  cut(cave.x0, cave.ledge, tipper.x - 1, land.y - 1);
  s.drain(drain.x0, drain.x1, cave.ledge);
  cut(land.gap, land.y, land.gap + land.n * 2 - 1, land.y + 1);
  cut(land.gap, land.y + 2, land.gap + land.n * 2 - 1, hall - 1);
  const blocks = [];
  for (let k = 0; k < land.n; k++) blocks.push([land.gap + 2 * k, land.y]);
  return {
    parts: [{ kind: 'tipper', id, ...tipper }],
    blocks,
    shut: [],
    in: { x: tipper.x, y: cave.y0, w: tipper.w },
    out: [{ x: land.gap - 2, y: land.y, w: 2 }],
    stands: [],
    rooms: [
      { name: 'the cave', x: cave.x0, y: cave.y0, w: cave.x1 - cave.x0 + 1, h: land.y - cave.y0 },
      { name: 'the gap\'s shaft', x: land.gap, y: land.y, w: land.n * 2, h: hall - land.y },
    ],
  };
}
