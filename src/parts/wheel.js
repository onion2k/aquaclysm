// A waterwheel, turned by water falling through its `zone`, a box of tiles. Its `progress`, and
// its `out`, is how much water has gone through of what it needs, from 0 to 1: it winds a door
// open in level one. `cx`, `cy` and `r` are where it is drawn, in pixels.
//
//   { kind: 'wheel', id, cx, cy, r, zone: { x, y, w, h }, need?, wants? }
//
// `need` is how many particles must fall the height of its zone to wind it, `T.wheelNeed` if the
// entry says nothing; a wheel turned by a tipper's throws, a few hundred at a time, wants fewer than
// one under a tank's whole stream. One that is not a positive number is refused by name. `wants` is the
// one liquid that turns it, 'water', 'yellow' or 'green' (src/parts/liquids.js): of a fall of mixed
// liquids it is turned by the share that is wanted, and by every liquid if the entry says nothing.
import { TILE, CPT } from '../levels/grid.js';
import { T } from '../tuning.js';
import { share, refuse, reads, fedBy } from './liquids.js';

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
  // What its builders learnt: it winds only if what feeds it (every source whose water, let go,
  // comes into its zone) holds its need, and gives it in thirty seconds through the mouths it pours
  // from. A wheel's water goes round and may come through again; its need is held to what is laid
  // all the same, so that a wheel is never wound by water that has to come back first.
  lint(w, level, look) {
    const need = w.need ?? T.wheelNeed;
    const z = w.zone;
    const fed = look.feeds([z.x * CPT, z.y * CPT, (z.x + z.w) * CPT, (z.y + z.h) * CPT]);
    const by = fed.sources.map((s) => `"${s.id}"`).join(' and ');
    if (!fed.sources.length) return [`the wheel "${w.id}" at tile ${z.x}, ${z.y} is fed by nothing: no source's water, let go, comes through its zone; put it under a tank's mouth, or where water falls`];
    const colour = fedBy(w, 'wheel', fed, `tile ${z.x}, ${z.y}`);
    if (colour.length) return colour;
    if (need > fed.holds) return [`the wheel "${w.id}" at tile ${z.x}, ${z.y} needs ${need} particles through it, and what feeds it (${by}) holds ${fed.holds}: give it a smaller \`need\`, or a bigger tank`];
    if (fed.gives !== null && need > fed.gives) return [`the wheel "${w.id}" at tile ${z.x}, ${z.y} needs ${need} particles through it, and what feeds it (${by}) gives ${fed.gives} in thirty seconds through its mouths: widen a mouth, or give it a smaller \`need\``];
    return [];
  },
  create(def, level) {
    if (def.need !== undefined && !(typeof def.need === 'number' && Number.isFinite(def.need) && def.need > 0))
      throw new Error(`level "${level?.id ?? 'unnamed'}": the wheel "${def.id}" needs ${typeof def.need === 'string' ? `"${def.need}"` : String(def.need)} particles, and a wheel's need is a positive number`);
    refuse(def, level);
    return { ...def, angle: 0, omega: 0, progress: 0 };
  },
  probes: (w) => [[w.zone.x * CPT, w.zone.y * CPT, (w.zone.x + w.zone.w) * CPT, (w.zone.y + w.zone.h) * CPT]],
  // Each particle that falls the height of the zone adds that height to the sum of speed over
  // time, so the sum divided by the height is how many particles have gone through. A fall has no
  // colour of its own, so it is scaled by the share of what is in the zone that is the liquid wanted.
  step(w, ctx) {
    const flow = Math.max(0, ctx.readings[0][2]) * share(ctx.readings[0], w.wants);
    w.omega += (clamp(flow * 0.0002, 0, 9) - w.omega) * Math.min(1, 3 * ctx.dt);
    w.angle += w.omega * ctx.dt;
    w.progress = Math.min(1, w.progress + (flow * ctx.dt) / (w.zone.h * TILE * (w.need ?? T.wheelNeed)));
    w.out = w.progress;
  },
  // Worked without the liquid, as tools/reach.mjs needs: wound all the way, and reading a full zone of the liquid it wants.
  work(w) {
    w.progress = 1;
    return { readings: [reads(w.need ?? T.wheelNeed, w.wants)] };
  },
};
