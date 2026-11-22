// The float valve's own check on the real liquid, in the made-up levels of tools/kinds/float/level.js
// served to the page for the length of the check (tools/kinds/lab.js). A tank hangs over a basin of rock
// with a floor of bars and a drain under it; a float watches the basin.
//
//   filling: the float calls 'fill' and the tank is wired from it. From three starts the basin fills to its
//   line, to within a tile, and the tank shuts; a lever that opens the basin's floor drains it, the float
//   calls again as it falls under its low line, and the lever shut the basin comes back to the line.
//   a tide: the float calls 'drain' and its floor of bars is wired from it, with a tank running into the
//   basin all the while. A floor as wide as the mouth turns it ten times, as does one four times as wide,
//   with its period said as a mean and a spread; one half as wide never empties the basin, and it never
//   turns: that is the rule `lint` holds (`FLOAT.tide` in src/parts/float.js).
//
// While the float calls and its tank pours, the filling is stepped as at real time (`pace`, tools/kinds/lab.js),
// whatever the speed: the tank pours 1,300 particles a second and shuts on a reading, a reading lands a frame or
// two after it is asked for, and at four times speed a frame is four steps or more. Traced on the GPU with
// another program drawing on it, 2026-11-22: in the starts that held a reading landed every 4 steps and the tank
// shut at 3.05 to 3.10 s; in 5 starts of 24 the readings stalled in the last second (waits of 8 to 40 steps), the
// tank shut at 3.28 to 3.68 s, and 200 to 560 particles more stood the basin 3 to 10 pixels over its line, where
// a tile is the bar. Paced, a reading lands every step or two: 16 starts of 16 beside those shut at 3.02 s and
// stood 1.6 to 5.4 pixels under the line, and the check then held 20 runs of 20 where it had held 5 of 8.
//
// Every particle is counted with `censusAt()` (the particles with the game's clock as it was when they were
// copied, tools/kinds/lab.js), and none may be lost or made nor lie anywhere but in the tank, its fall, the
// basin's shaft and the drain under it. The float is read every frame the game's clock moves (`record`).
//
//   node tools/kinds/float/liquid.mjs              on Chromium's CPU adapter
//   node tools/kinds/float/liquid.mjs --gpu        on the machine's GPU, at four times speed
//   --speed N                                      the game this many times as fast (the GPU only)
//   --shots dir                                    a picture at each moment worth seeing, at 960x540
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { SPEED } from '../../browser.mjs';
import { TANK, BASIN, WALLS, FLOOR, FLOAT, MOUTH } from './level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = mode === 'gpu' ? Number(arg('--speed') ?? SPEED) : 1;
const shots = arg('--shots');
// --only fill or --only tide runs that half, while a room is being made.
const only = arg('--only');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;
// How far from the line it is said to fill to a basin may stand when it settles: a tile.
const WITHIN = TILE;
// How many times a tide must turn, and how long it has, in the game's seconds, to do so.
const TURNS = 10;
const MOST = 120;
// How steady a tide's period is: its spread (the standard deviation) a share of its mean at the most, and its
// longest period no more than this many times its shortest. Measured 2026-11-21 on the GPU: the spread was
// 0.04 to 0.09 of the mean and the longest 1.1 to 1.4 times the shortest.
const STEADY = 0.2;
const EVEN = 1.7;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const mean = (v) => v.reduce((a, b) => a + b, 0) / (v.length || 1);
const spread = (v) => Math.sqrt(mean(v.map((x) => (x - mean(v)) ** 2)));
const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];

// The line the basin is filled to, in level pixels: the float's `high` of its height up from its floor.
const LINE = BASIN.floor * TILE - FLOAT.high * FLOAT.h * TILE;

// Where a particle may lie: in the tank (its walls and plug row too), falling from its mouth to the shaft, or
// in the shaft down to the drain under it.
const inTank = (q) => q[0] >= TANK.x0 * TILE && q[0] < (TANK.x1 + 1) * TILE && q[1] >= TANK.y0 * TILE && q[1] < (TANK.y1 + 1) * TILE;
const inFall = (q, mouth) => q[0] >= (TANK.o0 - 1 - mouth) * TILE && q[0] < (TANK.o1 + 3 + mouth) * TILE && q[1] >= TANK.y1 * TILE && q[1] < WALLS.top * TILE;
const inShaft = (q) => q[0] >= WALLS.left * TILE && q[0] < (WALLS.right + 1) * TILE && q[1] >= WALLS.top * TILE && q[1] < (FLOOR + 2) * TILE;
const inBasin = (q) => q[0] >= BASIN.x0 * TILE && q[0] < (BASIN.x1 + 1) * TILE && q[1] >= BASIN.top * TILE - 5 * TILE && q[1] < BASIN.floor * TILE;

// Every particle, said for: alive, waiting to come back, gone for good, and those that lie where none should.
function said(all, mouth = MOUTH) {
  const alive = all.filter((q) => q[4] > 0.5);
  return {
    all: all.length,
    alive: alive.length,
    waiting: all.filter((q) => q[4] < -0.5).length,
    gone: all.filter((q) => Math.abs(q[4]) < 0.5).length,
    strays: alive.filter((q) => !inTank(q) && !inFall(q, mouth) && !inShaft(q)),
    inTank: alive.filter(inTank).length,
  };
}
const words = (c) => `${c.alive} alive, ${c.waiting} waiting, ${c.gone} gone, ${c.strays.length} strays${c.strays.length ? ` (the first at ${c.strays[0].slice(0, 2).map((v) => v.toFixed(0))})` : ''}`;

// Where the water in the basin stands, in level pixels: the third of a hundred, from the top, of the y of the
// particles that lie still in it, which leaves out spray.
function surface(all) {
  const ys = all.filter((q) => q[4] > 0.5 && inBasin(q) && Math.abs(q[3]) < 25).map((q) => q[1]);
  if (ys.length < 200) return null;
  ys.sort((a, b) => a - b);
  return ys[Math.floor(ys.length * 0.03)];
}

console.log(`-- on the page, with the real liquid (${mode}, ${speed} times real time)`);

async function stage(id) {
  const t = await openLab({ levels: [{ from: 'tools/kinds/float/level.js', name: 'LABS' }], level: id, mode, speed });
  t.shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${mode}.png`));
  t.set = (id, out) => t.read(([id, out]) => (sluice.game.byId[id].out = out), [id, out]);
  t.float = () => t.read(() => ({ out: sluice.game.byId.float.out, level: sluice.game.byId.float.level, count: sluice.game.byId.float.count }));
  // The player is out of the way, on the floor to the left, where the lab puts them.
  return t;
}

// -- filling
if (!only || only === 'fill') {
  const t = await stage('float-fill');
  await t.pace('(g) => g.byId.float.out === 1');
  await t.record('(g) => [g.byId.float.out, g.byId.float.level]');
  const early = await t.censusAt();
  const c0 = said(early.all);
  check('at the start every particle is in the tank, none is lost, and the float is calling for water', c0.gone === 0 && c0.alive > 3000 && c0.strays.length === 0 && (await t.float()).out === 1, words(c0));
  const TOTAL = c0.all;
  const offsets = [];
  for (let start = 1; start <= 3; start++) {
    if (start > 1) {
      await t.read(() => sluice.restart());
      await t.record('(g) => [g.byId.float.out, g.byId.float.level]');
      await t.waitGame(1);
    }
    const shut = await t.waitFor(() => sluice.game.byId.float.out === 0 && sluice.game.time > 1, 40);
    await t.waitGame(14);
    const stands = [];
    let c;
    for (let i = 0; i < 5; i++) {
      await t.waitGame(1);
      c = await t.censusAt();
      stands.push(surface(c.all));
    }
    const notes = await t.stop();
    const turned = notes.filter(([, [out]], i) => i > 0 && out !== notes[i - 1][1][0]);
    const peak = Math.max(...notes.map(([, [, level]]) => level));
    const off = median(stands.filter((s) => s !== null)) - LINE;
    offsets.push(off);
    const fell = said(c.all);
    check(`start ${start}: the basin fills to its line to within a tile, and the float shuts the tank`, shut && Math.abs(off) < WITHIN && (await t.float()).out === 0 && turned.length === 1, `stands ${off.toFixed(1)} pixels from the line (${LINE.toFixed(1)}), calling shut at ${turned[0] ? turned[0][0].toFixed(1) : 'never'}s with ${peak.toFixed(2)} of the box read at the most against its high line of ${FLOAT.high}`);
    check(`start ${start}: and every particle is said for: none lost or made, none anywhere but the tank, its fall and the shaft`, fell.all === TOTAL && fell.gone === 0 && fell.strays.length === 0, words(fell));
    if (start === 1) await t.shoot('float-filled');
  }
  console.log(`     the water stood ${offsets.map((o) => o.toFixed(1)).join(', ')} pixels from the line over three starts (a tile is ${TILE})`);

  // Drained by a lever: its floor opens, the basin empties, the float calls as it falls under its low line.
  await t.record('(g) => [g.byId.float.out, g.byId.float.level]');
  await t.set('let', 1);
  const dry = await t.waitFor(() => sluice.game.byId.float.level < sluice.game.byId.float.low - 0.02, 60);
  await t.waitGame(0.5);
  await t.shoot('float-drained');
  const calling = await t.float();
  check('drained by the lever it falls under its low line, and the float calls for water again', dry && calling.out === 1 && calling.level < FLOAT.low, `${calling.level.toFixed(2)} of the box, calling ${calling.out}`);
  // With the floor still open the tank's water falls through; shut again, the basin fills to the line.
  await t.waitGame(3);
  await t.set('let', 0);
  const back = await t.waitFor(() => sluice.game.byId.float.out === 0, 60);
  await t.waitGame(14);
  const stands = [];
  let c;
  for (let i = 0; i < 5; i++) {
    await t.waitGame(1);
    c = await t.censusAt();
    stands.push(surface(c.all));
  }
  const off = median(stands.filter((s) => s !== null)) - LINE;
  const again = said(c.all);
  const log = await t.stop();
  const rises = log.filter(([, [out]], i) => i > 0 && out === 1 && log[i - 1][1][0] === 0).length;
  const falls = log.filter(([, [out]], i) => i > 0 && out === 0 && log[i - 1][1][0] === 1).length;
  check('and the lever shut, the basin comes back to the line, to within a tile, and the tank shuts', back && Math.abs(off) < WITHIN && (await t.float()).out === 0, `stands ${off.toFixed(1)} pixels from the line, ${rises} calls and ${falls} stops since the lever`);
  check('with every particle said for', again.all === TOTAL && again.gone === 0 && again.strays.length === 0, words(again));
  // A restart puts everything back.
  await t.read(() => sluice.restart());
  await t.waitGame(0.3);
  const fresh = await t.float();
  const brand = said((await t.censusAt()).all);
  check('a restart puts everything back: the basin empty and calling, every particle in its tank', fresh.out === 1 && fresh.level < FLOAT.low && brand.strays.length === 0 && brand.all === TOTAL && brand.gone === 0, `${fresh.level.toFixed(2)} of the box; ${words(brand)}`);
  check('no errors on the console', t.errors.length === 0, t.errors.slice(0, 2).join(' | '));
  await t.close();
}

// -- a tide: the float calls 'drain', its floor wired from it, a tank running over the basin all the while.
// Run until it has turned TURNS times (a turn is a fall of the float's `out` to 0 after a rise to 1, after
// the basin's first filling), or MOST seconds have gone; says its periods, and counts every particle.
async function tide(id, mouth, label) {
  const t = await stage(id);
  await t.set('run', 1);
  const total = (await t.censusAt()).all.length;
  await t.record('(g) => [g.byId.float.out, g.byId.float.level]');
  const started = await t.gameTime();
  const looks = [];
  while ((await t.gameTime()) - started < MOST) {
    await t.waitGame(4);
    const c = said((await t.censusAt()).all, mouth);
    looks.push(c);
    const so_far = await t.read(() => window.__notes.filter(([, [out]], i, a) => i > 0 && out === 1 && a[i - 1][1][0] === 0).length);
    if (so_far >= TURNS + 1 && (await t.gameTime()) - started > 20) break;
  }
  const notes = await t.stop();
  const up = notes.filter(([, [out]], i) => i > 0 && out === 1 && notes[i - 1][1][0] === 0).map(([time]) => time);
  const down = notes.filter(([, [out]], i) => i > 0 && out === 0 && notes[i - 1][1][0] === 1).map(([time]) => time);
  const periods = up.slice(1).map((time, i) => time - up[i]);
  const open = down.map((time, i) => time - up.filter((u) => u < time).at(-1)).filter((d) => Number.isFinite(d));
  const lost = looks.filter((c) => c.all !== total || c.gone > 0 || c.strays.length > 0);
  await t.shoot(`${id}-running`);
  const result = { id, label, up: up.length, down: down.length, periods, open, lost, errors: t.errors.slice(0, 2), last: looks.at(-1) };
  await t.close();
  return result;
}

if (!only || only === 'tide') {
console.log("-- a tide: calls 'drain', the floor wired from it, a tank running over the basin all the while");
const report = (r) => `${r.up} rises and ${r.down} falls; period ${mean(r.periods).toFixed(2)} s, spread ${spread(r.periods).toFixed(2)} (${((spread(r.periods) / mean(r.periods)) * 100).toFixed(0)}%), from ${Math.min(...r.periods).toFixed(2)} to ${Math.max(...r.periods).toFixed(2)}; open ${mean(r.open).toFixed(2)} s a turn`;
const wide = await tide('float-tide-8', MOUTH, 'a floor eight tiles wide, four times the mouth');
check(`a floor four times as wide as the mouth turns it ${TURNS} times`, wide.up >= TURNS + 1 && wide.down >= TURNS, report(wide));
check('with a steady period', mean(wide.periods) > 1 && spread(wide.periods) / mean(wide.periods) < STEADY && Math.max(...wide.periods) / Math.min(...wide.periods) < EVEN, report(wide));
check('and every particle said for, at every look: none lost or made, none stray', wide.lost.length === 0, wide.lost.length ? words(wide.lost[0]) : words(wide.last));
const rule = await tide('float-tide-2', MOUTH, 'a floor as wide as the mouth');
check(`a floor as wide as the mouth turns it ${TURNS} times (the rule \`lint\` holds)`, rule.up >= TURNS + 1 && rule.down >= TURNS, report(rule));
check('with a steady period, and every particle said for', mean(rule.periods) > 1 && spread(rule.periods) / mean(rule.periods) < STEADY && Math.max(...rule.periods) / Math.min(...rule.periods) < EVEN && rule.lost.length === 0, `${report(rule)}; ${rule.lost.length ? words(rule.lost[0]) : words(rule.last)}`);
const four = await tide('float-tide-4-of-4', 4, 'a floor as wide as a mouth of four');
check(`as wide as a mouth of four, the rule holds as it does for a mouth of two`, four.up >= TURNS + 1 && four.down >= TURNS && four.lost.length === 0, `${report(four)}${four.lost.length ? '; ' + words(four.lost[0]) : ''}`);
const half = await tide('float-tide-1', MOUTH, 'a floor half as wide as the mouth');
check('a floor half as wide as the mouth never empties the basin: the float calls once and never stops', half.up === 1 && half.down === 0, `${half.up} rises and ${half.down} falls in ${MOST}s`);
check('no errors on the console', [wide, rule, four, half].every((r) => r.errors.length === 0), [wide, rule, four, half].flatMap((r) => r.errors).join(' | '));

}

console.log(failed ? `\n${failed} failed` : '\nthe float holds');
process.exit(failed ? 1 : 0);
