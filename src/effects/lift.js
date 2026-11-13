// What answers a lift: its motor while it moves, lower on the way down, the clunk and the bell
// when it arrives at the top, and sparks from its ends. Its rule is in `src/parts/lift.js`.
import { TILE } from '../levels/grid.js';

const GRIND = { hum: 58, tone: 0.3, f: 700, q: 2, noise: 0.25, beat: 6, chop: 'triangle', depth: 0.3, level: 0.2 };

// The platform, in level pixels, where it is now.
const deck = (lift) => ({ x: lift.x * TILE, y: lift.y * TILE - lift.rise, w: lift.w * TILE, h: TILE });

export default {
  knobs: {
    // The lift's motor drops this much in pitch on the way down.
    sound: { grind: { lift: GRIND, liftDown: 0.8 }, shots: { liftTop: 1.5 } },
    camera: { shakes: { liftTop: 0.4 } },
  },
  buzz: { liftTop: [25] },
  grind: (lift, game, S) => ({ timbre: GRIND, ...deck(lift), at: lift.rise, fall: S.grind.liftDown }),
  // A lift comes down again when it is left, so it counts as worked once it has been to the top.
  worked: (lift, game, heard) => heard.has('liftTop'),
  sounds: {
    // The lift arriving: it settles with a clunk and a bell is struck.
    liftTop(say, e, lift) {
      const { v, pan } = say.from(say.at(deck(lift)), say.S.shots.liftTop);
      const t = say.t;
      say.tone(t, { f: 105, to: 60, glide: 0.08, dur: 0.12, gain: 0.26 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 700, dur: 0.07, gain: 0.16 * v, pan });
      say.bell(t + 0.05, 1318.5, [1, 2], { dur: 1.3, gain: 0.15 * v, pan, bus: say.far });
    },
  },
  sparks: {
    // The platform knocks against its stops at either end.
    liftTop(fx, e, lf) {
      const { K } = fx;
      const x0 = lf.x * TILE;
      const x1 = x0 + lf.w * TILE;
      const top = lf.y * TILE - lf.travel;
      for (const [ex, side] of [
        [x0, 1],
        [x1, -1],
      ])
        for (let i = 0; i < 7; i++) fx.emit(K.sparkWarm, ex, top + 2, side * fx.range(10, 90), fx.range(-80, 20), fx.range(0.3, 0.6));
      fx.spill(K.dust, x0, x1, top + TILE, 8, 15, 5, 35, 0.4, 0.8);
      fx.flash((x0 + x1) / 2, top, 55, 1, fx.WARM, 0.3);
    },
  },
  // Sparks from its ends as it climbs.
  moving(lf, game, fx, memo) {
    if (lf.rise > (memo.rise ?? 0) && fx.chance() < fx.FX.grindSpark * 2) {
      const side = fx.either();
      fx.emit(fx.K.sparkWarm, lf.x * TILE + (side > 0 ? lf.w * TILE - 1 : 0), lf.y * TILE - lf.rise + 4, -side * fx.range(5, 40), fx.range(10, 70), fx.range(0.25, 0.5));
    }
    memo.rise = lf.rise;
  },
};
