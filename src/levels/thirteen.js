// Level thirteen, Ballast: down, by weight (64 tiles across and 180 down, a tall level as six to ten are). Water runs only while something stands on a
// treadle, a plate in the floor that goes down under the player, a crate or a slab of ice, and what a plate drives is a board (a `bars` wired from it) or a tank. It
// assumes the twin burner, the magnet and the ember, and the player holds three blocks (one is set, in the third room). Content only, as the levels before it are.
//
// The terrace is in the sun and the five rooms go down a spine at the east. The first is a chamber; each of the others is a closet at the east, where the player
// lands from the room above and where the way on is a trapdoor in the floor (`bars` wired from the room's plate or wheel), and, past a wall with a hatch at the floor and a
// doorway three tiles tall higher up, a strip of floor at the west where the room's machine is. The player lands, goes through the hatch, works the strip,
// and comes back to the closet to the trapdoor, which the strip holds open.
//
//   1. met alone    the valve in the chamber opens the tank on the terrace; its stream falls down a shaft with a glass wall onto a board across it, and waits. A treadle in
//                   the chamber's floor, flush with the glass: stood on, it lifts the board, the stream turns a wheel that keeps what it has wound, and the wheel winds the
//                   door in the wall. A wall picture shows a figure stepping on a plate and a board lifting
//   2. the crate    the trapdoor in the closet's floor is wired from a plate at the far west end of a strip forty tiles long: a player who stood on it is nowhere near
//                   the door when the board shuts. A crate lies on the strip; shoved west it comes flush against the end wall on the plate, and holds the door. A wall
//                   picture shows the crate shoved onto a plate
//   3. the float    the strip is a trough with a sill a tile high, a plate and a grate wall flush with it, and the drain behind the wall. The tank over the rock at the west
//                   pours down a shaft onto a gap in a slab, over the drain: a stream that falls through it is lost. A block in the gap (set from a hover in it, from the
//                   top of the grate wall) stands the stream on the slab and sends it along a tunnel to a hole over the east end of the trough, which floods and floats the
//                   crate over the sill. The block taken back, the trough drains and the crate is left on the plate. The false wall is a nook in the rock behind the drain's end
//                   (a hatch at the floor of its end) with the golden gem in it
//   4. two dyes     a tank of yellow opened by a plate at the foot of a platform two tiles high, which the crate is shoved onto, and a small tank of water opened by a plate in the
//                   platform's top, which the player stands on. The yellow falls onto a shelf and runs to its end, the water falls beside it, they meet there and fall through a
//                   wheel that wants green: it winds in about seven seconds with both, and not at all with one
//   5. ice          a slab of ice lies on a plate at the west end, which holds a board open over a drain: the stream of a tank runs away down it. The player burns down through the ice
//                   from above, steps off, and the plate comes up, the board falls, and the stream runs along a shelf to a wheel, which winds the trapdoor
//
// Where it is not what plans/eleven-to-fifteen.md drew, and why:
//   - The block is not in the drain's gap. A block that plugs a drain does not make a trough flood (see below), so the gap is the one a stream falls through, in a slab: the
//     block sends the stream somewhere else, as level six's and eight's do. A rule's flood cannot see a board (a `bars` is no tile), so the floor hole the fifth room's board
//     shuts is listed as the second group of the block's `plan`, which the flood does treat as shut; no player can reach it, it is in the machine.
//   - The false wall is in the third room, behind the drain's end, and the flood does not reach it. A hatch above a held burn's reach from the floor was reachable from the tank's top in the first
//     drawing (a resting place the proof knows), and a room tall enough to have none is not this one; so its way in is a hatch at the floor of the drain's end, over the grate wall, and what hides it is the
//     false wall alone. Its stage is an aside that comes before the stage that opens the tank, and the play goes for the golden gem then: with the crate holding the third trapdoor open
//     the stuck hunt sets the player down on its cells and they fall to the room below, which is the way on and no place to be stuck.
//   - The crate is lost to nothing: its plate is flush with a wall at the west of each strip it is shoved to (the crate is held there for good), the east wall has the hatch, and a
//     crate flush against the hatch shut a player in with it until the wall was given a second way out, a doorway three tiles tall in its upper part, plain air.
//   - A stage past a door a plate holds begins `from` the player landed beyond it: `work` presses a plate once and the plate lets go within a second of the search's steps.
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-11-21 (with other builders' plays on the same GPU), for the next level of the crate and the plate:
//   - The trough, as first drawn, with the block in a drain's gap two tiles wide (a tank twelve wide over the near end with a mouth two wide, a grate wall past the plate and the drain
//     behind it), did not flood for the block: the gap open, the trough stood 3.4 to 3.6 tiles deep for ninety seconds, and 3.9 to 4.0 with the block set, and the crate crossed the sill both
//     ways. A tank twelve wide and four tall with a mouth one wide gave 1.5 open and 1.9 shut, the crate over the sill in both; a drain's pit made wider under the gap gave 0.85 open and still
//     a rush of 1.9 for three seconds, which floated it. A lost particle waits one to three seconds and is laid back in its tank, so the water is a fixed inventory and a trough's depth is what
//     is not in the tank or on its way back, and the whole of a tank comes down in a rush before any drain has taken a tenth of it: a block that plugs a drain does not stop that. The two-wide gap
//     under 1.5 tiles of water took about sixty particles a second.
//   - As built, the gap is in a slab over the drain behind the grate wall and the block sends the stream along a tunnel (weirs at its first and sixth tiles and a tile hanging between them, as
//     eight's) to a hole twelve tiles on, over the near end of the trough. The tank is twenty-two wide and five tall with a mouth ONE tile wide: with a mouth two wide and a tank sixteen by four
//     the open gap leaked 300 to 550 particles into the trough (the stream backs up over the four-tile drain behind the grate wall and comes through the grate: 1.2 tiles deep, the crate 3 tiles from
//     crossing), and one start in nine of the first play stopped the crate afloat on the sill's top for ninety seconds, the water 4 pixels over the sill and no current. As built, with the block short:
//     nothing in the trough in three starts of ninety seconds, and the crate where it lay (328.0) at 180 s in three starts of three; with the block set: ten starts of ten, the crate over the sill after
//     10.9 to 11.2 s (6 of 6 with the valve open thirty seconds first, as the play has it, 10.9 to 11.5 s), 2.0 to 2.6 tiles of water at sixty seconds, the block taken back, and the crate left on the plate at
//     x 263.0 (flush with the grate wall, the plate 264 to 280) with the plate down and the door open, no water lost; it stayed there for sixty seconds with the stream running and the gap open (902 of 902 frames).
//   - A tank must hold what the shaft and the tunnel's pools keep: a tank seven wide and four tall (about 700 particles) was all in the shaft (225) and the pools between the weirs (510) and gave the
//     trough nothing; sixteen by four gave it 700 (1.5 tiles), twenty-two by five 2.2 tiles.
//   - A player is not flown through a stream's curtain nor hovered in it from the floor: the block is set from the top of the grate wall, 33 pixels under the gap and 20 to the side, the stream's column
//     16 pixels wide clear of them; flights from the floor to a hover in the column, fourteen rows up, ran the tank dry. A flight that is a climb, a crossing and a hover is more than a tank: each is
//     a leg that ends on a perch, hovered over and then landed on (a land point with no hover first fell short of a sill's top and walked at its face).
//   - A crate flush against the hatch wall shut the player in the strip with it: the hatch is two tiles tall and a body on the crate's lid is a tile too high for it. The proof found no way out; with a
//     doorway of plain air three tiles tall higher in the wall it finds one (tools/kinds/thirteen.mjs), and a player at the low hatch on the closet side shoves the crate back 110 pixels in three seconds.
//   - A plate's board against the walk: the door of room two is 328 pixels from the plate's end, and a board two tiles wide wired from the plate stopped passing a walker 32 pixels from the plate's end and
//     was shut 70 pixels from it (a flyer 18 and 57), the walk to the door 4.1 s. The proof presses a plate once with `work` and the plate lets go within a second of the search's steps: a stage past a
//     plate's door begins `from` the landing beyond it.
//   - The dyes. Two streams from mouths one tile apart falling side by side did not meet: 0 green in a zone with 50 yellow and 64 water. Landing together on a floor round a hole one tile wide they
//     turned green (37 to 55 of 56 to 81 in the zone), and a pool there kept the green: a pass over the plate that opened the small tank of water, brushing it on the way to the door, wound the wheel for good
//     (a need of 500, and again of 1,500 of 1,700 held) in five seconds, and the green went on spoiling the yellow that came to it after the water was gone. Meeting at the end of a shelf, the yellow running eight
//     tiles along it and falling off beside the water's fall, with nothing standing, a pass wound 0.43 of a need of 1,000 and then 0.84 of it in thirty seconds of the play's longer brush; so the
//     player's plate is not on any walk, in the top of a platform two tiles high at the west end (a hop up a pilot makes), and the crate's plate flush with its foot. As built: with the crate on its plate and
//     nobody on the other, the wheel read 0.000 for 180 seconds in 20 starts of 20; standing on the platform winds it, from nothing, 0.30 after 2.6 s, 0.68 after 5.2 s and 1.00 after 7.7 s (need 2,000 of 2,300 held).
//   - Ice on a plate. The down burn from the slab's top melted it and dropped the player onto the plate in 0.4 s; off the plate the plate came up 0.5 s later, the board fell, and the stream reached the wheel
//     and wound it 1.9 s after. With the ice standing, the board open and the stream away down the drain, the wheel read 0.000 for 180 seconds in 3 starts of 3 (0.006 at thirty seconds in the play).
//   - Held 180 seconds of the game with one thing short, each begun alone from the beat's kept start (`THIRTEEN_HOLD=180 THIRTEEN_ONLY=1`): the first room 3 starts in 3 (the wheel 0.000, the board
//     shut), the second 3 in 3 (the trapdoor shut), the third 3 in 3 (the crate at 328.0, its place, at 180 s, the plate unpressed and the door shut), the fourth 20 in 20 (the wheel 0.000, the crate's plate down, the yellow running and the water not), the
//     fifth 3 in 3 (the wheel 0.000, the plate held down by the ice).
//   - Particles, sources and sensors: 8,246 of 20,000 laid, 5 sources of 16, 10 sensors of 32 (four crates, three wheels and the player's three). The GPU's time for a frame, from the recorder
//     `tools/perf.mjs` reads it with, in the third room with its tank open and the block set: 0.29 ms for the post pass and 1.20 for the liquid (median), the pair's 95th percentile 5.23 ms; the same reading of level six that day, its valves open: 0.16 and 1.02, 2.17 ms (other builders' programs were on the GPU, and each reading moves with them).
import { sheet, maskOf, TILE, ROCK, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// A gap in a slab with a stream's shaft over it and a tunnel along the slab to a hole, as level eight's rooms have them: the rows of the shaft, of the tunnel,
// and what is left over a weir.
const SHAFT = 6;
const GUTTER = 4;
const WEIR_GAP = 1;

export const AT = {
  // The terrace: the first room's tank at the west, the hole down at the middle.
  ground: 18,
  tank1: { x0: 8, y0: 10, x1: 17, y1: 17, o0: 12, o1: 14 },
  hole0: { x0: 22, x1: 27 },
  // Room 1: the chamber, its floor at row 40; the shaft with the glass wall at the west; the plate flush with it; the door at the east end.
  F1: 40,
  shaft1: { x0: 12, x1: 14, top: 18, board: 30, zone: { x: 12, y: 32, w: 3, h: 4 }, drain: 37 },
  plate1: { x: 16, w: 3 },
  valve1: { x: 30 },
  crate1: { x: 40 },
  door1: { x: 54, y: 38, w: 2, h: 2 },
  alcove1: { x0: 56, y0: 30, x1: 61, y1: 39 },
  chute1: { x0: 57, x1: 60 },
  // The spine: each room from the second has its closet at x 50..61, the hatch at the closet's west wall (x 49), and the strip at x 8..48.
  hatch: 49,
  closet: { x0: 50, x1: 61 },
  // Room 2: the floor at row 62, the plate at the west end, the door in the closet's floor.
  F2: 62,
  plate2: { x: 8, w: 3 },
  crate2: { x: 28 },
  door2: { x: 52 },
  // Room 3: the floor at row 92. The strip is a trough, its tank in rock over its west end: a shaft down to a gap in a slab (above the drain behind the grate
  // wall), and a tunnel along the slab to a hole over the trough's east end. Open, the gap lets the stream fall to the drain; with a block in it the stream runs
  // the tunnel and falls into the trough, which floods. The sill, the plate, the grate wall flush with the plate's west end, the drain behind it.
  F3: 92,
  door3: { x: 56 },
  strip3: 28,
  plate3: { x: 33, w: 2 },
  sill3: { x: 37 },
  grate3: { x: 32 },
  drain3: { x0: 28, x1: 31 },
  crate3: { x: 41 },
  gap3: { x: 29, t: 71, run: 14 },
  tank3: { x0: 10, y0: 64, x1: 33, y1: 70, o0: 29, o1: 29 },
  valve3: { x: 58 },
  nook3: { x0: 17, x1: 26, y0: 88, y1: 91, hatch: 27 },
  // Room 4: the floor at row 120.
  F4: 124,
  door4: { x: 52 },
  // The crate holds the plate on the floor, flush against the foot of a platform two tiles high at the west end; the player stands on the plate in the top of the platform.
  plateA: { x: 13, w: 3 },
  plateB: { x: 9, w: 2, up: 2 },
  crate4: { x: 24 },
  tankY: { x0: 8, y0: 99, x1: 23, y1: 105, o0: 20, o1: 21 },
  tankW: { x0: 27, y0: 103, x1: 31, y1: 105, o0: 28, o1: 29 },
  // The two streams fall into a chute five tiles wide and land together on its floor, which has a hole one tile wide at its middle over the wheel.
  shelf4: { x0: 20, x1: 27, floor: 108 },
  wheel4: { x: 28, y: 112, w: 3, h: 4, drain: 116 },
  // Room 5: the floor at row 156.
  F5: 158,
  door5: { x: 56 },
  plate5: { x: 8, w: 3 },
  valve5: { x: 58 },
  tank5: { x0: 19, y0: 131, x1: 28, y1: 136, o0: 22, o1: 23 },
  board5: { x: 22, y: 142, w: 2 },
  wheel5: { x: 31, y: 144, w: 3, h: 4, drain: 148 },
  // The foot.
  foot: { y0: 165, y1: 175, exit: 40 },
};

export function build(over = null) {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = over ? { ...AT, ...over } : AT;
  const parts = [];
  const gems = [];
  const lamps = [];
  const gem = (tx, ty, stage, gold = false) => gems.push({ kind: 'gem', id: `gem${gems.length + 1}`, x: tx * TILE, y: ty * TILE, ...(gold ? { gold } : {}), stage });
  const lamp = (tx, ty) => lamps.push({ kind: 'lamp', id: `lamp${lamps.length + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });

  // The terrace, open to the sky, with the first room's tank at the west.
  cut(2, 2, 61, A.ground - 1);
  const t1 = A.tank1;
  cut(t1.x0 + 1, t1.y0 + 1, t1.x1 - 1, t1.y1 - 1);
  const held1 = tank(t1.x0, t1.y0, t1.x1, t1.y1, t1.o0, t1.o1);
  fill(t1.o0, t1.y1, t1.o1, t1.y1, GRATE);

  // Room 1: the shaft under the tank's mouth (a glass wall on its east side), the chamber, the hole from the terrace, the plate's notch, the door and alcove.
  const s1 = A.shaft1;
  cut(s1.x0, s1.top, s1.x1, s1.drain - 1);
  drain(s1.x0, s1.x1, s1.drain);
  fill(s1.x1 + 1, 29, s1.x1 + 1, 36, GLASS);
  cut(16, 20, 53, A.F1 - 1);
  cut(A.hole0.x0, A.ground, A.hole0.x1, 19);
  cut(A.plate1.x, A.F1, A.plate1.x + A.plate1.w - 1, A.F1);
  cut(A.door1.x, A.door1.y, A.door1.x + 1, A.door1.y + 1);
  const al = A.alcove1;
  cut(al.x0, al.y0, al.x1, al.y1);
  cut(A.chute1.x0, A.F1, A.chute1.x1, A.F2 - 13);

  // The closets and hatches of the rooms from the second.
  const c = A.closet;
  const room = (F, up, x0 = 8) => {
    // The closet: twelve rows tall over the floor; the strip: from `up` rows to the floor; the hatch two tiles tall at the foot of the wall between.
    cut(c.x0, F - 12, c.x1, F - 1);
    cut(x0, up, A.hatch - 1, F - 1);
    fill(A.hatch, F - 2, A.hatch, F - 1, HATCH);
    // And a doorway three tiles tall higher up the wall, plain air, that a crate against the hatch cannot shut: the way out of the strip for a player shut in with it.
    cut(A.hatch, F - 6, A.hatch, F - 4);
  };

  // Room 2: a strip twelve rows tall, the plate at its west end, the trapdoor in the closet's floor.
  room(A.F2, A.F2 - 12);
  cut(A.plate2.x, A.F2, A.plate2.x + A.plate2.w - 1, A.F2);
  cut(A.door2.x, A.F2, A.door2.x + 1, A.F3 - 13);

  // Room 3: the strip, thirty rows tall, with the mass of rock over its upper half; in it the tank, the shaft, the gap in the slab and the tunnel to the hole;
  // under it the trough: the sill, the plate, the grate wall, the drain, and the nook behind the strip's west wall.
  room(A.F3, A.F3 - 30, A.strip3);
  const g3 = A.gap3;
  const y3 = g3.t + SHAFT;
  fill(A.strip3, A.F3 - 30, A.hatch - 1, y3 + 1, ROCK);
  const t3 = A.tank3;
  cut(t3.x0 + 1, t3.y0 + 1, t3.x1 - 1, t3.y1 - 1);
  const held3 = tank(t3.x0, t3.y0, t3.x1, t3.y1, t3.o0, t3.o1);
  fill(t3.o0, t3.y1, t3.o1, t3.y1, GRATE);
  const hole3 = g3.x + g3.run;
  cut(g3.x, g3.t, g3.x + 1, y3 - 1);
  cut(g3.x + 2, y3 - GUTTER, hole3 + 1, y3 - 1);
  cut(g3.x, y3, g3.x + 1, y3 + 1);
  cut(hole3, y3, hole3 + 1, y3 + 1);
  const weirs3 = [0, 5].map((off) => ({ x: g3.x + 2 + off, y: y3, h: GUTTER - WEIR_GAP }));
  // A tile hanging from the tunnel's roof between the weirs, as level seven's cure and eight's third room have it: what crosses goes over a weir, down under the tile and over the other.
  fill(g3.x + 4, y3 - GUTTER, g3.x + 5, y3 - GUTTER, ROCK);
  fill(A.sill3.x, A.F3 - 1, A.sill3.x, A.F3 - 1, ROCK);
  cut(A.plate3.x, A.F3, A.plate3.x + A.plate3.w - 1, A.F3);
  fill(A.grate3.x, A.F3 - 9, A.grate3.x, A.F3 - 1, GRATE);
  drain(A.drain3.x0, A.drain3.x1, A.F3);
  const n3 = A.nook3;
  cut(n3.x0, n3.y0, n3.x1, n3.y1);
  fill(n3.hatch, n3.y1 - 1, n3.hatch, n3.y1, HATCH);
  cut(A.door3.x, A.F3, A.door3.x + 1, A.F4 - 13);

  // Room 4: the strip is twenty-four rows tall; the machine hangs from its ceiling in the middle, two tanks side by side over a chute whose floor has a hole
  // at its middle, the two streams landing on the floor together and running to the hole, and under the hole a wheel and a drain.
  room(A.F4, A.F4 - 24);
  fill(8, A.F4 - 24, 38, A.wheel4.drain + 1, ROCK);
  const ty = A.tankY;
  const tw = A.tankW;
  cut(ty.x0 + 1, ty.y0 + 1, ty.x1 - 1, ty.y1 - 1);
  cut(tw.x0 + 1, tw.y0 + 1, tw.x1 - 1, tw.y1 - 1);
  const heldY = tank(ty.x0, ty.y0, ty.x1, ty.y1, ty.o0, ty.o1);
  const heldW = tank(tw.x0, tw.y0, tw.x1, tw.y1, tw.o0, tw.o1);
  fill(ty.o0, ty.y1, ty.o1, ty.y1, GRATE);
  fill(tw.o0, tw.y1, tw.o1, tw.y1, GRATE);
  const w4 = A.wheel4;
  // The yellow falls two rows onto a shelf and runs along it to its end, where it falls off beside the water's fall, and the two meet there, with nothing
  // standing for green to be kept in: a pool at their meeting turned all the yellow that came to it green, and kept it so after a moment of the water.
  cut(A.shelf4.x0, ty.y1 + 1, A.shelf4.x1, A.shelf4.floor - 1);
  cut(tw.o0, tw.y1 + 1, tw.o0 + 2, w4.y + w4.h - 1);
  cut(w4.x, w4.y, w4.x + w4.w - 1, w4.y + w4.h - 1);
  drain(w4.x, w4.x + w4.w - 1, w4.drain);
  cut(A.plateA.x, A.F4, A.plateA.x + A.plateA.w - 1, A.F4);
  fill(8, A.F4 - A.plateB.up, A.plateA.x - 1, A.F4 - 1, ROCK);
  cut(A.plateB.x, A.F4 - A.plateB.up, A.plateB.x + A.plateB.w - 1, A.F4 - A.plateB.up);
  cut(A.door4.x, A.F4, A.door4.x + 1, A.F5 - 13);

  // Room 5: the strip is thirty-three rows tall; a tank hangs in its middle over a shaft with a board across its foot over a drain, a shelf
  // along to a hole over a wheel; the slab of ice lies on the plate at the west end.
  room(A.F5, A.F5 - 28);
  fill(17, A.F5 - 28, 35, A.wheel5.drain + 1, ROCK);
  const t5 = A.tank5;
  cut(t5.x0 + 1, t5.y0 + 1, t5.x1 - 1, t5.y1 - 1);
  const held5 = tank(t5.x0, t5.y0, t5.x1, t5.y1, t5.o0, t5.o1);
  fill(t5.o0, t5.y1, t5.o1, t5.y1, GRATE);
  const b5 = A.board5;
  cut(b5.x, t5.y1 + 1, b5.x + b5.w - 1, b5.y - 1);
  cut(b5.x, b5.y, b5.x + b5.w - 1, b5.y + 3);
  drain(b5.x, b5.x + b5.w - 1, b5.y + 4);
  cut(b5.x + b5.w, b5.y - 2, A.wheel5.x + A.wheel5.w - 1, b5.y - 1);
  const w5 = A.wheel5;
  cut(w5.x, b5.y, w5.x + w5.w - 1, w5.y + w5.h - 1);
  drain(w5.x, w5.x + w5.w - 1, w5.drain);
  cut(A.plate5.x, A.F5, A.plate5.x + A.plate5.w - 1, A.F5);
  cut(A.door5.x, A.F5, A.door5.x + 1, A.foot.y0 - 1);

  // The foot: a hall under the last room, and the exit.
  cut(2, A.foot.y0, 61, A.foot.y1);

  // ---- The parts, in the order the game steps them: the machines first.
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve1.x * TILE, y: A.F1 * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held1 });
  parts.push({ kind: 'treadle', id: 'plate1', x: A.plate1.x, y: A.F1, w: A.plate1.w });
  parts.push({ kind: 'bars', id: 'board1', flavour: 'gate', from: 'plate1', x: s1.x0, y: s1.board, w: s1.x1 - s1.x0 + 1, h: 1 });
  parts.push({ kind: 'wheel', id: 'wheel1', cx: ((s1.zone.x + s1.zone.w / 2) * TILE) | 0, cy: ((s1.zone.y + s1.zone.h / 2) * TILE) | 0, r: 11, zone: { ...s1.zone }, need: 200 });
  parts.push({ kind: 'bars', id: 'door1', flavour: 'door', from: 'wheel1', ...A.door1 });
  parts.push({ kind: 'crate', id: 'crate1', x: A.crate1.x * TILE, y: A.F1 * TILE - 8 });

  parts.push({ kind: 'treadle', id: 'plate2', x: A.plate2.x, y: A.F2, w: A.plate2.w });
  parts.push({ kind: 'bars', id: 'door2', flavour: 'door', from: 'plate2', x: A.door2.x, y: A.F2, w: 2, h: 1 });
  parts.push({ kind: 'crate', id: 'crate2', x: A.crate2.x * TILE, y: A.F2 * TILE - 8 });

  parts.push({ kind: 'valve', id: 'valve3', x: A.valve3.x * TILE, y: A.F3 * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank3', from: 'valve3', ...held3 });
  parts.push({ kind: 'treadle', id: 'plate3', x: A.plate3.x, y: A.F3, w: A.plate3.w });
  parts.push({ kind: 'bars', id: 'door3', flavour: 'door', from: 'plate3', x: A.door3.x, y: A.F3, w: 2, h: 1 });
  weirs3.forEach((w, i) => parts.push({ kind: 'bars', id: `weir${i + 1}`, flavour: 'door', from: 'exit', x: w.x, y: w.y - w.h, w: 1, h: w.h }));
  parts.push({ kind: 'crate', id: 'crate3', x: A.crate3.x * TILE, y: A.F3 * TILE - 8 });
  parts.push({ kind: 'falsewall', id: 'secret', x: n3.x0 - 1, y: n3.y0 - 1, w: n3.x1 - n3.x0 + 3, h: n3.y1 - n3.y0 + 3 });

  parts.push({ kind: 'treadle', id: 'plateA', x: A.plateA.x, y: A.F4, w: A.plateA.w });
  parts.push({ kind: 'treadle', id: 'plateB', x: A.plateB.x, y: A.F4 - A.plateB.up, w: A.plateB.w });
  parts.push({ kind: 'tank', id: 'tankY', from: 'plateA', liquid: 'yellow', ...heldY });
  parts.push({ kind: 'tank', id: 'tankW', from: 'plateB', ...heldW });
  parts.push({ kind: 'wheel', id: 'wheel4', cx: ((w4.x + w4.w / 2) * TILE) | 0, cy: ((w4.y + w4.h / 2) * TILE) | 0, r: 12, zone: { x: w4.x, y: w4.y, w: w4.w, h: w4.h }, wants: 'green', need: 2000 });
  parts.push({ kind: 'bars', id: 'door4', flavour: 'door', from: 'wheel4', x: A.door4.x, y: A.F4, w: 2, h: 1 });
  parts.push({ kind: 'crate', id: 'crate4', x: A.crate4.x * TILE, y: A.F4 * TILE - 8 });

  parts.push({ kind: 'valve', id: 'valve5', x: A.valve5.x * TILE, y: A.F5 * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank5', from: 'valve5', ...held5 });
  parts.push({ kind: 'treadle', id: 'plate5', x: A.plate5.x, y: A.F5, w: A.plate5.w });
  parts.push({ kind: 'ice', id: 'slab', x: A.plate5.x, y: A.F5 - 2, w: A.plate5.w, h: 2 });
  parts.push({ kind: 'bars', id: 'board5', flavour: 'gate', from: 'plate5', x: b5.x, y: b5.y, w: b5.w, h: 1 });
  parts.push({ kind: 'wheel', id: 'wheel5', cx: ((w5.x + w5.w / 2) * TILE) | 0, cy: ((w5.y + w5.h / 2) * TILE) | 0, r: 11, zone: { x: w5.x, y: w5.y, w: w5.w, h: w5.h }, need: 200 });
  parts.push({ kind: 'bars', id: 'door5', flavour: 'door', from: 'wheel5', x: A.door5.x, y: A.F5, w: 2, h: 1 });

  parts.push({ kind: 'block', id: 'blocks', count: 3, plan: [[[g3.x, y3]], [[A.board5.x, A.board5.y]]] });

  // Gems and sprouts and lamps.
  gem(36, 15, 0);
  gem(30, 14, 0);
  gem(22, 36, 0);
  gem(58, 37, 1);
  gem(30, 56, 1);
  gem(14, 60, 1);
  gem(41, 85, 2);
  gem(60, 90, 2);
  gem(36, 88, 2);
  gem(30, 120, 3);
  gem(12, 120, 3);
  gem(58, 122, 3);
  gem(30, 154, 4);
  gem(12, 154, 4);
  gem(49, 172, 5);
  gem(n3.x0 + 1, n3.y0 + 1, 2, true);
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(46, A.F1), ground(20, A.F2), ground(39, A.F3)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  [[24, 24], [40, 24], [16, 54], [34, 54], [44, 70], [54, 84], [20, 100], [44, 110], [30, 140], [12, 140], [20, 170], [48, 170]].forEach(([tx, ty]) => lamp(tx, ty));

  parts.push(...gems.map(({ stage, ...m }) => m), ...sprouts);
  parts.push({ kind: 'exit', id: 'exit', x: A.foot.exit * TILE, y: (A.foot.y1 + 1) * TILE - 40, w: 24, h: 40 });
  // The wall pictures, after every part that does something: the plate and the board in the first chamber, the crate on the wall of the second room's closet.
  parts.push({ kind: 'mural', id: 'mural-treadle', x: 21 * TILE, y: 33 * TILE, show: 'treadle', until: 'wheel1' });
  parts.push({ kind: 'mural', id: 'mural-crate', x: 52 * TILE, y: (A.F2 - 10) * TILE, show: 'crate', until: 'door2' });
  parts.push(...lamps);

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 40 * TILE, y: A.ground * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet', 'ember'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 16 }],
  };
}

const SPLITS = [
  { event: 'doorOpen', id: 'door1', say: 'MET' },
  { event: 'doorOpen', id: 'door2', say: 'CRATE' },
  { event: 'doorOpen', id: 'door3', say: 'FLOAT' },
  { event: 'doorOpen', id: 'door4', say: 'DYES' },
  { event: 'doorOpen', id: 'door5', say: 'ICE' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says from the builder's own clean runs: tools/plays/thirteen.mjs on the GPU,
// 2026-11-21, five runs in a row reached the exit with every gem and the golden one, four at speed 4 in 289.7 to 290.6 seconds and one at speed 1 in 288.7 (the play waits thirty
// seconds five times to see that nothing opens with a thing short); gold a little under that, silver half as long again and bronze twice. No person has played against these.
const MEDALS = [
  { name: 'gold', time: 265 },
  { name: 'silver', time: 400 },
  { name: 'bronze', time: 530 },
];

function stages(gems) {
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const A = AT;
  const chamber1 = { say: 'the first chamber', rest: box(16, 20, 53, 40) };
  const alcove1 = { say: 'the alcove past the first door', rest: box(56, 30, 62, 40) };
  const room = (n, F, up) => ({
    closet: { say: `the closet of room ${n}`, rest: box(50, F - 12, 62, F) },
    strip: { say: `the strip of room ${n}`, rest: box(n === 3 ? A.strip3 : 8, up, 49, F) },
  });
  const r2 = room(2, A.F2, A.F2 - 12);
  const r3 = room(3, A.F3, A.F3 - 30);
  const r4 = room(4, A.F4, A.F4 - 24);
  const r5 = room(5, A.F5, A.F5 - 28);
  const foot = { say: 'the foot of the level', rest: box(2, A.foot.y0, 62, A.foot.y1 + 1) };
  const W1 = ['valve1', 'tank1', 'plate1', 'wheel1'];
  const W2 = [...W1, 'plate2'];
  const W3 = [...W2, 'valve3', 'tank3', 'plate3'];
  const W4 = [...W3, 'plateA', 'plateB', 'tankY', 'tankW', 'wheel4'];
  const W5 = [...W4, 'valve5', 'tank5', 'slab', 'wheel5'];
  // A stage past a door wired from a plate begins with the player landed on the far side of it: `work` puts a plate pressed once, and it comes up
  // again within a second in the search, which the proof does not time (the plan says so), so each stage after the first room is given its landing.
  const landed = (tx, F) => ({ x: tx * TILE, y: F * TILE - T.playerH });
  return [
    { name: 'start', worked: [], reach: ['valve1', chamber1, ...at(0)], not: [alcove1, r2.closet, r2.strip, r3.closet, r3.strip, r4.closet, r5.closet, foot, 'exit', ...later(0)] },
    { name: 'the first door open', worked: W1, reach: [r2.closet, r2.strip, ...at(1)], not: [r3.closet, r3.strip, r4.closet, r5.closet, foot, 'exit', ...later(1)] },
    { name: 'the second door open', worked: W2, from: landed(A.door2.x + 0.5, A.F3), reach: [r3.closet, r3.strip, 'valve3', ...at(2)], not: [r4.closet, r5.closet, foot, 'exit', ...later(2)] },
    // Off the main line: the golden gem in the false wall's nook, flown to from the third room's landing, over the grate wall. It follows the stage whose question it is asked, in the third room, and
    // comes before the tank is opened: with the crate holding the third trapdoor open the sweep sets the player down on its cells, and they fall to the room below, which is the level's way on and no place to be stuck.
    { name: 'the false wall', aside: true, worked: W2, from: landed(A.door2.x + 0.5, A.F3), reach: gems.filter((m) => m.gold).map((m) => m.id), not: [] },
    { name: 'the tank open', worked: [...W2, 'valve3', 'tank3'], from: landed(A.door2.x + 0.5, A.F3), reach: [r3.closet, r3.strip, 'valve3', ...at(2)], not: [r4.closet, r5.closet, foot, 'exit', ...later(2)] },
    { name: 'the third door open', worked: W3, from: landed(A.door3.x + 0.5, A.F4), reach: [r4.closet, r4.strip, ...at(3)], not: [r5.closet, foot, 'exit', ...later(3)] },
    { name: 'the fourth door open', worked: W4, from: landed(A.door4.x + 0.5, A.F5), reach: [r5.closet, r5.strip, 'valve5', ...at(4)], not: [foot, 'exit', ...later(4)] },
    { name: 'the fifth door open', worked: W5, from: landed(A.door5.x + 0.5, A.foot.y1 + 1), reach: [foot, 'exit', ...at(5)], not: [] },
  ];
}

export default { id: 'thirteen', name: 'Ballast', build: () => build() };
