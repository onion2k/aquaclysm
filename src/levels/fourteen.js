// Level fourteen, Hoist: up, by rides. 64 tiles across and 180 down, a tall level as six to ten are; it assumes the twin burner, the magnet and
// the ember, and the player holds two blocks. The start is at the foot, in the cave, and the exit is on a terrace in the sun at the top. Content
// only, as the levels before it are: its tiles, its parts in the order the game steps them, and the `stages` that tools/reach.mjs proves.
//
// Every climb is longer than a held burn (158.4 pixels, 19.8 tiles) and nothing in a room is a step to the next floor, so each is made by a ride,
// and each ride is a different one. The floors are at rows 172, 144, 110, 88 and 58, and the terrace at 36.
//
//   1. the lift      28 tiles. A valve, a tank, a well: the tank's water falls into the well in the rock over the cave, and the lift at the east end
//                    of the cave, wired from the well, rises with the player aboard
//   2. the raft      34 tiles. A tank's water is piped to the top of a shaft four tiles wide and thirty-four tall (its vessel), and the shaft's floor has
//                    a gap in it, two tiles square, just inside the hatch: with no block the water runs down the gap. The valve is outside the hatch;
//                    a block in the gap, set from inside it, the player on the deck beside it, and the raft floats them up
//   3. the tipper    22 tiles. A tipper throws west onto a tray in the floor that is the mouth of a pipe, the pipe lays what it catches in a well in
//                    the rock behind a pane, and the lift at the west end, wired from the well, rises a step with each throw and stays
//   4. the fountain  30 tiles, and the dyes. Level nine's fourth room (a yellow tank over a gap in a corridor, two weirs, the wheel that wants yellow
//                    which opens the water, the wheel that wants green) with a door in the pit's east wall that the green wheel winds and the
//                    fountain's shaft beyond it; the fountain is wired from that door, rises 31 tiles, and has a pillar the whole way up its side
//   5. the pan       22 tiles, to the terrace. Scales over the hall: the far pan, in a cave at the west with the tipper that fills it and a tank over
//                    the tipper, and the near pan at the east, with the player in it, which rises as the far pan fills, a throw at a time
//
// Where it is not what plans/eleven-to-fifteen.md drew, and why:
//   - The leak. The plan's well leaks, and its lift rises and sinks with each throw. A grate in a well's floor lets 170 particles a second through a
//     tile (measured on the GPU), and a throw puts 170 to 250 in a catch, so a leaking well lost a throw in a second (its reading peaked at 0.06, a lift
//     of 1.7 tiles, for under two seconds); and water spread in a wide thin film dries (a well 10 wide and 4 deep held none of a throw seven seconds on).
//     The well here keeps what it is given, deep and narrow, so the lift rises a step a throw and stays, and the tipper's time is the number of throws
//     (three or four, sixteen to eighteen seconds from the valve). There is no leak slow enough in the kit to let one sink again.
//   - A well is read from its first hundred particles and the lift's travel is the shaft's (the proof works a well full, and a lift to its whole travel, so
//     a longer travel lifts the proof's player into the rock): so a well that stops at 0.37 (a hole of 4 by 10 behind the pane, with an overflow) carries the
//     rider 8 tiles of 22 and a burn takes them the rest, which is what the ride is; a lift is not mandatory by being full.
//   - The golden gem is not half way up a ride: half way is within a held burn of the floor, and so of the magnet. It hangs in the raft's shaft, 28
//     tiles over its floor, in plain sight through the pane in the shaft's wall, and is taken on the way past.
//   - There is no leak and no sinking in the last room either, and so a pan once raised stays raised: a player who is in the hall when it comes up has
//     no way to it. The hall is a cave under the terrace's plateau, whose only opening is the rider's column, so the pan is entered from the ledge
//     and is not fallen into from above; the valve is flown into from the pan, so that nobody opens the tank who has not the pan under them. A player
//     who is off the pan when it rises (stepped off, knocked off, or opened the valve and missed it) was in the pit under the column with no way out
//     (28 rows of it, one tank of fuel lifts 7): the pit has a corridor out of its east wall at its foot and a lift in a shaft two tiles wide up the terrace
//     to its top (`lift5`), wired from the fountain's door, which every run that can be here has opened; the way to it is in by the hatch and east. The
//     pan at rest shuts the column, so the room asks what it did: the rider on the pan before the water comes. The proof takes the lift from a stage with
//     a `from` on the ledge ("the pit's way up"), and the stuck hunt's false report of the rooms below (a goal that cannot be gone back for) is answered
//     in that stage's `worked` list.
//
// What building it found, each on the real liquid on the GPU (2026-11-21, with other builders' plays on the same GPU), for the next level that rides:
//   - The lift. A tank 10 wide and 8 deep (2,520 particles), its mouth over a well 10 by 7 with nothing between, fills the well to 0.98 (a count of 2,400) in
//     3.9 seconds, and a lift of 28.6 tiles carries the player 27.4 tiles in 6.3 s from the valve (10 rides of 10 to the top and off). A lift rises only with
//     the player on it, and 40 pixels a second.
//   - The raft. Its vessel is the shaft (4 by 33), its tank 12 by 10 (3,780 particles) over a pipe with a `rate` of 160. Unlimited, the stream in flight
//     (about 700 particles) lifted the raft 10 to 12 tiles with no block, in the first drawing's shaft eight wide, and a raft that is out of a burn's reach
//     is not caught by a player who boards late; at 160 it stands at 3.4 tiles there and at 1.4 in this one, with no block, for 180 s in three starts. With the
//     block it is at the top 10 s after it (13 s from boarding, 10 of 10), and the water goes on rising to 3,634 (the vessel's reading, 29 tiles deep, its
//     surface five tiles under the third room's floor). A tank must hold more than the raft reads full at (2,080): the first, 2,016, was found by
//     thought and is now the raft's `lint`. The valve is outside the hatch and the gap just inside it, the deck beside the gap: the block is set from
//     inside the gap and the player is on the deck a step after, before the shaft has filled enough to lift it.
//   - A raft that is up stays up while its water stands, and the stuck hunt (`tools/wander.mjs --along`) found the first drawing a trap: a player who
//     missed the raft, or fell from it, was at the foot with the water 10 tiles deep (2,440 over 8 by 31) and the deck 24 over its surface, out of a burn's
//     reach, five of five places running in the shaft. Four wide, with the bigger tank, the water stands deep enough to carry them to within five tiles of
//     the cave's floor, and the hunt's places in the shaft all got out. It still reports valve3 and then valve5 lost from five places in the cave outside
//     it and at the foot of the first lift's shaft, with the raft up (finding-1 and -2 of its run, tmp/wander/fourteen-s1-20261121-215750): a hand-flown
//     recovery from the cave (in by the hatch, afloat 3.6 s with nothing held, a burn of 1.7 s up the free column onto the third room's floor) took 4 of 5
//     starts, the fifth dropped into the gap and took the block back, which lets the shaft drain and the raft down to be ridden again. What the hunt's
//     random flights cannot do is a long walk, a hatch, a float with the jet left alone and a burn, in that order.
//   - The tipper. A throw is 170 to 250 particles whatever the bucket (an 8 by 6 that tips at 862 and a 10 by 9 that tips at 1,714 each put 170 to 250 into
//     a catch 12 wide), so a throw lifts a lift or a pan by a fixed step. Its `lint` wants a drain on the path of what it throws, which a closed well has
//     none of: the throws land on a tray that is the mouth of a pipe, and the pipe's spout is in the well (a drain at its brim takes the overflow, which
//     goes home to the tank). A bucket swings a diagonal of its two sides over its pivot, so an 8 by 6 met the roof of a cave nine rows tall at 45 degrees and a 6 by 5 does not.
//   - The pan. The far pan, four tiles wide inside, took 240 of a throw (two or three throws to its stop at a `need` of 450, which the pan holds 563 over),
//     and the near pan rose in two or three steps, 9.8 to 11 s from the valve (10 of 10). The player's own weight (50) sinks the near pan 2.4 tiles at a
//     need of 450 as they step into it.
//   - The fountain beside the pan. The first drawing had the pan's column open to the hall at the fountain's head: the spray fell into the pan's bowl
//     (490 to 600 particles in 5 seconds) and sank it to its stop, and the column went from a player carried to the head in 3 seconds to one let down
//     every time. A glass wall with a hatch two tiles tall at the ledge, and the ledge itself rock (a grate in a wall's line passes water to the next
//     cell, and a hatch holds it), left the pan dry (0) and the rider through the hatch in 4.5 to 4.7 seconds, 10 of 10, to the pan and on to its top.
//     A hatch in the pillar at the nozzle's side was walked through by the rider as the column took them up.
//   - The tall rooms and the paint. The sections of a level's `build` paint in the order they are written, and a later `cut` wipes an earlier fill (the
//     hall's cut took out the wall painted a section before it, and the first reading blamed the wall's thickness): the shell of the top is cut first.
//   - Held for 180 seconds of the game with one thing short, each begun alone from the beat's kept start (`HOIST_HOLD=180 HOIST_HOLD_ONLY=1`): the raft with
//     no block, 3 starts in 3 (the raft at 3.4 to 3.5 tiles); the fourth room with no block, 20 starts in 20 (the wheel that wants yellow at 0.001 to 0.005
//     of its need, the water tank shut, the green wheel, the door and the fountain at nought); the pan with the valve left alone, 3 in 3 (level, nothing fed).
//
// Medals are from the play (tools/plays/fourteen.mjs, GPU, 2026-11-21): runs at speed 4 won in 180.2 and 173.8 seconds with ninety of them waited out (three
// holds of thirty), and gold is under that, silver half as long again and bronze twice. No person has played against them.
import { sheet, maskOf, TILE, ROCK, HATCH, GLASS, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The floor of each room, the first row of rock under its open air: the cave, the raft's room, the tipper's, the fountain's, and the hall's.
export const F = [null, 172, 144, 110, 88];
// The hall's floor (where the fountain's column puts the player, and the pans' rims are when level) and the terrace's, the pan's top.
export const R = 58;
export const TOP = 36;
// The ride of the pans, in tiles, and the fountain's rise, a tile over where it holds the player's feet.
export const RIDE = R - TOP;
export const RISE = F[4] - R + 1;

export const AT = {
  // 1. The lift. The tank and the well are in the rock over the cave, the well directly under the tank's mouth.
  valve1: { x: 8 },
  lift1: { x: 50, w: 6, travel: 28.6 },
  tank1: { x0: 28, y0: 145, x1: 39, y1: 154, o0: 33, o1: 34 },
  well1: { x: 29, y: 155, w: 10, h: 7 },
  sprout1: { x: 33 },
  // 2. The raft. The shaft is four tiles wide and runs from the floor to the third room's floor: its east wall has a hatch the player comes in by, and
  // inside it, from the east, the gap in the floor (at the hatch, over the pipe's spout) and the raft's deck, two tiles wide, with the valve outside.
  shaft2: { x0: 20, x1: 23 },
  valve2: { x: 26 },
  raft2: { x: 20, w: 2 },
  gap2: { x: 22, y: F[2] },
  spout2: { x: 22, y: 114 },
  tank2: { x0: 30, y0: 117, x1: 43, y1: 128, o0: 36, o1: 36 },
  mouth2: { x: 36, y: 131, w: 1, h: 1 },
  sprout2: { x: 22 },
  // 3. The tipper's. The lift at the west, the valve, a tray in the floor that is the mouth of a pipe, and the tipper on its ledge throwing west
  // onto it; the pipe goes under the floor to a well in the rock at the east, which the lift is wired from.
  valve3: { x: 18 },
  lift3: { x: 11, w: 6, travel: F[3] - F[4] },
  tray3: { x: 29, y: F[3] + 4, w: 11, h: 1 },
  tipper3: { x: 40, y: F[3] - 5, w: 6, h: 5, side: -1 },
  tank3: { x0: 39, y0: 91, x1: 48, y1: 98, o0: 42, o1: 43 },
  well3: { x: 54, y: 103, w: 4, h: 10 },
  spout3: { x: 55, y: 102 },
  ledge3: { x0: 40, x1: 51 },
  sprout3: { x: 50 },
  // 4. The fountain. Level nine's fourth room, with its pit's far wall a door that the green wheel winds and the fountain's shaft beyond it.
  gap4: { x: 18, y: F[4] },
  weirs4: [23, 27],
  tankY4: { x0: 14, y0: 74, x1: 23, y1: 83, o0: 18, o1: 19 },
  tankW4: { x0: 31, y0: 74, x1: 38, y1: 83, o0: 35, o1: 36 },
  wheelY4: { cx: 31.5, cy: 90, zone: { x: 30, y: 88, w: 3, h: 4 } },
  wheel4: { cx: 36, cy: 90, zone: { x: 33, y: 88, w: 6, h: 4 } },
  valve4: { x: 21 },
  door4: { x: 39, y: 86, w: 1, h: 2 },
  nozzle: { x: 48 },
  // 5. The pan. Scales over the hall, the rider's pan at the east (x 50 to 55) beside the fountain's ledge, the far pan at the west in a cave with the
  // tipper that fills it and a tank over it; the terrace at the east, over the rider's column.
  valve5: { x: 52, y: R - 5 },
  scales5: { kind: 'scales', id: 'scales5', x: 30, y: R - 3, arm: 23, pan: { w: 4, h: 4 }, travel: RIDE, need: 450, heavy: 'left' },
  tipper5: { x: 15, y: R - 5, w: 6, h: 5, side: -1 },
  tank5: { x0: 14, y0: 37, x1: 23, y1: 46, o0: 17, o1: 18 },
  lift5: { x: 60, w: 2 },
  exit: { x: 58 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const parts = [];

  // The shell of the top: open sky over everything, then the mass of rock at the west, the block of the terrace at the east and the roof of the hall between
  // them, which later sections cut into.
  cut(2, 2, 61, R - 1);
  fill(2, 33, 23, R - 1, ROCK);
  fill(56, TOP, 61, R - 1, ROCK);
  // The roof of the hall is the plateau of the terrace, three tiles thick: the hall is a cave whose only opening is the rider's column, so a player
  // who steps west off the pan at its top is on the plateau and not in the hall, where the pan, once up, would not be ridden again.
  fill(24, TOP, 49, TOP + 2, ROCK);

  // A tank in carved rock, its inside cut out before its walls are painted, and a grate in its mouth, since an open tank is a box a player could fly into.
  const tankOf = (id, from, b, liquid) => {
    cut(b.x0 + 1, b.y0 + 1, b.x1 - 1, b.y1 - 1);
    const held = tank(b.x0, b.y0, b.x1, b.y1, b.o0, b.o1);
    fill(b.o0, b.y1, b.o1, b.y1, GRATE);
    return { kind: 'tank', id, from, ...(liquid ? { liquid } : {}), ...held };
  };

  // ---- 1. The lift. A cave nine rows tall; over its east end the lift's shaft to the second room, over its middle a tank in the rock and under
  // the tank, with nothing between its mouth and it, the well, whose floor is a pane of glass so that it is seen to fill from the cave.
  cut(2, F[1] - 9, 61, F[1] - 1);
  const l1 = AT.lift1;
  cut(l1.x, F[2], l1.x + l1.w - 1, F[1] - 1);
  const t1 = AT.tank1;
  const w1 = AT.well1;
  const tank1 = tankOf('tank1', 'valve1', t1);
  cut(w1.x, w1.y, w1.x + w1.w - 1, w1.y + w1.h - 1);
  fill(w1.x, w1.y + w1.h, w1.x + w1.w - 1, w1.y + w1.h, GLASS);
  parts.push({ kind: 'valve', id: 'valve1', x: AT.valve1.x * TILE, y: F[1] * TILE - 16, w: 16, h: 16 }, tank1, { kind: 'well', id: 'well1', ...w1 }, { kind: 'lift', id: 'lift1', from: 'well1', x: l1.x, y: F[1], w: l1.w, travel: Math.round(l1.travel * TILE) });

  const s2x1 = AT.shaft2.x1;
  // ---- 2. The raft. A cave nine rows tall, and in it the shaft, walled all round but for a hatch two tiles tall at the foot of its east wall, with the
  // gap in the floor beside it, two tiles square, over a pit with a drain; the raft's deck on the floor; and a pipe from a tank in the rock to the shaft's top.
  cut(s2x1 + 1, F[2] - 9, 61, F[2] - 1);
  const s2 = AT.shaft2;
  cut(s2.x0, F[3], s2.x1, F[2] - 1);
  fill(s2.x1 + 1, F[2] - 2, s2.x1 + 1, F[2] - 1, HATCH);
  fill(s2.x1 + 1, F[2] - 9, s2.x1 + 1, F[2] - 3, GLASS);
  const g2 = AT.gap2;
  cut(g2.x, g2.y, g2.x + 1, g2.y + 5);
  drain(g2.x, g2.x + 1, g2.y + 6);
  const t2 = AT.tank2;
  const tank2 = tankOf('tank2', 'valve2', t2);
  cut(t2.o0, t2.y1 + 1, t2.o1, AT.mouth2.y - 1);
  const m2 = AT.mouth2;
  cut(m2.x, m2.y, m2.x + m2.w - 1, m2.y);
  const rf = AT.raft2;
  const raft2 = { kind: 'raft', id: 'raft2', x: rf.x * TILE, y: F[2] * TILE - 4, w: rf.w * TILE, h: 4, travel: (F[2] - F[3]) * TILE - 2, vessel: { x: s2.x0, y: F[3] + 1, w: s2.x1 - s2.x0 + 1, h: F[2] - F[3] - 1 } };
  const sp2 = AT.spout2;
  const pipe2 = {
    kind: 'pipe',
    id: 'pipe2',
    mouth: { ...m2 },
    spout: { x: sp2.x, y: sp2.y, to: 'down' },
    rate: 160,
    path: [{ x: m2.x + 1, y: m2.y + 1 }, { x: 29, y: m2.y + 1 }, { x: 29, y: sp2.y }, { x: sp2.x, y: sp2.y }],
  };
  parts.push({ kind: 'valve', id: 'valve2', x: AT.valve2.x * TILE, y: F[2] * TILE - 16, w: 16, h: 16 }, tank2, raft2);

  // ---- 3. The tipper's. A cave nine rows tall. The lift's shaft rises from its west end through the rock to the fourth room's corridor. A tray in the
  // floor, eleven tiles wide and three deep (the bucket swings down over its pivot), is the mouth of a pipe; the tipper stands on a ledge east of it with its pivot at the tray's east edge and throws west
  // onto it; its tank is in the rock over it. The well is in the rock east of the cave, behind a pane.
  cut(2, F[3] - 9, 52, F[3] - 1);
  const l3 = AT.lift3;
  cut(l3.x, F[4], l3.x + l3.w - 1, F[3] - 1);
  const tr = AT.tray3;
  cut(tr.x, F[3], tr.x + tr.w - 1, tr.y - 2);
  drain(tr.x, tr.x + tr.w - 1, tr.y - 1);
  const tk3 = AT.tank3;
  const tank3 = tankOf('tank3', 'valve3', tk3);
  cut(tk3.o0, tk3.y1 + 1, tk3.o1, F[3] - 10);
  drain(AT.ledge3.x0 + 6, AT.ledge3.x1 - 2, F[3]);
  const w3 = AT.well3;
  cut(w3.x, w3.y - 1, w3.x + w3.w - 1, w3.y + w3.h - 1);
  fill(w3.x - 1, w3.y, w3.x - 1, w3.y + w3.h - 1, GLASS);
  // The well's overflow: a grate in its east wall at its brim over a drain's pit, so that what it cannot hold goes home to the tank.
  drain(w3.x + w3.w, w3.x + w3.w, w3.y - 1);
  const sp3 = AT.spout3;
  const pipe3 = {
    kind: 'pipe',
    id: 'pipe3',
    mouth: { ...tr },
    spout: { x: sp3.x, y: sp3.y, to: 'down' },
    path: [{ x: tr.x + tr.w - 1, y: tr.y + 2 }, { x: 53, y: tr.y + 2 }, { x: 53, y: sp3.y }, { x: sp3.x, y: sp3.y }],
  };
  parts.push({ kind: 'valve', id: 'valve3', x: AT.valve3.x * TILE, y: F[3] * TILE - 16, w: 16, h: 16 }, tank3, { kind: 'tipper', id: 'tipper3', ...AT.tipper3 }, { kind: 'well', id: 'well3', ...w3 }, { kind: 'lift', id: 'lift3', from: 'well3', x: l3.x, y: F[3], w: l3.w, travel: l3.travel * TILE });

  // ---- 4. The fountain's room: a corridor four rows tall along the floor with a gap in it under the yellow tank, two weirs, and at its end a pit with the
  // two wheels over it; the pit's east wall is a door the green wheel winds, and beyond it the fountain's shaft.
  cut(11, F[4] - 4, 29, F[4] - 1);
  cut(30, F[4] - 4, 38, F[4] + 3);
  drain(37, 38, F[4] + 4);
  const g4 = AT.gap4;
  const ty = AT.tankY4;
  const tw = AT.tankW4;
  const tankY4 = tankOf('tankY4', 'valve4', ty, 'yellow');
  const tankW4 = tankOf('tankW4', 'wheelY4', tw);
  cut(g4.x, g4.y, g4.x + 1, g4.y + 4);
  drain(g4.x, g4.x + 1, g4.y + 5);
  // The gap is in a shaft as the raft's is: shut at its left but for a hatch, and open at its right in the two rows over the floor.
  fill(g4.x - 1, F[4] - 4, g4.x - 1, F[4] - 3, ROCK);
  fill(g4.x - 1, F[4] - 2, g4.x - 1, F[4] - 1, HATCH);
  fill(g4.x + 2, F[4] - 4, g4.x + 2, F[4] - 3, ROCK);
  const weirs4 = AT.weirs4.map((x, i) => ({ kind: 'bars', id: `weir4${i + 1}`, flavour: 'door', from: 'exit', x, y: F[4] - 1, w: 1, h: 1 }));
  const wy = AT.wheelY4;
  const wheelY4 = { kind: 'wheel', id: 'wheelY4', cx: wy.cx * TILE, cy: wy.cy * TILE, r: 12, zone: { ...wy.zone }, need: 400, wants: 'yellow' };
  const wh = AT.wheel4;
  const wheel4 = { kind: 'wheel', id: 'wheel4', cx: wh.cx * TILE, cy: wh.cy * TILE, r: 16, zone: { ...wh.zone }, need: 1400, wants: 'green' };
  const d4 = AT.door4;
  cut(d4.x, d4.y, d4.x, d4.y + 1);
  const door4 = { kind: 'bars', id: 'door4', flavour: 'door', from: 'wheel4', ...d4 };
  // The fountain's shaft, nine tiles wide, from the hall's floor to its own floor, a drain all across the floor, and over the tanks of the room under it
  // a pocket fifteen tiles wide to the west with a drain of its own; the pillar against the east side of the nozzle is the rock that stands there, the
  // whole way up (it is the wall between the shaft and the rider's column). Its top is the ledge.
  cut(40, R, 48, F[4] - 1);
  cut(24, R, 39, 71);
  drain(24, 39, 72);
  drain(40, 48, F[4]);
  // The pillar goes on up over the ledge as the column's west wall, glass, with a hatch two tiles tall at the ledge: the player walks through it to the pan,
  // and the fountain's spray, which a pan would catch in its bowl and be weighed down by, does not.
  fill(49, TOP + 3, 49, R - 3, GLASS);
  fill(49, R - 2, 49, R - 1, HATCH);
  const fountain = { kind: 'fountain', id: 'fountain', from: 'door4', x: AT.nozzle.x, y: F[4], rise: RISE };
  parts.push({ kind: 'valve', id: 'valve4', x: AT.valve4.x * TILE, y: F[4] * TILE - 16, w: 16, h: 16 }, tankY4, wheelY4, tankW4, ...weirs4, wheel4, door4, fountain);

  // ---- 5. The hall, the terrace and the pans. The whole top is open air to the sky; the west is a mass of rock with the far pan's column, the tipper's
  // cave and a tank in it; the east is the terrace, a block of rock whose top is the pan's highest; between them the hall, with the fountain's shaft
  // in its floor, the rider's column east of the shaft, and the scales' pivot over the hall.
  // The far pan's column, closed at the top by a lid of rock two rows over where the pan stops, with the tipper's cave opening into it.
  cut(4, 34, 9, R + RIDE + 5);
  drain(4, 9, R + RIDE + 6);
  cut(10, 49, 22, R - 1);
  cut(10, R, 14, R + 4);
  drain(AT.tipper5.x + 6, AT.tipper5.x + 7, R);
  drain(10, 14, R + 5);
  fill(23, 49, 23, R - 1, GLASS);
  const t5 = AT.tank5;
  const tank5 = tankOf('tank5', 'valve5', t5);
  cut(t5.o0, t5.y1 + 1, t5.o1, 48);
  // The rider's column and the pit under it, with a drain at its foot. The pillar between it and the fountain's shaft has no door in it: a hatch at the
  // nozzle's side was walked through by the rider as the column took them up (they walk into the pillar all the way).
  cut(50, R, 55, R + RIDE + 5);
  drain(50, 55, R + RIDE + 6);
  // A way out of the pit for a player who is in it with the pan up: a corridor two tiles tall out of its east wall at its foot, and a lift in a shaft two
  // tiles wide up through the terrace to its top, wired from the fountain's door, which a run has opened by the time it can be here.
  const lf5 = AT.lift5;
  cut(56, R + RIDE + 4, lf5.x - 1, R + RIDE + 5);
  cut(lf5.x, TOP, lf5.x + lf5.w - 1, R + RIDE + 5);
  drain(56, lf5.x + lf5.w - 1, R + RIDE + 6);
  parts.push({ kind: 'lift', id: 'lift5', from: 'door4', x: lf5.x, y: R + RIDE + 6, w: lf5.w, travel: (R + RIDE + 6 - TOP) * TILE });
  parts.push({ kind: 'valve', id: 'valve5', x: AT.valve5.x * TILE, y: AT.valve5.y * TILE, w: 16, h: 16 }, tank5, { kind: 'tipper', id: 'tipper5', ...AT.tipper5 }, { ...AT.scales5 });

  // The pipes come first among the sources, as the mask can name only the first fifteen.
  parts.unshift(pipe2, pipe3);

  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(AT.sprout1.x, w1.y + w1.h), ground(AT.sprout2.x, g2.y + 6), ground(AT.sprout3.x, F[3])].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    [6 * TILE, (F[1] - 5) * TILE, 0],
    [44 * TILE, (F[1] - 3) * TILE, 0],
    [53 * TILE, (F[2] + 1) * TILE, 1],
    [34 * TILE, (F[2] - 3) * TILE, 1],
    [46 * TILE, (F[2] - 3) * TILE, 1],
    [21.5 * TILE, (F[3] + 1) * TILE, 2],
    [6 * TILE, (F[3] - 3) * TILE, 2],
    [14 * TILE, (F[3] - 7) * TILE, 2],
    [21.5 * TILE, 116 * TILE, 2, true],
    [14 * TILE, (F[4] - 3) * TILE, 3],
    [26 * TILE, (F[4] - 2) * TILE, 3],
    [34 * TILE, (F[4] + 2) * TILE, 3],
    [44 * TILE, (F[4] - 10) * TILE, 4],
    [44 * TILE, (R + 3) * TILE, 4],
    [45 * TILE, (R - 2) * TILE, 4],
    [52.5 * TILE, (R - 10) * TILE, 4],
    [57 * TILE, (TOP - 3) * TILE, 5],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));

  const murals = [
    { kind: 'mural', id: 'mural-valve', x: 3 * TILE, y: (F[1] - 8) * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-lift', x: 44 * TILE, y: (F[1] - 8) * TILE, show: 'lift', until: 'lift1' },
    { kind: 'mural', id: 'mural-plug', x: 30 * TILE, y: (F[2] - 8) * TILE, show: 'plug', until: 'valve2' },
    { kind: 'mural', id: 'mural-raft', x: 38 * TILE, y: (F[2] - 8) * TILE, show: 'raft', until: 'valve2' },
    { kind: 'mural', id: 'mural-tipper', x: 5 * TILE, y: (F[3] - 8) * TILE, show: 'tipper', until: 'lift3' },
    { kind: 'mural', id: 'mural-mix', x: 12 * TILE, y: (F[4] - 4) * TILE, show: 'mix', until: 'wheel4' },
    { kind: 'mural', id: 'mural-fountain', x: 26 * TILE, y: (R - 14) * TILE, show: 'fountain', until: 'fountain' },
    { kind: 'mural', id: 'mural-scales', x: 38 * TILE, y: (R - 14) * TILE, show: 'scales', until: 'scales5' },
  ];
  const lamps = [[10, 166], [26, 166], [44, 166], [58, 166], [12, 138], [38, 138], [58, 138], [15, 128], [18, 106], [28, 106], [40, 106], [20, 96], [14, 80], [24, 80], [34, 80], [14, 87], [28, 87], [42, 70], [30, 50], [44, 50], [18, 52], [36, 44], [46, 40], [58, 30]].map(([tx, ty], i) => ({
    kind: 'lamp',
    id: `lamp${i + 1}`,
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));
  const blocks = { kind: 'block', id: 'blocks', count: 2, plan: [[[g2.x, g2.y]], [[g4.x, g4.y]]] };
  const exit = { kind: 'exit', id: 'exit', x: AT.exit.x * TILE, y: TOP * TILE - 40, w: 16, h: 40 };

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 11 * TILE, y: F[1] * TILE - T.playerH },
    parts: [...parts, blocks, ...sprouts, ...gems.map(({ stage, ...m }) => m), exit, ...murals, ...lamps],
    assumes: ['twin', 'magnet', 'ember'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 34 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'valve', id: 'valve1', say: 'LIFT' },
  { event: 'valve', id: 'valve2', say: 'RAFT' },
  { event: 'valve', id: 'valve3', say: 'TIPPER' },
  { event: 'doorOpen', id: 'door4', say: 'FOUNTAIN' },
  { event: 'valve', id: 'valve5', say: 'PAN' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first: from the play's runs, as the header says.
const MEDALS = [
  { name: 'gold', time: 170 },
  { name: 'silver', time: 260 },
  { name: 'bronze', time: 350 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const r1 = { say: 'the first room', rest: box(2, F[1] - 9, 61, F[1]) };
  const r2 = { say: 'the raft room', rest: box(2, F[2] - 9, 61, F[2]) };
  const r3 = { say: "the tipper's room", rest: box(2, F[3] - 9, 48, F[3]) };
  const r4 = { say: 'the fountain room', rest: box(11, F[4] - 4, 38, F[4]) };
  const foot = { say: "the fountain's foot", rest: box(40, F[4] - 4, 48, F[4]) };
  const hall = { say: 'the hall', rest: box(24, TOP + 3, 49, R) };
  const terrace = { say: 'the terrace', rest: box(24, TOP - 9, 61, TOP) };
  const W1 = ['valve1', 'tank1', 'well1', 'lift1'];
  const W2 = [...W1, 'valve2', 'tank2', 'pipe2', 'raft2'];
  const W3 = [...W2, 'valve3', 'tank3', 'tipper3', 'pipe3', 'well3', 'lift3'];
  const W4 = [...W3, 'tankY4', 'wheelY4', 'tankW4', 'wheel4', 'door4', 'fountain'];
  const W5 = [...W4, 'valve5', 'tank5', 'tipper5', 'scales5'];
  return [
    { name: 'start', worked: [], reach: ['valve1', r1, ...at(0)], not: [r2, r3, r4, foot, hall, terrace, 'exit', ...later(0)] },
    { name: 'the first lift ridden', hint: [{ id: 'valve1' }, { id: 'well1', share: 0.5 }], worked: W1, reach: [r2, 'valve2', ...at(1)], not: [r3, r4, foot, hall, terrace, 'exit', ...later(1)] },
    { name: 'the raft ridden', worked: W2, reach: [r3, 'valve3', ...at(2)], not: [r4, foot, hall, terrace, 'exit', ...later(2)] },
    { name: "the tipper's lift ridden", hint: [{ id: 'valve3' }, { id: 'tipper3' }, { id: 'well3', share: 0.1 }, { id: 'valve4' }], worked: W3, reach: [r4, ...at(3)], not: [foot, hall, terrace, 'exit', ...later(3)] },
    { name: 'the golden gem', aside: true, worked: W2, reach: gems.filter((m) => m.gold).map((m) => m.id), not: [] },
    { name: 'the fountain running', hint: [{ id: 'wheelY4' }, { id: 'fountain' }, { id: 'wheel4' }], worked: W4, reach: [foot, hall, 'valve5', ...at(4)], not: [terrace, 'exit', ...later(4)] },
    { name: 'the pan risen', worked: W5, from: { x: 52.5 * TILE - 5, y: (TOP + 4) * TILE - T.playerH }, reach: [terrace, 'exit', ...at(5)], not: [] },
    // A player who was not on the pan when it rose, in the hall under it with the pan up: in by the hatch, down the pit, and out by its corridor and the lift up through the terrace.
    { name: "the pit's way up", hint: [], worked: [...W5, 'valve4', 'lift5'], from: { x: 49 * TILE + 1, y: R * TILE - T.playerH }, reach: [terrace, 'exit', ...at(5)], not: [] },
  ];
}

export default { id: 'fourteen', name: 'Hoist', build };
