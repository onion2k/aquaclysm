// The recording: what happened in a play session, kept as plain data so that someone can read it
// afterwards and say where the player struggled. The game cannot be replayed from its controls,
// because it reads the liquid back when the GPU delivers it, so this keeps what happened (where the
// player was ten times a second, which controls were held when, every event, how far each part
// had worked) and not what would make it happen again. Without it, "this level is hard" is a
// feeling that costs hours of guessing at what was meant; with it the session is the report.
//
// The recorder only reads the game: it is called after a step and never writes the game, its
// player, its events, a part or the controls, so playing with it and without it is the same
// game. It reads no clock and no chance; the wall clock is handed in by the page that has one.
// A recording is bounded, so a tab left open all night cannot grow without end, and `cleanRecording`
// checks one as if anyone had written it, since the server keeps what a browser posts to it and
// the report is read from what the server kept.
//
// A sample keeps x in 11 bits and y in 10, which stops at 1,023 pixels, 128 tiles: a run of a level taller than it
// is wide says `tall: true` and keeps x in ten bits and y in eleven, as a ghost does (src/ghost.js). A run that
// says nothing of it is read as it always was.
import { T } from './tuning.js';

export const RECORD = {
  // Steps between samples: six is ten a second, as the ghost's, which a jetpack's arcs survive being
  // joined by straight lines.
  every: 6,
  // The most samples kept in a session, an hour of play at ten a second: past it the session stops.
  samples: 36000,
  // The most events kept: a stage's worth of a hard level is hundreds, an hour of struggling a few thousand.
  events: 20000,
  // The most changes of the controls kept: a player changes them a few times a second at most.
  held: 10000,
  // The most changes of a part's `out` kept: a part moves only while it works, and then in a few dozen steps.
  outs: 10000,
  // The most marks the page made kept: a pause, a resume or a hidden tab is a person's doing, a few a minute.
  marks: 2000,
  // The most runs kept: a run is a game made, and nobody makes two hundred in a sitting.
  runs: 200,
  // How far a part's `out` may move from what was last written before it is written again, a
  // thirty-second: coarse enough that a part still easing open is a dozen entries and not a
  // hundred. Where it comes to rest is written whatever it has moved, so a part at rest is exact.
  outStep: 1 / 32,
  // Steps a part's `out` must stand unchanged to be at rest, half a second. A reading from the liquid
  // comes every few steps and stands between, so one step unchanged is no rest: read so, a pool that
  // slopped wrote an entry every three steps and a session was full in five minutes of play (the
  // user's of 2026-12-06: 4,088 entries for one part of Spillway in three and a half minutes).
  rest: 30,
};

// What a frame of play took, kept as counts and never as a list, so that an hour of play is a few dozen numbers: `ms` counts
// the frames whose time from the frame before was at most each bound (the last counts the rest), `steps` the frames that ran
// none, one, two or three steps of the game (three or more: a player's page runs three at the most, and a tool's at `?speed=4` twelve), and `tiers` the frames drawn at each quality of the post pass. A frame is counted
// only while it is played: the page says which (`frame` below). 8.3 is a frame of 120 a second, 17.5 one of 60 with a little
// slack for a clock that jitters, 33.4 one of 30. A run that says nothing of its frames (every one made before 2026-12-05, or one
// whose page counted none) reads as it always did: `frames` is a field a run may leave out, as `tall` is.
export const FRAMES = { ms: [8.3, 12, 17.5, 20, 25, 33.4, 50, 100] };
const BUCKETS = FRAMES.ms.length + 1;
// The adapter a session ran on is a short string (`facts.adapter`), or left out.
const ADAPTER = 48;

// The controls, each with its bit: bit 0 is `left`. tools/watch/check.mjs holds that this is the same
// set as the controls the settings know. Bit 4 is spare: a control, the freeze tool's, was there once,
// and recordings already made have it set. It is never written now and never read, so those recordings
// read as they did, with nothing held in it, and no control may be given it: the placing control,
// which came after, has the bit after it, 5. A control's bit is `BIT`'s.
export const HELD = ['left', 'right', 'jet', 'down', 'place'];
export const BIT = { left: 0, right: 1, jet: 2, down: 3, place: 5 };

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...ABC].map((ch, i) => [ch, i]));
const SAMPLE = 7;
const SHORT = 24;
// How a sample's first 24 bits are packed, for a wide level and a tall one: where x sits and how far it and y go (y is at bit 3 in both).
const WIDE = { xAt: 13, xMost: 2047, yMost: 1023 };
const TALL = { xAt: 14, xMost: 1023, yMost: 2047 };
const yAt = 3;
// `fault` is a run the page stopped because something went wrong (`src/fault.js`): added to the names with no new `v`, since a recording made before it has none.
const ENDS = ['win', 'restart', 'menu', 'level', 'full', 'fault'];
// The bucket a frame of `ms` falls in.
export function bucketOf(ms) {
  for (let i = 0; i < FRAMES.ms.length; i++) if (ms <= FRAMES.ms[i]) return i;
  return FRAMES.ms.length;
}
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const round3 = (v) => Math.round(v * 1000) / 1000;

// The controls as bits, and back.
export function bitsOf(controls) {
  let bits = 0;
  for (const c of HELD) if (controls[c]) bits |= 1 << BIT[c];
  return bits;
}
export function heldAt(bits) {
  const held = {};
  for (const c of HELD) held[c] = (bits & (1 << BIT[c])) !== 0;
  return held;
}

// An FNV-1a sum of the level's mask and its parts' ids, so that a report can say a level has
// changed since it was recorded and not draw a path through a wall.
function shapeOf(game) {
  let h = 2166136261;
  const base = game.level.base;
  for (let i = 0; i < base.length; i++) h = Math.imul(h ^ base[i], 16777619);
  const ids = game.parts.map((p) => p.id).join(',');
  for (let i = 0; i < ids.length; i++) h = Math.imul(h ^ ids.charCodeAt(i), 16777619);
  return h >>> 0;
}

// An event's fields as they are kept: numbers to whole numbers, short strings and booleans as they
// are, and anything else (an object, a long string, a number that is not one) left out.
function fieldsOf(event) {
  const fields = {};
  for (const key of Object.keys(event)) {
    if (key === 'type' || key === '__proto__' || key.length > SHORT) continue;
    const v = event[key];
    if (typeof v === 'number') {
      if (Number.isFinite(v)) fields[key] = Math.round(v);
    } else if (typeof v === 'string') {
      if (v.length <= SHORT) fields[key] = v;
    } else if (typeof v === 'boolean') fields[key] = v;
  }
  return fields;
}

// Seven characters, 42 bits, high bits first: x, y, which way the player faces, on the ground and
// the jet lit; then the burn, swimming, fuel in 32 parts, wet in 16, and the controls held: the first
// five bits of them together, and the placing control's, which came after, in the bit under them,
// which every sample made before it was left empty.
function sampleOf(p, controls, tall) {
  const pack = tall ? TALL : WIDE;
  const x = clamp(Math.round(p.x) || 0, 0, pack.xMost);
  const y = clamp(Math.round(p.y) || 0, 0, pack.yMost);
  const a = (x << pack.xAt) | (y << yAt) | (p.facing < 0 ? 4 : 0) | (p.onGround ? 2 : 0) | (p.thrusting ? 1 : 0);
  const fuel = Math.round(clamp(p.fuel, 0, 1) * 31) || 0;
  const wet = Math.round(clamp(p.wet, 0, 1) * 15) || 0;
  const b = (p.burning ? 1 << 17 : 0) | (p.swimming ? 1 << 16 : 0) | (fuel << 11) | (wet << 7) | ((controls & 31) << 2) | (((controls >> 5) & 1) << 1);
  return ABC[(a >> 18) & 63] + ABC[(a >> 12) & 63] + ABC[(a >> 6) & 63] + ABC[a & 63] + ABC[(b >> 12) & 63] + ABC[(b >> 6) & 63] + ABC[b & 63];
}

// The recorder for one session. `id` and `began` are handed in with the facts the page knows; the
// wall clock is handed to `begin`, `mark` and `end`, since this reads no clock of its own.
export function createRecording({ id, began, facts, step = T.step, limits = RECORD }) {
  const L = { ...RECORD, ...limits };
  const used = { samples: 0, events: 0, held: 0, outs: 0, marks: 0 };
  const runs = [];
  let open = null;
  let full = false;
  let wall = began;

  // Takes room for one more of a kind, or says the session is full.
  const take = (kind) => {
    if (used[kind] >= L[kind]) {
      full = true;
      return false;
    }
    used[kind]++;
    return true;
  };
  const close = (by, at) => {
    const run = open;
    open = null;
    if (!run || run.n === 0) return;
    run.end = { step: run.n, wall: at, by };
    runs.push(run);
  };
  // A limit was met: the open run is ended, and nothing more is kept.
  const stop = () => {
    full = true;
    close('full', wall);
  };

  return {
    get full() {
      return full;
    },
    begin(game, at) {
      if (open) close('restart', at);
      wall = at;
      if (full) return;
      if (runs.length >= L.runs) return void stop();
      const last = [];
      // Each part's `out` as it was on the step before, to tell one that has come to rest.
      const prev = game.parts.map((part) => part.out);
      const still = game.parts.map(() => 0);
      open = { level: game.level.id, shape: shapeOf(game), tall: game.size.pxH > game.size.pxW, at, n: 0, chunks: [], held: [], events: [], outs: [], marks: [], bits: 0, last, prev, still, frames: null };
      game.parts.forEach((part, i) => {
        if (full || typeof part.out !== 'number' || part.out === 0 || typeof part.id !== 'string') return;
        if (!take('outs')) return;
        last[i] = round3(part.out);
        open.outs.push([0, part.id, last[i]]);
      });
      if (full) stop();
    },
    sample(game, controls) {
      const run = open;
      if (!run || full) return;
      const n = ++run.n;
      const p = game.player;
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      for (const e of game.events) {
        if (!take('events')) return void stop();
        run.events.push([n, px, py, String(e.type).slice(0, SHORT), fieldsOf(e)]);
      }
      const bits = bitsOf(controls);
      if (bits !== run.bits) {
        if (!take('held')) return void stop();
        run.held.push([n, bits]);
        run.bits = bits;
      }
      const parts = game.parts;
      for (let i = 0; i < parts.length; i++) {
        const out = parts[i].out;
        if (typeof out !== 'number' || typeof parts[i].id !== 'string') continue;
        // A part is written when it has moved a step from what was last written, and once more
        // when it comes to rest anywhere else: a well that eases to 0.99 and stops is read as full
        // by where it stopped, not by the last step it happened to cross. At rest is `rest` steps unchanged.
        run.still[i] = out === run.prev[i] ? run.still[i] + 1 : 0;
        const rested = run.still[i] === L.rest && round3(out) !== (run.last[i] ?? 0);
        run.prev[i] = out;
        if (Math.abs(out - (run.last[i] ?? 0)) < L.outStep && !rested) continue;
        if (!take('outs')) return void stop();
        run.last[i] = round3(out);
        run.outs.push([n, parts[i].id, run.last[i]]);
      }
      if ((n - 1) % L.every === 0) {
        if (!take('samples')) return void stop();
        run.chunks.push(sampleOf(p, bits, run.tall));
      }
    },
    // A frame of play: the milliseconds since the frame before, as the page's clock read them, the steps of the game it ran (0
    // to 3, more kept as 3) and the tier the post pass drew it at. Nothing is kept of a frame with no run open, or one whose numbers are not.
    frame(ms, steps, quality) {
      const run = open;
      if (!run || full || !(ms >= 0 && Number.isFinite(ms))) return;
      run.frames ??= { ms: new Array(BUCKETS).fill(0), steps: [0, 0, 0, 0], tiers: [0, 0, 0] };
      run.frames.ms[bucketOf(ms)]++;
      run.frames.steps[clamp(Math.round(steps) || 0, 0, 3)]++;
      run.frames.tiers[clamp(Math.round(quality) || 0, 0, 2)]++;
    },
    mark(what, at) {
      wall = at;
      if (!open || full) return;
      if (!take('marks')) return void stop();
      open.marks.push([open.n, at, String(what).slice(0, SHORT)]);
    },
    end(by, at) {
      wall = at;
      close(by, at);
    },
    // The recording so far, as plain data that can be stringified. Everything in it is a copy, so
    // a later step does not change what an earlier call gave.
    finish() {
      const copy = (run) => {
        const out = { level: run.level, shape: run.shape, at: run.at, samples: run.chunks.join(''), held: run.held.slice(), events: run.events.slice(), outs: run.outs.slice(), marks: run.marks.slice() };
        if (run.tall) out.tall = true;
        if (run.frames) out.frames = { ms: run.frames.ms.slice(), steps: run.frames.steps.slice(), tiers: run.frames.tiers.slice() };
        if (run.end) out.end = { ...run.end };
        return out;
      };
      const all = runs.map(copy);
      if (open && open.n > 0) all.push(copy(open));
      return { v: 1, id, began, step, facts, runs: all, full };
    },
  };
}

const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const whole = (v, lo = 0, hi = Infinity) => Number.isInteger(v) && v >= lo && v <= hi;
const short = (v, lo = 0) => typeof v === 'string' && v.length >= lo && v.length <= SHORT;
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// What is wrong with one run, as a sentence, or null. `left` is what the session still has room for, and `size` the size of
// the level the run is of, or null where it is of no level there is: it is then held to what a sample can say and no more.
function whatsWrongWith(r, left, size) {
  if (!plain(r)) return 'it is not an object';
  if (typeof r.level !== 'string' || !/^[a-z0-9-]{1,24}$/.test(r.level)) return 'its level is not a level id';
  if (!whole(r.shape, 0, 4294967295)) return 'its shape is not a whole number';
  if (r.tall !== undefined && r.tall !== true) return 'its tall is not true, and a run that is not of a tall level says nothing of it';
  const pack = r.tall === true ? TALL : WIDE;
  if (!finite(r.at)) return 'its at is not a number';
  if (typeof r.samples !== 'string') return 'its samples are not a string';
  if (r.samples.length % SAMPLE !== 0) return `its samples are ${r.samples.length} characters long, which is not whole samples of ${SAMPLE}`;
  if (r.samples.length / SAMPLE > left.samples) return 'its samples are over the limit for a session';
  for (let i = 0; i < r.samples.length; i += SAMPLE) {
    const v = [];
    for (let k = 0; k < SAMPLE; k++) {
      const c = VALUE.get(r.samples[i + k]);
      if (c === undefined) return `sample ${i / SAMPLE} has a character outside the alphabet`;
      v.push(c);
    }
    const a = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3];
    if (size && (((a >> pack.xAt) & pack.xMost) > size.pxW || ((a >> yAt) & pack.yMost) > size.pxH)) return `sample ${i / SAMPLE} is outside the level`;
  }
  for (const key of ['held', 'events', 'outs', 'marks']) {
    if (!Array.isArray(r[key])) return `its ${key} are not a list`;
    if (r[key].length > left[key]) return `its ${key} are over the limit for a session`;
  }
  for (const h of r.held) if (!Array.isArray(h) || h.length !== 2 || !whole(h[0]) || !whole(h[1], 0, 63)) return 'a held entry is not [step, bits]';
  for (const e of r.events) {
    if (!Array.isArray(e) || e.length !== 5 || !whole(e[0]) || !whole(e[1]) || !whole(e[2])) return 'an event is not [step, x, y, type, fields]';
    if (!short(e[3], 1)) return 'an event has a type that is not a short string';
    if (!plain(e[4])) return 'an event has fields that are not an object';
    const keys = Object.keys(e[4]);
    if (keys.length > 16) return 'an event has too many fields';
    for (const k of keys) {
      const v = e[4][k];
      if (k === '__proto__' || k.length > SHORT) return 'an event has a field with a bad name';
      if (!(finite(v) || short(v) || typeof v === 'boolean')) return `an event's field ${k} is not a number, a short string or a boolean`;
    }
  }
  for (const o of r.outs) {
    if (!Array.isArray(o) || o.length !== 3 || !whole(o[0]) || !(typeof o[1] === 'string' && o[1].length >= 1 && o[1].length <= 40) || !finite(o[2])) return 'an out is not [step, id, value]';
  }
  if (r.frames !== undefined) {
    const f = r.frames;
    const counts = (list, n) => Array.isArray(list) && list.length === n && list.every((c) => whole(c, 0, 1e9));
    if (!plain(f) || !counts(f.ms, BUCKETS) || !counts(f.steps, 4) || !counts(f.tiers, 3)) return `its frames are not { ms: ${BUCKETS} counts, steps: 4 counts, tiers: 3 counts }`;
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    if (sum(f.ms) !== sum(f.steps) || sum(f.ms) !== sum(f.tiers)) return 'its frames count a different number of frames by time, by steps and by tier';
  }
  for (const m of r.marks) if (!Array.isArray(m) || m.length !== 3 || !whole(m[0]) || !finite(m[1]) || !short(m[2], 1)) return 'a mark is not [step, wall, what]';
  if (r.end !== undefined) {
    const e = r.end;
    if (!plain(e) || !whole(e.step) || !finite(e.wall) || !ENDS.includes(e.by)) return `its end is not { step, wall, by } with a by of ${ENDS.join(', ')}`;
  }
  return null;
}

// Checks a recording as if anyone had written it, and gives back `{ recording }`, a clean copy of
// only the known fields, or `{ refused }`, a sentence that names what was wrong. `sizes(id)` is the size of the
// level a run says it is of, or null for one not known (`sizeOfLevel` in src/levels/index.js is the registry's, which `src/main.js`
// and the tools hand in: this module imports no level). Handed none, it throws, naming it.
export function cleanRecording(raw, sizes) {
  if (typeof sizes !== 'function') throw new Error('A recording is held to the size of the levels it is of, and was handed no `sizes`, a function from a level id to its size.');
  const refuse = (refused) => ({ refused });
  if (!plain(raw)) return refuse('the recording is not an object');
  if (raw.v !== 1) return refuse(`the recording is version ${JSON.stringify(raw.v)}, and only version 1 is known`);
  if (typeof raw.id !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-[a-z0-9]{4}$/.test(raw.id)) return refuse('the recording has an id that is not a session id');
  if (!finite(raw.began)) return refuse('the recording has a began that is not a number');
  if (!finite(raw.step) || !(raw.step > 0 && raw.step <= 1)) return refuse('the recording has a step that is not a number above 0 and at most 1');
  const f = raw.facts;
  if (!plain(f)) return refuse('the recording has facts that are not an object');
  if (!['keys', 'touch', 'pad'].includes(f.input)) return refuse('the facts have an input that is not keys, touch or pad');
  if (!['gpu', 'soft', 'dry', 'gl'].includes(f.liquid)) return refuse('the facts have a liquid that is not gpu, soft, dry or gl');
  if (!Array.isArray(f.view) || f.view.length !== 2 || !whole(f.view[0], 1, 20000) || !whole(f.view[1], 1, 20000)) return refuse('the facts have a view that is not two whole numbers from 1 to 20000');
  if (![0, 1, 2].includes(f.quality)) return refuse('the facts have a quality that is not 0, 1 or 2');
  if (f.adapter !== undefined && !(typeof f.adapter === 'string' && f.adapter.length <= ADAPTER)) return refuse(`the facts have an adapter that is not a string of ${ADAPTER} characters or fewer`);
  if (!Array.isArray(raw.runs)) return refuse('the recording has runs that are not a list');
  if (raw.runs.length > RECORD.runs) return refuse(`the recording has ${raw.runs.length} runs, over the limit of ${RECORD.runs}`);
  if (typeof raw.full !== 'boolean') return refuse('the recording has a full that is not true or false');
  const left = { samples: RECORD.samples, events: RECORD.events, held: RECORD.held, outs: RECORD.outs, marks: RECORD.marks };
  const runs = [];
  for (let i = 0; i < raw.runs.length; i++) {
    const r = raw.runs[i];
    const wrong = whatsWrongWith(r, left, typeof r?.level === 'string' ? sizes(r.level) : null);
    if (wrong) return refuse(`run ${i + 1}: ${wrong}`);
    left.samples -= r.samples.length / SAMPLE;
    for (const key of ['events', 'held', 'outs', 'marks']) left[key] -= r[key].length;
    const run = {
      level: r.level,
      shape: r.shape,
      at: r.at,
      samples: r.samples,
      held: r.held.map(([s, b]) => [s, b]),
      events: r.events.map(([s, x, y, type, fields]) => [s, x, y, type, { ...fields }]),
      outs: r.outs.map(([s, o, v]) => [s, o, v]),
      marks: r.marks.map(([s, w, what]) => [s, w, what]),
    };
    if (r.tall === true) run.tall = true;
    if (r.frames !== undefined) run.frames = { ms: r.frames.ms.slice(), steps: r.frames.steps.slice(), tiers: r.frames.tiers.slice() };
    if (r.end !== undefined) run.end = { step: r.end.step, wall: r.end.wall, by: r.end.by };
    runs.push(run);
  }
  return {
    recording: { v: 1, id: raw.id, began: raw.began, step: raw.step, facts: { input: f.input, view: [f.view[0], f.view[1]], liquid: f.liquid, quality: f.quality, ...(f.adapter === undefined ? {} : { adapter: f.adapter }) }, runs, full: raw.full },
  };
}

// What a run's frames say, or null where it counted none: how many, the median and the 95th frame as the bound of the bucket they
// fall in (Infinity for the last bucket), the share of frames over 33.4 ms (fewer than 30 a second), the mean steps a frame and
// the share drawn at each tier.
export function framesOf(run) {
  const f = run.frames;
  if (!f) return null;
  const n = f.ms.reduce((a, b) => a + b, 0);
  if (n === 0) return null;
  const at = (q) => {
    let seen = 0;
    for (let i = 0; i < f.ms.length; i++) {
      seen += f.ms[i];
      if (seen >= q * n) return FRAMES.ms[i] ?? Infinity;
    }
    return Infinity;
  };
  const slow = f.ms.slice(FRAMES.ms.indexOf(33.4) + 1).reduce((a, b) => a + b, 0) / n;
  const steps = (f.steps[1] + 2 * f.steps[2] + 3 * f.steps[3]) / n;
  return { n, median: at(0.5), p95: at(0.95), slow, steps, tiers: f.tiers.map((t) => t / n) };
}

// A clean run's samples read back: one for each, with the step it was taken after (the first step
// is the first sample), the player's place, which way they faced and what they were doing, fuel
// and wet back in 0..1 (in thirty-seconds and sixteenths, so only as near as that), and the
// controls held as booleans.
export function readSamples(run, every = RECORD.every) {
  const out = [];
  const s = run.samples;
  const pack = run.tall === true ? TALL : WIDE;
  for (let i = 0, k = 0; i < s.length; i += SAMPLE, k++) {
    const v = (j) => VALUE.get(s[i + j]);
    const a = (v(0) << 18) | (v(1) << 12) | (v(2) << 6) | v(3);
    const b = (v(4) << 12) | (v(5) << 6) | v(6);
    out.push({
      step: k * every + 1,
      x: (a >> pack.xAt) & pack.xMost,
      y: (a >> yAt) & pack.yMost,
      facing: a & 4 ? -1 : 1,
      ground: (a & 2) !== 0,
      jet: (a & 1) !== 0,
      burn: (b & (1 << 17)) !== 0,
      swim: (b & (1 << 16)) !== 0,
      fuel: ((b >> 11) & 31) / 31,
      wet: ((b >> 7) & 15) / 15,
      held: heldAt(((b >> 2) & 31) | (((b >> 1) & 1) << 5)),
    });
  }
  return out;
}
