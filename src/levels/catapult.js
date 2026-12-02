// Catapult, the seventh bonus level (plans/bonus2.md, B7): one tankful poured from a terrace, and the score is the share of what a glass jar under a funnel holds when the
// player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`, as Cascade has it). What is new to the bonus run is the tipper. Content only: tiles, parts in the order the
// game steps them, and the `stages` tools/reach.mjs proves.
//
// The water's way: the tank on the terrace pours down a shaft onto a slab with a gap in it (Cascade's first junction: a block set in the gap sends the stream along a tunnel
// to a hole, and with the gap open the whole tank is lost down a drain). The hole's shaft comes down into a cave and into the mouth of a tipper standing on a ledge at the
// cave's east side. The tipper fills, tips and throws what it holds west, across a chasm the stream cannot cross, and what it throws lands on a floor with a six-wide gap in
// it (three blocks plug it; left open, what falls in it goes down a shaft to a drain in the hall and is lost) and runs on into the funnel over the jar. So four blocks, in the
// order the water meets them: one in the first gap and three in the second, and the placement a player might well make with a block short (`placements.partial`) loses the
// part of the throw that falls where it is missing.
//
// The player's way is a stair in the rock west of the rooms: a drop from the terrace into the first room, where the block's picture is and the first gap is plugged from
// the floor under it, a door at the room's west end into the stair's shaft, ledges every twelve rows down it and back up it, and the hall at the foot. In the hall the
// shaft under the landing's gap comes up from the floor, with a ledge on its east side a hop under the gap, from which the three blocks are set; the valve and the exit are
// on a dais a tile high, east of the shaft, so a walk along the hall stops at its edge. The golden gem is in the cave, flown up the same shaft past the gap and across.
//
// What building it found is in the foot of this header, as the pours are read.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a tunnel over a slab, as the tall levels have them.
const GUTTER = 4;

export const AT = {
  terrace: 24,
  tank: { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 28 },
  drop: { x0: 14, x1: 15 },
  // Junction one: the slab's top row, the gap's west tile (two wide) and the west tile of the hole the tunnel runs to.
  j1: { y: 44, gap: 28, hole: 37 },
  room: 8,
  // The cave, the ledge the tipper stands on (its top row) and the tipper: its west edge is its pivot, and it throws west.
  cave: { x0: 12, x1: 52, y0: 60, ledge: 70 },
  tipper: { x: 35, y: 65, w: 6, h: 5, side: -1, need: 360 },
  // The landing: a slab two rows thick with a gap of three blocks in it, and under the gap the shaft to the hall.
  land: { y: 74, gap: 24, n: 3 },
  // The jar and its funnel: the rim at the landing's west end.
  jar: { x: 12, y: 81, w: 8, h: 3 },
  funnel: { top: 74, steps: 6, mid: 16 },
  hall: { x0: 2, x1: 50, y0: 86, floor: 92 },
  // The ledge in the gap's shaft, a hop under the gap, east of the open half of the shaft.
  stand: { x0: 27, x1: 29, y: 79 },
  dais: { x0: 36, x1: 46 },
  valve: { x: 38 },
  exit: { x: 43 },
  stairs: { x0: 2, x1: 8 },
  drain: { x0: 42, x1: 46 },
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);

  // ---- The terrace, open to the sky, with the tank on it and the player's drop into the first room.
  cut(2, 4, 61, A.terrace - 1);
  const t = A.tank;
  cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
  const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
  fill(t.o0, t.y1, t.o1, t.y1, GRATE);
  cut(A.drop.x0, A.terrace, A.drop.x1, A.j1.y + 1);

  // ---- Junction one: the shaft, the gap, the tunnel to the hole, the first room under the gap with a drain where the gap's water lands. The hole's shaft goes on down to
  // the cave.
  const J1 = A.j1;
  const top1 = J1.y + 2;
  const floor1 = top1 + A.room;
  cut(J1.gap, A.terrace, J1.gap + 1, J1.y - 1);
  cut(J1.gap, J1.y - GUTTER, J1.hole + 1, J1.y - 1);
  cut(J1.gap, J1.y, J1.gap + 1, J1.y + 1);
  cut(J1.hole, J1.y, J1.hole + 1, A.cave.y0);
  cut(12, top1, J1.hole - 2, floor1 - 1);
  drain(J1.gap - 2, J1.gap + 3, floor1);

  // ---- The cave, the ledge and the swing's room, and the tipper's drain on the ledge east of it.
  const C = A.cave;
  cut(C.x0, C.y0, C.x1, C.ledge - 1);
  const L = A.land;
  cut(C.x0, C.ledge, A.tipper.x - 1, L.y - 1);
  drain(A.drain.x0, A.drain.x1, C.ledge);

  // ---- The hall at the foot, with a dais, and the shaft up from it under the landing's gap.
  const H = A.hall;
  cut(H.x0, H.y0, H.x1, H.floor - 1);
  cut(L.gap, L.y, L.gap + L.n * 2 - 1, L.y + 1);
  cut(L.gap, L.y + 2, L.gap + L.n * 2 - 1, H.y0 - 1);
  drain(L.gap, L.gap + L.n * 2 - 1, H.floor);
  const S = A.stand;
  fill(S.x0, S.y, S.x1, S.y, ROCK);
  fill(A.dais.x0, H.floor - 1, A.dais.x1, H.floor - 1, ROCK);

  // ---- The jar and its funnel, west of the shaft.
  const j = A.jar;
  fill(j.x - 1, j.y - 1, j.x + j.w, j.y + j.h, GLASS);
  cut(j.x, j.y, j.x + j.w - 1, j.y + j.h - 1);
  const mid = A.funnel.mid;
  fill(mid, j.y - 1, mid + 1, j.y - 1, GRATE);
  const f = A.funnel;
  fill(mid - f.steps, f.top, mid + 1 + f.steps, j.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);

  // ---- The way up and down, as Cascade's: a door from the first room to a stair of ledges in the rock west of it, twelve rows apart, down to the hall.
  const W = A.stairs;
  cut(W.x0, floor1 - 6, W.x1, H.floor - 1);
  cut(W.x1 + 1, floor1 - 4, 11, floor1 - 2);
  // A door from the stair into the cave, at the second ledge up (three tiles tall): the golden gem is across the cave, off the way.
  cut(W.x1 + 1, H.floor - 27, 11, H.floor - 25);
  for (let row = H.floor - 12, k = 0; row >= floor1; row -= 12, k++) fill(k % 2 ? W.x1 - 2 : W.x0, row, k % 2 ? W.x1 : W.x0 + 2, row, ROCK);

  // ---- The parts, in the order the game steps them.
  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: (H.floor - 1) * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  const plan = [[J1.gap, J1.y]];
  for (let k = 0; k < L.n; k++) plan.push([L.gap + 2 * k, L.y]);
  parts.push({ kind: 'block', id: 'blocks', count: plan.length, plan: [plan] });
  parts.push({ kind: 'tipper', id: 'tipper1', ...A.tipper });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 31 * TILE, y: (floor1 - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 14 * TILE, y: (H.floor - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 32 * TILE, y: (L.y - 3) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (H.floor - 1) * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-block', x: 13 * TILE, y: (top1 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-tipper', x: 12 * TILE, y: (H.y0 + 1) * TILE, show: 'tipper', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-block2', x: 31 * TILE, y: (H.y0 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 38 * TILE, y: (H.floor - 10) * TILE, show: 'valve', until: 'valve1' });
  [[18, top1 + 2], [33, floor1 - 3], [20, C.y0 + 3], [44, C.y0 + 3], [14, H.y0 + 3], [26, H.y0 + 1]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const first = { say: 'the first room', rest: box(12, top1, J1.hole - 1, floor1) };
  const hall = { say: 'the hall at the foot', rest: box(H.x0, H.y0, H.x1 + 1, H.floor) };
  const cave = { say: 'the cave', rest: box(C.x0, C.y0, A.tipper.x, L.y) };
  const plain = gems.filter((m) => !m.gold).map((m) => m.id);
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 8 * TILE, y: A.terrace * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: [{ name: 'gold', score: 0.9 }, { name: 'silver', score: 0.75 }, { name: 'bronze', score: 0.5 }] },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', first, hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: [cave, ...gold], not: [] },
      // A player in the hall goes back up to the first room by the stair: the proof begins on the hall's floor.
      { name: 'the stairs', aside: true, worked: [], from: { x: 14 * TILE, y: H.floor * TILE - T.playerH }, reach: [first], not: [] },
      { name: 'the water let go', worked: ['valve1', 'tank1', 'tipper1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'catapult', name: 'Catapult', build };
