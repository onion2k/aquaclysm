// The made-up levels the block is proved in, each a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/block.mjs, and served to the page by
// tools/kinds/lab.js for tools/kinds/block/liquid.mjs. None is a real level, and none is kept. The
// page loads this file, so it imports nothing a page cannot. A block is `BLOCK.tiles` tiles square, and
// every gap here that is meant for one is exactly that size, so a floor or a wall is that thick where it
// has such a gap.
//
//   block-room   an empty room, floor at the top of row 56, with a hatch, a drain and a ledge of
//                rock in it for a press to be refused on, and two blocks in hand.
//   block-gap    a shelf two tiles thick across the room with a gap two tiles wide in it, a tank over
//                the gap whose stream falls down a shaft of the gap's width and through it to a drain on
//                the floor, and a bucket at the shelf's right end. The shaft's left wall is shut, its
//                right wall has a door at the shelf's level. With one block in the gap the stream
//                stands on it and runs out of the door along the shelf, off its end and into the
//                bucket; with none it falls through to the drain and the bucket stays dry.
//   block-fork   a platform two tiles thick, a tank over its left end pouring onto it, and the floor
//                of the room (a basin) beyond each end, each with a drain further off that sends its water back to the tank. The stream runs right along the platform into the right basin. The
//                wall at the stream's left has a door one tile up, so with one block standing on the
//                platform in the stream's way the water stands behind it, goes out of the door and
//                falls into the left basin, and the right basin is fed no more.
import { sheet, maskOf, TILE, W, H, ROCK, HATCH, DRAINPIT } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

export const FLOOR = 56;
// The gap's first tile, its width and depth, the tank over it and the bucket at the shelf's end, in tiles.
export const GAP = { x: 44, y: 50, w: 2, h: 2 };
export const FEED = { x0: 41, y0: 36, x1: 48, y1: 44, o0: 44, o1: 45 };
export const BUCKET = { x: 50, y: 52, w: 8, h: 4 };
// The fork: the platform's top row and its ends, where the block stands, the tank, and the two basins, the room's floor to the
// left of the platform and to the right of it (tiles; the water that leaves an end of the platform is thrown some way).
export const FORK = {
  top: 46,
  x0: 14,
  x1: 34,
  dam: { x: 22, y: 44 },
  tank: { x0: 15, y0: 30, x1: 21, y1: 38, o0: 17, o1: 18 },
  left: { x0: 7, x1: 13, y0: 48 },
  right: { x0: 35, x1: 45, y0: 48 },
  // Where each basin's water is let out, so that the stream goes on: a drain in the floor far from the platform's end.
  drains: [[2, 5], [50, 58]],
};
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
    const parts = [{ kind: 'block', id: 'blocks', count: 2, plan: [[[20, 54], [22, 54]], [[26, 54]]] }];
    return { tiles, base: maskOf(tiles), start: { x: 3 * TILE, y: FLOOR * TILE - T.playerH }, parts, ...plain };
  },
};

export const gap = {
  id: 'block-gap',
  name: 'Block gap',
  build() {
    const { tiles, fill, tank, drain } = shell();
    // The shelf, two tiles thick, with the gap in it, the shaft over the gap up to the tank's floor (its left wall
    // shut, its right wall open in the row just over the shelf), and the drain under the gap.
    fill(2, GAP.y, GAP.x - 1, GAP.y + GAP.h - 1, ROCK);
    fill(GAP.x + GAP.w, GAP.y, BUCKET.x, GAP.y + GAP.h - 1, ROCK);
    fill(GAP.x - 1, FEED.y1 + 1, GAP.x - 1, GAP.y - 1, ROCK);
    fill(GAP.x + GAP.w, FEED.y1 + 1, GAP.x + GAP.w, GAP.y - 2, ROCK);
    drain(GAP.x - 1, GAP.x + GAP.w, FLOOR);
    const feed = tank(FEED.x0, FEED.y0, FEED.x1, FEED.y1, FEED.o0, FEED.o1);
    const parts = [
      tap,
      { kind: 'tank', id: 'feed', from: 'tap', ...feed },
      { kind: 'bucket', id: 'bucket', ...BUCKET, drop: 4, need: 300 },
      { kind: 'block', id: 'blocks', count: 1, plan: [[[GAP.x, GAP.y]]] },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 20 * TILE, y: FLOOR * TILE - T.playerH }, parts, ...plain };
  },
};

export const fork = {
  id: 'block-fork',
  name: 'Block fork',
  build() {
    const { tiles, fill, tank, drain } = shell();
    const t = FORK.tank;
    for (const [x0, x1] of FORK.drains) drain(x0, x1, FLOOR);
    // The platform, two tiles thick, on a pillar at each end that is also a basin's inner wall.
    fill(FORK.x0, FORK.top, FORK.x1, FORK.top + 1, ROCK);
    fill(FORK.x0, FORK.top + 2, FORK.x0, FLOOR - 1, ROCK);
    fill(FORK.x1, FORK.top + 2, FORK.x1, FLOOR - 1, ROCK);
    // The wall at the stream's left, from the tank's floor down to the platform, with a door one tile up.
    fill(t.o0 - 1, t.y1 + 1, t.o0 - 1, FORK.top - 1, ROCK);
    fill(t.o0 - 1, FORK.top - 2, t.o0 - 1, FORK.top - 2, 0);
    const feed = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
    const parts = [
      tap,
      { kind: 'tank', id: 'feed', from: 'tap', ...feed },
      { kind: 'block', id: 'blocks', count: 1, plan: [[[FORK.dam.x, FORK.dam.y]]] },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: FLOOR * TILE - T.playerH }, parts, ...plain };
  },
};

export const LABS = [room, gap, fork];
