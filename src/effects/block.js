// What answers a block: the dry clack of planks set down on a tile, a lighter lift of them taken
// back, and a short dull knock when a press is refused, each with a little dust off the planks. The
// clack is the crate's knock tuned the same way, a hollow triangle tone and a tap of noise, and
// nothing that exists was retuned for it. Its rule is in `src/parts/block.js`.
export default {
  knobs: {
    sound: { shots: { blockSet: 1, blockTaken: 0.8, blockNo: 0.6 } },
  },
  buzz: { blockSet: [8], blockNo: [4] },
  sounds: {
    // Set down: the planks meet the tile, a hollow tone and a tap, and the water's slap on them
    // is the liquid's own.
    blockSet(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.blockSet);
      const t = say.t;
      say.tone(t, { type: 'triangle', f: 230, to: 150, glide: 0.05, dur: 0.1, gain: 0.22 * v, pan });
      say.tone(t, { f: 470, to: 320, glide: 0.04, dur: 0.05, gain: 0.06 * v, pan });
      say.hiss(t, { f: 1800, q: 1.2, dur: 0.035, gain: 0.08 * v, pan });
    },
    // Taken back: the same planks lifted, a little higher and softer, rising where the other falls.
    blockTaken(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.blockTaken);
      const t = say.t;
      say.tone(t, { type: 'triangle', f: 190, to: 300, glide: 0.07, dur: 0.1, gain: 0.14 * v, pan });
      say.hiss(t, { f: 2400, q: 1.2, dur: 0.03, gain: 0.05 * v, pan });
    },
    // Refused: a short low knock with no ring, the sound of a thing that does not go.
    blockNo(say, e) {
      const { v, pan } = say.from(say.place(e.x, e.y), say.S.shots.blockNo);
      const t = say.t;
      say.tone(t, { type: 'triangle', f: 110, to: 85, glide: 0.04, dur: 0.07, gain: 0.2 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 700, dur: 0.03, gain: 0.07 * v, pan });
    },
  },
  sparks: {
    // Dust off the planks where they land, thrown out along the tile's foot.
    blockSet(fx, e) {
      fx.spill(fx.K.dust, e.x - 4, e.x + 4, e.y + 3, fx.times(5), 22, -22, -6, 0.3, 0.55);
    },
    // A few motes as it comes up.
    blockTaken(fx, e) {
      fx.spill(fx.K.dust, e.x - 3, e.x + 3, e.y, fx.times(3), 14, -26, -8, 0.25, 0.45);
    },
    // A puff where it would not go, no more than that.
    blockNo(fx, e) {
      fx.spill(fx.K.dust, e.x - 2, e.x + 2, e.y, fx.times(2), 10, -12, -4, 0.2, 0.35);
    },
  },
};
