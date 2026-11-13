// What answers bars across a way, a gate or a door: their grind while they rise, the iron or the
// stone as they come home, sparks and dust from their slot, and the tremble of the screen while
// the gate is hauled open. Each flavour has a voice of its own. Their rule is in `src/parts/bars.js`.
import { TILE } from '../levels/grid.js';
import { pixels } from './where.js';

// Machinery: a low buzz, a band of noise, and a beat that chops them into a grind.
const GRIND = {
  gate: { hum: 92, tone: 0.1, f: 1700, q: 3, noise: 0.6, beat: 12, chop: 'square', depth: 0.8, level: 0.4 },
  door: { hum: 41, tone: 0.3, f: 260, q: 0.8, noise: 1.2, beat: 7, chop: 'triangle', depth: 0.6, level: 0.24 },
};
// The gate is hauled open by the bucket over a second or two, and is felt for as long. The door
// is wound open by the wheel, and is heard and not felt.
const TREMBLES = { gate: true };

// The bars slam home into the roof of their slot: sparks from there, and dust shaken out of the frame.
function home(fx, e, r) {
  const { K } = fx;
  const x0 = r.x * TILE;
  const x1 = x0 + r.w * TILE;
  const top = r.y * TILE;
  fx.spill(K.sparkWarm, x0, x1, top + 2, 16, 70, 10, 130, 0.35, 0.8);
  for (let i = 0; i < 14; i++) fx.emit(K.dust, fx.range(x0 - 2, x1 + 2), top + fx.chance() * r.h * TILE, fx.range(-12, 12), fx.range(5, 40), fx.range(0.4, 0.9));
  fx.flash((x0 + x1) / 2, top + 4, 70, 1.3, fx.WARM, 0.4);
}

export default {
  knobs: {
    sound: { grind: GRIND, shots: { gateOpen: 1, doorOpen: 1 } },
    camera: { shakes: { gateOpen: 0.7, doorOpen: 0.7 } },
  },
  buzz: { gateOpen: [25], doorOpen: [25] },
  grind: (b) => (GRIND[b.flavour] ? { timbre: GRIND[b.flavour], ...pixels(b), at: b.open } : null),
  worked: (b) => b.open >= 1,
  rumble: (b) => (TREMBLES[b.flavour] ? b.open : null),
  sounds: {
    // The gate home in its slot: iron on stone, ringing, and the chain falling slack.
    gateOpen(say, e, b) {
      const { v, pan } = say.from(say.at(pixels(b)), say.S.shots.gateOpen);
      const t = say.t;
      say.tone(t, { f: 78, to: 37, glide: 0.2, dur: 0.36, gain: 0.5 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 1300, to: 200, glide: 0.12, dur: 0.2, gain: 0.32 * v, pan });
      say.bell(t, 392, [1, 2.41, 3.93], { dur: 0.75, gain: 0.1 * v, pan });
      [0.06, 0.13, 0.22].forEach((at) => say.hiss(t + at, { f: 3000 + 900 * say.chance(), q: 5, dur: 0.05, gain: 0.09 * v, pan }));
    },
    // The door home: a longer, deeper boom of stone, and two rising notes to say the way is open.
    doorOpen(say, e, b) {
      const { v, pan } = say.from(say.at(pixels(b)), say.S.shots.doorOpen);
      const t = say.t;
      say.tone(t, { f: 56, to: 30, glide: 0.5, dur: 0.95, gain: 0.55 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 320, to: 80, glide: 0.8, dur: 1.1, gain: 0.45 * v, pan });
      say.tone(t + 0.35, { type: 'triangle', f: say.note(0, 1), dur: 0.8, gain: 0.1 * v, attack: 0.02, pan });
      say.tone(t + 0.56, { type: 'triangle', f: say.note(3, 1), dur: 1.1, gain: 0.1 * v, attack: 0.02, pan });
    },
  },
  sparks: { gateOpen: home, doorOpen: home },
  // Dust from the foot of the bars as they rise, and the odd spark from the slot.
  moving(r, game, fx, memo) {
    const open = r.open;
    const was = memo.open ?? 0;
    memo.open = open;
    if (!(open > was && open < 1)) return;
    const x0 = r.x * TILE;
    const foot = r.y * TILE + r.h * TILE * (1 - open);
    if (!fx.near(x0, foot)) return;
    if (fx.chance() < fx.FX.grindDust) fx.emit(fx.K.dust, x0 + fx.chance() * r.w * TILE, foot, fx.range(-10, 10), fx.range(5, 30), fx.range(0.3, 0.6));
    if (fx.chance() < fx.FX.grindSpark) fx.emit(fx.K.sparkWarm, x0 + fx.chance() * r.w * TILE, r.y * TILE + 1, fx.range(-40, 40), fx.range(10, 60), fx.range(0.25, 0.5));
  },
};
