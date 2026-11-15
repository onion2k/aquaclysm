// The recorder in Node, with no page and no server: level one stepped with scripted controls and no
// liquid is recorded, and what the recording says is held against a truth kept beside it; the
// recorder is held never to write the game, to end and drop runs as it says, to stop at each of its
// limits, and to refuse rubbish by name; and the first recording is kept as a corpus that every
// later version must still read. Run by hand beside the others:
//
//   node tools/watch/check.mjs                  the check
//   node tools/watch/check.mjs --write-corpus   write tools/watch/corpus/v1.json from the played recording, once
import '../steady.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildLevel } from '../../src/level.js';
import { createGame, step, snapshot, PROBES } from '../../src/game.js';
import { T } from '../../src/tuning.js';
import { CONTROLS } from '../../src/settings.js';
import { RECORD, HELD, createRecording, cleanRecording, readSamples, heldAt, bitsOf } from '../../src/record.js';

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
// where tools/golden.mjs puts the player, stand, walk left, press down and freeze, fly right.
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
  { steps: 20, input: { down: true, freeze: true } },
  { steps: 60 },
  { steps: 100, input: { right: true, jet: true } },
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
  const g = { level, parts: [part], player: { x: 10, y: 10, fuel: 1, wet: 0, facing: 1 }, events: [] };
  const r = createRecording({ id: ID, began: 0, facts: FACTS });
  r.begin(g, 0);
  for (let n = 0; n < 140; n++) {
    part.out = Math.min(0.99, part.out + 0.01);
    r.sample(g, {});
  }
  const outs = r.finish().runs[0].outs;
  check('a part that eases to rest between two steps of outStep is written where it rests', outs.at(-1)?.[2] === 0.99 && outs.at(-1)?.[0] === 100, JSON.stringify(outs.at(-1)));
  check('and is written no more once it is at rest', outs.length <= 34, `${outs.length} entries`);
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
  bad('a view that is not whole numbers', (r) => (r.facts.view = [1.5, 720]), /view/);
  bad('a quality of 3', (r) => (r.facts.quality = 3), /quality/);
  bad('runs too long', (r) => (r.runs = Array.from({ length: RECORD.runs + 1 }, () => r.runs[0])), /runs.*limit/);
  bad('a level that is no level id', (r) => (r.runs[0].level = '../x'), /run 1: .*level/);
  bad('a shape that is not whole', (r) => (r.runs[0].shape = 1.5), /run 1: .*shape/);
  bad('a sample string of length 8', (r) => (r.runs[0].samples += 'A'), /run 1: .*samples/);
  bad('a character outside the alphabet', (r) => (r.runs[0].samples = '!' + r.runs[0].samples.slice(1)), /run 1: .*character/);
  bad('an x beyond the level', (r) => (r.runs[0].samples = '_' + '_' + '_' + 'A' + r.runs[0].samples.slice(4)), /run 1: .*outside the level/);
  bad('a held entry with bits over 31', (r) => (r.runs[0].held[0] = [1, 32]), /run 1: .*held/);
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
check('bitsOf and heldAt are each other back', HELD.every((c, i) => bitsOf({ [c]: true }) === 1 << i) && Array.from({ length: 32 }, (_, b) => b).every((b) => bitsOf(heldAt(b)) === b));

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
  check("the corpus's first sample is the level start", first?.x === Math.round(level.start.x) && first?.y === Math.round(level.start.y));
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

if (ran < 30) check(`doing nothing is a failure: ${ran} checks ran, and 30 are the least`, false);
console.log(failed ? '\n' + failed + ' FAILED' : '\nall held');
process.exit(failed ? 1 : 0);
