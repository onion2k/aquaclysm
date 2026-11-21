// Level thirteen, Ballast: down, by weight (64 tiles across and 180 down, a tall level as six to ten are). Water runs only while something stands on a
// treadle, a plate in the floor that goes down under the player, a crate or a slab of ice, and what the plate drives is a board (a `bars` wired
// from it) or a tank. It assumes the twin burner, the magnet and the ember, and the player holds three blocks (one, in the third room, is set).
//
// The terrace is in the sun and the five rooms go down a spine at the east: the way into each is a hole in its closet's roof, and the way on is
// a door in the closet's floor (from the second room on) or in its wall (the first). From the second room on, a room is a strip of floor at the
// west, shut off from the closet by a hatch that the player passes and a crate does not, and the mechanism is in the strip. The player lands
// in the closet, goes through the hatch, works the strip, and comes back to the closet to the door, which the strip's plate or wheel holds open.
//
//   1. met alone    the tank on the terrace is opened by a valve in the chamber; its stream falls down a shaft with a glass wall onto a board across
//                   it, and waits. A treadle in the chamber's floor, beside the glass: stood on, it lifts the board, the stream turns a wheel that
//                   keeps what it has wound, and the wheel winds the door in the wall. A mural shows a figure on a plate and a board lifting
//   2. the crate    the way on is a trapdoor in the closet's floor, wired from a treadle in the strip's far end, eight to ten tiles from the door
//                   and more: a player who stands on it is in the closet too late, the board is shut again. A crate lies on the strip; shoved
//                   west to the plate it holds the door for as long as it is wanted. A mural shows the crate shoved onto a plate
//   3. the float    the strip is a trough, its crate on the near side of a sill a tile high; a valve opens a tank over the near end, and a block
//                   in the gap of the drain at the far end (past a grate wall) floods the trough. The crate floats over the sill, and when the block is
//                   taken back the trough drains and leaves it on the plate. A nook in the rock over the drain's corridor, its way in a hatch
//                   higher than a held burn from the floor reaches, is the false wall, and the golden gem
//   4. two dyes     two plates, one at each end of the strip, each opening a tank (yellow and water) over one wheel that wants green. The crate
//                   is shoved to the west plate and the player stands on the east one, watching the wheel wind
//   5. ice          a slab of ice lies on a plate at the west end, which holds a board open over a drain: the stream of a tank runs away down
//                   it. The player burns down through the ice from above, steps off the plate, and the board shuts and the stream runs along a
//                   shelf to a wheel, which winds the door
//
// What each room does not need: a crate lost for ever. A crate stands on a strip whose west end is a plate flush with the wall (the crate is held there)
// and whose east end is a hatch the player passes (a crate flush against it is shoved back from the closet side), and in the trough the sill
// is a step it can be shoved off from the far side; the flood is repeatable because the valve stays open and the block is taken and set again.
//
// Particles, sources and sensors, and the GPU's time for a frame are said below, once measured. See the header's end.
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
  tank3: { x0: 16, y0: 65, x1: 33, y1: 70, o0: 29, o1: 30 },
  valve3: { x: 58 },
  nook3: { x0: 17, x1: 26, y0: 88, y1: 91, hatch: 27 },
  // Room 4: the floor at row 120.
  F4: 124,
  door4: { x: 52 },
  // The crate holds the plate on the floor, flush against the foot of a platform three tiles high at the west end; the player stands on the plate in the top of the platform.
  plateA: { x: 13, w: 3 },
  plateB: { x: 9, w: 2, up: 3 },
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

// Set from the builder's own runs once there are any.
const MEDALS = [
  { name: 'gold', time: 300 },
  { name: 'silver', time: 450 },
  { name: 'bronze', time: 600 },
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
    { name: 'the first door open', worked: W1, reach: [alcove1, r2.closet, r2.strip, ...at(1)], not: [r3.closet, r3.strip, r4.closet, r5.closet, foot, 'exit', ...later(1)] },
    { name: 'the second door open', worked: W2, from: landed(A.door2.x + 0.5, A.F3), reach: [r3.closet, r3.strip, 'valve3', ...at(2)], not: [r4.closet, r5.closet, foot, 'exit', ...later(2)] },
    { name: 'the third door open', worked: W3, from: landed(A.door3.x + 0.5, A.F4), reach: [r4.closet, r4.strip, ...at(3)], not: [r5.closet, foot, 'exit', ...later(3)] },
    { name: 'the fourth door open', worked: W4, from: landed(A.door4.x + 0.5, A.F5), reach: [r5.closet, r5.strip, 'valve5', ...at(4)], not: [foot, 'exit', ...later(4)] },
    { name: 'the fifth door open', worked: W5, from: landed(A.door5.x + 0.5, A.foot.y1 + 1), reach: [foot, 'exit', ...at(5)], not: [] },
    // Off the main line: the golden gem in the false wall's nook, flown to from the third room's landing (from the grate wall's top or the tank's).
    { name: 'the false wall', aside: true, worked: W2, from: landed(A.door2.x + 0.5, A.F3), reach: gems.filter((m) => m.gold).map((m) => m.id), not: [] },
  ];
}

export default { id: 'thirteen', name: 'Ballast', build: () => build() };
