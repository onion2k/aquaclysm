// Holds the hints' rule (plans/hints.md, part 1) in Node, with no page and no GPU: the steps of every level, a real game of each walked
// room by room, the room's clock, a step passed over, a stage's `hint` held by `checkLevel`, and `--table` to read what each room would say.
//
//   node tools/hints.mjs            the checks, a few seconds
//   node tools/hints.mjs --table    every level's rooms, their steps and the entry each would show, and what was left out (plain text)
//
// It exits non-zero when anything fails, and a check that found nothing to check fails.
import './steady.mjs';
import * as KINDS from '../src/parts/index.js';
import { EVERY, checkLevel } from '../src/levels/index.js';
import { createGame } from '../src/game.js';
import { SOLID_WATER, CPT } from '../src/levels/grid.js';
import { HINT, THE_WAY_OUT, createHints, planOf, stepsOf } from '../src/hints.js';
import * as PICTURES from '../src/pictures/index.js';
import { whereOf as whereMaker } from '../src/pictures/where.js';
import { entryFor, entryBySay, SILENT, CHAPTERS, HINT_AS } from '../src/pictures/guide.js';

const whereOf = whereMaker(PICTURES, KINDS);
const built = new Map(EVERY.map((l) => [l.id, l.build()]));
const plans = new Map(EVERY.map((l) => [l.id, planOf(built.get(l.id), KINDS, whereOf, entryFor)]));

if (process.argv.includes('--table')) {
  let rooms = 0;
  let steps = 0;
  for (const l of EVERY) {
    const { steps: ss, left } = plans.get(l.id);
    const names = [...new Set(ss.map((s) => s.room))];
    rooms += names.length;
    steps += ss.length;
    console.log(`level ${l.id} (${l.name}): ${names.length} rooms, ${ss.length} steps`);
    for (const r of names) {
      console.log(`  room "${r}"`);
      ss.filter((s) => s.room === r).forEach((s, i) => {
        const e = entryFor(s.kind, s.show);
        const say = e ? e.entry.say : `NO ENTRY (${s.kind in SILENT ? 'silent: ' + SILENT[s.kind] : 'no entry covers ' + s.kind})`;
        console.log(`    ${i + 1}. ${s.id} (${s.kind}) ${s.how}${s.at ? ' at ' + s.at : ''}${s.gift ? ' ' + s.gift : ''}${s.share ? ' share ' + s.share : ''} -> ${say}`);
      });
    }
    for (const x of left) console.log(`  LEFT OUT in "${x.room}": ${x.id}${x.kind ? ' (' + x.kind + ')' : ''}: ${x.why}`);
  }
  console.log(`${EVERY.length} levels, ${rooms} rooms, ${steps} steps`);
  process.exit(0);
}

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

console.log('-- the steps of every level');
{
  let nSteps = 0;
  let nRooms = 0;
  const lone = [];
  const boxless = [];
  const asides = [];
  const noExit = [];
  const noEntry = [];
  const dup = [];
  for (const l of EVERY) {
    const b = built.get(l.id);
    const { steps, left } = plans.get(l.id);
    const rooms = [...new Set(steps.map((s) => s.room))];
    nSteps += steps.length;
    nRooms += rooms.length;
    if (rooms.length < 1) lone.push(l.id);
    if (steps.at(-1)?.how !== 'end') noExit.push(l.id);
    if (rooms.at(-1) !== THE_WAY_OUT) noExit.push(l.id);
    for (const s of steps) {
      if (!s.box || !Number.isFinite(s.box.x) || !Number.isFinite(s.box.y)) boxless.push(`${l.id}/${s.id}`);
      if (!entryFor(s.kind, s.show)) noEntry.push(`${l.id}/${s.id}(${s.kind})`);
    }
    const asideNames = new Set(b.stages.filter((s) => s.aside).map((s) => s.name));
    const mainNames = new Set(b.stages.filter((s) => !s.aside).map((s) => s.name));
    for (const s of steps) if (s.room !== THE_WAY_OUT && (asideNames.has(s.room) && !mainNames.has(s.room))) asides.push(`${l.id}/${s.room}`);
    if (new Set(rooms).size !== rooms.length || new Set(steps.map((s) => s.room)).size !== rooms.length) dup.push(l.id);
    const seen = new Set();
    for (const s of steps) {
      const k = `${s.id}/${s.how}/${s.at ?? ''}`;
      if (seen.has(k)) dup.push(`${l.id}/${s.id}`);
      seen.add(k);
    }
  }
  check('there are levels and steps to check', EVERY.length >= 27 && nSteps >= 50, `${EVERY.length} levels, ${nRooms} rooms, ${nSteps} steps`);
  check('every level has a room, and its last is the way out with the exit as its step', lone.length === 0 && noExit.length === 0, [...lone, ...noExit].join(', '));
  check('every step has a box', boxless.length === 0, boxless.join(', '));
  check('no step is of an aside stage', asides.length === 0, asides.join(', '));
  check('no step is said twice', dup.length === 0, dup.join(', '));
  const left = EVERY.flatMap((l) => plans.get(l.id).left.map((x) => ({ at: `${l.id}/${x.id}`, kind: x.kind, why: x.why })));
  const noPlace = left.filter((x) => /no place to point at/.test(x.why));
  check('no step is left out for want of a place to point at', noPlace.length === 0, noPlace.map((x) => `${x.at} (${x.kind})`).join(', ') || 'every part with a reading has a mark or a box');
  const fresh = left.filter((x) => /reads as worked in a game just made/.test(x.why));
  const bare = left.filter((x) => /no entry in the guide/.test(x.why));
  check('what is left out is listed with why: 7 parts that read as worked in a game just made (floats that call for water from an empty basin, a pair of scales) and 15 pipes (those of stages with no `hint` of their own), which `HINT_AS` maps to no entry', left.length === 22 && fresh.length === 7 && bare.length === 15 && bare.every((x) => x.kind === 'pipe'), `${left.length} left out: ${left.map((x) => x.at + ' (' + x.kind + ')').join(', ')}`);
  const silentOk = noEntry.every((x) => Object.keys(SILENT).includes(/\((\w+)\)/.exec(x)[1]));
  check('every step has an entry to show, or its kind is silent (the table says which)', silentOk, `${noEntry.length} with none: ${noEntry.slice(0, 6).join(', ')}`);
  const stageHints = EVERY.flatMap((l) => built.get(l.id).stages.flatMap((s) => (s.hint ?? []).map((h) => ({ l: l.id, s: s.name, h }))));
  const badShow = stageHints.filter(({ h }) => h.show && !entryBySay(h.show)).map(({ l, s, h }) => `${l}/${s}: ${h.show}`);
  const badId = stageHints.filter(({ l, h }) => !built.get(l).parts.some((p) => p.id === h.id)).map(({ l, h }) => `${l}/${h.id}`);
  check('every stage `hint` names real parts and real entries', badShow.length === 0 && badId.length === 0, `${stageHints.length} hinted items; ${[...badShow, ...badId].join(', ')}`);
  // `HINT_AS` (part 3): each kind it maps to an entry maps to one that is there, every step of such a kind shows it, and a kind it maps to nothing is no step but the one a stage's own `hint` names.
  const badAs = Object.entries(HINT_AS).filter(([, say]) => say && !entryBySay(say)).map(([k, say]) => `${k} -> ${say}`);
  const mappedSteps = EVERY.flatMap((l) => plans.get(l.id).steps.filter((x) => x.how !== 'end' && HINT_AS[x.kind] && !x.show).map((x) => ({ l: l.id, x })));
  const wrongShow = mappedSteps.filter(({ x }) => entryFor(x.kind, x.show)?.entry.say !== HINT_AS[x.kind]).map(({ l, x }) => `${l}/${x.id}`);
  const nullSteps = EVERY.flatMap((l) => plans.get(l.id).steps.filter((x) => x.how !== 'end' && Object.hasOwn(HINT_AS, x.kind) && HINT_AS[x.kind] === null && !x.show).map((x) => `${l.id}/${x.id}`));
  check('every kind `HINT_AS` maps names an entry that is there, every step of it shows that entry, and a kind mapped to none is no step', badAs.length === 0 && wrongShow.length === 0 && nullSteps.length === 0 && mappedSteps.length > 0, `${Object.keys(HINT_AS).length} kinds mapped; ${mappedSteps.length} steps of them shown; ${[...badAs, ...wrongShow, ...nullSteps].join(', ')}`);
  const entries = new Set(CHAPTERS.flatMap((c) => c.entries.map((e) => e.say)));
  check('the guide names its entries once each', entries.size === CHAPTERS.flatMap((c) => c.entries).length, `${entries.size} entries`);
}

// Makes a step done as the proof makes its part worked: a gift taken, a block's cells stamped, a goal as `work` puts it or as touching it sets `out`.
function make(g, s) {
  if (s.how === 'gift') g.kit.add(s.gift);
  else if (s.how === 'place') {
    for (let j = 0; j < 2 * CPT; j++) for (let i = 0; i < 2 * CPT; i++) g.mask[(s.at[1] * CPT + j) * g.size.gw + s.at[0] * CPT + i] |= SOLID_WATER;
  } else if (s.how === 'end') return;
  else {
    const p = g.byId[s.id];
    // As the proof puts it. A vessel's `work` gives `readings` for the sensors and leaves `out` to the game's next steps, which a Node game with no liquid never has: its `out` is then put to what those steps would make it.
    const before = p.out;
    if (KINDS[p.kind].work) KINDS[p.kind].work(p);
    if (KINDS[p.kind].goal) {
      if (p.out === before) p.out = before ? 0 : 1; // a lever that starts on is thrown off
    } else if (!(p.out >= 0.98)) p.out = 1;
  }
}
const mk = (id, b = built.get(id)) => {
  const g = createGame(b, KINDS);
  return { g, h: createHints(b, KINDS, entryFor, whereOf) };
};

console.log('-- where each part is marked');
{
  let marked = 0;
  const bad = [];
  const kindsMarked = new Set();
  for (const l of EVERY) {
    const b = built.get(l.id);
    const g = createGame(b, KINDS);
    for (const p of g.parts) {
      const at = PICTURES[p.kind]?.mark?.(p);
      if (!at) continue;
      marked++;
      kindsMarked.add(p.kind);
      if (!Number.isFinite(at.x) || !Number.isFinite(at.y) || at.x < 0 || at.y < 0 || at.x > g.size.pxW || at.y > g.size.pxH) bad.push(`${l.id}/${p.id} (${p.kind}) at ${at.x},${at.y}`);
    }
  }
  check('every mark of every part of every level is finite and inside the level', marked >= 150 && bad.length === 0, `${marked} marks of ${kindsMarked.size} kinds; ${bad.slice(0, 4).join('; ')}`);
  // A moving part's mark moves with it: put it where it is not and read again.
  const moves = [
    ['raft', 'one', (p) => (p.y -= 24), 'y', -24],
    ['crate', 'thirteen', (p) => ((p.x += 17), (p.y -= 9)), 'x', 17],
    ['scales', 'eight', (p) => (p.dy = 16), 'y', null],
    ['bucket', 'one', (p) => (p.dy = 8), 'y', 8],
  ];
  for (const [kind, id, move, axis, by] of moves) {
    const g = createGame(built.get(id), KINDS);
    const p = g.parts.find((q) => q.kind === kind);
    if (!p) {
      check(`a ${kind}'s mark moves with it`, false, `level ${id} has none`);
      continue;
    }
    const was = { ...PICTURES[kind].mark(p) };
    move(p);
    const now = PICTURES[kind].mark(p);
    const d = now[axis] - was[axis];
    check(`a ${kind}'s mark moves with it (level ${id})`, by === null ? d !== 0 : d === by, `${axis} ${was[axis]} to ${now[axis]}`);
  }
  const g = createGame(built.get('one'), KINDS);
  const r = g.parts.find((q) => q.kind === 'raft');
  const h = createHints(built.get('one'), KINDS, entryFor, whereOf);
  const si = h.steps.findIndex((s) => s.id === r.id);
  for (const st of h.steps.slice(0, si)) make(g, st);
  h.tick(g, 1);
  const y0 = h.state.step.index === si ? h.state.step.box.y : null;
  r.y -= 24;
  h.tick(g, 1);
  check('a step\'s box is the live place each tick (a raft that rises)', si >= 0 && h.state.step.index === si && h.state.step.box.y === y0 - 24 && h.state.step.box.w === 0, `${y0} to ${h.state.step.box.y}`);
}

console.log('-- a real game walked room by room');
{
  let walked = 0;
  const bad = [];
  for (const l of EVERY) {
    const { g, h } = mk(l.id);
    const ss = h.steps;
    h.tick(g, 0.25);
    if (h.state.step?.index !== 0) bad.push(`${l.id}: begins at ${h.state.step?.index}`);
    for (let i = 0; i < ss.length - 1; i++) {
      h.tick(g, 0.25);
      const at = h.state.step;
      if (at?.index !== i || h.state.room !== ss[i].room || at.id !== ss[i].id || at.kind !== ss[i].kind) {
        bad.push(`${l.id}: before step ${i} (${ss[i].id}) it is at ${at?.index} (${at?.id})`);
        break;
      }
      make(g, ss[i]);
      h.tick(g, 0.25);
      walked++;
      if (!h.state.done.includes(i)) {
        bad.push(`${l.id}: step ${i} (${ss[i].id}, ${ss[i].how}) is not read as done once made so`);
        break;
      }
      const next = h.state.step;
      if (next?.index !== i + 1 || next.room !== ss[i + 1].room) {
        bad.push(`${l.id}: after step ${i} it is at ${next?.index}, not ${i + 1}`);
        break;
      }
    }
    if (h.state.step?.how !== 'end' && ss.length > 1 && !bad.some((x) => x.startsWith(l.id))) bad.push(`${l.id}: ends at ${h.state.step?.id}, not the exit`);
  }
  check('every level: each step made worked is read done, and the current step and room are the next one\'s, ending at the exit', bad.length === 0 && walked >= 50, `${walked} steps walked in ${EVERY.length} levels; ${bad.slice(0, 3).join('; ')}`);
  for (const id of ['one', 'six', 'nine', 'twelve', 'seventeen', 'cascade']) {
    const { g, h } = mk(id);
    const rooms = h.rooms;
    let opened = 0;
    for (const s of h.steps) {
      h.tick(g, 0.25);
      if (h.state.step?.id === s.id && h.state.room === s.room) opened++;
      make(g, s);
    }
    check(`level ${id}: ${rooms.length} rooms, ${h.steps.length} steps, each in its turn`, opened === h.steps.length, `${opened} of ${h.steps.length} came current, first "${rooms[0]}", last "${rooms.at(-1)}"`);
  }
  const { g, h } = mk('one');
  for (const s of h.steps.slice(0, -1)) make(g, s);
  h.tick(g, 0.25);
  check('everything worked but the exit: the exit is current, and not before', h.state.step.how === 'end' && h.state.room === THE_WAY_OUT, `${h.state.step.id}`);
  const early = mk('one');
  early.h.tick(early.g, 0.25);
  check('at the start the exit is not current', early.h.state.step.how !== 'end', early.h.state.step.id);
}

console.log('-- the room\'s clock');
{
  const { g, h } = mk('one');
  const s = h.state;
  h.tick(g, HINT.after - 0.25);
  check('a quarter of a second under `HINT.after` in one room is not on offer', !s.offered && s.seconds === HINT.after - 0.25, `${s.seconds} s`);
  check('and asking changes nothing', h.ask() === false && !s.asked && s.since === null);
  h.tick(g, 0.25);
  check('`HINT.after` is on offer, and it is 60 s', s.offered && s.seconds === HINT.after && HINT.after === 60, `${s.seconds} s, after ${HINT.after}`);
  const h2 = mk('one');
  h2.h.tick(h2.g, HINT.after - 0.1);
  h2.h.tick(h2.g, 0.1);
  check('a tenth under and then a tenth is on offer too', h2.h.state.offered, `${h2.h.state.seconds}`);
  const h3 = mk('one');
  check('no tick, no time', h3.h.state.seconds === 0 && !h3.h.state.offered && h3.h.state.room === null && h3.h.ask() === false);
  check('asked for once on offer: true, asked, shown at this second', h.ask() === true && s.asked && s.since === HINT.after, `since ${s.since}`);
  h.tick(g, 5);
  check('asked again while shown: true, and the card shows again', h.ask() === true && s.since === HINT.after + 5, `since ${s.since}`);
  const first = h.steps[0];
  make(g, first);
  h.tick(g, 1);
  check('the step changes in the room, asked: still asked, and the card shows again', s.room === first.room && s.asked && s.step.index === 1 && s.since === s.seconds && h.steps[1].room === first.room ? true : h.steps[1].room !== first.room, `room ${s.room}, asked ${s.asked}, since ${s.since}`);
  // Two rooms keep their own seconds.
  const second = mk('one');
  const rooms = second.h.rooms;
  second.h.tick(second.g, 30);
  for (const st of second.h.steps.filter((x) => x.room === rooms[0])) make(second.g, st);
  second.h.tick(second.g, 7);
  const st = second.h.state;
  check('a room done and a new one begun is at 0 (plus its own tick), not asked', st.room === rooms[1] && st.seconds === 7 && !st.asked && st.since === null, `${st.room} ${st.seconds}`);
  check('two rooms keep their own seconds', second.h.secondsOf(rooms[0]) === 30 && second.h.secondsOf(rooms[1]) === 7, `${second.h.secondsOf(rooms[0])} and ${second.h.secondsOf(rooms[1])}`);
  // Offered in one room, the next room offers afresh at its own 90.
  const third = mk('one');
  third.h.tick(third.g, 100);
  third.h.ask();
  for (const x of third.h.steps.filter((y) => y.room === third.h.rooms[0])) make(third.g, x);
  third.h.tick(third.g, 0.25);
  check('when the room changes the asking is dropped and nothing is offered', !third.h.state.asked && !third.h.state.offered && third.h.state.seconds === 0.25, `asked ${third.h.state.asked}, offered ${third.h.state.offered}`);
  // reset keeps the seconds, drops what was asked.
  const r = mk('one');
  r.h.tick(r.g, 95);
  r.h.ask();
  r.h.reset();
  const fresh = createGame(built.get('one'), KINDS);
  check('reset drops what was asked and shown, and keeps the seconds', !r.h.state.asked && r.h.state.since === null && r.h.secondsOf(r.h.rooms[0]) === 95);
  r.h.tick(fresh, 1);
  check('and the room goes on from where it was after a restart', r.h.state.seconds === 96 && r.h.state.offered && !r.h.state.asked, `${r.h.state.seconds} s`);
  r.h.clear();
  r.h.tick(fresh, 1);
  check('clear forgets everything', r.h.state.seconds === 1 && !r.h.state.offered && r.h.secondsOf(r.h.rooms[0]) === 1, `${r.h.state.seconds} s`);
  const knobbed = createHints(built.get('one'), KINDS, entryFor, whereOf, { after: 5, cardFor: 1 });
  knobbed.tick(createGame(built.get('one'), KINDS), 5);
  check('the threshold is the knob handed in', knobbed.state.offered);
}

console.log('-- a step passed over');
{
  const { g, h } = mk('one');
  const n = h.steps.length;
  make(g, h.steps[1]);
  h.tick(g, 1);
  const s = h.state;
  check('a later step done first: the next after it is current and the earlier is passed', s.step.index === 2 && s.passed.join() === '0', `at ${s.step.index}, passed ${s.passed}`);
  for (let i = 2; i < n - 1; i++) make(g, h.steps[i]);
  h.tick(g, 1);
  check('everything else done: the passed one is current before the exit', s.step.index === 0 && s.step.how !== 'end' && s.passed.join() === '0', `at ${s.step.index}, passed ${s.passed}`);
  make(g, h.steps[0]);
  h.tick(g, 1);
  check('then the exit', s.step.how === 'end' && s.passed.length === 0);
}

console.log('-- a step once done stays done for the run');
{
  const { g, h } = mk('one');
  const s = h.state;
  const ids = h.steps.map((x) => x.id);
  const tre = createGame(built.get('thirteen'), KINDS);
  const th = createHints(built.get('thirteen'), KINDS, entryFor, whereOf);
  const ti = th.steps.findIndex((x) => x.kind === 'treadle' && x.how === 'out');
  check('a level with a treadle step to try it on', ti >= 0, `thirteen step ${ti}`);
  for (const x of th.steps.slice(0, ti)) make(tre, x);
  make(tre, th.steps[ti]);
  th.tick(tre, 1);
  const was = th.state.step?.index;
  const doneAt = th.state.done.includes(ti);
  tre.byId[th.steps[ti].id].out = 0;
  th.tick(tre, 1);
  check('a treadle stepped off (its out put back to 0): its step stays done and the current step does not go back', doneAt && th.state.done.includes(ti) && th.state.step.index === was && th.state.step.index > ti, `done ${doneAt}, at ${was} then ${th.state.step.index}`);
  th.reset();
  th.tick(tre, 1);
  check('reset forgets it: the treadle is the step again', !th.state.done.includes(ti) && th.state.step.index === ti, `at ${th.state.step.index}`);
  make(g, h.steps[0]);
  h.tick(g, 1);
  check('level one: the first step done is read so', s.done.join() === '0' && s.step.index === 1);
  g.byId[ids[0]].out = 0;
  g.byId[ids[0]].open = false;
  h.tick(g, 1);
  check('and a valve put back stays done', s.done.includes(0) && s.step.index === 1, `done ${s.done}`);
  h.clear();
  h.tick(createGame(built.get('one'), KINDS), 1);
  check('clear forgets it', s.done.length === 0 && s.step.index === 0);
  // A step passed over and then done: the passed list shrinks and the done one stays.
  const p = mk('one');
  make(p.g, p.h.steps[1]);
  p.h.tick(p.g, 1);
  check('a step passed over stays passed until it is done', p.h.state.passed.join() === '0');
}

console.log('-- no entry, no derived step');
{
  const level = built.get('one');
  const real = planOf(level, KINDS, whereOf, entryFor);
  const none = (kind) => (kind === 'valve' ? null : entryFor(kind));
  const cut = planOf(level, KINDS, whereOf, none);
  const valves = real.steps.filter((x) => x.kind === 'valve' && x.how !== 'end');
  check('a kind with no entry is left out of the plan, with that as its reason', valves.length > 0 && !cut.steps.some((x) => x.kind === 'valve') && cut.left.filter((x) => x.kind === 'valve' && /no entry/.test(x.why)).length === valves.length, `${valves.length} valve steps out, ${cut.left.length} left`);
  check('with the real guide nothing is left out for want of an entry', !real.left.some((x) => /no entry/.test(x.why)) && real.steps.length === stepsOf(level, KINDS, whereOf, entryFor).length);
  const hasExit = cut.steps.at(-1)?.how === 'end';
  check('the way out is kept whatever its entry', hasExit);
  const hinted = structuredClone(level);
  hinted.stages[1].hint = [{ id: 'valve1' }];
  const named = planOf(hinted, KINDS, whereOf, none);
  check('a stage `hint` is never cut for want of an entry', named.steps.some((x) => x.id === 'valve1' && x.room === hinted.stages[1].name));
  const h = createHints(level, KINDS, none, whereOf);
  check('createHints takes the plan as handed (no valve step)', !h.steps.some((x) => x.kind === 'valve' && x.how !== 'end'));
  // HINT_AS may map a kind to null: never a derived step.
  const never = { valve: null };
  check('entryFor gives null for a kind the table maps to null', entryFor('valve', undefined, never) === null && entryFor('valve') !== null);
  check('and `show` still wins over a null', entryFor('valve', 'VALVES', never)?.entry.say === 'VALVES');
  const viaTable = planOf(level, KINDS, whereOf, (k, s) => entryFor(k, s, never));
  check('so a null in the table cuts the derived step', !viaTable.steps.some((x) => x.kind === 'valve' && x.how !== 'end') && viaTable.left.some((x) => x.kind === 'valve'));
}

console.log('-- a stage\'s hint, in made-up levels');
{
  const base = () => structuredClone(built.get('one'));
  const stage = (b, i = 1) => b.stages[i];
  const refuse = (what, edit, re) => {
    const e = { id: 'madeup', name: 'Made up', build: () => { const b = base(); edit(b); return b; } };
    const said = checkLevel(e);
    check(`refused: ${what}`, said.length > 0 && re.test(said.join(' ')) && said.join(' ').includes('"madeup"'), said[0]?.slice(0, 120) ?? 'taken');
  };
  refuse('a hint that is no list', (b) => (stage(b).hint = 'valve1'), /that is not a list/);
  refuse('an id that is no part', (b) => (stage(b).hint = [{ id: 'nothing' }]), /"nothing", which is not one of the level's parts/);
  refuse('an item that is no object', (b) => (stage(b).hint = [7]), /is not \{ id, at\?, show\? \}/);
  refuse('an `at` outside the level', (b) => (stage(b).hint = [{ id: 'valve1', at: [500, 3] }]), /not two whole numbers inside/);
  refuse('an `at` that is not whole', (b) => (stage(b).hint = [{ id: 'valve1', at: [1.5, 3] }]), /not two whole numbers inside/);
  refuse('an `at` of one number', (b) => (stage(b).hint = [{ id: 'valve1', at: [4] }]), /not two whole numbers inside/);
  refuse('a `show` that is empty', (b) => (stage(b).hint = [{ id: 'valve1', show: '' }]), /`show` that is not a name/);
  refuse('a hint on a stage aside', (b) => (b.stages.find((s) => s.aside).hint = []), /stage aside is never hinted/);
  refuse('a `share` of 0', (b) => (stage(b).hint = [{ id: 'bucket', share: 0 }]), /not a number over 0 and no more than 1/);
  refuse('a `share` over 1', (b) => (stage(b).hint = [{ id: 'bucket', share: 1.5 }]), /not a number over 0 and no more than 1/);
  refuse('a `share` that is no number', (b) => (stage(b).hint = [{ id: 'bucket', share: '0.5' }]), /not a number over 0 and no more than 1/);
  refuse('a `share` of an `at` place', (b) => (stage(b).hint = [{ id: 'bucket', at: [4, 4], share: 0.5 }]), /`share` of an `at` place/);
  refuse('a `share` of a goal (a valve)', (b) => (stage(b).hint = [{ id: 'valve1', share: 0.5 }]), /not read by its `out`/);
  refuse('a `share` of a part with no `work` (a gem)', (b) => (stage(b).hint = [{ id: 'gem1', share: 0.5 }]), /not read by its `out`/);
  const ok = { id: 'madeup', name: 'Made up', build: () => { const b = base(); stage(b).hint = [{ id: 'valve2', at: [10, 10], show: 'VALVES' }, { id: 'well' }]; stage(b, 2).hint = []; return b; } };
  const said = checkLevel(ok);
  check('taken: a right hint, with an `at` and a `show`, and an empty one', said.length === 0, said.join('; ').slice(0, 160) || 'no sentence');
  const real = EVERY.map((l) => checkLevel(l)).flat();
  check('every real level is still whole', real.length === 0, real.slice(0, 2).join('; ') || `${EVERY.length} levels`);
  // The steps of the hinted level.
  const b = ok.build();
  const ss = stepsOf(b, KINDS, whereOf);
  const first = ss.filter((s) => s.room === b.stages[1].name);
  check('a stage that says `hint` has those steps and nothing else', first.length === 2 && first[0].id === 'valve2' && first[0].how === 'place' && first[1].id === 'well', first.map((s) => `${s.id} ${s.how}`).join(', '));
  check('an `at` step\'s box is the two tiles square at that tile', first[0].box.x === 80 && first[0].box.y === 80 && first[0].box.w === 16 && first[0].box.h === 16, JSON.stringify(first[0].box));
  check('a `show` is carried to the step', first[0].show === 'VALVES' && entryFor(first[0].kind, first[0].show).entry.say === 'VALVES');
  check('a `hint: []` stage is no room', !ss.some((s) => s.room === b.stages[2].name), `rooms ${new Set(ss.map((s) => s.room)).size}`);
  const g = createGame(b, KINDS);
  const h = createHints(b, KINDS, entryFor, whereOf);
  // The first stage's own steps are done so that the hinted room is current.
  for (const s of h.steps.filter((x) => x.room === b.stages[0].name)) make(g, s);
  h.tick(g, 1);
  check('an `at` step is not done before a block is put there', h.state.step.id === 'valve2' && h.state.step.how === 'place' && !h.state.done.includes(h.steps.findIndex((s) => s.how === 'place')), `at ${h.state.step.id}`);
  g.mask[(10 * CPT) * g.size.gw + 10 * CPT] |= SOLID_WATER;
  h.tick(g, 1);
  check('and done once the mask there stops water', h.state.step.id === 'well', `at ${h.state.step.id}`);
}

console.log('-- a place the level plans a block at');
{
  // Every level that plans a block has each place a player can set as a step, in one room; a stage's own `blocks` and `at` name only planned places.
  const bad = [];
  let places = 0;
  for (const l of EVERY) {
    const b = built.get(l.id);
    const g = createGame(b, KINDS);
    const plan = g.parts.filter((p) => Array.isArray(p.plan)).flatMap((p) => p.plan.flat());
    const open = plan.filter(([tx, ty]) => !(g.mask[ty * CPT * g.size.gw + tx * CPT] & SOLID_WATER));
    const steps = createHints(b, KINDS, entryFor, whereOf).steps.filter((x) => x.how === 'place');
    places += steps.length;
    for (const [tx, ty] of open) if (steps.filter((x) => x.at.join() === [tx, ty].join()).length !== 1) bad.push(`${l.id}: the place ${tx},${ty} is ${steps.filter((x) => x.at.join() === [tx, ty].join()).length} steps`);
    for (const st of b.stages ?? []) for (const t of [...(st.blocks ?? []), ...(st.hint ?? []).filter((i) => i.at).map((i) => i.at)]) if (!plan.some((q) => q.join() === t.join())) bad.push(`${l.id}: "${st.name}" names ${t.join()}, which the block's plan does not`);
    for (const x of steps) if (!x.entry) bad.push(`${l.id}: the place ${x.at.join()} has no entry to show`);
  }
  check('every place a player can set a block at is one step, with an entry, and a stage names only planned places', bad.length === 0 && places > 40, bad.length ? bad.join(' | ') : `${places} places`);
  const { g, h } = mk('six');
  const s = h.state;
  const room = (name) => h.steps.filter((x) => x.room === name).map((x) => (x.at ? x.at.join() : x.id)).join(' ');
  check("Spillway's second chamber says its two gaps and then the wheel, the third its three and then the bucket", room('the second door open') === '54,56 42,64 wheel2' && room('the third gate open') === '8,90 20,98 32,106 bucket3', `${room('the second door open')} | ${room('the third gate open')}`);
  for (const x of h.steps.filter((y) => y.room === 'the first gate open')) make(g, x);
  h.tick(g, HINT.early - 0.25);
  check('a room whose next step is a place, no press of the placing control made: not on offer a quarter of a second under `HINT.early`', s.step.how === 'place' && !s.offered && HINT.early === 30, `${s.step.how}, ${s.seconds} s`);
  h.tick(g, 0.25);
  check('and on offer at `HINT.early`, the entry the one that says how a block is set', s.offered && s.seconds === HINT.early && s.step.entry?.entry.say === entryFor('block').entry.say, `${s.seconds} s, ${s.step.entry?.entry.say}`);
  const t = mk('six');
  for (const x of t.h.steps.filter((y) => y.room === 'the first gate open')) make(t.g, x);
  t.h.tick(t.g, 1);
  t.g.byId[t.h.state.step.id].held = true;
  t.h.tick(t.g, 1);
  t.g.byId[t.h.state.step.id].held = false;
  t.h.tick(t.g, HINT.early);
  check('with a press made in the room it waits for `HINT.after`', !t.h.state.offered && t.h.state.seconds === HINT.early + 2, `${t.h.state.seconds} s`);
  t.h.tick(t.g, HINT.after - HINT.early - 2);
  check('and is on offer then', t.h.state.offered, `${t.h.state.seconds} s`);
  // The vessel worked with no block set: the places want nothing more, and are not come back to before the exit.
  make(g, h.steps.find((x) => x.id === 'wheel2'));
  h.tick(g, 1);
  check('the vessel worked some other way: its places are done with it, none passed over, and the next room is current', s.passed.length === 0 && s.room === 'the third gate open' && h.steps.filter((x) => x.room === 'the second door open').every((x) => s.done.includes(h.steps.indexOf(x))), `room ${s.room}, passed ${s.passed}`);
  const first = mk('one');
  first.h.tick(first.g, HINT.early + 1);
  check('a room whose step is no place is not offered early', !first.h.state.offered && first.h.state.step.how !== 'place', `${first.h.state.seconds} s`);
}

console.log('-- a step with a share');
{
  const b = structuredClone(built.get('one'));
  b.stages[1].hint = [{ id: 'bucket', share: 0.5 }];
  check('a made-up level that says a `share` is whole', checkLevel({ id: 'madeup', name: 'Made up', build: () => structuredClone(b) }).length === 0);
  const g = createGame(b, KINDS);
  const h = createHints(b, KINDS, entryFor, whereOf);
  const i = h.steps.findIndex((x) => x.id === 'bucket');
  check('the share is carried on the step', h.steps[i].share === 0.5 && h.steps.filter((x) => x.id !== 'bucket').every((x) => !x.share), `${h.steps[i].share}`);
  const fresh = g.byId.bucket.out;
  const worked = structuredClone(g.byId.bucket);
  KINDS.bucket.work(worked);
  const end = worked.out !== fresh ? worked.out : 1;
  const at = (f) => fresh + (end - fresh) * f;
  g.byId.bucket.out = at(0.49);
  h.tick(g, 1);
  check('under its share the step is not done', !h.state.done.includes(i), `out ${g.byId.bucket.out.toFixed(3)} of ${end}`);
  g.byId.bucket.out = at(0.5);
  h.tick(g, 1);
  check('at its share it is done, well under 0.98 of what `work` gives', h.state.done.includes(i) && end * 0.98 > g.byId.bucket.out, `out ${g.byId.bucket.out.toFixed(3)} of ${end}`);
  const h2 = createHints(base0(), KINDS, entryFor, whereOf);
  const j = h2.steps.findIndex((x) => x.id === 'bucket');
  const g2 = createGame(base0(), KINDS);
  g2.byId.bucket.out = at(0.5);
  h2.tick(g2, 1);
  check('and without a share the same reading is not done', !h2.state.done.includes(j), `done ${h2.state.done.join()}`);
}
function base0() {
  return structuredClone(built.get('one'));
}

console.log(failed ? `\n${failed} FAILED` : '\nall ok');
process.exit(failed ? 1 : 0);
