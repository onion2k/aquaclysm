// A waterwheel, turned by water falling through its `zone`, a box of tiles. Its `progress`, and
// its `out`, is how much water has gone through of what it needs, from 0 to 1: it winds a door
// open in level one. `cx`, `cy` and `r` are where it is drawn, in pixels.
//
//   { kind: 'wheel', id, cx, cy, r, zone: { x, y, w, h } }
import { TILE, CPT } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export default {
  create: (def) => ({ ...def, angle: 0, omega: 0, progress: 0 }),
  probes: (w) => [[w.zone.x * CPT, w.zone.y * CPT, (w.zone.x + w.zone.w) * CPT, (w.zone.y + w.zone.h) * CPT]],
  // Each particle that falls the height of the zone adds that height to the sum of speed over
  // time, so the sum divided by the height is how many particles have gone through.
  step(w, ctx) {
    const flow = Math.max(0, ctx.readings[0][2]);
    w.omega += (clamp(flow * 0.0002, 0, 9) - w.omega) * Math.min(1, 3 * ctx.dt);
    w.angle += w.omega * ctx.dt;
    w.progress = Math.min(1, w.progress + (flow * ctx.dt) / (w.zone.h * TILE * T.wheelNeed));
    w.out = w.progress;
  },
  // Worked without the liquid, as tools/reach.mjs needs: wound all the way.
  work(w) {
    w.progress = 1;
  },
};
