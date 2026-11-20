// The pipe's own check on the real liquid, in the made-up levels of tools/kinds/pipe/level.js served
// to the page for the length of the check (tools/kinds/lab.js). A tank at the bottom of the room
// pours into a pipe's mouth and every particle of it comes out of the spout at the top, into the
// basin where a second tank would be, none lost and none made; pumped by what is still, nothing comes
// out and every drop is kept, and turned, it passes at its rate; two pipes side by side keep to
// their own water; water that leaves the spout and finds a drain goes back to the tank it came from,
// not to the pipe; and a restart puts everything back. The lamps the tank and the pump are wired
// from are thrown by setting their `out`, which nothing else sets. Every particle is counted with
// `census()`: [x, y, vx, vy, tag], the tag its source plus one while it lives and the negative of
// that while it waits, and while it waits its vx is the source that will lay it again, plus one, or
// 0 for its own (src/liquid.js).
//
//   node tools/kinds/pipe/liquid.mjs              on Chromium's CPU adapter
//   node tools/kinds/pipe/liquid.mjs --gpu        on the machine's GPU, at four times speed
//   --speed N                                     the game this many times as fast (the GPU only)
//   --shots dir                                   a picture at each moment worth seeing, at 960x540
//
// It is not in `npm run check`, which is Node only; `npm run full` runs it.
import '../../steady.mjs';
import { mkdirSync } from 'node:fs';
import { openLab } from '../lab.js';
import { SPEED } from '../../browser.mjs';
import { POUR } from '../../../src/levels/index.js';
import { LIFT, PAIR } from './level.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const mode = process.argv.includes('--gpu') ? 'gpu' : 'soft';
const speed = mode === 'gpu' ? Number(arg('--speed') ?? SPEED) : 1;
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const TILE = 8;
const RATE = 150;
// A tank keeps a film on its floor once it has drained, which is the tank's and not the pipe's, and the
// pipe is not judged by it: what it is judged by is counted to the particle (none lost, none made, none
// lying anywhere but in the basin, the tank or the pipe's own way). The film is held only to say the tank
// has emptied, at twice POUR.keeps (src/levels/index.js). That number is the most eight tanks kept when
// it was measured (93 of 3,744), and it was this check's bar until 2026-11-20: 94 particles of this
// tank's 3,762, which kept 55 to 91 in 177 counts that day, and 93 in one more, at fifteen
// seconds. The bar was never seen to fail by the film alone; it was the largest of eight readings of a
// thing that varies, and stood three over the most seen.
const FILM = 2 * POUR.keeps;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const inBox = (q, b) => q[0] >= b.x0 * TILE && q[0] < (b.x1 + 1) * TILE && q[1] >= b.y0 * TILE && q[1] < (b.y1 + 1) * TILE;
const inTank = (q, t) => q[0] >= t.x * TILE && q[0] < (t.x + t.w) * TILE && q[1] >= t.y * TILE && q[1] < (t.y + t.h) * TILE;
const of = (q, source) => Math.abs(Math.abs(q[4]) - (source + 1)) < 0.25;
// The pipe's own way in pipe-lift, where water that is neither in the tank nor in the basin may be: falling
// from the tank's mouth into the sump over the pipe's mouth, and falling from the spout between the basin's
// walls. Anywhere else, it has strayed.
const SUMP = { x0: LIFT.mouth.x, y0: LIFT.tank.y + LIFT.tank.h, x1: LIFT.mouth.x + LIFT.mouth.w - 1, y1: LIFT.mouth.y };
const FALL = { x0: LIFT.basin.x0, y0: Math.min(LIFT.rim, LIFT.spout.y), x1: LIFT.basin.x1, y1: LIFT.basin.y0 - 1 };

async function stage(id, query = '') {
  const t = await openLab({ levels: [{ from: 'tools/kinds/pipe/level.js', name: 'LABS' }], level: id, mode, query, speed });
  t.shoot = async (name) => shots && (await t.shot(`${shots}/${name}-${mode}.png`));
  t.set = (id, out) => t.read(([id, out]) => (sluice.game.byId[id].out = out), [id, out]);
  // Tank A's water (source 0), by where it is.
  t.lift = async () => {
    const { at, all } = await t.censusAt();
    const mine = all.filter((q) => of(q, 0));
    const waiting = mine.filter((q) => q[4] < -0.5);
    return {
      // The game's clock when these were counted.
      at,
      all: all.length,
      mine: mine.length,
      alive: mine.filter((q) => q[4] > 0.5).length,
      waiting: waiting.length,
      // Waiting to be laid again by the pipe (source 1), and waiting to go home.
      inPipe: waiting.filter((q) => Math.round(q[2]) === 2).length,
      home: waiting.filter((q) => Math.round(q[2]) === 0).length,
      gone: all.filter((q) => Math.abs(q[4]) < 0.5).length,
      tank: mine.filter((q) => q[4] > 0.5 && inTank(q, LIFT.tank)).length,
      basin: mine.filter((q) => q[4] > 0.5 && inBox(q, LIFT.basin)).length,
      // Living on the pipe's way, to its mouth and from its spout, and living anywhere else: on the room's floor, say.
      sump: mine.filter((q) => q[4] > 0.5 && inBox(q, SUMP)).length,
      fall: mine.filter((q) => q[4] > 0.5 && inBox(q, FALL)).length,
      strays: mine.filter((q) => q[4] > 0.5 && !inTank(q, LIFT.tank) && !inBox(q, LIFT.basin) && !inBox(q, SUMP) && !inBox(q, FALL)).map((q) => `${Math.round(q[0])},${Math.round(q[1])}`),
      list: all,
    };
  };
  return t;
}
const say = (c) => `${c.alive} living, ${c.waiting} waiting (${c.inPipe} in the pipe), ${c.gone} gone, of ${c.mine} laid; ${c.all} particles in all`;
// The film, where it lies and going round: in the tank, and dried and waiting to be laid in it again.
const film = (c) => c.tank + c.home;
// What is on the pipe's own way: falling to its mouth or from its spout, and waiting in it.
const way = (c) => c.sump + c.inPipe + c.fall;
const strayed = (c) => (c.strays.length ? `${c.strays.length} lying elsewhere, at ${c.strays.slice(0, 6).join(' ')}` : 'none lying anywhere else');

console.log(`-- on the page, with the real liquid (${mode === 'gpu' ? `GPU, at ${speed} times speed` : 'CPU adapter'})`);

// ---- Up the pipe, and back -------------------------------------------------------------------
{
  const t = await stage('pipe-lift');
  await t.teleport(24 * TILE, 56 * TILE - 14);
  await t.waitGame(0.5);
  const before = await t.lift();
  check('before, every particle is tank A\'s and in it', before.mine === before.all && before.tank === before.all && before.all > 3000, `${before.tank} in tank A of ${before.all}`);
  await t.shoot('pipe-still');
  await t.set('tap', 1);
  await t.waitGame(5);
  await t.shoot('pipe-passing');
  const passing = await t.read(() => ({ out: sluice.game.byId.pipe.out, running: sluice.game.byId.pipe.running }));
  await t.waitGame(25);
  const after = await t.lift();
  check(
    'opened, within thirty seconds its water has gone down the mouth at the bottom and out of the spout at the top into the basin, all but the film the tank keeps: every particle counted before is counted after',
    after.basin >= before.all * (1 - FILM) && film(after) <= before.all * FILM && after.all === before.all && after.mine === before.all && after.gone === 0,
    `before: ${before.tank} in tank A; after thirty seconds: ${after.basin} in the basin, ${after.tank} a film in the tank and ${after.home} of it dried and waiting to be laid there again, ${way(after)} on their way through the pipe; ${say(after)}`,
  );
  check(
    'and none of it lies anywhere else: every particle that is not in the basin is in the tank, or on its way through the pipe, or waiting',
    after.strays.length === 0 && after.basin + film(after) + way(after) === before.all,
    `${strayed(after)}; ${after.basin} in the basin, ${film(after)} the tank's film, ${way(after)} on their way, of ${before.all}`,
  );
  check('while it passed, its out said so, and it is still once it has all gone through', passing.out > 0.3 && passing.running, `out ${passing.out.toFixed(2)} while passing`);
  await t.teleport(27 * TILE - 1, LIFT.basin.y0 * TILE - 14);
  await t.waitGame(0.3);
  await t.shoot('pipe-basin');
  // A restart puts it all back: the tank full and shut, the basin empty, nothing in the pipe.
  await t.read(() => sluice.restart());
  await t.waitGame(0.5);
  const again = await t.lift();
  const pipe = await t.read(() => ({ out: sluice.game.byId.pipe.out, said: sluice.game.byId.pipe.said, open: sluice.game.byId.tank.open }));
  check('a restart puts everything back: the tank full and shut, the basin empty, none in the pipe', again.tank === before.all && again.basin === 0 && again.waiting === 0 && again.all === before.all && pipe.out === 0 && !pipe.open, `${again.tank} in tank A, ${again.basin} in the basin, ${again.waiting} waiting`);
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

// ---- The pump ----------------------------------------------------------------------------------
{
  const t = await stage('pipe-lift', `pump=1&rate=${RATE}`);
  await t.teleport(24 * TILE, 56 * TILE - 14);
  const before = await t.lift();
  await t.set('tap', 1);
  await t.waitGame(15);
  const held = await t.lift();
  await t.shoot('pipe-pump-still');
  check(
    'pumped by what is still, nothing comes out, and every drop that went in is kept in it: every particle is in the pipe, falling to its mouth, or the tank\'s film',
    held.basin === 0 && held.fall === 0 && held.strays.length === 0 && held.gone === 0 && held.mine === before.all && held.inPipe + held.sump + film(held) === before.all && held.inPipe >= before.all * (1 - FILM) && film(held) <= before.all * FILM,
    `${held.basin} in the basin and ${held.fall} under the spout, ${held.inPipe} kept in the pipe and ${held.sump} falling to its mouth, ${held.tank} a film in the tank and ${held.home} of it dried and waiting to be laid there again, ${strayed(held)}; ${say(held)}`,
  );
  await t.set('crank', 1);
  await t.waitGame(2);
  // Each count is taken with the game's clock as it was when the particles were copied. Read from here after the
  // count had come back, the clock was up to 0.8 s of the game's late at four times speed, and by a different
  // amount each time: a pipe passing 150 a second read as 139 to 156. And its `out` is its sensor's reading,
  // smoothed over a quarter of a second, so it is noted every frame of those ten seconds and held by its mean.
  const a = await t.lift();
  await t.record((g) => g.byId.pipe.out);
  await t.waitGame(10);
  const b = await t.lift();
  const outs = (await t.stop()).map((n) => n[1]);
  await t.shoot('pipe-pump-turning');
  const rate = (b.basin - a.basin) / (b.at - a.at);
  const out = outs.reduce((s, v) => s + v, 0) / (outs.length || 1);
  check(`turned, it passes at its rate of ${RATE} a second, to within a tenth`, Math.abs(rate - RATE) <= RATE / 10, `${rate.toFixed(1)} a second over ${(b.at - a.at).toFixed(1)}s: ${a.basin} then ${b.basin} in the basin, each counted with the clock it was counted at`);
  check('and its own out says it passes at its rate, to a fifth, for what reads it', outs.length >= 20 && Math.abs(out - 1) <= 0.2, `out ${out.toFixed(2)} of 1 over those seconds, from ${Math.min(...outs).toFixed(2)} to ${Math.max(...outs).toFixed(2)} in ${outs.length} frames`);
  await t.set('crank', 0);
  await t.waitGame(4);
  const c = await t.lift();
  await t.waitGame(3);
  const d = await t.lift();
  check('stopped again, it lets out no more, and keeps the rest', d.basin === c.basin && d.gone === 0 && d.mine === before.all && d.inPipe > 0, `${c.basin} then ${d.basin} in the basin, ${d.inPipe} kept in the pipe`);
  await t.set('crank', 1);
  await t.waitGame(30);
  const e = await t.lift();
  check(
    'turned again, the rest comes out, none lost or made, and none lying anywhere but in the basin, the tank and the pipe\'s way',
    e.basin >= before.all * (1 - FILM) && film(e) <= before.all * FILM && e.strays.length === 0 && e.basin + film(e) + way(e) === before.all && e.all === before.all && e.mine === before.all && e.gone === 0,
    `${e.basin} of ${before.all} in the basin, ${e.tank} a film in the tank and ${e.home} of it waiting to be laid there again, ${way(e)} on their way through the pipe, ${strayed(e)}; ${say(e)}`,
  );
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

// ---- Two pipes side by side --------------------------------------------------------------------
{
  const t = await stage('pipe-pair');
  const count = async () => {
    const all = await t.census();
    const tanks = PAIR.tanks.map((tk, s) => all.filter((q) => q[4] > 0.5 && of(q, s) && inTank(q, tk)).length);
    return { all: all.length, n: [0, 1].map((s) => all.filter((q) => of(q, s)).length), tanks, at: PAIR.basins.map((b) => [0, 1].map((s) => all.filter((q) => q[4] > 0.5 && of(q, s) && inBox(q, b)).length)), gone: all.filter((q) => Math.abs(q[4]) < 0.5).length };
  };
  const before = await count();
  await t.set('tap', 1);
  await t.waitGame(25);
  const after = await count();
  check(
    'two pipes side by side do not take each other\'s water: each tank\'s is all in its own pipe\'s basin, none in the other\'s',
    [0, 1].every((s) => after.at[s][s] >= before.n[s] * (1 - FILM) && after.tanks[s] <= before.n[s] * FILM && after.at[1 - s][s] === 0) && after.gone === 0 && after.all === before.all,
    `tank 1's ${before.n[0]}: ${after.at[0][0]} in basin 1, ${after.at[1][0]} in basin 2, ${after.tanks[0]} a film in its tank; tank 2's ${before.n[1]}: ${after.at[1][1]} in basin 2, ${after.at[0][1]} in basin 1, ${after.tanks[1]} a film in its tank`,
  );
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

// ---- Down a drain from the spout: home, not back up the pipe ---------------------------------
//
// With a drain in the basin's floor the water goes round: tank, pipe, basin, drain, and back. How
// it is made sure that what drains goes home to the tank and not round the pipe again: particles
// are followed by their place in the buffer, which never changes. Those seen living in the basin
// (laid by the spout) are looked for later living in tank A, which only its own inlet lays water in;
// had the drain sent them to the pipe, none of them would ever be seen in the tank, since water
// laid at the spout falls into the basin. And while it waits, what each particle is waiting for is
// read from it: those that went down the basin's drain wait to go home, and those that went down the
// mouth wait for the pipe.
{
  const t = await stage('pipe-lift', 'drain=1');
  const before = await t.lift();
  await t.set('tap', 1);
  await t.waitGame(7);
  const seenInBasin = new Set();
  const backAfter = new Set();
  let homeWaiting = 0;
  let pipeWaiting = 0;
  let kept = true;
  for (let i = 0; i < 16; i++) {
    const c = await t.lift();
    c.list.forEach((q, k) => {
      if (!(of(q, 0) && q[4] > 0.5)) return;
      if (inTank(q, LIFT.tank) && seenInBasin.has(k)) backAfter.add(k);
      if (inBox(q, LIFT.basin)) seenInBasin.add(k);
    });
    homeWaiting = Math.max(homeWaiting, c.home);
    pipeWaiting = Math.max(pipeWaiting, c.inPipe);
    if (c.mine !== before.all || c.gone) kept = false;
    await t.waitGame(0.5);
  }
  const later = await t.lift();
  const backHome = backAfter.size;
  check(
    'water that leaves the spout and finds a drain goes back to the tank it came from, not to the pipe',
    seenInBasin.size > 500 && backHome > 100 && homeWaiting > 0 && pipeWaiting > 0 && kept,
    `${seenInBasin.size} particles seen in the basin, ${backHome} of them later back in tank A; at most ${homeWaiting} waiting to go home and ${pipeWaiting} for the pipe at once; ${kept ? 'none lost or made' : 'some lost'}`,
  );
  check('and it goes round for as long as it finds the drain: none lost, none made', later.mine === before.all && later.gone === 0 && later.all === before.all, say(later));
  check('no errors on the console', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.close();
}

console.log(failed ? `\n${failed} failed` : '\nthe pipe holds, on the real liquid');
process.exit(failed ? 1 : 0);
