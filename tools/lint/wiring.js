// The made-up levels the proof's wiring lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. Each is cut out of
// solid rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56. Not a check, which is why it is
// not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, METAL, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

function level(id, paint, stages = []) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages, medals: [], splits: [] };
}
const tap = { kind: 'lever', id: 'tap', x: 4, y: 54, on: true };

// Two tanks side by side, each opened by a lever: `broken` leaves the second lever driving nothing, and
// put right it drives the second tank.
const twoTaps = (id, broken) =>
  level(id, ({ tank }) => [
    tap,
    { kind: 'lever', id: 'idle', x: 8, y: 54 },
    { kind: 'tank', id: 'first', from: 'tap', ...tank(14, 10, 26, 21, 19, 20) },
    { kind: 'tank', id: 'second', from: broken ? 'tap' : 'idle', ...tank(34, 10, 46, 21, 39, 40) },
  ]);

// A tank over a sump, a pipe from it to a spout over a basin on the floor with a drain, pumped by the
// lever, and a pit in the basin that only that pipe's water comes to. The stage names the pit; `pumped`
// names the lever too, as it must.
const pumpedPit = (id, pumped) =>
  level(
    id,
    ({ fill, tank, drain }) => {
      fill(27, 51, 27, 55, METAL);
      fill(33, 51, 33, 55, METAL);
      drain(6, 14, 55);
      return [
        tap,
        { kind: 'tank', id: 'feed', from: 'tap', ...tank(24, 30, 36, 41, 29, 31) },
        { kind: 'pipe', id: 'pipe', mouth: { x: 28, y: 55, w: 5, h: 1 }, spout: { x: 10, y: 20, to: 'down' }, pump: 'pumper' },
        { kind: 'lever', id: 'pumper', x: 8, y: 54 },
        { kind: 'pit', id: 'basin', x: 6, y: 50, w: 9, h: 5 },
      ];
    },
    [{ name: 'filled', holds: [], worked: pumped ? ['basin', 'pumper'] : ['basin'], reach: [], not: [] }],
  );

// A tank over a sump, a pipe from it pumped by the lever to a spout over a walled basin on the floor, whose
// right wall is lower than its left so that it spills onto a drain beyond: the basin holds what its width
// says (`wallX`, the tall wall's column), and the tank must lay more than the basin keeps.
const keptBasin = (id, wallX) =>
  level(id, ({ fill, tank, drain }) => {
    fill(27, 51, 27, 55, METAL);
    fill(33, 51, 33, 55, METAL);
    fill(wallX, 40, wallX, 55, METAL);
    fill(15, 48, 15, 55, METAL);
    drain(16, 22, 55);
    return [
      tap,
      { kind: 'tank', id: 'feed', from: 'tap', ...tank(24, 30, 36, 41, 29, 31) },
      { kind: 'pipe', id: 'pipe', mouth: { x: 28, y: 55, w: 5, h: 1 }, spout: { x: 10, y: 20, to: 'down' }, pump: 'tap' },
    ];
  });

export const WIRING_CASES = [
  { rule: 'a lever is wired to something', holder: 'lever', broke: 'a second lever no part is wired to', says: /the lever "idle" at tile 8, 54 drives nothing/, make: (b) => twoTaps('lever-wired', b) },
  { rule: "a stage that works a pit a pump fills works the pump's part", holder: 'the level', broke: 'the stage naming the pit and not the lever that pumps its pipe', says: /the pit "basin" at tile 6, 50 is filled only by the pipe "pipe", which is pumped by "pumper", and the stage "filled" works the pit and not "pumper"/, make: (b) => pumpedPit('pit-pumped', !b) },
  { rule: 'the water over pumped pipes holds what their vessels keep, and a stream over', holder: 'the level', broke: 'a basin nine tiles wide under a tank that lays less than it keeps', says: /the pipes "pipe" are pumped by levers, and keep for good what their vessels hold when full, about \d+ particles; "feed" lay \d+, and want 1\.4 times that/, make: (b) => keptBasin('vessel-kept', b ? 5 : 9) },
];
