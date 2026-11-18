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
//   block-fork   a fork of two gaps: a shelf two tiles thick with two block-sized gaps in it, A then B, each
//                over a chamber of its own with a drain in its floor, and a wall at its far end. A tall
//                tank over A pours down a shaft of the gap's width (its left wall shut, its right wall open
//                just over the shelf). With no block everything goes down A and B is fed nothing; with one
//                block plugging A the stream stands on it, runs out of the door along the shelf and goes
//                down B.
import { sheet, maskOf, TILE, W, H, ROCK, HATCH, DRAINPIT } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

export const FLOOR = 56;
// The gap's first tile, its width and depth, the tank over it and the bucket at the shelf's end, in tiles.
export const GAP = { x: 44, y: 50, w: 2, h: 2 };
export const FEED = { x0: 41, y0: 36, x1: 48, y1: 44, o0: 44, o1: 45 };
export const BUCKET = { x: 50, y: 52, w: 8, h: 4 };
// The fork: the shelf's top row, its two gaps (first tile of each; both two wide), the tank over its left end, and the two chambers
// under it (their insides, in tiles, from the shelf's underside down to the floor), each sealed but for its gap and its drain.
export const FORK = {
  top: 40,
  x0: 25,
  x1: 46,
  a: { x: 28, y: 40 },
  b: { x: 40, y: 40 },
  tank: { x0: 25, y0: 3, x1: 33, y1: 32, o0: 28, o1: 29 },
  chamberA: { x0: 26, x1: 35, y0: 42 },
  chamberB: { x0: 37, x1: 45, y0: 42 },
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
    // The shelf, two tiles thick, with a gap two tiles wide for a block at A and at B, and a wall at its far end.
    fill(FORK.x0, FORK.top, FORK.x1, FORK.top + 1, ROCK);
    for (const g of [FORK.a, FORK.b]) fill(g.x, g.y, g.x + 1, g.y + 1, 0);
    fill(FORK.x1 + 1, FORK.top - 8, FORK.x1 + 1, FORK.top + 1, ROCK);
    // The shaft under the tank, as wide as A: its left wall shut, its right wall open in the row just over the shelf.
    fill(t.o0 - 1, t.y1 + 1, t.o0 - 1, FORK.top - 1, ROCK);
    fill(t.o1 + 1, t.y1 + 1, t.o1 + 1, FORK.top - 2, ROCK);
    // The chambers under it: a wall at each side and between them, down to the floor.
    for (const x of [FORK.chamberA.x0 - 1, FORK.chamberA.x1 + 1, FORK.chamberB.x1 + 1]) fill(x, FORK.top + 2, x, FLOOR - 1, ROCK);
    // A drain in each chamber's floor sends what falls into it back to the tank, so that the stream goes on for as long as is looked at.
    for (const c of [FORK.chamberA, FORK.chamberB]) drain(c.x0 + 1, c.x1 - 1, FLOOR);
    const feed = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
    const parts = [tap, { kind: 'tank', id: 'feed', from: 'tap', ...feed }, { kind: 'block', id: 'blocks', count: 1, plan: [[[FORK.a.x, FORK.a.y]]] }];
    return { tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: FLOOR * TILE - T.playerH }, parts, ...plain };
  },
};

export const LABS = [room, gap, fork];
