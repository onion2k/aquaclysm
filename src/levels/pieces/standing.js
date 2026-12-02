// A piece (src/levels/pieces/index.js): somewhere dry to stand. `walkway` is a row of grate under a row of blocks set in the air, three rows under them, so each block is
// a hop straight up from under it and a drop back (Downpour: from a door's sill alone the furthest block was 7 hops of 10, the user called it the hardest; with the walkway
// 10 of 10). `dais` is a step a tile high that a walk stops at, for a valve and an exit a player is not to walk into by chance (Downpour: a walk at the foot met the valve
// with no block set).
import { ROCK, GRATE } from '../grid.js';

export const CARD = {
  says: 'a walkway: every block over it a hop of about a second from under it; a dais: a walk along the floor stops at its edge',
  takes: { under: 'a walkway three rows under the blocks\' row; grate, so water passes it' },
  gives: {},
  measured: 'not poured: grate passes water (Downpour\'s pours were the same with and without it); its check is the first-time player\'s tool',
  from: 'Downpour, Twinfall, Catapult, Waterworks',
};

export function walkway(s, { x0, x1, y }) {
  s.fill(x0, y, x1, y, GRATE);
  return { parts: [], blocks: [], in: null, out: [], stands: [{ x: x0, y }, { x: x1, y }], rooms: [] };
}
export function dais(s, { x0, x1, floor }) {
  s.fill(x0, floor - 1, x1, floor - 1, ROCK);
  return { parts: [], blocks: [], in: null, out: [], stands: [{ x: x0, y: floor - 1 }], rooms: [], top: floor - 1 };
}
