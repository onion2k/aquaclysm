// Level sixteen, Reservoir: one journey west to east, a wide level (180 tiles across and 64 down, as levels one to five are). It assumes the twin burner, the magnet and the
// ember, and the player holds three blocks (two are set in the third room and one in the fifth). The start is at the far west, in a cave on the low tier, under the one great tank of the level; the
// exit is on a terrace in the sun at the far east, forty-two tiles higher. Content only, as the levels before it are: its tiles, its parts in the order the game steps them, and
// the `stages` that tools/reach.mjs proves. Three tiers: the low floor at row 52, the mid floor at row 30, the terrace's at row 10.
//
//   1. the raft      the valve at the foot of a shaft (six wide, 26 tall) opens the great tank (3,102 particles) over it; a pipe lays its water at the shaft's top, the shaft fills
//                    and the raft whose deck the player stands on carries them twenty-two tiles to the mid tier, where a gallery runs east; the chute at its end drops the player
//                    into the sluice cave on the low tier again
//   2. the sluice    the shaft's east wall has a board at its foot (`bars`, wired from a treadle). A crate on the cave's floor is shoved west onto the plate, the board opens, and
//                    the shaft's water runs out over a lip and falls through a wheel into a pit. The wheel opens the door to the vine's cave and pumps a pipe whose mouth is in the
//                    pit's floor: the water goes on, through the rock, to the scales
//   3. the ladder    two gaps in series. The tank's stream falls through a gap in a shaft into a pit and is lost; a block set in it from inside stands the stream on the floor, and it
//                    runs out of the shaft and drops through a hole onto a second gap in the floor of a lower cave and is lost again; a block set in that from inside (dry: the player
//                    drops into the lower cave by a chute, sets it, and climbs out) sends it over a weir along the lower floor to the foot of a vine thirty tiles tall, the way up to the hall
//   4. the scales    the hall. The right pan of a pair of scales is filled by the pipe from the sluice's pit (a pan holds about 365), a slab of ice weighing 320 lies in the left; the
//                    needle is a door in the hall's floor, shut where the needle rests (0.54 to 0.60: the findings say why it is no one number). Burnt (the down burn from the slab's top), the left pan leaks its water away, the needle goes to
//                    its stop and the door opens: the way down to the dye room
//   5. the dyes      the yellow's tank over a shaft with a block's gap in its floor: with no block the yellow falls into a pit and is lost; with it the stream runs out of the
//                    shaft and along the floor, over a weir, into the grated mouth of a pipe, which carries it up through the rock and lays it over the water's fall; the water's small
//                    tank, opened by its own valve, falls beside it, and the wheel that wants green under the two winds in five seconds and winds the door to the tide
//   6. the tide      a valve on the wall opens a tank over a basin, six by six, whose floor is a door of bars wired from a float that calls 'drain': it fills, opens, empties onto a
//                    wheel and shuts, every 4.8 s; the wheel winds on the first turn and the fountain at the east end of the room, wired from it, carries the player forty-three
//                    tiles up its column to the terrace and the exit
//   secrets          the golden gem is in a nook behind a false wall under the sluice's pit, entered by a hatch at the pit's foot and a door behind it wired from a float on the pit (meant to open only while the pit is drained, and measured always open: below); three plain gems are in
//                    a nook behind a false wall over the left pan in the hall, entered by a hatch across a one-tile gap from the pan's wall when the burnt slab has let the pan rise
//
// Where it is not what plans/fifteen-sixteen.md drew, and why:
//   - Rooms four to six have tanks of their own and the water is not one body to the end. The plan asked to measure it first, in a made-up level in the lab (a tank 20 wide and 8
//     tall, 5,082 particles, over a basin 37 wide with a gate of two tiles at the foot of its east wall, then a flat floor of 30 tiles and a pit 23 wide, nothing draining): 4,881
//     lay in the basin before the gate was opened, and 3.6 s after it 3,433 were there, 1,149 on the floor and 299 in the pit; 2,016, 1,161 and 1,704 at 7.2 s; 1,372, 824 and 2,685
//     at 11.8 s; 1,064, 636 and 3,181 at 22 s; 879, 482 and 3,520 at 43 s; and 767, 439 and 3,675 at 63 s, still creeping on at about a particle a second, 201 in the tank all the
//     while. A quarter of the body stays behind as film over 67 tiles of flat floor, which is more than the tenth the plan allows. It stood level in the pit (4.4 tiles of the
//     pit's seven, the surface 52.5 to 53.8 rows) and a crate set on the floor in the first 30 tiles was floated onto the pit by the stream and rode its surface (x 731, y 413), so
//     what the water does for a crate it does at that distance. So the carry of rooms one to three is short or by pipe (the shaft's 3,000 into the sluice pit's 2,850 in ten
//     seconds, 4 per cent film, measured before the pipe was added; a pipe loses none: what comes into its mouth comes out of its spout, at its rate), and from the fourth on each
//     basin has its tank: the plan's fallback, which the user may want to look at again.
//   - Three of the plan's six blocks are used (the player holds three, in three groups of the `block`'s plan): the vine cave has two gaps in series, each held with the other set (a
//     stream turned from a pit to the floor, then from a second pit to the vine's foot, the second set dry from the lower cave and the first from inside its shaft), and the dye
//     room's yellow is stood on a block and sent along the floor into a pipe, which carries it up to the water's fall. A fourth group and more were not added: a stream turned between
//     two vessels by which of two gaps is plugged splits half each way while neither is plugged, and a room that wants a colour or a vine would take the half, so it could not be held.
//   - The golden gem is reached only while the pit is drained: the nook's passage has a door of `bars` wired from a float that calls 'fill' on the pit (it says 1 under a fifth of the
//     pit's box and 0 over a half), meant to be shut while the sluice's 3,000 stand in the pit. Measured on 2026-11-24 by whoever merged it, every step for forty seconds after the sluice let go in two starts:
//     the pit stood at 0.19 and 0.20 of its box at the most, since the pipe takes the water as fast as it comes, the float never said 0, and the door never shut.
//     The gem is not gated in play. The proof, whose pit is dry, finds it open.
//   - The nook of plain gems over the left pan is not reached only by the pan, and cannot be by this kit: a pan travels at most two tiles here (a lift or a pan of fourteen's travels
//     twenty-two), a hatch two tiles from the pan's top is reached by any burn from the hall's floor, and a lid over the pan's mouth to forbid the burn leaves its raised top two
//     tiles clear (the scales' lint) and still a hop of a tile from the wall of the pan at its partial tilt. The pan is the way in a player who looks for it finds, and the proof's stage
//     asks for it with the slab burnt. (Nothing was built to test the lid; the numbers are the lint's and the tilt's.)
//
// What building it found, each on the real liquid on the GPU (2026-11-24, with another builder's plays on the same GPU), for the next level that carries water:
//   - A raft rises from the first particles of its vessel, and a stream in flight counts (CLAUDE.md has it from level fourteen; found again here): its tank poured straight into the
//     shaft and the raft's deck was a tile up before a player who had walked into the valve had walked onto it, and they floated in the shaft's east side with the jet spent
//     (x 203 against a deck ending at 200). The tank pours into a pipe's mouth with `rate: 160` and the pipe lays at the shaft's top, which takes 13.6 to 14.2 s to the top,
//     and every play since boarded.
//   - A valve beside the deck is touched by whatever lands on it: the play flew the shaft's gem first and landed on the valve, and the raft was 14 s up when the player was ready.
//     The gem is taken on the ride. And a valve on the floor of a room's walk is touched by every walk: the tide room's is on the wall, four tiles up (3 starts of 3 of the untouched
//     hold held 180 s only after it was moved; before it every walk had opened the tank).
//   - A stream that runs past a gap takes only part of it, and one that falls onto it takes all: the second gap was first drawn in the lower floor under a hole in the upper floor two
//     tiles east of the first gap's shaft, and the stream, running out of the shaft and across the hole, jumped it: with the second block missing the vine grew four leaves in ten
//     seconds. The hole is now directly at the shaft's opening with a wall at its east side, so that the stream drops into it and onto the second gap (0 of a tile in 180 s, 3 starts in
//     3). A vine's run past its last weir is 13 tiles, not 9: at 9 the stream at the foot held the climber on the floor with the jet burning (fuel to nought, then twelve seconds out of
//     time, in three plays), at 12 or more it was climbed in 12 s. A vine that leans right at the cave's end leaves the player to the right.
//   - A weir stops the trickle past a gap: with the first block short the vine drank 0.07 to 0.17 of a tile in 180 s (a few particles of splash over the shaft's opening), and in the
//     dye room the wheel wound to 0.05 in 60 s; a weir a tile high a few tiles out (as level nine's second room has) took the first to 0.00 to 0.18 and the second to 0.0007 to 0.018.
//   - A crate beside the chute's landing is shoved by it: at x 416 beside a landing at 448 the play's flights pushed it east into the next room, and the plate was never pressed; at 408
//     it was shoved west onto the plate in 0.5 s every play and the board stayed open with the stream running.
//   - A pan is a roof: the left pan hangs over the hall's floor from x 88 to 93 with its bottom 24 pixels over the floor, and a flight from the west goes under it and into it (fuel
//     to nought). The way onto the slab is along the floor to between the pans, then up and over, a climb of 80 pixels (104 was past one tank's burn at that angle).
//   - A pan four wide and three deep holds about 365 at rest and a slab of its size weighs 320: the right pan filled by the pipe against the slab stood the needle at a tilt of
//     0.55 (the door at 0.55, shut for 180 s in 3 starts of 3), and after the burn the left pan held 68 to 93, the tilt was 1.00 and the door open 7.7 to 8.1 s after the burn (5.6
//     to 6.0 s of down burn from the slab's top). A pan fed by a pipe overflows and its stream splashes: the hall's floor is drain between the pans and under the right (x 100 to
//     115), and under the left; with drain only under the pans the splash ran across the middle of the floor as a sheet.
//   - Where the needle rests against the slab is a spread and not a number (2026-11-29, a play traced every frame and 59 rests read on the GPU). The slab is ice in the level
//     and does not move, and a pan weighs only the cells of it inside the pan where the pan is: with nothing in the right pan the left sinks at once to a tilt of 0.14, six
//     cells down, weighing 192; it is lifted only in a stride (a pan that weighs more than a film is), so it waits until the right pan, filling, has the aim half the scale
//     over it (311 in the right pan, three seconds after the stream came), then rises in a third of a second through level (352) and stops where it meets the smoothed aim, a cell or
//     two over level: 320 weighed at 0.536 to 0.584 in 58 rests, 288 at 0.603 in one. After that nothing stirs it: the aim stands at about 0.60 and a stride wants 0.5 more, and
//     6,000 made-up fillings in Node (a ramp of 40 to 500 a second to 340 to 400, noise to 60, 2 to 24 steps late) rested at 0.50 to 0.69, none stirring in the minute after.
//     The door is two tiles of `bars` in the floor, a floor to the player and to the water until 0.94, so every one of those rests is shut. Each cell the pan rises loses a
//     row of the slab, 32 lighter, which says 0.064 more tilt, and a cell is 0.0625: only the stride keeps the pan from climbing its own answer (with `T.scalesStride` at 1 in
//     the page the needle crept a cell at a time, unburnt, to 0.64 in ten seconds, 0.71 in fifty and 0.78 in two minutes). A slab's scales rest on the stride, and a level
//     that wants a door held by one keeps the door's passing tilt far over where one stride can leave the needle.
//   - The tide: a basin 6 by 6 under a mouth one tile wide, its floor two tiles of bars wired from a float (`high` 0.8, `low` 0.2) over a wheel two wide, turns every 4.8 s and is
//     open 1.3 to 1.4 s; the first dump winds a wheel of 500, 1.0 to 3.3 s after the valve in the plays, and the fountain wired from that wheel stays on, which a fountain wired from
//     the float would not (it would run 1.4 s of every 4.8).
//   - Every drain on the route goes home to the great tank, and the count says where each tank's water lies after five minutes (below). Two rooms leaked at first. The scales' door
//     in the hall's floor lets the hall's overflow down its chute once it is open, and with no drain where it lands 2,186 particles of the great tank stood in the dye room after
//     five minutes (the tank held 143); the landing is grate over a drain now (x 112 to 121) and 20 to 32 lie in the room, 36 to 47 in the chute. The fountain's spray falls across
//     the tide room, and what lay on its floor west of the shaft crept out under the door into the dye room, 69 particles at thirty seconds and 271 at five minutes: the whole floor
//     of the room is grate over a drain now, and none is in the dye room (0 of the fountain's at every count to 300 s, 1 to 4 elsewhere).
//   - Held for 180 seconds of the game with one thing short, each begun alone from the beat's kept start (`SIXTEEN_HOLD=180 SIXTEEN_HOLD_ONLY=1`, and `SIXTEEN_SHORT=g2` or `g5`
//     for the block the start leaves out; 2026-11-24, another builder's plays on the same GPU, load 2 to 4): the sluice with the crate off the plate, 3 starts in 3 (the board 0, the door
//     0, the wheel 0.000, the raft up); the vine's cave with the first block short and the second set, 3 in 3 (the vine 0.08, 0.08 and 0.18 of a tile of thirty, no leaf, its foot reading
//     0), and with the second short and the first set, 3 in 3 (the vine 0 tiles, no leaf); the dye room with the yellow alone behind its block, 20 in 20 (the wheel 0.000, the door 0,
//     the water's tank shut), and with the block short and both valves open, 3 in 3 (the wheel 0.0007, 0.011 and 0.018 of its need, the pipe passing 0.05 to 0.09 of its rate: the
//     splash that still gets past the weir). The play waits for the nook's door and finds it open (1.00) once the pit is drained; it was not seen shut with the pit full.
//   - Each room's water counted with every particle placed by its source (`censusAt()` and each particle's tag through `sourceOf`, from the kept start of the beat with one thing short,
//     five minutes of the game on the GPU at speed 4, the particles placed in the room whose tile box they lie in), on the level as it stands: the sluice with the crate off, 2,994 of
//     the great tank in its shaft and 108 in its tank at 25 s and at 300 s, nothing anywhere else, and the vine's tank 2,016 in its tank; the vine's cave with the valve open and no block
//     set, the great tank's 3,102 over its loop (hall 862, tank 433, shaft 371, sluice 67, pit 66, 43 elsewhere, 2 in the dye room) and the vine's tank's 2,016 in its tank (669), the
//     cave (172) and the first gap's pit (73); the dye room with the yellow's valve open and the block short (the slab's 313 particles gone for good, as `back: null` says), the great
//     tank's water hall 684, tank 436, shaft 375, pit 71, sluice 53, chute 37, 38 in the dye room and 59 elsewhere, and the yellow's 2,016 in its tank (670), the room (203, the stream
//     down its shaft) and the gap's pit (95): none left any room.
//   - The stuck hunt (`node tools/wander.mjs --level sixteen --along --gpu`, 2026-11-24): every one of the nine stages swept to its end along the play, 7, 40, 52, 52, 85, 92, 12, 97 and
//     114 places asked from by stage, found nothing. Its first sweeps on an earlier shape named two findings that were the stages' and not the level's, as `CLAUDE.md` says of a one-way
//     drop: the mid gallery named as a place (the chute out of it is not flown back up: it is proved by its gems), and an aside after the burn asked, with the question of the stage
//     before it, the hall of places in the dye room below the open door (the nook is part of the stage that begins with the slab burnt, whose question both answer).
//   - Sources, sensors and particles, as the rule counts them: 10 sources of 16, 22 sensors of 32 and 12,210 particles of 20,000 (the great tank's 3,102, the vine's tank 2,016, the
//     slab's 384, the yellow's tank 2,016 and the water's 108, the tide's 1,554, the fountain's 3,030).
import { sheet, maskOf, TILE, ROCK, HATCH, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

export const F = { low: 52, mid: 30, high: 10 };

export const AT = {
  start: { x: 5 },
  // Room 1: the shaft the raft rides, the great tank over it.
  shaft: { x0: 20, x1: 25, top: 26 },
  tank1: { x0: 14, y0: 13, x1: 26, y1: 23, o0: 16, o1: 16 },
  pipe1: { mouth: { x: 15, y: 25, w: 3, h: 1 }, spout: { x: 25, y: 26 }, rate: 160 },
  valve1: { x: 20 },
  raft1: { x: 22, w: 3 },
  board: { x: 26, y: 50, w: 1, h: 2 },
  // Room 2: the sluice cave, the pit with the wheel, the plate with the pillar at its west end, the crate, the chute from the gallery, the door.
  pit: { x0: 29, x1: 39, top: 52, mouth: 60 },
  floatPit: { x: 29, y: 53, w: 11, h: 8, high: 0.5, low: 0.2 },
  nookDoor: { x: 42, y: 59 },
  wheel2: { cx: 32, cy: 55, zone: { x: 29, y: 53, w: 4, h: 4 } },
  plate: { x: 47, w: 3 },
  pillar: { x: 46 },
  crate: { x: 51 },
  chute: { x0: 55, x1: 56 },
  door2: { x: 57 },
  nook1: { x0: 41, x1: 48, y0: 58, y1: 60, hatch: 40 },
  // Room 3: level nine's second room, moved.
  tank3: { x0: 59, x1: 68, y0: 36, y1: 45, o0: 63, o1: 64 },
  gap3: { x: 63, y: 52 },
  gap3b: { x: 66, y: 60 },
  weir3: { x: 70 },
  hole: { x0: 66, x1: 67 },
  hole2: { x0: 60, x1: 61 },
  lower: { x0: 60, x1: 80, y0: 57, y1: 59, floor: 60 },
  vine3: { x: 82 },
  valve3: { x: 58 },
  // Room 4: the hall on the mid tier, the scales and the slab, the door in the floor.
  hall: { x0: 76, x1: 119, y0: 14 },
  scales4: { kind: 'scales', id: 'scales4', x: 101, y: 19, arm: 10, pan: { w: 4, h: 3 }, travel: 2, need: 250, leak: 'left', heavy: 'right' },
  slab: { x: 89, y: 22, w: 4, h: 3 },
  spout: { x: 110, y: 16 },
  door3: { x: 116, y: 30, w: 2, h: 2 },
  nook2: { x0: 77, x1: 85, y0: 17, y1: 19, hatch: 86 },
  // Room 5: level thirteen's fourth room, moved by (+114, -72).
  tankY: { x0: 123, y0: 36, x1: 132, y1: 45, o0: 127, o1: 128 },
  gap5: { x: 127, y: 52 },
  pipe3: { mouth: { x: 136, y: 52, w: 4, h: 1 }, spout: { x: 142, y: 35 }, rate: 150 },
  tankW: { x0: 141, y0: 31, x1: 145, y1: 33, o0: 142, o1: 143 },
  wheel5: { x: 142, y: 40, w: 3, h: 4, drain: 44 },
  valveY: { x: 122 },
  valveW: { x: 148 },
  door4: { x: 154 },
  // Room 6: the tide and the fountain.
  tank6: { x0: 155, y0: 14, x1: 163, y1: 22, o0: 159, o1: 159 },
  basin: { x0: 157, x1: 162, y0: 30, y1: 35 },
  bars6: { x: 159, y: 36, w: 2, h: 1 },
  wheel6: { x: 159, y: 37, w: 2, h: 4, drain: 41 },
  valve6: { x: 157, y: 45 },
  fountain: { x: 174, rise: 43, x0: 166, x1: 174 },
  exit: { x: 176 },
};

export function build(over = null) {
  const { tiles, fill, tank, drain, size } = sheet();
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = over ? { ...AT, ...over } : AT;
  const parts = [];
  const gems = [];
  const lamps = [];
  const tankOf = (id, from, b, liquid) => {
    cut(b.x0 + 1, b.y0 + 1, b.x1 - 1, b.y1 - 1);
    const held = tank(b.x0, b.y0, b.x1, b.y1, b.o0, b.o1);
    fill(b.o0, b.y1, b.o1, b.y1, GRATE);
    return { kind: 'tank', id, from, ...(liquid ? { liquid } : {}), ...held };
  };
  const gem = (tx, ty, stage, gold = false) => gems.push({ kind: 'gem', id: `gem${gems.length + 1}`, x: tx * TILE, y: ty * TILE, ...(gold ? { gold } : {}), stage });
  const lamp = (tx, ty) => lamps.push({ kind: 'lamp', id: `lamp${lamps.length + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });

  // The terrace and the fountain's shaft, cut first: later sections paint over what they meet.
  cut(150, 2, 177, F.high - 1);

  // ---- Room 1: the start cave, the raft shaft, the great tank, the gallery on the mid tier.
  cut(2, 43, 18, 51);
  fill(19, 50, 19, 51, HATCH);
  const s = A.shaft;
  cut(s.x0, s.top, s.x1, F.low - 1);
  const t1 = tankOf('tank1', 'valve1', A.tank1);
  cut(15, A.tank1.y1 + 1, 17, A.pipe1.mouth.y);
  cut(26, 27, 26, 29);
  cut(27, 21, 62, 29);
  cut(A.board.x, A.board.y, A.board.x, A.board.y + 1);
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve1.x * TILE, y: F.low * TILE - 16, w: 16, h: 16 }, t1);
  parts.push({ kind: 'raft', id: 'raft1', x: A.raft1.x * TILE, y: F.low * TILE - 4, w: A.raft1.w * TILE, h: 4, travel: (F.low - F.mid) * TILE - 2, vessel: { x: s.x0, y: s.top, w: s.x1 - s.x0 + 1, h: F.low - s.top } });

  // ---- Room 2: the sluice cave.
  cut(27, 43, 56, 51);
  const p = A.pit;
  cut(p.x0, p.top, p.x1, p.mouth);
  cut(A.chute.x0, F.mid, A.chute.x1, 42);
  cut(A.plate.x, F.low, A.plate.x + A.plate.w - 1, F.low);
  fill(A.pillar.x, 50, A.pillar.x, 51, ROCK);
  cut(A.door2.x, 50, A.door2.x, 51);
  const n1 = A.nook1;
  cut(n1.x0, n1.y0, n1.x1, n1.y1);
  fill(n1.hatch, n1.y1 - 1, n1.hatch, n1.y1, HATCH);
  const w2 = A.wheel2;
  parts.push({ kind: 'treadle', id: 'plate', x: A.plate.x, y: F.low, w: A.plate.w });
  parts.push({ kind: 'bars', id: 'board', flavour: 'gate', from: 'plate', ...A.board });
  parts.push({ kind: 'wheel', id: 'wheel2', cx: w2.cx * TILE, cy: w2.cy * TILE, r: 14, zone: { ...w2.zone }, need: 400 });
  parts.push({ kind: 'bars', id: 'door2', flavour: 'door', from: 'wheel2', x: A.door2.x, y: 50, w: 1, h: 2 });
  parts.push({ kind: 'crate', id: 'crate', x: A.crate.x * TILE, y: F.low * TILE - 8 });
  const fp = A.floatPit;
  parts.push({ kind: 'float', id: 'floatPit', ...fp, calls: 'fill' });
  parts.push({ kind: 'bars', id: 'nookDoor', flavour: 'door', from: 'floatPit', x: A.nookDoor.x, y: A.nookDoor.y, w: 1, h: 2 });
  parts.push({ kind: 'falsewall', id: 'secret1', x: n1.hatch, y: n1.y0 - 1, w: n1.x1 - n1.hatch + 2, h: n1.y1 - n1.y0 + 3 });

  // ---- Room 3: two gaps in series. The tank's stream falls through the first gap into a pit and is lost; a block in it stands the stream on the floor, and it runs out
  // of the shaft and falls through a hole in the floor onto the second gap, in the lower cave, where it is lost again; a block in that sends it along the lower floor to
  // the foot of a vine thirty tiles tall.
  cut(58, 43, 67, 51);
  const t3 = A.tank3;
  const g3 = A.gap3;
  const g3b = A.gap3b;
  const lc = A.lower;
  const tank3 = tankOf('tank3', 'valve3', t3);
  fill(g3.x - 1, t3.y1 + 1, g3.x - 1, g3.y - 3, ROCK);
  fill(g3.x - 1, g3.y - 2, g3.x - 1, g3.y - 1, HATCH);
  fill(g3.x + 2, t3.y1 + 1, g3.x + 2, g3.y - 3, ROCK);
  cut(g3.x, g3.y, g3.x + 1, g3.y + 1);
  drain(g3.x, g3.x + 1, g3.y + 2);
  cut(A.hole.x0, 52, A.hole.x1, lc.y0 - 1);
  cut(A.hole2.x0, 52, A.hole2.x1, lc.y0 - 1);
  cut(lc.x0, lc.y0, lc.x1, lc.y1);
  cut(g3b.x, g3b.y, g3b.x + 1, g3b.y + 1);
  drain(g3b.x, g3b.x + 1, g3b.y + 2);
  const v = A.vine3.x;
  cut(v - 1, F.mid, v + 1, lc.floor - 1);
  drain(v - 1, v + 1, lc.floor);
  parts.push({ kind: 'valve', id: 'valve3', x: A.valve3.x * TILE, y: F.low * TILE - 16, w: 16, h: 16 }, tank3);
  // A weir on the lower floor, as level nine's second room has one: with the first block short a trickle of the splash came through (the vine at 0.07 to 0.17 tiles in 180 s).
  parts.push({ kind: 'bars', id: 'weir3', flavour: 'door', from: 'exit', x: A.weir3.x, y: lc.floor - 1, w: 1, h: 1 });
  parts.push({ kind: 'vine', id: 'vine3', x: v, y: lc.floor - 1, height: lc.floor - F.mid, lean: 'right', need: 24 });

  // ---- Room 4: the hall of the scales.
  const h = A.hall;
  cut(h.x0, h.y0, h.x1, F.mid - 1);
  drain(87, 94, F.mid);
  drain(100, 115, F.mid);
  const n2 = A.nook2;
  fill(h.x0, 14, n2.hatch, 23, ROCK);
  cut(n2.x0, n2.y0, n2.x1, n2.y1);
  fill(n2.hatch, 18, n2.hatch, 19, HATCH);
  const d3 = A.door3;
  cut(d3.x, d3.y, d3.x + 1, 42);
  parts.push({ ...A.scales4 });
  parts.push({ kind: 'ice', id: 'slab', ...A.slab, wet: true, back: null });
  parts.push({ kind: 'bars', id: 'door3', flavour: 'door', from: 'scales4', ...d3 });
  parts.push({ kind: 'falsewall', id: 'secret2', x: n2.x0 - 1, y: n2.y0 - 1, w: n2.hatch - n2.x0 + 2, h: n2.y1 - n2.y0 + 3 });

  // ---- Room 5: the yellow comes by a pipe. Its tank is over a shaft with a gap in its floor (a block in the gap stands the stream on the floor, which runs to a grated mouth
  // in the floor, and the pipe carries it up through the rock and lays it over the water's fall), and the wheel that wants green stands under the two.
  cut(112, 43, 121, 51);
  // The hall's water comes down the chute once the scales' door is open, and a floor of grate over a drain where it lands sends it home to the great tank: with none it stood
  // 2,186 particles in the dye room after five minutes and the tank was left with 143.
  drain(112, 121, F.low);
  cut(122, 28, 153, 51);
  fill(122, 28, 152, 45, ROCK);
  const ty = A.tankY;
  const tw = A.tankW;
  const g5 = A.gap5;
  const tankY = tankOf('tankY', 'valveY', ty, 'yellow');
  const tankW = tankOf('tankW', 'valveW', tw);
  const w5 = A.wheel5;
  fill(g5.x - 1, ty.y1 + 1, g5.x - 1, g5.y - 3, ROCK);
  fill(g5.x - 1, g5.y - 2, g5.x - 1, g5.y - 1, HATCH);
  fill(g5.x + 2, ty.y1 + 1, g5.x + 2, g5.y - 3, ROCK);
  cut(g5.x, g5.y, g5.x + 1, g5.y + 4);
  drain(g5.x, g5.x + 1, g5.y + 5);
  const p3 = A.pipe3;
  cut(p3.mouth.x, p3.mouth.y, p3.mouth.x + p3.mouth.w - 1, p3.mouth.y);
  cut(tw.o0, tw.y1 + 1, tw.o0 + 2, w5.y + w5.h - 1);
  cut(w5.x, w5.y, w5.x + w5.w - 1, w5.y + w5.h - 1);
  drain(w5.x, w5.x + w5.w - 1, w5.drain);
  // A weir on the floor between the shaft and the pipe's mouth, as room three has: with the block short a trickle of the splash ran to the mouth (the wheel at 0.05 in 60 s).
  parts.push({ kind: 'bars', id: 'weir5', flavour: 'door', from: 'exit', x: 132, y: F.low - 1, w: 1, h: 1 });
  parts.push({ kind: 'valve', id: 'valveY', x: A.valveY.x * TILE, y: F.low * TILE - 16, w: 16, h: 16 }, tankY);
  parts.push({ kind: 'valve', id: 'valveW', x: A.valveW.x * TILE, y: F.low * TILE - 16, w: 16, h: 16 }, tankW);
  parts.push({ kind: 'wheel', id: 'wheel5', cx: ((w5.x + w5.w / 2) * TILE) | 0, cy: ((w5.y + w5.h / 2) * TILE) | 0, r: 12, zone: { x: w5.x, y: w5.y, w: w5.w, h: w5.h }, wants: 'green', need: 1400 });
  cut(A.door4.x, 50, A.door4.x, 51);
  parts.push({ kind: 'bars', id: 'door4', flavour: 'door', from: 'wheel5', x: A.door4.x, y: 50, w: 1, h: 2 });

  // ---- Room 6: the tide and the fountain.
  cut(155, 43, 174, 51);
  const f6 = A.fountain;
  cut(f6.x0, F.high, f6.x1, F.low - 1);
  // The whole floor of the room is grate over a drain: the fountain's spray falls across it, and what lay west of the shaft crept out under the door into the dye room, 69 particles
  // at thirty seconds and 271 at five minutes with nothing to stop it.
  drain(155, f6.x1, F.low);
  const t6 = A.tank6;
  const tank6 = tankOf('tank6', 'valve6', t6);
  cut(t6.o0, t6.y1 + 1, t6.o1, A.basin.y0 - 1);
  const b6 = A.basin;
  cut(b6.x0, b6.y0, b6.x1, b6.y1);
  const br = A.bars6;
  cut(br.x, br.y, br.x + br.w - 1, br.y);
  const w6 = A.wheel6;
  cut(w6.x, w6.y, w6.x + w6.w - 1, w6.y + w6.h - 1);
  drain(w6.x, w6.x + w6.w - 1, w6.drain);
  parts.push({ kind: 'valve', id: 'valve6', x: A.valve6.x * TILE, y: A.valve6.y * TILE, w: 16, h: 16 }, tank6);
  parts.push({ kind: 'float', id: 'float6', x: b6.x0, y: b6.y0, w: b6.x1 - b6.x0 + 1, h: b6.y1 - b6.y0 + 1, high: 0.8, low: 0.2, calls: 'drain' });
  parts.push({ kind: 'bars', id: 'bars6', flavour: 'door', from: 'float6', ...br });
  parts.push({ kind: 'wheel', id: 'wheel6', cx: ((w6.x + w6.w / 2) * TILE) | 0, cy: ((w6.y + w6.h / 2) * TILE) | 0, r: 12, zone: { x: w6.x, y: w6.y, w: w6.w, h: w6.h }, need: 500 });
  parts.push({ kind: 'fountain', id: 'fountain', from: 'wheel6', x: f6.x, y: F.low, rise: f6.rise });

  // The pipe, first among the sources (the mask names the first fifteen): the sluice pit's mouth to the right pan.
  const pm = { x: 31, y: A.pit.mouth, w: 7, h: 1 };
  const sp = A.spout;
  const p1 = A.pipe1;
  parts.unshift(
    {
      kind: 'pipe',
      id: 'pipe1',
      mouth: { ...p1.mouth },
      spout: { ...p1.spout, to: 'down' },
      rate: p1.rate,
      path: [{ x: 16, y: 26 }, { x: 17, y: 27 }, { x: p1.spout.x, y: 27 }, { x: p1.spout.x, y: p1.spout.y }],
    },
    {
      kind: 'pipe',
      id: 'pipe2',
      mouth: pm,
      spout: { x: sp.x, y: sp.y, to: 'down' },
      pump: 'wheel2',
      rate: 200,
      path: [{ x: 34, y: 62 }, { x: sp.x, y: 62 }, { x: sp.x, y: sp.y }],
    },
    {
      kind: 'pipe',
      id: 'pipe3',
      mouth: { ...p3.mouth },
      spout: { ...p3.spout, to: 'down' },
      rate: p3.rate,
      path: [{ x: 138, y: 54 }, { x: 138, y: 34 }, { x: p3.spout.x, y: 34 }, { x: p3.spout.x, y: p3.spout.y }],
    },
  );
  parts.push({ kind: 'block', id: 'blocks', count: 3, plan: [[[g3.x, g3.y]], [[g3b.x, g3b.y]], [[g5.x, g5.y]]] });

  // Gems, sprouts, murals, lamps.
  gem(8, 50, 0);
  gem(15, 50, 0);
  gem(22, 36, 0);
  gem(35, 26, 1);
  gem(46, 24, 1);
  gem(58, 26, 1);
  gem(53, 46, 1);
  gem(55, 48, 1);
  gem(60, 49, 2);
  gem(63, 58, 2);
  gem(69, 58, 2);
  gem(58, 48, 2);
  gem(85, 24, 3);
  gem(98, 26, 3);
  gem(104, 20, 3);
  gem(118, 26, 3);
  gem(116, 48, 4);
  gem(120, 47, 4);
  gem(150, 50, 4);
  gem(160, 48, 5);
  gem(170, 36, 5);
  gem(174, 4, 6);
  gem(171, 6, 6);
  gem(78, 17, 99);
  gem(79, 17, 99);
  gem(80, 17, 99);
  gem(47, 59, 2, true);
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(24, F.low), ground(28, F.low), ground(66, F.low), ground(75, A.lower.floor)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  [[10, 46], [30, 46], [44, 46], [60, 46], [75, 46], [86, 46], [34, 24], [56, 24], [82, 22], [100, 16], [112, 20], [118, 47], [140, 49], [150, 49], [162, 47], [171, 40], [170, 6]].forEach(([tx, ty]) => lamp(tx, ty));
  const murals = [
    { kind: 'mural', id: 'mural-valve', x: 10 * TILE, y: 44 * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-crate', x: 38 * TILE, y: 44 * TILE, show: 'crate', until: 'board' },
    { kind: 'mural', id: 'mural-plug', x: 71 * TILE, y: 45 * TILE, show: 'plug', until: 'valve3' },
    { kind: 'mural', id: 'mural-weight', x: 92 * TILE, y: 16 * TILE, show: 'weight', until: 'door3' },
    { kind: 'mural', id: 'mural-mix', x: 114 * TILE, y: 44 * TILE, show: 'mix', until: 'wheel5' },
    { kind: 'mural', id: 'mural-tide', x: 160 * TILE, y: 44 * TILE, show: 'tide', until: 'valve6' },
  ];
  parts.push(...sprouts, ...gems.map(({ stage, ...m }) => m));
  parts.push({ kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: F.high * TILE - 40, w: 16, h: 40 });
  parts.push(...murals, ...lamps);

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: A.start.x * TILE, y: F.low * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet', 'ember'],
    stages: stagesOf(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 150, y: 2, w: 28, h: 8 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'valve', id: 'valve1', say: 'RAFT' },
  { event: 'gateOpen', id: 'board', say: 'SLUICE' },
  { event: 'doorOpen', id: 'door2', say: 'WHEEL' },
  { event: 'vineGrown', id: 'vine3', say: 'VINE' },
  { event: 'doorOpen', id: 'door3', say: 'SCALES' },
  { event: 'doorOpen', id: 'door4', say: 'DYES' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says from the builder's own clean runs: tools/plays/sixteen.mjs on the GPU,
// 2026-11-24, with every gem and the golden one and every sprout in flower, each waiting thirty seconds six times to see that nothing opens with a thing short (180 seconds of the
// clock). On the level as it stands three runs at speed 4 won in 376.7, 384.2 and 385.4 seconds and one at speed 1 in 383.8, and three more after a last mend of the play (383.9, 388.1 and 370.9); earlier runs at speed 4 on the same shape won in 379.7 to 386.9. Gold is a little under the least of those, silver half as long again and bronze twice. No person has played against these.
const MEDALS = [
  { name: 'gold', time: 360 },
  { name: 'silver', time: 540 },
  { name: 'bronze', time: 720 },
];

const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
function stagesOf(gems) {
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n && m.stage < 99 && !m.gold).map((m) => m.id);
  const cave1 = { say: 'the start cave', rest: box(2, 43, 19, 52) };
  const mid = { say: 'the mid gallery', rest: box(27, 21, 63, 30) };
  const r2 = { say: 'the sluice cave', rest: box(27, 43, 57, 52) };
  const r3 = { say: 'the vine cave', rest: box(58, 43, 84, 60) };
  const hall = { say: 'the hall', rest: box(76, 24, 120, 30) };
  const r5 = { say: 'the dye room', rest: box(112, 43, 154, 52) };
  const r6 = { say: 'the tide', rest: box(155, 43, 175, 52) };
  const terrace = { say: 'the terrace', rest: box(150, 2, 178, 10) };
  const W1 = ['valve1', 'tank1', 'pipe1', 'raft1'];
  const W2 = [...W1, 'plate', 'board', 'wheel2', 'pipe2', 'door2'];
  const W3 = [...W2, 'valve3', 'tank3', 'vine3'];
  const W4 = [...W3, 'slab', 'scales4', 'door3'];
  const W5 = [...W4, 'valveY', 'tankY', 'pipe3', 'valveW', 'tankW', 'wheel5', 'door4'];
  const W6 = [...W5, 'valve6', 'tank6', 'float6', 'bars6', 'wheel6', 'fountain'];
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  const nook2 = gems.filter((m) => m.stage === 99).map((m) => m.id);
  return [
    { name: 'start', worked: [], reach: ['valve1', cave1, ...at(0)], not: [mid, r2, r3, hall, r5, r6, terrace, 'exit', ...later(0)] },
    // The mid gallery is proved by its gems: the chute that leaves it is one way, and what a stage names for the stuck hunt is where the level goes on, not the room a drop has left.
    { name: 'the raft ridden', worked: W1, reach: [r2, ...at(1)], not: [r3, hall, r5, r6, terrace, 'exit', ...later(1)] },
    // Off the main line: the golden gem in the nook under the sluice pit.
    { name: 'the golden gem', aside: true, worked: W2, reach: gold, not: [] },
    { name: 'the door open', worked: W2, reach: [r3, 'valve3', ...at(2)], not: [hall, r5, r6, terrace, 'exit', ...later(2)] },
    { name: 'the vine grown', worked: W3, reach: [hall, ...at(3)], not: [r5, r6, terrace, 'exit', ...later(3)] },
    // The slab burnt and the needle at its stop: the door in the hall's floor is open, so the stage is asked of the hall and of the dye room below it alike. The nook over the
    // left pan is in it: the pan is up, and its gems are reached by the hatch across the gap from the pan's wall.
    { name: 'the slab burnt', hint: [{ id: 'slab', share: 0.5 }, { id: 'scales4' }], worked: W4, reach: [r5, 'valveY', 'valveW', ...at(4), ...nook2], not: [r6, terrace, 'exit', ...later(4)] },
    // Dropped through the door into the dye room: the one-way drop begins a stage of its own.
    { name: 'the dye room', worked: W4, from: { x: (AT.door3.x + 1) * TILE - 5, y: F.low * TILE - T.playerH }, reach: ['valveY', 'valveW', ...at(4)], not: [r6, terrace, 'exit', ...later(4)] },
    { name: 'the dyes mixed', worked: W5, reach: [r6, 'valve6', ...at(5)], not: [terrace, 'exit', ...later(5)] },
    { name: 'the fountain running', hint: [{ id: 'valve6' }, { id: 'float6' }, { id: 'fountain' }, { id: 'wheel6' }], worked: W6, reach: [terrace, 'exit', ...at(6)], not: [] },
  ];
}

export default { id: 'sixteen', name: 'Reservoir', build: () => build() };
