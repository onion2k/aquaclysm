// Level ten, Confluence: down the left of the level, across its foot and up the right. 64 tiles across and 180 down, a tall level as six to nine
// are (the lower sixty rows are rock: the level is built in 118 of them); it assumes the twin burner and the magnet and the player holds four
// blocks. The start is at the top left on a terrace in the sun and the exit at the top right, on a ledge in the sun, with a wall between them four
// tiles thick that is glass where a room is meant to be seen from the other side, and from the sky to the terrace's floor, so the exit is seen from the start. Content only, as the levels before it are: its tiles, its parts
// in the order the game steps them, and the `stages` that tools/reach.mjs proves.
//
// The U. The terrace is at the top left and the exit on a ledge at the top right; the left of the level goes down in three rooms, the foot
// crosses under the wall, and the right goes up in two climbs and the fountain. The rooms are in pairs across the wall, each left room beside
// the right room it starts: one and seven, two and six, three and five, and a left room solved is seen through the glass to wake its twin.
//
//   1. dyes         nine's fourth room, a yellow tank over a gap in a corridor four rows tall, two weirs, and at its end a pit with the wheel that
//                   wants yellow (which opens the water tank) and over it the wheel that wants green, which winds the door in the floor where the
//                   hole from the terrace lands. The fountain across the wall is wired from that door and wakes with it
//   2. the needle   level eight's dyes' room (a tank of yellow and one of water over two pans, a gutter with a block's gap between, a rib): the
//                   block sends the yellow across to the right pan, the needle rises and the door in the floor of the nook opens. In the chute
//                   under it a valve opens the sixth room's two tanks and the third room's
//   3. the vine     nine's third room: a stream falls on a flap, runs to a sprout and a drain, and with the lever thrown goes down a pipe's mouth and
//                   is laid at the foot of the vine across the wall, which grows in sight through the glass; the door in the floor is wired from it
//   4. the foot     nine's fourth room again, with a well that wants green in the pit's floor and the mouth of a pump beside it: the green fills the
//                   well, the well turns the pump, and what the pump lifts up the right-hand shaft pours over a wheel that wants green in the gallery,
//                   which winds the door over the top of the vine the third room grew
//   5. the climb    that vine, 35 tiles, climbed through the door
//   6. the needle   a tank lays its stream along the floor to a second vine; another falls through a gap into a pan that leaks, and a block sends it
//      again        to the other pan: the needle lifts the door over the second vine's top. A chamber in the wall, its foot seen through a pane from
//                   the second room with the golden gem in it, has its way in a hatch off that vine in the wall's face, under the chamber's roof and
//                   eight tiles over the gem: a false wall, higher than a held burn reaches from the floor
//   7. the fountain thirty tiles, in a shaft 28 wide: the player is walked into the pillar at its side, rides up beside it and steps off onto the
//                   ledge, and walks to the exit
//
// Where it is not what plans/eight-to-ten.md drew, and why:
//   - The way down a room is a door in the floor where the player lands, not a door in a wall: the left half is 28 tiles wide, and a doorway needs an
//     alcove behind it. A door of `bars` shuts with its solid at the top of its box, so shut it is a floor and passes a falling player when it is 0.94
//     open. The first drawing put the first room's in the pit's floor, beyond the drain; the pit's whole waterfall went down the chute and filled the
//     second room's right pan with green, which opened that room's door untouched. Where it is, no water falls and the yellow's run is away from it:
//     the player sets the block, goes back to the door and waits on it. Every left room is so: lands at the west, works the room near the landing.
//   - The third room's door opens when its vine is full, not at 0.85 of it: a trapdoor passes at 0.94, which is 33 of the vine's 35 tiles, and a
//     vine never shrinks, so nobody leaves with the climb home ungrown. The measurement the plan asked for (a wall door at 0.85) is eight's.
//   - The climbs are 35 tiles, not 28: the left half takes 101 rows to the foot's floor and the fountain 30, so the two climbs share 71.
//   - The foot's water tank is opened by the wheel that wants yellow, as nine's is, and not by the valve beside the yellow's: wired alike, one start
//     of two had the well green and the pump at 0.4 by 18 seconds with no block set. Room one's is wired so for the same reason.
//   - The pump's wheel pours in a gallery beside the vine's shaft, not in the shaft's roof: a viewing room for the third room, open to the shaft
//     over a floor of grate, its glass the third room's window on the climb.
//   - Room six has no ride (the plan's own change), and its scales are arm 5, travel 2; room two's, under a slab, travel 1.
//
// What building it found, each on the real liquid on the GPU (2026-11-20 and 21), for the next level that goes down and back:
//   - Green through a pump. A well 8 tiles by 4 under the yellow's fall and the water's fills with about 1,100 green (its `out` 0.41, of the 2,500 it
//     counts to full), and the pump it turns passes 165 to 185 particles a second of a `rate` of 400: a pump turned by a well passes the well's fill, so
//     its rate is set for that fill. The pipe hands on yellow and water, and they are green again within a tile of the spout: a wheel that wants green
//     in a zone 4 tiles under it read 24 particles, 7 yellow and 11 green, and wound (need 1,000) from 0.04 to 0.97 in 12 seconds; 1 tile under it 0.60
//     in the same twelve, 7 tiles under it 0.98. As built the zone is 3 under, and the door over the vine is wound 8 to 13 seconds after the pump begins.
//   - The pump held. The well is fed by the water tank only once the wheel that wants yellow has wound, and with the block short nothing reaches it:
//     120 s in the lab with nothing at all; with the water tank wired to the valve beside the yellow's, 1 start of 2 had the well green and the pump at
//     0.4 by 18 seconds. In the level, held 180 seconds with no block, 20 starts in 20 (the wheel that wants yellow at 0.000 to 0.010, the well, the pump
//     and the wheel over the vine at 0). A block taken back after the pump runs does nothing: the well kept 0.41 and the wheel was wound 15 s on.
//   - The rim of the well is a `bars` part (a door that nothing opens), as a weir is, or the rules' flood stops at it and calls the pump's mouth fed by
//     nothing. A weir part is a door whose `y` is its top row: a tile's weir on a floor row F is `y: F, h: 1`; mine were one row high at first and the
//     yellow ran under them (0.7 of the wheel's need in 100 s), 0.004 once they stood on the floor.
//   - The fountain in half the width. Rise 30, in a shaft 28 wide: 2,546 particles, and placed on the nozzle it held the player 240 pixels up, to within
//     3, in 4 tries of 4. Walked into a wall beside the nozzle it did not: a wall of one tile or eight threw the player over its top as they rose (0 of 8
//     tries to the head, in both). A pillar the whole way up its side, against the ledge, took 4 of 8 to the head in 5 seconds and the rest were rising or
//     held a few tiles under; so room seven's pillar is 27 tiles and the ledge runs off its top. Its spray wants the floor drained all the way across,
//     or 243 particles lay in the corners.
//   - A vine fed through a pipe drinks about 15 particles a second, not a tank's 48 (the foot read 4 to 41), over a run of ten tiles from the spout;
//     at a run of 4 it read 0 to 8. So its `need` is 14 and it is grown in 32 seconds from the lever. A body standing at the mouth's side held it to 10
//     tiles in 65 seconds: the body is a solid in the liquid.
//   - A door in a floor. Bars shut are a floor and open at 0.94; see where it is not what the plan drew, above. A door of a vine is passed full, so
//     the vine is full by it, and the plan's question of a wall door at 0.85 and a climb finished from the top leaf was not asked.
//   - The gap over a pan. After `place` the body falls out of the gap into the pan under it, floats in its water and stops its leak (weights 336 and
//     344 for 45 s with the player in it, door at 0.5; 7 s to the door with them out), so the play leaves sideways at a held height over the rim. A
//     pan raised 2 tiles under a slab leaves 16 pixels, a body and two, and the player was sealed over it: room two's is travel 1.
//   - The first room's wheels are nine's: the yellow reaches the wheel 1.4 to 3.7 s after the block and the green wheel winds 6.3 to 9.4 s after it.
//     Room two's right pan turns green of itself, 312 of 346 by 180 seconds with the block short (eight's finding, and the door does not care);
//     the door stays at 0.50 and the left pan stays yellow in all 3 starts.
//   - Held 180 seconds of the game with one thing short, each begun alone from the beat's kept start (`TEN_HOLD=180 TEN_HOLD_ONLY=1`): the first room 20
//     starts in 20, the foot (and the wheel over the vine in the gallery, which is in the foot's hold) 20 in 20, the second room 3 in 3, the third with the
//     lever left alone 3 in 3, the sixth 3 in 3.
//   - The magnet draws a gem out through a false wall. The chamber was first four rows tall with its way in level with the gem, and only the way in
//     covered: a player on the vine's leaf level with it, or held there for a sixth of a second, had the golden gem come to them through the rock
//     with the wall not found (in Node, from anywhere across the shaft, in 8 to 18 steps). So the chamber is a shaft ten rows tall, its way in under
//     its roof and the gem at its foot, 57 pixels from the hatch and behind rock from the vine; and the gem's `lint` now refuses the first drawing.
//   - A hole in a floor takes whatever runs to it, for as long as it runs. The third room's lever is on the way back to its door, so a player
//     going home walks through it and throws it off again: the stream then runs west, on over its drain (four tiles), down the open door and into
//     the west end of the foot, which was shut in by the gap's hatch and had no drain: 192 particles in ten seconds, 1,274 in two minutes and
//     rising, where a body floats at ten pixels and the hatch to the gap is two tiles at the floor. A play at real time stood afloat there and set
//     no block; three at speed 4 got through with 720 to 880 standing. The landing under every door in a floor is drained wall to wall.
//   - A room that is solved by going back to a door at its landing: the yellow runs away from it, so the player sets the block and waits on the door. The
//     corridor with the block set stands two tiles deep in water near the gap, which is no way back for a body.
// Particles 17,534 of 20,000, sources 12 of 16, sensors 21 of 32. The GPU's time for a frame, from the recorder `tools/perf.mjs` reads it with, with every
// tank open and every block set: 4.96 ms here and 4.90 and 4.87 in level six (2026-11-21).
import { sheet, maskOf, TILE, ROCK, HATCH, GLASS, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows that matter, each the first row of rock under a room's open air (its floor): the terrace, the three rooms down, the foot, and the
// two floors of the climb home (the sixth room's, and the fountain's, whose nozzle stands on its floor).
export const R = { terrace: 15, r1: 32, r2: 66, r3: 90, foot: 114, r6: 79, r7: 44 };
// What a vine needs to drink, in particles times seconds a tile: nine's number for a vine fed by a tank's own stream along the floor, and a smaller one
// for the vine fed through a pipe, whose stream is thinner at its foot (about 15 particles a second there on the average, where a tank's gives 48).
const NEED = 24;
const NEED_PIPED = 14;
// The fountain's rise: its feet are held 30 tiles over the floor, a tile under the ledge it is walked off onto.
const RISE = R.r7 - R.terrace + 1;
// The rock between the two halves.
const WALL = { x0: 30, x1: 33 };

export const AT = {
  // 1. Dyes, blocks, a wheel (nine's fourth room moved eight tiles left: entered from the terrace by the hole at the west, and left by the door in
  // the floor where it lands, which no water falls on: the yellow runs east, away from it, and the player has only to set the block and wait).
  hole: { x0: 2, x1: 4 },
  valve1: { x: 6 },
  tankY1: { x0: 6, y0: 18, x1: 15, y1: 27, o0: 10, o1: 11 },
  tankW1: { x0: 22, y0: 18, x1: 29, y1: 27, o0: 25, o1: 26 },
  gap1: { x: 10, y: 32 },
  weirs1: [15, 19],
  wheelY1: { cx: 23.5, cy: 34, zone: { x: 22, y: 32, w: 3, h: 4 } },
  wheel1: { cx: 27.5, cy: 34, zone: { x: 25, y: 32, w: 4, h: 4 } },
  door1: { x: 2, y: 32, w: 2, h: 2 },
  // 2. Scales, blocks, dyes (level eight's dyes' room, moved 32 rows up and four tiles left; the player lands in its west nook and leaves by the door in that nook's floor).
  valve2: { x: 7 },
  scales2: { kind: 'scales', id: 'scales2', x: 19, y: 54, arm: 6, pan: { w: 4, h: 3 }, travel: 1, need: 250, leak: 'left', heavy: 'right' },
  tankY2: { x0: 6, y0: 39, x1: 18, y1: 44, o0: 12, o1: 13 },
  tankW2: { x0: 20, y0: 39, x1: 30, y1: 46, o0: 26, o1: 26 },
  gap2: { x: 12, t: 45 },
  door2: { x: 2, y: 66, w: 2, h: 2 },
  valve3: { x: 2, y: 70 },
  // 3. A lever, a flap, a pipe, a vine (nine's third room, moved 26 rows down and 17 tiles left).
  tank3: { x0: 10, y0: 68, x1: 21, y1: 75, o0: 15, o1: 16 },
  slab3: { x0: 10, x1: 23, y0: 78, y1: 83 },
  hinge3: { x: 16, y: 81 },
  lever3: { x: 23, y: 88 },
  mouth3: { x: 17, y: 90, w: 2, h: 1 },
  door3: { x: 2, y: 90, w: 2, h: 2 },
  // 4. The foot: the way in, the valve, the yellow's tank over the gap in the corridor, the pit with the well that wants green, and the pump.
  valveF: { x: 8 },
  tankYF: { x0: 12, y0: 100, x1: 21, y1: 109, o0: 16, o1: 17 },
  tankWF: { x0: 29, y0: 100, x1: 36, y1: 109, o0: 32, o1: 33 },
  gapF: { x: 16, y: 114 },
  weirsF: [21, 25],
  wheelYF: { cx: 29, cy: 116, zone: { x: 28, y: 114, w: 3, h: 4 } },
  well: { x: 28, y: 119, w: 8, h: 4 },
  rimF: { x: 36, y: 119, w: 1, h: 4 },
  pump: { mouth: { x: 37, y: 122, w: 2, h: 1 }, spout: { x: 44, y: 83, to: 'down' } },
  spout3: { x: 41, y: 113, to: 'right' },
  // 5. The climb home: the vine's shaft, the gallery the pump pours in, the door over the vine's top.
  vine5: { x: 53 },
  gallery: { x0: 34, x1: 51, y0: 82, y1: 89 },
  wheel5: { cx: 44, cy: 87.5, zone: { x: 43, y: 86, w: 3, h: 4 } },
  door6: { x: 52, y: 79, w: 3, h: 2 },
  // 6. Scales, a vine, a block and a secret.
  tankA6: { x0: 38, y0: 58, x1: 43, y1: 73, o0: 40, o1: 41 },
  tankB6: { x0: 43, y0: 48, x1: 54, y1: 53, o0: 48, o1: 49 },
  gap6: { x: 48, t: 54 },
  scales6: { kind: 'scales', id: 'scales6', x: 54, y: 67, arm: 5, pan: { w: 4, h: 3 }, travel: 2, need: 250, leak: 'left', heavy: 'right' },
  vine6: { x: 36 },
  door7: { x: 35, y: 44, w: 3, h: 2 },
  // The chamber is a shaft in the wall, its way in under its roof and its foot behind the pane: the golden gem lies at its foot, further from the way in
  // than the magnet reaches (44 pixels; it is 57 from a body in the hatch) and behind the rock of the wall's face from anyone on the vine.
  chamber: { x0: 31, y0: 47, x1: 33, y1: 56 },
  pane: { y0: 53, y1: 56 },
  secret: { x: 34, y: 47, w: 1, h: 2 },
  // 7. The fountain.
  nozzle: { x: 48 },
  exit: { x: 56 },
};

// The yellow's run along a gutter in the rock, as level eight draws it: a shaft a tank pours down, a gap in the slab under it that a block is
// set in, a tunnel over the slab the water runs along when the gap is plugged, and a hole at its far end. A weir stops a run and not a splash, and
// is a part (a door of `bars` that nothing opens), since the rules' flood cannot follow water over a wall drawn in tiles.
const SHAFT = 6;
const GUTTER = 4;
const WEIR_GAP = 1;
function gutter({ cut, fill }, { x, t, weirs, run, baffle = false }) {
  const y = t + SHAFT;
  const hole = x + run;
  cut(x, t, x + 1, y - 1);
  cut(x + 2, y - GUTTER, hole + 1, y - 1);
  cut(x, y, x + 1, y + 1);
  cut(hole, y, hole + 1, y + 1);
  for (const off of [0, 5]) weirs.push({ x: x + 2 + off, y, h: GUTTER - WEIR_GAP });
  if (baffle) fill(x + 4, y - GUTTER, x + 5, y - GUTTER, ROCK);
  return { a: { x, y }, hole: { x: hole, y } };
}

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;
  const parts = [];
  // A tank in carved rock, its inside cut out before its walls are painted; a grate in the mouth lets the water through and stops the player.
  const tankOf = (id, from, b, liquid) => {
    cut(b.x0 + 1, b.y0 + 1, b.x1 - 1, b.y1 - 1);
    const held = tank(b.x0, b.y0, b.x1, b.y1, b.o0, b.o1);
    fill(b.o0, b.y1, b.o1, b.y1, GRATE);
    return { kind: 'tank', id, from, ...(liquid ? { liquid } : {}), ...held };
  };
  const weirsOf = (list, prefix) => list.map((w, i) => ({ kind: 'bars', id: `${prefix}${i + 1}`, flavour: 'door', from: 'exit', x: w.x, y: w.y - w.h, w: 1, h: w.h }));
  const lamps = [];

  // The terrace in the sun on the left, and the shaft of the fountain on the right: one wall between them from the sky down.
  cut(2, 2, 29, R.terrace - 1);
  cut(34, 2, 61, R.r7 - 1);
  // Glass between the start and the exit, from the sky to the terrace's floor: the way home is in sight from the first step.
  fill(WALL.x0, 2, WALL.x1, R.terrace - 1, GLASS);

  // ---- 1. Dyes, blocks, a wheel. The hole from the terrace lands at the west end of a corridor four rows tall; the yellow's tank is carved in the
  // rock over it, the water's over the pit at its east end, and the way down is a door in the floor of the pit.
  cut(A.hole.x0, R.terrace, A.hole.x1, R.r1 - 5);
  cut(2, R.r1 - 4, 21, R.r1 - 1);
  cut(22, R.r1 - 4, 29, R.r1 + 3);
  const g1 = A.gap1;
  cut(g1.x, g1.y, g1.x + 1, g1.y + 4);
  drain(g1.x, g1.x + 1, g1.y + 5);
  // The gap is in a shaft as nine's fourth room's is: shut at its west but for a hatch the player walks through, and open at its east in the two rows over the floor.
  fill(g1.x - 1, R.r1 - 4, g1.x - 1, R.r1 - 3, ROCK);
  fill(g1.x - 1, R.r1 - 2, g1.x - 1, R.r1 - 1, HATCH);
  fill(g1.x + 2, R.r1 - 4, g1.x + 2, R.r1 - 3, ROCK);
  const tY1 = tankOf('tankY1', 'valve1', A.tankY1, 'yellow');
  // The water tank is opened by the wheel that wants yellow, as nine's is: with both wired to the valve a few drops of yellow reached the well in
  // the foot in 18 s of 2 starts with no block set (the foot's measurement, in the header).
  const tW1 = tankOf('tankW1', 'wheelY1', A.tankW1);
  // The pit's floor is rock under the wheel that wants yellow, so that the yellow runs on to meet the water, and drain past it.
  drain(26, 29, R.r1 + 4);
  // The way down is a door in the floor at the west end of the corridor, where the hole from the terrace lands: bars come down from the top of their box,
  // so shut they are a floor, and a player falls through only when they are wound out.
  cut(A.door1.x, A.door1.y, A.door1.x + 1, A.door1.y + 1);
  cut(2, R.r1 + 2, 3, R.r2 - 28);
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve1.x * TILE, y: R.r1 * TILE - 16, w: 16, h: 16 });
  parts.push(tY1, ...weirsOf(A.weirs1.map((x) => ({ x, y: R.r1, h: 1 })), 'weir1-'), tW1);
  const wy1 = A.wheelY1;
  const w1 = A.wheel1;
  parts.push({ kind: 'wheel', id: 'wheelY1', cx: wy1.cx * TILE, cy: wy1.cy * TILE, r: 8, zone: { ...wy1.zone }, need: 400, wants: 'yellow' });
  parts.push({ kind: 'wheel', id: 'wheel1', cx: w1.cx * TILE, cy: w1.cy * TILE, r: 12, zone: { ...w1.zone }, need: 1400, wants: 'green' });
  parts.push({ kind: 'bars', id: 'door1', flavour: 'door', from: 'wheel1', ...A.door1 });

  // ---- 2. Scales, blocks, dyes. Level eight's dyes' room: a tank of yellow and one of water in a mass of rock over two pans, a gutter between, a rib
  // between the pans. The player lands in the nook at its west and leaves by the door in that nook's floor.
  cut(2, R.r2 - 27, 29, R.r2 - 1);
  fill(6, R.r2 - 27, 31, R.r2 - 14, ROCK);
  const ty2 = A.tankY2;
  const tw2 = A.tankW2;
  cut(ty2.x0 + 1, ty2.y0 + 1, ty2.x1 - 1, ty2.y1 - 1);
  cut(tw2.x0 + 1, tw2.y0 + 1, tw2.x1 - 1, tw2.y1 - 1);
  const heldY2 = tank(ty2.x0, ty2.y0, ty2.x1, ty2.y1, ty2.o0, ty2.o1);
  const heldW2 = tank(tw2.x0, tw2.y0, tw2.x1, tw2.y1, tw2.o0, tw2.o1);
  fill(ty2.o0, ty2.y1, ty2.o1, ty2.y1, GRATE);
  fill(tw2.o0, tw2.y1, tw2.o1, tw2.y1, GRATE);
  // The water's own shaft, one tile wide, comes down beside the tunnel's hole to the right pan and takes nothing from the tunnel's run.
  cut(tw2.o0, tw2.y1 + 1, tw2.o1, R.r2 - 14);
  const wr2 = [];
  const gt2 = gutter({ cut, fill }, { x: A.gap2.x, t: A.gap2.t, weirs: wr2, run: 11, baffle: true });
  // A rib hung from the mass between the pans, to a tall player's height over the floor: a drop of water in the yellow's pan turns all of it green.
  fill(18, R.r2 - 13, 19, R.r2 - 4, ROCK);
  drain(4, 29, R.r2);
  cut(A.door2.x, A.door2.y, A.door2.x + 1, A.door2.y + 1);
  // The chute under the door to the third room, a valve in the way: the water of the third room and of the sixth is wired from it.
  cut(2, R.r2 + 2, 3, R.r3 - 10);
  parts.push({ kind: 'valve', id: 'valve2', x: A.valve2.x * TILE, y: R.r2 * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tankY2', from: 'valve2', liquid: 'yellow', ...heldY2 });
  parts.push({ kind: 'tank', id: 'tankW2', from: 'valve2', ...heldW2 });
  parts.push({ ...A.scales2 });
  parts.push({ kind: 'bars', id: 'door2', flavour: 'door', from: 'scales2', ...A.door2 });
  parts.push(...weirsOf(wr2, 'weir2-'));
  parts.push({ kind: 'valve', id: 'valve3', x: A.valve3.x * TILE, y: A.valve3.y * TILE, w: 16, h: 16 });

  // ---- 3. A lever, a flap, a pipe, a vine. Nine's third room: a tank over a slab whose mouth shaft ends in a grate over a pocket, the flap hung in the
  // pocket sending the stream down the left channel or the right, and a lever on the east that swings it. The left run goes to a sprout and a drain;
  // the right to the mouth of a pipe, which lays it at the foot of the vine across the wall.
  cut(2, R.r3 - 9, 29, R.r3 - 1);
  const t3 = A.tank3;
  const s3 = A.slab3;
  const h3 = A.hinge3;
  const tank3 = tankOf('tank3', 'valve3', t3);
  fill(s3.x0, s3.y0, s3.x1, s3.y1, ROCK);
  cut(t3.o0, t3.y1 + 1, t3.o1, s3.y0 - 1);
  fill(t3.o0, s3.y0, t3.o1, s3.y0, GRATE);
  cut(h3.x - 4, s3.y0 + 1, h3.x + 1, h3.y - 1);
  cut(h3.x - 4, h3.y, h3.x - 1, s3.y1);
  cut(h3.x + 1, h3.y, h3.x + 2, s3.y1);
  // The pillar under the hinge keeps the two ways apart on the floor.
  fill(h3.x, s3.y1 + 1, h3.x, R.r3 - 3, ROCK);
  fill(h3.x, R.r3 - 2, h3.x, R.r3 - 1, HATCH);
  drain(6, 9, R.r3);
  cut(A.mouth3.x, A.mouth3.y, A.mouth3.x + A.mouth3.w - 1, A.mouth3.y);
  cut(A.door3.x, A.door3.y, A.door3.x + 1, A.door3.y + 1);
  cut(2, R.r3 + 2, 3, R.foot - 5);
  parts.push(tank3);
  parts.push({ kind: 'flap', id: 'flap3', from: 'lever3', x: h3.x, y: h3.y, len: 3, a: 315, b: 225 });
  parts.push({ kind: 'lever', id: 'lever3', ...A.lever3 });
  parts.push({ kind: 'bars', id: 'door3', flavour: 'door', from: 'vine5', ...A.door3 });

  // ---- 4. The foot. A corridor four rows tall along the floor, the yellow's tank over a gap in it, two weirs, and at its east end a pit: the wheel
  // that wants yellow under the corridor's end (which opens the water tank), the well that wants green in the pit's floor, and beside it the mouth of
  // the pump. Nine's fourth room, with a well for its wheel; the crawl goes on under the wall to the vine's shaft.
  const F = R.foot;
  cut(2, F - 4, 27, F - 1);
  const gF = A.gapF;
  fill(gF.x - 1, F - 4, gF.x - 1, F - 3, ROCK);
  fill(gF.x - 1, F - 2, gF.x - 1, F - 1, HATCH);
  fill(gF.x + 2, F - 4, gF.x + 2, F - 3, ROCK);
  cut(gF.x, gF.y, gF.x + 1, gF.y + 4);
  drain(gF.x, gF.x + 1, gF.y + 5);
  // The west end is drained from wall to hatch: it is under the third room's door, and with that room's lever thrown back the stream that
  // runs on over its drain falls down the open door for good. Undrained, 1,274 particles stood here two minutes on and a player floated
  // too high to walk through the hatch to the gap.
  drain(2, gF.x - 2, F);
  cut(28, F - 4, 39, F + 8);
  cut(40, F - 4, 58, F - 1);
  const tYF = tankOf('tankYF', 'valveF', A.tankYF, 'yellow');
  const tWF = tankOf('tankWF', 'wheelYF', A.tankWF);
  parts.push({ kind: 'valve', id: 'valveF', x: A.valveF.x * TILE, y: F * TILE - 16, w: 16, h: 16 });
  parts.push(tYF, tWF);
  const wyF = A.wheelYF;
  parts.push({ kind: 'wheel', id: 'wheelYF', cx: wyF.cx * TILE, cy: wyF.cy * TILE, r: 12, zone: { ...wyF.zone }, need: 400, wants: 'yellow' });
  parts.push(...weirsOf(A.weirsF.map((x) => ({ x, y: F, h: 1 })), 'weirF'));
  // The rim of the well is a part for the rules' flood, as a weir is: what runs over it goes into the mouth of the pump.
  parts.push({ kind: 'bars', id: 'rimF', flavour: 'door', from: 'exit', ...A.rimF });
  parts.push({ kind: 'well', id: 'well', ...A.well, wants: 'green' });

  // ---- 5. The climb home. The vine's shaft is three tiles wide and 35 tall, drained under all three; the gallery beside it (a viewing room for the
  // third room across the wall) is where the pump pours over its wheel, and the wheel winds the door over the vine's top.
  const v5 = A.vine5.x;
  cut(v5 - 1, R.r6, v5 + 1, F - 1);
  drain(v5 - 1, v5 + 1, F);
  const ga = A.gallery;
  cut(ga.x0, ga.y0, ga.x1, ga.y1);
  drain(ga.x0, ga.x1, ga.y1 + 1);
  fill(WALL.x0, ga.y0 - 2, WALL.x1, ga.y1, GLASS);
  const pm = A.pump;
  parts.push({ kind: 'pipe', id: 'pump', mouth: { ...pm.mouth }, spout: { ...pm.spout }, pump: 'well', rate: 400, path: [{ x: 38, y: 123 }, { x: 47, y: 123 }, { x: 47, y: pm.spout.y }, { x: pm.spout.x, y: pm.spout.y }] });
  const w5 = A.wheel5;
  parts.push({ kind: 'wheel', id: 'wheel5', cx: w5.cx * TILE, cy: w5.cy * TILE, r: 16, zone: { ...w5.zone }, need: 900, wants: 'green' });
  parts.push({ kind: 'bars', id: 'door6', flavour: 'door', from: 'wheel5', ...A.door6 });
  parts.push({ kind: 'vine', id: 'vine5', x: v5, y: F - 1, height: R.foot - R.r6, lean: 'left', need: NEED_PIPED });
  parts.push({
    kind: 'pipe',
    id: 'pipe3',
    mouth: { ...A.mouth3 },
    spout: { ...A.spout3 },
    path: [{ x: 18, y: 91 }, { x: 62, y: 91 }, { x: 62, y: 116 }, { x: 41, y: 116 }, { x: 41, y: 113 }],
  });

  // ---- 6. Scales, a vine, a block and a secret. The tall cave of the pans at the east, the low one at the west (the vine's tank over it, its stream
  // run along the floor to the vine's foot), the shaft of the vine against the wall, and the hatch at the wall's side higher than a burn reaches.
  cut(45, R.r6 - 17, 61, R.r6 - 1);
  cut(38, R.r6 - 5, 44, R.r6 - 1);
  // The strip beside the tank over the crawl, two tiles wide with the pan's west wall at its east side: where the player flies up to the pan's wall.
  cut(44, R.r6 - 17, 44, R.r6 - 6);
  const v6 = A.vine6.x;
  cut(v6 - 1, R.r7, v6 + 1, R.r6 - 1);
  drain(v6 - 1, v6 + 1, R.r6);
  drain(45, 51, R.r6);
  drain(55, 61, R.r6);
  const ta = A.tankA6;
  const tb = A.tankB6;
  parts.push(tankOf('tankA6', 'valve3', ta));
  fill(ta.o1 + 1, ta.y1 + 1, ta.o1 + 1, ta.y1 + 3, ROCK);
  fill(ta.o1 + 1, ta.y1 + 4, ta.o1 + 1, R.r6 - 1, HATCH);
  cut(tb.x0 + 1, tb.y0 + 1, tb.x1 - 1, tb.y1 - 1);
  const heldB = tank(tb.x0, tb.y0, tb.x1, tb.y1, tb.o0, tb.o1);
  fill(tb.o0, tb.y1, tb.o1, tb.y1, GRATE);
  parts.push({ kind: 'tank', id: 'tankB6', from: 'valve3', ...heldB });
  const wr6 = [];
  const gt6 = gutter({ cut, fill }, { x: A.gap6.x, t: A.gap6.t, weirs: wr6, run: 11 });
  parts.push(...weirsOf(wr6, 'weir6-'));
  parts.push({ ...A.scales6 });
  parts.push({ kind: 'vine', id: 'vine6', x: v6, y: R.r6 - 1, height: R.r6 - R.r7, lean: 'left', need: NEED });
  parts.push({ kind: 'bars', id: 'door7', flavour: 'door', from: 'scales6', ...A.door7 });
  // The secret: a chamber in the wall, its foot seen through a pane from the second room, its way in a hatch two tiles tall in the wall's face on the
  // shaft, under the chamber's roof: the player walks in off a leaf, drops to the gem, and flies back up and out along the roof.
  const ch = A.chamber;
  cut(ch.x0, ch.y0, ch.x1, ch.y1);
  fill(WALL.x0, A.pane.y0, WALL.x0, A.pane.y1, GLASS);
  fill(A.secret.x, A.secret.y, A.secret.x, A.secret.y + 1, HATCH);
  parts.push({ kind: 'falsewall', id: 'secret', ...A.secret });
  // The windows: the second room's east end looks through the wall into the shaft of the sixth room's vine, the first room's corridor into the
  // fountain's shaft.
  fill(WALL.x0, R.r2 - 8, WALL.x1 + 1, R.r2 - 1, GLASS);
  fill(WALL.x0, R.r1 - 4, WALL.x1, R.r1 - 1, GLASS);

  // ---- 7. The fountain: its nozzle in a drained floor, a pillar against its east side the player is walked into and rides up beside, and at the
  // head a ledge off the east wall, of grate so the spray falls through, with the exit on it.
  drain(38, 61, R.r7);
  const nz = A.nozzle.x;
  fill(nz + 1, R.terrace + 2, nz + 1, R.r7 - 1, ROCK);
  fill(nz + 1, R.terrace, 61, R.terrace, GRATE);
  fill(58, R.terrace + 1, 61, R.terrace + 1, ROCK);
  parts.push({ kind: 'fountain', id: 'fountain', from: 'door1', x: nz, y: R.r7, rise: RISE });

  // ---- The level's own: the blocks, the sprouts, the gems, the exit, the pictures on the walls and the lamps.
  parts.push({ kind: 'block', id: 'blocks', count: 4, plan: [[[g1.x, g1.y]], [[gt2.a.x, gt2.a.y]], [[gF.x, gF.y]], [[gt6.a.x, gt6.a.y]]] });
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(10, R.r3), ground(39, R.r6), ground(44, R.r7)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    [10, 13, 0],
    [22, 12, 0],
    [6, 29.5, 0],
    [3.5, 22, 0],
    [4, 55, 1],
    [27.5, 63, 1],
    [8, 60, 1],
    [5, 86, 2],
    [27, 87, 2],
    [20.5, 87, 2],
    [10, 111, 3],
    [48, 111, 3],
    [49, 88, 3],
    [53, 76, 4],
    [40, 77, 4],
    [36, 62, 4],
    [40, 41, 5],
    [55, 14.2, 5],
    [58, 14.2, 5],
    [32.5, 55, 5, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x: x * TILE, y: y * TILE, ...(gold ? { gold } : {}), stage }));
  const murals = [
    { kind: 'mural', id: 'mural-valve', x: 14 * TILE, y: 12 * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-mix', x: 11 * TILE, y: (R.r1 - 3) * TILE, show: 'mix', until: 'wheel1' },
    { kind: 'mural', id: 'mural-scales', x: 8 * TILE, y: (R.r2 - 12) * TILE, show: 'scales', until: 'door2' },
    { kind: 'mural', id: 'mural-lever', x: 24 * TILE, y: (R.r3 - 8) * TILE, show: 'lever', until: 'lever3' },
    { kind: 'mural', id: 'mural-vine', x: 26 * TILE, y: (R.r3 - 8) * TILE, show: 'vine', until: 'vine5' },
    { kind: 'mural', id: 'mural-pump', x: 2 * TILE, y: (F - 8) * TILE, show: 'pump', until: 'wheel5' },
    { kind: 'mural', id: 'mural-fountain', x: 40 * TILE, y: (R.r7 - 8) * TILE, show: 'fountain', until: 'fountain' },
  ];
  const lampAt = [[8, 8], [20, 8], [44, 8], [56, 8], [14, 30], [26, 30], [6, 34], [8, 56], [20, 60], [28, 62], [8, 86], [20, 86], [26, 86], [10, 111], [24, 111], [34, 111], [46, 111], [40, 86], [48, 86], [42, 76], [54, 72], [36, 60], [40, 30], [56, 30]];
  lamps.push(...lampAt.map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 })));
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: R.terrace * TILE - 40, w: 24, h: 40 };

  // The pipes first: a pipe names itself in the mask's four high bits, and only the first fifteen sources can be named.
  const pipes = parts.filter((p) => p.kind === 'pipe');
  const rest = parts.filter((p) => p.kind !== 'pipe');
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 8 * TILE, y: R.terrace * TILE - T.playerH },
    parts: [...pipes, ...rest, ...sprouts, ...gems.map(({ stage, ...m }) => m), exit, ...murals, ...lamps],
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 14 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'doorOpen', id: 'door1', say: 'MIXED' },
  { event: 'doorOpen', id: 'door2', say: 'NEEDLE' },
  { event: 'vineGrown', id: 'vine5', say: 'HOME' },
  { event: 'doorOpen', id: 'door6', say: 'PUMP' },
  { event: 'doorOpen', id: 'door7', say: 'LIFT' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, from the play (tools/plays/ten.mjs, GPU, 2026-11-21): runs at speed 4 won in
// 300.2 to 315.0 seconds and one at speed 1 in 302.9, with every gem and the golden one, each waiting thirty seconds five times to see that nothing opens;
// gold a little under that, silver half as long again and bronze twice. No person has played against them.
const MEDALS = [
  { name: 'gold', time: 285 },
  { name: 'silver', time: 450 },
  { name: 'bronze', time: 600 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  const F = R.foot;
  const terrace = { say: 'the terrace', rest: box(2, 3, 30, R.terrace) };
  const r1 = { say: 'the first room', rest: box(2, R.r1 - 4, 30, R.r1 + 4) };
  const r2 = { say: 'the second room', rest: box(2, R.r2 - 27, 30, R.r2) };
  const r3 = { say: 'the third room', rest: box(2, R.r3 - 9, 30, R.r3) };
  const foot = { say: 'the foot', rest: box(2, F - 4, 59, F) };
  const pit = { say: "the foot's pit", rest: box(28, F - 4, 40, F + 9) };
  const shaft5 = { say: "the vine's shaft", rest: box(52, R.r6 + 1, 55, F) };
  const gallery = { say: 'the gallery', rest: box(34, 82, 52, 90) };
  const r6 = { say: 'the sixth room', rest: box(38, R.r6 - 17, 62, R.r6) };
  const shaft6 = { say: "the sixth room's shaft", rest: box(35, R.r7 + 2, 38, R.r6) };
  const chamber = { say: 'the chamber in the wall', rest: box(AT.chamber.x0, AT.chamber.y0, AT.chamber.x1 + 1, AT.chamber.y1 + 1) };
  const r7 = { say: "the fountain's shaft", rest: box(34, R.terrace + 1, 62, R.r7) };
  const ledge = { say: 'the ledge in the sun', rest: box(50, 3, 62, R.terrace) };
  const W1 = ['valve1', 'tankY1', 'wheelY1', 'tankW1', 'wheel1', 'fountain'];
  const W2 = [...W1, 'valve2', 'tankY2', 'tankW2', 'scales2'];
  // The sixth room's tanks are opened by the valve in the chute to the third room, and its vine is grown long before the player comes to it: they
  // are worked from the third room on, so that what the proof says is out of reach there is out of reach with that vine grown.
  const W3 = [...W2, 'valve3', 'tank3', 'lever3', 'flap3', 'vine5', 'tankA6', 'tankB6', 'vine6'];
  const W4 = [...W3, 'valveF', 'tankYF', 'wheelYF', 'tankWF', 'well', 'pump', 'wheel5'];
  const W5 = [...W4, 'scales6'];
  const everything = (n) => later(n);
  return [
    { name: 'start', worked: [], reach: ['valve1', terrace, r1, ...at(0)], not: [r2, r3, foot, pit, shaft5, gallery, r6, shaft6, chamber, r7, ledge, 'exit', ...everything(0)] },
    { name: 'the first door open', hint: [{ id: 'valve1' }, { id: 'wheelY1' }, { id: 'fountain' }, { id: 'wheel1' }], worked: W1, reach: ['valve2', r2, ...at(1)], not: [r3, foot, pit, shaft5, gallery, r6, shaft6, chamber, r7, ledge, 'exit', ...everything(1)] },
    { name: 'the second door open', worked: W2, reach: ['valve3', 'lever3', r3, ...at(2)], not: [foot, pit, shaft5, gallery, r6, shaft6, chamber, r7, ledge, 'exit', ...everything(2)] },
    { name: 'the third door open', hint: [{ id: 'valve3' }, { id: 'lever3' }, { id: 'flap3' }, { id: 'vine5' }], worked: W3, reach: ['valveF', foot, pit, shaft5, gallery, ...at(3)], not: [r6, shaft6, chamber, r7, ledge, 'exit', ...everything(3)] },
    { name: 'the pump turned', hint: [{ id: 'valveF' }, { id: 'wheelYF' }, { id: 'well', share: 0.25 }, { id: 'wheel5' }], worked: W4, reach: [r6, shaft6, ...at(4)], not: [r7, ledge, 'exit', ...later(4).filter((id) => !gold.includes(id))] },
    { name: 'the needle up', worked: W5, reach: [r7, ledge, 'exit', ...at(5)], not: [] },
    // Off the main line: the chamber in the wall, come to by the sixth room's vine from its top leaves, and the golden gem in it.
    { name: 'the chamber in the wall', aside: true, worked: W4, reach: [chamber, ...gold], not: [] },
  ];
}

export default { id: 'ten', name: 'Confluence', build };
