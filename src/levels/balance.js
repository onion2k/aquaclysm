// Balance, the ninth bonus level (plans/bonus2.md, B9): one tankful poured from a terrace down a tall level to a funnel over a glass jar at its foot, as Deadweight pours its
// own, and the score is the share the jar holds when the player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`). What is new to the bonus run is a pair of scales, and a score
// that is a trade-off: the way to the funnel ends in a gate (`bars`) wired from the scales' needle, which opens only when the right pan holds more than the left by nearly their
// need, and the only water that can tip the pan is some of the stream's own. So some of it must be sent into the pan, and what goes into the pan is not in the jar.
// Content only, as every level is.
//
// The stream: a tank on the terrace pours down a shaft onto a slab with a gap in it (the first gap, G0, under the shaft, where all of it falls if nothing plugs it, onto a grate over
// a drain: lost). A block in G0 stands the stream on it, and the stream runs west along a tunnel over the slab to a hole (H) at its far end, which falls onto the gate in the floor of the
// hall under the slab; the gate, shut, is a floor, and the water lies on it. Two more gaps (G1 and G2) are in the tunnel's floor on the way, over the right pan of the scales, and a stream
// that runs past a gap takes a part of itself down it: that part falls into the pan, and the pan keeps it. A block plugs a gap. With G1 and G2 both open the pan takes the most and
// the jar gets least; with one plugged the pan takes less; with both plugged it takes none, the gate stays shut and the water lies at it. Three blocks, three gaps: the best
// is G0 and one of the two others plugged, and the pan keeps just what it must.
//
// The player's way is the hall's: a hole in the terrace at its west end into the hall, which holds the pans and the way under them; a block is set from the floor of the right pan
// (G1 and G2, a hop up) or from a shelf of grate over a drain under G0, and a hole in the hall's floor at its east end goes down by a stair of ledges to the cavern under it, where the
// funnel, the jar, the valve and the exit are. The stair goes back up, so a fall is not a restart.
//
// What building it found is below, each on the real liquid on the GPU at speed 4 on 2026-12-02, every particle placed in the boxes of tools/plays/balance.mjs.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

export const AT = {
  terrace: 24,
  tank: { x0: 44, y0: 14, x1: 59, y1: 23, o0: 55, o1: 56 },
  // The slab, its tunnel over it, and the gaps and the hole in it.
  slab: 44,
  tunnel: { x0: 34, x1: 56, y0: 40 },
  g0: 55,
  la: 51,
  lb: 47,
  feed: 41,
  hole: 34,
  // The hall under the slab, the scales in it, the shelf of grate under the first gap, and the gate in the hall's floor.
  hall: { x0: 2, x1: 61, y0: 46, floor: 64 },
  entry: { x0: 2, x1: 4 },
  scales: { x: 26, y: 48, arm: 16, pan: { w: 8, h: 5 }, travel: 3, need: 600 },
  // Two pieces with a way up between them, two tiles wide: the left holds the two leaks' drains, the right the first gap's.
  shelf: { pieces: [[47, 52], [55, 57]], y: 53 },
  gate: { x: 31, w: 8, y: 70 },
  pit: { x0: 31, x1: 38, depth: 6 },
  down: { x0: 58, x1: 61 },
  // The cavern at the foot: the funnel and the jar under the gate, the stair of ledges, the dais with the valve and the exit.
  cave: { x0: 2, x1: 61, y0: 72, floor: 107 },
  jar: { x: 28, y: 84, w: 12, h: 6 },
  funnel: { top: 78, steps: 5 },
  ledges: [[98, 54], [86, 58], [74, 54]],
  dais: { x0: 8, x1: 15 },
  valve: { x: 12 },
  exit: { x: 9 },
  // top-left tiles of the blocks
  best: [[55, 44], [51, 44], [47, 44]],
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  cut(2, 4, 61, A.terrace - 1);
  const t = A.tank;
  cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
  const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
  fill(t.o0, t.y1, t.o1, t.y1, GRATE);
  // The shaft from the tank's mouth, the tunnel, and the gaps and the hole in the slab.
  const U = A.tunnel;
  cut(t.o0, A.terrace, t.o1, U.y0 - 1);
  cut(U.x0, U.y0, U.x1, A.slab - 1);
  for (const gx of [A.g0, A.la, A.lb, A.feed, A.hole]) cut(gx, A.slab, gx + 1, A.slab + 1);
  // The hall, the hole into it from the terrace, the shelf under the first gap, the hole in its floor to the cavern.
  const H = A.hall;
  cut(H.x0, H.y0, H.x1, H.floor - 1);
  cut(A.entry.x0, A.terrace, A.entry.x1, H.y0 - 1);
  for (const [x0, x1] of A.shelf.pieces) drain(x0, x1, A.shelf.y);
  cut(A.down.x0, H.floor, A.down.x1, A.cave.y0 - 1);
  cut(A.pit.x0, H.floor, A.pit.x1, A.gate.y - 1);
  // A grate over the pit holds the player up and lets the water through, so the hall's floor is walked across and the stream that falls on it fills the pit under it.
  fill(A.pit.x0, H.floor, A.pit.x1, H.floor, GRATE);
  const G = A.gate;
  cut(G.x, G.y, G.x + G.w - 1, G.y + 1);
  // The cavern at the foot, its floor a grate over a drain, the jar and its funnel under the gate.
  const C = A.cave;
  cut(C.x0, C.y0, C.x1, C.floor - 1);
  drain(C.x0, C.x1, C.floor);
  const J = A.jar;
  fill(J.x - 1, J.y - 1, J.x + J.w, J.y + J.h, GLASS);
  cut(J.x, J.y, J.x + J.w - 1, J.y + J.h - 1);
  const mid = A.hole;
  fill(mid, J.y - 1, mid + 1, J.y - 1, GRATE);
  const f = A.funnel;
  fill(J.x - 1, f.top, J.x + J.w, J.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);
  for (const [row, x0] of A.ledges) fill(x0, row, x0 + 3, row, ROCK);
  fill(A.dais.x0, C.floor - 1, A.dais.x1, C.floor - 1, ROCK);

  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: (C.floor - 1) * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'scales', id: 'scales1', ...A.scales, heavy: 'right' });
  parts.push({ kind: 'bars', id: 'gate1', flavour: 'gate', from: 'scales1', x: G.x, y: G.y, w: G.w, h: 2 });
  parts.push({ kind: 'block', id: 'blocks', count: 3, plan: [A.best] });
  parts.push({ kind: 'pit', id: 'vessel', x: J.x, y: J.y + 1, w: J.w, h: J.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 22 * TILE, y: (H.floor - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 46 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 35 * TILE, y: 42 * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (C.floor - 1) * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-block', x: 6 * TILE, y: (H.y0 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-scales', x: 18 * TILE, y: (H.y0 + 1) * TILE, show: 'scales', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 20 * TILE, y: (C.floor - 10) * TILE, show: 'valve', until: 'valve1' });
  [[10, 52], [31, 54], [48, 50], [56, 58], [30, 74], [16, 98], [48, 98]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const hall = { say: 'the hall', rest: box(H.x0, H.y0, H.x1 + 1, H.floor) };
  const cave = { say: 'the cavern', rest: box(C.x0, C.y0, C.x1 + 1, C.floor) };
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 8 * TILE, y: A.terrace * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: [{ name: 'gold', score: 0.9 }, { name: 'silver', score: 0.75 }, { name: 'bronze', score: 0.5 }] },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', 'gem1', 'gem2', hall, cave], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: ['gem3'], not: [] },
      { name: 'the stairs', aside: true, worked: [], from: { x: 55 * TILE, y: C.floor * TILE - T.playerH }, reach: [hall], not: [] },
      { name: 'the water let go', worked: ['valve1', 'tank1', 'scales1', 'gate1', 'vessel'], reach: ['exit'], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'balance', name: 'Balance', build };
