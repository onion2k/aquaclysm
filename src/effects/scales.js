// What answers a pair of scales: the beam creaking on its pivot as the pans go, a soft knock as a
// pan comes down onto its stop with a puff of dust off it, and the water heard in each pan from
// its own sensor. Its rule is in `src/parts/scales.js`.
import { TILE } from '../levels/grid.js';

// The water in a pan: a slop more than a rush, lower than a bucket's.
const SITE = { f: 900, q: 0.8, level: 0.12, wobble: 180 };

// A pan's inside, in level pixels, where it is now; a stand-in a tool makes to say an event has
// no pans, and none.
const insideOf = (s, i) => {
  const p = s.pans?.[i];
  if (!p || !s.pan) return null;
  return { x: (p.x + 1) * TILE, y: p.rim * TILE + (i === 0 ? s.dy : -s.dy), w: s.pan.w * TILE, h: s.pan.h * TILE };
};

export default {
  knobs: { sound: { sites: { scales: SITE }, shots: { scalesCreak: 0.6, scalesStop: 0.9 } }, camera: { shakes: { scalesStop: 0.05 } } },
  buzz: { scalesStop: [10] },
  // Heard from the heavier pan's sensor, where most of its water is.
  voice(s) {
    if (s.slot === undefined || !s.weight) return null;
    const i = s.weight[1] > s.weight[0] ? 1 : 0;
    const box = insideOf(s, i);
    return box && { timbre: SITE, ...box, slot: s.slot + i };
  },
  sounds: {
    // The beam turning on its pin: a short low creak of a sawtooth sliding down, and a scrape.
    scalesCreak(say, e, s) {
      const { v, pan } = say.from(say.place(e.x - 8, e.y - 8, 16, 16), say.S.shots.scalesCreak);
      const t = say.t;
      const up = (s.tilt ?? 0.5) < 0.5 ? 1 : 1.12;
      say.tone(t, { type: 'sawtooth', f: 190 * up, to: 150 * up, glide: 0.12, lp: 900, dur: 0.16, gain: 0.16 * v, attack: 0.03, pan });
      say.hiss(t, { f: 2400, q: 3, dur: 0.1, gain: 0.05 * v, attack: 0.02, pan });
    },
    // A pan coming down onto its stop: a soft, low, padded knock of iron on its rest.
    scalesStop(say, e) {
      const { v, pan } = say.from(say.place(e.x - 8, e.y - 8, 16, 16), say.S.shots.scalesStop);
      const t = say.t;
      say.tone(t, { type: 'triangle', f: 120, to: 78, glide: 0.08, dur: 0.16, gain: 0.18 * v, pan });
      say.hiss(t, { filter: 'lowpass', f: 600, dur: 0.06, gain: 0.07 * v, pan });
    },
  },
  sparks: {
    // A little dust off the pan's underside as it comes to rest.
    scalesStop(fx, e) {
      fx.spill(fx.K.dust, e.x - 12, e.x + 12, e.y - 1, fx.times(5), 18, -20, -4, 0.3, 0.6);
    },
  },
  unseen: { scalesCreak: 'a creak is heard and not seen: the beam moving is what is seen' },
};
