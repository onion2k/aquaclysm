// A film's score, made from nothing: the booms, braams, risers and the running pulse a trailer is
// cut to, worked out sample by sample in Node and written as a WAV. Nothing is recorded and nothing
// is borrowed, so a film's sound is the film's own, and the same cues give the same bytes.
// It is not a tool itself, which is why it is not an .mjs.
//
// A cue is `{ at, play, for, gain }`, `at` and `for` in beats of the score's `bpm` (or in seconds
// when it has none), and `play` one of VOICES below. Every voice is a function from the cue to
// samples added into the mix; what is common to them (an oscillator, a filter, the seeded noise, the
// room they are all heard in) is above them.
export const RATE = 48000;

// The one source of chance: the noise is the same every time for the same seed.
const chance = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const TAU = Math.PI * 2;
const saw = (phase) => 2 * (phase - Math.floor(phase + 0.5));
const semis = (n) => 2 ** (n / 12);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// A filter whose corner can move every sample (Chamberlin's): gives the low, the band and the high.
function filter() {
  let low = 0;
  let band = 0;
  return (x, hz, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * clamp(hz, 20, 7500)) / RATE);
    low += f * band;
    const high = x - low - q * band;
    band += f * high;
    return { low, band, high };
  };
}

// The voices. Each is handed the mix (`add(i, left, right)`), the cue in seconds and samples, the
// score's root in hertz, and the noise.
export const VOICES = {
  // A drum the size of a room: a sine falling from a thump to a rumble, and the slap of its skin.
  boom({ add, n0, gain, noise }) {
    const lp = filter();
    let phase = 0;
    for (let i = 0; i < RATE * 2.2; i++) {
      const t = i / RATE;
      phase += (34 + 90 * Math.exp(-t * 14)) / RATE;
      const body = Math.sin(TAU * phase) * Math.exp(-t * 2.6);
      const skin = lp((noise() * 2 - 1) * Math.exp(-t * 40), 900).low * 1.4;
      const s = Math.tanh((body + skin) * 1.6) * gain;
      add(n0 + i, s, s);
    }
  },
  // The accent on a cut: a short boom with a bright crack over it.
  hit({ add, n0, gain, noise }) {
    const hp = filter();
    let phase = 0;
    for (let i = 0; i < RATE * 0.9; i++) {
      const t = i / RATE;
      phase += (45 + 120 * Math.exp(-t * 22)) / RATE;
      const body = Math.sin(TAU * phase) * Math.exp(-t * 6);
      const crack = hp((noise() * 2 - 1) * Math.exp(-t * 26), 2400).high * 0.5;
      const pan = 0.5 + 0.5 * Math.sin(n0);
      add(n0 + i, (body + crack * (1.3 - pan)) * gain * 0.8, (body + crack * (0.3 + pan)) * gain * 0.8);
    }
  },
  // The trailer's horn: a stack of saws a hair out of tune with each other, overdriven, the filter
  // thrown open as it sounds and closing as it is held.
  braam({ add, n0, len, gain, root }) {
    const notes = [1, 1.006, 0.994, 1.5, 2.003, 0.5];
    const phases = notes.map(() => 0);
    const [fl, fr] = [filter(), filter()];
    const total = len + RATE * 1.4;
    for (let i = 0; i < total; i++) {
      const t = i / RATE;
      let l = 0;
      let r = 0;
      notes.forEach((m, k) => {
        phases[k] += (root * 2 * m) / RATE;
        const s = saw(phases[k]);
        l += s * (k % 2 ? 0.35 : 1);
        r += s * (k % 2 ? 1 : 0.35);
      });
      const env = Math.min(1, t / 0.05) * (i < len ? 1 - 0.25 * (i / len) : Math.exp((-(i - len) / RATE) * 3.2));
      const corner = 240 + 2400 * Math.exp(-t * 1.6) + 300 * env;
      const drive = 1.8;
      add(n0 + i, Math.tanh(fl(l * 0.3, corner, 0.5).low * drive) * env * gain * 0.6, Math.tanh(fr(r * 0.3, corner, 0.5).low * drive) * env * gain * 0.6);
    }
  },
  // A low note that swells and breathes, for under a still picture.
  drone({ add, n0, len, gain, root }) {
    let [a, b, c] = [0, 0, 0];
    for (let i = 0; i < len; i++) {
      const t = i / RATE;
      a += (root * 2) / RATE;
      b += (root * 3.003) / RATE;
      c += (root * 4.01) / RATE;
      const env = Math.sin((Math.PI * i) / len) ** 0.6 * (0.8 + 0.2 * Math.sin(TAU * 0.7 * t));
      const s = (Math.sin(TAU * a) + 0.4 * Math.sin(TAU * b) + 0.25 * Math.sin(TAU * c)) * env * gain * 0.3;
      add(n0 + i, s, s);
    }
  },
  // The running figure a montage is cut to: plucked eighths in a minor key over a kick on each beat,
  // growing from `build[0]` to `build[1]` and brightening as it grows, with sixteenths ticking over
  // its second half.
  pulse({ add, n0, len, gain, root, beat, build = [0.4, 1], noise }) {
    const figure = [0, 0, 12, 0, 3, 0, 7, 5];
    const eighth = Math.round((beat * RATE) / 2);
    const notes = Math.floor(len / eighth);
    for (let k = 0; k < notes; k++) {
      const grown = build[0] + (build[1] - build[0]) * (k / Math.max(1, notes - 1));
      const hz = root * 4 * semis(figure[k % figure.length]);
      const lp = filter();
      let [p1, p2] = [0, 0];
      for (let i = 0; i < eighth * 1.6; i++) {
        const t = i / RATE;
        p1 += hz / RATE;
        p2 += (hz * 1.005) / RATE;
        const env = Math.min(1, t / 0.004) * Math.exp(-t * 11);
        const s = lp(saw(p1) + saw(p2), 300 + (900 + 2600 * grown) * Math.exp(-t * 16), 0.6).low * env * gain * grown * 0.34;
        add(n0 + k * eighth + i, s * (k % 2 ? 0.7 : 1), s * (k % 2 ? 1 : 0.7));
      }
      // The kick, on the beat.
      if (k % 2 === 0) {
        let phase = 0;
        for (let i = 0; i < RATE * 0.3; i++) {
          const t = i / RATE;
          phase += (42 + 110 * Math.exp(-t * 30)) / RATE;
          const s = Math.sin(TAU * phase) * Math.exp(-t * 12) * gain * grown * 0.7;
          add(n0 + k * eighth + i, s, s);
        }
      }
      // The ticks, two to an eighth, once it is half grown.
      if (k >= notes / 2) {
        for (let half = 0; half < 2; half++) {
          const hp = filter();
          for (let i = 0; i < RATE * 0.04; i++) {
            const s = hp((noise() * 2 - 1) * Math.exp((-i / RATE) * 160), 5000).high * gain * grown * 0.16;
            add(n0 + k * eighth + Math.round((half * eighth) / 2) + i, s * (half ? 0.4 : 1), s * (half ? 1 : 0.4));
          }
        }
      }
    }
  },
  // The climb into the last picture: noise and a tone both rising, louder all the way, cut dead.
  riser({ add, n0, len, gain, root, noise }) {
    const [bl, br] = [filter(), filter()];
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const x = i / len;
      phase += (root * 4 * 2 ** (x * 2.5)) / RATE;
      const env = x * x * Math.min(1, (len - i) / (RATE * 0.004));
      const corner = 250 * 28 ** x;
      const tone = Math.sin(TAU * phase) * 0.25 + saw(phase * 1.5) * 0.08;
      add(n0 + i, (bl(noise() * 2 - 1, corner, 0.25).band * 0.5 + tone) * env * gain * 0.55, (br(noise() * 2 - 1, corner, 0.25).band * 0.5 + tone) * env * gain * 0.55);
    }
  },
  // The rush of air through a cut: noise swelling to the cut and gone just after it. `at` is the cut.
  swish({ add, n0, gain, noise }) {
    const [bl, br] = [filter(), filter()];
    const before = Math.round(RATE * 0.22);
    const after = Math.round(RATE * 0.12);
    for (let i = -before; i < after; i++) {
      const x = i < 0 ? 1 + i / before : 1 - i / after;
      const corner = 700 + 3800 * x;
      const env = x ** 2.2 * gain * 0.45;
      const side = (i + before) / (before + after);
      add(n0 + i, bl(noise() * 2 - 1, corner, 0.35).band * env * (1 - side * 0.7), br(noise() * 2 - 1, corner, 0.35).band * env * (0.3 + side * 0.7));
    }
  },
  // The floor falling away: a sine sliding down out of hearing.
  drop({ add, n0, gain }) {
    let phase = 0;
    for (let i = 0; i < RATE * 1.8; i++) {
      const t = i / RATE;
      phase += (28 + 60 * Math.exp(-t * 1.8)) / RATE;
      const s = Math.sin(TAU * phase) * Math.min(1, t / 0.01) * Math.exp(-t * 1.7) * gain * 0.8;
      add(n0 + i, s, s);
    }
  },
  // Light on water: high partials of the root, ringing off.
  shimmer({ add, n0, len, gain, root }) {
    const partials = [16, 24, 32, 40, 48];
    const phases = partials.map(() => 0);
    const total = len + RATE;
    for (let i = 0; i < total; i++) {
      const t = i / RATE;
      let l = 0;
      let r = 0;
      partials.forEach((m, k) => {
        phases[k] += (root * m * (1 + 0.002 * k)) / RATE;
        const s = Math.sin(TAU * phases[k]) * (0.5 + 0.5 * Math.sin(TAU * (0.9 + k * 0.37) * t + k)) / (k + 1);
        l += k % 2 ? s : s * 0.4;
        r += k % 2 ? s * 0.4 : s;
      });
      const env = Math.min(1, t / 0.3) * Math.exp((-Math.max(0, i - len) / RATE) * 3) * gain * 0.12;
      add(n0 + i, l * env, r * env);
    }
  },
};

// The room everything is heard in: four echoes that feed themselves and two that smear them
// (Schroeder's), on each side, the two sides a little different so that the room has width.
function room(dry, lengths, wet) {
  const out = new Float32Array(dry.length);
  const combs = lengths.map((n) => ({ buf: new Float32Array(n), i: 0, damp: 0 }));
  const passes = [225, 556].map((n) => ({ buf: new Float32Array(n), i: 0 }));
  for (let i = 0; i < dry.length; i++) {
    let s = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.damp = y * 0.75 + c.damp * 0.25;
      c.buf[c.i] = dry[i] + c.damp * 0.83;
      c.i = (c.i + 1) % c.buf.length;
      s += y;
    }
    s *= 0.25;
    for (const p of passes) {
      const y = p.buf[p.i];
      p.buf[p.i] = s + y * 0.5;
      p.i = (p.i + 1) % p.buf.length;
      s = y - s * 0.5;
    }
    out[i] = dry[i] + s * wet;
  }
  return out;
}

// What is wrong with a score, as sentences; none if it can be played.
export function refuseScore(score) {
  const said = [];
  if (score.bpm !== undefined && !(score.bpm > 20 && score.bpm < 400)) said.push(`a score's bpm is a number of beats a minute, not ${score.bpm}`);
  for (const [i, cue] of (score.cues ?? []).entries()) {
    const where = `cue ${i + 1}`;
    if (!VOICES[cue.play]) said.push(`${where} plays "${cue.play}", which is no voice: the voices are ${Object.keys(VOICES).join(', ')}`);
    if (!(cue.at >= 0)) said.push(`${where} has no \`at\` of nought or more`);
    const unknown = Object.keys(cue).filter((k) => !['at', 'play', 'for', 'gain', 'build'].includes(k));
    if (unknown.length) said.push(`${where} says ${unknown.map((k) => `\`${k}\``).join(', ')}, which a cue does not have: it has at, play, for, gain and build`);
  }
  return said;
}

// The score as two lists of samples, `seconds` long. `root` is the key's low note in hertz (D, if
// not said), `wet` how much of the room is heard, and the whole is brought up to just under full.
export function renderScore({ seconds, bpm = null, root = 36.71, cues = [], wet = 0.3, seed = 1 }) {
  const n = Math.round(seconds * RATE);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const add = (i, l, r) => {
    if (i < 0 || i >= n) return;
    left[i] += l;
    right[i] += r;
  };
  const beat = bpm ? 60 / bpm : 1;
  const noise = chance(seed);
  for (const cue of cues) VOICES[cue.play]({ add, n0: Math.round(cue.at * beat * RATE), len: Math.round((cue.for ?? 1) * beat * RATE), gain: cue.gain ?? 1, build: cue.build, root, beat, noise });
  const l = room(left, [1557, 1617, 1491, 1422], wet);
  const r = room(right, [1580, 1640, 1514, 1445], wet);
  // The last tenth of a second is faded, so a voice still ringing at the end does not click.
  const tail = Math.round(RATE * 0.1);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const fade = Math.min(1, (n - i) / tail);
    l[i] = Math.tanh(l[i] * 0.9) * fade;
    r[i] = Math.tanh(r[i] * 0.9) * fade;
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  }
  const up = peak > 0 ? 0.89 / peak : 1;
  for (let i = 0; i < n; i++) {
    l[i] *= up;
    r[i] *= up;
  }
  return { left: l, right: r };
}

// A WAV of the two sides, sixteen bits a sample.
export function wav({ left, right }) {
  const out = Buffer.alloc(44 + left.length * 4);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + left.length * 4, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(left.length * 4, 40);
  for (let i = 0; i < left.length; i++) {
    out.writeInt16LE(Math.round(clamp(left[i], -1, 1) * 32767), 44 + i * 4);
    out.writeInt16LE(Math.round(clamp(right[i], -1, 1) * 32767), 46 + i * 4);
  }
  return out;
}
