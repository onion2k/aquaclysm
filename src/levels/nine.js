// Level nine, Greenhouse: the vine, and the first level whose way is up. 64 tiles across and 180 down, a tall level as six and seven
// are; it assumes the twin burner and the magnet, and the player holds blocks. The start is at the foot, in the cave, and the exit is
// at the top, on a terrace in the sun under a glass roof. Content only, as the levels before it are: its tiles, its parts in the order
// the game steps them, and the `stages` that tools/reach.mjs proves.
//
// (header to be written from what building it found)
import { sheet, maskOf, TILE, ROCK, HATCH, GLASS, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// A room's floor, the first row of rock under its open air; each climb is 28 tiles but the fourth's, which is 32 from the pit floor.
export const CLIMB = 28;
export const F = [null, 172, 144, 116, 88, 64, 36];
// The floor of the fourth room's pit, where its vine grows from.
export const PIT = 92;
// What a vine needs to drink, in particles times seconds a tile: 28 tiles in about fifteen seconds of a stream at the gulp (48).
const NEED = 24;

export const AT = {
  // 1. Met alone.
  valve1: { x: 7 },
  vine1: { x: 14 },
  tank1: { x0: 24, x1: 33, y0: 159, y1: 168, o0: 28, o1: 29 },
  sprout1: { x: 20 },
  // 2. Asked for.
  tank2: { x0: 28, x1: 37, y0: 128, y1: 137, o0: 32, o1: 33 },
  gap2: { x: 32, y: 144 },
  weir2: { x: 37, y: 143 },
  vine2: { x: 52 },
  // 3. Chosen.
  tank3: { x0: 27, x1: 38, y0: 94, y1: 101, o0: 32, o1: 33 },
  slab3: { x0: 27, x1: 40, y0: 104, y1: 109 },
  hinge3: { x: 33, y: 107 },
  lever3: { x: 40, y: 114 },
  vineA: { x: 12 },
  vineB: { x: 44 },
  chamberB: { x0: 43, x1: 61, y0: 78, y1: 87 },
  alcove: { x0: 56, x1: 61, y0: 72, y1: 75, hole: { x0: 58, x1: 59 } },
  sprout2: { x: 38 },
  // 4. Mixed.
  tankY4: { x0: 14, x1: 23, y0: 74, y1: 83, o0: 18, o1: 19 },
  gap4: { x: 18, y: 88 },
  weirs4: [23, 27],
  tankW4: { x0: 31, x1: 38, y0: 74, y1: 83, o0: 35, o1: 36 },
  wheelY4: { cx: 31.5, cy: 90, zone: { x: 30, y: 88, w: 3, h: 4 } },
  wheel4: { cx: 36, cy: 90, zone: { x: 33, y: 88, w: 6, h: 4 } },
  door4: { x: 39, y: 65, w: 3, h: 2 },
  vine4: { x: 40 },
  // 5. The roof.
  tank5: { x0: 26, x1: 35, y0: 51, y1: 60, o0: 30, o1: 31 },
  vine5: { x: 14 },
  door5: { x: 13, y: 37, w: 3, h: 3 },
  sprout3: { x: 22 },
  exit: { x: 54 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const parts = [];

  // A vine's shaft: three tiles wide from the foot's row up to the next floor, drained under all three.
  const shaft = (x, top, floor) => {
    cut(x - 1, top, x + 1, floor - 1);
    drain(x - 1, x + 1, floor);
  };
  // A tank in carved rock, its inside cut out before its walls are painted.
  const tankOf = (id, from, b, liquid) => {
    cut(b.x0 + 1, b.y0 + 1, b.x1 - 1, b.y1 - 1);
    const held = tank(b.x0, b.y0, b.x1, b.y1, b.o0, b.o1);
    // A grate in the mouth lets the water through and stops the player: an open tank is an empty box a player could fly up into.
    fill(b.o0, b.y1, b.o1, b.y1, GRATE);
    return { kind: 'tank', id, from, ...(liquid ? { liquid } : {}), ...held };
  };
  const vine = (id, x, floor, height, lean) => ({ kind: 'vine', id, x, y: floor - 1, height, lean, need: NEED });

  // 1. Met alone. A low cave nine rows tall (nothing in it stands more than four rows over the floor, so that nothing is a step to the
  // next floor), a tank in the rock over it with its mouth four rows over the floor and a wall behind its stream.
  cut(2, F[1] - 9, 61, F[1] - 1);
  shaft(AT.vine1.x, F[2], F[1]);
  // The start's wall: water that crosses the drain stops at a hatch, which the player walks through.
  fill(AT.vine1.x - 2, F[1] - 4, AT.vine1.x - 2, F[1] - 3, ROCK);
  fill(AT.vine1.x - 2, F[1] - 2, AT.vine1.x - 2, F[1] - 1, HATCH);
  const t1 = AT.tank1;
  fill(t1.o1 + 1, t1.y1 + 1, t1.o1 + 1, t1.y1 + 1, ROCK);
  fill(t1.o1 + 1, t1.y1 + 2, t1.o1 + 1, F[1] - 1, HATCH);
  parts.push({ kind: 'valve', id: 'valve1', x: AT.valve1.x * TILE, y: F[1] * TILE - 16, w: 16, h: 16 }, tankOf('tank1', 'valve1', t1), vine('vine1', AT.vine1.x, F[1], CLIMB, 'right'));

  // 2. Asked for.
  cut(2, F[2] - 9, 61, F[2] - 1);
  shaft(AT.vine2.x, F[3], F[2]);
  fill(AT.vine2.x + 2, F[2] - 4, AT.vine2.x + 2, F[2] - 1, ROCK);
  const t2 = AT.tank2;
  const g2 = AT.gap2;
  // The stream's shaft under the tank's mouth, shut on its left and open on its right in the two rows over the floor, where the stream
  // runs out and the player walks in; the gap in the floor, two tiles square, over a pit with a drain at its foot.
  fill(g2.x - 1, t2.y1 + 1, g2.x - 1, g2.y - 3, ROCK);
  fill(g2.x - 1, g2.y - 2, g2.x - 1, g2.y - 1, HATCH);
  fill(g2.x + 2, t2.y1 + 1, g2.x + 2, g2.y - 3, ROCK);
  cut(g2.x, g2.y, g2.x + 1, g2.y + 4);
  drain(g2.x, g2.x + 1, g2.y + 5);
  const weir2 = { kind: 'bars', id: 'weir2', flavour: 'door', from: 'exit', x: AT.weir2.x, y: AT.weir2.y, w: 1, h: 1 };
  parts.push(tankOf('tank2', 'vine1', t2), weir2, vine('vine2', AT.vine2.x, F[2], CLIMB, 'left'));

  // 3. Chosen.
  cut(2, F[3] - 9, 61, F[3] - 1);
  const vA = AT.vineA.x;
  const vB = AT.vineB.x;
  shaft(vA, F[4], F[3]);
  shaft(vB, F[4], F[3]);
  fill(vA - 2, F[3] - 4, vA - 2, F[3] - 1, ROCK);
  fill(vB + 2, F[3] - 4, vB + 2, F[3] - 1, ROCK);
  // The chamber the second vine climbs to, shut to the rest of the level, and above it, through a hole in its ceiling, the golden alcove.
  const cb = AT.chamberB;
  cut(cb.x0, cb.y0, cb.x1, cb.y1);
  const al = AT.alcove;
  cut(al.x0, al.y0, al.x1, al.y1);
  cut(al.hole.x0, al.y1 + 1, al.hole.x1, cb.y0 - 1);
  const t3 = AT.tank3;
  const s3 = AT.slab3;
  const h3 = AT.hinge3;
  const tank3 = tankOf('tank3', 'vine2', t3);
  fill(s3.x0, s3.y0, s3.x1, s3.y1, ROCK);
  cut(t3.o0, t3.y1 + 1, t3.o1, s3.y0 - 1);
  fill(t3.o0, s3.y0, t3.o1, s3.y0, GRATE);
  cut(h3.x - 4, s3.y0 + 1, h3.x + 1, h3.y - 1);
  cut(h3.x - 4, h3.y, h3.x - 1, s3.y1);
  cut(h3.x + 1, h3.y, h3.x + 2, s3.y1);
  // The pillar under the hinge keeps the two ways apart on the floor.
  fill(h3.x, s3.y1 + 1, h3.x, F[3] - 3, ROCK);
  fill(h3.x, F[3] - 2, h3.x, F[3] - 1, HATCH);
  const flap3 = { kind: 'flap', id: 'flap3', from: 'lever3', x: h3.x, y: h3.y, len: 3, a: 315, b: 225 };
  const lever3 = { kind: 'lever', id: 'lever3', ...AT.lever3 };
  parts.push(tank3, lever3, flap3, vine('vineA', vA, F[3], CLIMB, 'right'), vine('vineB', vB, F[3], CLIMB, 'right'));

  // 4. Mixed. A corridor four rows tall along the floor, its roof the rock the tanks are carved in: the yellow's stream falls through
  // the roof onto a gap in the floor, runs on between two weirs to where the floor ends over the pit, and falls through the wheel's
  // zone; the water tank pours down the same fall. The pit is eight rows deep, its floor the foot of the fourth vine.
  cut(2, F[4] - 4, 29, F[4] - 1);
  cut(30, F[4] - 4, 41, PIT - 1);
  const v4 = AT.vine4.x;
  shaft(v4, F[5], PIT);
  fill(v4 + 2, PIT - 4, v4 + 2, PIT - 1, ROCK);
  const ty = AT.tankY4;
  const tw = AT.tankW4;
  const g4 = AT.gap4;
  const tankY4 = tankOf('tankY4', 'vineA', ty, 'yellow');
  // The water tank is opened by the wheel that wants yellow, under the corridor's end: with the block short no yellow comes to it, the water
  // never runs, and the wheel that wants green has nothing to be turned by (a few drops of yellow turn all the water they meet green, and
  // a wheel cannot tell a few from a stream: the water was first wired to the vine like the yellow, and wound the wheel in 20 s of 2).
  const tankW4 = tankOf('tankW4', 'wheelY4', tw);
  cut(g4.x, g4.y, g4.x + 1, g4.y + 4);
  drain(g4.x, g4.x + 1, g4.y + 5);
  // The gap is in a shaft as room two's is: shut at its left but for a hatch the player walks through, and open at its right in the two rows over the floor.
  fill(g4.x - 1, F[4] - 4, g4.x - 1, F[4] - 3, ROCK);
  fill(g4.x - 1, F[4] - 2, g4.x - 1, F[4] - 1, HATCH);
  fill(g4.x + 2, F[4] - 4, g4.x + 2, F[4] - 3, ROCK);
  const weirs4 = AT.weirs4.map((x, i) => ({ kind: 'bars', id: `weir4${i + 1}`, flavour: 'door', from: 'exit', x, y: F[4] - 1, w: 1, h: 1 }));
  const wy = AT.wheelY4;
  const wheelY4 = { kind: 'wheel', id: 'wheelY4', cx: wy.cx * TILE, cy: wy.cy * TILE, r: 22, zone: { ...wy.zone }, need: 400, wants: 'yellow' };
  const wh4 = AT.wheel4;
  const wheel4 = { kind: 'wheel', id: 'wheel4', cx: wh4.cx * TILE, cy: wh4.cy * TILE, r: 22, zone: { ...wh4.zone }, need: 1400, wants: 'green' };
  const d4 = AT.door4;
  const door4 = { kind: 'bars', id: 'door4', flavour: 'door', from: 'wheel4', ...d4 };
  parts.push(tankY4, wheelY4, tankW4, ...weirs4, wheel4, door4, vine('vine4', v4, PIT, CLIMB, 'left'));

  // 5. The roof.
  cut(2, F[5] - 9, 61, F[5] - 1);
  const v5 = AT.vine5.x;
  shaft(v5, F[6], F[5]);
  fill(v5 - 2, F[5] - 4, v5 - 2, F[5] - 1, ROCK);
  const t5 = AT.tank5;
  fill(t5.o1 + 1, t5.y1 + 1, t5.o1 + 1, t5.y1 + 1, ROCK);
  fill(t5.o1 + 1, t5.y1 + 2, t5.o1 + 1, F[5] - 1, HATCH);
  const door5 = { kind: 'bars', id: 'door5', flavour: 'door', from: 'vine5', ...AT.door5 };
  parts.push(tankOf('tank5', 'door4', t5), vine('vine5', v5, F[5], CLIMB, 'right'), door5);

  // The terrace: open to the sky through a roof of glass.
  cut(2, 2, 61, 11);
  fill(2, 12, 61, 12, GLASS);
  cut(2, 13, 61, F[6] - 1);
  cut(v5 - 1, F[6], v5 + 1, F[5] - 1);
  const exit = { kind: 'exit', id: 'exit', x: AT.exit.x * TILE, y: F[6] * TILE - 40, w: 24, h: 40 };

  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(AT.sprout1.x, F[1]), ground(AT.sprout2.x, F[3]), ground(AT.sprout3.x, F[5])].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));

  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    [8 * TILE, (F[1] - 6) * TILE, 0],
    [46 * TILE, (F[1] - 3) * TILE, 0],
    [14 * TILE, (F[1] - 27) * TILE, 1],
    [22 * TILE, (F[2] - 3) * TILE, 1],
    [56 * TILE, (F[2] - 3) * TILE, 1],
    [52 * TILE, (F[2] - 27.5) * TILE, 2],
    [20 * TILE, (F[3] - 3) * TILE, 2],
    [54 * TILE, (F[3] - 3) * TILE, 2],
    [6 * TILE, (F[4] - 3) * TILE, 3],
    [26 * TILE, (F[4] - 3) * TILE, 3],
    [36 * TILE, (PIT - 3) * TILE, 3],
    [40 * TILE, (F[5] + 3) * TILE, 4],
    [20 * TILE, (F[5] - 3) * TILE, 4],
    [34 * TILE, (F[5] - 3) * TILE, 4],
    [40 * TILE, (F[6] - 3) * TILE, 5],
    [50 * TILE, (F[4] - 3) * TILE, 6],
    [58 * TILE, (F[4] - 3) * TILE, 6],
    [57 * TILE, 75 * TILE, 6, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));

  const murals = [
    { kind: 'mural', id: 'mural-valve', x: 3 * TILE, y: (F[1] - 8) * TILE, show: 'valve', until: 'valve1' },
    { kind: 'mural', id: 'mural-vine', x: 17 * TILE, y: (F[1] - 8) * TILE, show: 'vine', until: 'vine1' },
    { kind: 'mural', id: 'mural-plug', x: 18 * TILE, y: (F[2] - 8) * TILE, show: 'plug', until: 'vine2' },
    { kind: 'mural', id: 'mural-lever', x: 46 * TILE, y: (F[3] - 8) * TILE, show: 'lever', until: 'lever3' },
    { kind: 'mural', id: 'mural-mix', x: 3 * TILE, y: (F[4] - 4) * TILE, show: 'mix', until: 'wheel4' },
  ];
  const blocks = { kind: 'block', id: 'blocks', count: 2, plan: [[[g2.x, g2.y]], [[g4.x, g4.y]]] };

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 4 * TILE, y: F[1] * TILE - T.playerH },
    parts: [...parts, blocks, ...sprouts, ...gems.map(({ stage, ...m }) => m), exit, ...murals],
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 34 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'vineGrown', id: 'vine1', say: 'FIRST' },
  { event: 'vineGrown', id: 'vine2', say: 'BLOCK' },
  { event: 'vineGrown', id: 'vineA', say: 'CHOICE' },
  { event: 'doorOpen', id: 'door4', say: 'DOOR' },
  { event: 'doorOpen', id: 'door5', say: 'ROOF' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The clock a run has to beat for each medal, in seconds, best first: a first guess, to be set from a clean run of the play.
const MEDALS = [
  { name: 'gold', time: 200 },
  { name: 'silver', time: 300 },
  { name: 'bronze', time: 400 },
];

function stages(gems) {
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const room = (n, x0, x1, say) => ({ say, rest: box(x0, F[n] - 9, x1, F[n]) });
  const r1 = room(1, 2, 61, 'the first room');
  const r2 = room(2, 2, 61, 'the second room');
  const r3 = room(3, 2, 61, 'the third room');
  const r4 = { say: 'the fourth room', rest: box(2, F[4] - 4, 29, F[4]) };
  const pit = { say: "the fourth room's pit", rest: box(30, F[4] - 4, 41, PIT) };
  const r5 = room(5, 2, 61, 'the fifth room');
  const terrace = { say: 'the terrace', rest: box(2, 13, 61, F[6]) };
  const chamber = { say: 'the chamber at the top of the second vine', rest: box(AT.chamberB.x0, AT.chamberB.y0, AT.chamberB.x1, AT.chamberB.y1 + 1) };
  const alcove = { say: 'the golden alcove', rest: box(AT.alcove.x0, AT.alcove.y0, AT.alcove.x1, AT.alcove.y1 + 1) };
  const W1 = ['valve1', 'tank1', 'vine1'];
  const W2 = [...W1, 'tank2', 'vine2'];
  const W3 = [...W2, 'tank3', 'vineA'];
  const W4 = [...W3, 'tankY4', 'wheelY4', 'tankW4', 'wheel4', 'vine4'];
  const W5 = [...W4, 'tank5', 'vine5'];
  return [
    { name: 'start', worked: [], reach: ['valve1', r1, ...at(0)], not: [r2, r3, r4, pit, r5, terrace, chamber, alcove, 'exit', ...later(0)] },
    { name: 'the first vine grown', worked: W1, reach: [r2, ...at(1)], not: [r3, r4, pit, r5, terrace, chamber, alcove, 'exit', ...later(1)] },
    { name: 'the second vine grown', worked: W2, reach: [r3, 'lever3', ...at(2)], not: [r4, pit, r5, terrace, chamber, alcove, 'exit', ...later(2)] },
    // Off the main line: the other vine of the third room, grown too, and the chamber it climbs to, and the golden gem over it.
    { name: 'the golden alcove', aside: true, worked: [...W3, 'lever3', 'flap3', 'vineB'], reach: [chamber, alcove, ...gems.filter((m) => m.stage === 6).map((m) => m.id)], not: [] },
    { name: 'the way on grown', worked: W3, reach: [r4, pit, ...at(3)], not: [r5, terrace, chamber, alcove, 'exit', ...later(3)] },
    { name: 'the door open', worked: W4, reach: [r5, ...at(4)], not: [terrace, chamber, alcove, 'exit', ...later(4)] },
    { name: 'the roof open', worked: W5, reach: [terrace, 'exit', ...at(5)], not: [chamber, alcove] },
  ];
}

export default { id: 'nine', name: 'Greenhouse', build };
