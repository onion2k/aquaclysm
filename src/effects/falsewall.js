// What answers a false wall found: a low scrape of stone and a soft two-note rise, to say that a way is open and
// a secret is out, and a little dust shaken from the top of its box and from where the player touched it. Its
// rule is in `src/parts/falsewall.js`, its picture's dissolve is in `src/pictures/falsewall.js`.
import { TILE } from '../levels/grid.js';

export default {
  knobs: {
    sound: { shots: { wallFound: 1 } },
    sparks: { wallDust: 14 },
  },
  buzz: { wallFound: [18] },
  sounds: {
    // Stone on stone, and under it two notes up the scale.
    wallFound(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.wallFound);
      const t = say.t;
      say.hiss(t, { filter: 'lowpass', f: 640, to: 120, glide: 0.5, dur: 0.6, gain: 0.3 * v, pan });
      say.tone(t, { f: 62, to: 38, glide: 0.35, dur: 0.5, gain: 0.3 * v, pan });
      say.tone(t + 0.12, { type: 'triangle', f: say.note(2, 2), dur: 0.6, gain: 0.09 * v, attack: 0.02, pan });
      say.tone(t + 0.3, { type: 'triangle', f: say.note(6, 2), dur: 0.9, gain: 0.09 * v, attack: 0.02, pan, bus: say.far });
    },
  },
  sparks: {
    wallFound(fx, e, w) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const { K } = fx;
      const x0 = w.x * TILE;
      fx.spill(K.dust, x0, x0 + w.w * TILE, w.y * TILE + 2, fx.FX.wallDust, 20, 5, 30, 0.4, 0.9);
      fx.burst(K.dust, e.x, e.y, 8, 15, 50, 0.3, 0.7, 10);
    },
  },
};
