// The fountain's own check. In Node, in the made-up room of tools/kinds/water.js: its inlet is
// the nozzle's, thrown up at the speed its rise needs, held while it is off and let go while it is
// on; a change is said once and handed to the liquid by `relay`, and not at all with no table of
// inlets; its water is laid where the drain swallows it; a fountain the liquid cannot throw, or
// with no drain under it, is refused; tools/reach.mjs, given it worked, rides it to a ledge the
// jetpack cannot reach, and without it does not; its picture is held to whole pixels and the
// palette, and its spray to its head while it runs. With `--liquid` the same room is played on
// the page with the real liquid, on Chromium's CPU adapter, or on the GPU with `--gpu`.
//
//   node tools/kinds/fountain.mjs
//   node tools/kinds/fountain.mjs --liquid [--gpu] [--shots dir] [--phone]
import { createGame, step, relay, PROBES } from '../../src/game.js';
import { seedParticles, TILE, CELL, GW, DRAIN } from '../../src/level.js';
import { returnTable } from '../../src/returns.js';
import { T } from '../../src/tuning.js';
import { FOUNTAIN, speedFor } from '../../src/parts/fountain.js';
import PICTURE from '../../src/pictures/fountain.js';
import EFFECT from '../../src/effects/fountain.js';
import { explore, met } from '../reach.mjs';
import { room, NOZZLE, RISE, LEDGE } from './water.js';
import { drawnRight } from './drawn.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const built = () => ({ id: room.id, ...room.build() });
const unwired = () => {
  const level = built();
  level.parts = level.parts.map((p) => (p.kind === 'fountain' ? (({ from, ...rest }) => rest)(p) : p));
  return level;
};

console.log('-- in Node');
const speed = speedFor(RISE);
const mouth = { x: NOZZLE.x * TILE + 1, y: NOZZLE.y * TILE - 4, w: TILE - 2, h: 3, vx: 0, vy: -speed, back: true };
const same = (a, b) => a && b && Object.keys(b).every((k) => Math.abs(a[k] - b[k]) < 1e-9 || a[k] === b[k]);
{
  const [held] = returnTable(built());
  check('wired to a lever that is off, its water comes back to the nozzle and is held there', same(held, { ...mouth, hold: true }), JSON.stringify(held));
  const [running] = returnTable(unwired());
  check('wired to nothing it is always on: up out of the nozzle, at the speed its rise needs', same(running, { ...mouth, hold: false }) && Math.abs(speed - Math.sqrt(2 * T.liquidGravity * (RISE * TILE + FOUNTAIN.short))) < 1e-9, `${speed.toFixed(1)}px a second for ${RISE} tiles`);
}
{
  const g = createGame(built());
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const said = [];
  const liquid = { look() {}, source: (i, entry) => said.push([i, entry]) };
  const run = (n, returns = true) => {
    for (let i = 0; i < n; i++) {
      step(g, {}, sensors, seen, T.step);
      relay(g, liquid, returns);
    }
  };
  run(5);
  check('off from the start, it says nothing while it stays off', said.length === 0 && g.byId.fountain.out === 0);
  g.byId.lever.out = 1;
  run(5);
  check('turned on, its inlet is let go, said once and handed to the liquid', said.length === 1 && said[0][0] === 0 && same(said[0][1], { ...mouth, hold: false }) && g.byId.fountain.out === 1, JSON.stringify(said));
  g.byId.lever.out = 0;
  run(5);
  check('turned off, its inlet is held, not taken away: the water waits and none is lost', said.length === 2 && same(said[1][1], { ...mouth, hold: true }) && said[1][1].back === true, JSON.stringify(said[1]));
  g.byId.lever.out = 1;
  run(3, false);
  check('with no table of inlets (?noreturn), a change is not handed on', said.length === 2 && g.byId.fountain.on);
}
{
  const level = built();
  const laid = seedParticles(level, 1);
  const n = laid.length / 6;
  let inDrain = 0;
  for (let i = 0; i < n; i++) if (level.base[Math.floor(laid[i * 6 + 1] / CELL) * GW + Math.floor(laid[i * 6] / CELL)] & DRAIN) inDrain++;
  check('it lays its water in the drain under the nozzle, which swallows it at once', n === Math.ceil(FOUNTAIN.perSpeed * speed) && inDrain === n, `${n} particles, ${inDrain} in the drain`);
  const more = built();
  more.parts = more.parts.map((p) => (p.kind === 'fountain' ? { ...p, water: 2500 } : p));
  check('or as much as its entry says', seedParticles(more, 1).length / 6 === 2500);
}
{
  const refused = (change) => {
    const level = built();
    change(level);
    try {
      createGame(level);
      return '';
    } catch (e) {
      return e.message;
    }
  };
  const dry = refused((l) => (l.base = l.base.map((v) => v & ~DRAIN)));
  check('a fountain with no drain under it is refused, by name', /fountain "fountain" stands on no drain/.test(dry), dry);
  const high = refused((l) => (l.parts = l.parts.map((p) => (p.kind === 'fountain' ? { ...p, rise: 60 } : p))));
  check('and one higher than the liquid can throw', /fountain "fountain" is to rise 60 tiles: .* at most 55/.test(high), high);
}
{
  // The search, given the fountain worked, rides it to the ledge and takes the gem; not without.
  const level = built();
  const up = explore(level, { worked: ['fountain'], reach: ['gem'], not: [] });
  const down = explore(level, { worked: [], reach: [], not: ['gem'] });
  check('tools/reach.mjs rides a fountain that is on to the ledge at its height, and takes the gem', met('gem', up) && up.stuck.length === 0, `${up.rests} resting places, ${up.stuck.length} stuck`);
  check('and without it, the ledge is out of the jetpack\'s reach', !met('gem', down) && down.stuck.length === 0, `${down.rests} resting places`);
  check('the ledge is a tile under where the column holds the player\'s feet', NOZZLE.y - LEDGE.y === RISE - 1);
}
{
  // Its spray is thrown at its head while it runs and its head's box holds water, and not otherwise.
  const g = createGame(built());
  const f = g.byId.fountain;
  const sensors = new Float32Array(PROBES * 4);
  sensors[(f.slot + 1) * 4] = 40;
  let thrown = [];
  let n = 0;
  const fx = { FX: EFFECT.knobs.sparks, sensors, K: { mist: 1, drop: 2 }, near: () => true, range: (a, b) => (a + b) / 2, either: () => 1, times: (v) => Math.ceil(v), chance: () => (n++ % 7) / 7, emit: (k, x, y) => thrown.push([k, x, y]) };
  EFFECT.spray(f, g, fx);
  const off = thrown.length;
  f.on = true;
  thrown = [];
  EFFECT.spray(f, g, fx);
  const head = NOZZLE.y * TILE - RISE * TILE;
  check('it sprays at its head while it runs, and not while it is off', off === 0 && thrown.length > 0 && thrown.every(([, , y]) => Math.abs(y - head) < 24), `${thrown.length} thrown about y ${thrown[0]?.[2]}`);
  check('it is heard from its column\'s sensor', EFFECT.voice(f).slot === f.slot && EFFECT.voice(f).h > RISE * TILE);
}
drawnRight(check, 'fountain', PICTURE, (g) => g.byId.fountain, built(), [(f) => f, (f) => Object.assign(f, { on: true, out: 1 })]);

if (process.argv.includes('--liquid')) await (await import('./onpage.js')).fountain(check);

console.log(failed ? `\n${failed} failed` : '\nthe fountain holds');
process.exit(failed ? 1 : 0);
