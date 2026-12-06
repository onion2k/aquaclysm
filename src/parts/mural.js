// A picture painted on the wall that shows the player what to do, without a word: how the
// controls move them, that the jetpack lifts them, that fuel comes back on the ground, that a
// valve is flown into, and the like. It does nothing in the game: its picture,
// `src/pictures/mural.js`, is all there is of it, and says which pictures there are.
//
//   { kind: 'mural', id, x, y, show, until }
//
// `x` and `y` are its top left corner in level pixels; `show` is the name of the picture
// ('controls', 'fly', 'valve', 'refuel', 'melt', 'ember', 'keel', 'lever', 'fountain', 'bloom', 'splash', 'down', 'dive', 'mix', 'plug', 'scales', 'weight', 'vine', 'float', 'tide', 'treadle', 'crate', 'lift', 'raft', 'tipper', 'block', 'tower', 'roof'); and
// `until`, if said, is the id of a part whose `out` rising says the lesson has been learnt, after
// which the picture stops beckoning and stays on the wall as paint.
export default {
  // A made-up one, for the tools that build a level of every kind: on the wall of its room.
  sample: {
    size: [6, 5],
    make: (r) => [{ kind: 'mural', id: r.id('mural'), x: r.X + 4, y: r.Y + 4, show: 'valve' }],
  },
};
