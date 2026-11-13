// What answers a waterwheel: the water heard pouring through it, its creak once for each paddle
// that comes round, mist where the stream strikes it, and water flung off its rim the way it
// turns. Its rule is in `src/parts/wheel.js`.
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const SITE = { f: 2100, q: 0.5, level: 0.24, wobble: 500 };
const GRIND = { hum: 68, tone: 0.12, f: 600, q: 4, noise: 0.8, beat: 4, chop: 'sine', depth: 0.9, level: 0.45 };

// The wheel's whole round, in level pixels.
const round = (w) => ({ x: w.cx - w.r, y: w.cy - w.r, w: w.r * 2, h: w.r * 2 });

export default {
  knobs: {
    // The wheel creaks once for each paddle that comes round, and is at full voice at this speed.
    sound: { sites: { wheel: SITE }, grind: { wheel: GRIND, paddles: 8, wheelFull: 4 } },
    // It flings water from its rim, fully at this turning speed.
    sparks: { wheelFull: 6, wheelFling: 1.6 },
  },
  voice: (w) => ({ timbre: SITE, ...round(w), slot: w.slot }),
  grind(w, game, S) {
    const omega = Math.abs(w.omega);
    return { timbre: GRIND, ...round(w), go: clamp(omega / S.grind.wheelFull, 0, 1), beat: Math.max(0.5, (omega * S.grind.paddles) / (Math.PI * 2)) };
  },
  spray(wh, game, fx) {
    const { K, FX } = fx;
    const turning = clamp(wh.omega / FX.wheelFull, 0, 1);
    if (!fx.near(wh.cx, wh.cy, 60)) return;
    const power = clamp(fx.sensors[wh.slot * 4 + 2] / FX.streamFull, 0, 1);
    for (let i = fx.times(power * FX.spray); i > 0; i--) fx.emit(K.mist, wh.cx + fx.range(-9, 9), wh.cy - wh.r - 1, fx.range(-55, 55), -fx.range(10, 80), fx.range(0.2, 0.5));
    for (let i = fx.times(turning * FX.wheelFling); i > 0; i--) {
      const a = fx.range(-2.6, 0.9);
      const rim = wh.omega * wh.r * 0.75;
      const out = fx.range(5, 30);
      fx.emit(
        fx.chance() < 0.5 ? K.drop : K.mist,
        wh.cx + Math.cos(a) * wh.r,
        wh.cy + Math.sin(a) * wh.r,
        -Math.sin(a) * rim + Math.cos(a) * out,
        Math.cos(a) * rim + Math.sin(a) * out - 15,
        fx.range(0.25, 0.6),
      );
    }
  },
};
