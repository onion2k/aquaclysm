// What answers a tipper: the creak of its pin as it gives, the rush of what it throws and the
// splash where that lands, then the wooden knock as it comes upright; water flung from its mouth
// as it goes over and dripping from it while it stays over. Its rule is in `src/parts/tipper.js`.
import { TILE } from '../levels/grid.js';

// Where its mouth is, in level pixels, at the shape it is in: the middle of its open top.
function mouth(t) {
  const deg = (t.angles[t.at] * Math.PI) / 180;
  const mx = (-t.w * TILE) / 2;
  const my = -t.h * TILE;
  return { x: t.pivot.x + t.side * (mx * Math.cos(deg) - my * Math.sin(deg)), y: t.pivot.y + mx * Math.sin(deg) + my * Math.cos(deg) };
}

export default {
  knobs: {
    sound: { shots: { tip: 1, tipBack: 1 } },
    sparks: { tipDrip: 0.5 },
    camera: { shakes: { tip: 0.25 } },
  },
  buzz: { tip: [20] },
  worked: (t, game, heard) => heard.has('tip'),
  sounds: {
    // The pin creaking under the weight, the rush of the bucketful pouring out, and a moment later
    // the splash of it landing, a little further over on the side it was thrown to.
    tip(say, e, t) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.tip);
      const s = say.t;
      const side = t?.side ?? 1;
      say.tone(s, { type: 'sawtooth', f: 96, to: 62, glide: 0.4, lp: 700, dur: 0.45, gain: 0.12 * v, attack: 0.05, pan });
      say.tone(s + 0.02, { type: 'sawtooth', f: 190, to: 140, glide: 0.3, lp: 1100, dur: 0.3, gain: 0.05 * v, attack: 0.04, pan });
      say.hiss(s + 0.2, { filter: 'lowpass', f: 900, to: 2200, glide: 0.4, dur: 0.9, gain: 0.2 * v, attack: 0.15, pan });
      say.hiss(s + 0.6, { f: 2100, to: 500, glide: 0.4, q: 0.8, dur: 0.6, gain: 0.24 * v, pan: Math.max(-1, Math.min(1, pan + 0.2 * side)) });
      say.tone(s + 0.6, { f: 240, to: 80, glide: 0.2, dur: 0.28, gain: 0.16 * v, pan: Math.max(-1, Math.min(1, pan + 0.2 * side)) });
    },
    // Upright again: the bucket knocking down on its stop, wood on stone, and a clack after it.
    tipBack(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.tipBack);
      const s = say.t;
      say.tone(s, { f: 105, to: 52, glide: 0.08, dur: 0.18, gain: 0.34 * v, pan });
      say.hiss(s, { f: 1700, q: 3, dur: 0.06, gain: 0.16 * v, pan });
      say.hiss(s + 0.07, { f: 2300, q: 4, dur: 0.04, gain: 0.08 * v, pan });
    },
  },
  sparks: {
    // Water flung out of its mouth the way it tips, and a burst of mist.
    tip(fx, e, t) {
      const m = mouth(t);
      fx.spill(fx.K.drop, m.x - 8, m.x + 8, m.y, 18, 30, -110, -30, 0.4, 0.8);
      for (let i = 0; i < 10; i++) fx.emit(fx.K.drop, m.x, m.y, t.side * fx.range(40, 140), -fx.range(10, 90), fx.range(0.4, 0.8));
      fx.spill(fx.K.mist, m.x - 6, m.x + 6, m.y, 8, 30, -50, -10, 0.25, 0.5);
    },
    // Dust shaken from its pin, and the last drops off its rim.
    tipBack(fx, e, t) {
      fx.burst(fx.K.dust, t.pivot.x, t.pivot.y, 8, 5, 35, 0.3, 0.7, 5);
      const m = mouth(t);
      fx.spill(fx.K.drop, m.x - 6, m.x + 6, m.y, 6, 10, 0, 30, 0.3, 0.6);
    },
  },
  // Drips off its mouth while it stays over.
  moving(t, game, fx) {
    if (t.state !== 'open') return;
    const m = mouth(t);
    if (fx.near(m.x, m.y) && fx.chance() < fx.FX.tipDrip) fx.emit(fx.K.drop, m.x + fx.range(-4, 4), m.y, fx.range(-10, 10), fx.range(0, 30), fx.range(0.3, 0.6));
  },
};
