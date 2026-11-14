// What answers a vine: a soft rustle as each leaf opens and a few leaf-green motes thrown up from
// it; and once it is grown full, a short rising note and its flower's light. Its rule is in
// `src/parts/vine.js`.

export default {
  knobs: {
    sound: { shots: { leafOpen: 1, vineGrown: 1 } },
    sparks: { leafMotes: 5 },
    camera: { shakes: { vineGrown: 0.05 } },
  },
  buzz: { vineGrown: [10, 20, 10] },
  worked: (v) => v.full,
  sounds: {
    // A leaf opening: a short brush of high noise, like a leaf unrolled, and a lower one under it,
    // a little higher the further up the climb it is.
    leafOpen(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.leafOpen);
      const t = say.t;
      const up = 1 + Math.min(20, e.n ?? 0) * 0.02;
      say.hiss(t, { f: 2600 * up, to: 4800 * up, glide: 0.14, q: 1.4, dur: 0.22, gain: 0.2 * v, attack: 0.03, pan });
      say.hiss(t + 0.04, { f: 1200 * up, q: 1.1, dur: 0.16, gain: 0.09 * v, attack: 0.03, pan });
    },
    // Grown full: a short rising note over a soft one, and the shimmer of the flower opening.
    vineGrown(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.vineGrown);
      const t = say.t;
      say.tone(t, { type: 'triangle', f: say.note(0, 1), to: say.note(7, 2), glide: 0.35, dur: 0.6, gain: 0.1 * v, attack: 0.03, pan });
      say.tone(t + 0.05, { f: say.note(4, 1), to: say.note(4, 2), glide: 0.35, dur: 0.55, gain: 0.05 * v, attack: 0.05, pan, bus: say.far });
      say.hiss(t + 0.2, { f: 4000, to: 7000, glide: 0.4, q: 2, dur: 0.5, gain: 0.025 * v, attack: 0.2, pan, bus: say.far });
    },
  },
  sparks: {
    // A few motes of leaf-green thrown up off the leaf as it opens.
    leafOpen(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const { K } = fx;
      const out = (e.side ?? 1) * 18;
      for (let i = 0; i < fx.FX.leafMotes; i++) fx.emit(i % 2 ? K.sparkLime : K.pollen, e.x + fx.range(-3, 3), e.y - 1, out * fx.range(0.2, 1), -fx.range(20, 55), fx.range(0.4, 0.9));
    },
    vineGrown(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const { K } = fx;
      fx.emit(K.flareLime, e.x, e.y - 3, 0, 0, 0.2);
      fx.shock(K.ringLime, e.x, e.y - 3, 14, 90, 0.3);
      fx.burst(K.pollen, e.x, e.y - 3, 10, 6, 35, 0.8, 1.5, 20);
      fx.flash(e.x, e.y, 60, 1.1, [1, 0.85, 0.5], 0.5);
    },
  },
};
