// Level six, Spillway: blocks, in the first tall level (64 tiles across and 180 down, as plans/tall.md says a tall level is). A
// block is two tiles square, stops water and not the player, and a gap meant for one is the same size, in a floor two tiles
// thick. It assumes the twin burner and the magnet, as level five does, and is finishable with the jet, the down burn and
// walking alone. Content only, as the levels before it are: its tiles, its parts in the order the game steps them (the pipes
// first, since a pipe names itself in the mask's four high bits), and the `stages` that tools/reach.mjs proves.
//
// One tank on a terrace in the sun at the top and one stream worked down the level, through five rooms. Every room is a cave
// with its machine in the rock over it and, for a floor, a long grate that is the mouth of the pipe laying the room's water at
// the head of the next room's shaft. So whichever way a block sends the stream it goes on down the level: a wrong block costs
// time and nothing else, and a block taken back, or brought by a press with none in hand, never starves a room below. The way
// down for the player is the chute at the end of each room, a hole in its floor past the gate or door the room's water opens.
//
//   1. met alone    the valve on the ledge in the first chamber opens the tank on the terrace, and its stream falls through a gap in
//                   the chamber's roof and is lost. A wall picture shows the key as bound and a block in a gap. One block in the
//                   gap stands the stream on it and sends it along a tunnel into a bucket, whose gate opens the way on
//   2. asked for    a stair of two gaps running left, the second under the hole the first sends the water to, and a wheel under
//                   the second's hole that winds a door. Plugged from the second to the first, the stream runs down the stair
//                   and winds the wheel. The first gap is a stream's, and a stream falling through a gap drags the player down
//                   with it, so the lower gap is plugged first, while it is dry
//   3. taken back   a stair of three running right, a bucket at its end under the last hole. Every block is set above by now,
//                   and a press with none in hand brings the oldest to where the player hovers: three presses plug the three
//                   gaps, lower first, and the stream runs the length of the stair into the bucket, which opens its gate
//   4. combined     a column four tiles wide and twenty-four rows deep with a gap at its foot, which the stream falls the length
//                   of. A block in the gap stands the water in the column, which lifts the player, on the ledge beside the
//                   block, to a doorway at its top, a sill 192 pixels over the foot (a held climb is 158), and out along a
//                   corridor. The golden gem is at the top of the column, off the way on
//   5. the foot     a chute at the corridor's end drops the player to the foot of the level, and the exit
//
// What building it found, each on the real liquid on the GPU, for the next level with blocks and a tall one:
//
//   - A stream drags the player (the game takes half the mean speed of the water in their box). A gap met under a stream that
//     has only come a short way, the second of a stair under the first's hole, cannot be hovered into: so a stair is plugged
//     from its last gap to its first, and the first gap, under a stream that has fallen the length of a shaft, can be.
//   - A gap is hovered into from below, from a ledge or the floor that gives the player a full tank: a climb to it that begins
//     with a hover leaves nothing to hold the press with. Every press in the play is made from a landing.
//   - An open gap leaks, and a wheel sums and a bucket keeps all that ever falls on them. Measured on the GPU with the gaps as first drawn
//     (the game's seconds until the door or gate opened, from the last block, at most 180): room 2, with no block it did not open in
//     180 s (the wheel read 0.97), with the first gap alone 18 s, with the second alone 74 s, with both 4.3 s; room 3, with the first
//     gap alone 43 s, the third gap alone and the second alone never, the first and second 15 s, the first and third 19 s, the second
//     and third 96 s, all three 6.3 s. That is a fifth to a third of the stream, not a trickle. The cure is in the drawing: a weir a
//     tile or four high beside every gap, and a second one five tiles on, so that what is splashed over the first is held between them,
//     and each hole that feeds a gap one tile wide over the half of the gap furthest from its weir, so that the stream lands in the
//     gap's middle and not against the weir. A weir is stamped by a part (a door of `bars` that nothing opens), not drawn in tiles,
//     because the rules' flood reads the tiles and cannot see water rise over a wall: drawn in tiles, every vessel below was called
//     fed by nothing. With the cure, in the same terms: with no block, or any one or two blocks short, nothing opens in 180 s and the
//     vessel reads 0.00; with all of them, room 2 opens in 9.7 s and room 3 in 11.9. The weirs park water, so the tank is 26 tiles wide and
//     lays 11,310 particles (the first, of 7,488, starved the column, which read 0.35 full after thirty seconds).
//   - The rules' flood cannot see a basin fill and run over. The foot of the column is therefore not in the block's `plan`
//     (planned, it would stand the water on the block for ever and everything below it would be fed by nothing), and the level
//     has no gate at its foot: a bucket under the column's overflow cannot pass the rules, and one under what the open gap lets
//     through fills long before the player comes.
//   - A block is taken back at a touch, so a player who sets one from a hover in its gap and flies up into the water it holds
//     touches it again and lets the water go. They rise out of its square, and stand on the ledge of the column's floor beside it.
//   - A column the player floats up is four tiles wide: at two, their own body displaces the water, the mean speed the game reads
//     in their box is downward, and the water drags them down at the foot however long the jet is held.
//   - A flight begins with a landing, which fills the tank: a pilot that is asked for a hover or a climb from a hover burns the
//     tank to nothing in the first of them and falls back, and a ledge is landed on from over it, never flown to from under it.
import { sheet, maskOf, TILE, ROCK, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// A staircase of gaps for blocks. A stream falls down a shaft two tiles wide onto the gap `A` of the first slab; with a
// block in it the water stands on the block and runs along the slab, through a tunnel, to a hole `B` and falls from it onto
// the gap `A` of the next slab, a pocket's height lower, and so on. Every slab is two tiles thick, every gap and hole two
// tiles square, and the water is held in its way by rock: a pillar on the near side of each gap, a wall at the far end.
const SHAFT = 6; // the rows of the shaft above the first slab
const POCKET = 6; // the rows between one slab and the next
const RUN = 12; // the tiles from a gap to its hole
const GUTTER = 4; // the rows of the tunnel over the first slab
const WEIR_GAP = 1; // the rows left over a weir

function stairs({ cut }, { x, t, dir, n, weirs }) {
  const stages = [];
  let xa = x;
  for (let k = 0; k < n; k++) {
    const y = t + SHAFT + (2 + POCKET) * k;
    const xb = xa + dir * RUN;
    stages.push({ a: { x: xa, y }, b: { x: xb, y } });
    xa = xb;
  }
  cut(x, t, x + 1, t + SHAFT - 1);
  // A hole that feeds the gap of the next slab is one tile wide, over the half of that gap furthest from its weir: the stream that falls
  // out of it lands in the gap's middle, and not against the weir, where an open gap would throw it over. The last hole is wide, over a vessel.
  stages.forEach((s, k) => {
    const last = k === stages.length - 1;
    s.hole = last ? [s.b.x, s.b.x + 1] : dir > 0 ? [s.b.x, s.b.x] : [s.b.x + 1, s.b.x + 1];
  });
  // The tunnel along the first slab, as high as the last rows of the shaft.
  const first = stages[0];
  if (dir > 0) cut(x + 2, first.a.y - GUTTER, first.hole[1], first.a.y - 1);
  else cut(first.hole[0], first.a.y - GUTTER, x - 1, first.a.y - 1);
  stages.forEach((s, k) => {
    cut(s.a.x, s.a.y, s.a.x + 1, s.a.y + 1);
    cut(s.hole[0], s.b.y, s.hole[1], s.b.y + 1);
    // The pocket over the slab, for every slab but the first.
    if (k > 0) cut(Math.min(s.a.x, s.hole[0]), s.a.y - POCKET, Math.max(s.a.x + 1, s.hole[1]), s.a.y - 1);
    for (const off of [0, 5]) weirs.push({ x: dir > 0 ? s.a.x + 2 + off : s.a.x - 1 - off, h: (k > 0 ? POCKET : GUTTER) - WEIR_GAP, y: s.a.y });
  });
  return stages;
}

export const AT = {
  tank: { x0: 4, y0: 3, x1: 29, y1: 19, o0: 8, o1: 9 },
  ground: 20,
  hole0: { x0: 32, x1: 37 },
  // Band one.
  gap1: { x: 8, y: 28 },
  c1: { y0: 30, y1: 45, floor: 46 },
  bucket1: { x: 23, y: 33, w: 8, h: 6 },
  gate1: { x: 44, y: 30, w: 2, h: 16 },
  mouth1: { x: 4, y: 46, w: 36, h: 1 },
  chute1: { x0: 57, x1: 60 },
  // Band two.
  s2: { x: 54, t: 50 },
  c2: { floor: 80 },
  wheel2: { x: 28, y: 66, w: 6, h: 8 },
  door2: { x: 18, y: 76, w: 2, h: 4 },
  mouth2: { x: 20, y: 80, w: 41, h: 1 },
  chute2: { x0: 3, x1: 6 },
  // Band three.
  s3: { x: 8, t: 84 },
  c3: { floor: 122 },
  bucket3: { x: 42, y: 109, w: 8, h: 6 },
  gate3: { x: 52, y: 108, w: 2, h: 14 },
  mouth3: { x: 3, y: 122, w: 49, h: 1 },
  chute3: { x0: 57, x1: 60 },
  // Band four: a column four tiles wide, with a block in the gap at its foot, and a doorway at its top.
  column: { x: 52, w: 4, y0: 126, y1: 151, sill: 128 },
  gap4: { x: 54, y: 152 },
  door4: { x0: 50, x1: 51, y0: 126, y1: 127 },
  corridor: { x0: 4, x1: 49, y0: 126, y1: 127 },
  drain4: { x0: 44, x1: 47, y: 128 },
  c4: { x0: 12, x1: 61, y0: 154, y1: 160, floor: 161 },
  chute4: { x0: 4, x1: 9, y0: 128, y1: 165 },
  // Band five.
  c5: { y0: 166, y1: 175, floor: 176 },
  exit: { x: 50, y: 176 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;

  // The terrace, open to the sky, with the tank standing on its ground.
  cut(2, 2, 61, A.ground - 1);
  cut(A.tank.x0 + 1, A.tank.y0 + 1, A.tank.x1 - 1, A.tank.y1 - 1);
  const held = tank(A.tank.x0, A.tank.y0, A.tank.x1, A.tank.y1, A.tank.o0, A.tank.o1);
  // A grate in its mouth lets the water through and stops the player: opened, a tank is an empty box a player could fly up into
  // through the gap and the shaft under it, and only the mouth lets them out again.
  fill(A.tank.o0, A.tank.y1, A.tank.o1, A.tank.y1, GRATE);
  const tank1 = { kind: 'tank', id: 'tank', from: 'valve1', ...held };

  // Band one: the shaft, the tunnel along the slab, the gap, and the catch over the bucket.
  cut(8, 20, 9, 27);
  cut(10, 26, 29, 27);
  cut(A.gap1.x, A.gap1.y, A.gap1.x + 1, A.gap1.y + 1);
  cut(25, 28, 29, 29);
  cut(A.hole0.x0, A.ground, A.hole0.x1, 29);
  const c1 = A.c1;
  cut(2, c1.y0, 61, c1.y1);
  fill(12, 38, 17, 38, ROCK);
  cut(A.mouth1.x, A.mouth1.y, A.mouth1.x + A.mouth1.w - 1, A.mouth1.y);
  cut(A.chute1.x0, A.c1.floor, A.chute1.x1, 61);

  const weirs = [{ x: A.gap1.x + 2, y: A.gap1.y, h: 1 }];
  // Band two: a stair of two running left, and a wheel under its end.
  const st2 = stairs({ cut }, { x: A.s2.x, t: A.s2.t, dir: -1, n: 2, weirs });
  cut(46, 58, 61, 79);
  cut(20, 66, 45, 79);
  cut(2, 58, 17, 79);
  cut(A.door2.x, A.door2.y, A.door2.x + 1, A.door2.y + 3);
  fill(46, 70, 52, 70, ROCK);
  fill(38, 74, 41, 74, ROCK);
  cut(A.mouth2.x, A.mouth2.y, A.mouth2.x + A.mouth2.w - 1, A.mouth2.y);
  cut(A.chute2.x0, A.c2.floor, A.chute2.x1, 91);

  // Band three: a stair of three running right, and a bucket under its end.
  const st3 = stairs({ cut }, { x: A.s3.x, t: A.s3.t, dir: 1, n: 3, weirs });
  cut(2, 92, 17, 121);
  cut(18, 100, 29, 121);
  cut(30, 108, 61, 121);
  fill(12, 102, 17, 102, ROCK);
  fill(12, 112, 17, 112, ROCK);
  fill(22, 112, 29, 112, ROCK);
  fill(34, 116, 41, 116, ROCK);
  cut(A.mouth3.x, A.mouth3.y, A.mouth3.x + A.mouth3.w - 1, A.mouth3.y);
  cut(A.chute3.x0, A.c3.floor, A.chute3.x1, 153);

  // Band four: the column, the doorway at its top and the corridor away from it, the drain its overflow runs to, and
  // the chamber under the column's foot.
  const col = A.column;
  cut(col.x, col.y0, col.x + col.w - 1, col.y1);
  cut(A.gap4.x, A.gap4.y, A.gap4.x + 1, A.gap4.y + 1);
  cut(A.door4.x0, A.door4.y0, A.door4.x1, A.door4.y1);
  cut(A.corridor.x0, A.corridor.y0, A.corridor.x1, A.corridor.y1);
  // What runs over the column's sill, a film along the corridor's floor, is swallowed by a grate in it and goes home.
  drain(A.drain4.x0, A.drain4.x1, A.drain4.y);
  cut(A.chute4.x0, A.chute4.y0, A.chute4.x1, A.chute4.y1);
  cut(A.c4.x0, A.c4.y0, A.c4.x1, A.c4.y1);
  // What falls through the foot of the column, goes down a drain and home: nothing in the level waits on it.
  drain(A.c4.x0, A.c4.x1, A.c4.floor);

  // Band five: the last chamber, its floor a grate over a drain.
  const c5 = A.c5;
  cut(2, c5.y0, 61, c5.y1);
  fill(2, c5.floor, 61, c5.floor, ROCK);

  const w2 = A.wheel2;
  const wheel2 = { kind: 'wheel', id: 'wheel2', cx: (w2.x + 3) * TILE, cy: (w2.y + 4) * TILE, r: 24, zone: { ...w2 }, need: 900 };
  const pipes = [
    { kind: 'pipe', id: 'pipe1', mouth: { ...A.mouth1 }, spout: { x: 55, y: 50, to: 'down' }, path: [{ x: 4, y: 47 }, { x: 55, y: 47 }, { x: 55, y: 50 }] },
    { kind: 'pipe', id: 'pipe2', mouth: { ...A.mouth2 }, spout: { x: 8, y: 84, to: 'down' }, path: [{ x: 60, y: 81 }, { x: 8, y: 81 }, { x: 8, y: 84 }] },
    { kind: 'pipe', id: 'pipe3', mouth: { ...A.mouth3 }, spout: { x: 55, y: 126, to: 'down' }, path: [{ x: 3, y: 123 }, { x: 55, y: 123 }, { x: 55, y: 126 }] },
  ];
  const place = (s) => [s.a.x, s.a.y];
  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    [30.5 * TILE, 17 * TILE, 0],
    [35 * TILE, 14 * TILE, 0],
    [14.5 * TILE, 36 * TILE, 0],
    [52 * TILE, 44 * TILE, 1],
    [49 * TILE, 68 * TILE, 1],
    [10 * TILE, 78 * TILE, 2],
    [26 * TILE, 110 * TILE, 2],
    [14.5 * TILE, 100 * TILE, 2],
    [54.5 * TILE, 120 * TILE, 3],
    [40 * TILE, 159 * TILE, 3],
    [30 * TILE, 127 * TILE, 4],
    [50 * TILE, 174 * TILE, 4],
    [53.5 * TILE, 126.5 * TILE, 4, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(9, A.c1.floor), ground(9, A.c3.floor), ground(54, A.c4.floor)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  const lamps = [[12, 31], [34, 31], [50, 31], [26, 60], [50, 60], [10, 60], [10, 94], [24, 102], [40, 110], [57, 110], [30, 127], [20, 155], [40, 155], [58, 155], [10, 167], [28, 167], [46, 167]].map(([tx, ty], i) => ({
    kind: 'lamp',
    id: `lamp${i + 1}`,
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));
  const parts = [
    ...pipes,
    { kind: 'valve', id: 'valve1', x: 16 * TILE, y: 38 * TILE - 16, w: 16, h: 16 },
    tank1,
    { kind: 'bucket', id: 'bucket1', ...A.bucket1, drop: 3 * TILE, need: 450 },
    { kind: 'bars', id: 'gate1', flavour: 'gate', from: 'bucket1', ...A.gate1 },
    wheel2,
    { kind: 'bars', id: 'door2', flavour: 'door', from: 'wheel2', ...A.door2 },
    { kind: 'bucket', id: 'bucket3', ...A.bucket3, drop: 3 * TILE, need: 550 },
    { kind: 'bars', id: 'gate3', flavour: 'gate', from: 'bucket3', ...A.gate3 },
    { kind: 'pit', id: 'column', x: col.x, y: col.sill, w: col.w, h: col.y1 - col.sill + 1 },
    { kind: 'block', id: 'blocks', count: 3, plan: [[[A.gap1.x, A.gap1.y]], st2.map(place), st3.map(place)] },
    ...gems.map(({ stage, ...m }) => m),
    ...sprouts,
    ...weirs.map((w, i) => ({ kind: 'bars', id: `weir${i + 1}`, flavour: 'door', from: 'exit', x: w.x, y: w.y - w.h, w: 1, h: w.h })),
    { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: A.exit.y * TILE - 40, w: 24, h: 40 },
    // The lesson of the block, on the first chamber's wall by the gap the stream falls through, beckoning until the bucket is full.
    { kind: 'mural', id: 'mural-block', x: 14 * TILE, y: 31 * TILE, show: 'block', until: 'bucket1' },
    ...lamps,
  ];
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 31 * TILE, y: A.ground * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 18 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'gateOpen', id: 'gate1', say: 'BLOCK' },
  { event: 'doorOpen', id: 'door2', say: 'WHEEL' },
  { event: 'gateOpen', id: 'gate3', say: 'STAIR' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];
// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says from the builder's own clean run:
// tools/plays/six.mjs on the GPU, 2026-11-19, with the blocks' leak cured (and the play waiting thirty seconds twice to see that nothing
// opens with a block short), four runs in a row reached the exit, three at speed 4 in 187.0 to 188.1 seconds and one at speed 1 in 186.7,
// with every gem and every bloom, the golden gem among them; gold a little under that, silver half as long again and bronze twice. No
// person has played against these.
const MEDALS = [
  { name: 'gold', time: 170 },
  { name: 'silver', time: 280 },
  { name: 'bronze', time: 375 },
];

function stages(gems) {
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const chamber1 = { say: 'the first chamber', rest: box(2, 30, 44, 46) };
  const alcove1 = { say: 'the alcove past the first gate', rest: box(46, 30, 62, 46) };
  const chamber2 = { say: 'the second chamber', rest: box(20, 58, 62, 80) };
  const alcove2 = { say: 'the alcove past the second door', rest: box(2, 58, 18, 80) };
  const chamber3 = { say: 'the third chamber', rest: box(2, 92, 52, 122) };
  const alcove3 = { say: 'the alcove past the third gate', rest: box(54, 108, 62, 122) };
  const chamber4 = { say: 'the fourth chamber', rest: box(12, 154, 62, 161) };
  const corridor = { say: 'the corridor over the fourth chamber', rest: box(4, 126, 50, 128) };
  const foot = { say: 'the foot of the level', rest: box(2, 166, 62, 176) };
  const W1 = ['valve1', 'tank', 'bucket1'];
  const W2 = [...W1, 'wheel2'];
  const W3 = [...W2, 'bucket3'];
  const W4 = [...W3, 'column'];
  // The corridor over the fourth chamber, on its floor at the doorway.
  const sill = { x: 44 * TILE, y: AT.column.sill * TILE - T.playerH };
  return [
    { name: 'start', worked: [], reach: ['valve1', chamber1, ...at(0)], not: [alcove1, chamber2, alcove2, chamber3, alcove3, chamber4, corridor, foot, 'exit', ...later(0)] },
    { name: 'the first gate open', worked: W1, reach: [chamber2, ...at(1)], not: [alcove2, chamber3, alcove3, chamber4, corridor, foot, 'exit', ...later(1)] },
    { name: 'the second door open', worked: W2, reach: [chamber3, ...at(2)], not: [alcove3, chamber4, corridor, foot, 'exit', ...later(2)] },
    { name: 'the third gate open', blocks: [[8, 90], [20, 98], [32, 106]], worked: W3, reach: [chamber4, ...at(3)], not: [corridor, foot, 'exit', ...later(3)] },
    // The column full: floated up in it, out through the doorway at its top, along the corridor, down the chute at its end to the foot of
    // the level, and the exit. A place left behind is not asked for, since the way down is one way: the foot is reachable only by the corridor.
    { name: 'the column full', worked: W4, reach: [foot, 'exit', ...at(4), ...at(6)], not: [] },
    // Off the main line: the top of the column, flown to from the corridor once the water is up.
    { name: 'the top of the column', aside: true, worked: W4, from: sill, reach: gems.filter((m) => m.gold).map((m) => m.id), not: [] },
  ];
}

export default { id: 'six', name: 'Spillway', build };
