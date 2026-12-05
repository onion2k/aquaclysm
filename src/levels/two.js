// Level two, Coldstore: ice that the jetpack's flame melts, and two improvements found on the
// way, the twin burner and the magnet. It assumes nothing: the player arrives with the plain pack.
// Content only, as level one is: its tiles, its parts in the order the game steps them, and the
// `stages` that tools/reach.mjs proves. The cave is cut out of solid rock, room by room, so that
// every wall is where a room's edge is said to be and nothing is left open by accident.
//
// The way through, in the order the plan gives its five beats (plans/levels.md):
//
//   1. thin ice     the start room's floor is ice over a drop, with a gem under it in plain sight
//   2. the store    a tank frozen solid over two grates: one into a bucket on the gate, one the
//                   long way round to a drain
//   3. twin burner  behind that gate, at the foot of a chimney too tall for the plain pack
//   4. the magnet   at the top of the chimney, at the mouth of a hall hung with gems
//   5. the fall     a waterfall frozen where it stands, the dam of a reservoir; melted from the
//                   top, it lets the water down through a wheel, and the wheel opens the door
import { sheet, maskOf, TILE, ROCK, METAL, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// Where everything is, in tiles, said once: the walls are cut from these and the parts placed by
// them, so that a beat moved is moved whole.
const AT = {
  // The start room's floor, and the ice let into it over the drop.
  floor: 22,
  thin: { x: 16, y: 22, w: 8, h: 2 },
  // Room B, under the start room: its floor, and the dip by the sprout the meltwater runs to.
  under: 36,
  // The frozen store: its walls, the ice in it and the two grates in its floor.
  store: { x: 44, y: 32, x1: 75, ice: 36, floor: 38 },
  near: { x: 45, w: 12 },
  far: { x: 59, w: 16 },
  // The room under the store, where the bucket hangs, and its floor.
  low: 56,
  // The gate's niche and the chimney's foot, side by side, and the hall floor the chimney reaches.
  niche: { x: 82, y: 46, w: 5, h: 4 },
  chimney: { x: 88, w: 6 },
  hall: 40,
  // The fall: the column of ice, and the reservoir it holds back.
  fall: { x: 148, y: 10, w: 2, h: 44 },
  pond: { x: 150, y: 13, w: 17, h: 7 },
  // The floor at the foot of the fall.
  foot: 54,
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(180, 64);
  // Carving: everything is rock until a room is cut out of it.
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);

  // Beat 1, thin ice. The start room is closed on every side: its only way on is down through the
  // ice let into its floor, so the first thing the flame is ever seen to do is melt that, and a
  // player cannot leave without learning it. Walking on the ice is safe, and hovering anywhere over
  // it opens it. The gem hangs under the ice, in plain sight from the floor beside it, to be the
  // reason to hover there; and the room is bare, so the ice is alone on the screen.
  cut(3, 9, 30, AT.floor - 1);
  cut(AT.thin.x, AT.thin.y, AT.thin.x + AT.thin.w - 1, AT.thin.y + AT.thin.h - 1);

  // Room B, under it. The player lands on a stretch of floor between a step on the left and a dip
  // on the right, so the meltwater that falls with them (the ice is wet) runs right, into the dip
  // where the first sprout stands. The drop is fourteen tiles, more than a tank lifts the plain
  // pack, so the start room is left for good; it holds nothing more.
  cut(3, 24, 39, AT.under - 1);
  fill(3, 33, 13, AT.under - 1, ROCK);
  cut(26, AT.under, 30, AT.under);

  // The way from room B to the store room, a step up at the far end.
  cut(40, 31, 40, AT.under - 1);

  // Beat 2, the frozen store. The store room is entered on a floor a tile over the top of the ice,
  // with a valve on the wall and a small tank over the store: the valve is the one thing here the
  // player already knows, and what it lets out lies on the ice and goes nowhere, which shows that
  // ice holds water before any is asked to. Melted through, the store lets its water and the
  // tank's go where it was melted: the near grate is over a gutter that runs back under room B
  // (the long way round, to the third sprout and a drain), the far one over the bucket that hauls
  // the gate. Water that drains comes back to the tank and the ice it came from and falls on the
  // store again, so a burn in the wrong place is never the end of it.
  // The tank stands over the far grate: before the store is melted its stream only lies on the
  // ice, and once that grate is open what it pours, and all that comes back to it, falls straight
  // through to the bucket, even if a hole over the near grate is draining the rest of the pond.
  //
  // Its numbers are the bucket's. The tank's water is most of what fills the bucket and the ice is
  // the door it goes through. The store is wide and the tank shallow so that the water lies on the
  // ice under ten pixels deep, too shallow to float in: a player afloat over the ice is lifted away
  // from it and their flame does not reach its bottom. The ice is two tiles deep, all of it in
  // reach of a flame from its top. Some of the pond stays lying on the ice that is left, so one
  // hole over the far grate lets through only what runs to it: on the real liquid about 900
  // particles, with the near grate already open and draining the rest (tools/plays/two.mjs). The
  // bucket wants 600 of its own, not the 1150 a bucket wants by default, so that the first hole
  // in the right place is the one that opens the gate, with room for a hole burnt at the far
  // grate's edge. All of the floor under the ice is grate but for the tile between the halves, so
  // that nothing melted lies on metal.
  cut(41, 20, 78, 34);
  const s = AT.store;
  fill(s.x, s.y, s.x, s.floor, METAL);
  fill(s.x1, s.y, s.x1, s.floor, METAL);
  cut(s.x + 1, s.y, s.x1 - 1, s.floor - 1);
  fill(s.x, s.floor, s.x1, s.floor, METAL);
  fill(AT.near.x, s.floor, AT.near.x + AT.near.w - 1, s.floor, GRATE);
  fill(AT.far.x, s.floor, AT.far.x + AT.far.w - 1, s.floor, GRATE);
  const feed = { kind: 'tank', id: 'feed', from: 'valve', ...tank(60, 23, 73, 27, 65, 68) };

  // The long way round: from under the near grate, a gutter falls in a stair back under room B to
  // the third sprout, lit, and a drain just past it. It is cut from the rock with no way in for the
  // player, and runs under room B's floor so that it is seen from there before it is ever watered.
  // Its floor is a stair from under the near end of the grate, open to the grate along its length,
  // then a pipe two tiles high, so that it reads as a gutter and not a room. Every step is two
  // tiles long, so that the water runs down it and does not lie anywhere flat: water lying still
  // is not lost, so it would never come back to the tank to be sent again.
  for (let k = 0; k < 12; k++) cut(55 - 2 * k, k < 6 ? s.floor + 1 : s.floor + 1 + k, 56 - 2 * k, s.floor + 2 + k);
  cut(26, 50, 32, 52);
  drain(26, 29, 53);

  // The room under the store, where the bucket hangs under the far grate. It is entered by a gap
  // beside the store, and left the same way by three ledges on its right wall; the beam the bucket
  // hangs from runs under the store's floor, across open air, to the gate.
  cut(59, s.floor + 1, 79, AT.low - 1);
  cut(s.x1 + 1, 35, 78, s.floor);
  fill(78, s.floor, 78, s.floor, ROCK);
  fill(76, 46, 78, 46, ROCK);
  fill(73, 49, 76, 49, ROCK);
  drain(75, 77, AT.low);
  // A hopper under the far grate gathers what falls through all of it into the bucket's mouth, so
  // the whole far half of the store is the bucket's. Its sides step in a tile a row, so that no
  // step is wide enough for water to lie on; its right side starts a row down, under the beam the
  // bucket hangs from.
  for (let k = 0; k < 5; k++) fill(59, s.floor + 1 + k, 59 + k, s.floor + 1 + k, METAL);
  for (let k = 1; k < 5; k++) fill(74 - k, s.floor + 1 + k, 74, s.floor + 1 + k, METAL);

  // Beat 3, the twin burner. Its plinth is in a niche behind the gate, and beside the niche is the
  // foot of the chimney, which is reached under the niche's floor while the gate is still shut: so
  // the player can stand at the foot, try the chimney with the plain pack, and fail, with the twin
  // burner in sight through the bars. The chimney is sixteen tiles from its foot to the hall floor.
  // A tank of the plain pack burnt with the jet held lifts the player ten and a half tiles, 85
  // pixels, and holding is the best way up there is: letting go mid-climb cuts the climb, so no
  // tapping rises higher (tools/jet.mjs). Sixteen tiles, 128 pixels, leaves the plain pack's held
  // climb more than five tiles short of the hall floor. The twin burner held lifts 158, so its
  // climb straight up the middle comes nearly four tiles over the floor and the player has room
  // to drift onto it. Nothing the plain pack can stand on is near the chimney: that is what the
  // proof holds.
  const n = AT.niche;
  cut(n.x - 2, n.y, n.x + n.w - 1, n.y + n.h - 1);
  cut(80, 52, 87, AT.low - 1);
  cut(AT.chimney.x, AT.hall, AT.chimney.x + AT.chimney.w - 1, AT.low - 1);

  // Beat 4, the magnet, on the hall floor at the chimney's mouth, and the hall beyond it hung with a
  // loose cloud of gems, most of them within the magnet's reach of a player walking the floor.
  cut(81, 18, 131, AT.hall - 1);
  // A shelf partway up the hall, the step to a chamber over it where the golden gem is kept.
  fill(98, 27, 102, 27, ROCK);
  cut(101, 8, 120, 16);
  cut(101, 17, 104, 17);
  // The golden gem, under a lid of ice in a basin of water. Melting the lid lets nothing out (the
  // ice is dry and the basin's rim is over its water), so the way out is never flooded; the
  // player drops into the water, floats, and the gem is at the surface under where the lid was.
  fill(108, 12, 108, 16, ROCK);
  fill(115, 12, 115, 16, ROCK);
  const basin = { kind: 'pool', id: 'basin', x: 109, y: 13, w: 6, h: 4 };
  const lid = { kind: 'ice', id: 'lid', x: 109, y: 12, w: 6, h: 1 };

  // Beat 5, the frozen fall. A column of wet ice two tiles wide stands from the chamber's floor to
  // above the reservoir's water, and is the reservoir's wall: melted from the top, it lets the water
  // over a little at a time, and the lower it is melted the more comes, down its face, through the
  // wheel at its foot and into a drain, from which it comes back to the reservoir and comes down
  // again. It is two tiles wide so that the flame takes all of its width and its water runs off and
  // does not stand in the hole. A wall stands a tile from its face from the reservoir's surface
  // down, so that what spills over is led down onto the wheel and not thrown across the chamber.
  // Three ledges climb the chamber towards it, where to land and refuel on the way up, clear of
  // the water's fall. The reservoir is laid three tiles under the top of the ice, so that it
  // stays where it is laid until the ice is melted down to it.
  cut(132, 4, 147, AT.foot - 1);
  const f = AT.fall;
  cut(f.x, 5, AT.pond.x + AT.pond.w - 1, f.y - 1);
  cut(f.x, f.y, f.x + f.w - 1, f.y + f.h - 1);
  cut(AT.pond.x, f.y, AT.pond.x + AT.pond.w - 1, AT.pond.y + AT.pond.h - 1);
  fill(133, 33, 137, 33, ROCK);
  fill(136, 25, 140, 25, ROCK);
  fill(140, 18, 143, 18, ROCK);
  fill(145, AT.pond.y, 145, 44, ROCK);
  drain(140, 142, AT.foot);
  const fall = { kind: 'ice', id: 'fall', ...f, wet: true };
  const pond = { kind: 'pool', id: 'pond', ...AT.pond };

  // The way out, under the hall, behind the door the wheel winds open.
  cut(120, 47, 131, AT.foot - 1);

  const thin = { kind: 'ice', id: 'thin', ...AT.thin, wet: true };
  const store = { kind: 'ice', id: 'store', x: s.x + 1, y: s.ice, w: s.x1 - s.x - 1, h: s.floor - s.ice, wet: true };
  const valve = { kind: 'valve', id: 'valve', x: 42 * TILE, y: 26 * TILE, w: 16, h: 16 };
  // The bucket hangs under the far grate, and its rope runs along the beam to the gate in the
  // niche's mouth, to its right, as a bucket's rope must.
  const bucket = { kind: 'bucket', id: 'bucket', x: 63, y: 44, w: 8, h: 8, drop: 3 * TILE, need: 600 };
  const gate = { kind: 'bars', id: 'gate', flavour: 'gate', from: 'bucket', x: n.x - 2, y: n.y, w: 2, h: n.h };
  // The climb it is for: the chimney, from its foot to the hall floor (tools/lint.mjs holds it).
  const twin = { kind: 'upgrade', id: 'twin', gift: 'twin', x: (n.x + 2.5) * TILE, y: (n.y + n.h) * TILE - 14, carries: { from: AT.low, to: AT.hall } };
  const magnet = { kind: 'upgrade', id: 'magnet', gift: 'magnet', x: 96 * TILE, y: AT.hall * TILE - 14 };
  // The wheel wants 2000 particles through it, half what a wheel wants by default: the fall cut a
  // little way down lets the reservoir over at about 140 a second, so the door is open some twenty
  // seconds after the first water reaches the wheel, and a player burning on is not kept waiting.
  const wheel = { kind: 'wheel', id: 'wheel', cx: 145.5 * TILE, cy: 49 * TILE, r: 22, zone: { x: 144, y: 45, w: 4, h: 9 }, need: 2000 };
  const door = { kind: 'bars', id: 'door', flavour: 'door', from: 'wheel', x: 130, y: 47, w: 2, h: 7 };
  const exit = { kind: 'exit', id: 'exit', x: 121 * TILE, y: AT.foot * TILE - 40, w: 24, h: 40 };

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    // Under the thin ice, the bait; then two in room B, one on the step and one by the way on.
    [20 * TILE, 25 * TILE, 0],
    [6 * TILE, 30 * TILE, 0],
    [36 * TILE, 27 * TILE, 0],
    // Over the frozen store, and beside the bucket, in the light of its lamp.
    [56 * TILE, 30 * TILE, 0],
    [61 * TILE, 51 * TILE, 0],
    // At the chimney's foot, to be taken while finding the chimney too tall.
    [90.5 * TILE, 53 * TILE, 0],
    // In the niche by the twin burner, seen through the gate; and just over the chimney's mouth,
    // in sight from its foot and out of the plain pack's reach however it is flown: the chimney
    // said as a gem.
    [82.5 * TILE, 49 * TILE, 1],
    [91 * TILE, 37 * TILE, 2],
    // The hall's cloud, for the magnet: hung just over the head of a player walking the floor, out
    // of their touch and in the magnet's reach, all but the one that wants a hop.
    [100 * TILE, 36 * TILE, 2],
    [105 * TILE, 35 * TILE, 2],
    [110 * TILE, 36.5 * TILE, 2],
    [116 * TILE, 32.5 * TILE, 2],
    [123 * TILE, 35.5 * TILE, 2],
    // The golden gem, at the surface of the basin under its lid.
    [111.5 * TILE, 13 * TILE + 3, 2, true],
    // By the top ledge of the fall.
    [141.5 * TILE, 15.5 * TILE, 2],
    // Behind the door, on the way to the exit.
    [126 * TILE, 52 * TILE, 4],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const sprouts = [
    // In the dip in room B, where the thin ice's water runs.
    [28.5 * TILE, (AT.under + 1) * TILE],
    // At the foot of the fall, under the wheel, where its water lands and runs to the drain.
    [144.5 * TILE, AT.foot * TILE],
    // At the end of the long way round, under room B: only water melted through the near grate comes here.
    [31.5 * TILE, 53 * TILE],
  ].map(([x, ground], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y: ground - T.sproutH / 2 }));

  const parts = [
    valve,
    feed,
    thin,
    store,
    lid,
    basin,
    fall,
    pond,
    bucket,
    gate,
    twin,
    magnet,
    wheel,
    door,
    ...gems.map(({ stage, ...m }) => m),
    ...sprouts,
    exit,
    ...lamps(),
  ];
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 5 * TILE, y: AT.floor * TILE - T.playerH },
    parts,
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    // Open to the sky (`src/places.js`): the start room, and the reservoir over the hall's far
    // end. The store, the chimney and the hall between them are the cave, lit by their lamps.
    sky: [
      { x: 3, y: 9, w: 28, h: 13 },
      { x: 132, y: 4, w: 35, h: 14 },
    ],
  };
}

// Where a run is split, at each of the level's mechanisms in the order it meets them: the first
// melt of the thin ice, the gate, each gift, the door, and the exit.
const SPLITS = [
  { event: 'melt', id: 'thin', say: 'ICE' },
  { event: 'gateOpen', id: 'gate', say: 'GATE' },
  { event: 'upgrade', id: 'twin', say: 'TWIN' },
  { event: 'upgrade', id: 'magnet', say: 'MAGNET' },
  { event: 'doorOpen', id: 'door', say: 'DOOR' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says
// from the builder's own clean run: tools/plays/two.mjs on the GPU, 2026-11-13, once the chimney was
// cut down and the bucket and the wheel given needs of their own, reached the exit at 73.4 s with
// every mechanism worked (four runs of it took 73.4 to 75.7 s: one hole fills the bucket and the
// wheel winds in sixteen seconds or so, so the clock no longer waits on chance), gold a little
// under that, silver half as long again and bronze twice. That run is moved between the beats
// rather than flown, and also waits on its checks and takes in the golden gem, the long way round
// and the route for the quick: no person has played against these. Since slivers of ice crumble
// (2026-11-14) the fall burns through in under four seconds and the same run takes 68: the medals
// are set from that.
const MEDALS = [
  { name: 'gold', time: 65 },
  { name: 'silver', time: 100 },
  { name: 'bronze', time: 135 },
];

// What tools/reach.mjs proves, stage by stage, as level one's stages say. The level is proved in
// two halves around the twin burner: with the plain pack until the gate opens, and from there
// holding the twin burner, as a player does once they have taken it from its plinth. Ice the flame
// can get to is melted by the search itself as it flies, so the thin ice and the lid need no
// stage: the store and the fall are named as worked where a beat waits on what their water does.
function stages(gems) {
  const half = T.playerW / 2;
  const hall = { say: 'the hall over the chimney', rest: [81 * TILE, -Infinity, 132 * TILE, AT.hall * TILE] };
  const foot = { say: 'the foot of the chimney', rest: [AT.chimney.x * TILE, (AT.low - 1) * TILE, (AT.chimney.x + AT.chimney.w) * TILE, AT.low * TILE] };
  const top = { say: 'the top of the frozen fall', rest: [AT.fall.x * TILE - half, -Infinity, (AT.fall.x + AT.fall.w) * TILE + half, AT.fall.y * TILE + 1] };
  const pastDoor = { say: 'past the door', rest: [120 * TILE, (AT.foot - 7) * TILE, 130 * TILE, AT.foot * TILE] };

  // A player holding the twin burner has come by the store room, so the second half is searched
  // from its door. It is not searched from the start: the start room is where the plain pack is.
  const door = { x: 42 * TILE, y: 35 * TILE - T.playerH };
  // The middle of the fall's three ledges, where the route for the quick sets off from.
  const ledge = { x: 138 * TILE, y: 25 * TILE - T.playerH };
  const GATE = ['store', 'bucket'];
  const DOOR = [...GATE, 'fall', 'wheel'];
  const due = (n) => gems.filter((m) => m.stage <= n).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  return [
    { name: 'start', worked: [], reach: ['valve', foot, ...due(0)], not: ['twin', hall, pastDoor, ...later(0)] },
    // With the plain pack: the twin burner is reached, and nothing that it alone opens is asked
    // for either way. The search keeps one resting place for each spot, whatever is held there,
    // so what it finds past the plinth depends on whether it stood at the chimney's foot before or
    // after it took the gift: that is the next stage's to prove, holding it.
    { name: 'gate open', hint: [{ id: 'store', share: 0.05 }, { id: 'bucket' }], worked: GATE, reach: ['twin', ...due(1)], not: [pastDoor, 'exit', ...later(3)] },
    { name: 'the twin burner held', worked: GATE, holds: ['twin'], from: door, reach: ['magnet', hall, top, ...due(2)], not: [pastDoor, 'exit', ...later(2)] },
    { name: 'the magnet held', worked: GATE, holds: ['twin', 'magnet'], from: door, reach: [hall, top, ...due(3)], not: [pastDoor, 'exit', ...later(3)] },
    { name: 'the fall melted, the door open', hint: [{ id: 'fall', share: 0.1 }, { id: 'wheel' }], worked: DOOR, holds: ['twin', 'magnet'], from: door, reach: [pastDoor, 'exit', ...due(4)], not: [] },
    // The route for the quick: from the middle ledge of the fall its top is reached, and nothing
    // the door keeps is. The search cannot tell one flight from two, so that the top ledge is not
    // needed on the way is shown by tools/plays/two.mjs, which flies it in one.
    { name: 'the route for the quick', aside: true, worked: GATE, holds: ['twin', 'magnet'], from: ledge, reach: [top], not: [pastDoor] },
  ];
}

// The wall lamps, in tiles, each lit in the middle of its tile. The picture is dark where no light
// falls, so they are put where the way on has to be read: over the thin ice, at the drop, along the
// store, by the gap down, at the chimney's foot and mouth, down the hall, up the fall, and at the
// door; and one in the gutter, so the third sprout is seen from room B above it.
function lamps() {
  const at = [
    [8, 14],
    [20, 13],
    [27, 15],
    [8, 27],
    [33, 29],
    [30, 50],
    [44, 23],
    [58, 22],
    [74, 30],
    [158, 8],
    [60, 47],
    [91, 49],
    [86, 36],
    [104, 33],
    [117, 27],
    [128, 33],
    [111, 9],
    [135, 29],
    [139, 21],
    [143, 12],
    [137, 48],
    [124, 49],
  ];
  return at.map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));
}

export default { id: 'two', name: 'Coldstore', build };
