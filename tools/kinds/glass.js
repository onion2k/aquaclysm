// A made-up level for tools/lens.mjs, never a real one: a room with panes of glass and runs of
// grate where level one has none, and none where level one has its own, so that a map of what lets
// light through made from the wrong level is seen to be wrong. It is a registry entry, served to the
// page by tools/kinds/lab.js; it is not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, GLASS, GRATE } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

export function build() {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 30, 170, 55, 0);
  // A pane of glass every twenty tiles, and a grate floor between every other two.
  for (let x = 10; x < 170; x += 20) fill(x, 32, x, 50, GLASS);
  for (let x = 20; x < 170; x += 40) fill(x, 52, x + 6, 52, GRATE);
  return { tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts: [{ kind: 'exit', id: 'exit', x: 160 * TILE, y: 50 * TILE, w: 24, h: 40 }], stages: [], medals: [], splits: [] };
}

export default { id: 'glass', name: 'Glass, made up', build };
