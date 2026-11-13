// What answers the way out: light rising in its mouth, faster once it is reached, and the burst
// of the win where it is. The fanfare and the confetti that rains after it are the run's, not the
// exit's, and are in `src/sound.js` and `src/fx.js`. Its rule is in `src/parts/exit.js`.
export default {
  knobs: { sparks: { portalChance: 0.3 } },
  // The game says the win without saying which way out was reached, so every exit answers it.
  nameless: ['win'],
  worked: (e) => e.out >= 1,
  sparks: {
    win(fx, e, ex) {
      const { K } = fx;
      const x = ex.x + ex.w / 2;
      const y = ex.y + ex.h / 2;
      fx.emit(K.flareLime, x, y, 0, 0, 0.3);
      fx.shock(K.ringLime, x, y, 32, 190, 0.5);
      fx.burst(K.confetti, x, y - 6, 110, 30, 230, 2.5, 4.5, 100);
      fx.burst(K.sparkLime, x, y, 24, 40, 170, 0.4, 0.9, 40);
      fx.flash(x, y, 150, 2, fx.LIME, 0.9);
    },
  },
  // Light rising in its mouth, while it is on the screen.
  ambient(ex, game, fx) {
    if (fx.near(ex.x + ex.w / 2, ex.y + ex.h / 2, 0) && fx.chance() < fx.FX.portalChance * (ex.out >= 1 ? 3 : 1))
      fx.emit(fx.K.portal, ex.x + fx.range(4, ex.w - 4), ex.y + ex.h - fx.chance() * 8, fx.range(-4, 4), -fx.range(8, 30), fx.range(0.5, 1.1));
  },
};
