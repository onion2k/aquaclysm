// Level eleven, Glacier: ice, in a tall level that goes down (64 tiles across and 180 down, as six and eight are). A terrace in the sun over a
// frozen works, and almost no machinery: the way down each room is cut by the player, with the flame. It assumes the twin burner and the magnet;
// the ember is found in the second room, on a plinth, and is not assumed. The player holds two blocks.
//
//   1. met alone     the terrace's floor is dry ice, four tiles thick, over the second room: the wall shows the down burn, and the player
//                    stands on it and burns through
//   2. the gift      the ember, on a plinth in the chamber they drop into; and its first use, safe and alone: the only way on is a plug
//                    of dry ice in a corridor roofed with rock, which no flame from above can reach
//   3. meltwater     a store of ice with water frozen in it fills a bowl in the chamber's floor, over a shaft that ends in a gap in a slab.
//                    Burnt open, its water falls down the gap and is lost to a drain; a block set in the gap sends it along a tunnel to a hole
//                    over a bucket with a small need, which opens the gate. Water lost comes back as rain over the store
//   4. frozen dyes   a store of yellow and a store of water, each frozen, a wheel that wants green between: the water store is burnt open
//                    over the wheel, the yellow comes along a roofed run with a plug of dry ice in its mouth, which the ember cuts from the
//                    wheel's side, and what falls through the wheel is green: it winds the door
//   5. ice as weight a pair of scales: a slab of ice in the left pan holds it down, and water in the right pan is weighed against it, so the
//                    door that is the scales' needle stands half shut. Burnt, the slab's water leaks from the pan and the needle lifts. Off the
//                    chamber, behind a plug of ice in a corridor that ends in what looks like rock, is a false wall and the golden gem.
//                    The exit is at the foot
//
// Where it is not what plans/eleven-to-fifteen.md drew, and why:
//   - Room three is not a store over two chutes: it is one store over one shaft, and a block chooses between the drain (the gap, left open) and the bucket
//     (the gap plugged, the water run along the tunnel). That is the gutter of levels six and eight, which the lab had already measured; a store over two
//     chutes needs a weir to keep the wrong one from taking half, and a finite store cannot fill one (below). Two blocks are held and one gap is planned:
//     the second is the spare a player takes back and sets again.
//   - The stores are free-standing columns (below), not a store filling a vessel, in rooms three and four.
//   - Room four's pit has two steps in it, and room five a shelf and a pillar: a plug is cut from a floor, and a player must be able to come back up.
//   - The ice's picture is drawn in a dye's colour where a dye is frozen in it (`tinted` in src/pictures/ice.js), a picture and no rule: it was blue.
//   - A mural of its own, `weight` (src/pictures/mural.js), for the scales weighed with ice; the others are the kit's (down, ember, plug, mix).
//   - One new rule, in the ice's lint: a plug for the ember has a floor to stand on at its foot (tools/lint/ember.js).
//
// What building it found, on the GPU at speed 4 on 2026-11-21 (other builders' plays on the same GPU), for the next level of ice:
//   - Yellow frozen into ice was seen blue, and thaws yellow: the water store alone, the yellow behind its plug alone, and the wheel that wants green
//     stood for 180 seconds in each (twenty starts); both, and it winds. A wheel fed by yellow that falls from the lip of a run at the wall of its pit saw
//     nothing: the rules' flood has it fall in the wall's own column, outside the zone. The run's floor goes two tiles on, a ledge, and the yellow falls over
//     the zone beside the water's chute.
//   - A store the player burns must melt whole. A store 12 wide laid wall to wall in a rock bowl, with a hole four tiles wide melted through it (192 of its 576
//     cells, which is what a burn's hole takes; the rest stands, in strips held by rock at one end, which are not slivers), gave a bucket of 220 different
//     water by when the block was set: set before the melt it filled in 5 s (384 particles), set 30 s after it nothing arrived in 60 s, with the tunnel's two weirs
//     and with none: the water that came back as rain lay as a film on the top of the ice and the 384 particles lay in a flat tunnel. The rain falls over the whole top
//     of the ice, wherever the hole is.
//   - A column four tiles wide in a bowl of six, air a tile each side and the shaft under its middle, is all slivers once holed: it goes in about a second
//     (1.0 to 1.4 s of burning) and its rain falls into the shaft. Set 30 s after the burn, the block sent the water to the bucket in 4.5 to 4.9 s, and the gate
//     opened with it (the four final plays). The same column over a roofed run to a wheel (room four) wound the wheel to 0.90 or 0.92 in 19.7 to 20.8 s from the plug beginning to go, where a
//     store eight wide had wound it only to 0.40 in 96 s.
//   - A weir wants more water than a finite store has. Two weirs three tiles high pile 256 and 512 particles before a drop passes (768 of the store's 1,152); with
//     them the late block sent nothing. With none, a store melted whole and the block short, the bucket read 0.10 of its need at 190 s (0.03 at 60 s): it creeps, and
//     180 seconds is the length it was asked to hold for.
//   - A plug is cut from a floor. With the ember and the jet feathered, walking in, a plug three tiles by two went in 6.1 s (both plugs on the GPU); a hover at the
//     plug of room five's corridor, twelve tiles over the chamber's floor, spent the tank (0.19 left at the mouth) before it had melted anything. The shelf stands at the
//     corridor's floor, two tiles wide since the left pan sweeps over what is east of it, and the pillar between the pans is four tiles tall: a climb of 96 pixels with seven
//     tiles across needed two tanks, and with the pillar it takes three seconds.
//   - A player's own jet melts ice they hover over: a flight to the top of a store (24 pixels over it) burnt it through, and a play lands beside a store and walks onto it.
//   - A pit twenty tiles under the chamber it is entered from is one way (a tank climbs 158 pixels, and 20 tiles is 160): two steps in it, four tiles and four more,
//     under the shaft. The way east to its door is flown over them.
//   - Ice weighs in a pan where the pan is. A slab of 8 tiles (256) at level in the left pan against a pool of 242 in the right, need 200: the tilt stood at 0.46 to 0.48
//     and the door at the same, for 180 seconds in three starts; burnt, the pan leaked and the door was open (0.9 and over) 6.7 to 8.8 s later, with the pans at 26 to 45 and 209 to 232.
//     The slab's water must not come back (`back: null`), or it falls into the pan again as rain and weighs.
//   - The proof of this level, five rooms and eight fields of ice (one to a room's plug, store or slab, each made whole), takes 10.4 s by the wall and 51 s of
//     processor on its worker threads (`node tools/reach.mjs --level eleven`).
//   - A gem past the exit's box is not taken: touching the exit ends the game, and a flight to a gem beyond it stopped at it.
import { sheet, maskOf, TILE, ROCK, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a shaft over a slab and of the tunnel beside it, as levels six and eight have them: the shaft the water falls down, a slab two tiles thick
// with a gap in it for a block, a tunnel along which the water is run when the gap is plugged, and the hole at its far end that it falls through. It
// has no weirs: a weir piles water four tiles deep before a drop passes, and the store here holds less than that.
const SHAFT = 6;
const RUN = 12;
const GUTTER = 4;

function gutter({ cut }, { x, t, run = RUN }) {
  const y = t + SHAFT;
  // The tunnel runs to the left, to a hole `run` tiles from the shaft: the bucket hangs under it, and the player who falls down the shaft with the
  // water comes out on its right, between the bucket and the gate, with nothing to fly over.
  const hole = x - run;
  cut(x, t, x + 1, y - 1);
  cut(hole, y - GUTTER, x - 1, y - 1);
  cut(x, y, x + 1, y + 1);
  cut(hole, y, hole + 1, y + 1);
  return { a: { x, y }, hole: { x: hole, y } };
}

export const AT = {
  // The terrace in the sun, and the dry ice that is its floor.
  ground: 18,
  floor1: { x: 24, y: 18, w: 12, h: 4 },
  // Room 2: the chamber under it, the corridor with its plug, and the shaft down at the corridor's end.
  c2: { x0: 4, x1: 43, y0: 22, y1: 33, floor: 34 },
  corridor: { x0: 44, x1: 57, y0: 32, y1: 33 },
  plug2: { x: 47, y: 32, w: 3, h: 2 },
  drop2: { x0: 54, x1: 57, y0: 34, y1: 39 },
  plinth: { x: 14 },
  // Room 3: the chamber, the store in a bowl in its floor, the shaft and gap under the bowl, the tunnel and the hole over the bucket, the
  // bucket's room, the gate and the passage to the dyes.
  c3: { x0: 4, x1: 59, y0: 40, y1: 44 },
  bowl3: { x: 38, y: 44, w: 6, h: 4 },
  store3: { x: 39, y: 44, w: 4, h: 4 },
  gap3: { x: 40, t: 48 },
  r3: { x0: 4, x1: 49, y0: 56, y1: 68, floor: 69 },
  bucket3: { x: 24, y: 57, w: 10, h: 8, drop: 3 * TILE, need: 220 },
  gate3: { x: 50, y: 57, w: 2, h: 8 },
  pass3: { x0: 52, x1: 59, y0: 57, y1: 71 },
  // Room 4: the chamber with the two stores in its floor, the yellow's chute and roofed run to a plug in the pit's wall, the water's chute over
  // the wheel, the pit with the wheel and its door, and the way down.
  c4: { x0: 4, x1: 59, y0: 72, y1: 79 },
  bowlY: { x: 7, y: 80, w: 6, h: 4 },
  storeY: { x: 8, y: 80, w: 4, h: 4 },
  bowlW: { x: 30, y: 80, w: 6, h: 4 },
  storeW: { x: 31, y: 80, w: 4, h: 4 },
  chuteY: { x0: 9, x1: 10, y0: 84, y1: 90 },
  run4: { x0: 9, x1: 28, y0: 91, y1: 92 },
  plugY: { x: 24, y: 91, w: 3, h: 2 },
  chuteW: { x0: 32, x1: 33, y0: 84, y1: 87 },
  enter4: { x0: 44, x1: 47, y0: 80, y1: 87 },
  pit4: { x0: 29, x1: 55, y0: 88, y1: 99, floor: 100 },
  wheel4: { cx: 33 * TILE, cy: 94 * TILE, r: 22, zone: { x: 30, y: 90, w: 6, h: 9 }, need: 450 },
  door4: { x: 56, y: 98, w: 2, h: 2 },
  // Room 5: the chamber, the scales with the slab in the left pan and water in the right, the door that is their needle, the way down to the
  // foot, and the false wall's corridor and nook.
  c5: { x0: 28, x1: 61, y0: 105, y1: 119, floor: 120 },
  scales5: { kind: 'scales', id: 'scales5', x: 43, y: 108, arm: 10, pan: { w: 4, h: 3 }, travel: 2, need: 200, leak: 'left', heavy: 'right' },
  slab5: { x: 31, y: 111, w: 4, h: 2 },
  pool5: { x: 51, y: 112, w: 4, h: 2 },
  door5: { x: 26, y: 118, w: 2, h: 2 },
  plug5: { x: 25, y: 106, w: 3, h: 2 },
  nook: { x: 8, y: 103, w: 13, h: 6 },
  // The foot.
  foot: { x0: 4, x1: 59, y0: 128, y1: 138, floor: 139 },
  exit: { x: 40 },
};

function build() {
  const { tiles, fill, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;

  // The terrace, open to the sky, its floor the first ice.
  cut(2, 2, 61, A.ground - 1);
  const f1 = A.floor1;
  cut(f1.x, f1.y, f1.x + f1.w - 1, f1.y + f1.h - 1);

  // Room 2: the chamber under the terrace, and the corridor on its floor at the east, roofed with rock all its length, with the plug of dry ice
  // across it and the shaft down at its far end.
  const c2 = A.c2;
  cut(c2.x0, c2.y0, c2.x1, c2.y1);
  const co = A.corridor;
  cut(co.x0, co.y0, co.x1, co.y1);
  cut(A.drop2.x0, A.drop2.y0, A.drop2.x1, A.drop2.y1);

  // Room 3: the chamber, the bowl in its floor the store lies in, the shaft, the gap and the tunnel to the hole over the bucket.
  const c3 = A.c3;
  cut(c3.x0, c3.y0, c3.x1, c3.y1);
  const b3 = A.bowl3;
  cut(b3.x, b3.y, b3.x + b3.w - 1, b3.y + b3.h - 1);
  const g3 = gutter({ cut }, { x: A.gap3.x, t: A.gap3.t });
  // The bucket's room under the slab, its floor a drain from wall to wall (the water that falls down the gap, and what spills from the
  // bucket, goes home to the store), the gate at its east end and the passage beyond it.
  const r3 = A.r3;
  cut(r3.x0, r3.y0, r3.x1, r3.y1);
  // The floor is rock where the gap's fall lands, and the first sprout stands on it; it drains either side.
  drain(r3.x0, 37, r3.floor);
  drain(44, 49, r3.floor);
  const gt = A.gate3;
  cut(gt.x, gt.y, gt.x + gt.w - 1, gt.y + gt.h - 1);
  const p3 = A.pass3;
  cut(p3.x0, p3.y0, p3.x1, p3.y1);

  // Room 4: the chamber, the two stores in bowls in its floor, the yellow's chute and the roofed run it goes along to the plug in the wall of the
  // pit, the water's chute straight down over the wheel, the way down into the pit and the pit itself, its floor a drain, with the door at its east end.
  const c4 = A.c4;
  cut(c4.x0, c4.y0, c4.x1, c4.y1);
  for (const s of [A.bowlY, A.bowlW]) cut(s.x, s.y, s.x + s.w - 1, s.y + s.h - 1);
  const cy = A.chuteY;
  cut(cy.x0, cy.y0, cy.x1, cy.y1);
  const r4 = A.run4;
  cut(r4.x0, r4.y0, r4.x1, r4.y1);
  const cw = A.chuteW;
  cut(cw.x0, cw.y0, cw.x1, cw.y1);
  const e4 = A.enter4;
  cut(e4.x0, e4.y0, e4.x1, e4.y1);
  const pit = A.pit4;
  cut(pit.x0, pit.y0, pit.x1, pit.y1);
  // Rock where the wheel's streams land, with the second sprout on it, and a drain from there on.
  drain(34, 51, pit.floor);
  // Two steps up out of the pit, under the shaft it was entered by: the pit is twenty tiles under the chamber's floor, more than one tank lifts, so
  // a player who fell into it before the yellow store was cut has a way back up (four tiles, and four more, and the shaft's twelve).
  fill(40, 96, 43, pit.floor - 1, ROCK);
  fill(44, 92, 47, pit.floor - 1, ROCK);
  // The run's floor goes on two tiles past the pit's wall, a ledge the yellow runs off and falls from over the wheel.
  fill(pit.x0, r4.y1 + 1, pit.x0 + 1, r4.y1 + 1, ROCK);
  const d4 = A.door4;
  cut(d4.x, d4.y, d4.x + d4.w - 1, d4.y + d4.h - 1);
  cut(58, 98, 61, 99);
  cut(58, 100, 61, 104);

  // Room 5: the chamber and the drain under its pans, the door that is the needle in its west wall, the passage and the shaft down to the foot,
  // and the corridor, the hatch and the nook of the false wall off its west wall, high up.
  const c5 = A.c5;
  cut(c5.x0, c5.y0, c5.x1, c5.y1);
  drain(34, 57, c5.floor);
  const d5 = A.door5;
  cut(d5.x, d5.y, d5.x + d5.w - 1, d5.y + d5.h - 1);
  cut(14, 118, d5.x - 1, 119);
  cut(14, 120, 17, 127);
  cut(21, 106, 27, 107);
  // A shelf at the foot of the plug, level with the corridor's floor, where the player stands to cut it and fills their tank as they do: the plug is twelve tiles
  // over the chamber's floor, and cut from a hover it takes more than a tank. Two tiles wide, since the left pan sweeps over what is east of it.
  fill(c5.x0, 108, c5.x0 + 1, 109, ROCK);
  // And a pillar four tiles tall between the pans, to stand on and fill the tank on the way up to it (the way west along the floor is flown over it).
  fill(36, 116, 37, c5.floor - 1, ROCK);
  fill(20, 106, 20, 107, HATCH);
  cut(9, 104, 19, 107);

  // The foot.
  const ft = A.foot;
  cut(ft.x0, ft.y0, ft.x1, ft.y1);

  const ice = (id, b, more = {}) => ({ kind: 'ice', id, x: b.x, y: b.y, w: b.w, h: b.h, ...more });
  const parts = [
    // Room 1 and 2.
    ice('floor1', A.floor1),
    { kind: 'mural', id: 'mural-down', x: 12 * TILE, y: 11 * TILE, show: 'down' },
    ice('plug2', A.plug2, { ember: true }),
    { kind: 'upgrade', id: 'ember', gift: 'ember', x: (A.plinth.x + 0.5) * TILE, y: A.c2.floor * TILE - 14 },
    { kind: 'mural', id: 'mural-ember', x: 33 * TILE, y: 26 * TILE, show: 'ember' },
    // Room 3.
    ice('store3', A.store3, { wet: true }),
    { kind: 'bucket', id: 'bucket3', ...A.bucket3 },
    { kind: 'bars', id: 'gate3', flavour: 'gate', from: 'bucket3', ...A.gate3 },
    { kind: 'block', id: 'blocks', count: 2, plan: [[[g3.a.x, g3.a.y]]] },
    { kind: 'mural', id: 'mural-plug', x: 8 * TILE, y: 40 * TILE, show: 'plug' },
    // Room 4.
    ice('storeY', A.storeY, { wet: true, liquid: 'yellow' }),
    ice('storeW', A.storeW, { wet: true }),
    ice('plugY', A.plugY, { ember: true }),
    { kind: 'wheel', id: 'wheel4', ...A.wheel4, wants: 'green' },
    { kind: 'bars', id: 'door4', flavour: 'door', from: 'wheel4', ...A.door4 },
    { kind: 'mural', id: 'mural-mix', x: 46 * TILE, y: 73 * TILE, show: 'mix' },
    // Room 5.
    ice('slab5', A.slab5, { wet: true, back: null }),
    { kind: 'pool', id: 'pool5', ...A.pool5 },
    { ...A.scales5 },
    { kind: 'bars', id: 'door5', flavour: 'door', from: 'scales5', ...A.door5 },
    ice('plug5', A.plug5, { ember: true }),
    { kind: 'falsewall', id: 'secret', ...A.nook },
    { kind: 'mural', id: 'mural-weight', x: 44 * TILE, y: 106 * TILE, show: 'weight' },
  ];

  const gems = [
    // The terrace, and the chamber under it.
    [10 * TILE, 15 * TILE, 0],
    [30 * TILE, 14 * TILE, 0],
    [20 * TILE, 33 * TILE, 0],
    [38 * TILE, 26 * TILE, 0],
    // Past the plug: in the corridor, and in room 3's chamber.
    [52 * TILE, 33 * TILE, 1],
    [12 * TILE, 43 * TILE, 1],
    [46 * TILE, 43 * TILE, 1],
    // The bucket's room, and the passage past the gate.
    [46 * TILE, 68 * TILE, 1],
    [47 * TILE, 60 * TILE, 1],
    [56 * TILE, 62 * TILE, 2],
    // The dyes: in the chamber, over the pit, and the pit's floor.
    [20 * TILE, 77 * TILE, 2],
    [46 * TILE, 77 * TILE, 2],
    [40 * TILE, 98 * TILE, 2],
    // Room 5, and the foot.
    [41 * TILE, 118 * TILE, 3],
    [30 * TILE, 137 * TILE, 4],
    [24 * TILE, 134 * TILE, 4],
    // The golden gem, in the false wall's nook, at the far end of it.
    [11 * TILE, 106 * TILE + 4, 5, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(40, A.r3.floor), ground(31, A.pit4.floor), ground(29, A.c5.floor)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  const lamps = [[10, 14], [36, 14], [50, 14], [10, 28], [30, 28], [40, 28], [50, 31], [10, 42], [30, 42], [52, 42], [20, 62], [40, 62], [55, 62], [10, 76], [30, 76], [50, 76], [40, 94], [50, 94], [36, 112], [56, 112], [14, 122], [10, 134], [30, 134], [50, 134]].map(([tx, ty], i) => ({
    kind: 'lamp',
    id: `lamp${i + 1}`,
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));
  parts.push(...gems.map(({ stage, ...m }) => m), ...sprouts, { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (A.foot.floor) * TILE - 40, w: 24, h: 40 }, ...lamps);
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 6 * TILE, y: A.ground * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 16 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'melt', id: 'floor1', say: 'ICE' },
  { event: 'upgrade', id: 'ember', say: 'EMBER' },
  { event: 'gateOpen', id: 'gate3', say: 'STORE' },
  { event: 'doorOpen', id: 'door4', say: 'DYES' },
  { event: 'doorOpen', id: 'door5', say: 'SCALES' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first, set as plans/levels.md says from the builder's own clean runs: tools/plays/eleven.mjs on the GPU,
// 2026-11-21, every run reached the exit with every gem and every bloom, the golden gem among them: three at speed 4 in 312.0 to 314.2 seconds and one at speed 1 in 308.7
// (the play waits thirty seconds five times to see that nothing opens with a thing short, which is 150 of them, and a few seconds more to fill the tank); gold a
// little under that, silver half as long again and bronze twice. No person has played against these.
const MEDALS = [
  { name: 'gold', time: 295 },
  { name: 'silver', time: 470 },
  { name: 'bronze', time: 620 },
];

function stages(gems) {
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n && !m.gold).map((m) => m.id);
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const A = AT;
  const terrace = { say: 'the terrace', rest: box(2, 2, 62, 18) };
  const chamber2 = { say: 'the second chamber', rest: box(4, 22, 44, 34) };
  const beyond = { say: 'the corridor past the plug', rest: box(51, 32, 58, 34) };
  const chamber3 = { say: 'the third chamber', rest: box(4, 40, 60, 45) };
  const room3 = { say: "the bucket's room", rest: box(4, 56, 50, 69) };
  const pass3 = { say: 'the passage past the gate', rest: box(52, 57, 60, 72) };
  const chamber4 = { say: 'the dyes chamber', rest: box(4, 72, 60, 80) };
  const pit = { say: 'the pit', rest: box(29, 88, 56, 100) };
  const chamber5 = { say: 'the scales chamber', rest: box(28, 105, 62, 120) };
  const foot = { say: 'the foot of the level', rest: box(4, 128, 60, 139) };
  const nook = { say: "the false wall's nook", rest: box(9, 104, 20, 108) };
  const W2 = ['plug2'];
  const W3 = [...W2, 'store3', 'bucket3'];
  const W4 = [...W3, 'storeW', 'storeY', 'plugY', 'wheel4'];
  const W5 = [...W4, 'slab5', 'scales5'];
  return [
    { name: 'start', worked: [], reach: ['ember', chamber2, ...at(0)], not: [beyond, chamber3, room3, pass3, chamber4, pit, chamber5, foot, 'exit', ...later(0)] },
    { name: 'the ember held', worked: [], holds: ['ember'], from: { x: 40 * TILE, y: A.c2.floor * TILE - T.playerH }, reach: [beyond, chamber3, room3, ...at(1)], not: [pass3, chamber4, pit, chamber5, foot, 'exit', ...later(1)] },
    { name: 'the gate open', hint: [{ id: 'plug2' }, { id: 'store3' }, { id: 'blocks', at: [40, 54], soft: true }, { id: 'bucket3' }], worked: W3, holds: ['ember'], from: { x: 40 * TILE, y: A.c2.floor * TILE - T.playerH }, reach: [pass3, chamber4, pit, ...at(2)], not: [chamber5, foot, 'exit', ...later(2)] },
    { name: 'the door of the wheel open', worked: W4, holds: ['ember'], from: { x: 40 * TILE, y: A.c2.floor * TILE - T.playerH }, reach: [chamber5, ...at(3)], not: [foot, 'exit', ...later(3)] },
    { name: 'the needle lifted', hint: [{ id: 'slab5', share: 0.5 }, { id: 'scales5', share: 0.5 }], worked: W5, holds: ['ember'], from: { x: 40 * TILE, y: A.c2.floor * TILE - T.playerH }, reach: [foot, 'exit', ...at(4)], not: [] },
    { name: 'the false wall', aside: true, worked: W5, holds: ['ember'], from: { x: 40 * TILE, y: A.c2.floor * TILE - T.playerH }, reach: [nook, ...gold], not: [] },
  ];
}

export default { id: 'eleven', name: 'Glacier', build };
