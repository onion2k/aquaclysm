// The made-up level the pour of a tank's mouth is measured in, by tools/pour.mjs on the real liquid:
// four tanks of the one shape, the inside of level one's first (twelve tiles across and ten deep),
// with mouths one, two, three and four tiles wide in the middle of their floors, each over a deep
// basin of its own with no drain, so that what has poured stays poured. Each is wired from a lever
// that starts on, so all four run from the first step. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

// Each tank's walls, in tiles, as `tank(x0, y0, x1, y1, ...)` takes them, and its mouth's width.
export const POURS = [1, 2, 3, 4].map((mouth, i) => {
  const x0 = 4 + i * 40;
  const x1 = x0 + 13;
  const o0 = x0 + 7 - Math.floor(mouth / 2);
  return { mouth, x0, y0: 4, x1, y1: 15, o0, o1: o0 + mouth - 1 };
});

function build() {
  const { tiles, fill, tank } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  const parts = [];
  for (const p of POURS) {
    // The room the tank hangs in, and the basin under it: forty tiles deep, as wide as the
    // tank, which holds all of its water many times over.
    fill(p.x0 - 1, 2, p.x1 + 1, 55, EMPTY);
    parts.push({ kind: 'lever', id: `tap${p.mouth}`, x: p.x0, y: 54, on: true });
    parts.push({ kind: 'tank', id: `tank${p.mouth}`, from: `tap${p.mouth}`, ...tank(p.x0, p.y0, p.x1, p.y1, p.o0, p.o1) });
  }
  // A room of its own for the player, beside the last.
  fill(POURS.at(-1).x1 + 2, 2, POURS.at(-1).x1 + 6, 55, EMPTY);
  return { tiles, base: maskOf(tiles), start: { x: (POURS.at(-1).x1 + 3) * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

export default { id: 'pour', name: 'Pour, made up', build };
