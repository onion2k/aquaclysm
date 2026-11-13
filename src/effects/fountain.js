// What answers a fountain: its column heard as running water, from the sensor that counts it, and
// spray where the column breaks at its head. It has no events: turned on, it is heard as soon as
// its water runs, and turned off, as it falls quiet. Its rule is in `src/parts/fountain.js`.
import { TILE } from '../levels/grid.js';

// A voice of its own, a little brighter and busier than a well's, as thrown water is.
const SITE = { f: 1250, q: 1.1, level: 0.2, wobble: 260 };
// Spray at the head is thrown while that box holds at least `from` particles, more of it the more
// it holds up to `full`, at most `most` a step.
const SPRAY = { fountainSprayFrom: 6, fountainSprayFull: 60, fountainSprayMost: 3 };

// The column, in level pixels, as its sensor counts it: from the grate to its head.
const column = (f) => {
  const top = f.y * TILE - f.rise * TILE - 26;
  return { x: f.x * TILE - 4, y: top, w: TILE + 8, h: f.y * TILE - top };
};

export default {
  knobs: { sound: { sites: { fountain: SITE } }, sparks: SPRAY },
  voice: (f) => ({ timbre: SITE, ...column(f), slot: f.slot }),
  // A fountain counts as worked once it has run.
  worked: (f) => !!f.on,
  spray(f, game, fx) {
    const FX = fx.FX;
    const n = fx.sensors[(f.slot + 1) * 4] ?? 0;
    if (!f.on || n < FX.fountainSprayFrom) return;
    const x = f.x * TILE + TILE / 2;
    const y = f.y * TILE - f.rise * TILE - 12;
    if (!fx.near(x, y, 40)) return;
    const power = Math.min(1, n / FX.fountainSprayFull);
    for (let i = fx.times(power * FX.fountainSprayMost); i > 0; i--) fx.emit(fx.K.mist, x + fx.range(-5, 5), y + fx.range(-4, 4), fx.range(-45, 45), -fx.range(5, 40), fx.range(0.25, 0.6));
    if (fx.chance() < power * 0.4) fx.emit(fx.K.drop, x + fx.range(-4, 4), y, fx.either() * fx.range(30, 80), -fx.range(10, 50), fx.range(0.4, 0.8));
  },
};
