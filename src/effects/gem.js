// What answers a gem: a chime one step up the scale for each gem held, a burst where it was
// taken (a bigger one for the last of all), and a glint now and then on each one left. Its rule
// is in `src/parts/gem.js`.
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export default {
  knobs: {
    sound: { shots: { gem: 1 } },
    sparks: { gemGlint: 0.035 },
  },
  buzz: { gem: [8] },
  sounds: {
    // A small bell with a grace note over it, one step up the scale for each gem held.
    gem(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.gem);
      const step = clamp((e.got ?? 1) - 1, 0, 16);
      say.bell(say.t, say.note(step, 2), [1, 2.01], { dur: 0.9, gain: 0.16 * v, pan });
      say.tone(say.t + 0.07, { type: 'triangle', f: say.note(step + 2, 2), dur: 0.7, gain: 0.1 * v, pan });
      say.hiss(say.t, { filter: 'highpass', f: 7000, dur: 0.03, gain: 0.03 * v, pan });
    },
  },
  sparks: {
    gem(fx, e, m, game) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const { K } = fx;
      // The last gem of all is a bigger moment than the first.
      const gems = game.tally.gems;
      const last = gems && gems.total > 0 && e.got >= gems.total;
      fx.emit(K.flareCool, e.x, e.y, 0, 0, 0.2);
      fx.shock(K.ringCool, e.x, e.y, last ? 28 : 14, last ? 150 : 100, 0.3);
      fx.burst(K.glint, e.x, e.y, last ? 24 : 12, 10, 60, 0.5, 1, 20);
      fx.burst(K.sparkCool, e.x, e.y, last ? 20 : 9, 40, 130, 0.3, 0.6, 25);
      fx.flash(e.x, e.y, last ? 90 : 60, 1.4, fx.COOL, 0.4);
    },
  },
  // A glint now and then on each gem left, while it is on the screen.
  ambient(gem, game, fx) {
    if (!gem.taken && fx.near(gem.x, gem.y, 0) && fx.chance() < fx.FX.gemGlint) fx.emit(fx.K.glint, gem.x + fx.range(-5, 5), gem.y + fx.range(-5, 5), 0, -6, fx.range(0.3, 0.7));
  },
};
