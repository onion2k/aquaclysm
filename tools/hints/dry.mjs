// Holds the hints' rule as the page wires it (plans/hints.md, part 2a), in dry mode: no liquid, no GPU, no slot on the CPU adapter. What
// tools/hints.mjs holds in Node (the steps, the clock, the latch) is here held in the page that ticks it, read through `sluice.hint` and
// `sluice.hintAsk()`. Nothing is drawn yet and no key asks: those are part 2b's. In dry mode every sensor reads nought, so only a part the
// player touches is ever done: no check here waits for a vessel.
//
//   node tools/hints/dry.mjs        the checks, about half a minute (one wait of 90 s of the game, at speed 4)
//
// What it holds:
//   - `sluice.hint` is there in play on level one; its rooms and steps are the ones tools/hints.mjs makes in Node; the room is the first;
//     its seconds rise with `game.time`
//   - paused, its seconds stand still for seconds of the shell's clock; on the title it is null or stands still
//   - under 90 s it is not on offer and `hintAsk()` says false; from 90 s it is, and `hintAsk()` says true and it is asked
//   - the player set into the first step's box makes that step done and another current; a room changed means asked is false and the
//     seconds near nought
//   - `sluice.restart()` keeps the room's seconds, forgets what was asked and what was done
//   - the exit reached clears it, and while the cleared screen is up it is not ticked (seconds nought, no room)
//   - another level opened with `sluice.use` has its own rooms and no seconds
//   - the page raised no error and `sluice.fault.count` is 0
//
// Waits are on the game's clock or the shell's, and bounded: a wait that runs out fails the check that asked for it. Exits non-zero on a failure.
import '../steady.mjs';
import { open } from '../browser.mjs';
import * as KINDS from '../../src/parts/index.js';
import { EVERY } from '../../src/levels/index.js';
import { createHints, HINT } from '../../src/hints.js';
import * as PICTURES from '../../src/pictures/index.js';
import { whereOf } from '../../src/pictures/where.js';
import { entryFor } from '../../src/pictures/guide.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// What tools/hints.mjs's rule makes of a level, in the shape `sluice.hint` gives.
const inNode = (id) => {
  const h = createHints(EVERY.find((l) => l.id === id).build(), KINDS, entryFor, whereOf(PICTURES, KINDS));
  return { rooms: [...h.rooms], steps: h.steps.map((s) => ({ room: s.room, id: s.id, kind: s.kind, how: s.how })) };
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hint = (t) => t.read(() => sluice.hint);
// Waits on the shell's own clock (which runs on the game's fixed steps in every state), bounded by the wall.
const waitShell = async (t, seconds) => {
  const begun = Date.now();
  const until = (await t.read(() => sluice.shell.clock)) + seconds;
  while ((await t.read(() => sluice.shell.clock)) < until) {
    if (Date.now() - begun > seconds * 6000 + 8000) throw new Error(`the shell's clock did not go ${seconds} s`);
    await t.page.waitForTimeout(40);
  }
};

const nodeOne = inNode('one');
const nodeSix = inNode('six');

const t = await open({ mode: 'dry', level: 'one', speed: 4 });
try {
  console.log('-- in play on level one');
  let h = await t.waitFor(() => sluice.hint?.seconds > 0.5, 5).then(() => hint(t));
  check('`sluice.hint` is there in play', h !== null && typeof h.seconds === 'number');
  check("its rooms and steps are level one's as the rule makes them in Node", same(h.rooms, nodeOne.rooms) && same(h.steps, nodeOne.steps), `${h.rooms.length} rooms, ${h.steps.length} steps; first "${h.rooms[0]}", step ${h.steps[0].id}`);
  check('the room is the first, at its first step, with an entry', h.room === nodeOne.rooms[0] && h.step.index === 0 && h.step.id === nodeOne.steps[0].id && !!h.step.entry && h.done.length === 0, `"${h.room}", step ${h.step.id}, entry ${h.step.entry}`);
  const a = await t.read(() => ({ s: sluice.hint.seconds, g: sluice.game.time }));
  await t.waitGame(3);
  const b = await t.read(() => ({ s: sluice.hint.seconds, g: sluice.game.time }));
  check("its seconds rise with the game's clock", Math.abs(b.s - a.s - (b.g - a.g)) < 0.25 && b.s - a.s > 2.5, `hint ${a.s.toFixed(2)} to ${b.s.toFixed(2)}, game ${a.g.toFixed(2)} to ${b.g.toFixed(2)}`);

  console.log('-- paused');
  await t.read(() => sluice.pause());
  const p0 = (await hint(t)).seconds;
  await waitShell(t, 3);
  const p1 = (await hint(t)).seconds;
  check("paused for 3 s of the shell's clock, its seconds stand still", p1 === p0, `${p0.toFixed(3)} then ${p1.toFixed(3)}`);
  await t.read(() => sluice.resume());

  console.log('-- on offer');
  const early = await t.read(() => ({ offered: sluice.hint.offered, s: sluice.hint.seconds, ask: sluice.hintAsk(), asked: sluice.hint.asked }));
  check('under 90 s it is not on offer, and asking says false', early.s < HINT.after && !early.offered && early.ask === false && !early.asked, `${early.s.toFixed(1)} s`);
  // Every look in the wait is whole: on offer exactly when the seconds are the threshold or more.
  let torn = null;
  let reached = false;
  const begun = Date.now();
  while (!reached) {
    const x = await t.read((after) => ({ s: sluice.hint.seconds, o: sluice.hint.offered, g: sluice.game.time }), HINT.after);
    if (x.o !== x.s >= HINT.after) torn = x;
    if (x.s >= HINT.after) reached = true;
    else if (Date.now() - begun > 90000) break;
    else await t.page.waitForTimeout(60);
  }
  const last = await hint(t);
  check('the seconds reach 90 and it is then on offer (never on offer but at 90 or more, or the reverse)', reached && last.offered && !torn, torn ? `torn at ${torn.s}` : `${last.seconds.toFixed(3)} s, offered ${last.offered}`);
  const asked = await t.read(() => ({ ask: sluice.hintAsk(), now: sluice.hint.asked }));
  check('at 90 s hintAsk() says true and it is asked', asked.ask === true && asked.now === true);

  console.log('-- a step done');
  const first = (await hint(t)).step;
  const roomFirst = (await hint(t)).room;
  const secondsBefore = (await hint(t)).seconds;
  await t.read((b) => sluice.teleport(b.x, b.y), first.box);
  const moved = await t.waitFor((id) => sluice.hint.done.includes(id), 4).then(() => hint(t));
  check("the player set into the first step's box makes it done and another step current", moved.done.includes(first.id) && moved.step && moved.step.id !== first.id && moved.step.index > first.index, `done ${moved.done}, now at ${moved.step?.id}`);
  const fresh = moved.room !== roomFirst;
  check('a changed room has asked false and its seconds near nought; the same room keeps both', fresh ? !moved.asked && moved.seconds < 2 : moved.asked && moved.seconds >= secondsBefore, `${roomFirst} to ${moved.room}, asked ${moved.asked}, ${moved.seconds.toFixed(2)} s`);

  console.log('-- restart');
  const before = await hint(t);
  const roomSeconds = before.room === roomFirst ? before.seconds : secondsBefore;
  await t.read(() => sluice.restart());
  await t.waitGame(1);
  const again = await hint(t);
  check('the first room is current again with the seconds it had, not asked, nothing done', again.room === roomFirst && again.step.index === 0 && !again.asked && again.done.length === 0 && again.seconds >= roomSeconds && again.seconds < roomSeconds + 4, `"${again.room}", ${again.seconds.toFixed(2)} s from ${roomSeconds.toFixed(2)}, asked ${again.asked}, done ${again.done}`);

  console.log('-- the exit');
  const exit = nodeOne.steps.at(-1);
  const exitBox = await t.read((id) => {
    const p = sluice.game.byId[id];
    return { x: p.x, y: p.y };
  }, exit.id);
  await t.read((b) => sluice.teleport(b.x, b.y), exitBox);
  const won = await t.waitFor(() => sluice.shell.state === 'cleared', 6);
  check('the exit reached clears the run', won);
  await waitShell(t, 2);
  const over = await hint(t);
  check('and the cleared screen does not tick it: no room, no seconds', over.room === null && over.seconds === 0 && !over.offered, `room ${over.room}, ${over.seconds} s`);

  console.log('-- another level');
  await t.read(() => sluice.use('six'));
  await t.waitGame(0.5);
  const six = await hint(t);
  check("level six has its own rooms, and no seconds to speak of", same(six.rooms, nodeSix.rooms) && same(six.steps, nodeSix.steps) && six.seconds < 3, `${six.rooms.length} rooms, ${six.seconds.toFixed(2)} s`);
  const faults = await t.read(() => sluice.fault.count);
  check('no page error, and `sluice.fault.count` is 0', t.errors.length === 0 && faults === 0, `${t.errors.length} errors, count ${faults}`);
} finally {
  await t.close();
}

console.log('-- on the title');
{
  const ti = await open({ mode: 'dry', level: 'one', speed: 4, title: true });
  try {
    const s0 = await ti.read(() => sluice.hint?.seconds ?? null);
    await waitShell(ti, 2);
    const s1 = await ti.read(() => sluice.hint?.seconds ?? null);
    const state = await ti.read(() => sluice.shell.state);
    check('on the title it is null or its seconds stand still', state === 'title' && (s0 === null ? s1 === null : s1 === s0), `${state}: ${s0} then ${s1}`);
    const e = await ti.read(() => sluice.fault.count);
    check('the title raised no error', ti.errors.length === 0 && e === 0);
  } finally {
    await ti.close();
  }
}

console.log(failed ? `\n${failed} FAILED` : '\nall ok');
process.exit(failed ? 1 : 0);
