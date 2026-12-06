// Holds the gamepad: a stand-in for `navigator.getGamepads` in a real page in mode `dry`, since
// Playwright has no pad. The stand-in is a pad in the standard mapping whose buttons and sticks the
// check sets, and whose rumble writes down what it was asked for.
//
//   node tools/pad.mjs        the checks, about half a minute
//
// What it checks:
//   - each button and the stick give their control: the left stick and the d-pad walk, A and the
//     right trigger are the jet, the d-pad down and the
//     stick pushed down past half way the down burn (and a walk pushed a little low does not burn);
//     X and the left trigger set a block
//   - the stick's dead middle (0.3) holds, and past it the walk is whole, not half
//   - a pad and a key held together, and either let go, leave the control held
//   - a pad taken away lets go of everything it held, and of nothing a key holds
//   - Start pauses and goes on; the title's grid is worked by the d-pad (across a column, down a row)
//     and A; the pause by A or B (on), X (restart) and Y (the menu); the cleared screen by A (next),
//     X (again) and B (the menu); the settings screen by the d-pad, A and B; and Select opens the settings
//   - LB opens the help on the title and on the pause, the d-pad turns its pages (held at the first), B leaves it for
//     the screen it came from with the game's clock where it was, and LB in play, with no hint on offer, does nothing (on offer it asks for
//     the hint: tools/hints/dry.mjs holds that with a stand-in pad, after the 60 seconds it waits for)
//   - RB on the title opens the story's gallery where T would (only once a page has been seen, and nothing in play or on the pause but RB's own note),
//     the d-pad turns its pages, B leaves it for the title
//   - the first press on a pad is the first touch, which may start the sound
//   - the pad rumbles for what a phone buzzes for, by the motion setting, and not at all with still
//
// THIS IS A STAND-IN PAD. It says nothing of how a real pad feels or of a browser's own mapping.
//
// It exits non-zero when anything fails.
import './steady.mjs';
import { open } from './browser.mjs';
import { buzzFor } from '../src/shell.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// The stand-in, put in the page before its own code runs. `__pad(i)` plugs a pad in at place i,
// `__unplug(i)` takes it away, `__press(i, b, on)` presses or lets go of button b, `__stick(i, x, y)`
// moves the left stick; each pad's rumble keeps every effect it was asked for in `effects`.
const STAND_IN = () => {
  const pads = [null, null, null, null];
  window.__pads = pads;
  window.__pad = (i = 0, rumble = true) => {
    const p = {
      index: i,
      id: 'stand-in (STANDARD GAMEPAD)',
      connected: true,
      mapping: 'standard',
      timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      vibrationActuator: rumble
        ? {
            type: 'dual-rumble',
            effects: [],
            playEffect(type, params) {
              this.effects.push({ type, ...params });
              return Promise.resolve('complete');
            },
          }
        : null,
    };
    pads[i] = p;
    return true;
  };
  window.__unplug = (i = 0) => (pads[i] = null);
  window.__press = (i, b, on, value = on ? 1 : 0) => Object.assign(pads[i].buttons[b], { pressed: on, touched: on, value });
  window.__stick = (i, x, y = 0) => (pads[i].axes = [x, y, 0, 0]);
  window.__effects = () => pads.flatMap((p) => p?.vibrationActuator?.effects ?? []);
  Object.defineProperty(Navigator.prototype, 'getGamepads', { value: () => [...pads], configurable: true });
};

// The standard mapping's buttons, by place.
const A = 0;
const B = 1;
const X = 2;
const Y = 3;
const LT = 6;
const LB = 4;
const RB = 5;
const RT = 7;
const SELECT = 8;
const START = 9;
const UP = 12;
const DOWN = 13;
const LEFT = 14;
const RIGHT = 15;

async function opened(more = {}) {
  const tool = await open({ mode: 'dry', ...more });
  await tool.page.addInitScript(STAND_IN);
  await tool.read(() => localStorage.clear());
  await tool.page.reload();
  await tool.page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
  await tool.page.waitForTimeout(300);
  return tool;
}
// Waits a few of the page's frames, so that the pad has been read.
const frames = (read, n = 3) => read((n) => new Promise((done) => {
  const next = () => (n-- <= 0 ? done() : requestAnimationFrame(next));
  next();
}), n);
const heldNames = (h) => ['left', 'right', 'jet', 'down', 'place'].filter((k) => h[k]).join('+') || 'nothing';

console.log('-- each button and the stick, in play');
{
  const tool = await opened();
  const { read, page } = tool;
  const held = async () => (await frames(read), heldNames(await read(() => sluice.held)));
  await read(() => {
    window.__unlocked = 0;
    const was = sluice.sound.unlock;
    sluice.sound.unlock = () => (window.__unlocked++, was());
    __pad(0);
  });
  check('a pad plugged in holds nothing', (await held()) === 'nothing');
  const press = (b, on, value) => read(([b, on, value]) => __press(0, b, on, value), [b, on, value]);
  const said = [];
  let unlockedAt = null;
  for (const [name, b, want] of [['A', A, 'jet'], ['the right trigger', RT, 'jet'], ['the d-pad left', LEFT, 'left'], ['the d-pad right', RIGHT, 'right'], ['the d-pad down', DOWN, 'down'], ['X', X, 'place'], ['the left trigger', LT, 'place']]) {
    await press(b, true);
    const down = await held();
    if (unlockedAt === null) unlockedAt = await read(() => window.__unlocked);
    await press(b, false);
    const up = await held();
    said.push({ name, ok: down === want && up === 'nothing', text: `${name} ${down} then ${up}` });
  }
  for (const s of said) check(`${s.name} holds its control while pressed and lets it go`, s.ok, s.text);
  check('the first press on the pad is the first touch, which may start the sound', unlockedAt === 1, `unlocked ${unlockedAt} times at the first press`);
  // A trigger read by its value alone, as some browsers give it, past half way.
  await press(RT, false, 0.8);
  const byValue = await held();
  await press(RT, false, 0.2);
  check('a trigger pressed past half way is the jet, by its value alone', byValue === 'jet' && (await held()) === 'nothing', `${byValue}`);

  const stick = (x, y = 0) => read(([x, y]) => __stick(0, x, y), [x, y]);
  const middle = [];
  for (const x of [0.29, -0.29, 0.2, 0, -0.1]) {
    await stick(x, 0.29);
    middle.push(`${x}: ${await held()}`);
  }
  check('the stick in its dead middle, up to 0.3 either way, holds nothing', middle.every((m) => m.endsWith('nothing')), middle.join('; '));
  await stick(0.31);
  const right = await held();
  const v1 = await read(async () => (await new Promise((r) => setTimeout(r, 400)), sluice.game.player.vx));
  await stick(1);
  await frames(read, 10);
  const v2 = await read(() => sluice.game.player.vx);
  check('just past the dead middle the stick walks, and at the full the walk is no faster', right === 'right' && v1 > 0 && v1 === v2, `${right}, ${v1} then ${v2}`);
  await stick(-0.6);
  const left = await held();
  await stick(0);
  check('the stick to the left walks left, and back in the middle lets go', left === 'left' && (await held()) === 'nothing', left);
  // Down past half way is the down burn; a walk pushed a little low, or down not so far, is not.
  const downs = [];
  for (const [x, y, want] of [[0, 0.45, 'nothing'], [0, 0.55, 'down'], [0, 1, 'down'], [0.7, 0.4, 'right'], [-0.7, 0.7, 'left+down'], [0, -0.9, 'nothing']]) {
    await stick(x, y);
    const h = await held();
    downs.push({ ok: h === want, text: `${x},${y}: ${h}` });
  }
  await stick(0);
  check('the stick pushed down past half way is the down burn, and a walk pushed a little low is not', downs.every((d) => d.ok) && (await held()) === 'nothing', downs.map((d) => d.text).join('; '));

  // A pad and a key together, each let go in turn, the pad read between each step.
  await press(A, true);
  const padAlone = await held();
  await page.keyboard.down('ArrowUp');
  await press(A, false);
  const keyStill = await held();
  await page.keyboard.up('ArrowUp');
  const none1 = await held();
  await page.keyboard.down('ArrowUp');
  await press(A, true);
  await frames(read);
  await page.keyboard.up('ArrowUp');
  const padStill = await held();
  await press(A, false);
  const none2 = await held();
  check('the pad let go while a key holds the jet leaves it held, and the key let go while the pad holds it too', padAlone === 'jet' && keyStill === 'jet' && none1 === 'nothing' && padStill === 'jet' && none2 === 'nothing', `${keyStill}, ${none1}, ${padStill}, ${none2}`);

  // Two pads: one let go leaves the other's.
  await read(() => __pad(1));
  await press(LEFT, true);
  await read((b) => __press(1, b, true), LEFT);
  await press(LEFT, false);
  const second = await held();
  await read((b) => __press(1, b, false), LEFT);
  check('two pads holding the walk, one let go leaves it held', second === 'left' && (await held()) === 'nothing', second);
  await read(() => __unplug(1));

  // Taken away holding things: everything it held is let go, and what a key holds is not.
  await press(LEFT, true);
  await press(A, true);
  await press(DOWN, true);
  await page.keyboard.down('KeyD');
  const before = await held();
  await read(() => __unplug(0));
  const after = await held();
  await page.keyboard.up('KeyD');
  check('a pad taken away lets go of all it held, and of nothing a key holds', before === 'left+right+jet+down' && after === 'right' && (await held()) === 'nothing', `${before}, then ${after}`);
  await read(() => __pad(0));
  check('plugged in again it holds nothing until pressed', (await held()) === 'nothing');

  // Start pauses and goes on.
  const state = () => read(() => sluice.shell.state);
  await press(START, true);
  await frames(read);
  const paused = await state();
  await press(START, false);
  await frames(read);
  const still = await state();
  await press(START, true);
  await frames(read);
  const going = await state();
  await press(START, false);
  check('Start pauses, and pressed again goes on; held, it does it once', paused === 'paused' && still === 'paused' && going === 'playing', `${paused}, ${still}, ${going}`);
  await press(A, true);
  await frames(read);
  check('in play, A is the jet and nothing to the shell', (await state()) === 'playing' && (await held()) === 'jet');
  await press(A, false);
  await press(DOWN, true);
  await frames(read);
  const burnt = await read(() => ({ burning: sluice.game.player.burning, level: sluice.level.id }));
  const downHeld = await held();
  await press(DOWN, false);
  check('in play, the d-pad down is the down burn and nothing to the shell', (await state()) === 'playing' && downHeld === 'down' && burnt.burning && burnt.level === 'one', `${downHeld}, ${JSON.stringify(burnt)}`);
  await press(RB, true);
  await frames(read);
  const rb = await read(() => ({ state: sluice.shell.state, noted: sluice.noted, marks: sluice.record.recording.runs.flatMap((r) => r.marks.map((m) => m[2])) }));
  const rbHeld = await held();
  await press(RB, false);
  await frames(read);
  await press(RB, true);
  await frames(read);
  const rbTwice = await read(() => sluice.noted.n);
  await press(RB, false);
  check('in play, RB marks a note in the recording once for a press, holds no control and does nothing else to the shell', rb.state === 'playing' && rb.noted.n === 1 && rb.marks.join() === 'pause,resume,note' && rbHeld === 'nothing' && rbTwice === 2, `${JSON.stringify(rb)}, held ${rbHeld}, then ${rbTwice}`);
  check('no errors in play', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- the screens, by pad');
{
  const tool = await opened({ title: true });
  const { read } = tool;
  await read(() => __pad(0));
  const tap = async (b) => {
    await read((b) => __press(0, b, true), b);
    await frames(read);
    await read((b) => __press(0, b, false), b);
    await frames(read);
  };
  const at = () => read(() => ({ state: sluice.shell.state, chosen: sluice.title.chosen, level: sluice.level.id, settings: sluice.settings }));
  // The title's levels are a grid two across: right is the level beside, down the one a row under.
  await tap(RIGHT);
  let s = await at();
  check('on the title, the d-pad right chooses the next level', s.chosen === 1 && s.state === 'title', JSON.stringify({ chosen: s.chosen }));
  await tap(A);
  s = await at();
  check('A on a level that is shut does not start it', s.state === 'title', s.state);
  await tap(LEFT);
  await tap(DOWN);
  s = await at();
  const down = s.chosen;
  await tap(UP);
  await read(() => __stick(0, 0.9, 0));
  await frames(read);
  await read(() => __stick(0, 0, 0));
  await frames(read);
  s = await at();
  check('the d-pad down chooses the level a row under, up the one a row over, and the stick pushed right the next, once for each push', down === 2 && s.chosen === 1, `down to ${down}, then ${s.chosen}`);
  await read(() => __stick(0, -0.9, 0));
  await frames(read);
  await read(() => __stick(0, 0, 0));
  await frames(read);
  await tap(B);
  s = await at();
  check('B on the title does nothing', s.state === 'title' && s.chosen === 0 && !s.settings.open, JSON.stringify({ state: s.state, chosen: s.chosen }));
  // The title's second section, the bonus levels, is reached from the grid's top row: up to its button, A on it switches.
  const where = () => read(() => ({ state: sluice.shell.state, section: sluice.section, focus: sluice.title.focus, chosen: sluice.title.chosen, level: sluice.level.id }));
  await tap(UP);
  s = await where();
  check('on the title, the d-pad up from the top row puts the highlight on the section button, and starts nothing', s.focus === 'section' && s.state === 'title' && s.section === 'main' && s.chosen === 0, JSON.stringify(s));
  await tap(RIGHT);
  await tap(B);
  s = await where();
  check('the d-pad beside it and B do nothing', s.focus === 'section' && s.state === 'title' && s.section === 'main');
  await tap(A);
  s = await where();
  check('A on it shows the bonus levels, a level of them behind the title, and does not start it', s.section === 'bonus' && s.state === 'title' && s.level !== 'one' && s.focus === 'section', JSON.stringify(s));
  await tap(A);
  s = await where();
  check('A on it again goes back to the main run', s.section === 'main' && s.state === 'title' && s.level === 'one', JSON.stringify(s));
  await tap(DOWN);
  s = await where();
  check('the d-pad down from it goes back to the grid, the level chosen where it was', s.focus === 'grid' && s.chosen === 0 && s.state === 'title');
  await tap(SELECT);
  s = await at();
  check('Select on the title opens the settings', s.settings.open && s.settings.from === 'title');
  await tap(DOWN);
  await tap(RIGHT);
  s = await at();
  check('on the settings, the d-pad chooses a line and moves its choice on', s.settings.line === 1 && s.settings.picture === 'low', JSON.stringify(s.settings));
  await tap(LEFT);
  await tap(DOWN);
  await tap(A);
  s = await at();
  check('A moves a choice on as Enter does', s.settings.picture === 'auto' && s.settings.sound === 'off', JSON.stringify(s.settings));
  await tap(A);
  await tap(B);
  s = await at();
  check('B goes back to the title, which is not started', !s.settings.open && s.state === 'title' && s.settings.sound === 'on');
  // The help: LB opens it where H would, the d-pad turns its pages, B leaves it.
  const help = () => read(() => ({ ...sluice.help, state: sluice.shell.state, chosen: sluice.title.chosen, time: sluice.game.time, asked: sluice.hint?.asked ?? false, held: ['left', 'right', 'jet', 'down', 'place'].filter((k) => sluice.held[k]).join('+') || 'nothing' }));
  await tap(LB);
  let h = await help();
  check('LB on the title opens the help at its first page, over the title, and starts nothing', h.open && h.page === 0 && h.from === 'title' && h.state === 'title', JSON.stringify(h));
  await tap(LEFT);
  h = await help();
  check('the d-pad left on the first page is held there', h.open && h.page === 0, JSON.stringify(h));
  await tap(RIGHT);
  await tap(RIGHT);
  h = await help();
  check('the d-pad right turns the page on, once for a press', h.open && h.page === 2, JSON.stringify(h));
  await tap(LEFT);
  h = await help();
  check('the d-pad left turns it back', h.open && h.page === 1, JSON.stringify(h));
  await tap(A);
  await tap(DOWN);
  h = await help();
  check('A and the d-pad down do nothing on it: it is not started, the chosen level is where it was', h.open && h.page === 1 && h.state === 'title' && h.chosen === 0, JSON.stringify(h));
  await tap(B);
  h = await help();
  check('B leaves it for the title, which is not started', !h.open && h.page === null && h.state === 'title' && h.chosen === 0, JSON.stringify(h));
  await tap(LB);
  await tap(LB);
  h = await help();
  check('LB while it is open goes back as B does', !h.open && h.state === 'title', JSON.stringify(h));
  await tap(A);
  s = await at();
  check('A on an open level starts it', s.state === 'playing' && s.level === 'one', JSON.stringify({ state: s.state, level: s.level }));
  await tap(START);
  await tap(SELECT);
  s = await at();
  check('Select on the pause opens the settings over it', s.settings.open && s.settings.from === 'paused' && s.state === 'paused');
  await tap(START);
  s = await at();
  check('Start on the settings goes back to the pause', !s.settings.open && s.state === 'paused');
  await tap(B);
  s = await at();
  check('B on the pause goes on', s.state === 'playing');
  await tool.waitGame(0.6);
  await tap(LB);
  h = await help();
  check('LB in play, with no hint on offer, does nothing: no help, no hint asked, still playing, nothing held', !h.open && h.state === 'playing' && h.held === 'nothing' && h.asked === false, JSON.stringify(h));
  await tap(START);
  const stoodAt = (await help()).time;
  await tap(LB);
  h = await help();
  check('LB on the pause opens the help over it, the game still paused', h.open && h.page === 0 && h.from === 'paused' && h.state === 'paused', JSON.stringify(h));
  await tap(RIGHT);
  await tap(START);
  h = await help();
  check("Start leaves it for the pause, which is not resumed, the game's clock where it was", !h.open && h.state === 'paused' && h.time === stoodAt, `${JSON.stringify(h)} from ${stoodAt}`);
  await tap(LB);
  await tap(B);
  h = await help();
  check('B leaves it for the pause, which is not resumed', !h.open && h.state === 'paused' && h.time === stoodAt, JSON.stringify(h));
  await tap(B);
  s = await at();
  check('and B on the pause goes on', s.state === 'playing');
  await tool.waitGame(0.6);
  await tap(START);
  await tap(X);
  s = await at();
  check('X on the pause starts the level again', s.state === 'playing' && s.level === 'one' && (await read(() => sluice.game.time)) < 0.5, JSON.stringify({ state: s.state, level: s.level }));
  await tool.waitGame(0.6);
  await tap(START);
  await tap(Y);
  s = await at();
  check('Y on the pause goes back to the menu, the level left chosen and reset', s.state === 'title' && s.chosen === 0 && s.level === 'one' && (await read(() => sluice.game.time)) === 0, JSON.stringify({ state: s.state, chosen: s.chosen }));
  await tap(A);
  s = await at();
  check('and A plays it from there', s.state === 'playing' && s.level === 'one');

  // The cleared screen: A goes on to the next level; cleared again, X plays it again, and cleared
  // once more, B goes back to the menu.
  const stood = () =>
    read(async () => {
      while (sluice.shell.since < 1.6) await new Promise((r) => setTimeout(r, 50));
    });
  const clear = async () => {
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 3);
  };
  await clear();
  await tap(A);
  s = await at();
  check('A on the cleared screen does nothing until it has stood', s.state === 'cleared', s.state);
  await read(async () => {
    while (sluice.shell.since < 1.6) await new Promise((r) => setTimeout(r, 50));
  });
  await tap(A);
  s = await at();
  check('then A goes on to the next level', s.state === 'playing' && s.level === 'two', JSON.stringify({ state: s.state, level: s.level }));
  await clear();
  await stood();
  await tap(X);
  s = await at();
  check('X on the cleared screen goes back to the start of the level', s.state === 'playing' && s.level === 'two' && (await read(() => sluice.game.time)) < 0.5, JSON.stringify({ state: s.state, level: s.level }));
  await tool.waitGame(0.3);
  await clear();
  await stood();
  await tap(B);
  s = await at();
  check('B on the cleared screen goes back to the menu, the level left chosen and reset', s.state === 'title' && s.level === 'two' && s.chosen === 1 && (await read(() => sluice.game.time)) === 0, JSON.stringify({ state: s.state, level: s.level, chosen: s.chosen }));
  check('no errors on the screens', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log("-- the curtain, by pad: nothing before the hold, then A skips");
{
  const tool = await opened({ level: 'seventeen', curtain: true });
  const { read } = tool;
  await read(() => __pad(0));
  const tap = async (b) => {
    await read((b) => __press(0, b, true), b);
    await frames(read);
    await read((b) => __press(0, b, false), b);
    await frames(read);
  };
  await tool.waitGame(0.3);
  const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
  await tool.teleport(exit.x + 4, exit.y + 10);
  await tool.waitFor(() => sluice.shell.state === 'curtain', 3);
  await tap(A);
  await tap(B);
  await tap(START);
  let s = await read(() => ({ state: sluice.shell.state, since: sluice.shell.since }));
  check('in the curtain A, B and Start do nothing before the hold has gone', s.state === 'curtain' && s.since < 1.4, JSON.stringify(s));
  await read(async () => {
    while (sluice.shell.since < 1.6) await new Promise((r) => setTimeout(r, 50));
  });
  await tap(A);
  s = await read(() => ({ state: sluice.shell.state, last: !!sluice.run.last, curtain: sluice.curtain }));
  check('then A skips it, to the last screen', s.state === 'cleared' && s.last && s.curtain?.t === s.curtain?.of, JSON.stringify(s));
  check('no errors in the curtain by pad', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- the story, by pad');
{
  const tool = await opened({ title: true });
  const { read } = tool;
  await read(() => __pad(0));
  const tap = async (b) => {
    await read((b) => __press(0, b, true), b);
    await frames(read);
    await read((b) => __press(0, b, false), b);
    await frames(read);
  };
  const story = () => read(() => ({ ...sluice.story, state: sluice.shell.state, level: sluice.level.id, time: sluice.game.time, help: sluice.help.open, settings: sluice.settings.open }));
  await tap(RB);
  let s = await story();
  check('with no page seen RB on the title does nothing', !s.open && s.state === 'title' && s.gallery.length === 0, JSON.stringify({ open: s.open, state: s.state }));
  await read(() => localStorage.setItem('sluice.story.v1', JSON.stringify({ v: 1, seen: ['summit', 'arrival', 'coldstore'] })));
  await tool.page.reload();
  await tool.page.waitForFunction(() => window.sluice, null, { timeout: 60000 });
  await read(() => __pad(0));
  await tool.page.waitForTimeout(500);
  await tap(RB);
  s = await story();
  check('with pages seen RB on the title opens the gallery at the first page seen, over the title, which is not started', s.open && s.id === 'arrival' && s.index === 0 && s.list.length === 3 && s.state === 'title' && s.level === 'one' && s.time === 0, JSON.stringify({ id: s.id, index: s.index, list: s.list, state: s.state }));
  await tap(RB);
  await tap(LB);
  await tap(SELECT);
  await tap(START);
  s = await story();
  check('RB, LB, Select and Start do nothing while it is open: no help, no settings, not started', s.open && s.id === 'arrival' && !s.help && !s.settings && s.state === 'title');
  await tap(LEFT);
  s = await story();
  check('the d-pad left on the first page is held there', s.id === 'arrival' && s.index === 0);
  await tap(RIGHT);
  s = await story();
  check('the d-pad right steps to the next page seen, in the table\'s order', s.id === 'coldstore' && s.index === 1, s.id);
  await tap(RIGHT);
  await tap(RIGHT);
  s = await story();
  check('and stops at the last', s.id === 'summit' && s.index === 2, s.id);
  await tap(LEFT);
  s = await story();
  check('the d-pad left steps back', s.id === 'coldstore', s.id);
  await tap(B);
  s = await story();
  check('B leaves it for the title, which is not started, its level and clock as they were', !s.open && s.state === 'title' && s.level === 'one' && s.time === 0, JSON.stringify({ open: s.open, state: s.state }));
  await tap(RB);
  await tap(A);
  s = await story();
  check('A in the gallery shows the page whole and does not start the level', s.state === 'title' && s.open, JSON.stringify({ open: s.open, state: s.state }));
  await tap(B);
  await tap(A);
  s = await story();
  check('A then plays level one with no page: `arrival` was seen', s.state === 'playing' && !s.open && s.level === 'one', s.state);
  await tap(RB);
  s = await story();
  check('RB in play marks a note and opens no page', s.state === 'playing' && !s.open);
  check('no errors', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

console.log('-- the rumble');
{
  const win = buzzFor({ type: 'win' });
  const runWin = async (motion, rumble = true) => {
    const tool = await opened();
    const { read } = tool;
    if (motion) {
      await read((m) => localStorage.setItem('sluice.settings.v1', JSON.stringify({ v: 1, motion: m, picture: 'auto', sound: 'on' })), motion);
      await tool.page.reload();
      await tool.page.waitForFunction(() => window.sluice);
    }
    await read((r) => __pad(0, r), rumble);
    await frames(read);
    const exit = await read(() => sluice.game.parts.find((p) => p.kind === 'exit'));
    await tool.teleport(exit.x + 4, exit.y + 10);
    await tool.waitFor(() => sluice.shell.state === 'cleared', 3);
    await tool.page.waitForTimeout(Math.max(...win) * 3 + 300);
    const effects = await read(() => __effects());
    const errors = tool.errors.join(' | ');
    await tool.close();
    return { effects, errors };
  };
  const full = await runWin(null);
  const ons = win.filter((_, i) => i % 2 === 0);
  check('the win rumbles as a phone buzzes for it: one effect for each buzz, as long', full.effects.length === ons.length && full.effects.every((e, i) => e.type === 'dual-rumble' && e.duration === ons[i] && e.strongMagnitude > 0 && e.weakMagnitude > 0), JSON.stringify(full.effects));
  const less = await runWin('less');
  check('with less motion it rumbles at half the strength', less.effects.length === ons.length && less.effects.every((e, i) => e.strongMagnitude === full.effects[i].strongMagnitude / 2 && e.weakMagnitude === full.effects[i].weakMagnitude / 2), JSON.stringify(less.effects[0]));
  const still = await runWin('still');
  check('with motion still it does not rumble at all', still.effects.length === 0, JSON.stringify(still.effects));
  const none = await runWin(null, false);
  check('a pad that cannot rumble is not asked to, and nothing breaks', none.errors === '' && full.errors === '' && less.errors === '' && still.errors === '', [none.errors, full.errors].join(' | '));
  // A walk buzzes for nothing, so nothing rumbles for it.
  check('what does not buzz does not rumble', buzzFor({ type: 'jetOn' }) === null);
}

console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
