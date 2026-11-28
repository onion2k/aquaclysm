// Level seventeen, Sluice: up through five rooms, then the way down ridden. 64 tiles across and 180 down, a tall level; it assumes the twin burner, the magnet and the
// ember, and the player holds blocks. THIS FILE IS BEING BUILT (plans/finale.md, L17): the tower and the ride are drawn first, and the rooms one at a time.
//
// The drawing, which is not the old plan's serpentine (plans/eleven-to-fifteen.md, L15) and why: a room needs a cave nine rows tall to be worked in, a tank over a shelf
// needs eight, and a shelf seven, so a room's piece of the channel does not fit over its cave in thirty rows; and a block set in a gap in the floor of the channel is
// taken back by the rider who passes over it, since a block stops water and not a body. So the level is two columns:
//   - THE TOWER, the west twenty tiles, is the channel from the terrace to the foot, and nothing is worked in it. A section of thirty rows for each room: a tank over a
//     shelf A that runs west to a hole, a shelf B under it that runs east to a gate, a pocket under B's end whose floor is the gate (two tiles of `bars` wired from the
//     great valve) and, under the gate, the head of the next section. The rider falls down the tower from the terrace to the foot, and no part a player works is on the way.
//   - THE CAVES, the east forty tiles, nine rows tall, one on each section's floor. A room's stream is its tank's: A, B and the pocket, and out along the cave's floor to
//     the room's break and its vessel. The gate shut is the pocket's floor, so a room's stream goes on to its cave and comes home; the gate open, the stream, and the rider,
//     fall to the next section's head. So no room's tank reaches the foot, and the wheel there is wound by nothing until the great valve is thrown.
import { sheet, maskOf, TILE, ROCK, HATCH, GLASS, GRATE, EMPTY } from './grid.js';
import { T } from '../tuning.js';

// The floor of each room's cave, the first row of rock under its open air (and the first row of its gate); the terrace is the sixth. A section is thirty rows.
export const F = [null, 165, 137, 109, 81, 53, 25];
// The tower's columns: the shaft of a head and a gate, the hole at the end of shelf A, the way the player drops in from the terrace.
export const TOWER = { x0: 6, x1: 20, head: 17, wide: 5, hole: 6, holeWide: 4, drop: 14 };

export const AT = {
  valveG: { x: 40 },
  plinth: { x: 48 },
  tankG: { x0: 20, y0: 15, x1: 33, y1: 24, o0: 21, o1: 22 },
  // The foot: the chamber the last gate opens into, the wheel under it, and the exit behind a door the wheel winds.
  foot: { top: 167, floor: 177 },
  wheelF: { cx: 19, cy: 172, zone: { x: 17, y: 169, w: 5, h: 7 } },
  doorF: { x: 29, y: 174, w: 3, h: 3 },
  exit: { x: 34 },
};

function build() {
  const { tiles, fill, tank, drain, size } = sheet(64, 180);
  const cut = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, EMPTY);
  fill(0, 0, size.w - 1, size.h - 1, ROCK);
  const A = AT;
  const parts = { valves: [], tanks: [], bars: [], more: [] };

  // The terrace, in the sun, with the great tank standing on its ground over the head of the first shelf, and a hole in the ground west of the tank the player drops through.
  cut(2, 2, 61, F[6] - 1);
  const g = A.tankG;
  cut(g.x0 + 1, g.y0 + 1, g.x1 - 1, g.y1 - 1);
  const heldG = tank(g.x0, g.y0, g.x1, g.y1, g.o0, g.o1);
  fill(g.o0, g.y1, g.o1, g.y1, GRATE);
  parts.tanks.push({ kind: 'tank', id: 'tankG', from: 'valveG', ...heldG });
  parts.valves.push({ kind: 'valve', id: 'valveG', x: A.valveG.x * TILE, y: F[6] * TILE - 16, w: 16, h: 16 });

  // The five sections of the tower, and the cave on each one's floor.
  for (let k = 1; k <= 5; k++) {
    const f = F[k];
    const t = { x0: 4, y0: f - 26, x1: 16, y1: f - 18, o0: 11, o1: 11 };
    cut(t.x0 + 1, t.y0 + 1, t.x1 - 1, t.y1 - 1);
    const held = tank(t.x0, t.y0, t.x1, t.y1, t.o0, t.o1);
    fill(t.o0, t.y1, t.o1, t.y1, GRATE);
    parts.tanks.push({ kind: 'tank', id: `tank${k}`, from: `valve${k}`, ...held });
    parts.valves.push({ kind: 'valve', id: `valve${k}`, x: 30 * TILE, y: f * TILE - 16, w: 16, h: 16 });
    // The head: a shaft two wide from the gate above to shelf A's east end.
    cut(TOWER.head, k === 5 ? F[6] : F[k + 1] + 2, TOWER.head + (k === 5 ? 5 : TOWER.wide - 1), f - 18);
    // Shelf A: five tall and eighteen long, a hole at its west end.
    cut(TOWER.x0, f - 17, TOWER.x1 + (k === 5 ? 2 : 0), f - 13);
    cut(TOWER.hole, f - 12, TOWER.hole + TOWER.holeWide - 1, f - 11);
    // Shelf B: the same, running east to the pocket.
    cut(TOWER.x0, f - 10, TOWER.x1, f - 6);
    cut(TOWER.head, f - 5, TOWER.head + TOWER.wide - 1, f - 4);
    // The pocket, three tall, open on its east to the cave, and the gate that is its floor.
    cut(TOWER.head, f - 3, TOWER.head + TOWER.wide - 1, f - 1);
    cut(TOWER.head, f, TOWER.head + TOWER.wide - 1, f + 1);
    parts.bars.push({ kind: 'bars', id: `gate${k}`, flavour: 'gate', from: 'valveG', x: TOWER.head, y: f, w: TOWER.wide, h: 2 });
    // The pocket's wall to the cave is rock to the floor but for a slot one tile tall at the pocket's top, which the stream that stands over a shut gate runs out
    // of onto the cave's floor. A hatch there was passed by the rider, who is carried over the open gate by the speed of the stream and falls slowly through the
    // water of the fall (11 of 12 starts with the gate seven wide and the hatch beyond it); rock stops them, and they fall down it into the gate.
    cut(TOWER.head + TOWER.wide, f - 3, TOWER.head + TOWER.wide, f - 3);
    cut(TOWER.head + TOWER.wide + 1, f - 9, 61, f - 1);
    drain(52, 60, f);
  }

  // The foot: the chamber under the first gate, the wheel the stream falls through, a drain under it, and the door the wheel winds over the exit.
  const ft = A.foot;
  cut(2, ft.top, 28, ft.floor - 1);
  cut(TOWER.head, F[1] + 2, TOWER.head + TOWER.wide - 1, ft.top);
  const wf = A.wheelF;
  drain(wf.zone.x - 1, wf.zone.x + wf.zone.w, ft.floor);
  parts.more.push({ kind: 'wheel', id: 'wheelF', cx: wf.cx * TILE, cy: wf.cy * TILE, r: 14, zone: { ...wf.zone }, need: 600 });
  cut(29, A.doorF.y, 31, ft.floor - 1);
  cut(32, ft.floor - 5, 40, ft.floor - 1);
  parts.bars.push({ kind: 'bars', id: 'doorF', flavour: 'door', from: 'wheelF', ...A.doorF });
  const exit = { kind: 'exit', id: 'exit', x: A.exit.x * TILE, y: ft.floor * TILE - 40, w: 24, h: 40 };

  // The keel, on its plinth on the terrace by the great valve, with its lesson on the wall behind it.
  const keel = { kind: 'upgrade', id: 'keel', gift: 'keel', x: (A.plinth.x + 0.5) * TILE, y: F[6] * TILE - 14 };
  const murals = [{ kind: 'mural', id: 'mural-keel', x: 52 * TILE, y: 6 * TILE, show: 'keel' }];
  const lamps = [[10, 8], [30, 8], [56, 8], [28, 160], [50, 160], [12, 172], [36, 172]].map(([tx, ty], i) => ({ kind: 'lamp', id: `lamp${i + 1}`, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 }));

  return {
    tiles,
    size,
    base: maskOf(tiles, size.w, size.h),
    start: { x: 26 * TILE, y: F[1] * TILE - T.playerH },
    parts: [...parts.valves, ...parts.bars, ...parts.tanks, ...parts.more, keel, exit, ...murals, ...lamps],
    assumes: ['twin', 'magnet', 'ember'],
    stages: [],
    medals: [],
    splits: [],
    sky: [{ x: 2, y: 2, w: 60, h: F[6] - 2 }],
  };
}

export default { id: 'seventeen', name: 'Sluice', build };
