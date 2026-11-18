// What answers ice: a hiss of steam with a crackle in it while the flame melts it, steam rising
// where it melts, and meltwater dripping from under it. Its rule is in `src/parts/ice.js`, and
// how it melts in `src/parts/icefield.js`.
import { CELL, SOLID_WATER } from '../levels/grid.js';

export default {
  knobs: {
    sound: { shots: { melt: 1 } },
    // Each step the flame is on ice, the chance of a wisp of steam off it, and of a drop of
    // meltwater falling from its underside.
    sparks: { iceSteam: 0.55, iceDrip: 0.35 },
  },
  sounds: {
    // The ice spitting under the flame: a hiss that falls as the water in it boils off, a tick or
    // two of the ice cracking, and a drop landing. It is said four times a second while the ice
    // goes, so each overlaps the next and the hiss runs on unbroken.
    melt(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.melt);
      const t = say.t;
      say.hiss(t, { f: 3400, to: 1500, glide: 0.5, q: 1.2, dur: 0.6, gain: 0.11 * v, attack: 0.05, pan });
      say.hiss(t, { filter: 'highpass', f: 6500, dur: 0.12, gain: 0.025 * v, attack: 0.01, pan });
      const ticks = 1 + Math.floor(say.chance() * 2);
      for (let i = 0; i < ticks; i++) say.tone(t + 0.04 + say.chance() * 0.18, { type: 'square', f: 2200 + say.chance() * 1600, dur: 0.018, lp: 5000, gain: 0.025 * v, pan });
      say.tone(t + 0.14, { f: 820, to: 1350, glide: 0.05, dur: 0.07, gain: 0.04 * v, pan });
    },
  },
  sparks: {
    // A puff where it is melting, each time that is said.
    melt(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      fx.burst(fx.K.steam, e.x, e.y - 2, 3, 8, 30, 0.5, 1, 30);
    },
  },
  // While the flame is on it: wisps of steam off the melting, and meltwater dripping from the
  // underside of the ice below it, where there is an underside to drip from.
  moving(p, game, fx) {
    const f = p.f;
    if (!f.hot || !fx.near(f.hx, f.hy, 8)) return;
    if (fx.chance() < fx.FX.iceSteam) fx.emit(fx.K.steam, f.hx + fx.range(-6, 6), f.hy - fx.range(0, 4), fx.range(-12, 12), -fx.range(20, 55), fx.range(0.4, 0.9));
    if (fx.chance() >= fx.FX.iceDrip) return;
    const i = Math.floor(f.hx / CELL + fx.range(-4, 4)) - f.x;
    if (i < 0 || i >= f.w) return;
    for (let j = f.h - 1; j >= 0; j--) {
      if (!f.cells[j * f.w + i]) continue;
      // Ice standing on something has no underside there.
      const below = (f.y + j + 1) * game.size.gw + f.x + i;
      if (f.y + j + 1 >= game.size.gh || game.mask[below] & SOLID_WATER) return;
      fx.emit(fx.K.drop, (f.x + i + 0.5) * CELL, (f.y + j + 1) * CELL + 1, fx.range(-4, 4), fx.range(10, 40), fx.range(0.4, 0.8));
      return;
    }
  },
};
