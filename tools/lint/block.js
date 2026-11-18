// The made-up levels the block's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. Each is cut
// out of solid rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56. Not a check, which is
// why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY, HATCH } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

// Blocks planned on the floor, each two tiles square. `wrong` breaks one lesson: 'rock' plans a block with its lower
// row in the floor, where put right it stands on the floor; 'gate' plans one over a hatch; 'drain' over a drain;
// 'group' plans three at once for a player who has two, where put right it plans two; 'overlap' plans two that
// share a tile, where put right they stand side by side.
const blockRoom = (id, wrong = '') =>
  level(id, ({ fill, drain }) => {
    const at = wrong === 'rock' ? [30, 55] : [30, 54];
    if (wrong === 'gate') fill(31, 55, 31, 55, HATCH);
    if (wrong === 'drain') drain(31, 31, 55);
    const group = [at, [wrong === 'overlap' ? 31 : 32, at[1]]];
    if (wrong === 'group') group.push([34, at[1]]);
    return [{ kind: 'block', id: 'blocks', count: 2, plan: [group, [[40, 54]]] }];
  });

export const BLOCK_CASES = [
  { rule: 'every tile of a block planned is open air', holder: 'block', broke: 'a block planned with its lower row in the floor', says: /the block "blocks" plans a block at tile 30, 55, 2 tiles square, which is not all open air/, make: (b) => blockRoom('block-rock', b ? 'rock' : '') },
  { rule: 'every tile of a block planned is open air', holder: 'block', broke: 'a block planned over a hatch', says: /the block "blocks" plans a block at tile 30, 54, 2 tiles square, which is not all open air/, make: (b) => blockRoom('block-hatch', b ? 'gate' : '') },
  { rule: 'every tile of a block planned is open air', holder: 'block', broke: 'a block planned over a drain', says: /the block "blocks" plans a block at tile 30, 54, 2 tiles square, which is not all open air/, make: (b) => blockRoom('block-drain', b ? 'drain' : '') },
  { rule: 'a group of blocks planned at once is no bigger than the count the player has', holder: 'block', broke: 'three planned at once for a player with two', says: /the block "blocks" plans 3 blocks set at once in its group 1, and the player has 2/, make: (b) => blockRoom('block-group', b ? 'group' : '') },
  { rule: 'no two blocks of a group overlap', holder: 'block', broke: 'two planned a tile apart', says: /the block "blocks" plans blocks at tiles 30, 54 and 31, 54 in its group 1, which overlap/, make: (b) => blockRoom('block-overlap', b ? 'overlap' : '') },
];
