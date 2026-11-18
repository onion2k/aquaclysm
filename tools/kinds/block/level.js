// The made-up levels the block is proved in, each a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/block.mjs, and served to the page by
// tools/kinds/lab.js for tools/kinds/block/liquid.mjs. None is a real level, and none is kept. The
// page loads this file, so it imports nothing a page cannot.
//
//   block-room   an empty room, floor at the top of row 56, with a hatch, a drain and a ledge of
//                rock in it for a press to be refused on, and two blocks in hand.
//   block-gap    a shelf across the room with a gap two tiles wide in it, a tank over the gap whose
//                stream falls down a shaft of the gap's width and through it to a drain on the floor,
//                and a bucket at the shelf's right end. The shaft's left wall is shut, its right wall
//                has a door at the shelf's level. With blocks in the gap the stream stands on them and
//                runs out of the door along the shelf, off its end and into the bucket; with none it
//                falls through to the drain and the bucket stays dry.
import { sheet, maskOf, TILE, W, H, ROCK, HATCH, DRAINPIT } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

export const FLOOR = 56;
// The gap's first tile, its width, the shelf's row, the tank over it and the bucket at the shelf's end, in tiles. The gap is two
// tiles wide because the player is ten pixels across, and stands in it to set a block in each half.
export const GAP = { x: 44, w: 2, y: 50 };
export const FEED = { x0: 41, y0: 36, x1: 48, y1: 44, o0: 44, o1: 45 };
export const BUCKET = { x: 50, y: 51, w: 8, h: 5 };
// What the room's refusals are laid on, as the tile each is in.
export const REFUSE = { hatch: { x: 30, y: 55 }, pit: { x: 36, y: 55 } };

// A room 58 tiles wide, its floor the top of row 56, walled on every side.
function shell() {
  const s = sheet();
  s.fill(0, 0, W - 1, 1, ROCK);
  s.fill(0, FLOOR, W - 1, H - 1, ROCK);
  s.fill(0, 0, 1, H - 1, ROCK);
  s.fill(60, 0, W - 1, H - 1, ROCK);
  return s;
}
const plain = { stages: [], medals: [], splits: [] };
// A lamp that does nothing, for a tank to be wired from: a check sets its `out` to throw it.
const tap = { kind: 'lamp', id: 'tap', x: 40 * TILE, y: 30 * TILE };

export const room = {
  id: 'block-room',
  name: 'Block room',
  build() {
    const { tiles, fill } = shell();
    fill(REFUSE.hatch.x, REFUSE.hatch.y, REFUSE.hatch.x, REFUSE.hatch.y, HATCH);
    fill(REFUSE.pit.x, REFUSE.pit.y, REFUSE.pit.x, REFUSE.pit.y, DRAINPIT);
    // A ledge of rock, a tile thick, for the player to be put in or beside.
    fill(40, 50, 44, 50, ROCK);
    const parts = [{ kind: 'block', id: 'blocks', count: 2, plan: [[[20, 55], [21, 55]], [[26, 55]]] }];
    return { tiles, base: maskOf(tiles), start: { x: 3 * TILE, y: FLOOR * TILE - T.playerH }, parts, ...plain };
  },
};

export const gap = {
  id: 'block-gap',
  name: 'Block gap',
  build() {
    const { tiles, fill, tank, drain } = shell();
    // The shelf, with the gap in it, the shaft over the gap up to the tank's floor (its left wall shut, its right
    // wall open in the row just over the shelf), and the drain under the gap.
    fill(2, GAP.y, GAP.x - 1, GAP.y, ROCK);
    fill(GAP.x + GAP.w, GAP.y, BUCKET.x, GAP.y, ROCK);
    fill(GAP.x - 1, FEED.y1 + 1, GAP.x - 1, GAP.y - 1, ROCK);
    fill(GAP.x + GAP.w, FEED.y1 + 1, GAP.x + GAP.w, GAP.y - 2, ROCK);
    drain(GAP.x - 1, GAP.x + GAP.w, FLOOR);
    const feed = tank(FEED.x0, FEED.y0, FEED.x1, FEED.y1, FEED.o0, FEED.o1);
    const parts = [
      tap,
      { kind: 'tank', id: 'feed', from: 'tap', ...feed },
      { kind: 'bucket', id: 'bucket', ...BUCKET, drop: 4, need: 300 },
      { kind: 'block', id: 'blocks', count: 2, plan: [[[GAP.x, GAP.y], [GAP.x + 1, GAP.y]]] },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 20 * TILE, y: FLOOR * TILE - T.playerH }, parts, ...plain };
  },
};

export const LABS = [room, gap];
