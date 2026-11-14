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
//      and the coil's plinth stands on the floor just outside it, between the start and the tub's
//      leak end, so that walking out of the alcove takes it before anything else (see the start);
//      the stream falls from the upper tank, by way of the cup, into the tub; the ledge overhead is
//      twenty-three tiles up, which the twin burner cannot reach. Nothing else is in the room's
//      lower half to stand on, so the only thing to try is the new button, beside the stream, where
//      a pulse leaves a pillar three to four tiles under the tank's mouth (the stream is thick there;
//      lower it breaks into drops).
//   2. The tub and the gate, in the same room. The tub is sunk in the floor (its rim is no step)
//      and leaks at its right end, through a sump under its floor, as fast as the stream fills it (a
//      hatch beside it catches what the cup spills into it), so the gate on the ledge, which reads its
//      top row, only twitches. The sump is a trap that stands full whatever the tub holds: the player
//      drops into the tub at its leak end, stands on its floor over the sump's mouth and presses once,
//      and the frost plugs the sump right across. The tub fills in two or three seconds and the gate
//      stands open until the frost thaws (twenty-five to twenty-eight seconds). The player needs a
//      second pillar to get up to it, which is the second use asking a little more, and the third
//      combined with the first. Too slow, they are on the near side, the tub leaks again and the
//      charges come back.
//   3. The fork. Past the gate, a lever on the corridor floor throws the flap under the fork's tank:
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
// Off the main line: the gold stair, in the coil room over the ledge, the pillar, the middle
// trough and the high trough, out of one falling stream; and four sprouts.
//
// The route for the quick is the one-trip dash: take the coil, freeze the tub over its leak and
// then the cup, and go up off the cup's block and through the gate while the tub holds it open,
// without the first visit to the ledge that beat one teaches. It skips nothing the proof needs and
// saves the first climb and the drop back to the tub; it is the best the level has, since after the
// second lever the player waits on the wheel whatever they do. Its stage is 'the quick' below.
import { sheet, maskOf, TILE, CELL, W, H, ROCK, METAL, GLASS, GRATE, HATCH, DRAINPIT, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// Where things are, in tiles, so that the parts, the stages and the play script read one place.
export const AT = {
  // The coil room: its floor, the frost coil's plinth and the tub sunk in the floor.
  floor: 58,
  // The start, in the alcove under the ledge, and the coil's plinth just outside it (see the start).
  start: 29,
  alcove: { x0: 28, x1: 30, y: 53 },
  plinth: 27,
  tub: { x: 17, y: 58, w: 9, h: 4 },
  leak: { x: 25, w: 1 },
  // The sump at the tub's leak end: a slot a tile wide and two deep under the tub's floor, in the
  // level's last two rows, and the riser beside it (see the tub).
  sump: { y: 62, h: 2 },
  // The cascade, top to bottom: the gold tank under the roof, two troughs (hatch, so that only
  // frozen water in them can be stood on), each spilling over its left lip into the one below, and
  // the beat-one tank over the tub. Each trough is its row of water and the tiles it spans.
  gold: { x0: 3, y0: 6, x1: 25, y1: 10, mouth: 23 },
  high: { x0: 21, x1: 25, y: 14 },
  mid: { x0: 13, x1: 23, y: 26 },
  upper: { x0: 5, y0: 35, x1: 21, y1: 41, mouth: 20 },
  // The cup under its mouth: hatch, two rows of water from row `y`, between `x0` and `x1`.
  cup: { x0: 18, x1: 24, y: 47 },
  // The ledge the pillar reaches, which is the floor of the corridor to the gate and the fork.
  ledge: 35,
  gate: { x: 33, y: 32, w: 2, h: 3 },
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

  // The coil room. It is the whole height of the level, because it holds two beats and the gold
  // stair above them, which is three pillars high. Its floor is low in the level so that the ledge
  // the pillar reaches is out of the twin burner's reach from the floor (23 tiles) and the top of
  // the stair is out of its reach from the ledge.
  carve(2, 2, 27, a.floor - 1);
  // The tub, sunk in the floor so that its rim is not a step: the beat-one stream falls into its
  // left end and leaks out at its right end, through a sump, as fast as it comes in.
  carve(a.tub.x, a.tub.y, a.tub.x + a.tub.w - 1, a.tub.y + a.tub.h - 1);
  // The sump is a trap, as under a sink: a slot a tile wide and two deep under the tub's floor at its
  // leak end, open at its foot under the tub's wall into a riser three tiles wide, which drains over
  // its top a tile above the tub's floor. So the slot stands full whatever the tub holds, a tile of
  // water over its mouth, and a player standing on the tub's floor over its mouth (wading, and not
  // afloat) freezes four rows of it right across with one press, which plugs it. The frost freezes
  // no cell within four pixels of the player and none more than thirteen from their feet: over a
  // grate in the tub's floor, as it was, it could reach only the three rows over the grate while the
  // player hung over it, and a press made dropping into the tub froze nothing there once the player
  // had come down onto the floor (ten plugs in twenty). A slot drained at its own foot does not hold
  // its water, which falls through it as a sheet down its far wall; a riser drained level with the
  // tub's floor holds it, but its top rows, at the water's surface, were dry in one moment in six.
  // The slot is narrower than the player, who never goes into it, so it needs no grate.
  const s0 = { x: a.leak.x, y: a.sump.y, foot: a.sump.y + a.sump.h - 1 };
  carve(s0.x, s0.y, s0.x, s0.foot);
  carve(s0.x + 1, s0.y, s0.x + 4, s0.foot);
  carve(s0.x + 2, s0.y - 1, s0.x + 4, s0.y - 1);
  fill(s0.x + 2, s0.y - 2, s0.x + 4, s0.y - 2, DRAINPIT);
  // The mains: a lever that starts on, under a glass floor at the room's far left, wired to the two
  // tanks that run from the start. It is seen and never touched, which says that the water is on.
  carve(4, 59, 5, 60);
  fill(3, a.floor, 6, a.floor, GLASS);
  // The start's alcove, cut into the rock under the ledge at the room's floor: the ledge's rock is
  // eighteen tiles thick over it, so nothing the alcove does reaches the ledge.
  carve(a.alcove.x0, a.alcove.y, a.alcove.x1, a.floor - 1);

  // The cascade, from the roof down: the gold tank pours into the high trough, that over its left
  // lip into the middle one, that into the beat-one tank, and that into the tub. A falling stream is
  // only thick enough to freeze into a pillar within a few tiles of a deep tank's mouth, and the gold
  // tank's water is mostly on its way round, so the gold stair's upper two steps are troughs: a
  // pool, frozen where it lies, which a pulse always makes something to stand on of.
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
  // The upper tank holds water of its own as well as the trough's, so that its stream is dense
  // for the pillar. What it cannot pass goes over its right wall, which is a tile lower than its
  // left, and so into the tub and never onto the floor.
  const upper = { kind: 'tank', id: 'upper', from: 'mains', ...tank(u.x0, u.y0, u.x1, u.y1, u.mouth - 1, u.mouth) };
  fill(u.x1, u.y0, u.x1, u.y0, EMPTY);
  // Its mouth is two tiles wide, for a stream thick enough to freeze into something to stand on,
  // and a grate, so that the player cannot fly up through it into the tank.
  fill(u.mouth - 1, u.y1, u.mouth, u.y1, GRATE);
  // The cup the stream fills on its way down, of hatch, so that the player flies through it and its
  // water and cannot stand there. Frozen, it is a block, which a pulse thrown from a hover over it
  // always makes: a cup holds still water, where a falling stream is there only in gouts. It spills
  // over its lower, left lip into the far end of the tub from the leak.
  const c = a.cup;
  fill(c.x0, c.y + 2, c.x1, c.y + 2, HATCH);
  fill(c.x0, c.y, c.x0, c.y + 1, HATCH);
  fill(c.x1, c.y - 1, c.x1, c.y + 1, HATCH);
  // What spills over that lip is thrown clear of it, two tiles out, and would land on the floor
  // short of the tub, lie there and reach the tub only as a trickle: so the tub would hold too little
  // at its leak for a pulse there to plug it. A curtain of hatch beside the tub's near end, from the
  // cup's lip to the floor, catches the spill and drops it into the tub, and lets the player through.
  fill(a.tub.x - 1, c.y - 1, a.tub.x - 1, a.floor - 1, HATCH);

  // The corridor from the ledge to the fork, with the gate across it in a doorway three tiles
  // high: the bars rise as far as the tub's top row is full, and a doorway this low is shut to
  // the player until the tub is more than half full there, which it never is while it leaks.
  carve(28, 27, 59, a.ledge - 1);
  fill(a.gate.x, 27, a.gate.x + a.gate.w - 1, a.gate.y - 1, ROCK);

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
    { kind: 'lever', id: 'mains', x: 4, y: 59, on: true },
    { kind: 'frost', id: 'frost', proof: proof() },
    { kind: 'upgrade', id: 'coil', x: a.plinth * TILE + 4, y: a.floor * TILE - 14, gift: 'frost' },
    gold,
    upper,
    forkTank,
    pool,
    { kind: 'lever', id: 'lever1', ...a.lever1 },
    { kind: 'lever', id: 'lever2', ...a.lever2 },
    { kind: 'flap', id: 'flap1', from: 'lever1', ...a.hinge, len: 3, a: 315, b: 225 },
    { kind: 'flap', id: 'flap2', from: 'lever2', ...a.hinge2, len: 2, a: 315, b: 225 },
    // What the gate reads is the top row of the tub's middle, three tiles across, away from where the
    // stream falls in at its left end and from its right wall, which what runs to the sump splashes up:
    // leaking, the water lies low and the row holds only splashes; plugged, the tub fills to the brim
    // and the row is full. Read at the right end, over the sump, the splashes there stood the gate as
    // much as 0.41 open while it leaked (the middle's top row held 0.02 to 0.03 on the mean, the right
    // end's 0.05 to 0.08, and in the twentieth part of the time the most, 0.13 against 0.31).
    { kind: 'pit', id: 'tub', x: a.tub.x + 3, y: a.tub.y, w: 3, h: 1 },
    { kind: 'bars', id: 'gate', flavour: 'gate', from: 'tub', ...a.gate },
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
  ];
  return {
    tiles,
    base: maskOf(tiles),
    // In the alcove, twenty-nine tiles in, so that on a phone the player does not start under the
    // touch buttons at the screen's left. The view is held at the level's left edge there, so the
    // player stands as far across the screen as they are into the level, and the walk-right button
    // reaches 168.6 CSS pixels at 667x375 with the notch on the right, where a level pixel is 1.29:
    // tile 17 is the nearest that clears it, by 9.3, and 18 with a tile to spare. But the tub is sunk
    // from tile 17, and the cup over it from 18 holds the stream the upper tank pours at 19 and 20,
    // so a start there has no floor for a plinth between it and them. Beyond the tub's leak end the
    // view is still held at the edge, the player stands 296 pixels across at the least, 127 clear of
    // every button at the nearest (tools/phone.mjs), and the plinth stands between the start and the tub.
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
const TIP = 350;

// Where a run is split, in the order the level meets them.
const SPLITS = [
  { event: 'upgrade', id: 'coil', say: 'COIL' },
  { event: 'gateOpen', id: 'gate', say: 'GATE' },
  { event: 'lever', id: 'lever1', say: 'FORK' },
  { event: 'lever', id: 'lever2', say: 'LEVER' },
  { event: 'doorOpen', id: 'door', say: 'DOOR' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first: set from the builder's own
// clean run, as plans/levels.md says, gold a little under it, silver half as long again, bronze twice.
// The clean run is tools/plays/three.mjs on the GPU at real speed, 2026-11-14: 140.9 seconds (the
// three in a row came to 140.9, 162.8 and 175.8, the last two walking into the fountain again after
// the fall through the shallows), and it takes the gold stair, both tries at the gate,
// the lift, the fall through the shallows and two throws watched from the far bank on the way, which
// a player after the clock need not.
const MEDALS = [
  { name: 'gold', time: 135 },
  { name: 'silver', time: 211 },
  { name: 'bronze', time: 282 },
];

// The wall lamps, in tiles, each lit in the middle of its tile. They do nothing; they give the
// cave its shape and show the way on: up the coil room to the ledge, along the corridor, up the
// fountain's shaft, across the shallows under their roof, and down the hall to the last door.
function lamps() {
  const at = [
    [4, 50],
    [11, 44],
    [26, 40],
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
  // The coil room: two on the far side of the tub from the start, out of the magnet's reach from it,
  // and one up by the ledge.
  [124, 436, 0],
  [110, 400, 0],
  [250, 236, 2],
  // Up the gold stair: between the upper tank and the trough, beside the gold tank's mouth, and the
  // golden one in the gold tank itself, by the way in.
  [120, 236, 2],
  [150, 130, 2],
  [150, 60, 2, true],
  // Behind the gate, to be seen through its bars.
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
// freeze tool's proof stands four boxes at most, all at once, and this level has six places to
// freeze; so two of them share a box and one is not frost in the proof at all (see `stages`).
export function proof() {
  const a = AT;
  return [
    // Beat one's pillar and beat two's frozen tub, as one block: the tub full of frost, which holds
    // the gate open, and frost over it up to the height of the pillar's top under the upper tank.
    { x: a.tub.x * TILE, y: a.cup.y * TILE, w: a.tub.w * TILE, h: (a.tub.y + a.tub.h - a.cup.y) * TILE },
    // The gold stair's second and third steps, the middle trough's water frozen and the high one's.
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
  const ledge = { say: 'the ledge over the coil room', rest: [28 * TILE, a.ledge * TILE - 8, 33 * TILE, a.ledge * TILE] };
  const pastGate = { say: 'past the gate', past: (a.gate.x + a.gate.w) * TILE + 4 };
  const head = { say: "the ledge at the fountain's head", rest: [68 * TILE, a.head * TILE - 8, 74 * TILE, a.head * TILE] };
  const farBank = { say: 'the far bank of the shallows', past: (a.shallows.x1 + 1) * TILE + 4 };
  const pastDoor = { say: 'past the last door', past: (a.door.x + a.door.w) * TILE + 4 };
  const FROST = ['frost'];
  const UP = [...FROST, 'lever1', 'fountain'];
  const ids = GEMS.map((_, i) => `gem${i + 1}`);
  const due = (n) => ids.filter((_, i) => GEMS[i][2] === n);
  const upTo = (...ns) => ids.filter((_, i) => ns.includes(GEMS[i][2]));
  const later = (...ns) => ids.filter((_, i) => !ns.includes(GEMS[i][2]));
  return [
    // 0. Before the coil: the plinth and the floor's gems, and nothing over the ledge.
    { name: 'start', holds: ALL, worked: [], reach: ['coil', ...due(0)], not: [ledge, ...later(0)] },
    // 1. The coil held and no frost stood: still nothing over the ledge, however the player flies.
    { name: 'the coil held, no frost', holds: COIL, worked: [], reach: upTo(0), not: [ledge, pastGate, ...later(0, 1)] },
    // 2. Frost stood where the level says: the pillar and the frozen tub, which holds the gate
    // open, and the gold stair. The fountain is off, so its head is out of reach.
    { name: 'frost stood', holds: COIL, worked: FROST, reach: [ledge, pastGate, 'lever1', ...upTo(0, 2)], not: [head, 'lever2', farBank, pastDoor, ...later(0, 1, 2)] },
    // 3. The first lever thrown: the fountain runs and carries the player to its head, to the second
    // lever and the shallows, which the island of frost crosses.
    { name: 'the fountain running', holds: COIL, worked: UP, reach: [head, 'lever2', farBank, ...upTo(0, 2, 3)], not: [pastDoor, 'exit', ...due(4), ...due(5)] },
    // 4. The second lever thrown and the wheel wound by the tipper: the last door open.
    { name: 'the door wound', holds: COIL, worked: [...UP, 'lever2', 'wheel'], reach: [pastDoor, 'exit', ...upTo(0, 2, 3, 4)], not: due(5) },
    // 5. The first lever left as it starts: the stream fills the well and the lift rises to its gems.
    { name: 'the well full', holds: COIL, worked: [...FROST, 'well'], reach: [...due(5)], not: [head] },
    // The gate is open only until the frost thaws, so these say where a player can be when it shuts.
    // Slow: on the ledge with the gate shut and no frost left. Nothing is lost, and nothing is
    // stuck: the tub and the stream are there to be frozen again.
    { name: 'on the ledge, the gate shut, no frost', holds: COIL, worked: [], from: { x: 29 * TILE, y: a.ledge * TILE - T.playerH }, reach: [], not: [pastGate] },
    // Through: past the gate when it shuts, with no frost anywhere. The fountain, the second lever
    // and the shallows' near bank are still to be had, and the far bank is not, without frost.
    { name: 'past the gate, the gate shut, no frost', holds: COIL, worked: ['lever1', 'fountain'], from: { x: 38 * TILE, y: a.ledge * TILE - T.playerH }, reach: [head, 'lever2', 'lever1'], not: [farBank, ledge] },
    // Fallen through the shallows to the low floor, with the fountain off: the way back is to walk
    // to the first lever and throw it.
    { name: 'fallen through the shallows, the fountain off', holds: COIL, worked: FROST, from: { x: 92 * TILE, y: a.low * TILE - T.playerH }, reach: ['lever1'], not: [head, farBank] },
    // On the far bank with the door wound: the way out is there, and so is the way back, across or
    // down through the shallows to the low floor and up the fountain.
    // The route for the quick: from the plinth, the tub frozen and then the cup, in one trip, and up
    // off the cup's block and through the gate without first standing on the ledge. The frost is the
    // same frost stage 2 stands; what this says is that it is enough from the coil, in one go.
    { name: 'the quick: the tub and the cup in one trip', holds: COIL, worked: FROST, from: { x: a.plinth * TILE, y: a.floor * TILE - T.playerH }, reach: [pastGate], not: [head] },
    { name: 'the far bank, the door wound', holds: COIL, worked: [...UP, 'lever2', 'wheel'], from: { x: 113 * TILE, y: a.shallows.y * TILE - T.playerH }, reach: ['exit', 'lever2', 'lever1'], not: [] },
  ];
}

export default { id: 'three', name: 'Floodgate', build };
