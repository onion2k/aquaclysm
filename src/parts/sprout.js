// A sprout, at { x, y }, the middle of it in level pixels, standing on the ground. Water that
// lies or runs around it is drunk, and when it has drunk enough it flowers, once, and is
// counted with the level's other flowers. Its `out` is 1 once it has flowered.
//
//   { kind: 'sprout', id, x, y }
import { CELL } from '../levels/grid.js';
import { T } from '../tuning.js';

export default {
  // A made-up one, for the tools that build a level of every kind: on the floor. Moved, it drinks
  // and flowers; lively, it is in flower, and quiet, shut.
  sample: {
    size: [3, 3],
    make: (r) => [{ kind: 'sprout', id: r.id('sprout'), x: r.X + 12, y: r.floor - T.sproutH / 2 }],
    move: (s, k) => Object.assign(s, { water: k, open: k >= 1, out: k >= 1 ? 1 : 0 }),
    lively: (s) => (s.open = true),
    quiet: (s) => (s.open = false),
  },
  // Its count is kept by the game as `game.tally.blooms`.
  tally: 'blooms',
  events: { bloom: '{x, y, index} a sprout was watered into flower' },
  create: (def) => ({ ...def, water: 0, open: false }),
  // A sprout's box stands on the ground it grows from, so it counts what lies or runs there.
  probes(s) {
    const x0 = Math.floor((s.x - T.sproutBoxW / 2) / CELL);
    const y1 = Math.floor((s.y + T.sproutH / 2) / CELL);
    return [[x0, y1 - T.sproutBoxH / CELL, x0 + T.sproutBoxW / CELL, y1]];
  },
  // It drinks once the player has moved, as gems are taken, and not after the exit: what is
  // counted after it would not be what was saved as the best. It does not move, so a late
  // reading is still a reading of the right place.
  after(s, ctx) {
    if (s.open) return;
    // What it has drunk is kept, so water thrown at it a splash at a time adds up.
    const n = ctx.readings[0][0];
    if (n >= T.sproutSip) s.water = Math.min(1, s.water + (Math.min(n, T.sproutGulp) * ctx.dt) / T.sproutThirst);
    if (s.water < 1) return;
    s.open = true;
    s.out = 1;
    ctx.score();
    ctx.emit({ type: 'bloom', x: s.x, y: s.y, index: s.index, id: s.id });
  },
};
