// What is seen of a sprout: it stands taller the more it has drunk, so water thrown at it is
// seen to count, with a drop hanging over it until it flowers, which is all the asking it does;
// and it glows faintly as it drinks and fully in flower. Its flower is kept here for the
// readouts to show it too.
import { T } from '../tuning.js';
import { C } from '../palette.js';
import { sprite, seen, around } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them.
// A sprout glows faintly as it drinks, and fully in flower.
const LIGHTS = {
  sprout: { radius: 16, strength: 0.35, rgb: [0.4, 1, 0.5] },
  bloom: { radius: 34, strength: 0.85, rgb: [1, 0.8, 0.45] },
};

// A sprout at each stage of its drink: wilted, standing, in bud; and in flower, on its stalk.
// Each is drawn from its foot up, so the stages can be different heights.
export const PLANT_KEY = { t: C.teal, g: C.green, l: C.lime, r: C.red, o: C.orange, y: C.yellow, w: C.white };
const SPROUT = [
  ['...tt....', '..t..t...', '..t..o...', '..t......', '.tgt.....', '..g......'],
  ['.l.....l.', '.ll.g.ll.', '..llgll..', '....g....', '....g....', '....g....'],
  ['....y....', '...ygy...', '....g....', '.l..g....', '.ll.g..l.', '..llg.ll.', '....gll..', '....g....', '....g....'],
];
export const FLOWER = ['..rr.rr..', '.rorrror.', '.rryyyrr.', '..rywyr..', '.rryyyrr.', '.rorrror.', '..rr.rr..'];
const STALK = ['....g....', '.ll.g....', '..llg.ll.', '....gll..', '....g....'];
const DROP = ['.S.', '.S.', 'SSS', 'SWS', '.S.'];
const DROP_KEY = { S: C.sky, W: C.white };

export default {
  knobs: { lights: LIGHTS },
  depth: 20,
  // The states a player must tell apart, for tools/shapes.mjs: dry, watered, and in flower.
  pairs: [
    { name: 'dry and watered', a: (s) => Object.assign(s, { water: 0, open: false, out: 0 }), b: (s) => Object.assign(s, { water: 0.6, open: false, out: 0 }) },
    { name: 'watered and in bloom', a: (s) => Object.assign(s, { water: 0.6, open: false, out: 0 }), b: (s) => Object.assign(s, { water: 1, open: true, out: 1 }) },
    { name: 'dry and in bloom', a: (s) => Object.assign(s, { water: 0, open: false, out: 0 }), b: (s) => Object.assign(s, { water: 1, open: true, out: 1 }) },
  ],
  front(ctx, s, game, view) {
    const time = game.time;
    const foot = Math.round(s.y + T.sproutH / 2);
    const x = Math.round(s.x) - 4;
    if (!seen(view, x - 2, foot - 24, 13, 26)) return;
    if (s.open) {
      const sway = Math.round(Math.sin(time * 2 + s.x * 0.1));
      sprite(ctx, STALK, x, foot - STALK.length, false, PLANT_KEY);
      sprite(ctx, FLOWER, x + sway, foot - STALK.length - FLOWER.length, false, PLANT_KEY);
      return;
    }
    const rows = SPROUT[s.water <= 0 ? 0 : s.water < 0.5 ? 1 : 2];
    sprite(ctx, rows, x, foot - rows.length, false, PLANT_KEY);
    if (Math.floor(time * 1.6 + s.x) % 3 !== 0) sprite(ctx, DROP, x + 3, foot - rows.length - 8 + (Math.floor(time * 3.2 + s.x) % 2), false, DROP_KEY);
  },
  lights(s, game, put) {
    if (s.open) put(s.x, s.y, LIGHTS.bloom, 0.9 + 0.1 * Math.sin(game.time * 3 + s.index));
    else if (s.water > 0) put(s.x, s.y, LIGHTS.sprout, Math.min(1, s.water));
  },
  keep: (s) => ({ mushrooms: [around(s.x, s.y, 28)] }),
};
