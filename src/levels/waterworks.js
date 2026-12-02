// Waterworks, the tenth and last bonus level (plans/bonus2.md, B10), the finale: one tankful poured from a terrace down a tall level to a funnel over a glass jar at its foot, and the
// score is the share of it the jar holds when the player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`). It puts three of the mechanics of the bonus levels before it
// one after another down the one stream, so that the score falls with each part left undone: blocks in two gaps (Cascade, Downpour, Sluicegate), a crate shoved onto a
// treadle that holds a gate of `bars` open at the end of a tunnel (Deadweight), and a lever that shuts a second gate of `bars` set in that same tunnel's floor (Sluicegate). It is
// Deadweight's drawing with Sluicegate's lever and gate added to the second slab, and nothing new to the kit. Content only, as every level is.
//
// The water's way is Deadweight's: shaft one onto a slab with a gap (block one sends it east along a tunnel to a hole), the wide shaft to the second slab, its tunnel west over a
// floor of hatch (the player's way down, water lies on it) and over THE LEVER'S GATE, two tiles square in the slab at tile 29 with the second room under it, to the plate's gate in the
// slab at the tunnel's end (tile 22), down that shaft onto the third slab, east past the third gap (block two sends the rest east) to the hole over the funnel. The lever starts ON, its
// gate open, so the one thing the player does with it is throw it off (as Sluicegate); the crate starts off the plate, its gate shut; the blocks start in hand. Four things undone
// one by one: a block short sends the stream to a drain (no block 0.000), the crate off the plate keeps the water in the dead end (0.000, all of it lying in the tunnel), the lever
// left on drops part of the stream through its gate into the second room's drain, the second block short loses the part of the stream that runs past the gap.
// The player's way is Deadweight's: the pen (crate, plate, ridge), the first block, then the lever on the first room's east wall (a hop of five rows over the floor, a walk
// under it does not throw it; its wire of lamps runs to the gate), the hatch, the fall onto the second slab, west to the hatch floor, the third shaft, east to the third gap,
// its block, the funnel. A fall is not the end of a try: the stair in the rock west of the first and third rooms goes from the hall up to both. Wall pictures: crate, block,
// lever and valve (`until` the valve is opened); tools/novice.mjs said nothing before the first pour (the first block a hop from 18 resting places, the second from 20, 10 goes of 10).
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-12-02, every particle placed in the boxes of tools/plays/waterworks.mjs (written before the first
// pour; the blocks, the crate, the lever and the valve set by the tool, nobody in the way):
//   - The first drawing poured as drawn: both blocks, the crate on its plate and the lever off read 0.993, 0.983 and 0.993 (3,665 to 3,723 of 3,744 alive, 21 to 79 gone, 79 to 92 in
//     the tank as film), no block 0.000 in three pours, and ten minutes on the vessel was 0.983 with 3,723 alive and 21 gone, nothing moving from 30 s to 600 s.
//   - The lever's gate left open (`placements.partial`: both blocks and the crate, the lever as it began) read 0.588, 0.489 and 0.489 in three pours: the stream runs west along the
//     tunnel over the open gate at tile 29, two wide, and about half of it falls through into the second room's drain (the gate is the only partial placement that was poured; a
//     block short and the crate off were not poured separately beyond the play's opening: a crate off the plate is a dry jar with the water lying in the tunnel, and put on late the
//     jar reads past 0.5; Deadweight measured the second block short at 0.765 with the crate on and the first block set).
//   - The gate is the second group of the block's plan, since the rules' flood cannot see `bars` (Sluicegate's way): flood takes the hole as shut and the count of blocks is of the
//     first group alone. Its room's drain is under the gate (tiles 27 to 32) and nothing falls on the second room's floor of hatch from it: the hatch is east of the gate.
//   - The play (won at 89.5 to 90.7 s at speed 4 in five plays and at 88.3 s at real speed, every check held) throws the lever off after the first block and keeps the crate
//     on its plate to the end.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a tunnel over a slab, as the tall levels have them.
const GUTTER = 4;

export const AT = {
  // The terrace's floor, and the tank standing on it with its mouth over the first gap.
  terrace: 24,
  tank: { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 29 },
  // The drop from the terrace lands in the first room's pen.
  drop: { x0: 18, x1: 19 },
  // Three junctions: the slab's top row, the gap's (or gate's) west tile, the west tile of the hole the tunnel runs to, and the room under the slab.
  j1: { y: 44, gap: 28, hole: 37 },
  j2: { y: 80, gate: 22, lgate: 29 },
  lever: { x: 33, y: 47 },
  j3: { y: 116, gap: 28, hole: 36 },
  room: 8,
  // The shaft the first hole lets into is four wide over the second slab.
  wide: { x0: 36, x1: 40 },
  // The pen: the first room's west end, with the plate in its floor against the west wall, the crate east of it and the ridge at its east; the plate's width in tiles.
  pen: { x0: 12, x1: 23, plate: 3, crate: 16, ridge: 24 },
  // The floor of hatch in the second slab, and the second room's east end.
  trap: { x: 33, w: 2 },
  room2: { x0: 25, x1: 51 },
  hall: { x0: 8, x1: 55, y0: 140, floor: 164 },
  jar: { x: 30, y: 154, w: 13, h: 9 },
  funnel: { top: 147, steps: 6 },
  valve: { x: 20 },
  stairs: { x0: 4, x1: 10 },
  down: { x0: 14, x1: 19 },
  exit: { x: 10 },
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const rooms = [];

  // ---- The terrace, open to the sky, with the tank on it and the player's drop into the first room.
  cut(2, 4, 61, A.terrace - 1);
  const t = A.tank;
  cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
  const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
  fill(t.o0, t.y1, t.o1, t.y1, GRATE);
  cut(A.drop.x0, A.terrace, A.drop.x1, A.j1.y + 1);

  // ---- Junction one: the shaft down to the slab, the gap, the tunnel east along the slab's top to the hole, and under the gap the first room with a drain where the gap's
  // water lands, a hatch at its floor into the shaft the hole lets into, the plate in its floor at the west and the ridge between the pen and the rest.
  const J1 = A.j1;
  const top1 = J1.y + 2;
  const floor1 = top1 + A.room;
  cut(J1.gap, A.terrace, J1.gap + 1, J1.y - 1);
  cut(J1.gap, J1.y - GUTTER, J1.hole + 1, J1.y - 1);
  cut(J1.gap, J1.y, J1.gap + 1, J1.y + 1);
  cut(J1.hole, J1.y, J1.hole + 1, J1.y + 1);
  cut(12, top1, J1.hole - 2, floor1 - 1);
  drain(J1.gap - 2, J1.gap + 3, floor1);
  fill(J1.hole - 1, floor1 - 2, J1.hole - 1, floor1 - 1, HATCH);
  rooms.push({ x0: 12, x1: J1.hole - 2, top: top1, floor: floor1 });
  const P = A.pen;
  cut(P.x0, floor1, P.x0 + P.plate - 1, floor1);
  fill(P.ridge, floor1 - 2, P.ridge + 1, floor1 - 1, ROCK);
  cut(J1.hole, J1.y + 2, J1.hole + 1, floor1 + 1);
  // down the wide shaft to the second slab
  const W = A.wide;
  cut(W.x0, floor1 + 2, W.x1, A.j2.y - 1);

  // ---- Junction two: the second slab. Its tunnel runs west from the wide shaft to the gate in the slab at its end, two tiles square, over the third shaft; a floor of hatch two
  // tiles wide in the slab lets a body fall into the second room under it, which has a hatch into the third shaft.
  const J2 = A.j2;
  const top2 = J2.y + 2;
  const floor2 = top2 + A.room;
  cut(J2.gate, J2.y - GUTTER, W.x1, J2.y - 1);
  cut(J2.gate, J2.y, J2.gate + 1, J2.y + 1);
  fill(A.trap.x, J2.y, A.trap.x + A.trap.w - 1, J2.y + 1, HATCH);
  cut(A.room2.x0, top2, A.room2.x1, floor2 - 1);
  cut(J2.lgate, J2.y, J2.lgate + 1, J2.y + 1);
  drain(J2.lgate - 2, J2.lgate + 3, floor2);
  fill(J2.gate + 2, floor2 - 2, J2.gate + 2, floor2 - 1, HATCH);
  rooms.push({ x0: A.room2.x0, x1: A.room2.x1, top: top2, floor: floor2 });
  cut(J2.gate, top2, J2.gate + 1, A.j3.y - 1);

  // ---- Junction three: the third slab, the gap under the gate's shaft, the tunnel east to the hole over the funnel, and the third room under the gap.
  const J3 = A.j3;
  const top3 = J3.y + 2;
  const floor3 = top3 + A.room;
  cut(J2.gate, J3.y - GUTTER, J3.hole + 1, J3.y - 1);
  cut(J3.gap, J3.y, J3.gap + 1, J3.y + 1);
  cut(J3.hole, J3.y, J3.hole + 1, J3.y + 1);
  cut(12, top3, J3.hole - 2, floor3 - 1);
  drain(J3.gap - 2, J3.gap + 3, floor3);
  fill(J3.hole - 1, floor3 - 2, J3.hole - 1, floor3 - 1, HATCH);
  rooms.push({ x0: 12, x1: J3.hole - 2, top: top3, floor: floor3 });

  // ---- The hall at the foot, the jar and its funnel (the third hole's shaft comes out of its ceiling over the funnel).
  const H = A.hall;
  cut(J3.hole, J3.y + 2, J3.hole + 1, H.y0 - 1);
  cut(H.x0, H.y0, H.x1, H.floor - 1);
  const j = A.jar;
  fill(j.x - 1, j.y - 1, j.x + j.w, j.y + j.h, GLASS);
  cut(j.x, j.y, j.x + j.w - 1, j.y + j.h - 1);
  const mid = J3.hole;
  fill(mid, j.y - 1, mid + 1, j.y - 1, GRATE);
  const f = A.funnel;
  fill(j.x - 1, f.top, j.x + j.w, j.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);

  // ---- The way back up, as Sluicegate's: a stair of ledges in the rock west of the rooms from the third room's door to the first's, and a hole in the third room's floor
  // down to the hall. The second room is no part of it: it is a drop, and its way on is the hatch down the shaft beside it.
  const S = A.stairs;
  const [r1, , r3] = rooms;
  cut(S.x0, r1.floor - 6, S.x1, r3.floor - 1);
  cut(S.x1 + 1, r1.floor - 4, r1.x0 - 1, r1.floor - 2);
  cut(S.x1 + 1, r3.floor - 4, r3.x0 - 1, r3.floor - 2);
  for (let row = r3.floor - 12, k = 0; row >= r1.floor; row -= 12, k++) fill(k % 2 ? S.x1 - 2 : S.x0, row, k % 2 ? S.x1 : S.x0 + 2, row, ROCK);
  const D = A.down;
  cut(D.x0, r3.floor, D.x1, H.y0 - 1);
  fill(D.x1 - 2, H.y0 - 1, D.x1, H.y0 - 1, ROCK);
  fill(D.x0 + 1, H.y0 + 12, D.x1 - 1, H.y0 + 12, ROCK);

  // ---- The parts, in the order the game steps them: the crate, the plate it presses, the gate the plate drives.
  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: H.floor * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'crate', id: 'crate1', x: P.crate * TILE, y: (floor1 - 1) * TILE });
  parts.push({ kind: 'treadle', id: 'plate1', x: P.x0, y: floor1, w: P.plate });
  parts.push({ kind: 'bars', id: 'gate1', flavour: 'gate', from: 'plate1', x: J2.gate, y: J2.y, w: 2, h: 2 });
  parts.push({ kind: 'lever', id: 'lever1', x: A.lever.x, y: A.lever.y, on: true });
  parts.push({ kind: 'bars', id: 'gate2', flavour: 'gate', from: 'lever1', x: J2.lgate, y: J2.y, w: 2, h: 2 });
  parts.push({ kind: 'block', id: 'blocks', count: 2, plan: [[[J1.gap, J1.y], [J3.gap, J3.y]], [[J2.lgate, J2.y]]] });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 33 * TILE, y: (floor1 - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 23 * TILE, y: (floor3 - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 51 * TILE, y: (H.floor - 12) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: H.floor * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-crate', x: 13 * TILE, y: (top1 + 1) * TILE, show: 'crate', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-block', x: 25 * TILE, y: (top1 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-lever', x: 29 * TILE, y: (top1 + 1) * TILE, show: 'lever', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 23 * TILE, y: (H.floor - 9) * TILE, show: 'valve', until: 'valve1' });
  [[18, top1 + 2], [33, floor1 - 3], [44, top2 + 2], [18, top3 + 2], [14, H.y0 + 6], [50, H.y0 + 6]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const place = (say, r) => ({ say, rest: box(r.x0, r.top, r.x1 + 1, r.floor) });
  const hall = { say: 'the hall at the foot', rest: box(H.x0, H.y0, H.x1 + 1, H.floor) };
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
      { name: 'start', worked: [], reach: ['valve1', 'exit', place('the first room', rooms[0]), place('the second room', rooms[1]), place('the third room', rooms[2]), hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: gold, not: [] },
      // A player in the hall goes back up to the first room and the third by the stair: the proof begins on the hall's floor.
      { name: 'the stairs', aside: true, worked: [], from: { x: 24 * TILE, y: H.floor * TILE - T.playerH }, reach: [place('the first room', rooms[0]), place('the third room', rooms[2])], not: [] },
      { name: 'the water let go', worked: ['lever1', 'plate1', 'valve1', 'tank1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'waterworks', name: 'Waterworks', build };
