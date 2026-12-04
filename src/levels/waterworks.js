// Waterworks, the tenth and last bonus level (plans/bonus2.md, B10), the finale: one tankful poured from a terrace down a tall level to a funnel over a glass jar at its foot, and the
// score is the share of it the jar holds when the player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`). It puts four of the mechanics of the bonus levels before it one
// after another down the one stream, so that the score falls with each part left undone: a block in a gap (Cascade, Downpour, Sluicegate), a crate shoved onto a treadle that holds
// a gate of `bars` open at the end of a tunnel (Deadweight), a lever that shuts a second gate of `bars` set in that same tunnel's floor (Sluicegate), a block in a third gap, and
// last Catapult's tipper, which throws what the stream brings it across a chasm onto a landing with a gap three blocks wide, and what lands runs on into the funnel. Four blocks
// (the first gap, the third, the landing's two), a crate and a lever: the most a bonus level asks. The first three junctions are Deadweight's drawing with Sluicegate's lever and
// gate in the second slab (the first version of this level, commit 9ba2689, poured 0.983 to 0.993); the fourth is Catapult's cave, tipper, landing, jar, funnel, hall and stair, set 72
// rows lower (every y of it is Catapult's plus 72) with the third hole at tile 37 as Catapult's first is. Content only, as every level is.
//
// The water's way: shaft one onto a slab with a gap (block one sends it east along a tunnel to a hole), the wide shaft to the second slab, its tunnel west over a floor of hatch (the
// player's way down, water lies on it) and over THE LEVER'S GATE, six tiles wide in the slab (tiles 27 to 32) with the second room under it and a drain in that room's floor, to the
// plate's gate in the slab at the tunnel's end (tile 22), down that shaft straight onto the third gap (tile 22, under the shaft: block three sends it east along the third tunnel),
// to the hole at tile 37, down it into the cave and the mouth of the tipper on the ledge at its east side, which throws west across the chasm onto the landing (two blocks plug its
// gap; open, what falls goes down the shaft to a drain in the hall). The lever starts ON, its gate open, so the one thing the player does with it is throw it off; the crate
// starts off the plate, its gate shut. The player's way is Deadweight's through the third room (pen, ridge, first block, lever on the first room's east wall, hatch, trap, down the
// shaft through the third gap into the third room, its block, gem), then out by a door in the third room's west wall (the room's hatch into the hole's shaft is gone: that shaft is
// the tipper's) onto the stair of ledges in the rock (x 2 to 8, twelve rows apart, first room's door to the hall), down it to the hall, east to the shaft under the landing, up it to
// the ledge a hop under the gap, and the two blocks set from there, east first, as Catapult's are; the valve and the exit on a dais a tile high. Wall pictures: crate, block,
// lever (first room), tipper and block (the hall), valve; `until` the valve is opened. The golden gem is in the cave, by a door in the stair's wall at its second ledge, as
// Catapult's. tools/novice.mjs said nothing of the first drawing and nothing of this one before its first pour (each block a hop from 12 to 32 resting places, 10 goes of 10).
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-12-02, every particle placed in the boxes of tools/plays/waterworks.mjs (written before the first
// pour; the blocks, the crate, the lever and the valve set by the tool, nobody in the way):
//   - THE FIRST DRAWING (three junctions, funnel at the third hole): both blocks, the crate and the lever off 0.993, 0.983, 0.993, no block 0.000, the lever left on 0.588, 0.489,
//     0.489 (a gate two wide takes about half the stream), ten minutes on 0.983 with nothing moving.
//   - THE FOURTH JUNCTION first poured (Catapult's jar, 6 by 3, 384): best 1.000 and 588 in the jar at ten minutes, no block 0.000, the landing's west block short 0.47 to 0.61.
//     But the tipper is fed by a stream smeared by three junctions and not by Catapult's rush from a one-tile mouth, so it throws whenever it is full and the count in the jar
//     is a wide spread: what the jar held in a best pour read 270 to 590 (jars of 448, 384, 512 and 320 gave 0.917, 1.000, 0.966 and 0.844 in pours of 40 s, and 0.697 at ten minutes
//     of one best pour in a jar of 448). So the jar is four wide (256, x 15 to 18, its throat tiles 16 and 17 under the funnel's, centred on them), sized from the least count seen
//     and not the most; it held 402 at ten minutes.
//   - THE TIPPER HIDES WHAT IS BEFORE IT: with the tipper saturating a jar of 320 or 256, the lever's gate left on (two wide, half the stream) read 1.000, and the third gap's block
//     short 0.94 to 1.000, and the landing's east block short 1.000: a part that costs half the stream costs nothing when the tipper has twice what the jar wants. So the lever's gate is
//     six wide (the whole floor of the tunnel from tile 27 to 32, three blocks' cells in the plan's second group), which loses nearly all of the stream, and the third gap is
//     moved under the shaft, so the stream falls on it and not past it. Then, with all five blocks and the crate set: the lever left on 0.35 to 0.41 in three pours of the check, and
//     0.316, 0.578, 0.673, 0.711 and 0.273 in five of the play's partial (the spread is the throws'), best 1.000 in 5 of 5, no block 0.000 in 5 of 5, nothing waiting.
//   - The other partials, before the gate and the gap were moved (jar 320, so the figures are of the earlier drawing and are said so): the landing's west block short 0.46 to 0.72, the
//     landing's east block short 1.000, one landing block (the east) alone 0.42 to 0.64, none of the three 0.43 to 0.57 and 0.36 to 0.61 of a jar of 256, the third gap's block short
//     0.94 to 1.000, the first gap's block short 0.000, the crate off its plate 0.000 (the stream lies in the tunnel's dead end; put on six seconds late it still reaches the jar).
//     With the third gap under its shaft the third block's cost was not poured separately.
//   - The room's hatch into the hole's shaft is gone, and the stair is one stair for the whole level, since a player let into the tipper's mouth is not one that walks out: the
//     third room's way on is its door in the west wall, over a sill, into the stair's shaft (a fly through it and a drive down, as Catapult's first room's).
//   - THE LANDING'S EAST BLOCK COST 0.035 AND THE JAR WAS THE NARROWED ONE (2026-12-03, tools/scored.mjs point 6, each block left out in turn): the throw lands west of the gap's
//     east block, and the tipper, fed by a smeared stream, gives the jar more than it wants. The landing's gap is four wide now (24 to 27, blocks at 24 and 26, as Catapult's;
//     the shaft under it and the ledge in it, x 26 to 27, narrowed). With only that change the west block cost 0.000 (a jar four wide, 256, was filled by what one block caught:
//     best 1.000 with 1,298 to 1,346 alive, the partial 0.35 to 0.44). A jar six wide (384, Catapult's) cost the blocks 0.57 and 0.36 but read the best 0.880 and 1.000, 1.000 in
//     three pours, and 0.909 at ten minutes in the full run (a count of 338 to 349 at the least), a fail of point 1. So the jar is five wide (14 to 18, 320, its throat tiles 16 and 17
//     under the funnel's). Five pours each on the GPU at speed 4: best 1.000 in 5 of 5, no block 0.000, the partial (every block set and the crate on its plate with the lever left on)
//     0.566, 0.291, 0.462, 0.228, 0.455, and each thing left out in turn cost: the first gap's block 1.000, the third's 1.000, the landing's west block (24, 146) 0.435, its east
//     block (26, 146) 0.200, the crate on its plate 1.000, the lever 0.579.
//   - The play (won at 94.3 to 95.0 s at speed 4 in five plays, 92.8 s at real speed) sets the first block, throws the lever off, shoves the crate onto its plate, goes down the
//     shaft into the third room and sets its block, down the stair and sets the landing's two blocks from the ledge, then opens the valve.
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
  j2: { y: 80, gate: 22, lgate: 27, lw: 6 },
  lever: { x: 33, y: 47 },
  j3: { y: 116, gap: 22, hole: 37 },
  room: 8,
  // The shaft the first hole lets into is four wide over the second slab.
  wide: { x0: 36, x1: 40 },
  // The pen: the first room's west end, with the plate in its floor against the west wall, the crate east of it and the ridge at its east; the plate's width in tiles.
  pen: { x0: 12, x1: 23, plate: 3, crate: 16, ridge: 24 },
  // The floor of hatch in the second slab, and the second room's east end.
  trap: { x: 33, w: 2 },
  room2: { x0: 25, x1: 51 },
  // The fourth junction is Catapult's, set 72 rows lower: the third hole's shaft comes down into a cave and into the mouth of a tipper on a ledge at its east side, which throws
  // west across a chasm onto a landing slab with a gap two blocks wide in it, and what lands runs on into the funnel over the jar.
  cave: { x0: 12, x1: 52, y0: 132, ledge: 142 },
  tipper: { x: 35, y: 137, w: 6, h: 5, side: -1, need: 360 },
  land: { y: 146, gap: 24, n: 2 },
  jar: { x: 14, y: 153, w: 5, h: 3 },
  funnel: { top: 146, steps: 6, mid: 16 },
  hall: { x0: 2, x1: 50, y0: 158, floor: 164 },
  stand: { x0: 26, x1: 27, y: 151 },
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
  cut(J2.lgate, J2.y, J2.lgate + J2.lw - 1, J2.y + 1);
  drain(J2.lgate - 2, J2.lgate + J2.lw + 1, floor2);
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
  rooms.push({ x0: 12, x1: J3.hole - 2, top: top3, floor: floor3 });

  // ---- The cave under the third hole, the ledge and the swing's room, the tipper's drain on the ledge east of it (Catapult's, 72 rows down).
  const C = A.cave;
  cut(J3.hole, J3.y + 2, J3.hole + 1, C.y0);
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
  const S0 = A.stand;
  fill(S0.x0, S0.y, S0.x1, S0.y, ROCK);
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

  // ---- The way up and down: a stair of ledges in the rock west of the rooms, twelve rows apart, from the first room's door to the hall, with a door to the third room and one into
  // the cave (the golden gem is across it).
  const S = A.stairs;
  const [r1, , r3] = rooms;
  cut(S.x0, r1.floor - 6, S.x1, H.floor - 1);
  cut(S.x1 + 1, r1.floor - 4, r1.x0 - 1, r1.floor - 2);
  cut(S.x1 + 1, r3.floor - 4, r3.x0 - 1, r3.floor - 2);
  cut(S.x1 + 1, H.floor - 27, 11, H.floor - 25);
  for (let row = H.floor - 12, k = 0; row >= r1.floor; row -= 12, k++) fill(k % 2 ? S.x1 - 2 : S.x0, row, k % 2 ? S.x1 : S.x0 + 2, row, ROCK);

  // ---- The parts, in the order the game steps them: the crate, the plate it presses, the gate the plate drives.
  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: (H.floor - 1) * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'crate', id: 'crate1', x: P.crate * TILE, y: (floor1 - 1) * TILE });
  parts.push({ kind: 'treadle', id: 'plate1', x: P.x0, y: floor1, w: P.plate });
  parts.push({ kind: 'bars', id: 'gate1', flavour: 'gate', from: 'plate1', x: J2.gate, y: J2.y, w: 2, h: 2 });
  parts.push({ kind: 'lever', id: 'lever1', x: A.lever.x, y: A.lever.y, on: true });
  parts.push({ kind: 'bars', id: 'gate2', flavour: 'gate', from: 'lever1', x: J2.lgate, y: J2.y, w: J2.lw, h: 2 });
  const land = [];
  for (let k = 0; k < L.n; k++) land.push([L.gap + 2 * k, L.y]);
  parts.push({ kind: 'block', id: 'blocks', count: 2 + L.n, plan: [[[J1.gap, J1.y], [J3.gap, J3.y], ...land], [0, 1, 2].map((k) => [J2.lgate + 2 * k, J2.y])] });
  parts.push({ kind: 'tipper', id: 'tipper1', ...A.tipper });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 33 * TILE, y: (floor1 - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 23 * TILE, y: (floor3 - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 32 * TILE, y: (L.y - 3) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (H.floor - 1) * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-crate', x: 13 * TILE, y: (top1 + 1) * TILE, show: 'crate', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-block', x: 25 * TILE, y: (top1 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-lever', x: 29 * TILE, y: (top1 + 1) * TILE, show: 'lever', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-tipper', x: 12 * TILE, y: (H.y0 + 1) * TILE, show: 'tipper', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-block2', x: 31 * TILE, y: (H.y0 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 38 * TILE, y: (H.floor - 10) * TILE, show: 'valve', until: 'valve1' });
  [[18, top1 + 2], [33, floor1 - 3], [44, top2 + 2], [18, top3 + 2], [20, C.y0 + 3], [44, C.y0 + 3], [14, H.y0 + 3], [26, H.y0 + 1]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const place = (say, r) => ({ say, rest: box(r.x0, r.top, r.x1 + 1, r.floor) });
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
      { name: 'start', worked: [], reach: ['valve1', 'exit', place('the first room', rooms[0]), place('the second room', rooms[1]), place('the third room', rooms[2]), hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: [cave, ...gold], not: [] },
      // A player in the hall goes back up to the first room and the third by the stair: the proof begins on the hall's floor.
      { name: 'the stairs', aside: true, worked: [], from: { x: 14 * TILE, y: H.floor * TILE - T.playerH }, reach: [place('the first room', rooms[0]), place('the third room', rooms[2])], not: [] },
      { name: 'the water let go', hint: [{ id: 'plate1' }, { id: 'blocks', at: [28, 44] }, { id: 'lever1' }, { id: 'blocks', at: [22, 116] }, { id: 'blocks', at: [26, 146] }, { id: 'blocks', at: [24, 146] }, { id: 'valve1' }], worked: ['lever1', 'plate1', 'valve1', 'tank1', 'tipper1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'waterworks', name: 'Waterworks', build };
