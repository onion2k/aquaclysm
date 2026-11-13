// What answers the freeze tool: the pulse thrown (an airy rush falling away and a glassy ping,
// with a shock of cold sparks and a ring of frost-smoke), the crackle of the water taking as it
// freezes, as much of it as there was water; the drip and crack of frost thawing, and drops off it
// while it goes; the dead click of a press that came to nothing; and the hiss of the flame melting
// it, as ice hisses. Its rule is in `src/parts/frost.js`.
import { CELL, GW, GH, SOLID_WATER } from '../levels/grid.js';

export default {
  knobs: {
    sound: { shots: { freeze: 1, thaw: 1, noCharge: 1, frostMelt: 1 } },
    // Each step frost thaws on the screen, the chance of a drop falling from its underside; and
    // each step the flame is on it, of a wisp of steam off it.
    sparks: { frostDrip: 0.3, frostSteam: 0.55 },
    camera: { shakes: { freeze: 0.12 } },
  },
  buzz: { freeze: [10, 30, 18], noCharge: [6] },
  worked: (p, game, heard) => heard.has('freeze'),
  sounds: {
    // The pulse: a rush of air falling away as the cold goes out, a glassy ping over it, and then
    // the crackle of the water taking, a tick for every few cells frozen and spread over a moment.
    freeze(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.freeze);
      const t = say.t;
      say.hiss(t, { f: 7000, to: 2200, glide: 0.35, q: 1.4, dur: 0.45, gain: 0.07 * v, attack: 0.02, pan });
      say.hiss(t, { filter: 'lowpass', f: 900, to: 300, glide: 0.3, dur: 0.3, gain: 0.08 * v, attack: 0.01, pan });
      say.bell(t + 0.01, 1568, [1, 2.4, 3.9], { dur: 0.7, gain: 0.05 * v, pan });
      say.tone(t, { f: 392, to: 196, glide: 0.25, dur: 0.3, gain: 0.08 * v, attack: 0.01, pan });
      const ticks = Math.min(9, Math.ceil((e.cells ?? 0) / 12));
      for (let i = 0; i < ticks; i++) say.tone(t + 0.06 + say.chance() * 0.35, { type: 'square', f: 2600 + say.chance() * 2400, dur: 0.014, lp: 6500, gain: 0.03 * v, pan });
      if (ticks) say.hiss(t + 0.08, { filter: 'highpass', f: 5200, dur: 0.3, gain: 0.03 * v, attack: 0.05, pan });
    },
    // The last of it going: a crack, low, then two drops landing, one after the other.
    thaw(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.thaw);
      const t = say.t;
      say.hiss(t, { f: 1800, q: 3, dur: 0.05, gain: 0.1 * v, pan });
      say.tone(t, { f: 150, to: 70, glide: 0.06, dur: 0.12, gain: 0.12 * v, pan });
      say.tone(t + 0.12, { f: 760, to: 1300, glide: 0.05, dur: 0.07, gain: 0.05 * v, pan });
      say.tone(t + 0.31, { f: 900, to: 1500, glide: 0.05, dur: 0.06, gain: 0.04 * v, pan });
    },
    // Nothing came of it: a dry click, twice, short and low, as a switch that does not catch.
    noCharge(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.noCharge);
      const t = say.t;
      say.tone(t, { type: 'square', f: 260, to: 180, glide: 0.03, lp: 1800, dur: 0.05, gain: 0.14 * v, pan });
      say.hiss(t, { f: 2600, q: 5, dur: 0.03, gain: 0.12 * v, pan });
      say.tone(t + 0.08, { type: 'square', f: 200, to: 140, glide: 0.03, lp: 1400, dur: 0.05, gain: 0.11 * v, pan });
    },
    // Frost spitting under the flame as ice does, thinner and brighter, since frost is thin.
    melt(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.frostMelt);
      const t = say.t;
      say.hiss(t, { f: 4200, to: 1900, glide: 0.45, q: 1.2, dur: 0.5, gain: 0.1 * v, attack: 0.05, pan });
      say.hiss(t, { filter: 'highpass', f: 7000, dur: 0.1, gain: 0.025 * v, attack: 0.01, pan });
      const ticks = 1 + Math.floor(say.chance() * 2);
      for (let i = 0; i < ticks; i++) say.tone(t + 0.04 + say.chance() * 0.18, { type: 'square', f: 2600 + say.chance() * 1800, dur: 0.016, lp: 6000, gain: 0.022 * v, pan });
      say.tone(t + 0.13, { f: 900, to: 1450, glide: 0.05, dur: 0.06, gain: 0.035 * v, pan });
    },
  },
  sparks: {
    // A shock of cold going out to the pulse's edge, frost-smoke settling in it, and a flash.
    freeze(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const { K } = fx;
      fx.emit(K.flareCool, e.x, e.y, 0, 0, 0.25);
      fx.shock(K.ringCool, e.x, e.y, 22, 60, 0.3);
      fx.burst(K.sparkCool, e.x, e.y, 14, 20, 90, 0.25, 0.5, 10);
      fx.burst(K.glint, e.x, e.y, Math.min(14, 2 + Math.ceil((e.cells ?? 0) / 10)), 4, 30, 0.6, 1.2, 4);
      fx.burst(K.steam, e.x, e.y, 6, 4, 18, 0.5, 1, 6);
      fx.flash(e.x, e.y, 50, 0.9, fx.COOL, 0.3);
    },
    // A last splash of drops where it was, and a breath of mist.
    thaw(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      fx.burst(fx.K.drop, e.x, e.y, 6, 10, 40, 0.3, 0.6, 0);
      fx.burst(fx.K.mist, e.x, e.y, 4, 5, 20, 0.2, 0.5, 5);
    },
    // A puff of cold off the player, no bigger than a breath.
    noCharge(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      fx.burst(fx.K.dust, e.x, e.y - 2, 3, 4, 16, 0.2, 0.4, 6);
    },
    melt(fx, e) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      fx.burst(fx.K.steam, e.x, e.y - 2, 3, 8, 30, 0.5, 1, 30);
    },
  },
  // While frost thaws, drops from under it where it has an underside; while the flame is on it,
  // wisps of steam. Only for frost on the screen.
  moving(p, game, fx) {
    for (const u of p.pulses ?? []) {
      const f = u.f;
      if (!f.left) continue;
      if (f.hot && fx.near(f.hx, f.hy, 8) && fx.chance() < fx.FX.frostSteam) fx.emit(fx.K.steam, f.hx + fx.range(-5, 5), f.hy - fx.range(0, 4), fx.range(-12, 12), -fx.range(20, 50), fx.range(0.4, 0.8));
      if (!u.gone || !fx.near(u.x, u.y, 16) || fx.chance() >= fx.FX.frostDrip) continue;
      const i = Math.floor(fx.range(0, f.w));
      for (let j = f.h - 1; j >= 0; j--) {
        if (!f.cells[j * f.w + i]) continue;
        const below = (f.y + j + 1) * GW + f.x + i;
        if (f.y + j + 1 >= GH || game.mask[below] & SOLID_WATER) break;
        fx.emit(fx.K.drop, (f.x + i + 0.5) * CELL, (f.y + j + 1) * CELL + 1, fx.range(-4, 4), fx.range(10, 40), fx.range(0.4, 0.8));
        break;
      }
    }
  },
};
