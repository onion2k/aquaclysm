// Deadweight, the eighth bonus level (plans/bonus2.md, B8): one tankful poured from a terrace down a tall level to a funnel over a glass jar at its foot, as Cascade and Sluicegate pour theirs, and the score is the share of it the jar holds when the player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`). What is new to the bonus run
// is a crate and a treadle: a crate shoved west along the first room's floor onto a plate holds a gate of `bars` open, in the middle of the way, for as long as it stays; the
// gate is two tiles square in a slab at the end of a tunnel the stream runs along, so shut it is a floor at the foot of a dead end (the water lies there and goes no further) and
// open it is a hole the stream falls down, on to a gap that a second block sends east to the funnel. Content only, as every level is.
//
// The water's way is Sluicegate's: the tank pours down a shaft onto a slab with a gap, and a block in the gap sends it along a tunnel to a hole (junction one); the hole's
// shaft is four tiles wide over the second slab, where the stream runs west along a tunnel to the gate in the slab's far end (junction two); and the third slab has a gap
// four tiles east of where the gate's shaft lands, which a second block plugs to send the stream east to the hole over the jar (junction three). So three things in the order the water
// meets them, two blocks and the crate on its plate, and any one of them left undone and the jar is dry. The valve that lets the tank go is at the foot with the exit.
//
// The player's way is the shafts', as Cascade's and Sluicegate's, with the crate before everything: a drop from the terrace into the first room's pen, a floor twelve tiles
// long walled at both ends with a ridge two tiles high at its east, the plate at its west wall and the crate between the plate and the drop (the crate's picture on the wall
// shows it shoved onto the plate); the player lands east of the crate and walks west into it. Then over the ridge, the first block set from the floor under its gap, the hatch
// into the shaft, the fall onto the second slab, west along it to a floor of hatch (which a body falls through and water lies on, so the way for a player is under the tunnel
// and not through the gate, shut or open), the second room, its hatch into the third shaft, down it onto the third slab and east along it into the third gap and the third room, whose block is set and whose
// hatch lets into the last shaft to the funnel. A fall is not the end of a try: the stair in the rock west of the first and third rooms goes from the hall up to both.
//
// What building it found is below, each on the real liquid on the GPU at speed 4 on 2026-12-02, every particle placed in the boxes of tools/plays/deadweight.mjs (written
// before the first pour; the blocks, the crate and the valve set by the tool, nobody in the way). tools/novice.mjs said nothing of it before that pour (each block a hop from
// 18 and 24 resting places, the pictures of the crate, the block and the valve on the walls).
//   - The first drawing poured as drawn: both blocks and the crate on its plate read 1.000 in every pour (3,705 to 3,721 of 3,744 alive, 23 to 39 gone, 79 to 92 left in the
//     tank as film; 3,372 in the jar, 111 lying in the second tunnel and 66 in the third, still, from 30 s to ten minutes), and nothing set 0.000 in every pour (99 alive, 3,645 gone).
//   - THE SECOND DRAWING (the first was all or nothing and had no placement for the tool's `partial`): the gate and its shaft moved west to tile 22 and the third slab's tunnel
//     runs west to meet it, so the stream falls on the third slab's floor four tiles west of the gap (28) and runs east past it instead of falling straight onto it: a gap
//     the stream runs past takes only part of it, and a block in it sends the rest on. The player walks east off the landing into the gap and falls into the third room (18
//     resting places from which the block is a hop; novice said nothing again). Poured as before: both blocks and the crate 0.993, 0.993, 0.980 (3,713 to 3,723 alive, 21
//     to 31 gone); the crate and the first block only (`placements.partial`, with `put.partial` the same crate and plate as best) 0.765 in three pours alike (2,927 alive, 817
//     gone); nothing 0.000 (99 to 105 alive). A crate put on late is still not a cost (the shut gate keeps its water): the tool can express a static placement only, so the
//     gradual score is a block short, not a late hand.
//   - The first drawing: the gate is a floor at the foot of a dead end, and a shut one keeps the water and does not lose it: with the blocks set and the crate where it began the jar read 0.000
//     and 3,722 of 3,744 were alive, lying in the tunnel and the shaft above the gate, none waiting to come back. So a crate put on its plate late is not a late hand costing
//     a share but a gate that is opened on what is waiting: put on six seconds after the valve the jar read 1.000. The level has no gradual score from timing, and no placement
//     for the tool's `partial` (a block short sends the stream to a drain, the crate short holds it): it is all or nothing, as Cascade's is, and the play says no partial.
//   - The crate's place is the pen, a floor twelve tiles long with the plate in it against the west wall and a ridge two tiles high at its east: a crate steps up a lip of one
//     cell and not two, so it cannot be shoved into the way to the hatch (the lock that Ballast found), and a player who shoves it east, or lands the wrong side of it, flies over
//     the ridge or the crate and shoves it west. The drop from the terrace lands east of it, so the first thing a body can do is walk into it: it is shoved 18 pixels and the
//     plate is down (0.6 s), the crate at 109 to 110 of the plate's 96 to 120, and it stays there while the player goes, the plate down and the gate open from the first to the end.
//   - The player's way does not go through the gate: a floor of hatch in the second slab drops a body into the second room whether the gate is open or shut, and water runs
//     over it (a hatch holds water), so a player who has not shoved the crate is no more stuck than one who has; the gate is for the water alone.
//   - The play (won at 84.4 to 85.1 s of the game in five plays at speed 4 on the GPU and at 82.7 s at real speed, and at 83.7 s once on the CPU adapter, 37 checks held and
//     none failed there) has the jar at 0.972 twelve seconds after the valve and the whole tankful in it. The stuck hunt asked from 316 places along the play (the golden gem's stage
//     is come to by no beat) and found nothing; ten minutes after a pour 3,721 were alive and 23 gone from 30 s to 600 s, none moving.
//   - A gate is wired from a plate and needs nothing of the flood: the rules' flood sees the gate's hole as open (the best case) and the proof's `work` puts the plate pressed.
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
  j2: { y: 80, gate: 22 },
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
  parts.push({ kind: 'block', id: 'blocks', count: 2, plan: [[[J1.gap, J1.y], [J3.gap, J3.y]]] });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 33 * TILE, y: (floor1 - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 23 * TILE, y: (floor3 - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 51 * TILE, y: (H.floor - 12) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: H.floor * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-crate', x: 13 * TILE, y: (top1 + 1) * TILE, show: 'crate', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-block', x: 28 * TILE, y: (top1 + 1) * TILE, show: 'block', until: 'valve1' });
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
      { name: 'the water let go', worked: ['plate1', 'valve1', 'tank1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'deadweight', name: 'Deadweight', build };
