// Level fifteen, Junction: a hub, and the first wide level since five (180 tiles across and 64 down). It assumes the twin burner, the magnet and the ember, and
// the player holds four blocks. Content only, as the levels before it are: its tiles, its parts in the order the game steps them, and the `stages` that
// tools/reach.mjs proves.
//
// The start is on the floor of a pump hall in the middle third. The exit is at the east end of the gallery over the hall, behind three gates in a row, each
// a door of `bars` in a wall across the passage, wired from the last part of one wing. The wings are wholly their own, and may be done in any order:
//
//   the hall       a valve opens a tank in the rock at the west, whose stream turns a wheel, which lifts a lift (26 tiles, more than a held burn climbs) to the
//                  gallery. A baffle hangs from the gallery's floor to the east of the lift, so that the east of the hall (the lock's hole, the raft's chimney)
//                  is reached only along its floor
//   the cold wing  (west, gate one) three rooms. The gallery's west door opens on a chamber, and a corridor roofed with rock whose plug of ice is cut with the
//                  ember; past it a shaft down to the stores, and, past the shaft, a hatch and the false wall's nook with the golden gem. The stores' room has a store
//                  of yellow and a store of water, each frozen in a bowl in its floor: burnt through, the water falls down a chute onto a wheel that wants green, the
//                  yellow falls through a grate down a shaft onto a slab with a gap in it, and goes nowhere but down a drain until a block is set in the gap from the
//                  room below, which sends it through a slot along a tunnel to a hole beside the water's chute. The green winds the wheel, and the wheel is gate one's
//   the weighing   (east, gate two) three rooms. The hall's east door opens on a closet; past a hatch the strip is a trough with a plate in it, a grate wall and a
//                  drain: a tank pours down a shaft onto a gap in a slab over the drain, which a block sends along a tunnel to a hole over the trough, which floods and
//                  floats the crate over a sill onto the plate. The plate holds two things open: the trapdoor in the closet's floor, and a board across the stream of
//                  the last room's tank. Under it a chamber of scales, a slab of ice in the left pan weighed against water in the right, whose needle is a door once
//                  the slab is burnt; and past that door a pair of scales whose right pan is under the board, whose needle is gate two
//   the cistern    (under the hall, gate three) a lock filled to a float's line by a pipe from a tank, which the player floats up out of, into the hall; and a tide:
//                  a tank pours into a basin whose floor is a door wired from a float that calls 'drain', and what falls through it is piped to the head of a raft's
//                  chimney in the hall, which the tide fills a step at a time, the raft carrying the player to a ledge 21 tiles over the floor, and the lever on it,
//                  which is gate three's
//
// Where it is not what plans/fifteen-sixteen.md drew, and why:
//   - The weighing wing and the cistern are entered from the hall's floor and not from the gallery: the gallery's only ways are the cold wing's door and the passage to
//     the exit (the hall's lift is the way up and a lift rises to a player over its hole, so the way down is a step out over its east edge, `tools/plays/fifteen.mjs`).
//     The cistern is entered by a dry stair shaft (a shelf half way) and its lock opens into the hall too: a lock whose top is a hole in a floor is a trap to the proof, which
//     cannot fill it, and a way down that a dry player cannot climb out of is one the level may not have. So the lock is a way out, not the only one.
//   - The cold wing has a block in a gap and a wheel that needs 450 (the plan's; it needed 200 until 2026-12-01, when the tunnel's mouth was mended: see below). Its third
//     room is the pit, a hall six tiles tall under the stores.
//   - The second secret is a room of four plain gems over the weighing closet (a false wall, "secret2", its way in a shaft two tiles wide up from the closet's ceiling under a hatch),
//     in the aside stage 'the hidden room'; the plan's vine from the cistern's overflow is not built (the lock never overflows: the float shuts its pipe at 0.92 of its box), and no
//     route for the quick is built either: a vine behind a valve in a false wall wants a tank, a vine and a valve more than this round had room for.
//   - The raft's deck is two tiles wide in a chimney four wide (the proof floats up beside it), at rest flush with the hall's floor (a deck four pixels over it put the head of a
//     player walking through under the hatch's lintel); the chimney is walked through by its two hatches, so a player coming out of the weighing wing walks through water
//     once the tide has filled it, and the way back west from the ledge is over the chimney's open top in the two rows under the gallery's floor.
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-11-24 (another builder's plays on the same GPU), for the next wide level:
//   - Particles, sources and sensors: 14,604 of 20,000 laid, 11 sources of 16, 19 sensors of 32 (the player's three among them); by wing: the hall's tank 1,488, the cold wing 1,024
//     (two stores of frozen dye, 512 each), the weighing wing 4,916 (the trough's tank 3,458, the slab 256, the pool 242, the last tank 960), the cistern 7,176 (the lock's tank
//     3,120, the tide's 4,056). The proof of the level takes 28 s by the wall (`node tools/reach.mjs --level fifteen`, 11 stages).
//   - Any order is proved, not assumed: each wing is a stage worked alone (the cold wing with the hall's lift, the weighing wing alone, the cistern alone) whose `not` lists
//     the other wings' rooms, and a stage for each pair and for all three, so a door one wing opened for another would fail one of them. Three gates in a row are three walls with
//     a doorway two tiles tall each, the needle of a pair of scales being a door that passes at 0.85 and not a gate five tiles tall (a level pair, 0.5, left that half open).
//   - The cold wing's dyes: a store of yellow in a bowl in a floor over a shaft, a slab with a gap in it and a tunnel to a hole (level eleven's third room) beside a chute from a store of
//     water over a wheel that wants green. A wall across the pit between the gap's landing and the zone, with a hatch two tiles tall at its foot, keeps a player's flying about from
//     throwing yellow across, and the floor under the hole is a drain from the hole's foot east. The dyes mix on the rock under the chute. What the tunnel's mouth is, and why, is
//     the next entry: as first built (a mouth four tiles tall with a sill a tile high, and a wheel that needed 200) the yellow leaked with the block short.
//   - The weighing wing's trough is level thirteen's third room turned about (a tank 24 wide, a mouth one tile wide over a gap in a slab, a tunnel with two weirs and a hanging tile, a
//     sill a tile high, a grate wall, a plate flush with it, a drain behind it), built at the hall's floor so that it has 13 rows of strip under the slab: with the block short the crate
//     stayed at 1100.0 and the plate and the trapdoor shut for 180 seconds (the play's hold, begun alone); with the block set from the top of the grate wall the crate crossed the sill
//     6 seconds on and came to rest on the plate (1165.0, the plate 264 to 280 mirrored to 145 to 146), and stayed there when the block was taken back, which opens the trapdoor in the
//     closet's floor and a board across the last room's tank at once. Three of three starts, and the play's three wins.
//   - The scales: a slab of 8 tiles of wet ice in the left pan against a pool of 242 in the right (level eleven's measured pair) needs a `need` of 130 here and not 200, since a burn from
//     one place leaves 21 to 24 cells of the slab (86 particles of ice in the pan) and the needle read 0.80 of a door that passes at 0.875 from a need of 200; at 130 it reads 0.96 to
//     1.00 within seconds and 0.44 for 180 seconds with the slab whole. The last room's far pan, a tank over a shaft with a board across it, is level at 0.50 for 188 seconds with the
//     board shut (the crate off its plate) and tips to 1.00 in under five seconds with it open.
//   - The cistern is level twelve's room one and room five with the lock short: the lock fills to 0.90 of its float's box in 5.6 s from the valve, and the tide (a tank 13 by 10 over a basin
//     6 by 6 whose floor is a door of two tiles, piped to the head of the chimney) turned three times in the first five seconds, laid 2,940 of its 4,056 in the chimney (the raft at 1.00
//     at 16.4 s after the valve in the play, it being the player's walk from the valve to the lock that is the time) and left 1,010 in the basin under its line and about 100 on the floors:
//     so the raft is at its top by the time the player is in the hall, and the chimney's water (not the deck) is what carries them up to the ledge: a held burn from the water's surface
//     lifts them over the chimney's east wall. A ledge a player is to come to by the raft only must be 21 or more tiles over any place a body can stand (22 here, row 14 over the
//     hall's floor at 36), with its lever's box (two tiles) 3.6 pixels beyond the head of a held burn from the floor: a lever three tiles over a ledge was touched from the hall's floor
//     by the head, and a gem there was drawn out through the gallery's floor by the magnet.
//   - A player's own height (by the numbers, not seen): a deck four pixels over the floor would put a walker under a lintel two tiles tall (14 pixels and four are 18 of 16); a hatch is two tiles tall and a doorway through
//     it three; the pilot's hovering flight to a point 138 pixels over the floor does not arrive where a held burn does (the burn of 158.4 climbs 146 to the gallery's corridor, and the
//     18 tiles from the stores' room to it leave 14 pixels of tank to move sideways with, so a plinth of three tiles under the shaft is the way up, as the play's drive has it).
//   - Held for 180 seconds with one thing short (`FIFTEEN_HOLD=180 FIFTEEN_HOLD_ONLY=1 node tools/play.mjs --gpu --level fifteen --speed 4 --from "<stage>"`, begun alone from a
//     kept state): the cold wing with the block short (above), the weighing wing's trough with the block short (the crate 1100.0, plate 0, trapdoor 0), the chamber of scales with the
//     slab unburnt (the needle 0.44, the slab 128 of 128), the last room with the crate off the plate (0.50 for 188 s, in a probe of the real level). The cistern has no
//     block: nothing opens with its valves shut, which is not a hold.
//
// The cold wing's leak, FOUND 2026-11-24, ACCEPTED THEN BY THE USER, AND MENDED 2026-12-01 (the user: "Find out why level fifteen's wheel doesn't get enough yellow water and fix that
// problem."; what was found is the other way about, the wheel got yellow it should not have). As first built the tunnel's mouth was four tiles tall with a sill a tile high, and the
// wheel needed 200. Ten minutes with both stores burnt and the block short then read 0.035 for 510 s and 1.0 at about 540 s with the player in the pit, and the play's thirty seconds
// of the block short read the wheel at nought in most plays and at 0.16 to 0.67 in others (19 plays on record: 0.67, 0.39, 0.24, 0.23, 0.22, 0.16, and thirteen under a tenth).
// Each figure below is of the GPU at speed 4 on 2026-12-01; "through" is the wheel's own sum with its need made huge in the page, which is the water's whole fall through its zone
// times the share of what is in the zone that is green, so that five green particles among fifty in the zone count as a tenth of the water's stream for as long as they are there:
//   - Why it leaked. With the gap open the yellow falls down the shaft past the tunnel's mouth and sprays into it, about three particles a second: 13 lay in the tunnel 5 s after the
//     stores went, 61 at 20 s and about 100 from 35 s on, which is the tunnel's floor one particle deep. The sill did not keep them out; it kept them in. Whatever came after that
//     went down the hole in spurts (15, 33, 47 at a time), fell through the wheel's zone into the water's spray and was green: through 113 at 120 s in one count and 221 at 150 s in
//     another (nothing before 48 s), with nobody in the pit and the stores melted whole by the tool. So a wheel that needed 200 was wound in two and a half to three and a half
//     minutes, and the thirty seconds of the play's hold ended about when the first spurt came, which is why it read nought or a quarter to two thirds. In the play as it was: 41 in
//     the tunnel when the hold began, 102 at its end. And with the wheel at 450 and the old mouth, the play's hold read 90 in the tunnel at 30 s and the wheel 0.862 at 180 s.
//   - The wheel was never short of yellow with the block set: through 1,936 in 60 s (32 a second) with nobody in the pit, and the play wound a need of 200 in 2.4 to 9.3 s (20 plays).
//   - What was tried, each with no block for ten minutes and with the block set at once, nobody in the pit. A lintel of two tiles over the sill, the slot above it: the tunnel still
//     filled (100 by 90 to 180 s) and through was 2.7 at 180 s, 108 at 360 s and 177 at 600 s; the block 34 a second. A lintel of three tiles and no sill, the slot at the slab's top:
//     through 0.0 at 600 s (the tunnel 17 at 30 s, 60 at 180 s, 90 to 98 from 540 s), and the block 68 a second (2,713 in 40 s), every particle of it green, since the shaft need
//     stand only one row to feed a slot at its foot. The same two tiles long: 0.0 at 600 s and the block 32 a second. The lintel a tile further in, a pocket before it: 285 at
//     180 s and 512 at 600 s, worse than as first built, the pocket's floor taking the spray and the slot passing it.
//   - What stands there now: the lintel of three tiles at the mouth itself (x 47, rows 34 to 36) and the slot at the slab's top, no sill; a grate in the bowl's floor and a grate over
//     the gap; and a wheel that needs 450. The grates are for the block: with a slot one tile tall a block set a row over the gap shuts the slot and stands the yellow in its bowl
//     (with the old mouth a block anywhere in the shaft's lower four rows worked), so the shaft is shut to the player at both ends, a body that flies up into the gap is stopped by
//     the grate with its middle where the block's is, and the burnt store sets the player down on the grate in the bowl and not in the pit. A block set a tile under the slab does
//     nothing, as before.
//   - What it reads now, in the play (the player burning the stores and standing in the pit): 20 to 33 of the yellow in the tunnel after thirty seconds (5 plays), the wheel 0 at
//     thirty seconds (5 of 5), 0.000 at 180 s and 0.000 at 600 s (one hold each); the block set, the wheel wound 12.0 to 15.4 s on (5 plays; through 1,034 to 1,211 in the thirty
//     seconds after the block in three traced plays, 35 to 40 a second). With the old mouth put back the play's two checks of the hold fail (90 in the tunnel, the wheel 0.862).
//   - An hour with no block, nobody in the pit and the stores melted whole by the tool: through 0.0 at five and ten minutes, 3.3 at fifteen and twenty, 5.8, 12.3, 20.2, 24.9,
//     24.9, 26.7, 31.7 and 36.9 at the hour, a twelfth of the need; the tunnel held 57 at five minutes and 81 to 103 from ten, and 508 of the yellow's 512 were still going round
//     at the hour. A block set ten minutes late: through 4,782 in the next 59 s. So the leak is not closed, it is a particle's worth of green a minute, and a wheel that sums
//     will be wound by it in the end: half a day at this rate, which was counted for an hour and no longer. With a player flying about in the pit it was not counted past ten minutes.
//
// Medals are from the play (tools/plays/fifteen.mjs, GPU, 2026-11-24): ten runs at speed 4, after the play's flights were mended, won in 317.0 to 321.9 seconds with every gem (28) and the
// golden one and every sprout in flower, each waiting thirty seconds four times to see that nothing opens; gold is 305, a little under the least, silver 460 and bronze 610. No person has played against them.
// With the cold wing mended (2026-12-01: the player no longer falls to the pit with the yellow, and the wheel takes 12 to 15 seconds where it took 2 to 9) four plays won in 309.7 to 321.4 seconds, and the medals stand.
import { sheet, maskOf, TILE, ROCK, GLASS, GRATE, HATCH, DRAINPIT, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a shaft over a slab and of the tunnel beside it, as levels six, eight, eleven and thirteen have them.
const SHAFT = 6;
const GUTTER = 4;
const WEIR_GAP = 1;
const BOX = 21;
const HIGH = 0.9;
const LOW = 0.25;

// The floors: the gallery's, the hall's, and the cistern's.
export const G = 10;
export const H = 36;
export const K = 59;

export const AT = {
  // The hall.
  start: { x: 80 },
  valveH: { x: 78 },
  tankH: { x0: 66, y0: 13, x1: 75, y1: 20, o0: 70, o1: 72 },
  zoneH: { x: 70, y: 22, w: 3, h: 4 },
  drainH: 28,
  lift: { x: 87, w: 6 },
  baffle: { x0: 95, x1: 97, y1: 32 },
  stairs: { x0: 82, x1: 85, shelf: 84, top: 47 },
  // The gallery, and its passage east: three doorways, each in a wall two tiles thick.
  gates: [98, 103, 108],
  exit: { x: 110 },
  // The cold wing: the chamber, the corridor with its plug, the shaft down, the nook.
  c1: { x0: 40, x1: 61, y0: 4, y1: 9 },
  plug: { x: 33, y: 8, w: 3, h: 2 },
  drop: { x0: 24, x1: 27 },
  nook: { x0: 8, x1: 21, y0: 6, y1: 9, hatch: 22 },
  // The stores' room (floor C2), the bowls, the gutter and the pit.
  C2: 28,
  C3: 46,
  gx: 48,
  hx: 36,
  chuteW: { x: 33 },
  up: { x0: 56, x1: 60 },
  // The weighing wing (the mirror of level thirteen's third room, about x 89.5), the chamber of scales, the last room.
  M: 179,
  wa: { closet: [118, 129], hatch: 130, strip: [131, 151], gap: 149, plate: 145, sill: 142, grate: 147, drain: [148, 151], hole: 135, door: 122, valve: 121 },
  wb: { x0: 118, x1: 151, y0: 40, floor: 55, pivot: { x: 136, y: 43 }, door: { x: 152, y: 53 } },
  wc: { x0: 156, x1: 176, y0: 44, floor: 59 },
  // The cistern: the lock, the plain tank, the tide.
  lock: 99,
  tank1: { x0: 86, y0: 38, x1: 97, y1: 49, o0: 90, o1: 91 },
  valve1: { x: 94 },
  tide: { x0: 66, y0: 38, x1: 80, y1: 49, o0: 72, o1: 73 },
  valveT: { x: 81 },
  chimney: { x0: 106, x1: 109, top: 14 },
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet();
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const parts = [];
  const gems = [];
  const lamps = [];
  const gem = (tx, ty, stage, gold = false) => gems.push({ kind: 'gem', id: `gem${gems.length + 1}`, x: tx * TILE, y: ty * TILE, ...(gold ? { gold } : {}), stage });
  const lamp = (tx, ty) => lamps.push({ kind: 'lamp', id: `lamp${lamps.length + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
  const valve = (id, x, floor) => ({ kind: 'valve', id, x: x * TILE, y: floor * TILE - 16, w: 16, h: 16 });
  const wheel = (id, z, r, more = {}) => ({ kind: 'wheel', id, cx: ((z.x + z.w / 2) * TILE) | 0, cy: ((z.y + z.h / 2) * TILE) | 0, r, zone: { ...z }, ...more });
  const ice = (id, b, more = {}) => ({ kind: 'ice', id, x: b.x, y: b.y, w: b.w, h: b.h, ...more });
  const tankIn = (b) => {
    cut(b.x0 + 1, b.y0 + 1, b.x1 - 1, b.y1 - 1);
    const held = tank(b.x0, b.y0, b.x1, b.y1, b.o0, b.o1);
    fill(b.o0, b.y1, b.o1, b.y1, GRATE);
    return held;
  };
  // A gutter: a shaft down to a slab with a gap in it (water falls through it and is lost), a tunnel along the slab's top and a hole at its far end. The tunnel
  // runs west from the gap; `weirs` are the doors of bars that stand in it.
  const gutter = ({ x, t, y, hole, weirs = [], baffle = false, dir = -1 }) => {
    const lo = Math.min(x, hole) ;
    const hi = Math.max(x, hole) + 1;
    cut(x, t, x + 1, y - 1);
    cut(lo, y - GUTTER, hi, y - 1);
    cut(x, y, x + 1, y + 1);
    cut(hole, y, hole + 1, y + 1);
    for (const w of weirs) parts.push({ kind: 'bars', id: `weir${parts.filter((p) => p.id.startsWith('weir')).length + 1}`, flavour: 'door', from: 'exit', x: w, y: y - (GUTTER - WEIR_GAP), w: 1, h: GUTTER - WEIR_GAP });
    if (baffle) fill(Math.min(x, hole) + 4, y - GUTTER, Math.min(x, hole) + 5, y - GUTTER, ROCK);
  };

  // ---- The hall: a lower hall under a gallery, the gallery's floor two tiles thick with the lift's hole in it.
  cut(66, 3, 93, G - 1);
  cut(66, G + 2, 113, H - 1);
  cut(A.lift.x, G, A.lift.x + A.lift.w - 1, G + 1);
  // The pillar at the west holds the tank, its shaft and the wheel (a chamber carved in rock, as the terrace tanks of the tall levels are).
  fill(66, G + 2, 77, H - 1, ROCK);
  const th = A.tankH;
  const heldH = tankIn(th);
  const zh = A.zoneH;
  cut(th.o0, th.y1 + 1, th.o1, A.drainH - 1);
  drain(th.o0, th.o1, A.drainH);
  // The baffle, hung from the gallery's floor east of the lift: nothing east of it is reached from the lift's top, only along the hall's floor.
  fill(A.baffle.x0, G + 2, A.baffle.x1, A.baffle.y1, ROCK);

  // The gallery's door to the cold wing, and the passage to the exit: three walls two tiles thick, each with a doorway two tiles tall, a door of bars in it.
  cut(62, 6, 65, G - 1);
  cut(94, 5, 113, G - 1);
  A.gates.forEach((x) => {
    fill(x, 5, x + 1, G - 3, ROCK);
  });
  A.gates.forEach((x) => cut(x, G - 2, x + 1, G - 1));
  // The sky is over the gallery; the passage is under rock.

  // ---- The cold wing.
  const c1 = A.c1;
  cut(c1.x0, c1.y0, c1.x1, c1.y1);
  // The corridor to the plug (2 tiles tall, roofed with rock), the shaft down to the stores' room, the hatch and the nook.
  cut(24, G - 2, c1.x0 - 1, G - 1);
  cut(A.drop.x0, G, A.drop.x1, 13);
  const nk = A.nook;
  cut(nk.x0, nk.y0, nk.x1, nk.y1);
  cut(nk.x1 + 1, G - 2, nk.hatch - 1, G - 1);
  fill(nk.hatch, G - 2, nk.hatch, G - 1, HATCH);
  cut(nk.hatch + 1, G - 2, A.drop.x0 - 1, G - 1);
  // The stores' room: its floor C2, a bowl in it for each store, the water's chute, the gutter under the yellow's store, and the pit with the wheel's zone.
  cut(6, 14, 60, A.C2 - 1);
  // A plinth under the shaft the way down comes by: the climb back to the corridor is 18 tiles from the room's floor, which a held burn does with nothing to spare,
  // and three tiles of rock under it leaves a tank's end to go sideways on.
  fill(A.drop.x0 - 2, A.C2 - 3, A.drop.x1 + 2, A.C2 - 1, ROCK);
  const bowl = (sx) => cut(sx - 1, A.C2, sx + 4, A.C2 + 3);
  const sxY = A.gx - 1;
  const sxW = A.chuteW.x - 1;
  bowl(sxY);
  bowl(sxW);
  cut(A.chuteW.x, A.C2 + 4, A.chuteW.x + 1, A.C3 - 7);
  gutter({ x: A.gx, t: A.C2 + 4, y: A.C2 + 10, hole: A.hx });
  // The tunnel's mouth is a slot one tile tall at the slab's top, under a lintel of rock, and has no sill: a stream that falls past a mouth four tiles tall sprays into it
  // (three particles a second, with the gap open), and a sill then keeps what it took. Through the slot at the floor little comes, and what a block stands up in the shaft goes
  // through it whole.
  fill(A.gx - 1, A.C2 + 6, A.gx - 1, A.C2 + 8, ROCK);
  // The shaft is plumbing: a grate in the bowl's floor and a grate over the gap, so that a block is set in the gap and nowhere over it (one set a row higher would shut the
  // slot and stand the yellow in its bowl), and a player who flies up into the gap is stopped where the block belongs.
  fill(A.gx, A.C2 + 4, A.gx + 1, A.C2 + 4, GRATE);
  fill(A.gx, A.C2 + 9, A.gx + 1, A.C2 + 9, GRATE);
  // The pit: a hall six tiles tall, its floor a rock slab under the wheel with a drain either side and under the gap, and the stairs back up.
  cut(6, A.C3 - 6, 54, A.C3 - 1);
  drain(A.chuteW.x - 6, A.chuteW.x - 1, A.C3);
  drain(A.hx, A.gx + 2, A.C3);
  // A wall across the pit between the wheel's zone and the gap's landing, with a hatch two tiles tall at its foot for the player: the dyes are kept apart by rock, as level
  // seven's are, and a player's own flying about east of it throws nothing across (a trace of one turns all of the other green).
  fill(40, A.C3 - 6, 41, A.C3 - 3, ROCK);
  fill(40, A.C3 - 2, 41, A.C3 - 1, HATCH);
  cut(A.up.x0, A.C2, A.up.x1, A.C3 - 1);
  fill(A.up.x0 + 2, 37, A.up.x1, A.C3 - 1, ROCK);
  cut(54, A.C3 - 6, A.up.x0 + 1, A.C3 - 1);

  // ---- The weighing wing: a closet on the hall's east, a strip east of it that is a trough (level thirteen's third room, turned about).
  const wa = A.wa;
  cut(114, H - 3, wa.closet[0] - 1, H - 1);
  cut(wa.closet[0], H - 12, wa.closet[1], H - 1);
  cut(wa.strip[0], H - 13, wa.strip[1], H - 1);
  // The second secret: a room of plain gems over the closet, its way in a shaft two tiles wide up from the closet's ceiling under a hatch, all of it rock to look at until found.
  cut(119, 14, 128, 21);
  cut(123, 22, 124, 23);
  fill(123, 23, 124, 23, HATCH);
  fill(wa.hatch, H - 2, wa.hatch, H - 1, HATCH);
  cut(wa.hatch, H - 6, wa.hatch, H - 4);
  const M = A.M;
  const mx = (x) => M - x;
  // The tank over the strip's east end, its mouth one tile wide over the gap; the shaft, the gap in the slab, the tunnel and the hole.
  const tw = { x0: wa.gap - 19, y0: 8, x1: wa.gap + 4, y1: 14, o0: wa.gap, o1: wa.gap };
  const heldW = tankIn(tw);
  const g3 = { t: 15, y: 21 };
  cut(wa.gap, g3.t, wa.gap + 1, g3.y - 1);
  cut(wa.hole, g3.y - GUTTER, wa.gap - 1, g3.y - 1);
  cut(wa.gap, g3.y, wa.gap + 1, g3.y + 1);
  cut(wa.hole, g3.y, wa.hole + 1, g3.y + 1);
  [mx(31), mx(36)].forEach((x, i) => parts.push({ kind: 'bars', id: `weirW${i + 1}`, flavour: 'door', from: 'exit', x, y: g3.y - (GUTTER - WEIR_GAP), w: 1, h: GUTTER - WEIR_GAP }));
  fill(mx(34), g3.y - GUTTER, mx(33), g3.y - GUTTER, ROCK);
  fill(wa.sill, H - 1, wa.sill, H - 1, ROCK);
  cut(wa.plate, H, wa.plate + 1, H);
  fill(wa.grate, H - 9, wa.grate, H - 1, GRATE);
  drain(wa.drain[0], wa.drain[1], H);
  // The trapdoor in the closet's floor, and the chamber of scales under it.
  cut(wa.door, H, wa.door + 1, H + 3);
  const wb = A.wb;
  cut(wb.x0, wb.y0, wb.x1, wb.floor - 1);
  drain(wb.x0 + 4, wb.x1 - 4, wb.floor);
  cut(wb.door.x, wb.door.y, wb.door.x + 1, wb.door.y + 1);
  // The last room: the passage past the door, a chamber, a tank in the rock over it with a shaft and a board over the right pan.
  const wc = A.wc;
  cut(wb.door.x + 2, wb.door.y, wc.x0 - 1, wb.door.y + 1);
  cut(wc.x0, wc.y0, wc.x1, wc.floor - 1);
  drain(wc.x0, wc.x1 - 2, wc.floor);
  const twc = { x0: 164, y0: 38, x1: 175, y1: 42, o0: 170, o1: 171 };
  const heldC = tankIn(twc);
  cut(twc.o0, twc.y1 + 1, twc.o1, wc.y0 - 1);

  // ---- The cistern. One cave under the hall, nine rows tall, its floor K, and over it the rock the tanks are carved in; a stair shaft from the hall's floor
  // into it (dry, with a shelf half way, so that the cistern is never a trap), and the lock beside it.
  cut(66, K - 9, 97, K - 1);
  const sh = A.stairs;
  cut(sh.x0, H, sh.x1, K - 1);
  fill(sh.shelf, sh.top, sh.x1, K - 10, ROCK);
  // The lock: a shaft up from the cave's floor to the hall's, its door a hatch two tiles tall at the foot of its west wall, an overflow in its east wall.
  const L = A.lock;
  cut(L, H, L + 3, K - 1);
  fill(L - 1, K - 9, L - 1, K - 1, ROCK);
  fill(L + 4, K - 9, L + 4, K - 1, ROCK);
  fill(L - 1, K - 2, L - 1, K - 1, HATCH);
  fill(L + 4, K - BOX + 2, L + 4, K - BOX + 2, DRAINPIT);
  const t1 = A.tank1;
  const held1 = tankIn(t1);
  const mouth1 = { x: t1.o0 - 2, y: K, w: 6, h: 1 };
  cut(mouth1.x, K, mouth1.x + 5, K);
  // The tide: a tank over a basin set in a block of rock in the cave, the basin's floor a door over a pipe's mouth in the cave's floor; and a drain for what splashes.
  const td = A.tide;
  const heldT = tankIn(td);
  fill(68, K - 9, 77, K - 2, ROCK);
  cut(70, K - 9, 75, K - 4);
  cut(72, K - 3, 73, K - 1);
  cut(70, K, 75, K);
  drain(76, 79, K);

  // ---- The raft's chimney in the hall's east: walls to the ledge's height, a hatch at the foot, the ledge on its east wall.
  const ch = A.chimney;
  fill(ch.x0 - 1, ch.top, ch.x0 - 1, H - 1, ROCK);
  fill(ch.x1 + 1, ch.top, ch.x1 + 2, H - 1, ROCK);
  fill(ch.x0 - 1, H - 2, ch.x0 - 1, H - 1, HATCH);
  fill(ch.x1 + 1, H - 2, ch.x1 + 2, H - 1, HATCH);
  cut(98, 12, 113, ch.top - 1);

  // ---- The parts, in the order the game steps them: valves and levers, then what answers the water, then what is driven.
  parts.push(valve('valveH', A.valveH.x, H));
  parts.push({ kind: 'tank', id: 'tankH', from: 'valveH', ...heldH });
  parts.push(wheel('wheelH', A.zoneH, 11, { need: 200 }));
  parts.push({ kind: 'lift', id: 'lift', from: 'wheelH', x: A.lift.x, y: H, w: A.lift.w, travel: (H - G) * TILE });

  // The cold wing.
  parts.push(ice('plug', A.plug, { ember: true }));
  parts.push(ice('storeY', { x: sxY, y: A.C2, w: 4, h: 4 }, { wet: true, liquid: 'yellow' }));
  parts.push(ice('storeW', { x: sxW, y: A.C2, w: 4, h: 4 }, { wet: true }));
  parts.push(wheel('wheelC', { x: A.chuteW.x, y: A.C3 - 6, w: 6, h: 6 }, 16, { need: 450, wants: 'green' }));
  parts.push({ kind: 'falsewall', id: 'secret2', x: 118, y: 13, w: 12, h: 11 });
  parts.push({ kind: 'falsewall', id: 'secret', x: nk.x0 - 1, y: nk.y0 - 1, w: nk.hatch - nk.x0 + 2, h: nk.y1 - nk.y0 + 3 });

  // The weighing wing.
  parts.push(valve('valveW', wa.valve, H));
  parts.push({ kind: 'tank', id: 'tankW', from: 'valveW', ...heldW });
  parts.push({ kind: 'treadle', id: 'plateW', x: wa.plate, y: H, w: 2 });
  parts.push({ kind: 'crate', id: 'crateW', x: (mx(41) + 1) * TILE - 12 - 0, y: H * TILE - 8 });
  parts.push({ kind: 'bars', id: 'trapdoor', flavour: 'door', from: 'plateW', x: wa.door, y: H, w: 2, h: 1 });
  parts.push({ kind: 'ice', id: 'slab', x: 124, y: wb.pivot.y + 3, w: 4, h: 2, wet: true, back: null });
  parts.push({ kind: 'pool', id: 'poolB', x: 144, y: wb.pivot.y + 4, w: 4, h: 2 });
  parts.push({ kind: 'scales', id: 'scalesB', x: wb.pivot.x, y: wb.pivot.y, arm: 10, pan: { w: 4, h: 3 }, travel: 2, need: 130, leak: 'left', heavy: 'right' });
  parts.push({ kind: 'bars', id: 'doorB', flavour: 'door', from: 'scalesB', x: wb.door.x, y: wb.door.y, w: 2, h: 2 });
  parts.push(valve('valveC', 160, wc.floor));
  parts.push({ kind: 'tank', id: 'tankC', from: 'valveC', ...heldC });
  parts.push({ kind: 'bars', id: 'board', flavour: 'gate', from: 'plateW', x: twc.o0, y: wc.y0 - 1, w: 2, h: 1 });
  parts.push({ kind: 'scales', id: 'scalesC', x: 167, y: 47, arm: 5, pan: { w: 4, h: 3 }, travel: 2, need: 250, heavy: 'right' });

  // The cistern.
  parts.push(valve('valve1', A.valve1.x, K));
  parts.push({ kind: 'float', id: 'float1', x: L, y: K - BOX, w: 4, h: BOX, high: HIGH, low: LOW });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held1 });
  parts.push({ kind: 'pipe', id: 'pipe1', mouth: mouth1, spout: { x: L, y: K - 2, to: 'down' }, path: [{ x: t1.o0, y: K + 3 }, { x: L, y: K + 3 }, { x: L, y: K - 2 }], pump: 'float1' });
  parts.push(valve('valveT', A.valveT.x, K));
  parts.push({ kind: 'tank', id: 'tankT', from: 'valveT', ...heldT });
  parts.push({ kind: 'float', id: 'floatT', x: 70, y: K - 9, w: 6, h: 6, high: HIGH, low: LOW, calls: 'drain' });
  parts.push({ kind: 'bars', id: 'floorT', flavour: 'door', from: 'floatT', x: 72, y: K - 3, w: 2, h: 1 });
  parts.push({ kind: 'pipe', id: 'pipeT', mouth: { x: 70, y: K, w: 6, h: 1 }, spout: { x: ch.x0 + 1, y: ch.top + 1, to: 'down' }, path: [{ x: 70, y: K + 3 }, { x: ch.x0 - 3, y: K + 3 }, { x: ch.x0 - 3, y: ch.top - 1 }, { x: ch.x0 + 1, y: ch.top - 1 }, { x: ch.x0 + 1, y: ch.top + 1 }] });
  parts.push({ kind: 'raft', id: 'raft', x: ch.x0 * TILE, y: H * TILE, w: 2 * TILE, h: 4, travel: (H - ch.top) * TILE - 2, vessel: { x: ch.x0, y: ch.top, w: 4, h: H - ch.top } });
  parts.push({ kind: 'lever', id: 'lever3', x: ch.x1 + 1, y: ch.top - 2 });

  // The gates, wired from the last part of each wing.
  parts.push({ kind: 'bars', id: 'gate1', flavour: 'gate', from: 'wheelC', x: A.gates[0], y: G - 2, w: 2, h: 2 });
  parts.push({ kind: 'bars', id: 'gate2', flavour: 'gate', from: 'scalesC', x: A.gates[1], y: G - 2, w: 2, h: 2 });
  parts.push({ kind: 'bars', id: 'gate3', flavour: 'gate', from: 'lever3', x: A.gates[2], y: G - 2, w: 2, h: 2 });

  parts.push({ kind: 'block', id: 'blocks', count: 4, plan: [[[A.gx, A.C2 + 10]], [[wa.gap, g3.y]]] });

  // Gems, by the wing they are in (`stage` here is a group name, turned into the stage it opens at below).
  gem(81, 32, 'hall');
  gem(107, 33, 'hall');
  gem(120, 33, 'closet');
  gem(72, 8, 'gallery');
  gem(86, 6, 'gallery');
  gem(52, 8, 'coldA');
  gem(44, 6, 'coldA');
  gem(12, 20, 'coldB');
  gem(40, 24, 'coldB');
  gem(28, 44, 'coldC');
  gem(53, 44, 'coldC');
  gem(140, 33, 'strip');
  gem(130, 52, 'weighB');
  gem(160, 56, 'weighC');
  gem(170, 56, 'weighC');
  gem(90, 56, 'cave');
  gem(79, 56, 'cave');
  gem(113, 33, 'hall');
  gem(90, 33, 'hall');
  gem(13, 8, 'nook', true);
  gem(97, 33, 'hall');
  gem(126, 30, 'closet');
  gem(10, 22, 'coldB');
  gem(96, 56, 'cave');
  gem(120, 17, 'hidden');
  gem(123, 17, 'hidden');
  gem(121, 18, 'hidden');
  gem(125, 18, 'hidden');
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(38, A.C3), ground(138, H), ground(140, H), ground(L + 1, K)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  [[70, 6], [90, 6], [76, 30], [102, 30], [20, 20], [46, 20], [44, 6], [28, 40], [128, 28], [140, 28], [140, 50], [165, 55], [80, 55], [95, 55]].forEach(([tx, ty]) => lamp(tx, ty));

  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: G * TILE - 40, w: 24, h: 40 };
  parts.push(...gems.map(({ stage, ...m }) => m), ...sprouts, exit);
  // The wall pictures, after every part that does something.
  parts.push({ kind: 'mural', id: 'mural-valve', x: 82 * TILE, y: 24 * TILE, show: 'valve', until: 'valveH' });
  parts.push({ kind: 'mural', id: 'mural-lift', x: 96 * TILE, y: 6 * TILE, show: 'lift', until: 'lift' });
  parts.push({ kind: 'mural', id: 'mural-plug', x: 52 * TILE, y: 5 * TILE, show: 'plug', until: 'plug' });
  parts.push({ kind: 'mural', id: 'mural-mix', x: 8 * TILE, y: 16 * TILE, show: 'mix', until: 'wheelC' });
  parts.push({ kind: 'mural', id: 'mural-crate', x: 120 * TILE, y: 26 * TILE, show: 'crate', until: 'trapdoor' });
  parts.push({ kind: 'mural', id: 'mural-weight', x: 120 * TILE, y: 41 * TILE, show: 'weight', until: 'doorB' });
  parts.push({ kind: 'mural', id: 'mural-float', x: 68 * TILE, y: 52 * TILE, show: 'float' });
  parts.push({ kind: 'mural', id: 'mural-tide', x: 84 * TILE, y: 52 * TILE, show: 'tide', until: 'lever3' });
  // Over the passage, a picture before each gate of what opens it: the dyes' wheel, the scales' needle, the tide.
  parts.push({ kind: 'mural', id: 'mural-gate1', x: 95 * TILE, y: 5 * TILE, show: 'mix', until: 'gate1' });
  parts.push({ kind: 'mural', id: 'mural-gate2', x: 100 * TILE, y: 5 * TILE, show: 'weight', until: 'gate2' });
  parts.push({ kind: 'mural', id: 'mural-gate3', x: 105 * TILE, y: 5 * TILE, show: 'tide', until: 'gate3' });
  parts.push(...lamps);

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: A.start.x * TILE, y: H * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet', 'ember'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 66, y: 2, w: 28, h: G - 2 }],
  };
}

const SPLITS = [
  { event: 'valve', id: 'valveH', say: 'HALL' },
  { event: 'gateOpen', id: 'gate1', say: 'COLD' },
  { event: 'gateOpen', id: 'gate2', say: 'WEIGH' },
  { event: 'gateOpen', id: 'gate3', say: 'CISTERN' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

const MEDALS = [
  { name: 'gold', time: 305 },
  { name: 'silver', time: 460 },
  { name: 'bronze', time: 610 },
];

function stages(gems) {
  const A = AT;
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const group = (...g) => gems.filter((m) => g.includes(m.stage) && !m.gold).map((m) => m.id);
  const hall = { say: 'the hall', rest: box(78, 12, 113, H) };
  const gallery = { say: 'the gallery', rest: box(66, 3, 93, G) };
  const coldA = { say: 'the cold wing, first chamber', rest: box(40, 4, 61, G) };
  const coldB = { say: 'the stores', rest: box(6, 14, 60, A.C2) };
  const coldC = { say: 'the pit under the stores', rest: box(6, A.C3 - 6, 54, A.C3) };
  const hidden = { say: 'the hidden room over the closet', rest: box(119, 14, 129, 22) };
  const nook = { say: "the false wall's nook", rest: box(8, 6, 21, G) };
  const closet = { say: 'the weighing wing, closet', rest: box(118, H - 12, 129, H) };
  const strip = { say: 'the trough', rest: box(131, H - 13, 151, H) };
  const wbR = { say: 'the chamber of scales', rest: box(118, 40, 151, A.wb.floor) };
  const wcR = { say: 'the last room of the weighing wing', rest: box(156, A.wc.y0, 176, A.wc.floor) };
  const cave = { say: 'the cistern', rest: box(66, K - 9, 98, K) };
  const ledge = { say: "the raft's ledge", rest: box(110, A.chimney.top - 2, 112, A.chimney.top) };
  // The passage to the exit, a segment between each pair of gates.
  const seg = (n) => {
    const x = [94, 100, 105, 110][n];
    const w = [4, 3, 3, 4][n];
    return { say: n === 0 ? 'the passage, before the first gate' : n === 3 ? 'the passage, past the third gate' : `the passage, past gate ${n}`, rest: box(x, 5, x + w - 1, G) };
  };
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  const H0 = ['valveH', 'tankH', 'wheelH'];
  const COLD = ['plug', 'storeY', 'storeW', 'wheelC'];
  const WEIGH = ['valveW', 'tankW', 'plateW', 'crateW', 'slab', 'scalesB', 'valveC', 'tankC', 'scalesC'];
  const CIST = ['valve1', 'tank1', 'pipe1', 'float1', 'valveT', 'tankT', 'floatT', 'pipeT', 'raft', 'lever3'];
  const landed = (tx, y) => ({ x: tx * TILE, y: y * TILE - T.playerH });
  const early = group('hall', 'closet', 'strip', 'cave');
  const east = [wbR, wcR, ledge, seg(1), seg(2), seg(3), 'exit'];
  // The proof's own flights burn the plug and the stores, so the cold wing's rooms are open as soon as the gallery is.
  return [
    { name: 'start', worked: [], reach: ['valveH', hall, cave, closet, strip, ...early], not: [gallery, coldA, coldB, coldC, nook, ...east, ...group('gallery', 'coldA', 'coldB', 'coldC', 'weighB', 'weighC')] },
    { name: 'the lift up', worked: H0, reach: [gallery, coldA, coldB, coldC, seg(0), ...early, ...group('gallery', 'coldA', 'coldB', 'coldC')], not: [wbR, wcR, ledge, seg(1), seg(2), seg(3), 'exit', ...group('weighB', 'weighC')] },
    { name: 'the hidden room', aside: true, worked: [], reach: [hidden, ...group('hidden')], not: [] },
    { name: 'the golden gem', aside: true, worked: H0, reach: [nook, ...gold], not: [] },
    { name: 'the cold wing', hint: [{ id: 'plug' }, { id: 'storeY' }, { id: 'storeW' }, { id: 'blocks', at: [48, 38], soft: true }, { id: 'wheelC' }], worked: [...H0, ...COLD], reach: [seg(1)], not: [wbR, wcR, ledge, seg(2), seg(3), 'exit', ...group('weighB', 'weighC')] },
    { name: 'the trapdoor', hint: [], worked: ['plateW', 'trapdoor'], from: landed(A.wa.door + 0.5, A.wb.floor), reach: [wbR, ...group('weighB')], not: [gallery, coldA, coldB, wcR, ledge, seg(1), seg(2), seg(3), 'exit', ...group('gallery', 'coldA', 'coldB', 'coldC', 'weighC')] },
    { name: 'the cold wing and the trapdoor', worked: [...H0, ...COLD, 'plateW', 'trapdoor'], from: landed(A.wa.door + 0.5, A.wb.floor), reach: [wbR, ...group('weighB')], not: [wcR, ledge, seg(2), seg(3), 'exit', ...group('weighC')] },
    { name: 'the weighing wing', hint: [{ id: 'valveW' }, { id: 'crateW' }, { id: 'plateW' }, { id: 'slab', share: 0.5 }, { id: 'scalesB' }, { id: 'valveC' }, { id: 'scalesC' }], worked: WEIGH, from: landed(A.wa.door + 0.5, A.wb.floor), reach: [wbR, wcR, ...group('weighB', 'weighC')], not: [gallery, coldA, coldB, ledge, seg(1), seg(2), seg(3), 'exit', ...group('gallery', 'coldA', 'coldB', 'coldC')] },
    { name: 'the cistern', worked: CIST, reach: [ledge, ...early], not: [gallery, coldA, coldB, wbR, wcR, seg(1), seg(2), seg(3), 'exit', ...group('gallery', 'coldA', 'coldB', 'coldC', 'weighB', 'weighC')] },
    { name: 'the cold and the weighing', worked: [...H0, ...COLD, ...WEIGH], reach: [seg(2)], not: [ledge, seg(3), 'exit'] },
    { name: 'all three', worked: [...H0, ...COLD, ...WEIGH, ...CIST], reach: [seg(3), 'exit', ledge, ...group('gallery', 'coldA', 'coldB', 'coldC')], not: [] },
  ];
}

export default { id: 'fifteen', name: 'Junction', build };
