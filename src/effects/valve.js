// What answers a valve: the squeal of its wheel, the clunk of the plug and the first rush behind
// it, a burst of sparks and steam, steam for as long as its handle turns, and the hint that the
// first one is what to fly into. Its rule is in `src/parts/valve.js`.
export default {
  knobs: {
    sound: { shots: { valve: 1 } },
    sparks: { steamChance: 0.6 },
    camera: { shakes: { valve: 0.45 } },
  },
  buzz: { valve: [18] },
  worked: (v) => !!v.open,
  sounds: {
    // A dry squeal as the wheel is turned, a clunk as the plug drops, and the first rush of what
    // was behind it. Each valve is pitched a little higher than the one before it.
    valve(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.valve);
      const t = say.t;
      const k = 1 + 0.12 * (e.index ?? 0);
      say.tone(t, { type: 'sawtooth', f: 640 * k, to: 1450 * k, glide: 0.3, lp: 3200, dur: 0.36, gain: 0.07 * v, attack: 0.03, pan });
      say.tone(t, { f: 1290 * k, to: 2050 * k, glide: 0.3, dur: 0.34, gain: 0.04 * v, attack: 0.03, pan });
      say.tone(t + 0.34, { f: 125, to: 50, glide: 0.1, dur: 0.24, gain: 0.4 * v, pan });
      say.hiss(t + 0.34, { filter: 'lowpass', f: 1000, to: 220, glide: 0.08, dur: 0.14, gain: 0.3 * v, pan });
      say.hiss(t + 0.4, { f: 380, to: 1500, glide: 0.7, q: 0.8, dur: 1, gain: 0.14 * v, attack: 0.25, pan });
    },
  },
  sparks: {
    valve(fx, e, v) {
      const { K } = fx;
      const here = Number.isFinite(e.x) && Number.isFinite(e.y);
      const x = here ? e.x : v.x + v.w / 2;
      const y = here ? e.y : v.y + v.h / 2;
      fx.emit(K.flareWarm, x, y, 0, 0, 0.22);
      fx.shock(K.ringWarm, x, y, 26, 150, 0.4);
      fx.burst(K.sparkWarm, x, y, 28, 50, 190, 0.45, 1.1, 40);
      fx.burst(K.steam, x, y, 8, 5, 30, 0.5, 1, 20);
      fx.flash(x, y, 80, 1.6, fx.WARM, 0.45);
    },
  },
  // Steam for as long as its handle is still turning.
  moving(valve, game, fx) {
    if (valve.open && valve.spin < 1 && fx.chance() < fx.FX.steamChance)
      fx.emit(fx.K.steam, valve.x + valve.w / 2 + fx.range(-3, 3), valve.y + valve.h / 2, fx.range(-25, 25), -fx.range(10, 50), fx.range(0.4, 0.9));
  },
  // The first valve is the first thing to do, and until it is open the readouts say so.
  hint: (v) => (v.index === 0 && !v.open ? 'FLY INTO THE RED VALVE' : null),
};
