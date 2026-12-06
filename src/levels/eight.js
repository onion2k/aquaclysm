// Level eight, Counterweight: the scales, in a tall level that goes down (64 tiles across and 180 down, as level six is). A pair of scales
// answers the water in its pans all the time, and in every room the way on is shut until the scales say so: a door wired from them, which is
// their needle, rising as the pan the water falls in sinks and standing half shut when the pans are level, which is shut to a player of
// fourteen pixels. It assumes the twin burner and the magnet, as five, six and seven do, and the player holds three blocks.
//
// One stream goes down the level from a tank on the terrace in the sun, and a room hands it on by a pipe (the floor of room one, and the
// right of the floor of room two, are the mouths of the pipes that lay its water at the head of the next).
//
//   1. met alone    a valve opens the tank; its stream falls into the right pan of the first scales, the pan sinks and the door rises
//                   as it does, in one screen. Nothing else to do
//   2. asked for    the stream falls through a gap in a slab into the left pan, which leaks: the door stays shut. A block in the gap
//                   stands the stream on it and carries it along a tunnel to a hole over the right pan. The left pan empties, the right
//                   fills, the door opens; the block taken back, the left fills and the door shuts again
//   3. two colours  a valve opens a tank of yellow over the left pan and one of water over the right: the pans are level, the door
//                   half shut. A block in the gap over the left pan sends the yellow along a tunnel into the right pan, where it meets
//                   the water and turns it green; the left pan leaks and lightens, and the door opens
//   4. ridden       a wide pair in a hall thirty tiles tall. A block in a gap in rock hung from the ceiling sends the stream by a pipe
//                   to the far pan (the right), which sinks, and the near pan (the left) carries the player up twenty-two tiles, out of a
//                   held burn's reach, to a doorway in the west and the chute down to the foot, the exit. At the top of the same ride, on
//                   its other side, a false wall in the rock, and behind it the golden gem
//
// Where it is not what plans/eight-to-ten.md drew, and why:
//   - The ride and the dyes are swapped: the ride is the fourth room and the dyes the third. A way on from a ledge 22 tiles up a hall to a room
//     under it must cross the hall, which cuts the hall in two (the first drawing did, down a pillar, and a player who landed from the chute above
//     could fly to the platform: the ledge was no ledge); with the ride last, the way on is a chute down the rock beside the pans' columns to a
//     foot under the pits, which crosses nothing.
//   - The ride is 22 tiles (arm 23, travel 22), not 26: a pair that lifts 26 has an arm of 27 and hangs its pans at the walls of a level 64
//     wide. A held burn climbs 158.4 pixels with the twin burner (19.8 tiles); 22 is 176, 17.6 over. The way on and the false wall's way in are
//     at the same height, the pan's top, one on each side of it, and not four apart. (tools/reach.mjs says "one tank of fuel lifts the player 114
//     pixels" of this level: that is measured from the start, under the terrace's ceiling, and is the room's and not the pack's.)
//   - Room three's two colours come from tanks of their own, opened by one valve, and not from the stream: a stream that comes by a pipe cannot be
//     held until a valve is opened without a pumped pipe (which keeps all it is given while still, the tank empties into it) or a gate its water
//     piles against. So the stream goes down no further than the hall (the floor of room three is a plain drain: the colours go home as their
//     own liquids, green as the yellow and the water it was made of), and room three's yellow tank and water tank are two of the six sources.
//   - A block set in a gap over a pan is behind the pan once the pan has risen to the slab, and cannot be taken back there (the box of a pan
//     is sealed from below). The scales' answer to a block taken back is therefore shown in the hall, where the gap is over the shelf.
//
// What building it found, measured on the real liquid on the GPU at speed 4 on 2026-11-20 (with another builder's play on the same GPU), for the
// next level of the scales:
//   - A two-tile door wired from scales is as far open as their tilt, and passes a player at a tilt of 0.85 (a gap of 13.6 pixels of 16) and not
//     at 0.8 (12.7): the player is 14 pixels tall and a cell is two. Level (0.5, a gap of 8) is shut. Measured in Node, a player walked at the
//     door with the scales held at each tilt.
//   - A pan of four tiles by three that leaks through its one-cell grate, in room two: filled by the stream in 6.3 s from the valve (431
//     particles; its need is 250); a block in the gap and the pans are level 2.3 s later, the door passable 7.1 s and open 9.9 s (the left pan
//     431 to 72); with the block taken back the door is under half in 1.6 s. 22 s in a lab was a bigger pan: no wider leak is wanted. The right
//     pan has no leak, so it keeps what it was given and the door rests at 0.43 after a block is taken back, not at 0.
//   - A pan raised to the slab over its gap is a box a player can be sealed in: the first rooms two and three had their pans rise to the roof of the
//     chamber, and a landing play that came down from the gap onto the rising pan sat inside it, under its own block, one run in about thirty
//     (found by `npm run land`'s play with another builder's on the GPU; the stuck hunt, which sets the player down only at the proof's resting
//     places, did not see it). A pan's top at its highest is now two or three tiles under the roof (travel 3 and 2, the rims lowered), so the
//     way out of the pan is sideways. The numbers below are of the first rooms, with the pans at four and three; as built (travel 3 and 2, four plays),
//     the second door opens 4.4 to 5.6 s after the block, the dyes' door 3.1 to 4.1 s, the hall's near pan is at the top 10.9 to 13.3 s after the hall's
//     block, and the pans are coming down 22.6 to 24.3 s after it is taken back.
//   - A pan lowered to its stop leaves the way past it a player wide: the first drawing put the right pan of room one at its stop a tile from the
//     door's wall, and nobody reached the door (tools/reach.mjs). The scales' lint about a way under a pan is silent beside a wall.
//   - A pan that leaks wants a plain `drain` under it, not a pipe's mouth, which the lint does not count as one (room two's floor is a plain
//     drain under the pans and the pipe's mouth from there on, so that what the right pan spills goes on down the level).
//   - The yellow's tunnel and the water's tank: with the water's mouth over the far end of the tunnel, the splash ran the length of it and
//     through the open gap, and the left pan was green in three seconds (262 of 346) with no block set. Its mouth now has a shaft of its own beside
//     the hole. As built: left 303 to 366 yellow and none green for twenty-six seconds, the right pan blue; with the block the door is passable
//     5 s on and open at 9, the right pan green (243 to 326 of 360).
//     A second spoiling, found by the play in one start of three (the pan beside it was pure, the yellow's pan was green by the valve's 14th second
//     with no block set) and then by restarting the room: the water's stream breaks over the right pan's rim and its droplets cross the six tiles
//     to the yellow's pan, and a trace of water turns all the yellow green. Twenty seconds from the valve, restarted twelve times, 10 starts were
//     spoiled (a tile hanging in the tunnel between its weirs was in already); with a rib of rock hung between the pans, to 24 pixels over the floor,
//     none in 32 (12 then 20). The rib is the dyes' room's, and a splash crosses further than six tiles.
//   - The ride: 40 pixels a second is 4.4 s for 22 tiles. From a block set in the hall the first of the stream is in the far pan about 6.5 s
//     later, so the near pan is at the top 11 to 12 s after the block (five runs), and the player, who must be on the pan before it starts, walks
//     from the shelf under the gap to the pan in about 3 s. A player who misses it takes the block back (it can be reached from the shelf at every
//     tilt) and waits for the far pan to leak, 24 to 26 s to the pans coming below 0.6 (three runs), and tries again.
//   - Nothing opens with the block short, in any room, in 180 seconds of the game (the plan's three starts, begun alone from the kept state of each
//     stage): room two 3 starts, its door at 0.30 to 0.32 at the end; the hall 3 starts, the pans level at 0.50; the dyes' room 10 starts, its door at
//     0.50 to 0.53 and the yellow's pan pure yellow in all ten (nothing in the room wants a colour: the scales weigh every liquid alike, so ten, not twenty).
//     What does not hold is the right pan's blue: a trickle of yellow comes over the tunnel's weirs once the pocket between them has filled, and
//     the right pan, which keeps what it is given, is green 104 to 139 s after the valve (7 starts of 8; none in 150 s in the other), and in every
//     one of the ten by 180 s. A player has a hundred seconds to send the yellow across before the right pan is green of itself; the door does not care.
//   - A gem is drawn out to the player by the magnet from 44 pixels beyond the player's reach, so a trail of gems for the ride begins no lower
//     than that: the proof reached a gem 15 tiles up by a pack that climbs 16.
import { sheet, maskOf, TILE, ROCK, HATCH, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a shaft over a slab, and of the tunnel over it, and the weirs, as level six has them: the shaft a tank or a spout fills, the
// slab two tiles thick with a gap in it for a block, a tunnel a tile or four over the slab the water is run along when the gap is plugged,
// and the hole at the far end, twelve tiles on, that it falls through. A weir stops a run and not a splash, and is a part (a door of `bars`
// that nothing opens), since the rules' flood cannot follow water over a wall drawn in tiles.
const SHAFT = 6;
const RUN = 12;
const GUTTER = 4;
const WEIR_GAP = 1;

function gutter({ cut, fill }, { x, t, weirs, run = RUN, baffle = false }) {
  const y = t + SHAFT;
  const hole = x + run;
  cut(x, t, x + 1, y - 1);
  cut(x + 2, y - GUTTER, hole + 1, y - 1);
  cut(x, y, x + 1, y + 1);
  cut(hole, y, hole + 1, y + 1);
  for (const off of [0, 5]) weirs.push({ x: x + 2 + off, y, h: GUTTER - WEIR_GAP });
  // A run that must not leak by a splash has a tile hanging from its roof between the weirs, its foot level with their tops (level seven's cure):
  // what crosses must go over a weir, down under the tile and over the other.
  if (baffle) fill(x + 4, y - GUTTER, x + 5, y - GUTTER, ROCK);
  return { a: { x, y }, hole: { x: hole, y } };
}

export const AT = {
  // The terrace: the tank on its right, the hole down on its left.
  tank: { x0: 34, y0: 3, x1: 59, y1: 17, o0: 45, o1: 46 },
  ground: 18,
  hole0: { x0: 14, x1: 19 },
  // Room 1: a pair of small scales under the tank's mouth, the door at the east end.
  c1: { y0: 20, y1: 39, floor: 40 },
  scales1: { kind: 'scales', id: 'scales1', x: 38, y: 26, arm: 8, pan: { w: 4, h: 3 }, travel: 4, need: 250, heavy: 'right' },
  door1: { x: 54, y: 38, w: 2, h: 2 },
  mouth1: { x: 3, y: 40, w: 51, h: 1 },
  chute1: { x0: 57, x1: 60 },
  valve1: { x: 24, y: 40 },
  // Room 2: the spout over the gap over the left pan, the tunnel to the hole over the right pan, the door at the west end.
  t2: 43,
  c2: { y0: 51, y1: 66, floor: 67 },
  scales2: { kind: 'scales', id: 'scales2', x: 29, y: 54, arm: 6, pan: { w: 4, h: 3 }, travel: 3, need: 250, leak: 'left', heavy: 'right' },
  gap2: { x: 22 },
  door2: { x: 12, y: 65, w: 2, h: 2 },
  mouth2: { x: 27, y: 67, w: 35, h: 1 },
  chute2: { x0: 4, x1: 7 },
  // Room 3: the valve, the two tanks, the gap, the tunnel and the pans, the door at the east end.
  c3: { x0: 2, x1: 45, y0: 71, y1: 97, floor: 98 },
  scales3: { kind: 'scales', id: 'scales3', x: 23, y: 86, arm: 6, pan: { w: 4, h: 3 }, travel: 2, need: 250, leak: 'left', heavy: 'right' },
  tankY: { x0: 10, y0: 71, x1: 22, y1: 76, o0: 16, o1: 17 },
  tankW: { x0: 24, y0: 71, x1: 34, y1: 78, o0: 30, o1: 30 },
  gap3: { x: 16, t: 77 },
  door3: { x: 46, y: 96, w: 2, h: 2 },
  valve3: { x: 40, y: 98 },
  // Room 4, the hall (R is the row of its shelf, and of the pans' rims when level): the pair of scales with the ride, the stair of a block
  // that feeds the far pan, the false wall's nook, the way on in the west, and the foot under it.
  R: 133,
  scales4: { kind: 'scales', id: 'scales4', x: 35, y: 130, arm: 23, pan: { w: 4, h: 4 }, travel: 22, need: 400, leak: 'right', heavy: 'right' },
  gap4: { x: 33, t: 111 },
  spout4: { x: 57, y: 102 },
  // The foot.
  exit: { x: 52 },
};
// The row of the ride's top, and of the way on and the false wall's way in: the ride's pan comes up to here.
export const topOf = (A = AT) => A.R - A.scales4.travel;

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;
  const R = A.R;
  const sc = A.scales4;
  const top = topOf();
  const F = R + sc.travel + 11;
  const weirs = [];

  // The terrace, open to the sky, with the tank on its ground at the right.
  cut(2, 2, 61, A.ground - 1);
  cut(A.tank.x0 + 1, A.tank.y0 + 1, A.tank.x1 - 1, A.tank.y1 - 1);
  const held = tank(A.tank.x0, A.tank.y0, A.tank.x1, A.tank.y1, A.tank.o0, A.tank.o1);
  fill(A.tank.o0, A.tank.y1, A.tank.o1, A.tank.y1, GRATE);
  const tank1 = { kind: 'tank', id: 'tank', from: 'valve1', ...held };

  // Room 1: the chamber, the hole down from the terrace, the shaft under the tank's mouth, the door's wall and the alcove past it.
  const c1 = A.c1;
  cut(2, c1.y0, 53, c1.y1);
  cut(A.hole0.x0, A.ground, A.hole0.x1, c1.y0 - 1);
  cut(A.tank.o0, A.ground, A.tank.o1, c1.y0 - 1);
  cut(A.door1.x, A.door1.y, A.door1.x + 1, A.door1.y + 1);
  cut(56, 30, 61, 39);
  cut(A.mouth1.x, A.mouth1.y, A.mouth1.x + A.mouth1.w - 1, A.mouth1.y);
  cut(A.chute1.x0, c1.floor, A.chute1.x1, A.c2.y0 - 1);

  // Room 2: the spout, the gap and the tunnel in the slab over the chamber, the chamber, the door's wall at the west and the alcove past it.
  const c2 = A.c2;
  const g2 = gutter({ cut }, { x: A.gap2.x, t: A.t2, weirs });
  const weirs2 = weirs.splice(0);
  cut(14, c2.y0, 61, c2.y1);
  cut(A.door2.x, A.door2.y, A.door2.x + 1, A.door2.y + 1);
  cut(3, 61, 11, 66);
  cut(A.mouth2.x, A.mouth2.y, A.mouth2.x + A.mouth2.w - 1, A.mouth2.y);
  // The floor under the pans at the left is a plain drain (what leaks from the left pan, and what slops over it, goes home), the floor from there on the pipe's mouth.
  drain(14, 26, c2.floor);
  cut(A.chute2.x0, c2.floor, A.chute2.x1, A.c3.y0 - 1);

  // Room 3: the chamber, its mass of rock over the pans with a tank of yellow and a tank of water cut in it, the gap and the tunnel between
  // them, the door's wall at the east and the alcove past it, and the chute down into the hall.
  const c3 = A.c3;
  cut(c3.x0, c3.y0, c3.x1, c3.y1);
  fill(10, c3.y0, 35, 84, ROCK);
  const ty = A.tankY;
  const tw = A.tankW;
  cut(ty.x0 + 1, ty.y0 + 1, ty.x1 - 1, ty.y1 - 1);
  cut(tw.x0 + 1, tw.y0 + 1, tw.x1 - 1, tw.y1 - 1);
  const heldY = tank(ty.x0, ty.y0, ty.x1, ty.y1, ty.o0, ty.o1);
  const heldW = tank(tw.x0, tw.y0, tw.x1, tw.y1, tw.o0, tw.o1);
  fill(ty.o0, ty.y1, ty.o1, ty.y1, GRATE);
  fill(tw.o0, tw.y1, tw.o1, tw.y1, GRATE);
  // The water's own shaft, one tile wide, comes down beside the tunnel's hole to the right pan's far side and takes nothing from the tunnel's run.
  cut(A.tankW.o0, A.tankW.y1 + 1, A.tankW.o1, 84);
  const g3 = gutter({ cut, fill }, { x: A.gap3.x, t: A.gap3.t, weirs, run: 11, baffle: true });
  const weirs3 = weirs.splice(0);
  // A rib hung from the mass between the pans, to a tall player's height over the floor, that keeps the splash of one pan from the other: the water's
  // stream broke over the right pan's rim and its droplets crossed the six tiles to the yellow's pan, and a drop of water turns all of it green.
  fill(22, 85, 23, 94, ROCK);
  cut(A.door3.x, A.door3.y, A.door3.x + 1, A.door3.y + 1);
  cut(48, 92, 53, 97);
  drain(c3.x0, c3.x1, c3.floor);
  cut(49, c3.floor, 52, R - 31);

  // Room 4, the hall. The pans hang in columns of their own: the ride's, at the left, x 9 to 14, and the far pan's, at the right, x 55 to 60, each
  // open from the ceiling to its pit. West of the ride's column is a block of rock that holds the way on (a doorway in its face at the height of
  // the ride's top, and a chute from it down to the foot); east of it hangs the nook of the false wall. Hung from the ceiling in the middle is the
  // stair of a block.
  cut(2, R - 31, 61, R - 1);
  cut(9, R, 14, R + sc.travel + 5);
  cut(55, R, 60, R + sc.travel + 5);
  fill(2, R - 31, 8, R - 1, ROCK);
  cut(4, top - 5, 8, top - 1);
  cut(4, top, 7, F - 1);
  // The nook: its way in, a hatch two tiles tall in the mass's west face, and its room behind it (the box covers its floor and end wall).
  fill(15, R - 32, 28, R - 17, ROCK);
  cut(16, top - 4, 26, top - 1);
  fill(15, top - 2, 15, top - 1, HATCH);
  // The stair of a block: a shaft, a gap, a tunnel and a hole, in rock hung from the ceiling.
  fill(31, R - 32, 48, 118, ROCK);
  const g4 = gutter({ cut }, { x: A.gap4.x, t: A.gap4.t, weirs });
  const weirs4 = weirs.splice(0);
  // The pits under the pans, each with a drain at its foot, and a drain along the shelf (the water that falls to it goes home).
  drain(9, 14, R + sc.travel + 6);
  drain(55, 60, R + sc.travel + 6);
  drain(15, 54, R);

  // The foot: a hall under the pits, and the exit.
  cut(2, F, 61, F + 10);

  const pipes = [
    { kind: 'pipe', id: 'pipe1', mouth: { ...A.mouth1 }, spout: { x: A.gap2.x, y: A.t2, to: 'down' }, path: [{ x: 3, y: 41 }, { x: A.gap2.x, y: 41 }, { x: A.gap2.x, y: A.t2 }] },
    { kind: 'pipe', id: 'pipe2', mouth: { ...A.mouth2 }, spout: { x: A.gap4.x, y: A.gap4.t, to: 'down' }, path: [{ x: 61, y: 69 }, { x: 62, y: 69 }, { x: 62, y: 100 }, { x: A.gap4.x, y: 100 }, { x: A.gap4.x, y: A.gap4.t }] },
    {
      kind: 'pipe',
      id: 'pipe3',
      mouth: { x: g4.hole.x, y: g4.hole.y + 1, w: 2, h: 1 },
      spout: { ...A.spout4, to: 'down' },
      path: [{ x: g4.hole.x + 1, y: g4.hole.y + 2 }, { x: 53, y: g4.hole.y + 2 }, { x: 53, y: R - 31 }, { x: A.spout4.x, y: R - 31 }, { x: A.spout4.x, y: A.spout4.y }],
    },
  ];

  const gems = [
    // The terrace: by the start, and over the tank's hole.
    [18 * TILE, 15 * TILE, 0],
    [27 * TILE, 10 * TILE, 0],
    // Room 1: in the air at the west of the left pan, and in the alcove past the door.
    [21 * TILE, 25 * TILE, 0],
    [58 * TILE, 38 * TILE, 1],
    // Room 2: on the chamber's floor at the east, and in the alcove past the door.
    [50 * TILE, 62 * TILE, 1],
    [6 * TILE, 64 * TILE, 2],
    // Room 3: in the strip the chute lands in, on the chamber's floor, and in the alcove past the door.
    [6 * TILE, 88 * TILE, 2],
    [38 * TILE, 96 * TILE, 2],
    [50 * TILE, 96 * TILE, 3],
    // The hall: on the shelf, under the stair, and up the ride's column, the last at its top, out of a held burn's reach and a magnet's.
    [24 * TILE, 130 * TILE, 3],
    [40 * TILE, 130 * TILE, 3],
    [12 * TILE, 123 * TILE, 3],
    [12 * TILE, 118 * TILE, 3],
    [12 * TILE, (top - 2) * TILE, 4],
    // The way on: in the doorway's chamber, and in the foot.
    [8 * TILE + 4, (top - 2) * TILE, 4],
    [30 * TILE, (F + 8) * TILE, 4],
    // The golden gem, in the false wall's nook.
    [22 * TILE + 4, (top - 4) * TILE + 4, 5, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(50, A.c1.floor), ground(38, A.c2.floor), ground(33, R)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  const lamps = [[10, 26], [24, 26], [36, 24], [29, 58], [50, 58], [8, 62], [6, 76], [38, 80], [34, 90], [44, 90], [29, 112], [46, 124], [24, 126], [40, 126], [6, 108], [24, 108], [20, 170], [40, 170], [56, 170]].map(([tx, ty], i) => ({
    kind: 'lamp',
    id: `lamp${i + 1}`,
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));
  const parts = [
    ...pipes,
    { kind: 'valve', id: 'valve1', x: A.valve1.x * TILE, y: A.valve1.y * TILE - 16, w: 16, h: 16 },
    tank1,
    { ...A.scales1 },
    { kind: 'bars', id: 'door1', flavour: 'door', from: 'scales1', ...A.door1 },
    { ...A.scales2 },
    { kind: 'bars', id: 'door2', flavour: 'door', from: 'scales2', ...A.door2 },
    { kind: 'valve', id: 'valve3', x: A.valve3.x * TILE, y: A.valve3.y * TILE - 16, w: 16, h: 16 },
    { kind: 'tank', id: 'tankY', from: 'valve3', liquid: 'yellow', ...heldY },
    { kind: 'tank', id: 'tankW', from: 'valve3', ...heldW },
    { ...A.scales3 },
    { kind: 'bars', id: 'door3', flavour: 'door', from: 'scales3', ...A.door3 },
    { ...A.scales4 },
    { kind: 'block', id: 'blocks', count: 3, plan: [[[g2.a.x, g2.a.y]], [[g3.a.x, g3.a.y]], [[g4.a.x, g4.a.y]]] },
    { kind: 'falsewall', id: 'secret', x: 15, y: top - 5, w: 13, h: 6 },
    ...gems.map(({ stage, ...m }) => m),
    ...sprouts,
    ...[...weirs2, ...weirs3, ...weirs4].map((w, i) => ({ kind: 'bars', id: `weir${i + 1}`, flavour: 'door', from: 'exit', x: w.x, y: w.y - w.h, w: 1, h: w.h })),
    { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (F + 11) * TILE - 40, w: 24, h: 40 },
    { kind: 'mural', id: 'mural-scales', x: 20 * TILE, y: 22 * TILE, show: 'scales' },
    ...lamps,
  ];
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 24 * TILE, y: A.ground * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 16 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'doorOpen', id: 'door1', say: 'MET' },
  { event: 'doorOpen', id: 'door2', say: 'ASKED' },
  { event: 'doorOpen', id: 'door3', say: 'DYES' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says from the builder's own clean runs: tools/plays/eight.mjs
// on the GPU, 2026-11-20, four runs in a row reached the exit, three at speed 4 in 244.3 to 249.5 seconds and one at speed 1 in 245.4, with every gem and
// every bloom, the golden gem among them (the play waits thirty seconds three times to see that nothing opens with a block short, and twenty-five for the
// far pan to leak); gold a little under that, silver half as long again and bronze twice. No person has played against these.
const MEDALS = [
  { name: 'gold', time: 225 },
  { name: 'silver', time: 370 },
  { name: 'bronze', time: 495 },
];

function stages(gems) {
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  // The golden gem is among what is not yet reached, at every stage before the ride: the proof holds that only the ride comes to the false wall.
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const R = AT.R;
  const top = topOf();
  const F = R + AT.scales4.travel + 11;
  const chamber1 = { say: 'the first chamber', rest: box(2, 20, 53, 40) };
  const alcove1 = { say: 'the alcove past the first door', rest: box(56, 30, 62, 40) };
  const chamber2 = { say: 'the second chamber', rest: box(14, 51, 62, 67) };
  const alcove2 = { say: 'the alcove past the second door', rest: box(3, 61, 12, 67) };
  const chamber3 = { say: 'the third chamber', rest: box(2, 71, 46, 98) };
  const alcove3 = { say: 'the alcove past the third door', rest: box(48, 92, 54, 98) };
  const hall = { say: 'the hall', rest: box(15, R - 31, 55, R) };
  const doorway = { say: 'the doorway at the top of the ride', rest: box(4, top - 5, 9, top) };
  const foot = { say: 'the foot of the level', rest: box(2, F, 62, F + 11) };
  const W1 = ['valve1', 'tank', 'scales1'];
  const W2 = [...W1, 'scales2'];
  const W3 = [...W2, 'valve3', 'tankY', 'tankW', 'scales3'];
  const W4 = [...W3, 'scales4'];
  // On the ride's pan at the top of its climb, on the rim of its west wall.
  const aloft = { x: 9 * TILE, y: top * TILE - T.playerH };
  return [
    { name: 'start', worked: [], reach: ['valve1', chamber1, ...at(0)], not: [alcove1, chamber2, alcove2, chamber3, alcove3, hall, doorway, foot, 'exit', ...later(0)] },
    { name: 'the first door open', worked: W1, reach: [chamber2, ...at(1)], not: [alcove2, chamber3, alcove3, hall, doorway, foot, 'exit', ...later(1)] },
    { name: 'the second door open', blocks: [[22, 49]], worked: W2, reach: [chamber3, 'valve3', ...at(2)], not: [alcove3, hall, doorway, foot, 'exit', ...later(2)] },
    { name: 'the third door open', worked: W3, reach: [hall, ...at(3)], not: [doorway, foot, 'exit', ...later(3)] },
    // The ride: the far pan down and the near one at the top of its climb with the player on it, the doorway stepped into and the chute
    // dropped down to the foot. A stage names where the level goes on and not the room a chute has left behind (the stuck hunt asks every place a
    // stage names from every place of the stage, and a chute is not flown back up), so an alcove past a door is in `at` by its gem alone.
    { name: 'the pan at the top', blocks: [[33, 117]], worked: W4, from: aloft, reach: [foot, 'exit', ...at(4)], not: [] },
    // Off the main line: the golden gem in the false wall's nook, flown to from the near pan at the top.
    { name: 'the false wall', aside: true, worked: W4, from: aloft, reach: gems.filter((m) => m.gold).map((m) => m.id), not: [] },
  ];
}

export default { id: 'eight', name: 'Counterweight', build };
