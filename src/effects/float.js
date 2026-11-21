// What answers a float valve: the clack of its ball meeting its seat or leaving it, and a few drops thrown
// from the mouth as it turns. Its rule is in `src/parts/float.js`.
import { TILE } from '../levels/grid.js';

export default {
  knobs: { sound: { shots: { floatTurned: 1 } } },
  sounds: {
    // A hollow ball on a brass seat: a short tick and a low knock, higher as it shuts and lower as it lets go.
    floatTurned(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.floatTurned);
      const t = say.t;
      const k = e.calling ? 0.85 : 1.15;
      say.hiss(t, { f: 2600 * k, q: 5, dur: 0.03, gain: 0.12 * v, pan });
      say.tone(t + 0.01, { f: 220 * k, to: 90, glide: 0.06, dur: 0.14, gain: 0.26 * v, pan });
      say.bell(t + 0.02, 520 * k, [1, 2.4, 4.6], { dur: 0.22, gain: 0.04 * v, pan });
    },
  },
  sparks: {
    // A few drops thrown up off the ball as it turns.
    floatTurned(fx, e, f) {
      const { K } = fx;
      const x = (f.x + f.w / 2) * TILE;
      fx.spill(K.drop, x - 6, x + 6, e.y + 4, 4, 30, -90, -30, 0.3, 0.6);
    },
  },
};
