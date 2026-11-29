// The game's sound, made in the browser with nothing loaded. It is told what happens through
// the game's events, and once a step it reads the game and the liquid's readings for what
// goes on sounding: the jetpack, the water, the machinery. The game runs the same without it.
//
// Everything is synthesised with the Web Audio API: oscillators, filtered noise, and one
// made-up echo of a cave. `buildSound` makes the whole graph on whatever context it is
// handed, so tools/hear.mjs can render it offline and measure it; `createSound` is the live
// wrapper the game holds, which makes a real context on the first key or touch and not before.
//
// It knows no kind of part. What a part's events sound like, the water it is heard as and the
// grind it makes are said by its kind's effect, in `src/effects/`; this file is the machinery
// they are played on: the graph, its limiter and echo, the voices it makes for the parts of a
// level, and what is nobody's part: the jetpack, the player's own water and landings, the bed,
// the tune and the fanfare at the end.
//
// It only ever reads the game. What it keeps between steps (the last position of each
// mechanism, which parts have said what, where the tune has got to) is its own.
import { mulberry32 } from './level.js';
import { PROBE } from './game.js';
import { T } from './tuning.js';
import { gather, effectOf, effectsOf, answer, partOf } from './effects/index.js';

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
    // The down burn is the jet's sound, its lighting and its cutting too, this much lower in pitch.
    low: 0.8,
  },

  water: {
    // The summed speed of the particles in a box, and the change in their number a second, that count as a full rush.
    speedFull: 30000,
    fillFull: 500,
    wobble: 0.9,
    // Each place has a voice of its own, so one does not sound like another. Every kind's is said
    // in its effect, in `src/effects/`, and gathered here for the panel.
    sites: {
      ...gather('sound', 'sites'),
      // The water the player is standing in or under.
      player: { f: 1100, q: 0.6, level: 0.16, wobble: 250 },
    },
  },

  // Machinery: a low buzz, a band of noise, and a beat that chops them into a grind, for each
  // kind that moves, said in its effect: { hum, tone, f, q, noise, beat, chop, depth, level }.
  grind: gather('sound', 'grind'),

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

  // The loudness of each event's sound as a whole: the player's and the run's here, every
  // part's in its effect.
  shots: { ...gather('sound', 'shots'), land: 1, splash: 1, surface: 1.7, fuelOut: 1.6, jetOn: 1, jetOff: 1, burnOn: 1, burnOff: 1, win: 1 },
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

  // --- Water: one filtered rush for each part heard as water, and the player's own, each panned
  // to where it is. The voices of a level's parts are made the first time a game of that level
  // is heard, and kept for as long as the game is of that level: a restart keeps them. ---
  const wobble = osc('sine', S.water.wobble);
  // The two streams of noise are dealt out to the voices in turn, so that two side by side are
  // not one voice twice. `at` is the part's place in the level's list, or -1 for the player.
  const makeSite = (k, i, at) => {
    const band = filter('bandpass', k.f, k.q);
    const out = gain(0);
    const pan = panner();
    const sway = gain(k.wobble);
    const noise = i % 2 ? noiseA : noiseB;
    wobble.connect(sway).connect(band.frequency);
    noise.connect(band).connect(out).connect(pan).connect(steady);
    return { at, k, out, pan, gone: () => (noise.disconnect(band), sway.disconnect(), pan.disconnect()), count: 0, rate: 0, skip: 0 };
  };

  // --- Machinery: each part that grinds has a voice that is silent until it moves. ---
  const makeMech = (k, i, at) => {
    const out = gain(0);
    const pan = panner();
    const hum = osc('sawtooth', k.hum);
    const chop = osc(k.chop, k.beat);
    const depth = gain(0);
    const band = filter('bandpass', k.f, k.q);
    const noise = i % 2 ? noiseB : noiseA;
    hum.connect(filter('lowpass', k.hum * 6)).connect(gain(k.tone)).connect(out);
    noise.connect(band).connect(gain(k.noise)).connect(out);
    chop.connect(depth).connect(out.gain);
    out.connect(pan).connect(steady);
    return { at, k, out, pan, hum, chop, depth, gone: () => (noise.disconnect(band), hum.stop(), chop.stop(), pan.disconnect()), was: null, moving: 0 };
  };

  let sites = [];
  let mechs = [];
  let heardFor = null;
  // Makes the voices for the level a game is of, unless they are made already, and lets go of
  // any made for another. The water is made in the level's order and the player's last; the
  // machinery that slides before the machinery that turns, each in the level's order. That is the order the voices were made in when each knew its one mechanism by
  // name, so each is dealt the same stream of noise it always was and level one sounds as it did.
  const voicesFor = (game) => {
    if (heardFor === game.level) return;
    for (const v of [...sites, ...mechs]) v.gone();
    heardFor = game.level;
    const water = [];
    const slides = [];
    const turns = [];
    game.parts.forEach((p, at) => {
      const effect = effectOf(p);
      const v = effect?.voice?.(p, game, S);
      if (v) water.push({ at, k: v.timbre });
      const g = effect?.grind?.(p, game, S);
      if (g) ('at' in g ? slides : turns).push({ at, k: g.timbre });
    });
    water.push({ at: -1, k: S.water.sites.player });
    sites = water.map(({ at, k }, i) => makeSite(k, i, at));
    mechs = [...slides, ...turns].map(({ at, k }, i) => makeMech(k, i, at));
  };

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
  // The ear is where the sound is heard from: the player, unless the caller hands another (the
  // ending's camera, which climbs on its own) in `update`, and then it stays there until it is told another.
  let ear = null;
  const place = (game, x, y, w = 0, h = 0) => {
    const px = ear ? ear.x : game.player.x + T.playerW / 2;
    const py = ear ? ear.y : game.player.y + T.playerH / 2;
    const dx = clamp(px, x, x + w) - px;
    const dy = clamp(py, y, y + h) - py;
    return { near: 1 / (1 + (dx * dx + dy * dy) / (S.hearing * S.hearing)), pan: clamp(dx / S.panWidth, -1, 1) * S.panMost };
  };
  // The player's own water is where the player is.
  const HERE = { near: 1, pan: 0 };
  // A one-shot at a place: its loudness for being there, and the side it is on.
  const from = (spot, level) => ({ v: level * (S.carries + (1 - S.carries) * spot.near), pan: spot.pan });

  // What a part's effect is handed to make the sound of one of its events: the makers above, where
  // things are against the player, when, and the knobs. One object, told the time and the game
  // before each event, since events come many to a step.
  const say = {
    t: 0,
    game: null,
    tone,
    hiss,
    bell,
    note,
    from,
    place: (x, y, w, h) => place(say.game, x, y, w, h),
    at: (box) => place(say.game, box.x, box.y, box.w, box.h),
    chance: rndShot,
    far,
    S,
  };

  // --- What each event that is nobody's part sounds like: the player's, and the run's. ---
  const on = {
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
    // The pack lighting: a whoomp that opens upwards. The down burn lights the same, lower.
    jetOn(e, g, t, v = S.shots.jetOn, k = 1) {
      hiss(t, { f: 300 * k, to: 1500 * k, glide: 0.09, q: 0.9, dur: 0.16, gain: 0.2 * v });
      tone(t, { f: 68 * k, to: 150 * k, glide: 0.08, dur: 0.13, gain: 0.2 * v });
    },
    // The pack cutting: a puff that closes downwards. The down burn cuts the same, lower.
    jetOff(e, g, t, v = S.shots.jetOff, k = 1) {
      hiss(t, { filter: 'highpass', f: 1900 * k, to: 600 * k, glide: 0.12, dur: 0.18, gain: 0.09 * v });
      tone(t, { f: 150 * k, to: 58 * k, glide: 0.12, dur: 0.15, gain: 0.14 * v });
    },
    burnOn(e, g, t) {
      on.jetOn(e, g, t, S.shots.burnOn, S.jet.low);
    },
    burnOff(e, g, t) {
      on.jetOff(e, g, t, S.shots.burnOff, S.jet.low);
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
      heard.clear();
      // The pad swells and fades slowly by design, and a new game should not begin under the last one's chord.
      aimed.set(pad.gain, U.pad[0]);
      pad.gain.setTargetAtTime(U.pad[0], t, S.ease.slow);
      rndBed = mulberry32(S.seed + 1);
      rndTune = mulberry32(S.seed + 2);
      tune = newTune(t);
    },
  };

  // --- The tune and the drips, both on the context's clock so they keep time when the game runs slow. ---
  const newTune = (t) => ({ next: t + 1.2, beat: 0, walk: 4, last: null, drip: t + 0.8 });
  let tune = newTune(0);
  // What each part has said since the level began, by its id: a part that has once arrived where
  // it was going has been worked, though it may go back again.
  const heard = new Map();
  const NOTHING = new Set();
  // How much of the level has been worked: each part whose effect says it is.
  const worked = (g) => {
    let n = 0;
    for (const { effect, parts } of effectsOf(g)) {
      if (!effect.worked) continue;
      for (const p of parts) if (effect.worked(p, g, heard.get(p.id) ?? NOTHING)) n++;
    }
    return n;
  };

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
      const t = ctx.currentTime;
      if (e.type === 'restart') return on.restart(e, game, t);
      const named = partOf(e, game);
      if (named) {
        if (!heard.has(named.id)) heard.set(named.id, new Set());
        heard.get(named.id).add(e.type);
      }
      // The player's and the run's own are answered here whoever said them: the win is said by
      // the exit that was reached, and its fanfare is still the run's.
      if ((named || e.id === undefined || e.id === null) && Object.hasOwn(on, e.type)) on[e.type](e, game, t);
      say.t = t;
      say.game = game;
      answer(e, game, 'sounds', (sound, part) => sound(say, e, part));
    },
    update(game, sensors, dt, heardFrom = null) {
      const t = ctx.currentTime;
      const p = game.player;
      ear = heardFrom && Number.isFinite(heardFrom.x) && Number.isFinite(heardFrom.y) ? heardFrom : null;

      // The jetpack. The last of the fuel drops its pitch and breaks it up.
      const fuel = clamp(p.fuel, 0, 1);
      const sputter = clamp(1 - fuel / J.sputterBelow, 0, 1);
      // The down burn is heard as the jet is, lower.
      const burn = p.thrusting || p.burning ? J.level : 0;
      const k = p.burning && !p.thrusting ? J.low : 1;
      aim(jet.out.gain, burn * (1 - J.sputterDepth * sputter));
      aim(jet.depth.gain, burn * J.sputterDepth * sputter);
      aim(jet.chop.frequency, J.sputter[0] + (J.sputter[1] - J.sputter[0]) * sputter);
      aim(jet.hiss.frequency, (J.hiss[0] + J.hiss[1] * fuel) * k);
      aim(jet.drone.frequency, (J.drone[0] + J.drone[1] * fuel) * k);

      // Water, by how much is moving in each box and how near the box is.
      voicesFor(game);
      for (const site of sites) {
        const part = site.at < 0 ? null : game.parts[site.at];
        const v = part ? effectOf(part)?.voice?.(part, game, S) : null;
        if (part && !v) continue;
        const i = (part ? v.slot : PROBE.PLAYER) * 4;
        const count = sensors[i];
        const speed = (Math.abs(sensors[i + 1]) + Math.abs(sensors[i + 2])) / S.water.speedFull;
        // A reading arrives every few steps, so the change in the count is evened out over several.
        // The player's own box moves with them, so its count changing says nothing about a flow.
        const change = site.skip > 0 || !part ? 0 : Math.abs(count - site.count) / dt;
        site.skip = Math.max(0, site.skip - 1);
        site.rate += (change - site.rate) * 0.08;
        site.count = count;
        const spot = part ? place(game, v.x, v.y, v.w, v.h) : ear ? place(game, p.x, p.y, T.playerW, T.playerH) : HERE;
        aim(site.out.gain, site.k.level * Math.sqrt(clamp(Math.max(speed, site.rate / S.water.fillFull), 0, 1)) * spot.near, S.ease.slow);
        aim(site.pan.pan, spot.pan, S.ease.slow);
      }

      // Machinery: a part that slides grinds while it is somewhere other than where it was a step
      // ago, and one that turns grinds as hard as its effect says.
      for (const m of mechs) {
        const part = game.parts[m.at];
        const r = effectOf(part)?.grind?.(part, game, S);
        if (!r) continue;
        const k = m.k;
        let go = 0;
        if ('at' in r) {
          const moved = m.was === null ? 0 : r.at - m.was;
          m.was = r.at;
          // A mechanism can pause for a step between readings, so its grind is held over a few steps.
          m.moving += ((Math.abs(moved) > 1e-6 ? 1 : 0) - m.moving) * 0.3;
          go = m.moving < 0.02 ? 0 : m.moving;
          if (moved && r.fall) aim(m.hum.frequency, k.hum * (moved < 0 ? r.fall : 1));
        } else {
          go = r.go;
          aim(m.chop.frequency, r.beat);
        }
        const spot = place(game, r.x, r.y, r.w, r.h);
        const level = k.level * go * spot.near;
        aim(m.out.gain, level * (1 - k.depth * 0.5), 0.05);
        aim(m.depth.gain, level * k.depth * 0.5, 0.05);
        aim(m.pan.pan, spot.pan, S.ease.slow);
      }

      // Under water the top comes off everything.
      aim(under.frequency, S.under.open * (S.under.shut / S.under.open) ** clamp(ear ? 0 : p.wet, 0, 1), 0.08);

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
    // `ear`, `{ x, y }` in level pixels, is where it is heard from when that is not the player (the
    // ending's climbing view); with none it is the player's.
    update(game, sensors, dt, ear = null) {
      engine?.update(game, sensors, dt, ear);
    },
  };
  return s;
}
