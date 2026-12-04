// The way out: a box in level pixels, and the run is over when the player's box touches it.
// Its `out` is 1 from then on.
//
//   { kind: 'exit', id, x, y, w, h }
export default {
  // A made-up one, for the tools that build a level of every kind: on the floor.
  sample: {
    size: [4, 6],
    make: (r) => [{ kind: 'exit', id: r.id('exit'), x: r.X + 4, y: r.floor - 40, w: 24, h: 40 }],
    // What it gives off all the time is put out of sight, for a tool that looks for something else.
    quiet: (e) => (e.x = -10000),
  },
  // Reaching it is what the level is for, so the player must always be able to get to it.
  goal: true,
  // It is the part that ends the run (`ctx.win()` below): the hints' last step, found by this and not by the kind's name (src/hints.js).
  ends: true,
  box: (e) => e,
  touch(e, player, ctx) {
    e.out = 1;
    ctx.win();
  },
};
