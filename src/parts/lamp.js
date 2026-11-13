// A wall lamp, at { x, y }, the middle of it in level pixels. It does nothing: it is there to be
// seen and to give light, to give the cave its shape between the things that are lit for a
// reason, and `src/pictures/lamp.js` is all there is of it.
//
//   { kind: 'lamp', id, x, y }
export default {
  // A made-up one, for the tools that build a level of every kind: on the wall.
  sample: {
    size: [3, 3],
    make: (r) => [{ kind: 'lamp', id: r.id('lamp'), x: r.X + 12, y: r.Y + 12 }],
  },
};
