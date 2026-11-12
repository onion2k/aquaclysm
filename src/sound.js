// The game's sound, made in the browser with nothing loaded. It is told what happens through
// the game's events, and once a step it reads the game and the liquid's readings for what
// goes on sounding: the jetpack, the water, the machinery. The game runs the same without it.
//
// Everything is synthesised with the Web Audio API: oscillators, filtered noise, and one
// made-up echo of a cave. `buildSound` makes the whole graph on whatever context it is
// handed, so tools/hear.mjs can render it offline and measure it; `createSound` is the live
// wrapper the game holds, which makes a real context on the first key or touch and not before.
//
// It only ever reads the game. What it keeps between steps (the last position of each
// mechanism, where the tune has got to) is its own.
import { TILE, mulberry32 } from './level.js';
import { PROBE } from './game.js';
import { T } from './tuning.js';

// Every number worth tinkering with. Levels are gains (1 is full scale before the limiter),
// pitches are in hertz, times in seconds, and distances in level pixels.
export const S = {
  seed: 7,
  master: 0.8,
  // One-shot voices alive at once. A voice asked for beyond this is dropped, not queued.
  voices: 40,
  // The limiter: a hard compressor, then a curve that cannot put out more than `ceiling`.
  limit: { threshold: -12, knee: 6, ratio: 16, attack: 0.002, release: 0.15, ceiling: 0.94, drive: 1.1 },
  // The cave's echo, and how much of each kind of sound is sent into it.
  echo: { seconds: 1.9, level: 0.5, steady: 0.1, shots: 0.3, far: 1 },
  farDry: 0.6,
  // How far a sound carries (it is at half loudness this far away), and how far to one side is all the way.
  hearing: 170,
  panWidth: 200,
  panMost: 0.85,
  // A one-shot at a mechanism is never fainter than this share, so news from across the level still arrives.
  carries: 0.4,
  // Under water: where the top of everything is cut off, from dry to fully under.
  under: { open: 17000, shut: 420 },
  // How fast things that follow the game move to where they should be.
  ease: { fast: 0.03, slow: 0.25, mute: 0.015 },

  jet: {
    level: 0.2,
    // The hiss of the flame and the body under it. Both fall in pitch as the tank empties.
    hiss: [480, 420],
    hissQ: 0.7,
    rumble: 170,
    rumbleLevel: 1.8,
    drone: [52, 22],
    droneLevel: 0.5,
    // Below this much fuel the flame starts to break up, at this rate, rising to the second.
    sputterBelow: 0.4,
    sputter: [13, 26],
    sputterDepth: 0.5,
  },

  water: {
    // The summed speed of the particles in a box, and the change in their number a second, that count as a full rush.
    speedFull: 30000,
    fillFull: 500,
    wobble: 0.9,
    // Each place has a voice of its own, so the bucket does not sound like the pit.
    sites: {
      bucket: { f: 1500, q: 0.8, level: 0.2, wobble: 300 },
      well: { f: 850, q: 1.6, level: 0.2, wobble: 150 },
      wheel: { f: 2100, q: 0.5, level: 0.24, wobble: 500 },
      pit: { f: 520, q: 0.5, level: 0.26, wobble: 120 },
      // The water the player is standing in or under.
      player: { f: 1100, q: 0.6, level: 0.16, wobble: 250 },
    },
  },

  // Machinery: a low buzz, a band of noise, and a beat that chops them into a grind.
  grind: {
    gate: { hum: 92, tone: 0.1, f: 1700, q: 3, noise: 0.6, beat: 12, chop: 'square', depth: 0.8, level: 0.4 },
    lift: { hum: 58, tone: 0.3, f: 700, q: 2, noise: 0.25, beat: 6, chop: 'triangle', depth: 0.3, level: 0.2 },
    door: { hum: 41, tone: 0.3, f: 260, q: 0.8, noise: 1.2, beat: 7, chop: 'triangle', depth: 0.6, level: 0.24 },
    wheel: { hum: 68, tone: 0.12, f: 600, q: 4, noise: 0.8, beat: 4, chop: 'sine', depth: 0.9, level: 0.45 },
    // The wheel creaks once for each paddle that comes round, and is at full voice at this speed.
    paddles: 8,
    wheelFull: 4,
    // The lift's motor drops this much in pitch on the way down.
    liftDown: 0.8,
  },

  bed: {
    air: 0.045,
    airF: 230,
    breath: 0.07,
    wind: 0.012,
    windF: 720,
    windQ: 7,
    windSway: 260,
    // Drips: seconds between them (least, and the spread over it), and what one sounds like.
    dripEvery: [1.4, 5],
    drip: [750, 1700],
    dripLevel: 0.05,
  },

  tune: {
    // D minor pentatonic, as semitones over the root, which is the D below middle C.
    root: 146.83,
    scale: [0, 3, 5, 7, 10],
    beat: 0.44,
    // The chance of a note on a beat with nothing worked, and what each mechanism worked adds.
    melody: [0.12, 0.07],
    level: 0.055,
    ring: 1.8,
    // From this many mechanisms worked: a bass note every eight beats, sparks between beats, an answer a beat later.
    bassFrom: 2,
    bass: 0.07,
    sparkFrom: 4,
    spark: 0.22,
    answerFrom: 6,
    // A held chord under it all, growing with each mechanism.
    pad: [0.006, 0.006],
    padF: 600,
    // The fanfare, as semitones over the root an octave up: a run, then a chord.
    fanfare: [0, 4, 7, 12],
    chord: [12, 16, 19, 24],
  },

  // The loudness of each event's sound as a whole.
  shots: { valve: 1, land: 1, splash: 1, surface: 1.7, fuelOut: 1.6, jetOn: 1, jetOff: 1, bucketFull: 1, gateOpen: 1, doorOpen: 1, liftTop: 1.5, gem: 1, bloom: 1, win: 1 },
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Builds the whole of the sound on a context, live or offline, and returns what drives it.
// Nothing here waits on the wall clock: every time is the context's own.
export function buildSound(ctx) {
  const rndNoise = mulberry32(S.seed);
  // Chance is kept in separate streams, so an event sounding does not change which note the
  // tune plays next, and a render with one event left out differs by that event alone.
  let rndBed = mulberry32(S.seed + 1);
  let rndTune = mulberry32(S.seed + 2);
  const rndShot = mulberry32(S.seed + 3);

  // --- The way out: everything, muffled when under, then limited, then the mute. ---
  const mix = ctx.createGain();
  const under = ctx.createBiquadFilter();
  under.type = 'lowpass';
  under.frequency.value = S.under.open;
  under.Q.value = 0.7;
  const master = ctx.createGain();
  master.gain.value = S.master;
  const squash = ctx.createDynamicsCompressor();
  for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) squash[k].value = S.limit[k];
  // The compressor lets the front of a loud sound through, so the last word is a curve that
  // bends towards a ceiling and never passes it: nothing after it can be over full scale.
  const ceiling = ctx.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) curve[i] = (S.limit.ceiling * Math.tanh(S.limit.drive * (i / 1024 - 1))) / Math.tanh(S.limit.drive);
  ceiling.curve = curve;
  const mute = ctx.createGain();
  mix.connect(under).connect(master).connect(squash).connect(ceiling).connect(mute).connect(ctx.destination);

  // --- The cave: noise dying away, used as the echo of everything sent to it. ---
  const noise = (seconds, channels, shape) => {
    const n = Math.floor(seconds * ctx.sampleRate);
    const buf = ctx.createBuffer(channels, n, ctx.sampleRate);
    for (let c = 0; c < channels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (rndNoise() * 2 - 1) * shape(i / n);
    }
    return buf;
  };
  const cave = ctx.createConvolver();
  cave.buffer = noise(S.echo.seconds, 2, (k) => Math.exp(-6.9 * k) * Math.min(1, k * 150));
  const caveOut = ctx.createGain();
  caveOut.gain.value = S.echo.level;
  cave.connect(caveOut).connect(mix);
  // A bus is somewhere to send a kind of sound: so much of it straight out, so much into the cave.
  const bus = (dry, wet) => {
    const b = ctx.createGain();
    const d = ctx.createGain();
    const w = ctx.createGain();
    d.gain.value = dry;
    w.gain.value = wet;
    b.connect(d).connect(mix);
    b.connect(w).connect(cave);
    return b;
  };
  const steady = bus(1, S.echo.steady);
  const shots = bus(1, S.echo.shots);
  const far = bus(S.farDry, S.echo.far);

  // Two streams of the same noise at different speeds, so two voices side by side are not one voice twice.
  const hissBuf = noise(2, 1, () => 1);
  const stream = (rate, from) => {
    const src = ctx.createBufferSource();
    src.buffer = hissBuf;
    src.loop = true;
    src.playbackRate.value = rate;
    src.start(0, from);
    return src;
  };
  const noiseA = stream(1, 0);
  const noiseB = stream(0.83, 0.9);

  // Small makers for the fixed part of the graph.
  const gain = (v) => {
    const g = ctx.createGain();
    g.gain.value = v;
    return g;
  };
  const filter = (type, f, q = 0.7) => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const osc = (type, f) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.start();
    return o;
  };
  const panner = () => ctx.createStereoPanner();

  // A value that follows the game is moved towards its target, and only when the target has
  // changed: sixty automation events a second on every parameter would pile up for nothing.
  const aimed = new Map();
  const aim = (param, v, ease = S.ease.fast) => {
    const was = aimed.get(param);
    if (was === v || (was && v && Math.abs(v - was) < Math.abs(was) * 0.005)) return;
    aimed.set(param, v);
    param.setTargetAtTime(v, ctx.currentTime, ease);
  };

  // --- The jetpack: hiss, a rumble under it, a drone under that, and a chopper for the sputter. ---
  const J = S.jet;
  const jet = {
    out: gain(0),
    hiss: filter('bandpass', J.hiss[0] + J.hiss[1], J.hissQ),
    drone: osc('sawtooth', J.drone[0] + J.drone[1]),
    chop: osc('square', J.sputter[0]),
    depth: gain(0),
  };
  noiseA.connect(jet.hiss).connect(jet.out);
  noiseA.connect(filter('lowpass', J.rumble)).connect(gain(J.rumbleLevel)).connect(jet.out);
  jet.drone.connect(filter('lowpass', 320)).connect(gain(J.droneLevel)).connect(jet.out);
  jet.chop.connect(jet.depth).connect(jet.out.gain);
  jet.out.connect(steady);

  // --- Water: one filtered rush for each place it can be, each panned to where that place is. ---
  const wobble = osc('sine', S.water.wobble);
  const sites = Object.entries(S.water.sites).map(([name, k], i) => {
    const band = filter('bandpass', k.f, k.q);
    const out = gain(0);
    const pan = panner();
    const sway = gain(k.wobble);
    wobble.connect(sway).connect(band.frequency);
    (i % 2 ? noiseA : noiseB).connect(band).connect(out).connect(pan).connect(steady);
    return { name, k, out, pan, probe: PROBE[name.toUpperCase()], count: 0, rate: 0, skip: 0 };
  });

  // --- Machinery: each mechanism has a voice that is silent until it moves. ---
  const mechs = ['gate', 'lift', 'door', 'wheel'].map((name, i) => {
    const k = S.grind[name];
    const out = gain(0);
    const pan = panner();
    const hum = osc('sawtooth', k.hum);
    const chop = osc(k.chop, k.beat);
    const depth = gain(0);
    hum.connect(filter('lowpass', k.hum * 6)).connect(gain(k.tone)).connect(out);
    (i % 2 ? noiseB : noiseA).connect(filter('bandpass', k.f, k.q)).connect(gain(k.noise)).connect(out);
    chop.connect(depth).connect(out.gain);
    out.connect(pan).connect(steady);
    return { name, k, out, pan, hum, chop, depth, was: null, moving: 0 };
  });

  // --- The bed: cave air that breathes, a thin wind that wanders, and the pad under the tune. ---
  const B = S.bed;
  const air = gain(B.air);
  noiseB.connect(filter('lowpass', B.airF)).connect(air).connect(far);
  osc('sine', B.breath).connect(gain(B.air * 0.5)).connect(air.gain);
  const wind = filter('bandpass', B.windF, B.windQ);
  noiseA.connect(wind).connect(gain(B.wind)).connect(far);
  osc('sine', 0.045).connect(gain(B.windSway)).connect(wind.frequency);
  const U = S.tune;
  const pad = gain(0);
  const padTone = filter('lowpass', U.padF);
  for (const f of [U.root / 2, (U.root / 2) * 1.4983, U.root * 1.003]) osc('triangle', f).connect(padTone);
  padTone.connect(pad).connect(far);

  // --- One-shots. Each is a source, an envelope and a pan, made for the sound and let go when it ends. ---
  let voices = [];
  const alive = (t) => {
    voices = voices.filter((v) => v.end > t);
    return voices.length;
  };
  // The envelope and the pan every one-shot ends in. Null when there are too many already.
  const strip = (src, t, o) => {
    if (alive(ctx.currentTime) >= S.voices) return null;
    const dur = o.dur;
    const peak = Math.max(0.0002, o.gain);
    const env = ctx.createGain();
    const pan = panner();
    pan.pan.value = clamp(o.pan ?? 0, -1, 1);
    // It dies away as a ratio, down to a thousandth, so stopping the source there cannot be heard.
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + (o.attack ?? 0.004));
    env.gain.exponentialRampToValueAtTime(peak * 0.001, t + dur);
    env.connect(pan).connect(o.bus ?? shots);
    src.start(t);
    src.stop(t + dur);
    // A voice that has ended is cut out of the graph, so an hour of play holds no more than a minute of it.
    src.onended = () => pan.disconnect();
    voices.push({ end: t + dur, src });
    return env;
  };
  const glide = (param, t, o) => {
    param.setValueAtTime(o.f, t);
    if (o.to) param.exponentialRampToValueAtTime(o.to, t + (o.glide ?? o.dur));
  };
  // A pitched voice: { f, to, glide, type, lp, dur, gain, attack, pan, bus }.
  const tone = (t, o) => {
    const src = ctx.createOscillator();
    src.type = o.type ?? 'sine';
    const env = strip(src, t, o);
    if (!env) return;
    glide(src.frequency, t, o);
    if (o.lp) src.connect(filter('lowpass', o.lp)).connect(env);
    else src.connect(env);
  };
  // A voice of noise through a filter that can sweep: { filter, f, to, glide, q, dur, gain, attack, pan, bus }.
  const hiss = (t, o) => {
    const src = ctx.createBufferSource();
    src.buffer = hissBuf;
    src.loop = true;
    const env = strip(src, t, o);
    if (!env) return;
    const band = filter(o.filter ?? 'bandpass', o.f, o.q ?? 1);
    glide(band.frequency, t, o);
    src.connect(band).connect(env);
  };
  // A struck thing: partials that are not harmonics, each dying faster than the one below.
  const bell = (t, f, parts, o) => parts.forEach((p, i) => tone(t, { ...o, f: f * p, dur: o.dur / (1 + i * 0.9), gain: o.gain / (1 + i * 1.3) }));
  const note = (degree, octave) => {
    const n = U.scale.length;
    return U.root * 2 ** (octave + Math.floor(degree / n) + U.scale[((degree % n) + n) % n] / 12);
  };

  // --- Where things are. A sound's loudness and side come from where it is against the player. ---
  const place = (game, x, y, w = 0, h = 0) => {
    const px = game.player.x + T.playerW / 2;
    const py = game.player.y + T.playerH / 2;
    const dx = clamp(px, x, x + w) - px;
    const dy = clamp(py, y, y + h) - py;
    return { near: 1 / (1 + (dx * dx + dy * dy) / (S.hearing * S.hearing)), pan: clamp(dx / S.panWidth, -1, 1) * S.panMost };
  };
  const tiles = (game, r) => place(game, r.x * TILE, r.y * TILE, r.w * TILE, (r.h ?? 1) * TILE);
  const where = {
    bucket: (g) => tiles(g, g.level.bucket),
    well: (g) => tiles(g, g.level.well),
    pit: (g) => tiles(g, g.level.pit),
    wheel: (g) => place(g, g.level.wheel.cx - g.level.wheel.r, g.level.wheel.cy - g.level.wheel.r, g.level.wheel.r * 2, g.level.wheel.r * 2),
    gate: (g) => tiles(g, g.level.gate),
    door: (g) => tiles(g, g.level.door),
    lift: (g) => place(g, g.level.lift.x * TILE, g.level.lift.y * TILE - g.lift.rise, g.level.lift.w * TILE, TILE),
    player: () => ({ near: 1, pan: 0 }),
  };
  // A one-shot at a place: its loudness for being there, and the side it is on.
  const from = (spot, level) => ({ v: level * (S.carries + (1 - S.carries) * spot.near), pan: spot.pan });

  // --- What each event sounds like. ---
  const on = {
    // A dry squeal as the wheel is turned, a clunk as the plug drops, and the first rush of what was behind it.
    valve(e, g, t) {
      const { v, pan } = from(place(g, e.x, e.y), S.shots.valve);
      const k = 1 + 0.12 * (e.index ?? 0);
      tone(t, { type: 'sawtooth', f: 640 * k, to: 1450 * k, glide: 0.3, lp: 3200, dur: 0.36, gain: 0.07 * v, attack: 0.03, pan });
      tone(t, { f: 1290 * k, to: 2050 * k, glide: 0.3, dur: 0.34, gain: 0.04 * v, attack: 0.03, pan });
      tone(t + 0.34, { f: 125, to: 50, glide: 0.1, dur: 0.24, gain: 0.4 * v, pan });
      hiss(t + 0.34, { filter: 'lowpass', f: 1000, to: 220, glide: 0.08, dur: 0.14, gain: 0.3 * v, pan });
      hiss(t + 0.4, { f: 380, to: 1500, glide: 0.7, q: 0.8, dur: 1, gain: 0.14 * v, attack: 0.25, pan });
    },
    // Boots on rock: a thud that is deeper and longer the harder the fall, with grit in a hard one.
    land(e, g, t) {
      const v = clamp(((e.speed ?? 120) - 40) / (T.maxFall - 40), 0.15, 1) * S.shots.land;
      tone(t, { f: 125, to: 42, glide: 0.09, dur: 0.14 + 0.12 * v, gain: 0.5 * v });
      hiss(t, { filter: 'lowpass', f: 800, to: 150, glide: 0.08, dur: 0.1, gain: 0.3 * v });
      if (v > 0.5) hiss(t, { f: 2600, q: 4, dur: 0.07, gain: 0.08 * v });
    },
    // Going under: a slap of spray that falls in pitch, and the plunge below it.
    splash(e, g, t) {
      const { v: at, pan } = from(place(g, e.x, e.y), S.shots.splash);
      const v = at * clamp((e.speed ?? 140) / T.maxFall, 0.35, 1);
      hiss(t, { f: 2400, to: 480, glide: 0.35, q: 0.7, dur: 0.55, gain: 0.36 * v, pan });
      hiss(t, { filter: 'highpass', f: 4200, dur: 0.24, gain: 0.1 * v, attack: 0.015, pan });
      tone(t, { f: 290, to: 85, glide: 0.2, dur: 0.3, gain: 0.26 * v, pan });
    },
    // Coming out: water running off, rising, and three drips after it.
    surface(e, g, t) {
      const { v, pan } = from(place(g, e.x, e.y), S.shots.surface);
      hiss(t, { f: 520, to: 2700, glide: 0.25, q: 0.8, dur: 0.36, gain: 0.2 * v, attack: 0.08, pan });
      [0.24, 0.37, 0.53].forEach((at, i) => tone(t + at, { f: 880 + 190 * i, to: 1500 + 260 * i, glide: 0.04, dur: 0.08, gain: 0.09 * v, pan: pan + (i - 1) * 0.3, bus: far }));
    },
    // The tank is dry: three falling blips and a cough.
    fuelOut(e, g, t) {
      const v = S.shots.fuelOut;
      [392, 311, 233].forEach((f, i) => tone(t + i * 0.085, { type: 'square', f, lp: 1500, dur: 0.08, gain: 0.09 * v }));
      hiss(t, { filter: 'lowpass', f: 600, to: 200, dur: 0.2, gain: 0.16 * v });
    },
    // The pack lighting: a whoomp that opens upwards.
    jetOn(e, g, t) {
      const v = S.shots.jetOn;
      hiss(t, { f: 300, to: 1500, glide: 0.09, q: 0.9, dur: 0.16, gain: 0.2 * v });
      tone(t, { f: 68, to: 150, glide: 0.08, dur: 0.13, gain: 0.2 * v });
    },
    // The pack cutting: a puff that closes downwards.
    jetOff(e, g, t) {
      const v = S.shots.jetOff;
      hiss(t, { filter: 'highpass', f: 1900, to: 600, glide: 0.12, dur: 0.18, gain: 0.09 * v });
      tone(t, { f: 150, to: 58, glide: 0.12, dur: 0.15, gain: 0.14 * v });
    },
    // The bucket taking the weight: a low bell, the rope creaking, the water settling.
    bucketFull(e, g, t) {
      const { v, pan } = from(where.bucket(g), S.shots.bucketFull);
      bell(t, 174.6, [1, 2.76, 5.4], { dur: 1.7, gain: 0.24 * v, pan });
      tone(t + 0.05, { type: 'sawtooth', f: 84, to: 57, glide: 0.7, lp: 600, dur: 0.85, gain: 0.12 * v, attack: 0.12, pan });
      hiss(t, { f: 950, to: 380, glide: 0.4, dur: 0.5, gain: 0.1 * v, attack: 0.04, pan });
    },
    // The gate home in its slot: iron on stone, ringing, and the chain falling slack.
    gateOpen(e, g, t) {
      const { v, pan } = from(where.gate(g), S.shots.gateOpen);
      tone(t, { f: 78, to: 37, glide: 0.2, dur: 0.36, gain: 0.5 * v, pan });
      hiss(t, { filter: 'lowpass', f: 1300, to: 200, glide: 0.12, dur: 0.2, gain: 0.32 * v, pan });
      bell(t, 392, [1, 2.41, 3.93], { dur: 0.75, gain: 0.1 * v, pan });
      [0.06, 0.13, 0.22].forEach((at) => hiss(t + at, { f: 3000 + 900 * rndShot(), q: 5, dur: 0.05, gain: 0.09 * v, pan }));
    },
    // The door home: a longer, deeper boom of stone, and two rising notes to say the way is open.
    doorOpen(e, g, t) {
      const { v, pan } = from(where.door(g), S.shots.doorOpen);
      tone(t, { f: 56, to: 30, glide: 0.5, dur: 0.95, gain: 0.55 * v, pan });
      hiss(t, { filter: 'lowpass', f: 320, to: 80, glide: 0.8, dur: 1.1, gain: 0.45 * v, pan });
      tone(t + 0.35, { type: 'triangle', f: note(0, 1), dur: 0.8, gain: 0.1 * v, attack: 0.02, pan });
      tone(t + 0.56, { type: 'triangle', f: note(3, 1), dur: 1.1, gain: 0.1 * v, attack: 0.02, pan });
    },
    // The lift arriving: it settles with a clunk and a bell is struck.
    liftTop(e, g, t) {
      const { v, pan } = from(where.lift(g), S.shots.liftTop);
      tone(t, { f: 105, to: 60, glide: 0.08, dur: 0.12, gain: 0.26 * v, pan });
      hiss(t, { filter: 'lowpass', f: 700, dur: 0.07, gain: 0.16 * v, pan });
      bell(t + 0.05, 1318.5, [1, 2], { dur: 1.3, gain: 0.15 * v, pan, bus: far });
    },
    // A gem: a small bell with a grace note over it, one step up the scale for each gem held.
    gem(e, g, t) {
      const { v, pan } = from(place(g, e.x, e.y), S.shots.gem);
      const step = clamp((e.got ?? 1) - 1, 0, 16);
      bell(t, note(step, 2), [1, 2.01], { dur: 0.9, gain: 0.16 * v, pan });
      tone(t + 0.07, { type: 'triangle', f: note(step + 2, 2), dur: 0.7, gain: 0.1 * v, pan });
      hiss(t, { filter: 'highpass', f: 7000, dur: 0.03, gain: 0.03 * v, pan });
    },
    // A sprout flowering: four soft notes opening upwards over a swell, and a shimmer like petals.
    bloom(e, g, t) {
      const { v, pan } = from(place(g, e.x, e.y), S.shots.bloom);
      const base = e.index ?? 0;
      [0, 2, 4, 5].forEach((d, i) => tone(t + i * 0.11, { type: 'triangle', f: note(base + d, 1), dur: 1.3, gain: 0.09 * v, attack: 0.05, pan: pan + (i - 1.5) * 0.2, bus: far }));
      tone(t, { f: note(base, 0), dur: 1.6, gain: 0.12 * v, attack: 0.5, pan });
      hiss(t, { f: 3000, to: 7000, glide: 0.8, q: 2, dur: 1, gain: 0.035 * v, attack: 0.4, pan, bus: far });
    },
    // The exit: a run up a major chord, then the chord held, with a drum under it and a shimmer over.
    win(e, g, t) {
      const v = S.shots.win;
      const f = (semi) => U.root * 2 * 2 ** (semi / 12);
      U.fanfare.forEach((s, i) => {
        tone(t + i * 0.14, { type: 'square', f: f(s), lp: 2200, dur: 0.3, gain: 0.07 * v, attack: 0.01, pan: -0.3 + i * 0.2 });
        tone(t + i * 0.14, { type: 'triangle', f: f(s) * 2, dur: 0.3, gain: 0.05 * v, attack: 0.01 });
      });
      const at = t + U.fanfare.length * 0.14;
      U.chord.forEach((s, i) => tone(at, { type: i % 2 ? 'triangle' : 'square', f: f(s), lp: 2600, dur: 2.4, gain: 0.06 * v, attack: 0.02, pan: -0.45 + i * 0.3 }));
      tone(at, { f: 110, to: 55, glide: 0.3, dur: 0.7, gain: 0.3 * v });
      hiss(at, { filter: 'highpass', f: 5000, to: 9000, glide: 1.5, dur: 1.8, gain: 0.03 * v, attack: 0.05, bus: far });
    },
    // A new game: what was ringing is let go, and everything kept between steps is forgotten.
    restart(e, g, t) {
      // The one-shot buses are closed for a moment and the voices stopped while they are shut, so nothing is cut mid-wave.
      for (const b of [shots, far]) {
        b.gain.setTargetAtTime(0, t, S.ease.mute);
        b.gain.setTargetAtTime(1, t + 0.14, S.ease.mute);
      }
      for (const v of voices) {
        v.src.stop(t + 0.1);
        v.end = t + 0.1;
      }
      for (const m of mechs) m.was = null;
      // The liquid is emptied on a restart, which a sensor reads as a great change: it is not a flow.
      for (const s of sites) s.skip = 40;
      // The pad swells and fades slowly by design, and a new game should not begin under the last one's chord.
      aimed.set(pad.gain, U.pad[0]);
      pad.gain.setTargetAtTime(U.pad[0], t, S.ease.slow);
      rndBed = mulberry32(S.seed + 1);
      rndTune = mulberry32(S.seed + 2);
      tune = newTune(t);
    },
  };

  // --- The tune and the drips, both on the context's clock so they keep time when the game runs slow. ---
  const newTune = (t) => ({ next: t + 1.2, beat: 0, walk: 4, last: null, lifted: false, drip: t + 0.8 });
  let tune = newTune(0);
  // How much of the level has been worked, from 0 to 7: three valves, the gate, the lift, the door, the exit.
  const worked = (g) => g.valves.reduce((n, v) => n + (v.open ? 1 : 0), 0) + (g.gate.open >= 1 ? 1 : 0) + (tune.lifted ? 1 : 0) + (g.door.open >= 1 ? 1 : 0) + (g.won ? 1 : 0);

  function playBeat(t, level) {
    // The same number of draws every beat, so the tune is the same tune whatever is playing over it.
    const r = [rndTune(), rndTune(), rndTune(), rndTune(), rndTune()];
    const k = tune.beat++;
    if (tune.last !== null && level >= U.answerFrom && r[4] < 0.5) tone(t, { type: 'triangle', f: note(tune.last + 3, 1), dur: U.ring * 0.7, gain: U.level * 0.6, attack: 0.02, pan: 0.4, bus: far });
    tune.last = null;
    if (r[0] < U.melody[0] + U.melody[1] * level) {
      // The melody wanders by steps and small leaps, and stays inside two octaves.
      tune.walk = clamp(tune.walk + Math.floor(r[1] * 5) - 2, 0, U.scale.length * 2);
      const f = note(tune.walk, 1);
      tone(t, { type: 'triangle', f, dur: U.ring, gain: U.level, attack: 0.015, pan: r[2] * 0.7 - 0.35, bus: far });
      tone(t, { f: f * 2, dur: U.ring * 0.4, gain: U.level * 0.3, attack: 0.01, pan: r[2] * 0.7 - 0.35, bus: far });
      tune.last = tune.walk;
    }
    if (level >= U.bassFrom && k % 8 === 0) tone(t, { f: note([0, 0, 3, 2][Math.floor(r[3] * 4)], -1), dur: U.beat * 8, gain: U.bass, attack: 0.35, bus: far });
    if (level >= U.sparkFrom && r[3] < U.spark) tone(t + U.beat / 2, { f: note(tune.walk + (r[4] < 0.5 ? 2 : 4), 3), dur: 0.5, gain: U.level * 0.35, pan: r[4] * 1.4 - 0.7, bus: far });
  }

  function playDrip(t) {
    const r = [rndBed(), rndBed(), rndBed(), rndBed()];
    const f = B.drip[0] + (B.drip[1] - B.drip[0]) * r[0];
    const o = { f, to: f * 1.6, glide: 0.035, dur: 0.09, gain: B.dripLevel * (0.4 + 0.6 * r[1]), pan: r[2] * 1.6 - 0.8, bus: far };
    tone(t, o);
    // Now and then a drip lands twice.
    if (r[3] < 0.3) tone(t + 0.13, { ...o, f: f * 1.2, to: f * 1.9, gain: o.gain * 0.5 });
    tune.drip = t + B.dripEvery[0] + B.dripEvery[1] * r[3];
  }

  const s = {
    // The most that can come out, for a check to hold the samples to.
    limit: S.limit.ceiling,
    voices: () => alive(ctx.currentTime),
    setMuted(muted) {
      mute.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, S.ease.mute);
    },
    event(e, game) {
      if (e.type === 'liftTop') tune.lifted = true;
      on[e.type]?.(e, game, ctx.currentTime);
    },
    update(game, sensors, dt) {
      const t = ctx.currentTime;
      const p = game.player;

      // The jetpack. The last of the fuel drops its pitch and breaks it up.
      const fuel = clamp(p.fuel, 0, 1);
      const sputter = clamp(1 - fuel / J.sputterBelow, 0, 1);
      const burn = p.thrusting ? J.level : 0;
      aim(jet.out.gain, burn * (1 - J.sputterDepth * sputter));
      aim(jet.depth.gain, burn * J.sputterDepth * sputter);
      aim(jet.chop.frequency, J.sputter[0] + (J.sputter[1] - J.sputter[0]) * sputter);
      aim(jet.hiss.frequency, J.hiss[0] + J.hiss[1] * fuel);
      aim(jet.drone.frequency, J.drone[0] + J.drone[1] * fuel);

      // Water, by how much is moving in each box and how near the box is.
      for (const site of sites) {
        const i = site.probe * 4;
        const count = sensors[i];
        const speed = (Math.abs(sensors[i + 1]) + Math.abs(sensors[i + 2])) / S.water.speedFull;
        // A reading arrives every few steps, so the change in the count is evened out over several.
        // The player's own box moves with them, so its count changing says nothing about a flow.
        const change = site.skip > 0 || site.name === 'player' ? 0 : Math.abs(count - site.count) / dt;
        site.skip = Math.max(0, site.skip - 1);
        site.rate += (change - site.rate) * 0.08;
        site.count = count;
        const spot = where[site.name](game);
        aim(site.out.gain, site.k.level * Math.sqrt(clamp(Math.max(speed, site.rate / S.water.fillFull), 0, 1)) * spot.near, S.ease.slow);
        aim(site.pan.pan, spot.pan, S.ease.slow);
      }

      // Machinery, by whether each thing is somewhere other than where it was a step ago.
      for (const m of mechs) {
        const k = m.k;
        let go = 0;
        if (m.name === 'wheel') {
          const omega = Math.abs(game.wheel.omega);
          go = clamp(omega / S.grind.wheelFull, 0, 1);
          aim(m.chop.frequency, Math.max(0.5, (omega * S.grind.paddles) / (Math.PI * 2)));
        } else {
          const now = m.name === 'lift' ? game.lift.rise : game[m.name].open;
          const moved = m.was === null ? 0 : now - m.was;
          m.was = now;
          // A mechanism can pause for a step between readings, so its grind is held over a few steps.
          m.moving += ((Math.abs(moved) > 1e-6 ? 1 : 0) - m.moving) * 0.3;
          go = m.moving < 0.02 ? 0 : m.moving;
          if (m.name === 'lift' && moved) aim(m.hum.frequency, k.hum * (moved < 0 ? S.grind.liftDown : 1));
        }
        const spot = where[m.name](game);
        const level = k.level * go * spot.near;
        aim(m.out.gain, level * (1 - k.depth * 0.5), 0.05);
        aim(m.depth.gain, level * k.depth * 0.5, 0.05);
        aim(m.pan.pan, spot.pan, S.ease.slow);
      }

      // Under water the top comes off everything.
      aim(under.frequency, S.under.open * (S.under.shut / S.under.open) ** clamp(p.wet, 0, 1), 0.08);

      // The bed and the tune. A long gap (a hidden tab, a stall) is skipped, not caught up.
      const level = worked(game);
      aim(pad.gain, U.pad[0] + U.pad[1] * level, 1.5);
      if (t >= tune.drip) playDrip(t);
      if (t >= tune.next) {
        playBeat(t, level);
        tune.next = t - tune.next > U.beat ? t + U.beat : tune.next + U.beat;
      }
    },
  };
  return s;
}

// What the game holds. It is silent and makes nothing until `unlock`, which the shell calls
// on the first key or touch, because a browser will not start sound before one.
export function createSound() {
  let ctx = null;
  let engine = null;
  // A context can be stopped by the browser (a phone call, a tab put away) and wants a touch to start again.
  const wake = () => {
    if (ctx && ctx.state !== 'running' && !globalThis.document?.hidden) ctx.resume().catch(() => {});
  };
  const s = {
    muted: false,
    unlock() {
      if (ctx) return wake();
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context({ latencyHint: 'interactive' });
        engine = buildSound(ctx);
        engine.setMuted(s.muted);
      } catch (err) {
        // The game is whole without sound, so a browser that cannot make it loses the sound and nothing else.
        console.warn('sound unavailable:', err.message);
        engine = null;
        return;
      }
      wake();
      addEventListener('pointerdown', wake);
      addEventListener('keydown', wake);
      // The game stops stepping when its tab is hidden, and a jet left burning would roar on with nothing to stop it.
      document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend().catch(() => {}) : wake()));
    },
    setMuted(muted) {
      s.muted = muted;
      engine?.setMuted(muted);
    },
    // Called once for every event of every step, and with { type: 'restart' } when the level restarts.
    event(e, game) {
      engine?.event(e, game);
    },
    // Called once a step.
    update(game, sensors, dt) {
      engine?.update(game, sensors, dt);
    },
  };
  return s;
}
