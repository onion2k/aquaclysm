// Flapper, the fifth bonus level (plans/bonus2.md, B5): one tankful poured from a terrace down a tall level to a funnel over a glass jar at its foot, as Sluicegate pours
// its own, and the score is the share of it the jar holds when the player leaves (`spilled: 'lost'`, `score: { part: 'vessel' }`). New to the bonus run is the flap: the
// stream falls from the first slab's hole down a shaft into a chamber, and a plate hung on a hinge over a divider of rock shuts one of two mouths, the left (which leads on) or
// the right (which is a floor of drain, and the stream is lost). The plate is swung by a lever the player flies into, as Sluicegate's gate is. It starts over the left mouth, so
// the stream goes right and is lost, and the one thing the player does with the lever is throw it on. With it, two things in the water's order: a block in the first gap
// (which sends the stream along a tunnel to the fork) and the lever (which sends it from the fork along the second tunnel); and a third, a block in the third slab's gap.
// Content only, as every level is.
//
// The player's way is Sluicegate's with the gate's room gone: a drop from the terrace into the first room (the block's, the lever's and the valve's pictures on its wall, the
// lever high on the wall, a hop of five rows over the floor); the first block from the floor under gap one; a hole in that room's floor, into the second tunnel (the stream's
// own way, which the player walks west along to the hole of the second shaft); down it onto the third slab, east along it to the gap, through the open gap into the third room,
// where the second block is set from the floor; the hatch into the last shaft and the funnel. The stair in the rock goes back up from the hall to both rooms.
//
// What building it found, each on the real liquid on the GPU at speed 4 on 2026-12-02, every particle placed in the boxes of tools/plays/flapper.mjs (written before the
// first pour; the blocks and the lever set by the tool, nobody in the way):
//   - The first drawing poured right: the fork is the made-up routing level's (tools/kinds/routing/level.js: hinge on the divider's top-left corner under the middle of the
//     stream, a plate of six tiles, 225 and 315 degrees, a mouth of three tiles each side of a one-tile divider), with the stream falling about 28 rows down a two-wide shaft onto
//     it. Both blocks and the lever on read 0.983, 0.985 and 0.978 in three pours (3,686 to 3,710 of 3,744 alive, 34 to 58 gone, 79 to 92 left in the tank as film); the lever
//     left as the level begins it (off: the plate over the left mouth, the stream to the right and its drain) read 0.000 three times (3,645 gone), and so did the lever on
//     with the first gap open. So a flap is a better two-state switch than a gate, which is a floor and opens or shuts: both of its states are a floor, each loses the water.
//   - The partial is the third gap left open with the lever on: 0.675 in three pours of three, since a stream that runs along the third slab past a gap (it lands seven tiles
//     before it) takes only part of it, and the block there is a part of the score and not all.
//   - A lever thrown late keeps much of what has not yet come to the fork: thrown by the tool three seconds after the valve the vessel read 0.704 in the play's opening.
//   - The player's chute is a hole in the first room's floor two tiles wide, 8 tiles east of the gap's drain and under no stream; the room has no door into the water's own shaft,
//     so a walk cannot fall into the fork. A player who flies up through gap one, along the tunnel and down the hole shaft lands in the chamber, from which the left mouth is a way on.
//   - The stuck hunt (tools/wander.mjs) found the right mouth a trap in the first drawing: set down in it with the lever on, the plate (over it at its second place) is a lid, and
//     3 of 3 stronger searches could not reach the valve, the exit or the lever (the same place, three findings). The divider's foot is a hatch two tiles tall now, which holds
//     water and passes a body, so the right mouth opens into the left; counted again, three pours each way read as above (0.978 to 0.985, 0.000, 0.674 to 0.710), and the hunt
//     found nothing in the 3 stages swept (the golden gem's is come to by no beat).
//   - tools/novice.mjs said nothing found before the first pour (each block a hop from 20 or 21 resting places, 10 of 10 goes, 1.1 s out and back).
import { sheet, maskOf, TILE, ROCK, GLASS, GRATE, HATCH, METAL, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The rows of a tunnel over a slab, as the tall levels have them.
const GUTTER = 4;

export const AT = {
  // The terrace's floor, and the tank standing on it with its mouth over the first gap.
  terrace: 24,
  tank: { x0: 22, y0: 12, x1: 35, y1: 23, o0: 28, o1: 29 },
  drop: { x0: 14, x1: 15 },
  // Three slabs: the slab's top row, the gap's west tile (the first and the third), the west tile of the hole the tunnel runs to, and the room under the slab. The second
  // slab has no gap: its tunnel runs west from the fork to a hole at `hole`. The third slab's stream falls at `land` and runs east along the slab to its gap.
  j1: { y: 44, gap: 28, hole: 37 },
  j2: { y: 80, hole: 22 },
  j3: { y: 116, gap: 30, hole: 36, land: 22 },
  room: 8,
  // The fork: the hinge on the divider's top-left corner under the middle of the stream (the stream is the two tiles x 37 and 38 of the first hole's shaft), the chamber's top
  // row, its mouths' outer columns, and the plate's length in tiles.
  fork: { x: 38, y: 72, top: 66, left: 35, right: 41, len: 6 },
  // The player's way down from the first room: a hole in its floor, into the second tunnel.
  chute: { x0: 32, x1: 33 },
  hall: { x0: 8, x1: 55, y0: 140, floor: 164 },
  jar: { x: 30, y: 154, w: 13, h: 9 },
  funnel: { top: 147, steps: 6 },
  valve: { x: 20 },
  lever: { x: 24, y: 47 },
  stairs: { x0: 4, x1: 10 },
  down: { x0: 14, x1: 19 },
  exit: { x: 10 },
};

export function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  const A = AT;
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const rooms = [];

  // ---- The terrace, open to the sky, with the tank on it and the player's drop into the first room.
  cut(2, 4, 61, A.terrace - 1);
  const t = A.tank;
  cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
  const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
  fill(t.o0, t.y1, t.o1, t.y1, GRATE);
  cut(A.drop.x0, A.terrace, A.drop.x1, A.j1.y + 1);

  // ---- Junction one: the shaft down to the slab, the gap, the tunnel east along the slab's top to the hole, and under the gap the first room with a drain where the gap's
  // water lands. The hole's shaft goes down to the fork; the room has no door into it.
  const J1 = A.j1;
  const top1 = J1.y + 2;
  const floor1 = top1 + A.room;
  cut(J1.gap, A.terrace, J1.gap + 1, J1.y - 1);
  cut(J1.gap, J1.y - GUTTER, J1.hole + 1, J1.y - 1);
  cut(J1.gap, J1.y, J1.gap + 1, J1.y + 1);
  cut(J1.hole, J1.y, J1.hole + 1, J1.y + 1);
  cut(12, top1, J1.hole - 2, floor1 - 1);
  drain(J1.gap - 2, J1.gap + 3, floor1);
  rooms.push({ x0: 12, x1: J1.hole - 2, top: top1, floor: floor1 });
  const F = A.fork;
  cut(J1.hole, J1.y + 2, J1.hole + 1, F.top - 1);

  // ---- The fork: a chamber of two mouths a side of a divider, the plate's room over them. The left mouth runs on into the second tunnel (west, over the slab) and the right
  // is a pit with a drain for a floor.
  const J2 = A.j2;
  cut(F.left, F.top, F.right, J2.y - 1);
  fill(F.x, F.y, F.x, J2.y - 1, ROCK);
  // A hatch two tiles tall at the divider's foot, which holds water and lets a player through: a body in the right mouth under the plate (thrown over it) walks out to the left.
  fill(F.x, J2.y - 2, F.x, J2.y - 1, HATCH);
  drain(F.x + 1, F.right, J2.y);

  // ---- The second tunnel: west along the slab's top from the fork's left mouth to the hole, and down its shaft to the third slab. The player's chute from the first room comes
  // out into it.
  const top2 = J2.y + 2;
  cut(J2.hole, J2.y - GUTTER, F.left, J2.y - 1);
  cut(J2.hole, J2.y, J2.hole + 1, J2.y + 1);
  const J3 = A.j3;
  cut(J2.hole, top2, J2.hole + 1, J3.y - 1);
  const C = A.chute;
  cut(C.x0, floor1, C.x1, J2.y - GUTTER - 1);

  // ---- Junction three: the third slab, the tunnel east along its top from where the stream lands to the hole over the funnel, a gap in the slab part way along it, and the room
  // under the gap. A stream that runs past a gap takes only part of it, so the block is a part of the score, not all.
  const top3 = J3.y + 2;
  const floor3 = top3 + A.room;
  cut(J3.land, J3.y - GUTTER, J3.hole + 1, J3.y - 1);
  cut(J3.gap, J3.y, J3.gap + 1, J3.y + 1);
  cut(J3.hole, J3.y, J3.hole + 1, J3.y + 1);
  cut(12, top3, J3.hole - 2, floor3 - 1);
  drain(J3.gap - 2, J3.gap + 3, floor3);
  fill(J3.hole - 1, floor3 - 2, J3.hole - 1, floor3 - 1, HATCH);
  rooms.push({ x0: 12, x1: J3.hole - 2, top: top3, floor: floor3 });

  // ---- The hall at the foot, the jar and its funnel (the third hole's shaft comes out of its ceiling over the funnel).
  const H = A.hall;
  cut(J3.hole, J3.y + 2, J3.hole + 1, H.y0 - 1);
  cut(H.x0, H.y0, H.x1, H.floor - 1);
  const j = A.jar;
  fill(j.x - 1, j.y - 1, j.x + j.w, j.y + j.h, GLASS);
  cut(j.x, j.y, j.x + j.w - 1, j.y + j.h - 1);
  const mid = J3.hole;
  fill(mid, j.y - 1, mid + 1, j.y - 1, GRATE);
  const f = A.funnel;
  fill(j.x - 1, f.top, j.x + j.w, j.y - 2, METAL);
  for (let k = 0; k < f.steps; k++) cut(mid - (f.steps - 1 - k), f.top + k, mid + 1 + (f.steps - 1 - k), f.top + k);

  // ---- The way back up, as Sluicegate's: a stair of ledges in the rock west of the rooms from the third room's door to the first's, and a hole in the third room's floor
  // down to the hall.
  const S = A.stairs;
  const [r1, r3] = rooms;
  cut(S.x0, r1.floor - 6, S.x1, r3.floor - 1);
  cut(S.x1 + 1, r1.floor - 4, r1.x0 - 1, r1.floor - 2);
  cut(S.x1 + 1, r3.floor - 4, r3.x0 - 1, r3.floor - 2);
  for (let row = r3.floor - 12, k = 0; row >= r1.floor; row -= 12, k++) fill(k % 2 ? S.x1 - 2 : S.x0, row, k % 2 ? S.x1 : S.x0 + 2, row, ROCK);
  const D = A.down;
  cut(D.x0, r3.floor, D.x1, H.y0 - 1);
  fill(D.x1 - 2, H.y0 - 1, D.x1, H.y0 - 1, ROCK);
  fill(D.x0 + 1, H.y0 + 12, D.x1 - 1, H.y0 + 12, ROCK);

  // ---- The parts, in the order the game steps them: the lever before the flap it drives.
  const parts = [];
  parts.push({ kind: 'valve', id: 'valve1', x: A.valve.x * TILE, y: H.floor * TILE - 16, w: 16, h: 16 });
  parts.push({ kind: 'tank', id: 'tank1', from: 'valve1', ...held });
  parts.push({ kind: 'lever', id: 'lever1', x: A.lever.x, y: A.lever.y, on: false });
  parts.push({ kind: 'flap', id: 'flap1', from: 'lever1', x: F.x, y: F.y, len: F.len, a: 225, b: 315 });
  parts.push({ kind: 'block', id: 'blocks', count: 2, plan: [[[J1.gap, J1.y], [J3.gap, J3.y]]] });
  parts.push({ kind: 'pit', id: 'vessel', x: j.x, y: j.y + 1, w: j.w, h: j.h - 1 });
  const gems = [
    { kind: 'gem', id: 'gem1', x: 20 * TILE, y: (floor1 - 3) * TILE },
    { kind: 'gem', id: 'gem2', x: 23 * TILE, y: (floor3 - 3) * TILE },
    { kind: 'gem', id: 'gem3', x: 51 * TILE, y: (H.floor - 12) * TILE, gold: true },
  ];
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: H.floor * TILE - 40, w: 24, h: 40 };
  parts.push(...gems, exit);
  parts.push({ kind: 'mural', id: 'mural-block', x: 13 * TILE, y: (top1 + 1) * TILE, show: 'block', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-lever', x: 17 * TILE, y: (top1 + 1) * TILE, show: 'lever', until: 'valve1' });
  parts.push({ kind: 'mural', id: 'mural-valve', x: 23 * TILE, y: (H.floor - 9) * TILE, show: 'valve', until: 'valve1' });
  [[18, top1 + 2], [33, floor1 - 3], [36, F.top + 2], [28, J2.y - 3], [18, top3 + 2], [14, H.y0 + 6], [50, H.y0 + 6]].forEach(([tx, ty], i) => parts.push({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  const box = (x0, y0, x1, y1) => [x0 * TILE, y0 * TILE, x1 * TILE, y1 * TILE];
  const place = (say, r) => ({ say, rest: box(r.x0, r.top, r.x1 + 1, r.floor) });
  const hall = { say: 'the hall at the foot', rest: box(H.x0, H.y0, H.x1 + 1, H.floor) };
  const tunnel = { say: 'the second tunnel', rest: box(J2.hole, J2.y - GUTTER, F.left, J2.y) };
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
    score: { part: 'vessel', medals: [{ name: 'gold', score: 0.9 }, { name: 'silver', score: 0.75 }, { name: 'bronze', score: 0.5 }] },
    stages: [
      { name: 'start', worked: [], reach: ['valve1', 'exit', 'lever1', place('the first room', rooms[0]), place('the third room', rooms[1]), tunnel, hall, ...plain], not: [] },
      { name: 'the golden gem', aside: true, worked: [], reach: gold, not: [] },
      // A player in the hall goes back up to the first room and the third by the stair: the proof begins on the hall's floor.
      { name: 'the stairs', aside: true, worked: [], from: { x: 24 * TILE, y: H.floor * TILE - T.playerH }, reach: [place('the first room', rooms[0]), place('the third room', rooms[1])], not: [] },
      { name: 'the water let go', hint: [{ id: 'lever1' }, { id: 'blocks', at: [28, 44] }, { id: 'blocks', at: [30, 116] }, { id: 'valve1' }], worked: ['lever1', 'flap1', 'valve1', 'tank1', 'vessel'], reach: ['exit', hall], not: [] },
    ],
    medals: [],
    splits: [{ event: 'valve', id: 'valve1', say: 'VALVE' }, { event: 'win', id: 'exit', say: 'EXIT' }],
    sky: [{ x: 0, y: 2, w: 64, h: A.terrace - 2 }],
  };
}

export default { id: 'flapper', name: 'Flapper', build };
