// Downpour, the second bonus level (plans/downpour.md): one tankful poured from a terrace down an open cavern, and three blocks set in the air under its mouth, dry,
// before the valve at the foot lets it go. The score is what a glass jar under a funnel, off to the west of the fall, holds when the player leaves (`spilled:
// 'lost'`, `score: { part: 'vessel' }`, as Cascade has it). Content only: tiles, parts in the order the game steps them, and the `stages` tools/reach.mjs proves.
// It is the control arm's level of plans/downpour.md, put into the game in place of the method arm's at the user's word (2026-12-01), who also said that a first-time
// player "has no idea where the water will fall", and chose pictures on the wall: so the hole in the terrace lets onto a landing of grate, which stops a body and lets
// water through, and beside it are the block's picture and one of what a roof of three does to the fall (`show: 'roof'`); the valve's is at the foot. With the
// landing in, the referee's script (which counts) read no block 0.000, the west two 0.515 to 0.525 and the three 0.978, 1.000 and 1.000, nothing waiting, and 3,391
// alive and 353 gone from 30 s to ten minutes after a pour.
//
// What building it found, each judged by playing and by pictures, and by the vessel's reading (`out`) of a fresh page poured on the GPU at speed 4, the blocks and the
// valve set by the tool, nobody in the way (the builder of this arm read no count of particles):
//   - A block in open air under a stream is a spray, not a split: one block under a 2-wide mouth, 40 rows up a 120-row fall, put 0.18 to 0.49 of a jar thirty tiles
//     off the fall (the higher the block the more: 0.49 at row 28, 0.35 at 60, 0.18 at 100, 0.03 at 125), and a block a tile off the stream's edge 0.07.
//   - A rock wall right beside the fall doubled it: with the east side shut the spray has one way to go, and the same single block read 1.00 at row 28.
//   - A roof of blocks side by side under a 6-wide mouth sends its water off the west end as one jet, which crossed the cavern and hit the far wall by row 65, so the
//     jar was moved against that wall and its funnel started at it (a funnel a few tiles out from the wall got 0.25 of a clean pour; against it 0.96 to 1.00).
//   - The roof is the score: three blocks 1.00, the west two 0.50 to 0.54, the east two 0.83 to 0.91, the outer pair 0.11, one block 0.02 to 0.09, none 0.000.
//   - A body that is let go between two presses falls out of reach, and the pilot's chain keeps only the last step's hold, so the three presses are one drive.
//   - The exit and the valve on one floor: a player landing east of both walks through the exit to reach the valve, so the valve is the nearer.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

export const AT = {
  terrace: 24,
  tank: { x0: 34, y0: 12, x1: 47, y1: 23, o0: 38, o1: 43 },
  fall: 40,
  cave: { x0: 8, x1: 58, y0: 26, floor: 108 },
  entry: { x0: 28, x1: 31 },
  // A landing of grate under the hole, which stops a body and lets water through, and the wall pictures beside it.
  landing: { x0: 26, x1: 33, y: 31 },
  jar: { x: 9, y: 98, w: 13, h: 9 },
  funnel: { top: 89, steps: 8 },
  valve: { x: 30 },
  exit: { x: 26 },
  // top-left tiles of the blocks, best placement
  best: [[38, 36], [40, 36], [42, 36]],
  perches: [],
  wall: { x0: 44, x1: 58, y0: 24, y1: 99 },
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  cut(2, 4, 61, A.terrace - 1);
  const t = A.tank;
  cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
  const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
  fill(t.o0, t.y1, t.o1, t.y1, GRATE);
  // the cavern
  const C = A.cave;
  cut(C.x0, C.y0, C.x1, C.floor - 1);
  cut(t.o0, A.terrace, t.o1, C.y0);
  cut(A.entry.x0, A.terrace, A.entry.x1, C.y0);
  // floor: a drain from the jar's east side to the east wall
  const J = A.jar;
  drain(26, C.x1, C.floor);
  // the jar and its funnel
  fill(J.x - 1, J.y - 1, J.x + J.w, J.y + J.h, GLASS);
  cut(J.x, J.y, J.x + J.w - 1, J.y + J.h - 1);
  const mid = J.x + 6;
  fill(mid, J.y - 1, mid + 1, J.y - 1, GRATE);
  const f = A.funnel;
  fill(mid - f.steps, f.top, mid + 1 + f.steps, J.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);
  if (A.wall) fill(A.wall.x0, A.wall.y0, A.wall.x1, A.wall.y1, ROCK);
  fill(A.landing.x0, A.landing.y, A.landing.x1, A.landing.y, GRATE);
  for (const p of A.perches) fill(p.x0, p.y, p.x1, p.y + 1, ROCK);

  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: C.floor * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'block', id: 'blocks', count: A.best.length, plan: [A.best] });
  parts.push({ kind: 'pit', id: 'vessel', x: J.x, y: J.y + 1, w: J.w, h: J.h - 1 });
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: C.floor * TILE - 40, w: 24, h: 40 };
  const gems = [
    { kind: 'gem', id: 'gem1', x: 36 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 40 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 54 * TILE, y: (C.floor - 4) * TILE, gold: true },
  ];
  parts.push(...gems, exit);
  // The lessons, as pictures: how a block is set and what a roof of three does to the fall, by the landing where the player first stands; and the valve, at the foot.
  parts.push({ kind: 'mural', id: 'mural-block', x: 13 * TILE, y: 26 * TILE + 2, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-roof', x: 20 * TILE - 2, y: 26 * TILE + 2, show: 'roof', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 32 * TILE, y: (C.floor - 10) * TILE, show: 'valve', until: 'valve1' });
  parts.push({ kind: 'lamp', id: 'lamp1', x: 30 * TILE, y: 30 * TILE }, { kind: 'lamp', id: 'lamp2', x: 40 * TILE, y: 60 * TILE }, { kind: 'lamp', id: 'lamp3', x: 40 * TILE, y: 100 * TILE }, { kind: 'lamp', id: 'lamp4', x: 30 * TILE, y: 130 * TILE });
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 24 * TILE, y: A.terrace * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: [{ name: 'gold', score: 0.9 }, { name: 'silver', score: 0.75 }, { name: 'bronze', score: 0.5 }] },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', 'gem1', 'gem2'], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: ['gem3'], not: [] },
      { name: 'the water let go', worked: ['valve1', 'tank1', 'vessel'], reach: ['exit'], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'downpour', name: 'Downpour', build };
