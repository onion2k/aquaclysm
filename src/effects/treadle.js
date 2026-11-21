// What answers a treadle: a plate going down is a dull iron clunk with a short rattle of its
// hinge, coming up is the same softer and a little higher, and the dust jumps off it either way.
// Its rule is in `src/parts/treadle.js`.
export default {
  knobs: {
    sound: { shots: { treadle: 1 } },
    camera: { shakes: { treadleDown: 0.1, treadleUp: 0.04 } },
  },
  buzz: { treadleDown: [10], treadleUp: [6] },
  worked: (t, game, heard) => heard.has('treadleDown'),
  sounds: {
    // Down: the slab meeting its stop, a low thud over a short grate of metal.
    treadleDown(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.treadle);
      const t = say.t;
      say.tone(t, { f: 130, to: 58, glide: 0.08, dur: 0.16, gain: 0.34 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 1500, to: 320, glide: 0.07, dur: 0.1, gain: 0.16 * v, pan });
      say.hiss(t + 0.03, { f: 2600, q: 5, dur: 0.04, gain: 0.07 * v, pan });
      say.bell(t + 0.02, 520, [1, 2.5], { dur: 0.22, gain: 0.03 * v, pan });
    },
    // Up: the springs letting it back, lighter.
    treadleUp(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.treadle);
      const t = say.t;
      say.tone(t, { f: 95, to: 150, glide: 0.07, dur: 0.1, gain: 0.16 * v, pan });
      say.hiss(t, { f: 2200, q: 4, dur: 0.05, gain: 0.07 * v, pan });
    },
  },
  sparks: {
    // Dust jumps off the plate's top along its width, and a flash of the lamp's colour as it goes down.
    treadleDown(fx, e) {
      const { K } = fx;
      fx.spill(K.dust, e.x - 10, e.x + 10, e.y, fx.times(6), 25, -30, -5, 0.3, 0.6);
      fx.flash(e.x, e.y - 3, 26, 0.6, fx.LIME, 0.2);
    },
    treadleUp(fx, e) {
      const { K } = fx;
      fx.spill(K.dust, e.x - 8, e.x + 8, e.y, fx.times(3), 15, -20, -5, 0.3, 0.5);
    },
  },
};
