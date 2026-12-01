// Checks a level against the jetpack, with no page and no GPU: at each of the level's stages,
// what must be reachable is, what must be locked is, and there is nowhere to be stuck. Run it
// after changing a number in tuning.js or a wall in a level, to know the level can still be
// finished and cannot be skipped.
//
// The stages are the level's own data (`stages`, from its file in src/levels/): each names the
// parts already worked, which each kind knows how to stand in for without the liquid (`work`),
// what must be reached and what must not, and may name the gifts the player holds while it is
// searched (`holds`, a list of names: the stage's game assumes them, as a level's `assumes` are,
// so a level with an improvement in it is proved in two halves, before and after it is found).
// Nothing here knows what a bucket or a raft is.
//
// It explores by playing: from every place the player can stand it tries a few hundred random
// flights and walks, and keeps each new place they come to rest. Where the down burn can matter (in
// water, and over ice it can reach: where the game wants its button) it presses that too, since a
// dive reaches places a float does not and a burn in place goes down through what it stands on. That finds what can be
// reached; it cannot prove something is out of reach, only that a great many tries did not get there.
//
//   node tools/reach.mjs              level one's stages, pass or fail
//   node tools/reach.mjs --level id   another level's
//   node tools/reach.mjs --map        the level drawn as text first
//
// A check of a kind of its own (tools/kinds/) imports `explore` and `met` to search a made-up
// level with made-up kinds; run as a command, this file proves a level of the registry. And
// tools/wander.mjs imports `exploreFrom`, the same search begun from a snapshot of a game in play
// with the water where it lay, to ask whether the player could be stuck where a wander has got to.
import './steady.mjs';
import { pathToFileURL } from 'node:url';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { buildLevel, mulberry32, TILE, CELL, levelSize, ROCK, METAL, GLASS, GRATE, DRAINPIT, LIP, ICE } from '../src/level.js';
import { createGame, step, snapshot, restore, probeRects, PROBE, PROBES, TINT } from '../src/game.js';
import * as KINDS from '../src/parts/index.js';
import { T } from '../src/tuning.js';
import { lintLevel } from '../src/levels/index.js';

const dt = T.step;

// The game a stage is searched in: the level, assuming besides its own whatever the stage holds.
const gameOf = (level, kinds, holds = []) => createGame(holds.length ? { ...level, assumes: [...(level.assumes ?? []), ...holds] } : level, kinds);

// How high one tank of fuel lifts the player off flat ground, measured rather than worked out.
function maxRise(level, kinds = KINDS) {
  const g = gameOf(level, kinds);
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

// A stage is the level with some of its parts already worked, each as its kind says: its state
// put as if the liquid had done it, its sensors reading what they would, step after step, and
// any water it would leave standing felt by the player.
function stage(level, kinds, worked, holds, put = {}) {
  const kindOf = (part) => kinds[part.kind];
  const g = gameOf(level, kinds, holds);
  // A part whose kind has no `work` (a valve) is put as it stands once thrown by a stage that says so: `put: { id: { field: value } }`, no part else touched.
  for (const [id, fields] of Object.entries(put)) Object.assign(g.byId[id], fields);
  // Long enough to hold each sensor's yellow and green too, which a `work`'s reading may say, and which are nought when it says none.
  const sensors = new Float32Array(PROBES * 6);
  const seen = new Float32Array(PROBES * 4);
  const waters = [];
  for (const id of worked) {
    const part = g.byId[id];
    const done = kindOf(part).work?.(part) ?? {};
    (done.readings ?? []).forEach(([count, vx, vy, yellow = 0, green = 0], j) => {
      sensors.set([count, vx, vy], (part.slot + j) * 4);
      sensors.set([yellow, green], TINT + (part.slot + j) * 2);
    });
    if (done.water) waters.push(done.water);
  }
  // Still water stood in for by its surface: the player's three sensors read as if each box were
  // that far under, with no delay. Where one body hangs over another (a shaft over a pit), the
  // player is in the one with the higher bed, so that is asked about first. Beside what the
  // worked parts leave standing is what a part holds as it is now (`water`, asked every step): a
  // tank holds its water until its plug is opened, and a player dropped into it floats.
  const holding = g.parts.filter((p) => kindOf(p).water).map((p) => [kindOf(p).water, p]);
  const full = (T.playerW / CELL) * (T.playerH / CELL) * T.rest;
  waters.sort((a, b) => a.bed - b.bed);
  let now = waters;
  const feel = () => {
    const p = g.player;
    const cx = p.x + T.playerW / 2;
    const top = Math.floor(p.y / CELL) * CELL;
    if (holding.length) {
      now = waters.slice();
      for (const [water, part] of holding) {
        const w = water(part);
        if (w) now.push(w);
      }
      now.sort((a, b) => a.bed - b.bed);
    }
    const water = now.find((w) => cx > w.x0 && cx < w.x1 && top < w.bed);
    const under = (y) => (water ? Math.max(0, Math.min(1, (y + T.playerH - water.surface) / T.playerH)) * full : 0);
    seen[PROBE.PLAYER * 4 + 1] = top / CELL;
    sensors[PROBE.ABOVE * 4] = under(top - T.playerH);
    sensors[PROBE.PLAYER * 4] = under(top);
    sensors[PROBE.BELOW * 4] = under(top + T.playerH);
  };
  return { g, sensors, seen, feel };
}

// A player in water moving up or down slower than this, in pixels a second, is floating where they
// are, and could stay there to fill the tank.
const FLOATING = 12;

const overlaps = (p, r) => p.x < r.x + r.w && p.x + T.playerW > r.x && p.y < r.y + r.h && p.y + T.playerH > r.y;

// `from` puts the player somewhere other than the start before the search begins. `kinds` is
// every kind there is, unless a check hands it others besides, as `createGame` takes them.
export function explore(level, { worked, reach, not, from = null, holds = [], put = {} }, kinds = KINDS, seed = 7, { least = 0 } = {}) {
  const { g, sensors, seen, feel } = stage(level, kinds, worked, holds, put);
  const tick = (input) => {
    feel();
    step(g, input, sensors, seen, dt);
  };
  if (from) Object.assign(g.player, from, { vx: 0, vy: 0 });
  for (let i = 0; i < 30; i++) tick({});
  const { found, visited, ways, does, began } = search(g, tick, kinds, { watch: [...reach, ...not], seed, least });

  // Nowhere to be stuck: from every resting place, through others, the player can still do all
  // that could be done from where the search began: every goal, but those the stage has worked
  // already. Getting back to the start is not asked, because a level may be one way. What each
  // place can do is what its own flights touched and all its ways lead to, worked out by going
  // round until nothing more is learnt.
  let more = true;
  while (more) {
    more = false;
    for (const [a, to] of ways) {
      const mine = does.get(a);
      for (const b of to) for (const w of does.get(b) ?? []) if (!mine.has(w)) mine.add(w), (more = true);
    }
  }
  // A search that began where the player cannot come to rest (falling, after the moment they
  // are given to settle) has nothing to measure the rest against, and that is said as stuck.
  found.unsettled = !does.has(began);
  const all = [...(does.get(began) ?? [])].filter((w) => !worked.includes(w));
  const lost = [...visited.keys()].filter((k) => all.some((w) => !does.get(k).has(w)));
  found.stuck = lost.map((k) => visited.get(k).p);
  // What each place it is stuck at can no longer do, for whoever has to find out why.
  found.places = visited;
  // Every way found from one resting place to another, by their keys, and where the search began, for a tool that asks what can be come back to (tools/novice/).
  found.ways = ways;
  found.began = began;
  found.lost = lost.map((k) => ({ x: Math.round(visited.get(k).p.x), y: Math.round(visited.get(k).p.y), lost: all.filter((w) => !does.get(k).has(w)) }));
  return found;
}

// The game of a stage and its step, and a way to put a kept place back into it, for a tool that flies in it itself (tools/novice/): nothing of a search. A place
// kept by `explore` (`found.places`) is put back with `put(place.s)`.
export function bench(level, { worked = [], holds = [], put = {} } = {}, kinds = KINDS) {
  const { g, sensors, seen, feel } = stage(level, kinds, worked, holds, put);
  const tick = (input) => {
    feel();
    step(g, input, sensors, seen, dt);
  };
  for (let i = 0; i < 30; i++) tick({});
  return { g, tick, take: () => snapshot(g), put: (s) => (restore(g, s), (g.won = false)) };
}

// The search itself, from wherever `g` stands once it has settled, stepped by `tick`: from every
// place the player can come to rest it tries `trials` flights and walks, and keeps each new place
// they come to rest. `watch` is the ids whose rising `out` is noted as reached, beside the goals.
// Every place it keeps was come to from where it began, so a goal that any flight touched can be
// got to from there; `wanted`, a list of goals' ids, ends the search as soon as every one of them
// has been touched, which is all that a search from a snapshot asks (`exploreFrom`). A stage
// leaves it out and searches to the end, so that it can say where the player would be stuck.
// `places` are targets that are places (`rest` and `past`, as a stage's are), each touched by its
// `say` once met; a part watched is touched by its id once its `out` has risen, so that `wanted`
// may name a part that is no goal (a gift's plinth) and a place. A stage asks for neither.
// `least` is the fewest steps a random flight holds its controls before changing them: nought leaves the flights the very ones they were, and tools/novice/ asks for
// a person's (a hold of the jet is seldom shorter than a fifth of a second).
function search(g, tick, kinds, { watch = [], seed = 7, trials = 50, wanted = null, places = [], least = 0 }) {
  const kindOf = (part) => kinds[part.kind];
  const rnd = mulberry32(seed);
  // What the player must never lose the way to: every part whose kind says so.
  const goals = g.parts.filter((p) => kindOf(p).goal);
  const boxes = goals.map((goal) => [kindOf(goal).box, goal]);
  // What is watched for being reached: the parts the stage names, and the goals, which are said.
  const asked = new Set(watch.filter((t) => typeof t === 'string'));
  const watched = g.parts.filter((p) => asked.has(p.id) || kindOf(p).goal);
  const found = { reached: new Set(), maxX: 0, rests: 0 };
  // Every goal that any flight has touched, from anywhere, for a search that ends once it has them all.
  const touched = new Set();
  // A resting place is kept with the whole of the game as it was there (`snapshot`): every part,
  // every field, what is held and the pack, so that what one trial flight did (a gift taken, a
  // lever thrown, ice melted, a crate shoved) is not still so in the next, which sets off from the
  // same place. It is kept with a full tank: standing or floating there a moment longer would fill it.
  // But for a place in water that the player is passing through, not floating at: the float carries
  // them up from it (or a plunge down through it), so they cannot stay there to fill the tank, and it
  // is kept with what is left in it. Kept full, a dive could be made deeper and deeper by diving
  // again from where the float after the last one was caught.
  let dove = false;
  const save = () => {
    const s = snapshot(g);
    const sunk = !s.player.onGround && s.player.wet > 0.4 && (dove || Math.abs(s.player.vy) > FLOATING);
    Object.assign(s.player, { fuel: sunk ? s.player.fuel : 1, vx: 0 });
    return { p: s.player, s };
  };
  const load = (s) => {
    restore(g, s.s);
    // The game stops counting at the exit, and the search goes on past it.
    g.won = false;
  };
  // Places closer together than this are counted as one, or the search never ends.
  const key = (s) => keyAt(s.p);
  const keyAt = (p) => `${Math.round(p.x / 12)},${Math.round(p.y / 8)}`;
  const visited = new Map();
  const queue = [];
  // Every way found from one resting place to another, by key, so that it can be asked afterwards
  // whether each place has a way back to where the search began.
  const ways = new Map();
  // What each resting place's own flights touched of the goals, by id.
  const does = new Map();
  let leaving = null;
  const rest = () => {
    const p = g.player;
    // A player held under by their own down burn is in the middle of a dive, and not at rest: it is
    // kept where the dive ends, as the float takes them, or where they land.
    if (!(p.onGround || p.wet > 0.4) || p.burning) return;
    for (const t of places) if (t.rest && inBox(t.rest)(p)) touched.add(say(t));
    const k = keyAt(p);
    if (leaving !== null) ways.get(leaving).add(k);
    if (visited.has(k)) return;
    // The game is copied only for a place not seen before, which is the one time it is kept.
    const s = save();
    visited.set(k, s);
    ways.set(k, new Set());
    does.set(k, new Set());
    queue.push(s);
  };
  const note = () => {
    const p = g.player;
    // A part is reached once its `out` has risen: a valve opened, a gem taken, the exit come to.
    for (const part of watched) if (part.out > 0) found.reached.add(part.id);
    for (const t of places) if (t.past !== undefined && p.x >= t.past) touched.add(say(t));
    if (leaving !== null)
      for (const [box, goal] of boxes)
        if (overlaps(p, box(goal))) {
          does.get(leaving).add(goal.id);
          touched.add(goal.id);
        }
    found.maxX = Math.max(found.maxX, p.x);
  };
  const done = () => wanted !== null && wanted.every((id) => touched.has(id) || found.reached.has(id));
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
  // And from a place where the down burn can matter, a burn held all the way down (a dive, or a burn
  // in place through what is underfoot) straight and either way, tried besides the rest: a dive held
  // until the tank is dry, and then the float that takes the player back up with it still held.
  const diving = [() => ({ down: true }), () => ({ down: true, right: true }), () => ({ down: true, left: true })];
  const began = key(save());
  while (queue.length && !done()) {
    const from = queue.shift();
    leaving = key(from);
    load(from);
    const dives = g.wants.down ? diving.length : 0;
    for (let trial = 0; trial < trials + dives && !done(); trial++) {
      load(from);
      dove = false;
      let input = {};
      let hold = 0;
      // Standing still is tried for long enough to ride the lift its whole way; a flight is over in under three seconds.
      const steps = trial === 0 ? 420 : 170;
      const dive = trial - fixed.length;
      for (let i = 0; i < steps; i++) {
        if (trial < fixed.length) input = fixed[trial]();
        else if (dive < dives) input = diving[dive]();
        else if (hold-- <= 0) {
          hold = Math.max(least, 4 + Math.floor(rnd() * 30));
          const d = rnd();
          input = { left: d < 0.35, right: d > 0.55, jet: rnd() < 0.55 };
          // The down burn is drawn only where it can matter, so that elsewhere the flights are
          // the very ones they were before there was one.
          if (g.wants.down) input.down = rnd() < 0.4;
        }
        tick(input);
        dove ||= g.player.burning;
        note();
        if (i % 20 === 19) rest();
      }
      rest();
    }
  }
  found.rests = visited.size;
  found.rested = [...visited.values()].map((s) => s.p);
  return { found, visited, ways, does, began, touched };
}

// A search from a snapshot of a game in play, as tools/wander.mjs asks it: from exactly where the
// player is, with every part as it is there, can each goal in `wanted` (a list of ids) still be
// got to? A wanted target may also be a part that is no goal (a gift's plinth: got to once its
// `out` rises) or a place, as a stage names one (`{ say, rest }` or `{ say, past }`), and is then
// said by its `say` in what is given back. `snap` is what `snapshot` in src/game.js gives, carried across from the page, and
// `water` is where the liquid lay when it was taken: `{ cells }`, the particles in each 2px cell
// of the level, row by row, as `sluice.water()` gives it.
//
// The water is taken as still, and as lying where it lay. Every sensor reads what the real one
// would read of it, with no delay: the player's three boxes and every part's, so that a vessel
// half full is half full, a pool sloshed somewhere odd floats the player there, and a raft or a
// well stands where its water holds it. What water does by moving is not there: a stream that
// would push the player is a column of still water to float in, a wheel that only falling water
// turns stays as wound as it was, and a tank opened in the search keeps its water. A source that
// carries the player with its running water (one whose kind is a source and whose `work` stands it
// in for by still water: a fountain) is stood in for so while it is on, as the stages stand it in
// for, since its column read as still is too thin to lift anyone. Water frozen where the mask is
// ice is not counted, as no sensor counts it.
//
// It searches as a stage is searched, `trials` flights from each resting place, and stops once
// every wanted goal has been touched. It gives back `touched` and `lost` (the wanted goals no
// flight came to), `rests`, `unsettled` (the player never came to rest, so nothing could be
// asked, and every wanted goal is given back as lost), and how many steps the search took.
export function exploreFrom(level, snap, water, { wanted, seed = 7, trials = 50 } = {}, kinds = KINDS) {
  const kindOf = (part) => kinds[part.kind];
  const g = createGame(level, kinds);
  restore(g, snap);
  g.won = false;
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const rects = new Float32Array(PROBES * 4);
  const count = waterCounter(level, water.cells, kinds);
  // The still water that stands in for a running source that carries the player, asked of a copy
  // of the part, so that asking does not work the game's own.
  const carriers = g.parts
    .filter((p) => kindOf(p).source && kindOf(p).work)
    .map((p) => [p, kindOf(p).work(structuredClone(p))?.water])
    .filter(([, w]) => w);
  const full = (T.playerW / CELL) * (T.playerH / CELL) * T.rest;
  let steps = 0;
  const tick = (input) => {
    probeRects(g, rects);
    for (let i = 0; i < PROBES; i++) {
      sensors[i * 4] = count(g.mask, rects[i * 4], rects[i * 4 + 1], rects[i * 4 + 2], rects[i * 4 + 3]);
      sensors[i * 4 + 1] = 0;
      sensors[i * 4 + 2] = 0;
    }
    seen.set(rects);
    // Where a carrier is on and the player is over it, their boxes read at least what its still
    // water would give them, as a stage's `feel` reads it.
    const p = g.player;
    const cx = p.x + T.playerW / 2;
    const top = Math.floor(p.y / CELL) * CELL;
    for (const [part, w] of carriers) {
      if (!(part.out >= 0.5 && cx > w.x0 && cx < w.x1 && top < w.bed)) continue;
      const under = (y) => Math.max(0, Math.min(1, (y + T.playerH - w.surface) / T.playerH)) * full;
      sensors[PROBE.ABOVE * 4] = Math.max(sensors[PROBE.ABOVE * 4], under(top - T.playerH));
      sensors[PROBE.PLAYER * 4] = Math.max(sensors[PROBE.PLAYER * 4], under(top));
      sensors[PROBE.BELOW * 4] = Math.max(sensors[PROBE.BELOW * 4], under(top + T.playerH));
    }
    step(g, input, sensors, seen, dt);
    steps++;
  };
  // The player is given time to come to rest first, as a stage's is, and more of it, since a
  // snapshot may be taken in the middle of a flight high over the floor.
  for (let i = 0; i < 600 && (i < 30 || !(g.player.onGround || g.player.wet > 0.4)); i++) tick({});
  // A wanted target may be a part that is no goal, got to once its `out` rises, or a place (a
  // stage's `rest` or `past`), got to once met; each is said by its id or its `say`.
  const ids = wanted.filter((t) => typeof t === 'string');
  const places = wanted.filter((t) => typeof t !== 'string');
  const names = wanted.map(say);
  const { found, does, began, touched } = search(g, tick, kinds, { seed, trials, wanted: names, watch: ids, places });
  const unsettled = !does.has(began);
  const got = (n) => touched.has(n) || found.reached.has(n);
  return { touched: names.filter(got), lost: unsettled ? names : names.filter((n) => !got(n)), rests: found.rests, unsettled, steps, maxX: Math.round(found.maxX) };
}

// How many particles lie in a box of cells, from the count of them in every cell: what a sensor
// would read of still water there. Cells that are ice in the mask as it is now are left out, as
// the liquid leaves out a frozen particle. A level with no part that makes a field of cells can
// have no ice, so its boxes are four reads of a running sum; one with fields counts cell by cell.
function waterCounter(level, cells, kinds) {
  const { gw, gh } = levelSize(level);
  if (cells.length !== gw * gh) throw new Error(`the water map has ${cells.length} cells, and the level has ${gw * gh}`);
  const clip = (x0, y0, x1, y1) => [Math.max(0, Math.trunc(x0)), Math.max(0, Math.trunc(y0)), Math.min(gw, Math.trunc(x1)), Math.min(gh, Math.trunc(y1))];
  if ((level.parts ?? []).some((p) => kinds[p.kind]?.field)) {
    return (mask, ...box) => {
      const [x0, y0, x1, y1] = clip(...box);
      let n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!(mask[y * gw + x] & ICE)) n += cells[y * gw + x];
      return n;
    };
  }
  const row = gw + 1;
  const sum = new Int32Array(row * (gh + 1));
  for (let y = 0; y < gh; y++) {
    let run = 0;
    for (let x = 0; x < gw; x++) {
      run += cells[y * gw + x];
      sum[(y + 1) * row + x + 1] = sum[y * row + x + 1] + run;
    }
  }
  return (mask, ...box) => {
    const [x0, y0, x1, y1] = clip(...box);
    if (x0 >= x1 || y0 >= y1) return 0;
    return sum[y1 * row + x1] - sum[y0 * row + x1] - sum[y1 * row + x0] + sum[y0 * row + x0];
  };
}

// A target is reached when: a part's id, its `out` has risen; `past`, the player has been at
// least that far right; `rest`, the player has come to rest with the middle of their feet in the
// box, exclusive on every side but the bottom.
const inBox = ([x0, y0, x1, y1]) => (p) => {
  const cx = p.x + T.playerW / 2;
  const feet = p.y + T.playerH;
  return cx > x0 && cx < x1 && feet > y0 && feet <= y1;
};
export const met = (target, f) => {
  if (typeof target === 'string') return f.reached.has(target);
  if (target.past !== undefined) return f.maxX >= target.past;
  return f.rested.some(inBox(target.rest));
};
const say = (target) => (typeof target === 'string' ? target : (target.say ?? JSON.stringify(target)));
const list = (targets) => targets.map(say).join(', ');

// Every stage of a level of the registry's kinds searched at once, each on a thread of its own, as
// many at a time as the machine has cores: each search is what `explore` finds, the same however
// many run beside it, and a level's stages take the time of the longest instead of all of them.
// Gives back each stage's findings in the stages' order, as `explore` does but for `places`.
export async function exploreEach(level, stages) {
  const out = new Array(stages.length);
  let next = 0;
  const run = async () => {
    while (next < stages.length) {
      const i = next++;
      out[i] = await new Promise((done, fail) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { level, stage: stages[i] } });
        w.once('message', done);
        w.once('error', fail);
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(stages.length, Math.max(1, availableParallelism() - 1)) }, run));
  return out;
}
if (!isMainThread && workerData?.stage) {
  const { places, ...found } = explore(workerData.level, workerData.stage);
  parentPort.postMessage(found);
}

// Run as a command: the level named, or level one, stage by stage.
if (isMainThread && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

async function main() {
  const arg = (name) => {
    const i = process.argv.indexOf(name);
    return i < 0 ? null : process.argv[i + 1];
  };
  const level = buildLevel(arg('--level') ?? 'one');

  if (process.argv.includes('--map')) {
    const glyph = { [ROCK]: '#', [METAL]: 'M', [GLASS]: '|', [GRATE]: '=', [DRAINPIT]: 'v', [LIP]: '[' };
    const { w, h } = levelSize(level);
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) row += glyph[level.tiles[y * w + x]] ?? ' ';
      console.log(row);
    }
  }

  const stages = level.stages ?? [];
  let failed = 0;
  const report = (name, pass, detail = '') => {
    if (!pass) failed++;
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
  };

  // What the stages name must be in the level, and every gem must be somewhere a stage asks for.
  const ids = new Set(level.parts.map((p) => p.id));
  const named = stages.flatMap((s) => [...s.worked, ...s.reach, ...s.not].filter((t) => typeof t === 'string'));
  const strays = named.filter((id) => !ids.has(id));
  report('every part a stage names is in the level', stages.length > 0 && !strays.length, strays.length ? `not in it: ${[...new Set(strays)].join(', ')}` : `${stages.length} stages`);
  const takes = level.parts.filter((p) => KINDS[p.kind]?.tally && KINDS[p.kind]?.touch).map((p) => p.id);
  const asked = new Set(stages.flatMap((s) => s.reach));
  const unasked = takes.filter((id) => !asked.has(id));
  report('every gem has a stage', !unasked.length, unasked.length ? `none asks for ${unasked.join(', ')}` : `${takes.length} of them`);

  // The kit's rules asked of the level as it stands (tools/lint.mjs breaks each on a made-up one): among them
  // that a lever drives something, and that a stage which works a pit a pump fills works the pump's part, so
  // that a proof cannot pass with a lever unwired from the pipe it is said to turn.
  const lessons = lintLevel(level);
  report("the level meets the kit's rules, and its stages work what they depend on", !lessons.length, lessons.join(' / '));

  const rise = maxRise(level);
  console.log(`one tank of fuel lifts the player ${rise.toFixed(1)}px (${(rise / TILE).toFixed(1)} tiles)\n`);

  const where = (list) => list.slice(0, 6).map((s) => `${Math.round(s.x)},${Math.round(s.y)}`).join(' ') || 'none';
  const all = await exploreEach(level, stages);
  for (const [i, s] of stages.entries()) {
    const f = all[i];
    const tail = `reached ${[...f.reached].filter((id) => ids.has(id)).join(',') || 'nothing'}, furthest x ${Math.round(f.maxX)}px, ${f.rests} resting places`;
    const short = s.reach.filter((t) => !met(t, f));
    if (s.reach.length) report(`${s.name}: ${list(s.reach)} reachable`, !short.length, short.length ? `not reached: ${list(short)}` : '');
    const leaks = s.not.filter((t) => met(t, f));
    if (s.not.length) report(`${s.name}: ${list(s.not)} not yet`, !leaks.length, leaks.length ? `reached: ${list(leaks)}` : '');
    report(`${s.name}: nowhere to be stuck`, !f.stuck.length && !f.unsettled, `${f.unsettled ? 'the search began where the player cannot rest; ' : ''}stuck at ${where(f.stuck)}; ${tail}`);
  }
  process.exit(failed ? 1 : 0);
}
