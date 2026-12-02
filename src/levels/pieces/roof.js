// A piece (src/levels/pieces/index.js): Downpour's roof. A tank's mouth some tiles wide pours down an open cavern beside a wall of rock flush against the fall's far side;
// a roof of blocks set side by side in the air under the mouth sends the water off its open end as one jet, which crosses the cavern to the far wall, where the level puts
// a funnel against that wall. A block in open air under a long fall is a spray, not a split; the wall beside the fall is what makes it go one way (Downpour: one block 0.49
// without the wall and 1.00 with it), and a funnel a few tiles out from the far wall took 0.25 where one against it took 0.96 to 1.00.
import { EMPTY } from '../grid.js';

export const CARD = {
  says: 'a roof of blocks under a mouth beside a wall throws the whole fall off its open end to the far wall and down it into a funnel against that wall; with no block the fall goes straight down and is lost',
  takes: { mouth: '6 wide, the roof 10 rows under it, a wall flush on its east, the funnel against the far (west) wall about 30 tiles off', stand: 'a walkway three rows under the roof (`standing.walkway`): with none, no block is a hop a person can count on' },
  gives: { through: [0.78, 0.9], open: [0, 0.02] },
  measured: '2026-12-02, the GPU, speed 4, tools/pieces/pour.mjs, in a rig of Downpour\'s columns and a fall as long (the funnel\'s top 53 rows under the roof): three blocks 0.801 to 0.851 of what left the tank into the funnel and jar, none 0.000. With the funnel 29 rows under the roof it was 0.681 (the jet had not crossed). Downpour itself, with its gallery, door and stairs, catches about 0.92: the rest of a cavern moves the number',
  from: 'Downpour, Twinfall',
};

// `mouth` { x0, x1 } the tank's mouth's columns, `row` the roof's top row, `cave` { x0, y0, y1 } the cavern from its west wall to the mouth's east edge (the wall beyond is
// the level's rock).
export function draw(s, { mouth, row, cave }) {
  s.fill(cave.x0, cave.y0, mouth.x1, cave.y1, EMPTY);
  const blocks = [];
  for (let x = mouth.x0; x + 1 <= mouth.x1; x += 2) blocks.push([x, row]);
  return {
    parts: [],
    blocks,
    shut: [],
    in: { x: mouth.x0, y: cave.y0, w: mouth.x1 - mouth.x0 + 1 },
    out: [{ x: cave.x0, y: cave.y1, w: 2 }],
    stands: [],
    rooms: [{ name: 'the cavern', x: cave.x0, y: cave.y0, w: mouth.x1 - cave.x0 + 1, h: cave.y1 - cave.y0 + 1 }],
  };
}
