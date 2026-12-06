// Level one: its tiles, its parts, and its stages, which are what tools/reach.mjs proves of it.
// Content only: nothing here moves, and nothing here is a rule. The parts are listed in the
// order the game steps them, stamps them and hands them their sensors, so the list's order is
// part of the level: a valve before the tank it opens, a driver before what it drives, gems
// before sprouts, and the exit last.
import { sheet, maskOf, TILE, CELL, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

function build() {
  const { tiles, fill, tank, trough, drain, size } = sheet(180, 64);
  const tanks = [];
  const valve = (id, x, y) => ({ kind: 'valve', id, x, y, w: 16, h: 16 });
  // Each tank is opened by the valve of the same number.
  const held = (n, shape) => tanks.push({ kind: 'tank', id: `tank${n}`, from: `valve${n}`, ...shape });

  // The shell.
  fill(0, 0, size.w - 1, 1, ROCK);
  fill(0, 56, size.w - 1, size.h - 1, ROCK);
  fill(0, 0, 1, size.h - 1, ROCK);
  fill(size.w - 2, 0, size.w - 1, size.h - 1, ROCK);

  // Area 1: a tank over a hanging bucket. The bucket's weight hauls the gate open.
  fill(12, 50, 17, 50, ROCK);
  // The ledge the player starts on runs on under the tank to the bucket's rim, so that a burn
  // from it, with the tank's floor for a ceiling, slides them along into the first valve.
  fill(20, 44, 31, 44, ROCK);
  held(1, tank(29, 25, 42, 36, 37, 38));
  // Three ledges up the bare left side, to the corner under the roof and on to the rim of the tank.
  fill(10, 38, 14, 38, ROCK);
  fill(2, 32, 6, 32, ROCK);
  fill(11, 26, 16, 26, ROCK);
  fill(48, 2, 49, 47, ROCK);
  drain(44, 46, 56);

  // Area 2: a tank over a glass well. The well's level drives the lift in the shaft beside it.
  fill(51, 50, 54, 50, ROCK);
  fill(56, 44, 59, 44, ROCK);
  held(2, tank(60, 23, 75, 34, 67, 69));
  // A trough on the tank's side, high enough to clear the flight to the valve, and under its
  // lip a ledge for a sprout: far enough from the well that only the trough's water lands there.
  const pool = { kind: 'pool', id: 'trough', ...trough(56, 31, 59, 32) };
  fill(52, 40, 55, 40, ROCK);
  fill(65, 40, 65, 55, GLASS);
  fill(71, 40, 71, 55, GLASS);
  // A grate over the well's mouth: water falls through it, and the player cannot drop into a dry well they could never climb out of.
  fill(66, 40, 70, 40, GRATE);
  // A step on the far side of the well, so that a player who crosses over the grate before the
  // well is full can climb back over it: the glass is taller than a tank of fuel lifts.
  fill(72, 47, 74, 47, ROCK);
  // One drain from the well's far wall to the lift, level with the floor (it was a notch a tile
  // deep beside the lift, which read as a grate set a tile too low: the user, 2026-12-06).
  drain(73, 77, 56);
  fill(77, 2, 77, 47, ROCK);
  // The lift stands on the floor, a tile proud of it, and so is open on the side the player comes
  // from: one caught under it as it comes down walks out from under its edge.

  // Area 3: the upper level. A tank pours over a waterwheel, through a grate and along a culvert to the pit.
  fill(84, 32, 113, 55, ROCK);
  held(3, tank(85, 5, 106, 18, 101, 103));
  fill(91, 27, 95, 27, ROCK);
  // Rungs up the chimney over the lift, to the rim of the tank. The lowest is out of the
  // jetpack's reach from the foot of the shaft, so the climb starts where the lift ends.
  fill(78, 24, 79, 24, ROCK);
  fill(83, 16, 84, 16, ROCK);
  fill(78, 9, 79, 9, ROCK);
  fill(97, 32, 107, 32, GRATE);
  fill(97, 33, 113, 35, EMPTY);
  fill(112, 2, 113, 23, ROCK);

  // Area 4: the pit. The far rim is out of the jetpack's reach until the pit is flooded.
  fill(114, 36, 117, 55, ROCK);
  fill(118, 42, 141, 55, ROCK);
  fill(142, 29, 177, 55, ROCK);
  // The far bank: two ledges up to a small tank that waters the last sprout, by the way out.
  fill(147, 22, 151, 22, ROCK);
  fill(153, 16, 157, 16, ROCK);
  held(4, tank(160, 6, 165, 11, 162, 163));

  // The secret: a glass shaft hung over the pit, off the far bank's first ledge and away from
  // the way out. A slab to land on, a hatch to walk in by, a raft on the shaft's floor and a
  // valve over it. The long tank under the roof empties into the shaft, and the raft rides the
  // water up to a shelf whose only other edge is a drop into the pit. The shelf is thirteen
  // tiles over the shaft's floor, which is more than a tank of fuel lifts, and the shaft is
  // shut to the roof on the side the bank's ledges are on, so the water is the only way up.
  // The tank holds a fifth more than the shaft, and the rest runs over the shelf and falls. Its
  // way out is one tile wide, beside the raft's middle, so the shaft takes about nine seconds to
  // fill: slow enough for the raft to keep its rider out of the water, and long enough to be a ride.
  held(5, tank(119, 1, 140, 6, 134, 134));
  fill(131, 23, 141, 23, METAL);
  fill(137, 7, 137, 20, GLASS);
  fill(137, 21, 137, 22, HATCH);
  fill(131, 11, 131, 22, GLASS);
  fill(125, 10, 131, 10, METAL);

  // Valve handles, in pixels.
  const valves = [
    valve('valve1', 34 * TILE, 37 * TILE),
    valve('valve2', 63 * TILE, 35 * TILE),
    valve('valve3', 95 * TILE, 19 * TILE),
    valve('valve4', 160 * TILE, 12 * TILE),
    // In the secret shaft, a short burn above the raft, so whoever opens it comes down aboard.
    valve('valve5', 132 * TILE + 4, 15 * TILE),
  ];
  // The bucket is its outer box, in tiles; its inside is one tile in on three sides.
  const bucket = { kind: 'bucket', id: 'bucket', x: 33, y: 44, w: 10, h: 8, drop: 3 * TILE };
  const gate = { kind: 'bars', id: 'gate', flavour: 'gate', from: 'bucket', x: 48, y: 48, w: 2, h: 8 };
  const well = { kind: 'well', id: 'well', x: 66, y: 40, w: 5, h: 16 };
  const lift = { kind: 'lift', id: 'lift', from: 'well', x: 78, y: 55, w: 6, travel: 23 * TILE };
  const wheel = { kind: 'wheel', id: 'wheel', cx: 104 * TILE, cy: 25 * TILE, r: 22, zone: { x: 100, y: 21, w: 5, h: 9 } };
  const door = { kind: 'bars', id: 'door', flavour: 'door', from: 'wheel', x: 112, y: 24, w: 2, h: 8 };
  const pit = { kind: 'pit', id: 'pit', x: 118, y: 36, w: 24, h: 6 };
  const exit = { kind: 'exit', id: 'exit', x: 166 * TILE, y: 24 * TILE, w: 24, h: 40 };
  // The raft lies against the wall the shelf is on and leaves two tiles clear on the hatch's side,
  // which is room for the player to come up past it from underneath. Its vessel is all of the
  // shaft. Full, its deck is a step above the shelf.
  const raft = { kind: 'raft', id: 'raft', x: 132 * TILE, y: 23 * TILE - 4, w: 24, h: 4, travel: 13 * TILE - 2, vessel: { x: 132, y: 7, w: 5, h: 16 } };
  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    // In plain sight on the way to the first valve, then inside the bucket, where the water will be.
    [120, 376, 0],
    [184, 326, 0],
    [304, 396, 0],
    // Up the left side: the corner under the roof, and one in the air on the way to the tank's rim.
    [36, 236, 0],
    [184, 180, 0],
    // Just past the gate, to be seen through its bars, and up the lift shaft above what the jetpack reaches from its foot.
    [412, 436, 1],
    [644, 304, 2],
    // By the third valve, and over the third tank at the top of the chimney.
    [744, 196, 2],
    [768, 30, 2],
    // At the blind end of the culvert, which is walked into from the pit once the door is open.
    [784, 278, 3],
    // High over the pit, past where a flight from the near rim is still rising, and on the far bank.
    [1088, 210, 4],
    [1196, 156, 4],
    // The cache on the shelf at the top of the secret shaft, and at its far end the one that is
    // more than a gem. `gold` marks it for the drawing; it is counted as any gem is.
    [1044, 72, 5],
    [1032, 72, 5],
    [1020, 72, 5],
    [1006, 70, 5, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const sprouts = [
    // Where the bucket's overflow runs: the one that shows what water does to a sprout.
    [236, 448],
    // On its ledge under the trough's lip. Nothing reaches it but what the jetpack throws out of the trough.
    [436, 320],
    // Under the little tank on the far bank, whose valve is a climb away.
    [1304, 232],
    // In the culvert under the grate, seen from above long before it can be walked to.
    [804, 288],
  ].map(([x, ground], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y: ground - T.sproutH / 2 }));

  const parts = [...valves, ...tanks, pool, bucket, gate, well, lift, wheel, door, pit, ...gems.map(({ stage, ...m }) => m), ...sprouts, raft, exit, ...lamps(), ...murals()];
  // The player starts at the right end of the second ledge, under the first tank, facing the
  // first valve: a burn up and to the right from here carries them into it, so the first thing
  // the jetpack does is open it, and the first tank pours before they have had to find anything.
  // The whole of the works stands under the sky: one box, its shell's inside and the ground
  // under its floor, so the stone the player stands on is lit to its foot (`src/places.js`).
  const sky = [{ x: 2, y: 2, w: size.w - 4, h: size.h - 2 }];
  return { tiles, size, base: maskOf(tiles, size.w, size.h), start: { x: 196, y: 44 * TILE - T.playerH }, parts, stages: stages({ gems, well, gate, door, raft }), medals: MEDALS, splits: SPLITS, sky };
}

// The pictures on the walls that teach the first room without a word, each where the eye already
// is: the controls over the start, how a valve is flown into beside it, under the tank it opens,
// and fuel coming back on the ground just past the gate, at the foot of the ledges up to the
// second valve, the first climb that needs more than one burn, and in sight of the start, where
// the first burn has just run dry. Each stops beckoning once its lesson is learnt (`until`). A
// sprout's lesson is on the wall over the one under the trough's lip, the first a player must water
// themselves: the jetpack lit in the trough throws its water out onto the ledge, and the sprout
// flowers (the user, 2026-12-06: where that flower's water comes from was not clear). They do nothing, so they come last of all.
function murals() {
  return [
    { kind: 'mural', id: 'mural-controls', x: 148, y: 262, show: 'controls', until: 'valve1' },
    { kind: 'mural', id: 'mural-valve', x: 214, y: 306, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-refuel', x: 400, y: 358, show: 'refuel', until: 'valve2' },
    { kind: 'mural', id: 'mural-bloom', x: 402, y: 284, show: 'splash', until: 'sprout2' },
  ];
}

// Where a run is split, in the order the level meets them: each an event, the part it must come
// from, and what the readouts call it. The first valve is the only one that can be reached before
// the gate opens (tools/reach.mjs proves it), so its valve is the run's first valve opened.
const SPLITS = [
  { event: 'valve', id: 'valve1', say: 'VALVE' },
  { event: 'gateOpen', id: 'gate', say: 'GATE' },
  { event: 'liftTop', id: 'lift', say: 'LIFT' },
  { event: 'doorOpen', id: 'door', say: 'DOOR' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first. They are a guess made
// from the level's length and its mechanisms' waits: no person has played against them.
const MEDALS = [
  { name: 'gold', time: 90 },
  { name: 'silver', time: 130 },
  { name: 'bronze', time: 180 },
];

// What tools/reach.mjs proves, stage by stage: with the parts in `worked` already worked (as
// each kind says, without the liquid), what must be reachable and what must not. A target is a
// part's id, reached when its `out` rises from 0 (a valve opened, a gem taken, the exit
// reached); `{ past: x }`, the player further right than x pixels at any moment; or
// `{ rest: [x0, y0, x1, y1] }`, somewhere the player comes to rest with the middle of their
// feet inside that box, exclusive on every side but the bottom. `from` starts the search
// somewhere other than the start. A valve named as worked is left shut: what its water does is
// stood in for by the parts after it, and it is not asked for again. Every stage is proved to
// have nowhere to be stuck as well.
function stages({ gems, well, gate, door, raft }) {
  const shaft = { x0: raft.vessel.x * TILE, x1: (raft.vessel.x + raft.vessel.w) * TILE, floor: (raft.vessel.y + raft.vessel.h) * TILE };
  // The shelf at the top of the shaft is the metal it is made of, a tile under the roof's tank;
  // at the top of its travel the deck stands a cell over it.
  const shelf = 10 * TILE;
  const deck = shelf - CELL;
  const half = T.playerW / 2;
  const top = { say: 'somewhere to stand at the top of the shaft', rest: [shaft.x0 - 40 - 8 - half, -Infinity, shaft.x1 + half, shelf + CELL] };
  const inWell = { say: 'somewhere to rest in the dry well', rest: [well.x * TILE, (well.y + 1) * TILE, (well.x + well.w) * TILE, Infinity] };
  const pastGate = { say: 'past the gate', past: gate.x * TILE + 24 };
  const upper = { say: 'the upper level', past: 85 * TILE };
  const nearDoor = { say: 'up to the door', past: door.x * TILE - 40 };
  const pastDoor = { say: 'past the door', past: (door.x + door.w) * TILE + 4 };

  const GATE = ['valve1', 'bucket'];
  const WELL = [...GATE, 'valve2', 'well'];
  const DOOR = [...WELL, 'valve3', 'wheel'];
  const FLOOD = [...DOOR, 'pit'];
  const SHAFT = [...FLOOD, 'valve5', 'raft'];
  // Each gem is reachable from its own stage on, and not before.
  const due = (n) => gems.filter((m) => m.stage <= n).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  return [
    { name: 'start', worked: [], reach: ['valve1', ...due(0)], not: [pastGate, ...later(0)] },
    { name: 'gate open', worked: GATE, reach: ['valve2', ...due(1)], not: [inWell, 'valve3', upper, ...later(1)] },
    { name: 'well full', worked: WELL, reach: ['valve3', nearDoor, ...due(2)], not: [pastDoor, ...later(2)] },
    { name: 'door open, pit dry', worked: DOOR, reach: [pastDoor, ...due(3)], not: ['exit', 'valve4', 'valve5', ...later(3)] },
    { name: 'pit flooded, shaft dry', worked: FLOOD, reach: ['exit', 'valve4', 'valve5', ...due(4)], not: [top, ...later(4)] },
    { name: 'shaft flooded', aside: true, worked: SHAFT, reach: [top, 'exit', ...due(5)], not: [] },
    // The water cannot go once it is in, but if it did, the shelf would still have a way down.
    { name: 'the shelf with the shaft dry', worked: FLOOD, from: { x: shaft.x0 - 40, y: shelf - T.playerH }, reach: ['exit'], not: [] },
    { name: 'under the raft at the top', worked: SHAFT, from: { x: raft.x + 4, y: deck + raft.h }, reach: ['exit'], not: [] },
    { name: 'beside the raft in the dry shaft', worked: FLOOD, from: { x: raft.x + raft.w + 2, y: shaft.floor - T.playerH }, reach: ['exit'], not: [] },
  ];
}

// The wall lamps, in level pixels, each in the middle of its tile: a few in each part of the
// cave, to give it shape between the things that are lit for a reason. They do nothing, so they
// come after everything that does.
function lamps() {
  const at = [
    [6, 47],
    [22, 30],
    [45, 40],
    [57, 38],
    [81, 26],
    [88, 22],
    [109, 26],
    [124, 29],
    [156, 21],
  ];
  return at.map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));
}

export default { id: 'one', name: 'Level one', build };
