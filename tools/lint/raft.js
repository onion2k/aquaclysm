// The made-up levels the raft's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js has the rest: for each rule, a level built to break
// it and the same level put right. Each is cut out of solid rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56. Not a check, which is why it
// is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// A raft on the floor of a shaft five tiles wide and sixteen tall, its vessel all of the shaft, with a tank over it whose mouth is over the shaft's
// middle. `wrong` breaks one lesson: 'fed' takes the tank away; 'short' makes the tank small, which lays 1,100 particles where the raft reads full at 2,080.
const raftRoom = (id, wrong = '') =>
  level(id, ({ tank }) => {
    const feed = wrong === 'fed' ? [] : [{ kind: 'tank', id: 'feed', from: 'tap', ...(wrong === 'short' ? tank(28, 28, 36, 34, 31, 32) : tank(24, 20, 38, 34, 31, 32)) }];
    return [tap, ...feed, { kind: 'raft', id: 'raft', x: 31 * TILE, y: 56 * TILE - 4, w: 24, h: 4, travel: 10 * TILE, vessel: { x: 30, y: 40, w: 5, h: 16 } }];
  });

export const RAFT_CASES = [
  { rule: "a raft's vessel is fed", holder: 'raft', broke: 'no tank over it', says: /the raft "raft" at tile 31, 56 has a vessel fed by nothing/, make: (b) => raftRoom('raft-fed', b ? 'fed' : '') },
  { rule: 'what feeds a raft holds more than it reads full at', holder: 'raft', broke: 'a tank of 1,100 over a raft that reads full at 2,080', says: /the raft "raft" at tile 31, 56 reads full, and is at the top of its travel, only at 2080 particles in its vessel, and what feeds it \("feed"\) holds 1\d\d\d/, make: (b) => raftRoom('raft-short', b ? 'short' : '') },
];
