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

// Blocks planned in a gap in the floor, one tile wide, three in from a ledge. `wrong` breaks one
// lesson: 'rock' plans a block inside the floor, where a press is refused, where put right it is in
// the air over it; 'gate' plans it where a hatch stands; 'drain' on a drain; 'group' plans three blocks
// at once for a player who has two, where put right it plans two.
const blockRoom = (id, wrong = '') =>
  level(id, ({ fill, drain }) => {
    let at = [30, 55];
    if (wrong === 'rock') at = [30, 56];
    if (wrong === 'gate') {
      fill(30, 55, 30, 55, HATCH);
    }
    if (wrong === 'drain') drain(30, 30, 55);
    const group = wrong === 'group' ? [at, [at[0] + 1, at[1]], [at[0] + 2, at[1]]] : [at, [at[0] + 1, at[1]]];
    return [{ kind: 'block', id: 'blocks', count: 2, plan: [group, [[40, 55]]] }];
  });

export const BLOCK_CASES = [
  { rule: 'every tile a block is planned in is open air', holder: 'block', broke: 'a block planned in the floor', says: /the block "blocks" plans a block at tile 30, 56, which is not open air/, make: (b) => blockRoom('block-rock', b ? 'rock' : '') },
  { rule: 'every tile a block is planned in is open air', holder: 'block', broke: 'a block planned where a hatch stands', says: /the block "blocks" plans a block at tile 30, 55, which is not open air/, make: (b) => blockRoom('block-hatch', b ? 'gate' : '') },
  { rule: 'every tile a block is planned in is open air', holder: 'block', broke: 'a block planned on a drain', says: /the block "blocks" plans a block at tile 30, 55, which is not open air/, make: (b) => blockRoom('block-drain', b ? 'drain' : '') },
  { rule: 'a group of blocks planned at once is no bigger than the count the player has', holder: 'block', broke: 'three planned at once for a player with two', says: /the block "blocks" plans 3 blocks set at once in its group 1, and the player has 2/, make: (b) => blockRoom('block-group', b ? 'group' : '') },
];
