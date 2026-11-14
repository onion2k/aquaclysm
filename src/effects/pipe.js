// What answers a pipe: water heard running out of its spout, from the sensor that counts it there;
// a gurgle at its mouth now and then while it passes, two or three gulps of air going down; spray
// where its water leaves the spout; and, as it stops, a last few drips from the spout and the plink
// of them. Its rule is in `src/parts/pipe.js`.
import { TILE } from '../levels/grid.js';

// A voice of its own for the water out of the spout: lower and rounder than a fountain's, as water
// out of a pipe is.
const SITE = { f: 820, q: 1.4, level: 0.18, wobble: 180 };
// Spray at the spout is thrown while it passes, more of it the faster, at most `most` a step.
const SPRAY = { pipeSprayMost: 1.2 };
const WAYS = { down: [0, 1], left: [-1, 0], right: [1, 0] };

// Where its water leaves the spout, in level pixels.
const lip = (p) => {
  const [dx, dy] = WAYS[p.spout.to];
  return { x: (p.spout.x + 0.5 + dx * 0.5) * TILE, y: (p.spout.y + 0.5 + dy * 0.5) * TILE, dx, dy };
};

export default {
  knobs: { sound: { sites: { pipe: SITE }, shots: { pipe: 1 } }, sparks: SPRAY },
  // Heard about its spout, from its sensor there; a part with no spout (a stand-in) is not heard.
  voice: (p) => (p.spout ? { timbre: SITE, x: p.spout.x * TILE - TILE, y: p.spout.y * TILE - TILE, w: TILE * 3, h: TILE * 3, slot: p.slot } : null),
  // A pipe counts as worked once it has been heard to pass.
  worked: (p, game, heard) => heard.has('pipeGurgle'),
  sounds: {
    // Gulps of air going down its mouth: two or three short bubbles rising in pitch, under a wet hiss.
    pipeGurgle(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.pipe);
      const t = say.t;
      const k = 0.8 + 0.4 * (Number.isFinite(e.out) ? e.out : 1);
      const n = say.chance() < 0.5 ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const at = t + i * (0.055 + 0.03 * say.chance());
        const f = (150 + 90 * say.chance()) * k;
        say.tone(at, { f, to: f * 2.4, glide: 0.05, dur: 0.07, gain: 0.3 * v, pan });
      }
      say.hiss(t, { filter: 'lowpass', f: 900, to: 400, glide: 0.15, dur: 0.18, gain: 0.08 * v, pan });
    },
    // The last drips off the spout as it stops.
    pipeDrip(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.pipe);
      const t = say.t;
      for (let i = 0; i < 3; i++) {
        const at = t + 0.12 + i * (0.22 + 0.1 * say.chance());
        say.tone(at, { f: 1300 + 300 * say.chance(), to: 2400, glide: 0.02, dur: 0.06, gain: 0.16 * v * (1 - i * 0.25), pan });
        say.bell(at + 0.01, 2100 + 200 * i, [1, 2.4], { dur: 0.12, gain: 0.03 * v, pan });
      }
    },
  },
  unseen: { pipeGurgle: 'it is heard at the mouth; what is seen of it is the water running in the glass' },
  sparks: {
    // A few drops fall from the lip of the spout as it stops, and the last catches the light there.
    pipeDrip(fx, e) {
      const { K } = fx;
      fx.burst(K.drop, e.x, e.y, 4, 5, 25, 0.4, 0.8, 0);
      fx.emit(K.mist, e.x, e.y, 0, 10, 0.4);
      fx.emit(K.glint, e.x, e.y - 1, 0, 0, 0.5);
    },
  },
  spray(p, game, fx) {
    if (!p.spout || !((p.out ?? 0) > 0.03)) return;
    const s = lip(p);
    if (!fx.near(s.x, s.y, 40)) return;
    for (let i = fx.times(p.out * fx.FX.pipeSprayMost); i > 0; i--) {
      const along = fx.range(60, 140);
      fx.emit(fx.chance() < 0.5 ? fx.K.drop : fx.K.mist, s.x + fx.range(-3, 3), s.y + fx.range(-2, 2), s.dx * along + fx.range(-25, 25), s.dy * along + fx.range(-40, 10), fx.range(0.2, 0.5));
    }
  },
};
