// The made-up levels the scales are proved in, each a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/scales.mjs, and served to the page
// for the length of tools/kinds/scales/liquid.mjs by tools/kinds/lab.js, so the two are the same
// levels. None is a real level, and none is kept. Loaded by the page, so it imports nothing of
// Node's (not tools/steady.mjs); its imports are relative, which both resolve.
//
//   scales-pour   scales with a long beam and a long travel: a tank over each pan, each opened by
//                 a lamp a check throws. The left pan hangs over a pit with a pocket beside it, the
//                 right beside a shelf the player stands on, and over the shelf a ledge that the
//                 jetpack does not reach from the shelf or from the right pan at level: it is
//                 reached by riding the right pan up as the left one fills. A gem is on the ledge.
//   scales-leak   small scales whose left pan leaks through a grate in its floor over a drain, a
//                 tank over it, and the frost coil held, so its water can be frozen in the pan.
import { sheet, maskOf, TILE, W, H, ROCK } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

const plain = { stages: [], medals: [], splits: [] };
// A room 58 tiles wide, its floor the top of row 56, walled on every side.
const shell = () => {
  const s = sheet();
  s.fill(0, 0, W - 1, 1, ROCK);
  s.fill(0, 56, W - 1, H - 1, ROCK);
  s.fill(0, 0, 1, H - 1, ROCK);
  s.fill(60, 0, W - 1, H - 1, ROCK);
  return s;
};

// Where things are in the pour room, in tiles unless said, for the checks to find them by.
export const POUR = {
  // The pivot, the arms, the pans and their travel: twelve tiles, 96 pixels, more than a held burn
  // climbs (85.1), so the ledge at the right pan's highest is out of the jetpack's reach.
  scales: { kind: 'scales', id: 'scales', x: 30, y: 34, arm: 18, pan: { w: 6, h: 5 }, travel: 12, need: 450, heavy: 'left' },
  // The rim of each pan when level; the left pan's outside is tiles 8 to 15, the right's 44 to 51.
  rim: 37,
  left: { x0: 8, x1: 15 },
  right: { x0: 44, x1: 51 },
  // The shelf the player starts on, flush with the rims at level, and the ledge over it, flush
  // with the right pan's rim at its highest.
  shelf: { x0: 52, y: 37 },
  ledge: { x0: 52, y: 25 },
  // The tanks, as `tank(x0, y0, x1, y1, o0, o1)` takes them: 626 particles over the left pan,
  // 313 over the right.
  tankL: [9, 4, 15, 9, 12, 12],
  tankR: [45, 5, 51, 8, 48, 48],
};

export const pour = {
  id: 'scales-pour',
  name: 'Scales, poured',
  build() {
    const { tiles, fill, tank } = shell();
    // The block between the pits, under the pivot, flush with the rims at level.
    fill(17, POUR.rim, 42, 55, ROCK);
    fill(POUR.shelf.x0, POUR.shelf.y, 59, 55, ROCK);
    fill(POUR.ledge.x0, POUR.ledge.y, 59, POUR.ledge.y, ROCK);
    const parts = [
      { kind: 'lamp', id: 'leverL', x: 4 * TILE, y: 30 * TILE },
      { kind: 'lamp', id: 'leverR', x: 56 * TILE, y: 30 * TILE },
      { kind: 'tank', id: 'tankL', from: 'leverL', ...tank(...POUR.tankL) },
      { kind: 'tank', id: 'tankR', from: 'leverR', ...tank(...POUR.tankR) },
      { ...POUR.scales },
      { kind: 'gem', id: 'gem', x: 57 * TILE, y: POUR.ledge.y * TILE - 6 },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 55 * TILE, y: POUR.shelf.y * TILE - T.playerH }, parts, ...plain };
  },
};

// Where things are in the leak room.
export const LEAK = {
  scales: { kind: 'scales', id: 'scales', x: 30, y: 30, arm: 10, pan: { w: 6, h: 5 }, travel: 4, need: 300, leak: 'left', heavy: 'left' },
  rim: 33,
  left: { x0: 16, x1: 23 },
  right: { x0: 36, x1: 43 },
  // 940 particles over the left pan, so that it fills well past its need of 300 faster than its
  // leak lets it out, and stays past it for some seconds once the tank is shut.
  tank: [17, 6, 23, 13, 20, 20],
  drain: [12, 27, 55],
};

export const leak = {
  id: 'scales-leak',
  name: 'Scales, leaking',
  build() {
    const { tiles, tank, drain } = shell();
    drain(...LEAK.drain);
    const parts = [
      { kind: 'frost', id: 'coil' },
      { kind: 'lamp', id: 'lever', x: 4 * TILE, y: 30 * TILE },
      { kind: 'tank', id: 'tank', from: 'lever', ...tank(...LEAK.tank) },
      { ...LEAK.scales },
    ];
    return { tiles, base: maskOf(tiles), start: { x: 50 * TILE, y: 56 * TILE - T.playerH }, parts, assumes: ['frost'], ...plain };
  },
};

export const LABS = [pour, leak];
