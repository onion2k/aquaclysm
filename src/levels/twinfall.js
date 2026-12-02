// Twinfall, the third bonus level (plans/bonus2.md, B3): two tanks on the terrace, two streams falling apart down one cavern, and four blocks, a roof of two under each
// mouth, that send both off their inner ends to meet over one funnel and jar at the foot. New to the bonus run: two sources. It is Downpour's cavern, its gallery in the
// rock east of the east fall (door, walkway of grate, stairs back up from the foot) and its dais with the valve and the exit, with the west fall added beside a rock wall
// of its own, so that each roof has its wall on the outer side and one way to send its water. The score is what the jar holds when the player leaves (`spilled: 'lost'`).
// What building it found is below, in the order it was found.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

export const AT = {
  terrace: 24,
  // Two tanks of one size, each over a mouth four tiles wide, a roof of two blocks wide: the west one by the west wall, the east one by the wall of the gallery.
  tanks: [
    { id: 'tank1', x0: 2, y0: 14, x1: 15, y1: 23, o0: 8, o1: 11 },
    { id: 'tank2', x0: 34, y0: 14, x1: 47, y1: 23, o0: 40, o1: 43 },
  ],
  cave: { x0: 8, x1: 58, y0: 26, floor: 108 },
  // The gallery: a room in the rock east of the east fall, come into by a hole in the terrace, with the pictures on its wall. Its door is a low way through the wall
  // under the place of the east block, so a body in it stands dry, a hop under where the blocks go; and a stair of ledges goes from the foot up to it.
  entry: { x0: 50, x1: 53 },
  gallery: { x0: 46, x1: 58, y0: 30, floor: 41 },
  door: { x0: 44, x1: 45, y0: 38 },
  stairs: { x0: 51, x1: 58, hole: { x0: 55, x1: 58 }, ledges: [[94, 55], [80, 51], [66, 55], [53, 51]] },
  jar: { x: 21, y: 93, w: 10, h: 14 },
  funnel: { top: 81, steps: 11, mid: 25 },
  valve: { x: 42 },
  dais: { x0: 37, x1: 44 },
  exit: { x: 38 },
  // top-left tiles of the blocks, best placement: the west roof, then the east
  best: [[8, 36], [10, 36], [40, 36], [42, 36]],
  wall: { x0: 44, x1: 58, y0: 24, y1: 99 },
};


export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  cut(2, 4, 61, A.terrace - 1);
  const C = A.cave;
  const held = A.tanks.map((t) => {
    cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
    const h = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
    fill(t.o0, t.y1, t.o1, t.y1, GRATE);
    return h;
  });
  // the cavern, and a mouth through the terrace's floor under each tank
  cut(C.x0, C.y0, C.x1, C.floor - 1);
  for (const t of A.tanks) cut(t.o0, A.terrace, t.o1, C.y0);
  // floor: a drain along the whole foot, so that nothing that misses the jar stays
  const J = A.jar;
  drain(C.x0, C.x1, C.floor);
  // the jar and its funnel, under the middle of the two falls
  fill(J.x - 1, J.y - 1, J.x + J.w, J.y + J.h, GLASS);
  cut(J.x, J.y, J.x + J.w - 1, J.y + J.h - 1);
  const mid = A.funnel.mid;
  fill(mid, J.y - 1, mid + 1, J.y - 1, GRATE);
  const f = A.funnel;
  fill(mid - f.steps, f.top, mid + 1 + f.steps, J.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);
  fill(A.wall.x0, A.wall.y0, A.wall.x1, A.wall.y1, ROCK);
  // The gallery, its hole from the terrace, its door to the fall, and the stairwell under it, all cut in the wall after the wall is laid.
  const G = A.gallery;
  cut(G.x0, G.y0, G.x1, G.floor - 1);
  cut(A.entry.x0, A.terrace, A.entry.x1, G.y0 - 1);
  cut(A.door.x0, A.door.y0, A.door.x1, G.floor - 1);
  const S = A.stairs;
  cut(S.hole.x0, G.floor, S.hole.x1, G.floor);
  cut(S.x0, G.floor + 1, S.x1, A.wall.y1);
  for (const [row, x0] of S.ledges) fill(x0, row, x0 + 3, row, ROCK);
  // A walkway of grate from the west wall to the door's sill, under all four places, three rows under the blocks' row: a body on it is dry under a whole roof and ten
  // pixels clear under the blocks, and each block is a hop straight up from under it and a drop back. Grate stops a body and lets water through.
  fill(A.best[0][0], G.floor, A.door.x0 - 1, G.floor, GRATE);
  // A dais a tile high at the foot, with the valve and the exit on it (as Downpour's): a walk along the floor stops at its edge, so the tank is opened by a hop up onto it.
  fill(A.dais.x0, C.floor - 1, A.dais.x1, C.floor - 1, ROCK);

  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: (C.floor - 1) * TILE - 16, w: 16, h: 16 });
  A.tanks.forEach((t, i) => parts.push({ kind: 'tank', id: t.id, from: 'valve1', ...held[i] }));
  parts.push({ kind: 'block', id: 'blocks', count: A.best.length, plan: [A.best] });
  parts.push({ kind: 'pit', id: 'vessel', x: J.x, y: J.y + 1, w: J.w, h: J.h - 1 });
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (C.floor - 1) * TILE - 40, w: 24, h: 40 };
  const gems = [
    { kind: 'gem', id: 'gem1', x: 46 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 50 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 54 * TILE, y: (C.floor - 4) * TILE, gold: true },
  ];
  parts.push(...gems, exit);
  // The lessons, as pictures: how a block is set and what a roof does to a fall, on the gallery's wall where the player first stands; and the valve, at the foot.
  parts.push({ kind: 'mural', id: 'mural-block', x: G.x0 * TILE + 2, y: G.y0 * TILE + 3, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-roof', x: G.x0 * TILE + 50, y: G.y0 * TILE + 3, show: 'roof', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 30 * TILE, y: (C.floor - 10) * TILE, show: 'valve', until: 'valve1' });
  parts.push({ kind: 'lamp', id: 'lamp1', x: 49 * TILE, y: 37 * TILE }, { kind: 'lamp', id: 'lamp2', x: 25 * TILE, y: 50 * TILE }, { kind: 'lamp', id: 'lamp3', x: 25 * TILE, y: 80 * TILE }, { kind: 'lamp', id: 'lamp4', x: 40 * TILE, y: 100 * TILE });
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 48 * TILE, y: A.terrace * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: [{ name: 'gold', score: 0.9 }, { name: 'silver', score: 0.75 }, { name: 'bronze', score: 0.5 }] },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', 'gem1', 'gem2', { say: 'the gallery', rest: [G.x0 * TILE, G.y0 * TILE, (G.x1 + 1) * TILE, G.floor * TILE] }], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: ['gem3'], not: [] },
      // A player who has fallen to the foot comes back up to the gallery by the stairs in the rock: the proof begins on the floor under them.
      { name: 'the stairs', aside: true, worked: [], from: { x: 53 * TILE, y: C.floor * TILE - T.playerH }, reach: [{ say: 'the gallery', rest: [G.x0 * TILE, G.y0 * TILE, (G.x1 + 1) * TILE, G.floor * TILE] }], not: [] },
      { name: 'the water let go', worked: ['valve1', 'tank1', 'tank2', 'vessel'], reach: ['exit'], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'twinfall', name: 'Twinfall', build };
