// Holds that a fault is seen (plans/harden.md, part 4): a lost graphics device, a throw in a frame, a page that never
// starts, a save that cannot be written and a browser that refuses to be read from, each of them something the player is
// told, with a button to reload, and none of them a silence.
//
//   node tools/fault.mjs                 the rule in Node, and the pages in dry mode, then the device lost on the CPU adapter
//   node tools/fault.mjs --gpu           the same, the lost device on the machine's GPU
//   SLUICE_GL=1 node tools/fault.mjs --gpu   the same with the liquid on WebGL2 (plans/webgl.md): `sluice.lose()` loses its
//                                        context (WEBGL_lose_context), and the game says the same words
//   node tools/fault.mjs --dry           the rule and the dry pages alone: no liquid, no slot, no GPU
//   node tools/fault.mjs --shots <dir>   and pictures of the three messages and of NOT SAVED, at 960 by 540 and at a phone's 844 by 390
//
// In Node: the rule of `src/fault.js` (the first stop wins, the list is bounded, a message is one line), and the one
// helper every read of `localStorage` goes through. In dry mode (which cannot lose a device): a frame made to throw
// from the page (a method of `sluice.camera` replaced, no hook in the game) shows #msg with the error's words, stops the
// game, ends the recording's run `fault`, and the button and Enter bring the title back with the save as it was; in each
// of the shell's states; an error thrown in a handler stops nothing and is counted and marked; a module's request failed,
// a module that throws and one that does not parse show the start-up words; reading `localStorage` made to throw, the
// title is reached and a level played; `setItem` made to throw, a cleared level says `run.unkept` and draws NOT SAVED,
// on the panel and on the last screen, and with a store that works neither. With the liquid: `sluice.lose()` in the
// middle of level one shows the lost words within a second and the same things hold, and after the reload the level is
// played again with no error. Everything it counts it says.
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { mkdirSync } from 'node:fs';
import { open } from './browser.mjs';
import { createFaults, messageOf, localStoreOf, FAULT } from '../src/fault.js';
import { HUD } from '../src/hud.js';
import { C } from '../src/palette.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const gpu = process.argv.includes('--gpu');
const dryOnly = process.argv.includes('--dry');
// `--only rule,frame,states,handler,never,store,unkept,liquid` runs those sections alone (to see one check fail with its bug put back).
const only = arg('--only')?.split(',') ?? null;
const on = (name) => only === null || only.includes(name);
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });

let failed = 0;
let ran = 0;
const check = (name, ok, detail = '') => {
  ran++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const say = (line) => console.log(`     ${line}`);

console.log('-- the rule, in Node');
if (on('rule')) {
  const f = createFaults();
  check('nothing has stopped at the start, and nothing is counted', f.stopped === null && f.errors.length === 0 && f.count === 0);
  check('the first stop wins and says so', f.stop('error', new Error('first')) === true && f.stopped.by === 'error' && f.stopped.message === 'first');
  check('a second stop changes nothing and says so, whichever it is by', f.stop('lost', new Error('second')) === false && f.stop('error', 'third') === false && f.stopped.by === 'error' && f.stopped.message === 'first', JSON.stringify(f.stopped));
  const g = createFaults();
  check('a stop by lost is kept as lost; any other `by` is an error', g.stop('lost', { message: 'gone', reason: 'destroyed' }) && g.stopped.by === 'lost' && createFaults().stop('wibble', 'x') && ((h) => (h.stop('wibble', 'x'), h.stopped.by))(createFaults()) === 'error');
  const copy = g.stopped;
  copy.by = 'error';
  check('what stopped is read as a copy, never the rule\'s own', g.stopped.by === 'lost');

  check('a message is the error\'s own, on one line', messageOf(new Error('a\n  b\r\n\tc')) === 'a b c', messageOf(new Error('a\n  b\r\n\tc')));
  const long = messageOf(new Error('x'.repeat(500)));
  check(`a message is cut to ${FAULT.message} characters`, long.length === FAULT.message && long.endsWith('…'), `${long.length}`);
  check('a message of exactly the most is not cut', messageOf('y'.repeat(FAULT.message)).length === FAULT.message && !messageOf('y'.repeat(FAULT.message)).endsWith('…'));
  const odd = [null, undefined, 0, 42, '', '   ', {}, [], { message: '' }, Symbol('s'), () => 1, { get message() { throw new Error('no'); } }, Object.create(null)];
  let said = [];
  let threw = null;
  try {
    said = odd.map((v) => messageOf(v));
  } catch (e) {
    threw = e;
  }
  check('anything at all can be said, and nothing is ever thrown by saying it', threw === null && said.every((s) => typeof s === 'string' && s.length > 0 && !/[\r\n]/.test(s)), threw?.message ?? said.join(' | '));
  check('what is not an error is said as it is, and nothing is "an unknown error" but nothing', messageOf('boom') === 'boom' && messageOf(42) === '42' && messageOf(null) === 'an unknown error' && messageOf(undefined) === 'an unknown error' && messageOf({ message: 'in an object' }) === 'in an object');
  const cyc = {};
  cyc.me = cyc;
  check('an object that points at itself is said without a throw', typeof messageOf(cyc) === 'string');

  const n = createFaults({ most: 20 });
  const marked = [];
  for (let i = 1; i <= 50; i++) marked.push(n.note(new Error(`e${i}`)));
  check('the list of errors is bounded to `most`, the oldest dropped', n.errors.length === 20 && n.errors[0] === 'e31' && n.errors.at(-1) === 'e50', `${n.errors.length}, ${n.errors[0]}..${n.errors.at(-1)}`);
  check('and every one is counted, past what the list keeps', n.count === 50);
  check('only the first `most` of a session are for the recording to be marked for', marked.slice(0, 20).every(Boolean) && marked.slice(20).every((m) => m === false), `${marked.filter(Boolean).length} marked`);
  check('a note stops nothing', n.stopped === null);
  const small = createFaults({ most: 2 });
  ['a', 'b', 'c'].forEach((m) => small.note(m));
  check('`most` is the rule\'s own number: two kept of three', small.errors.join() === 'b,c' && small.count === 3);
  const errs = n.errors;
  errs.push('x');
  check('the list is read as a copy', n.errors.length === 20);

  const works = { localStorage: { getItem() {} } };
  const refuses = Object.defineProperty({}, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });
  check('the one helper gives the store where there is one, null where reading it throws and null where there is none', localStoreOf(works) === works.localStorage && localStoreOf(refuses) === null && localStoreOf({}) === null && localStoreOf(undefined) === null && localStoreOf(null) === null);
}

// A recorded run of what the page says in #msg: its words, whether it is shown, and its button.
const msgOf = (page) =>
  page.evaluate(() => {
    const m = document.getElementById('msg');
    const b = m.querySelector('button');
    const r = b?.getBoundingClientRect();
    return { hidden: m.hidden, text: m.textContent, button: b ? { text: b.textContent, w: r.width, h: r.height, x: r.x, y: r.y, shown: r.width > 0 } : null, fault: document.body.dataset.fault ?? null, picture: !!document.getElementById('loading') };
  });
const faultOf = (page) => page.evaluate(() => (window.sluice?.fault ? { stopped: sluice.fault.stopped, errors: sluice.fault.errors, count: sluice.fault.count } : { stopped: undefined, errors: [], count: -1 }));
const stands = async (page, ms = 700) => {
  const at = () => page.evaluate(() => [sluice.game.time, sluice.shell.clock]);
  const a = await at();
  await page.waitForTimeout(ms);
  const b = await at();
  return a[0] === b[0] && a[1] === b[1];
};
// Waits for the message to be shown, and says whether it was; a fault that is not seen is a failed check and not a hung tool.
const up = (page, timeout = 5000) => page.waitForFunction(() => !document.getElementById('msg').hidden, null, { timeout }).then(() => true, () => false);
// Does `how`, which should reload the page, and waits for the game to be there again; says whether it did.
const reloaded = async (page, how) => {
  try {
    await Promise.all([page.waitForEvent('load', { timeout: 8000 }), how()]);
    await page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
    return true;
  } catch {
    return false;
  }
};
// A frame made to throw, from the page, with no hook in the game: what the game calls in a step (the camera's follow) and what it calls in every
// frame, a pause's too (the effects' drawing), are replaced by methods that throw.
const BREAK = () => {
  const broke = () => {
    throw new Error('the camera broke');
  };
  sluice.camera.follow = broke;
  sluice.fx.drawBack = broke;
};
const SAVED = { v: 2, levels: { one: { time: 99, gems: 5, blooms: 1, gold: false } }, found: [] };
const seed = async (tool) => {
  await tool.page.evaluate((s) => localStorage.setItem('sluice.save.v2', JSON.stringify(s)), SAVED);
  await reloaded(tool.page, () => tool.page.reload());
};
const lit = (page, x0, y0, w, h, rgb) =>
  page.evaluate(
    ([x0, y0, w, h, rgb]) => {
      const d = document.getElementById('hud').getContext('2d').getImageData(x0, y0, w, h).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] === rgb[0] && d[i + 1] === rgb[1] && d[i + 2] === rgb[2] && d[i + 3] === 255) n++;
      return n;
    },
    [x0, y0, w, h, rgb],
  );
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const ORANGE = rgb(C.orange);
const frames = (page, n = 3) => page.evaluate((n) => new Promise((done) => { const next = () => (n-- <= 0 ? done() : requestAnimationFrame(next)); next(); }), n);
const waitShell = async (tool, seconds) => {
  const until = (await tool.read(() => sluice.shell.clock)) + seconds;
  while ((await tool.read(() => sluice.shell.clock)) < until) await tool.page.waitForTimeout(50);
};
const LOST = 'The graphics device was lost and the game has stopped. Your saved times are safe; this run is not.';
const THREW = (what) => `Something went wrong and the game has stopped: ${what}. Your saved times are safe; this run is not.`;

console.log('-- a throw in a frame, in dry mode');
if (on('frame')) {
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await seed(tool);
  const before = await read(() => ({ best: sluice.save.best.time, state: sluice.shell.state }));
  check('the page begins on the title with the save it was given and no fault', before.best === 99 && before.state === 'title' && (await faultOf(page)).stopped === null && (await msgOf(page)).hidden === true);

  await read(() => sluice.start());
  await tool.waitGame(0.6);
  const t0 = await read(() => sluice.game.time);
  const s0 = await read(() => sluice.record.sent);
  await read(BREAK);
  await up(page, 5000);
  const m = await msgOf(page);
  const f = await faultOf(page);
  check('a frame that throws shows #msg with the words and the error\'s own', m.text.includes(THREW('the camera broke')) && !m.hidden, m.text);
  check('and `sluice.fault.stopped` says by error, with the error\'s message', f.stopped?.by === 'error' && f.stopped.message === 'the camera broke', JSON.stringify(f.stopped));
  check('and the body says which fault, for the touch buttons to be hidden by', m.fault === 'error', String(m.fault));
  check('and the picture of the title is not left over the message', m.picture === false);
  check('and no frame runs after it: the game\'s clock and the shell\'s stand', await stands(page));
  const rec = await read(() => sluice.record.recording);
  const run = rec.runs.at(-1);
  check('and the recording\'s run ended `fault`, with a fault mark in it', run.end?.by === 'fault' && run.marks.some(([, , what]) => what === 'fault'), JSON.stringify(run.end));
  check('and the game had moved before it (the run is a run)', (await read(() => sluice.game.time)) >= t0 && t0 > 0.3, `${t0}`);
  await page.waitForFunction((n) => sluice.record.sent > n || sluice.record.off, s0, { timeout: 4000 }).catch(() => {});
  const posted = await read(() => sluice.record);
  check('and it was posted (or the server said it keeps none: the 204 of a tool with no folder)', posted.sent > s0 || posted.off === true, `sent ${posted.sent}, off ${posted.off}`);
  check('RELOAD is a button of 48 CSS pixels or more each way, in the frame', m.button?.shown && m.button.text === 'RELOAD' && m.button.h >= 48 && m.button.w >= 48, JSON.stringify(m.button));
  if (shots) await page.screenshot({ path: `${shots}/error-960x540.png` });

  await reloaded(page, () => page.click('#msg button'));
  const after = await read(() => ({ state: sluice.shell.state, best: sluice.save.best.time, fault: sluice.fault?.stopped, hidden: document.getElementById('msg').hidden, data: document.body.dataset.fault ?? null }));
  check('the button brings the title back, with the save as it was and no fault', after.state === 'title' && after.best === 99 && after.fault === null && after.hidden && after.data === null, JSON.stringify(after));

  await read(() => sluice.start());
  await tool.waitGame(0.4);
  await read(BREAK);
  await up(page, 5000);
  await read(() => document.activeElement?.blur());
  await reloaded(page, () => page.keyboard.press('Enter'));
  const viaEnter = await read(() => ({ state: sluice.shell.state, best: sluice.save.best.time, fault: sluice.fault.stopped }));
  check('Enter does the same', viaEnter.state === 'title' && viaEnter.best === 99 && viaEnter.fault === null, JSON.stringify(viaEnter));
  await read(() => sluice.start());
  await tool.waitGame(0.4);
  await read(BREAK);
  await up(page, 5000);
  await read(() => document.activeElement?.blur());
  await reloaded(page, () => page.keyboard.press('Space'));
  check('and Space', (await read(() => sluice.shell.state)) === 'title');
  await read(() => sluice.start());
  await tool.waitGame(0.4);
  await read(BREAK);
  await up(page, 5000);
  const clock = await read(() => sluice.game.time);
  await page.keyboard.press('KeyR');
  await page.keyboard.press('Escape');
  await page.keyboard.press('KeyP');
  await page.mouse.click(480, 270);
  await page.waitForTimeout(300);
  check('any other key or a click while a fault stands does nothing: no restart, no pause, the same message', (await read(() => sluice.game.time)) === clock && (await read(() => sluice.shell.state)) === 'playing' && (await msgOf(page)).text.includes('the camera broke'));
  check('the page raised no errors but the ones the tool made', tool.errors.every((e) => /the camera broke|handler|rejected|boom/.test(e)), tool.errors.join(' | '));
  await tool.close();
}

console.log('-- a fault in each of the states');
if (on('states')) {
  const states = {
    title: async () => {},
    playing: async (t) => { await t.read(() => sluice.start()); await t.waitGame(0.4); },
    paused: async (t) => { await t.read(() => sluice.start()); await t.waitGame(0.4); await t.read(() => sluice.pause()); },
    cleared: async (t) => {
      await t.read(() => sluice.start());
      await t.waitGame(0.3);
      const exit = await t.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
      await t.teleport(exit.x + 4, exit.y + 10);
      await t.waitFor(() => sluice.shell.state === 'cleared', 2);
    },
  };
  for (const [name, into] of Object.entries(states)) {
    const tool = await open({ mode: 'dry', title: true });
    await tool.read(() => localStorage.clear());
    await into(tool);
    const state = await tool.read(() => sluice.shell.state);
    await tool.read(BREAK);
    await up(tool.page, 5000);
    const f = await faultOf(tool.page);
    const rec = await tool.read(() => sluice.record.recording);
    const m = await msgOf(tool.page);
    const ended = rec.runs.at(-1)?.end?.by ?? null;
    check(`${name}: the message is shown, the fault is by error and the frames stand`, state === name && f.stopped?.by === 'error' && m.text.includes('the camera broke') && (await stands(tool.page, 400)), `state ${state}`);
    if (name === 'title') check('title: no run is open, so nothing is recorded, and the message is shown all the same', rec.runs.length === 0 && !m.hidden, `${rec.runs.length} runs`);
    else check(`${name}: the recording's run ended by fault`, ended === 'fault' || (name === 'cleared' && rec.runs.some((r) => r.end?.by === 'win') && rec.runs.at(-1).end?.by === 'win'), `last run ended ${ended}`);
    if (shots && name === 'cleared') await tool.page.screenshot({ path: `${shots}/error-over-cleared-960x540.png` });
    await tool.close();
  }
  // The curtain: level seventeen, its ending climbing, with motion shown.
  const tool = await open({ mode: 'dry', level: 'seventeen', curtain: true });
  await tool.waitGame(0.4);
  const exit = await tool.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  await tool.teleport(exit.x + 4, exit.y + 10);
  await tool.waitFor(() => sluice.shell.state === 'curtain', 3);
  const state = await tool.read(() => sluice.shell.state);
  await tool.read(BREAK);
  await up(tool.page, 5000);
  const clock = await tool.read(() => sluice.curtain?.t);
  await tool.page.waitForTimeout(500);
  check('curtain: the message is shown and the climb stands where it was', state === 'curtain' && (await faultOf(tool.page)).stopped?.by === 'error' && (await tool.read(() => sluice.curtain?.t)) === clock, `state ${state}, climb ${clock}`);
  await tool.close();
}

console.log('-- an error that is not a frame\'s stops nothing');
if (on('handler')) {
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await read(() => sluice.start());
  await tool.waitGame(0.5);
  await read(() => {
    setTimeout(() => {
      throw new Error('handler boom');
    }, 0);
    Promise.reject(new Error('rejected boom'));
  });
  await tool.waitGame(0.5);
  const f = await faultOf(page);
  const rec = await read(() => sluice.record.recording);
  const marks = rec.runs.at(-1).marks.filter(([, , what]) => what === 'error');
  check('a throw in a handler and a promise refused are counted, in order', f.stopped === null && f.count === 2 && f.errors.join() === 'handler boom,rejected boom', JSON.stringify(f));
  check('each is marked `error` in the recording', marks.length === 2, `${marks.length} marks`);
  check('and the game goes on: no message, the clock moves', (await msgOf(page)).hidden && !(await stands(page, 400)));
  await read(() => {
    for (let i = 0; i < 40; i++) setTimeout(() => { throw new Error(`many ${i}`); }, 0);
  });
  await tool.waitGame(0.5);
  const g = await faultOf(page);
  const marks2 = (await read(() => sluice.record.recording)).runs.at(-1).marks.filter(([, , what]) => what === 'error');
  check('forty more: all counted, the list holds the newest twenty, and no more than twenty are marked in a session', g.count === 42 && g.errors.length === 20 && g.errors.at(-1) === 'many 39' && marks2.length === 20 && g.stopped === null, `count ${g.count}, list ${g.errors.length}, marks ${marks2.length}`);
  check('and the page still plays', (await msgOf(page)).hidden && !(await stands(page, 400)));
  await tool.close();
}

console.log('-- a page that never starts');
if (on('never')) {
  const tool = await open({ mode: 'dry', title: true });
  const { page } = tool;
  const url = page.url();
  const never = async (name, setup, words) => {
    await setup();
    await page.goto(url);
    await up(page, 15000);
    const m = await msgOf(page);
    const api = await page.evaluate(() => typeof window.sluice);
    check(`${name}: the start-up words are shown, ${words}`, /^Aquaclysm could not start: .+\. Try a current Chrome, Edge, Firefox or Safari\./.test(m.text.replace(/RELOAD$/, '')) && api === 'undefined', m.text);
    check(`${name}: with a RELOAD button of 48 pixels or more`, m.button?.shown && m.button.h >= 48, JSON.stringify(m.button));
    check(`${name}: and the loading picture does not stand over it`, m.picture === false);
    return m;
  };
  const refused = await never('a module whose request fails', () => page.route('**/src/shell.js', (r) => r.abort()), 'with a file named');
  check('a module whose request fails: the words say a file could not be loaded', /could not (be )?load/i.test(refused.text), refused.text);
  if (shots) await page.screenshot({ path: `${shots}/never-960x540.png` });
  await page.unroute('**/src/shell.js');
  await reloaded(page, () => page.click('#msg button'));
  check('and RELOAD, with the request let through, brings the title', (await page.evaluate(() => sluice.shell.state)) === 'title');

  await page.route('**/src/shell.js', async (r) => {
    const real = await (await r.fetch()).text();
    await r.fulfill({ contentType: 'text/javascript', body: `${real}\nthrow new Error('boom at load');` });
  });
  const threw = await never('a module that throws as it loads', async () => {}, 'with its own error');
  check('a module that throws as it loads: the error\'s own words are in it', threw.text.includes('boom at load'), threw.text);
  await page.unroute('**/src/shell.js');

  await page.route('**/src/shell.js', async (r) => {
    const real = await (await r.fetch()).text();
    await r.fulfill({ contentType: 'text/javascript', body: `${real}\nthrow new DOMException('denied by the browser', 'SecurityError');` });
  });
  const dom = await never('a module that throws a DOMException (whose event says only "Uncaught ")', async () => {}, 'with its own words');
  check('a module that throws a DOMException: the exception\'s own words are in it, and the words are not empty', dom.text.includes('denied by the browser') && !/start: \./.test(dom.text), dom.text);
  await page.unroute('**/src/shell.js');

  await page.route('**/src/shell.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const = ;' }));
  const parse = await never('a module that does not parse', async () => {}, 'with the parser\'s');
  check('a module that does not parse: the parser\'s words are in it', /Unexpected token|syntax/i.test(parse.text), parse.text);
  await page.unroute('**/src/shell.js');

  await page.route('**/src/shell.js', async (r) => {
    const real = await (await r.fetch()).text();
    await r.fulfill({ contentType: 'text/javascript', body: `${real}\nawait Promise.reject(new Error('refused at load'));` });
  });
  const waited = await never('a module whose top-level await is refused', async () => {}, 'with its own error');
  check('a module whose top-level await is refused: the error\'s own words are in it', waited.text.includes('refused at load'), waited.text);
  await page.unroute('**/src/shell.js');
  await page.evaluate(() => document.activeElement?.blur());
  await reloaded(page, () => page.keyboard.press('Enter'));
  check('and Enter reloads it too', (await page.evaluate(() => sluice.shell.state)) === 'title');

  await page.goto(url.replace(/\?.*/, '?dry&level=nope'));
  await up(page, 15000);
  await page.waitForTimeout(300);
  const nope = await msgOf(page);
  check('the message for a level that is not there is left as the only one: no start-up words over it, no button', /no level "nope"/.test(nope.text) && !/could not start/.test(nope.text) && nope.button === null, nope.text);
  await tool.close();
}

console.log('-- a browser that refuses to be read from, and a save that cannot be written');
if (on('store')) {
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
      configurable: true,
    });
  });
  const mark = tool.errors.length;
  await reloaded(page, () => page.reload());
  const m = await msgOf(page);
  const state = await read(() => window.sluice?.shell.state ?? 'no game');
  check('with reading `localStorage` made to throw the page reaches its title, with no message', state === 'title' && m.hidden, `${state}; ${m.text}`);
  await read(() => sluice.start());
  await tool.waitGame(0.6);
  await read(() => sluice.pause());
  await read(() => sluice.resume());
  check('and a level is played, paused and resumed', (await read(() => sluice.game.time)) > 0.4 && (await read(() => sluice.shell.state)) === 'playing');
  const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  await tool.teleport(exit.x + 4, exit.y + 10);
  await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
  await waitShell(tool, 0.6);
  const run = await read(() => ({ unkept: sluice.run?.unkept, time: sluice.run?.time, state: sluice.shell.state }));
  check('and a level cleared there says its save was not kept, since there is nowhere to keep it', run.state === 'cleared' && run.unkept === true, JSON.stringify(run));
  check('and the page raised no error and counted none', tool.errors.length === mark && (await faultOf(page)).count === 0 && (await faultOf(page)).stopped === null, tool.errors.slice(mark).join(' | '));
  await tool.close();
}
if (on('unkept')) {
  // A store that can be read and cannot be written: level one cleared says so on its panel, and a store that works says nothing.
  const px = Math.round((480 - HUD.panelW) / 2);
  const strip = (page) => lit(page, px, HUD.panelY + HUD.unkeptY - 2, HUD.panelW, 14, ORANGE);
  const clearOne = async (tool, id = null) => {
    await tool.read(() => sluice.start());
    await tool.waitGame(0.3);
    const exit = await tool.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 2);
    await waitShell(tool, 1.2);
    await frames(tool.page);
  };
  const full = await open({ mode: 'dry', title: true });
  await full.page.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await reloaded(full.page, () => full.page.reload());
  await clearOne(full);
  const bad = await full.read(() => ({ unkept: sluice.run.unkept, saved: localStorage.getItem('sluice.save.v2'), best: sluice.save.best.time, unkeptOnSave: 'unkept' in sluice.save }));
  const orange = await strip(full.page);
  check('with `setItem` made to throw, level one cleared says `run.unkept`, and nothing was kept', bad.unkept === true && bad.saved === null, JSON.stringify(bad));
  check('and the save in the page still holds the run for this visit, with nothing of the flag in it', bad.best > 0 && bad.unkeptOnSave === false, JSON.stringify(bad));
  check('and the panel draws NOT SAVED: orange lit where it stands', orange > 40, `${orange} orange pixels`);
  if (shots) await full.page.screenshot({ path: `${shots}/not-saved-960x540.png` });
  await full.close();

  const good = await open({ mode: 'dry', title: true });
  await good.read(() => localStorage.clear());
  await clearOne(good);
  const fine = await good.read(() => ({ unkept: sluice.run.unkept ?? false, saved: !!localStorage.getItem('sluice.save.v2') }));
  const none = await strip(good.page);
  check('with a store that works, neither: no `unkept`, the record is there, and nothing orange where it would stand', fine.unkept === false && fine.saved === true && none === 0, `${JSON.stringify(fine)}; ${none} orange pixels`);
  await good.close();

  // Sluice, cleared with no climb: the last screen.
  const lx = Math.round((480 - HUD.lastW) / 2);
  const lstrip = (page) => lit(page, lx + HUD.unkeptLast.x - 2, HUD.lastY + HUD.unkeptLast.y - 2, 130, 14, ORANGE);
  const lastRun = async (tool) => {
    await tool.waitGame(0.4);
    const exit = await tool.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 3);
    await waitShell(tool, 2.2);
    await frames(tool.page);
  };
  const lastBad = await open({ mode: 'dry', level: 'seventeen' });
  await lastBad.page.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await reloaded(lastBad.page, () => lastBad.page.reload());
  await lastRun(lastBad);
  const lb = await lastBad.read(() => ({ last: !!sluice.run.last, unkept: sluice.run.unkept }));
  const lo = await lstrip(lastBad.page);
  check('the last screen, cleared with a store that cannot be written, draws NOT SAVED as well', lb.last && lb.unkept === true && lo > 40, `${JSON.stringify(lb)}; ${lo} orange pixels`);
  if (shots) await lastBad.page.screenshot({ path: `${shots}/not-saved-last-960x540.png` });
  await lastBad.close();
  const lastGood = await open({ mode: 'dry', level: 'seventeen' });
  await lastGood.read(() => localStorage.clear());
  await lastRun(lastGood);
  const lg = await lstrip(lastGood.page);
  check('and with a store that works, nothing orange where it would stand', lg === 0, `${lg} orange pixels`);
  await lastGood.close();
}

if (!dryOnly && on('liquid')) {
  const mode = gpu ? 'gpu' : 'soft';
  const tool = await open({ mode, title: true });
  console.log(`-- the device lost, with the liquid on ${gpu ? 'the GPU' : 'the CPU adapter'}${tool.gl ? `, on WebGL2 (?${tool.gl})` : ''}`);
  const said = await tool.read(() => sluice.record.recording.facts.liquid);
  check('the liquid is the one asked for, as the recording says it', said === (tool.gl ? 'gl' : mode), said);
  const { page, read } = tool;
  await read(() => localStorage.clear());
  await reloaded(page, () => page.reload());
  await seed(tool);
  const hasDevice = await read(() => typeof sluice.lose === 'function');
  check('the page gives a tool a way to lose the device', hasDevice);
  await read(() => sluice.start());
  await tool.waitGame(1);
  const t0 = await read(() => sluice.game.time);
  const began = Date.now();
  await read(() => sluice.lose());
  await up(page, 15000);
  const took = Date.now() - began;
  const m = await msgOf(page);
  const f = await faultOf(page);
  say(`the message was up ${took} ms after the device was destroyed`);
  check('`sluice.lose()` in the middle of level one shows the lost words within a second', took <= 1000 && m.text.includes(LOST), `${took} ms; ${m.text}`);
  check('and `sluice.fault.stopped.by` is lost', f.stopped?.by === 'lost' && m.fault === 'lost', JSON.stringify(f.stopped));
  check('and no frame runs after it', await stands(page, 1200));
  const rec = await read(() => sluice.record.recording);
  check('and the recording\'s run ended `fault`', rec.runs.at(-1)?.end?.by === 'fault' && rec.runs.at(-1).marks.some(([, , what]) => what === 'fault') && t0 > 0.5, JSON.stringify(rec.runs.at(-1)?.end));
  check('and RELOAD is a button of 48 pixels or more', m.button?.shown && m.button.h >= 48, JSON.stringify(m.button));
  await read(BREAK);
  await page.waitForTimeout(300);
  check('a second fault after the first changes nothing: it is still lost, with the same words', (await faultOf(page)).stopped?.by === 'lost' && (await msgOf(page)).text.includes(LOST));
  if (shots) await page.screenshot({ path: `${shots}/lost-960x540.png` });
  const mark = tool.errors.length;
  await reloaded(page, () => page.click('#msg button'));
  const after = await read(() => ({ state: sluice.shell.state, best: sluice.save.best.time, stopped: sluice.fault.stopped, hidden: document.getElementById('msg').hidden }));
  check('the button brings the title back with the save as it was', after.state === 'title' && after.best === 99 && after.stopped === null && after.hidden, JSON.stringify(after));
  await read(() => sluice.start());
  await tool.waitGame(1.5);
  const again = await read(() => ({ time: sluice.game.time, stopped: sluice.fault.stopped, state: sluice.shell.state }));
  check('and after the reload the level is played again, with no error', again.time > 1 && again.stopped === null && again.state === 'playing' && tool.errors.length === mark && (await msgOf(page)).hidden === true, `${JSON.stringify(again)}; ${tool.errors.slice(mark).join(' | ')}`);
  await read(() => sluice.lose());
  await up(page, 15000);
  await read(() => document.activeElement?.blur());
  await reloaded(page, () => page.keyboard.press('Enter'));
  check('Enter brings it back too', (await read(() => sluice.shell.state)) === 'title');
  // An error first, and the device lost after: the first fault stands.
  await read(() => sluice.start());
  await tool.waitGame(0.5);
  await read(BREAK);
  await up(page, 15000);
  await read(() => sluice.lose());
  await page.waitForTimeout(1000);
  check('an error first and the device lost after it: the first stands', (await faultOf(page)).stopped?.by === 'error' && (await msgOf(page)).text.includes('the camera broke'));
  await tool.close();
}

if (shots && only === null) {
  console.log("-- stills at a phone's 844 by 390");
  const PHONE = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
  const size = { width: 844, height: 390 };
  const phone = (more = {}) => open({ viewport: size, context: PHONE, title: true, ...more });
  {
    const tool = await phone({ mode: 'dry' });
    await tool.read(() => sluice.start());
    await tool.waitGame(0.4);
    await tool.read(BREAK);
    await up(tool.page);
    await tool.page.screenshot({ path: `${shots}/error-844x390.png` });
    await tool.page.route('**/src/shell.js', (r) => r.abort());
    await tool.page.goto(`${tool.origin}?dry&hold=5`);
    await up(tool.page, 15000);
    await tool.page.screenshot({ path: `${shots}/never-844x390.png` });
    await tool.close();
    const bad = await phone({ mode: 'dry' });
    await bad.page.addInitScript(() => {
      Storage.prototype.setItem = function () {
        throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      };
    });
    await reloaded(bad.page, () => bad.page.reload());
    await bad.read(() => sluice.start());
    await bad.waitGame(0.3);
    const exit = await bad.read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await bad.teleport(exit.x + 4, exit.y + 10);
    await bad.waitFor(() => sluice.shell.state === 'cleared', 2);
    await waitShell(bad, 1.2);
    await frames(bad.page);
    await bad.page.screenshot({ path: `${shots}/not-saved-844x390.png` });
    await bad.close();
  }
  if (!dryOnly) {
    const tool = await phone({ mode: gpu ? 'gpu' : 'soft' });
    await tool.read(() => sluice.start());
    await tool.waitGame(0.6);
    await tool.read(() => sluice.lose());
    await up(tool.page, 15000);
    await tool.page.screenshot({ path: `${shots}/lost-844x390.png` });
    await tool.close();
  }
}

console.log(`${ran - failed} of ${ran} checks held${failed ? `, ${failed} FAILED` : ''}`);
process.exit(failed ? 1 : 0);
