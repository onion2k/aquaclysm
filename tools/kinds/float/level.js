// The made-up levels the float valve is proved in, registry entries `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/float.mjs and tools/lint/float.js, and
// served to the page by tools/kinds/lab.js for tools/kinds/float/liquid.mjs. They are not real levels,
// and none is kept. The page loads this file, so it imports nothing a page cannot.
//
// Each is one room, its floor the top of row 56. A tank hangs over a basin, its mouth over the middle
// of the basin, and the basin is a shaft of rock eight tiles wide with a floor of `bars` two tiles thick
// across the whole of its foot, and under the bars a drain at the foot of the shaft, so water that falls
// through goes back to the tank. A float watches the basin's water; a lamp a check throws is wired to
// what the float does not drive.
//
//   float-fill   the float calls 'fill' and the tank is wired from it. The bars are wired from the lamp
//                "let", which a check throws to drain the basin.
//   float-tide-N the float calls 'drain' and the bars are wired from it, N tiles wide (the rest of the
//                basin's floor is rock), the tank wired from the lamp "run", which a check throws on
//                and leaves on: a tide, if the floor lets water go faster than the tank pours it in.
import { sheet, maskOf, TILE, W, H, ROCK } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

// Where things are, in tiles. The tank's inside, its mouth (the plug's columns), the basin's inside (the
// float's box), the walls either side of it, its floor and the drain.
export const TANK = { x0: 18, y0: 3, x1: 40, y1: 14, o0: 28, o1: 29 };
export const BASIN = { x0: 25, x1: 32, top: 22, floor: 40 };
export const WALLS = { left: 24, right: 33, top: 15 };
export const FLOOR = 56;
// The basin's float: the box in tiles, its lines, and how many cells of water it holds at rest.
export const FLOAT = { x: BASIN.x0, y: BASIN.top, w: BASIN.x1 - BASIN.x0 + 1, h: BASIN.floor - BASIN.top, high: 0.6, low: 0.2 };
// The width of the tank's mouth, in tiles.
export const MOUTH = TANK.o1 - TANK.o0 + 1;

const lamp = (id, x) => ({ kind: 'lamp', id, x: x * TILE, y: 30 * TILE });

// The room: walled round, a shaft under the tank, a drain at its foot, and a floor over the shaft whose
// opening is `gap` tiles wide, in the middle of the basin's floor. `parts` makes what is in it.
function room(id, name, gap, parts, mouth = MOUTH) {
  return {
    id,
    name,
    build() {
      const { tiles, fill, tank, drain } = sheet();
      fill(0, 0, W - 1, 1, ROCK);
      fill(0, FLOOR, W - 1, H - 1, ROCK);
      fill(0, 0, 1, H - 1, ROCK);
      fill(60, 0, W - 1, H - 1, ROCK);
      // The shaft's walls, from over the basin to the floor.
      fill(WALLS.left, WALLS.top, WALLS.left, FLOOR - 1, ROCK);
      fill(WALLS.right, WALLS.top, WALLS.right, FLOOR - 1, ROCK);
      // The floor of the basin is rock but for the gap, which a part of bars fills, in the middle.
      const g0 = BASIN.x0 + Math.floor((BASIN.x1 - BASIN.x0 + 1 - gap) / 2);
      if (g0 > BASIN.x0) fill(BASIN.x0, BASIN.floor, g0 - 1, BASIN.floor + 1, ROCK);
      if (g0 + gap <= BASIN.x1) fill(g0 + gap, BASIN.floor, BASIN.x1, BASIN.floor + 1, ROCK);
      drain(BASIN.x0, BASIN.x1, FLOOR);
      const o0 = 29 - Math.ceil(mouth / 2);
      const feed = tank(TANK.x0, TANK.y0, TANK.x1, TANK.y1, o0, o0 + mouth - 1);
      const door = { kind: 'bars', id: 'floor', flavour: 'door', x: g0, y: BASIN.floor, w: gap, h: 2 };
      return { tiles, base: maskOf(tiles), start: { x: 6 * TILE, y: FLOOR * TILE - T.playerH }, parts: parts(feed, door), stages: [], medals: [], splits: [] };
    },
  };
}

export const fill = room('float-fill', 'Float, filling', BASIN.x1 - BASIN.x0 + 1, (feed, door) => [
  lamp('let', 12),
  { kind: 'float', id: 'float', ...FLOAT, calls: 'fill' },
  { ...door, from: 'let' },
  { kind: 'tank', id: 'feed', from: 'float', ...feed },
]);

// A tide with a floor `gap` tiles wide.
export const tide = (gap, { mouth = MOUTH, ...extra } = {}) =>
  room(
    mouth === MOUTH ? `float-tide-${gap}` : `float-tide-${gap}-of-${mouth}`,
    `Float, a tide ${gap} wide under a mouth ${mouth} wide`,
    gap,
    (feed, door) => [
      lamp('run', 12),
      { kind: 'float', id: 'float', ...FLOAT, calls: 'drain', ...extra },
      { ...door, from: 'float' },
      { kind: 'tank', id: 'feed', from: 'run', ...feed },
    ],
    mouth,
  );

// The widths of a tide's floor that are made, one to eight.
export const GAPS = [1, 2, 3, 4, 5, 6, 8];
// And the same under a mouth one, three and four tiles wide, for the rule on how wide a floor must be.
export const MOUTHS = [1, 3, 4];
export const LABS = [fill, ...GAPS.map((g) => tide(g)), ...MOUTHS.flatMap((m) => [1, 2, 3, 4, 5, 6, 8].map((g) => tide(g, { mouth: m })))];
export default LABS;
