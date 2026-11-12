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
import { createGame, step, raftTop, PROBE, PROBES } from '../src/game.js';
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

// The secret shaft, worked out from its raft: the vessel the raft's water is counted in, and the
// shelf at the top, which is where the deck stands at the top of its travel.
// The water stands a cell under the deck there, at the brim, which is how the real liquid has it.
const raft = level.rafts[0];
const shaft = { x0: raft.vessel.x * TILE, x1: (raft.vessel.x + raft.vessel.w) * TILE, floor: (raft.vessel.y + raft.vessel.h) * TILE };
const shelf = raftTop(raft, raft.travel) + CELL;

// A stage is the level with some of its mechanisms already worked.
function stage({ gate = false, well = false, door = false, flood = false, shaft: flooded = false }) {
  const g = createGame(level);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  if (gate) Object.assign(g.bucket, { full: true, dy: level.bucket.drop });
  if (door) g.wheel.progress = 1;
  if (well) sensors[PROBE.WELL * 4] = T.wellFull;
  // The flooded shaft has its raft at the top already, and a sensor that keeps it there.
  if (flooded) {
    sensors[PROBE.RAFT * 4] = T.raftFull;
    Object.assign(g.rafts[0], { rise: raft.travel, fill: 1, y: raftTop(raft, raft.travel) });
  }
  // A flooded pit or shaft is stood in for by still water up to its brim: the player's three
  // sensors read as if each box were that far under, with no delay.
  // The shaft hangs over the pit, so it is asked about first: under its floor is the pit's water.
  const waters = [];
  if (flooded) waters.push({ x0: shaft.x0, x1: shaft.x1, surface: shelf, bed: shaft.floor });
  if (flood) waters.push({ x0: level.pit.x * TILE, x1: (level.pit.x + level.pit.w) * TILE, surface: level.pit.y * TILE, bed: Infinity });
  const full = (T.playerW / CELL) * (T.playerH / CELL) * T.rest;
  const feel = () => {
    const p = g.player;
    const cx = p.x + T.playerW / 2;
    const top = Math.floor(p.y / CELL) * CELL;
    const water = waters.find((w) => cx > w.x0 && cx < w.x1 && top < w.bed);
    const under = (y) => (water ? Math.max(0, Math.min(1, (y + T.playerH - water.surface) / T.playerH)) * full : 0);
    seen[PROBE.PLAYER * 4 + 1] = top / CELL;
    sensors[PROBE.ABOVE * 4] = under(top - T.playerH);
    sensors[PROBE.PLAYER * 4] = under(top);
    sensors[PROBE.BELOW * 4] = under(top + T.playerH);
  };
  return { g, sensors, seen, feel };
}

// `from` puts the player somewhere other than the start before the search begins.
function explore(opts, seed = 7, from = null) {
  const { g, sensors, seen, feel } = stage(opts);
  const rnd = mulberry32(seed);
  const tick = (input) => {
    feel();
    step(g, input, sensors, seen, dt);
  };
  if (from) Object.assign(g.player, from, { vx: 0, vy: 0 });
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
  // Every way found from one resting place to another, by key, so that it can be asked afterwards
  // whether each place has a way back to where the search began.
  const ways = new Map();
  let leaving = null;
  const rest = () => {
    const p = g.player;
    if (!(p.onGround || p.wet > 0.4)) return;
    const s = save();
    const k = key(s);
    if (leaving !== null) ways.get(leaving).add(k);
    if (visited.has(k)) return;
    visited.set(k, s);
    ways.set(k, new Set());
    does.set(k, new Set());
    queue.push(s);
  };
  // What each resting place's own flights touched: valves by index, and the exit.
  const does = new Map();
  const touch = (what) => leaving !== null && does.get(leaving).add(what);
  const note = () => {
    const p = g.player;
    g.valves.forEach((v, i) => {
      if (v.open) found.valves.add(i);
      if (p.x < v.x + v.w && p.x + T.playerW > v.x && p.y < v.y + v.h && p.y + T.playerH > v.y) touch(i);
    });
    if (g.won) touch('exit');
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
  const began = key(save());
  while (queue.length) {
    const from = queue.shift();
    leaving = key(from);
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
  // Nowhere to be stuck: from every resting place, through others, the player can still do all
  // that could be done from where the search began, every valve and the exit if it is open.
  // Getting back to the start is not asked, because the level is meant to be one way past the
  // lift. What each place can do is what its own flights touched and all its ways lead to,
  // worked out by going round until nothing more is learnt.
  let more = true;
  while (more) {
    more = false;
    for (const [a, to] of ways) {
      const mine = does.get(a);
      for (const b of to) for (const w of does.get(b) ?? []) if (!mine.has(w)) mine.add(w), (more = true);
    }
  }
  // A valve whose work the stage stands in for is done already, and is not asked for again.
  const done = [opts.gate && 0, opts.well && 1, opts.door && 2, opts.shaft && level.valves.length - 1].filter((v) => v !== false && v !== undefined);
  const all = [...does.get(began)].filter((w) => !done.includes(w));
  found.stuck = [...visited.keys()].filter((k) => all.some((w) => !does.get(k).has(w))).map((k) => visited.get(k).p);
  found.rested = [...visited.values()].map((s) => s.p);
  return found;
}

const rise = maxRise();
console.log(`one tank of fuel lifts the player ${rise.toFixed(1)}px (${(rise / TILE).toFixed(1)} tiles)\n`);

const area2 = level.gate.x * TILE + 24;
const upper = level.door.x * TILE - 40;
const beyondDoor = (level.door.x + level.door.w) * TILE + 4;
// The stage each gem is meant for, in the level's order: the bucket's five, the gate's, the
// lift's three, the door's, the two the flooded pit gives, and the cache at the top of the shaft.
const STAGES = [{}, { gate: true }, { gate: true, well: true }, { gate: true, well: true, door: true }, { gate: true, well: true, door: true, flood: true }];
STAGES.push({ ...STAGES[4], shaft: true });
const NAMES = ['start', 'gate open', 'well full', 'door open, pit dry', 'pit flooded, shaft dry', 'shaft flooded'];
const GEM_STAGE = [0, 0, 0, 0, 0, 1, 2, 2, 2, 3, 4, 4, 5, 5, 5, 5];
const [, , , DRY_PIT, DRY_SHAFT, WET_SHAFT] = STAGES;
const SECRET = level.valves.length - 1;
// Where a player might be left by the shaft: on the shelf at its top, under the raft at the top
// of its travel, and on the dry floor between the raft and the wall.
const onShelf = { x: shaft.x0 - 40, y: shelf - T.playerH };
const underRaft = { x: raft.x + 4, y: raftTop(raft, raft.travel) + raft.h };
const besideRaft = { x: raft.x + raft.w + 2, y: shaft.floor - T.playerH };
const atTop = (s) => s.x + T.playerW > onShelf.x - 8 && s.x < shaft.x1 && s.y + T.playerH <= shelf + CELL;
const where = (list) => list.slice(0, 6).map((s) => `${Math.round(s.x)},${Math.round(s.y)}`).join(' ') || 'none';
const stuckChecks = STAGES.map((opts, n) => [`${NAMES[n]}: nowhere to be stuck`, opts, (f) => [!f.stuck.length, `stuck at ${where(f.stuck)}`]]);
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
  // The secret shaft: found from the far bank, worked by its own valve, and the only way to the top.
  ['door open, pit dry: the secret shaft\'s valve out of reach', DRY_PIT, (f) => !f.valves.has(SECRET)],
  ['pit flooded: the secret shaft\'s valve reachable', DRY_SHAFT, (f) => f.valves.has(SECRET)],
  ['shaft dry: nowhere to stand at the top of it', DRY_SHAFT, (f) => [!f.rested.some(atTop), `${f.rested.filter(atTop).length} places`]],
  ['shaft flooded: the raft reaches the shelf', WET_SHAFT, (f) => [f.rested.some(atTop), `${f.rested.filter(atTop).length} places at the top`]],
  ['shaft flooded: the exit still reachable', WET_SHAFT, (f) => f.exit],
  ...stuckChecks,
  // The water cannot go once it is in, but if it did, the shelf would still have a way down.
  ['the shelf with the shaft dry: the way out reachable', DRY_SHAFT, (f) => [f.exit && !f.stuck.length, `stuck at ${where(f.stuck)}`], onShelf],
  ['under the raft at the top: the way out reachable', WET_SHAFT, (f) => [f.exit && !f.stuck.length, `stuck at ${where(f.stuck)}`], underRaft],
  ['beside the raft in the dry shaft: the way out reachable', DRY_SHAFT, (f) => [f.exit && !f.stuck.length, `stuck at ${where(f.stuck)}`], besideRaft],
  ...gemChecks,
];

let failed = 0;
const cache = new Map();
for (const [name, opts, ok, from = null] of checks) {
  const k = JSON.stringify([opts, from]);
  if (!cache.has(k)) cache.set(k, explore(opts, 7, from));
  const f = cache.get(k);
  const said = ok(f);
  const [pass, detail] = Array.isArray(said) ? said : [said, ''];
  if (!pass) failed++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}   (${detail ? detail + '; ' : ''}valves ${[...f.valves].map((v) => v + 1).join(',') || 'none'}, gems ${[...f.gems].sort((a, b) => a - b).map((v) => v + 1).join(',') || 'none'}, furthest x ${Math.round(f.maxX)}px, ${f.rests} resting places)`);
}
process.exit(failed ? 1 : 0);
