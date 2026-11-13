// A waterwheel, turned by water falling through its `zone`, a box of tiles. Its `progress`, and
// its `out`, is how much water has gone through of what it needs, from 0 to 1: it winds a door
// open in level one. `cx`, `cy` and `r` are where it is drawn, in pixels.
//
//   { kind: 'wheel', id, cx, cy, r, zone: { x, y, w, h }, need? }
//
// `need` is how many particles must fall the height of its zone to wind it, `T.wheelNeed` if the
// entry says nothing; a wheel turned by a tipper's throws, a few hundred at a time, wants fewer than
// one under a tank's whole stream. One that is not a positive number is refused by name.
import { TILE, CPT } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export default {
  // A made-up one, for the tools that build a level of every kind: a wheel with water to fall
  // through it. Moved, it is turning and half wound; lively, it turns.
  sample: {
    size: [8, 10],
    make: (r) => [{ kind: 'wheel', id: r.id('wheel'), cx: (r.x + 4) * r.tile, cy: (r.y + 4) * r.tile, r: 22, zone: { x: r.x + 2, y: r.y + 1, w: 4, h: 7 } }],
    move: (w, k) => Object.assign(w, { angle: 1.1 * k, omega: 4 * k, progress: k / 2, out: k / 2 }),
    lively: (w) => (w.omega = 6),
  },
  create(def, level) {
    if (def.need !== undefined && !(typeof def.need === 'number' && Number.isFinite(def.need) && def.need > 0))
      throw new Error(`level "${level?.id ?? 'unnamed'}": the wheel "${def.id}" needs ${typeof def.need === 'string' ? `"${def.need}"` : String(def.need)} particles, and a wheel's need is a positive number`);
    return { ...def, angle: 0, omega: 0, progress: 0 };
  },
  probes: (w) => [[w.zone.x * CPT, w.zone.y * CPT, (w.zone.x + w.zone.w) * CPT, (w.zone.y + w.zone.h) * CPT]],
  // Each particle that falls the height of the zone adds that height to the sum of speed over
  // time, so the sum divided by the height is how many particles have gone through.
  step(w, ctx) {
    const flow = Math.max(0, ctx.readings[0][2]);
    w.omega += (clamp(flow * 0.0002, 0, 9) - w.omega) * Math.min(1, 3 * ctx.dt);
    w.angle += w.omega * ctx.dt;
    w.progress = Math.min(1, w.progress + (flow * ctx.dt) / (w.zone.h * TILE * (w.need ?? T.wheelNeed)));
    w.out = w.progress;
  },
  // Worked without the liquid, as tools/reach.mjs needs: wound all the way.
  work(w) {
    w.progress = 1;
  },
};
