// Downpour, the second bonus level (plans/downpour.md, built by the method arm): one tankful let go at the top of a tall open cavern, and the player's blocks, set in
// mid-air and dry before the pour, turn the fall into a glass jar's funnel that stands off to one side. Said as Cascade says it: `spilled: 'lost'` and a score that
// is the share of the tank in the jar (the `pit`) when the player leaves by the exit. No new kind: a tank, a valve, a block, a pit, a few rock outcrops.
//
// The water's way: the tank on the terrace pours through a mouth two tiles wide at the cavern's west wall, down 114 rows, and, with no block set, onto the drain
// that is the hall's whole floor and is gone. Three blocks set as a stair (the best placement, `AT.best`) catch it at row 142 and run it east off their last step
// into a funnel eighteen tiles wide whose throat is a grate over the jar; a backstop wall east of the funnel and an apron west of it catch what is thrown too far and
// what falls short. The player's way: a ledge, then the apron (the rim's height), a hover over each block's place, the valve at the foot, the exit west of it.
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-12-01, every particle placed in the boxes of tools/plays/downpour.mjs, which were
// written before the first pour (the level served to a lab page, the blocks and the valve set by the tool, nobody in the way):
//   - The tank lays 3,744, about 90 of which stay in it as film. With nothing set the whole tank is gone down the hall's drain in ten seconds: 3,635 to 3,660 gone, the
//     vessel 0.000 (three pours).
//   - A block in open air throws what it catches a long way: a flat block under the stream sprayed it from the west wall to the east one, 40 tiles, and the first stairs
//     (five to six steps) landed it in a spread 30 tiles wide at 280 pixels a second. The block's throw is thick and its range is the fall under it, not the stair's length.
//   - What turned it was the backstop: with a wall east of the funnel, up to row 128 (a block's jet leaves at 134 to 146 and a wall that stops at 138 let a quarter of it
//     over), the same stair read 0.80 and then 1.000. The jet that falls short is caught by the apron, a shelf at the rim's height on the funnel's west side: 0.93 to
//     0.96 without it, 1.000 in three pours with it.
//   - The stream hugs the cavern's west wall (a mouth six wide was four wide by row 125 and half of it drifted off), so the first block is flush against that wall, at
//     x 4 to 5, and a block set a block's width off, east of the stream, catches nothing: 0.003 to 0.008.
//   - The score is gradual in the height the stair is set at, not in how many blocks are set: the stair at rows 142 to 148 reads 1.000, at 122 0.95, at 116 0.47 and at
//     104 0.38 (a jet from a high block clears the wall and lies on the plateau east of it, 1,500 to 1,900 particles); one block alone at row 142 reads 0.94 to 0.99 and
//     two 0.98 to 1.000, so the second and third blocks add a few hundredths and are not needed. A jar further from the stream (x 31 against 22) reads one block 0.88,
//     two 0.97, three 0.94: the loss there is water that falls short of the funnel's west edge, and no more blocks mend it.
//   - Nothing waits to come back and the tank is not filled again: in every pour `waiting` is 0.
import { sheet, maskOf, TILE, ROCK, GLASS, GRATE, METAL, EMPTY } from './grid.js';
import { T } from '../tuning.js';

export const AT = {
  terrace: 24,
  tank: { x0: 2, y0: 12, x1: 15, y1: 23, o0: 4, o1: 5 },
  // The cavern: open from this row down to the hall's floor.
  cave: { x0: 4, x1: 59, y0: 28 },
  floor: 170,
  jar: { x: 22, w: 13, h: 9, y: 160 },
  funnel: { steps: 8, top: 151, x0: 19, x1: 36 },
  // The backstop east of the funnel, and the ledge (the mesa) the player rests on west of it.
  apron: 8,
  wall: { x0: 37, x1: 38, y0: 128, step: 141, plateau: 143 },
  mesa: { x0: 9, x1: 10, y0: 160 },
  valve: { x: 14 },
  exit: { x: 4 },
  // Where the blocks go (top-left tiles).
  best: [[4, 142], [6, 144], [8, 146]],
  // A placement a player might well make: the same stair set twenty-eight rows too high.
  partial: [[4, 114], [6, 116], [8, 118]],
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
  // The mouth through the terrace's floor into the cavern.
  cut(t.o0, A.terrace, t.o1, A.cave.y0 - 1);
  cut(A.cave.x0, A.cave.y0, A.cave.x1, A.floor - 1);
  drain(A.cave.x0, A.cave.x1, A.floor);
  const j = { ...A.jar, y: A.floor - 1 - A.jar.h };
  fill(j.x - 1, j.y - 1, j.x + j.w, j.y + j.h, GLASS);
  cut(j.x, j.y, j.x + j.w - 1, j.y + j.h - 1);
  // The jar stands on rock, not on the drain.
  fill(j.x - 1, A.floor, j.x + j.w, A.floor + 1, ROCK);
  const mid = j.x + Math.floor(j.w / 2) - 1;
  fill(mid, j.y - 1, mid + 1, j.y - 1, GRATE);
  const S = A.funnel.steps;
  const top = j.y - 1 - S;
  fill(mid - S, top, mid + 1 + S, j.y - 2, METAL);
  for (let k = 0; k < S; k++) cut(mid - (S - 1 - k), top + k, mid + 1 + (S - 1 - k), top + k);
  // The apron: a shelf on the funnel's west side at the rim's height, so that what falls short of the throat runs east into it.
  fill(A.funnel.x0 - A.apron, top, A.funnel.x0 - 1, top + 1, METAL);
  fill(A.wall.x0, A.wall.y0, A.wall.x1, A.floor + 1, ROCK);
  // A stub on either face of the wall, a perch to cross it from.
  fill(A.wall.x0 - 2, A.wall.step, A.wall.x0 - 1, A.wall.step + 1, ROCK);
  // East of the wall the cavern is a plateau, which is where the golden gem is.
  fill(A.wall.x1 + 1, A.wall.plateau, A.cave.x1, A.floor + 1, ROCK);
  fill(A.mesa.x0, A.mesa.y0, A.mesa.x1, A.mesa.y0 + 1, ROCK);

  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: A.floor * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'block', id: 'blocks', count: A.best.length, plan: [A.best] });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 14 * TILE, y: (A.funnel.top - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: (A.wall.x0 - 2) * TILE, y: (A.wall.step - 8) * TILE },
    { kind: 'gem', id: 'gem3', x: 17 * TILE, y: 144 * TILE },
    { kind: 'gem', id: 'gem4', x: (A.wall.x1 + 6) * TILE, y: (A.wall.plateau - 3) * TILE, gold: true },
  ];
  parts.push(...gems, { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: A.floor * TILE - 40, w: 24, h: 40 });
  [[10, 150], [30, 120], [50, 150], [10, 100]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const hall = { say: 'the hall at the foot', rest: box(A.cave.x0, A.floor - 12, A.cave.x1 + 1, A.floor) };
  const plain = gems.filter((m) => !m.gold).map((m) => m.id);
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 12 * TILE, y: A.floor * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: SCORES },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: gold, not: [] },
      { name: 'the water let go', worked: ['valve1', 'tank1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [
      { event: 'valve', id: 'valve1', say: 'VALVE' },
      { event: 'win', id: 'exit', say: 'EXIT' },
    ],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

const SCORES = [
  { name: 'gold', score: 0.9 },
  { name: 'silver', score: 0.75 },
  { name: 'bronze', score: 0.5 },
];

export default { id: 'downpour', name: 'Downpour', build };
