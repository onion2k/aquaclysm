// A made-up room to look at the three liquids in, for tools/look.mjs (`--lab tools/mixing/look.js`): not a check, and no
// real level. Three basins side by side under three tanks opened by the lamp `tap` (look.mjs: `--do "g.byId.tap.out = 1"`): yellow on the left; yellow and water
// together over the one in the middle, where they meet and turn green; and green, poured as green, on the right. Lamps hang over each
// basin, so that what the liquid gives of its own light shows in the cave. The page's address may say `sky=1`, and the whole room is
// then open to the sky. The page loads this file, so it imports nothing a page cannot.
import { sheet, maskOf, TILE, ROCK, EMPTY, METAL, sizeOf } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

const asked = (name) => (globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null);

export const look = {
  id: 'liquids',
  name: 'Liquids',
  build() {
    const size = sizeOf();
    const { tiles, fill, tank } = sheet();
    fill(0, 0, size.w - 1, size.h - 1, ROCK);
    fill(2, 2, 60, 55, EMPTY);
    // A basin: walls from row 46 to the floor, inside `x0` to `x1`.
    const basin = (x0, x1) => {
      fill(x0 - 1, 46, x0 - 1, 55, METAL);
      fill(x1 + 1, 46, x1 + 1, 55, METAL);
    };
    basin(4, 17);
    basin(30, 43);
    basin(48, 58);
    const parts = [
      { kind: 'lamp', id: 'tap', x: 20 * TILE, y: 54 * TILE },
      { kind: 'lamp', id: 'lampA', x: 10 * TILE, y: 40 * TILE },
      { kind: 'lamp', id: 'lampB', x: 37 * TILE, y: 42 * TILE },
      { kind: 'lamp', id: 'lampC', x: 53 * TILE, y: 40 * TILE },
      { kind: 'tank', id: 'yellowA', from: 'tap', liquid: 'yellow', ...tank(5, 26, 16, 36, 8, 13) },
      { kind: 'tank', id: 'yellowB', from: 'tap', liquid: 'yellow', ...tank(28, 26, 36, 36, 31, 33) },
      { kind: 'tank', id: 'waterB', from: 'tap', ...tank(37, 26, 45, 36, 40, 42) },
      { kind: 'tank', id: 'greenC', from: 'tap', liquid: 'green', ...tank(48, 26, 58, 36, 51, 55) },
    ];
    const sky = asked('sky') ? { sky: [{ x: 0, y: 0, w: 180, h: 64 }] } : {};
    return { tiles, base: maskOf(tiles), start: { x: 21 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [], ...sky };
  },
};

export default look;
