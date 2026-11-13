// What answers a lever: two clicks of its ratchet and the clunk of the handle home, a little
// higher thrown on than off, a spit of sparks from the pivot, and a tap on a phone. Its rule is in
// `src/parts/lever.js`.
export default {
  knobs: {
    sound: { shots: { lever: 1 } },
    camera: { shakes: { lever: 0.15 } },
  },
  buzz: { lever: [12] },
  worked: (l, game, heard) => heard.has('lever'),
  sounds: {
    // The ratchet's two clicks, the handle meeting its stop, and the ring of the iron after it.
    lever(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.lever);
      const t = say.t;
      const k = e.on ? 1.12 : 1;
      say.hiss(t, { f: 3400 * k, q: 6, dur: 0.035, gain: 0.14 * v, pan });
      say.hiss(t + 0.045, { f: 3000 * k, q: 6, dur: 0.035, gain: 0.12 * v, pan });
      say.tone(t + 0.08, { f: 165 * k, to: 62, glide: 0.07, dur: 0.17, gain: 0.36 * v, pan });
      say.hiss(t + 0.08, { filter: 'lowpass', f: 1400, to: 300, glide: 0.06, dur: 0.09, gain: 0.18 * v, pan });
      say.bell(t + 0.08, 610 * k, [1, 2.63, 4.1], { dur: 0.32, gain: 0.05 * v, pan });
    },
  },
  sparks: {
    // A spit of sparks from the pivot, thrown the way the handle went, and a flash in its colour.
    lever(fx, e, l) {
      const { K } = fx;
      const x = Number.isFinite(e.x) ? e.x : l.box.x + l.box.w / 2;
      const y = (Number.isFinite(e.y) ? e.y : l.box.y + l.box.h / 2) + 3;
      fx.burst(K.sparkWarm, x, y, 10, 30, 120, 0.2, 0.45, 40);
      fx.burst(K.dust, x, y + 4, 5, 5, 25, 0.3, 0.6, 5);
      fx.flash(x, y - 6, 34, 0.8, e.on ? fx.LIME : fx.WARM, 0.25);
    },
  },
};
