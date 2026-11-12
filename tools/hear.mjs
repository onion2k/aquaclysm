// Listens to the game's sound for whoever cannot: nothing in a check has ears, so the sound
// is rendered offline in a headless browser and held to figures instead. It builds the same
// graph the game plays (`buildSound` in src/sound.js) on an OfflineAudioContext, drives it a
// step at a time with made-up game state and events, and reads the samples that come out.
//
//   node tools/hear.mjs                  every check: some four minutes of sound, rendered in well under one
//   node tools/hear.mjs --wav tmp/a.wav  and the scripted minute written out, for a person to play
//
// It exits non-zero on silence, on a sample over full scale, on a NaN, on any event in the
// header of src/game.js that adds no sound, and on any of the things the sound is meant to
// follow (thrust, fuel, flow, nearness, side, wetness, moving machinery, progress, mute,
// restart) making no difference. It says what it measured either way. It cannot say whether
// any of it sounds good: only a person can.
//
// The browser runs in mode `dry`: no liquid and no GPU, which sound does not need.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { open } from './browser.mjs';

// What counts as heard, in decibels below full scale. The bed of cave air sits near -45, so a
// sound that adds less than this to it would be lost under it.
const HEARD = -45;
// What counts as nothing. A second of the minute quieter than this is a hole in the sound.
const SILENT = -75;

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};

// The events are read from the game's own header, so one added there and not given a sound
// fails here without this file being told. A name is whatever stands at the start of a
// column, with its fields in braces; the words that describe it never end in a wide gap.
function eventList() {
  const src = readFileSync(fileURLToPath(new URL('../src/game.js', import.meta.url)), 'utf8');
  const head = src.slice(src.indexOf('// What happened'), src.indexOf('// Which sensor'));
  const out = [];
  for (const line of head.split('\n')) {
    for (const m of line.matchAll(/(?:^\/\/ {2,}| {2,})([a-z]\w*(?:, [a-z]\w*)*)(?: \{([^}]*)\})?(?= {2,}\S)/g)) {
      for (const name of m[1].split(', ')) out.push({ name, fields: m[2] ? m[2].split(',').map((f) => f.trim()) : [] });
    }
  }
  return out;
}

// Everything below this line and above `install`'s end runs in the page. It is one function
// with no closure, because that is what can be sent to a browser.
function install() {
  const RATE = 48000;
  const DT = 1 / 60;
  const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
  const takes = {};
  let mods = null;

  async function modules() {
    mods ??= {
      sound: await import('/src/sound.js'),
      game: await import('/src/game.js'),
      level: await import('/src/level.js'),
    };
    return mods;
  }

  // The game as the sound sees it, with the level and the mask left out: if a call into the
  // sound changes any of this, the sound has written to the game.
  const picture = (g) => JSON.stringify({ ...g, level: 0, mask: 0, solids: 0 });

  // Renders `seconds` of sound. `make` is given the stage (the game, the sensors, the sound)
  // and returns what to do at each step: change the state, and hand back the step's events.
  async function render(seconds, make) {
    const { sound, game, level } = await modules();
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
    const L = level.buildLevel();
    const stage = {
      level: L,
      game: game.createGame(L),
      sensors: new Float32Array(game.PROBES * 4),
      sound: sound.buildSound(ctx),
      PROBE: game.PROBE,
      TILE: level.TILE,
      // The same thing main.js does on R: a new game, and the sound told.
      restart() {
        stage.game = game.createGame(L);
        stage.sound.event({ type: 'restart' }, stage.game);
      },
      // Puts the middle of the player at a place, in level pixels.
      at(x, y) {
        stage.game.player.x = x - 5;
        stage.game.player.y = y - 7;
      },
      flow(probe, count, vx, vy) {
        stage.sensors.set([count, vx, vy, 0], probe * 4);
      },
    };
    const step = make(stage);
    const steps = Math.floor(seconds / DT);
    let voices = 0;
    let wrote = 0;
    // The context is stopped at every step of the game, as the live one is read at every
    // step, so the sound's own use of the clock is what is tested.
    const tick = (i) => {
      const t = i * DT;
      stage.game.time = t;
      const events = step(t, i) ?? [];
      const before = picture(stage.game);
      for (const e of events) stage.sound.event(e, stage.game);
      stage.sound.update(stage.game, stage.sensors, DT);
      if (picture(stage.game) !== before) wrote++;
      voices = Math.max(voices, stage.sound.voices());
      if (i + 1 < steps) ctx.suspend((i + 1) * DT).then(() => tick(i + 1));
      if (i > 0) ctx.resume();
    };
    tick(0);
    const buf = await ctx.startRendering();
    return { l: buf.getChannelData(0), r: buf.getChannelData(1), voices, wrote, seconds };
  }

  // The figures for a stretch of a take, or of one take less another.
  function measure(a, b, from, to) {
    const i0 = Math.floor(from * RATE);
    const i1 = Math.min(a.l.length, Math.floor(to * RATE));
    let peak = 0;
    let nan = 0;
    let hot = 0;
    let jump = 0;
    let cross = 0;
    const sum = [0, 0];
    const edge = [0, 0];
    [a.l, a.r].forEach((ch, c) => {
      const other = b ? [b.l, b.r][c] : null;
      let was = 0;
      for (let i = i0; i < i1; i++) {
        const v = other ? ch[i] - other[i] : ch[i];
        if (!Number.isFinite(v)) {
          nan++;
          continue;
        }
        const m = Math.abs(v);
        if (m > peak) peak = m;
        if (m > 0.9) hot++;
        sum[c] += v * v;
        if (i > i0) {
          const d = v - was;
          edge[c] += d * d;
          if (Math.abs(d) > jump) jump = Math.abs(d);
          if (v > 0 !== was > 0) cross++;
        }
        was = v;
      }
    });
    const n = Math.max(1, i1 - i0);
    return {
      peak,
      nan,
      hot: hot / (2 * n),
      jump,
      // How often the wave changes sign, a rough stand-in for how high it is pitched.
      cross: cross / (2 * (n / RATE)),
      rms: db(Math.sqrt((sum[0] + sum[1]) / (2 * n))),
      left: db(Math.sqrt(sum[0] / n)),
      right: db(Math.sqrt(sum[1] / n)),
      // The loudness of the change from one sample to the next: it falls when the top is filtered off.
      bright: db(Math.sqrt((edge[0] + edge[1]) / (2 * n))),
    };
  }

  const scenes = {
    // Nothing happens: the bed alone. Every short scene is measured against this one.
    idle: () => () => () => {},

    // One event, half a second in.
    event: (event) => (s) => (t, i) => {
      if (i !== 30) return;
      const p = s.game.player;
      const made = { type: event.name };
      for (const f of event.fields) made[f] = { x: p.x + 5, y: p.y + 7, speed: 200, got: event.got ?? 1, index: 0 }[f] ?? 1;
      return [made];
    },

    jet: (fuel, wet) => (s) => (t) => {
      Object.assign(s.game.player, { thrusting: t >= 0.5, fuel, wet });
    },

    // Water going through the wheel's box, heard from a place.
    water: (x, y) => (s) => (t) => {
      s.at(x, y);
      if (t >= 0.5) s.flow(s.PROBE.WHEEL, 900, 0, 30000);
    },

    // A mechanism moving from half a second to two seconds, heard from beside it. It stops short
    // of home, because a mechanism home is progress, and progress is heard in the tune.
    grind: (which) => (s) => (t) => {
      const L = s.level;
      const k = 0.9 * Math.min(1, Math.max(0, (t - 0.5) / 1.5));
      if (which === 'gate') s.at(L.gate.x * s.TILE, L.gate.y * s.TILE), (s.game.gate.open = k);
      if (which === 'door') s.at(L.door.x * s.TILE, L.door.y * s.TILE), (s.game.door.open = k);
      if (which === 'lift') s.at(L.lift.x * s.TILE, L.lift.y * s.TILE), (s.game.lift.rise = k * 60);
      if (which === 'wheel') s.at(L.wheel.cx, L.wheel.cy), (s.game.wheel.omega = t >= 0.5 && t < 2 ? 5 : 0);
    },

    // The state of a level with everything worked, and nothing else going on.
    worked: () => (s) => () => {
      for (const v of s.game.valves) v.open = true;
      s.game.bucket.full = true;
      s.game.gate.open = 1;
      s.game.door.open = 1;
    },

    mute: () => (s) => (t, i) => {
      Object.assign(s.game.player, { thrusting: true, fuel: 1 });
      if (i === 60) s.sound.setMuted(true);
      if (i === 120) s.sound.setMuted(false);
    },

    // A restart, with or without everything loud at once before it: after it the two should be the same.
    restart: (loud) => (s) => (t, i) => {
      if (loud && i < 36) {
        Object.assign(s.game.player, { thrusting: true, fuel: 1 });
        for (const v of s.game.valves) v.open = true;
        s.flow(s.PROBE.WHEEL, 900, 0, 30000);
      }
      if (loud && i === 18) return [{ type: 'win' }, { type: 'liftTop' }];
      if (i === 36) {
        s.sensors.fill(0);
        s.restart();
      }
    },

    // Every event on every step, with everything else going: the most the sound can be asked for.
    storm: (events) => (s) => (t, i) => {
      const p = s.game.player;
      Object.assign(p, { thrusting: true, fuel: 0.2 });
      for (const probe of [s.PROBE.BUCKET, s.PROBE.WELL, s.PROBE.WHEEL, s.PROBE.PIT, s.PROBE.PLAYER]) s.flow(probe, 2000, 40000, 40000);
      s.game.gate.open = s.game.door.open = (i % 60) / 60;
      s.game.lift.rise = i;
      s.game.wheel.omega = 9;
      return events.map((e) => ({ type: e.name, x: p.x, y: p.y, speed: 280, got: i % 12, index: i % 3 }));
    },

    // A minute of the level played in outline: every valve, mechanism and event, in order.
    minute: (events) => (s) => {
      const L = s.level;
      const g = s.game;
      const p = g.player;
      const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      const here = () => ({ x: p.x + 5, y: p.y + 7 });
      const told = new Set();
      return (t, i) => {
        const out = [];
        const say = (at, type, more = {}) => i === Math.round(at * 60) && (told.add(type), out.push({ type, ...here(), ...more }));
        // Two burns: one to the last of the fuel, one short.
        const burn = (t >= 2 && t < 2.8) || (t >= 50 && t < 50.6);
        p.thrusting = burn;
        p.fuel = t >= 2 && t < 3.3 ? 1 - ramp(t, 2, 2.8) : t >= 50 && t < 51 ? 1 - 0.75 * ramp(t, 50, 50.6) : 1;
        say(2, 'jetOn'), say(2.8, 'fuelOut'), say(2.8, 'jetOff'), say(3.3, 'land', { speed: 200 });
        say(50, 'jetOn'), say(50.6, 'jetOff'), say(51, 'land', { speed: 90 });

        // The first valve, the bucket filling, the gate hauled open.
        if (t >= 4 && t < 14) s.at(L.valves[0].x + 8, L.valves[0].y + 8);
        if (t >= 4) g.valves[0].open = true;
        say(4, 'valve', { index: 0 });
        s.flow(s.PROBE.BUCKET, 1300 * ramp(t, 4.5, 8), 0, t >= 4.5 && t < 9 ? 25000 : 500);
        g.bucket.full = t >= 8;
        say(8, 'bucketFull');
        g.gate.open = ramp(t, 8, 10);
        say(10, 'gateOpen');
        [12, 12.5, 13].forEach((at, n) => say(at, 'gem', { got: n + 1 }) && (g.gems.got = n + 1));

        // The second valve, the well, the lift.
        if (t >= 14 && t < 20) s.at(L.valves[1].x + 8, L.valves[1].y + 8);
        if (t >= 14) g.valves[1].open = true;
        say(14, 'valve', { index: 1 });
        s.flow(s.PROBE.WELL, 2600 * ramp(t, 14.5, 20), 0, t >= 14.5 && t < 20 ? 20000 : 300);
        g.lift.charge = ramp(t, 14.5, 20);
        g.lift.rise = L.lift.travel * ramp(t, 20, 24);
        if (t >= 20 && t < 26) s.at((L.lift.x + 3) * s.TILE, L.lift.y * s.TILE - g.lift.rise - 7);
        say(24, 'liftTop');
        say(25, 'bloom', { index: 0 });

        // The third valve, the wheel, the door, and the pit flooding beyond it.
        if (t >= 26 && t < 44) s.at(L.valves[2].x + 8 + 60 * ramp(t, 30, 38), L.valves[2].y + 8);
        if (t >= 26) g.valves[2].open = true;
        say(26, 'valve', { index: 2 });
        const pour = ramp(t, 26.5, 28) * (1 - ramp(t, 40, 43));
        s.flow(s.PROBE.WHEEL, 700 * pour, 0, 36000 * pour);
        g.wheel.omega = 7 * pour;
        g.door.open = ramp(t, 27, 38);
        say(38, 'doorOpen');
        s.flow(s.PROBE.PIT, 4500 * ramp(t, 38, 46), 20000 * (ramp(t, 38, 40) - ramp(t, 45, 48)), 15000 * (ramp(t, 38, 40) - ramp(t, 45, 48)));

        // Into the pit, under, and out the far side to the exit.
        if (t >= 44) s.at((L.pit.x + 4) * s.TILE + 300 * ramp(t, 44, 55), L.pit.y * s.TILE);
        say(44, 'splash', { speed: 240 });
        p.wet = ramp(t, 44, 44.3) - ramp(t, 48.5, 49);
        s.flow(s.PROBE.PLAYER, 60 * p.wet, 300 * p.wet, 200 * p.wet);
        say(49, 'surface');
        [52, 52.4].forEach((at, n) => say(at, 'gem', { got: n + 4 }) && (g.gems.got = n + 4));
        say(53, 'bloom', { index: 1 });
        g.won = t >= 55;
        say(55, 'win');
        if (i === 3599) s.missed = events.map((e) => e.name).filter((n) => !told.has(n));
        return out;
      };
    },
  };

  window.hear = {
    async take(name, seconds, scene, ...args) {
      let stage = null;
      const take = await render(seconds, (s) => ((stage = s), scenes[scene](...args)(s)));
      takes[name] = take;
      return { voices: take.voices, wrote: take.wrote, missed: stage.missed ?? [], limit: stage.sound.limit };
    },
    measure: (a, b, from, to) => measure(takes[a], b ? takes[b] : null, from, to),
    drop: (name) => delete takes[name],

    // The live path, which makes its own context: nothing may be made before unlock().
    async live() {
      const { sound, game, level } = await modules();
      const Real = window.AudioContext;
      let made = 0;
      window.AudioContext = class extends Real {
        constructor(...a) {
          super(...a);
          made++;
        }
      };
      const g = game.createGame(level.buildLevel());
      const sensors = new Float32Array(game.PROBES * 4);
      const s = sound.createSound();
      s.event({ type: 'win' }, g);
      s.update(g, sensors, DT);
      s.setMuted(true);
      s.setMuted(false);
      const before = made;
      s.unlock();
      s.unlock();
      s.event({ type: 'win' }, g);
      for (let i = 0; i < 30; i++) s.update(g, sensors, DT);
      s.setMuted(true);
      const mutedSaid = s.muted;
      s.event({ type: 'restart' }, g);
      window.AudioContext = Real;
      return { before, after: made, mutedSaid };
    },

    // The minute as a 16-bit WAV, in base64, for a person to play.
    wav(name) {
      const { l, r } = takes[name];
      const bytes = new Uint8Array(44 + l.length * 4);
      const v = new DataView(bytes.buffer);
      const text = (at, str) => [...str].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'), v.setUint32(4, bytes.length - 8, true), text(8, 'WAVEfmt ');
      v.setUint32(16, 16, true), v.setUint16(20, 1, true), v.setUint16(22, 2, true);
      v.setUint32(24, RATE, true), v.setUint32(28, RATE * 4, true), v.setUint16(32, 4, true), v.setUint16(34, 16, true);
      text(36, 'data'), v.setUint32(40, l.length * 4, true);
      for (let i = 0; i < l.length; i++) {
        v.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, l[i])) * 32767), true);
        v.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, r[i])) * 32767), true);
      }
      let str = '';
      for (let i = 0; i < bytes.length; i += 0x8000) str += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(str);
    },
  };
}

const events = eventList();
const game = await open({ mode: 'dry' });
const { read } = game;
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const f = (v) => (Number.isFinite(v) ? v.toFixed(1) : String(v));

try {
  await read(install);
  const take = (name, seconds, scene, ...args) => read((a) => hear.take(...a), [name, seconds, scene, ...args]);
  const measure = (a, b, from, to) => read((x) => hear.measure(...x), [a, b, from, to]);

  check('the list of events is read from the header of src/game.js', events.length >= 14, events.map((e) => e.name).join(' '));

  // Nothing before the first touch.
  const live = await read(() => hear.live());
  check('nothing is made before unlock, and one context after it', live.before === 0 && live.after === 1 && live.mutedSaid === true, `${live.before} before, ${live.after} after`);

  // The minute.
  const minute = await take('minute', 60, 'minute', events);
  const whole = await measure('minute', null, 0, 60);
  check('the minute plays every event in the list', minute.missed.length === 0, minute.missed.join(' ') || `${events.length} events`);
  check('the minute is not silent', whole.rms > HEARD, `${f(whole.rms)} dB overall`);
  check('no sample is not a number', whole.nan === 0, `${whole.nan} of them`);
  check('no sample is over full scale', whole.peak <= 1, `peak ${whole.peak.toFixed(3)}, the limiter's ceiling ${minute.limit}`);
  check('the limiter is leant on for less than a hundredth of the minute', whole.hot < 0.01, `${(whole.hot * 100).toFixed(3)}% of samples over 0.9`);
  const seconds = [];
  for (let s = 0; s < 60; s++) seconds.push((await measure('minute', null, s, s + 1)).rms);
  const quietest = Math.min(...seconds);
  check('no second of the minute is silent', quietest > SILENT, `quietest ${f(quietest)} dB at ${seconds.indexOf(quietest)}s, loudest ${f(Math.max(...seconds))} dB at ${seconds.indexOf(Math.max(...seconds))}s`);
  console.log(`     by the second, dB: ${seconds.map((v) => Math.round(v)).join(' ')}`);
  const ceiling = await read(async () => (await import('/src/sound.js')).S.voices);
  check('voices are released: never more alive than the ceiling', minute.voices <= ceiling, `${minute.voices} at most, of ${ceiling}`);
  check('the sound never writes to the game', minute.wrote === 0, `${minute.wrote} steps changed it`);
  const wav = arg('--wav');
  if (wav) {
    mkdirSync(dirname(wav), { recursive: true });
    writeFileSync(wav, Buffer.from(await read(() => hear.wav('minute')), 'base64'));
    console.log(`     the minute is in ${wav}`);
  }
  await read(() => hear.drop('minute'));

  // Every event, by what it adds to the bed.
  await take('idle', 3, 'idle');
  const bed = await measure('idle', null, 0, 3);
  check('the bed alone is heard, and is quiet', bed.rms > SILENT && bed.rms < -30, `${f(bed.rms)} dB`);
  for (const e of events) {
    const t = await take('one', 3, 'event', e);
    const added = await measure('one', 'idle', 0.5, 2);
    const early = await measure('one', 'idle', 0, 0.49);
    check(`${e.name} adds a sound`, added.rms > HEARD && early.rms < SILENT && t.voices > 0, `${f(added.rms)} dB over the bed, peak ${added.peak.toFixed(3)}, ${t.voices} voices`);
  }
  if (events.some((e) => e.name === 'gem')) {
    const gem = events.find((e) => e.name === 'gem');
    const pitch = [];
    for (const got of [1, 4, 9]) {
      await take('one', 3, 'event', { ...gem, got });
      pitch.push((await measure('one', 'idle', 0.5, 1)).cross);
    }
    check('the gem chime climbs as got climbs', pitch[0] < pitch[1] && pitch[1] < pitch[2], `sign changes a second at got 1, 4, 9: ${pitch.map(Math.round).join(', ')}`);
  }

  // What goes on sounding.
  await take('jet', 3, 'jet', 1, 0);
  const roar = await measure('jet', 'idle', 0.7, 3);
  check('the jetpack roars while thrusting', roar.rms > HEARD + 10, `${f(roar.rms)} dB over the bed`);
  await take('low', 3, 'jet', 0.08, 0);
  const sputter = await measure('low', 'jet', 0.7, 3);
  check('it sounds different as the fuel runs out', sputter.rms > HEARD, `${f(sputter.rms)} dB between a full tank and a low one`);
  await take('under', 3, 'jet', 1, 1);
  const open_ = await measure('jet', null, 0.7, 3);
  const under = await measure('under', null, 0.7, 3);
  check('everything is muffled under water', under.bright < open_.bright - 12, `brightness ${f(open_.bright)} dB in air, ${f(under.bright)} dB under`);

  const wheel = await read(() => sluice.game.level.wheel);
  const start = await read(() => sluice.game.level.start);
  await take('near', 3, 'water', wheel.cx, wheel.cy);
  await take('far', 3, 'water', start.x, start.y);
  await take('leftOf', 3, 'water', wheel.cx - 120, wheel.cy);
  await take('rightOf', 3, 'water', wheel.cx + 120, wheel.cy);
  const near = await measure('near', 'idle', 1, 3);
  const far = await measure('far', 'idle', 1, 3);
  const leftOf = await measure('leftOf', 'idle', 1, 3);
  const rightOf = await measure('rightOf', 'idle', 1, 3);
  check('water is heard where it flows', near.rms > HEARD + 6, `${f(near.rms)} dB over the bed beside the wheel`);
  check('and is quieter from far off', far.rms < near.rms - 12, `${f(far.rms)} dB from the start`);
  check('and comes from its side', leftOf.right > leftOf.left + 3 && rightOf.left > rightOf.right + 3, `left of it: L ${f(leftOf.left)} R ${f(leftOf.right)}; right of it: L ${f(rightOf.left)} R ${f(rightOf.right)}`);
  for (const n of ['low', 'under', 'far', 'leftOf', 'rightOf', 'near', 'jet']) await read((n) => hear.drop(n), n);

  for (const which of ['gate', 'lift', 'door', 'wheel']) {
    await take('one', 4, 'grind', which);
    const moving = await measure('one', 'idle', 0.7, 2);
    const still = await measure('one', 'idle', 2.8, 3);
    check(`the ${which} grinds while it moves, and stops`, moving.rms > HEARD && still.rms < moving.rms - 20, `${f(moving.rms)} dB moving, ${f(still.rms)} dB after`);
  }

  await take('bare', 20, 'idle');
  await take('worked', 20, 'worked');
  const bare = await measure('bare', null, 2, 20);
  const worked = await measure('worked', null, 2, 20);
  check('the tune grows as mechanisms are worked', worked.rms > bare.rms + 2, `${f(bare.rms)} dB with nothing done, ${f(worked.rms)} dB with everything worked`);
  await read(() => (hear.drop('bare'), hear.drop('worked')));

  // Mute, restart, and the most it can be asked for.
  await take('mute', 3, 'mute');
  const loud = await measure('mute', null, 0.3, 0.95);
  const fall = await measure('mute', null, 0.95, 1.4);
  const off = await measure('mute', null, 1.4, 1.95);
  const rise = await measure('mute', null, 1.95, 2.4);
  const back = await measure('mute', null, 2.4, 3);
  check('mute silences', off.rms < -90, `${f(off.rms)} dB while muted, from ${f(loud.rms)}`);
  check('and restores', Math.abs(back.rms - loud.rms) < 3, `${f(back.rms)} dB after`);
  check('without a click', fall.jump <= loud.jump * 1.25 && rise.jump <= loud.jump * 1.25, `largest step between samples: ${loud.jump.toFixed(4)} playing, ${fall.jump.toFixed(4)} going, ${rise.jump.toFixed(4)} coming back`);

  // The echo of what was playing rings on for a second or two, so the reset is measured after that.
  await take('restart', 5, 'restart', true);
  await take('fresh', 5, 'restart', false);
  const during = await measure('restart', 'fresh', 0.3, 0.6);
  const after = await measure('restart', 'fresh', 3, 5);
  check('restart resets it', during.rms > HEARD && after.rms < -60, `${f(during.rms)} dB apart from a quiet start before it, ${f(after.rms)} dB apart after`);

  const storm = await take('storm', 4, 'storm', events);
  const worst = await measure('storm', null, 0, 4);
  check('every event on every step stays in bounds', worst.peak <= 1 && worst.nan === 0 && storm.voices <= ceiling, `peak ${worst.peak.toFixed(3)}, ${storm.voices} voices at most, ${f(worst.rms)} dB`);

  check('no errors on the console', game.errors.length === 0, [...new Set(game.errors)].slice(0, 5).join(' | '));
} catch (err) {
  failed++;
  console.log(`FAIL the tool could not finish: ${err.message.split('\n')[0]}`);
} finally {
  await game.close();
}
console.log(failed ? `${failed} failed` : 'all heard');
process.exit(failed ? 1 : 0);
