// Level four, Undertow: the down burn. The jetpack turned over burns what is under the feet
// without flying, dives in water, and speeds a fall in the air; this level teaches it in a flooded
// works. It assumes the twin burner and the magnet, which the levels before it hand over, and is
// finishable with the jet, the down burn and walking alone. Content only, as level two is: its tiles,
// its parts in the order the game steps them, and the `stages` that tools/reach.mjs proves. The works are cut out of solid rock, room by room.
//
// The way through, in the order the plan gives its five beats (plans/more-levels.md):
//
//   1. the step down  the start room's only way on is its floor, a slab of ice four tiles thick
//                     over a short pit, with the down burn painted on the wall over it; burnt
//                     through standing, it drops the player into deep water
//   2. the first dive a gem in a sump in the floor of that water, out of the magnet's reach from
//                     the surface, in plain sight; and the way on under the cistern's far wall,
//                     which comes down into the water and stops two tiles over the floor
//   3. the plug       a flooded basin with a lid of ice on its floor over the drain to a wheel; the
//                     wheel opens a door behind the basin's far wall, its sill under the water
//   4. the shaft      a dry shaft too tall for the twin burner, a valve at its foot that lets a
//                     tank into it, and a window near its top, under the new waterline, into a
//                     taller chamber that fills to the same line through it
//   5. the deep       a pool eighteen tiles deep, one dive from its surface to its floor, with two
//                     overhangs down its side to float up against and rest under; a lid of ice on
//                     its floor over the drain to the last wheel, which opens the door to the exit
//
// The rooms were cut when a dive lasted as long as a tank does in the air, and took the twin
// burner's feet down about 92 pixels (96 from afloat, in Node; 94 on the GPU). Under water a dive
// now spends the tank at half the rate (`T.diveLasts`), and with the twin burner takes the feet down
// about 192 pixels before the tank is dry, in 2.5 seconds (measured in Node with the made-up liquid
// of tools/kinds/rig.js, as tools/down.mjs measures the plain pack's 104); on the GPU one dive from
// the deep's surface comes to its floor, 144 pixels down, with about a quarter of the tank left. So
// no room here asks more than one dive, and each leaves time to spare: what each beat takes is
// measured by tools/plays/four.mjs. A floating player's feet are 10 to 12 pixels under the surface
// and their middle 3 to 5, and the magnet reaches 44 pixels: a gem in the water is more than that
// under a floating player's middle, or it would come up to them without a dive. And water stands
// lower than it is laid: the real liquid is pressed denser by its
// own weight, about a tile in eight tiles of water and nine in twenty-seven, so where it stands was
// measured on the GPU, and that is where the proof is told it stands.
//
// The proof feels still water only where a part says it stands (`water` and `work` in
// src/parts/index.js), and a pool says nothing; so each body of standing water has a pit laid over
// it (a depth staff on its wall, to the eye), named as worked in every stage where its water
// stands, and left out once it has run away.
import { sheet, maskOf, TILE, ROCK, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// Where everything is, in tiles, said once.
const AT = {
  // The start room and its floor, and the slab of ice let into it over the pit.
  floor: 13,
  slab: { x: 13, y: 13, w: 4, h: 4 },
  // The cistern under it: its water, and the wall that comes down into it.
  // The cistern's water is laid to row 25 and, pressed by its own weight, stands at row 27 (212
  // pixels, measured): its pit, which stands it in for the proof, is laid to where it stands.
  cistern: { x: 11, x1: 29, surface: 25, line: 27, floor: 33 },
  wall: { x: 23, w: 2, foot: 31 },
  sump: 19,
  // The corridor out of the cistern, and the basin it comes to.
  corridor: 24,
  basin: { x: 39, w: 10, surface: 26, line: 27, floor: 31 },
  lid: { x: 42, w: 4 },
  far: { x: 49, w: 2 },
  // The passage behind the basin's door, and the drop from it to the foot of the shaft.
  passage: 31,
  drop: { x: 61, w: 4 },
  foot: { x: 56, y: 49 },
  // The shaft, its waterline once it is flooded, and the window near its top.
  shaft: { x: 66, w: 3, top: 21, foot: 54 },
  line: 25,
  window: { y: 27, h: 2 },
  chamber: { x: 70, w: 6, top: 10, floor: 29 },
  // The high corridor over the deep, with the ice of the route for the quick in its floor.
  high: 13,
  quick: { x: 89, w: 4, h: 2 },
  // The deep: its water, its two overhangs and the lid on its floor.
  deep: { x: 88, w: 6, surface: 31, floor: 49 },
  ledges: [36, 42],
  sunk: { x: 84, y: 45 },
  lid2: { x: 88, w: 4 },
  rim: 22,
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(180, 64);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);

  // Beat 1, the step down. The start room is closed on every side; its only way on is the slab of
  // ice in its floor, which the player walks onto from the start. Burnt standing, it goes in about
  // a second; hovered over with the jet, in three to five. The wall picture over it shows the figure
  // standing on ice with the pack turned over, and the control that does it.
  cut(4, 4, 24, AT.floor - 1);
  const s = AT.slab;
  cut(s.x, s.y, s.x + s.w - 1, s.y + s.h - 1);

  // Beat 2, the first dive. The cistern under the start room is water from wall to wall, laid eight
  // tiles deep and standing six and a half, so the fall through the slab lands soft (the feet come
  // to about a tile over the floor). Its far wall comes down from the roof into the water and stops
  // two tiles over the floor: the only way on is a dive to the floor and under it. Six tiles from
  // where the player lands is the bait; under the wall, beyond it, a gem in the light of a lamp under
  // the water.
  const c = AT.cistern;
  cut(c.x, AT.slab.y + AT.slab.h, c.x1, c.floor - 1);
  fill(AT.wall.x, AT.slab.y + AT.slab.h, AT.wall.x + AT.wall.w - 1, AT.wall.foot - 1, ROCK);
  // The bait lies in a sump three tiles wide and two deep in the floor, so that afloat, the player's
  // middle is some 55 pixels over it, out of the magnet's 44 however they bob.
  cut(AT.sump, c.floor, AT.sump + 2, c.floor + 1);
  const cisternL = { kind: 'pool', id: 'cisternL', x: c.x, y: c.surface, w: AT.wall.x - c.x, h: c.floor - c.surface };
  const cisternR = { kind: 'pool', id: 'cisternR', x: AT.wall.x + AT.wall.w, y: c.surface, w: c.x1 - AT.wall.x - AT.wall.w + 1, h: c.floor - c.surface };
  const cistern = { kind: 'pit', id: 'cistern', x: c.x, y: c.line, w: c.x1 - c.x + 1, h: c.floor - c.line };

  // Beat 3, the plug. Out of the cistern a corridor a tile over its water leads to the basin, five
  // tiles of water, and on its floor a lid of ice a tile thick over a grate, and under the grate the
  // drain: a chute to the first wheel and a drain past it. The wheel winds the door in the
  // basin's far wall, whose sill is the basin's floor, under the water. Burnt open, the lid lets the
  // basin down through the wheel, and the player afloat comes down with it to the door. What drains
  // comes back to the basin and runs through again, so the wheel turns for as long as the lid is open.
  cut(c.x1 + 1, 16, AT.far.x - 1, AT.corridor - 1);
  const b = AT.basin;
  cut(b.x, AT.corridor, b.x + b.w - 1, b.floor - 1);
  const l = AT.lid;
  fill(l.x, b.floor, l.x + l.w - 1, b.floor, GRATE);
  cut(l.x, b.floor + 1, l.x + l.w - 1, b.floor + 4);
  cut(40, b.floor + 5, 50, 45);
  drain(47, 48, 46);
  cut(AT.far.x, b.floor - 2, AT.far.x + AT.far.w - 1, b.floor - 1);
  const basin = { kind: 'pool', id: 'basin', x: b.x, y: b.surface, w: b.w, h: b.floor - b.surface };
  const basinWater = { kind: 'pit', id: 'basinWater', x: b.x, y: b.line, w: b.w, h: b.floor - b.line };
  const lid = { kind: 'ice', id: 'lid', x: l.x, y: b.floor - 1, w: l.w, h: 1 };
  const wheel1 = { kind: 'wheel', id: 'wheel1', cx: 44 * TILE, cy: 40 * TILE, r: 22, zone: { x: l.x, y: 37, w: l.w, h: 7 }, need: 1300 };
  const door1 = { kind: 'bars', id: 'door1', flavour: 'door', from: 'wheel1', x: AT.far.x, y: b.floor - 2, w: AT.far.w, h: 2 };

  // Behind the door, a passage with a drain at its mouth for whatever the basin still holds, and at
  // its end the drop to the foot of the shaft: eighteen tiles, more than the twin burner climbs, so
  // the basin is left for good.
  const pa = AT.passage;
  cut(AT.far.x + AT.far.w, pa - 2, AT.drop.x - 1, pa - 1);
  drain(AT.far.x + AT.far.w, AT.far.x + AT.far.w + 1, pa);
  const d = AT.drop;
  const sh = AT.shaft;
  cut(d.x, pa - 2, d.x + d.w - 1, sh.foot - 1);
  // At the foot of the drop, a room off to the left with the shaft's valve on its far wall, out of
  // the way of the fall, so that the dry shaft is come to and tried before the valve is opened.
  cut(AT.foot.x, AT.foot.y, d.x - 1, sh.foot - 1);

  // Beat 4, the shaft. Three tiles wide and thirty-three tall, entered at its foot through a hatch
  // that holds water and lets the player through. Its left wall is glass where the drop runs beside
  // it, so it is seen dry on the way down. The valve by its foot lets the tank over it in: the
  // shaft floods to the line, and the player goes back in through the hatch and floats up it to the
  // ledge at its top. Near the top,
  // under the line, the window in its right wall into the chamber, which fills through it to the
  // same line: the way on is a dive through it, and the chamber's top, over the line, leads on.
  // Held straight up from the foot, the twin burner's climb stops forty pixels and more under the
  // window's sill, and nothing on the way is somewhere to stand.
  cut(sh.x, sh.top, sh.x + sh.w - 1, sh.foot - 1);
  fill(sh.x - 1, 32, sh.x - 1, sh.foot - 3, GLASS);
  fill(sh.x - 1, sh.foot - 2, sh.x - 1, sh.foot - 1, HATCH);
  // The ledge at the top, a nook in the left wall a tile over the line.
  cut(d.x, sh.top, sh.x - 1, AT.line - 2);
  const ch = AT.chamber;
  const w = AT.window;
  cut(sh.x + sh.w, w.y, sh.x + sh.w, w.y + w.h - 1);
  cut(ch.x, ch.top, ch.x + ch.w - 1, ch.floor - 1);
  cut(56, 6, 67, sh.top - 2);
  const feed = { kind: 'tank', id: 'feed', from: 'valve', ...tank(55, 6, 68, sh.top - 1, 66, 67) };
  const valve = { kind: 'valve', id: 'valve', x: AT.foot.x * TILE + 2, y: AT.foot.y * TILE + 2, w: 16, h: 16 };
  const flood = { kind: 'pit', id: 'flood', x: sh.x, y: AT.line, w: ch.x + ch.w - sh.x, h: sh.foot - AT.line };

  // Beat 5, the deep. Out of the chamber's top, the high corridor runs over the deep and on, and
  // drops at its far end into the room over the deep: the walk round. Or the ice in its floor over
  // the deep is burnt through standing, and the player drops straight in: the route for the quick.
  const hi = AT.high;
  cut(ch.x + ch.w, hi - 3, 106, hi - 1);
  const q = AT.quick;
  cut(q.x, hi, q.x + q.w - 1, hi + q.h - 1);
  cut(103, hi, 106, hi + 1);
  const dp = AT.deep;
  cut(dp.x, hi + 2, 106, AT.rim - 1);
  // The deep itself: six tiles across, and its floor twenty-seven tiles under its rim. Water this
  // deep is pressed denser at its bottom (two particles a cell at the top, three and more twenty
  // tiles down, on the real liquid), so laid to the rim it stands nine tiles under it, at `surface`,
  // eighteen tiles over the floor; every depth here is from there, as it was measured on the GPU.
  // Down its left side two overhangs stand out three tiles, one under the other, with three tiles of
  // open water beside them to come up by. They were cut when a dive from the surface stopped some 38
  // pixels over the floor, and the way down was a dive in under each in turn. Now one dive held from
  // the surface goes down the open water and in under the second to the lid on the floor (144 pixels
  // for the feet, measured on the GPU), with about a quarter of the tank still to burn it with, and
  // the overhangs are places to rest on the way, no longer the only way down. Off the bottom of its
  // left side, under the second overhang, the sunken chamber with the golden gem.
  cut(dp.x, AT.rim, dp.x + dp.w - 1, dp.floor - 1);
  for (const y of AT.ledges) fill(dp.x, y, dp.x + 2, y, ROCK);
  const sunk = AT.sunk;
  cut(sunk.x, sunk.y, dp.x - 1, dp.floor - 1);
  fill(dp.x - 1, dp.floor - 1, dp.x - 1, dp.floor - 1, ROCK);
  const l2 = AT.lid2;
  cut(l2.x, dp.floor, l2.x + l2.w - 1, dp.floor);
  fill(l2.x, dp.floor + 1, l2.x + l2.w - 1, dp.floor + 1, GRATE);
  cut(85, dp.floor + 2, 95, 59);
  drain(92, 93, 60);
  // The door to the exit, in the deep's right wall on its floor, and the exit room behind it, with
  // a drain at its door for what the deep still holds when it opens.
  cut(dp.x + dp.w, dp.floor - 2, dp.x + dp.w + 1, dp.floor - 1);
  cut(dp.x + dp.w + 2, dp.floor - 8, 110, dp.floor - 1);
  drain(dp.x + dp.w + 2, dp.x + dp.w + 3, dp.floor);
  const [l1, l3] = AT.ledges;
  const deep = [
    { kind: 'pool', id: 'deepOpen', x: dp.x + 3, y: AT.rim, w: dp.w - 3, h: dp.floor - AT.rim },
    { kind: 'pool', id: 'deepTop', x: dp.x, y: AT.rim, w: 3, h: l1 - AT.rim },
    { kind: 'pool', id: 'deepMid', x: dp.x, y: l1 + 1, w: 3, h: l3 - l1 - 1 },
    { kind: 'pool', id: 'deepLow', x: dp.x, y: l3 + 1, w: 3, h: dp.floor - l3 - 1 },
    { kind: 'pool', id: 'deepSunk', x: sunk.x, y: sunk.y, w: dp.x - 1 - sunk.x, h: dp.floor - sunk.y },
  ];
  const deepWater = { kind: 'pit', id: 'deepWater', x: sunk.x, y: dp.surface, w: dp.x + dp.w - sunk.x, h: dp.floor - dp.surface };
  const quickIce = { kind: 'ice', id: 'quick', x: q.x, y: hi, w: q.w, h: q.h };
  const lid2 = { kind: 'ice', id: 'lid2', x: l2.x, y: dp.floor, w: l2.w, h: 1 };
  const wheel2 = { kind: 'wheel', id: 'wheel2', cx: 90 * TILE, cy: 55 * TILE, r: 22, zone: { x: l2.x, y: 52, w: l2.w, h: 7 }, need: 3500 };
  const door2 = { kind: 'bars', id: 'door2', flavour: 'door', from: 'wheel2', x: dp.x + dp.w, y: dp.floor - 2, w: 2, h: 2 };
  const exit = { kind: 'exit', id: 'exit', x: 106 * TILE, y: dp.floor * TILE - 40, w: 24, h: 40 };

  const slab = { kind: 'ice', id: 'slab', ...AT.slab };

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    // In the start room, high in its far corner.
    [22 * TILE, 6 * TILE, 0],
    // The bait on the cistern's floor, and the one seen under the wall beyond it.
    [(AT.sump + 1.5) * TILE, (c.floor + 2) * TILE - 6, 0],
    [26.5 * TILE, c.floor * TILE - 6, 0],
    // Over the corridor to the basin, and on the basin's floor beside the lid.
    [34 * TILE, 19 * TILE, 0],
    [40 * TILE, b.floor * TILE - 6, 0],
    // In the passage behind the door, seen through its bars.
    [56 * TILE, pa * TILE - 6, 3],
    // At the foot of the shaft, and on the ledge at its top.
    [63 * TILE, sh.foot * TILE - 6, 3],
    [62.5 * TILE, (AT.line - 1) * TILE - 6, 4],
    // In the high corridor, over the ice.
    [83 * TILE, (hi - 1) * TILE, 4],
    // Under the first overhang, where a dive comes to rest.
    [89.5 * TILE, (AT.ledges[0] + 1) * TILE + 7, 4],
    // The golden gem, on the floor of the sunken chamber.
    [85 * TILE, dp.floor * TILE - 6, 4, true],
    // In the exit room.
    [101 * TILE, dp.floor * TILE - 6, 8],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const sprouts = [
    // By the first wheel's drain, where the basin's water runs.
    [41.5 * TILE, 46 * TILE],
    // On the chamber's floor, under the water once the shaft is flooded.
    [74 * TILE, ch.floor * TILE],
    // By the last wheel's drain, where the deep's water runs.
    [86.5 * TILE, 60 * TILE],
  ].map(([x, ground], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y: ground - T.sproutH / 2 }));

  const parts = [
    cisternL,
    cisternR,
    basin,
    ...deep,
    valve,
    feed,
    slab,
    lid,
    quickIce,
    lid2,
    cistern,
    basinWater,
    flood,
    deepWater,
    wheel1,
    door1,
    wheel2,
    door2,
    ...gems.map(({ stage, ...m }) => m),
    ...sprouts,
    exit,
    ...lamps(),
    ...murals(),
  ];
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 6 * TILE, y: AT.floor * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    // Open to the sky (`src/places.js`): only the last room, so the way out of the flooded
    // works is the way out into daylight.
    sky: [{ x: 99, y: 42, w: 15, h: 6 }],
  };
}

// The wall picture of the down burn, over the slab, where the player stands to read it. It beckons
// until the slab is burnt into. And the dive, on the cistern's wall beside the hole the slab leaves,
// between it and the wall that comes down into the water, a tile over the line the water stands at
// (clear of its foam) and under the lamp there: where the player floats after the drop. It beckons
// until the bait in the sump is taken, which only a dive gets.
function murals() {
  return [
    { kind: 'mural', id: 'mural-down', x: (AT.slab.x + AT.slab.w / 2) * TILE - 23, y: AT.floor * TILE - 34 - 22, show: 'down', until: 'slab' },
    { kind: 'mural', id: 'mural-dive', x: AT.wall.x * TILE - 46 - 1, y: AT.cistern.line * TILE - 34 - 8, show: 'dive', until: 'gem2' },
  ];
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'melt', id: 'slab', say: 'ICE' },
  { event: 'doorOpen', id: 'door1', say: 'PLUG' },
  { event: 'valve', id: 'valve', say: 'SHAFT' },
  { event: 'melt', id: 'lid2', say: 'LID' },
  { event: 'doorOpen', id: 'door2', say: 'DEEP' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says
// from the builder's own clean run: tools/plays/four.mjs on the GPU at real speed, 2026-11-14, three
// runs in a row reached the exit at 69.8, 70.5 and 70.1 seconds with every gem and every bloom, the
// golden gem among them; gold a little under that, silver half as long again and bronze twice. That
// run is moved between the beats rather than flown, and waits on its checks: no person has played
// against these. Run again the same way on 2026-11-15 once a dive lasted twice as long, the lid now
// dived for from the surface: 70.2, 70.3 and 70.1 seconds, so the route's time has not moved and the
// medals stand.
const MEDALS = [
  { name: 'gold', time: 65 },
  { name: 'silver', time: 105 },
  { name: 'bronze', time: 140 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const cisternFar = { say: 'the far side of the cistern wall', rest: box(AT.wall.x + AT.wall.w, AT.slab.y + AT.slab.h, AT.cistern.x1 + 1, AT.cistern.floor) };
  const basinRoom = { say: 'the corridor to the basin', rest: box(AT.cistern.x1 + 1, 16, AT.basin.x, AT.corridor) };
  const pastDoor1 = { say: 'past the basin door', past: (AT.far.x + AT.far.w) * TILE + 4 };
  const due = (n) => gems.filter((m) => m.stage <= n).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const WATER = ['cistern', 'basinWater', 'deepWater'];
  // Afloat in the cistern, where the step down lands; on the basin's rim; on the grate under the lid.
  const afloat = { x: (AT.slab.x + 1) * TILE, y: AT.cistern.line * TILE - 4 };
  const rim = { x: (AT.basin.x - 3) * TILE, y: AT.corridor * TILE - T.playerH };
  const grate = { x: (AT.lid.x + 1) * TILE, y: AT.basin.floor * TILE - T.playerH };
  const sh = AT.shaft;
  const shaftFoot = { say: 'the foot of the shaft', rest: box(sh.x, sh.foot - 1, sh.x + sh.w, sh.foot) };
  const ledge = { say: 'the ledge at the top of the shaft', rest: box(AT.drop.x, sh.top, sh.x, AT.line - 1) };
  const chamber = { say: 'the chamber beside the shaft', rest: box(AT.chamber.x, AT.chamber.top, AT.chamber.x + AT.chamber.w, AT.chamber.floor) };
  const DRAINED = ['cistern', 'deepWater', 'lid', 'wheel1'];
  const FLOODED = [...DRAINED, 'valve', 'flood'];
  // At the foot of the drop, by the hatch; the high corridor, and the room over the deep.
  const foot = { x: (AT.drop.x + 1) * TILE, y: sh.foot * TILE - T.playerH };
  const highCorridor = { say: 'the high corridor', rest: box(AT.chamber.x + AT.chamber.w, AT.high - 3, 103, AT.high) };
  const deepRoom = { say: 'the surface of the deep', rest: box(AT.deep.x, AT.deep.surface - 2, AT.deep.x + AT.deep.w, AT.deep.surface + 2) };
  const overDeep = { say: 'the floor of the room over the deep', rest: box(AT.deep.x + AT.deep.w, AT.rim - 2, 107, AT.rim) };
  const pastDoor2 = { say: 'the exit room, past the last door', rest: box(AT.deep.x + AT.deep.w + 2, 36, 111, AT.deep.floor) };
  // On the ice in the high corridor's floor; afloat on the deep; on its floor once it has run out.
  const onIce = { x: (AT.quick.x + 1.5) * TILE, y: AT.high * TILE - T.playerH };
  const surface = { x: 92 * TILE, y: AT.deep.surface * TILE - 4 };
  const deepFloor = { x: 92 * TILE, y: AT.deep.floor * TILE - T.playerH };
  const EMPTIED = [...FLOODED.filter((id) => id !== 'deepWater'), 'lid2'];
  // The gems first reachable at a stage: from the foot of the drop, what is behind is not gone back for.
  const at = (n) => gems.filter((m) => m.stage === n).map((m) => m.id);
  return [
    // Beat 1: the slab is the only way on, and it leads into the cistern. Beat 2 asks nothing to be
    // worked, so from the start the far side of the wall is reached too, by a dive under it.
    { name: 'start', hint: [], worked: WATER, reach: [cisternFar, basinRoom, ...due(0)], not: [pastDoor1, 'valve', ...later(2)] },
    // Beat 2, searched from where the step down lands: the bait and the far side are dived for.
    { name: 'the first dive', worked: WATER, from: afloat, reach: [cisternFar, basinRoom, 'gem2', 'gem3'], not: [pastDoor1, 'valve'] },
    // Beat 3, searched from the basin's rim with the basin full: the lid is dived to and burnt open
    // under the water (its `out` rises), and nothing past the door is got to while it is shut.
    { name: 'the plug', worked: WATER, from: rim, reach: ['lid', 'gem5'], not: [pastDoor1, 'valve', ...later(2)] },
    // The basin run down through the wheel and the door open: on to the foot of the shaft, and not up it.
    { name: 'the basin drained, the door open', hint: [{ id: 'lid', share: 0.25 }, { id: 'wheel1' }], worked: DRAINED, from: grate, reach: [pastDoor1, shaftFoot, 'valve', 'gem6', 'gem7'], not: [ledge, chamber, ...later(3)] },
    // Beat 4, the shaft flooded from the valve: up it to the ledge, through the window into the
    // chamber, and on to the deep; but not past the last door while the deep is full.
    { name: 'the shaft flooded', hint: [{ id: 'valve' }, { id: 'flood', share: 0.25 }], worked: FLOODED, from: foot, reach: [ledge, chamber, highCorridor, deepRoom, 'lid2', ...at(4)], not: [pastDoor2, 'exit', ...later(4)] },
    // The route for the quick: from on the ice in the high corridor's floor, the deep is reached (a
    // burn down through it drops straight in; the walk round goes on to the corridor's end and back).
    { name: 'the route for the quick', aside: true, worked: FLOODED, from: onIce, reach: [deepRoom], not: [pastDoor2] },
    // Beat 5, the deep, searched from afloat on it, full: under the overhangs and the lid burnt, the
    // golden gem got; and never past the last door. Nowhere in it, under an overhang or in the sunken
    // chamber, is anywhere to be stuck.
    { name: 'the deep', worked: FLOODED, from: surface, reach: ['lid2', 'gem10', 'gem11', deepRoom], not: [pastDoor2, 'exit'] },
    // The lid burnt and the deep run out through the last wheel, the door not yet open: from its
    // floor, up its side by the overhangs, and not out.
    { name: 'the deep drained', hint: [{ id: 'lid2', share: 0.25 }], worked: EMPTIED, from: deepFloor, reach: [overDeep, highCorridor], not: [pastDoor2, 'exit'] },
    // And the door open: out to the exit.
    { name: 'the last door open', worked: [...EMPTIED, 'wheel2'], from: deepFloor, reach: [pastDoor2, 'exit', ...at(8)], not: [] },
  ];
}

// The wall lamps, in tiles, each lit in the middle of its tile.
function lamps() {
  const at = [
    [7, 6],
    [21, 9],
    [14, 19],
    [26, 31],
    [20, 19],
    [33, 18],
    [44, 18],
    [45, 38],
    [55, 29],
    [62, 40],
    [63, 22],
    [67, 46],
    [72, 14],
    [73, 26],
    [80, 11],
    [96, 11],
    [92, 18],
    [92, 36],
    [85, 46],
    [100, 18],
    [104, 44],
    [91, 57],
  ];
  return at.map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));
}

export default { id: 'four', name: 'Undertow', build };
