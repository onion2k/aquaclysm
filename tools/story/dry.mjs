// Holds the story's page (plans/story.md, part 2) in a real page, in dry mode: no liquid, no GPU, no slot on the CPU adapter. What
// tools/story.mjs holds in Node (the table, the staging, what a key means, the shell's rule) is here held in the page that shows it: the
// `#comic` canvas, the shell's `tell`, `main.js` starting a level from the title, and the record of what has been seen, by real keys and real
// touches, read through `window.sluice` (`sluice.story`, `sluice.shell`, `sluice.game`).
//
//   node tools/story/dry.mjs                 the checks, about two minutes
//   node tools/story/dry.mjs --only <name>  one section: visit, leaving, api, refused, failing, flags, phone, after, gallery or galleryphone
//   node tools/story/dry.mjs --shots <dir>   and pictures: the page at three moments, at 960 by 540, at an emulated phone's 844 by 390
//                                            (touch, twice the pixels) and in a window of 1500 by 900, and the title with its STORY plate and each of
//                                            the six paintings in the gallery at 8 s and whole, at 960 by 540 and 844 by 390
//
// A page opened here asks for the comic (`story: true`, which `open()` otherwise turns off with `?story=0` as it does the curtain), so it is
// the only tool that meets one. What it holds:
//   - fresh storage, level one started from the title: the `arrival` page opens, the shell stays on the title, `game.time` stands, `#comic` is
//     shown over the frame, is not drawn pixelated, fills the frame and is backed at the frame's size in device pixels (1920 by 1080 at most)
//   - a press inside the first 0.4 s of it does nothing; after that Enter shows it whole, and Enter again plays the level, whose clock then runs
//   - Escape leaves it at once; left alone it ends by itself at its length and the level plays
//   - the page is noted as seen under `sluice.story.v1`; started again (the menu, then start), and after a reload, there is no page
//   - R, P, O and H with it open do nothing (no settings, no help, no pause); it cannot be told over the settings or the help
//   - `sluice.tell(id)` opens a page from the title with nothing to start after it, and `sluice.skip()` leaves it
//   - `localStorage` made to throw: the page plays each visit and nothing throws
//   - the image made to fail, or to be late, or to throw while drawn: the level starts with no page and the game has not stopped; a page
//     that was not shown is not noted as seen
//   - `?story=0`: nothing plays; with motion still: the page is whole at once, stays, and waits for a press
//   - on a phone a tap on the page shows it whole and leaves it, and the SKIP plate leaves it at once, 48 CSS pixels or more
//   - a page after a level (`after`): left by NEXT or MENU it is told over the cleared screen and what was pressed goes on after it (level two's coldstore;
//     sixteen's NEXT tells seventeen's before page, summit; seventeen's last screen tells ending on MENU), never on AGAIN and never again
//   - the title's STORY plate (`gallery`, `galleryphone`): absent with nothing seen, present once a page has been, T, a click and a tap open the gallery at the first page
//     seen with the list, left and right and the arrow plates step in the table's order and stop at the ends, BACK or Escape leave it for a title that is not started;
//     the recording is marked `story`
//   - the page raised no error
//
// Waits are on the shell's clock and bounded: a wait that runs out fails the check that asked for it. Exits non-zero on a failure.
import '../steady.mjs';
import { mkdirSync } from 'node:fs';
import { open } from '../browser.mjs';
import { PAGES } from '../../src/story.js';
import { COMIC, wholeAt } from '../../src/comic.js';
import { C } from '../../src/palette.js';
import { SCREEN, SCREEN_TOUCH } from '../../src/settings-screen.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const say = (line) => console.log(`     ${line}`);

const PAGE = PAGES[0];
const PHONE = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const KEY = 'sluice.story.v1';

const frames = (tool, n = 2) =>
  tool.read(
    (n) =>
      new Promise((done) => {
        const next = () => (n-- <= 0 ? done() : requestAnimationFrame(next));
        next();
      }),
    n,
  );
// Waits on the shell's own clock, and says if it ran its seconds: a clock that stands still fails the wait at the wall's limit.
const waitShell = async (tool, seconds) => {
  const begun = Date.now();
  const until = (await tool.read(() => sluice.shell.clock)) + seconds;
  while ((await tool.read(() => sluice.shell.clock)) < until) {
    if (Date.now() - begun > seconds * 6000 + 8000) throw new Error(`the shell's clock did not go ${seconds} s`);
    await tool.page.waitForTimeout(40);
  }
};
// Waits until `fn` is true in the page, bounded by the wall; says whether it came.
const until = async (tool, fn, ms = 8000, arg) => {
  try {
    await tool.page.waitForFunction(fn, arg, { timeout: ms, polling: 40 });
    return true;
  } catch {
    return false;
  }
};
const key = async (tool, code) => {
  await tool.page.keyboard.press(code);
  await frames(tool);
};
const story = (tool) => tool.read(() => ({ ...sluice.story, shell: sluice.shell.state, time: sluice.game.time, level: sluice.level.id, settings: sluice.settings.open, help: sluice.help.open }));
const stored = (tool) => tool.read((k) => localStorage.getItem(k), KEY);
// A page on the title with the comic asked for, its image decoded (nothing waits for it that has not asked).
async function title(options = {}) {
  const tool = await open({ mode: 'dry', title: true, story: true, ...options });
  await waitShell(tool, 0.6);
  return tool;
}
const ready = (tool) => until(tool, () => sluice.story.ready.includes('arrival') || sluice.story.failed.includes('arrival'));

// The colour of the SKIP plate's top border, read from the comic's canvas at the middle of that border where the plate's target says it stands: the plate is
// in the readouts' pixels at the corner, wherever the camera is looking.
const plateEdge = (tool, touch) =>
  tool.read(
    ({ reach }) => {
      const t = sluice.story.targets.find((g) => g.on?.comic === 'skip');
      const c = document.getElementById('comic');
      if (!t) return null;
      const k = c.width / 480;
      const x = Math.floor((t.x + reach + (t.w - 2 * reach) / 2) * k);
      const y = Math.floor((t.y + reach + 0.5) * k);
      const d = c.getContext('2d').getImageData(x, y, 1, 1).data;
      return [d[0], d[1], d[2]];
    },
    { reach: (touch ? SCREEN_TOUCH : SCREEN).reach },
  );
const slate = () => {
  const n = parseInt(C.slate.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const near = (a, b) => !!a && a.every((v, i) => Math.abs(v - b[i]) <= 2);
const noErrors = (name, tool) => check(`${name}: the page raised no error`, tool.errors.length === 0, tool.errors.join(' | '));

// One page, one visit, from fresh storage: the start, the guard, whole, leave, and not again.
async function visit() {
  const tool = await title();
  try {
    check('on the title nothing plays: no comic is open, and `#comic` is hidden', !(await story(tool)).open && (await tool.read(() => document.getElementById('comic')?.hidden === true)));
    check('the page is in the table and its image is decoded before a player asks', (await ready(tool)) && (await tool.read(() => sluice.story.ready.includes('arrival'))), JSON.stringify(await tool.read(() => sluice.story)));
    await key(tool, 'Enter');
    const a = await story(tool);
    check('Enter on level one opens `arrival`, over the title, which is not started', a.open && a.id === 'arrival' && a.shell === 'title' && a.level === 'one' && a.of === PAGE.length, JSON.stringify(a));
    check('`game.time` stands while it plays', a.time === 0, String(a.time));
    const box = await tool.read(() => {
      const c = document.getElementById('comic');
      const f = document.getElementById('frame').getBoundingClientRect();
      const r = c.getBoundingClientRect();
      const top = document.elementFromPoint(f.x + f.width / 2, f.y + f.height / 2)?.id;
      return { hidden: c.hidden, shown: getComputedStyle(c).display !== 'none', rendering: getComputedStyle(c).imageRendering, r: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100), f: [f.x, f.y, f.width, f.height].map((v) => Math.round(v * 100) / 100), w: c.width, h: c.height, dpr: devicePixelRatio, top, after: c.previousElementSibling?.id, next: c.nextElementSibling?.id, parent: c.parentElement.id, body: document.body.dataset.shell };
    });
    check('`#comic` is shown, over everything, after the screen in the frame', !box.hidden && box.shown && box.top === 'comic' && box.parent === 'frame' && box.after === 'screen', JSON.stringify({ top: box.top, after: box.after, next: box.next }));
    check('it is not drawn pixelated, and fills the frame to the pixel', box.rendering !== 'pixelated' && box.rendering !== 'crisp-edges' && box.r.every((v, i) => Math.abs(v - box.f[i]) < 0.02), `${box.rendering}; ${box.r} and ${box.f}`);
    const want = [Math.min(1920, Math.round(box.f[2] * box.dpr)), Math.min(1080, Math.round(box.f[3] * box.dpr))];
    check("its backing is the frame's size in device pixels, 1920 by 1080 at most", Math.abs(box.w - want[0]) <= 1 && Math.abs(box.h - want[1]) <= 1 && box.w <= 1920 && box.h <= 1080, `${box.w} by ${box.h}, wanted ${want}`);
    const painted = await tool.read(() => {
      const c = document.getElementById('comic');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4 * 997) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      return seen.size;
    });
    check('and it is drawn on (more than the table’s two colours in it)', painted > 2, `${painted} colours sampled`);
    const edge = await plateEdge(tool, false);
    check('the SKIP plate is drawn in the corner, where its target is, whatever the camera shows', near(edge, slate()), `${edge} against ${slate()}`);
    // A press inside the guard does nothing. It is pressed straight after the first, a few milliseconds on.
    await tool.page.keyboard.press('Enter');
    const g = await story(tool);
    check(`a press inside its first ${COMIC.guard} s does nothing: the page is still open, not whole`, g.t < COMIC.guard && g.open && !g.whole && g.shell === 'title', `t ${g.t}`);
    await waitShell(tool, COMIC.guard + 0.2);
    // What the controls of play and the shell's own keys do while it is up: nothing.
    for (const code of ['KeyR', 'KeyP', 'KeyO', 'KeyH', 'KeyQ']) await key(tool, code);
    const o = await story(tool);
    check('R, P, Q, O and H with it open do nothing: no settings, no help, still on the title', o.open && !o.settings && !o.help && o.shell === 'title' && o.time === 0 && !o.whole, JSON.stringify(o));
    await key(tool, 'Enter');
    const w = await story(tool);
    check('Enter after the guard shows it whole, and it waits', w.open && w.whole && w.t >= wholeAt(PAGE, 1) && w.shell === 'title', JSON.stringify(w));
    await waitShell(tool, 1);
    check('whole, it stays while it waits', (await story(tool)).open);
    await key(tool, 'Enter');
    await until(tool, () => sluice.shell.state === 'playing');
    const p = await story(tool);
    check('Enter again plays the level, and the comic is shut', !p.open && p.shell === 'playing' && p.level === 'one' && (await tool.read(() => document.getElementById('comic').hidden)), JSON.stringify(p));
    await tool.waitGame(0.5);
    check("the game's clock runs once it plays", (await story(tool)).time > 0.3);
    check('it is noted as seen, in memory and under `sluice.story.v1`', p.seen.includes('arrival') && JSON.parse(await stored(tool)).seen.includes('arrival') && JSON.parse(await stored(tool)).v === 1, `${p.seen} ${await stored(tool)}`);
    // Started again from the menu: no page.
    await tool.read(() => (sluice.pause(), sluice.menu(), sluice.start()));
    await frames(tool);
    const again = await story(tool);
    check('started again (menu, then start) there is no page', !again.open && again.shell === 'playing', JSON.stringify(again));
    // And after a reload.
    await tool.page.reload();
    await tool.page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    await waitShell(tool, 0.6);
    await ready(tool);
    await key(tool, 'Enter');
    await until(tool, () => sluice.shell.state === 'playing');
    const re = await story(tool);
    check('after a reload it is still none: the level starts at once', !re.open && re.shell === 'playing' && re.seen.includes('arrival'), JSON.stringify(re));
    noErrors('fresh storage', tool);
  } finally {
    await tool.close();
  }
}

// What the table says plays before level one, left and run to its end without a press.
async function leaving() {
  const esc = await title();
  try {
    await ready(esc);
    await key(esc, 'Enter');
    await waitShell(esc, COMIC.guard + 0.2);
    await key(esc, 'Escape');
    await until(esc, () => sluice.shell.state === 'playing');
    const s = await story(esc);
    check('Escape leaves it at once, before it is whole, and the level plays', !s.open && s.shell === 'playing' && s.seen.includes('arrival'), JSON.stringify(s));
    noErrors('escape', esc);
  } finally {
    await esc.close();
  }
  const run = await title({ speed: 4 });
  try {
    await ready(run);
    await key(run, 'Enter');
    const t0 = await run.read(() => sluice.story.t);
    const came = await until(run, () => sluice.shell.state === 'playing', Math.ceil(PAGE.length * 2000) + 8000);
    const s = await story(run);
    check(`left to run it ends by itself (it is ${PAGE.length} s long) and the level plays`, came && !s.open && s.seen.includes('arrival') && t0 < 1, `${JSON.stringify(s)}`);
    noErrors('left to run', run);
  } finally {
    await run.close();
  }
}

// The test API and the shell's rule as the page keeps it.
async function api() {
  const t = await title();
  try {
    await ready(t);
    const said = await t.read(() => sluice.tell('arrival'));
    const a = await story(t);
    check('`sluice.tell(id)` opens a page from the title and the title stays', said === true && a.open && a.id === 'arrival' && a.shell === 'title' && a.time === 0, `${said} ${JSON.stringify(a)}`);
    await waitShell(t, COMIC.guard + 0.2);
    await key(t, 'Escape');
    const b = await story(t);
    check('left, nothing starts after it: the title stays, not started', !b.open && b.shell === 'title' && b.time === 0, JSON.stringify(b));
    check('a page not told is refused by name (`sluice.tell("nope")` says false)', (await t.read(() => sluice.tell('nope'))) === false && !(await story(t)).open);
    await t.read(() => sluice.tell('arrival'));
    await t.read(() => sluice.skip());
    check('`sluice.skip()` leaves a comic, guard or no guard', !(await story(t)).open && (await story(t)).shell === 'title');
    // Over the settings and the help it cannot be told.
    await key(t, 'KeyO');
    check('the settings are open', (await story(t)).settings);
    const over = await t.read(() => sluice.tell('arrival'));
    check('over the settings it is not told', over === false && !(await story(t)).open && (await story(t)).settings);
    await key(t, 'Escape');
    await key(t, 'KeyH');
    check('the help is open', (await story(t)).help);
    const overHelp = await t.read(() => sluice.tell('arrival'));
    check('over the help it is not told', overHelp === false && !(await story(t)).open && (await story(t)).help);
    noErrors('the test API', t);
  } finally {
    await t.close();
  }
}

// Storage that throws: the page plays each visit and nothing throws.
async function refused() {
  const t = await title();
  try {
    await t.page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('denied', 'SecurityError');
        },
      });
    });
    for (const visit of [1, 2]) {
      await t.page.reload();
      await t.page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
      await waitShell(t, 0.6);
      await ready(t);
      await key(t, 'Enter');
      const a = await story(t);
      check(`storage refused, visit ${visit}: the page plays`, a.open && a.id === 'arrival', JSON.stringify(a));
      await waitShell(t, COMIC.guard + 0.2);
      await key(t, 'Escape');
      await until(t, () => sluice.shell.state === 'playing');
      const b = await story(t);
      check(`storage refused, visit ${visit}: leaving plays the level and nothing threw`, !b.open && b.shell === 'playing', JSON.stringify(b));
      // Within the visit it is seen, in memory: menu and start gives no page.
      if (visit === 1) {
        await t.read(() => (sluice.pause(), sluice.menu(), sluice.start()));
        await frames(t);
        check('and within that visit it is not shown again', !(await story(t)).open);
      }
    }
    check('nothing was stopped or counted', (await t.read(() => sluice.fault.stopped === null && sluice.fault.count === 0)) && t.errors.length === 0, t.errors.join(' | '));
  } finally {
    await t.close();
  }
}

// The image refused, late, or a draw that throws.
async function failing() {
  const t = await title();
  try {
    await t.page.route('**/art/story/*', (r) => r.abort());
    await t.page.reload();
    await t.page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    await waitShell(t, 0.6);
    check('the image refused is said by the page (`failed`) and is not ready', await until(t, () => sluice.story.failed.includes('arrival')) && !(await t.read(() => sluice.story.ready.includes('arrival'))));
    await key(t, 'Enter');
    await until(t, () => sluice.shell.state === 'playing');
    const a = await story(t);
    check('with the image refused the level starts with no page, and the game has not stopped', !a.open && a.shell === 'playing' && (await t.read(() => sluice.fault.stopped === null)), JSON.stringify(a));
    check('and a page that was never shown is not noted as seen', !a.seen.includes('arrival') && (await stored(t)) === null, `${a.seen} ${await stored(t)}`);
    await t.page.unroute('**/art/story/*');
    // Late: held for four seconds; start is pressed at once and does not wait.
    await t.page.route('**/art/story/*', async (r) => {
      await new Promise((d) => setTimeout(d, 4000));
      await r.continue();
    });
    await t.page.reload();
    await t.page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    await waitShell(t, 0.6);
    const early = await t.read(() => sluice.story.ready.includes('arrival'));
    await key(t, 'Enter');
    await until(t, () => sluice.shell.state === 'playing');
    const b = await story(t);
    check('the image not yet decoded when start is pressed: the level starts at once with no page (it does not wait)', !early && !b.open && b.shell === 'playing' && !b.seen.includes('arrival'), JSON.stringify(b));
    await t.page.unroute('**/art/story/*');
    // A throw while drawing: drawImage on the comic's canvas made to throw.
    await t.page.reload();
    await t.page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    await waitShell(t, 0.6);
    await ready(t);
    await t.read(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...a) {
        if (this.canvas.id === 'comic') throw new Error('a comic that cannot draw');
        return draw.apply(this, a);
      };
    });
    await key(t, 'Enter');
    await until(t, () => sluice.shell.state === 'playing');
    const c = await story(t);
    const f = await t.read(() => ({ stopped: sluice.fault.stopped, count: sluice.fault.count, hidden: document.getElementById('comic').hidden }));
    check('a throw while drawing closes the comic and carries on with the level: not a fault, and counted', !c.open && c.shell === 'playing' && f.stopped === null && f.count === 1 && f.hidden, `${JSON.stringify(c)} ${JSON.stringify(f)}`);
    check('and the game goes on (its clock runs)', (await t.waitGame(0.4), (await story(t)).time > 0.2));
  } finally {
    await t.close();
  }
}

// A level won in a page (dry mode has no liquid, and the player is set down on the exit), and the cleared screen waited out until its buttons are taken.
async function win(tool) {
  await tool.read(() => {
    const exit = sluice.game.parts.find((p) => p.kind === 'exit');
    sluice.teleport(exit.x + 6, exit.y + 10);
  });
  const came = await until(tool, () => sluice.shell.state === 'cleared', 12000);
  if (came) await waitShell(tool, 1.6);
  return came;
}
const painted = (tool, id) => until(tool, (id) => sluice.story.ready.includes(id) || sluice.story.failed.includes(id), 8000, id);
const hidden = (tool) => tool.read(() => document.getElementById('comic').hidden);

// A page left by NEXT, by MENU and not by AGAIN, and never again; and a before page of the level NEXT goes on to.
async function after() {
  // Level two: coldstore is its page. NEXT tells it over the cleared screen, and level three then plays.
  const a = await title({ level: 'two' });
  try {
    await tool_start(a);
    check('level two is won, and the painting of its page was fetched as it was won', (await win(a)) && (await painted(a, 'coldstore')) && (await a.read(() => sluice.story.ready.includes('coldstore'))), JSON.stringify(await story(a)));
    const before = await story(a);
    check('the cleared screen tells nothing by itself: no page, `#comic` hidden', !before.open && before.shell === 'cleared' && (await hidden(a)));
    await key(a, 'Enter');
    const s = await story(a);
    check('NEXT (Enter) tells `coldstore` first, over the cleared screen, the level still two, what was pressed kept to carry on with', s.open && s.id === 'coldstore' && s.then === 'onward' && s.shell === 'cleared' && s.level === 'two' && !(await hidden(a)), JSON.stringify(s));
    await key(a, 'Enter');
    check('a press inside the guard does nothing: it is still up, not whole', (await story(a)).open && !(await story(a)).whole);
    await waitShell(a, COMIC.guard + 0.2);
    await key(a, 'Enter');
    check('Enter then shows it whole, and the level has not gone on', (await story(a)).whole && (await story(a)).level === 'two' && (await story(a)).shell === 'cleared');
    await key(a, 'Enter');
    await until(a, () => sluice.shell.state === 'playing');
    const g = await story(a);
    check('Enter again leaves it and carries on with NEXT: level three plays, the page is shut and seen', !g.open && g.shell === 'playing' && g.level === 'three' && g.seen.includes('coldstore') && (await hidden(a)) && JSON.parse(await stored(a)).seen.includes('coldstore'), JSON.stringify(g));
    noErrors('NEXT', a);
  } finally {
    await a.close();
  }
  // AGAIN tells nothing; MENU tells it, and goes to the title after; and then neither does.
  const b = await title({ level: 'two' });
  try {
    await tool_start(b);
    await win(b);
    await painted(b, 'coldstore');
    await key(b, 'KeyR');
    await until(b, () => sluice.shell.state === 'playing');
    const r = await story(b);
    check('AGAIN (R) tells no page: the level plays again at once, nothing seen', !r.open && r.shell === 'playing' && r.level === 'two' && r.seen.length === 0 && (await hidden(b)), JSON.stringify(r));
    await win(b);
    await key(b, 'Escape');
    const m = await story(b);
    check('MENU (Escape) tells it, with MENU to carry on with, the cleared screen still behind it', m.open && m.id === 'coldstore' && m.then === 'menu' && m.shell === 'cleared', JSON.stringify(m));
    await waitShell(b, COMIC.guard + 0.2);
    await key(b, 'Escape');
    await until(b, () => sluice.shell.state === 'title');
    const t = await story(b);
    check('leaving it carries on to the title, the level left chosen, and it is seen', !t.open && t.shell === 'title' && t.level === 'two' && t.seen.includes('coldstore'), JSON.stringify(t));
    await tool_start(b);
    await win(b);
    await key(b, 'Enter');
    await until(b, () => sluice.shell.state === 'playing');
    const n = await story(b);
    check('seen, it is not told on NEXT either: level three plays at once', !n.open && n.shell === 'playing' && n.level === 'three', JSON.stringify(n));
    noErrors('AGAIN, MENU', b);
  } finally {
    await b.close();
  }
  // Level sixteen has no after page: NEXT tells the before page of seventeen, `summit`, as it would be from the title, and then seventeen plays. The ending
  // page plays when seventeen's last screen is left by MENU.
  const c = await title({ level: 'sixteen' });
  try {
    await tool_start(c);
    check('level sixteen is won', await win(c));
    await painted(c, 'summit');
    await key(c, 'Enter');
    const s = await story(c);
    check('NEXT tells `summit`, the before page of the level it goes on to, which has no after page of its own to tell first', s.open && s.id === 'summit' && s.then === 'onward' && s.level === 'sixteen' && s.shell === 'cleared', JSON.stringify(s));
    await waitShell(c, COMIC.guard + 0.2);
    await key(c, 'Escape');
    await until(c, () => sluice.shell.state === 'playing');
    const p = await story(c);
    check('leaving it plays level seventeen (NEXT, not a title start), and it is seen', !p.open && p.shell === 'playing' && p.level === 'seventeen' && p.seen.includes('summit'), JSON.stringify(p));
    check('level seventeen is won', await win(c));
    await painted(c, 'ending');
    await key(c, 'KeyR');
    await until(c, () => sluice.shell.state === 'playing');
    check('on the last screen AGAIN tells nothing', !(await story(c)).open && (await story(c)).shell === 'playing');
    await win(c);
    await key(c, 'Escape');
    const e = await story(c);
    check('on the last screen MENU tells `ending` (not before the climb: this page has none), with MENU to carry on with', e.open && e.id === 'ending' && e.then === 'menu' && e.shell === 'cleared' && e.level === 'seventeen', JSON.stringify(e));
    await waitShell(c, COMIC.guard + 0.2);
    await key(c, 'Escape');
    await until(c, () => sluice.shell.state === 'title');
    const t = await story(c);
    check('leaving it goes to the title, and both pages are seen and in the gallery in the table\'s order', t.shell === 'title' && same(t.gallery, ['summit', 'ending']) && !t.open, JSON.stringify(t));
    noErrors('sixteen to seventeen', c);
  } finally {
    await c.close();
  }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The level chosen on the title is started as a player does, by the page's own start.
const tool_start = (tool) => tool.read(() => sluice.start());

const SEEN4 = ['ending', 'arrival', 'coldstore', 'summit'];
// A title with these pages already seen (written, in no order, to storage and the page read again), or none.
async function seeded(ids, options = {}) {
  const tool = await title(options);
  if (ids) {
    await tool.read(([k, ids]) => localStorage.setItem(k, JSON.stringify({ v: 1, seen: ids })), [KEY, ids]);
    await tool.page.reload();
    await tool.page.waitForFunction(() => window.sluice, null, { timeout: 30000 });
    await waitShell(tool, 0.6);
  }
  return tool;
}
const plates = (tool) => tool.read(() => ({ story: sluice.title.targets.find((t) => t.on?.story === 'open') ?? null, help: sluice.title.targets.find((t) => t.on?.help === 'open') ?? null, settings: sluice.title.targets.find((t) => t.on?.settings === 'open') ?? null }));
const frameBox = (tool) =>
  tool.read(() => {
    const r = document.getElementById('frame').getBoundingClientRect();
    return { x: r.x, y: r.y, k: r.width / 480 };
  });

// The title's STORY plate and the gallery behind it: absent with nothing seen, present once a page is, T and a click open it at the first page seen with the list,
// left and right step in the table's order and stop at the ends, leaving goes back to a title that is not started.
async function gallery() {
  const none = await title();
  try {
    await ready(none);
    const p = await plates(none);
    check('with nothing seen there is no STORY plate and T does nothing', p.story === null && p.help !== null && (await key(none, 'KeyT'), !(await story(none)).open) && (await story(none)).gallery.length === 0, JSON.stringify(p));
    noErrors('nothing seen', none);
  } finally {
    await none.close();
  }
  const t = await seeded(SEEN4);
  try {
    const p = await plates(t);
    const st = await story(t);
    check('the gallery is the pages seen in the table\'s order, whatever order they were kept in', same(st.gallery, ['arrival', 'coldstore', 'summit', 'ending']) && !st.open, JSON.stringify(st.gallery));
    check('with pages seen there is a STORY plate, level with HELP and beside it, its target meeting and never over the HELP target\'s', !!p.story && !!p.help && !!p.settings && p.story.y === p.help.y && p.story.h === p.help.h && p.story.x >= p.help.x + p.help.w - 0.01 && p.help.x >= p.settings.x + p.settings.w - 0.01 && p.story.x - (p.help.x + p.help.w) < 1, JSON.stringify(p));
    await key(t, 'KeyT');
    const a = await story(t);
    check('T opens the gallery at the first page seen, with the list, over the title, which is not started and keeps its level and its clock', a.open && a.id === 'arrival' && same(a.list, a.gallery) && a.index === 0 && a.then === null && a.shell === 'title' && a.level === 'one' && a.time === 0 && !(await hidden(t)), JSON.stringify(a));
    const plateBack = (await t.read(() => sluice.story.targets)).map((g) => JSON.stringify(g.on)).join(' ');
    check('it draws SKIP (BACK) and an arrow each way, and nothing else, as its targets', plateBack === '{"comic":"skip"} {"comic":{"turn":-1}} {"comic":{"turn":1}}', plateBack);
    await key(t, 'KeyT');
    check('T with it open does nothing', (await story(t)).open && (await story(t)).id === 'arrival');
    await key(t, 'ArrowRight');
    const b = await story(t);
    check('Right steps to the next page seen, its clock begun again, still the title', b.id === 'coldstore' && b.index === 1 && b.t < 0.2 && !b.whole && b.shell === 'title' && same(b.list, a.list), JSON.stringify(b));
    await waitShell(t, COMIC.guard + 0.2);
    await key(t, 'KeyD');
    await waitShell(t, COMIC.guard + 0.2);
    await key(t, 'ArrowRight');
    await waitShell(t, COMIC.guard + 0.2);
    await key(t, 'ArrowRight');
    const c = await story(t);
    check('Right again and again goes to the last and stops there', c.id === 'ending' && c.index === 3, JSON.stringify(c));
    await key(t, 'ArrowLeft');
    const l1 = (await story(t)).id;
    await waitShell(t, COMIC.guard + 0.2);
    await key(t, 'KeyA');
    check('Left steps back, A too', l1 === 'summit' && (await story(t)).id === 'coldstore', `${l1}, ${(await story(t)).id}`);
    await key(t, 'Escape');
    await frames(t);
    const d = await story(t);
    check('Escape leaves it: the title as it was, level one, not started, the clock not run', !d.open && d.shell === 'title' && d.level === 'one' && d.time === 0 && (await hidden(t)), JSON.stringify(d));
    await key(t, 'Enter');
    await until(t, () => sluice.shell.state === 'playing');
    check('and Enter then plays level one with no page: `arrival` was seen', !(await story(t)).open && (await story(t)).shell === 'playing');
    await t.waitGame(0.3);
    const marked = await t.read(() => sluice.record.recording.runs.flatMap((r) => r.marks.map((m) => m[2])));
    check('the recording was marked `story` where the gallery opened (the run began behind the title shows once it has steps)', marked.includes('story'), marked.join(',') || 'no marks');
    await key(t, 'KeyT');
    check('T in play does nothing', !(await story(t)).open && (await story(t)).shell === 'playing');
    await t.read(() => (sluice.pause(), (document.body.dataset.x = 1)));
    await key(t, 'KeyT');
    check('nor on the pause', !(await story(t)).open && (await story(t)).shell === 'paused');
    await t.read(() => sluice.menu());
    await frames(t);
    await key(t, 'KeyO');
    await key(t, 'KeyT');
    check('nor over the settings, and nor does the help open from the story\'s key', !(await story(t)).open && (await story(t)).settings === true && !(await story(t)).help);
    noErrors('the gallery by key', t);
  } finally {
    await t.close();
  }
  // A click on the plate, on an arrow plate and on BACK.
  const m = await seeded(SEEN4);
  try {
    const box = await frameBox(m);
    const click = async (on) => {
      const g = (await m.read(() => [...sluice.title.targets, ...sluice.story.targets])).find(on);
      await m.page.mouse.click(box.x + (g.x + g.w / 2) * box.k, box.y + (g.y + g.h / 2) * box.k);
      await frames(m);
    };
    await click((g) => g.on?.story === 'open');
    check('a click on the STORY plate opens the gallery at the first page', (await story(m)).open && (await story(m)).id === 'arrival' && (await story(m)).index === 0);
    await waitShell(m, COMIC.guard + 0.2);
    await click((g) => g.on?.comic?.turn === 1);
    check('a click on the arrow on turns to the next page', (await story(m)).id === 'coldstore');
    await waitShell(m, COMIC.guard + 0.2);
    await click((g) => g.on?.comic?.turn === -1);
    check('and on the arrow back turns back', (await story(m)).id === 'arrival');
    await waitShell(m, COMIC.guard + 0.2);
    await click((g) => g.on?.comic === 'skip');
    check('BACK leaves it for the title', !(await story(m)).open && (await story(m)).shell === 'title');
    noErrors('the gallery by click', m);
  } finally {
    await m.close();
  }
  // Motion still: the page is whole at once and waits; the arrows still turn.
  const still = await seeded(SEEN4, { context: { reducedMotion: 'reduce' } });
  try {
    await key(still, 'KeyT');
    check('with motion still the gallery\'s page is whole at once and stays', (await story(still)).open && (await story(still)).whole, JSON.stringify(await story(still)));
    await waitShell(still, COMIC.guard + 0.2);
    await key(still, 'ArrowRight');
    check('and turned, the next is whole at once too', (await story(still)).id === 'coldstore' && (await story(still)).whole);
    noErrors('motion still gallery', still);
  } finally {
    await still.close();
  }
}

// The gallery on a phone: the plate by thumb, the arrows and BACK by thumb, each a target of 48 CSS pixels or more and none over another.
async function galleryPhone() {
  const t = await seeded(SEEN4, { viewport: { width: 844, height: 390 }, context: PHONE });
  try {
    const box = await frameBox(t);
    const tap = async (on) => {
      const g = (await t.read(() => [...sluice.title.targets, ...sluice.story.targets])).find(on);
      await t.page.touchscreen.tap(box.x + (g.x + g.w / 2) * box.k, box.y + (g.y + g.h / 2) * box.k);
      await frames(t);
    };
    const p = await plates(t);
    check('on a phone the STORY plate is a target of 48 CSS pixels or more, beside HELP and not over it', !!p.story && p.story.w * box.k >= 48 && p.story.h * box.k >= 48 && p.story.x >= p.help.x + p.help.w - 0.01 && p.story.x + p.story.w <= 480, JSON.stringify(p.story));
    await tap((g) => g.on?.story === 'open');
    check('a tap on it opens the gallery', (await story(t)).open && (await story(t)).id === 'arrival');
    const ts = await t.read(() => sluice.story.targets);
    check('its three targets are 48 CSS pixels or more, inside the frame, and none over another', ts.length === 3 && ts.every((g) => g.w * box.k >= 48 && g.h * box.k >= 48 && g.x >= 0 && g.y >= 0 && g.x + g.w <= 480 && g.y + g.h <= 270) && ts.every((a, i) => ts.every((b, j) => i >= j || a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01)), JSON.stringify(ts));
    await waitShell(t, COMIC.guard + 0.2);
    await tap((g) => g.on?.comic?.turn === 1);
    check('a tap on the arrow on turns the page', (await story(t)).id === 'coldstore');
    await waitShell(t, COMIC.guard + 0.2);
    await tap((g) => g.on?.comic === 'skip');
    check('BACK leaves it', !(await story(t)).open && (await story(t)).shell === 'title');
    noErrors('the gallery on a phone', t);
  } finally {
    await t.close();
  }
}

// ?story=0 (the default of every other tool), and motion still.
async function flags() {
  const off = await open({ mode: 'dry', title: true });
  try {
    await waitShell(off, 0.6);
    check('with `?story=0` the page has no comic to ready', (await off.read(() => sluice.story.ready.length === 0 && sluice.story.auto === false)));
    await key(off, 'Enter');
    await until(off, () => sluice.shell.state === 'playing');
    const s = await story(off);
    check('with `?story=0` the level starts at once and nothing plays', !s.open && s.shell === 'playing' && s.seen.length === 0 && (await stored(off)) === null, JSON.stringify(s));
    check('(a tool\'s page says `story=0` unless it asks for the comic)', (await off.page.url()).includes('story=0'));
    noErrors('story=0', off);
  } finally {
    await off.close();
  }
  const still = await title({ context: { reducedMotion: 'reduce' } });
  try {
    await ready(still);
    await key(still, 'Enter');
    const a = await story(still);
    check('with motion still the page is whole at once', a.open && a.whole, JSON.stringify(a));
    await waitShell(still, PAGE.length + 2);
    check('and it waits for a press, long after it would have ended', (await story(still)).open);
    const view = await still.read(() => ({ settings: sluice.settings.motion }));
    check('(the page is still because the setting is)', view.settings === 'still');
    await key(still, 'Enter');
    await until(still, () => sluice.shell.state === 'playing');
    check('a press then plays the level', !(await story(still)).open && (await story(still)).shell === 'playing');
    noErrors('motion still', still);
  } finally {
    await still.close();
  }
}

// A phone: a tap shows it whole, a tap leaves it, and the SKIP plate leaves it at once.
async function phone() {
  const t = await title({ viewport: { width: 844, height: 390 }, context: PHONE });
  try {
    await ready(t);
    const box = await t.read(() => {
      const r = document.getElementById('frame').getBoundingClientRect();
      return { x: r.x, y: r.y, k: r.width / 480 };
    });
    const tapHud = async (x, y) => {
      await t.page.touchscreen.tap(box.x + x * box.k, box.y + y * box.k);
      await frames(t);
    };
    const level = (await t.read(() => sluice.title.targets)).find((g) => g.on?.level === 0);
    await tapHud(level.x + level.w / 2, level.y + level.h / 2);
    const a = await story(t);
    check('a tap on level one opens the page on a phone', a.open && a.id === 'arrival' && a.shell === 'title', JSON.stringify(a));
    const skip = (await t.read(() => sluice.story.targets)).find((g) => g.on?.comic === 'skip');
    check('the SKIP plate is a target of the comic, 48 CSS pixels or more each way, inside the frame', !!skip && skip.w * box.k >= 48 && skip.h * box.k >= 48 && skip.x >= 0 && skip.y >= 0 && skip.x + skip.w <= 480 && skip.y + skip.h <= 270, JSON.stringify(skip) + ` k ${box.k.toFixed(2)}`);
    const phoneEdge = await plateEdge(t, true);
    check('on a phone the SKIP plate is drawn where its target is', near(phoneEdge, slate()), `${phoneEdge} against ${slate()}`);
    await tapHud(240, 100);
    check('a tap inside the guard does nothing', (await story(t)).open && !(await story(t)).whole);
    await waitShell(t, COMIC.guard + 0.2);
    await tapHud(240, 100);
    const w = await story(t);
    check('a tap on the page then shows it whole', w.open && w.whole, JSON.stringify(w));
    await tapHud(240, 100);
    await until(t, () => sluice.shell.state === 'playing');
    check('and a tap on the whole page plays the level', !(await story(t)).open && (await story(t)).shell === 'playing');
    noErrors('a phone, tapping', t);
  } finally {
    await t.close();
  }
  const s = await title({ viewport: { width: 844, height: 390 }, context: PHONE });
  try {
    await ready(s);
    const box = await s.read(() => {
      const r = document.getElementById('frame').getBoundingClientRect();
      return { x: r.x, y: r.y, k: r.width / 480 };
    });
    const level = (await s.read(() => sluice.title.targets)).find((g) => g.on?.level === 0);
    await s.page.touchscreen.tap(box.x + (level.x + level.w / 2) * box.k, box.y + (level.y + level.h / 2) * box.k);
    await frames(s);
    await waitShell(s, COMIC.guard + 0.2);
    const skip = (await s.read(() => sluice.story.targets)).find((g) => g.on?.comic === 'skip');
    await s.page.touchscreen.tap(box.x + (skip.x + skip.w / 2) * box.k, box.y + (skip.y + skip.h / 2) * box.k);
    await until(s, () => sluice.shell.state === 'playing');
    const r = await story(s);
    check('the SKIP plate leaves it at once, before it is whole, and the level plays', !r.open && r.shell === 'playing' && r.seen.includes('arrival'), JSON.stringify(r));
    noErrors('a phone, SKIP', s);
  } finally {
    await s.close();
  }
}

// Pictures: the page at three moments in each of three sizes.
async function pictures() {
  const SIZES = [
    { name: '960x540', viewport: { width: 960, height: 540 }, context: {} },
    { name: '844x390', viewport: { width: 844, height: 390 }, context: PHONE },
    { name: '1500x900', viewport: { width: 1500, height: 900 }, context: {} },
  ];
  for (const size of SIZES) {
    const t = await title({ viewport: size.viewport, context: size.context });
    try {
      await ready(t);
      await t.read(() => sluice.tell('arrival'));
      let at = 0;
      for (const sec of [2, 8, PAGE.length - 2]) {
        const now = await t.read(() => sluice.story.t);
        await waitShell(t, Math.max(0.1, sec - now));
        at = await t.read(() => sluice.story.t);
        await t.shot(`${shots}/comic-${size.name}-${Math.round(at)}s.png`);
      }
      say(`${size.name}: stills at 2 s, 8 s and ${PAGE.length - 2} s in ${shots}`);
    } finally {
      await t.close();
    }
  }
  // The title with its STORY plate, and each of the six paintings in the gallery at 8 s and whole, at a desk and at a phone.
  for (const size of SIZES.slice(0, 2)) {
    const t = await seeded(PAGES.map((p) => p.id), { viewport: size.viewport, context: size.context });
    try {
      await waitShell(t, 0.5);
      await t.shot(`${shots}/title-story-${size.name}.png`);
      await key(t, 'KeyT');
      for (const page of PAGES) {
        await until(t, (id) => sluice.story.ready.includes(id), 8000, page.id);
        const now = await t.read(() => sluice.story.t);
        await waitShell(t, Math.max(0.1, 8 - now));
        await t.shot(`${shots}/gallery-${page.id}-8s-${size.name}.png`);
        await key(t, 'Enter');
        await frames(t, 4);
        await t.shot(`${shots}/gallery-${page.id}-whole-${size.name}.png`);
        await key(t, 'ArrowRight');
      }
      say(`${size.name}: the title with its STORY plate, and the six pages at 8 s and whole, in ${shots}`);
    } finally {
      await t.close();
    }
  }
}

const SECTIONS = [
  ['visit', 'one visit from fresh storage', visit],
  ['leaving', 'leaving it', leaving],
  ['api', 'the test API and the shell', api],
  ['refused', 'storage refused', refused],
  ['failing', 'the image refused, late, or a draw that throws', failing],
  ['flags', '?story=0 and motion still', flags],
  ['phone', 'a phone', phone],
  ['after', 'a page after a level, left by NEXT or MENU', after],
  ['gallery', 'the STORY plate and its gallery', gallery],
  ['galleryphone', 'the gallery on a phone', galleryPhone],
];
const only = arg('--only');
if (only && !SECTIONS.some(([name]) => name === only)) {
  console.log(`FAIL --only ${only}: the sections are ${SECTIONS.map(([n]) => n).join(', ')}`);
  process.exit(1);
}
for (const [name, say, run] of SECTIONS) {
  if (only && only !== name) continue;
  console.log(`-- ${say}`);
  await run();
}
if (shots) {
  console.log('-- pictures');
  await pictures();
}

if (!failed) console.log('\nthe story page holds');
else console.log(`\n${failed} FAILED`);
process.exit(failed ? 1 : 0);
