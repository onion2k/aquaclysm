// What answers a sprout: four soft notes and a shimmer as it flowers, petals and pollen thrown
// up, pollen off it for as long as it is in flower, and the hint that it is thirsty. Its rule is
// in `src/parts/sprout.js`.
import { T } from '../tuning.js';

export default {
  knobs: {
    sound: { shots: { bloom: 1 } },
    sparks: { pollenChance: 0.06 },
    camera: { shakes: { bloom: 0.1 } },
  },
  buzz: { bloom: [10, 30, 10] },
  sounds: {
    // A sprout flowering: four soft notes opening upwards over a swell, and a shimmer like petals.
    bloom(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.bloom);
      const t = say.t;
      const base = e.index ?? 0;
      [0, 2, 4, 5].forEach((d, i) => say.tone(t + i * 0.11, { type: 'triangle', f: say.note(base + d, 1), dur: 1.3, gain: 0.09 * v, attack: 0.05, pan: pan + (i - 1.5) * 0.2, bus: say.far }));
      say.tone(t, { f: say.note(base, 0), dur: 1.6, gain: 0.12 * v, attack: 0.5, pan });
      say.hiss(t, { f: 3000, to: 7000, glide: 0.8, q: 2, dur: 1, gain: 0.035 * v, attack: 0.4, pan, bus: say.far });
    },
  },
  sparks: {
    bloom(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const { K } = fx;
      fx.emit(K.flareLime, e.x, e.y - 3, 0, 0, 0.22);
      fx.shock(K.ringLime, e.x, e.y - 3, 18, 110, 0.35);
      fx.burst(K.petal, e.x, e.y - 3, 22, 20, 85, 1, 1.8, 50);
      fx.burst(K.pollen, e.x, e.y - 3, 8, 5, 30, 0.8, 1.5, 15);
      fx.flash(e.x, e.y, 75, 1.3, [1, 0.85, 0.5], 0.6);
    },
  },
  // Pollen off each flower, while it is on the screen.
  ambient(s, game, fx) {
    if (s.open && fx.near(s.x, s.y, 0) && fx.chance() < fx.FX.pollenChance) fx.emit(fx.K.pollen, s.x + fx.range(-6, 6), s.y + fx.range(-8, 2), fx.range(-6, 6), -fx.range(4, 14), fx.range(0.8, 1.6));
  },
  // A sprout near the player, before any has flowered, is the lesson: water makes things grow.
  hint(s, game) {
    const p = game.player;
    const cx = p.x + T.playerW / 2;
    return game.tally.blooms.got === 0 && !s.open && Math.abs(s.x - cx) < 40 && Math.abs(s.y - p.y) < 40 ? 'A THIRSTY SPROUT - IT WANTS WATER' : null;
  },
};
