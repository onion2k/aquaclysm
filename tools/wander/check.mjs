// The asking tools/wander.mjs makes, checked in Node with made-up water, before any page is opened:
// a snapshot read back is the game it was; a tank full of water is swum out of and the same tank
// drained is a pit nobody leaves; a part's sensor reads the water in its box, half full as half;
// the goals due follow the stages; and level one's stages, asked from their own start with the
// water laid as it starts, find nothing lost. And the sweep along a play: a name the level does not
// list is refused by name; what is asked at a stage that names no goal; a place where being set
// down would undo what the play has done is left alone; which levels the plain carry cannot come
// to; an asking for a part that is no goal and for a place; on a stand-in page, a set-down that
// throws a lever followed by the kept game put back before the next place, the kept game put back at
// the end of a sweep, and a stage come to after a failed check of the play not swept. Run by hand
// beside the wander:
//
//   node tools/wander/check.mjs
import '../steady.mjs';
import { buildLevel, seedParticles, levelSize, CELL, TILE } from '../../src/level.js';
import { createGame, step, snapshot, restore, PROBES } from '../../src/game.js';
import { explore, exploreFrom } from '../reach.mjs';
import { T } from '../../src/tuning.js';
import { toPlain, parsePlain, relink } from './plain.js';
import { createPool, dueGoals } from './ask.js';
import * as KINDS from '../../src/parts/index.js';
import { leak, sound, nograte } from './levels.mjs';
import { carryPlan, coverage, squareOf, uncarried } from './carry.js';
import { alongGuard, askedAlong, askedAt, BEYOND, failedSince, leaveAlone, nameOf, openFrom, predictSettle, questionOf, settleSpan, stageIndex, sweepAlong, touchState, visitAlong, watchedStages } from './along.js';
import { sweepPlaces, sweepOrder, sweepStage, moving, STILL, RUNNING, verdict } from './sweep.js';
import { LEVELS, checkLevel } from '../../src/levels/index.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// Particles counted into cells, as `sluice.water()` counts them.
const bin = (f, level) => {
  const { gw, gh } = levelSize(level);
  const cells = new Uint8Array(gw * gh);
  for (let i = 0; i < f.length; i += 6) {
    const cx = Math.floor(f[i] / CELL);
    const cy = Math.floor(f[i + 1] / CELL);
    if (cx >= 0 && cy >= 0 && cx < gw && cy < gh && cells[cy * gw + cx] < 255) cells[cy * gw + cx]++;
  }
  return cells;
};
// No water, in the cells of a level's grid.
const blank = (level) => new Uint8Array(levelSize(level).gw * levelSize(level).gh);
// Still water at rest density over a box of tiles.
const pool = (level, cells, x0, y0, x1, y1) => {
  const { gw } = levelSize(level);
  for (let cy = y0 * (TILE / CELL); cy < y1 * (TILE / CELL); cy++) for (let cx = x0 * (TILE / CELL); cx < x1 * (TILE / CELL); cx++) cells[cy * gw + cx] = T.rest;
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
  const full = bin(seedParticles(level, 1), level);
  const dry = blank(level);
  const proof = explore(level, level.stages[0]);
  check('the leaking well passes the proof, which takes a shut tank as full', !proof.stuck.length && !proof.unsettled && proof.reached.has('exit'), `${proof.rests} resting places`);
  const swim = exploreFrom(level, at(level, inside.x, inside.y), { cells: full }, { wanted: ['exit'] });
  check('in the tank as it is laid, the exit can be got to', !swim.lost.length, `${swim.rests} resting places, ${swim.steps} steps`);
  const stuck = exploreFrom(level, at(level, inside.x, inside.y), { cells: dry }, { wanted: ['exit'] });
  check('in the same tank drained, the exit is lost', stuck.lost.includes('exit') && !stuck.unsettled, `${stuck.rests} resting places, ${stuck.steps} steps`);
  const half = exploreFrom(level, at(level, inside.x, inside.y), { cells: pool(level, blank(level), tank.x, tank.y + 3, tank.x + tank.w, tank.y + tank.h) }, { wanted: ['exit'] });
  check('with the tank still mostly full, the exit can be got to', !half.lost.length, `${half.rests} resting places`);
  const out = exploreFrom(level, at(level, 6 * TILE, 40 * TILE - T.playerH), { cells: dry }, { wanted: ['exit'] });
  check('on the floor beside the drained tank, the exit can be got to', !out.lost.length, `${out.rests} resting places, ${out.steps} steps`);
}

{
  const level = sound.build();
  const tank = level.parts[0];
  const dry = blank(level);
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
  const fill = (k) => pool(level, blank(level), inside[0], inside[3] - Math.round((inside[3] - inside[1]) * k), inside[2], inside[3]);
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
  // The second valve's stage works the bucket as well as the first valve: with the valve open and
  // the bucket not yet sunk, the game has not come to it, and nothing is due; sunk, it has.
  const due = dueGoals(level, s);
  check('with the first valve open and the bucket not yet full, the second valve is not due: its stage works the bucket too', !due.due.length && due.met.join() === 'valve1' && due.stages.join() === 'start', `${due.stages.join(', ')}: ${due.due.join(', ') || 'nothing due'}`);
  const sunk = structuredClone(s);
  Object.assign(sunk.parts[g.parts.findIndex((p) => p.id === 'bucket')], { full: true, dy: bucket.drop, out: 1 });
  const then = dueGoals(level, relink(level, parsePlain(toPlain({ snapshot: sunk })).snapshot));
  check("and with the bucket sunk, the goals due are the second valve's stage's", then.due.join() === 'valve2' && then.stages.join() === 'gate open', `${then.stages.join(', ')}: ${then.due.join(', ')}`);
  const none = dueGoals(level, snapshot(createGame(level)));
  check('and at the start, the first valve', none.due.join() === 'valve1', none.due.join(', '));
}

{
  // Level three's "the shaft full" is worked by the first lever and the pit over the shaft's top
  // (`column`, the shaft full, which is what the lever's feed does): a stage is come to only when both
  // read as worked. At the start nothing is due but the gems, and the fork's lever, which only the full
  // shaft lets the player get to, is not; the lever thrown and the shaft not yet full, it is not; both,
  // it is.
  const level = buildLevel('three');
  const g = createGame(level);
  const fresh = snapshot(g);
  const start = dueGoals(level, fresh);
  check('level three at its start: the fork\'s lever is not due, since "the shaft full" is not come to by a guess', !start.due.includes('lever1') && !start.stages.includes('the shaft full'), `${start.stages.join(', ')}: ${start.due.join(', ') || 'nothing due'}`);
  const k = g.parts.findIndex((p) => p.id === 'lever0');
  const c = g.parts.findIndex((p) => p.id === 'column');
  const thrown = structuredClone(fresh);
  Object.assign(thrown.parts[k], { on: true, out: 1 });
  const part = dueGoals(level, thrown);
  check('with the first lever thrown and the shaft not yet full, "the shaft full" is not come to and the fork\'s lever is not due', !part.due.includes('lever1') && !part.stages.includes('the shaft full'), `${part.stages.join(', ')}: ${part.due.join(', ') || 'nothing due'}`);
  const worked = structuredClone(thrown);
  // The pit full, as the carry's wait reads a vessel: its `out` at its top.
  Object.assign(worked.parts[c], { out: 1 });
  const stood = dueGoals(level, worked);
  check('with the first lever thrown and the shaft full, "the shaft full" is come to and the fork\'s lever is due', stood.due.includes('lever1') && stood.stages.includes('the shaft full'), `${stood.stages.join(', ')}: ${stood.due.join(', ')}`);
}

{
  // Along a play, what is asked at a stage is from the stage the play names, and those after it as
  // far as its proof got: level three told it is at its start asks for the first lever, and never the
  // fork's, which the start's proof does not get to; told it is at "the shaft full", with the game as
  // fresh as at the start, it believes the play and asks for the fork's lever.
  const level = buildLevel('three');
  const fresh = snapshot(createGame(level));
  const say = (a) => `${a.by}: ${a.asked.map(nameOf).join(', ') || '-'}`;
  const a0 = askedAt(level, stageIndex(level, 'start'), fresh, { reached: new Set(['lever0']), rested: [], maxX: 0 });
  check("along the play at level three's start, the first lever is asked for, and not the fork's", say(a0) === 'due: lever0', say(a0));
  const a2 = askedAt(level, stageIndex(level, 'the shaft full'), fresh, { reached: new Set(['lever1']), rested: [], maxX: 0 });
  check('and told it is at "the shaft full", the fork\'s lever is due, though the shaft reads as not full', say(a2) === 'due: lever1', say(a2));
}

{
  // The pool of workers: an asking handed over while every worker is busy waits for one, where it was
  // refused with "no worker is free to ask" (the plain carry on level three: the wander's asking was
  // handed over after its capture, by which time the three stronger searches of a long loss held
  // three of the four threads and the last was still answering).
  const level = buildLevel('one');
  const workers = createPool(toPlain(level), 1);
  const snap = toPlain({ snapshot: snapshot(createGame(level)) });
  const dry = blank(level);
  let refused = null;
  const both = await Promise.all([0, 1].map((n) => Promise.resolve().then(() => workers.ask(snap, dry, { wanted: ['valve1'], seed: n, trials: 2 })).catch((e) => ((refused = e.message), null))));
  await workers.close();
  check('two askings handed to one worker at once are both answered, the second when the first is done', !refused && both.every((r) => r && Array.isArray(r.lost)), refused ?? both.map((r) => `lost ${r.lost.join(', ') || 'nothing'}`).join('; '));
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
  const r = exploreFrom(level, s, { cells: blank(level) }, { wanted: ['valve2'] });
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

{
  // A play that says it has come to a stage the level does not list is refused, by that name.
  const level = buildLevel('two');
  let said = null;
  try {
    stageIndex(level, 'the gate open');
  } catch (e) {
    said = e.message;
  }
  check('a stage the play names that the level does not list is refused by name', said !== null && said.includes('"the gate open"') && said.includes('"gate open"'), said ?? 'not refused');
  check('and one it lists is found by its place in the list', stageIndex(level, 'the magnet held') === 3);
}

{
  // Which levels the plain carry cannot come to: none of level one's stages (those with a place of
  // their own are the same water as a stage it does come to), and all of level two's after its start.
  const one = uncarried(buildLevel('one')).map((c) => c.stage);
  const two = uncarried(buildLevel('two')).map((c) => c.stage);
  check('the plain carry comes to all of level one, and to nothing of level two after its start', !one.length && two.join() === 'gate open,the twin burner held,the magnet held,the fall melted, the door open,the route for the quick', `one: ${one.join(', ') || 'none'}; two: ${two.join(', ')}`);
  // Level three's "the shaft full" is worked by a lever, a goal the carry sets the player down on, and
  // the pit the lever's water fills: the plain carry comes to it and to all of level three, which, worked by a
  // tool the player made ice with, was once swept along its play (no wait for the water sees what
  // the player makes stand as the proof stands it).
  const three = uncarried(buildLevel('three'));
  check("the plain carry comes to all of level three now that a lever fills the shaft, where a tool of the player's did it", !three.length, three.map((c) => `${c.stage}: ${c.why}`).join('; ') || 'none');
}

{
  // What is asked at a stage that names no goal: level two's parts, with made-up stages. The valve
  // is the one goal any stage without a place of its own names; once it is open nothing is due, and
  // what is asked is what this stage and those after it name, a part to be worked or a place, as far
  // as this stage's proof got to it: never a gem, never a part already worked, never what the proof
  // did not reach.
  const base = buildLevel('two');
  const hall = { say: 'the hall', rest: [81 * TILE, -Infinity, 132 * TILE, 40 * TILE] };
  const nowhere = { say: 'nowhere', rest: [0, 0, 1, 1] };
  const stages = [
    { name: 'first', worked: [], reach: ['valve', 'gem1'], not: [] },
    { name: 'second', worked: ['store', 'bucket'], reach: ['twin', 'gem7'], not: [] },
    { name: 'third', worked: ['store', 'bucket'], holds: ['twin'], from: { x: 0, y: 0 }, reach: ['magnet', hall, nowhere], not: [] },
    { name: 'fourth', worked: ['store', 'bucket', 'fall', 'wheel'], from: { x: 0, y: 0 }, reach: ['exit', 'twin'], not: [] },
  ];
  const level = { ...base, stages };
  const g = createGame(level);
  const open = (ids) => {
    const s = snapshot(g);
    s.parts.forEach((p) => ids.includes(p.id) && (p.out = 1));
    return s;
  };
  const proof = { reached: new Set(['valve', 'twin', 'magnet', 'gem7']), rested: [{ x: 100 * TILE, y: 40 * TILE - T.playerH }], maxX: 0 };
  const say = (a) => `${a.by}: ${a.asked.map(nameOf).join(', ') || '-'}`;
  const atStart = askedAt(level, 0, open([]), proof);
  check('where the stages say a goal is due, it is what is asked for', say(atStart) === 'due: valve', say(atStart));
  const second = askedAt(level, 1, open(['valve']), proof);
  check('where none is, what this stage and those after it name, as far as its proof got: no gem, nothing it did not reach', say(second) === 'on: twin, magnet, the hall', say(second));
  const third = askedAt(level, 2, open(['valve', 'twin']), proof);
  check('and never a part already worked', say(third) === 'on: magnet, the hall', say(third));
  const none = askedAt(level, 3, open(['valve']), { reached: new Set(), rested: [], maxX: 0 });
  check('where the proof got to none of it, there is nothing to ask, and it is said so', say(none) === 'nothing: -', say(none));
  const watched = watchedStages(level);
  check("each stage's proof watches every part any stage could ask for", watched.every((s) => ['valve', 'twin', 'magnet', 'exit'].every((id) => s.reach.includes(id) || s.not.includes(id))) && !watched.some((s) => s.not.includes('gem1')), watched.map((s) => s.not.join('/')).join(' | '));
}

{
  // A place is left alone where being set down there would change what the play depends on: inside
  // the first valve's box while it is shut, on a gem not yet taken; and one inside the rock is
  // inside something solid. The same place by the valve once it is open changes nothing.
  const level = buildLevel('one');
  const valve = level.parts.find((p) => p.id === 'valve1');
  const gem = level.parts.find((p) => p.id === 'gem1');
  const g = createGame(level);
  const z = new Float32Array(PROBES * 4);
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  const shut = snapshot(g);
  const dry = blank(level);
  const work = createGame(level);
  const inValve = { x: valve.x + 3, y: valve.y + 1 };
  const r = predictSettle(level, work, shut, dry, inValve);
  check("a place inside a shut valve's box is left out: being set down there opens it", !r.solid && r.changes.some((c) => c.what === 'valve1'), JSON.stringify(r.changes));
  const onGem = predictSettle(level, work, shut, dry, { x: gem.x - T.playerW / 2, y: gem.y - T.playerH / 2 });
  check('and a place on a gem not yet taken, which it would take', onGem.changes.some((c) => c.what === gem.id), JSON.stringify(onGem.changes));
  const fine = predictSettle(level, work, shut, dry, { x: level.start.x, y: level.start.y });
  check('the start is no such place', !fine.solid && !fine.changes.length, JSON.stringify(fine));
  const opened = structuredClone(shut);
  const k = opened.parts.findIndex((p) => p.id === 'valve1');
  Object.assign(opened.parts[k], { open: true, out: 1 });
  const again = predictSettle(level, work, relink(level, parsePlain(toPlain({ snapshot: opened })).snapshot), dry, inValve);
  check("and the valve's box once it is open is", !again.changes.length, JSON.stringify(again.changes));
  const rock = predictSettle(level, work, shut, dry, { x: 4, y: 4 });
  check('a place inside the rock is inside something solid', rock.solid);
}

{
  // The proof's search melts ice as it flies, so it rests in places the play has not opened the way
  // to. At level two's start, with the thin ice whole under the start room, room B under it is sealed
  // off from the player, and a place there is left alone; the start room's floor is not.
  const level = buildLevel('two');
  const g = createGame(level);
  const z = new Float32Array(PROBES * 4);
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  const s = snapshot(g);
  const work = createGame(level);
  const open = openFrom(work, s);
  const dry = blank(level);
  const under = predictSettle(level, work, s, dry, { x: 20 * TILE, y: 36 * TILE - T.playerH }, undefined, undefined, open);
  const here = predictSettle(level, work, s, dry, { x: 8 * TILE, y: 22 * TILE - T.playerH }, undefined, undefined, open);
  check('a place under ice the play has not melted is sealed off from the player, and left alone', under.sealed && !under.solid, JSON.stringify(under));
  check('and a place in the room the player is in is not', !here.sealed && !here.solid, JSON.stringify(here));
}

{
  // An asking may be for a part that is no goal (a gem here, got to once taken) and for places, as a
  // stage names them: from level one's start, the first gem and a place just along are got to, and a
  // place off the level is not.
  const level = buildLevel('one');
  const s = at(level, level.start.x, level.start.y);
  const r = exploreFrom(level, s, { cells: blank(level) }, { wanted: ['gem2', { say: 'along', past: level.start.x + 40 }, { say: 'off the level', past: 1e9 }], trials: 12 });
  check('an asking for a part that is no goal and for places says each by its name, and loses only the place that is not there', r.lost.join() === 'off the level' && r.touched.join() === 'gem2,along', `lost ${r.lost.join(', ')}; got ${r.touched.join(', ')}`);
}

// A sweep along a play leaves the game as it found it, on a stand-in page: a game of a lever and a
// player, kept and put back whole. Three places in a row, the middle one beside the lever, which
// being set down there throws (as a real fountain carried a player into level three's first lever).
{
  const page = { lever: 0, x: 0, log: [] };
  const keep = async () => {
    page.log.push('keep');
    return { lever: page.lever, x: page.x };
  };
  const put = async (k) => {
    page.log.push('put');
    Object.assign(page, { lever: k.lever, x: k.x });
  };
  const places = [
    { x: 10, y: 0, name: 'a' },
    { x: 20, y: 0, name: 'lever' },
    { x: 30, y: 0, name: 'b' },
  ];
  const leverAt = {};
  const sweep = (undo) => {
    const guard = alongGuard({ before: () => null, stateOf: (cap) => ({ lever: `out ${cap.lever}` }), start: { lever: 'out 0' }, undo });
    const visit = async (place) => {
      leverAt[place.name] = page.lever;
      page.x = place.x;
      if (place.name === 'lever') page.lever = 1 - page.lever;
      page.log.push(`set ${place.name}`);
      const changed = await guard.after({ lever: page.lever });
      return changed.length ? null : { place };
    };
    return sweepStage(places, { visit, ask: async () => ({ lost: [] }), strong: async () => [] });
  };
  const r = await sweepAlong({ keep, put, sweep });
  check('a set-down that throws a lever is followed by the kept game put back, before the next place is set down at', page.log.slice(0, 5).join() === 'keep,set a,set lever,put,set b' && leverAt.b === 0, `${page.log.join(', ')}; the lever ${leverAt.b} at b`);
  check('and at the end of the sweep the kept game is put back, the player where the play left them', page.log.at(-1) === 'put' && page.x === 0 && page.lever === 0 && r.swept && r.puts === 2, `${page.log.join(', ')}; the player at ${page.x}, ${r.puts} puts`);
  const quiet = { lever: 0, x: 0, log: [] };
  await sweepAlong({ keep: async () => ({ x: quiet.x }), put: async (k) => (quiet.log.push('put'), (quiet.x = k.x)), sweep: async () => (quiet.x = 99) });
  check('a sweep that changed nothing is put back at its end all the same', quiet.log.join() === 'put' && quiet.x === 0, `${quiet.log.join(', ')}; the player at ${quiet.x}`);
  const checks = [
    { name: 'the first lever is thrown', ok: true },
    { name: 'the fountain carries the player up again', ok: false },
    { name: 'the second lever is thrown', ok: false },
  ];
  const by = failedSince(checks, 1);
  const touched = [];
  const n = await sweepAlong({ failed: by, keep: async () => touched.push('keep'), put: async () => touched.push('put'), sweep: async () => touched.push('sweep') });
  check("a stage come to after a check of the play failed in the beat that led to it is not swept, and says which", !n.swept && !touched.length && n.why === "not swept: the play's own check failed before it: the fountain carries the player up again", `${n.why}; ${touched.join(', ') || 'nothing touched'}`);
  check('and one come to after a beat whose checks all passed is', failedSince(checks, 0) !== null && failedSince(checks.slice(0, 1), 0) === null && failedSince(checks, 3) === null);
}

{
  // A machine that moves by itself is not the set-down's doing. Level three with its tipper going
  // over as the sweep begins (as at "the door wound", where it throws again and again): set down two
  // pixels from where the player stands, the forecast says nothing changes, though the tipper swings
  // in the span; set down on a gem, it says the gem, and not the tipper. The forecast was once taken
  // against the game as it was kept, and said "tipper cells" of 49 places of 85. The gem is the one
  // high in the first room's bay: the first gem is in the glass shaft, four pixels from its wall, and a
  // player set down with their middle on it is in the glass, which is no set-down at all.
  const level = buildLevel('three');
  const g = createGame(level);
  const z = new Float32Array(PROBES * 4);
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  Object.assign(g.byId.tipper, { state: 'over', wait: 0 });
  const s = relink(level, parsePlain(toPlain({ snapshot: snapshot(g) })).snapshot);
  const dry = blank(level);
  const work = createGame(level);
  const near = predictSettle(level, work, s, dry, { x: s.player.x + 2, y: s.player.y });
  const left = settleSpan(level, work, s, dry);
  restore(work, s);
  const swung = left['tipper cells'] !== touchState(level, s)['tipper cells'];
  check('a tipper going over by itself is no set-down\'s doing: set down beside where the player stands, nothing changes', swung && !near.solid && !near.changes.length, `the tipper's cells ${touchState(level, s)['tipper cells']} to ${left['tipper cells']} in the span; said ${JSON.stringify(near.changes)}`);
  const gem = level.parts.find((p) => p.id === 'gem2');
  const onGem = predictSettle(level, work, s, dry, { x: gem.x - T.playerW / 2, y: gem.y - T.playerH / 2 });
  // (and the gem beside it, drawn in by the magnet, and the tally of gems: the set-down's doing too)
  const what = onGem.changes.map((c) => c.what);
  check("and set down on a gem while it swings, the gem is the set-down's doing and the tipper is not", !onGem.solid && what.includes('gem2') && !what.includes('tipper cells'), `${onGem.solid ? 'in something solid; ' : ''}${what.join(', ')}`);
}

{
  // A block taken back is the set-down's doing. Level six with a block set at the first place its plan names and the player gone from it, so that it is
  // armed: set down in the block, the forecast says the block's list of places changed, and the kept game is put back for the places after; set down clear
  // of it, nothing. The hunt cannot press `place`, and a block taken back by one set-down once drained what it held for every place asked after it (level
  // twelve: valve3, the third room, lever3 and valve5 "lost" from four stages running, each from the second room's floor with its lock at 0.05).
  const level = buildLevel('six');
  const g = createGame(level);
  const z = new Float32Array(PROBES * 4);
  const [tx, ty] = level.parts.find((p) => p.kind === 'block').plan[0][0];
  const inGap = { x: (tx + 1) * TILE - T.playerW / 2, y: (ty + 1) * TILE - T.playerH / 2 };
  Object.assign(g.player, { ...inGap, vx: 0, vy: 0 });
  step(g, {}, z, z, T.step);
  Object.assign(g.player, { ...inGap, vx: 0, vy: 0 });
  step(g, { place: true }, z, z, T.step);
  const set = g.byId.blocks.set.length;
  Object.assign(g.player, { x: level.start.x, y: level.start.y, vx: 0, vy: 0 });
  for (let i = 0; i < 5; i++) step(g, {}, z, z, T.step);
  const s = relink(level, parsePlain(toPlain({ snapshot: snapshot(g) })).snapshot);
  const dry = blank(level);
  const work = createGame(level);
  const onBlock = predictSettle(level, work, s, dry, inGap);
  const clear = predictSettle(level, work, s, dry, { x: s.player.x + 2, y: s.player.y });
  check('a block is set in a gap of level six, and stays set with the player gone from it', set === 1 && s.parts.find((p) => p.id === 'blocks').set.length === 1, `${set} set`);
  check("set down in a block that is set, the block taken back is the set-down's doing, and the kept game is put back after it", onBlock.changes.some((c) => c.what === 'blocks set' && c.now === 'none'), JSON.stringify(onBlock.changes));
  check('and set down clear of it, nothing changes', !clear.solid && !clear.changes.length, JSON.stringify(clear.changes));
}

{
  // A place is left alone only where no player can be, or where putting the game back could not give
  // back what the set-down took: a place whose set-down is forecast to open a valve is asked from, and
  // put back; one inside the rock, or sealed off, is left alone.
  check('a place forecast to change something is asked from and put back, not left alone', leaveAlone({ solid: false, sealed: false, changes: [{ what: 'valve1', was: 'out 0', now: 'out 1' }] }) === null);
  check('one inside something solid, or sealed off, is left alone', /solid/.test(leaveAlone({ solid: true, sealed: false, changes: [] }) ?? '') && /sealed/.test(leaveAlone({ solid: false, sealed: true, changes: [] }) ?? ''));
  check('and nothing a set-down changes in the game is beyond putting back', BEYOND.length === 0);
}

{
  // The way out reached by a set-down, on a stand-in page: put back like any other change, counted as
  // asked, and the sweep goes on to the next place with the game as it was kept; where it once ended
  // the sweep and stopped the play with an error. A set-down that throws a lever is asked from as it
  // was captured, and then put back.
  const page = { state: 'playing', won: false, lever: 0, x: 0, log: [] };
  const keep = async () => ({ state: page.state, won: page.won, lever: page.lever, x: page.x });
  const put = async (k) => {
    page.log.push('put');
    Object.assign(page, k);
  };
  const places = ['a', 'exit', 'lever', 'b'].map((name, i) => ({ name, x: (i + 1) * 10, y: 0, square: name }));
  const seenAt = {};
  const asked = [];
  const rows = [];
  const sweep = (undo) => {
    const guard = alongGuard({ before: () => null, stateOf: (cap) => ({ lever: `out ${cap.lever}`, won: String(cap.won) }), start: { lever: 'out 0', won: 'false' }, undo });
    const visit = async (place) => {
      seenAt[place.name] = { ...page };
      const r = await visitAlong(place, {
        guard,
        setDown: async (p) => {
          page.x = p.x;
          page.log.push(`set ${p.name}`);
          if (p.name === 'exit') Object.assign(page, { state: 'cleared', won: true });
          if (p.name === 'lever') page.lever = 1 - page.lever;
          return { state: page.state, came: { x: p.x, y: 0, square: p.name } };
        },
        capture: async () => ({ name: place.name, lever: page.lever, won: page.won }),
      });
      rows.push({ name: place.name, ...r.row });
      return r.cap;
    };
    return sweepStage(places, { visit, ask: async (cap) => (asked.push(`${cap.name} lever ${cap.lever}`), { lost: [] }), strong: async () => [] });
  };
  let threw = null;
  let r = null;
  try {
    r = await sweepAlong({ keep, put, sweep });
  } catch (e) {
    threw = e.message;
  }
  const exit = rows.find((x) => x.name === 'exit');
  check(
    'a set-down that reaches the way out is put back and counted as asked, and the sweep goes on from the game as kept',
    !threw && !!r?.swept && exit?.asked && exit.won && exit.why === 'the way out is reached from here' && page.log.slice(0, 4).join() === 'set a,set exit,put,set lever' && seenAt.lever?.state === 'playing' && !seenAt.lever.won,
    threw ?? `${page.log.join(', ')}; at the lever the page was ${JSON.stringify(seenAt.lever)}; the way out's row ${JSON.stringify(exit)}`,
  );
  const lever = rows.find((x) => x.name === 'lever');
  check('and a set-down that throws a lever is asked from as it was captured, and then put back before the next', lever?.asked && lever.putBack && asked.includes('lever lever 1') && seenAt.b?.lever === 0 && page.lever === 0 && page.x === 0, `${asked.join('; ')}; at b the lever ${seenAt.b?.lever}; ${page.log.join(', ')}`);
}

{
  // An aside stage asks the main line's question. Level five's "the golden shaft" is off the main
  // line: swept along the play, what is asked from its places is what "the pump turned" asks, the
  // last stage before it that is not aside, gated by that stage's proof, and never the top of the
  // golden shaft, which only the places by the shaft could answer yes to (77 of the first 82 said no,
  // at 18 seconds and three stronger searches each). The stage's own question, at a stage that is
  // not aside, is its own; and a main line stage's question leaves out what an aside after it reaches.
  const level = buildLevel('five');
  // The second lever thrown, as the play has it there: no goal of "the pump turned" is left due, so
  // what is asked is where the level goes on from.
  const g5 = createGame(level);
  const fresh = snapshot(g5);
  Object.assign(fresh.parts[g5.parts.findIndex((p) => p.id === 'lever2')], { out: 1 });
  const gold = stageIndex(level, 'the golden shaft');
  const pumped = stageIndex(level, 'the pump turned');
  const goldShaft = level.stages[gold].reach.find((t) => t.say === 'the top of the golden shaft');
  const upper = level.stages[pumped].reach.find((t) => t.say === 'the upper floor');
  const inBox = (b) => ({ x: (b[0] + b[2]) / 2 - T.playerW / 2, y: Math.min(b[3], 1e6) - T.playerH - 1 });
  // Stand-in proofs that got everywhere: the lever, the upper floor and the golden shaft's top.
  const everywhere = { reached: new Set(['lever2', 'lever3', 'exit']), rested: [inBox(goldShaft.rest), inBox(upper.rest)], maxX: 1e9 };
  const proofs = level.stages.map(() => everywhere);
  const say = (a) => `${a.by}: ${a.asked.map(nameOf).join(', ') || '-'}`;
  const a = askedAlong(level, gold, fresh, proofs, [0, 1, pumped]);
  check(
    'level five\'s "the golden shaft" is aside, and asks what "the pump turned" asks, not the top of the golden shaft',
    level.stages[gold].aside === true && a.question === pumped && !a.asked.some((t) => nameOf(t) === 'the top of the golden shaft') && a.asked.some((t) => t === 'lever2' || nameOf(t) === 'the upper floor'),
    `the question of "${level.stages[a.question]?.name}": ${say(a)}`,
  );
  const own = askedAlong(level, pumped, fresh, proofs, [0, 1]);
  check('a stage that is not aside asks its own question, and leaves out what an aside after it reaches', own.question === pumped && !own.asked.some((t) => nameOf(t) === 'the top of the golden shaft'), `the question of "${level.stages[own.question]?.name}": ${say(own)}`);
  // Level three's play comes to "the well full" after "along the corridor": the main line
  // before it in the play's order, and not "the door wound", which the list has between.
  const three = buildLevel('three');
  const well = stageIndex(three, 'the well full');
  const past = stageIndex(three, 'along the corridor');
  const q = questionOf(three, well, [0, 1, stageIndex(three, 'the shaft full'), past]);
  check('an aside stage asks the question of the main line stage the play came to before it, in the play\'s order', q === past && questionOf(three, well) === stageIndex(three, 'the door wound'), `"${three.stages[q].name}"; with no play, "${three.stages[questionOf(three, well)].name}"`);
  // Carried, the goals due leave an aside stage out: level one with its secret shaft flooded has come
  // to "pit flooded, shaft dry" on the main line, and the way out and the fourth valve are due.
  const one = buildLevel('one');
  const g = createGame(one);
  const s = snapshot(g);
  // Each worked as the carry's wait reads it: a goal's `out` moved, a vessel's or a wheel's at its top.
  for (const id of ['valve1', 'valve2', 'valve3', 'valve5']) Object.assign(s.parts[g.parts.findIndex((p) => p.id === id)], { open: true, out: 1 });
  for (const id of ['bucket', 'well', 'wheel', 'pit', 'raft']) {
    const k = g.parts.findIndex((p) => p.id === id);
    KINDS[g.parts[k].kind].work(s.parts[k]);
    s.parts[k].out = 1;
  }
  const d = dueGoals(one, relink(one, parsePlain(toPlain({ snapshot: s })).snapshot));
  check('carried, an aside stage is left out of the goals due: level one with its secret shaft flooded asks the main line\'s', d.stages.join() === 'pit flooded, shaft dry' && d.due.includes('exit'), `${d.stages.join(', ')}: ${d.due.join(', ')}`);
}

{
  // Five losses running are one finding, and the target is asked for no more in that stage, while the
  // stage's other targets go on being asked. A stand-in for the page and the workers, its answers
  // coming back out of order: "far" is lost from every place, "near" from none.
  const places = Array.from({ length: 12 }, (_, i) => ({ name: `p${i}`, x: i * 40, y: 0 }));
  const asks = [];
  const strongs = [];
  const visits = {};
  const later = (ms) => new Promise((r) => setTimeout(r, ms));
  const page = {
    visit: async (p) => (await later(4), (visits[p.name] = (visits[p.name] ?? 0) + 1), { name: p.name, n: visits[p.name] }),
    ask: async (cap, dropped) => {
      await later((Number(cap.name.slice(1)) * 7) % 5);
      const asked = ['far', 'near'].filter((t) => !dropped.has(t));
      asks.push({ name: cap.name, asked });
      if (!asked.length) return { lost: [], asked, skipped: 'given up' };
      return { lost: asked.filter((t) => t === 'far'), asked };
    },
    strong: async (cap, goals, dropped) => (strongs.push(cap.name), await later(3), goals.filter((g) => !dropped.has(g))),
  };
  const r = await sweepStage(places, page);
  const askedFar = asks.filter((a) => a.asked.includes('far')).map((a) => a.name);
  check(
    'a target lost from five places running is one finding, with the five places',
    RUNNING === 5 && r.everywhere.length === 1 && r.everywhere[0].target === 'far' && r.everywhere[0].places.length === 5 && !r.findings.length,
    `${r.everywhere.map((e) => `${e.target} from ${e.places.map((p) => p.place.name).join(' ')}`).join('; ') || 'none'}; ${r.findings.length} other findings`,
  );
  check('and it is asked for no more in that stage, nor gone back to for', askedFar.length < places.length && !Object.values(visits).some((n) => n > 1), `asked for "far" at ${askedFar.length} of ${places.length} places; visits ${JSON.stringify(visits)}`);
  check("while the stage's other targets go on being asked at every place", asks.filter((a) => a.asked.includes('near')).length === places.length, `"near" asked at ${asks.filter((a) => a.asked.includes('near')).length}`);
  // Four lost, then one found, then four lost: no run of five, and nothing given up.
  const broken = await sweepStage(places.slice(0, 9), {
    visit: async (p) => ({ name: p.name }),
    ask: async (cap) => ({ lost: cap.name === 'p4' ? [] : ['far'], asked: ['far'] }),
    strong: async (cap, goals) => goals,
  });
  check('four lost, one found and four lost again is no run of five, and each lost place is gone back to', !broken.everywhere.length && broken.kept.length === 8 && broken.findings.length === 8, `${broken.everywhere.length} given up, ${broken.kept.length} kept`);
  // A place the stronger searches find the way from breaks a run as well.
  const doubted = await sweepStage(places.slice(0, 9), {
    visit: async (p) => ({ name: p.name }),
    ask: async () => ({ lost: ['far'], asked: ['far'] }),
    strong: async (cap, goals) => (cap.name === 'p4' ? [] : goals),
  });
  check('and so is one where the stronger searches find a way', !doubted.everywhere.length && doubted.kept.length === 8, `${doubted.everywhere.length} given up, ${doubted.kept.length} kept`);
}

{
  // A run cut short names its unswept stages and does not say "found nothing": the sweep stops
  // visiting when told to, and says so; and what the run says at its end names every stage not swept.
  const places = Array.from({ length: 6 }, (_, i) => ({ name: `p${i}`, x: i * 40, y: 0 }));
  let n = 0;
  const r = await sweepStage(places, { visit: async (p) => (n++, { name: p.name }), ask: async () => ({ lost: [] }), strong: async () => [], stop: () => n >= 3 });
  check('a sweep told to stop visits no place more and says where it was cut', n === 3 && r.cut?.at === 3 && r.cut.of === 6, JSON.stringify(r.cut));
  const stages = [
    { name: 'start', swept: true },
    { name: 'the golden shaft', swept: false, why: 'cut short after 40 of its 100 places' },
    { name: 'the loop closed', swept: false, why: 'not come to: the run was cut short' },
  ];
  const v = verdict(stages, 0, 'at 60 minutes, --most');
  check(
    'a run cut short names its unswept stages and does not say "found nothing"',
    !v.done && !/^found nothing/.test(v.line) && v.line.includes('"the golden shaft"') && v.line.includes('"the loop closed"') && v.unswept.length === 2,
    v.line,
  );
  const whole = verdict([{ name: 'start', swept: true }], 0, null);
  const part = verdict(stages, 0, null);
  check('and "found nothing" is said only of a run that swept every stage', whole.done && whole.line === 'found nothing' && part.line !== 'found nothing' && part.line.includes('"the loop closed"'), `${whole.line} | ${part.line}`);
}

{
  // `checkLevel` accepts a stage that says `aside: true`, and refuses one whose `aside` is not true
  // or left out. Every level of the registry is whole with its asides marked.
  const five = LEVELS.find((l) => l.id === 'five');
  const withAside = (aside) => ({ ...five, build: () => {
    const b = five.build();
    b.stages = b.stages.map((s, i) => (i === 1 ? { ...s, aside } : s));
    return b;
  } });
  const yes = checkLevel(withAside(true));
  const no = checkLevel(withAside('yes'));
  const off = checkLevel(withAside(false));
  check('checkLevel accepts `aside: true`', !yes.length, yes.join(' | '));
  check('and refuses an `aside` that is not true or left out', no.some((w) => /aside/.test(w) && w.includes('"the pipe passing"')) && off.some((w) => /aside/.test(w)), `${no.join(' | ')} / ${off.join(' | ')}`);
  const all = LEVELS.flatMap((l) => checkLevel(l));
  check('and every level of the registry is whole with its asides marked', !all.length && LEVELS.every((l) => l.build().stages.some((s) => s.aside === true)), all.join(' | '));
}

process.exit(failed ? 1 : 0);
