// Level five, Pumphouse: the pipe and its pump. Water that goes into a pipe's mouth comes out of its
// spout somewhere else, and a pump on a pipe passes water only while something turns it: it is how
// water goes uphill. It assumes the twin burner and the magnet, and is finishable
// with the jet, the down burn and walking alone. Content only, as level four is: its tiles, its
// parts in the order the game steps them (the pipes first, since a pipe names itself in the mask's
// four high bits and only the first fifteen sources can be named), and the `stages` that
// tools/reach.mjs proves.
//
// The way through, in the order the plan gives its five beats (plans/more-levels.md):
//
//   1. the pipe       the start room: a tank over a grated mouth in the floor, and a valve in the
//                     way, at the foot of the pipe, a step towards the gate; let out, its water goes down the mouth, up a pipe with a length of glass
//                     in it on the back wall, out of a spout high on the far side into a bucket,
//                     and the bucket opens the gate out of the room. No pump
//   2. the pump       a sump in the floor whose tank let itself out when the level began, so the
//                     pipe up from it is full, and still: its pump does not turn. Beside the pump
//                     its wheel, dry, over two cups under a grate; a lever in the way sends a small
//                     stream from the ceiling over the wheel into the first cup, the pump turns,
//                     what it lifts comes down from the header in the hall above onto a flap that
//                     sends it into the well beside the lift, the well fills and the lift rises to
//                     the upper floor. Walked past again, the lever is thrown back, the stream goes
//                     elsewhere, the pump stops, and the pipe keeps its water
//   3. the loop       on the upper floor the well, full, runs over into a drain. A second lever
//                     swings the flap, and the lifted water falls on through the floor over the
//                     same wheel into the second cup: the water turns the pump that lifts it, and
//                     the small stream is not needed. Thrown back, the small stream is sent through
//                     a pipe of its own into the trough beyond the lift, a long shallow tank with a
//                     floor of hatch: floated on, it is crossed; dry, it drops the player through to
//                     the floor below. The stream cannot turn the pump and fill the trough at once
//   4. three uses     what the second cup lets through its floor goes down a pipe that brings it up
//                     to the far floor, where a third lever sends it on down the level: through a
//                     wheel that winds the door on, into a bucket on the gate after it, and over
//                     into the well under the last lift
//   5. the exit       at the top of the last lift
//
// Off the main line: a golden gem at the top of a glass shaft beside the header, which fills only
// when the pump is turned by both streams at once, since only then does more come up the pipe than
// the hole in the header's floor lets through; three sprouts, one of them watered only by the first
// pipe's spout; and a route for the quick, below.
//
// The pump's turner. A wheel's `out` is how far it has wound, and it never unwinds: a pump turned
// by a wheel would pass for ever once the wheel was wound, and could not go faster for more water.
// So the pump is turned by a pit over the two cups under the wheel ("pump"): each cup leaks through
// its floor and runs over at its rim, so it stands full while a stream falls into it and empties
// within a few seconds of the stream going elsewhere, and the pit says how full the cups are. One
// cup full is a pump at a little under half its rate, both is nearly all of it; the film a cup
// keeps on its floor is under the pit and is not counted, so a pump with neither stream is still.
// The wheel over the cups turns with what falls through it, for the eye.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, DRAINPIT, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// Where everything is, in tiles, said once.
export const AT = {
  // The start room, its floor, and the corridor on to the pump room.
  room: { x0: 3, y0: 38, x1: 36, y1: 55 },
  floor: 56,
  tank1: { x0: 12, y0: 41, x1: 21, y1: 48, o0: 16, o1: 17 },
  mouth1: { x: 16, y: 56, w: 2, h: 1 },
  riser1: 24,
  spout1: { x: 31, y: 41, to: 'down' },
  bucket1: { x: 27, y: 43, w: 8, h: 6 },
  gate1: { x: 37, y: 50, w: 2, h: 6 },
  corridor: { x0: 39, x1: 61, y0: 53 },
  // The pump room: the sump tank on its left wall, over the sump; the riser, the lever, the wheel
  // over the cups, the well and the lift.
  sumpTank: { x0: 62, y0: 3, x1: 71, y1: 50, o0: 65, o1: 68 },
  sump: { x0: 64, x1: 69 },
  riser2: 73,
  lever1: { x: 74, y: 54 },
  meter: { x: 81, y: 34, w: 5, h: 5 },
  slab: { y0: 32, y1: 37 },
  well2: { x: 87, y: 33, w: 6, h: 17 },
  lift2: { x: 94, w: 4 },
  // The small tank over the upper floor, and the hinges of the two flaps in the slab.
  smallTank: { x0: 74, y0: 3, x1: 82, y1: 24, o0: 79, o1: 80 },
  hinge1: { x: 80, y: 35 },
  hinge2: { x: 86, y: 34 },
  upper: { x0: 72, x1: 99, roof: 25 },
  lever2: { x: 72, y: 30 },
  // The hall over the upper floor: the header the pump lifts into, with a hole in its floor over the
  // second flap and a lip at its top, and the golden shaft beside it that what runs over the lip fills.
  hall: { x0: 83, x1: 93, y0: 1 },
  header: { x0: 83, x1: 87, y0: 3, y1: 9, out: 85, lip: 5 },
  gold: { x: 88, w: 2, y0: 4, y1: 31 },
  // The trough, and the chasm under it.
  trough: { x0: 100, x1: 123, y: 32, h: 2, roof: 29 },
  // The far floor, the third lever and the third flap under the carrier's spout.
  far: { x0: 124, x1: 140, roof: 25 },
  lever3: { x: 126, y: 30 },
  cistern: { x0: 127, y0: 18, x1: 133, y1: 24, o0: 130, o1: 131 },
  // The cascade under the far floor: the wheel, the bucket and the well; and the player's way down
  // beside it, the door, the drop, the gate, the last room, the lift and the exit room.
  wheel4: { x: 130, y: 33, w: 4, h: 6 },
  bucket4: { x: 126, y: 41, w: 8, h: 5 },
  well4: { x: 125, y: 48, w: 11, h: 10 },
  door4: { x: 141, y: 29, w: 2, h: 3 },
  drop: { x0: 143, x1: 146, y0: 26, floor: 48 },
  gate4: { x: 147, y: 44, w: 2, h: 4 },
  last: { x0: 149, x1: 163, y0: 40 },
  lift4: { x: 160, w: 4 },
  top: { x0: 158, x1: 170, y0: 20, floor: 27 },
};

// Where the mains lever is shut away: see where it is cut.
const MAINS = { x: 1, y: 1 };

function build() {
  const { tiles, fill, tank, drain, size } = sheet(180, 64);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const F = AT.floor;

  // Beat 1, the pipe. The start room, closed but for the gate on its right; the tank over the
  // grated mouth in its floor, the player beside the foot of the pipe (the start is clear of a
  // phone's buttons) and the valve on the floor at the pipe's foot, a step to their right: in the
  // way to the gate, so the first step towards it opens the tank, and the valve's wall picture is
  // under the tank beside them. It stood a step to their left, behind them and unlit, and was not
  // found (the user, 2026-11-15: "the switch at the start isn't obvious at all"). The pipe goes up
  // the back wall to its spout, and the bucket is under the spout. What the bucket cannot hold runs
  // over its rim onto a grate under it, and goes home to the tank, which is open for good: so
  // the pipe runs for as long as the level does, and the first sprout drinks at its foot.
  const r = AT.room;
  cut(r.x0, r.y0, r.x1, r.y1);
  const t1 = AT.tank1;
  const tank1 = { kind: 'tank', id: 'tank1', from: 'valve1', ...tank(t1.x0, t1.y0, t1.x1, t1.y1, t1.o0, t1.o1) };
  const m1 = AT.mouth1;
  cut(m1.x, m1.y, m1.x + m1.w - 1, m1.y);
  const b1 = AT.bucket1;
  drain(b1.x - 1, b1.x + b1.w, F);
  const g1 = AT.gate1;
  cut(g1.x, g1.y, g1.x + g1.w - 1, g1.y + g1.h - 1);
  // The mains lever, which starts on and lets the two tanks of the pump room out from the first
  // step, is in a pocket of its own in the rock of the level's top left corner, where no view comes:
  // it is how a tank runs from the start, and not a thing to be thrown. It stood on a shelf in the
  // start room, the brightest switch in sight, and thrown off it stopped the pump room's water.
  cut(MAINS.x, MAINS.y, MAINS.x + 1, MAINS.y + 1);
  // The corridor on, long enough that the pump room is off the screen while the start room is on it.
  const c = AT.corridor;
  cut(c.x0, c.y0, c.x1, F - 1);

  // Beat 2, the pump. The sump tank stands on the room's left wall, over the sump, and runs from
  // the first step: its water is in the pipe before the player comes. The floor either side of the
  // sump is grate over drain, for what splashes out of it.
  const st = AT.sumpTank;
  cut(st.x0, st.y0, st.x1, F - 1);
  const sumpTank = { kind: 'tank', id: 'sumpTank', from: 'mains', ...tank(st.x0, st.y0, st.x1, st.y1, st.o0, st.o1) };
  const sp = AT.sump;
  cut(sp.x0, F, sp.x1, F + 2);
  drain(st.x0, sp.x0 - 1, F);
  drain(sp.x1 + 1, st.x1, F);
  // The room itself, under the slab, and the passage under the well to the lift.
  const sl = AT.slab;
  cut(st.x1 + 1, sl.y1 + 1, AT.lift2.x + AT.lift2.w + 1, F - 1);
  // The pump's turner: a well in the slots where the two streams that can turn the pump come out of
  // the slab side by side, the small stream on the left and the lifted water on the right, and a
  // tile under it. What it counts is falling water, so it reads nothing the moment neither falls,
  // and more the more falls; and a well reads nothing at all under its first hundred particles, so
  // a stray drop does not turn the pump. Under it the wheel, and on the floor a drain under the
  // small stream and the carrier's mouth under the lifted water.
  const mt = AT.meter;
  const pumpPit = { kind: 'well', id: 'pump', ...mt };
  const wheel2 = { kind: 'wheel', id: 'wheel2', cx: (mt.x + 2.5) * TILE, cy: 50 * TILE, r: 26, zone: { x: mt.x - 1, y: 41, w: mt.w + 2, h: F - 41 } };
  drain(mt.x - 1, mt.x + mt.w - 2, F);
  const leak = { x: mt.x + mt.w - 1, y: F, w: 2, h: 1 };
  cut(leak.x, leak.y, leak.x + leak.w - 1, leak.y);
  // The line of lamps from the first lever to the first flap goes up the pump room's left wall and
  // then through the slab's rock, where the worked-out route would climb the middle of the room, over
  // the mural of the pump (the picture's `wire`, in tiles).
  const lever1 = { kind: 'lever', id: 'lever1', ...AT.lever1, wire: { flap1: [{ x: 72, y: 55 }, { x: 72, y: 37 }, { x: 79.5, y: 37 }] } };
  // The well, glass in the room and cut through the slab, its top open only to the second flap's
  // pocket; its floor over the passage. Full, it runs over into a drain at the top of its far wall.
  const w2 = AT.well2;
  cut(w2.x, w2.y, w2.x + w2.w - 1, sl.y1);
  fill(w2.x - 1, sl.y1 + 1, w2.x - 1, w2.y + w2.h, GLASS);
  fill(w2.x + w2.w, sl.y1 + 1, w2.x + w2.w, w2.y + w2.h, GLASS);
  fill(w2.x - 1, w2.y + w2.h, w2.x + w2.w, w2.y + w2.h, METAL);
  fill(w2.x + w2.w, w2.y, w2.x + w2.w, w2.y, DRAINPIT);
  const well2 = { kind: 'well', id: 'well2', x: w2.x, y: w2.y, w: w2.w, h: w2.h };
  // The lift's shaft through the slab.
  const l2 = AT.lift2;
  cut(l2.x, sl.y0, l2.x + l2.w - 1, sl.y1);
  // It rises no further than the upper floor, so that it is no step up to a flight over the trough;
  // a well that stands a little short of full leaves it a hop under the floor.
  const lift2 = { kind: 'lift', id: 'lift2', from: 'well2', x: l2.x, y: F, w: l2.w, travel: (F - sl.y0) * TILE };
  // Whatever runs down the lift's shaft (what the golden shaft cannot hold, run over into the hall)
  // is taken by a grate under the lift and a drain beside its top.
  drain(l2.x, l2.x + l2.w - 1, F);
  drain(l2.x - 1, l2.x - 1, sl.y0);

  // The upper floor, over the slab: the small tank in the rock over its roof, its stream falling
  // across the room onto a grate in the floor and the first flap under it, in the slab. Lever one
  // swings that flap: on, the stream falls on through the slab over the wheel into the first cup;
  // off, it goes down the mouth of the pipe that runs to the trough.
  const u = AT.upper;
  cut(u.x0, u.roof + 1, u.x1, sl.y0 - 1);
  const sm = AT.smallTank;
  cut(sm.x0, sm.y0, sm.x1, sm.y1);
  const smallTank = { kind: 'tank', id: 'smallTank', from: 'mains', ...tank(sm.x0, sm.y0, sm.x1, sm.y1, sm.o0, sm.o1) };
  cut(sm.o0, sm.y1 + 1, sm.o1, u.roof);
  const h1 = AT.hinge1;
  fill(sm.o0, sl.y0, sm.o1, sl.y0, GRATE);
  // As level three's fork is cut: a divider under the hinge, the left mouth beside it below the
  // hinge's row, and the way out on the right a tile above it, so that the plate tips the whole
  // stream one way or the other.
  cut(h1.x - 2, sl.y0 + 1, h1.x + 1, h1.y - 1);
  cut(h1.x - 2, h1.y, h1.x - 1, h1.y);
  cut(h1.x + 1, h1.y, h1.x + 2, sl.y1);
  const feederMouth = { x: h1.x - 2, y: h1.y + 1, w: 2, h: 1 };
  cut(feederMouth.x, feederMouth.y, feederMouth.x + 1, feederMouth.y);
  const flap1 = { kind: 'flap', id: 'flap1', from: 'lever1', x: h1.x, y: h1.y, len: 3, a: 315, b: 225 };

  // The hall over the upper floor, and in it the header the pump lifts into, hung from its roof: a
  // box with a hole in its floor, and its far wall cut down at the top. The hole lets through all
  // that one cup's worth of pumping brings; both cups' worth is more than it can, and the rest runs
  // over the lip into the golden shaft beside it, a glass shaft with a hatch either side of its
  // foot on the upper floor, which is walked through, and the golden gem at its top, out of reach of
  // a held burn from its floor.
  const hl = AT.hall;
  cut(hl.x0, hl.y0, hl.x1, u.roof);
  const hd = AT.header;
  fill(hd.x0, hd.y0, hd.x0, hd.y1, METAL);
  fill(hd.x1, hd.lip + 1, hd.x1, hd.y1, METAL);
  fill(hd.x0, hd.y1, hd.x1, hd.y1, METAL);
  cut(hd.out, hd.y1, hd.out, hd.y1);
  const gd = AT.gold;
  fill(gd.x - 1, hd.y1 + 1, gd.x - 1, gd.y1 - 2, GLASS);
  fill(gd.x + gd.w, gd.y0, gd.x + gd.w, gd.y1 - 2, GLASS);
  fill(gd.x - 1, gd.y1 - 1, gd.x - 1, gd.y1, HATCH);
  fill(gd.x + gd.w, gd.y1 - 1, gd.x + gd.w, gd.y1, HATCH);
  fill(gd.x, sl.y0, gd.x + gd.w - 1, sl.y0, ROCK);
  const goldWater = { kind: 'pit', id: 'goldWater', x: gd.x, y: gd.y0 + 1, w: gd.w, h: gd.y1 - gd.y0 };
  // The second flap, under a grate in the floor below the header's hole: lever two off, it sends
  // the water right, into the well; on, left, down through the slab over the wheel into the second
  // cup.
  const h2 = AT.hinge2;
  fill(h2.x - 2, sl.y0, h2.x, sl.y0, GRATE);
  cut(h2.x - 2, sl.y0 + 1, w2.x, sl.y0 + 1);
  // Its left way out is a cup in the slab, two tiles across and four deep, inside the pump's well:
  // it leaks through half its floor onto the wheel and the carrier's mouth under it, and runs over
  // its top back into the flap's pocket. While the lifted water falls into it, it stands full and
  // counts with the pump's well, so the loop keeps the pump turning without the small stream;
  // without it, it runs out within a second, and the pump is still.
  cut(h2.x - 2, h2.y, h2.x - 1, sl.y1);
  fill(h2.x - 3, h2.y, h2.x - 3, sl.y1, ROCK);
  fill(h2.x - 2, h2.y + 3, h2.x - 2, sl.y1 + 1, ROCK);
  const flap2 = { kind: 'flap', id: 'flap2', from: 'lever2', x: h2.x, y: h2.y, len: 2, a: 225, b: 315 };
  // The second lever's line runs through the slab's rock under the upper floor, and not down through
  // the alcove under it and across the meter's glass (the picture's `wire`, in tiles).
  const lever2 = { kind: 'lever', id: 'lever2', ...AT.lever2, wire: { flap2: [{ x: 74, y: 32 }, { x: 85.5, y: 32 }] } };
  // Each stream crosses the upper floor between walls of glass, so that neither splashes onto the
  // other's grate, and the player walks through them by a door at the foot of each, two tiles tall.
  // A hatch is a door, and a door is a player's height: the player is 14 px and a tile 8. These
  // were hatch the whole way up, 7, 6 and 22 tiles of it, each swinging as one plate; the owner
  // play-tested and said there should never be a place where more than a character height door
  // opens (2026-11-18), so a run of hatch up a wall is two tiles tall at most (levels' lint).
  const curtain = (x, y0) => {
    fill(x, y0, x, sl.y0 - 3, GLASS);
    fill(x, sl.y0 - 2, x, sl.y0 - 1, HATCH);
  };
  curtain(sm.o0 - 1, u.roof);
  curtain(sm.o1 + 1, u.roof + 1);
  curtain(hd.x0, hd.y1 + 1);

  // Beat 3, the trough: two tiles of water over a floor of hatch, under a low roof, from the lift's
  // top to the far floor. What the small stream brings it runs over onto a drain at the far end;
  // without it, it runs out through a grate in its far end within a few seconds, and is dry. Under
  // it the chasm, down to the floor of the pump room, which it joins at the lift.
  const tr = AT.trough;
  cut(l2.x + l2.w, sl.y1 + 1, tr.x1, F - 1);
  cut(l2.x + l2.w, tr.y + tr.h + 1, tr.x1, sl.y1);
  cut(l2.x + l2.w, tr.roof + 1, tr.x0 - 1, sl.y0 - 1);
  cut(tr.x0, tr.roof + 1, tr.x1, tr.y + tr.h - 1);
  fill(tr.x0, tr.y + tr.h, tr.x1, tr.y + tr.h, HATCH);
  drain(tr.x1, tr.x1, tr.y + tr.h);
  const trough = { kind: 'pit', id: 'trough', x: tr.x0, y: tr.y, w: tr.x1 - tr.x0 + 1, h: tr.h };

  // Beat 4. The far floor, with a drain at its near end for what the trough runs over, the third
  // lever in the way across it, and over it the carrier's spout onto the third flap: off, the water
  // goes down a drain; on, through a grate onto the wheel under the floor.
  const fa = AT.far;
  cut(fa.x0, fa.roof + 1, fa.x1, sl.y0 - 1);
  drain(fa.x0 + 1, fa.x0 + 3, sl.y0);
  // The cistern in the roof, which the carrier fills: shut, what comes runs over the top of its wall
  // into a drain; let out by the third lever, it falls across the far floor through a grate onto
  // the wheel under it.
  const cs = AT.cistern;
  cut(cs.x0, cs.y0 - 2, cs.x1, cs.y1);
  const cistern = { kind: 'tank', id: 'cistern', from: 'lever3', ...tank(cs.x0, cs.y0, cs.x1, cs.y1, cs.o0, cs.o1) };
  fill(cs.x0, cs.y0 + 1, cs.x0, cs.y0 + 1, DRAINPIT);
  cut(cs.o0, cs.y1 + 1, cs.o1, fa.roof);
  fill(cs.o0, sl.y0, cs.o1, sl.y0, GRATE);
  const lever3 = { kind: 'lever', id: 'lever3', ...AT.lever3 };
  // The wheel under the far floor, the bucket under it, and the well under the bucket.
  const w4 = AT.wheel4;
  cut(w4.x, sl.y0 + 1, w4.x + w4.w, w4.y + w4.h - 1);
  cut(w4.x, w4.y + w4.h, w4.x + w4.w - 1, w4.y + w4.h);
  const wheel4 = { kind: 'wheel', id: 'wheel4', cx: (w4.x + 2) * TILE, cy: (w4.y + 3) * TILE, r: 20, zone: { ...w4 }, need: 900 };
  const b4 = AT.bucket4;
  const wl = AT.well4;
  cut(wl.x, b4.y - 1, wl.x + wl.w - 1, wl.y + wl.h - 1);
  fill(wl.x - 1, wl.y - 2, wl.x - 1, wl.y + wl.h, GLASS);
  fill(wl.x + wl.w, wl.y - 2, wl.x + wl.w, wl.y + wl.h, GLASS);
  fill(wl.x - 1, wl.y + wl.h, wl.x + wl.w, wl.y + wl.h, METAL);
  fill(wl.x + wl.w, wl.y - 3, wl.x + wl.w, wl.y - 3, DRAINPIT);
  const bucket4 = { kind: 'bucket', id: 'bucket4', ...b4, drop: 2 * TILE, need: 350 };
  const well4 = { kind: 'well', id: 'well4', ...wl };
  // The beam's run from the bucket to its gate, a slot a tile high in the rock.
  cut(wl.x + wl.w, b4.y - 1, AT.gate4.x - 1, b4.y - 1);
  // The door at the far floor's end, the drop beyond it with ledges down its side to climb back
  // by, the gate at its foot, the last room, the lift and the room at its top with the exit.
  const d4 = AT.door4;
  cut(d4.x, d4.y, d4.x + d4.w - 1, d4.y + d4.h - 1);
  const door4 = { kind: 'bars', id: 'door4', flavour: 'door', from: 'wheel4', ...d4 };
  const dr = AT.drop;
  cut(dr.x0, dr.y0, dr.x1, dr.floor - 1);
  for (const y of [34, 41]) fill(dr.x0, y, dr.x0 + 1, y, ROCK);
  const g4 = AT.gate4;
  cut(g4.x, g4.y, g4.x + g4.w - 1, g4.y + g4.h - 1);
  const gate4 = { kind: 'bars', id: 'gate4', flavour: 'gate', from: 'bucket4', ...g4 };
  const la = AT.last;
  cut(la.x0, la.y0, la.x1, dr.floor - 1);
  const l4 = AT.lift4;
  const tp = AT.top;
  cut(l4.x, tp.floor, l4.x + l4.w - 1, dr.floor - 1);
  cut(tp.x0, tp.y0, tp.x1, tp.floor - 1);
  // It rises a tile past the room at its top: the well under it is seen to stand at 0.95 to 1 of
  // full, and at 0.95 the lift still comes level with that floor.
  const lift4 = { kind: 'lift', id: 'lift4', from: 'well4', x: l4.x, y: dr.floor, w: l4.w, travel: (dr.floor - tp.floor + 1) * TILE };
  const exit = { kind: 'exit', id: 'exit', x: (tp.x1 - 3) * TILE, y: tp.floor * TILE - 40, w: 24, h: 40 };

  // The pipes, first among the sources. The first runs up the start room's back wall, its glass on
  // the riser; the pumped one from the sump up beside the wheel and the hall to the header; the
  // carrier from the second cup's floor under the floors and up to the far floor; the feeder from
  // the first flap's left mouth along the slab to the trough.
  const pipe1 = { kind: 'pipe', id: 'pipe1', mouth: { ...m1 }, spout: { ...AT.spout1 }, path: [{ x: AT.riser1, y: F - 1 }, { x: AT.riser1, y: AT.spout1.y }] };
  const lifter = {
    kind: 'pipe',
    id: 'lifter',
    mouth: { x: sp.x0, y: F + 2, w: sp.x1 - sp.x0 + 1, h: 1 },
    spout: { x: hd.out, y: hd.y0 - 1, to: 'down' },
    path: [{ x: AT.riser2, y: F + 2 }, { x: AT.riser2, y: hd.y0 - 2 }, { x: hd.out, y: hd.y0 - 2 }],
    pump: 'pump',
    rate: 8000,
  };
  const carrier = {
    kind: 'pipe',
    id: 'carrier',
    mouth: leak,
    spout: { x: cs.o0, y: cs.y0 - 1, to: 'down' },
    path: [{ x: leak.x, y: F + 2 }, { x: fa.x1 - 3, y: F + 2 }, { x: fa.x1 - 3, y: cs.y0 - 2 }, { x: cs.o0, y: cs.y0 - 2 }],
  };
  const feeder = { kind: 'pipe', id: 'feeder', mouth: feederMouth, spout: { x: tr.x0 + 1, y: tr.y - 1, to: 'down' }, path: [{ x: h1.x - 1, y: sl.y1 }, { x: tr.x0 + 1, y: sl.y1 }] };

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    // The start room: one over the start, one by the bucket.
    [22.5 * TILE, 49 * TILE, 0],
    [36 * TILE, 47 * TILE, 0],
    // The corridor on.
    [50 * TILE, (F - 1) * TILE, 1],
    // The pump room, over the wheel, and in the passage under the well.
    [77 * TILE, 42 * TILE, 1],
    [90 * TILE, (F - 1) * TILE, 1],
    // The upper floor, and the far end of the far floor.
    [92 * TILE, 28 * TILE, 2],
    [138 * TILE, 30 * TILE, 3],
    // The far floor; the drop; the last room.
    [135 * TILE, 28 * TILE, 3],
    [144.5 * TILE, 40 * TILE, 4],
    [155 * TILE, (dr.floor - 1) * TILE, 5],
    // The golden gem at the top of its shaft.
    [(gd.x + 1) * TILE, (gd.y0 + 1) * TILE, 7, true],
    // The exit room.
    [164 * TILE, (tp.floor - 1) * TILE, 6],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const sprouts = [
    // At the foot of the first bucket, on its grate: watered only by the first pipe's spout.
    [36 * TILE, F * TILE],
    // On the far floor by the trough's end, where what the small stream brings it runs over.
    [124.5 * TILE + 4, sl.y0 * TILE],
    // In the last room, by the well's overflow.
    [151 * TILE, dr.floor * TILE],
  ].map(([x, ground], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y: ground - T.sproutH / 2 }));

  const valve1 = { kind: 'valve', id: 'valve1', x: AT.riser1 * TILE, y: F * TILE - 16, w: 16, h: 16 };
  const mains = { kind: 'lever', id: 'mains', ...MAINS, on: true, wire: false };
  const parts = [
    pipe1,
    lifter,
    carrier,
    feeder,
    valve1,
    mains,
    lever1,
    lever2,
    lever3,
    tank1,
    sumpTank,
    smallTank,
    cistern,
    flap1,
    flap2,
    { kind: 'bucket', id: 'bucket1', ...b1, drop: 3 * TILE, need: 450 },
    { kind: 'bars', id: 'gate1', flavour: 'gate', from: 'bucket1', ...g1 },
    pumpPit,
    wheel2,
    well2,
    lift2,
    trough,
    goldWater,
    wheel4,
    door4,
    bucket4,
    gate4,
    well4,
    lift4,
    ...gems.map(({ stage, ...m }) => m),
    ...sprouts,
    exit,
    // The wall picture of the pump and its wheel, on the pump room's wall between the riser and the
    // wheel, beckoning until the pump first passes.
    // And the valve's, under the first tank beside the start, until the valve is opened.
    { kind: 'mural', id: 'mural-valve', x: 13 * TILE, y: 50 * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-pump', x: (AT.riser2 + 1) * TILE + 2, y: 41 * TILE, show: 'pump', until: 'lifter' },
  ];
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 22 * TILE, y: F * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'gateOpen', id: 'gate1', say: 'PIPE' },
  { event: 'liftTop', id: 'lift2', say: 'PUMP' },
  { event: 'doorOpen', id: 'door4', say: 'WHEEL' },
  { event: 'gateOpen', id: 'gate4', say: 'BUCKET' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says
// from the builder's own clean run: tools/plays/five.mjs on the GPU at real speed, 2026-11-14, three
// runs in a row reached the exit at 111.2, 110.7 and 110.5 seconds with every gem and every bloom,
// the golden gem among them, and thirty seconds of it spent counting the loop; gold a little under
// that, silver half as long again and bronze twice. No person has played against these.
const MEDALS = [
  { name: 'gold', time: 105 },
  { name: 'silver', time: 165 },
  { name: 'bronze', time: 220 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const due = (n) => gems.filter((m) => m.stage <= n).map((m) => m.id);
  const at = (n) => gems.filter((m) => m.stage === n).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const F = AT.floor;
  const pumpRoom = { say: 'the pump room', rest: box(AT.sumpTank.x0, AT.slab.y1 + 1, AT.lift2.x + AT.lift2.w, F) };
  const upper = { say: 'the upper floor', rest: box(AT.upper.x0, AT.upper.roof + 1, AT.lift2.x + AT.lift2.w, AT.slab.y0) };
  const farFloor = { say: 'the far floor', rest: box(AT.far.x0, AT.far.roof + 1, AT.far.x1 + 1, AT.slab.y0) };
  const pastDoor = { say: 'the drop past the door', rest: box(AT.drop.x0, AT.drop.y0, AT.drop.x1 + 1, AT.drop.floor) };
  const pastGate = { say: 'the last room past the gate', rest: box(AT.last.x0, AT.last.y0, AT.last.x1 + 1, AT.drop.floor) };
  const topRoom = { say: 'the room at the top of the last lift', rest: box(AT.top.x0, AT.top.y0, AT.top.x1 + 1, AT.top.floor) };
  const goldShaft = { say: 'the top of the golden shaft', rest: box(AT.gold.x, AT.gold.y0, AT.gold.x + AT.gold.w, AT.gold.y0 + 4) };
  // On the pump room's floor by the lever; at the lift's top; on the upper floor by the golden
  // shaft; on the far floor by the trough; at the foot of the drop; in the last room.
  const byLever = { x: (AT.lever1.x - 2) * TILE, y: F * TILE - T.playerH };
  const liftTop = { x: (AT.lift2.x + AT.lift2.w) * TILE + 1, y: AT.slab.y0 * TILE - T.playerH };
  const byShaft = { x: (AT.gold.x + 4) * TILE, y: AT.slab.y0 * TILE - T.playerH };
  const farEnd = { x: (AT.far.x0 + 4) * TILE, y: AT.slab.y0 * TILE - T.playerH };
  const dropFoot = { x: (AT.drop.x0 + 1) * TILE, y: AT.drop.floor * TILE - T.playerH };
  const lastFloor = { x: (AT.last.x0 + 3) * TILE, y: AT.drop.floor * TILE - T.playerH };
  const PIPED = ['valve1', 'tank1', 'pipe1', 'bucket1'];
  const PUMPED = [...PIPED, 'lifter', 'well2'];
  const FLOATED = [...PUMPED, 'trough'];
  const SENT = [...FLOATED, 'carrier', 'lever3'];
  return [
    // Beat 1: the start room, shut by its gate, and nothing past it.
    { name: 'start', worked: [], reach: ['valve1', ...due(0)], not: [pumpRoom, ...later(0)] },
    // The bucket full and the gate open: on into the pump room, to the lever and the wheel, and not
    // up to the upper floor while the pump is still.
    { name: 'the pipe passing', worked: PIPED, reach: [pumpRoom, 'lever1', ...at(1)], not: [upper, farFloor, ...later(1)] },
    // The pump turned, the well full: the lift to the upper floor and its lever; the trough dry,
    // and the far floor out of reach.
    { name: 'the pump turned', worked: PUMPED, from: byLever, reach: [upper, 'lever2', ...at(2)], not: [farFloor, goldShaft, ...later(2)] },
    // Off the main line, in beat 3: the loop closed with the small stream still on, the pump turned by both streams, the golden shaft full, floated up from
    // its hatch on the upper floor.
    { name: 'the golden shaft', aside: true, worked: [...PUMPED, 'goldWater'], from: byShaft, reach: [goldShaft, ...at(7)], not: [farFloor] },
    // Beat 3: the trough full, searched from the lift's top: across it to the far floor.
    { name: 'the loop closed', hint: [], worked: FLOATED, from: liftTop, reach: [farFloor, 'lever3', ...at(3)], not: [pastDoor, goldShaft, ...later(3)] },
    // Beat 4: the water sent on, the wheel wound and the door open: down the drop to the gate.
    { name: 'the door open', worked: [...SENT, 'wheel4'], from: farEnd, reach: [pastDoor, ...at(4)], not: [pastGate, topRoom, ...later(4)] },
    { name: 'the gate open', worked: [...SENT, 'wheel4', 'bucket4'], from: dropFoot, reach: [pastGate, ...at(5)], not: [topRoom, 'exit'] },
    { name: 'the last lift', hint: [{ id: 'well4', share: 0.5 }], worked: [...SENT, 'wheel4', 'bucket4', 'well4'], from: lastFloor, reach: [topRoom, 'exit', ...at(6)], not: [] },
  ];
}

export default { id: 'five', name: 'Pumphouse', build };
