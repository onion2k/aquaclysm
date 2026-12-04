// Level seventeen, Sluice: up through five rooms, then the way down ridden. 64 tiles across and 180 down, a tall level; it assumes the twin burner, the magnet and the
// ember, and the player holds blocks. Built (plans/finale.md, L17); the Built notes there and the entry for it in CLAUDE.md say each finding with its numbers.
//
// The drawing, which is not the old plan's serpentine (plans/eleven-to-fifteen.md, L15) and why: a room needs a cave nine rows tall to be worked in, a tank over a shelf
// needs eight, and a shelf seven, so a room's piece of the channel does not fit over its cave in thirty rows; and a block set in a gap in the floor of the channel is
// taken back by the rider who passes over it, since a block stops water and not a body. So the level is two columns:
//   - THE TOWER, the west twenty tiles, is the channel from the terrace to the foot, and nothing is worked in it. A section of thirty rows for each room: a tank over a
//     shelf A that runs west to a hole, a shelf B under it that runs east to a gate, a pocket under B's end whose floor is the gate (two tiles of `bars` wired from the
//     great valve) and, under the gate, the head of the next section. The rider falls down the tower from the terrace to the foot, and no part a player works is on the way.
//   - THE CAVES, the east forty tiles, nine rows tall, one on each section's floor. A room's stream is its tank's: A, B and the pocket, and out along the cave's floor to
//     the room's break and its vessel. The gate shut is the pocket's floor, so a room's stream goes on to its cave and comes home; the gate open, the stream, and the rider,
//     fall to the next section's head. So no room's tank reaches the foot, and the wheel there is wound by nothing until the great valve is thrown.
//
// What a room may stand where (found by building, the Built note in plans/finale.md has the numbers): the rules' flood follows a stream 20 tiles from where it last fell, and in a cave
// that is the pocket at columns 17 to 22, so a vessel a stream is to feed stands within about 18 tiles of column 17 (to about column 35); further east it is fed through a pipe, which
// carries it (room two's lock, at 54, by its pipe's mouth at 30 to 34), at a source each. The gates are in the block's plan so that the flood sees them shut, and the foot wheel has a tank
// of its own (`tankF`) because the flood then sees no stream fall to it. A room's tank holds 2,442 particles and about half lies in its own shelves while its valve is open.
//
// A crate that can be shoved and left is a dead end unless the player can reach its far side (thirteen's finding, found again here by the merger): in room two the valve was east of the crate,
// so the walk to it shoved the crate east along the floor to the lock's west wall, flush over the low hatch, and nobody could get east of it to shove it back (Node, no liquid: 356 to 412.3, the
// furthest east a body got 414, on the crate's lid). Mended in the drawing, as thirteen's was: a second hatch two tiles tall higher in the wall of the lock (rock between, no run of hatch over two
// tiles) with a ledge a tile wide under it on the cave's side to walk in from, so a player drops to the lock's floor and shoves the crate west through the low hatch; and the valve moved to the
// landing, where the vine's top leaves them (opened as they step off). `tmp/l17-crate.mjs` says it in Node; the play's room-two beat does the wrong shove on purpose and recovers it.
// A player who shoves it east after standing on the plate has opened the board for a moment, so the lock holds some water and the way back along its floor is a dive.
//
// A burn begun afloat climbs about three tiles less than one from a floor (16.8 tiles of the tank and not 19.8), and the water of a lock stands lower than its float's box says (0.7 of it): at a box of 16 the burn
// from the surface (11.2 tiles) reached the third cave's floor with 0.01 of the tank, which holds on the pilot at speed 4 and is no margin for a person. So room two's lock has a landing under its top: a recess two
// tiles deep and three tall in the shaft's east wall, its floor 24 tiles over the lock's floor, where the player lands (with 0.23 to 0.31 of the tank left at box 19, in six whole plays), fills it, and hops the last
// four (0.62 left at the top). It is out of a dry burn's reach from every place a body can stand in the cave: the upper hatch's sill and its ledge are three tiles up, a dry burn from there reaches 22.8 tiles, and the
// recess is at 24 (the hatch was five up first, a dry burn 24.8, which reaches the recess without the water). A third cave reached with the lock dry is what the proof says it is not (the stage 'the first vine
// grown' has it in `not`), by 1.2 tiles.
//
// THE TERRACE. The great valve stands on the terrace's floor at tile 40 and the tower's head at 17 to 22, and between them lie the vine of the last room's hole (tiles 37 to 39, three wide, a drop to the fifth cave's
// floor) and the great tank (tiles 20 to 32, open at the top, its glass walls one tile thick and ten tall). A player who falls down the vine's hole loses the walk back and nothing else: they land at the vine's foot, the vine
// stands (a vine never shrinks), and they climb it again (the stage "from the vine's foot"). A player who comes down into the great tank, full or emptied, burns out over a wall (72 pixels over its floor, a held burn climbs 158:
// the stages "from the great tank" and "from the great tank emptied"); the play crosses it by the tops of its two walls. The proof's stages that need the valve thrown say `put` (tools/reach.mjs): a valve has no `work`, and
// without it they fail (the foot, the exit not reached, in "the great valve thrown" and "from the first cave": seen with `put` taken out).
//
// WHERE THE ORDER IS NOT THE PLAYER'S. The fourth room's water valve (valve4, tile 40) and the fifth room's stream valve (valve5, tile 58) stand on the landing, where the player steps off the lift and the fountain's shaft:
// they are opened on arrival, and the other valve (the yellow, valveY4 at tile 50; the pan valve, valveP5 at tile 58 up the wall) is the player's. So "the yellow alone" and "the pan's valve before the stream" cannot be made by
// an ordinary walk, and what is left of each is held: room four with its water valve open and the yellow shut keeps its wheel under its bar and the fountain off for 180 seconds, and room five with its stream valve open and the
// pan valve shut keeps its vine's tank shut and the vine a shoot (the play's `SEVENTEEN_HOLD=180 SEVENTEEN_HOLD_ONLY=1`, from each stage).
//
// THE FOUNTAIN'S WATER. A fountain's spray falls down any hole in the floor it reaches, and a drain a tile wide between them does not stop it: the fourth room's spray splashed west over the drain at tile 50 into the top of the
// lift's shaft (tiles 46 to 49), fell into the third cave and ran on into the top of the second room's lock, which is full and keeps what falls into it, giving its own water back at its overflow in exchange. Counted on the GPU from
// "the fountain on" with nobody playing (`tools/water.mjs`, the fountain's own particles in the lock): 588 at ten minutes, 750 at twenty, 855 at thirty, 938, 979 and 1,014 at sixty, of about 2,200. And a player set down beside the
// nozzle and walked into the column, three tries a mark: carried to the ledge 3 of 3 at the start, 1 of 3 at ten minutes, 0 of 3 at thirty and at sixty (their feet a tenth of a tile off the floor), and the ledge is out of a dry burn's
// reach by design: a dead end for anyone who came to the fountain late, or came back to it. Mended in the drawing: the top of the lift's shaft is a row of hatch, which passes the rider and holds water, so the spray that lands there
// runs to the drain at tile 50 or west to the wheel's pit and comes home. Counted again the same way: 13 to 52 of the fountain's particles under the fourth cave's floor at every mark to sixty minutes (the pit's), 422 to 445 in the
// column's box, and 12 tries of 12 carried to the ledge in 2.9 to 4.3 seconds. Past an hour is not counted.
//
// What the user did (2026-11-28, a session recorded): a block set at the foot of the first room's gap's pit (tile 31, 168) grew the vine eight seconds later, because the pit fills over its covered drain and the stream stands on
// the water the block holds as it would on a block in the gap. Accepted: it is the same thing done a tile lower, and the "no block" hold (180 seconds, nothing set) is not what it moves.

import { sheet, maskOf, TILE, ROCK, HATCH, GLASS, GRATE, DRAINPIT, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The floor of each room's cave, the first row of rock under its open air (and the first row of its gate); the terrace is the sixth. A section is thirty rows.
export const F = [null, 165, 137, 109, 81, 53, 25];
// The tower's columns: the shaft of a head and a gate, the hole at the end of shelf A, the way the player drops in from the terrace.
// What a vine drinks, in particle-seconds a tile: nine's number for a vine fed along the floor.
const NEED = 24;
// How high the fountain of the fourth room holds a player over its floor, in tiles.
export const RISE4 = 22;
// The lock's float counts this many rows of its shaft from the floor, and is full at `HIGH` of what its box holds (twelve's).
export const BOX = 19;
const HIGH = 0.9;
const LOW = 0.25;
export const TOWER = { x0: 6, x1: 20, head: 17, wide: 6, hole: 6, holeWide: 4, drop: 14 };

export const AT = {
  valveG: { x: 40 },
  plinth: { x: 48 },
  tankG: { x0: 20, y0: 15, x1: 32, y1: 24, o0: 21, o1: 22 },
  // The foot: the chamber the last gate opens into, the wheel under it, and the exit behind a door the wheel winds.
  foot: { top: 167, floor: 177 },
  wheelF: { cx: 17, cy: 172, zone: { x: 13, y: 169, w: 10, h: 7 } },
  doorF: { x: 29, y: 174, w: 3, h: 3 },
  exit: { x: 34 },
  // 1. A gap and a block, and a vine, on the first cave's floor run.
  gap1: { x: 30 },
  weir1: { x: 33 },
  vine1: { x: 36 },
  // 2. A board held by a crate on its treadle, a lock. The board across the stream just out of the pocket, a mouth over a pipe past it, the vine's hole, then the dry half of the cave.
  lock2: { x: 54 },
  // 3. A plug of ice, a well, a lift. A roofed tunnel at the foot of the cave, the plug in it, and past its mouth a pit in the floor that is the well, and the lift's shaft beside it.
  tunnel3: { x0: 26, x1: 32 },
  plug3: { x: 28, w: 3 },
  well3: { x: 36, w: 6, y: 110, h: 8 },
  lift3: { x: 46, w: 4 },
  // 4. Two dyes and a wheel that wants green. The room's own stream is yellow (so the tower's fourth section carries yellow, and what the ride brings meets it: green from there down), runs
  // east along the floor to a pit with the wheel in it; the water is a small tank in the rock over the cave whose stream falls through a shaft into the same pit; the wheel winds
  // with both and not with one. Each has its valve.
  pit4: { x: 34, w: 4, depth: 9 },
  tankY4: { x0: 33, y0: 60, x1: 38, y1: 63, o: 35 },
  valveY4: { x: 50 },
  // The fountain: a nozzle at the west of a shaft nine wide (the kit wants nine or more) from the fifth cave's floor to this one's, the nozzle at its east end, a pillar two tiles wide against its east side, the whole floor drain; it throws to
  // a head `RISE4` tiles over the floor, 21 tiles under which stands a ledge of grate in a niche in the rock over the pillar's top, out of a dry burn's reach (19.8) from the floor of the cave.
  // 5. Scales whose needle is a door, and a vine to the terrace. The stream of the fifth tank comes out of the pocket to a wall with a doorway shut by a door wired from a pair of scales; a small tank over the
  // right pan, with its own valve, weighs it, and the needle lifts the door; past it the stream runs to the foot of the last vine, which climbs to the terrace.
  tankV5: { x0: 28, y0: 36, x1: 33, y1: 40, o: 32 },
  vine5: { x: 35 },
  scales5: { x: 47, arm: 6 },
  tankP5: { x0: 50, y0: 35, x1: 55, y1: 39, o: 52 },
  valveP5: { x: 58, y: 46 },
  fountain4: { x: 59, x0: 51, x1: 59 },
  board2: { x: 27, y: 134, w: 2, h: 3 },
  mouth2: { x: 30, w: 5 },
  plate2: { x: 41, w: 3 },
  crate2: { x: 44.5 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;
  const parts = { valves: [], first: [], pipes: [], tanks: [], bars: [], more: [] };
  // The groups of the block's plan: each gate's three blocks (a gate is six wide, a block two), which no player sets. The rules' flood sees no `bars`, so a gate is a hole to it and
  // a room's stream falls through it and feeds nothing in the cave; it takes the cells of a plan as shut, so a shut gate is a floor to it and the stream runs out of the pocket's
  // slot to the vessels (planned in half a gate, the flood fell through the other half and the cave was fed by nothing). The flood of the rules then sees nothing fall into the foot,
  // which is why the wheel there has a tank of its own (below).
  const plan = [];
  // And the places the player sets a block, a group each, which come first in the plan (a play reads them by their place in it).
  const sets = [];

  // The terrace, in the sun, with the great tank standing on its ground over the head of the first shelf, and a hole in the ground west of the tank the player drops through.
  cut(2, 2, 61, F[6] - 1);
  const g = A.tankG;
  cut(g.x0 + 1, g.y0 + 1, g.x1 - 1, g.y1 - 1);
  const heldG = tank(g.x0, g.y0, g.x1, g.y1, g.o0, g.o1);
  fill(g.o0, g.y1, g.o1, g.y1, GRATE);
  parts.tanks.push({ kind: 'tank', id: 'tankG', from: 'valveG', ...heldG });
  parts.valves.push({ kind: 'valve', id: 'valveG', x: A.valveG.x * TILE, y: F[6] * TILE - 16, w: 16, h: 16 });

  // The way down into the tower from the terrace is shut until the great valve is thrown (a gate like the others, over the player's side of the shaft: the tank's mouth beside it is grated), or the fifth
  // section of the tower, an annex of the fifth cave, would be a way up to the terrace.
  parts.bars.push({ kind: 'bars', id: 'gate6', flavour: 'gate', from: 'valveG', x: TOWER.head, y: F[6], w: 4, h: 2 });

  // The five sections of the tower, and the cave on each one's floor.
  for (let k = 1; k <= 5; k++) {
    const f = F[k];
    // Room two's tank is taller (three rows into the rock over it): its lock wants more water than the shelves leave of a tank of the plain size.
    const t = { x0: 4, y0: f - (k === 2 ? 30 : k === 3 ? 27 : k === 4 ? 24 : 26), x1: 16, y1: f - 18, o0: 11, o1: 11 };
    cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
    const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
    fill(t.o0, t.y1, t.o1, t.y1, GRATE);
    parts.tanks.push({ kind: 'tank', id: `tank${k}`, from: `valve${k}`, ...held });
    parts.valves.push({ kind: 'valve', id: `valve${k}`, x: (k === 2 ? 38 : k === 3 ? 59 : k === 5 ? 58 : 40) * TILE, y: f * TILE - 16, w: 16, h: 16 });
    // The head: a shaft two wide from the gate above to shelf A's east end.
    cut(TOWER.head, k === 5 ? F[6] : F[k + 1] + 2, TOWER.head + (k === 5 ? 5 : TOWER.wide - 1), f - 18);
    // Shelf A: five tall and eighteen long, a hole at its west end.
    cut(TOWER.x0, f - 17, TOWER.x1 + (k === 5 ? 2 : 0), f - 13);
    cut(TOWER.hole, f - 12, TOWER.hole + TOWER.holeWide - 1, f - 11);
    // Shelf B: the same, running east to the pocket.
    cut(TOWER.x0, f - 10, TOWER.x1 + 2, f - 6);
    cut(TOWER.head, f - 5, TOWER.head + TOWER.wide - 1, f - 4);
    // The pocket, three tall, open on its east to the cave, and the gate that is its floor.
    cut(TOWER.head, f - 3, TOWER.head + TOWER.wide - 1, f - 1);
    cut(TOWER.head, f, TOWER.head + TOWER.wide - 1, f + 1);
    parts.bars.push({ kind: 'bars', id: `gate${k}`, flavour: 'gate', from: 'valveG', x: TOWER.head, y: f, w: TOWER.wide, h: 2 });
    // The pocket's wall to the cave is rock, two tiles thick (the wall of shelf B's end), but for a slot one tile tall at the floor: a shut gate's stream runs out of
    // it onto the cave's floor, and the flood of the rules can follow it (water rising to a slot higher up it cannot); a rider cannot pass a tile, and was carried
    // through a hatch there at the speed of the stream over the open gate (11 of 12 starts with the gate seven wide). A hatch two tiles tall, a tile over shelf B's bed, is
    // the way from the cave into the channel: a player hops up the cave's west wall, through it, and falls into the pocket and, the gate open, the next head.
    cut(TOWER.head + TOWER.wide, f - 1, TOWER.head + TOWER.wide + 1, f - 1);
    fill(TOWER.head + TOWER.wide, f - 8, TOWER.head + TOWER.wide + 1, f - 7, HATCH);
    plan.push([[TOWER.head, f], [TOWER.head + 2, f], [TOWER.head + 4, f]]);
    cut(TOWER.head + TOWER.wide + 2, f - 9, 61, f - 1);
    if (k !== 2) drain(52, 60, f);
  }

  // ---- 1. A gap and a block, a vine. The stream of the first tank, out of the pocket's slot, runs east along the cave's floor to a gap two tiles square over a pit and a drain
  // (twelve's second room): left open the stream falls through it and goes home; a block set in it from inside, the stream runs on over a weir a tile high (what trickles past
  // a gap) to the foot of a vine's shaft, and grows it. The vine's shaft is three wide and drained under all three, as nine's.
  {
    const f = F[1];
    const g = A.gap1;
    cut(g.x, f, g.x + 1, f + 3);
    drain(g.x, g.x + 1, f + 4);
    sets.push([[g.x, f]]);
    parts.bars.push({ kind: 'bars', id: 'weir1', flavour: 'door', from: 'exit', x: A.weir1.x, y: f - 2, w: 1, h: 2 });
    const v = A.vine1.x;
    cut(v - 1, F[2], v + 1, f - 1);
    drain(v - 1, v + 1, f);
    parts.more.push({ kind: 'vine', id: 'vine1', x: v, y: f - 1, height: F[1] - F[2], lean: 'right', need: NEED });
  }

  // ---- 2. A board held by a crate on its treadle. The stream of the second tank comes out of the pocket and runs east over the floor to a wall two tiles wide across the cave, with
  // a doorway three tiles tall at its foot shut by a board (a `bars`, wired from the plate) and a tile of drain in its west face over the doorway, which takes what stands behind
  // the board (the stream goes home); past it the mouth of a pipe, then the hole of the first vine (the shaft is drained at its foot, so what runs past the mouth is a loop).
  // The plate is in the dry half of the cave, east of that hole, with a wall two tiles high at its west end; the crate lies east of it, and is shoved west onto it, flush against the wall.
  {
    const f = F[2];
    const b = A.board2;
    fill(b.x, f - 6, b.x + b.w - 1, f - 1, ROCK);
    cut(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1);
    fill(b.x, f - 4, b.x, f - 4, DRAINPIT);
    parts.bars.push({ kind: 'bars', id: 'board2', flavour: 'door', from: 'plate2', ...b });
    const m = A.mouth2;
    cut(m.x, f, m.x + m.w - 1, f);
    // The lock: a shaft four wide from the third cave's floor to this one's, walled in the cave (a hatch two tiles tall at its foot on the west, rock over it; rock on the east with a tile of
    // drain over the float's line, an overflow the water never reaches), as twelve's. Its pipe: the mouth in the floor past the board, its spout at the lock's foot, pumped by the float.
    const L = A.lock2.x;
    cut(L, F[3], L + 3, f - 1);
    fill(L - 1, f - 9, L - 1, f - 1, ROCK);
    fill(L - 1, f - 2, L - 1, f - 1, HATCH);
    // A second way into the shaft, a hatch two tiles tall higher in the same wall with rock between (no run of hatch up a wall is taller than a player, `DOOR`): a crate shoved east
    // along the floor ends flush against the low hatch and shuts it, and a player who flies in by the upper one stands inside the low hatch and shoves the crate back west (thirteen's way).
    fill(L - 1, f - 5, L - 1, f - 4, HATCH);
    // A ledge a tile wide under it on the cave's side, its top flush with the hatch's sill: a body is fourteen pixels in a gap of sixteen, so it is walked into from a ledge and not flown into.
    fill(L - 2, f - 3, L - 2, f - 3, ROCK);
    // A landing in the shaft under its top: a recess two tiles deep and three tall in its east wall, its floor 24 tiles over the lock's floor. A burn begun afloat climbs about three tiles
    // less than one from a floor (16.8 and not 19.8), and the water stands 11.3 tiles, which left 0.01 of the tank over the third cave's floor with nothing in hand: from the recess the player
    // lands, fills the tank and hops the last four. It is out of a dry burn's reach from every place a body can stand in the cave: the hatch's sill and the ledge are three tiles up, a dry burn
    // from there 22.8, the recess 24 (the upper hatch was five up at first, 24.8, which reaches it dry).
    cut(L + 4, F[3] + 1, L + 5, F[3] + 3);
    fill(L + 4, f - 9, L + 4, f - 1, ROCK);
    fill(L + 4, f - BOX + 2, L + 4, f - BOX + 2, DRAINPIT);
    parts.first.push({ kind: 'float', id: 'float2', x: L, y: f - BOX, w: 4, h: BOX, high: HIGH, low: LOW });
    parts.pipes.push({ kind: 'pipe', id: 'pipe2', mouth: { x: m.x, y: f, w: m.w, h: 1 }, spout: { x: L, y: f - 2, to: 'down' }, path: [{ x: m.x + 2, y: f + 3 }, { x: L, y: f + 3 }, { x: L, y: f - 1 }], pump: 'float2' });
    const pl = A.plate2;
    cut(pl.x, f, pl.x + pl.w - 1, f);
    fill(pl.x - 1, f - 2, pl.x - 1, f - 1, ROCK);
    parts.first.push({ kind: 'treadle', id: 'plate2', x: pl.x, y: f, w: pl.w });
    parts.first.push({ kind: 'crate', id: 'crate2', x: Math.round(A.crate2.x * TILE), y: (f - 1) * TILE });
  }

  // ---- 3. A plug of ice, a well, a lift. The stream of the third tank comes out of the pocket and runs east into a tunnel two tiles tall roofed with rock (the cave over it is shut off
  // for seven tiles: the ember melts all round, so the rock must lie over every column of the plug), where a plug of ice three tiles wide stops it: what stands behind it goes into a tile
  // of drain in the tunnel's roof (the stream goes home). The player melts it from the tunnel's east mouth by walking into it with the jet lit (the gift's lesson; it is the ember's second
  // plug and its first use is safe and alone: `eleven`'s). Past the mouth the stream runs into a pit in the floor that is the well (within the flood's reach of column 17), and the well wires a lift in a
  // shaft beside it up to the fourth cave: the lift rises as far as the well is full, and a burn takes the rider the rest.
  {
    const f = F[3];
    const t3 = A.tunnel3;
    fill(t3.x0, f - 9, t3.x1, f - 3, ROCK);
    cut(t3.x0 - 1, f - 2, t3.x1, f - 1);
    fill(t3.x0 + 1, f - 3, t3.x0 + 1, f - 3, DRAINPIT);
    parts.more.push({ kind: 'ice', id: 'plug3', x: A.plug3.x, y: f - 2, w: A.plug3.w, h: 2, ember: true });
    const w = A.well3;
    cut(w.x, f, w.x + w.w - 1, w.y + w.h - 1);
    drain(w.x + w.w + 1, w.x + w.w + 3, f);
    parts.more.push({ kind: 'well', id: 'well3', x: w.x, y: w.y, w: w.w, h: w.h });
    const l = A.lift3;
    cut(l.x, F[4], l.x + l.w - 1, f - 1);
    // The top of the lift's shaft, in the fourth cave's floor, is a row of hatch: it passes the rider and holds water. The spray of the fourth room's fountain fell down this shaft into the third cave and on into the
    // second room's lock, which is full and keeps what falls into it; half an hour on the fountain lifted nobody (the header has the count).
    fill(l.x, F[4], l.x + l.w - 1, F[4], HATCH);
    parts.more.push({ kind: 'lift', id: 'lift3', from: 'well3', x: l.x, y: f, w: l.w, travel: (f - F[4]) * TILE });
  }

  // ---- 4. Two dyes and a wheel that wants green. The stream of the fourth tank is water and comes out of the pocket and runs east to a pit with the wheel that wants green in it; the yellow is a
  // small tank (a few hundred) in the rock over the cave, its stream falling down a shaft into the same pit; with water alone or yellow alone the wheel stands, and with both it winds (green).
  {
    const f = F[4];
    const q = A.pit4;
    cut(q.x, f, q.x + q.w - 1, f + q.depth - 1);
    drain(q.x, q.x + q.w - 1, f + q.depth);
    const wt = A.tankY4;
    cut(wt.x0 + 1, wt.y0 + 1, wt.x1 - 1, wt.y1 - 1);
    const heldW = tank(wt.x0, wt.y0, wt.x1, wt.y1, wt.o, wt.o);
    fill(wt.o, wt.y1, wt.o, wt.y1, GRATE);
    cut(wt.o, wt.y1 + 1, wt.o, f - 10);
    parts.tanks.push({ kind: 'tank', id: 'tankY4', from: 'valveY4', liquid: 'yellow', ...heldW });
    parts.valves.push({ kind: 'valve', id: 'valveY4', x: A.valveY4.x * TILE, y: f * TILE - 16, w: 16, h: 16 });
    // The fountain, wired from the wheel that wants green: a shaft nine tiles wide from the fifth cave's floor, the whole floor of the cave under it drain, the pillar against the nozzle's west side up to
    // the ledge (a niche in the rock, its floor grate so that the spray falls through, a tile under the feet at the head), and a shaft two wide from the niche up to the fifth cave.
    const fo = A.fountain4;
    const top = f - RISE4 + 1;
    // The shaft is roofed two tiles under the fifth cave's floor (the column's head is 22 tiles up and the roof 26): a body that comes up out of the chamber's shaft lands on the floor beside it and not
    // in a hole nine wide.
    cut(fo.x0, F[5] + 2, fo.x1, f - 1);
    fill(fo.x + 1, top, fo.x + 2, f - 1, ROCK);
    // The drain runs one tile west of the shaft, over the rock between it and the lift's shaft (tiles 46 to 49): the spray that runs west along the floor fell down that hole into the third cave and its lock, which keeps
    // it (1,065 of the fountain's particles lay in the lock at three minutes, and the column thinned from about 265 in its box to 91: the player who came late to it was not carried, in four plays).
    drain(fo.x0 - 1, fo.x1, f);
    // The ledge: the pillar's top, with a niche over it and east of it (a chamber four tiles tall, its floor drain so that the spray falls through) behind a hatch two tiles tall in its west wall: the head of
    // the column is a tile over the ledge, the hatch holds the water and passes the player, and the chamber is dry, since a burn begun in the spray of the column's head climbed 5 tiles on a full tank (traced:
    // the tank went in 1.28 s); the shaft two wide from the chamber up to the fifth cave.
    cut(fo.x + 1, top - 4, fo.x + 3, top - 1);
    fill(fo.x + 1, top - 4, fo.x + 1, top - 3, ROCK);
    fill(fo.x + 1, top - 2, fo.x + 1, top - 1, HATCH);
    drain(fo.x + 1, fo.x + 3, top);
    cut(fo.x + 2, F[5], fo.x + 3, top - 5);
    parts.more.push({ kind: 'fountain', id: 'fountain4', from: 'wheel4', x: fo.x, y: f, rise: RISE4 });
    parts.more.push({ kind: 'wheel', id: 'wheel4', cx: (q.x + 2) * TILE, cy: (f + 3) * TILE, r: 14, zone: { x: q.x, y: f + 1, w: q.w, h: q.depth - 2 }, need: 300, wants: 'green' });
  }

  // ---- 5. Scales whose needle opens a tank, and a vine to the terrace. The stream of the fifth tank runs out of the pocket into a drain (it goes home); the small tank over the right pan, with its own valve,
  // weighs it: the left pan leaks, the right is heavy, and the needle rises as the right pan fills. A tank wired from the scales opens at a full tilt (a tank opens at a signal of one) and its stream falls on the floor
  // three tiles from the foot of the last vine and runs to it, and the vine climbs to the terrace. (A door wired from the needle was first: it is as far open as the tilt, so a level pair left it half open and the
  // stream through it grew the vine 19 tiles in 30 s.)
  {
    const f = F[5];
    drain(26, 29, f);
    parts.bars.push({ kind: 'bars', id: 'weir5', flavour: 'door', from: 'exit', x: 30, y: f - 2, w: 1, h: 2 });
    const v = A.vine5.x;
    cut(v - 1, F[6], v + 1, f - 1);
    drain(v - 1, v + 1, f);
    parts.more.push({ kind: 'vine', id: 'vine5', x: v, y: f - 1, height: F[5] - F[6], lean: 'right', need: NEED });
    const sc = A.scales5;
    parts.first.push({ kind: 'scales', id: 'scales5', x: sc.x, y: f - 9, arm: sc.arm, pan: { w: 4, h: 2 }, travel: 1, need: 150, leak: 'left', heavy: 'right' });
    const tv = A.tankV5;
    cut(tv.x0 + 1, tv.y0 + 1, tv.x1 - 1, tv.y1 - 1);
    const heldV = tank(tv.x0, tv.y0, tv.x1, tv.y1, tv.o, tv.o);
    fill(tv.o, tv.y1, tv.o, tv.y1, GRATE);
    cut(tv.o, tv.y1 + 1, tv.o, f - 10);
    parts.tanks.push({ kind: 'tank', id: 'tankV5', from: 'scales5', ...heldV });
    const tp = A.tankP5;
    cut(tp.x0 + 1, tp.y0 + 1, tp.x1 - 1, tp.y1 - 1);
    const heldP = tank(tp.x0, tp.y0, tp.x1, tp.y1, tp.o, tp.o);
    fill(tp.o, tp.y1, tp.o, tp.y1, GRATE);
    cut(tp.o, tp.y1 + 1, tp.o, f - 10);
    parts.tanks.push({ kind: 'tank', id: 'tankP5', from: 'valveP5', ...heldP });
    // The pan's valve is up the wall, six tiles over the floor, flown into: the walk to the stream's valve and the burn out of the fountain's chamber do not touch it.
    parts.valves.push({ kind: 'valve', id: 'valveP5', x: A.valveP5.x * TILE, y: A.valveP5.y * TILE, w: 16, h: 16 });
  }

  // ---- The third secret: a chamber in the tower's west wall off shelf A of section four, its way in a hatch two tiles tall at the west end of that shelf, under the chamber's roof, and the golden gem at its
  // foot, 70 pixels from the hatch (the magnet reaches 44) and behind rock from the shelf. Found by a player who walks the tower before the valve (the cave's hatch, shelf B, up through the hole) or rides it after.
  {
    const f = F[4];
    cut(2, f - 17, 4, f - 6);
    fill(5, f - 17, 5, f - 16, HATCH);
    parts.more.push({ kind: 'falsewall', id: 'secret', x: 5, y: f - 17, w: 1, h: 2 });
  }

  // The fifth cave is a column wider than the others, so that the shaft two wide from the fountain's chamber (columns 61 and 62) comes up into it whole.
  cut(62, F[5] - 9, 62, F[5] - 1);

  // The foot: the chamber under the first gate, the wheel the stream falls through, a drain under it, and the door the wheel winds over the exit.
  const ft = A.foot;
  cut(2, ft.top, 28, ft.floor - 1);
  cut(TOWER.head, F[1] + 2, TOWER.head + TOWER.wide - 1, ft.top);
  const wf = A.wheelF;
  drain(wf.zone.x - 1, wf.zone.x + wf.zone.w, ft.floor);
  parts.more.push({ kind: 'wheel', id: 'wheelF', cx: wf.cx * TILE, cy: wf.cy * TILE, r: 14, zone: { ...wf.zone }, need: 50 });
  cut(29, A.doorF.y, 31, ft.floor - 1);
  cut(32, ft.floor - 5, 40, ft.floor - 1);
  parts.bars.push({ kind: 'bars', id: 'doorF', flavour: 'door', from: 'wheelF', ...A.doorF });
  // The tank over the foot's wheel, in the rock under the first gate: wired from the door the wheel winds, so that it pours only once the wheel is wound, and then what is left
  // on the wheel's drain. It is here for the rules: their flood sees every gate a hole and every gate planned shut, and the wheel must be fed by a source the flood sees.
  const tf = { x0: 11, y0: 162, x1: 16, y1: 166, o0: 13, o1: 14 };
  cut(tf.x0 + 1, tf.y0 + 1, tf.x1 - 1, tf.y1 - 1);
  const heldF = tank(tf.x0, tf.y0, tf.x1, tf.y1, tf.o0, tf.o1);
  parts.more.push({ kind: 'tank', id: 'tankF', from: 'doorF', ...heldF });
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: ft.floor * TILE - 40, w: 24, h: 40 };

  // The keel, on its plinth on the terrace by the great valve, with its lesson on the wall behind it.
  const keel = { kind: 'upgrade', id: 'keel', gift: 'keel', x: (A.plinth.x + 0.5) * TILE, y: F[6] * TILE - 14 };
  // Each gem's stage is the first of the stages below at which it is meant to be reachable (the gems of the rooms not yet built are not here).
  const gems = [
    [46, F[1] - 3, 0],
    [54, F[1] - 3, 0],
    [46, F[2] - 3, 1],
    [51, F[3] - 3, 2],
    [60, F[3] - 5, 2],
    [42, F[4] - 3, 3],
    [47, F[4] - 6, 3],
    [32, F[5] - 3, 4],
    [59, F[5] - 3, 4],
    [40, F[6] - 3, 5],
    [44, F[6] - 3, 5],
    [57, F[6] - 3, 5],
    [3, F[4] - 7.5, 3, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x: x * TILE, y: y * TILE, ...(gold ? { gold } : {}), stage }));
  // Three sprouts, each where water runs in the ordinary course: on the first cave's floor where the stream comes out of the pocket, on the second's behind the board, and on the fourth's before the pit.
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(28, F[1]), ground(27, F[2]), ground(29, F[4])].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  const murals = [
    { kind: 'mural', id: 'mural-keel', x: 52 * TILE, y: 6 * TILE, show: 'keel' },
    { kind: 'mural', id: 'mural-valve', x: 42 * TILE, y: (F[1] - 8) * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-mix', x: 30 * TILE, y: (F[4] - 8) * TILE, show: 'mix', until: 'wheel4' },
    { kind: 'mural', id: 'mural-crate', x: 30 * TILE, y: (F[2] - 8) * TILE, show: 'crate', until: 'plate2' },
    { kind: 'mural', id: 'mural-treadle', x: 44 * TILE, y: (F[2] - 8) * TILE, show: 'treadle', until: 'plate2' },
    { kind: 'mural', id: 'mural-plug', x: 33 * TILE, y: (F[1] - 8) * TILE, show: 'plug', until: 'vine1' },
    // The tower is the way down, after the valve: the keel's lesson at each cave's hatch.
    ...[1, 2, 3, 4, 5].map((k) => ({ kind: 'mural', id: `mural-down${k}`, x: (k === 2 ? 26 : 27) * TILE, y: (F[k] - 8) * TILE, show: 'keel' })),
    // And in the tower itself, on the back wall of each shelf A and shelf B: the way is down, with the stream, and nothing pressed (the user burnt up at gate five four times from shelf A of the fourth section,
    // 2026-11-28, in a tower that had no picture in it).
    ...[1, 2, 3, 4, 5].flatMap((k) => [
      { kind: 'mural', id: `mural-tower-a${k}`, x: 10 * TILE, y: (F[k] - 16) * TILE, show: 'tower' },
      { kind: 'mural', id: `mural-tower-b${k}`, x: 10 * TILE, y: (F[k] - 9) * TILE, show: 'tower' },
    ]),
  ];
  const lamps = [[10, 8], [30, 8], [56, 8], [28, 160], [50, 160], [12, 172], [36, 172], [30, 132], [46, 132], [60, 132]].map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 44 * TILE, y: F[1] * TILE - T.playerH },
    parts: [...parts.valves, ...parts.first, ...parts.pipes, ...parts.bars, ...parts.tanks, ...parts.more, { kind: 'block', id: 'blocks', count: 3, plan: [...sets, ...plan] }, keel, ...sprouts, ...gems.map(({ stage, ...m }) => m), exit, ...murals, ...lamps],
    assumes: ['twin', 'magnet', 'ember'],
    stages: stages(gems),
    // The splits are where a room is begun (its valve, on the landing) and the terrace's great valve, which begins the ride. The medals are the play's clock (680.8 to 712.5 s in six whole plays at four times speed,
    // 689.0 and 697.5 at real speed, 2026-11-28) at the proportions of fifteen's (0.96, 1.44 and 1.91 of the play): which no person has played against.
    medals: [
      { name: 'gold', time: 670 },
      { name: 'silver', time: 1000 },
      { name: 'bronze', time: 1350 },
    ],
    splits: [
      { event: 'valve', id: 'valve2', say: 'TWO' },
      { event: 'valve', id: 'valve3', say: 'THREE' },
      { event: 'valve', id: 'valve4', say: 'FOUR' },
      { event: 'valve', id: 'valve5', say: 'FIVE' },
      { event: 'valve', id: 'valveG', say: 'TERRACE' },
      { event: 'win', id: 'exit', say: 'EXIT' },
    ],
    sky: [{ x: 2, y: 2, w: 60, h: F[6] - 2 }],
    // Where the view of the ending comes to rest (tiles): the climb that follows the exit ends with the view centred here, over the tower's head and the great tank (the level is 512 pixels wide and the view 480, so the view rests at the east edge, the great valve at x 40 at the edge of the list's column).
    curtain: { x: 36, y: 17 },
  };
}

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n && !m.gold).map((m) => m.id);
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  const cave = (k, say) => ({ say, rest: box(25, F[k] - 9, 62, F[k]) });
  // A section of the tower is an annex of its cave until the great valve is thrown: shelf B by the hatch, shelf A by its hole, the head up to the underside of the gate above.
  const tower = (k, say) => ({ say, rest: box(5, F[k] - 26, 25, F[k] + 1) });
  const c = [null, 1, 2, 3, 4, 5].map((k, i) => (k ? cave(k, ['', 'the first cave', 'the second cave', 'the third cave', 'the fourth cave', 'the fifth cave'][i]) : null));
  const t = [null, 1, 2, 3, 4, 5].map((k, i) => (k ? tower(k, ['', "the first section of the tower", 'the second section of the tower', 'the third section of the tower', 'the fourth section of the tower', 'the fifth section of the tower'][i]) : null));
  const terrace = { say: 'the terrace', rest: box(2, 3, 61, F[6]) };
  const foot = { say: 'the foot', rest: box(2, 167, 29, 177) };
  const alcove = { say: 'the exit', rest: box(32, 172, 41, 177) };
  const W1 = ['valve1', 'tank1', 'vine1'];
  const W2 = [...W1, 'valve2', 'tank2', 'plate2', 'pipe2', 'float2'];
  const W3 = [...W2, 'valve3', 'tank3', 'plug3', 'well3', 'lift3'];
  const W4 = [...W3, 'valve4', 'tank4', 'valveY4', 'tankY4', 'wheel4', 'fountain4'];
  const W5 = [...W4, 'valve5', 'tank5', 'valveP5', 'tankP5', 'scales5', 'tankV5', 'vine5'];
  // The great valve as thrown (a valve has no `work` for the proof): open, and its out 1, which the gates and the tank read.
  const GREAT = { valveG: { open: true, out: 1, spin: 1 } };
  const G = ['valveG', 'tankG', 'gate1', 'gate2', 'gate3', 'gate4', 'gate5', 'gate6', 'wheelF', 'tankF', 'doorF'];
  const chamber = { say: 'the chamber in the tower wall', rest: box(2, F[4] - 17, 5, F[4] - 5) };
  return [
    { name: 'start', worked: [], reach: ['valve1', c[1], t[1], ...at(0)], not: [c[2], t[2], c[3], t[3], c[4], t[4], c[5], t[5], terrace, foot, alcove, 'exit', ...later(0)] },
    { name: 'the first vine grown', worked: W1, reach: [c[2], 'valve2', ...at(1)], not: [c[3], t[3], c[4], t[4], c[5], t[5], terrace, foot, alcove, 'exit', ...later(1)] },
    { name: 'the second lock filled', worked: W2, reach: [c[3], 'valve3', ...at(2)], not: [c[4], t[4], c[5], t[5], terrace, foot, alcove, 'exit', ...later(2)] },
    { name: 'the third lift raised', hint: [{ id: 'valve3' }, { id: 'plug3' }, { id: 'well3', share: 0.25 }], worked: W3, reach: [c[4], 'valve4', ...at(3)], not: [c[5], t[5], terrace, foot, alcove, 'exit', ...later(3)] },
    { name: 'the fountain on', hint: [{ id: 'valve4' }, { id: 'valveY4' }, { id: 'fountain4' }, { id: 'wheel4' }], worked: W4, reach: [c[5], 'valve5', ...at(4)], not: [terrace, foot, alcove, 'exit', ...later(4)] },
    { name: 'the needle up', worked: W5, reach: [terrace, 'valveG', ...at(5)], not: [foot, alcove, 'exit', ...later(5)] },
    { name: 'the golden gem', aside: true, worked: W3, reach: [chamber, ...gold], not: [] },
    { name: 'the great valve thrown', worked: [...W5, ...G], put: GREAT, from: { x: 42 * TILE, y: F[6] * TILE - T.playerH }, reach: [foot, alcove, 'exit'], not: [] },
    // A fall from the terrace down the vine's hole lands at the vine's foot, which stands (a vine never shrinks): the climb back is there. And the great tank is open at the top: a player who comes down into it, full or
    // emptied, burns out over a wall (72 pixels over its floor, a held burn climbs 158).
    { name: "from the vine's foot", worked: W5, from: { x: AT.vine5.x * TILE + 12, y: F[5] * TILE - T.playerH }, reach: [terrace, 'valveG'], not: [] },
    { name: 'from the great tank', worked: W5, from: { x: 26 * TILE, y: AT.tankG.y1 * TILE - T.playerH }, reach: [terrace, 'valveG'], not: [] },
    { name: 'from the great tank emptied', worked: [...W5, ...G], put: GREAT, from: { x: 26 * TILE, y: AT.tankG.y1 * TILE - T.playerH }, reach: [terrace, foot, 'exit'], not: [] },
    ...[1, 2, 3, 4, 5].map((k) => ({ name: `from the ${['', 'first', 'second', 'third', 'fourth', 'fifth'][k]} cave`, worked: G, put: GREAT, from: { x: [0, 44, 46, 50, 42, 56][k] * TILE, y: F[k] * TILE - T.playerH }, reach: [foot, alcove, 'exit'], not: [] })),
  ];
}

export default { id: 'seventeen', name: 'Sluice', build };
