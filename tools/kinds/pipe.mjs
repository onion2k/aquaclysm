// The pipe's own check, in Node, in the made-up levels of tools/kinds/pipe/level.js: what it refuses,
// by name; its mouth in the mask, naming it as the source that lays again what it swallows; its
// inlet, the spout, thrown at about a tank mouth's speed, held while its pump is still; its pump's
// reading of what turns it, said to the liquid once a twentieth of a turn and not at all with no
// table of inlets; its `out`, read off its spout, and its gurgles and its drip; what tools/reach.mjs
// takes a pipe worked to be; and its sample, drawn. The same levels on the page with the real
// liquid are tools/kinds/pipe/liquid.mjs.
//
//   node tools/kinds/pipe.mjs
import '../steady.mjs';
import { createGame, step, relay, snapshot, PROBES } from '../../src/game.js';
import { sources, maskOf, TILE, CPT, GW, W, ROCK, DRAIN, SOLID_PLAYER, LAID_SHIFT, LAID_BY, LAID_MOST } from '../../src/level.js';
import { returnTable } from '../../src/returns.js';
import { lintLevel } from '../../src/levels/index.js';
import { T } from '../../src/tuning.js';
import RULE, { PIPE, RUN, capOf } from '../../src/parts/pipe.js';
import PICTURE from '../../src/pictures/pipe.js';
import EFFECT from '../../src/effects/pipe.js';
import { explore, met } from '../reach.mjs';
import { twoOfEverything } from './samples.js';
import { lift, pair, LIFT } from './pipe/level.js';
import { drawnRight } from './drawn.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const built = (entry = lift) => ({ id: entry.id, ...entry.build() });
const pipeOf = (level) => level.parts.find((p) => p.kind === 'pipe');
const pumped = (more = {}) => {
  const level = built();
  Object.assign(pipeOf(level), { pump: 'crank', ...more });
  return level;
};
const refused = (change, level = built()) => {
  change(level);
  try {
    createGame(level);
    return '';
  } catch (e) {
    return e.message;
  }
};

console.log('-- what it refuses');
{
  const rock = refused((l) => {
    const tiles = l.tiles.slice();
    for (let tx = 7; tx <= 12; tx++) tiles[55 * W + tx] = ROCK;
    l.base = maskOf(tiles);
  });
  check('a mouth in rock, by name', /the pipe "pipe" has its mouth in rock, or off the level, at tile 7, 55/.test(rock), rock);
  const off = refused((l) => (pipeOf(l).mouth = { x: W - 1, y: 10, w: 3, h: 1 }));
  check('a mouth off the level', /has its mouth in rock, or off the level/.test(off), off);
  const spout = refused((l) => (pipeOf(l).spout = { x: 0, y: 30, to: 'down' }));
  check('a spout in rock', /the pipe "pipe" has its spout in rock, or off the level, at tile 0, 30/.test(spout), spout);
  const up = refused((l) => (pipeOf(l).spout = { ...LIFT.spout, to: 'up' }));
  check("a `to` that is not a way it can throw", /lets its water out towards "up", which is not a way: a spout throws 'down', 'left' or 'right'/.test(up), up);
  const none = refused((l) => (pipeOf(l).pump = 'nobody'));
  check('a pump that is no part', /is pumped by "nobody", which is no part of the level/.test(none), none);
  const self = refused((l) => (pipeOf(l).pump = 'pipe'));
  check('a pump that is itself', /is pumped by "pipe", which is itself/.test(self), self);
  const rate = refused((l) => (pipeOf(l).rate = -5));
  check('a rate that is not a positive number', /passes -5 particles a second, and a pipe's rate is a positive number/.test(rate), rate);
  const twice = refused((l) => (pipeOf(l).mouth = { x: 14, y: 55, w: 2, h: 1 }), built(pair));
  check('two mouths over one cell', /the pipe "pipe1" has its mouth over the mouth of "pipe2"/.test(twice), twice);
  // Fifteen pipes are as many as the mask's four bits can number; a sixteenth source that is a pipe is refused.
  const many = (n) => {
    const level = built();
    const at = level.parts.indexOf(pipeOf(level));
    const pools = Array.from({ length: n }, (_, i) => ({ kind: 'pool', id: `pool${i}`, x: 42 + (i % 8), y: 40 + Math.floor(i / 8), w: 1, h: 1 }));
    level.parts.splice(at, 0, ...pools);
    return level;
  };
  const fifteenth = refused(() => {}, many(LAID_MOST - 2));
  const sixteenth = refused(() => {}, many(LAID_MOST - 1));
  check(`the ${LAID_MOST}th source may be a pipe, and the ${LAID_MOST + 1}th may not, by name`, fifteenth === '' && /the pipe "pipe" is source 16 of its level, and the mask can name only the first 15/.test(sixteenth), sixteenth || fifteenth);
}

console.log('-- its place in the mask, its source and its inlet');
{
  const level = built();
  const g = createGame(level);
  const k = sources(level).find((s) => s.id === 'pipe').source;
  const want = DRAIN | SOLID_PLAYER | ((k + 1) << LAID_SHIFT);
  let right = 0;
  let cells = 0;
  const m = LIFT.mouth;
  for (let cy = m.y * CPT; cy < (m.y + m.h) * CPT; cy++) for (let cx = m.x * CPT; cx < (m.x + m.w) * CPT; cx++, cells++) if (g.mask[cy * GW + cx] === want) right++;
  const around = g.mask[(m.y * CPT - 1) * GW + m.x * CPT] & LAID_BY;
  check('every cell of its mouth is a drain the player stands on that names it, and none beside it does', k === 1 && right === cells && cells === m.w * m.h * CPT * CPT && around === 0, `source ${k}, ${right} of ${cells} cells are ${want}`);
  const spout = g.mask[(LIFT.spout.y * CPT + 1) * GW + LIFT.spout.x * CPT + 1];
  check('its spout is open air in the mask', spout === 0, `mask ${spout}`);
  const table = returnTable(level);
  const inlet = table[k];
  const wanted = { x: LIFT.spout.x * TILE + 1, y: LIFT.spout.y * TILE + 1, w: TILE - 2, h: TILE - 2, vx: 0, vy: PIPE.speed, back: true, hold: false };
  check('it is a source that lays nothing, and its inlet is its spout, thrown down at about a tank mouth\'s speed', JSON.stringify(inlet) === JSON.stringify(wanted) && sources(level).length === 2, JSON.stringify(inlet));
  const held = returnTable(pumped())[k];
  check('pumped, its inlet starts held, with its rate', held.hold === true && held.rate === 0 && capOf(pipeOf(pumped())) === PIPE.rate, JSON.stringify(held));
  const limited = returnTable(Object.assign(built(), {}))[k];
  check('unpumped and with no rate it passes as fast as water comes', limited.rate === undefined);
  const lv = built();
  pipeOf(lv).rate = 90;
  check('unpumped with a rate, it passes at that rate', returnTable(lv)[k].rate === 90);
  const side = built();
  pipeOf(side).spout = { x: 33, y: 8, to: 'left' };
  const left = returnTable(side)[k];
  check('a spout thrown left throws left', left.vx === -PIPE.speed && left.vy === 0);
}

console.log('-- its pump, its out, its gurgle and its drip');
{
  const g = createGame(pumped());
  const p = g.byId.pipe;
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const said = [];
  const events = [];
  const liquid = { look() {}, source: (i, entry) => said.push([i, entry]) };
  const run = (n, returns = true) => {
    for (let i = 0; i < n; i++) {
      step(g, {}, sensors, seen, T.step);
      events.push(...g.events.filter((e) => e.id === 'pipe'));
      relay(g, liquid, returns);
    }
  };
  run(5);
  check('pumped by what is still, it says nothing and passes nothing', said.length === 0 && p.drive === 0 && p.out === 0);
  g.byId.crank.out = 1;
  run(5);
  check('turned, its inlet is let go at its full rate, said once', said.length === 1 && said[0][0] === 1 && said[0][1].hold === false && said[0][1].rate === PIPE.rate, JSON.stringify(said));
  g.byId.crank.out = 0.42;
  run(5);
  check('turned at 0.42, it passes at that share of its rate, to the twentieth over', said.length === 2 && Math.abs(said[1][1].rate - PIPE.rate * 0.45) < 1e-9 && said[1][1].hold === false, JSON.stringify(said[1]));
  g.byId.crank.out = 0.43;
  run(5);
  check('a turn that changes by less than a twentieth is not said again', said.length === 2);
  g.byId.crank.out = 0;
  run(5);
  check('still again, its inlet is held, not taken away: the water in it waits and none is lost', said.length === 3 && said[2][1].hold === true && said[2][1].back === true, JSON.stringify(said[2]));
  g.byId.crank.out = 1;
  run(3, false);
  check('with no table of inlets (?noreturn), a change is not handed on', said.length === 3 && p.drive === 1);
  // Water seen leaving the spout: its sensor reads particles crossing it at the rate's flow.
  const fill = (flow) => sensors.set([Math.round((flow * RUN) / PIPE.speed), 0, flow * RUN], p.slot * 4);
  fill(PIPE.rate);
  events.length = 0;
  run(120);
  const gurgles = events.filter((e) => e.type === 'pipeGurgle');
  check('water running out of its spout at its rate is an out of 1', p.out > 0.97 && p.running, `out ${p.out.toFixed(3)}`);
  check('and while it passes it gurgles, at its mouth, now and then', gurgles.length >= 2 && gurgles.length <= 8 && gurgles.every((e) => e.x === (LIFT.mouth.x + LIFT.mouth.w / 2) * TILE && e.y === LIFT.mouth.y * TILE && e.out > 0), `${gurgles.length} in two seconds`);
  fill(PIPE.rate / 2);
  run(120);
  check('half that, half', Math.abs(p.out - 0.5) < 0.03, `out ${p.out.toFixed(3)}`);
  fill(0);
  events.length = 0;
  run(120);
  const drips = events.filter((e) => e.type === 'pipeDrip');
  check('none, nought, and it drips once at its spout as it stops', p.out === 0 && !p.running && drips.length === 1 && drips[0].x === (LIFT.spout.x + 0.5) * TILE && drips[0].y === (LIFT.spout.y + 1) * TILE, `out ${p.out}, ${drips.length} drips`);
  check('its pump turns while what turns it is over nought', p.turn > 0 && PIPE.spin > 0);
  // Another part reads it as it reads any: a gate wired from the pipe is as open as the pipe passes.
  const level = pumped();
  level.parts.push({ kind: 'bars', id: 'gate', flavour: 'gate', from: 'pipe', x: 50, y: 48, w: 1, h: 8 });
  const h = createGame(level);
  h.byId.crank.out = 1;
  const s2 = new Float32Array(PROBES * 4);
  s2.set([20, 0, PIPE.rate * RUN], h.byId.pipe.slot * 4);
  for (let i = 0; i < 120; i++) step(h, {}, s2, seen, T.step);
  check('what is wired from it reads its out', h.byId.gate.open > 0.97, `gate open ${h.byId.gate.open.toFixed(3)}`);
  check('every event it says is in its kind\'s events', events.every((e) => RULE.events[e.type]) && gurgles.every((e) => RULE.events[e.type]));
}

console.log('-- what tools/reach.mjs takes a pipe worked to be');
{
  // A gem behind a gate the pipe opens by passing: worked, the search reaches it; not, it does not.
  const level = pumped();
  level.parts.push({ kind: 'bars', id: 'gate', flavour: 'gate', from: 'pipe', x: 50, y: 2, w: 1, h: 54 }, { kind: 'gem', id: 'gem', x: 56 * TILE, y: 56 * TILE - 6 });
  level.start = { x: 44 * TILE, y: 56 * TILE - T.playerH };
  const up = explore(level, { worked: ['pipe'], reach: ['gem'], not: [] });
  const down = explore(level, { worked: [], reach: [], not: ['gem'] });
  check('worked, it passes at its full rate: its out is 1, and stays 1, for what it drives', met('gem', up) && up.stuck.length === 0, `${up.rests} resting places, ${up.stuck.length} stuck`);
  check('not worked, it passes nothing', !met('gem', down) && down.stuck.length === 0, `${down.rests} resting places`);
  const p = createGame(level).byId.pipe;
  const done = RULE.work(p);
  check('worked, it holds no water to float a player in, and reads its spout flowing', done.water === undefined && done.readings.length === 1 && done.readings[0][2] === capOf(p) * RUN);
}

console.log('-- its sample, its picture and its effect');
{
  const levels = twoOfEverything();
  const lv = levels.find((l) => l.parts.some((p) => p.kind === 'pipe'));
  let made = '';
  try {
    createGame(lv);
  } catch (e) {
    made = e.message;
  }
  const said = lintLevel(lv).filter((s) => /the pipe "/.test(s));
  check('its sample makes a pipe a level of every kind takes, in both halves, and the pipe\'s rules say nothing of it', !!lv && !made && lv.parts.filter((p) => p.kind === 'pipe').length === 2 && said.length === 0, made || said.join(' / ') || lv?.id);
  const fx = { FX: EFFECT.knobs.sparks, K: { mist: 1, drop: 2 }, near: () => true, range: (a, b) => (a + b) / 2, either: () => 1, times: (v) => Math.ceil(v), chance: () => 0.3, emit: (k, x, y) => thrown.push([k, x, y]) };
  let thrown = [];
  const g = createGame(built());
  const p = g.byId.pipe;
  EFFECT.spray(p, g, fx);
  const still = thrown.length;
  p.out = 1;
  thrown = [];
  EFFECT.spray(p, g, fx);
  check('it sprays at its spout while it passes, and not while it is still', still === 0 && thrown.length > 0 && thrown.every(([, x, y]) => Math.abs(x - (LIFT.spout.x + 0.5) * TILE) < 6 && Math.abs(y - (LIFT.spout.y + 1) * TILE) < 6), `${thrown.length} thrown`);
  check("it is heard from its spout's sensor", EFFECT.voice(p).slot === p.slot);
  check('its gurgle is heard and its drip seen', !!EFFECT.sounds.pipeGurgle && !!EFFECT.sounds.pipeDrip && !!EFFECT.sparks.pipeDrip && !!EFFECT.unseen.pipeGurgle);
  check('a game made again is the game it was made as', JSON.stringify(snapshot(createGame(built()))) === JSON.stringify(snapshot(createGame(built()))));
}
drawnRight(check, 'pipe', PICTURE, (g) => g.byId.pipe, pumped(), [
  (p) => p,
  (p) => Object.assign(p, { drive: 1, turn: 1.3, out: 1, running: true }),
  (p) => Object.assign(p, { drive: 0.5, turn: 2.1, out: 0.4, running: true }),
]);

console.log(failed ? `\n${failed} failed` : '\nthe pipe holds');
process.exit(failed ? 1 : 0);
