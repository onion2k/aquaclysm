// Bars across a way through: a gate or a door. They are as far open as the part they are wired
// to (`from`) says, drawn up from the bottom, and say so once when they are all the way open.
// `flavour` is which they are, and names that event: `gateOpen` or `doorOpen`. The box is in
// tiles, and the bars are solid to both the player and the water.
//
//   { kind: 'bars', id, from, flavour: 'gate' | 'door', x, y, w, h }
import { TILE, CPT, SOLID_WATER, SOLID_PLAYER } from '../levels/grid.js';

const SAID = { gate: 'gateOpen', door: 'doorOpen' };

export default {
  // A made-up one, for the tools that build a level of every kind: a door, wired from a lamp that
  // a tool sets. Moved, it is going up.
  sample: {
    size: [5, 9],
    make: (r) => [
      { kind: 'lamp', id: r.id('key'), x: r.X + 4, y: r.Y + 4 },
      { kind: 'bars', id: r.id('door'), flavour: 'door', from: r.id('key'), x: r.x + 2, y: r.y + 1, w: 2, h: 8 },
    ],
    move: (b, k) => Object.assign(b, { open: k / 2, out: k / 2 }),
  },
  // One event for each flavour, said as it finishes opening.
  events: { gateOpen: 'a gate finished opening', doorOpen: 'a door finished opening' },
  create: (def) => ({ ...def, open: 0 }),
  step(b, ctx) {
    const was = b.open;
    b.open = ctx.signal(b.from);
    b.out = b.open;
    // Said from the middle of the way they bar, in level pixels, so it is answered where it happened.
    if (b.open >= 1 && was < 1) ctx.emit({ type: SAID[b.flavour], x: (b.x + b.w / 2) * TILE, y: (b.y + b.h / 2) * TILE, id: b.id });
  },
  // They are solid on a cell, so what is left of them is rounded to one.
  solids: (b, put) => put(b.x * CPT, b.y * CPT, b.w * CPT, Math.round(b.h * CPT * (1 - b.open)), SOLID_WATER | SOLID_PLAYER),
};
