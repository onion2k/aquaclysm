// What answers a crate: the hollow knock of its planks stopped against a wall or the floor, the
// slosh as it drops into water, the water heard moving about it from its own sensor, and the odd
// drop off its sides as it drifts. Its rule is in `src/parts/crate.js`.

// The water about it: low and soft, a lapping more than a rush.
const SITE = { f: 600, q: 0.7, level: 0.12, wobble: 140 };
// A knock at this speed, in pixels a second, is as loud as a knock gets.
const HARD = 160;
// The chance in a step of a drop off its side while it drifts.
const DRIP = { crateDrip: 0.08 };

// The box its sensor counts, about the crate, in level pixels: a crate is always twelve by eight.
const box = (c) => ({ x: c.x, y: c.y - 16, w: 12, h: 40 });

export default {
  knobs: { sound: { sites: { crate: SITE }, shots: { knock: 1 } }, sparks: DRIP, camera: { shakes: { knock: 0.08 } } },
  buzz: { knock: [8] },
  // Heard from its sensor; a crate that has none (a stand-in a tool makes to say its knock) is not.
  voice: (c) => (c.slot === undefined ? null : { timbre: SITE, ...box(c), slot: c.slot }),
  sounds: {
    // Dry, a hollow wooden knock: a short low tone and a tap of noise. Wet, the same knock half
    // swallowed, under a slosh of water closing over it.
    knock(say, e, c) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.knock);
      // A knock said with no speed is taken as a middling one.
      const k = Math.min(1, (Number.isFinite(e.speed) ? e.speed : HARD / 2) / HARD);
      const t = say.t;
      const pitch = 1 + 0.06 * ((c.index ?? 0) % 3);
      if (e.wet) {
        say.hiss(t, { filter: 'lowpass', f: 1100, to: 260, glide: 0.25, dur: 0.32, gain: 0.16 * k * v, attack: 0.02, pan });
        say.tone(t, { type: 'triangle', f: 150 * pitch, to: 95 * pitch, glide: 0.1, dur: 0.12, gain: 0.1 * k * v, pan });
        return;
      }
      say.tone(t, { type: 'triangle', f: 210 * pitch, to: 140 * pitch, glide: 0.05, dur: 0.09, gain: 0.22 * k * v, pan });
      say.tone(t, { f: 430 * pitch, to: 300 * pitch, glide: 0.04, dur: 0.05, gain: 0.06 * k * v, pan });
      say.hiss(t, { f: 1800, q: 1.2, dur: 0.035, gain: 0.08 * k * v, pan });
    },
  },
  sparks: {
    // Dust off its planks on a wall or the floor; water thrown up round it as it drops into a pool.
    // Both are thrown from where the knock was said, the middle of its bottom.
    knock(fx, e) {
      const { K } = fx;
      const k = Math.min(1, (Number.isFinite(e.speed) ? e.speed : HARD / 2) / HARD);
      if (e.wet) fx.spill(K.drop, e.x - 6, e.x + 6, e.y - 4, fx.times(4 + 8 * k), 40, -40 - 90 * k, -20, 0.3, 0.6);
      else fx.spill(K.dust, e.x - 6, e.x + 6, e.y - 1, fx.times(2 + 5 * k), 20, -25, -5, 0.3, 0.6);
    },
  },
  // A drop now and then off whichever side it drifts from, at its waterline.
  moving(c, game, fx, memo) {
    const moved = c.x - (memo.x ?? c.x);
    memo.x = c.x;
    if (!c.afloat || Math.abs(moved) < 0.05 || fx.chance() >= fx.FX.crateDrip) return;
    const side = moved > 0 ? c.x : c.x + 12;
    fx.emit(fx.K.drop, side, c.y + 4, -Math.sign(moved) * fx.range(10, 30), -fx.range(10, 40), fx.range(0.3, 0.5));
  },
};
