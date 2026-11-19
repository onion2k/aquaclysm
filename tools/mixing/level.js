// The made-up level the colours are proved in, a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: served to the page by tools/kinds/lab.js for tools/mixing.mjs, and none
// of it a real level. The page loads this file, so it imports nothing a page cannot.
//
// A yellow tank and a water tank side by side, over one bucket, each opened by a lamp a check turns on
// by setting its `out` (`valveYellow`, `valveWater`). The bucket wants green and hauls a gate, a wall
// to its right shut below row 48 by the gate; its floor is a drain, so whatever overflows it goes home
// to its tank. What each tank pours falls into the bucket, and there the two meet and turn. The page's
// address may say `wants=any` (the bucket wants nothing in particular and counts every liquid, which
// is how the check knows what it was held back by) and `need=N` (its need, in particles).
import { sheet, maskOf, TILE, ROCK, EMPTY, sizeOf } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

const asked = (name, fallback) => {
  const v = globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null;
  return v === null ? fallback : v;
};

// Where things are, in tiles: each tank's inside, the bucket's box and its gate.
export const MIX = {
  yellow: { x: 29, y: 26, w: 7, h: 10 },
  water: { x: 38, y: 26, w: 7, h: 10 },
  bucket: { x: 30, y: 44, w: 14, h: 8 },
  gate: { x: 48, y: 48, w: 2, h: 8 },
};
export const NEED = 150;

export const mixing = {
  id: 'mixing',
  name: 'Mixing',
  build() {
    const size = sizeOf();
    const { tiles, fill, tank, drain } = sheet();
    fill(0, 0, size.w - 1, size.h - 1, ROCK);
    fill(2, 2, 60, 55, EMPTY);
    drain(2, 60, 55);
    fill(48, 2, 49, 47, ROCK);
    const any = asked('wants', 'green') === 'any';
    const need = Number(asked('need', NEED));
    const parts = [
      { kind: 'lamp', id: 'valveYellow', x: 6 * TILE, y: 50 * TILE },
      { kind: 'lamp', id: 'valveWater', x: 10 * TILE, y: 50 * TILE },
      { kind: 'tank', id: 'yellow', from: 'valveYellow', liquid: 'yellow', ...tank(28, 25, 36, 36, 31, 33) },
      { kind: 'tank', id: 'water', from: 'valveWater', ...tank(37, 25, 45, 36, 40, 42) },
      { kind: 'bucket', id: 'bucket', ...MIX.bucket, drop: 24, need, ...(any ? {} : { wants: 'green' }) },
      { kind: 'bars', id: 'gate', flavour: 'gate', from: 'bucket', ...MIX.gate },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
  },
};

export default mixing;
