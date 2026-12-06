// The recorder and the report in Node, with no page and no server. The recorder first: level one stepped with scripted controls and no
// liquid is recorded, and what the recording says is held against a truth kept beside it; the
// recorder is held never to write the game, to end and drop runs as it says, to stop at each of its
// limits, and to refuse rubbish by name; and the first recording is kept as a corpus that every
// later version must still read. Run by hand beside the others:
//
//   node tools/watch/check.mjs                  the check
//   node tools/watch/check.mjs --write-corpus   write tools/watch/corpus/v1.json from the played recording, once
//   node tools/watch/check.mjs --write-corpus-place   the same for corpus/v1-place.json, played with the placing control held, once
//
// The report after it: each thing the report says a player was stuck on is held to a made-up
// recording (tools/watch/made.js, played into the real recorder) by its kind, its place, its stage
// and its count, and the words that say it are held to name the same.
import '../steady.mjs';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildLevel } from '../../src/level.js';
import { createGame, step, snapshot, PROBES } from '../../src/game.js';
import { T } from '../../src/tuning.js';
import { CONTROLS } from '../../src/settings.js';
import { RECORD, HELD, BIT, FRAMES, createRecording, readSamples, heldAt, bitsOf, bucketOf, framesOf } from '../../src/record.js';
import { cleanRecording } from '../bound.js';
import { EVERY } from '../../src/levels/index.js';
import { made, SESSION } from './made.js';
import { loadRecording, lineOf, readRun, outsAt, stagesOf, shapeNow, analyse, levelFor } from './read.js';
import { WATCH, findings, placeOf, across, boxesOf } from './find.js';
import { drawLevel, encodePng, PICTURE, centreOf } from './picture.js';
import { readPng } from '../kinds/png.js';
import { PX_W, PX_H, TILE, W as GRID_W, H as GRID_H, ROCK, EMPTY } from '../../src/levels/grid.js';
import { say } from './say.js';

let failed = 0;
let ran = 0;
const check = (name, ok, detail = '') => {
  ran++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const CORPUS = new URL('./corpus/v1.json', import.meta.url);
const ID = '2026-11-15T14-03-22-k3f9';
const FACTS = { input: 'keys', view: [1280, 720], liquid: 'dry', quality: 1 };
const zero = new Float32Array(PROBES * 4);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The script: stand, walk right, hop, fall, burn the tank dry, land, fly into the first valve from
// where tools/golden.mjs puts the player, stand, walk left, press down, fly right, and press the placing control.
const SCRIPT = [
  { steps: 30 },
  { steps: 40, input: { right: true } },
  { steps: 20, input: { jet: true } },
  { steps: 40 },
  { steps: 90, input: { jet: true } },
  { steps: 70 },
  { steps: 40, at: [263, 300], input: { right: true } },
  { steps: 60 },
  { steps: 40, input: { left: true } },
  { steps: 20, input: { down: true } },
  { steps: 60 },
  { steps: 100, input: { right: true, jet: true } },
  { steps: 20, input: { place: true } },
  { steps: 10, input: { place: true, down: true } },
];
const STEPS = SCRIPT.reduce((n, p) => n + p.steps, 0);

// Plays the script on a new game, calling `after(g, input, n)` after each step, and gives the game.
function play(after, seed = null) {
  const g = seed ?? createGame(buildLevel('one'));
  let n = 0;
  for (const part of SCRIPT) {
    if (part.at) Object.assign(g.player, { x: part.at[0], y: part.at[1], vx: 0, vy: 0 });
    for (let s = 0; s < part.steps; s++) {
      const input = { ...(part.input ?? {}) };
      step(g, input, zero, zero, T.step);
      n++;
      after?.(g, input, n);
    }
  }
  return g;
}

// The game played with a recorder, and the truth beside it.
const truth = { player: [], events: [], held: [], outs: [], bits: [] };
const rec = createRecording({ id: ID, began: 1000, facts: FACTS });
{
  const g = createGame(buildLevel('one'));
  rec.begin(g, 1000);
  let bits = 0;
  const last = g.parts.map((p) => p.out ?? 0);
  const now = (p) => ({ x: p.x, y: p.y, fuel: p.fuel, wet: p.wet, facing: p.facing, ground: p.onGround, jet: p.thrusting, burn: p.burning, swim: p.swimming });
  play((game, input, n) => {
    rec.sample(game, input);
    truth.player.push(now(game.player));
    for (const e of game.events) truth.events.push({ n, e: { ...e }, x: Math.round(game.player.x), y: Math.round(game.player.y) });
    const b = bitsOf(input);
    if (b !== bits) truth.held.push([n, b]);
    bits = b;
    truth.bits.push(b);
    game.parts.forEach((p, i) => {
      if (typeof p.out === 'number' && p.out !== last[i]) truth.outs.push({ n, id: p.id, out: p.out });
      last[i] = p.out ?? 0;
    });
    truth.outsNow ??= [];
    truth.outsNow.push(game.parts.map((p) => (typeof p.out === 'number' ? p.out : null)));
  }, g);
  rec.end('menu', 9000);
}
const shown = rec.finish();
const wire = JSON.parse(JSON.stringify(shown));
const cleaned = cleanRecording(wire);
const run = cleaned.recording?.runs[0];
const level = buildLevel('one');

// A played game is recorded.
check('a played game is recorded: the recording reads clean after a trip through JSON', !!cleaned.recording, cleaned.refused);
check('one run of level one, ended by the menu', wire.runs.length === 1 && run?.level === 'one' && run.end?.by === 'menu' && run.end.step === STEPS);
check('the run begins at the wall clock handed in', run?.at === 1000 && run.end.wall === 9000);
const read = run ? readSamples(run) : [];
check('a sample every sixth step, the first on the first', read.length === Math.ceil(STEPS / 6) && read[0]?.step === 1 && read[1]?.step === 7, `${read.length} samples`);
check('the first sample is the level start', read[0]?.x === Math.round(level.start.x) && read[0]?.y === Math.round(level.start.y));
const at = (s) => truth.player[s.step - 1];
check('every sample holds the player place, rounded', read.every((s) => s.x === Math.round(at(s).x) && s.y === Math.round(at(s).y)));
check('every sample holds facing, ground, jet, burn and swim', read.every((s) => s.facing === (at(s).facing < 0 ? -1 : 1) && s.ground === !!at(s).ground && s.jet === !!at(s).jet && s.burn === !!at(s).burn && s.swim === !!at(s).swim));
check('every sample holds the controls held', read.every((s) => same(s.held, heldAt(truth.bits[s.step - 1]))));
check('fuel and wet are within one part of their scale', read.every((s) => Math.abs(s.fuel - Math.min(1, Math.max(0, at(s).fuel))) <= 1 / 31 && Math.abs(s.wet - Math.min(1, Math.max(0, at(s).wet))) <= 1 / 15));
check('the script reached the jet, the ground, the dry tank and the left', read.some((s) => s.jet) && read.some((s) => s.ground) && read.some((s) => s.fuel === 0) && read.some((s) => s.held.left));
check('every event the game said is in events, in order, with its step and place', !!run && run.events.length === truth.events.length && truth.events.every((t, i) => run.events[i][0] === t.n && run.events[i][1] === t.x && run.events[i][2] === t.y && run.events[i][3] === t.e.type));
check('an event keeps its id where it had one', !!run && truth.events.every((t, i) => t.e.id === undefined || run.events[i][4].id === t.e.id) && truth.events.some((t) => t.e.id !== undefined), `${truth.events.filter((t) => t.e.id !== undefined).length} of ${truth.events.length} have one`);
check('an event keeps its numbers rounded', !!run && truth.events.every((t, i) => Object.entries(t.e).every(([k, v]) => k === 'type' || typeof v !== 'number' || run.events[i][4][k] === Math.round(v))));
check('the placing control held is kept in the samples and in held, and read back', read.some((s) => s.held.place) && read.filter((s) => s.held.place).every((s) => truth.bits[s.step - 1] & 32) && !!run && run.held.some(([, bits]) => bits & 32));
check('held has an entry on exactly the steps the controls changed', !!run && same(run.held, truth.held) && truth.held.length >= 6, `${truth.held.length} changes`);
const valve = level.parts.find((p) => p.kind === 'valve')?.id;
const rose = truth.outs.find((o) => o.id === valve);
check('the valve rose, and is in outs on the step it rose', !!rose && !!run && run.outs.some(([n, id]) => id === valve && n === rose.n));
{
  // Following outs from begin, no part is ever more than outStep from its true out.
  const ids = (cleaned.recording?.runs[0].outs ?? []).concat();
  const follow = new Map();
  let worst = 0;
  let k = 0;
  const parts = createGame(buildLevel('one')).parts;
  for (const p of parts) if (typeof p.out === 'number' && p.out !== 0) follow.set(p.id, p.out);
  for (let n = 1; n <= STEPS; n++) {
    while (k < ids.length && ids[k][0] <= n) follow.set(ids[k][1], ids[k++][2]);
    parts.forEach((p, i) => {
      const t = truth.outsNow[n - 1][i];
      if (t !== null) worst = Math.max(worst, Math.abs(t - (follow.get(p.id) ?? 0)));
    });
  }
  check('outs followed from begin never leave a part more than outStep from its out', worst <= RECORD.outStep, `worst ${worst.toFixed(4)}`);
}

// The recorder never writes the game.
{
  const a = [];
  const b = [];
  const r2 = createRecording({ id: ID, began: 0, facts: FACTS });
  const ga = createGame(buildLevel('one'));
  r2.begin(ga, 0);
  const gb = createGame(buildLevel('one'));
  const sa = play((g, input, n) => {
    r2.sample(g, input);
    if (n % 10 === 0) a.push(JSON.stringify(snapshot(g)));
  }, ga);
  play((g, input, n) => {
    if (n % 10 === 0) b.push(JSON.stringify(snapshot(g)));
  }, gb);
  check('the same script with and without a recorder is the same game at the end', JSON.stringify(snapshot(sa)) === JSON.stringify(snapshot(gb)));
  check('and at every tenth step on the way', a.length === STEPS / 10 && a.every((s, i) => s === b[i]), `${a.length} snapshots`);
  check('the recorder sampled all the while', r2.finish().runs[0].samples.length === Math.ceil(STEPS / 6) * 7);
}
{
  const g = createGame(buildLevel('one'));
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  r.begin(g, 0);
  step(g, { jet: true }, zero, zero, T.step);
  g.events.push({ type: 'x', id: 'a', speed: 2.4 });
  const controls = Object.freeze({ left: true, jet: true });
  let threw = null;
  try {
    r.sample(g, controls);
    g.events = Object.freeze(g.events.map((e) => Object.freeze({ ...e })));
    r.sample(g, controls);
    Object.freeze(g.player);
    g.parts.forEach(Object.freeze);
    r.sample(g, controls);
  } catch (e) {
    threw = e;
  }
  check('a frozen controls object, events, player and parts do not throw', threw === null, threw?.message);
}

// Runs.
{
  const g = createGame(buildLevel('one'));
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  r.begin(g, 10);
  step(g, {}, zero, zero, T.step);
  r.sample(g, {});
  r.begin(g, 20);
  step(g, {}, zero, zero, T.step);
  r.sample(g, {});
  step(g, {}, zero, zero, T.step);
  r.sample(g, {});
  r.mark('pause', 25);
  const open = r.finish();
  check('begin with a run open ends it as a restart', open.runs[0].end?.by === 'restart' && open.runs[0].end.step === 1 && open.runs[0].end.wall === 20);
  check('finish with a run open gives that run without an end', open.runs.length === 2 && open.runs[1].end === undefined && open.runs[1].at === 20);
  check('mark is [steps taken, wall, what]', same(open.runs[1].marks, [[2, 25, 'pause']]));
  const len = open.runs[1].samples.length;
  step(g, {}, zero, zero, T.step);
  for (let i = 0; i < 6; i++) r.sample(g, {});
  const second = r.finish();
  check('two finishes a step apart are both whole, the first unchanged by the second', open.runs[1].samples.length === len && second.runs[1].samples.length > len && open.runs[1].end === undefined);
  r.end('menu', 30);
  check('end puts { step, wall, by } in the run and closes it', same(r.finish().runs[1].end, { step: 8, wall: 30, by: 'menu' }));
  const before = JSON.stringify(r.finish());
  r.end('win', 40);
  r.mark('resume', 40);
  r.sample(g, {});
  check('with no run open, end, mark and sample keep nothing', JSON.stringify(r.finish()) === before);
  r.begin(g, 50);
  r.end('level', 60);
  check('a run in which no step was sampled is dropped', r.finish().runs.length === 2);
  r.begin(g, 70);
  r.begin(g, 80);
  check('a run with no step is dropped when another begins', r.finish().runs.length === 2);
}
{
  const g = createGame(buildLevel('one'));
  const v = g.parts.find((p) => p.kind === 'valve');
  v.out = 0.5;
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  r.begin(g, 0);
  step(g, {}, zero, zero, T.step);
  r.sample(g, {});
  check('begin writes every part whose out is not 0 as [0, id, out]', same(r.finish().runs[0].outs.filter((o) => o[1] === v.id), [[0, v.id, 0.5]]) && r.finish().runs[0].outs.every((o) => o[0] === 0 && o[2] !== 0));
}
{
  // A made-up part that eases to 0.99 a hundredth a step and stops there: where it rests is written.
  const level = buildLevel('one');
  const part = { id: 'easing', out: 0 };
  const g = { level, size: level.size, parts: [part], player: { x: 10, y: 10, fuel: 1, wet: 0, facing: 1 }, events: [] };
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  r.begin(g, 0);
  for (let n = 0; n < 140; n++) {
    part.out = Math.min(0.99, part.out + 0.01);
    r.sample(g, {});
  }
  const outs = r.finish().runs[0].outs;
  check('a part that eases to rest between two steps of outStep is written where it rests, once it has stood `rest` steps', outs.at(-1)?.[2] === 0.99 && outs.at(-1)?.[0] === 99 + RECORD.rest, JSON.stringify(outs.at(-1)));
  check('and is written no more once it is at rest', outs.length <= 34, `${outs.length} entries`);
}
{
  // A reading from the liquid: it comes every third step, stands between, and slops a few thousandths about a level. Ten minutes of it is a few entries,
  // not one for each reading (a session was full in five minutes of play so, the user's of 2026-12-06).
  const level = buildLevel('one');
  const part = { id: 'slopping', out: 0.13 };
  const g = { level, size: level.size, parts: [part], player: { x: 10, y: 10, fuel: 1, wet: 0, facing: 1 }, events: [] };
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  r.begin(g, 0);
  for (let n = 0; n < 36000; n++) {
    if (n % 3 === 0) part.out = 0.13 + 0.008 * Math.sin(n * 0.7);
    r.sample(g, {});
  }
  const outs = r.finish().runs[0].outs;
  check('a reading that slops under outStep, standing between its deliveries, is not written at each delivery', outs.length <= 4, `${outs.length} entries in ten minutes`);
}

// Bounded: each limit stops it, says full, ends the open run by full, and nothing grows after.
{
  const stepsOn = (r, g, input, n) => {
    for (let i = 0; i < n; i++) {
      step(g, input(i), zero, zero, T.step);
      r.sample(g, input(i));
    }
  };
  const bounded = (name, limits, drive, size) => {
    const g = createGame(buildLevel('one'));
    const r = createRecording({ id: ID, began: 0, facts: FACTS, limits });
    r.begin(g, 0);
    drive(r, g, 400);
    const a = r.finish();
    drive(r, g, 400);
    const b = r.finish();
    check(`bounded: ${name} stops at the limit, says full and ends the run by full`, a.full === true && r.full === true && a.runs.length === 1 && a.runs[0].end?.by === 'full' && size(a) <= 20);
    check(`bounded: nothing grows after ${name} is full`, same(a, b));
  };
  const wiggle = (i) => (i % 2 ? { left: true } : {});
  bounded('samples', { samples: 20 }, (r, g, n) => stepsOn(r, g, () => ({}), n), (f) => f.runs[0].samples.length / 7);
  bounded('events', { events: 3 }, (r, g, n) => stepsOn(r, g, (i) => (i % 40 < 20 ? { jet: true } : {}), n), (f) => f.runs[0].events.length);
  bounded('held', { held: 4 }, (r, g, n) => stepsOn(r, g, wiggle, n), (f) => f.runs[0].held.length);
  bounded(
    'outs',
    { outs: 4 },
    (r, g, n) => {
      const v = g.parts.find((p) => p.kind === 'valve');
      for (let i = 0; i < n; i++) {
        step(g, {}, zero, zero, T.step);
        v.out = (i % 2) * 0.5;
        r.sample(g, {});
      }
    },
    (f) => f.runs[0].outs.length,
  );
  bounded(
    'marks',
    { marks: 3 },
    (r, g, n) => {
      stepsOn(r, g, () => ({}), 3);
      for (let i = 0; i < n; i++) r.mark('pause', i);
    },
    (f) => f.runs[0].marks.length,
  );
  {
    const g = createGame(buildLevel('one'));
    const r = createRecording({ id: ID, began: 0, facts: FACTS, limits: { runs: 3 } });
    const go = () => {
      for (let i = 0; i < 5; i++) {
        r.begin(g, i);
        stepsOn(r, g, () => ({}), 2);
      }
    };
    go();
    const a = r.finish();
    go();
    const b = r.finish();
    check('bounded: runs stops at the limit, says full and keeps no more', a.full === true && a.runs.length === 3 && a.runs.at(-1).end?.by === 'restart' && same(a, b));
  }
}

// Rubbish is refused by name.
{
  const good = () => JSON.parse(JSON.stringify(wire));
  const bad = (name, change, word) => {
    const raw = good();
    change(raw);
    const got = cleanRecording(raw);
    check(`refused: ${name}`, typeof got.refused === 'string' && word.test(got.refused) && !got.recording, got.refused ?? 'not refused');
  };
  bad('an empty object', (r) => Object.keys(r).forEach((k) => delete r[k]), /version/);
  check('refused: null and a string are not objects', /object/.test(cleanRecording(null).refused ?? '') && /object/.test(cleanRecording('x').refused ?? ''));
  bad('a version it does not know', (r) => (r.v = 2), /version 2/);
  bad('an id that is no session id', (r) => (r.id = '../etc/passwd'), /\bid\b/);
  bad('a began that is not finite', (r) => (r.began = Infinity), /began/);
  bad('a step of zero', (r) => (r.step = 0), /step/);
  bad('facts that are not an object', (r) => (r.facts = 'x'), /facts/);
  bad('an input that is not known', (r) => (r.facts.input = 'mind'), /input/);
  bad('a liquid that is not known', (r) => (r.facts.liquid = 'wet'), /liquid/);
  // The WebGL2 liquid's name (plans/webgl.md) is one of the four a recording may say, with no new version: every older recording still reads.
  for (const liquid of ['gpu', 'soft', 'dry', 'gl']) {
    const raw = good();
    raw.facts.liquid = liquid;
    const got = cleanRecording(raw);
    check(`kept: a recording whose liquid is ${liquid}`, !got.refused && got.recording?.facts.liquid === liquid, got.refused ?? '');
  }
  bad('a view that is not whole numbers', (r) => (r.facts.view = [1.5, 720]), /view/);
  bad('a quality of 3', (r) => (r.facts.quality = 3), /quality/);
  bad('runs too long', (r) => (r.runs = Array.from({ length: RECORD.runs + 1 }, () => r.runs[0])), /runs.*limit/);
  bad('a level that is no level id', (r) => (r.runs[0].level = '../x'), /run 1: .*level/);
  bad('a shape that is not whole', (r) => (r.runs[0].shape = 1.5), /run 1: .*shape/);
  bad('a sample string of length 8', (r) => (r.runs[0].samples += 'A'), /run 1: .*samples/);
  bad('a character outside the alphabet', (r) => (r.runs[0].samples = '!' + r.runs[0].samples.slice(1)), /run 1: .*character/);
  bad('an x beyond the level', (r) => (r.runs[0].samples = '_' + '_' + '_' + 'A' + r.runs[0].samples.slice(4)), /run 1: .*outside the level/);
  bad('a held entry with bits over 63', (r) => (r.runs[0].held[0] = [1, 64]), /run 1: .*held/);
  bad('an event with an object for a field', (r) => (r.runs[0].events[0][4] = { x: {} }), /run 1: .*event/);
  bad('an event with a type that is not a string', (r) => (r.runs[0].events[0][3] = 7), /run 1: .*event/);
  bad('an out with a value that is not finite', (r) => (r.runs[0].outs[0] = [1, 'valve', null]), /run 1: .*out/);
  bad('a mark with no what', (r) => (r.runs[0].marks = [[1, 2, 3]]), /run 1: .*mark/);
  bad('an end by boom', (r) => (r.runs[0].end.by = 'boom'), /run 1: .*end/);
  bad('a second run that is rubbish is named as run 2', (r) => r.runs.push({ ...r.runs[0], level: 'X!' }), /run 2: .*level/);
  bad('a total over the limit of samples', (r) => (r.runs = Array.from({ length: 5 }, () => ({ ...r.runs[0], samples: 'AAAAAAA'.repeat(RECORD.samples / 4) }))), /samples.*limit/);
  bad('full that is not a boolean', (r) => (r.full = 'yes'), /full/);
  {
    const raw = good();
    raw.facts.agent = 'x';
    raw.name = 'x';
    raw.runs[0].extra = 1;
    const got = cleanRecording(raw);
    check('a good recording with extra keys comes back clean without them', !!got.recording && !('name' in got.recording) && !('agent' in got.recording.facts) && !('extra' in got.recording.runs[0]) && same(got.recording, cleaned.recording));
  }
  check('a clean copy shares nothing with the raw', (() => {
    const raw = good();
    const got = cleanRecording(raw);
    raw.runs[0].held.push([1, 1]);
    raw.facts.view[0] = 9;
    return !!got.recording && got.recording.runs[0].held.length === cleaned.recording.runs[0].held.length && got.recording.facts.view[0] === 1280;
  })());
}

// The controls are the game's.
check('the controls HELD names are the controls the settings know', same([...HELD].sort(), [...CONTROLS].sort()) && HELD.length === CONTROLS.length);
check('bitsOf and heldAt are each other back, but for the spare bit', HELD.every((c) => bitsOf({ [c]: true }) === 1 << BIT[c]) && Array.from({ length: 64 }, (_, b) => b).every((b) => bitsOf(heldAt(b)) === (b & ~16)));
check('the placing control has the bit after the spare one, and the others the bits they had', same(BIT, { left: 0, right: 1, jet: 2, down: 3, place: 5 }) && bitsOf({ place: true }) === 32 && bitsOf({ left: true, right: true, jet: true, down: true }) === 15 && heldAt(32).place === true && heldAt(16).place === false);
check('a recording made before it, with the spare bit set and every sample empty of the placing control, reads as it did', same(heldAt(16 | 8 | 1), { left: true, right: false, jet: false, down: true, place: false }));
check('the bit the freeze had is spare: nothing writes it, a recording that has it set reads as if it were not', bitsOf({ left: true, down: true, freeze: true }) === 9 && same(heldAt(16), heldAt(0)) && same(heldAt(24), heldAt(8)) && !('freeze' in heldAt(24)));

// The corpus: every later version must still read version 1.
if (process.argv.includes('--write-corpus')) {
  mkdirSync(new URL('./corpus/', import.meta.url), { recursive: true });
  writeFileSync(CORPUS, JSON.stringify(shown) + '\n');
  console.log('     written to tools/watch/corpus/v1.json');
}
{
  let raw = null;
  try {
    raw = JSON.parse(readFileSync(CORPUS, 'utf8'));
  } catch {}
  const got = raw ? cleanRecording(raw) : { refused: 'the corpus file is missing or is not JSON' };
  check('the corpus, version 1, is not refused', !!got.recording, got.refused);
  const first = got.recording ? readSamples(got.recording.runs[0])[0] : null;
  const spare = got.recording?.runs[0].held.filter(([, bits]) => bits & 16) ?? [];
  check('the corpus, written with the freeze tool in the game, has its spare bit set and reads with it unused', spare.length > 0 && readSamples(got.recording.runs[0]).every((s) => !('freeze' in s.held)), `${spare.length} entries with bit 16`);
  check("the corpus's first sample is the level start", first?.x === Math.round(level.start.x) && first?.y === Math.round(level.start.y));
}

// The corpus of a session that held the placing control, which has its bit after the spare one and its sample bit under the controls':
// every later version must read it as it does, held where it was, beside the version-1 corpus that has none.
if (process.argv.includes('--write-corpus-place')) {
  writeFileSync(new URL('./corpus/v1-place.json', import.meta.url), JSON.stringify(shown) + '\n');
  console.log('     written to tools/watch/corpus/v1-place.json');
}
{
  let raw = null;
  try {
    raw = JSON.parse(readFileSync(new URL('./corpus/v1-place.json', import.meta.url), 'utf8'));
  } catch {}
  const got = raw ? cleanRecording(raw) : { refused: 'the corpus file is missing or is not JSON' };
  check('the corpus that held the placing control is not refused', !!got.recording, got.refused);
  const read = got.recording ? readSamples(got.recording.runs[0]) : [];
  check('its samples read back with the placing control held on thirty steps, in the bit under the controls', read.some((s) => s.held.place) && read.filter((s) => s.held.place).length >= 4, `${read.filter((s) => s.held.place).length} samples hold it`);
  check('and its held list has the placing control\'s own bit, 32, and every other control read as it was', !!got.recording && got.recording.runs[0].held.some(([, bits]) => bits & 32) && read.some((s) => s.held.down && s.held.place));
}

// The corpus of a level of another size (tools/tall.mjs --write-corpus): a run of a level taller than it is wide says `tall: true`
// and keeps y in eleven bits, and every later version must still read it as it did, beside the version-1 corpus that has no such run.
{
  let raw = null;
  try {
    raw = JSON.parse(readFileSync(new URL('./corpus/v1-tall.json', import.meta.url), 'utf8'));
  } catch {}
  const got = raw ? cleanRecording(raw) : { refused: 'the corpus file is missing or is not JSON' };
  check('the tall corpus is not refused, and its run says it is of a tall level', !!got.recording && got.recording.runs[0].tall === true, got.refused);
  const read = got.recording ? readSamples(got.recording.runs[0]) : [];
  check('its samples read back past 1,023 pixels down, from the ledge it began on', read.length === 117 && read[0].x === 240 && read[0].y === 160 && Math.max(...read.map((s) => s.y)) === 1412, `${read.length} samples, the first at ${read[0]?.x}, ${read[0]?.y}, the deepest at ${Math.max(...read.map((s) => s.y))}`);
  const wide = got.recording ? cleanRecording({ ...raw, runs: [{ ...raw.runs[0], level: 'one' }] }) : { refused: 'none' };
  check('and held to a wide level\'s size it is refused by name, as is a run that says `tall` of anything but true', /outside the level/.test(wide.refused ?? '') && /its tall is not true/.test(cleanRecording({ ...raw, runs: [{ ...raw.runs[0], tall: 1 }] }).refused ?? ''), wide.refused);
}

// Its size: a played minute, in bytes, printed and not held to.
{
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  let n = 0;
  while (n < 3600) {
    const g = createGame(buildLevel('one'));
    r.begin(g, n);
    play((game, input) => {
      if (n++ < 3600) r.sample(game, input);
    }, g);
  }
  r.end('menu', 60000);
  console.log(`     a played minute (${n} steps, ${r.finish().runs.length} runs): ${JSON.stringify(r.finish()).length} bytes a minute`);
}

// The report: each thing a player can be stuck on, made up and held to by name, place, stage and count.
const part = (level, id) => level.parts.find((p) => p.id === id);
const L1 = levelFor('one');
const V2 = part(L1, 'valve2');
// A made-up recording as the server would have read it, analysed, and said.
const rep = async (m, opts) => {
  const got = loadRecording(m.json());
  const per = await analyse(got.recording, opts);
  return { recording: got.recording, per, text: say(got.recording, per), runs: per.flatMap((l) => l.runs) };
};
const kind = (r, k, run = 0) => r.runs[run].found.filter((f) => f.kind === k);
const gate = (m) => m.work('valve1').work('bucket'); // into "gate open"
const J = (v) => JSON.stringify(v);
const within = (v, to, by) => Math.abs(v - to) <= by;

// Stood.
{
  const r = await rep(gate(made('one')).at(V2.x, V2.y).stand(20).end('restart'));
  const f = kind(r, 'stood');
  check('stood: 20 s by valve2 in "gate open" is one finding, at its place, in its stage, for its seconds', f.length === 1 && f[0].stage === 'gate open' && f[0].x === V2.x && f[0].y === V2.y && within(f[0].seconds, 20, 0.5) && f[0].visits === 1, J(f));
  check('stood: the words name the stage, the place, the pixels and the time', /Where the time went in "gate open"/.test(r.text) && /Stood within 3 tiles of \(504, 280\), by valve2, for 0:20\./.test(r.text), r.text);
  const two = await rep(gate(made('one')).at(V2.x, V2.y).stand(10).at(V2.x + 90, V2.y).stand(1).at(V2.x + 4, V2.y + 2).stand(10).end('restart'));
  const t = kind(two, 'stood');
  check('stood: two stays at one place in one stage are one finding, their seconds added and the visits counted', t.length === 1 && t[0].visits === 2 && within(t[0].seconds, 20, 0.5), J(t));
  check('stood: the words say the visits', /for 0:20 in 2 visits\./.test(two.text), two.text);
  const short = await rep(gate(made('one')).at(V2.x, V2.y).stand(6).end('restart'));
  check('stood: six seconds is under stayFor and is not one', kind(short, 'stood').length === 0 && WATCH.stayFor === 8);
}

// Circled.
{
  const r = await rep(gate(made('one')).at(V2.x - 60, V2.y + 20).circle(30, 15, 5).end('restart'));
  const f = kind(r, 'circled');
  check('circled: five laps in 15 s is one finding in "gate open", with the seconds and how far it went', f.length === 1 && f[0].stage === 'gate open' && within(f[0].seconds, 15, 0.5) && f[0].travelled >= WATCH.roamFar, J(f));
  check('circled: and is no stay', kind(r, 'stood').length === 0);
  check('circled: the words name the stage, the place, the time and the tiles gone', /Where the time went in "gate open"/.test(r.text) && /Went round and round within 10 tiles of \(\d+, \d+\)[^.]* for 0:15, travelling \d+ tiles\./.test(r.text), r.text);
}

// The same control pressed again and again at one place.
{
  const r = await rep(made('one').press('down', 6).end('restart'));
  const f = kind(r, 'pressed');
  check('pressed: down six times at one place is one finding, in "start", at the place, six', f.length === 1 && f[0].control === 'down' && f[0].count === 6 && f[0].stage === 'start' && f[0].x === 196 && f[0].y === 338, J(f));
  check('pressed: the words name the control, the count, the stage and the place', /Where the time went in "start"/.test(r.text) && /Pressed DOWN 6 times within 2 tiles of \(196, 338\)/.test(r.text), r.text);
  const six = await rep(made('one').press('jet', 6).end('restart'));
  check('pressed: the jet six times is not said (it takes more)', kind(six, 'pressed').length === 0 && WATCH.againJet > 6);
  const nine = await rep(made('one').press('jet', 9).end('restart'));
  const n = kind(nine, 'pressed');
  check('pressed: the jet nine times is said, nine', n.length === 1 && n[0].control === 'jet' && n[0].count === 9, J(n));
  check('pressed: the words say JET 9 times', /Pressed JET 9 times/.test(nine.text), nine.text);
  const apart = await rep(made('one').press('down', 3).at(300, 338).press('down', 3).end('restart'));
  check('pressed: presses more than pressNear apart are two groups, neither enough', kind(apart, 'pressed').length === 0);
  {
    // Found in a stage the run neither ended in nor was long in: it is said all the same.
    const early = await rep(made('one').press('down', 6).work('valve1').work('bucket').at(500, 300).stand(2).end('restart'));
    check('a finding in a stage that was not long and not the last is still said, under its stage', kind(early, 'pressed').length === 1 && /Also in "start":\n  - Pressed DOWN 6 times/.test(early.text) && !/Nothing stood out/.test(early.text), early.text);
  }
  const paced = await rep(made('one').press('left', 10).press('right', 10).end('restart'));
  check('pressed: left and right ten times each at one place are a player walking, and are not said', kind(paced, 'pressed').length === 0 && !/Pressed (LEFT|RIGHT)/.test(paced.text), J(kind(paced, 'pressed')));
}

// The tank run dry again and again.
{
  const r = await rep(made('one').say({ type: 'fuelOut' }, 5, 90).end('restart'));
  const f = kind(r, 'dry');
  check('dry: fuelOut five times at one place is one finding, in "start", at the place, five', f.length === 1 && f[0].count === 5 && f[0].stage === 'start' && f[0].x === 196 && f[0].y === 338, J(f));
  check('dry: the words say the count, the stage and the place', /Where the time went in "start"/.test(r.text) && /Ran out of fuel 5 times within 4 tiles of \(196, 338\)/.test(r.text), r.text);
  const few = await rep(made('one').say({ type: 'fuelOut' }, 3, 90).end('restart'));
  check('dry: three is not said', kind(few, 'dry').length === 0);
  // The game says the tank is dry again for as long as the button is held on it: one occasion.
  const held = await rep(made('one').say({ type: 'fuelOut' }, 12, 8).end('restart'));
  check('dry: twelve said within a second of each other are one dry tank, and are not said', kind(held, 'dry').length === 0, J(kind(held, 'dry')));
  let stutter = made('one');
  for (let i = 0; i < 5; i++) stutter = stutter.say({ type: 'fuelOut' }, 3, 8).stand(2);
  const five = kind(await rep(stutter.end('restart')), 'dry');
  check('dry: five dry tanks each said three times over are five', five.length === 1 && five[0].count === 5, J(five));
}

// A fall caught a pixel over the ground by the last of the tank is still that fall.
{
  let m = made('one');
  for (let i = 0; i < 5; i++) m = m.at(300, 200).fall(300, 260, 0.5, { caught: true }).stand(1);
  const f = kind(await rep(m.end('restart')), 'fell');
  check('fell: five falls each caught by the jet a pixel over the ground are the same fall five times', f.length === 1 && f[0].count === 5 && f[0].x === 300 && f[0].y === 200, J(f));
}

// The same fall again and again.
{
  const m = made('one');
  for (let i = 0; i < 5; i++) m.at(300, 200).stand(1).fall(300, 260, 1);
  const r = await rep(m.end('restart'));
  const f = kind(r, 'fell');
  check('fell: the same fall five times is one finding, in "start", from and to, five', f.length === 1 && f[0].count === 5 && f[0].stage === 'start' && f[0].x === 300 && f[0].y === 200 && f[0].toX === 300 && f[0].toY === 260, J(f));
  check('fell: the words say from, to and the count', /Fell from \(300, 200\) to \(300, 260\) 5 times\./.test(r.text), r.text);
  const m2 = made('one');
  for (let i = 0; i < 5; i++) m2.at(300, 200).stand(1).fall(300, 220, 1);
  check('fell: a drop of 20 pixels is a step down and not a fall', kind(await rep(m2.end('restart')), 'fell').length === 0);
  const m3 = made('one');
  for (let i = 0; i < 5; i++) m3.at(300 + i * 100, 200).stand(1).fall(300 + i * 100, 260, 1);
  check('fell: five falls in five places are five falls of one', kind(await rep(m3.end('restart')), 'fell').length === 0);
}

// A lever visited and a lever thrown again and again, on level five.
{
  const L5 = levelFor('five');
  const B = createGame(L5).parts.find((p) => p.id === 'lever1').box;
  const m = made('five').at(B.x - 60, B.y).stand(1);
  for (let i = 0; i < 5; i++) m.walkTo(B.x + 3, B.y, 2).walkTo(B.x - 60, B.y, 2);
  const r = await rep(m.end('restart'));
  const f = kind(r, 'visited');
  check('visited: lever1 come to five times with nothing changed is one finding, in "start", five', f.length === 1 && f[0].id === 'lever1' && f[0].count === 5 && f[0].stage === 'start', J(f));
  check('visited: the words say the part, the count and the stage', /Where the time went in "start"/.test(r.text) && /Came to lever1 5 times and it did not change\./.test(r.text), r.text);
  const worked = made('five').at(B.x - 60, B.y).stand(1);
  for (let i = 0; i < 5; i++) worked.walkTo(B.x + 3, B.y, 2).work('lever1', i % 2).walkTo(B.x - 60, B.y, 2);
  check('visited: visits on which the part worked are not counted', kind(await rep(worked.end('restart')), 'visited').length === 0);
  const t = await rep(made('five').say({ type: 'lever', id: 'lever1', on: 1 }, 5).end('restart'));
  const th = kind(t, 'thrown');
  check('thrown: lever1 said "lever" five times is one finding, in "start", five', th.length === 1 && th[0].id === 'lever1' && th[0].type === 'lever' && th[0].count === 5 && th[0].stage === 'start', J(th));
  check('thrown: the words say the part, the event and the count', /lever1 said "lever" 5 times/.test(t.text), t.text);
}

// A part passed three times and then worked.
{
  const near = [V2.x - 30, V2.y];
  const far = [V2.x - 300, V2.y];
  const m = gate(made('one'));
  for (let i = 0; i < 3; i++) m.at(...far).stand(10).at(...near).stand(3);
  m.at(...far).stand(10).at(V2.x, V2.y).stand(2).work('valve2').stand(2).end('restart');
  const r = await rep(m);
  const f = kind(r, 'passed');
  check('passed: valve2 passed three times before it was worked is one finding, in "gate open", three, first and worked in seconds', f.length === 1 && f[0].id === 'valve2' && f[0].stage === 'gate open' && f[0].passes === 3 && within(f[0].first, 10, 0.3) && within(f[0].worked, 51, 0.3), J(f));
  check('passed: the words say the part, three times, first and worked', /Passed within 5 tiles of valve2 3 times before working it: first at 0:10, worked at 0:51\./.test(r.text), r.text);
  const once = gate(made('one'));
  once.at(...far).stand(5).at(...near).stand(3).at(...far).stand(5).at(V2.x, V2.y).stand(2).work('valve2').end('restart');
  check('passed: one pass soon worked is not said', kind(await rep(once), 'passed').length === 0);
  const late = gate(made('one'));
  late.at(...near).stand(3).at(...far).stand(25).at(V2.x, V2.y).stand(2).work('valve2').end('restart');
  const l = kind(await rep(late), 'passed');
  check('passed: one pass and a gap of passGap before it was worked is said, once', l.length === 1 && l[0].passes === 1 && l[0].worked - l[0].first >= WATCH.passGap, J(l));
  const never = gate(made('one'));
  never.at(...near).stand(3).end('restart');
  const nv = kind(await rep(never), 'passed');
  check('passed: one pass and never worked is said, with worked null', nv.length === 1 && nv[0].passes === 1 && nv[0].worked === null, J(nv));
  check('passed: the words say never worked', /and never worked it/.test((await rep(never)).text));
}

// Never coming to a stage, and what the stage the run ended in reaches that was never seen.
{
  const r = await rep(gate(made('one')).stand(5).end('restart'));
  const st = r.runs[0].stages.find((e) => e.name === 'well full');
  check('never come to: the third stage has no from and no time', st.from === null && st.to === null && st.seconds === 0 && !st.passed && !st.guessed);
  check('never come to: the words name it with the stages after it', /"well full", "door open, pit dry" and "pit flooded, shaft dry": never come to\./.test(r.text), r.text);
  const u = kind(r, 'unseen');
  check('unseen: valve2, reached by "gate open", never come near, is one finding in the stage the run ended in', u.length === 1 && u[0].what === 'valve2' && u[0].stage === 'gate open', J(u));
  check('unseen: the words say it', /Never came within 5 tiles of valve2, which this stage reaches\./.test(r.text), r.text);
  const wf = gate(made('one')).work('valve2').work('well').stand(5).end('restart');
  const p = await rep(wf);
  const names = kind(p, 'unseen').map((f) => f.what).sort();
  check('unseen: a place is named by what it says, and a part by its id', J(names) === J(['up to the door', 'valve3']) && kind(p, 'unseen').every((f) => f.stage === 'well full'), J(names));
  check('unseen: the words quote a place and not a part', /Never came within 5 tiles of "up to the door"/.test(p.text) && /Never came within 5 tiles of valve3,/.test(p.text), p.text);
  const won = gate(made('one')).stand(5).end('win');
  check('unseen: a run that was won says none', kind(await rep(won), 'unseen').length === 0);
  const seen = gate(made('one')).at(V2.x, V2.y).stand(5).end('restart');
  check('unseen: a part the player came near is not unseen', kind(await rep(seen), 'unseen').length === 0);
}

// How a run ended: a restart, a quit to the menu, a win, and the page closed.
{
  const m = made('one').stand(2).end('restart').again().stand(8).end('menu').again().stand(2).end('win').again().stand(2);
  const r = await rep(m);
  const by = r.runs.map((x) => x.found.find((f) => f.kind === 'ended').by);
  check('ended: restart, menu, win and left, one for every run, each with the place', J(by) === J(['restart', 'menu', 'win', 'left']) && r.runs.every((x) => x.found.find((f) => f.kind === 'ended').x === 196), J(by));
  check('ended: the words say each', /Run 1 of 4, 0:02, ended by a restart in "start"/.test(r.text) && /Run 2 of 4, 0:08, ended by a quit to the menu in "start"/.test(r.text) && /Run 3 of 4, 0:02, ended by a win\./.test(r.text) && /Run 4 of 4, 0:02, had no end recorded/.test(r.text), r.text);
  check('ended: with more than three runs the last and the longest are in full and the rest are a line each', (r.text.match(/^ {2}start {2,}0:0\d/gm) ?? []).length === 2, r.text);
}

// A stage that took too long against bronze.
{
  const r = await rep(gate(made('one')).stand(80).end('restart'));
  const f = kind(r, 'long');
  check('long: 80 s of "gate open" against a bronze of 180 over five stages is long, with its share', f.length === 1 && f[0].stage === 'gate open' && within(f[0].seconds, 80, 0.5) && within(f[0].share, 80 / 180, 0.01), J(f));
  check('long: the words mark the row LONG', /gate open +1:20 +#{5} +LONG/.test(r.text), r.text);
  check('long: 60 s is under twice an even share (72 s) and is not', kind(await rep(gate(made('one')).stand(60).end('restart')), 'long').length === 0 && WATCH.long === 2);
}

// The stage rule.
{
  const r = await rep(gate(made('one')).stand(3).work('bucket', 0).stand(3).end('menu'));
  const g = r.runs[0].stages.find((e) => e.name === 'gate open');
  check('stage: a part that drops back (the bucket) does not leave the stage', g.from !== null && !g.passed && within(g.seconds, 6, 0.3) && r.runs[0].stages.stageAt(r.runs[0].read.steps) === 'gate open', J(g));
  const skip = await rep(gate(made('one')).stand(2).work('valve3').work('wheel').stand(2).end('menu'));
  const s = skip.runs[0].stages;
  const w = s.find((e) => e.name === 'well full');
  const d = s.find((e) => e.name === 'door open, pit dry');
  check('stage: one that a later is come to before is passed, at that step, with no time', w.passed === true && w.from === w.to && w.from === d.from && w.seconds === 0 && !d.passed, J([w, d]));
  check('stage: the words say it was passed over', /well full +0:00 +passed over/.test(skip.text), skip.text);
  const asideTaken = made('one');
  for (const id of ['valve1', 'bucket', 'valve2', 'well', 'valve3', 'wheel', 'pit']) asideTaken.work(id).stand(1);
  asideTaken.work('valve5').work('raft').stand(1).end('menu');
  const at = await rep(asideTaken);
  const a = at.runs[0].stages.find((e) => e.name === 'shaft flooded');
  check('aside: taken once its parts are worked, in the main stage it was in, with no time of its own', a.aside && a.from !== null && a.seconds === 0 && a.during === 'pit flooded, shaft dry', J(a));
  check('aside: the words say when and where', /Detours: "shaft flooded" taken at 0:0\d, in "pit flooded, shaft dry"\./.test(at.text), at.text);
  check('aside: not taken is said so', /Detours: "shaft flooded" not taken\./.test(r.text), r.text);
  const wall = at.runs[0].stages.find((e) => e.name === 'pit flooded, shaft dry');
  check('aside: a detour takes nothing from the main line', wall.to === at.runs[0].read.steps && wall.seconds > 0);
}

// A stage told by where it begins, and stages that cannot be told apart.
{
  const r = await rep(made('four').stand(5).at(112, 212).stand(5).at(288, 178).stand(4).end('menu'));
  const s = r.runs[0].stages;
  const dive = s.find((e) => e.name === 'the first dive');
  const plug = s.find((e) => e.name === 'the plug');
  check('from: "the first dive" is come to when the player is first near its from, and "the plug" after it', dive.from !== null && !dive.guessed && within(dive.from * (1 / 60), 5, 0.3) && plug.from > dive.from && within(plug.from / 60, 10, 0.4), J([dive, plug]));
  check('from: "start" took the time to it', within(s[0].seconds, 5, 0.3));
  check('from: the words give the stages and the ones never come to', /the first dive +0:05/.test(r.text) && /the plug +0:04/.test(r.text) && /"the basin drained, the door open"[^\n]*never come to/.test(r.text), r.text);
  // "Guessed": a stage that adds nothing a recording can read and begins nowhere of its own is not told
  // apart from the one before it. The real levels have none now (Floodgate's was worked by a tool of the player's, which
  // a recording cannot read, and a lever fills its shaft instead), so the rule is held on level three
  // made up with one more stage, worked by a wall lamp, which has no reading.
  const base = EVERY.find((l) => l.id === 'three');
  EVERY.push({
    id: 'three-lit',
    name: 'Floodgate, with a lamp',
    build() {
      const l = base.build();
      const at = l.stages.findIndex((st) => st.name === 'the fountain running');
      l.stages.splice(at + 1, 0, { name: 'the lamp lit', holds: l.stages[at].holds, worked: [...l.stages[at].worked, 'lamp1'], reach: [], not: [] });
      return l;
    },
  });
  const three = await rep(made('three-lit').stand(5).work('lever0').work('column').stand(5).work('lever1').work('fountain').stand(3).work('lever2').work('wheel').stand(3).end('menu'));
  EVERY.pop();
  const ts = three.runs[0].stages;
  const along = ts.find((e) => e.name === 'the shaft full');
  const fountain = ts.find((e) => e.name === 'the fountain running');
  const lit = ts.find((e) => e.name === 'the lamp lit');
  check('guessed: on level three made up with a stage that works only a lamp, it adds nothing a recording can read: guessed, no time, at the stage before', lit.guessed === true && lit.seconds === 0 && lit.from === fountain.from && fountain.seconds > 0 && along.seconds > 0, J([along, fountain, lit]));
  check('guessed: the words name the two together', /"the fountain running" and "the lamp lit" are not told apart/.test(three.text) && /the fountain running and the lamp lit +0:0\d/.test(three.text), three.text);
}

// A jump is a tool's doing, and is counted in nothing.
{
  const m = gate(made('one'));
  for (let i = 0; i < 20; i++) m.at(300, 200).stand(1).at(360, 200).stand(1);
  const r = await rep(m.end('restart'));
  const bad = r.runs[0].found.filter((f) => ['circled', 'stood', 'fell', 'pressed'].includes(f.kind));
  check('jump: a player put 60 pixels away and back for 40 s is not circling or standing', bad.length === 0, J(bad));
  const walk = gate(made('one')).at(300, 200).circle(30, 15, 5).at(300, 200).circle(30, 15, 5).end('restart');
  check('jump: and without the jump the same time of circling is', kind(await rep(walk), 'circled').length >= 1);
}

// The level changed since, a level that is not there, a session cut short, and the speed it ran at.
{
  const raw = gate(made('one')).stand(3).end('menu').recording();
  raw.runs[0].shape = (raw.runs[0].shape + 1) % 4294967296;
  const text = JSON.stringify(raw);
  const got = loadRecording(text);
  const per = await analyse(got.recording);
  check('changed: a run whose shape is not the level today is marked', per[0].runs[0].read.changed === true && /The level has changed since this run was recorded, so the places in it may be wrong\./.test(say(got.recording, per)));
  const fresh = await rep(gate(made('one')).stand(3).end('menu'));
  check('changed: a run of the level as it is today is not', fresh.runs[0].read.changed === false && !/has changed since/.test(fresh.text));
  const gone = gate(made('one')).stand(3).end('menu').recording();
  gone.runs[0].level = 'nowhere';
  const g = loadRecording(JSON.stringify(gone));
  let said = '';
  let threw = null;
  try {
    said = say(g.recording, await analyse(g.recording));
  } catch (e) {
    threw = e;
  }
  check('unknown level: one the game does not have is named and skipped, and nothing throws', threw === null && /Level "nowhere" is not one this game has \(1 run\): skipped\./.test(said), threw?.message ?? said);
  const cut = made('one').stand(3).end('menu').recording();
  cut.full = true;
  const c = loadRecording(JSON.stringify(cut));
  check('full: a session cut short says so', /The session was cut short/.test(say(c.recording, await analyse(c.recording))));
  const slow = await rep(made('one', { speed: 0.5 }).stand(10).end('menu'));
  check('speed: a game that ran at half speed says 50%', /The game ran at 50% of full speed\./.test(slow.text), slow.text);
  const paused = await rep(made('one').stand(5).pause(30).stand(5).end('menu'));
  check('speed: time paused is not time the game was slow', !/ran at/.test(paused.text), paused.text);
}

// A session with none of it.
{
  const m = made('one');
  m.walkTo(272, 296, 5).work('valve1').work('bucket').walkTo(504, 280, 12).work('valve2').work('well');
  m.walkTo(760, 152, 14).work('valve3').work('wheel').work('pit').walkTo(1000, 200, 12).walkTo(1328, 192, 12).work('exit').end('win');
  const r = await rep(m);
  const bad = r.runs[0].found.filter((f) => f.kind !== 'ended');
  check('brisk: a run through the level with nothing tried again has no finding but how it ended', bad.length === 0, J(bad));
  check('brisk: every stage was come to, in order, and the level is cleared', r.runs[0].stages.filter((e) => !e.aside).every((e, i, all) => e.from !== null && (i === 0 || e.from >= all[i - 1].from)) && /Cleared in 1 of 1 run, the best/.test(r.text), r.text);
  check('brisk: the report says nothing stood out', /Nothing stood out: no stage was long, and nothing was tried again and again\./.test(r.text), r.text);
  const stuck = await rep(gate(made('one')).at(V2.x, V2.y).stand(20).end('restart'));
  check('brisk: a stuck one does not say it', !/Nothing stood out/.test(stuck.text));
}

// The pieces under the report.
{
  const m = gate(made('one')).at(V2.x, V2.y).stand(2).press('down', 3).say({ type: 'valve', id: 'valve2', index: 1 }).work('valve2').end('menu');
  const got = loadRecording(m.json());
  const run = got.recording.runs[0];
  const read = readRun(run, L1, got.recording.step);
  check('readRun: each sample has its seconds, a sixtieth a step', read.samples.length > 10 && read.samples.every((s) => within(s.t, s.step / 60, 1e-9)) && read.dt === 1 / 60);
  const dn = read.presses.filter((p) => p.control === 'down');
  check('readRun: a press is each rising edge, at the sample at or before it', dn.length === 3 && dn.every((p) => { const s = read.samples.filter((x) => x.step <= p.step).at(-1); return p.x === s.x && p.y === s.y; }), J(dn));
  const ev = read.events.find((e) => e.type === 'valve');
  check('readRun: an event has its step, seconds, the player\'s place and its fields', ev?.id === 'valve2' && ev.index === 1 && ev.x === V2.x && ev.y === V2.y && within(ev.t, ev.step / 60, 1e-9), J(ev));
  check('readRun: the run says its steps, seconds, end and whether the level has changed', read.steps === run.end.step && within(read.seconds, read.steps / 60, 1e-9) && read.end.by === 'menu' && read.changed === false);
  const o = outsAt(read);
  const step = read.outs.find((x) => x.id === 'valve2').step;
  check('outsAt: every part is at 0 before its first entry and where it was written after', o.at(step - 1).get('valve2') === 0 && o.at(step).get('valve2') === 1 && o.steps.includes(step) && o.steps.every((s, i) => i === 0 || s > o.steps[i - 1]));
  check('loadRecording: not JSON is a refusal, so is rubbish, and a clean recording is not', /not JSON/.test(loadRecording('{{').refused ?? '') && !!loadRecording('{"v":2}').refused && !!got.recording);
  for (const l of EVERY) {
    const level = levelFor(l.id);
    const rec = made(l.id).stand(0.2).recording();
    check(`shape: a fresh recording of level "${l.id}" has the shape the report computes`, rec.runs[0].shape === shapeNow(level));
    const line = await lineOf(l.id);
    check(`lineOf: level "${l.id}" has a line, whose first stage is the level's first`, line.length > 0 && line[0].name === level.stages[0].name && line.every((x) => x.def === level.stages.find((s) => s.name === x.name)), `${line.length} stages`);
  }
  const one = (await lineOf('one')).map((l) => l.name);
  check('lineOf: level one leaves out the proof\'s what-if stages, and keeps its aside', one.length === 6 && !one.includes('the shelf with the shaft dry') && one.at(-1) === 'shaft flooded', J(one));
  const placed = [placeOf(L1, V2.x, V2.y), placeOf(L1, 0, 0)];
  const well = L1.stages.flatMap((s) => [...s.reach, ...s.not]).find((t) => t.rest && /dry well/.test(t.say)).rest;
  check('placeOf: by the part, nothing in the open, and a named place if the feet are in one', placed[0] === 'by valve2' && placed[1] === null && placeOf(L1, (well[0] + well[2]) / 2 - T.playerW / 2, well[1] + 10 - T.playerH) === 'somewhere to rest in the dry well', J(placed));
  const m3 = made('one');
  for (const by of ['restart', 'restart', 'menu']) m3.at(V2.x, V2.y).stand(1).end(by).again();
  m3.stand(1).end('menu');
  const r3 = await rep(m3);
  const a = across(r3.runs.slice(0, 3));
  check('across: where most runs ended, within near of each other, and by what', a.ended.count === 3 && a.ended.x === V2.x && a.ended.y === V2.y && a.ended.stage === 'start' && J(a.ended.bys) === J(['restart', 'restart', 'menu']) && a.cleared === 0 && a.best === null, J(a));
  check('across: the words say how many, where and by what', /Across the 4 runs: 3 of them ended within 5 tiles of \(504, 280\), by valve2, in "start" \(two by a restart and one by a quit to the menu\)\./.test(r3.text), r3.text);
}

// The corpus reads through the report.
{
  const raw = JSON.parse(readFileSync(CORPUS, 'utf8'));
  const got = cleanRecording(raw);
  let text = '';
  let threw = null;
  try {
    text = say(got.recording, await analyse(got.recording));
  } catch (e) {
    threw = e;
  }
  check('the corpus reads through readRun and the report without throwing, and says the session', threw === null && /^Session \d{4}-\d\d-\d\d \d\d:\d\d, /.test(text) && /LEVEL ONE/.test(text), threw?.stack ?? text);
}

// The picture: a level's map, its heat, its paths, its parts and its marks, drawn from made-up
// recordings and read back through the PNG encoder and an independent decoder (tools/kinds/png.js).
{
  const S = PICTURE.scale;
  const lv = levelFor('one');
  const boxes = boxesOf(lv).map((b) => b.box);
  const clear = (x, y, w, h, pad) => boxes.every((b) => x + w + pad < b.x || x - pad > b.x + b.w || y + h + pad < b.y || y - pad > b.y + b.h);
  // Not the corner the title and key take (the key is about 80 by 70 level pixels).
  const offKey = (x, y) => x >= 120 || y >= 100;
  // A block of tw by th tiles that are all one kind, clear of every part, off the key, and not
  // within 100 level pixels of any place in `taken`; its top left in level pixels.
  const blockOf = (kind, tw, th, taken = []) => {
    for (let ty = GRID_H - th - 2; ty > 2; ty--) {
      for (let tx = 2; tx < GRID_W - tw - 2; tx++) {
        let all = true;
        for (let j = -1; j <= th && all; j++) for (let i = -1; i <= tw && all; i++) if (lv.tiles[(ty + j) * GRID_W + tx + i] !== kind) all = false;
        const [x, y] = [tx * TILE, ty * TILE];
        if (all && offKey(x, y) && clear(x, y, tw * TILE, th * TILE, 24) && taken.every((t) => Math.hypot(t.x - x, t.y - y) > 140)) return { x, y };
      }
    }
    throw new Error('no such block in level one');
  };
  const air = blockOf(EMPTY, 15, 5);
  const air2 = blockOf(EMPTY, 15, 5, [air]);
  const rock = blockOf(ROCK, 5, 5, [air, air2]);
  const rgba = (p, x, y) => [...p.rgba.subarray((y * S * p.width + x * S) * 4, (y * S * p.width + x * S) * 4 + 3)];
  const is = (c, to) => c[0] === to[0] && c[1] === to[1] && c[2] === to[2];
  const draw = async (m) => {
    const r = await rep(m);
    return { r, p: drawLevel(r.per[0].level, r.per[0].runs) };
  };
  const centre = (x, y) => [Math.round(x + T.playerW / 2), Math.round(y + T.playerH / 2)];
  const cellOf = (cx, cy) => [Math.floor(cx / PICTURE.cell) * PICTURE.cell, Math.floor(cy / PICTURE.cell) * PICTURE.cell];

  // One run: stand 20 s, then walk 96 pixels right in 6 s, and a restart there.
  const ax = air.x + 8;
  const ay = air.y + 12;
  const one = await draw(made('one').at(ax, ay).stand(20).walkTo(ax + 96, ay, 6).end('restart'));
  const p = one.p;
  check('picture: PX_W * scale by PX_H * scale, and encodePng read back by an independent decoder gives the same size and bytes', p.width === PX_W * S && p.height === PX_H * S && (() => {
    const back = readPng(encodePng(p));
    return back.width === p.width && back.height === p.height && Buffer.compare(Buffer.from(back.rgba), Buffer.from(p.rgba)) === 0;
  })());
  const rockPx = rgba(p, rock.x + 2 * TILE, rock.y + 2 * TILE);
  const airPx = rgba(p, air2.x + 7 * TILE, air2.y + 2 * TILE);
  check('picture: a pixel in solid rock away from everything is the rock\'s colour, and in open air the background\'s', is(rockPx, PICTURE.tiles[ROCK]) && is(airPx, PICTURE.background), J({ rockPx, airPx }));
  const [hx, hy] = centre(ax, ay);
  const [hox, hoy] = cellOf(hx, hy);
  const hot = rgba(p, hox + 1, hoy + (hy - hoy < 8 ? 14 : 1));
  const [wx, wy] = centre(ax + 48, ay);
  const [wox, woy] = cellOf(wx, wy);
  const walked = rgba(p, wox + 1, woy + (wy - woy < 8 ? 14 : 1));
  check('picture: the cell stood in for 20 s is redder (lower green, by 40 or more) than a cell only walked through', wox !== hox && hot[0] > 150 && hot[1] + 40 <= walked[1], J({ hot, walked }));
  check('picture: the cell only walked through is tinted against the bare background', walked[0] >= PICTURE.background[0] + 20 && !is(walked, PICTURE.background), J(walked));
  check('picture: a pixel on the path between two samples of a walk, in a cell the heat has tinted, is the path\'s colour exactly', is(rgba(p, hx + 48, hy), PICTURE.path), J(rgba(p, hx + 48, hy)));

  // A jump: two samples more than WATCH.jump apart draw no line between them.
  const jx = air2.x + 4;
  const jy = air2.y + 12;
  const gap = WATCH.jump + 40;
  const jumped = await draw(made('one').at(jx, jy).stand(1).at(jx + gap, jy).stand(1).end('restart'));
  const [jcx, jcy] = centre(jx, jy);
  const mid = rgba(jumped.p, jcx + gap / 2, jcy);
  check('picture: two samples more than WATCH.jump apart have no line between them: the midpoint is not the path\'s colour, the first end is', !is(mid, PICTURE.path) && is(rgba(jumped.p, jcx, jcy), PICTURE.path), J(mid));

  // The marks: a dry tank, a press made again and again, and the run's end, a leg of 40 pixels apart.
  const m3 = made('one').at(air.x + 4, air.y + 12).say({ type: 'fuelOut' }, 4, 90).walkTo(air.x + 52, air.y + 12, 2).press('down', 4).walkTo(air.x + 100, air.y + 12, 2).end('restart');
  const marks = await draw(m3);
  const fd = kind(marks.r, 'dry')[0];
  const fp = kind(marks.r, 'pressed')[0];
  const fe = kind(marks.r, 'ended')[0];
  check('picture: the made-up run finds a dry tank, a press again and again, and an end, apart from each other', !!fd && !!fp && !!fe && Math.hypot(fd.x - fp.x, fd.y - fp.y) > 30 && Math.hypot(fp.x - fe.x, fp.y - fe.y) > 30, J([fd, fp, fe]));
  if (fd && fp && fe) {
    const [ex, ey] = centre(fe.x, fe.y);
    const X = PICTURE.ended.color;
    const arm = (PICTURE.ended.size - 1) / 2;
    const diag = [[3, 3], [-3, 3], [3, -3], [-3, -3], [arm, arm], [-arm, -arm], [arm, -arm], [-arm, arm]];
    check('picture: a run\'s end is an X: both diagonals are the mark\'s colour and the pixel straight above at the arm\'s length is not', diag.every(([dx, dy]) => is(rgba(marks.p, ex + dx, ey + dy), X)) && !is(rgba(marks.p, ex, ey - arm), X) && PICTURE.ended.size === 9, J(rgba(marks.p, ex, ey - arm)));
    const [dx0, dy0] = centre(fd.x, fd.y);
    const ring = Math.round((PICTURE.dry.size - 1) / 2);
    check('picture: a dry tank is an open ring: the ring\'s pixel is the mark\'s colour and its centre is not', is(rgba(marks.p, dx0 + ring, dy0), PICTURE.dry.color) && is(rgba(marks.p, dx0, dy0 - ring), PICTURE.dry.color) && !is(rgba(marks.p, dx0, dy0), PICTURE.dry.color));
    const [px0, py0] = centre(fp.x, fp.y);
    check('picture: a press again and again is a filled diamond: its centre and its tip are the mark\'s colour', is(rgba(marks.p, px0, py0), PICTURE.pressed.color) && is(rgba(marks.p, px0 + 2, py0 + 2), PICTURE.pressed.color) && !is(rgba(marks.p, px0 + 5, py0 + 5), PICTURE.pressed.color));
  }

  // Two runs: the later one's path is the brighter.
  const bx = air2.x + 4;
  const by = air2.y + 4;
  const two = await draw(made('one').at(bx, by).walkTo(bx + 96, by, 4).end('restart').again().at(bx, by + 20).walkTo(bx + 96, by + 20, 4).end('restart'));
  const [t1x, t1y] = centre(bx + 48, by);
  const first = rgba(two.p, t1x, t1y);
  const later = rgba(two.p, t1x, t1y + 20);
  const bright = (c) => c[0] + c[1] + c[2];
  check('picture: with two runs the later one\'s path is brighter than the earlier\'s, and exact', bright(later) > bright(first) && is(later, PICTURE.path) && !is(first, PICTURE.path) && !is(first, PICTURE.background), J({ first, later }));

  // The valve.
  const v = boxesOf(lv).find((b) => b.id === 'valve2').box;
  const [vx, vy, vw, vh] = [Math.round(v.x), Math.round(v.y), Math.round(v.w), Math.round(v.h)];
  check('picture: a valve is outlined: the pixel on its box\'s edge is white and the pixel in its middle is not', is(rgba(p, vx, vy + (vh >> 1)), PICTURE.outline) && is(rgba(p, vx + vw - 1, vy + (vh >> 1)), PICTURE.outline) && !is(rgba(p, vx + (vw >> 1), vy + (vh >> 1)), PICTURE.outline), J([v, rgba(p, vx + (vw >> 1), vy + (vh >> 1))]));

  // The title.
  let ink = 0;
  for (let y = 2; y < 8; y++) for (let x = 2; x < 120; x++) if (is(rgba(p, x, y), PICTURE.ink)) ink++;
  check('picture: the title has its dark box and its letters at the top left, not the rock', is(rgba(p, 0, 0), PICTURE.box) && !is(rgba(p, 0, 0), PICTURE.tiles[ROCK]) && ink > 20, `ink ${ink}`);

  // The tool.
  const dir = mkdtempSync(join(tmpdir(), 'watch-picture-'));
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../watch.mjs', import.meta.url)), ...args], { encoding: 'utf8' });
  const file = join(dir, 'one.json');
  writeFileSync(file, made('one').at(ax, ay).stand(3).end('restart').json());
  const o1 = run(file, '--out', dir);
  const png = join(dir, 'one.png');
  let back = null;
  try {
    back = readPng(readFileSync(png));
  } catch {}
  check('watch.mjs: a recording writes <level>.png in --out, a PNG of the right size, and the printed report ends with its path', o1.status === 0 && back && back.width === PX_W * S && back.height === PX_H * S && o1.stdout.trimEnd().endsWith(`The picture: ${png}`) && readFileSync(join(dir, 'report.txt'), 'utf8').includes(`The picture: ${png}`), o1.stderr + o1.stdout.slice(-200));
  const a = made('one').at(ax, ay).stand(3).end('restart').recording();
  const b = made('four').stand(3).end('restart').recording();
  writeFileSync(join(dir, 'two.json'), JSON.stringify({ ...a, runs: [...a.runs, ...b.runs] }));
  const sub = join(dir, 'two');
  const o2 = run(join(dir, 'two.json'), '--out', sub);
  const lines = o2.stdout.trimEnd().split('\n');
  check('watch.mjs: a session of two levels writes two pictures and names both at the end', o2.status === 0 && existsSync(join(sub, 'one.png')) && existsSync(join(sub, 'four.png')) && lines.at(-2) === `The picture: ${join(sub, 'one.png')}` && lines.at(-1) === `The picture: ${join(sub, 'four.png')}`, o2.stderr + lines.slice(-3).join('|'));
  rmSync(dir, { recursive: true, force: true });
}

// The tool: a path, --level, --out, and a refusal.
{
  const dir = mkdtempSync(join(tmpdir(), 'watch-'));
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../watch.mjs', import.meta.url)), ...args], { encoding: 'utf8' });
  const ok = run(fileURLToPath(CORPUS), '--out', dir);
  check('watch.mjs: a file is read, the report printed and written to --out, and it says where', ok.status === 0 && /LEVEL ONE/.test(ok.stdout) && existsSync(join(dir, 'report.txt')) && ok.stdout.includes(join(dir, 'report.txt')) && readFileSync(join(dir, 'report.txt'), 'utf8').includes('LEVEL ONE'), ok.stderr);
  const other = run(fileURLToPath(CORPUS), '--level', 'two', '--out', dir);
  check('watch.mjs: --level of one that was not played says so and exits 1', other.status === 1 && /no run of level "two"/.test(other.stderr));
  writeFileSync(join(dir, 'bad.json'), '{"v":2}');
  const bad = run(join(dir, 'bad.json'), '--out', dir);
  check('watch.mjs: a refused recording prints the sentence and exits 1', bad.status === 1 && /version 2/.test(bad.stderr));
  writeFileSync(join(dir, 'text.json'), 'not json');
  const text = run(join(dir, 'text.json'), '--out', dir);
  check('watch.mjs: a file that is not JSON is refused too', text.status === 1 && /not JSON/.test(text.stderr));
  rmSync(dir, { recursive: true, force: true });
}

// A note: a mark named `note`, read as a place, a stage and a number, said under its run, and drawn as an upright cross.
{
  const A = { x: 300, y: 200 };
  const B = { x: V2.x, y: V2.y };
  const m = made('one').at(A.x, A.y).stand(5).mark('note');
  gate(m).at(B.x, B.y).stand(5).mark('note').end('restart').again().at(A.x, A.y).stand(3).mark('note').stand(1).end('restart');
  const r = await rep(m);
  const n1 = r.runs[0].read.notes;
  const n2 = r.runs[1].read.notes;
  check('notes: a run with two notes reads as two, numbered from 1, each at the place the player stood on its step, in the stage come to', Array.isArray(n1) && n1.length === 2 && n1[0].n === 1 && n1[1].n === 2 && n1[0].x === A.x && n1[0].y === A.y && n1[1].x === B.x && n1[1].y === B.y && n1[0].stage === 'start' && n1[1].stage === 'gate open', J(n1));
  check('notes: a note has its step and wall as the mark had them, and the next run goes on counting', n1?.every((n) => Number.isInteger(n.step) && Number.isFinite(n.wall)) && n2?.length === 1 && n2[0].n === 3 && n2[0].stage === 'start', J(n2));
  check('notes: the words say each note with its time, its stage and its place, whether or not its stage is long', /^ *NOTE 1 at 0:05, in "start", \(300, 200\)$/m.test(r.text) && new RegExp(`^ *NOTE 2 at 0:10, in "gate open", by valve2 \\(${B.x}, ${B.y}\\)`, 'm').test(r.text) && /^ *NOTE 3 at 0:03, in "start", \(300, 200\)$/m.test(r.text) && kind(r, 'long').length === 0, r.text);
  check('notes: the head of the report says how many the session holds', /^The session holds 3 notes\.$/m.test(r.text), r.text);
  const o = await rep(made('one').stand(2).mark('wibble').stand(1).end('restart'));
  check('notes: a mark of an unknown name is no note, is said nowhere, and breaks nothing', o.runs[0].read.notes?.length === 0 && !/wibble|NOTE|notes/i.test(o.text) && o.runs[0].read.marks.some((x) => x.what === 'wibble'), o.text);
  const none = await rep(made('one').stand(2).end('restart'));
  check('notes: a session with none says nothing of notes', !/NOTE|notes/i.test(none.text));
  const hold = await rep(made('one').stand(2).mark('note').end('restart'));
  check('notes: one note is said in the singular', /^The session holds 1 note\.$/m.test(hold.text), hold.text);

  // The corpus reads as it did: none of its runs has a note.
  for (const name of ['v1', 'v1-place', 'v1-tall']) {
    const got = cleanRecording(JSON.parse(readFileSync(new URL(`./corpus/${name}.json`, import.meta.url), 'utf8')));
    let ok = !!got.recording;
    let text = '';
    try {
      const per = await analyse(got.recording);
      text = say(got.recording, per);
      ok = ok && per.every((l) => l.runs.every((x) => x.read.notes?.length === 0)) && !/NOTE|notes/.test(text);
    } catch (e) {
      ok = false;
      text = e.stack;
    }
    check(`notes: the corpus ${name} reads through the report as before, with no note in it`, ok, text.slice(0, 200));
  }

  // The picture: the size of its level, and the cross.
  const S = PICTURE.scale;
  const rgba = (p, x, y) => [...p.rgba.subarray((y * S * p.width + x * S) * 4, (y * S * p.width + x * S) * 4 + 3)];
  const is = (c, to) => c[0] === to[0] && c[1] === to[1] && c[2] === to[2];
  const tall = await rep(made('six').stand(2).mark('note').stand(1).walkTo(120, 1000, 2).end('restart'));
  const tn = tall.runs[0].read.notes[0];
  const tp = drawLevel(tall.per[0].level, tall.per[0].runs);
  check('picture: a run of a tall level (six, 64 by 180 tiles) is drawn 512 by 1,440 level pixels, scaled', tp.width === 512 * S && tp.height === 1440 * S, `${tp.width} by ${tp.height}`);
  const wide = await rep(made('one').stand(2).end('restart'));
  const wp = drawLevel(wide.per[0].level, wide.per[0].runs);
  check('picture: a run of a wide level is the size it was', wp.width === PX_W * S && wp.height === PX_H * S, `${wp.width} by ${wp.height}`);
  check('picture: the tall level\'s own rock is drawn where it lies (a tile of its last row)', (() => {
    const lv = tall.per[0].level;
    for (let ty = 179; ty > 150; ty--) for (let tx = 0; tx < 64; tx++) if (lv.tiles[ty * 64 + tx] === ROCK && lv.tiles[(ty - 1) * 64 + tx] === ROCK) return is(rgba(tp, tx * TILE + 4, ty * TILE + 4), PICTURE.tiles[ROCK]);
    return false;
  })());
  if (PICTURE.noted) {
    const N = PICTURE.noted.color;
    const arm = (PICTURE.noted.size - 1) / 2;
    const [cx, cy] = centreOf(tn);
    const at = (dx, dy) => rgba(tp, cx + dx, cy + dy);
    check('picture: a note is an upright cross at the place of the note, on a tall level: its centre and the tips of its four arms are the mark\'s colour', is(at(0, 0), N) && is(at(arm, 0), N) && is(at(-arm, 0), N) && is(at(0, arm), N) && is(at(0, -arm), N), J([cx, cy, at(0, 0)]));
    check('picture: the cross is none of the X, the ring or the diamond: not on a diagonal, and its arms reach past the diamond\'s tip', !is(at(3, 3), N) && !is(at(2, 2), N) && !is(at(4, 4), N) && arm > (PICTURE.pressed.size - 1) / 2 && is(at(0, 0), N) && PICTURE.noted.size !== PICTURE.ended.size && PICTURE.noted.size !== PICTURE.dry.size && PICTURE.noted.size !== PICTURE.pressed.size);
    let ink = 0;
    for (let y = cy - 4; y <= cy + 3; y++) for (let x = cx + arm + 2; x <= cx + arm + 10; x++) if (is(rgba(tp, x, y), PICTURE.ink)) ink++;
    check('picture: the note\'s number is written beside the cross, in the ink', ink > 3, `ink ${ink}`);
    const keyed = (() => {
      const top = PICTURE.margin + PICTURE.pad + 5 + PICTURE.row;
      return is(rgba(wp, PICTURE.margin + PICTURE.pad + 7, top + 2 + 3 * PICTURE.row), N);
    })();
    check('picture: the key has the cross as its fourth mark', keyed);
  } else check('picture: PICTURE has a `noted` mark', false);
}

// A fault: a run ended `fault` is a recording that reads and is said so, and each `error` mark is said as a note is (a place, a stage and a number,
// under its run); a recording made before this reads as it did, and the one end that is not a name is still refused.
{
  const A = { x: 300, y: 200 };
  const m = made('one').at(A.x, A.y).stand(4).mark('error').stand(2).mark('fault').end('fault');
  const loaded = loadRecording(m.json());
  check('fault: a recording with a run ended `fault` is read, not refused', !!loaded.recording && !loaded.refused, J(loaded.refused ?? null));
  const r = await rep(m);
  check('fault: the run reads as ended by fault', r.runs[0].read.end?.by === 'fault', J(r.runs[0].read.end));
  check('fault: the words say it ended by a fault that stopped the game, where and in which stage', /^Run 1 of 1, 0:06, ended by a fault that stopped the game in "start", \(300, 200\)\.$/m.test(r.text), r.text.split('\n').filter((l) => /^Run/.test(l)).join(' | '));
  check('fault: the findings call it an ending by fault', kind(r, 'ended')[0]?.by === 'fault');
  const e = r.runs[0].read.errors;
  check('fault: an `error` mark reads as an error, numbered from 1, at the place the player stood and in the stage come to', Array.isArray(e) && e.length === 1 && e[0].n === 1 && e[0].x === A.x && e[0].y === A.y && e[0].stage === 'start' && Number.isInteger(e[0].step), J(e));
  check('fault: the words say it, as a note is said', /^ *ERROR 1 at 0:04, in "start", \(300, 200\)$/m.test(r.text), r.text);
  check('fault: the head of the report says how many the page counted', /^The page counted 1 error in the session\.$/m.test(r.text), r.text.split('\n').slice(0, 4).join(' | '));
  check('fault: the `fault` mark itself is no error and no note', !/NOTE/.test(r.text) && r.runs[0].read.notes.length === 0 && r.runs[0].read.marks.some((x) => x.what === 'fault'));
  const two = await rep(made('one').at(A.x, A.y).stand(2).mark('error').stand(1).mark('error').end('restart').again().at(A.x, A.y).stand(2).mark('error').stand(1).end('restart'));
  check('fault: errors are counted through the session\'s runs, and said in the plural', two.runs[0].read.errors.length === 2 && two.runs[1].read.errors[0].n === 3 && /^The page counted 3 errors in the session\.$/m.test(two.text), J(two.runs.map((x) => x.read.errors.map((y) => y.n))));
  const none = await rep(made('one').stand(2).mark('note').end('restart'));
  check('fault: a session with none says nothing of errors or faults', !/ERROR|error|fault/i.test(none.text) && none.runs[0].read.errors.length === 0, none.text);
  for (const name of ['v1', 'v1-place', 'v1-tall']) {
    const got = cleanRecording(JSON.parse(readFileSync(new URL(`./corpus/${name}.json`, import.meta.url), 'utf8')));
    let ok = !!got.recording;
    let text = '';
    try {
      const per = await analyse(got.recording);
      text = say(got.recording, per);
      ok = ok && per.every((l) => l.runs.every((x) => x.read.errors?.length === 0)) && !/ERROR|fault|page counted/.test(text);
    } catch (err) {
      ok = false;
      text = err.stack;
    }
    check(`fault: the corpus ${name} reads through the report as before, with no error in it`, ok, text.slice(0, 200));
  }
  const bad = JSON.parse(m.json());
  bad.runs[0].end.by = 'wibble';
  check('fault: an end that is not a name the recorder has is still refused', !!cleanRecording(bad).refused, J(Object.keys(cleanRecording(bad))));
}

// Hints: a mark named `hint` (a room's hint came on offer) or `hinted` (the player asked for it) is said under its run as a note is, in step order, and
// counted at the head of the report; it is numbered nowhere, drawn nowhere, and moves no finding.
{
  const A = { x: 300, y: 200 };
  const lines = (r, re) => r.text.split('\n').filter((l) => re.test(l));
  const one = await rep(made('one').at(A.x, A.y).stand(5).mark('hint').stand(3).mark('hinted').stand(1).end('restart'));
  check('hints: one offered and asked is said as two lines under its run, with the time, the stage and the place', J(lines(one, /HINT/)) === J(['  HINT offered at 0:05, in "start", (300, 200)', '  HINT asked at 0:08, in "start", (300, 200)']), one.text);
  check('hints: the head of the report counts them', /^1 hint offered, 1 asked for\.$/m.test(one.text), one.text.split('\n').slice(0, 4).join(' | '));
  const never = await rep(made('one').at(A.x, A.y).stand(5).mark('hint').stand(1).end('restart'));
  check('hints: offered and never asked is one line and "0 asked for"', J(lines(never, /HINT/)) === J(['  HINT offered at 0:05, in "start", (300, 200)']) && /^1 hint offered, 0 asked for\.$/m.test(never.text), never.text);
  const two = await rep(gate(made('one')).at(A.x, A.y).stand(4).mark('hint').at(V2.x, V2.y).stand(4).mark('hinted').stand(2).mark('hint').stand(1).end('restart'));
  const tl = lines(two, /HINT/);
  check('hints: two rooms offered in one run are said in step order, each in the stage it was in, and the place of its step', tl.length === 3 && /^ *HINT offered at 0:04, in "gate open", \(300, 200\)$/.test(tl[0]) && new RegExp(`^ *HINT asked at 0:08, in "gate open", by valve2 \\(${V2.x}, ${V2.y}\\)$`).test(tl[1]) && /^ *HINT offered at 0:10, in "gate open", by valve2/.test(tl[2]) && /^2 hints offered, 1 asked for\.$/m.test(two.text), two.text);
  const rs = await rep(made('one').at(A.x, A.y).stand(5).mark('hint').stand(1).end('restart').again().at(A.x, A.y).stand(3).mark('hinted').stand(1).end('restart'));
  check('hints: a `hinted` in a second run is said under that run, and the session counts both', rs.runs[0].read.hints.length === 1 && rs.runs[1].read.hints.length === 1 && rs.runs[1].read.hints[0].what === 'hinted' && /^ *HINT asked at 0:03, in "start", \(300, 200\)$/m.test(rs.text) && /^1 hint offered, 1 asked for\.$/m.test(rs.text), rs.text);
  const nh = await rep(made('one').at(A.x, A.y).stand(5).mark('note').stand(1).end('restart'));
  check('hints: none at all says nothing of hints', !/HINT|hint/i.test(nh.text) && nh.runs[0].read.hints.length === 0, nh.text);
  // With notes and errors among them: the hint lines sit in step order, and with them taken out the report is the one without the marks.
  const mix = await rep(made('one').at(A.x, A.y).stand(2).mark('note').stand(2).mark('hint').stand(2).mark('error').stand(1).mark('hinted').stand(1).end('restart'));
  const bare = await rep(made('one').at(A.x, A.y).stand(2).mark('note').stand(4).mark('error').stand(2).end('restart'));
  const order = mix.text.split('\n').filter((l) => /NOTE|HINT|ERROR/.test(l)).map((l) => l.trim().split(' ')[0]);
  check('hints: among notes and errors the lines go in step order', J(order) === J(['NOTE', 'HINT', 'ERROR', 'HINT']), mix.text);
  const strip = (t) => t.split('\n').filter((l) => !/HINT|hint/.test(l)).join('\n').replace(/Session [^\n]*\n/, '');
  check('hints: with the hint lines taken out the report is what it was without the marks, findings and all', strip(mix.text) === strip(bare.text) && J(mix.runs[0].found.map((f) => f.kind)) === J(bare.runs[0].found.map((f) => f.kind)), strip(mix.text) + '\n---\n' + strip(bare.text));
  check('hints: the marks are numbered nowhere and the picture is not asked', mix.runs[0].read.notes.length === 1 && mix.runs[0].read.errors.length === 1 && !('n' in mix.runs[0].read.hints[0]));
  for (const name of ['v1', 'v1-place', 'v1-tall']) {
    const got = cleanRecording(JSON.parse(readFileSync(new URL(`./corpus/${name}.json`, import.meta.url), 'utf8')));
    let ok = !!got.recording;
    let text = '';
    try {
      const per = await analyse(got.recording);
      text = say(got.recording, per);
      ok = ok && per.every((l) => l.runs.every((x) => x.read.hints?.length === 0)) && !/HINT|hint/.test(text);
    } catch (err) {
      ok = false;
      text = err.stack;
    }
    check(`hints: the corpus ${name} reads through the report as before, with no hint in it`, ok, text.slice(0, 200));
  }
}

// Frames: what a frame of play took, kept as counts by the page (`record.frame`), read back and said (plans/meantime.md, part 1).
{
  const g = createGame(buildLevel('one'));
  const r = createRecording({ id: ID, began: 0, facts: { ...FACTS, adapter: 'apple metal-3' } });
  r.frame(16, 1, 2);
  check('frames: a frame with no run open is kept nowhere', r.finish().runs.length === 0);
  r.begin(g, 0);
  r.sample(g, {});
  // A hundred frames: ninety at 16.6 ms, one step, tier 2; seven at 40 ms, two steps; three at 120 ms, three steps, tier 1.
  for (let i = 0; i < 90; i++) r.frame(16.6, 1, 2);
  for (let i = 0; i < 7; i++) r.frame(40, 2, 2);
  for (let i = 0; i < 3; i++) r.frame(120, 3, 1);
  r.frame(NaN, 1, 2);
  r.frame(-1, 1, 2);
  r.end('menu', 100);
  const wire = JSON.parse(JSON.stringify(r.finish()));
  const got = cleanRecording(wire);
  const f = got.recording?.runs[0]?.frames;
  check('frames: a played run keeps its frames and the adapter, and reads clean after JSON', !!f && got.recording.facts.adapter === 'apple metal-3', got.refused);
  check('frames: the counts by time, by steps and by tier each sum to the frames played, and a frame that is no number is not one', !!f && f.ms.reduce((a, b) => a + b) === 100 && f.steps.reduce((a, b) => a + b) === 100 && f.tiers.reduce((a, b) => a + b) === 100);
  check('frames: each frame is in its bucket', !!f && f.ms[bucketOf(16.6)] === 90 && f.ms[bucketOf(40)] === 7 && f.ms[FRAMES.ms.length] === 3 && bucketOf(17.5) === bucketOf(16.6) && bucketOf(17.6) === bucketOf(16.6) + 1, f && f.ms.join());
  const said = got.recording && framesOf(got.recording.runs[0]);
  check('frames: read back, the middle frame is 17.5 or less, the 95th 50 or less, a tenth slower than 30 a second', !!said && said.median === 17.5 && said.p95 === 50 && Math.abs(said.slow - 0.1) < 1e-9, JSON.stringify(said));
  check('frames: the steps a frame and the tiers', !!said && Math.abs(said.steps - 1.13) < 1e-9 && said.tiers[1] === 0.03 && said.tiers[2] === 0.97, JSON.stringify(said));
  const report = say(got.recording, await analyse(got.recording));
  check('frames: the report says them under the run, and the adapter at its head', /FRAMES 100: the middle 17.5 ms or less, the 95th 50 ms or less, 10% slower than 30 a second; 1.13 steps a frame; tiers 1 3%, 2 97%\./.test(report) && /\(apple metal-3\)/.test(report), report.split('\n').filter((l) => /FRAMES|Session/.test(l)).join(' | '));
  const bad = (frames, facts = FACTS) => cleanRecording({ ...wire, facts, runs: [{ ...wire.runs[0], frames }] }).refused ?? '';
  check('frames: a list of the wrong length is refused by name', /its frames are not/.test(bad({ ...f, ms: f.ms.slice(1) })));
  check('frames: a count that is not a whole number is refused', /its frames are not/.test(bad({ ...f, steps: [0, 99.5, 0.5, 0] })));
  check('frames: counts that do not agree on how many frames there were are refused', /different number of frames/.test(bad({ ...f, tiers: [0, 0, 1] })));
  check('frames: an adapter that is too long or not a string is refused', /adapter/.test(bad(f, { ...FACTS, adapter: 'x'.repeat(49) })) && /adapter/.test(bad(f, { ...FACTS, adapter: 3 })));
  const none = cleanRecording({ ...wire, runs: [{ ...wire.runs[0], frames: undefined }] });
  check('frames: a run with none reads as before, and the report says nothing of frames', !!none.recording && !('frames' in none.recording.runs[0]) && !/FRAMES/.test(say(none.recording, await analyse(none.recording))));
}

if (ran < 197) check(`doing nothing is a failure: ${ran} checks ran, and 197 are the least`, false);
console.log(failed ? '\n' + failed + ' FAILED' : '\nall held');
process.exit(failed ? 1 : 0);
