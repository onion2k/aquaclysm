// Made-up levels for tools/novice/check.mjs: one small scored level whose water is lost, drawn right, and the same with one thing wrong at a time. No check
// parses these as levels of the game, and none is in the registry.
import { sheet, maskOf, TILE, ROCK, GRATE, EMPTY } from '../../src/levels/grid.js';
import { levelSize } from '../../src/level.js';
import { T } from '../../src/tuning.js';

// The place the block is planned, and the plinth under it that a player stands on to set it.
export const POINT = [60, 32];
// A place six tiles out past the plinth's edge and a row over its doorway, with rock over the plinth down to three tiles above it: the hop is 48 pixels out and
// back under a lintel into a way three tiles tall, as the west block of Downpour was from its door's sill, and comes off only some of the time.
export const FAR = [72, 31];
const FLOOR = 56;
const PLINTH = 36;

// `wrong` names what is drawn wrong: 'stand' (no plinth: the place is 24 rows over the floor), 'climb' (the plinth with no step up to it, and the player begun
// on it: stepped off, it is not come back to), 'picture' (nothing on the wall), 'exit' (the exit a walk from the start), 'valve' (the valve on the floor), 'far' (the block's place six tiles out past the plinth's edge, the plinth under a lintel).
export function madeUp(wrong = null) {
  const { tiles, fill, tank, size } = sheet(180, 64);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  cut(4, 26, 175, FLOOR - 1);
  // The tank in the rock over the cavern, its mouth far east of the block's place.
  cut(101, 13, 112, 22);
  const held = tank(100, 12, 113, 23, 106, 107);
  fill(106, 23, 107, 23, GRATE);
  cut(106, 24, 107, 25);
  if (wrong !== 'stand') {
    fill(56, PLINTH, 66, FLOOR - 1, ROCK);
    // A step up to it on either side: the plinth stands across the cavern's floor, and a player east of it comes back by the east step.
    if (wrong !== 'climb') {
      fill(50, 47, 55, FLOOR - 1, ROCK);
      fill(67, 47, 72, FLOOR - 1, ROCK);
    }
  }
  if (wrong === 'far') fill(56, 26, 66, PLINTH - 4, ROCK);
  // A wall no walk passes, with the exit beyond it.
  fill(140, 48, 141, FLOOR - 1, ROCK);
  const parts = [
    { kind: 'valve', id: 'valve1', x: (wrong === 'valve' ? 30 : 80) * TILE, y: (FLOOR - (wrong === 'valve' ? 2 : 6)) * TILE, w: 16, h: 16 },
    { kind: 'tank', id: 'tank1', from: 'valve1', ...held },
    { kind: 'block', id: 'blocks', count: 1, plan: [[wrong === 'far' ? FAR : POINT]] },
    { kind: 'pit', id: 'vessel', x: 150, y: 48, w: 8, h: 8 },
    { kind: 'exit', id: 'exit', x: (wrong === 'exit' ? 10 : 168) * TILE, y: FLOOR * TILE - 40, w: 24, h: 40 },
  ];
  if (wrong !== 'picture') parts.push({ kind: 'mural', id: 'mural1', x: 58 * TILE, y: (wrong === 'stand' ? 44 : 28) * TILE, show: 'valve' });
  const onPlinth = wrong === 'climb';
  const built = {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: (onPlinth ? 60 : 20) * TILE, y: (onPlinth ? PLINTH : FLOOR) * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: [] },
    stages: [{ name: 'start', worked: [], reach: [], not: [] }],
    medals: [],
  };
  return { id: `made-up${wrong ? `-${wrong}` : ''}`, name: 'Made up', ...built, size: levelSize(built) };
}
