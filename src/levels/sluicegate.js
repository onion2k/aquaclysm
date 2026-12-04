// Sluicegate, the fourth bonus level (plans/bonus2.md, B4): one tankful poured from a terrace down a tall level to a funnel over a glass jar at its foot, as Cascade
// and Downpour pour theirs, and the score is the share of it the jar holds when the player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`). What is new to the
// bonus run is a gate and the lever that drives it: a floor of `bars` in the middle of the way, two tiles square in a slab, wired `from` a lever. The lever is a lever and
// not a valve, so it is thrown by flying into it and is thrown back by flying into it again (a rest of half a second); the gate is as open as it says, so a gate open is a
// hole the water falls through and is lost, and a gate shut is a floor that sends the stream on along a tunnel. The lever starts ON (the gate open), so the one thing
// the player does with it is throw it OFF, and the tool's best placement says so (`placements.put.best`, the first level to use it). Content only, as every level is.
//
// The water's way is Cascade's, with its middle junction changed: the tank pours down a shaft onto a slab with a gap, a block in the gap sends it along a tunnel to a
// hole (junction one); the hole's shaft is four tiles wide and the stream falls through its west half onto the second slab, half on a floor and half on the gate, which
// shut sends all of it west along a tunnel to the next hole (junction two); and the third slab has a gap under the shaft that a second block plugs, which sends it east
// to the hole over the jar. Two blocks and one lever, in the order the water meets them; any one left undone and the stream is lost, but the gate left open only loses
// the half of it that falls through the gate, so a player who has done two things of three has about what half of a tankful is (the partial of `placements`).
// The valve that lets the tank go is at the foot with the exit, as in the others.
//
// The player's way is the shafts', as Cascade's: a drop from the terrace into the first room; there the two pictures on the wall (a block, a lever), the lever high on
// the wall over the floor (a hop of five rows, so a walk does not throw it) and its wire of lamps running to the gate; the first block is set from the floor under its
// gap; a hatch in the wall into the shaft; and the fall down it onto the second slab, west to the hole, down it through the third gap into the third room, and its
// hatch into the shaft to the hall. The second room, under the gate, is come to only through the gate while it is open (the lever as it began): it is a drop and not a way.
// A fall is not the end of a try: the stair in the rock west of the first and third rooms, as Cascade's, goes from the hall up to both.
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-12-02, every particle placed in the boxes of tools/plays/sluicegate.mjs (written before
// the first pour; the blocks, the lever and the valve set by the tool, nobody in the way):
//   - A gate that is a floor has two states and only the open one loses water: the first drawing had the gate's hole under the stream's whole west half (the hole's cells
//     38 to 39, the stream falling on 37 and 38) and the open gate took four fifths of it, the vessel 0.197 and 0.217 (partial); moving the gate one tile east (cells 39 and
//     40, the wide shaft a tile wider), so that the stream falls wholly on the floor beside it and the gate takes what splashes and runs, read 0.487, 0.487 and 0.484 in
//     three pours. Both blocks and the lever shut read 1.000 in every pour (3,721 of 3,744 alive, 23 gone, 79 to 92 left in the tank as film), no block 0.000 and the same
//     with the gate shut and the third gap open: the whole tank down a drain, 3,645 gone.
//   - The lever starts on and the gate is open, since a floor that opens is the only thing a gate can be here: `bars` has no inverse, and a gate across a tunnel that
//     shuts it holds the water back and leaves it to spill where it will. So what the player does with the lever is throw it off, and `placements.put.best` says so
//     (`lever1: { on: false, out: 0, swing: 0 }`), which the tool sets as it sets the blocks; the partial is the same blocks with the lever as it began.
//   - A lever thrown late keeps most of what is still to come: thrown by the tool three seconds after the valve the vessel read 0.937 (the tank's mouth is two tiles
//     wide and the stream has the first slab and a long fall to cross before it meets the gate), so a slow hand costs a sixteenth and not a half; the gradual score is
//     the gate left open.
//   - The rules' flood cannot see a gate (`bars` is no tile), so the gate's cells are the second group of the block's plan (Ballast's board is the model): flood takes the hole
//     as shut, `tools/novice.mjs` leaves it out of what a player sets a block in, and the count of blocks (two) is of the first group alone. A player could in theory press a
//     block into the open gate's hole from the second room, but has two blocks and three places, so the third is the one they cannot spare.
//   - The lever is high on the wall, a hop of five rows over the floor, and the player's walk under it does not throw it (the play walks to it and checks); flown into it is
//     thrown, and flown into again within the half second of its rest it is not, a second visit after it is thrown back (the play throws it off, on and off again).
//   - The second room, under the gate, is a drop with a drain in its floor and a hatch into the shaft beside it: a player who falls through the open gate goes on down by it,
//     through the third gap, to the third room, and the stair brings them up to the first, where the lever is. `tools/novice.mjs` said nothing before the first pour.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a tunnel over a slab, as the tall levels have them.
const GUTTER = 4;

export const AT = {
  // The terrace's floor, and the tank standing on it with its mouth over the first gap.
  terrace: 24,
  tank: { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 29 },
  drop: { x0: 14, x1: 15 },
  // Three junctions: the slab's top row, the gap's (or gate's) west tile, the west tile of the hole the tunnel runs to, and the room under the slab.
  j1: { y: 44, gap: 28, hole: 37 },
  j2: { y: 80, gap: 39, hole: 28 },
  j3: { y: 116, gap: 28, hole: 36 },
  room: 8,
  // The shaft the first hole lets into is four wide over the second slab, so that half of the stream falls on the gate and half on the floor beside it.
  wide: { x0: 36, x1: 40 },
  hall: { x0: 8, x1: 55, y0: 140, floor: 164 },
  jar: { x: 30, y: 154, w: 13, h: 9 },
  funnel: { top: 147, steps: 6 },
  valve: { x: 20 },
  lever: { x: 24, y: 47 },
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
  // water lands and a hatch at its floor into the shaft the hole lets into.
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
  cut(J1.hole, J1.y + 2, J1.hole + 1, floor1 + 1);
  // down the wide shaft to the second slab
  const W = A.wide;
  cut(W.x0, floor1 + 2, W.x1, A.j2.y - 1);

  // ---- Junction two: the second slab. Its tunnel runs west from the wide shaft to the hole over the third gap; its gate is the hole in the slab under the shaft's east half,
  // two tiles square, with the second room under it, a drain in that room's floor where what falls through lands, and a hatch into the shaft the hole lets into.
  const J2 = A.j2;
  const top2 = J2.y + 2;
  const floor2 = top2 + A.room;
  cut(J2.hole, J2.y - GUTTER, W.x1, J2.y - 1);
  cut(J2.hole, J2.y, J2.hole + 1, J2.y + 1);
  cut(J2.gap, J2.y, J2.gap + 1, J2.y + 1);
  cut(J2.hole + 3, top2, 51, floor2 - 1);
  drain(J2.gap - 2, J2.gap + 3, floor2);
  fill(J2.hole + 2, floor2 - 2, J2.hole + 2, floor2 - 1, HATCH);
  rooms.push({ x0: J2.hole + 3, x1: 51, top: top2, floor: floor2 });
  cut(J2.hole, top2, J2.hole + 1, A.j3.y - 1);

  // ---- Junction three: the third slab, the gap under the shaft of the second hole, the tunnel east to the hole over the funnel, and the third room under the gap.
  const J3 = A.j3;
  const top3 = J3.y + 2;
  const floor3 = top3 + A.room;
  cut(J3.gap, J3.y - GUTTER, J3.hole + 1, J3.y - 1);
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

  // ---- The way back up, as Cascade's: a stair of ledges in the rock west of the rooms from the third room's door to the first's, and a hole in the third room's floor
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

  // ---- The parts, in the order the game steps them: the lever before the gate it drives.
  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: H.floor * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'lever', id: 'lever1', x: A.lever.x, y: A.lever.y, on: true });
  parts.push({ kind: 'bars', id: 'gate1', flavour: 'gate', from: 'lever1', x: J2.gap, y: J2.y, w: 2, h: 2 });
  parts.push({ kind: 'block', id: 'blocks', count: 2, plan: [[[J1.gap, J1.y], [J3.gap, J3.y]], [[J2.gap, J2.y]]] });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 31 * TILE, y: (floor1 - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 23 * TILE, y: (floor3 - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 51 * TILE, y: (H.floor - 12) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: H.floor * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-block', x: 13 * TILE, y: (top1 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-lever', x: 17 * TILE, y: (top1 + 1) * TILE, show: 'lever', until: 'valve1' });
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
      { name: 'start', worked: [], reach: ['valve1', 'exit', 'lever1', place('the first room', rooms[0]), place('the third room', rooms[2]), hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: gold, not: [] },
      // A player in the hall goes back up to the first room and the third by the stair: the proof begins on the hall's floor.
      { name: 'the stairs', aside: true, worked: [], from: { x: 24 * TILE, y: H.floor * TILE - T.playerH }, reach: [place('the first room', rooms[0]), place('the third room', rooms[2])], not: [] },
      { name: 'the water let go', hint: [{ id: 'lever1' }, { id: 'blocks', at: [28, 44] }, { id: 'blocks', at: [28, 116] }, { id: 'valve1' }], worked: ['lever1', 'valve1', 'tank1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'sluicegate', name: 'Sluicegate', build };
