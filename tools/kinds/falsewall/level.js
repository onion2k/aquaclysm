// The made-up level the false wall is proved in, a registry entry `{ id, name, build() }` as
// src/levels/index.js has them: imported in Node by tools/kinds/falsewall.mjs, and served to the page by
// tools/kinds/lab.js for tools/kinds/falsewall/liquid.mjs. It is not a real level, and none is kept. The
// page loads this file, so it imports nothing a page cannot.
//
//   wall-room   a room 38 tiles wide, its floor the top of row 56, and a wall of rock on its right. In the
//               wall, at the floor, a nook seven tiles wide and two tall in a box nine by four, the false
//               wall's: a hatch two tall as its way in, a lintel of rock over it, the nook's own air beyond,
//               the nook's floor and end wall of rock inside the box so that nothing a gem throws up leaves
//               it, and a golden gem and a gem in the air, further from the room's air than the magnet reaches. A tank
//               over the room's right end, let out by the lamp "tap", pours down its last two columns
//               against the wall, onto a drain along the floor that takes all it pours.
//
// `build(args)` takes `{ plain: true }` for the same level with the nook and no false wall (for the player's
// path through a plain hatch to be held against), `{ gems: [[x, y, gold?]...] }` for gems of its own in the
// nook, in pixels, and `{ drain: false }` for a floor with no drain, and `{ sky: true }` for the room, the wall and the nook open to the sun.
import { sheet, maskOf, TILE, W, H, ROCK, HATCH } from '../../../src/levels/grid.js';
import { T } from '../../../src/tuning.js';

export const FLOOR = 56;
// The false wall's box, in tiles, and the way in's column and rows.
export const BOX = { x: 40, y: 53, w: 9, h: 4 };
export const WAY = { x: 40, y0: 54, y1: 55 };
// The nook's air, in tiles, and where the gem and the golden gem are in it, in pixels.
export const NOOK = { x0: 41, x1: 47, y0: 54, y1: 55 };
export const GEM_AT = { x: 47 * TILE + 4, y: 55 * TILE + 4 };
export const GOLD_AT = { x: 46 * TILE + 4, y: 55 * TILE + 4 };
// The tank's insides and its mouth, and the drain along the floor under it, in tiles.
export const FEED = { x0: 30, y0: 30, x1: 39, y1: 42, o0: 37, o1: 38 };
export const DRAIN = { x0: 33, x1: 39, y: 56 };

export const room = {
  id: 'wall-room',
  name: 'Wall room',
  build({ plain = false, gems = null, drain = true, sky = false } = {}) {
    const { tiles, fill, tank, drain: drainBrush } = sheet();
    // A room 58 tiles wide, its floor the top of row 56, walled on every side, its right third rock.
    fill(0, 0, W - 1, 1, ROCK);
    fill(0, FLOOR, W - 1, H - 1, ROCK);
    fill(0, 0, 1, H - 1, ROCK);
    fill(60, 0, W - 1, H - 1, ROCK);
    fill(BOX.x, 2, 59, FLOOR - 1, ROCK);
    // The nook, and the hatch that is its way in.
    fill(NOOK.x0, NOOK.y0, NOOK.x1, NOOK.y1, 0);
    fill(WAY.x, WAY.y0, WAY.x, WAY.y1, HATCH);
    if (drain) drainBrush(DRAIN.x0, DRAIN.x1, DRAIN.y);
    const feed = tank(FEED.x0, FEED.y0, FEED.x1, FEED.y1, FEED.o0, FEED.o1);
    const inside = gems ?? [[GOLD_AT.x, GOLD_AT.y, true], [GEM_AT.x, GEM_AT.y]];
    const parts = [
      { kind: 'lamp', id: 'tap', x: 20 * TILE, y: 30 * TILE },
      { kind: 'tank', id: 'feed', from: 'tap', ...feed },
      ...(plain ? [] : [{ kind: 'falsewall', id: 'secret', ...BOX }]),
      ...inside.map(([x, y, gold], i) => ({ kind: 'gem', id: `nook${i}`, x, y, ...(gold ? { gold: true } : {}) })),
    ];
    // `sky` opens the whole room, the wall and the nook to the sun, for a picture of it in the day.
    return { tiles, base: maskOf(tiles), start: { x: 5 * TILE, y: FLOOR * TILE - T.playerH }, parts, stages: [], medals: [], splits: [], ...(sky ? { sky: [{ x: 2, y: 2, w: 58, h: 54 }] } : {}) };
  },
};
// The same level in the day, for tools/look.mjs: the cave is the one above.
export const sunny = { id: 'wall-room-sun', name: 'Wall room in the sun', build: () => room.build({ sky: true }) };
export const LABS = [room, sunny];
