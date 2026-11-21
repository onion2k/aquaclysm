// The made-up levels the float valve's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. The tide's are
// the made-up levels of tools/kinds/float/level.js, which the float's check on the liquid measures. Not a
// check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';
import { tide } from '../kinds/float/level.js';

// A level of rock with one room cut out of it, x 2 to 60 and rows 2 to 55, its floor the top of row 56.
function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// A float over the floor with a tank over it, its mouth over the middle, wired from the float. `wrong`
// breaks one lesson: 'fed' leaves out the tank; 'lines' puts the line it fills to under the line it comes
// on at.
const room = (id, wrong = '') =>
  level(id, ({ tank }) => {
    const float = { kind: 'float', id: 'float', x: 26, y: 40, w: 8, h: 14, ...(wrong === 'lines' ? { high: 0.2, low: 0.6 } : {}) };
    if (wrong === 'fed') return [float];
    return [float, { kind: 'tank', id: 'feed', from: 'float', ...tank(22, 20, 38, 30, 29, 30) }];
  });

// A float that calls 'drain' under a tank that runs, a floor of bars wired from it. Wrong, it has none.
const drainRoom = (id, wrong) =>
  level(id, ({ tank }) => {
    const parts = [tap, { kind: 'float', id: 'float', x: 26, y: 40, w: 8, h: 14, calls: 'drain' }, { kind: 'tank', id: 'feed', from: 'tap', ...tank(22, 20, 38, 30, 29, 30) }];
    if (!wrong) parts.push({ kind: 'bars', id: 'floor', flavour: 'door', from: 'float', x: 26, y: 54, w: 8, h: 1 });
    return parts;
  });

// A tide, as the float's check measures one: a basin under a tank's mouth two tiles wide, and a floor.
const lab = (entry) => ({ id: entry.id, ...entry.build() });

// A float with a tank over it, and a pit: over its columns, or beside them.
const stacked = (id, wrong) =>
  level(id, ({ tank }) => [
    { kind: 'float', id: 'low', x: 26, y: 40, w: 8, h: 14 },
    { kind: 'tank', id: 'feed', from: 'low', ...tank(22, 20, 38, 30, 29, 30) },
    { kind: 'pit', id: 'up', x: wrong ? 26 : 44, y: 6, w: 8, h: 10 },
  ]);

export const FLOAT_CASES = [
  { rule: "a pit is not over the water of a float below it", holder: 'pit', broke: 'a pit in the columns of a float lower down', says: /pit "up" at tile 26, 6 stands over the columns of the float "low" at tile 26, 40/, make: (b) => stacked('pit-stacked', b) },
  { rule: "a float's basin is fed by something", holder: 'float', broke: 'no tank over it', says: /float "float" at tile 26, 40 is fed by nothing/, make: (b) => room('float-fed', b ? 'fed' : '') },
  { rule: "a float's low line is under its high line", holder: 'float', broke: 'its low line over its high one', says: /float "float" at tile 26, 40 has low 0.6 and high 0.2/, make: (b) => room('float-lines', b ? 'lines' : '') },
  { rule: "a float that calls 'drain' drives something", holder: 'float', broke: 'no floor wired from it', says: /float "float" at tile 26, 40 calls 'drain' and drives nothing/, make: (b) => drainRoom('float-drives', b) },
  { rule: "a tide's floor is as wide as the mouth that pours into its basin", holder: 'float', broke: 'a floor one tile wide under a mouth of two', says: /float "float" at tile 25, 22 drives "floor", a floor 1 tiles wide, under tanks whose mouths are 2 tiles wide: a tide's floor is at least as wide as what pours in, 2 tiles here/, make: (b) => lab(tide(b ? 1 : 8)) },
];
