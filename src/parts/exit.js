// The way out: a box in level pixels, and the run is over when the player's box touches it.
// Its `out` is 1 from then on.
//
//   { kind: 'exit', id, x, y, w, h }
export default {
  // Reaching it is what the level is for, so the player must always be able to get to it.
  goal: true,
  box: (e) => e,
  touch(e, player, ctx) {
    e.out = 1;
    ctx.win();
  },
};
