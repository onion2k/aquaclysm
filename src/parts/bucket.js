// A bucket hung on a chain: filled, it sinks by its own weight, and its `out` is how far it has
// sunk, from 0 to 1, which is what a gate on the other end of the chain is opened by. Its box
// is its outside, in tiles; its inside, one tile in on three sides, is where its water is
// counted, and it sinks `drop` pixels.
//
//   { kind: 'bucket', id, x, y, w, h, drop, need?, wants? }
//
// `need` is how many particles it must hold to fill, `T.bucketNeed` if the entry says nothing; a
// bucket under one hole's worth of meltwater wants fewer than one under a tank's whole stream. One
// that is not a positive number is refused by name. `wants` is the one liquid it counts, 'water',
// 'yellow' or 'green' (src/parts/liquids.js); it counts them all if the entry says nothing.
import { TILE, CELL, CPT, SOLID_WATER, SOLID_PLAYER, EMPTY } from '../levels/grid.js';
import { T } from '../tuning.js';
import { amount, iceCounts, refuse, reads, fedBy } from './liquids.js';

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
  // What its builders learnt. Its beam hangs under the first solid row over it (its picture finds it
  // so, up the column a tile in from its left) and runs level from there to what it hauls, which is
  // to its right, with open air under the beam between. And it fills only if what feeds it (every
  // source whose water, let go, comes into its inside) holds its need, and gives it in thirty
  // seconds through the mouths it pours from.
  lint(b, level, look) {
    const said = [];
    const gate = level.parts.find((p) => p.from === b.id);
    if (gate) {
      let row = b.y - 1;
      while (row > 0 && look.tile(b.x + 1, row) === EMPTY) row--;
      if (!(gate.x >= b.x + b.w)) said.push(`the bucket "${b.id}" at tile ${b.x}, ${b.y} hauls "${gate.id}" at tile ${gate.x}, which is not to its right: its rope runs right along its beam, so put what it hauls to the right of tile ${b.x + b.w - 1}`);
      else
        for (let tx = b.x; tx < gate.x; tx++)
          if (look.tile(tx, row + 1) !== EMPTY) {
            said.push(`the bucket "${b.id}" at tile ${b.x}, ${b.y} hangs its beam under row ${row}, and the beam's run to "${gate.id}" is shut by rock at tile ${tx}, ${row + 1}: open the row under the beam from the bucket to what it hauls, or move the bucket under a roof that runs level to it`);
            break;
          }
    }
    const need = b.need ?? T.bucketNeed;
    const fed = look.feeds([(b.x + 1) * CPT, (b.y + 1) * CPT, (b.x + b.w - 1) * CPT, (b.y + b.h - 1) * CPT]);
    const by = fed.sources.map((s) => `"${s.id}"`).join(' and ');
    if (!fed.sources.length) said.push(`the bucket "${b.id}" at tile ${b.x}, ${b.y} is fed by nothing: no source's water, let go, comes into it; put it under a tank's mouth, or under where water runs`);
    else if (need > fed.holds) said.push(`the bucket "${b.id}" at tile ${b.x}, ${b.y} needs ${need} particles, and what feeds it (${by}) holds ${fed.holds}: give it a smaller \`need\`, or a bigger tank`);
    else if (fed.gives !== null && need > fed.gives) said.push(`the bucket "${b.id}" at tile ${b.x}, ${b.y} needs ${need} particles, and what feeds it (${by}) gives ${fed.gives} in thirty seconds through its mouths: widen a mouth, or give it a smaller \`need\``);
    if (fed.sources.length) said.push(...fedBy(b, 'bucket', fed, `tile ${b.x}, ${b.y}`));
    return said;
  },
  create(def, level) {
    if (def.need !== undefined && !(typeof def.need === 'number' && Number.isFinite(def.need) && def.need > 0))
      throw new Error(`level "${level?.id ?? 'unnamed'}": the bucket "${def.id}" needs ${typeof def.need === 'string' ? `"${def.need}"` : String(def.need)} particles, and a bucket's need is a positive number`);
    refuse(def, level);
    return { ...def, dy: 0, held: 0, full: false, fill: 0 };
  },
  // The box moves down with the bucket, so it is always its inside that is counted.
  probes: (b) => [inside(b)],
  // It has to hold its fill for a moment, so a splash passing through does not count as full.
  // Water frozen in it weighs what it did, though no sensor counts a frozen particle: each cell of
  // ice in its inside is a resting cell of water, for a bucket that wants nothing in particular.
  step(b, ctx) {
    b.fill = clamp((amount(ctx.readings[0], b.wants) + (iceCounts(b.wants) ? ctx.ice(inside(b)) * T.rest : 0)) / (b.need ?? T.bucketNeed), 0, 1);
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
  // Worked without the liquid, as tools/reach.mjs needs: full and sunk all the way, and reading what
  // it holds of the liquid it wants.
  work(b) {
    b.full = true;
    b.dy = b.drop;
    return { readings: [reads(b.need ?? T.bucketNeed, b.wants)] };
  },
};
