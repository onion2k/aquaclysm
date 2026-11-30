// Level twelve, Tidewater: the lock and the tide, and the second level whose way is up. 64 tiles across and 180 down, a tall level as nine
// is; it assumes the twin burner, the magnet and the ember, and the player holds two blocks. The start is at the foot, in the cave, and the
// exit is on a terrace in the sun at the top. Content only, as the levels before it are: its tiles, its parts in the order the game steps
// them, and the `stages` that tools/reach.mjs proves.
//
// Each climb is a shaft 28 tiles tall (224 pixels, where a held burn of the twin pack is 158.4) with nowhere to stand in it: a lock, four
// tiles wide, whose water the player floats on. A lock is filled to a float valve's line: the float counts the water in the lower sixteen
// tiles of the shaft, and a pipe that carries the water from a tank in the rock over the room to the lock's foot is pumped by it, so that
// the water comes while the lock is under its line and stops when it is over. The rooms stand one over another, a lock on the left, then
// one on the right, so that a player who comes up out of a lock crosses the room over it to the lock that goes on.
//
//   1. met alone    a valve opens the tank over the room; its stream falls onto the mouth of a pipe, the pipe lays it at the lock's foot, the
//                   lock fills, the ball of the float rises, and the pipe stops: the player floats up and burns out of the top
//   2. the line     the lock's floor has a gap in it, the size of a block, over a pit with a drain: the water leaks out as fast as it
//                   comes and the lock stays low, the float calling all the while, and a block set in the gap from inside it holds
//                   the water, and the lock fills to its line
//   3. the tide     the lock is a tide: a tank's stream runs into it all the while and its floor, two tiles of bars, is wired from a float
//                   that calls 'drain', so it fills, opens, empties and shuts by itself; the golden gem hangs in a nook over the shaft
//                   that only high water reaches; the lever at the shaft's foot starts the tank of the next lock
//   4. the lever    the lock whose tank the tide's lever opened: a plain lock, filled to its line
//   5. the tide fills the last lock   a tank's stream runs into a small basin under its mouth, whose floor, a float's, opens at high water
//                   over the mouth of a pipe that lays what falls at the foot of the last lock: the lock rises a step a tide, and
//                   leaks through a gap in its floor, which a block holds; two drains in the room's floor keep the tide's splash in the room
//
// What building it found, each on the real liquid on the GPU (2026-11-21), for the next level that climbs by water (plans/eleven-to-fifteen.md says it
// again, and CLAUDE.md keeps what the next builder must know):
//
//   - A lock need only stand 15 tiles. A held burn from the surface climbs the other 19.8, so a lock of 2,480 particles does what 5,200 would: a float's
//     box 21 tiles tall at `high` 0.9 reads 0.92 at 15.2 tiles, and fills in 6 to 8 s. So every lock has a tank of its own, 9 by 10 inside, and the
//     level lays 15,288 particles: the plan's one body carried up lock to lock by pumped pipes was not built (and "two locks, one water" in the fourth room
//     is a plain lock whose tank the third room's lever opens).
//   - The float stops a pump, not a tank: the tank is wired from a valve and pours onto a pipe's mouth in the floor, the pipe is pumped by the float and
//     lays at the lock's foot. The pipe's lint says water laid over its own spout has nowhere to go, and a one-tile `DRAINPIT` in the shaft's far wall
//     over the float's line, which the water never reaches, answers it.
//   - The leak is the line: a gap in the lock's floor, a block's size, over a pit and a drain that returns to the tank, holds the lock at 0.04 to 0.06 of its
//     box in a loop at the pump's rate (180 s, nine starts); a block set in it from inside fills the lock in 8 to 12 s. A body that touches the block takes it
//     back, so the play hovers over it until the water is up, and the gap is at the far side of the shaft from the door. The spout throws `down`, not
//     across the gap: a stream across it held the player at the floor. The stuck hunt said valve3 was lost from the second room's floor, five places
//     running, since a set-down in the gap took the block back; the hunt puts the game back after such a set-down since 2026-11-21, and on 2026-11-30 it
//     asked that stage from 67 places of 67 with none lost.
//   - The tide is a lock whose floor is two tiles of `bars` wired from a float that calls 'drain', the drain's grate right under them (a pit shut the
//     player in), and a pipe at `rate: 300` (unlimited it fills faster than the door empties): 10.6 s a turn, 10.1 to 11.1 over ten, open 1.8 s. A falling
//     tide drags a body past the lever at its foot. The last lock's tide is a basin 6 by 6 under a mouth of two over a pipe's mouth, 4.1 to 4.8 s a turn,
//     and the lock is at its line 7 s after the block, two tides, not a step a tide.
//   - A tide's splash runs along the floor, and the top of the lock below is a hole in that floor. The fifth room's tank is 4,056 particles, and what
//     each tide threw over the floor ran east as a film, seventeen tiles from the pipe's mouth to the fourth lock's shaft, and fell into a lock that is
//     full and gives nothing back. Every particle of the tank placed, the room alone (2026-11-22): 540 to 1,000 were down that shaft after the 30 to 120 s
//     a play leaves the room running with no block, 1,700 after five minutes and 1,900 after eight, and the lock, its block set then, stood at 0.46 to
//     0.55 of its box, from which a float and a held burn fall 3 to 12 pixels short of the terrace: a dead end. (With what the basin keeps under its line,
//     that was the lock that stood at 0.74 to 1.08 in 31 plays.) Two drains in the floor, three tiles a tile past the mouth and two by the shaft, give
//     the run back to the tank: 0 to 39 lost in two minutes and 153 in twelve, and the lock at 1.04 to 1.09 of its box whenever the block is set (16
//     starts), 1.06 to 1.20 at the end of forty plays. One drain by the mouth let a splash over it (4 to 236 lost). A tank a third bigger and no drain
//     lost more the longer it ran (1,070 to 2,048 in two minutes; the lock at 0.88 to 1.09), and a lower line on the basin's float (0.5) made more tides
//     and more splash (0.45 to 0.82). Not closed: a particle every five seconds or so still falls down the shaft.
//   - Counted with tools/water.mjs (2026-11-27, GPU, each room begun alone from its kept stage with no block set in its own lock): the tank of room two put 22,
//     177 and 553 particles into the first lock's shaft by two, five and twelve minutes (the hole is 17 tiles from its stream), and rooms three and four put in
//     none of theirs (0 of 2,808 each in twelve minutes), so the rule in lintLevel, which speaks of all three, is a rule about the tiles and not a count of
//     each room. All three floors have the fifth room's two drains now (three tiles a tile past the pipe's mouth, two a tile short of the hole): room two 0, 0
//     and 2 at the same minutes. The fifth room, left to run with no block, had 67 of its 4,056 down the shaft at five minutes, 162 at fifteen, 324 at thirty
//     and 535 at sixty (an eighth), ten a minute over the first half hour and seven over the second; and a block set at sixty minutes still brought the last lock to 0.90 to 0.91 of its box in
//     6 seconds and the player to the terrace, 3 starts of 3 (`TWELVE_HOLD=3600`, the play begun from "the lever thrown").
//   - The last lock rises to its overflow and not to a line: nothing pumps it, so it takes the tank a basin at a time until it runs out of the `DRAINPIT`
//     eighteen tiles up its far wall, which is thereby measured (the lock reads 1.2 at the most and settles at 1.04 to 1.09, the excess back in the tank),
//     and the tide stops when the basin can no longer be brought to its own line, with what it then holds left in it (0.61 to 0.90 of its box in the
//     room alone; 0.83 to 0.90 in 36 plays of 40 and 0.07 to 0.22 in the other four, the lock then at 1.07 to 1.20).
//   - The proof takes a player over several worked bodies to be in the one with the lowest bed, and a `pit`'s is for ever: the last lock is a float that
//     drives nothing (`pit` now lints a float lower down in its columns). A float's box is the proof's water to its top, and the real water stands a third lower.
//
//   - Held for 180 seconds of the game with one thing short, each begun alone from the beat's kept start (`TWELVE_HOLD=180 TWELVE_HOLD_ONLY=1`): the second
//     room with no block, 3 in 3 (0.05 of the lock's box, the float calling); the third room's lever left alone, 3 in 3 (the fourth lock dry, its tank shut);
//     the last room with no block, 3 in 3 (0.02 to 0.06 through every tide; with the drains of 2026-11-22, which keep more of the water going
//     round, 3 in 3 again at 0.06 to 0.19 when looked at, and 0.19 to 0.25 at the top of each of 33 tides after the first, which reads 0.31 to 0.34).
//
// Medals are from the play (tools/plays/twelve.mjs, GPU, 2026-11-22, the play as it was mended that day and the level with its drains): forty runs at
// speed 4 won in 251.6 to 279.7 seconds (by where the tides stood when they were come to) and one at speed 1 in 275.6, every gem
// and the golden one, each of them waiting thirty seconds three times to see that nothing opens (ninety seconds of the clock); gold is a little under the
// least of that, silver half as long again and bronze twice. (They were 290, 430 and 580, from the play before it was mended, which won in 303 to 306.)
// No person has played against them. The frame is 16.7 ms and the GPU's 2.2 ms median (3.7 at the 95th) in the last room with everything running, 15,288
// particles, measured on 2026-11-21 and not again.
import { sheet, maskOf, TILE, ROCK, HATCH, GRATE, DRAINPIT, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// A room's floor, the first row of rock under its open air; each climb is 28 tiles.
export const CLIMB = 28;
// The terrace stands a row over where a sixth climb of 28 would put it: the last room's tank is lifted to row 32, and with rock over its lid its struts
// have something to hang from and do not go up through the sky.
export const F = [null, 172, 144, 116, 88, 60, 31];
// The lock's float counts this many rows of the shaft from its floor, and is full at its `HIGH`.
export const BOX = 21;
export const HIGH = 0.9;
export const LOW = 0.25;

export const AT = {
  // The lock of each room: the left column of its four-tile shaft, and the room's side the lock's door is on.
  lock: [null, 6, 54, 6, 54, 6],
  // Each room's tank: the left wall's column (the tank is 13 wide, its mouth two tiles in the middle) and the tile its valve or lever is at.
  tank: [null, 30, 22, 30, 22, 30],
  valve1: { x: 20 },
  valve2: { x: 40 },
  valve3: { x: 44 },
  lever3: { x: 6 },
  valve5: { x: 20 },
  // The gaps in the floors of the second and last locks: two tiles square, at the far side of the shaft from its door, so that the way in does not pass the block.
  gap2: { x: 56, y: F[2] },
  gap5: { x: 6, y: F[5] },
  // The tide's floor in the third lock, two tiles of bars at the shaft's foot, and the last room's basin.
  floor3: { x: 8, w: 2 },
  basin5: { x0: 32, x1: 37, rows: 6, door: { x: 34, w: 2 } },
  niche: { x: 2, y: F[3] - 25 },
  exit: { x: 40 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const L = AT.lock;
  const parts = { valves: [], floats: [], pipes: [], bars: [], tanks: [], more: [] };
  // The tank of room k, carved in the rock over its cave with a grate in its mouth: 11 wide, 12 tall, 90 tiles of water inside it.
  const tankOf = (k, from, liquid, lift = 0, wide = 0) => {
    const x0 = AT.tank[k];
    const b = { x0, y0: F[k] - 21 - lift, x1: x0 + 10 + wide, y1: F[k] - 10 - lift, o0: x0 + 4, o1: x0 + 5 };
    cut(b.x0 + 1, b.y0 + 1, b.x1 - 1, b.y1 - 1);
    const held = tank(b.x0, b.y0, b.x1, b.y1, b.o0, b.o1);
    fill(b.o0, b.y1, b.o1, b.y1, GRATE);
    parts.tanks.push({ kind: 'tank', id: `tank${k}`, from, ...(liquid ? { liquid } : {}), ...held });
    return b;
  };
  // The lock of room k: its shaft cut from the floor of the room over it to its own floor, walled in its room, and its door in the wall on
  // the room's side, two tiles of hatch at the foot.
  const lockOf = (k) => {
    const x0 = L[k];
    cut(x0, F[k + 1] ?? 12, x0 + 3, F[k] - 1);
    return x0;
  };
  const walls = (k) => {
    const x0 = L[k];
    const room = x0 < 30 ? x0 + 4 : x0 - 1;
    const far = x0 < 30 ? x0 - 1 : x0 + 4;
    fill(room, F[k] - 9, room, F[k] - 1, ROCK);
    fill(far, F[k] - 9, far, F[k] - 1, ROCK);
    fill(room, F[k] - 2, room, F[k] - 1, HATCH);
    // An overflow: one tile of drain in the far wall over the float's line, which water never reaches while the float works, and which says to the rules
    // that water laid over the spout has somewhere to go.
    fill(far, F[k] - BOX + 2, far, F[k] - BOX + 2, DRAINPIT);
  };
  // The pipe of room k: its mouth six tiles wide on the floor under the tank's, its spout at the foot of the lock.
  const pipeOf = (k, b, pump, to, sx, rate) => {
    const mx = b.o0 - 2;
    cut(mx, F[k], mx + 5, F[k]);
    const spout = { x: sx, y: F[k] - (to === 'down' ? 2 : 1), to };
    const sy = F[k] + 3;
    parts.pipes.push({ kind: 'pipe', id: `pipe${k}`, mouth: { x: mx, y: F[k], w: 6, h: 1 }, spout, path: [{ x: b.o0, y: sy }, { x: sx, y: sy }, { x: sx, y: F[k] - 1 }], ...(pump ? { pump } : {}), ...(rate ? { rate } : {}) });
  };
  // Two drains in the floor of room k, on the run from the pipe's mouth to the hole in that floor which is the top of the lock below (west of the
  // mouth for the locks on the left, east for the locks on the right): three tiles a tile past the mouth, and two a tile short of the hole, which
  // give back to the tank what the stream splashes over the floor or lets creep along it (level five's count is in the header).
  const guard = (k, b) => {
    const mx = b.o0 - 2;
    const west = L[k - 1] < 30;
    if (west) {
      drain(mx - 4, mx - 2, F[k]);
      drain(L[k - 1] + 5, L[k - 1] + 6, F[k]);
    } else {
      drain(mx + 7, mx + 9, F[k]);
      drain(L[k - 1] - 3, L[k - 1] - 2, F[k]);
    }
  };
  const floatOf = (k, calls) => {
    const x0 = L[k];
    parts.floats.push({ kind: 'float', id: `float${k}`, x: x0, y: F[k] - BOX, w: 4, h: BOX, high: HIGH, low: LOW, ...(calls ? { calls } : {}) });
  };

  // The caves, nine rows tall, and the terrace.
  for (let k = 1; k <= 5; k++) cut(2, F[k] - 9, 61, F[k] - 1);
  cut(2, 2, 61, F[6] - 1);
  for (let k = 1; k <= 5; k++) lockOf(k);
  for (let k = 1; k <= 5; k++) walls(k);

  // 1. Met alone.
  {
    const b = tankOf(1, 'valve1');
    floatOf(1);
    pipeOf(1, b, 'float1', 'right', L[1], null);
    parts.valves.push({ kind: 'valve', id: 'valve1', x: AT.valve1.x * TILE, y: F[1] * TILE - 16, w: 16, h: 16 });
  }
  // 2. The line is the player's: a gap in the lock's floor, with a pit under it and a drain at the pit's foot.
  {
    const b = tankOf(2, 'valve2');
    floatOf(2);
    pipeOf(2, b, 'float2', 'down', L[2], null);
    guard(2, b);
    const g = AT.gap2;
    cut(g.x, g.y, g.x + 1, g.y + 4);
    drain(g.x, g.x + 1, g.y + 5);
    parts.valves.push({ kind: 'valve', id: 'valve2', x: AT.valve2.x * TILE, y: F[2] * TILE - 16, w: 16, h: 16 });
  }
  // 3. The tide: a lock whose floor is a door, wired from a float that calls 'drain', over a pit and a drain; the tank runs into it all the while.
  {
    const b = tankOf(3, 'valve3');
    floatOf(3, 'drain');
    pipeOf(3, b, null, 'down', L[3], 300);
    guard(3, b);
    const f = AT.floor3;
    cut(f.x, F[3], f.x + f.w - 1, F[3] + 1);
    drain(f.x, f.x + f.w - 1, F[3] + 2);
    parts.bars.push({ kind: 'bars', id: 'floor3', flavour: 'door', from: 'float3', x: f.x, y: F[3], w: f.w, h: 2 });
    parts.valves.push({ kind: 'valve', id: 'valve3', x: AT.valve3.x * TILE, y: F[3] * TILE - 16, w: 16, h: 16 });
    parts.valves.push({ kind: 'lever', id: 'lever3', x: AT.lever3.x, y: F[3] - 2 });
    // The nook over the shaft's left wall, where only high water goes.
    cut(AT.niche.x, AT.niche.y, L[3] - 1, AT.niche.y + 2);
  }
  // 4. The lever: a plain lock.
  {
    const b = tankOf(4, 'lever3');
    floatOf(4);
    pipeOf(4, b, 'float4', 'left', L[4] + 3, null);
    guard(4, b);
  }
  // 5. The tide fills the last lock: a basin under the tank's mouth, its floor a door over the mouth of the pipe, and a gap in the lock's floor.
  {
    const b = tankOf(5, 'valve5', null, 7, 4);
    const s = AT.basin5;
    // The basin: a box of air carved in the rock over the cave, under the tank's mouth, its floor a door of bars in the cave's ceiling row, over the
    // mouth of a pipe on the floor six tiles wide (a stream nine rows tall scatters).
    const top = F[5] - 16;
    cut(s.x0, top, s.x1, top + s.rows - 1);
    cut(s.door.x, F[5] - 10, s.door.x + s.door.w - 1, F[5] - 10);
    cut(s.x0, F[5], s.x1, F[5]);
    // Two drains in the floor east of the mouth, a grate the player walks over: what a tide splashes over the floor runs east, and the top of the
    // fourth lock's shaft is a hole in this floor seventeen tiles on. The first takes the run as it leaves the mouth, the second, by the shaft,
    // what was thrown over the first; both give it back to the tank (the header has the count).
    drain(s.x1 + 2, s.x1 + 4, F[5]);
    drain(L[4] - 3, L[4] - 2, F[5]);
    parts.floats.push({ kind: 'float', id: 'float5', x: s.x0, y: top, w: s.x1 - s.x0 + 1, h: s.rows, high: HIGH, low: LOW, calls: 'drain' });
    parts.bars.push({ kind: 'bars', id: 'floor5', flavour: 'door', from: 'float5', x: s.door.x, y: F[5] - 10, w: s.door.w, h: 1 });
    parts.pipes.push({ kind: 'pipe', id: 'pipe5', mouth: { x: s.x0, y: F[5], w: s.x1 - s.x0 + 1, h: 1 }, spout: { x: L[5] + 3, y: F[5] - 2, to: 'down' }, path: [{ x: s.x0, y: F[5] + 3 }, { x: L[5] + 3, y: F[5] + 3 }, { x: L[5] + 3, y: F[5] - 2 }] });
    const g = AT.gap5;
    cut(g.x, g.y, g.x + 1, g.y + 4);
    drain(g.x, g.x + 1, g.y + 5);
    parts.valves.push({ kind: 'valve', id: 'valve5', x: AT.valve5.x * TILE, y: F[5] * TILE - 16, w: 16, h: 16 });
    // The lock's own meter, which drives nothing: a pit has no floor to the proof (its bed is for ever), and the player in a lock over another that
    // is worked too would be taken to be in the lower one's water.
    parts.floats.push({ kind: 'float', id: 'lock5', x: L[5], y: F[5] - BOX, w: 4, h: BOX, high: HIGH, low: LOW });
  }

  const exit = { kind: 'exit', id: 'exit', x: AT.exit.x * TILE, y: F[6] * TILE - 40, w: 24, h: 40 };
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(L[1] + 1, F[1]), ground(L[2], F[2]), ground(L[4], F[4])].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    [16 * TILE, (F[1] - 3) * TILE, 0],
    [46 * TILE, (F[1] - 3) * TILE, 0],
    [(L[1] + 2) * TILE, (F[1] - 23) * TILE, 1],
    [20 * TILE, (F[2] - 3) * TILE, 1],
    [50 * TILE, (F[2] - 3) * TILE, 1],
    [(L[2] + 2) * TILE, (F[2] - 23) * TILE, 2],
    [50 * TILE, (F[3] - 3) * TILE, 2],
    [26 * TILE, (F[3] - 3) * TILE, 2],
    [14 * TILE, (F[4] - 3) * TILE, 3],
    [34 * TILE, (F[4] - 3) * TILE, 3],
    [(L[4] + 2) * TILE, (F[4] - 23) * TILE, 4],
    [48 * TILE, (F[5] - 3) * TILE, 4],
    [24 * TILE, (F[5] - 3) * TILE, 4],
    [20 * TILE, (F[6] - 3) * TILE, 5],
    [(AT.niche.x + 1) * TILE, (AT.niche.y + 2) * TILE, 6, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));

  const murals = [
    { kind: 'mural', id: 'mural-valve', x: 12 * TILE, y: (F[1] - 8) * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-float', x: 24 * TILE, y: (F[1] - 8) * TILE, show: 'float' },
    { kind: 'mural', id: 'mural-plug', x: 36 * TILE, y: (F[2] - 8) * TILE, show: 'plug', until: 'valve2' },
    { kind: 'mural', id: 'mural-lever', x: 14 * TILE, y: (F[3] - 8) * TILE, show: 'lever', until: 'lever3' },
    { kind: 'mural', id: 'mural-tide', x: 26 * TILE, y: (F[3] - 8) * TILE, show: 'tide', until: 'lever3' },
  ];
  const lamps = [[10, 166], [36, 166], [58, 166], [10, 138], [30, 138], [58, 138], [10, 110], [30, 110], [58, 110], [10, 82], [30, 82], [58, 82], [10, 54], [30, 54], [58, 54], [12, 26], [40, 26]].map(([tx, ty], i) => ({
    kind: 'lamp',
    id: `lamp${i + 1}`,
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));
  const blocks = { kind: 'block', id: 'blocks', count: 2, plan: [[[AT.gap2.x, AT.gap2.y]], [[AT.gap5.x, AT.gap5.y]]] };

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 13 * TILE, y: F[1] * TILE - T.playerH },
    // The valves and levers, then the floats, then the pipes (the first fifteen sources, named in the mask), then what a float drives, then the tanks.
    parts: [...parts.valves, ...parts.floats, ...parts.pipes, ...parts.bars, ...parts.tanks, ...parts.more, blocks, ...sprouts, ...gems.map(({ stage, ...m }) => m), exit, ...murals, ...lamps],
    assumes: ['twin', 'magnet', 'ember'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: F[6] - 2 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'valve', id: 'valve1', say: 'FIRST' },
  { event: 'valve', id: 'valve2', say: 'LINE' },
  { event: 'lever', id: 'lever3', say: 'TIDE' },
  { event: 'valve', id: 'valve5', say: 'LAST' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first: from the play's runs, as the header says.
const MEDALS = [
  { name: 'gold', time: 240 },
  { name: 'silver', time: 360 },
  { name: 'bronze', time: 480 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n && m.stage < 6).map((m) => m.id);
  const room = (n, say) => ({ say, rest: box(2, F[n] - 9, 61, F[n]) });
  const r1 = room(1, 'the first room');
  const r2 = room(2, 'the second room');
  const r3 = room(3, 'the third room');
  const r4 = room(4, 'the fourth room');
  const r5 = room(5, 'the fifth room');
  const terrace = { say: 'the terrace', rest: box(2, 3, 61, F[6]) };
  const niche = { say: "the nook over the tide's shaft", rest: box(AT.niche.x, AT.niche.y, AT.lock[3] - 1, AT.niche.y + 3) };
  const W1 = ['valve1', 'tank1', 'pipe1', 'float1'];
  const W2 = [...W1, 'valve2', 'tank2', 'pipe2', 'float2'];
  const W3 = [...W2, 'valve3', 'tank3', 'pipe3', 'float3', 'floor3'];
  const W4 = [...W3, 'lever3', 'tank4', 'pipe4', 'float4'];
  const W5 = [...W4, 'valve5', 'tank5', 'float5', 'floor5', 'pipe5', 'lock5'];
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  return [
    { name: 'start', worked: [], reach: ['valve1', r1, ...at(0)], not: [r2, r3, r4, r5, terrace, niche, 'exit', ...later(0)] },
    { name: 'the first lock filled', worked: W1, reach: [r2, 'valve2', ...at(1)], not: [r3, r4, r5, terrace, niche, 'exit', ...later(1)] },
    { name: 'the second lock filled', worked: W2, reach: [r3, 'valve3', ...at(2)], not: [r4, r5, terrace, niche, 'exit', ...later(2)] },
    // Off the main line: the nook over the tide, and the golden gem in it.
    { name: 'the golden gem', aside: true, worked: W3, reach: [niche, ...gold], not: [] },
    { name: 'the tide', worked: W3, reach: [r4, 'lever3', ...at(3)], not: [r5, terrace, 'exit', ...later(3)] },
    { name: 'the lever thrown', worked: W4, reach: [r5, 'valve5', ...at(4)], not: [terrace, 'exit', ...later(4)] },
    { name: 'the last lock filled', worked: W5, reach: [terrace, 'exit', ...at(5)], not: [] },
  ];
}

export default { id: 'twelve', name: 'Tidewater', build };
