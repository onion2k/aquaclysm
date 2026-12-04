// What is seen of a vine: the wire it is trained up, painted once from its foot to the height it
// will reach, so a shoot at the foot of a wall says where a climb will be; the stem, as tall as it
// has drunk, so the tip is seen to push up while water runs at its foot, a drop glinting at it
// then; a leaf at each tile it has grown, unfurling over a few frames as it comes out, and a nub
// where one waits for room; and a bud at its tip that opens into a flower once it is grown full.
// It does not sway: a picture is not told the motion setting, and a vine that swayed with motion
// still would be a thing that moves when the player asked for nothing to.
import { TILE } from '../level.js';
import { C } from '../palette.js';
import { T } from '../tuning.js';
import { sprite, seen, inTiles } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them.
// A vine's tip glows faintly, so a shoot is seen in the dark, and more while it drinks; and its
// flower once it is grown.
const LIGHTS = {
  vineTip: { radius: 14, strength: 0.3, rgb: [0.45, 1, 0.5] },
  vineBloom: { radius: 28, strength: 0.7, rgb: [1, 0.85, 0.45] },
};
// Its drawing's numbers, lent to `DRAW` in src/draw.js: how long a leaf takes to unfurl, in the
// game's seconds.
const PICTURE = { vineUnfurl: 0.3 };

const KEY = { l: C.lime, g: C.green, t: C.teal, y: C.yellow, o: C.orange, w: C.white, s: C.sky };
// A leaf as it unfurls, pointing right from the stem on its stalk, its top the ledge stood on:
// curled, half open, and open. The first three columns are the stalk, over the stem's side of its
// tile; the rest is the tile beside the stem that is solid. A left leaf is the same turned over.
const STALK = 3;
const LEAF = [
  ['...ll', 'ggggt'],
  ['...llll', 'gggggll', '.....t.'],
  ['....llllll.', 'ggggggllll.', '....ggggg..', '......tt...'],
];
// A leaf that waits for room: a nub on the stem.
const NUB = ['l', 't'];
// The tip while it grows, a bud; and once grown, the flower it opens into.
const BUD = ['.l.', 'glg', '.g.'];
const FLOWER = ['.y.y.', 'yyoyy', '.yyy.', '..g..'];
// A shoot at the foot, before it has grown a tile.
const SHOOT = ['.l...l.', '.ll.ll.', '..lgl..', '...g...', '...g...'];
const DROP = ['s', 'w'];

// The stem's column in level pixels: the middle of its tile, a pixel left of it on alternate tiles.
const stemX = (v, k) => v.x * TILE + 3 + (k % 2 ? 0 : 1);

export default {
  // Its foot, where the water is wanted.
  mark: (v) => ({ x: v.x * TILE + 4, y: (v.y + 1) * TILE }),
  knobs: { lights: LIGHTS, picture: PICTURE },
  depth: 20,
  // The states a player must tell apart, for tools/shapes.mjs: a shoot, half grown, and full
  // grown, told by its height and by the bud open at its top.
  pairs: [
    { name: 'a shoot and half grown', a: (v) => grow(v, 0), b: (v) => grow(v, 0.5) },
    { name: 'half grown and full grown', a: (v) => grow(v, 0.5), b: (v) => grow(v, 1) },
    { name: 'a shoot and full grown', a: (v) => grow(v, 0), b: (v) => grow(v, 1) },
  ],
  // The wire it is trained up, bolted at its foot and stapled every other tile to its top.
  paint({ back: x }, v) {
    const x0 = v.x * TILE + 4;
    const foot = (v.y + 1) * TILE;
    const top = (v.y + 1 - v.height) * TILE - 6;
    x.fillStyle = C.slate;
    x.fillRect(x0, top, 1, foot - top);
    x.fillStyle = C.steel;
    for (let y = foot - TILE * 2; y > top; y -= TILE * 2) x.fillRect(x0 - 1, y, 3, 1);
    x.fillRect(x0 - 1, top, 3, 2);
    // The bolt it is fixed with at its foot, and roots in the cracks either side.
    x.fillStyle = C.steel;
    x.fillRect(x0 - 2, foot - 3, 5, 2);
    x.fillStyle = C.silver;
    x.fillRect(x0 - 1, foot - 3, 1, 1);
    x.fillStyle = C.teal;
    x.fillRect(x0 - 5, foot - 1, 3, 1);
    x.fillRect(x0 + 3, foot - 1, 4, 1);
    x.fillRect(x0 - 6, foot - 2, 1, 1);
    x.fillRect(x0 + 6, foot - 2, 1, 1);
  },
  front(ctx, v, game, view) {
    const foot = (v.y + 1) * TILE;
    const tall = Math.round(v.grown * TILE);
    if (!seen(view, (v.x - 1) * TILE, foot - tall - 8, TILE * 3, tall + 9)) return;
    if (tall < 3) {
      sprite(ctx, SHOOT, v.x * TILE + 1, foot - SHOOT.length, false, KEY);
      if (v.drinking) sprite(ctx, DROP, v.x * TILE + 4, foot - SHOOT.length - 3, false, KEY);
      return;
    }
    // The stem, a tile at a time up to its tip, in two tones.
    for (let k = 1; (k - 1) * TILE < tall; k++) {
      const y1 = foot - (k - 1) * TILE;
      const y0 = Math.max(foot - tall, foot - k * TILE);
      const sx = stemX(v, k);
      ctx.fillStyle = C.green;
      ctx.fillRect(sx, y0, 2, y1 - y0);
      ctx.fillStyle = C.teal;
      ctx.fillRect(sx + (k % 2 ? 1 : 0), y0, 1, y1 - y0);
    }
    // A leaf at each whole tile: out, unfurled as far as its time out says; or a nub, waiting.
    const whole = Math.min(v.height, Math.floor(v.grown + 1e-9));
    for (let k = 1; k <= whole; k++) {
      const side = v.lean === 'left' ? -1 : v.lean === 'right' ? 1 : k % 2 ? 1 : -1;
      const top = foot - k * TILE;
      const at = v.leaves[k - 1];
      if (at === null) {
        sprite(ctx, NUB, side > 0 ? stemX(v, k) + 2 : stemX(v, k) - 1, top, false, KEY);
        continue;
      }
      const age = (game.time - at) / PICTURE.vineUnfurl;
      const rows = LEAF[age >= 1 || age < 0 ? 2 : age >= 0.5 ? 1 : 0];
      const w = rows[0].length;
      sprite(ctx, rows, side > 0 ? (v.x + 1) * TILE - STALK : v.x * TILE + STALK - w, top, side < 0, KEY);
    }
    // Its tip: a bud while it grows, a drop glinting on it while it drinks; the flower once grown.
    const sx = stemX(v, Math.max(1, Math.ceil(v.grown)));
    if (v.full) sprite(ctx, FLOWER, sx - 2, foot - tall - FLOWER.length + 1, false, KEY);
    else {
      sprite(ctx, BUD, sx - 1, foot - tall - BUD.length + 1, false, KEY);
      if (v.drinking) sprite(ctx, DROP, sx, foot - tall - BUD.length - 2, false, KEY);
    }
  },
  lights(v, game, put) {
    const tip = (v.y + 1) * TILE - v.grown * TILE;
    if (v.full) put(v.x * TILE + 4, tip - 2, LIGHTS.vineBloom);
    else put(v.x * TILE + 4, tip - 2, LIGHTS.vineTip, v.drinking ? 1 : 0.5);
  },
  keep: (v) => ({ chains: [inTiles(v.x - 2, v.y - v.height - 1, 5, v.height + 2)], mushrooms: [inTiles(v.x - 2, v.y - v.height, 5, v.height + 1)] }),
};

// A made-up vine put k of the way grown, every leaf it has grown out long ago, for its pairs.
function grow(v, k) {
  v.grown = k * v.height;
  v.drunk = v.grown * (v.need ?? T.vineNeed);
  v.leaves = Array.from({ length: v.height }, (_, i) => (i < Math.floor(v.grown) ? -10 : null));
  v.full = k >= 1;
  v.drinking = false;
  v.out = k;
}
