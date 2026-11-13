// The made-up level the freeze tool is proved in, in Node and on the page: three small scenes
// after level three's beats in plans/levels.md, side by side, the frost coil held from the start
// and the tool's own part in the list, with gauges (the ice check's made-up kind,
// tools/kinds/ice/gauge.mjs) counting the liquid where it matters.
//
//   fall    a stream falling across a gap, from a tank that never empties: its water drains at
//           the foot of the gap and comes back to the tank. Frozen, it is a pillar to land on.
//   bucket  a leaking vessel on a gate: a stream pours in at one end and leaks out of a grate a
//           tile wide at the other, so it never holds enough to open the gate. A sensor reads its inside (a
//           pit, whose `out` is how full its box is, which the gate is wired to). Frozen while
//           water is in it, it holds its weight, and the frost over its grate stops the leak, so
//           it fills: the gate stays open until the frost thaws.
//   pool    a wide shallow basin in a floor, too shallow to float in: its surface frozen, it is
//           walked on. Nothing drains from it, so all of its water can be counted.
//
// Imported by tools/kinds/frost.mjs in Node, and served to the page in the registry for the
// length of the check, so the two are the same level. Its imports are relative, which both resolve.
import '../../steady.mjs';
import { sheet, maskOf, TILE, CPT, W, H, ROCK, METAL, EMPTY } from '../../../src/level.js';
import { T } from '../../../src/tuning.js';

const box = (x0, y0, x1, y1) => [x0 * CPT, y0 * CPT, x1 * CPT, y1 * CPT];

// Where things are, in tiles unless said, for the checks to find them by.
export const AT = {
  // The fall: a deep tank, so the water leaves its mouth with a head on it and falls as a stream
  // and not as drops, and its mouth, a tile wide, over a gap in the room's floor.
  floorA: 44,
  tankA: { x0: 8, y0: 1, x1: 20, y1: 16 },
  mouth: 14,
  mouthW: 1,
  gap: { x0: 11, x1: 18 },
  // The bucket: a tank over it, its inside, the grate it leaks through at its right end, the box
  // its sensor reads (all of its inside), and the gate in the wall beyond it. The frost plugs the
  // grate only if water stands over the whole of it, in the few cells between the pulse's rim and
  // the margin it keeps from the player's feet: the bottom three rows over the grate. Over a grate
  // two tiles wide, fed from a tank eleven tiles deep, the water ran over it as a broken sheet and
  // poured through, and a window of the density showed those rows wet over every column of the
  // grate in two of five windows (40%, the player held over it): a press then froze 9 to 29 cells
  // and the leak was plugged in part, or whole, by chance. Over a grate one tile wide, so that what
  // pours in stands over it, it was 99%, freezing 25 to 27. A narrower leak drains less, so the
  // tank is shallower (seven tiles, which pours less) and the vessel a tile deeper (which reads a
  // fuller vessel as less full), and leaking it reads 0.23 to 0.38, as low as the old one did.
  tankB: { x0: 54, y0: 4, x1: 62, y1: 12 },
  vessel: { x: 57, y: 35, w: 8, h: 5 },
  leak: { x: 57, y: 35, w: 8, h: 5 },
  grate: { x: 64, w: 1 },
  gate: { x: 90, y: 38, w: 1, h: 6 },
  floorB: 44,
  // The pool: a basin a tile deep sunk into the floor.
  basin: { x: 118, y: 44, w: 43, h: 1 },
  floorC: 44,
};

export function build() {
  const { tiles, fill, tank, drain } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);

  // The fall: a room, a tank high in it, and a gap in its floor under the tank's mouth that runs
  // down to a drain.
  fill(3, 1, 44, AT.floorA - 1, EMPTY);
  const ta = AT.tankA;
  const tankA = { kind: 'tank', id: 'tankA', from: 'tapA', ...tank(ta.x0, ta.y0, ta.x1, ta.y1, AT.mouth, AT.mouth + AT.mouthW - 1) };
  fill(AT.gap.x0, AT.floorA, AT.gap.x1, 54, EMPTY);
  drain(AT.gap.x0, AT.gap.x1, 55);

  // The bucket: a room, a tank over the vessel's left end, the vessel standing on a block of rock
  // with a grate in its floor at its right end, and a gate in the wall beyond.
  fill(50, 1, 104, AT.floorB - 1, EMPTY);
  const tb = AT.tankB;
  const tankB = { kind: 'tank', id: 'tankB', from: 'tapB', ...tank(tb.x0, tb.y0, tb.x1, tb.y1, 58, 58) };
  const v = AT.vessel;
  fill(v.x - 1, v.y, v.x - 1, v.y + v.h - 1, METAL);
  fill(v.x + v.w, v.y, v.x + v.w, v.y + v.h - 1, METAL);
  fill(v.x - 1, v.y + v.h, v.x + v.w, AT.floorB - 1, ROCK);
  drain(AT.grate.x, AT.grate.x + AT.grate.w - 1, v.y + v.h);
  // What splashes over its rim runs to a drain in the floor, so it is not lost to drying either.
  drain(51, 54, AT.floorB);
  drain(67, 72, AT.floorB);
  fill(AT.gate.x, 1, AT.gate.x, AT.gate.y - 1, ROCK);

  // The pool: a room and its basin.
  fill(110, 20, 170, AT.floorC - 1, EMPTY);
  fill(AT.basin.x, AT.basin.y, AT.basin.x + AT.basin.w - 1, AT.basin.y + AT.basin.h - 1, EMPTY);

  const parts = [
    { kind: 'frost', id: 'coil' },
    { kind: 'lever', id: 'tapA', x: 5, y: AT.floorA - 2, on: true },
    { kind: 'lever', id: 'tapB', x: 51, y: AT.floorB - 2, on: true },
    tankA,
    tankB,
    { kind: 'pool', id: 'pool', ...AT.basin },
    { kind: 'pit', id: 'leak', ...AT.leak },
    { kind: 'bars', id: 'gate', from: 'leak', flavour: 'gate', ...AT.gate },
    { kind: 'gauge', id: 'vessel', box: box(v.x, v.y, v.x + v.w, v.y + v.h) },
    { kind: 'gauge', id: 'basin', box: box(AT.basin.x - 1, AT.basin.y - 3, AT.basin.x + AT.basin.w + 1, AT.basin.y + AT.basin.h) },
    { kind: 'gauge', id: 'fall', box: box(AT.mouth - 3, AT.tankA.y1 + 1, AT.mouth + AT.mouthW + 3, 55) },
    { kind: 'exit', id: 'exit', x: 100 * TILE, y: 38 * TILE, w: 16, h: 6 * TILE },
  ];
  return { tiles, base: maskOf(tiles), start: { x: 113 * TILE, y: AT.floorC * TILE - T.playerH }, parts, assumes: ['frost'], stages: [], medals: [], splits: [] };
}

export default { id: 'frostcheck', name: 'Frost, made up', build };
