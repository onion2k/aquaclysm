// What answers an improvement: the moment it is found, which is a bigger moment than a gem's
// (a run of bells climbing over a swell, a shock of sparks in the gift's own colour, a flash, a
// knock of the camera and a buzz), and motes rising off it for as long as it waits on its plinth.
// Its rule is in `src/parts/upgrade.js`.

// Each gift's colours, as the effects' kit names them, and the step of the scale its bells start
// on, so the two are told apart by ear as well as by eye. A gift not here sounds as the first.
const GIFT = {
  twin: { flare: 'flareWarm', ring: 'ringWarm', spark: 'sparkWarm', light: 'WARM', root: 0 },
  magnet: { flare: 'flareWarm', ring: 'ringWarm', spark: 'sparkWarm', light: 'WARM', root: 2 },
  ember: { flare: 'flareWarm', ring: 'ringWarm', spark: 'sparkWarm', light: 'WARM', root: 4 },
  keel: { flare: 'flareCool', ring: 'ringCool', spark: 'sparkCool', light: 'COOL', root: 6 },
};
const giftOf = (name) => (Object.hasOwn(GIFT, name) ? GIFT[name] : GIFT.twin);

export default {
  knobs: {
    sound: { shots: { upgrade: 1 } },
    sparks: { giftMotes: 0.08 },
    camera: { shakes: { upgrade: 0.3 } },
  },
  buzz: { upgrade: [16, 40, 16, 40, 30] },
  worked: (u) => !!u.taken,
  sounds: {
    // Four bells climbing an arpeggio, each a little brighter than the last, over a low swell
    // and a rising shimmer: the gem's bell, grown into a moment.
    upgrade(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.upgrade);
      const t = say.t;
      const root = giftOf(e.gift).root;
      [0, 2, 4, 7].forEach((d, i) => say.bell(t + i * 0.09, say.note(root + d, 2), [1, 2.01], { dur: 1.1, gain: (0.11 + 0.02 * i) * v, pan: pan + (i - 1.5) * 0.15 }));
      say.tone(t + 0.36, { type: 'triangle', f: say.note(root + 7, 3), dur: 0.9, gain: 0.06 * v, pan, bus: say.far });
      say.tone(t, { f: say.note(root, 0), dur: 1.4, gain: 0.14 * v, attack: 0.3, pan });
      say.hiss(t, { f: 2500, to: 8000, glide: 0.6, q: 1.5, dur: 0.8, gain: 0.04 * v, attack: 0.2, pan, bus: say.far });
    },
  },
  sparks: {
    upgrade(fx, e, u) {
      const here = Number.isFinite(e.x) && Number.isFinite(e.y);
      const x = here ? e.x : u.x;
      const y = here ? e.y : u.y;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const { K } = fx;
      const g = giftOf(e.gift);
      fx.emit(K[g.flare], x, y, 0, 0, 0.3);
      fx.shock(K[g.ring], x, y, 30, 160, 0.45);
      fx.shock(K.ringCool, x, y, 16, 80, 0.35);
      fx.burst(K[g.spark], x, y, 30, 40, 170, 0.4, 0.9, 30);
      fx.burst(K.glint, x, y, 18, 10, 70, 0.6, 1.2, 25);
      fx.flash(x, y, 110, 1.8, fx[g.light], 0.6);
    },
  },
  // Motes rising off a gift that waits on its plinth, while it is on the screen.
  ambient(u, game, fx) {
    if (u.taken || game.kit?.has(u.gift) || !fx.near(u.x, u.y, 0) || fx.chance() >= fx.FX.giftMotes) return;
    fx.emit(fx.K.glint, u.x + fx.range(-5, 5), u.y + fx.range(0, 6), 0, -fx.range(8, 20), fx.range(0.5, 1));
  },
};
