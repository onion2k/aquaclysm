// Level six, Spillway: blocks, in the first tall level. WORK IN PROGRESS.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, DRAINPIT, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// A staircase of gaps for blocks. A stream falls down a shaft two tiles wide onto the gap `A` of the first slab; with a
// block in it the water stands on the block and runs along the slab, through a tunnel, to a hole `B` and falls from it onto
// the gap `A` of the next slab, a pocket's height lower, and so on. Every slab is two tiles thick, every gap and hole two
// tiles square, and the water is held in its way by rock: a pillar on the near side of each gap, a wall at the far end.
const SHAFT = 6; // the rows of the shaft above the first slab
const POCKET = 6; // the rows between one slab and the next
const RUN = 12; // the tiles from a gap to its hole

function stairs({ cut }, { x, t, dir, n }) {
  const stages = [];
  let xa = x;
  for (let k = 0; k < n; k++) {
    const y = t + SHAFT + (2 + POCKET) * k;
    const xb = xa + dir * RUN;
    stages.push({ a: { x: xa, y }, b: { x: xb, y } });
    xa = xb;
  }
  cut(x, t, x + 1, t + SHAFT - 1);
  // The tunnel along the first slab, as high as the last two rows of the shaft.
  const first = stages[0];
  if (dir > 0) cut(x + 2, first.a.y - 2, first.b.x + 1, first.a.y - 1);
  else cut(first.b.x, first.a.y - 2, x - 1, first.a.y - 1);
  stages.forEach((s, k) => {
    cut(s.a.x, s.a.y, s.a.x + 1, s.a.y + 1);
    cut(s.b.x, s.b.y, s.b.x + 1, s.b.y + 1);
    // The pocket over the slab, for every slab but the first.
    if (k > 0) cut(Math.min(s.a.x, s.b.x), s.a.y - POCKET, Math.max(s.a.x, s.b.x) + 1, s.a.y - 1);
  });
  return stages;
}

export const AT = {
  tank: { x0: 4, y0: 5, x1: 17, y1: 19, o0: 8, o1: 9 },
  ground: 20,
  hole0: { x0: 32, x1: 37 },
  // Band one.
  gap1: { x: 8, y: 28 },
  c1: { y0: 30, y1: 45, floor: 46 },
  bucket1: { x: 23, y: 33, w: 8, h: 6 },
  gate1: { x: 44, y: 30, w: 2, h: 16 },
  mouth1: { x: 4, y: 46, w: 36, h: 1 },
  chute1: { x0: 57, x1: 60 },
  // Band two.
  s2: { x: 54, t: 50 },
  c2: { floor: 80 },
  wheel2: { x: 28, y: 66, w: 6, h: 8 },
  door2: { x: 18, y: 76, w: 2, h: 4 },
  mouth2: { x: 20, y: 80, w: 41, h: 1 },
  chute2: { x0: 3, x1: 6 },
  // Band three.
  s3: { x: 8, t: 84 },
  c3: { floor: 122 },
  bucket3: { x: 42, y: 111, w: 8, h: 6 },
  gate3: { x: 52, y: 108, w: 2, h: 14 },
  mouth3: { x: 3, y: 122, w: 49, h: 1 },
  chute3: { x0: 57, x1: 60 },
  // Band four: a column two tiles wide, with a block in the gap at its foot, and a doorway at its top.
  column: { x: 54, y0: 126, y1: 151, sill: 130 },
  gap4: { x: 54, y: 152 },
  door4: { x0: 52, x1: 53, y0: 128, y1: 129 },
  corridor: { x0: 4, x1: 51, y0: 128, y1: 129 },
  vent4: { x0: 48, x1: 51, y0: 130, y1: 153 },
  c4: { x0: 12, x1: 61, y0: 154, y1: 160, floor: 161 },
  mouth4: { x: 12, y: 161, w: 49, h: 1 },
  chute4: { x0: 4, x1: 9, y0: 130, y1: 165 },
  // Band five.
  c5: { y0: 166, y1: 175, floor: 176 },
  bucket5: { x: 18, y: 168, w: 8, h: 6 },
  gate5: { x: 34, y: 166, w: 2, h: 10 },
  spout5: { x: 20, y: 166 },
  exit: { x: 50, y: 176 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;

  // The terrace, open to the sky, with the tank standing on its ground.
  cut(2, 2, 61, A.ground - 1);
  cut(A.tank.x0 + 1, A.tank.y0 + 1, A.tank.x1 - 1, A.tank.y1 - 1);
  const held = tank(A.tank.x0, A.tank.y0, A.tank.x1, A.tank.y1, A.tank.o0, A.tank.o1);
  const tank1 = { kind: 'tank', id: 'tank', from: 'valve1', ...held };

  // Band one: the shaft, the tunnel along the slab, the gap, and the catch over the bucket.
  cut(8, 20, 9, 27);
  cut(10, 26, 29, 27);
  cut(A.gap1.x, A.gap1.y, A.gap1.x + 1, A.gap1.y + 1);
  cut(25, 28, 29, 29);
  cut(A.hole0.x0, A.ground, A.hole0.x1, 29);
  const c1 = A.c1;
  cut(2, c1.y0, 61, c1.y1);
  fill(12, 38, 17, 38, ROCK);
  cut(A.mouth1.x, A.mouth1.y, A.mouth1.x + A.mouth1.w - 1, A.mouth1.y);
  cut(A.chute1.x0, A.c1.floor, A.chute1.x1, 61);

  // Band two: a stair of two running left, and a wheel under its end.
  const st2 = stairs({ cut }, { x: A.s2.x, t: A.s2.t, dir: -1, n: 2 });
  cut(46, 58, 61, 79);
  cut(20, 66, 45, 79);
  cut(2, 58, 17, 79);
  cut(A.door2.x, A.door2.y, A.door2.x + 1, A.door2.y + 3);
  fill(46, 70, 52, 70, ROCK);
  cut(A.mouth2.x, A.mouth2.y, A.mouth2.x + A.mouth2.w - 1, A.mouth2.y);
  cut(A.chute2.x0, A.c2.floor, A.chute2.x1, 91);

  // Band three: a stair of three running right, and a bucket under its end.
  const st3 = stairs({ cut }, { x: A.s3.x, t: A.s3.t, dir: 1, n: 3 });
  cut(2, 92, 17, 121);
  cut(18, 100, 29, 121);
  cut(30, 108, 61, 121);
  fill(12, 102, 17, 102, ROCK);
  fill(12, 112, 17, 112, ROCK);
  fill(22, 112, 29, 112, ROCK);
  cut(A.mouth3.x, A.mouth3.y, A.mouth3.x + A.mouth3.w - 1, A.mouth3.y);
  cut(A.chute3.x0, A.c3.floor, A.chute3.x1, 153);

  // Band four: the column, the doorway at its top and the corridor away from it, the vent the overflow falls down, and
  // the chamber under the column's foot.
  const col = A.column;
  cut(col.x, col.y0, col.x + 1, col.y1);
  cut(A.gap4.x, A.gap4.y, A.gap4.x + 1, A.gap4.y + 1);
  cut(A.door4.x0, A.door4.y0, A.door4.x1, A.door4.y1);
  cut(A.corridor.x0, A.corridor.y0, A.corridor.x1, A.corridor.y1);
  cut(A.vent4.x0, A.vent4.y0, A.vent4.x1, A.vent4.y1);
  cut(A.chute4.x0, A.chute4.y0, A.chute4.x1, A.chute4.y1);
  cut(A.c4.x0, A.c4.y0, A.c4.x1, A.c4.y1);
  cut(A.mouth4.x, A.mouth4.y, A.mouth4.x + A.mouth4.w - 1, A.mouth4.y);

  // Band five: the last chamber, its floor a grate over a drain.
  const c5 = A.c5;
  cut(2, c5.y0, 61, c5.y1);
  drain(2, 61, c5.floor);

  const w2 = A.wheel2;
  const wheel2 = { kind: 'wheel', id: 'wheel2', cx: (w2.x + 3) * TILE, cy: (w2.y + 4) * TILE, r: 24, zone: { ...w2 }, need: 600 };
  const pipes = [
    { kind: 'pipe', id: 'pipe1', mouth: { ...A.mouth1 }, spout: { x: 55, y: 50, to: 'down' }, path: [{ x: 4, y: 47 }, { x: 55, y: 47 }, { x: 55, y: 50 }] },
    { kind: 'pipe', id: 'pipe2', mouth: { ...A.mouth2 }, spout: { x: 8, y: 84, to: 'down' }, path: [{ x: 60, y: 81 }, { x: 8, y: 81 }, { x: 8, y: 84 }] },
    { kind: 'pipe', id: 'pipe3', mouth: { ...A.mouth3 }, spout: { x: 55, y: 126, to: 'down' }, path: [{ x: 3, y: 123 }, { x: 55, y: 123 }, { x: 55, y: 126 }] },
    { kind: 'pipe', id: 'pipe4', mouth: { ...A.mouth4 }, spout: { ...A.spout5, to: 'down' }, path: [{ x: 60, y: 162 }, { x: 20, y: 162 }, { x: 20, y: 166 }] },
  ];
  const place = (s) => [s.a.x, s.a.y];
  // Each gem's stage is the first of the stages below at which it is meant to be reachable.
  const gems = [
    [28.5 * TILE, 18 * TILE, 0],
    [35 * TILE, 14 * TILE, 0],
    [14.5 * TILE, 36 * TILE, 0],
    [52 * TILE, 44 * TILE, 1],
    [49 * TILE, 68 * TILE, 1],
    [10 * TILE, 78 * TILE, 2],
    [26 * TILE, 110 * TILE, 2],
    [14.5 * TILE, 100 * TILE, 2],
    [58 * TILE, 120 * TILE, 3],
    [40 * TILE, 159 * TILE, 3],
    [30 * TILE, 129 * TILE, 4],
    [50 * TILE, 174 * TILE, 5],
    [55 * TILE, 127.5 * TILE, 4, true],
  ].map(([x, y, stage, gold], i) => ({ kind: 'gem', id: `gem${i + 1}`, x, y, ...(gold ? { gold } : {}), stage }));
  const ground = (tx, row) => [tx * TILE + TILE / 2, row * TILE - T.sproutH / 2];
  const sprouts = [ground(9, A.c1.floor), ground(21, A.c3.floor), ground(16, A.c5.floor)].map(([x, y], i) => ({ kind: 'sprout', id: `sprout${i + 1}`, x, y }));
  const lamps = [[12, 31], [34, 31], [50, 31], [26, 60], [50, 60], [10, 60], [10, 94], [24, 102], [40, 110], [57, 110], [30, 129], [20, 155], [40, 155], [58, 155], [10, 167], [28, 167], [46, 167]].map(([tx, ty], i) => ({
    kind: 'lamp',
    id: `lamp${i + 1}`,
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));
  const parts = [
    ...pipes,
    { kind: 'valve', id: 'valve1', x: 36 * TILE, y: 46 * TILE - 16, w: 16, h: 16 },
    tank1,
    { kind: 'bucket', id: 'bucket1', ...A.bucket1, drop: 3 * TILE, need: 450 },
    { kind: 'bars', id: 'gate1', flavour: 'gate', from: 'bucket1', ...A.gate1 },
    wheel2,
    { kind: 'bars', id: 'door2', flavour: 'door', from: 'wheel2', ...A.door2 },
    { kind: 'bucket', id: 'bucket3', ...A.bucket3, drop: 3 * TILE, need: 550 },
    { kind: 'bars', id: 'gate3', flavour: 'gate', from: 'bucket3', ...A.gate3 },
    { kind: 'pit', id: 'column', x: col.x, y: col.sill, w: 2, h: col.y1 - col.sill + 1 },
    { kind: 'bucket', id: 'bucket5', ...A.bucket5, drop: 2 * TILE, need: 450 },
    { kind: 'bars', id: 'gate5', flavour: 'gate', from: 'bucket5', ...A.gate5 },
    { kind: 'block', id: 'blocks', count: 3, plan: [[[A.gap1.x, A.gap1.y]], st2.map(place), st3.map(place)] },
    ...gems.map(({ stage, ...m }) => m),
    ...sprouts,
    { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: A.exit.y * TILE - 40, w: 24, h: 40 },
    // The lesson of the block, on the first chamber's wall by the gap the stream falls through, beckoning until the bucket is full.
    { kind: 'mural', id: 'mural-block', x: 14 * TILE, y: 31 * TILE, show: 'block', until: 'bucket1' },
    ...lamps,
  ];
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 24 * TILE, y: A.ground * TILE - T.playerH },
    parts,
    assumes: ['twin', 'magnet'],
    stages: stages(gems),
    medals: MEDALS,
    splits: SPLITS,
    sky: [{ x: 2, y: 2, w: 60, h: 18 }],
  };
}

// Where a run is split, at each of its mechanisms in the order it meets them.
const SPLITS = [
  { event: 'gateOpen', id: 'gate1', say: 'BLOCK' },
  { event: 'doorOpen', id: 'door2', say: 'WHEEL' },
  { event: 'gateOpen', id: 'gate3', say: 'STAIR' },
  { event: 'gateOpen', id: 'gate5', say: 'COLUMN' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];
const MEDALS = [
  { name: 'gold', time: 100 },
  { name: 'silver', time: 150 },
  { name: 'bronze', time: 200 },
];

function stages(gems) {
  const due = (n) => gems.filter((m) => m.stage <= n).map((m) => m.id);
  const at = (n) => gems.filter((m) => m.stage === n && !m.gold).map((m) => m.id);
  const later = (n) => gems.filter((m) => m.stage > n).map((m) => m.id);
  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const chamber1 = { say: 'the first chamber', rest: box(2, 30, 44, 46) };
  const alcove1 = { say: 'the alcove past the first gate', rest: box(46, 30, 62, 46) };
  const chamber2 = { say: 'the second chamber', rest: box(20, 58, 62, 80) };
  const alcove2 = { say: 'the alcove past the second door', rest: box(2, 58, 18, 80) };
  const chamber3 = { say: 'the third chamber', rest: box(2, 92, 52, 122) };
  const alcove3 = { say: 'the alcove past the third gate', rest: box(54, 108, 62, 122) };
  const chamber4 = { say: 'the fourth chamber', rest: box(12, 154, 62, 161) };
  const corridor = { say: 'the corridor over the fourth chamber', rest: box(4, 128, 52, 130) };
  const chamber5 = { say: 'the last chamber', rest: box(2, 166, 34, 176) };
  const beyond = { say: 'the last chamber past its gate', rest: box(36, 166, 62, 176) };
  const W1 = ['valve1', 'tank', 'bucket1'];
  const W2 = [...W1, 'wheel2'];
  const W3 = [...W2, 'bucket3'];
  const W4 = [...W3, 'column'];
  const W5 = [...W4, 'bucket5'];
  return [
    { name: 'start', worked: [], reach: ['valve1', chamber1, ...at(0)], not: [alcove1, chamber2, alcove2, chamber3, alcove3, chamber4, corridor, chamber5, beyond, 'exit', ...later(0)] },
    { name: 'the first gate open', worked: W1, reach: [alcove1, chamber2, ...at(1)], not: [alcove2, chamber3, alcove3, chamber4, corridor, chamber5, beyond, 'exit', ...later(1)] },
    { name: 'the second door open', worked: W2, reach: [alcove2, chamber3, ...at(2)], not: [alcove3, chamber4, corridor, chamber5, beyond, 'exit', ...later(2)] },
    { name: 'the third gate open', worked: W3, reach: [alcove3, chamber4, ...at(3)], not: [corridor, chamber5, beyond, 'exit', ...later(3)] },
    { name: 'the column full', worked: W4, reach: [corridor, chamber5, ...at(4)], not: [beyond, 'exit', ...later(4)] },
    { name: 'the last gate open', worked: W5, reach: [beyond, 'exit', ...at(5)], not: [] },
    // Off the main line: the top of the column, flown to from the corridor once the water is up.
    { name: 'the top of the column', aside: true, worked: W5, reach: gems.filter((m) => m.gold).map((m) => m.id), not: [] },
  ];
}

export default { id: 'six', name: 'Spillway', build };
