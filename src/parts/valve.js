// A valve: a handle the player flies into. It opens once and stays open, and its `out` is 1
// from then on, which is what a tank behind a plug waits for. Its box is in level pixels.
//
//   { kind: 'valve', id, x, y, w, h }
export default {
  // A made-up one, for the tools that build a level of every kind: on the floor. Moved, it is open
  // and turning.
  sample: {
    size: [3, 3],
    make: (r) => [{ kind: 'valve', id: r.id('valve'), x: r.X + 4, y: r.floor - 20, w: 16, h: 16 }],
    move: (v, k) => Object.assign(v, { open: k > 0, spin: k, out: k > 0 ? 1 : 0 }),
  },
  // What it says, and the shape of each: see `events` in src/parts/index.js.
  events: { valve: '{index, x, y} a valve was opened' },
  // Flying into it is what works it, so the player must always be able to get to it.
  goal: true,
  create: (def) => ({ ...def, open: false, spin: 0 }),
  box: (v) => v,
  // It is opened in the step before the player moves, as the machines are, so that the plug it
  // opens comes out of the mask in that same step.
  step(v, ctx) {
    if (!v.open && ctx.touching(v)) {
      v.open = true;
      v.out = 1;
      ctx.emit({ type: 'valve', index: v.index, x: v.x + v.w / 2, y: v.y + v.h / 2, id: v.id });
    }
    if (v.open) v.spin = Math.min(1, v.spin + ctx.dt * 2);
  },
};
