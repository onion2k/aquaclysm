// Holds the hints' rule as the page wires it (plans/hints.md, part 2a), in dry mode: no liquid, no GPU, no slot on the CPU adapter. What
// tools/hints.mjs holds in Node (the steps, the clock, the latch) is here held in the page that ticks it, read through `sluice.hint` and
// `sluice.hintAsk()`, and (part 2b) as the page draws and answers it: the plate, the key, the card and the marker. In dry mode every sensor reads
// nought, so only a part the player touches is ever done: no check here waits for a vessel.
//
//   node tools/hints/dry.mjs                the checks, about a minute (four pages at once, each waiting 60 s of the game, at speed 4)
//   node tools/hints/dry.mjs --shots <dir>  and pictures: the plate alone, the card with the marker over a part, the marker at the edge, at
//                                           960 by 540, at an emulated phone's 844 by 390 and in a window of 1500 by 900
//   node tools/hints/dry.mjs --no-cost      leaves out what a frame costs (said, held to no bar)
//
// What it holds:
//   - `sluice.hint` is there in play on level one; its rooms and steps are the ones tools/hints.mjs makes in Node; the room is the first;
//     its seconds rise with `game.time`
//   - paused, its seconds stand still for seconds of the shell's clock; on the title it is null or stands still
//   - under 60 s it is not on offer and `hintAsk()` says false; from 60 s it is, and `hintAsk()` says true and it is asked
//   - the player set into the first step's box makes that step done and another current; a room changed means asked is false and the
//     seconds near nought
//   - `sluice.restart()` keeps the room's seconds, forgets what was asked and what was done
//   - the exit reached clears it, and while the cleared screen is up it is not ticked (seconds nought, no room)
//   - another level opened with `sluice.use` has its own rooms and no seconds
//   - the page raised no error and `sluice.fault.count` is 0
// Part 2b, in the desk's page and (where said) a pad's, a phone's and a page asking for still motion:
//   - under 60 s no plate is drawn and H changes nothing (not asked, no `hinted` mark, still playing, the help not open)
//   - at 60 s the plate is drawn (its pixels are there, where there were none) and one `hint` mark is in the recording
//   - H asks: the card (its pixels, its lesson moving between frames and its words not) and the marker are up, a `hinted` mark is made; after
//     `HINT.cardFor` of the shell's clock the card is gone and the marker stays; H again brings the card back
//   - the marker is the place less the view's corner, over it, or an arrow at the edge of the view towards it, outside the readouts' band;
//     a step done moves it to the next step and brings the card again
//   - paused, none of the three is drawn, and they are back on resume; a restart drops what was asked and the plate is there at once
//   - a pad's LB asks where a hint is on offer and does nothing where not, and opens the help on the pause; the plate says LB
//   - a tap on a phone's plate asks; the card and the marker keep clear of every on-screen button
//   - with motion still the marker, the plate and the card do not move, pulse or fade (the card cuts at `HINT.cardFor`); with full motion
//     the marker bobs and the plate pulses

// Waits are on the game's clock or the shell's, and bounded: a wait that runs out fails the check that asked for it. Exits non-zero on a failure.
import '../steady.mjs';
import { mkdirSync } from 'node:fs';
import { open } from '../browser.mjs';
import * as KINDS from '../../src/parts/index.js';
import { EVERY } from '../../src/levels/index.js';
import { createHints, HINT } from '../../src/hints.js';
import * as PICTURES from '../../src/pictures/index.js';
import { whereOf } from '../../src/pictures/where.js';
import { entryFor } from '../../src/pictures/guide.js';
import { HUD } from '../../src/hud.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const withCost = !process.argv.includes('--no-cost');

let failed = 0;
// Each page is one run of checks with its own lines, printed together when it is over, so that the pages may run at once.
const log = (title) => {
  const out = [`-- ${title}`];
  return {
    out,
    check(name, ok, detail = '') {
      if (!ok) failed++;
      out.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
    },
    say: (line) => out.push(`     ${line}`),
    head: (title) => out.push(`-- ${title}`),
  };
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
const frames = (t, n = 3) =>
  t.read(
    (n) =>
      new Promise((done) => {
        const next = () => (n-- <= 0 ? done() : requestAnimationFrame(next));
        next();
      }),
    n,
  );
// What the readouts drew in the last frame, as `sluice.hint` says it.
const shown = (t) => t.read(() => ({ ...sluice.hint.shown, at: sluice.hint.at, boxes: sluice.hint.boxes, view: sluice.hint.view, age: sluice.hint.age }));
// What is on the readouts' canvas in a box: how many pixels are lit, a hash of every one, how many are the marker's yellow and the highest of them.
const look = (t, b) =>
  t.read((b) => {
    const c = document.getElementById('hud');
    const d = c.getContext('2d').getImageData(b.x, b.y, b.w, b.h).data;
    let lit = 0;
    let hash = 2166136261;
    let yellow = 0;
    let top = null;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0) lit++;
      hash = Math.imul(hash ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16) ^ (d[i + 3] << 24), 16777619);
      if (d[i] === 255 && d[i + 1] === 205 && d[i + 2] === 117 && d[i + 3] === 255) {
        yellow++;
        const y = Math.floor(i / 4 / b.w);
        if (top === null || y < top) top = y;
      }
    }
    return { lit, hash: hash >>> 0, yellow, top: top === null ? null : b.y + top };
  }, b);
const marks = (t) => t.read(() => sluice.record.recording.runs.flatMap((r) => r.marks.map((m) => m[2])));
const count = (list, what) => list.filter((m) => m === what).length;
const key = async (t, code) => {
  await t.page.keyboard.press(code);
  await frames(t);
};
// Waits for the hint to be on offer: the room's seconds are the game's.
const offered = async (t) => {
  const on = await t.waitFor(() => sluice.hint.offered, HINT.after + 30);
  await frames(t);
  return on;
};
// The markers' place for the step (top middle of its box) less the view's corner, as the page works it out.
const placeLess = (box, view) => ({ x: Math.round(box.x + (box.w ?? 0) / 2 - view.x), y: Math.round(box.y - view.y) });
const BAND = HUD.hintEdgeY0;

const nodeOne = inNode('one');
const nodeSix = inNode('six');

// The desk: a keyboard and a window of 960 by 540. The long page, and the rule as the page wires it.
async function desk(L) {
  const { check, say } = L;
  const t = await open({ mode: 'dry', level: 'one', speed: 4 });
  try {
    L.head('in play on level one');
    let h = await t.waitFor(() => sluice.hint?.seconds > 0.5, 5).then(() => hint(t));
    check('`sluice.hint` is there in play', h !== null && typeof h.seconds === 'number');
    check("its rooms and steps are level one's as the rule makes them in Node", same(h.rooms, nodeOne.rooms) && same(h.steps, nodeOne.steps), `${h.rooms.length} rooms, ${h.steps.length} steps; first "${h.rooms[0]}", step ${h.steps[0].id}`);
    check('the room is the first, at its first step, with an entry', h.room === nodeOne.rooms[0] && h.step.index === 0 && h.step.id === nodeOne.steps[0].id && !!h.step.entry && h.done.length === 0, `"${h.room}", step ${h.step.id}, entry ${h.step.entry}`);
    const a = await t.read(() => ({ s: sluice.hint.seconds, g: sluice.game.time }));
    await t.waitGame(3);
    const b = await t.read(() => ({ s: sluice.hint.seconds, g: sluice.game.time }));
    check("its seconds rise with the game's clock", Math.abs(b.s - a.s - (b.g - a.g)) < 0.25 && b.s - a.s > 2.5, `hint ${a.s.toFixed(2)} to ${b.s.toFixed(2)}, game ${a.g.toFixed(2)} to ${b.g.toFixed(2)}`);

    L.head('paused');
    await t.read(() => sluice.pause());
    const p0 = (await hint(t)).seconds;
    await waitShell(t, 3);
    const p1 = (await hint(t)).seconds;
    check("paused for 3 s of the shell's clock, its seconds stand still", p1 === p0, `${p0.toFixed(3)} then ${p1.toFixed(3)}`);
    await t.read(() => sluice.resume());

    L.head('under 60 s: nothing is drawn and the key does nothing');
    const early = await t.read(() => ({ offered: sluice.hint.offered, s: sluice.hint.seconds, ask: sluice.hintAsk(), asked: sluice.hint.asked }));
    check('under 60 s it is not on offer, and asking says false', early.s < HINT.after && !early.offered && early.ask === false && !early.asked, `${early.s.toFixed(1)} s`);
    const box0 = { x: HUD.hintX - 2, y: HUD.hintY - 2, w: 70, h: 20 };
    const marksBefore = await marks(t);
    await key(t, 'KeyH');
    const quiet = await shown(t);
    const after = await t.read(() => ({ asked: sluice.hint.asked, state: sluice.shell.state, help: sluice.help.open }));
    const marksAfter = await marks(t);
    const empty = await look(t, box0);
    check('H pressed in play under 60 s changes nothing: not asked, no `hinted` mark, still playing, the help not open', !after.asked && count(marksAfter, 'hinted') === 0 && marksAfter.length === marksBefore.length && after.state === 'playing' && !after.help, `${JSON.stringify(after)}; marks ${marksAfter.join() || 'none'}`);
    check('and nothing is drawn of the plate, the card or the marker', !quiet.plate && !quiet.card && quiet.marker === null && quiet.at === null && empty.lit === 0, `shown ${JSON.stringify({ plate: quiet.plate, card: quiet.card, marker: quiet.marker })}, ${empty.lit} pixels in the plate's place`);
    check('and the recording has no `hint` mark yet', count(marksAfter, 'hint') === 0);

    L.head('on offer');
    // Every look in the wait is whole: on offer exactly when the seconds are the threshold or more, and the plate drawn when it is.
    let torn = null;
    let reached = false;
    const begun = Date.now();
    while (!reached) {
      const x = await t.read(() => ({ s: sluice.hint.seconds, o: sluice.hint.offered, g: sluice.game.time }));
      if (x.o !== x.s >= HINT.after) torn = x;
      if (x.s >= HINT.after) reached = true;
      else if (Date.now() - begun > 90000) break;
      else await t.page.waitForTimeout(60);
    }
    await frames(t);
    const last = await hint(t);
    check('the seconds reach 90 and it is then on offer (never on offer but at 90 or more, or the reverse)', reached && last.offered && !torn, torn ? `torn at ${torn.s}` : `${last.seconds.toFixed(3)} s, offered ${last.offered}`);
    const plate = await shown(t);
    const lit = plate.boxes?.plate ? await look(t, plate.boxes.plate) : { lit: 0 };
    check('at 60 s the plate is drawn: its pixels are there, where there were none, and neither the card nor the marker is', plate.plate && lit.lit > 40 && empty.lit === 0 && !plate.card && plate.marker === null, `box ${JSON.stringify(plate.boxes?.plate)}, ${lit.lit} pixels`);
    check('and a `hint` mark is in the recording, once', count(await marks(t), 'hint') === 1, (await marks(t)).join());
    await waitShell(t, 1);
    check('and still once a second on, however many frames', count(await marks(t), 'hint') === 1);
    const idle = await look(t, plate.boxes.plate);
    await waitShell(t, 0.4);
    const samples = new Set();
    for (let n = 0; n < 8; n++) {
      samples.add((await look(t, plate.boxes.plate)).hash);
      await waitShell(t, 0.25);
    }
    check('with full motion the plate pulses (its pixels change over two seconds)', samples.size > 1, `${samples.size} different looks of 8`);
    const shape = plate.boxes.plate;

    L.head('asked by the key');
    const marker0 = (await hint(t)).step;
    await key(t, 'KeyH');
    const a1 = await shown(t);
    const asked = await t.read(() => ({ asked: sluice.hint.asked, state: sluice.shell.state, step: sluice.hint.step }));
    check('H in play on offer asks: asked, the card and the marker are drawn, the plate is gone', asked.asked && a1.card && a1.marker !== null && !a1.plate && asked.state === 'playing', `${JSON.stringify({ asked: asked.asked, card: a1.card, marker: a1.marker, plate: a1.plate })}`);
    check('and a `hinted` mark is in the recording, with no post of its own (the server keeps nothing here)', count(await marks(t), 'hinted') === 1 && (await t.read(() => sluice.record.sent)) === 0, (await marks(t)).join());
    const card = a1.boxes.card;
    const cardLook = await look(t, card);
    // H while the card is up puts the card away and leaves the marker, with no mark; H again shows it, with one.
    await key(t, 'KeyH');
    const away = await shown(t);
    check('H while the card is up puts it away: no card, the marker still there, still asked, no new `hinted` mark', !away.card && away.marker !== null && (await hint(t)).asked && count(await marks(t), 'hinted') === 1, JSON.stringify({ card: away.card, marker: away.marker, hinted: count(await marks(t), 'hinted') }));
    await key(t, 'KeyH');
    const shownAgain = await shown(t);
    check('and H again shows it from its top, with a second mark', shownAgain.card && shownAgain.age < 1 && count(await marks(t), 'hinted') === 2, `age ${shownAgain.age?.toFixed(2)}, hinted ${count(await marks(t), 'hinted')}`);
    check("the card's pixels are there, centred, under the readouts' band", cardLook.lit > 500 && card.y >= HUD.cardY && Math.abs(card.x + card.w / 2 - 240) <= 1 && card.x >= 0 && card.x + card.w <= 480, `${cardLook.lit} pixels in ${JSON.stringify(card)}`);
    // The lesson is the left of the card: 48 wide at the most, from the padding; the words are the rest.
    const lessonBox = { x: card.x + HUD.cardPad, y: card.y + HUD.cardPad, w: HUD.cardLesson, h: 34 };
    const wordsBox = { x: card.x + HUD.cardPad + HUD.cardLesson + HUD.cardGap, y: card.y + 1, w: 60, h: card.h - 2 };
    const lessons = new Set();
    const words = new Set();
    for (let n = 0; n < 8; n++) {
      lessons.add((await look(t, lessonBox)).hash);
      words.add((await look(t, wordsBox)).hash);
      await waitShell(t, 0.2);
    }
    check("the card's lesson moves between frames and its words do not", lessons.size > 1 && words.size === 1, `${lessons.size} looks of the lesson and ${words.size} of the words in 8 frames`);
    const entry = (await hint(t)).step.entry;
    const want = { say: entryFor(nodeOne.steps[0].kind).entry.say };
    check("and it is the entry of the step's kind", entry === want.say, `${entry}`);

    L.head('the marker');
    const place = (await hint(t)).step.box;
    const at1 = await shown(t);
    const view = await t.read(() => sluice.camera.view());
    check("over the place, the marker's place is the step's place less the view's corner (the view the page used is the camera's)", at1.marker === 'over' && same(at1.at, placeLess(place, at1.view)) && at1.view.x === view.x && at1.view.y === view.y, `place ${place.x},${place.y} view ${view.x},${view.y} at ${JSON.stringify(at1.at)}`);
    const pix = await look(t, { x: at1.at.x - 9, y: at1.at.y - 16, w: 19, h: 18 });
    check("and its pixels are there, in the marker's yellow, over the place", pix.yellow >= 12 && pix.top !== null && pix.top < at1.at.y, `${pix.yellow} yellow pixels, the highest at ${pix.top}, the place at ${at1.at.y}`);
    const tops = new Set();
    for (let n = 0; n < 12; n++) {
      tops.add((await look(t, { x: at1.at.x - 9, y: at1.at.y - 16, w: 19, h: 18 })).top);
      await waitShell(t, 0.17);
    }
    check('with full motion it bobs: its top is not always the same row', tops.size > 1 && Math.max(...tops) - Math.min(...tops) <= 2 * HINT.bob, `rows ${[...tops].join()}`);

    // The player far from the place: the marker is an arrow at the edge of the view, towards it, outside the readouts' band.
    const far = { x: 940, y: 330 };
    await t.teleport(far.x, far.y);
    await waitShell(t, 1.5);
    const e1 = await shown(t);
    const hh = await hint(t);
    const dir = { x: place.x - (e1.view.x + 240), y: place.y - (e1.view.y + 135) };
    const onEdge = e1.at && (e1.at.x === HUD.hintEdgeX0 || e1.at.x === HUD.hintEdgeX1 || e1.at.y === HUD.hintEdgeY0 || e1.at.y === HUD.hintEdgeY1);
    check("the player far off: the marker is an arrow at the view's edge, below the readouts' band, on the side of the place", e1.marker === 'edge' && onEdge && e1.at.y >= BAND && Math.sign(e1.at.x - 240) === Math.sign(dir.x) && hh.step.id === marker0.id, `place ${place.x},${place.y} against the view ${e1.view.x},${e1.view.y}: arrow at ${JSON.stringify(e1.at)}, step ${hh.step.id}`);
    const arrow = await look(t, { x: e1.at.x - 11, y: e1.at.y - 11, w: 23, h: 23 });
    check("and its pixels are there, in the marker's yellow", arrow.yellow >= 15, `${arrow.yellow} yellow pixels`);
    // The marker follows the view: another place far off puts the arrow somewhere else.
    await t.teleport(place.x + 380, Math.min(place.y, 300));
    await waitShell(t, 1.5);
    const e2 = await shown(t);
    check("and it follows the view: from another place it is another arrow", e2.marker === 'edge' && !same(e2.at, e1.at), `${JSON.stringify(e1.at)} then ${JSON.stringify(e2.at)}`);

    L.head('the step done');
    const first = (await hint(t)).step;
    await t.teleport(first.box.x, first.box.y);
    const room0 = (await hint(t)).room;
    let moved = await hint(t);
    for (let n = 0; n < 100 && !moved.done.includes(first.id); n++) {
      await t.page.waitForTimeout(50);
      moved = await hint(t);
    }
    await frames(t);
    const m1 = await shown(t);
    check("the player set into the first step's box makes it done and another step current", moved.done.includes(first.id) && moved.step && moved.step.id !== first.id && moved.step.index > first.index, `done ${moved.done}, now at ${moved.step?.id}`);
    check("the marker is now the next step's place, and the card is up again from its top", moved.asked && m1.card && m1.marker !== null && m1.age < 1 && (m1.marker === 'edge' || same(m1.at, placeLess(moved.step.box, m1.view))), `step ${moved.step?.id}, card ${m1.card}, marker ${m1.marker} ${JSON.stringify(m1.at)}, card age ${m1.age?.toFixed(2)}`);
    check('and it is the same room, asked still', moved.room === room0 && moved.asked, `"${moved.room}"`);

    L.head('the card goes by, and comes back');
    await waitShell(t, HINT.cardFor - 1);
    const g0 = await shown(t);
    const mid = g0.boxes.card ? await look(t, g0.boxes.card) : { lit: 0 };
    check('just before `HINT.cardFor` the card is still up', g0.card && mid.lit > 500, `age ${g0.age?.toFixed(2)}`);
    await waitShell(t, 1.6);
    const gone = await shown(t);
    const bare = await look(t, { x: g0.boxes.card.x + HUD.cardPad + HUD.cardLesson + HUD.cardGap, y: g0.boxes.card.y + 1, w: 60, h: g0.boxes.card.h - 2 });
    check('after `HINT.cardFor` seconds of the shell\'s clock the card is gone and the marker is still there', !gone.card && gone.marker !== null && (await hint(t)).asked && bare.lit === 0, `age ${gone.age?.toFixed(2)}, marker ${gone.marker}, ${bare.lit} pixels where the card's words were`);
    await key(t, 'KeyH');
    const back = await shown(t);
    check('H again shows the card again', back.card && back.marker !== null && (await marks(t)).filter((m) => m === 'hinted').length === 3, `hinted marks ${(await marks(t)).filter((m) => m === 'hinted').length}`);

    L.head('paused and resumed');
    await t.read(() => sluice.pause());
    await frames(t);
    const ps = await shown(t);
    const pixP = await look(t, { x: 0, y: HUD.hintY - 2, w: 70, h: 90 });
    const pausedAge = await t.read(() => sluice.hint.age);
    check('paused: none of the plate, the card and the marker is drawn', !ps.plate && !ps.card && ps.marker === null && ps.at === null, JSON.stringify({ plate: ps.plate, card: ps.card, marker: ps.marker }));
    void pixP;
    await waitShell(t, 1);
    await t.read(() => sluice.resume());
    await frames(t);
    const rs = await shown(t);
    check('resumed: the card (with the age it had) and the marker are back', rs.card && rs.marker !== null && Math.abs(rs.age - pausedAge) < 0.5, `age ${pausedAge?.toFixed(2)} then ${rs.age?.toFixed(2)}`);

    L.head('restart');
    const before = await hint(t);
    const roomSeconds = before.seconds;
    await t.read(() => sluice.restart());
    await t.waitGame(1);
    await frames(t);
    const again = await hint(t);
    const ra = await shown(t);
    check('the first room is current again with the seconds it had, not asked, nothing done', again.room === nodeOne.rooms[0] && again.step.index === 0 && !again.asked && again.done.length === 0 && again.seconds >= roomSeconds && again.seconds < roomSeconds + 4, `"${again.room}", ${again.seconds.toFixed(2)} s from ${roomSeconds.toFixed(2)}, asked ${again.asked}, done ${again.done}`);
    check('and the plate is up at once, the card and the marker gone', again.offered && ra.plate && !ra.card && ra.marker === null, JSON.stringify({ plate: ra.plate, card: ra.card, marker: ra.marker }));
    const runs = await t.read(() => sluice.record.recording.runs.map((r) => r.marks.map((m) => m[2])));
    check('and the new run has its own `hint` mark, as the first had', runs.length >= 2 && count(runs[0], 'hint') === 1 && count(runs.at(-1), 'hint') === 1, JSON.stringify(runs));

    L.head('the exit');
    const exit = nodeOne.steps.at(-1);
    const exitBox = await t.read((id) => {
      const p = sluice.game.byId[id];
      return { x: p.x, y: p.y };
    }, exit.id);
    await t.teleport(exitBox.x, exitBox.y);
    const won = await t.waitFor(() => sluice.shell.state === 'cleared', 6);
    check('the exit reached clears the run', won);
    await waitShell(t, 2);
    const over = await hint(t);
    const cl = await shown(t);
    check('and the cleared screen does not tick it or draw it: no room, no seconds, no plate', over.room === null && over.seconds === 0 && !over.offered && !cl.plate && !cl.card && cl.marker === null, `room ${over.room}, ${over.seconds} s`);

    L.head('another level');
    await t.read(() => sluice.use('six'));
    await t.waitGame(0.5);
    const six = await hint(t);
    check('level six has its own rooms, and no seconds to speak of', same(six.rooms, nodeSix.rooms) && same(six.steps, nodeSix.steps) && six.seconds < 3, `${six.rooms.length} rooms, ${six.seconds.toFixed(2)} s`);
    const faults = await t.read(() => sluice.fault.count);
    check('no page error, and `sluice.fault.count` is 0', t.errors.length === 0 && faults === 0, `${t.errors.length} errors, count ${faults}`);
    void idle;
    void shape;
  } finally {
    await t.close();
  }
}

// The title: nothing ticks and nothing is drawn.
async function title(L) {
  const { check } = L;
  const ti = await open({ mode: 'dry', level: 'one', speed: 4, title: true });
  try {
    const s0 = await ti.read(() => sluice.hint?.seconds ?? null);
    await waitShell(ti, 2);
    const s1 = await ti.read(() => sluice.hint?.seconds ?? null);
    const state = await ti.read(() => sluice.shell.state);
    check('on the title it is null or its seconds stand still', state === 'title' && (s0 === null ? s1 === null : s1 === s0), `${state}: ${s0} then ${s1}`);
    const sh = await ti.read(() => sluice.hint?.shown ?? null);
    check('and nothing of it is drawn', !sh || (!sh.plate && !sh.card && sh.marker === null), JSON.stringify(sh));
    const e = await ti.read(() => sluice.fault.count);
    check('the title raised no error', ti.errors.length === 0 && e === 0);
  } finally {
    await ti.close();
  }
}

// A pad: the standard mapping's LB is button 4. The stand-in is tools/pad.mjs's, said again here in little.
const STAND_IN = () => {
  const pads = [null];
  window.__pad = () => {
    pads[0] = { index: 0, id: 'stand-in (STANDARD GAMEPAD)', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: null };
  };
  window.__press = (b, on) => Object.assign(pads[0].buttons[b], { pressed: on, touched: on, value: on ? 1 : 0 });
  Object.defineProperty(Navigator.prototype, 'getGamepads', { value: () => [...pads], configurable: true });
};
async function pad(L) {
  const { check, say } = L;
  const t = await open({ mode: 'dry', level: 'one', speed: 4 });
  try {
    await t.page.addInitScript(STAND_IN);
    await t.page.reload();
    await t.page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
    await t.read(() => __pad());
    const tap = async (b) => {
      await t.read((b) => __press(b, true), b);
      await frames(t, 4);
      await t.read((b) => __press(b, false), b);
      await frames(t, 4);
    };
    await t.waitGame(1);
    const LB = 4;
    await tap(LB);
    const st = await t.read(() => ({ asked: sluice.hint.asked, state: sluice.shell.state, help: sluice.help.open, held: JSON.stringify(sluice.held) }));
    const m = await marks(t);
    check('LB in play with no hint on offer does nothing: not asked, no mark, no help, still playing', !st.asked && st.state === 'playing' && !st.help && count(m, 'hinted') === 0, JSON.stringify(st));
    check('and nothing is drawn', !(await shown(t)).plate && !(await shown(t)).card);
    check('on offer', await offered(t));
    const p = await shown(t);
    check('the plate is there, and says LB (it is wider than the keyboard\'s)', p.plate && p.boxes.plate.w === 'HINT LB'.length * 4 - 1 + 10, `box ${JSON.stringify(p.boxes?.plate)}`);
    await tap(LB);
    const a = await shown(t);
    check('LB in play on offer asks: the card and the marker are up, a `hinted` mark made', (await hint(t)).asked && a.card && a.marker !== null && count(await marks(t), 'hinted') === 1, JSON.stringify({ card: a.card, marker: a.marker }));
    await t.read(() => sluice.pause());
    await frames(t);
    await tap(LB);
    const h = await t.read(() => ({ open: sluice.help.open, from: sluice.help.from, state: sluice.shell.state, hinted: sluice.record.recording.runs.flatMap((r) => r.marks).filter((m) => m[2] === 'hinted').length }));
    check('LB on the pause still opens the help, and asks nothing', h.open && h.from === 'paused' && h.state === 'paused' && h.hinted === 1, JSON.stringify(h));
    check('no page error', t.errors.length === 0 && (await t.read(() => sluice.fault.count)) === 0, t.errors.join(' | '));
  } finally {
    await t.close();
  }
}

// A phone: the plate is a target of a thumb's size, a tap on it asks, and the card and the marker keep clear of every on-screen button.
const PHONE = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const buttonsOf = (t) =>
  t.read(() => {
    const f = document.getElementById('frame').getBoundingClientRect();
    const k = 480 / f.width;
    return [...document.querySelectorAll('#touch button')]
      .filter((el) => {
        const s = getComputedStyle(el);
        return !el.hidden && s.display !== 'none' && s.visibility === 'visible' && s.pointerEvents !== 'none' && Number(s.opacity) > 0;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.id, x: (r.x - f.x) * k, y: (r.y - f.y) * k, w: r.width * k, h: r.height * k };
      });
  });
const frameBox = (t) =>
  t.read(() => {
    const r = document.getElementById('frame').getBoundingClientRect();
    return { x: r.x, y: r.y, k: r.width / 480 };
  });
const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
async function phone(L) {
  const { check, say } = L;
  const t = await open({ mode: 'dry', level: 'one', speed: 4, viewport: { width: 844, height: 390 }, context: PHONE });
  try {
    await t.waitGame(1);
    const f = await frameBox(t);
    const tapAt = async (x, y) => {
      await t.page.touchscreen.tap(f.x + x * f.k, f.y + y * f.k);
      await frames(t);
    };
    // A tap where the plate will be does nothing now.
    await tapAt(HUD.hintX + 10, HUD.hintY + 10);
    check('under 60 s a tap where the plate will stand does nothing', !(await hint(t)).asked && count(await marks(t), 'hinted') === 0 && !(await shown(t)).plate);
    check('on offer', await offered(t));
    const p = await shown(t);
    const target = await t.read(() => sluice.title.targets.filter((x) => x.on?.hint === true));
    const cssW = target[0] ? target[0].w * f.k : 0;
    const cssH = target[0] ? target[0].h * f.k : 0;
    check('the plate is one target, 48 CSS pixels each way or more, say HINT alone, and inside the picture', p.plate && target.length === 1 && cssW >= 48 && cssH >= 48 && target[0].x >= 0 && target[0].y >= 0 && target[0].x + target[0].w <= 480 && target[0].y + target[0].h <= 270, `${target.length} target ${cssW.toFixed(1)} by ${cssH.toFixed(1)} CSS pixels, plate ${JSON.stringify(p.boxes?.plate)}`);
    const btn = await buttonsOf(t);
    const hit = btn.filter((b) => meets(b, target[0] ?? { x: 0, y: 0, w: 0, h: 0 }));
    check('and over no on-screen button', hit.length === 0, hit.map((b) => b.id).join() || `${btn.length} buttons`);
    await tapAt(target[0].x + target[0].w / 2, target[0].y + target[0].h / 2);
    const a = await shown(t);
    check('a tap on it asks: the card and the marker are drawn, `hinted` marked, and for a thumb the plate stays, still a target', (await hint(t)).asked && a.card && a.marker !== null && a.plate && count(await marks(t), 'hinted') === 1 && (await t.read(() => sluice.title.targets.filter((x) => x.on?.hint === true).length)) === 1, JSON.stringify({ card: a.card, marker: a.marker, plate: a.plate }));
    const card = a.boxes.card;
    check('the plate is clear of the card (the card starts right of it)', a.boxes.plate && card.x >= a.boxes.plate.x + a.boxes.plate.w && !meets(a.boxes.plate, card), `plate ${JSON.stringify(a.boxes.plate)}, card ${JSON.stringify(card)}`);
    await waitShell(t, HINT.cardFor + 0.6);
    const g = await shown(t);
    check('after `HINT.cardFor` the card is gone, the marker and the plate stay', !g.card && g.marker !== null && g.plate, JSON.stringify({ card: g.card, marker: g.marker, plate: g.plate }));
    const again = await t.read(() => sluice.title.targets.find((x) => x.on?.hint === true));
    await tapAt(again.x + again.w / 2, again.y + again.h / 2);
    const b2 = await shown(t);
    check('a second tap on the plate brings the card back from age nought, and marks `hinted` again', b2.card && b2.age < 1 && b2.plate && count(await marks(t), 'hinted') === 2, `age ${b2.age?.toFixed(2)}, hinted ${count(await marks(t), 'hinted')}`);
    const hits = btn.filter((b) => meets(b, card));
    check('the card is clear of every on-screen button and of the pause button', hits.length === 0 && card.y + card.h < 270 - 100 && card.x + card.w <= 422, `${JSON.stringify(card)}; ${hits.map((b) => b.id).join() || 'none under it'}`);
    const edgeSpots = [];
    // The arrow at the edge, from several places far off: none is under a button, the band or the card.
    const place = (await hint(t)).step.box;
    for (const [x, y] of [[940, 330], [place.x + 300, 120], [place.x + 40, 440], [1300, 400], [80, 440]]) {
      await t.teleport(x, y);
      await waitShell(t, 1.2);
      const s = await shown(t);
      if (s.marker === 'edge') {
        const box = { x: s.at.x - HUD.hintArrow, y: s.at.y - HUD.hintArrow, w: 2 * HUD.hintArrow, h: 2 * HUD.hintArrow };
        const under = (await buttonsOf(t)).filter((b) => meets(b, box)).map((b) => b.id);
        const onCard = s.card && meets(box, s.boxes.card);
        edgeSpots.push({ at: s.at, under, onCard, band: s.at.y - HUD.hintArrow >= 48 });
      }
    }
    check('the arrow at the edge, from five places, is clear of every button, the card and the readouts\' band', edgeSpots.length >= 3 && edgeSpots.every((e) => e.under.length === 0 && !e.onCard && e.band), JSON.stringify(edgeSpots));
    check('no page error', t.errors.length === 0 && (await t.read(() => sluice.fault.count)) === 0, t.errors.join(' | '));
  } finally {
    await t.close();
  }
}

// Motion still: a browser that asks for reduced motion starts still.
async function still(L) {
  const { check } = L;
  const t = await open({ mode: 'dry', level: 'one', speed: 4, context: { reducedMotion: 'reduce' } });
  try {
    check('the page is still', (await t.read(() => sluice.settings.motion)) === 'still', await t.read(() => sluice.settings.motion));
    check('on offer', await offered(t));
    const p = await shown(t);
    const looks = new Set();
    for (let n = 0; n < 8; n++) {
      looks.add((await look(t, p.boxes.plate)).hash);
      await waitShell(t, 0.25);
    }
    check('the plate does not pulse: its pixels are the same over two seconds', p.plate && looks.size === 1, `${looks.size} looks of 8`);
    await key(t, 'KeyH');
    const a = await shown(t);
    const ats = new Set();
    const tops = new Set();
    for (let n = 0; n < 8; n++) {
      const s = await shown(t);
      ats.add(JSON.stringify(s.at));
      if (s.at) tops.add((await look(t, { x: s.at.x - 9, y: s.at.y - 16, w: 19, h: 18 })).top);
      await waitShell(t, 0.25);
    }
    check("the marker's place is the same in frames a quarter of a second apart, and it does not bob", a.marker !== null && ats.size === 1 && tops.size === 1, `${ats.size} places, rows ${[...tops].join()}`);
    // The card cuts: whole until `cardFor`, then gone, with no step between.
    const c = await shown(t);
    const mid = [];
    while ((await t.read(() => sluice.hint.age)) !== null && (await t.read(() => sluice.hint.age)) < HINT.cardFor - 1.6) await t.page.waitForTimeout(40);
    const nearEnd = { x: c.boxes.card.x, y: c.boxes.card.y, w: c.boxes.card.w, h: c.boxes.card.h };
    const w0 = { x: nearEnd.x + HUD.cardPad + HUD.cardLesson + HUD.cardGap, y: nearEnd.y + 1, w: nearEnd.w - 60, h: nearEnd.h - 2 };
    const l0 = await look(t, w0);
    while ((await t.read(() => sluice.hint.age)) < HINT.cardFor - 0.8) await t.page.waitForTimeout(20);
    const l1 = await look(t, w0);
    const ageNear = await t.read(() => sluice.hint.age);
    const still_ = await shown(t);
    void mid;
    check('the card does not fade: its words are the same just before it goes as before', l0.hash === l1.hash && l0.lit === l1.lit && l0.lit > 100 && still_.card, `age ${ageNear?.toFixed(2)}, ${l0.lit} and ${l1.lit} pixels`);
    await waitShell(t, 1.4);
    const done = await shown(t);
    check('and it is cut at `HINT.cardFor`, the marker still there', !done.card && done.marker !== null, JSON.stringify({ card: done.card, marker: done.marker }));
    check('no page error', t.errors.length === 0 && (await t.read(() => sluice.fault.count)) === 0, t.errors.join(' | '));
  } finally {
    await t.close();
  }
}

// Pictures, at each size: the plate alone, the card with the marker over a part, the marker at the edge.
const SIZES = [
  { name: '960x540', viewport: { width: 960, height: 540 }, context: {} },
  { name: '844x390', viewport: { width: 844, height: 390 }, context: PHONE },
  { name: '1500x900', viewport: { width: 1500, height: 900 }, context: {} },
];
async function pictures(L, dir, size) {
  const { check } = L;
  const thumb = size.context.hasTouch === true;
  const t = await open({ mode: 'dry', level: 'one', speed: 4, viewport: size.viewport, context: size.context });
  try {
    await offered(t);
    await waitShell(t, 0.5);
    await t.shot(`${dir}/plate-${size.name}.png`);
    const f = await frameBox(t);
    if (thumb) {
      const g = await t.read(() => sluice.title.targets.find((x) => x.on?.hint === true));
      await t.page.touchscreen.tap(f.x + (g.x + g.w / 2) * f.k, f.y + (g.y + g.h / 2) * f.k);
    } else await t.page.keyboard.press('KeyH');
    await frames(t);
    await waitShell(t, 1.1);
    await t.shot(`${dir}/card-over-${size.name}.png`);
    const here = await shown(t);
    const place = (await hint(t)).step.box;
    await t.teleport(940, 330);
    await waitShell(t, 1.2);
    await t.read(() => sluice.hintAsk());
    await frames(t);
    await t.shot(`${dir}/marker-edge-${size.name}.png`);
    check(`${size.name}: pictures written (card with the marker ${here.marker}, then at the ${(await shown(t)).marker})`, here.card && here.marker !== null, `place ${place.x},${place.y}`);
  } finally {
    await t.close();
  }
}

// What a frame costs, said and not held to a bar: the readouts' time round a frame in the page, in dry mode, with nothing on offer, with the plate, and with the card and the marker up.
const frameCost = async (t, n) => {
  await t.read(() => {
    const hud = document.getElementById('hud').getContext('2d');
    const was = CanvasRenderingContext2D.prototype.clearRect;
    window.__cost = { samples: [] };
    hud.clearRect = function (...a) {
      const at = performance.now();
      queueMicrotask(() => window.__cost.samples.push(performance.now() - at));
      return was.apply(this, a);
    };
  });
  while ((await t.read(() => window.__cost.samples.length)) < n) await t.page.waitForTimeout(100);
  return t.read(() => {
    const s = window.__cost.samples.slice(5);
    delete document.getElementById('hud').getContext('2d').clearRect;
    const mean = s.reduce((a, b) => a + b, 0) / s.length;
    return { n: s.length, mean, max: Math.max(...s) };
  });
};
async function cost(L) {
  const { check, say } = L;
  const t = await open({ mode: 'dry', level: 'one', speed: 4 });
  try {
    await t.waitGame(1);
    const none = await frameCost(t, 305);
    await offered(t);
    const plate = await frameCost(t, 305);
    // The card goes after 12 s of the game, which at speed 4 is 3 s of frames: it is asked for again whenever it has gone (an ask while it is up puts it away), so that it is up through the count.
    await key(t, 'KeyH');
    await t.read(() => setInterval(() => sluice.hint.shown.card || sluice.hintAsk(), 100));
    const up = await frameCost(t, 305);
    check('a frame was timed in the page with nothing on offer, with the plate, and with the card and the marker up', (await shown(t)).card && none.n >= 300 && plate.n >= 300 && up.n >= 300, `${none.n}, ${plate.n}, ${up.n} frames`);
    say(`in the page, dry mode, the readouts' time round a frame: nothing on offer ${none.mean.toFixed(3)} ms (mean of ${none.n}, longest ${none.max.toFixed(2)}), the plate ${plate.mean.toFixed(3)} ms (longest ${plate.max.toFixed(2)}), the card and marker ${up.mean.toFixed(3)} ms (longest ${up.max.toFixed(2)})`);
  } finally {
    await t.close();
  }
}

const jobs = [
  ['the desk', desk],
  ['on the title', title],
  ['a pad', pad],
  ['a phone', phone],
  ['motion still', still],
];
if (shots) for (const size of SIZES) jobs.push([`pictures at ${size.name}`, (L) => pictures(L, shots, size)]);
const logs = jobs.map(([name]) => log(name));
const results = await Promise.allSettled(jobs.map(([, fn], i) => fn(logs[i])));
results.forEach((r, i) => {
  if (r.status === 'rejected') logs[i].check('the page ran to its end', false, r.reason?.message ?? String(r.reason));
});
for (const L of logs) console.log(L.out.join('\n'));
if (withCost) {
  const L = log('what a frame costs');
  try {
    await cost(L);
  } catch (e) {
    L.check('the cost was measured', false, e.message);
  }
  console.log(L.out.join('\n'));
}
if (shots) console.log(`     pictures in ${shots}`);
console.log(failed ? `\n${failed} FAILED` : '\nall ok');
process.exit(failed ? 1 : 0);
