// A made-up kind for the ice's check, never in a real level: a box of cells, in its entry as
// `box: [x0, y0, x1, y1]`, in which the liquid is counted and the ice is counted, so that the
// check can see where water is let go. A frozen particle is not counted by any sensor, which is
// why the ice in the box is counted beside it, as a bucket would weigh it (`ctx.ice(box)` cells
// of ice, each weighing what a resting cell of water does, `T.rest` particles).
//
//   { kind: 'gauge', id, box }
import '../../steady.mjs';
export default {
  create: (def) => ({ ...def, count: 0, ice: 0 }),
  probes: (g) => [g.box],
  step(g, ctx) {
    g.count = ctx.readings[0][0];
    g.ice = ctx.ice(g.box);
  },
};
