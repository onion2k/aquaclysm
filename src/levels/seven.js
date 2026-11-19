// Level seven, Dyeworks: the first level that teaches mixing. Water and yellow poured into one place turn
// green, and a vessel that wants green (a bucket, a wheel) is worked by nothing else; one that wants water
// is not worked by water that has met the yellow, and one that wants yellow is not worked by yellow that has.
// It is 64 tiles across and 180 down, a tall level, built as level six is: the player goes down, room by
// room, each room a band of the same height with a floor, a way down to the next, and a place to land, so that
// no fall is longer than 26 tiles. It assumes the twin burner and the magnet as level five does, and the
// player holds three blocks.
//
// The rooms, top to bottom. A room's tanks pour once the way into it is open (a tank is wired to the gate or
// door before it, which opens it as it opens), so that no lever of the level's own starts any water; the last
// room's two tanks wait for a valve of its own, which is the point of it:
//
//   1. the dyes      a yellow tank and a water tank over one bucket that wants green, each with its valve on the
//                    floor, the water's beyond the bucket, so that the bucket is seen to take the yellow alone and
//                    not fill, and both and fill. Its gate opens the way to the hole down.
//   2. the join      the two streams run in channels of their own, the water's through a flap. A lever, walked
//                    into, swings the flap and opens a gate, and sends the water across to the yellow's cup, where they meet and
//                    run out over a wheel that wants green, which winds a door.
//   3. the gutter    the yellow tank over a shelf with a gap in it, a block's size, which the yellow is lost
//                    through; a block in it sends the yellow along the shelf to a wall, where it falls down a
//                    second gap that is not for a block, onto a second shelf with a gap in it that is: a block
//                    there sends it on along that shelf and off its end over the wheel that wants green, which
//                    the water tank pours into too. Both blocks, or the yellow does not arrive.
//   4. kept apart    a valve in the yellow's shaft, over a gap in the lid of a well that wants water, opens both
//                    tanks. With no block in the gap the yellow falls into the well, over which the water falls
//                    too: green, and the well fills with nothing it wants. A block in the gap sends the yellow
//                    along the shelf to a wheel that wants yellow, which opens the way to the golden gem, and
//                    the well fills with water alone and opens the gate to the way down. A lever in a niche
//                    opens the whole floor of the well, to let a mistake out, and shuts it to start again.
//   5. the foot      the exit.
//
// What the liquid showed, for whoever draws a level of the dyes (measured on the GPU, 2026-11-19):
//   - A little yellow turns all the water it touches green: green turns water green as yellow does. So two
//     streams that must stay apart are kept apart by rock, not by distance: yellow burst along the top of a
//     slab to the water's grate, and a few drops of it that splashed out of a cup into the water's stream
//     turned the whole stream green. A rib on the slab and a pillar down the cup's side hold it.
//   - A fork's second gap takes what the first leaves it when the run ends in a wall; a gap a run goes
//     past, with nothing past it to stop it, takes only part (with the first shelf's second gap so, the gutter's bucket
//     filled with the gap open), and so does a gap the run falls into from the side at speed. So the gutter's second gap is under a wall, and its stream falls to a gap under it.
//   - A well that has gone green goes on turning what comes into it green for as long as anything comes in,
//     whatever drains: only emptying it all, with the water shut out or let straight through, puts it right.
//     The floor of the well is one gate, as wide as the well (a gate four tiles wide left 440 green in it).
//   - A well fills in about six seconds, and is put right in about eight: the floor open 1 s leaves under 60 in it and none green, the floor shut
//     again at 5 s fills it pure in 3.7 to 4.3 s (twenty flushes, twenty pure). That needed the lid drained either side of the water's hole:
//     the green a mistake splashes up onto the lid's left part had nowhere to go but down that hole, and ran into the well all through a
//     flush (twenty flushes in twenty left it green).
//   - A vessel that keeps what falls into it is spoiled for good by the green of a mistake: a bucket that wants yellow, after the mistake put right,
//     never opened its gate in 3 runs in 10. A wheel counts only the yellow that falls through it and the green that passes is gone: it opened
//     it in 10 in 10, 12.7 s after the block. So the vessel of the aside is a wheel, and so is the gutter's: its bucket of water turned all green
//     from a few yellow particles with a block short and filled (one run in twenty-five), and the wheel under it never did in 180 s.
//   - A weir stops a run and not a splash, and a drop the liquid itself made is the last of it. With one block set the gutter's wheel still turned a
//     few hundredths in about one start in a hundred and a half, and once wound. A trace of every particle (fifteen times a second) showed yellow
//     leaving the second shaft's door, flying up to rows 104-105, coming down at rows 106-107 and landing past the shelf's end, an arc five tiles
//     high clean over both weirs, and yellow standing against the first shelf's end wall two rows under its top: a run that must not leak through
//     the air is roofed and baffled, and a wall a surge piles against has no top, so the first shelf's end wall has none, and the second shelf's
//     run is a tunnel (a roof, a tile hanging from it between the weirs, the walkway over it). That cured the arcs: 300 starts of the beat with the
//     trace turned the wheel not at all. What was left, seen on a quiet machine one play at a time and never with the trace or four at a time,
//     was in the liquid: a block set onto the stream moves the particles it lands on to the nearest free cell, and it put them all at the cell's
//     middle, where particles at one exact place get the same forces for ever and are one drop (groups of up to eight, still together three seconds
//     later, going down the second shaft as one and landing whole on the wheel, where eight yellow at once turn the water green). It is cured in
//     src/liquid.js, and tools/kinds/block/liquid.mjs holds it. The covered run's pocket by the shaft's door is a river, but it can be left: with both
//     blocks set, jet and right held leaves it in one burn every time, and the tank is full again three seconds after a burn.
//   - The flap room's wheel read a quarter wound with the lever off in 3 plays in 45, the lever never thrown and the flap at its first place; the
//     burst of a tank over the flap alone, 20 starts in a probe, never did it. A gate across the cup's way in, on the lever too, has held it since.
//
// Content only, as the levels before are: its tiles, its parts in the order the game steps them, and the
// `stages` that tools/reach.mjs proves.
import { sheet, maskOf, TILE, ROCK, HATCH, METAL, GLASS, GRATE, DRAINPIT, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// A room is a band 36 rows tall (interior), its floor a grate over a drain at the row under it, four rows
// of rock between it and the next. Its top row, and the floor under it, said once.
const BAND = 42;
const TALL = 36;
export const top = (n) => 2 + BAND * n;
export const floor = (n) => top(n) + TALL;

// Where everything is, in tiles, said once.
export const AT = {
  // 1. The dyes. The yellow tank and the water tank side by side over the bucket, its gate at the right,
  // and the vestibule beyond it with the hole down.
  tankY1: { x0: 20, y0: 8, x1: 28, y1: 19, o0: 23, o1: 25 },
  tankW1: { x0: 29, y0: 8, x1: 37, y1: 19, o0: 32, o1: 34 },
  bucket1: { x: 22, y: 27, w: 14, h: 8 },
  gate1: { x: 40, y: 31, w: 2, h: 8 },
  valveY: { x: 16 },
  valveW: { x: 37 },
  vest1: { x0: 42, x1: 61, y0: 26 },
  hole: { x0: 54, x1: 59 },
  // 2. The join. The two tanks over a slab with a channel for each stream, the water's through a flap, the cup under
  // the channels where they meet, the wheel under the cup, the lever in the way across the floor, and the door.
  tankW2: { x0: 18, y0: 47, x1: 26, y1: 52, o0: 21, o1: 22 },
  tankY2: { x0: 28, y0: 45, x1: 36, y1: 52, o0: 29, o1: 30 },
  slab2: { x0: 16, x1: 32, y0: 55, y1: 60 },
  hinge2: { x: 22, y: 58 },
  cup2: { x0: 22, x1: 31, y0: 64, floor: 68, mouth: { x0: 25, x1: 26 } },
  wheel2: { cx: 26, cy: 72, zone: { x: 24, y: 69, w: 4, h: 7 } },
  lever2: { x: 40, y: 78 },
  door2: { x: 14, y: 77, w: 2, h: 3 },
  ledge2: { x0: 50, x1: 61, y: 58 },
  hole2: { x0: 10, x1: 11 },
  // 3. The gutter. A shelf two tiles thick across the left of the room with a gap in it, a block's size, under the yellow tank's shaft
  // (A); it ends in a wall, with a second gap in it by the wall (B, not for a block) over a shaft that falls onto a second shelf with a
  // gap in it for a block (C, under B); that shelf runs on to the wheel, which the water tank pours over too.
  shelf3: { x0: 2, x1: 16, y: 102 },
  shelf3b: { x0: 8, x1: 22, y: 109 },
  gapA: { x: 4, y: 102 },
  gapB: { x: 12, y: 102 },
  gapC: { x: 12, y: 109 },
  tankY3: { x0: 3, y0: 88, x1: 9, y1: 96, o0: 4, o1: 5 },
  tankW3: { x0: 25, y0: 95, x1: 33, y1: 103, o0: 27, o1: 29 },
  wheel3: { cx: 28, cy: 114, zone: { x: 23, y: 111, w: 10, h: 8 } },
  gate3: { x: 38, y: 115, w: 2, h: 8 },
  vest3: { x0: 40, x1: 61, y0: 108 },
  // 4. Kept apart. The lid over the well (a shelf two tiles thick, with a hole in it for the water and a gap for the yellow), the
  // tanks over the holes, the yellow's shaft, the shelf on to the wheel that wants yellow, the golden gem's alcove behind its
  // gate, the well with the gate it opens at the left, and the lever that opens the well's floor.
  tankW4: { x0: 4, y0: 129, x1: 20, y1: 138, o0: 12, o1: 13 },
  tankY4: { x0: 20, y0: 129, x1: 28, y1: 138, o0: 21, o1: 22 },
  lid4: { x0: 9, x1: 37, y: 148 },
  holeW: { x: 12, y: 148 },
  gapC4: { x: 21, y: 148 },
  well4: { x: 10, y: 150, w: 16, h: 7 },
  floorGate4: { x: 10, y: 157, w: 16, h: 1 },
  wheelY: { cx: 41, cy: 154, zone: { x: 38, y: 150, w: 6, h: 8 } },
  gateY: { x: 52, y: 156, w: 2, h: 8 },
  block4: { x0: 52, x1: 61, y0: 142, y1: 149 },
  gateW: { x: 7, y: 158, w: 2, h: 6 },
  hole4: { x0: 2, x1: 5 },
  lever4: { x: 52, y: 148 },
  ledge4: { x0: 52, x1: 61, y: 142 },
  exit: { x: 20 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const parts = [];

  // 1. The dyes.
  const F1 = floor(0);
  cut(2, top(0), 61, F1 - 1);
  // The floor is drain right on to the hole down, past the gate: what a full room's water spills through the gate once it is open ran over the
  // vestibule's floor and down the hole into the next room (a quarter wound on the flap room's wheel, lever off, about one play in twelve).
  drain(2, AT.hole.x0 - 1, F1);
  const ty = AT.tankY1;
  const tw = AT.tankW1;
  const g1 = AT.gate1;
  // The wall over the gate, and the vestibule past it.
  fill(g1.x, top(0), g1.x + g1.w - 1, g1.y - 1, ROCK);
  fill(AT.vest1.x0, top(0), AT.vest1.x1, AT.vest1.y0 - 1, ROCK);
  fill(g1.x, g1.y, g1.x + g1.w - 1, F1, EMPTY);
  fill(g1.x, F1, g1.x + g1.w - 1, F1, GRATE);
  fill(g1.x, F1 + 1, g1.x + g1.w - 1, F1 + 1, DRAINPIT);
  const valveY = { kind: 'valve', id: 'valveY', x: AT.valveY.x * TILE, y: F1 * TILE - 16, w: 16, h: 16 };
  const valveW = { kind: 'valve', id: 'valveW', x: AT.valveW.x * TILE, y: F1 * TILE - 16, w: 16, h: 16 };
  const tankY1 = { kind: 'tank', id: 'tankY1', from: 'valveY', liquid: 'yellow', ...tank(ty.x0, ty.y0, ty.x1, ty.y1, ty.o0, ty.o1) };
  const tankW1 = { kind: 'tank', id: 'tankW1', from: 'valveW', ...tank(tw.x0, tw.y0, tw.x1, tw.y1, tw.o0, tw.o1) };
  const b1 = AT.bucket1;
  const bucket1 = { kind: 'bucket', id: 'bucket1', ...b1, drop: 3 * TILE, need: 150, wants: 'green' };
  const gate1 = { kind: 'bars', id: 'gate1', flavour: 'gate', from: 'bucket1', ...g1 };
  // The hole down from the vestibule: through the rock to the next room.
  cut(AT.hole.x0, F1, AT.hole.x1, top(1) - 1);

  parts.push(valveY, valveW, tankY1, tankW1, bucket1, gate1);

  // 2. The join. The room is cut, with a ledge at the right for the fall from the hole to land on, a
  // wall at the left with the door in it, and a floor of drain between.
  const T2 = top(1);
  const F2 = floor(1);
  cut(2, T2, 61, F2 - 1);
  fill(AT.ledge2.x0, AT.ledge2.y, AT.ledge2.x1, AT.ledge2.y + 1, ROCK);
  const d2 = AT.door2;
  fill(d2.x, T2, d2.x + d2.w - 1, d2.y - 1, ROCK);
  fill(2, T2, d2.x - 1, 70, ROCK);
  fill(2, 71, AT.hole2.x0 - 2, F2 - 1, ROCK);
  drain(d2.x, 49, F2);
  const w2 = AT.tankW2;
  const y2 = AT.tankY2;
  const tankW2 = { kind: 'tank', id: 'tankW2', from: 'lever2', ...tank(w2.x0, w2.y0, w2.x1, w2.y1, w2.o0, w2.o1) };
  const tankY2 = { kind: 'tank', id: 'tankY2', from: 'gate1', liquid: 'yellow', ...tank(y2.x0, y2.y0, y2.x1, y2.y1, y2.o0, y2.o1) };
  // The slab: grates under the two mouths; the water's goes into the flap's pocket, the pocket's left way out
  // down to the floor's drain and its right way out down into the cup, the yellow's straight down into the cup.
  const sl = AT.slab2;
  fill(sl.x0, sl.y0, sl.x1, sl.y1, ROCK);
  const h2 = AT.hinge2;
  fill(w2.o0, sl.y0, w2.o1, sl.y0, GRATE);
  // The pocket and the water's way out of it to the left are four tiles wide, twice the stream: a tank's first burst, through a way out
  // as wide as the stream, piled up in the pocket and went over the flap's far side into the cup, with the lever off (two runs of the play in nine).
  cut(h2.x - 4, sl.y0 + 1, h2.x + 1, h2.y - 1);
  cut(h2.x - 4, h2.y, h2.x - 1, sl.y1);
  cut(h2.x + 1, h2.y, h2.x + 2, sl.y1);
  fill(y2.o0, sl.y0, y2.o1, sl.y0, GRATE);
  cut(y2.o0, sl.y0 + 1, y2.o1, sl.y1);
  // A rib on the slab between the two streams, up to the tanks' floors: the yellow's burst, run along the slab's top, would reach the
  // water's grate and turn it green before it came to the flap (measured on the GPU).
  fill(w2.x1 - 2, sl.y0 - 2, y2.x0 - 1, sl.y0 - 1, ROCK);
  const flap2 = { kind: 'flap', id: 'flap2', from: 'lever2', x: h2.x, y: h2.y, len: 3, a: 315, b: 225 };
  const lever2 = { kind: 'lever', id: 'lever2', ...AT.lever2, wire: { flap2: [{ x: AT.lever2.x + 1, y: 54 }, { x: h2.x, y: 54 }] } };
  // The cup, a bowl of rock under the channels with a mouth in its floor, and the wheel under the mouth.
  const cu = AT.cup2;
  fill(cu.x0, sl.y1 + 1, cu.x0, 76, ROCK);
  fill(cu.x1, cu.y0, cu.x1, cu.floor, ROCK);
  fill(cu.x0, cu.floor, cu.x1, cu.floor, ROCK);
  fill(cu.mouth.x0, cu.floor, cu.mouth.x1, cu.floor, EMPTY);
  const wh = AT.wheel2;
  const wheel2 = { kind: 'wheel', id: 'wheel2', cx: wh.cx * TILE, cy: wh.cy * TILE, r: 22, zone: { ...wh.zone }, need: 1800, wants: 'green' };
  const door2 = { kind: 'bars', id: 'door2', flavour: 'door', from: 'wheel2', ...d2 };
  cut(d2.x, d2.y, d2.x + d2.w - 1, d2.y + d2.h - 1);
  // Past the door, the hole down from the little room.
  cut(AT.hole2.x0, F2, AT.hole2.x1, top(2) - 1);
  // A gate across the way the water takes to the cup, opened by the same lever as the flap: with the lever off the flap sends the water left, and
  // this holds it there if a burst goes over it (the wheel read a quarter wound with the lever off in about one run in twelve, and wound for ever
  // by every such burst, a room that opens by itself).
  const inlet2 = { kind: 'bars', id: 'inlet2', flavour: 'gate', from: 'lever2', x: h2.x + 1, y: h2.y, w: 2, h: 1 };
  parts.push(lever2, tankW2, tankY2, flap2, inlet2, wheel2, door2);

  // 3. The gutter.
  const T3 = top(2);
  const F3 = floor(2);
  cut(2, T3, 61, F3 - 1);
  const sh = AT.shelf3;
  fill(sh.x0, sh.y, sh.x1, sh.y + 1, ROCK);
  const gA = AT.gapA;
  const gB = AT.gapB;
  const gC = AT.gapC;
  // The first shelf ends in a wall, and the second gap in it (B) is not for a block: what the first shelf's run brings piles against
  // the wall and goes down B, as a fork's second gap takes what the first leaves it (measured), into a shaft under it, down onto a
  // second shelf and the gap in that (C), which is for a block: the shaft's left wall shut, its right wall open in the two rows over
  // the second shelf, as A's is.
  const sb = AT.shelf3b;
  fill(sb.x0, sb.y, sb.x1, sb.y + 1, ROCK);
  fill(gB.x - 1, sh.y + 2, gB.x - 1, gC.y - 1, ROCK);
  fill(gB.x + 2, sh.y + 2, gB.x + 2, gC.y - 3, ROCK);
  // A weir stops a run and not a splash, so what must not leak is closed to the air as well. The first shelf's end wall, which a surge piles
  // against, goes up to the room's top (it has no top to go over) with a door of hatch two tiles tall at the shelf for the player. The second
  // shelf's run is a tunnel two tiles high: a roof a tile thick over it (hatch over the pocket by the shaft's door, so the player leaves the pocket
  // upward onto the roof, which is a walkway), and a tile hanging from the roof between the two weirs with its foot level with their tops. From the
  // door a particle must go over a weir, under the hanging tile and over a weir again, and no arc does under-then-over.
  fill(sh.x1 + 1, T3, sh.x1 + 1, sh.y + 1, ROCK);
  fill(sh.x1 + 1, sh.y - 2, sh.x1 + 1, sh.y - 1, HATCH);
  fill(gB.x + 3, gC.y - 3, sb.x1, gC.y - 3, ROCK);
  fill(gB.x + 3, gC.y - 3, gB.x + 4, gC.y - 3, HATCH);
  fill(gC.x + 7, gC.y - 2, gC.x + 7, gC.y - 2, ROCK);
  for (const g of [gA, gB, gC]) fill(g.x, g.y, g.x + 1, g.y + 1, EMPTY);
  const y3 = AT.tankY3;
  const w3 = AT.tankW3;
  const tankY3 = { kind: 'tank', id: 'tankY3', from: 'door2', liquid: 'yellow', ...tank(y3.x0, y3.y0, y3.x1, y3.y1, y3.o0, y3.o1) };
  const tankW3 = { kind: 'tank', id: 'tankW3', from: 'door2', ...tank(w3.x0, w3.y0, w3.x1, w3.y1, w3.o0, w3.o1) };
  // The shaft under the yellow tank, as wide as the gap: its left wall shut, its right wall open in the two rows over the shelf
  // (a door the player walks into, and the way the yellow runs out when the gap is plugged).
  fill(y3.o0 - 1, y3.y1 + 1, y3.o0 - 1, gA.y - 1, ROCK);
  fill(y3.o1 + 1, y3.y1 + 1, y3.o1 + 1, gA.y - 3, ROCK);
  drain(2, AT.hole.x0 - 1, F3);
  // A wheel that wants green under the shelf's end and not a bucket: a bucket's water, once a few yellow particles reached it, turned green
  // all at once and filled it (a block short, one run in twenty-five); a wheel counts only what falls through it as it falls.
  const wh3 = AT.wheel3;
  const wheel3 = { kind: 'wheel', id: 'wheel3', cx: wh3.cx * TILE, cy: wh3.cy * TILE, r: 22, zone: { ...wh3.zone }, need: 450, wants: 'green' };
  const g3 = AT.gate3;
  fill(g3.x, T3, g3.x + g3.w - 1, g3.y - 1, ROCK);
  fill(AT.vest3.x0, T3, AT.vest3.x1, AT.vest3.y0 - 1, ROCK);
  fill(g3.x, g3.y, g3.x + g3.w - 1, F3, EMPTY);
  fill(g3.x, F3, g3.x + g3.w - 1, F3, GRATE);
  fill(g3.x, F3 + 1, g3.x + g3.w - 1, F3 + 1, DRAINPIT);
  const gate3 = { kind: 'bars', id: 'gate3', flavour: 'gate', from: 'wheel3', ...g3 };
  cut(AT.hole.x0, F3, AT.hole.x1, top(3) - 1);
  // Weirs on the second shelf, one tile high, beside the door and five tiles on, stamped by a part (a door of `bars` nothing opens) and not
  // drawn in tiles, since the rules' flood cannot follow water over a wall: with the first gap plugged and the second open the bucket still
  // filled in 57 s, for the splash that goes out of the shaft's door and along the shelf.
  const weirs = [gC.x + 5, gC.x + 9].map((x, i) => ({ kind: 'bars', id: `weir${i + 1}`, flavour: 'door', from: 'exit', x, y: gC.y - 1, w: 1, h: 1 }));
  parts.push(tankY3, tankW3, wheel3, gate3, ...weirs);

  // 4. Kept apart.
  const T4 = top(3);
  const F4 = floor(3);
  cut(2, T4, 61, F4 - 1);
  // The rock over the gate on the way down, so that the only way past it is through it.
  fill(2, 139, AT.gateW.x + 1, AT.gateW.y - 1, ROCK);
  const w4t = AT.tankW4;
  const y4t = AT.tankY4;
  const tankW4 = { kind: 'tank', id: 'tankW4', from: 'valveY4', ...tank(w4t.x0, w4t.y0, w4t.x1, w4t.y1, w4t.o0, w4t.o1) };
  const tankY4 = { kind: 'tank', id: 'tankY4', from: 'valveY4', liquid: 'yellow', ...tank(y4t.x0, y4t.y0, y4t.x1, y4t.y1, y4t.o0, y4t.o1) };
  const ld = AT.lid4;
  fill(ld.x0, ld.y, ld.x1, ld.y + 1, ROCK);
  const hw = AT.holeW;
  const gC4 = AT.gapC4;
  fill(hw.x, hw.y, hw.x + 1, hw.y + 1, EMPTY);
  fill(gC4.x, gC4.y, gC4.x + 1, gC4.y + 1, EMPTY);
  // Drains in the lid either side of the water's hole: the green a mistake splashes up onto the lid's left part has nowhere to go but down that
  // hole, and ran into the well all through a flush and spoiled the refill (twenty flushes in twenty). A film now goes home instead.
  drain(hw.x - 3, hw.x - 1, ld.y);
  drain(hw.x + 2, gC4.x - 2, ld.y);
  // The yellow's shaft under its tank: its left wall the tank's own wall carried down, its right wall shut but for a door in
  // the two rows over the lid.
  fill(y4t.o0 - 1, y4t.y1 + 1, y4t.o0 - 1, gC4.y - 1, ROCK);
  fill(y4t.o1 + 1, y4t.y1 + 1, y4t.o1 + 1, gC4.y - 3, ROCK);
  // A grate under each tank's mouth, which water goes through and the player does not: with the valve open, the tanks' mouths are
  // ways in, and a player afloat in a tank is a place the proof knows and the stuck hunt, setting them down with the valve shut, finds
  // shut in (the wander's four findings, 2026-11-19).
  fill(y4t.o0, y4t.y1 + 1, y4t.o1, y4t.y1 + 1, GRATE);
  fill(w4t.o0, w4t.y1 + 1, w4t.o1, w4t.y1 + 1, GRATE);
  // The well under the lid: walls of glass at each side, a floor of metal with the flush gate in it, and a drain at the top of
  // the right wall, which is how full it stands.
  const wl = AT.well4;
  fill(wl.x - 1, wl.y, wl.x - 1, wl.y + wl.h, GLASS);
  fill(wl.x + wl.w, wl.y, wl.x + wl.w, wl.y + wl.h, GLASS);
  fill(wl.x - 1, wl.y + wl.h, wl.x + wl.w, wl.y + wl.h, METAL);
  fill(wl.x + wl.w, wl.y, wl.x + wl.w, wl.y, DRAINPIT);
  drain(6, 49, F4);
  const well4 = { kind: 'well', id: 'well4', ...wl, wants: 'water' };
  const fg = AT.floorGate4;
  cut(fg.x, fg.y, fg.x + fg.w - 1, fg.y);
  const lever4 = { kind: 'lever', id: 'lever4', ...AT.lever4, wire: { flush: [{ x: 51, y: 150 }, { x: 51, y: 160 }, { x: fg.x + fg.w / 2, y: 160 }] } };
  const flush = { kind: 'bars', id: 'flush', flavour: 'gate', from: 'lever4', ...fg };
  // The right of the room: the block the player lands on, with the golden gem's alcove under it behind its gate, and the bucket
  // that wants yellow at the shelf's end, hauling that gate.
  const bk = AT.block4;
  fill(bk.x0, bk.y0, bk.x1, bk.y1, ROCK);
  // The lever is in a niche in the face of the rock over the golden gem's alcove, off every way the player goes, so that it is thrown on
  // purpose: on the floor it stood on it was thrown going to the alcove and back, and let the well run out under them.
  cut(AT.lever4.x, AT.lever4.y - 1, AT.lever4.x + 1, AT.lever4.y + 1);
  cut(54, 150, 61, F4 - 1);
  const gy = AT.gateY;
  fill(gy.x, 150, gy.x + gy.w - 1, gy.y - 1, ROCK);
  fill(gy.x, gy.y, gy.x + gy.w - 1, F4 - 1, EMPTY);
  // A wheel that wants yellow under the shelf's end, and not a bucket: a bucket keeps what falls into it, and the green a mistake splashes onto the
  // shelf spoiled it for good (3 runs in 10 never opened the gate after a mistake put right); a wheel counts only the yellow that falls through it,
  // and the green that passes is gone.
  const wY = AT.wheelY;
  const wheelY = { kind: 'wheel', id: 'wheelY', cx: wY.cx * TILE, cy: wY.cy * TILE, r: 22, zone: { ...wY.zone }, need: 700, wants: 'yellow' };
  const gateY = { kind: 'bars', id: 'gateY', flavour: 'gate', from: 'wheelY', ...gy };
  // The gate on the way down, at the left under the well, and the hole past it.
  const gw = AT.gateW;
  cut(gw.x, gw.y, gw.x + gw.w - 1, gw.y + gw.h - 1);
  const gateW = { kind: 'bars', id: 'gateW', flavour: 'gate', from: 'well4', ...gw };
  cut(AT.hole4.x0, F4, AT.hole4.x1, top(4) - 1);
  const blocks = { kind: 'block', id: 'blocks', count: 3, plan: [[[gA.x, gA.y], [gC.x, gC.y]], [[gC4.x, gC4.y]]] };
  // The valve for both tanks is in the yellow's shaft, over the gap, so that the way to it is by the gap: a player who goes up the shaft
  // to open it has been where the block is set.
  const valveY4 = { kind: 'valve', id: 'valveY4', x: gC4.x * TILE, y: (y4t.y1 + 2) * TILE, w: 16, h: 16 };
  parts.push(valveY4, tankW4, tankY4, well4, lever4, flush, wheelY, gateY, gateW, blocks);
  // The foot: the room under the hole, with the exit.
  const FT = top(4);
  cut(2, FT, 40, FT + 5);
  const exit = { kind: 'exit', id: 'exit', x: AT.exit.x * TILE, y: (FT + 6) * TILE - 40, w: 24, h: 40 };

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    // The dyes: one in the air over the way to the first valve, one in the vestibule.
    [12.5 * TILE, 30 * TILE, 0],
    [50 * TILE, 35 * TILE, 1],
    // The join: on the ledge the fall lands on, in the passage under the wheel, and in the little room past the door.
    [56 * TILE, 56 * TILE, 1],
    [36 * TILE, 78 * TILE, 1],
    [11 * TILE, 74 * TILE, 2],
    // The gutter: on the first shelf, under the second, and in the vestibule past the gate.
    [9 * TILE, 100 * TILE, 2],
    [19 * TILE, 105 * TILE, 2],
    [50 * TILE, 119 * TILE, 3],
    // Kept apart: on the ledge the fall lands on, on the shelf, and in the passage under the well.
    [55 * TILE, 140 * TILE, 3],
    [32 * TILE, 146 * TILE, 3],
    [16 * TILE, 162 * TILE, 3],
    // The foot.
    [12 * TILE, (FT + 5) * TILE, 4],
    // The golden gem, in the alcove past the gate the wheel that wants yellow opens.
    [58 * TILE, 161 * TILE, 5, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));

  // The lessons, as pictures on the walls: what the dyes make, what a block does to a stream, and what a vessel wears when it wants one.
  const murals = [
    { kind: 'mural', id: 'mural-valve', x: 10 * TILE, y: 28 * TILE, show: 'valve', until: 'valveY' },
    { kind: 'mural', id: 'mural-mix', x: 3 * TILE, y: 28 * TILE, show: 'mix', until: 'bucket1' },
    { kind: 'mural', id: 'mural-lever', x: 42 * TILE, y: 60 * TILE, show: 'lever', until: 'lever2' },
    { kind: 'mural', id: 'mural-plug', x: 10 * TILE, y: 89 * TILE, show: 'plug', until: 'wheel3' },
    { kind: 'mural', id: 'mural-keep', x: 30 * TILE, y: 130 * TILE, show: 'plug', until: 'well4' },
  ];

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 6 * TILE, y: F1 * TILE - T.playerH },
    parts: [...parts, ...gems.map(({ stage, ...m }) => m), exit, ...murals],
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'gateOpen', id: 'gate1', say: 'DYES' },
  { event: 'doorOpen', id: 'door2', say: 'JOIN' },
  { event: 'gateOpen', id: 'gate3', say: 'GUTTER' },
  { event: 'gateOpen', id: 'gateW', say: 'WELL' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first: a first guess, to be set from a clean run of the play.
const MEDALS = [
  { name: 'gold', time: 80 },
  { name: 'silver', time: 125 },
  { name: 'bronze', time: 165 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const at = (n) => gems.filter((m) => m.stage === n).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const stand = (x, row) => ({ x: x * TILE, y: row * TILE - T.playerH });
  const vest1 = { say: 'the vestibule past the first gate', rest: box(AT.vest1.x0, AT.vest1.y0, AT.vest1.x1, floor(0)) };
  const ledge2 = { say: 'the ledge the join is dropped to', rest: box(AT.ledge2.x0, AT.ledge2.y - 2, AT.ledge2.x1, AT.ledge2.y) };
  const little = { say: 'the little room past the door', rest: box(9, 71, AT.door2.x - 1, floor(1)) };
  const shelf1 = { say: 'the first shelf of the gutter', rest: box(8, 99, 11, 102) };
  const vest3 = { say: 'the vestibule past the gutter', rest: box(AT.vest3.x0, AT.vest3.y0, AT.vest3.x1, floor(2)) };
  const ledge4 = { say: 'the ledge over the well', rest: box(AT.ledge4.x0, AT.ledge4.y - 2, AT.ledge4.x1, AT.ledge4.y) };
  const under = { say: 'under the well', rest: box(9, 158, 25, floor(3)) };
  const foot = { say: 'the foot', rest: box(2, top(4), 40, top(4) + 6) };
  const alcove = { say: 'the golden alcove', rest: box(54, 150, 61, floor(3)) };
  const DYED = ['valveY', 'valveW', 'tankY1', 'tankW1', 'bucket1'];
  const JOINED = [...DYED, 'lever2', 'flap2', 'wheel2'];
  const CARRIED = [...JOINED, 'wheel3'];
  const KEPT = [...CARRIED, 'valveY4', 'tankW4', 'tankY4', 'well4'];
  return [
    // The dyes: the start room, shut by its gate, and nothing past it.
    { name: 'start', worked: [], reach: ['valveY', 'valveW', ...at(0)], not: [vest1, ledge2, ...later(0)] },
    // The bucket full and the gate open: on to the vestibule and down the hole to the join's ledge and its lever.
    { name: 'the dyes mixed', worked: DYED, reach: [vest1, ledge2, 'lever2', ...at(1)], not: [little, shelf1, ...later(1)] },
    // The wheel wound, the door open: the little room and the hole down to the gutter's first shelf.
    { name: 'the wheel wound', worked: JOINED, from: stand(AT.ledge2.x0 + 2, AT.ledge2.y), reach: [little, shelf1, ...at(2)], not: [vest3, ledge4, ...later(2)] },
    // The yellow carried to the bucket, the gate open: the vestibule and down to the ledge over the well, and the valve in the shaft.
    { name: 'the yellow carried', worked: CARRIED, from: stand(9, 102), reach: [vest3, ledge4, under, 'valveY4', 'lever4', ...at(3)], not: [foot, alcove, ...later(3)] },
    // The well full of water alone and its gate open, with the block in the gap and the valve opened: down the hole to the foot, and the exit.
    { name: 'kept apart', worked: KEPT, from: stand(AT.ledge4.x0 + 2, AT.ledge4.y), reach: [foot, 'exit', ...at(4)], not: [alcove] },
    // Off the main line: the same valve and block have run the yellow on along the shelf to the wheel that wants yellow, wound, its gate
    // open, and the golden gem is past it. (The one valve does both.)
    { name: 'the golden alcove', aside: true, worked: [...KEPT, 'wheelY'], from: stand(AT.ledge4.x0 + 2, AT.ledge4.y), reach: [alcove, ...at(5)], not: [] },
  ];
}

export default { id: 'seven', name: 'Dyeworks', build };
