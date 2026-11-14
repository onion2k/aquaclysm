// What answers a gem: a chime one step up the scale for each gem held, a burst where it was
// taken (a bigger one for the last of all), and a glint now and then on each one left. A gem the
// magnet has sings a note that rises as it nears, and sheds glints behind it on the way. Its rule
// is in `src/parts/gem.js`.
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export default {
  knobs: {
    sound: { shots: { gem: 1, drift: 1 } },
    sparks: { gemGlint: 0.035, driftGlint: 0.6 },
  },
  buzz: { gem: [8] },
  // The drift's start throws nothing up: the gem sheds its glints for as long as it drifts (`moving`).
  unseen: { drift: 'the drifting gem sheds glints of its own while it moves' },
  sounds: {
    // A small bell with a grace note over it, one step up the scale for each gem held.
    gem(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.gem);
      const step = clamp((e.got ?? 1) - 1, 0, 16);
      say.bell(say.t, say.note(step, 2), [1, 2.01], { dur: 0.9, gain: 0.16 * v, pan });
      say.tone(say.t + 0.07, { type: 'triangle', f: say.note(step + 2, 2), dur: 0.7, gain: 0.1 * v, pan });
      say.hiss(say.t, { filter: 'highpass', f: 7000, dur: 0.03, gain: 0.03 * v, pan });
    },
    // A soft note that rises for as long as the gem takes to arrive, so it lands on the chime: the
    // further it starts, the longer it rises. A cloud of gems is a rising chord.
    drift(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.drift);
      const rise = clamp((e.d ?? 20) / 130, 0.15, 0.4);
      say.tone(say.t, { type: 'triangle', f: say.note(0, 2), to: say.note(7, 3), glide: rise, dur: rise + 0.08, gain: 0.07 * v, attack: 0.03, pan });
      say.tone(say.t, { f: say.note(4, 3), to: say.note(4, 4), glide: rise, dur: rise + 0.05, gain: 0.03 * v, attack: 0.05, pan, bus: say.far });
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
  // A glint now and then on each gem left, while it is on the screen; and glints shed behind a
  // gem the magnet has, on its way to the player. Nothing is drawn by chance for a gem that is
  // not drifting, so a run without the magnet throws up what it always did.
  ambient(gem, game, fx) {
    if (gem.drifting && !gem.taken && fx.chance() < fx.FX.driftGlint) fx.emit(fx.K.glint, gem.x + fx.range(-2, 2), gem.y + fx.range(-2, 2), fx.range(-8, 8), fx.range(-8, 8), fx.range(0.25, 0.5));
    if (!gem.taken && fx.near(gem.x, gem.y, 0) && fx.chance() < fx.FX.gemGlint) fx.emit(fx.K.glint, gem.x + fx.range(-5, 5), gem.y + fx.range(-5, 5), 0, -6, fx.range(0.3, 0.7));
  },
};
