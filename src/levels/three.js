// Level three, Floodgate: the freeze tool, routing and the water toys. Content only: nothing here
// moves, and nothing here is a rule. The player arrives holding the twin burner and the magnet
// (`assumes`), and finds the frost coil in the first room.
//
// The twin burner lifts the player nearly twenty tiles from standing, so every height in this
// file is set against that: what must be out of reach is more than twenty tiles over the nearest
// place to stand, and what must be in reach is under sixteen. The level is drawn by carving open
// space out of solid rock, so that what is not carved is wall.
//
// The beats, in the order the player meets them, and why each is laid out as it is:
//
//   1. The coil room. The player starts in a low alcove under the ledge, at the room's right end,
//      and the coil's plinth stands on the floor just outside it, in a bay under the ledge's end, so
//      that walking out of the alcove takes it before anything else (see the start). The ledge
//      overhead, the corridor's mouth, is twenty-three tiles up, which the twin burner cannot reach
//      from anywhere the player can stand, and nothing else in the room is to be stood on. Beside the
//      plinth is a tall glass shaft, two tiles wide inside, standing on the floor and open at its top
//      onto the ledge, with a door into it at its foot (a hatch, which holds the water and lets the
//      player through); and on the bay's wall beside the door, a picture of what to do there.
//   2. The shaft. A pipe from the upper tank lets a stream out at the shaft's foot, and the shaft's
//      floor leaks it away as fast as it comes, through openings that are each narrower than the
//      player, into a trap under the floor (see the trap), so the shaft only ever holds a puddle. The
//      player walks in, stands in it, and presses the freeze once, anywhere on the floor: the frost
//      reaches from four pixels under the feet to thirteen, and the openings are all within that of
//      every place there is to stand, so one press plugs the leak. The shaft fills in about eight
//      seconds and the player, doing nothing, floats up with the water to its top, where the ledge is
//      a walk to the right. The frost lasts twenty-five seconds and more, so there is time to spare;
//      after it the shaft drains, and a player still in it sinks back with the water to the floor and
//      can press again. Nothing is aimed, and nothing is lost by being slow. Three things are not
//      yet as that says, measured on the GPU on 2026-11-14 and 15 and worked round by
//      tools/plays/three.mjs (`SETTLED`, `SLOTS_FULL`, `STAND`), which says the counts. A press made
//      before the trap under the floor has stood full, about seven and a half seconds into the
//      level, freezes a few cells or none and leaves a slow leak; it costs one of the three charges,
//      which is back in eight seconds, and the next press plugged the leak five times in five. About
//      one press in two made the moment a player sinks back fails the same way, before the slots
//      have filled again a second or two on. And a player who stands still is lifted about fourteen
//      pixels onto the stream four seconds on and pushed to the left lip: pressed from there after
//      six seconds it plugged ten times in ten, after ten seconds eight in ten. Standing the trap
//      full from the start with pools was tried six ways: each that filled the slots in time left a
//      puddle twenty to forty pixels deep, which floats the player, since a pool's drained water is
//      laid back in the pool and goes round the trap for good. It wants laid water that goes home
//      somewhere else, which no kind gives yet.
//      The lesson is the one only frost teaches: it stops water.
//   3. The fork. Along the corridor, a lever on its floor throws the flap under the fork's tank:
//      left (as it starts), the stream fills a shallow well and the lift beside it rises to an
//      alcove of gems; right, the stream runs off in a channel and the fountain wakes. The fountain
//      is at the corridor's far end, down a drop, with a wall beside its nozzle to walk into, and
//      lifts the player twenty-five tiles to a ledge of grate, five more than the burner reaches.
//   4. The shallows, at the fountain's head: a basin a tile deep lying on hatches, which hold water
//      and not the player, over a pit as deep as the fountain is tall. Walked into, it lets the
//      player through to the low floor beside the fountain; flown over, it is too wide for one
//      tank under its low roof. Frozen ahead, it is stood on: a hover's flame blows the water from
//      under the player, so the pulse that leaves ice to stand on is the one pressed on the way down,
//      the flame let go a moment before, as the feet come within a few pixels of the water; pressed
//      from the hover itself it leaves a few cells, or none. A crate floats at its
//      near end: a still platform to stand on and freeze from, and nothing more, since the shallows
//      carry no current (see the far side).
//   5. The far side. The second lever, on the near bank, sends the fork's stream on along a channel
//      in the shallows' roof that steps down a tile at a time and pours into the tipper. The tipper
//      throws across the hall onto the wheel, three throws of which wind the last door; the
//      way to the door is along the hall floor, under the arc. The exit is beyond.
//
// Off the main line: the gold stair, in the coil room over the ledge, the middle trough and the high
// trough, out of one falling stream; and four sprouts.
//
// There is no quicker way past the coil room than its lesson: the shaft is the only way up, and the
// press is made as soon as the player is in it.
import { sheet, maskOf, TILE, CELL, W, H, ROCK, METAL, GLASS, GRATE, HATCH, DRAINPIT, LIP, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// Where things are, in tiles, so that the parts, the stages and the play script read one place.
export const AT = {
  // The coil room: its floor, the frost coil's plinth and the glass shaft.
  floor: 58,
  // The start, in the alcove under the ledge, and the coil's plinth just outside it (see the start).
  start: 29,
  alcove: { x0: 28, x1: 30, y: 53 },
  plinth: 27,
  // The glass shaft: its inside, two tiles wide from `x0` to `x1`, from the upper tank's floor
  // (`top`) down to the room's floor, with a wall of glass either side and a door at the right foot.
  tube: { x0: 20, x1: 21, top: 32 },
  // The bay under the ledge's end, between the shaft and the alcove, from this row to the floor.
  bay: 45,
  // The trap under the shaft's floor: the chamber under it from row `y` to the level's foot, and the
  // riser two tiles wide from `riser`, in the rock beside the shaft, whose drain is in row `drain`,
  // a tile over the shaft's floor (see the trap).
  trap: { y: 60, riser: 15, drain: 56 },
  // The mains lever, under the bay's floor.
  mains: { x: 25 },
  // The cascade, top to bottom: the gold tank under the roof, two troughs (hatch, so that only
  // frozen water in them can be stood on), each spilling over its left lip into the one below, and
  // the upper tank over the shaft. Each trough is its row of water and the tiles it spans.
  gold: { x0: 3, y0: 6, x1: 25, y1: 10, mouth: 23 },
  high: { x0: 21, x1: 25, y: 14 },
  mid: { x0: 13, x1: 23, y: 22 },
  upper: { x0: 2, y0: 24, x1: 22, y1: 31, mouth: 18 },
  // The pipe from under the upper tank's mouth to the foot of the shaft: its intake's column, and
  // the row of its spout, in the shaft's right side at a standing player's chest (see the feed).
  feed: { x: 18, spout: 56 },
  // The ledge the shaft's water carries the player up to, which is the floor of the corridor to the
  // fork, and which runs on over the bay to the shaft's cap.
  ledge: 35,
  // The fork: the tank that feeds it, the hinge and mouths, the well and the lift beside it.
  fork: { x0: 30, y0: 1, x1: 62, y1: 8, m0: 54, m1: 55 },
  hinge: { x: 55, y: 12 },
  well: { x: 49, y: 14, w: 6, h: 4 },
  lift: { x: 42, w: 6, travel: 22 },
  lever1: { x: 52, y: 33 },
  // The fountain's shaft and its nozzle, and the ledge at its head.
  shaft: { x0: 61, x1: 71, top: 16 },
  low: 50,
  nozzle: { x: 66, y: 50 },
  head: 26,
  lever2: { x: 72, y: 24 },
  // The shallows: their water, the hatch they lie on, the low roof over them, and the far bank.
  shallows: { x0: 74, x1: 110, y: 27 },
  roof: 22,
  island: 88,
  // The second flap, at the end of the channel from the fork, and the far side: the tipper on its
  // ledge, the wheel and the last door.
  hinge2: { x: 120, y: 19 },
  tipper: { x: 119, y: 35, w: 6, h: 6 },
  wheel: { x: 126, y: 41, w: 12, h: 8 },
  door: { x: 147, y: 42, w: 2, h: 8 },
};

function build() {
  const { tiles, fill, tank, drain } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  const carve = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const a = AT;

  // The coil room. It is the whole height of the level, because it holds the shaft and the gold
  // stair above it. Its floor is low in the level so that the ledge is out of the twin burner's reach
  // from the floor (23 tiles) and the top of the stair is out of its reach from the ledge.
  carve(2, 2, 27, a.floor - 1);
  // The glass shaft, standing on the room's floor beside the ledge: real walls, which the player
  // cannot pass and water cannot, but for the door at its right foot, from the bay (a hatch, which
  // holds the water and lets the player through). Its left wall rises to the upper tank's
  // floor, which is its lid; its right wall stops at the ledge's height and is capped there, so
  // that the shaft is open at its top onto the ledge, and what it holds when it is full runs over
  // the cap onto the ledge and carries the player with it.
  const sh = a.tube;
  fill(sh.x0 - 1, sh.top, sh.x0 - 1, a.floor - 1, GLASS);
  fill(sh.x1 + 1, a.ledge + 1, sh.x1 + 1, a.floor - 1, GLASS);
  fill(sh.x1 + 1, a.ledge, sh.x1 + 1, a.ledge, METAL);
  fill(sh.x1 + 1, a.floor - 2, sh.x1 + 1, a.floor - 1, HATCH);
  // The ledge runs on from the corridor's mouth to the shaft's cap, over a bay where the coil's
  // plinth, the wall picture and the shaft's door are; and where it meets the cap it is a drain, so
  // that what the full shaft spills over its cap goes back to its tank.
  fill(sh.x1 + 2, a.ledge, 27, a.bay - 1, ROCK);
  drain(sh.x1 + 2, sh.x1 + 3, a.ledge);
  // The leak is a trap, as under a sink. The shaft's floor is two lips two tiles deep, each a wall a
  // cell thick at the left of its tile, so the floor is two slots six pixels wide (narrower than the
  // player, who stands on the lips and never goes in) down to a chamber, which rises at its far end
  // into a riser drained a tile over the shaft's floor. So the slots always stand full of still,
  // dense water, whatever the shaft holds: drained level with the floor, the water in them stood a
  // few pixels under its top and thin where the stream ran down, and one press in eight left a gap.
  // The frost freezes no cell within four pixels of the player and none more than thirteen from the
  // middle of their feet: in a shaft two tiles wide, every place to stand has both slots within
  // that, and a press freezes three or four rows of both right across. With the slots a tile deep,
  // the frost reached past their foot into the chamber and now and then left a gap there. Three
  // tiles wide, a slot a tile wide in the middle drained too slowly (the puddle stood thirty pixels
  // deep and floated the player out of the frost's reach of it), and wider openings were out of its
  // reach from the shaft's sides.
  const tr = a.trap;
  // Beside the shaft, rock, in which the trap's riser and the pipe are buried.
  fill(2, sh.top, sh.x0 - 2, a.floor - 1, ROCK);
  carve(sh.x0, a.floor, sh.x1, tr.y - 1);
  fill(sh.x0, a.floor, sh.x1, tr.y - 1, LIP);
  // And the lip at the left goes on up the shaft's left wall to its lid, a cell thick, so that the
  // player is never against the glass: from there, the far side of the right slot was at the edge of
  // the frost's reach, and one press in five left it open. It is the whole height, and not only
  // beside the floor, so that its top is nowhere to stand: a player who held left as the water went
  // down stood on it two tiles over the floor, where the frost reaches nothing but the puddle.
  fill(sh.x0, sh.top, sh.x0, a.floor - 1, LIP);
  carve(tr.riser, tr.y, sh.x1, H - 1);
  carve(tr.riser, tr.drain + 1, tr.riser + 1, tr.y - 1);
  fill(tr.riser, tr.drain, tr.riser + 1, tr.drain, DRAINPIT);
  // The feed: the upper tank's mouth pours into a pipe's intake cut in the rock under it, and the
  // pipe lets it out in the shaft's right side no faster than FEED, thrown left at the height of a
  // standing player's chest, so that it falls on the puddle and runs down the left wall onto the
  // lip there. Every other way in was worse. A stream
  // falling the shaft's whole height, from the tank's mouth, drove the water through the slots so
  // hard that the shaft held no puddle and they froze full one press in two; let out a few tiles
  // up, it fell into a slot as a jet and thinned the water there; let out along the floor, it lifted
  // the player off it, out of the frost's reach of the slots, or held them in a corner as the water
  // rose; let out a tile higher, over their head, it was a sheet a hopping player came down on and
  // floated on, a tile over the floor, until they moved; and thrown right, from the left side, it ran down
  // the right wall and held a player standing against that wall under the water as it rose. Here it
  // lifts a player standing at the left side a few pixels off the floor now and then, which the
  // frost's reach allows for: one press in twenty was seen to leave a slow leak from there.
  carve(a.feed.x, a.tube.top, a.feed.x, a.tube.top);

  // The mains: a lever that starts on, under a glass floor in the bay, wired to the two tanks that
  // run from the start. It is seen and never touched, which says that the water is on.
  carve(a.mains.x, a.floor + 1, a.mains.x + 1, a.floor + 2);
  fill(a.mains.x - 1, a.floor, a.mains.x + 2, a.floor, GLASS);
  // The start's alcove, cut into the rock under the ledge at the room's floor: the ledge's rock is
  // eighteen tiles thick over it, so nothing the alcove does reaches the ledge.
  carve(a.alcove.x0, a.alcove.y, a.alcove.x1, a.floor - 1);

  // The cascade, from the roof down: the gold tank pours into the high trough, that over its left
  // lip into the middle one, that into the upper tank, and that into the shaft. The gold tank's water
  // is mostly on its way round, so the gold stair's steps are troughs: a pool, frozen where it lies,
  // which a pulse always makes something to stand on of.
  const g = a.gold;
  const gold = { kind: 'tank', id: 'goldtank', from: 'mains', ...tank(g.x0, g.y0, g.x1, g.y1, g.mouth, g.mouth) };
  // The gold tank hangs four tiles under the roof, so that the way into it is over its rim, too high
  // for its water ever to get out, and its rim is no higher than a held burn from the high trough
  // takes the player with enough left to go over it: it was two tiles under the roof, which only a
  // burn tapped up the gap beside it could get over, and the jet no longer climbs by tapping.
  for (const tr of [a.high, a.mid]) {
    fill(tr.x0, tr.y + 1, tr.x1, tr.y + 1, HATCH);
    fill(tr.x0, tr.y, tr.x0, tr.y, HATCH);
    fill(tr.x1, tr.y - 1, tr.x1, tr.y, HATCH);
  }
  const u = a.upper;
  // The upper tank spans the room over the shaft, and it and the gold tank hold more than the shaft
  // does, so that once the leak is plugged the shaft fills to the brim and stays there. Its floor is
  // the shaft's lid, two tiles over the cap, room for the player to come out of the shaft's top onto
  // the ledge. What it cannot pass goes over its right wall, which is a tile lower than its left, and
  // falls onto the drain at the ledge's end.
  const upper = { kind: 'tank', id: 'upper', from: 'mains', ...tank(u.x0, u.y0, u.x1, u.y1, u.mouth, u.mouth) };
  fill(u.x1, u.y0, u.x1, u.y0, EMPTY);
  // Its mouth is a tile wide, over the pipe's intake, and a grate.
  fill(u.mouth, u.y1, u.mouth, u.y1, GRATE);

  // The corridor from the ledge to the fork.
  carve(28, 27, 59, a.ledge - 1);

  // The fork. Its tank pours onto the hinge between two mouths: the left over the well, the right
  // into a channel that runs over the fountain's shaft and down into the near end of the shallows.
  // The tank is six tiles deep, a tile deeper than it was laid: the well, once full, keeps seven
  // hundred particles out of the stream for good, and the channel holds two thousand more while it
  // runs, so a five-tile tank left the tipper filling in seven seconds and more, and the door a throw
  // further off than the far bank is from the second lever.
  const f = a.fork;
  carve(f.x0 + 1, f.y0 + 1, f.x1 - 1, f.y1 - 1);
  const forkTank = { kind: 'tank', id: 'forktank', from: 'mains', ...tank(f.x0, f.y0, f.x1, f.y1, f.m0, f.m1) };
  // The stream falls down a chute two tiles wide onto the hinge, and the mouths open beside it,
  // the left one below the hinge and the right one a tile above it, so that the plate tilts the
  // whole stream one way or the other: thrown left, what lands on it runs over the divider's top
  // into the right mouth, and nothing splashes over it into the mouth it shuts.
  carve(f.m0, f.y1 + 1, f.m1, a.hinge.y - 1);
  carve(50, a.hinge.y, f.m1 - 1, a.hinge.y + 1);
  carve(f.m1 + 1, a.hinge.y - 1, 58, a.hinge.y + 1);
  fill(a.hinge.x, a.hinge.y, a.hinge.x, a.well.y + a.well.h - 1, GLASS);
  // The well, in glass, and shallow: it holds the stream for good once it is full, and what it
  // holds is not going round, so a deep one would starve the fountain's side of the fork.
  carve(a.well.x, a.well.y, a.well.x + a.well.w - 1, a.well.y + a.well.h - 1);
  fill(a.well.x - 1, a.well.y, a.well.x - 1, a.well.y + a.well.h, GLASS);
  fill(a.well.x, a.well.y + a.well.h, a.well.x + a.well.w - 1, a.well.y + a.well.h, GLASS);
  fill(a.well.x + a.well.w, a.well.y, a.well.x + a.well.w, a.well.y + a.well.h, GLASS);
  // The lift's shaft, from the corridor's floor up under the fork's tank, two tiles wider than the
  // lift so that a player over it can always come down past it, and the gems' alcove at its top.
  carve(a.lift.x - 2, 9, a.lift.x + a.lift.w - 1, a.ledge - 1);
  carve(30, 10, a.lift.x - 3, 12);
  // The channel from the right mouth runs in the rock over the fountain's shaft and the shallows'
  // roof, a tile high, stepping down a tile every twelve, so that the stream falls a little at each
  // step and keeps running all the way and holds little water while it does. It runs whenever the
  // first lever sends the stream right, to the second flap at its far end, over the tipper: that
  // flap sends it down a drain or into the tipper, and so the stream is already there, running,
  // the moment the second lever is thrown.
  const h2 = a.hinge2;
  const tp = a.tipper;
  for (let i = 0; i < 5; i++) carve(56 + 12 * i, a.hinge.y + 1 + i, i < 4 ? 68 + 12 * i : h2.x, a.hinge.y + 1 + i);
  carve(h2.x - 1, h2.y - 2, h2.x, h2.y - 1);
  carve(h2.x - 3, h2.y, h2.x - 1, h2.y + 1);
  drain(h2.x - 3, h2.x - 1, h2.y + 2);
  fill(h2.x, h2.y, h2.x, h2.y + 1, METAL);
  carve(h2.x + 1, h2.y - 1, h2.x + 3, h2.y + 1);
  carve(tp.x + 2, h2.y + 2, tp.x + 3, a.roof);

  // The drop from the corridor's end to the low floor, and the fountain's shaft.
  carve(56, a.ledge, 59, a.low - 1);
  carve(a.shaft.x0, a.shaft.top, a.shaft.x1, a.low - 1);
  carve(60, 42, 60, a.low - 1);
  carve(72, 42, 73, a.low - 1);
  // The low floor is drain either side of the shaft, and on under the shallows past seven tiles of rock
  // beside the shaft, where the fountain's spill runs and the second sprout stands. Water left lying on
  // rock never comes back: on the whole floor under the shallows the column lost so much that it was
  // seen too thin to lift the player two minutes on (its head at 50 pixels of its 190), and the play's
  // second ride failed twice in eight. Drained right up to the shaft, the spill never reached the
  // sprout.
  drain(a.shaft.x0 - 1, a.shaft.x1, a.low);
  drain(a.shaft.x1 + 8, a.shallows.x1, a.low);
  // The wall beside the nozzle that a player walks into, which stops them where the column takes them
  // up: a tile high, too high to step up and low enough to hop back over from the low floor's far side.
  fill(a.nozzle.x + 1, a.low - 1, a.nozzle.x + 1, a.low - 1, ROCK);
  // The ledge at the fountain's head, of grate so the spray falls through, and the near bank.
  fill(68, a.head, 71, a.head, GRATE);
  carve(72, a.roof + 1, 73, a.head - 1);
  // A notch in the roof over the second lever and the near end of the shallows, so that the lever,
  // which stands the whole height of the way under the low roof, can be hopped over and not only
  // walked into: a player going to look at the water, or coming back up the fountain after falling
  // through it, need not throw the lever each time they pass it.
  carve(72, a.roof - 2, 75, a.roof);

  // The shallows: a basin a tile deep lying on hatches, which hold the water and not the player,
  // over a pit as deep as the fountain is tall, so that a player who walks in falls through to the
  // low floor and is no nearer the far bank for it.
  const s = a.shallows;
  carve(s.x0, a.roof + 1, s.x1, a.low - 1);
  fill(s.x0, s.y + 1, s.x1, s.y + 1, HATCH);
  const pool = { kind: 'pool', id: 'shallows', x: s.x0, y: s.y, w: s.x1 - s.x0 + 1, h: 1 };

  // The far side: the far bank, and past it the hall the tipper throws across. The tipper stands
  // on a ledge under the stream, which drains at its far end, so that what the stream pours onto the
  // ledge while the tipper is over goes back to the fork's tank rather than lying there; the wheel
  // stands where a throw lands, from one tile out to twelve and five down, over a drain, since it
  // needs three throws through it to wind the door (see NEED); and the way to the last door is
  // along the hall's floor, under the arc of the throw.
  carve(s.x1 + 1, a.roof + 1, 146, s.y - 1);
  carve(tp.x, s.y, 146, tp.y - 1);
  carve(tp.x - 4, tp.y, tp.x + tp.w - 1, tp.y + tp.h - 1);
  carve(tp.x + tp.w, tp.y, 146, a.low - 1);
  // Every floor the stream's water can reach on this side is a drain, so that all of it goes back
  // to the fork's tank: the far end of the ledge behind the tipper, which would otherwise hold a pool
  // of what the stream pours while the tipper is over (it runs there over the rock the third sprout
  // stands on); and the hall's floor and the room beyond the
  // door, which a throw's spray reaches. Water left lying there is out of the stream for good, and
  // the stream thins, throw by throw, until the wheel is a minute or more from winding.
  drain(tp.x - 4, tp.x - 3, tp.y + tp.h);
  // Save a few tiles of rock beyond the wheel, where the furthest of a throw lands and lies a moment
  // before it runs off to the drains either side: the fourth sprout grows there.
  drain(a.wheel.x - 4, a.wheel.x + a.wheel.w, a.low);
  drain(a.wheel.x + a.wheel.w + 6, 165, a.low);
  // A step on the hall's far wall, beyond the throw, for the way back up to the far bank.
  fill(140, 37, 146, 37, ROCK);
  // The last door, and the room beyond it with the way out.
  carve(147, 42, 165, a.low - 1);

  const parts = [
    { kind: 'lever', id: 'mains', x: a.mains.x, y: a.floor + 1, on: true, wire: false },
    // The feed to the shaft (see the feed). A pipe is among the first fifteen sources, so it comes
    // before the tanks.
    {
      kind: 'pipe',
      id: 'feed',
      mouth: { x: a.feed.x, y: a.tube.top, w: 1, h: 1 },
      spout: { x: a.tube.x1, y: a.feed.spout, to: 'left' },
      rate: FEED,
      path: [
        { x: a.feed.x + 0.5, y: a.tube.top + 1 },
        { x: a.feed.x + 0.5, y: a.feed.spout + 0.5 },
        { x: a.tube.x1 + 0.5, y: a.feed.spout + 0.5 },
      ],
    },
    { kind: 'frost', id: 'frost', proof: proof() },
    { kind: 'upgrade', id: 'coil', x: a.plinth * TILE + 4, y: a.floor * TILE - 14, gift: 'frost' },
    gold,
    upper,
    forkTank,
    pool,
    // The line of lamps from the first lever to the first flap goes up inside the rock, round the well
    // (the picture's `wire`, in tiles): the worked-out route would run through the well's glass.
    { kind: 'lever', id: 'lever1', ...a.lever1, wire: { flap1: [{ x: 54, y: 19 }, { x: 56, y: 19 }, { x: 56, y: 11.5 }] } },
    { kind: 'lever', id: 'lever2', ...a.lever2 },
    { kind: 'flap', id: 'flap1', from: 'lever1', ...a.hinge, len: 3, a: 315, b: 225 },
    { kind: 'flap', id: 'flap2', from: 'lever2', ...a.hinge2, len: 2, a: 315, b: 225 },
    // The shaft's top row, for the proof: worked, it stands water from there down, which the proof
    // floats the player up on as the plugged shaft does. In the game nothing reads it.
    { kind: 'pit', id: 'column', x: a.tube.x0, y: a.ledge - 1, w: a.tube.x1 - a.tube.x0 + 1, h: 1 },
    { kind: 'well', id: 'well', ...a.well },
    { kind: 'lift', id: 'lift', from: 'well', x: a.lift.x, y: a.ledge, w: a.lift.w, travel: a.lift.travel * TILE },
    { kind: 'fountain', id: 'fountain', from: 'lever1', x: a.nozzle.x, y: a.nozzle.y, rise: a.nozzle.y - a.head + 1 },
    { kind: 'crate', id: 'crate', x: (s.x0 + 5) * TILE, y: s.y * TILE - 4 },
    { kind: 'tipper', id: 'tipper', ...a.tipper, side: 1, need: TIP },
    { kind: 'wheel', id: 'wheel', cx: (a.wheel.x + 3) * TILE, cy: (a.wheel.y + 3) * TILE, r: 22, zone: a.wheel, need: NEED },
    { kind: 'bars', id: 'door', flavour: 'door', from: 'wheel', ...a.door },
    ...GEMS.map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}) })),
    ...SPROUTS.map(([x, ground], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y: ground - T.sproutH / 2 })),
    { kind: 'exit', id: 'exit', x: 156 * TILE, y: a.low * TILE - 40, w: 24, h: 40 },
    ...lamps(),
    // The lesson of the room, on the bay's wall beside the shaft's door, over the plinth: the freeze
    // pressed standing in the puddle, the slot frozen, and the water carrying the figure to the ledge.
    // It stops beckoning once the gem at the shaft's top is taken, which is the player up.
    { kind: 'mural', id: 'mural-plug', x: (a.tube.x1 + 3) * TILE, y: a.floor * TILE - 34 - 52, show: 'plug', until: 'gem3' },
  ];
  return {
    tiles,
    base: maskOf(tiles),
    // In the alcove, twenty-nine tiles in, so that on a phone the player does not start under the
    // touch buttons at the screen's left. The view is held at the level's left edge there, so the
    // player stands as far across the screen as they are into the level, and the walk-right button
    // reaches 168.6 CSS pixels at 667x375 with the notch on the right, where a level pixel is 1.29:
    // tile 17 is the nearest that clears it, by 9.3, and 18 with a tile to spare. But the shaft stands
    // from tile 19, so a start there has no floor for a plinth between it and the start. Past the bay
    // the view is still held at the edge, the player stands 296 pixels across at the least, 127 clear
    // of every button at the nearest (tools/phone.mjs), and the plinth stands between the start and
    // the shaft's door.
    start: { x: a.start * TILE + 2, y: a.floor * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(),
    medals: MEDALS,
    splits: SPLITS,
    // Open to the sky (`src/places.js`): the coil room the player starts in. Everything past
    // its doorway is the cave.
    sky: [{ x: 2, y: 2, w: 26, h: 56 }],
  };
}

// What the wheel needs to wind the last door, in particles through its zone, and what the tipper
// tips at. A tipper that tips at 350 throws every four seconds or so, and a throw puts 70 to 173
// particles through the wheel, 106 on the mean (22 throws measured on the GPU), so this is three
// throws, now and then four: the first lands about four seconds after the second lever, before the
// player is on the far bank (at six and a half), and the door opens as the third lands, about
// fourteen seconds on, with the player, who has watched the second and third land, at it. At 250
// two large throws together were enough (two in a row came to 275 at the most), and once the door
// opened at 11.9 seconds with one throw seen; at 290 no two measured came to it, and the three that
// fall short of it (269 to 288) take a fourth, which lands about seventeen and a half seconds on,
// with the player at the door three or four seconds. A tipper brim-full (616) threw every seven and
// a half seconds, and the door could not both wait for two throws seen from the far bank and keep a
// player waiting at it under five seconds.
const NEED = 290;
// What the pipe to the shaft's foot passes, in particles a second, from the upper tank's stream: the
// most the openings in the shaft's floor take away with the puddle no deeper than it is (see the
// trap), and enough to fill the shaft in about eight seconds once they are plugged (at 300 the
// puddle stood deeper, and lifted the player off the floor more often).
const FEED = 250;
const TIP = 350;

// Where a run is split, in the order the level meets them.
const SPLITS = [
  { event: 'upgrade', id: 'coil', say: 'COIL' },
  { event: 'gem', id: 'gem3', say: 'SHAFT' },
  { event: 'lever', id: 'lever1', say: 'FORK' },
  { event: 'lever', id: 'lever2', say: 'LEVER' },
  { event: 'doorOpen', id: 'door', say: 'DOOR' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first: set from the builder's own
// clean run, as plans/levels.md says, gold a little under it, silver half as long again, bronze twice.
// The clean run is tools/plays/three.mjs on the GPU at real speed, 2026-11-14, with the shaft as it is:
// 117.4 seconds (gold as far under it as 135 was under 140.9 before). Two more clean runs that day came
// to 130.8 (a longer wait at the last door for the sprouts) and 149.6 (three walk-ins to the fountain
// after the fall through the shallows). It takes, on the way, a burn up the shaft, a wait in the bay,
// the frost let thaw and the shaft pressed twice, the gold stair, the lift, the fall through the
// shallows and two throws watched from the far bank, which a player after the clock need not.
const MEDALS = [
  { name: 'gold', time: 112 },
  { name: 'silver', time: 176 },
  { name: 'bronze', time: 235 },
];

// The wall lamps, in tiles, each lit in the middle of its tile. They do nothing; they give the
// cave its shape and show the way on: up the coil room to the ledge, along the corridor, up the
// fountain's shaft, across the shallows under their roof, and down the hall to the last door.
function lamps() {
  const at = [
    [21, 44],
    [10, 18],
    [30, 54],
    [30, 30],
    [7, 22],
    [26, 12],
    [44, 30],
    [58, 30],
    [61, 46],
    [70, 30],
    [70, 19],
    [84, 24],
    [98, 24],
    [114, 24],
    [128, 30],
    [143, 44],
    [160, 44],
  ];
  return at.map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));
}

// The gems, in level pixels, each with the first of the stages at which it is meant to be
// reachable (an index into `stages`), and the golden one marked.
const GEMS = [
  // The coil room: one in the shaft, as high as a burn from its floor reaches, which shows that the
  // burn does not reach the top; one high in the bay; and one where the shaft's water brings the
  // player out onto the ledge, whose taking is the lesson learnt (the wall picture's `until`).
  [172, 330, 0],
  [204, 370, 0],
  [196, 272, 2],
  // Up the gold stair: over the middle trough, beside the gold tank's mouth, and the golden one in
  // the gold tank itself, by the way in.
  [120, 160, 2],
  [150, 130, 2],
  [150, 60, 2, true],
  // Along the corridor.
  [300, 272, 2],
  // In the alcove at the top of the lift's shaft, whose floor is out of the twin burner's reach
  // from the corridor's floor: the lift, risen at all, is somewhere higher to start from.
  [252, 92, 5],
  [264, 92, 5],
  [276, 92, 5],
  // In the fountain's shaft, where only the column carries the player.
  [536, 176, 3],
  // Over the shallows, and in the pit under them, where whoever falls through lands.
  [800, 200, 3],
  [700, 392, 2],
  // In the hall past the shallows: on the step, and under the tipper's throw.
  [1136, 288, 3],
  [1048, 392, 3],
  // By the way out.
  [1236, 392, 4],
];

// The sprouts: where each stands, x and the ground under it, in level pixels.
const SPROUTS = [
  // On the ledge at the fountain's head, which its spray falls through while it runs.
  [572, 208],
  // On the low floor beside the fountain's shaft, where what the fountain spills runs while it runs.
  [612, 400],
  // On the tipper's ledge behind it, where what it spills while it is over runs to the drain.
  [940, 328],
  // In the hall beyond the wheel, where only the furthest of a throw lands.
  [1136, 400],
];

// The frost the proof stands, in level pixels: what a player would make there at its most. The
// freeze tool's proof stands four boxes at most, all at once, and this level has four places to
// freeze: the shaft's leak, the gold stair's two troughs, and the shallows.
export function proof() {
  const a = AT;
  return [
    // The shaft's leak plugged: the top of the slot, from the floor's top down a tile. What the plug
    // does, the shaft full, the proof is told by the pit over the shaft's top (`column`).
    { x: a.tube.x0 * TILE, y: a.floor * TILE, w: (a.tube.x1 - a.tube.x0 + 1) * TILE, h: TILE },
    // The gold stair's two steps, the middle trough's water frozen and the high one's.
    ...[a.mid, a.high].map((tr) => ({ x: (tr.x0 + 1) * TILE, y: tr.y * TILE, w: (tr.x1 - tr.x0 - 1) * TILE, h: TILE })),
    // A walkway of frost out in the middle of the shallows, as long as three pulses thrown from a
    // hover make (about 22 pixels each), with fourteen tiles of water on either side of it.
    { x: a.island * TILE + 3, y: a.shallows.y * TILE - 2, w: 66, h: TILE },
  ];
}

// What tools/reach.mjs proves, stage by stage, as level one's `stages` says. Each stage holds the
// twin burner and the magnet, which the level assumes, and from the plinth on the frost coil.
function stages() {
  const a = AT;
  const ALL = ['twin', 'magnet'];
  const COIL = [...ALL, 'frost'];
  const ledge = { say: 'the ledge over the coil room', rest: [(a.tube.x1 + 2) * TILE, a.ledge * TILE - 8, 33 * TILE, a.ledge * TILE] };
  const corridor = { say: 'along the corridor', past: 34 * TILE };
  const head = { say: "the ledge at the fountain's head", rest: [68 * TILE, a.head * TILE - 8, 74 * TILE, a.head * TILE] };
  const farBank = { say: 'the far bank of the shallows', past: (a.shallows.x1 + 1) * TILE + 4 };
  const pastDoor = { say: 'past the last door', past: (a.door.x + a.door.w) * TILE + 4 };
  // The frost stood, and with it the shaft full, which is what the plug does.
  const FROST = ['frost', 'column'];
  const UP = [...FROST, 'lever1', 'fountain'];
  const ids = GEMS.map((_, i) => `gem${i + 1}`);
  const due = (n) => ids.filter((_, i) => GEMS[i][2] === n);
  const upTo = (...ns) => ids.filter((_, i) => ns.includes(GEMS[i][2]));
  const later = (...ns) => ids.filter((_, i) => !ns.includes(GEMS[i][2]));
  return [
    // 0. Before the coil: the plinth and the floor's gems, through the shaft, and nothing over the ledge.
    { name: 'start', holds: ALL, worked: [], reach: ['coil', ...due(0)], not: [ledge, ...later(0)] },
    // 1. The coil held and the leak not plugged: still nothing over the ledge, however the player flies.
    { name: 'the coil held, no frost', holds: COIL, worked: [], reach: upTo(0), not: [ledge, corridor, ...later(0, 1)] },
    // 2. Frost stood where the level says: the leak plugged and the shaft full, which carries the
    // player to the ledge, and the gold stair. The fountain is off, so its head is out of reach.
    { name: 'frost stood', holds: COIL, worked: FROST, reach: [ledge, corridor, 'lever1', ...upTo(0, 2)], not: [head, 'lever2', farBank, pastDoor, ...later(0, 1, 2)] },
    // 3. The first lever thrown: the fountain runs and carries the player to its head, to the second
    // lever and the shallows, which the island of frost crosses.
    { name: 'the fountain running', holds: COIL, worked: UP, reach: [head, 'lever2', farBank, ...upTo(0, 2, 3)], not: [pastDoor, 'exit', ...due(4), ...due(5)] },
    // 4. The second lever thrown and the wheel wound by the tipper: the last door open.
    { name: 'the door wound', holds: COIL, worked: [...UP, 'lever2', 'wheel'], reach: [pastDoor, 'exit', ...upTo(0, 2, 3, 4)], not: due(5) },
    // 5. The first lever left as it starts: the stream fills the well and the lift rises to its gems.
    { name: 'the well full', aside: true, holds: COIL, worked: [...FROST, 'well'], reach: [...due(5)], not: [head] },
    // Along the corridor with no frost anywhere but the shaft's. The fountain, the second lever and
    // the shallows' near bank are still to be had, and the far bank is not, without frost. The
    // shaft's water is stood for the search (`column`, and not the frost, which would stand the
    // shallows' walkway too): a player who goes back and drops down the shaft after its frost has
    // thawed has the charges to plug it again, which the search cannot press, and without it would
    // call the shaft's floor somewhere to be stuck.
    { name: 'along the corridor, no frost', holds: COIL, worked: ['column', 'lever1', 'fountain'], from: { x: 38 * TILE, y: a.ledge * TILE - T.playerH }, reach: [head, 'lever2', 'lever1', ledge], not: [farBank] },
    // Fallen through the shallows to the low floor, with the fountain off: the way back is to walk
    // to the first lever and throw it.
    { name: 'fallen through the shallows, the fountain off', holds: COIL, worked: FROST, from: { x: 92 * TILE, y: a.low * TILE - T.playerH }, reach: ['lever1'], not: [head, farBank] },
    // On the far bank with the door wound: the way out is there, and so is the way back, across or
    // down through the shallows to the low floor and up the fountain.
    { name: 'the far bank, the door wound', holds: COIL, worked: [...UP, 'lever2', 'wheel'], from: { x: 113 * TILE, y: a.shallows.y * TILE - T.playerH }, reach: ['exit', 'lever2', 'lever1'], not: [] },
  ];
}

export default { id: 'three', name: 'Floodgate', build };
