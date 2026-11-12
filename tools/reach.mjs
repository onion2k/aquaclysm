// Checks the level against the jetpack, with no page and no GPU: at each stage of the level,
// what must be reachable is, and what must be locked is. Run it after changing a number in
// tuning.js or a wall in level.js, to know the level can still be finished and cannot be skipped.
// Every gem is checked the same way: reachable at the stage it is meant for, and not before.
//
// It explores by playing: from every place the player can stand it tries a few hundred random
// flights and walks, and keeps each new place they come to rest. That finds what can be
// reached; it cannot prove something is out of reach, only that a great many tries did not get there.
//
//   node tools/reach.mjs          the stages, pass or fail
//   node tools/reach.mjs --map    the level drawn as text first
import { buildLevel, mulberry32, TILE, CELL, W, H, ROCK, METAL, GLASS, GRATE, DRAINPIT, LIP } from '../src/level.js';
import { createGame, step, PROBE, PROBES } from '../src/game.js';
import { T } from '../src/tuning.js';

const level = buildLevel();
const dt = T.step;

if (process.argv.includes('--map')) {
  const glyph = { [ROCK]: '#', [METAL]: 'M', [GLASS]: '|', [GRATE]: '=', [DRAINPIT]: 'v', [LIP]: '[' };
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) row += glyph[level.tiles[y * W + x]] ?? ' ';
    console.log(row);
  }
}

// How high one tank of fuel lifts the player off flat ground, measured rather than worked out.
function maxRise() {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  for (let i = 0; i < 30; i++) step(g, {}, sensors, seen, dt);
  const y0 = g.player.y;
  let best = 0;
  for (let i = 0; i < 300; i++) {
    step(g, { jet: true }, sensors, seen, dt);
    best = Math.max(best, y0 - g.player.y);
  }
  return best;
}

// A stage is the level with some of its mechanisms already worked.
function stage({ gate = false, well = false, door = false, flood = false }) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  if (gate) Object.assign(g.bucket, { full: true, dy: level.bucket.drop });
  if (door) g.wheel.progress = 1;
  if (well) sensors[PROBE.WELL * 4] = T.wellFull;
  // The flooded pit is stood in for by still water up to the near rim: the player's three
  // sensors read as if each box were that far under, with no delay.
  const surface = level.pit.y * TILE;
  const full = (T.playerW / CELL) * (T.playerH / CELL) * T.rest;
  const feel = () => {
    const p = g.player;
    const cx = p.x + T.playerW / 2;
    const inPit = flood && cx > level.pit.x * TILE && cx < (level.pit.x + level.pit.w) * TILE;
    const top = Math.floor(p.y / CELL) * CELL;
    const under = (y) => (inPit ? Math.max(0, Math.min(1, (y + T.playerH - surface) / T.playerH)) * full : 0);
    seen[PROBE.PLAYER * 4 + 1] = top / CELL;
    sensors[PROBE.ABOVE * 4] = under(top - T.playerH);
    sensors[PROBE.PLAYER * 4] = under(top);
    sensors[PROBE.BELOW * 4] = under(top + T.playerH);
  };
  return { g, sensors, seen, feel };
}

function explore(opts, seed = 7) {
  const { g, sensors, seen, feel } = stage(opts);
  const rnd = mulberry32(seed);
  const tick = (input) => {
    feel();
    step(g, input, sensors, seen, dt);
  };
  for (let i = 0; i < 30; i++) tick({});

  const found = { valves: new Set(), gems: new Set(), maxX: 0, exit: false, rests: 0 };
  // A resting place is kept with a full tank: standing or floating there a moment longer would fill it.
  const save = () => ({ p: { ...g.player, fuel: 1, vx: 0 }, rise: g.lift.rise });
  const load = (s) => {
    Object.assign(g.player, s.p);
    g.lift.rise = s.rise;
    // The game stops counting gems at the exit, and the search goes on past it.
    g.won = false;
  };
  // Places closer together than this are counted as one, or the search never ends.
  const key = (s) => `${Math.round(s.p.x / 12)},${Math.round(s.p.y / 8)}`;
  const visited = new Map();
  const queue = [];
  const rest = () => {
    const p = g.player;
    if (!(p.onGround || p.wet > 0.4)) return;
    const s = save();
    const k = key(s);
    if (visited.has(k)) return;
    visited.set(k, s);
    queue.push(s);
  };
  const note = () => {
    const p = g.player;
    g.valves.forEach((v, i) => v.open && found.valves.add(i));
    found.maxX = Math.max(found.maxX, p.x);
    if (g.won) found.exit = true;
  };
  rest();

  // The fixed tries cover what random ones are slow to find: waiting on a lift, and full burns.
  const fixed = [
    () => ({}),
    () => ({ right: true }),
    () => ({ left: true }),
    () => ({ right: true, jet: true }),
    () => ({ left: true, jet: true }),
    () => ({ jet: true }),
  ];
  while (queue.length) {
    const from = queue.shift();
    for (let trial = 0; trial < 50; trial++) {
      load(from);
      let input = {};
      let hold = 0;
      // Standing still is tried for long enough to ride the lift its whole way; a flight is over in under three seconds.
      const steps = trial === 0 ? 420 : 170;
      for (let i = 0; i < steps; i++) {
        if (trial < fixed.length) input = fixed[trial]();
        else if (hold-- <= 0) {
          hold = 4 + Math.floor(rnd() * 30);
          const d = rnd();
          input = { left: d < 0.35, right: d > 0.55, jet: rnd() < 0.55 };
        }
        tick(input);
        note();
        if (i % 20 === 19) rest();
      }
      rest();
    }
  }
  // A gem stays taken in the game the search plays in, so whatever any flight touched is still marked.
  g.gems.list.forEach((m, i) => m.taken && found.gems.add(i));
  found.rests = visited.size;
  // A place the player can come to rest inside the well is a place they cannot leave while it is dry.
  const well = level.well;
  found.inWell = [...visited.values()].some((s) => {
    const cx = s.p.x + T.playerW / 2;
    return cx > well.x * TILE && cx < (well.x + well.w) * TILE && s.p.y + T.playerH > (well.y + 1) * TILE;
  });
  return found;
}

const rise = maxRise();
console.log(`one tank of fuel lifts the player ${rise.toFixed(1)}px (${(rise / TILE).toFixed(1)} tiles)\n`);

const area2 = level.gate.x * TILE + 24;
const upper = level.door.x * TILE - 40;
const beyondDoor = (level.door.x + level.door.w) * TILE + 4;
// The stage each gem is meant for, in the level's order: the bucket's five, the gate's, the
// lift's three, the door's, and the two the flooded pit gives.
const STAGES = [{}, { gate: true }, { gate: true, well: true }, { gate: true, well: true, door: true }, { gate: true, well: true, door: true, flood: true }];
const NAMES = ['start', 'gate open', 'well full', 'door open, pit dry', 'pit flooded'];
const GEM_STAGE = [0, 0, 0, 0, 0, 1, 2, 2, 2, 3, 4, 4];
const gemChecks = STAGES.map((opts, n) => {
  const due = GEM_STAGE.flatMap((at, i) => (at <= n ? [i] : []));
  const locked = GEM_STAGE.flatMap((at, i) => (at > n ? [i] : []));
  const names = (list) => list.map((i) => i + 1).join(',') || 'none';
  return [
    `${NAMES[n]}: gems ${names(due)} reachable${locked.length ? ', ' + names(locked) + ' not yet' : ''}`,
    opts,
    (f) => due.every((i) => f.gems.has(i)) && locked.every((i) => !f.gems.has(i)),
  ];
});
const checks = [
  ['gate open: the dry well cannot be fallen into', { gate: true }, (f) => !f.inWell],
  ['every gem has a stage', {}, () => GEM_STAGE.length === level.gems.length],
  ['start: valve 1 reachable', {}, (f) => f.valves.has(0)],
  ['start: gate holds', {}, (f) => f.maxX < area2],
  ['gate open: valve 2 reachable', { gate: true }, (f) => f.valves.has(1)],
  ['gate open: upper level out of reach without the lift', { gate: true }, (f) => !f.valves.has(2) && f.maxX < 85 * TILE],
  ['well full: lift reaches valve 3', { gate: true, well: true }, (f) => f.valves.has(2) && f.maxX > upper],
  ['well full: door holds', { gate: true, well: true }, (f) => f.maxX < beyondDoor],
  ['door open, pit dry: exit out of reach', { gate: true, well: true, door: true }, (f) => f.maxX > beyondDoor && !f.exit],
  ['door open, pit dry: the far bank\'s valve out of reach', { gate: true, well: true, door: true }, (f) => !f.valves.has(3)],
  ['pit flooded: exit reachable', { gate: true, well: true, door: true, flood: true }, (f) => f.exit],
  ['pit flooded: the far bank\'s valve reachable', { gate: true, well: true, door: true, flood: true }, (f) => f.valves.has(3)],
  ...gemChecks,
];

let failed = 0;
const cache = new Map();
for (const [name, opts, ok] of checks) {
  const k = JSON.stringify(opts);
  if (!cache.has(k)) cache.set(k, explore(opts));
  const f = cache.get(k);
  const pass = ok(f);
  if (!pass) failed++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}   (valves ${[...f.valves].map((v) => v + 1).join(',') || 'none'}, gems ${[...f.gems].sort((a, b) => a - b).map((v) => v + 1).join(',') || 'none'}, furthest x ${Math.round(f.maxX)}px, ${f.rests} resting places)`);
}
process.exit(failed ? 1 : 0);
