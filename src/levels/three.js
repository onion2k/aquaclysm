// Level three, Floodgate: levers that fill things, routing and the water toys. Content only: nothing
// here moves, and nothing here is a rule. The player arrives holding the twin burner and the magnet
// (`assumes`).
//
// The twin burner lifts the player nearly twenty tiles from standing, so every height in this
// file is set against that: what must be out of reach is more than twenty tiles over the nearest
// place to stand, and what must be in reach is under sixteen. The level is drawn by carving open
// space out of solid rock, so that what is not carved is wall.
//
// It was built round the freeze tool, which the owner took out of the game after playing it, and what
// is said here is what the room was made into when it went. Of the three places the tool was needed,
// the owner decided from his sketches on 2026-11-18 that "a lever fills the shaft" (the shaft has a
// solid floor, fills and stays full), that the golden gem is up a riser whose lever is "in the lift's
// alcove", and that the shallows are rebuilt by a later part: until then they are a plain floor.
//
// The beats, in the order the player meets them, and why each is laid out as it is:
//
//   1. The first room. The player starts in a low alcove under the ledge, at the room's right end,
//      and a lever stands on the floor just outside it, in a bay under the ledge's end, so that
//      walking out of the alcove throws it before anything else (see the start). The ledge overhead,
//      the corridor's mouth, is twenty-three tiles up, which the twin burner cannot reach from anywhere
//      the player can stand, and nothing else in the room is to be stood on. Beside the lever is a tall
//      glass shaft, two tiles wide inside, standing on the floor and open at its top onto the ledge,
//      with a door into it at its foot (a hatch, which holds the water and lets the player through).
//   2. The shaft. The lever turns on a pipe (`feed`), from under the upper tank's mouth to a spout in
//      the shaft's right side at a standing player's chest, thrown left. The shaft has a floor of rock
//      and no leak, so what the pipe lets out stays, and fills it to the brim, which is the cap on its
//      right wall at the ledge's height: it fills in about nine seconds from the lever (measured on the
//      GPU, 2026-11-18, the lever thrown in the level's first second: the player at its top eight and a
//      half seconds after, with no key held, and on the ledge a second after that), holds 2130 particles
//      full, and never drains: what the pipe lets out after it is full runs over the cap onto the ledge's
//      drain and goes home to its tank. The player walks in and does nothing, and the water carries them
//      to the ledge, a walk to the right. A burn held from the shaft's floor falls short of the ledge
//      (the proof says so, and the play), so the water is the way up; and a player who threw the lever off
//      again (walking into the alcove and out) has lost nothing, for the shaft does not drain.
//      Left full with the feed off, the shaft settles 2 pixels under its cap (1950 particles of its 2140), and
//      a player floats with their feet 10 under the surface, so 12 under the ledge, where a walk up is 4
//      at most: with nothing running over the cap a player who does nothing is not carried out (a tap of
//      the jet is). Every way from the alcove to the shaft's door crosses the lever's box, which throws it
//      on, so a player walking there has the feed running; only a hop over the lever keeps it off
//      (tools/plays/three-rides.mjs, `H`, which fails, and `A` to `D`, forty rides, which do not).
//      The pipe is pumped by the lever, and while the lever is off it keeps every drop that comes into
//      its mouth, as a pump that is still does: so the two tanks over it run into it for the first
//      dozen seconds of the level, and are dry but for a film when it ends (gold 210 and upper 150
//      particles of the 2030 and 4620 they are laid with), and the water waits in the pipes for the
//      lever. Nothing spills on the ledge while it waits.
//   3. The riser, over the ledge's end beside the corridor's mouth, a closed glass tube two tiles wide
//      standing on a slab, and the golden gem at its top. It is taller than a held burn reaches: from its
//      floor, the player's feet at 224, a held burn takes the head up to 51.6 pixels (the feet 158.4 up of
//      the twin burner, and the player 14 tall), and its gems are at 150, 40 and 28, a gem's lower edge
//      5 under its middle: the low one is passed on the way up, and the high one's lower edge, 45, is
//      6.6 pixels clear of the head's top (the proof takes a gem at 47 from the floor, and not at 44), so
//      a burn takes the low one and nothing higher, and the two high ones are had only afloat. Its door is a two-tile hatch in its left wall at the foot, from
//      a sill a tile wide at the slab's left end, which a burn up the column beside the upper tank's
//      right wall (two tiles wide, so the player can go up it; one was too narrow) puts the player on.
//      What it cannot hold runs out of a slot a tile high at the top of its left wall (too small for the
//      player), and falls into the gold tank under it, whose right wall is the riser's; and a hatch two
//      tiles tall in its right wall at the top lets the player out into a chute in the rock, two tiles
//      wide, that drops to the corridor's ceiling: a way out and not a way in, since from the corridor's
//      floor a held burn takes the feet to 122, 90 pixels under the hatch's foot (the play measures it, and the proof's
//      `not` for the golden gem holds it). The alcove at the lift's top is cut to start two tiles
//      further along than it was, so that a tile of rock stands between it and the chute: otherwise
//      the chute is a way in from the alcove, over the lift.
//      A second pipe (`rise`) pumped by a second lever, `leverG`, at the dead end of the lift's alcove
//      at the far end of the corridor, takes the water from under the header to a spout at the riser's
//      foot. The lever is thrown on the first step of a visit, so it stands at the dead end and not in
//      the way of the gems, which the magnet brings to the player without their touching it. Its line of
//      lights, which the lever's picture draws, leads back to the riser's foot. Full, the riser holds
//      2225 particles, and fills in about eight seconds from that lever.
//      What the two hold, and the tanks over them: the shaft's 2130 and the riser's 2225 are out of the
//      stream for good, since neither has a drain, and the gold tank (laid with 2030) and the upper tank
//      (4620) hold 6650 between them, so that with both full 2300 are left to go round, which is the
//      stream: the upper tank holds 700 and the gold tank 400 of them, and the pipes' wait lists the rest.
//      A header of the gold tank's size alone, as the old tank, did not fill the riser: it filled to
//      1000 of 2225 and stopped. The kit says so now (`lintLevel`, `VESSEL`: the water over pumped pipes must
//      be 1.4 times what their vessels keep, and this level's is 1.73).
//   4. The fork. Along the corridor, a lever on its floor throws the flap under the fork's tank:
//      left (as it starts), the stream fills a shallow well and the lift beside it rises to an
//      alcove of gems; right, the stream runs off in a channel and the fountain wakes. The fountain
//      is at the corridor's far end, down a drop, with a wall beside its nozzle to walk into, and
//      lifts the player twenty-five tiles to a ledge of grate, five more than the burner reaches.
//   5. The shallows, at the fountain's head: for now a floor, from the near bank to the far, a tile
//      lower than the ledge and level with the far bank, over a pit as deep as the fountain is tall, which
//      is shut over and still has its gem and the way in along the low floor. The crossing is built in
//      the next part: the pit under it is too wide for one tank under the low roof.
//   6. The far side. The second lever, on the near bank, sends the fork's stream on along a channel
//      in the shallows' roof that steps down a tile at a time and pours into the tipper. The tipper
//      throws across the hall onto the wheel, three throws of which wind the last door; the
//      way to the door is along the hall floor, under the arc. The exit is beyond.
//
// Off the main line: the riser, and four sprouts.
//
// There is no quicker way past the first room than its lesson: the shaft is the only way up, and the
// lever is thrown as soon as the player walks out of the alcove.
import { sheet, maskOf, TILE, W, H, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// Where things are, in tiles, so that the parts, the stages and the play script read one place.
export const AT = {
  // The first room: its floor, the first lever and the glass shaft.
  floor: 58,
  // The start, in the alcove under the ledge, and the first lever just outside it (see the start).
  start: 29,
  alcove: { x0: 28, x1: 30, y: 53 },
  lever0: { x: 26, y: 56 },
  // The glass shaft: its inside, two tiles wide from `x0` to `x1`, from the upper tank's floor
  // (`top`) down to the room's floor, with a wall of glass either side and a door at the right foot.
  tube: { x0: 20, x1: 21, top: 32 },
  // The bay under the ledge's end, between the shaft and the alcove, from this row to the floor.
  bay: 45,
  // The mains lever, shut away in the rock of the level's far top corner, where no one goes.
  mains: { x: 172, y: 2 },
  // The cascade, top to bottom: the gold tank under the roof, over the upper tank (the header) that
  // spans the room over the shaft. Each is its box in tiles, its walls included, and its mouth, from
  // `m0` to `m1`.
  gold: { x0: 3, y0: 6, x1: 25, y1: 10, mouth: 10 },
  upper: { x0: 2, y0: 20, x1: 21, y1: 31, m0: 17, m1: 18 },
  // The pipe from under the upper tank's mouth to the foot of the shaft: its intake's column, and
  // the row of its spout, in the shaft's right side at a standing player's chest (see the feed).
  feed: { x: 18, spout: 56 },
  // The riser, a closed glass tube on a slab over the ledge's end (see the riser): its inside from
  // row `top` to the row over the slab's `floor`, two tiles wide; in its left wall the slot a tile high
  // at `slot` and the door two tiles tall from row `door`, with the sill at `sill` to stand on; in its
  // right wall the hatch out at `out`, into the chute; and the second pipe's intake, `mouth`, under the
  // header, and its spout row, `spout`, at the riser's foot.
  riser: { x0: 26, x1: 27, top: 1, floor: 28, slot: 2, door: 26, sill: 24, out: 2, chute: { x0: 29, x1: 30 }, spout: 26, mouth: 17 },
  // The second lever, at the dead end of the lift's alcove (see the riser).
  leverG: { x: 32, y: 11 },
  // The ledge the shaft's water carries the player up to, which is the floor of the corridor to the
  // fork, and which runs on over the bay to the shaft's cap.
  ledge: 35,
  // The fork: the tank that feeds it, the hinge and mouths, the well and the lift beside it.
  fork: { x0: 32, y0: 1, x1: 64, y1: 8, m0: 54, m1: 55 },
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
  // The shallows: their floor, the low roof over them, and the far bank.
  shallows: { x0: 74, x1: 110, y: 27 },
  roof: 22,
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

  // The first room. It is the whole height of the level, because it holds the shaft, the cascade over
  // it and the riser. Its floor is low in the level so that the ledge is out of the twin burner's reach
  // from the floor (23 tiles).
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
  // The ledge runs on from the corridor's mouth to the shaft's cap, over a bay where the first lever
  // and the shaft's door are; and where it meets the cap it is a drain, so that what
  // the full shaft spills over its cap goes back to its tank.
  fill(sh.x1 + 2, a.ledge, 27, a.bay - 1, ROCK);
  drain(sh.x1 + 2, sh.x1 + 3, a.ledge);
  // Beside the shaft, rock, in which the pipes are buried.
  fill(2, sh.top, sh.x0 - 2, a.floor - 1, ROCK);
  // The feed: the upper tank's mouth pours into a pipe's intake cut in the rock under it, and the
  // pipe lets it out in the shaft's right side no faster than FEED, thrown left at the height of a
  // standing player's chest, while the first lever is thrown.
  const u = a.upper;
  carve(a.feed.x, a.tube.top, a.feed.x, a.tube.top);
  // The second pipe's intake, beside it (see the riser).
  const rs = a.riser;
  carve(rs.mouth, a.tube.top, rs.mouth, a.tube.top);

  // The mains: a lever that starts on, shut in a pocket of rock in the far corner of the level where
  // no one goes, wired to the tanks that run from the start: it is how they run, and no thing to throw.
  carve(a.mains.x, a.mains.y, a.mains.x + 1, a.mains.y + 1);
  // The start's alcove, cut into the rock under the ledge at the room's floor: the ledge's rock is
  // eighteen tiles thick over it, so nothing the alcove does reaches the ledge.
  carve(a.alcove.x0, a.alcove.y, a.alcove.x1, a.floor - 1);

  // The riser: a closed glass tube two tiles wide, from the room's top down to a slab at row 28 that
  // runs from the sill to the rock at its right. Its left wall has the slot a tile high that what it
  // cannot hold runs out of, and the door at its foot; its right wall, which is the rock, has the
  // hatch at its top out into the chute.
  carve(rs.x0, rs.top, rs.x1, rs.floor - 1);
  fill(rs.x0 - 1, rs.top, rs.x0 - 1, rs.floor - 1, GLASS);
  fill(rs.x0 - 1, rs.slot, rs.x0 - 1, rs.slot, EMPTY);
  fill(rs.x0 - 1, rs.door, rs.x0 - 1, rs.floor - 1, HATCH);
  fill(rs.sill, rs.floor, rs.x1, rs.floor, ROCK);
  fill(rs.x1 + 1, rs.out, rs.x1 + 1, rs.out + 1, HATCH);
  carve(rs.chute.x0, rs.out, rs.chute.x1, 26);

  // The cascade, from the roof down: the gold tank pours into the upper tank, and that into the pipes.
  const g = a.gold;
  const gold = { kind: 'tank', id: 'goldtank', from: 'mains', ...tank(g.x0, g.y0, g.x1, g.y1, g.mouth, g.mouth) };
  // The upper tank spans the room over the shaft, and it and the gold tank hold more than the shaft
  // and the riser do, so that once they are full the stream still runs. Its floor is the shaft's lid,
  // two tiles over the cap, room for the player to come out of the shaft's top onto the ledge. What it
  // cannot pass goes over its right wall, which is a tile lower than its left, and falls down the
  // column beside it onto the drain at the ledge's end.
  const upper = { kind: 'tank', id: 'upper', from: 'mains', ...tank(u.x0, u.y0, u.x1, u.y1, u.m0, u.m1) };
  fill(u.x1, u.y0, u.x1, u.y0, EMPTY);
  // Its mouth is two tiles wide, over the two pipes' intakes, and a grate.
  fill(u.m0, u.y1, u.m1, u.y1, GRATE);

  // The corridor from the ledge to the fork, and the riser's slab and rock over its mouth: the mouth,
  // and the way under the slab, are six tiles high.
  carve(28, 27, 59, a.ledge - 1);
  fill(rs.x1 + 1, 27, rs.x1 + 1, rs.floor, ROCK);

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
  // The alcove's dead end is two tiles further in than the chute's rock is thick (see the riser).
  carve(32, 10, a.lift.x - 3, 12);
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

  // The shallows, for now a floor: the crossing is built in the next part. The pit under it, as deep as
  // the fountain is tall, is still cut, with its gem, and is shut over by the floor, at the far bank's
  // height.
  const s = a.shallows;
  carve(s.x0, a.roof + 1, s.x1, a.low - 1);
  fill(s.x0, s.y, s.x1, s.y + 1, ROCK);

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
    { kind: 'lever', id: 'mains', x: a.mains.x, y: a.mains.y, on: true, wire: false },
    // The first lever, on the bay's floor where the walk out of the alcove meets it (see the start).
    { kind: 'lever', id: 'lever0', ...a.lever0 },
    // The feed to the shaft (see the feed). A pipe is among the first fifteen sources, so it comes
    // before the tanks.
    {
      kind: 'pipe',
      id: 'feed',
      mouth: { x: a.feed.x, y: a.tube.top, w: 1, h: 1 },
      spout: { x: a.tube.x1, y: a.feed.spout, to: 'left' },
      pump: 'lever0',
      rate: FEED,
      path: [
        { x: a.feed.x + 0.5, y: a.tube.top + 1 },
        { x: a.feed.x + 0.5, y: a.feed.spout + 0.5 },
        { x: a.tube.x1 + 0.5, y: a.feed.spout + 0.5 },
      ],
    },
    // The second lever, in the lift's alcove, and the second pipe: from under the header to the riser's
    // foot, which it fills while that lever is thrown.
    { kind: 'lever', id: 'leverG', ...a.leverG },
    {
      kind: 'pipe',
      id: 'rise',
      mouth: { x: rs.mouth, y: a.tube.top, w: 1, h: 1 },
      spout: { x: rs.x1, y: rs.spout, to: 'left' },
      pump: 'leverG',
      rate: RISE,
      path: [
        { x: rs.mouth + 0.5, y: a.tube.top + 1 },
        { x: rs.x1 + 0.5, y: a.tube.top + 1 },
        { x: rs.x1 + 0.5, y: rs.spout + 0.5 },
      ],
    },
    gold,
    upper,
    forkTank,
    // The line of lamps from the first lever to the first flap goes up inside the rock, round the well
    // (the picture's `wire`, in tiles): the worked-out route would run through the well's glass.
    { kind: 'lever', id: 'lever1', ...a.lever1, wire: { flap1: [{ x: 54, y: 19 }, { x: 56, y: 19 }, { x: 56, y: 11.5 }] } },
    { kind: 'lever', id: 'lever2', ...a.lever2 },
    { kind: 'flap', id: 'flap1', from: 'lever1', ...a.hinge, len: 3, a: 315, b: 225 },
    { kind: 'flap', id: 'flap2', from: 'lever2', ...a.hinge2, len: 2, a: 315, b: 225 },
    // The shaft's top row, for the proof: worked, it stands water from there down, which the proof
    // floats the player up on as the plugged shaft does. In the game nothing reads it.
    { kind: 'pit', id: 'column', x: a.tube.x0, y: a.ledge - 1, w: a.tube.x1 - a.tube.x0 + 1, h: 1 },
    // The riser's brim, for the proof alike: the slot's floor.
    { kind: 'pit', id: 'brim', x: rs.x0, y: rs.slot + 1, w: rs.x1 - rs.x0 + 1, h: 1 },
    { kind: 'well', id: 'well', ...a.well },
    { kind: 'lift', id: 'lift', from: 'well', x: a.lift.x, y: a.ledge, w: a.lift.w, travel: a.lift.travel * TILE },
    { kind: 'fountain', id: 'fountain', from: 'lever1', x: a.nozzle.x, y: a.nozzle.y, rise: a.nozzle.y - a.head + 1 },
    { kind: 'tipper', id: 'tipper', ...a.tipper, side: 1, need: TIP },
    { kind: 'wheel', id: 'wheel', cx: (a.wheel.x + 3) * TILE, cy: (a.wheel.y + 3) * TILE, r: 22, zone: a.wheel, need: NEED },
    { kind: 'bars', id: 'door', flavour: 'door', from: 'wheel', ...a.door },
    ...GEMS.map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}) })),
    ...SPROUTS.map(([x, ground], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y: ground - T.sproutH / 2 })),
    { kind: 'exit', id: 'exit', x: 156 * TILE, y: a.low * TILE - 40, w: 24, h: 40 },
    ...lamps(),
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
// What the second pipe passes, to the riser's foot.
const RISE = 250;
const TIP = 350;

// Where a run is split, in the order the level meets them.
const SPLITS = [
  { event: 'lever', id: 'lever0', say: 'LEVER' },
  { event: 'gem', id: 'gem3', say: 'SHAFT' },
  { event: 'lever', id: 'lever1', say: 'FORK' },
  { event: 'lever', id: 'lever2', say: 'SPAN' },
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
  // The first room: one in the shaft, as high as a burn from its floor reaches, which shows that the
  // burn does not reach the top; one high in the bay; and one where the shaft's water brings the
  // player out onto the ledge.
  [172, 330, 0],
  [204, 370, 0],
  [196, 272, 1],
  // In the riser: one low, a burn from its floor takes it, and shows that the burn does not reach the
  // top; one high, and the golden one at its top, which only the water brings the player to.
  [216, 150, 1],
  [216, 40, 5],
  [216, 28, 5, true],
  // Along the corridor.
  [300, 272, 1],
  // In the alcove at the top of the lift's shaft, whose floor is out of the twin burner's reach
  // from the corridor's floor: the lift, risen at all, is somewhere higher to start from.
  [284, 92, 4],
  [296, 92, 4],
  [308, 92, 4],
  // In the fountain's shaft, where only the column carries the player.
  [536, 176, 2],
  // Over the shallows, and in the pit under them, where whoever goes down the drop from the corridor
  // and along the low floor comes to.
  [800, 200, 2],
  [700, 392, 1],
  // In the hall past the shallows: on the step, and under the tipper's throw.
  [1136, 288, 2],
  [1048, 392, 2],
  // By the way out.
  [1236, 392, 3],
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

// What tools/reach.mjs proves, stage by stage, as level one's `stages` says. Each stage holds the
// twin burner and the magnet, which the level assumes.
function stages() {
  const a = AT;
  const rs = a.riser;
  const ALL = ['twin', 'magnet'];
  const ledge = { say: 'the ledge over the first room', rest: [(a.tube.x1 + 2) * TILE, a.ledge * TILE - 8, 33 * TILE, a.ledge * TILE] };
  const corridor = { say: 'along the corridor', past: 34 * TILE };
  const sill = { say: "the sill at the riser's door", rest: [rs.sill * TILE, rs.floor * TILE - 8, (rs.sill + 1) * TILE, rs.floor * TILE] };
  const head = { say: "the ledge at the fountain's head", rest: [68 * TILE, a.head * TILE - 8, 74 * TILE, a.head * TILE] };
  const farBank = { say: 'the far bank of the shallows', past: (a.shallows.x1 + 1) * TILE + 4 };
  const pastDoor = { say: 'past the last door', past: (a.door.x + a.door.w) * TILE + 4 };
  // The shaft full, which is what the first lever does, and with it the first lever thrown.
  const SHAFT = ['lever0', 'column'];
  const UP = [...SHAFT, 'lever1', 'fountain'];
  const ids = GEMS.map((_, i) => `gem${i + 1}`);
  const due = (n) => ids.filter((_, i) => GEMS[i][2] === n);
  const upTo = (...ns) => ids.filter((_, i) => ns.includes(GEMS[i][2]));
  const later = (...ns) => ids.filter((_, i) => !ns.includes(GEMS[i][2]));
  return [
    // 0. At the start: the floor's gems, through the shaft, dry, and nothing over the ledge.
    { name: 'start', holds: ALL, worked: [], reach: ['lever0', ...due(0)], not: [ledge, sill, ...later(0)] },
    // 1. The first lever thrown: the shaft full, which carries the player to the ledge, to the corridor
    // and the first lever, and to the sill at the riser's door and the riser's foot. The riser is dry:
    // a burn from its floor takes its low gem and no more, and the golden one is out of every way.
    { name: 'the shaft full', holds: ALL, worked: SHAFT, reach: [ledge, corridor, sill, 'lever1', ...upTo(0, 1)], not: [head, 'lever2', farBank, pastDoor, ...later(0, 1)] },
    // 2. The first lever of the fork thrown: the fountain runs and carries the player to its head, to the
    // second lever, and over the floor of the shallows to the far bank.
    { name: 'the fountain running', holds: ALL, worked: UP, reach: [head, 'lever2', farBank, ...upTo(0, 1, 2)], not: [pastDoor, 'exit', ...due(3), ...due(4), ...due(5)] },
    // 3. The second lever thrown and the wheel wound by the tipper: the last door open.
    { name: 'the door wound', holds: ALL, worked: [...UP, 'lever2', 'wheel'], reach: [pastDoor, 'exit', ...upTo(0, 1, 2, 3)], not: [...due(4), ...due(5)] },
    // 4. The first lever of the fork left as it starts: the stream fills the well and the lift rises to its
    // gems, and to the second lever of the first room's pair, at the alcove's dead end.
    { name: 'the well full', aside: true, holds: ALL, worked: [...SHAFT, 'well'], reach: ['leverG', ...due(4)], not: [head, ...due(5)] },
    // 5. That lever thrown: the riser full to its brim, which floats the player to its top and the
    // golden gem, and out through the hatch at the top, down the chute to the corridor.
    { name: 'the riser full', aside: true, holds: ALL, worked: [...SHAFT, 'well', 'leverG', 'brim'], reach: [...due(5)], not: [head] },
    // Along the corridor with the shaft's water stood for the search (`column`): the fountain and the
    // second lever are still to be had, and the ledge. A player who goes back and drops down the shaft
    // lands on its floor under the water: the water holds nothing in it but the player.
    { name: 'along the corridor', holds: ALL, worked: [...SHAFT, 'lever1', 'fountain'], from: { x: 38 * TILE, y: a.ledge * TILE - T.playerH }, reach: [head, 'lever2', 'lever1', ledge], not: [] },
    // At the riser's top, afloat, with the riser full: the way back to the ledge is out through the hatch
    // and down the chute.
    { name: 'the top of the riser', aside: true, holds: ALL, worked: [...SHAFT, 'well', 'leverG', 'brim'], from: { x: (rs.x0 + 0.5) * TILE, y: (rs.slot + 1) * TILE - 4 }, reach: [ledge, 'lever1', corridor], not: [] },
    // On the low floor, under the shallows, with the fountain off: the way back is up the drop to the
    // corridor, and to the first lever.
    { name: 'under the shallows, the fountain off', holds: ALL, worked: SHAFT, from: { x: 92 * TILE, y: a.low * TILE - T.playerH }, reach: ['lever1'], not: [head, farBank] },
    // On the far bank with the door wound: the way out is there, and so is the way back along the floor
    // of the shallows and up the fountain.
    { name: 'the far bank, the door wound', holds: ALL, worked: [...UP, 'lever2', 'wheel'], from: { x: 113 * TILE, y: a.shallows.y * TILE - T.playerH }, reach: ['exit', 'lever2', 'lever1'], not: [] },
  ];
}

export default { id: 'three', name: 'Floodgate', build };
