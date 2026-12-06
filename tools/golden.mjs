// A golden trace of the game's rules: level one played in Node, with no page and no GPU, for a
// few thousand steps of scripted controls and made-up liquid, every mechanism worked in turn.
// Every step's player position and velocity, every event, and a sum of the collision mask each
// time it changes are written to tools/golden.json. The next pass moves every rule into a module
// of its own, and must give this same trace to the last digit: `--check` replays it and fails on
// the first step that differs.
//
//   node tools/golden.mjs            record the trace (only when the rules are meant to change)
//   node tools/golden.mjs --check    replay it and compare, step by step
//   node tools/golden.mjs --reach    also say which lines of src/game.js the script never runs
//
// The liquid is made up as bodies of water in the level, each a box in pixels with so many
// particles to a cell, moving at a speed. A sensor's reading is what of those bodies lies in its
// box, so the readings follow the boxes the game asks about (`probeRects`) and not the slots
// they sit in: the trace holds however the next pass lays out its sensors, as long as each box
// is the same box. Readings arrive 2 to 12 steps late, with the boxes they were read in, as the
// real liquid's do. Where the script puts the player somewhere, it does what `teleport` does.
import './steady.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildLevel, CELL } from '../src/level.js';
import { createGame, step, probeRects, PROBES } from '../src/game.js';
import { T } from '../src/tuning.js';

const FILE = new URL('./golden.json', import.meta.url);
const checking = process.argv.includes('--check');
const reaching = process.argv.includes('--reach');
const dt = T.step;

// Bodies of water: [x0, y0, x1, y1] in level pixels, `n` particles a 2px cell, and a velocity.
// `rise` makes a body fill from its foot to its top over that many steps from when it is laid;
// `top` is where its surface stands at a step.
const body = (x0, y0, x1, y1, n = 2, vx = 0, vy = 0, rise = 0) => ({ x0, y0, x1, y1, n, vx, vy, rise });

// The script: each part a few steps long, with the controls held, the water lying, and where the
// player is put at its start, if anywhere. Numbers are in level pixels, read off level one.
const SCRIPT = [
  // At the start: stand, walk both ways, fly, burn the tank dry and land. The burn goes straight
  // up: up and to the right from the start is the first valve, which the script opens later.
  { name: 'stand at the start', steps: 40 },
  { name: 'walk right', steps: 50, input: { right: true } },
  { name: 'walk left', steps: 40, input: { left: true } },
  { name: 'hop', steps: 20, input: { jet: true } },
  { name: 'fall and land', steps: 50 },
  { name: 'burn the tank dry', steps: 90, input: { jet: true } },
  { name: 'land after it', steps: 70 },
  // Into the wall on the left, and up under the first ledge, head first.
  { name: 'walk into the left wall', steps: 60, at: [40, 434], input: { left: true } },
  { name: 'fly up under the first ledge', steps: 40, at: [112, 434], input: { jet: true } },
  { name: 'drop back down', steps: 40 },
  // The first gem, flown into from beside it.
  { name: 'fly into the first gem', steps: 30, at: [100, 368], input: { right: true, jet: true } },
  { name: 'drop from the gem', steps: 60 },
  // A sprout with only a stray drop near it, and then a flood.
  { name: 'a stray drop by the first sprout', steps: 60, at: [60, 434], water: [body(222, 446, 224, 448, 1)] },
  { name: 'water the first sprout', steps: 160, water: [body(200, 440, 270, 448, 1)] },
  // The first valve, the bucket filling with a splash that does not hold, then filling for good.
  { name: 'fly into the first valve', steps: 30, at: [263, 300], input: { right: true } },
  { name: 'a splash through the bucket', steps: 20, water: [body(272, 360, 336, 408)] },
  { name: 'the splash goes', steps: 12 },
  { name: 'the bucket fills', steps: 150, water: [body(272, 360, 336, 432)] },
  { name: 'the gate is open', steps: 40, water: [body(272, 384, 336, 432)] },
  // Through the gate to the gem behind it.
  { name: 'walk through the gate', steps: 70, at: [356, 434], input: { right: true } },
  // The second valve, the well filling, and the lift ridden to the top and off it.
  { name: 'fly into the second valve', steps: 20, at: [500, 284] },
  { name: 'stand on the lift as the well fills', steps: 60, at: [643, 426], water: [body(528, 320, 568, 448, 2, 0, 0, 240)] },
  { name: 'ride the lift up', steps: 300, water: [body(528, 320, 568, 448)] },
  { name: 'walk off at the top', steps: 40, input: { right: true }, water: [body(528, 320, 568, 448)] },
  // Under the lift as it comes down: it stops over the player, and goes on when they have gone.
  { name: 'stand under the lift coming down', steps: 160, at: [643, 434], water: [body(528, 320, 568, 448)] },
  { name: 'out from under it', steps: 120, at: [600, 434], water: [body(528, 320, 568, 448)] },
  // The third valve, the wheel turned by a falling stream, and the door it winds open.
  { name: 'fly into the third valve', steps: 20, at: [764, 156] },
  { name: 'water falls through the wheel', steps: 330, at: [870, 242], water: [body(800, 168, 840, 240, 0.5, 0, 160)] },
  { name: 'the stream stops', steps: 60 },
  { name: 'gems by the wheel', steps: 30, at: [722, 190], input: { right: true } },
  { name: 'water the culvert sprout', steps: 200, at: [770, 274], input: { right: true }, water: [body(780, 280, 830, 288, 1)] },
  // Through the door and into the flooded pit, floating, then flying for the far bank.
  { name: 'walk through the door', steps: 60, at: [880, 242], input: { right: true }, water: [body(944, 288, 1136, 336)] },
  { name: 'float in the pit', steps: 120, at: [1000, 300], water: [body(944, 288, 1136, 336)] },
  { name: 'fly out over the far rim', steps: 90, input: { jet: true, right: true }, water: [body(944, 288, 1136, 336)] },
  { name: 'land on the far bank', steps: 90, input: { right: true } },
  // The fourth valve, and its tank watering the far bank's sprout.
  { name: 'fly into the fourth valve', steps: 20, at: [1284, 100] },
  { name: 'water the far sprout', steps: 160, at: [1250, 218], water: [body(1280, 222, 1330, 232, 1)] },
  // The secret: the valve over the raft, the shaft filling, the ride up and the cache on the shelf.
  { name: 'fly into the secret valve', steps: 20, at: [1062, 124] },
  { name: 'come down on the raft', steps: 60 },
  { name: 'the shaft fills under the raft', steps: 420, water: [body(1056, 80, 1096, 184, 2, 0, 0, 400)] },
  { name: 'walk off onto the shelf and over the cache', steps: 90, input: { left: true }, water: [body(1056, 80, 1096, 184)] },
  { name: 'stand by the golden gem', steps: 30, water: [body(1056, 80, 1096, 184)] },
  // The shaft drains with the player under the raft: it waits over them, then comes down once
  // they have walked out through the flap.
  { name: 'stand under the raft as the shaft drains', steps: 200, at: [1060, 170] },
  { name: 'walk out through the flap', steps: 50, input: { right: true } },
  { name: 'the raft comes down', steps: 200 },
  // The raft at rest stands two cells over the shaft's floor, which is a step and not a wall.
  { name: 'step up onto the raft', steps: 40, at: [1084, 170], input: { left: true } },
  // The exit, and a gem touched after it, which is not counted.
  { name: 'walk into the exit', steps: 60, at: [1300, 218], input: { right: true } },
  { name: 'a gem after the exit', steps: 20, at: [1190, 150] },
];

// Plays the script and gives back the trace. `held` is controls held through all of it, over what
// each part of the script holds: the replay holds the placing control so, which level one has no use for.
function play(held = {}) {
  const level = buildLevel();
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const rects = new Float32Array(PROBES * 4);
  // What was asked and what lay there, step by step, for a late reading to be taken from.
  const asked = [];
  const trace = [];
  const events = [];
  const masks = [];
  let n = 0;
  // The highest the raft rose, for the script to be held to having floated it.
  const most = { raft: 0 };
  const read = (boxes, water) => {
    sensors.fill(0);
    for (let i = 0; i < PROBES; i++) {
      const [x0, y0, x1, y1] = [boxes[i * 4] * CELL, boxes[i * 4 + 1] * CELL, boxes[i * 4 + 2] * CELL, boxes[i * 4 + 3] * CELL];
      for (const b of water) {
        const w = Math.max(0, Math.min(x1, b.x1) - Math.max(x0, b.x0));
        const h = Math.max(0, Math.min(y1, b.y1) - Math.max(y0, b.top));
        const count = ((w * h) / (CELL * CELL)) * b.n;
        if (count <= 0) continue;
        sensors[i * 4] += count;
        sensors[i * 4 + 1] += count * b.vx;
        sensors[i * 4 + 2] += count * b.vy;
      }
    }
  };
  for (const part of SCRIPT) {
    if (part.at) Object.assign(g.player, { x: part.at[0], y: part.at[1], vx: 0, vy: 0 });
    const input = { ...(part.input ?? {}), ...held };
    for (let s = 0; s < part.steps; s++, n++) {
      // The water as it lies this step: a rising body's surface climbs from its foot.
      const water = (part.water ?? []).map((b) => {
        const k = b.rise ? Math.min(1, (s + 1) / b.rise) : 1;
        return { ...b, top: b.y1 - (b.y1 - b.y0) * k };
      });
      const age = 2 + ((n * 7) % 11);
      const then = asked[n - age];
      if (then) {
        read(then.boxes, then.water);
        seen.set(then.boxes);
      }
      step(g, input, sensors, seen, dt);
      for (const e of g.events) events.push([n, { ...e }]);
      const p = g.player;
      trace.push([p.x, p.y, p.vx, p.vy]);
      most.raft = Math.max(most.raft, g.byId.raft.rise);
      if (g.maskDirty) {
        let h = 2166136261;
        for (let i = 0; i < g.mask.length; i++) h = Math.imul(h ^ g.mask[i], 16777619) >>> 0;
        masks.push([n, h]);
        g.maskDirty = false;
      }
      asked[n] = { boxes: Float32Array.from(probeRects(g, rects)), water };
      if (n > 13) asked[n - 13] = undefined;
    }
  }
  return { trace, events, masks, game: g, most };
}

// Watches src/game.js while the script plays, through the inspector, and says which of its
// lines never ran, function by function.
async function reach(fn) {
  const { Session } = await import('node:inspector/promises');
  const session = new Session();
  session.connect();
  await session.post('Profiler.enable');
  await session.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
  const out = fn();
  const { result } = await session.post('Profiler.takePreciseCoverage');
  const file = result.find((r) => r.url.endsWith('/src/game.js'));
  const source = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  const lineOf = (offset) => source.slice(0, offset).split('\n').length;
  for (const f of file.functions) {
    if (!f.functionName) continue;
    const [whole, ...inner] = f.ranges;
    const where = `${f.functionName} (lines ${lineOf(whole.startOffset)}-${lineOf(whole.endOffset)})`;
    if (whole.count === 0) {
      console.log(`  ${where}: never called`);
      continue;
    }
    // A range that never ran is often part of a line, such as the other arm of a choice, so it is
    // shown as its own text and not as the lines it touches.
    const missed = inner.filter((r) => r.count === 0).map((r) => `${lineOf(r.startOffset)}: ${source.slice(r.startOffset, r.endOffset).replace(/\s+/g, ' ').trim().slice(0, 90)}`);
    console.log(`  ${where}: ${missed.length ? 'not reached\n      ' + missed.join('\n      ') : 'every part reached'}`);
  }
  return out;
}

const run = reaching ? await reach(play) : play();
const { trace, events, masks, game, most } = run;

// What the script must reach, said as the events and states it must bring about, so that a change
// to the level or the script that stops working a mechanism is seen here and not missed in a trace.
const said = (type) => events.filter(([, e]) => e.type === type).length;
const partAt = (n) => SCRIPT.find((p) => (n -= p.steps) < 0)?.name;
const when = (type) => events.filter(([, e]) => e.type === type).map(([n]) => partAt(n));
const kind = (k) => game.parts.filter((p) => p.kind === k);
const reached = [
  ['every valve opened', said('valve') === kind('valve').length],
  ['the bucket filled, after a splash that did not count', said('bucketFull') === 1 && when('bucketFull')[0] === 'the bucket fills'],
  ['the gate opened', said('gateOpen') === 1],
  ['the lift reached the top', said('liftTop') >= 1],
  ['the door opened', said('doorOpen') === 1],
  ['a sprout flowered', said('bloom') >= 1],
  ['gems were taken', said('gem') >= 4],
  ['the golden gem was taken', kind('gem').some((m) => m.gold && m.taken)],
  ['the player went under and came out', said('splash') >= 1 && said('surface') >= 1],
  ['the jet lit, cut and ran dry, and the player landed', said('jetOn') >= 1 && said('jetOff') >= 1 && said('fuelOut') >= 1 && said('land') >= 1],
  ['the raft rose to the top and came back down', most.raft === game.byId.raft.rest.travel && game.byId.raft.rise === 0],
  ['the exit was reached', said('win') === 1 && game.won],
];
const short = reached.filter(([, ok]) => !ok);
for (const [what, ok] of reached) console.log(`${ok ? 'ok  ' : 'FAIL'} the script: ${what}`);
const counts = {};
for (const [, e] of events) counts[e.type] = (counts[e.type] ?? 0) + 1;
console.log(`     ${trace.length} steps, ${events.length} events (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}), ${masks.length} masks, gems ${game.tally.gems.got}/${game.tally.gems.total}, blooms ${game.tally.blooms.got}/${game.tally.blooms.total}`);

if (!checking) {
  if (short.length) {
    console.log('\nnot written: the script no longer works every mechanism');
    process.exit(1);
  }
  // One step to a line, so a difference is a line in a diff.
  const lines = [
    '{',
    `"about": "tools/golden.mjs: level one in Node, ${trace.length} steps of ${dt}s. trace: [x, y, vx, vy] each step; events: [step, event]; masks: [step, FNV-1a of game.mask] when it changed",`,
    `"steps": ${trace.length},`,
    '"trace": [',
    trace.map((t) => JSON.stringify(t)).join(',\n'),
    '],',
    '"events": [',
    events.map((e) => JSON.stringify(e)).join(',\n'),
    '],',
    '"masks": [',
    masks.map((m) => JSON.stringify(m)).join(',\n'),
    ']',
    '}',
  ];
  writeFileSync(FILE, lines.join('\n') + '\n');
  console.log(`\nwritten to tools/golden.json`);
  process.exit(0);
}

// The replay: the first step at which anything differs, with what was and what is.
const gold = JSON.parse(readFileSync(FILE, 'utf8'));
const byStep = (list) => {
  const m = new Map();
  for (const [s, v] of list) m.set(s, [...(m.get(s) ?? []), v]);
  return m;
};
function differs(run) {
  const [eventsWas, eventsNow, masksWas, masksNow] = [byStep(gold.events), byStep(run.events), byStep(gold.masks), byStep(run.masks)];
  const steps = Math.max(gold.trace.length, run.trace.length);
  for (let i = 0; i < steps; i++) {
    const [a, b] = [gold.trace[i], run.trace[i]];
    if (JSON.stringify(a) !== JSON.stringify(b)) return { i, what: 'the player', was: a, now: b };
    if (JSON.stringify(eventsWas.get(i) ?? []) !== JSON.stringify(eventsNow.get(i) ?? [])) return { i, what: 'the events', was: eventsWas.get(i) ?? [], now: eventsNow.get(i) ?? [] };
    if (JSON.stringify(masksWas.get(i) ?? []) !== JSON.stringify(masksNow.get(i) ?? [])) return { i, what: 'the mask', was: masksWas.get(i) ?? [], now: masksNow.get(i) ?? [] };
  }
  return null;
}
const first = differs(run);
if (first) {
  console.log(`\nFAIL step ${first.i} (in "${partAt(first.i) ?? 'past the end'}"): ${first.what} differs\n  was ${JSON.stringify(first.was)}\n  now ${JSON.stringify(first.now)}`);
  process.exit(1);
}
console.log(`\nthe trace is the same, all ${Math.max(gold.trace.length, trace.length)} steps`);
// The placing control, held through the same trace: level one has no block to set, so it changes nothing.
const placed = differs(play({ place: true }));
if (placed) {
  console.log(`\nFAIL holding the placing control through level one changes it: step ${placed.i} (in "${partAt(placed.i) ?? 'past the end'}"): ${placed.what} differs\n  was ${JSON.stringify(placed.was)}\n  now ${JSON.stringify(placed.now)}`);
  process.exit(1);
}
console.log('and the same with the placing control held through all of it');
process.exit(short.length ? 1 : 0);
