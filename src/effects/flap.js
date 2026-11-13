// What answers a flap: the swish of the plate through the air and the creak of its hinge as it
// sets off, then the clang of it home against its stop, with sparks off its tip and dust shaken
// from the hinge. Its rule is in `src/parts/flap.js`.
import { TILE } from '../levels/grid.js';

export default {
  knobs: {
    sound: { shots: { flapSwing: 1, flapShut: 1 } },
    camera: { shakes: { flapShut: 0.2 } },
  },
  buzz: { flapShut: [14] },
  worked: (f, game, heard) => heard.has('flapShut'),
  sounds: {
    // The hinge creaking as it gives, and the plate cutting the air, rising as it gathers speed.
    flapSwing(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.flapSwing);
      const t = say.t;
      say.tone(t, { type: 'sawtooth', f: 210, to: 150, glide: 0.25, lp: 900, dur: 0.28, gain: 0.1 * v, attack: 0.03, pan });
      say.hiss(t + 0.03, { f: 500, to: 1900, glide: 0.3, q: 1.6, dur: 0.34, gain: 0.22 * v, attack: 0.12, pan });
    },
    // The plate home against its stop: a flat clang of iron on stone, and a short ring after it.
    flapShut(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.flapShut);
      const t = say.t;
      say.tone(t, { f: 118, to: 48, glide: 0.1, dur: 0.22, gain: 0.42 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 1600, to: 260, glide: 0.08, dur: 0.12, gain: 0.24 * v, pan });
      say.bell(t, 330, [1, 2.32, 3.7], { dur: 0.45, gain: 0.07 * v, pan });
    },
  },
  sparks: {
    // A breath of dust from the hinge as it sets off.
    flapSwing(fx, e, f) {
      const hx = f.x * TILE;
      const hy = f.y * TILE;
      for (let i = 0; i < 6; i++) fx.emit(fx.K.dust, hx + fx.range(-3, 3), hy + fx.range(-3, 3), fx.range(-15, 15), fx.range(-10, 20), fx.range(0.3, 0.6));
    },
    // Sparks off the tip where it meets its stop, and a flash there.
    flapShut(fx, e, f) {
      const deg = (f.angles[f.at] * Math.PI) / 180;
      const x = f.x * TILE + Math.cos(deg) * f.len * TILE;
      const y = f.y * TILE + Math.sin(deg) * f.len * TILE;
      fx.burst(fx.K.sparkWarm, x, y, 12, 30, 140, 0.2, 0.5, 30);
      fx.burst(fx.K.dust, f.x * TILE, f.y * TILE, 6, 5, 30, 0.3, 0.7, 5);
      fx.flash(x, y, 40, 0.9, fx.WARM, 0.25);
    },
  },
};
