// The asking tools/wander.mjs makes, checked in Node with made-up water, before any page is opened:
// a snapshot read back is the game it was; a tank full of water is swum out of and the same tank
// drained is a pit nobody leaves; a part's sensor reads the water in its box, half full as half;
// the goals due follow the stages; and level one's stages, asked from their own start with the
// water laid as it starts, find nothing lost. Run by hand beside the wander:
//
//   node tools/wander/check.mjs
import { buildLevel, seedParticles, CELL, GW, GH, TILE } from '../../src/level.js';
import { createGame, step, snapshot, PROBES } from '../../src/game.js';
import { explore, exploreFrom } from '../reach.mjs';
import { T } from '../../src/tuning.js';
import { toPlain, parsePlain, relink } from './plain.js';
import { dueGoals } from './ask.js';
import { leak, sound, nograte } from './levels.mjs';
import { carryPlan, coverage, squareOf } from './carry.js';
import { sweepPlaces, sweepOrder, sweepStage, moving, STILL } from './sweep.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// Particles counted into cells, as `sluice.water()` counts them.
const bin = (f) => {
  const cells = new Uint8Array(GW * GH);
  for (let i = 0; i < f.length; i += 6) {
    const cx = Math.floor(f[i] / CELL);
    const cy = Math.floor(f[i + 1] / CELL);
    if (cx >= 0 && cy >= 0 && cx < GW && cy < GH && cells[cy * GW + cx] < 255) cells[cy * GW + cx]++;
  }
  return cells;
};
// Still water at rest density over a box of tiles.
const pool = (cells, x0, y0, x1, y1) => {
  for (let cy = y0 * (TILE / CELL); cy < y1 * (TILE / CELL); cy++) for (let cx = x0 * (TILE / CELL); cx < x1 * (TILE / CELL); cx++) cells[cy * GW + cx] = T.rest;
  return cells;
};
// A game of a level put somewhere, as a snapshot carried across from the page would be.
const at = (level, x, y) => {
  const g = createGame(level);
  Object.assign(g.player, { x, y, vx: 0, vy: 0 });
  const z = new Float32Array(PROBES * 4);
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  return relink(level, parsePlain(toPlain({ snapshot: snapshot(g) })).snapshot);
};

{
  const level = buildLevel('one');
  const g = createGame(level);
  const s = snapshot(g);
  const back = relink(level, parsePlain(toPlain({ snapshot: s })).snapshot);
  check('a snapshot carried across as plain data reads back as the one taken', JSON.stringify(toPlain(back)) === JSON.stringify(toPlain(s)));
  const raft = g.parts.findIndex((p) => p.rest);
  check("what a part shares with the level is the level's own again once read back", raft >= 0 && back.parts[raft].rest === createGame(level).parts[raft].rest);
  const odd = parsePlain(toPlain({ a: new Uint8Array([1, 2, 3]), b: new Set(['x']), c: Infinity, d: undefined, e: -Infinity }));
  check('a typed array, a Set, an infinity and an undefined survive', odd.a instanceof Uint8Array && odd.a[2] === 3 && odd.b.has('x') && odd.c === Infinity && 'd' in odd && odd.d === undefined && odd.e === -Infinity);
}

{
  const level = leak.build();
  const tank = level.parts[0];
  const inside = { x: (tank.x + 1) * TILE, y: (tank.y + tank.h) * TILE - T.playerH };
  const full = bin(seedParticles(level, 1));
  const dry = new Uint8Array(GW * GH);
  const proof = explore(level, level.stages[0]);
  check('the leaking well passes the proof, which takes a shut tank as full', !proof.stuck.length && !proof.unsettled && proof.reached.has('exit'), `${proof.rests} resting places`);
  const swim = exploreFrom(level, at(level, inside.x, inside.y), { cells: full }, { wanted: ['exit'] });
  check('in the tank as it is laid, the exit can be got to', !swim.lost.length, `${swim.rests} resting places, ${swim.steps} steps`);
  const stuck = exploreFrom(level, at(level, inside.x, inside.y), { cells: dry }, { wanted: ['exit'] });
  check('in the same tank drained, the exit is lost', stuck.lost.includes('exit') && !stuck.unsettled, `${stuck.rests} resting places, ${stuck.steps} steps`);
  const half = exploreFrom(level, at(level, inside.x, inside.y), { cells: pool(new Uint8Array(GW * GH), tank.x, tank.y + 3, tank.x + tank.w, tank.y + tank.h) }, { wanted: ['exit'] });
  check('with the tank still mostly full, the exit can be got to', !half.lost.length, `${half.rests} resting places`);
  const out = exploreFrom(level, at(level, 6 * TILE, 40 * TILE - T.playerH), { cells: dry }, { wanted: ['exit'] });
  check('on the floor beside the drained tank, the exit can be got to', !out.lost.length, `${out.rests} resting places, ${out.steps} steps`);
}

{
  const level = sound.build();
  const tank = level.parts[0];
  const dry = new Uint8Array(GW * GH);
  const r = exploreFrom(level, at(level, (tank.x + 1) * TILE, (tank.y + tank.h) * TILE - T.playerH), { cells: dry }, { wanted: ['exit'] });
  check('in the shallow tank drained, the exit can still be got to', !r.lost.length, `${r.rests} resting places`);
}

{
  // The bucket reads what is in its box: laid half full it stays up, full it sinks and opens the
  // gate, which is what lets the second valve be got to.
  const level = buildLevel('one');
  const g = createGame(level);
  const bucket = level.parts.find((p) => p.id === 'bucket');
  const inside = [bucket.x + 1, bucket.y + 1, bucket.x + bucket.w - 1, bucket.y + bucket.h - 1];
  const fill = (k) => pool(new Uint8Array(GW * GH), inside[0], inside[3] - Math.round((inside[3] - inside[1]) * k), inside[2], inside[3]);
  const z = new Float32Array(PROBES * 4);
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  g.byId.valve1.open = true;
  g.byId.valve1.out = 1;
  const s = relink(level, parsePlain(toPlain({ snapshot: snapshot(g) })).snapshot);
  const need = T.bucketNeed / (8 * 6 * (TILE / CELL) ** 2 * T.rest);
  const halfway = exploreFrom(level, s, { cells: fill(need / 2) }, { wanted: ['valve2'], trials: 12 });
  const brim = exploreFrom(level, s, { cells: fill(1) }, { wanted: ['valve2'], trials: 12 });
  check('a bucket half full is taken as half full: the gate stays shut and the second valve is out of reach', halfway.lost.includes('valve2'), `${halfway.rests} resting places`);
  check('and full, as full: the gate opens and the second valve is got to', !brim.lost.length, `${brim.rests} resting places, ${brim.steps} steps`);
  const due = dueGoals(level, s);
  check("the goals due with the first valve open are the second valve's stage's", due.due.join() === 'valve2' && due.met.join() === 'valve1', `${due.stages.join(', ')}: ${due.due.join(', ')}`);
  const none = dueGoals(level, snapshot(createGame(level)));
  check('and at the start, the first valve', none.due.join() === 'valve1', none.due.join(', '));
}

{
  // Level one without its grate: the dry well is a trap, and the asking finds it from the well's floor.
  const level = nograte.build();
  const well = level.parts.find((p) => p.id === 'well');
  const g = createGame(level);
  const z = new Float32Array(PROBES * 4);
  Object.assign(g.byId.valve1, { open: true, out: 1 });
  Object.assign(g.byId.bucket, { full: true, dy: g.byId.bucket.drop });
  Object.assign(g.player, { x: (well.x + 2) * TILE, y: (well.y + well.h) * TILE - T.playerH });
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  const s = relink(level, parsePlain(toPlain({ snapshot: snapshot(g) })).snapshot);
  const r = exploreFrom(level, s, { cells: new Uint8Array(GW * GH) }, { wanted: ['valve2'] });
  check('in the dry well of level one without its grate, the second valve is lost', r.lost.includes('valve2') && !r.unsettled, `${r.rests} resting places, ${r.steps} steps`);
}

{
  // The carry, from level one's stages: in their order, those that set the player down somewhere of
  // their own left out; at each, set down on the goals it says are worked, in its order, and the
  // water's parts waited for.
  const plan = carryPlan(buildLevel('one'));
  const want = [
    ['start', '', ''],
    ['gate open', 'valve1', 'bucket'],
    ['well full', 'valve1,valve2', 'bucket,well'],
    ['door open, pit dry', 'valve1,valve2,valve3', 'bucket,well,wheel'],
    ['pit flooded, shaft dry', 'valve1,valve2,valve3', 'bucket,well,wheel,pit'],
    ['shaft flooded', 'valve1,valve2,valve3,valve5', 'bucket,well,wheel,pit,raft'],
  ];
  const got = plan.map((s) => [s.name, s.setDown.join(), s.water.join()]);
  check("level one is carried along its six stages without a place of their own, in order, set down on each stage's worked goals", JSON.stringify(got) === JSON.stringify(want), got.map((g) => `${g[0]}: ${g[1] || '-'}`).join('; '));
  // A stage that holds a gift is come to by its plinth: a made-up level with one.
  const gifted = { parts: [{ kind: 'valve', id: 'tap', x: 0, y: 0, w: 16, h: 16 }, { kind: 'upgrade', id: 'plinth', x: 40, y: 40, gift: 'twin' }, { kind: 'gem', id: 'g', x: 9, y: 9 }], stages: [{ name: 'held', worked: ['tap'], holds: ['twin'], reach: [], not: [] }, { name: 'elsewhere', worked: [], from: { x: 0, y: 0 }, reach: [], not: [] }] };
  const held = carryPlan(gifted);
  check('a stage that holds a gift is come to by the plinth that gives it, after its goals; a stage with a place of its own is not carried to', held.length === 1 && held[0].setDown.join() === 'tap,plinth' && !held[0].water.length, JSON.stringify(held));
}

{
  // What was looked at: places counted by the square the middle of the player's box is in, twice in
  // one square counted once, and looked at when the wanderer was in that square.
  const rests = [{ x: 0, y: 0 }, { x: 10, y: 4 }, { x: 40, y: 0 }, { x: 100, y: 100 }];
  const c = coverage(rests, new Set([squareOf(5, 7), squareOf(110, 110), squareOf(400, 400)]));
  check('coverage counts a stage\'s resting places by square and the share of them the wanderer was in', c.places === 3 && c.looked === 2 && Math.abs(c.share - 2 / 3) < 1e-9, JSON.stringify(c));
  check('and a stage with no resting places is none looked at, not a division by nought', coverage([], new Set()).share === 0);
}

{
  // The sweep's places: one in each square of 32 pixels, the one nearest its middle, and an order
  // that takes the nearest next.
  const rests = [
    { x: 0, y: 0 }, // middle 5,7 in square 0,0: far from its middle (16,16)
    { x: 10, y: 8 }, // middle 15,15: nearest square 0,0's middle
    { x: 100, y: 2 }, // square 3,0
    { x: 40, y: 2 }, // square 1,0
    { x: 70, y: 2 }, // square 2,0
  ];
  const places = sweepPlaces(rests);
  const zero = places.find((p) => p.square === '0,0');
  check('the sweep takes one place in each square, the one nearest its middle', places.length === 4 && zero.x === 10 && zero.y === 8, JSON.stringify(places));
  const order = sweepOrder(places, { x: 120, y: 0 }).map((p) => p.square);
  check('and visits them nearest first from where the player is', order.join(' ') === '3,0 2,0 1,0 0,0', order.join(' '));
}

{
  // The sweep's judgement, with a stand-in for the page and the workers: a place lost once and not
  // when gone back to is no finding; one lost both times is; one lost but found by the stronger
  // searches is not even gone back to; and the way out reached at a place leaves it unasked.
  const places = ['fine', 'once', 'twice', 'doubted', 'won'].map((name, i) => ({ name, x: i * 40, y: 0 }));
  const visits = {};
  const page = {
    visit: async (p) => {
      visits[p.name] = (visits[p.name] ?? 0) + 1;
      return p.name === 'won' ? null : { name: p.name, time: visits[p.name] };
    },
    ask: async (cap) => {
      const lost = { once: cap.time === 1, twice: true, doubted: true }[cap.name];
      return { lost: lost ? ['exit'] : [] };
    },
    strong: async (cap, goals) => (cap.name === 'doubted' ? [] : goals),
  };
  const r = await sweepStage(places, page);
  check(
    'a place lost is gone back to, and only a second loss, by the stronger searches too, is a finding',
    r.findings.length === 1 && r.findings[0].place.name === 'twice' && visits.once === 2 && visits.twice === 2 && visits.doubted === 1 && visits.fine === 1 && r.kept.length === 2,
    `findings ${r.findings.map((f) => f.place.name).join(', ')}; visits ${JSON.stringify(visits)}`,
  );
  check('a place where nothing could be asked is visited and not asked', r.visited.find((v) => v.place.name === 'won').cap === null);
}

{
  // Stillness is counted by squares of 32 pixels: water jittering between the cells of one square is
  // still, and water gone from one square to another is moving, as a share of all of it.
  const gw = 64;
  const a = new Uint8Array(gw * 32);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) a[y * gw + x] = 2; // 256 particles in the first square
  const jitter = a.slice();
  jitter[0] = 0;
  jitter[1] = 4; // two particles to the next cell, inside the same square
  const flowed = a.slice();
  for (let x = 0; x < 16; x++) (flowed[x] = 0), (flowed[x + 16] = 2); // 32 of them into the next square
  check('water jittering between cells inside a square is still', moving(a, jitter, gw) === 0, String(moving(a, jitter, gw)));
  const m = moving(a, flowed, gw);
  check('and water that has gone to another square moves, as its share of all the water', Math.abs(m - 32 / 256) < 1e-9 && m > STILL, m.toFixed(3));
}

process.exit(failed ? 1 : 0);
