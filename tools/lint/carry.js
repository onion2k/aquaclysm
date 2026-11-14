// The made-up levels where water reaches what it works only through a part that carries it
// (`carries` on a kind's rule, src/parts/index.js), for tools/lint.mjs, as tools/lint/levels.js has
// the rest: each a level whose wheel or bucket is fed only by way of a tipper's throw, a pipe, a
// flap or a fountain's column, silent; and the same with the carrier made to let its water go
// somewhere else, which must say the wheel or bucket is fed by nothing. `carrier` is the kinds whose
// `carries` the level leans on: tools/lint.mjs asks the level put right again with that member left
// out, and it must then say the same. Each is cut out of solid rock, x 2 to 60 and rows 2 to 55, its
// floor the top of row 56. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, METAL, GRATE, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };
const wheel = (x, y) => ({ kind: 'wheel', id: 'wheel', cx: (x + 3) * TILE, cy: (y + 4) * TILE, r: 22, zone: { x, y, w: 7, h: 8 }, need: 300 });

// A tank pours into a tipper on a ledge, which throws to its right over the room's drained floor,
// onto a wheel six to twelve tiles out. What the tank pours past the tipper runs off the ledge's
// edge, short of the wheel. Turned, the tipper throws to its left, back over the ledge.
const tipperThrow = (id, turned) =>
  level(id, ({ fill, tank, drain }) => {
    drain(2, 60, 55);
    fill(2, 45, 13, 55, ROCK);
    return [tap, { kind: 'tank', id: 'feed', from: 'tap', ...tank(6, 20, 18, 30, 11, 12) }, { kind: 'tipper', id: 'tipper', x: 10, y: 40, w: 4, h: 5, side: turned ? -1 : 1 }, wheel(20, 46)];
  });

// A tank pours into a sump whose floor is a pipe's mouth, and the pipe lets it out high on the left
// over a bucket hung over a drain. Put wrong, the spout is over the rock of the floor, far from it.
const pipeBucket = (id, wrong) =>
  level(id, ({ fill, tank, drain }) => {
    fill(27, 51, 27, 55, METAL);
    fill(33, 51, 33, 55, METAL);
    drain(6, 14, 55);
    const spout = wrong ? { x: 45, y: 55, to: 'down' } : { x: 10, y: 20, to: 'down' };
    return [
      tap,
      { kind: 'tank', id: 'feed', from: 'tap', ...tank(24, 30, 36, 41, 29, 31) },
      { kind: 'pipe', id: 'pipe', mouth: { x: 28, y: 55, w: 5, h: 1 }, spout, pump: 'tap' },
      { kind: 'bucket', id: 'bucket', x: 6, y: 40, w: 10, h: 8, drop: 24, need: 600 },
    ];
  });

// A tank's stream runs along a shelf to its end, where it falls down a gap a tile wide to a drain;
// past the gap a flap's hinge sits on a block of metal, and thrown up and to the left it shuts the
// gap and sends the stream on to the right, down onto a wheel. The look's flood alone has the
// stream fall down the gap. Put wrong, both of the flap's places point up and to the right.
const flapFork = (id, wrong) =>
  level(id, ({ fill, tank, drain }) => {
    fill(14, 31, 29, 31, ROCK);
    fill(31, 31, 31, 31, METAL);
    drain(2, 30, 55);
    drain(40, 60, 55);
    return [tap, { kind: 'tank', id: 'feed', from: 'tap', ...tank(16, 18, 26, 26, 20, 21) }, { kind: 'flap', id: 'flap', from: 'tap', x: 31, y: 31, len: 2, a: 315, b: wrong ? 300 : 225 }, wheel(32, 40)];
  });

// A fountain at tile 30 on row 55, rising 13, laid as tools/lint/levels.js lays its own, and a
// wheel under the ledge of grate at its head, where the spray falls. Put wrong, the wheel is under
// the ledge's far end, out of the spray.
const fountainSpray = (id, wrong) =>
  level(id, ({ fill, drain }) => {
    drain(2, 60, 55);
    fill(29, 53, 29, 54, ROCK);
    fill(32, 43, 36, 43, GRATE);
    return [{ kind: 'fountain', id: 'fountain', x: 30, y: 55, rise: 13 }, wheel(wrong ? 44 : 32, 44)];
  });

export const CARRY_CASES = [
  { rule: 'a wheel fed only by a tipper\'s throw is fed', holder: 'tipper', carrier: ['tipper'], broke: 'the tipper turned to throw the other way', says: /wheel "wheel" at tile 20, 46 is fed by nothing/, make: (b) => tipperThrow('carry-tipper', b) },
  { rule: 'a bucket fed only through a pipe is fed', holder: 'pipe', carrier: ['pipe'], broke: 'the spout over the rock of the floor', says: /bucket "bucket" at tile 6, 40 is fed by nothing/, make: (b) => pipeBucket('carry-pipe', b) },
  { rule: 'a wheel fed only past a flap is fed', holder: 'flap', carrier: ['flap'], broke: 'both its places sending the stream down the gap', says: /wheel "wheel" at tile 32, 40 is fed by nothing/, make: (b) => flapFork('carry-flap', b) },
  { rule: 'a wheel fed only by a fountain\'s spray is fed', holder: 'fountain', carrier: ['fountain'], broke: 'the wheel out of the spray', says: /wheel "wheel" at tile 44, 44 is fed by nothing/, make: (b) => fountainSpray('carry-fountain', b) },
];
