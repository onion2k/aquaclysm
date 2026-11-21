// The made-up levels of the ember's rules, for tools/lint.mjs, as tools/lint/levels.js has the rest: a
// corridor two tiles tall under a roof of rock, with a plug of ice for the ember across it. Each is the
// level broken or put right. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

// A room cut out of rock, x 2 to 60 and rows 2 to 55, its floor the top of row 56, and a roof of rock
// over all of it down to row 53, which leaves a corridor two tiles tall. The plug stands across it at tiles 30 to 32.
// `holds` is whether the level assumes the ember, `roofed` whether the rock is over the plug's columns, `floored` whether there is floor at its foot.
const plug = (id, { holds, roofed, floored = true }) => {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 60, 55, EMPTY);
  s.fill(2, 2, 60, 53, ROCK);
  if (!roofed) s.fill(31, 50, 31, 53, EMPTY);
  // The floor taken from under the plug and either side of it: the plug stands in the air over a pit, to be cut from a hover.
  if (!floored) s.fill(26, 56, 36, 58, EMPTY);
  return {
    id,
    tiles: s.tiles,
    base: maskOf(s.tiles),
    start: { x: 3 * TILE, y: 56 * TILE - T.playerH },
    assumes: holds ? ['ember'] : [],
    parts: [{ kind: 'ice', id: 'plug', x: 30, y: 54, w: 3, h: 2, ember: true }],
    stages: [],
    medals: [],
    splits: [],
  };
};

export const EMBER_CASES = [
  { rule: 'a plug for the ember is held by the level', holder: 'ice', broke: 'a level that neither assumes the ember nor has a plinth for it', says: /ice "plug" is a plug for the ember, and the level neither assumes the ember nor has a plinth/, make: (b) => plug('ember-held', { holds: !b, roofed: true }) },
  { rule: 'a plug for the ember is roofed, or a flame from above melts it with no gift', holder: 'ice', broke: 'a hole in the roof over the plug', says: /ice "plug" is a plug for the ember, and the column at tile 31, 54 is open above it/, make: (b) => plug('ember-roof', { holds: true, roofed: !b }) },
  { rule: 'a plug for the ember is cut from a floor, not a hover', holder: 'ice', broke: 'a pit under and either side of the plug, so that it can only be cut from the air', says: /ice "plug" is a plug for the ember, and nothing a player can stand on lies at either side of its foot, at tile 29 or 33, 56/, make: (b) => plug('ember-floor', { holds: true, roofed: true, floored: !b }) },
];
