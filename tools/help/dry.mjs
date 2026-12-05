// Holds the help screen in a real page (plans/help.md, part 3), in dry mode: no liquid, no GPU, no slot on the CPU adapter. What
// tools/help.mjs holds in Node (the entries, the words, the keys, the shell) is here held in the page that draws it, by real keys and
// real clicks, read through `window.sluice` (`sluice.help`, `sluice.shell`, the targets the readouts last drew) and by the pixels of
// the readouts' canvas where a picture must be seen to change.
//
//   node tools/help/dry.mjs                   the checks, about two minutes
//   node tools/help/dry.mjs --shots <dir>     and pictures: every page, the title and the pause with their HELP plates, at 960 by 540, at an
//                                             emulated phone's 844 by 390 (touch, twice the pixels) and in a window of 1500 by 900
//   node tools/help/dry.mjs --no-cost         without the measure of what a frame of the help costs (about twenty seconds of it)
//
// What it holds:
//   - H on the title opens the help at its first page, over the title, which is not started; a click on its plate does the same; both say
//     `sluice.help` truthfully ({ open, page, pages, from }) and the body says it is open
//   - every page is come to by key (the arrows, A and D) and by a click on the arrow on, back by key and by a click on the arrow back, and the
//     arrows stop at each end
//   - on a page the words do not move (every pixel of the panel but the lessons', the same in each of eight looks 0.4 s of the shell's clock
//     apart) and each lesson does (two looks or more differ)
//   - BACK, Escape and H each leave it for the title, not started, with the level chosen, its clock and the state as they were; a click
//     beside the panel, or on a level's button under it, does nothing
//   - R, P, Q and O with it open start, restart, unpause and open nothing, and Enter and Space leave it and do no more
//   - from the pause it opens as from the title, and leaving it by BACK, Escape, H or Enter goes back to the pause, not resumed, with
//     `game.time` where it was; H in play, with no hint on offer, is nothing
//   - the page raised no error
//
// And it says what a frame of the help costs in the page: the readouts' time round a frame (the hook is the readouts' own first act, the
// next microtask its end), with the help shut over the title and open at the page that draws most (as tools/help.mjs counts the rectangles
// of each page), the mean over 300 frames each. It is said and not held to a bar: plans/help.md part 3 paints what never moves once to a
// canvas if a frame of it is over a millisecond.
//
// Waits are on the shell's clock and bounded: a wait that runs out fails the check that asked for it. It exits non-zero on a failure.
import '../steady.mjs';
import { mkdirSync } from 'node:fs';
import { open } from '../browser.mjs';
import { HELP, PAGES, drawHelp } from '../../src/help-screen.js';
import { CHAPTERS } from '../../src/pictures/guide.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : (process.argv[i + 1] ?? '');
};
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const withCost = !process.argv.includes('--no-cost');

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const say = (line) => console.log(`     ${line}`);

const PHONE = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const SIZES = [
  { name: '960x540', viewport: { width: 960, height: 540 }, context: {} },
  { name: '844x390', viewport: { width: 844, height: 390 }, context: PHONE },
  { name: '1500x900', viewport: { width: 1500, height: 900 }, context: {} },
];
const LAST = PAGES - 1;
// The look of a lesson's picture, in the readouts' pixels: where it stands in a row, how much room it is given.
const PX = Math.round((480 - HELP.w) / 2);
const lessonBox = (row) => ({ x: PX + HELP.lessonX, y: HELP.y + HELP.rowsY + row * HELP.rowH + HELP.lessonY, w: 48, h: 36 });

// What is read of the page, after a frame or two so that what a key did is drawn.
const frames = (tool, n = 2) =>
  tool.read(
    (n) =>
      new Promise((done) => {
        const next = () => (n-- <= 0 ? done() : requestAnimationFrame(next));
        next();
      }),
    n,
  );
const targets = async (tool) => (await frames(tool), tool.read(() => sluice.title.targets));
const state = (tool) =>
  tool.read(() => ({
    ...sluice.help,
    shell: sluice.shell.state,
    level: sluice.level.id,
    time: sluice.game.time,
    chosen: sluice.title.chosen,
    settings: sluice.settings.open,
    body: document.body.dataset.help ?? '',
  }));
// Waits on the shell's own clock, which runs on the game's fixed steps in every state, and says whether it ran its seconds: a clock that
// stands still fails the wait at the wall's limit and does not pass in silence.
const waitShell = async (tool, seconds) => {
  const begun = Date.now();
  const until = (await tool.read(() => sluice.shell.clock)) + seconds;
  while ((await tool.read(() => sluice.shell.clock)) < until) {
    if (Date.now() - begun > seconds * 6000 + 8000) throw new Error(`the shell's clock did not go ${seconds} s`);
    await tool.page.waitForTimeout(40);
  }
};
const frameBox = (tool) =>
  tool.read(() => {
    const r = document.getElementById('frame').getBoundingClientRect();
    return { x: r.x, y: r.y, k: r.width / 480 };
  });
// A click, or a tap on a phone, at a place in the readouts' pixels.
const pressAt = async (tool, x, y, thumb = false) => {
  const box = await frameBox(tool);
  if (thumb) await tool.page.touchscreen.tap(box.x + x * box.k, box.y + y * box.k);
  else await tool.page.mouse.click(box.x + x * box.k, box.y + y * box.k);
  await frames(tool);
};
const press = async (tool, test, thumb = false) => {
  const t = (await targets(tool)).find(test);
  if (t) await pressAt(tool, t.x + t.w / 2, t.y + t.h / 2, thumb);
  return !!t;
};
const key = async (tool, code) => {
  await tool.page.keyboard.press(code);
  await frames(tool);
};
const entry = (t) => t.on?.help === 'open';
const arrow = (name) => (t) => t.on?.help === name;

// A look at the panel: a hash of each lesson's box, and of every other pixel of the panel.
const look = (tool) =>
  tool.read(
    ({ boxes, panel }) => {
      const c = document.getElementById('hud');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const hashed = (x0, y0, x1, y1, skip) => {
        let h = 2166136261;
        for (let y = y0; y < y1; y++)
          for (let x = x0; x < x1; x++) {
            if (skip.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) continue;
            const i = (y * c.width + x) * 4;
            h = Math.imul(h ^ d[i], 16777619);
            h = Math.imul(h ^ d[i + 1], 16777619);
            h = Math.imul(h ^ d[i + 2], 16777619);
            h = Math.imul(h ^ d[i + 3], 16777619);
          }
        return h >>> 0;
      };
      return { lessons: boxes.map((b) => hashed(b.x, b.y, b.x + b.w, b.y + b.h, [])), rest: hashed(panel.x, panel.y, panel.x + panel.w, panel.y + panel.h, boxes) };
    },
    { boxes: [0, 1, 2].map(lessonBox), panel: { x: PX, y: HELP.y, w: HELP.w, h: HELP.h } },
  );

// The cost of a frame's readouts: the hook is `clearRect` on the readouts' canvas, the first thing `drawHud` does, and the end is the next
// microtask, which comes when the frame's own code has run out.
const frameCost = async (tool, n) => {
  await tool.read(() => {
    const hud = document.getElementById('hud').getContext('2d');
    const was = CanvasRenderingContext2D.prototype.clearRect;
    window.__cost = { samples: [], was };
    hud.clearRect = function (...a) {
      const t = performance.now();
      queueMicrotask(() => window.__cost.samples.push(performance.now() - t));
      return was.apply(this, a);
    };
  });
  while ((await tool.read(() => window.__cost.samples.length)) < n) await tool.page.waitForTimeout(100);
  return tool.read(() => {
    const s = window.__cost.samples.slice(5);
    delete document.getElementById('hud').getContext('2d').clearRect;
    const mean = s.reduce((a, b) => a + b, 0) / s.length;
    return { n: s.length, mean, max: Math.max(...s) };
  });
};

async function checks() {
  const tool = await open({ mode: 'dry', title: true });
  const { page, read } = tool;
  await page.waitForTimeout(300);
  let s = await state(tool);
  const plate = (await targets(tool)).find(entry);
  check('the title draws the HELP plate, and the help is shut', !!plate && s.open === false && s.page === null && s.from === null && s.pages === PAGES && s.body === '' && s.shell === 'title', JSON.stringify({ plate, s }));
  const level0 = (await targets(tool)).find((t) => t.on?.level === 0);

  // H on the title.
  await key(tool, 'KeyH');
  s = await state(tool);
  check('H on the title opens the help at its first page over the title, which is not started', s.open && s.page === 0 && s.from === 'title' && s.pages === PAGES && s.body === 'open' && s.shell === 'title' && s.level === 'one' && s.time === 0 && s.chosen === 0, JSON.stringify(s));
  const drawn = (await targets(tool)).map((t) => JSON.stringify(t.on)).join(' ');
  check('open, it draws the arrow back, the arrow on and BACK, and nothing else to press', drawn === '{"help":"backward"} {"help":"on"} {"help":"back"}', drawn);
  await key(tool, 'KeyH');
  s = await state(tool);
  check('H leaves it for the title, not started', !s.open && s.page === null && s.from === null && s.body === '' && s.shell === 'title' && s.time === 0 && s.chosen === 0, JSON.stringify(s));

  // A click on the plate.
  check('a click on the plate opens it', (await press(tool, entry)) && ((s = await state(tool)), s.open && s.page === 0 && s.from === 'title' && s.shell === 'title'), JSON.stringify(s));
  await pressAt(tool, 5, 135);
  await pressAt(tool, 240, 262);
  await pressAt(tool, level0.x + level0.w / 2, level0.y + level0.h / 2);
  s = await state(tool);
  check('with it open, a click beside the panel and one on a level button under it do nothing', s.open && s.page === 0 && s.shell === 'title' && s.level === 'one' && s.time === 0, JSON.stringify(s));
  check('a click on BACK leaves it for the title, not started', (await press(tool, arrow('back'))) && ((s = await state(tool)), !s.open && s.shell === 'title' && s.time === 0 && s.chosen === 0 && s.level === 'one'), JSON.stringify(s));

  // Every page by key, and what a page does and does not do.
  await key(tool, 'KeyH');
  const visits = [];
  for (let page = 0; page < PAGES; page++) {
    if (page > 0) await key(tool, page === 1 ? 'KeyD' : 'ArrowRight');
    s = await state(tool);
    const looks = [];
    for (let n = 0; n < 8; n++) {
      looks.push(await look(tool));
      await waitShell(tool, 0.4);
    }
    const rows = CHAPTERS[page].entries.map((e) => !!e.lesson);
    const moved = rows.map((has, i) => (has ? new Set(looks.map((l) => l.lessons[i])).size : null));
    const rest = new Set(looks.map((l) => l.rest)).size;
    visits.push({ page: s.page, say: CHAPTERS[page].say, moved, rest });
    check(`page ${page + 1} of ${PAGES} (${CHAPTERS[page].say}) by key: it says so, its words stand still and each lesson moves`, s.page === page && s.open && rest === 1 && moved.every((m, i) => (rows[i] ? m >= 2 : m === null)) && rows.filter(Boolean).length > 0, `${rest} looks of the words, each lesson in ${moved.map((m) => m ?? '-').join('/')} of 8`);
  }
  await key(tool, 'ArrowRight');
  await key(tool, 'KeyD');
  s = await state(tool);
  check('the arrow on is held at the last page', s.page === LAST && s.open, JSON.stringify(s));
  for (let page = LAST - 1; page >= 0; page--) {
    await key(tool, page === 0 ? 'KeyA' : 'ArrowLeft');
    s = await state(tool);
    if (s.page !== page) check(`back to page ${page + 1} by key`, false, JSON.stringify(s));
  }
  await key(tool, 'ArrowLeft');
  s = await state(tool);
  check('every page is come back to by key, and the arrow back is held at the first', s.page === 0 && s.open, JSON.stringify(s));

  // Every page by click.
  let turned = 0;
  for (let n = 0; n < PAGES - 1; n++) turned += (await press(tool, arrow('on'))) && (await state(tool)).page === n + 1 ? 1 : 0;
  s = await state(tool);
  check('a click on the arrow on turns every page in its turn, to the last', turned === LAST && s.page === LAST, `${turned} turns, at ${s.page}`);
  await press(tool, arrow('on'));
  check('and a click on it at the last page does nothing', (await state(tool)).page === LAST);
  turned = 0;
  for (let n = LAST; n > 0; n--) turned += (await press(tool, arrow('backward'))) && (await state(tool)).page === n - 1 ? 1 : 0;
  await press(tool, arrow('backward'));
  s = await state(tool);
  check('a click on the arrow back turns each page back to the first and is held there', turned === LAST && s.page === 0 && s.open, `${turned} turns, at ${s.page}`);

  // Leaving, by each way, and what is pressed while it is open.
  await key(tool, 'ArrowRight');
  for (const k of ['KeyR', 'KeyP', 'KeyQ', 'KeyO']) await key(tool, k);
  s = await state(tool);
  check('R, P, Q and O with it open start, restart, unpause and open nothing, and leave it where it was', s.open && s.page === 1 && s.shell === 'title' && s.level === 'one' && s.time === 0 && !s.settings, JSON.stringify(s));
  await key(tool, 'Enter');
  s = await state(tool);
  check('Enter leaves it for the title and does no more: the level is not started', !s.open && s.shell === 'title' && s.time === 0 && s.chosen === 0 && s.level === 'one', JSON.stringify(s));
  await key(tool, 'KeyH');
  await key(tool, 'Escape');
  s = await state(tool);
  check('Escape leaves it for the title, not started', !s.open && s.shell === 'title' && s.time === 0 && s.chosen === 0, JSON.stringify(s));
  await key(tool, 'KeyH');
  await key(tool, 'Space');
  s = await state(tool);
  check('Space leaves it for the title, not started', !s.open && s.shell === 'title' && s.time === 0, JSON.stringify(s));
  await key(tool, 'KeyH');
  check('opened again it is at the first page: nothing is remembered', (await state(tool)).page === 0);
  await key(tool, 'Backspace');

  // The pause.
  await key(tool, 'Enter');
  await tool.waitGame(0.5);
  await key(tool, 'Escape');
  s = await state(tool);
  check('the pause draws the HELP plate', s.shell === 'paused' && !!(await targets(tool)).find(entry), JSON.stringify(s));
  const stood = s.time;
  await key(tool, 'KeyH');
  s = await state(tool);
  check('H on the pause opens the help over it, which stays paused', s.open && s.page === 0 && s.from === 'paused' && s.shell === 'paused' && s.body === 'open', JSON.stringify(s));
  await key(tool, 'ArrowRight');
  for (const k of ['KeyR', 'KeyP', 'KeyQ', 'KeyO']) await key(tool, k);
  await waitShell(tool, 0.6);
  s = await state(tool);
  check('R, P, Q and O with it open over the pause restart, unpause, go to the menu and open nothing; the game\'s clock stands', s.open && s.page === 1 && s.shell === 'paused' && s.time === stood && !s.settings && s.level === 'one', JSON.stringify({ ...s, stood }));
  await key(tool, 'Enter');
  s = await state(tool);
  check('Enter leaves it for the pause, which is not resumed, the game\'s clock where it was', !s.open && s.shell === 'paused' && s.time === stood, JSON.stringify({ ...s, stood }));
  for (const [how, leave] of [
    ['a click on BACK', () => press(tool, arrow('back'))],
    ['Escape', () => key(tool, 'Escape')],
    ['H', () => key(tool, 'KeyH')],
  ]) {
    check(`the plate opens it over the pause for ${how}`, await press(tool, entry), '');
    await waitShell(tool, 0.3);
    await leave();
    s = await state(tool);
    check(`${how} leaves it for the pause, which is not resumed, the game's clock where it was`, !s.open && s.shell === 'paused' && s.time === stood && s.level === 'one', JSON.stringify({ ...s, stood }));
  }
  await key(tool, 'Escape');
  s = await state(tool);
  check('Escape on the pause itself goes on', s.shell === 'playing' && !s.open, JSON.stringify(s));
  await key(tool, 'KeyH');
  s = await state(tool);
  check('H in play, with no hint on offer, is nothing', s.shell === 'playing' && !s.open && s.page === null && s.body === '', JSON.stringify(s));
  check('no errors', tool.errors.length === 0, tool.errors.join(' | '));
  await tool.close();
}

// What a frame of the help costs, said and not held to a bar: in Node, with a stand-in context that only counts the rectangles it is asked for
// (the drawing's own work, without a raster), and in the page.
async function cost() {
  const counting = () => {
    let n = 0;
    return { canvas: { width: 480, height: 270 }, fillStyle: '', fillRect: () => n++, clearRect() {}, get ops() { return n; } };
  };
  const rects = CHAPTERS.map((_, page) => {
    const ctx = counting();
    drawHelp(ctx, { help: { page, from: 'title' }, clock: 0.3, touch: false, controls: null }, []);
    return ctx.ops;
  });
  const fullest = rects.indexOf(Math.max(...rects));
  const ctx = counting();
  const ui = { help: { page: fullest, from: 'title' }, clock: 0.3, touch: false, controls: null };
  for (let n = 0; n < 100; n++) drawHelp(ctx, ui, []);
  const begun = performance.now();
  for (let n = 0; n < 1000; n++) drawHelp(ctx, ui, []);
  const node = (performance.now() - begun) / 1000;
  check('the fullest page was found, and drawn a thousand times in Node', Number.isInteger(fullest) && rects[fullest] > 0, `page ${fullest + 1} of ${PAGES}, ${rects[fullest]} rectangles (the pages' ${Math.min(...rects)} to ${Math.max(...rects)})`);
  say(`in Node, a stand-in context counting rectangles: page ${fullest + 1} (${CHAPTERS[fullest].say}) ${(node * 1000).toFixed(1)} microseconds a draw, the mean of 1,000`);

  const tool = await open({ mode: 'dry', title: true });
  await tool.page.waitForTimeout(300);
  const shut = await frameCost(tool, 305);
  await tool.page.keyboard.press('KeyH');
  for (let n = 0; n < fullest; n++) await tool.page.keyboard.press('ArrowRight');
  await frames(tool);
  const shown = await tool.read(() => sluice.help.page);
  const open_ = await frameCost(tool, 305);
  await tool.close();
  check('the cost of a frame was measured in the page, shut and open at that page, over 300 frames each', shut.n >= 300 && open_.n >= 300 && shown === fullest, `${shut.n} and ${open_.n} frames, at page ${shown + 1}`);
  say(`in the page, dry mode, the readouts' time round a frame: the title shut ${shut.mean.toFixed(3)} ms (mean of ${shut.n}, longest ${shut.max.toFixed(2)}), the help open at page ${fullest + 1} ${open_.mean.toFixed(3)} ms (mean of ${open_.n}, longest ${open_.max.toFixed(2)})`);
}

// Pictures: every page, and the title and the pause with their plates, at each size.
async function pictures(dir) {
  for (const size of SIZES) {
    const thumb = size.context.hasTouch === true;
    const tool = await open({ mode: 'dry', title: true, viewport: size.viewport, context: size.context });
    const shoot = async (name) => {
      await waitShell(tool, 0.7);
      await frames(tool);
      await tool.shot(`${dir}/${name}-${size.name}.png`);
    };
    await tool.page.waitForTimeout(300);
    await shoot('title');
    check(`${size.name}: a ${thumb ? 'tap' : 'click'} on the plate opens the help`, (await press(tool, entry, thumb)) && (await state(tool)).open);
    for (let p = 0; p < PAGES; p++) {
      if (p > 0) await press(tool, arrow('on'), thumb);
      if ((await state(tool)).page !== p) check(`${size.name}: page ${p + 1} was come to`, false, JSON.stringify(await state(tool)));
      await shoot(`help-${String(p + 1).padStart(2, '0')}`);
    }
    await press(tool, arrow('back'), thumb);
    await tool.read(() => sluice.start());
    await tool.waitGame(0.5);
    await tool.read(() => sluice.pause());
    await frames(tool);
    await shoot('pause');
    check(`${size.name}: the help opens over the pause by its plate`, (await press(tool, entry, thumb)) && (await state(tool)).from === 'paused');
    await shoot('pause-help');
    check(`${size.name}: no errors`, tool.errors.length === 0, tool.errors.join(' | '));
    await tool.close();
  }
  say(`pictures in ${dir}`);
}

try {
  await checks();
  if (withCost) await cost();
  if (shots) await pictures(shots);
} catch (e) {
  check('the run came to its end', false, e.message);
}
console.log(failed ? `\n${failed} FAILED` : '\nall held');
process.exit(failed ? 1 : 0);
