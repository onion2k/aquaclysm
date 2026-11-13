// A bucket hung on a chain: filled, it sinks by its own weight, and its `out` is how far it has
// sunk, from 0 to 1, which is what a gate on the other end of the chain is opened by. Its box
// is its outside, in tiles; its inside, one tile in on three sides, is where its water is
// counted, and it sinks `drop` pixels.
//
//   { kind: 'bucket', id, x, y, w, h, drop, need? }
//
// `need` is how many particles it must hold to fill, `T.bucketNeed` if the entry says nothing; a
// bucket under one hole's worth of meltwater wants fewer than one under a tank's whole stream. One
// that is not a positive number is refused by name.
import { TILE, CELL, CPT, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';
import { T } from '../tuning.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
// Where its walls are, in cells, as far as it has sunk: it is solid on a cell.
const top = (b) => b.y * CPT + Math.round(b.dy / CELL);
// Its inside, one tile in on three sides, in cells, as far as it has sunk.
const inside = (b) => [(b.x + 1) * CPT, top(b) + CPT, (b.x + b.w - 1) * CPT, top(b) + (b.h - 1) * CPT];

export default {
  // A made-up one, for the tools that build a level of every kind: hung over the floor, hauling a
  // gate beside it. Moved, it is filled and sinking.
  sample: {
    size: [16, 14],
    make: (r) => [
      { kind: 'bucket', id: r.id('bucket'), x: r.x + 1, y: r.y + 2, w: 10, h: 8, drop: 3 * r.tile },
      { kind: 'bars', id: r.id('gate'), flavour: 'gate', from: r.id('bucket'), x: r.x + 13, y: r.y + 6, w: 2, h: 8 },
    ],
    move: (b, k) => Object.assign(b, { dy: b.drop * k, fill: k, full: k > 0, out: k }),
  },
  events: { bucketFull: 'the bucket began to sink' },
  create(def, level) {
    if (def.need !== undefined && !(typeof def.need === 'number' && Number.isFinite(def.need) && def.need > 0))
      throw new Error(`level "${level?.id ?? 'unnamed'}": the bucket "${def.id}" needs ${typeof def.need === 'string' ? `"${def.need}"` : String(def.need)} particles, and a bucket's need is a positive number`);
    return { ...def, dy: 0, held: 0, full: false, fill: 0 };
  },
  // The box moves down with the bucket, so it is always its inside that is counted.
  probes: (b) => [inside(b)],
  // It has to hold its fill for a moment, so a splash passing through does not count as full.
  // Water frozen in it weighs what it did, though no sensor counts a frozen particle: each cell of
  // ice in its inside is a resting cell of water.
  step(b, ctx) {
    b.fill = clamp((ctx.readings[0][0] + ctx.ice(inside(b)) * T.rest) / (b.need ?? T.bucketNeed), 0, 1);
    if (!b.full) {
      b.held = b.fill >= 1 ? b.held + ctx.dt : 0;
      if (b.held > 0.4) {
        b.full = true;
        // Said from the middle of the bucket, in level pixels, so it is answered where it happened.
        ctx.emit({ type: 'bucketFull', x: (b.x + b.w / 2) * TILE, y: b.y * TILE + b.dy + (b.h * TILE) / 2, id: b.id });
      }
    } else {
      b.dy = Math.min(b.drop, b.dy + T.bucketSpeed * ctx.dt);
    }
    b.out = b.dy / b.drop;
  },
  // Two walls and a floor, each a tile thick, so the water inside is held and the player can stand on its rim.
  solids(b, put) {
    const by = top(b);
    const flags = SOLID_WATER | SOLID_PLAYER;
    put(b.x * CPT, by, CPT, b.h * CPT, flags);
    put((b.x + b.w - 1) * CPT, by, CPT, b.h * CPT, flags);
    put(b.x * CPT, by + (b.h - 1) * CPT, b.w * CPT, CPT, flags);
  },
  // Worked without the liquid, as tools/reach.mjs needs: full and sunk all the way.
  work(b) {
    b.full = true;
    b.dy = b.drop;
  },
};
