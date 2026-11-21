// A made-up level to look at the treadle in, for tools/look.mjs --lab: a room with a plate in a notch in
// its floor and a board two tiles tall wired from it, in the sun (the room is open to the sky) and in the
// cave. The page's address says what stands on it: `crate=1` lays a crate on the plate.
//
//   node tools/look.mjs --gpu --lab tools/kinds/crate/treadle-look.js --export LOOKS --level treadle-look-sun --at 246,434 --wait 1.5 --out up.png
//
// Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

const asked = (name, fallback) => {
  const v = globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null;
  return v === null ? fallback : Number(v);
};

const room = (id, sky) => ({
  id,
  name: id,
  build() {
    const { tiles, fill } = sheet();
    fill(0, 0, W - 1, H - 1, ROCK);
    fill(2, 48, 60, 55, EMPTY);
    fill(30, 56, 32, 56, EMPTY);
    const parts = [
      { kind: 'treadle', id: 'plate', x: 30, y: 56, w: 3 },
      { kind: 'bars', id: 'board', flavour: 'door', from: 'plate', x: 40, y: 54, w: 2, h: 2 },
      { kind: 'gem', id: 'gem', x: 46 * TILE, y: 53 * TILE },
    ];
    if (asked('crate', 0)) parts.push({ kind: 'crate', id: 'crate', x: 30 * TILE + 6, y: 56 * TILE - 8 });
    return { tiles, base: maskOf(tiles), start: { x: 24 * TILE, y: 56 * TILE - T.playerH }, parts, ...(sky ? { sky: [{ x: 2, y: 48, w: 59, h: 8 }] } : {}), stages: [], medals: [], splits: [] };
  },
});

export const LOOKS = [room('treadle-look-sun', true), room('treadle-look-cave', false)];
