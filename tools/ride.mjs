// A body carried down a channel by a stream, measured: how many of twenty set down at the head of a running stream with no control
// held reach a box at its foot within 120 seconds of the game's clock, in how long, and where one that does not stops. By hand, on the
// GPU (never the CPU adapter), in a made-up level (tools/ride/level.js, served by tools/kinds/lab.js); no check runs it. It says
// what happened and decides nothing.
//
//   node tools/ride.mjs --list                      the channels there are, and their shapes
//   node tools/ride.mjs --level seventeen [--walk] [--cave k]   the ride in the real level, twenty starts: with nothing held (a figure) or under the walking rule (the bar); tools/ride/real.mjs says how
//   node tools/ride.mjs --channel first             twenty starts of one channel and its stream's depth, as a table, and raw output in --out
//   --starts 20     how many starts            --limit 120   the game's seconds a start is given      --settle 20   the game's seconds the stream
//   --probe         the stream alone: depth and speed of each shelf, no starts      runs before the player is set down
//   --shots dir     a picture of the stream running at each of three shelves, at 960x540
//   --out file      the raw output as JSON (default tmp/ride-<channel>.json)
//   --gift keel     the made-up level assumes this gift (src/parts/upgrade.js), held from the first step, as a real level's `assumes` is; none if not said
//   --tune k=v,k=v  numbers of src/tuning.js set in the page before anything runs, to ask what a rule changed would do (frictionGround=0:
//                   a ground that does not hold a body); what was set is said with the result
//
// Each start is one restart of the game in one page (the liquid reset, the tank full, the lamp that opens it thrown again), the stream
// let run `--settle` seconds of the game's clock at four times speed with the player in a closed chamber away from it, and then the
// player put at the head under the mouth with every control up and the game stepped as at real time (a step a frame, the pilot's
// `realTime`, since a reading of the liquid lands a frame or two late and four times speed makes that eight steps) while it is watched.
// What is noted is noted once a step, in the page, from the pilot's desk. Arriving is the middle of the body inside the foot's box.
import './steady.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { openLab } from './kinds/lab.js';
import { layout } from './ride/level.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const TILE = 8;

// The channels, by name: what each is for and its shape (tools/ride/level.js says what a field is).
export const CHANNELS = {
  first: { about: 'as the brief drew it: five shelves of 14, 10, 16, 8 and 12 tiles, corridors 5 tall, a mouth 2 wide', shape: {} },
  sill1: { about: 'the first with a sill one tile high at each shelf\'s lip', shape: { sill: 1 } },
  sill2: { about: 'the first with a sill two tiles high at each lip, corridors 6 tall', shape: { sill: 2, hh: 6 } },
  sill3: { about: 'the first with a sill three tiles high at each lip, corridors 7 tall', shape: { sill: 3, hh: 7 } },
  deep2: { about: 'five shelves of 6 tiles, a sill two tiles high at each lip, corridors 6 tall', shape: { lengths: [6, 6, 6, 6, 6], sill: 2, hh: 6 } },
  deep3: { about: 'five shelves of 6 tiles, a sill three tiles high at each lip, corridors 7 tall', shape: { lengths: [6, 6, 6, 6, 6], sill: 3, hh: 7 } },
  deep3t: { about: 'deep3 with a bigger tank (14 by 9 inside, about 3,900 particles)', shape: { lengths: [6, 6, 6, 6, 6], sill: 3, hh: 7, tank: [14, 9] } },
  roof2: { about: 'five shelves of 6 tiles, corridors 2 tall (a roof a body\'s height over the bed, so the stream fills them), no sill', shape: { lengths: [6, 6, 6, 6, 6], hh: 2 } },
  roof3: { about: 'five shelves of 6 tiles, corridors 3 tall, no sill', shape: { lengths: [6, 6, 6, 6, 6], hh: 3 } },
  wide4: { about: 'the first with a mouth four tiles wide', shape: { mouth: 4 } },
  wide4s1: { about: 'a mouth four tiles wide and a sill one tile high at each lip', shape: { mouth: 4, sill: 1 } },
};

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN;
};
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-');

// Which shelf a point of the level (pixels) is in: from its corridor's first row down to the next's.
const shelfAt = (L, y) => {
  const row = y / TILE;
  let k = -1;
  for (const r of L.rows) if (row >= r.top) k = r.k;
  return row < L.rows[0].top ? -1 : k;
};

// The stream alone: for each shelf, the water over a stretch of its bed clear of where it lands and where it falls (three tiles from either
// end), from a census. Its depth two ways: the particles there spread over the stretch at a rest density (T.rest a 2 px cell), and the
// height over the bed of the highest particle bar the top two in a hundred (spray). And their mean speed along the stream.
function depthOf(L, all, rest = 2) {
  return L.rows.map((r) => {
    const x0 = (r.lo + 3) * TILE;
    const x1 = (r.hi - 2) * TILE;
    const y0 = r.top * TILE;
    const y1 = r.bed * TILE;
    const here = all.filter((p) => p[4] > 0.5 && p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1);
    const ys = here.map((p) => p[1]).sort((a, b) => a - b);
    const top = ys.length ? ys[Math.floor(ys.length * 0.02)] : y1;
    return {
      n: here.length,
      count: here.length / ((x1 - x0) * (rest / 4)) / TILE,
      surface: (y1 - top) / TILE,
      speed: here.length ? (mean(here.map((p) => p[2])) * r.dir) : 0,
    };
  });
}

async function open(name, shape, mode) {
  const t = await openLab({ levels: [{ from: 'tools/ride/level.js', args: shape }], level: 'ride', mode, speed: 4 });
  return t;
}

// Restart: the liquid reset and the tank's lamp thrown again, with the player where the game starts them, in their chamber.
const begin = (t) =>
  t.read(() => {
    sluice.restart();
    sluice.game.byId.tap.out = 1;
  });

async function probe(t, L, settle, looks = 5, gap = 2) {
  await begin(t);
  await t.waitGame(settle);
  const rows = [];
  const t0 = await t.gameTime();
  for (let k = 0; k < looks; k++) {
    while ((await t.gameTime()) < t0 + k * gap) await t.page.waitForTimeout(40);
    const { at, all } = await t.censusAt();
    rows.push({ at, depth: depthOf(L, all), gone: all.filter((p) => Math.abs(p[4]) < 0.5).length, waiting: all.filter((p) => p[4] < -0.5).length, total: all.length });
  }
  return rows;
}

// The page's side: a watcher on the pilot's desk, called once every step of the game, which notes the player and the water's speed in their box
// and paces the game as at real time while it is on.
const install = (t, L, limit) =>
  t.read(async ([foot, limit]) => {
    const m = await import('/tools/plays/pilot.js');
    const run = (window.__ride = { on: false, notes: [], t0: 0, done: null });
    m.watch('ride', (g) => {
      if (!run.on) return;
      const p = g.player;
      const s = sluice.sensors;
      const n = s[0];
      run.notes.push([g.time - run.t0, p.x, p.y, p.wet, p.onGround ? 1 : 0, n > 0.5 ? s[1] / n : 0, n > 0.5 ? s[2] / n : 0, n]);
      const cx = p.x + 5;
      const cy = p.y + 7;
      if (run.done === null && cx >= foot[0] && cx < foot[2] && cy >= foot[1] && cy < foot[3]) run.done = g.time - run.t0;
      if (run.done !== null || g.time - run.t0 >= limit) {
        run.on = false;
        return;
      }
      m.realTime();
    });
  }, [[L.foot.x0 * TILE, L.foot.y0 * TILE, (L.foot.x1 + 1) * TILE, (L.foot.y1 + 1) * TILE], limit]);

const place = (t, x, y) =>
  t.read(([x, y]) => {
    sluice.teleport(x, y);
    const run = window.__ride;
    run.notes = [];
    run.done = null;
    run.t0 = sluice.game.time;
    run.on = true;
  }, [x, y]);

// One start's notes to what is said of it.
function summarise(L, notes, limit) {
  const at = (n) => ({ t: n[0], x: n[1] + 5, y: n[2] + 7, wet: n[3], ground: n[4], wvx: n[5], wvy: n[6], wn: n[7] });
  const last = notes.at(-1);
  const end = at(last);
  const tail = notes.filter((n) => n[0] >= last[0] - 5);
  const far = notes.filter((n) => n[0] >= last[0] - 20);
  const shelf = shelfAt(L, end.y);
  const entered = L.rows.map((r) => {
    const n = notes.find((q) => shelfAt(L, q[2] + 7) === r.k);
    return n ? n[0] : null;
  });
  // Where they are not stopped: how far they went in the last twenty seconds, and how long the last fifth of them stood on the ground.
  const span = far.length ? Math.hypot(Math.max(...far.map((n) => n[1])) - Math.min(...far.map((n) => n[1])), Math.max(...far.map((n) => n[2])) - Math.min(...far.map((n) => n[2]))) : 0;
  return {
    end,
    shelf,
    entered,
    movedInLast20: span,
    meanWetLast5: mean(tail.map((n) => n[3])),
    meanWaterSpeedLast5: mean(tail.map((n) => n[5] * L.rows[Math.max(0, shelf)].dir)),
    meanWaterNLast5: mean(tail.map((n) => n[7])),
    steps: notes.length,
    trace: notes.filter((n, i) => i % 60 === 0).map((n) => [Number(n[0].toFixed(1)), Math.round(n[1]), Math.round(n[2]), Number(n[3].toFixed(2)), Number(n[5].toFixed(1))]),
  };
}

async function measure(name, { starts, limit, settle, probeOnly, shots, out, mode, tune, gift }) {
  const ch = CHANNELS[name];
  if (!ch) throw new Error(`no channel "${name}": --list says which there are`);
  const L = layout(ch.shape);
  console.log(`== channel ${name}: ${ch.about}`);
  console.log(`   shelves (tiles): ${L.rows.map((r) => `${r.length}${r.dir > 0 ? '>' : '<'}`).join(' ')}, corridor ${L.s.hh} tall, mouth ${L.s.mouth}, tank ${L.s.tank.join('x')}${L.s.sill ? `, sill ${L.s.sill}` : ''}; rows from ${L.rows[0].top} to ${L.rows.at(-1).bed + 1}; foot box x ${L.foot.x0}..${L.foot.x1}, rows ${L.foot.y0}..${L.foot.y1}`);
  if (gift) console.log(`   the level assumes: ${gift}`);
  const t = await open(name, gift ? { ...ch.shape, gift } : ch.shape, mode);
  const result = { channel: name, about: ch.about, shape: L.s, gift: gift || null, mode, limit, settle, tune, starts: [] };
  try {
    if (tune.length) {
      const was = await t.read((pairs) => pairs.map(([k, v]) => {
        if (typeof sluice.tuning[k] !== 'number') throw new Error(`no number "${k}" in the tuning`);
        const before = sluice.tuning[k];
        sluice.tuning[k] = v;
        return before;
      }), tune);
      console.log(`-- tuned for this run alone: ${tune.map(([k, v], i) => `${k} ${was[i]} -> ${v}`).join(', ')}`);
    }
    const rows = await probe(t, L, settle);
    result.probe = rows;
    console.log(`-- the stream alone, ${rows.length} looks two game seconds apart from ${settle} s after the tank opened (depth: by count / by surface, tiles; speed along the stream, px/s)`);
    for (const r of L.rows) {
      const d = rows.map((x) => x.depth[r.k]);
      const cnt = d.map((x) => x.count);
      const sur = d.map((x) => x.surface);
      console.log(`   shelf ${r.k + 1} (${r.length} ${r.dir > 0 ? 'right' : 'left'}): depth ${f1(Math.min(...cnt))} to ${f1(Math.max(...cnt))} (mean ${f1(mean(cnt))}) by count, ${f1(Math.min(...sur))} to ${f1(Math.max(...sur))} (mean ${f1(mean(sur))}) by surface; speed ${f1(Math.min(...d.map((x) => x.speed)))} to ${f1(Math.max(...d.map((x) => x.speed)))} (mean ${f1(mean(d.map((x) => x.speed)))}); ${f1(mean(d.map((x) => x.n)))} particles over the stretch`);
    }
    console.log(`   particles ${rows.at(-1).total}, waiting to come back ${f1(mean(rows.map((x) => x.waiting)))}, gone for good ${rows.at(-1).gone}`);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      for (const k of [0, 2, 4]) {
        const r = L.rows[k];
        const x = ((r.lo + r.hi + 1) / 2) * TILE - 5;
        await t.teleport(x, (r.bed - 2) * TILE);
        await t.waitGame(1);
        await t.shot(`${shots}/${name}-shelf${k + 1}.png`);
      }
    }
    if (!probeOnly) {
      await install(t, L, limit);
      for (let i = 0; i < starts; i++) {
        await begin(t);
        await t.waitGame(settle);
        // At the head under the mouth, standing on the bed.
        const head = L.rows[0];
        await place(t, ((L.mouth[0] + L.mouth[1] + 1) / 2) * TILE - 5, head.bed * TILE - 14);
        const t0 = Date.now();
        await t.waitFor(() => !window.__ride.on, limit + 20);
        const { notes, done } = await t.read(() => ({ notes: window.__ride.notes, done: window.__ride.done }));
        const s = summarise(L, notes, limit);
        const start = { i: i + 1, reached: done !== null, time: done, ...s, wall: (Date.now() - t0) / 1000 };
        result.starts.push(start);
        console.log(`   start ${String(i + 1).padStart(2)}: ${done !== null ? `reached the foot in ${f1(done)} s` : `NOT reached in ${limit} s, at the end on shelf ${s.shelf + 1} at (${Math.round(s.end.x)}, ${Math.round(s.end.y)}), wet ${f1(s.end.wet)}, water ${f1(s.meanWaterSpeedLast5)} px/s over its last 5 s, moved ${f1(s.movedInLast20)} px in its last 20`}; into shelves at ${s.entered.map((e) => (e === null ? '-' : f1(e))).join(' ')} s`);
      }
      const times = result.starts.filter((s) => s.reached).map((s) => s.time);
      result.reached = times.length;
      result.times = times.length ? { least: Math.min(...times), median: median(times), most: Math.max(...times) } : null;
      console.log(`-- ${name}: ${times.length} of ${starts} reached the foot${times.length ? `, in ${f1(Math.min(...times))} / ${f1(median(times))} / ${f1(Math.max(...times))} s (least / median / most)` : ''}`);
      const stopped = result.starts.filter((s) => !s.reached);
      for (const s of stopped) console.log(`   stopped: start ${s.i}, shelf ${s.shelf + 1}, (${Math.round(s.end.x)}, ${Math.round(s.end.y)}) px, wet ${f1(s.end.wet)}, water ${f1(s.meanWaterSpeedLast5)} px/s`);
    }
    if (t.errors.length) console.log(`-- the page said: ${[...new Set(t.errors)].slice(0, 5).join(' | ')}`);
    result.errors = t.errors.slice();
  } finally {
    await t.close();
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(result));
  console.log(`-- raw output in ${out}`);
  return result;
}

if (process.argv.includes('--level')) {
  // A real level (tools/ride/real.mjs says how, and the walking rule, tools/plays/walking.js).
  const { rideLevel } = await import('./ride/real.mjs');
  const id = arg('--level');
  await rideLevel({ id, starts: Number(arg('--starts', 20)), limit: Number(arg('--limit', 170)), settle: Number(arg('--settle', 30)), walk: process.argv.includes('--walk'), cave: Number(arg('--cave', 0)), hatch: Number(arg('--hatch', 0)), out: arg('--out', `tmp/ride-${id}.json`) });
} else if (process.argv.includes('--list')) {
  for (const [name, c] of Object.entries(CHANNELS)) {
    const L = layout(c.shape);
    console.log(`${name.padEnd(10)} ${c.about}\n           ${JSON.stringify(L.s)}`);
  }
} else if (process.argv.includes('--channel')) {
  // One name, or several with commas (for a probe: each its own page, one after the other).
  for (const name of arg('--channel').split(',')) {
    await measure(name, {
      starts: Number(arg('--starts', 20)),
      limit: Number(arg('--limit', 120)),
      settle: Number(arg('--settle', 20)),
      probeOnly: process.argv.includes('--probe'),
      shots: arg('--shots'),
      out: arg('--out', `tmp/ride-${name}.json`),
      mode: 'gpu',
      gift: arg('--gift', null),
      tune: (arg('--tune') || '').split(',').filter(Boolean).map((kv) => [kv.split('=')[0], Number(kv.split('=')[1])]),
    });
  }
} else {
  console.log('node tools/ride.mjs --list | --channel <name> [--probe] [--starts 20] [--limit 120] [--settle 20] [--shots dir] [--gift name] [--out file]');
}
