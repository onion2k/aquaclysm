// Cascade, the first bonus level (plans/bonus.md): one tankful of water let go at the top of a tall level and worked down to a funnel over a glass vessel at its
// foot, and the score is the share of the tank that the vessel holds when the player leaves. A bow to the game this one is inspired by, in this game's own kit:
// a tank, a valve, three blocks, a pit that counts, an exit. Content only, as every level is: its tiles, its parts in the order the game steps them, and the
// `stages` that tools/reach.mjs proves.
//
// It says two things no level of the main run says. `spilled: 'lost'`: water that reaches a drain, or dries, does not come back to its tank (the page hands the
// liquid no table of inlets, as `?noreturn` does). And `score: { part, medals }`: the run is ranked by that part's `out`, 0 to 1, not by its clock, and its medals
// are shares of the tank. The game, the parts and the proof read neither.
//
// The water's way: the tank on the terrace pours down a shaft onto a slab with a gap in it, and through the gap into the room below, onto a drain, and is gone.
// A block in the gap stands it in the shaft and sends it along a short tunnel to a hole, down the next shaft to the next slab and its gap: three of them, west,
// east, west. The third hole is over the funnel. The player's way is the same shafts: a drop from the terrace into the first room, and from each room a hatch at
// the floor into the shaft beside it, which drops them through the next gap into the next room, and at last onto the grate in the funnel's throat. So each gap
// is plugged from the room under it, dry, on the way down, and the valve that opens the tank is at the foot, west of the vessel, with the exit. The jar and its
// funnel stand seventeen tiles over the hall's floor, a held burn with ten pixels to spare, so nothing the level asks for is east of them: the golden gem is.
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-12-01, every particle placed in the boxes of tools/plays/cascade.mjs, which were
// written before the first pour (the level served as a made-up one with `?noreturn`, the blocks and the valve set by the tool, nobody in the way):
//   - The tank lays 3,744. With the three gaps plugged the pour is over in fifteen seconds: 3,430 to 3,439 in the vessel (three pours), 89 to 94 left in the tank as
//     film, 77 to 82, 17 to 68 and 53 to 58 in the three tunnels, 13 to 20 in the funnel, 2 gone. From thirty seconds to ten minutes nothing moves: 3,695 alive,
//     49 gone at every mark.
//   - With any one gap open the whole tank goes down it: the vessel 0.000 with the first, the second or the third open and with none plugged, 3,526 to 3,640 gone
//     twenty seconds on. So with three gaps and three blocks the score is all or nothing unless a block is set late; the user chose it so ("3 gaps, 3 blocks").
//   - With the water coming back, as in a level that does not say `spilled`, the same pour with the third gap open had 691 in the tank again and 885 waiting 25 s on.
//   - The vessel counts the jar's lower eight rows (3,328 at rest), not all nine (3,744, which read 0.916 for a clean pour): the film is not the player's to lose.
//   - A gap left unplugged could not be gone back to from the room below (tools/novice.mjs, 2026-12-02, and the user said it was so): there is now a way back up,
//     a hole in the third room's floor and a stair in the rock west of the rooms, which the play climbs and comes down with the three blocks still set.
//   - The play, with the pilot setting each block from the floor under its gap: won at 47.9 to 48.0 s of the game (three plays), the vessel at 0.95 or more 11.7 to
//     12.3 s after the valve. The score's medals are 0.9, 0.75 and 0.5 of the tank: no person has played against them.
import { sheet, maskOf, TILE, ROCK, METAL, GLASS, GRATE, HATCH, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a tunnel over a slab, as the tall levels have them.
const GUTTER = 4;

export const AT = {
  // The two columns the water falls down, each two tiles wide.
  west: 28,
  east: 36,
  // The terrace's floor, and the tank standing on it with its mouth over the west column.
  terrace: 24,
  tank: { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 29 },
  drop: { x0: 14, x1: 15 },
  // The three slabs, by the row of their top, and the side their gap is on. A room is eight rows under its slab.
  slabs: [
    { y: 44, gap: 'west' },
    { y: 80, gap: 'east' },
    { y: 116, gap: 'west' },
  ],
  room: 8,
  // The hall at the foot: its ceiling, its floor, the jar and the funnel on its lid.
  hall: { x0: 8, x1: 55, y0: 140, floor: 164 },
  jar: { x: 30, y: 154, w: 13, h: 9 },
  funnel: { top: 147, steps: 6 },
  valve: { x: 20 },
  // The way back up: a stair of ledges in the rock west of the rooms, from the third room to the first, and a hole in the third room's floor down to the hall.
  stairs: { x0: 4, x1: 10 },
  down: { x0: 14, x1: 19 },
  exit: { x: 10 },
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const col = (side) => A[side];
  const other = (side) => (side === 'west' ? 'east' : 'west');

  // ---- The terrace: open to the sky, the tank standing on its floor, the player's drop into the first room at its west.
  cut(2, 4, 61, A.terrace - 1);
  const t = A.tank;
  cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
  const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
  fill(t.o0, t.y1, t.o1, t.y1, GRATE);
  cut(A.drop.x0, A.terrace, A.drop.x1, A.slabs[0].y + 1);

  // ---- The three junctions. Each: the shaft down to the slab, the gap in the slab under it, the tunnel along the slab's top to the hole over the other column,
  // and under the gap a room with a drain where the gap's water lands and a hatch at its floor into the other column's shaft.
  const rooms = [];
  let from = A.terrace;
  A.slabs.forEach((s) => {
    const g = col(s.gap);
    const h = col(other(s.gap));
    cut(g, from, g + 1, s.y - 1);
    cut(Math.min(g, h), s.y - GUTTER, Math.max(g, h) + 1, s.y - 1);
    cut(g, s.y, g + 1, s.y + 1);
    cut(h, s.y, h + 1, s.y + 1);
    // The room: under the slab, from the wall of the other column's shaft out past the gap.
    const top = s.y + 2;
    const floor = top + A.room;
    const x0 = s.gap === 'west' ? 12 : h + 3;
    const x1 = s.gap === 'west' ? h - 2 : 51;
    cut(x0, top, x1, floor - 1);
    drain(g - 2, g + 3, floor);
    const wall = s.gap === 'west' ? h - 1 : h + 2;
    fill(wall, floor - 2, wall, floor - 1, HATCH);
    rooms.push({ x0, x1, top, floor, gap: g, hole: h, wall });
    from = s.y + 2;
    // The shaft the hole lets into goes on down past the room, behind its wall.
    cut(h, s.y + 2, h + 1, floor + 1);
  });

  // ---- The hall at the foot. The last hole's shaft comes out of its ceiling over the funnel; the jar stands on its floor, glass, its lid the funnel's foot with a
  // grate in the throat, so that a body that comes down the shaft stands in the funnel and the water goes on into the jar.
  const H = A.hall;
  const last = rooms.at(-1);
  cut(last.hole, last.floor, last.hole + 1, H.y0 - 1);
  cut(H.x0, H.y0, H.x1, H.floor - 1);
  const j = A.jar;
  fill(j.x - 1, j.y - 1, j.x + j.w, j.y + j.h, GLASS);
  cut(j.x, j.y, j.x + j.w - 1, j.y + j.h - 1);
  const mid = last.hole;
  fill(mid, j.y - 1, mid + 1, j.y - 1, GRATE);
  const f = A.funnel;
  fill(j.x - 1, f.top, j.x + j.w, j.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);

  // ---- The way back up. A gap left unplugged could not be gone back to from the room below, and its water is lost (tools/novice.mjs found it and the user said
  // it was so): the third room's floor has a hole down to the hall, with a ledge in it and one in the hall under it, and a stair of ledges twelve rows apart goes up
  // the rock west of the rooms from the third room's door to the first's. The second room is come to again from the first, by the way down. None of it is on the
  // water's way: the rooms take only what an open gap wastes.
  const W = A.stairs;
  const [r1, , r3] = rooms;
  cut(W.x0, r1.floor - 6, W.x1, r3.floor - 1);
  // Each door has a sill a tile high: drawn level with the floor, a player who dropped into the first room and walked west went through it, down the stairs
  // and the hole and off the hall's ledge onto the exit, the run over in ten seconds with nothing done (tools/novice.mjs, first contact).
  cut(W.x1 + 1, r1.floor - 4, r1.x0 - 1, r1.floor - 2);
  cut(W.x1 + 1, r3.floor - 4, r3.x0 - 1, r3.floor - 2);
  for (let row = r3.floor - 12, k = 0; row >= r1.floor; row -= 12, k++) fill(k % 2 ? W.x1 - 2 : W.x0, row, k % 2 ? W.x1 : W.x0 + 2, row, ROCK);
  const D = A.down;
  cut(D.x0, r3.floor, D.x1, H.y0 - 1);
  fill(D.x1 - 2, H.y0 - 1, D.x1, H.y0 - 1, ROCK);
  fill(D.x0 + 1, H.y0 + 12, D.x1 - 1, H.y0 + 12, ROCK);

  // ---- The parts, in the order the game steps them.
  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: H.floor * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'block', id: 'blocks', count: 3, plan: [rooms.map((r, i) => [r.gap, A.slabs[i].y])] });
  // The vessel is the jar's lower eight rows of nine: what the box holds at rest is 3,328, and a pour with every gap plugged brings 3,430 of the tank's 3,744
  // (the rest is film in the tank and the three tunnels), so a clean pour reads 1.0 and stands under the lid.
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 14 * TILE, y: (rooms[0].floor - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 48 * TILE, y: (rooms[1].floor - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 23 * TILE, y: (rooms[2].floor - 3) * TILE },
    { kind: 'gem', id: 'gem4', x: 51 * TILE, y: (H.floor - 12) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: H.floor * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-block', x: 16 * TILE, y: (rooms[0].top + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 23 * TILE, y: (H.floor - 9) * TILE, show: 'valve', until: 'valve1' });
  [[18, rooms[0].top + 2], [44, rooms[1].top + 2], [18, rooms[2].top + 2], [14, H.y0 + 6], [50, H.y0 + 6]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const place = (say, r) => ({ say, rest: box(r.x0, r.top, r.x1 + 1, r.floor) });
  const hall = { say: 'the hall at the foot', rest: box(H.x0, H.y0, H.x1 + 1, H.floor) };
  const plain = gems.filter((m) => !m.gold).map((m) => m.id);
  const gold = gems.filter((m) => m.gold).map((m) => m.id);
  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 8 * TILE, y: A.terrace * TILE - T.playerH },
    parts,
    assumes: ['twin'],
    spilled: 'lost',
    score: { part: 'vessel', medals: SCORES },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', place('the first room', rooms[0]), place('the second room', rooms[1]), place('the third room', rooms[2]), hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: gold, not: [] },
      // A player in the hall with a gap unplugged goes back up: the proof begins on the hall's floor.
      { name: 'the stairs', aside: true, worked: [], from: { x: 24 * TILE, y: H.floor * TILE - T.playerH }, reach: [place('the first room', rooms[0]), place('the third room', rooms[2])], not: [] },
      { name: 'the water let go', hint: [{ id: 'blocks', at: [28, 44] }, { id: 'blocks', at: [36, 80] }, { id: 'blocks', at: [28, 116] }, { id: 'valve1' }], worked: ['valve1', 'tank1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: SPLITS,
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

const SPLITS = [
  { event: 'valve', id: 'valve1', say: 'VALVE' },
  { event: 'win', id: 'exit', say: 'EXIT' },
];

// The medals of a score: the share of the tank in the vessel at the exit, best first. Set from the play's own pours (the header says what they read).
const SCORES = [
  { name: 'gold', score: 0.9 },
  { name: 'silver', score: 0.75 },
  { name: 'bronze', score: 0.5 },
];

export default { id: 'cascade', name: 'Cascade', build };
