// The made-up levels the false wall's lessons are broken in, for tools/lint.mjs, as tools/lint/levels.js
// has the rest: for each rule, a level built to break it and the same level put right. Each is a room cut
// out of solid rock, x 2 to 59 and rows 2 to 55, its floor the top of row 56, with a wall of rock on its
// right from x 40 in which the nook is. Not a check, which is why it is not an .mjs.
import { sheet, maskOf, TILE, W, H, ROCK, EMPTY, HATCH, DRAINPIT } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';

// The false wall's box, its way in and its nook, in tiles, as tools/kinds/falsewall/level.js has them.
const BOX = { x: 40, y: 53, w: 9, h: 4 };

function level(id, paint) {
  const s = sheet();
  s.fill(0, 0, W - 1, H - 1, ROCK);
  s.fill(2, 2, 59, 55, EMPTY);
  s.fill(40, 2, 59, 55, ROCK);
  const parts = paint(s) ?? [];
  return { id, tiles: s.tiles, base: maskOf(s.tiles), start: { x: 3 * TILE, y: 56 * TILE - T.playerH }, parts, stages: [], medals: [], splits: [] };
}

// A nook in the wall with a golden gem in it. `wrong` breaks one lesson: 'outside' makes the box run off the bottom
// of the level, where put right it is inside it; 'noway' leaves the way in plain rock, where put right it is a hatch;
// 'closed' makes the hatch's other side rock, where put right it opens on the room; 'tank' puts a source of water in
// the box (a tank, with a lamp to open it), where put right there is none; 'drain' lays a drain in the nook, where
// put right it does not; 'magnet' puts the gem two tiles in from the hatch, within the magnet's reach of the room's
// air, where put right it is five tiles in; 'edge' puts the gem three pixels from the box's edge, where put right it
// is well inside. 'through' and 'deep' cover the way in alone, the nook left in sight: 'through' puts the gem two tiles
// in from the hatch, where a player in the room draws it out through the wall, and 'deep', put right, five tiles in.
const nook = (id, wrong = '') =>
  level(id, ({ fill, tank }) => {
    fill(41, 54, 47, 55, EMPTY);
    if (wrong !== 'noway') fill(40, 54, 40, 55, HATCH);
    if (wrong === 'closed') fill(39, 54, 39, 55, ROCK);
    if (wrong === 'drain') {
      fill(44, 55, 45, 55, DRAINPIT);
    }
    const parts = [];
    if (wrong === 'tank') {
      // A tank inside the box: its floor on the nook's floor row, a lamp to open it.
      const t = tank(41, 53, 47, 56, 43, 44);
      parts.push({ kind: 'lamp', id: 'tap', x: 10 * TILE, y: 10 * TILE }, { kind: 'tank', id: 'tank', from: 'tap', ...t });
    }
    // 'edge' puts the gem three pixels in from the box's right edge, where put right it is a tile and more in.
    const gem = wrong === 'magnet' || wrong === 'through' ? 42 * TILE + 4 : wrong === 'edge' ? 49 * TILE - 3 : 46 * TILE + 4;
    parts.push({ kind: 'gem', id: 'prize', x: gem, y: 55 * TILE + 4, gold: true });
    const box = wrong === 'outside' ? { ...BOX, h: 14 } : wrong === 'through' || wrong === 'deep' ? { x: 40, y: 54, w: 1, h: 2 } : BOX;
    parts.push({ kind: 'falsewall', id: 'secret', ...box });
    return parts;
  });

export const FALSEWALL_CASES = [
  { rule: 'a false wall lies inside the level', holder: 'falsewall', broke: 'a box that runs off the bottom of the level', says: /the false wall "secret" at tile 40, 53 .* is not inside the level/, make: (b) => nook('wall-outside', b ? 'outside' : '') },
  { rule: 'a false wall holds a hatch with open air beside it outside the box, to go in by', holder: 'falsewall', broke: 'a nook with no way in but rock', says: /the false wall "secret" at tile 40, 53 holds no way in/, make: (b) => nook('wall-noway', b ? 'noway' : '') },
  { rule: 'a false wall holds a hatch with open air beside it outside the box, to go in by', holder: 'falsewall', broke: 'a hatch with rock in front of it', says: /the false wall "secret" at tile 40, 53 holds no way in/, make: (b) => nook('wall-closed', b ? 'closed' : '') },
  { rule: 'a false wall holds no source of water', holder: 'falsewall', broke: 'a tank inside the box', says: /the false wall "secret" at tile 40, 53 holds the source "tank"/, make: (b) => nook('wall-tank', b ? 'tank' : '') },
  { rule: 'a false wall holds no drain', holder: 'falsewall', broke: 'a drain in the nook', says: /the false wall "secret" at tile 40, 53 holds a drain at tile 44, 55/, make: (b) => nook('wall-drain', b ? 'drain' : '') },
  { rule: 'a gem in a place a part hides is further than the magnet reaches from the open air outside it', holder: 'gem', broke: 'a gem two tiles in from the hatch, in a place a false wall hides', says: /the gem "prize" at 340, 444, in the place the part "secret" hides, is 20 pixels from the open air outside it, which is within the magnet's reach/, make: (b) => nook('wall-magnet', b ? 'magnet' : '') },
  { rule: 'a gem beyond a place a part hides is not drawn out through it by the magnet', holder: 'gem', broke: 'a gem two tiles in from a hatch that a false wall covers alone', says: /the gem "prize" at 340, 444 would be drawn by the magnet through the place the part "secret" hides, to a player standing outside it at \d+, \d+/, make: (b) => nook('wall-through', b ? 'through' : 'deep') },
  { rule: 'a gem in a place a part hides is far enough inside it for what it throws up to stay inside', holder: 'gem', broke: 'a gem three pixels from the edge of a place a false wall hides', says: /the gem "prize" at 389, 444, in the place the part "secret" hides, is 3 pixels from the edge of it, where a glint it throws can leave it/, make: (b) => nook('wall-edge', b ? 'edge' : '') },
];
