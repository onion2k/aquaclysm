// What answers a bucket: the water heard running into it, the bell and the creak as it takes the
// weight, water leaping its rim as it gives, spray where the stream lands in it, and drips from
// under it as it sinks. Its rule is in `src/parts/bucket.js`.
import { TILE, CPT } from '../levels/grid.js';
import { pixels, landing } from './where.js';

// The bucket's own rush of water: a voice of its own, so the bucket does not sound like the pit.
const SITE = { f: 1500, q: 0.8, level: 0.2, wobble: 300 };

export default {
  knobs: {
    sound: { sites: { bucket: SITE }, shots: { bucketFull: 1 } },
    camera: { shakes: { bucketFull: 0.35 } },
  },
  // Heard where it hangs, not where it has sunk to: the rush is in the bucket's whole box.
  voice: (b) => ({ timbre: SITE, ...pixels(b), slot: b.slot }),
  sounds: {
    // The bucket taking the weight: a low bell, the rope creaking, the water settling.
    bucketFull(say, e, b) {
      const { v, pan } = say.from(say.at(pixels(b)),say.S.shots.bucketFull);
      say.bell(say.t, 174.6, [1, 2.76, 5.4], { dur: 1.7, gain: 0.24 * v, pan });
      say.tone(say.t + 0.05, { type: 'sawtooth', f: 84, to: 57, glide: 0.7, lp: 600, dur: 0.85, gain: 0.12 * v, attack: 0.12, pan });
      say.hiss(say.t, { f: 950, to: 380, glide: 0.4, dur: 0.5, gain: 0.1 * v, attack: 0.04, pan });
    },
  },
  sparks: {
    // Water leaps over the rim as the bucket gives, and its mark turns green.
    bucketFull(fx, e, b) {
      const { K } = fx;
      const x0 = b.x * TILE;
      const x1 = x0 + b.w * TILE;
      const rim = b.y * TILE + b.dy;
      fx.spill(K.drop, x0, x1, rim - 1, 16, 40, -120, -40, 0.4, 0.8);
      fx.burst(K.sparkLime, x0 + 4, rim + (b.h * TILE) / 2, 10, 20, 90, 0.3, 0.6, 20);
      fx.shock(K.ringLime, (x0 + x1) / 2, rim + (b.h * TILE) / 2, 14, 90, 0.25);
      fx.flash((x0 + x1) / 2, rim + (b.h * TILE) / 2, 60, 1, fx.LIME, 0.4);
    },
  },
  // Spray where the stream lands, on the water inside it, which sinks with it.
  spray(b, game, fx) {
    const [x0, x1] = landing(b, game);
    const by = b.y * TILE + b.dy;
    fx.stream(b.slot, x0, x1, by + TILE, by + (b.h - 1) * TILE, (b.w - 2) * (b.h - 2) * CPT * CPT);
  },
  // Drips from under it while it sinks.
  moving(b, game, fx, memo) {
    const by = b.y * TILE + b.dy;
    if (b.dy > (memo.dy ?? 0) && fx.chance() < fx.FX.grindDust) fx.emit(fx.K.drop, (b.x + fx.chance() * b.w) * TILE, by + b.h * TILE, fx.range(-8, 8), fx.range(0, 20), fx.range(0.3, 0.6));
    memo.dy = b.dy;
  },
};
