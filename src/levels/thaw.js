// Thaw, the sixth bonus level (plans/bonus2.md, B6): the water is ice, and the player's flame is what lets it go. Three stores of wet ice, each three tiles wide and
// four tall, hang one over another in the terrace's air, over a rock bowl whose floor is a gate (`bars`, wired from the valve at the foot). The player burns each from a
// shelf at its side, lowest first; the water lies in the bowl on the shut gate; and the valve at the foot opens the gate, and what lies in the bowl falls down the cavern
// onto the block the player set, dry, from the gallery before they went up, as Downpour has it (the same cavern, fall, roof, gallery, door, walkway, stair, jar
// under a funnel and dais; the pictures on the wall add the flame's, `melt`). The score is what the jar holds when the player leaves (`spilled: 'lost'`, `score: { part:
// 'vessel' }`). Ice is the source, so there is no tank: the valve opens a gate and the stores are the water. Content only: tiles, parts, `stages`.
//
// One block, not three (2026-12-03, tools/scored.mjs point 6: every block costs 0.1 or more): with the mouth 38 to 43 and blocks at 38, 40 and 42 the block at 38 cost 0.000,
// and with the mouth 40 to 43 and two blocks the one at 40 did (42 alone read 1.000, 40 alone 0.020): the block against the east wall sends the whole lump off its west end
// and the others turned nothing more. So the mouth is four tiles, the block is the one at 42, and it costs 1.000 left out. `partial` is a block set half over its mouth,
// at 41, 36, which reads 0.365 (3 of 3). The walkway of grate still begins at 38.
//
// What a store of ice does in a level whose spilled water is lost (asked, as the brief said): a wet ice part is a source of its own (3 of the 16 here), its water laid
// two particles a cell in every cell of it (1,152 for three stores of 12 tiles), held still while the cell is ice and let go as the cell melts. `back` is the rain that
// comes back over a store whose water is lost to a drain; this level has no table of inlets (`returns` is undefined for `spilled: 'lost'`), so `back` does nothing and is
// said `null` as a level of ice that is not to be burnt again would say it. What a drain takes is gone: `tools/scored.mjs` reads 0 waiting to come back in every pour, and the
// stores' cells are not laid again by a restart-less run. The count of every particle (laid 1,152) is the three stores' and nothing else, so a clean count needs no tank.
//
// What building it found, on the GPU at speed 4 (the pours by `tools/scored.mjs`, whose `placements.melt` melts the stores whole as it opens the valves; the play's own
// readings by the play):
//   - A store goes whole under the flame only if it is no wider than the flame: the cone is 7 pixels each side of the player's middle, so strips of four cells (a tile)
//     either side of a hole stand. In Node (a player steered over the middle of the top, the tank kept full): a store 4 by 4 stopped at 0.375 melted, 6 by 4 at
//     0.25, 10 by 4 at 0.15, and 3 by 4 melted whole in 2.9 s of the game (the jet on 1.2 s); a column 3 by 21 went in 11 to 13 s as the player followed its top down (the
//     jet on 4.6 to 5.7 s: two tanks), and 3 wide with the player 3 pixels off the middle stopped at 0.667. So a store is three tiles wide and the pilot hovers on its middle.
//   - A tank is about three seconds of burn, and the hover to and over a store costs a third of it: a store of 3 by 4 takes one tank to 0.63 to 1.0 (2.3 to 3.4 s), and a
//     store of 3 by 5 reached 0.63 (2.9 s, 0.05 of the tank left), so 3 by 4 is the size, each with a shelf at its level beside it (the climb from shelf to shelf is the
//     refill). The store above is a gap of four tiles over the one under it: at three the player's head met the one over it.
//   - A tall store is a trickle and a trickle is lost. The first drawing was one column 3 by 18 over the mouth, burnt top down: the play read 0.01 to 0.14 of the jar. Lumps
//     fall better than a trickle and still badly: with the three blocks set and no bowl, each store melted whole alone, the jar held 153 of 384 of the lowest (a fall of 12 rows),
//     4 of 384 of the highest (a fall of 30), and three melted together 0.94 of a jar of 960 where three melted 3 seconds apart read 0.74 (707 of 1,152).
//   - So the stores lie in a bowl on a gate and are let go together, as Downpour's tank is: the same three melted whole, then the gate opened 6 s on, put 1,011 alive of 1,152
//     (141 gone, 24 left in the bowl) and read 0.82 in a jar of 960 and 1.000 in a jar of 640; the play's own burn, a store after another, with a jar of 768, read 0.836 (643
//     particles). The jar is sized from the play's count and not the tool's: its capacity is 640, a little under what the play lays in it, so a clean play reads 0.97 (the CPU
//     adapter's, 0.967) and two stores of three about 0.65.
//   - Whether the gate opens before the stores are melted or after does not matter to the score: the valve opened first and the stores melted 3 s apart put 743 in the jar, melted
//     and then opened 693 (each in a jar that holds 576). The bowl is not what holds the order, it is what makes a lump a stream, and the roof takes about 60 per cent of any.
//     What the player must get right is the stores (a tank of fuel each, from the lowest up), the blocks, and the valve; the clock is the heat that cools in four seconds, so a
//     store is burnt in one go (a second go finds what the first left cool).
//   - A hover over a store at its middle lets the player sink into the hole it makes (they follow its top down), and with the tank empty over the hole in the floor they fall
//     down the shaft on to the roof of blocks. The burn stops at 0.3 of the tank, and a store is burnt again from the shelf if it is not gone (it was in one go for 3 by 4, 3.1
//     and 3.4 s, and in two for the lowest and the highest twice in three).
//   - A ledge in the gallery east of the shaft to the terrace: the way up is 136 pixels, nearly a tank, so it is two flights. It was west of the shaft first, and a player who
//     came down the shaft from the east with a walk's drift west landed on it (the play did, and stood there for ever, where the first beat's walk from the west had not).
//   - Where a store goes is fixed by its place: the shelves are the tops of rock beside the stores (the lowest the top of the bowl's east wall, a tile over its store's top), and
//     the three stand one over another at four rows apart, so the way between them is the east side, which a flight up goes at the shelf's width past its end.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

export const AT = {
  terrace: 24,
  top: 1,
  // the stores of ice, one over another in the terrace's air over the bowl, and a shelf at the side of each (the first and second a slab in the air, the third the top of the block that is the bowl's east wall)
  stores: [{ id: 'ice1', x: 40, y: 4, w: 3, h: 4 }, { id: 'ice2', x: 40, y: 12, w: 3, h: 4 }, { id: 'ice3', x: 40, y: 20, w: 3, h: 4 }],
  mouth: { o0: 40, o1: 43 },
  shelves: [{ x0: 44, x1: 47, y: 4 }, { x0: 44, x1: 47, y: 12 }, { x0: 44, x1: 47, y: 19 }],
  // the bowl the stores lie in and melt into: a wall at its west side, the third shelf's block at its east, and for its floor the gate over the mouth (bars, wired from the valve at the foot)
  bowl: { x0: 35, x1: 43, y0: 19, wall: 34 },
  valve: { x: 28 },
  fall: 40,
  cave: { x0: 8, x1: 58, y0: 26, floor: 108 },
  // The gallery: a room in the rock east of the fall, come into by a hole in the terrace, with the pictures on its wall. Its door is a low way through the wall
  // under the place of the east block, so a body in it stands dry, a hop under where the blocks go; and a stair of ledges goes from the foot up to it.
  entry: { x0: 50, x1: 53 },
  gallery: { x0: 46, x1: 58, y0: 30, floor: 41 },
  // a ledge in the gallery under the hole to the terrace: the way up is two flights (the gallery's floor is 136 pixels under the terrace's, nearly a tank)
  ledge: { x0: 54, x1: 57, y: 35 },
  door: { x0: 44, x1: 45, y0: 38 },
  stairs: { x0: 51, x1: 58, hole: { x0: 55, x1: 58 }, ledges: [[94, 55], [80, 51], [66, 55], [53, 51]] },
  jar: { x: 9, y: 104, w: 10, h: 3 },
  funnel: { top: 95, steps: 8 },
  dais: { x0: 23, x1: 30 },
  exit: { x: 24 },
  // top-left tiles of the blocks, best placement
  best: [[42, 36]],
  perches: [],
  wall: { x0: 44, x1: 58, y0: 24, y1: 99 },
};

export function build() {
  const { tiles, fill, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  cut(2, A.top, 61, A.terrace - 1);
  const t = A.mouth;
  // a rock shelf in the terrace's air, a hover under the top of the store
  for (const h of A.shelves) fill(h.x0, h.y, h.x1, h.y, ROCK);
  fill(A.shelves[2].x0, A.shelves[2].y, A.shelves[2].x1, A.terrace - 1, ROCK);
  fill(A.bowl.wall, A.bowl.y0, A.bowl.wall, A.terrace - 1, ROCK);
  // the cavern
  const C = A.cave;
  cut(C.x0, C.y0, C.x1, C.floor - 1);
  cut(t.o0, A.terrace, t.o1, C.y0);
  // floor: a drain from the jar's east side to the east wall
  const J = A.jar;
  drain(26, C.x1, C.floor);
  // the jar and its funnel
  fill(J.x - 1, J.y - 1, J.x + J.w, J.y + J.h, GLASS);
  cut(J.x, J.y, J.x + J.w - 1, J.y + J.h - 1);
  const mid = J.x + 6;
  fill(mid, J.y - 1, mid + 1, J.y - 1, GRATE);
  const f = A.funnel;
  fill(mid - f.steps, f.top, mid + 1 + f.steps, J.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);
  if (A.wall) fill(A.wall.x0, A.wall.y0, A.wall.x1, A.wall.y1, ROCK);
  // The gallery, its hole from the terrace, its door to the fall, and the stairwell under it, all cut in the wall after the wall is laid.
  const G = A.gallery;
  cut(G.x0, G.y0, G.x1, G.floor - 1);
  cut(A.entry.x0, A.terrace, A.entry.x1, G.y0 - 1);
  cut(A.door.x0, A.door.y0, A.door.x1, G.floor - 1);
  fill(A.ledge.x0, A.ledge.y, A.ledge.x1, A.ledge.y, ROCK);
  const S = A.stairs;
  cut(S.hole.x0, G.floor, S.hole.x1, G.floor);
  cut(S.x0, G.floor + 1, S.x1, A.wall.y1);
  for (const [row, x0] of S.ledges) fill(x0, row, x0 + 3, row, ROCK);
  // A walkway of grate from the door's sill out under the three places, three rows under the blocks' row: a body on it is dry under a whole roof and ten pixels
  // clear under the blocks, and each block is a hop straight up from under it and a drop back. Grate stops a body and lets water through.
  fill(38, G.floor, A.door.x0 - 1, G.floor, GRATE);
  // A dais a tile high at the foot, with the valve and the exit on it: a walk along the floor stops at its edge (a body walks up two cells and no more), so the
  // tank is opened and the level left by a hop up onto it, on purpose. A player who drops into the gallery holding right is carried over the stairs' hole and down
  // them, and at the foot a walk west met the valve with no block set (tools/novice.mjs found it and the user said it was so).
  fill(A.dais.x0, C.floor - 1, A.dais.x1, C.floor - 1, ROCK);
  for (const p of A.perches) fill(p.x0, p.y, p.x1, p.y + 1, ROCK);

  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: (C.floor - 1) * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'bars', id: 'gate1', flavour: 'gate', from: 'valve1', x: t.o0, y: A.terrace, w: t.o1 - t.o0 + 1, h: 2 });
  for (const st of A.stores) parts.push({ kind: 'ice', id: st.id, x: st.x, y: st.y, w: st.w, h: st.h, wet: true, back: null });
  parts.push({ kind: 'block', id: 'blocks', count: A.best.length, plan: [A.best] });
  parts.push({ kind: 'pit', id: 'vessel', x: J.x, y: J.y + 1, w: J.w, h: J.h - 1 });
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: (C.floor - 1) * TILE - 40, w: 24, h: 40 };
  const gems = [
    { kind: 'gem', id: 'gem1', x: 36 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 40 * TILE, y: (C.floor - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 54 * TILE, y: (C.floor - 4) * TILE, gold: true },
  ];
  parts.push(...gems, exit);
  // The lessons, as pictures: how a block is set and what a roof does to the fall, on the gallery's wall where the player first stands; and the valve, at the foot.
  parts.push({ kind: 'mural', id: 'mural-block', x: G.x0 * TILE + 2, y: G.y0 * TILE + 3, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-roof', x: G.x0 * TILE + 50, y: G.y0 * TILE + 3, show: 'roof', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 32 * TILE, y: (C.floor - 10) * TILE, show: 'valve', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-melt', x: 56 * TILE, y: 6 * TILE, show: 'melt', until: 'valve1' });
  parts.push({ kind: 'lamp', id: 'lamp1', x: 49 * TILE, y: 37 * TILE }, { kind: 'lamp', id: 'lamp2', x: 40 * TILE, y: 60 * TILE }, { kind: 'lamp', id: 'lamp3', x: 40 * TILE, y: 100 * TILE }, { kind: 'lamp', id: 'lamp4', x: 30 * TILE, y: 130 * TILE });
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
      { name: 'start', worked: [], reach: ['valve1', 'exit', 'gem1', 'gem2', ...A.shelves.map((h, i) => ({ say: `shelf ${i + 1} over the terrace`, rest: [h.x0 * TILE, (h.y - 2) * TILE, (h.x1 + 1) * TILE, h.y * TILE] })), { say: 'the gallery', rest: [G.x0 * TILE, G.y0 * TILE, (G.x1 + 1) * TILE, G.floor * TILE] }], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: ['gem3'], not: [] },
      // A player who has fallen to the foot comes back up to the gallery by the stairs in the rock: the proof begins on the floor under them.
      { name: 'the stairs', aside: true, worked: [], from: { x: 53 * TILE, y: C.floor * TILE - T.playerH }, reach: [{ say: 'the gallery', rest: [G.x0 * TILE, G.y0 * TILE, (G.x1 + 1) * TILE, G.floor * TILE] }], not: [] },
      { name: 'the water let go', hint: [{ id: 'blocks', at: [42, 36] }, { id: 'ice3' }, { id: 'ice2' }, { id: 'ice1' }, { id: 'valve1' }], worked: ['ice1', 'ice2', 'ice3', 'valve1', 'gate1', 'vessel'], reach: ['exit'], not: [] },
    ],
    medals: [],
    splits: [{ event: 'melt', id: 'ice3', say: 'MELT' }, { event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'thaw', name: 'Thaw', build };
