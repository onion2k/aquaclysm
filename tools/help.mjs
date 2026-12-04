// Holds the help screen (plans/help.md, part 1), in Node, with no page and no GPU: that every kind of part is
// explained or said to be silent, that every lesson an entry names draws (every move, whole pixels, no larger
// than the walls' largest picture), that every line of the words fits the screen and can be lettered, that no
// chapter has more than three entries and each layout holds its rows above its foot and inside the screen, what
// a key, a pad's button and a touch mean while it is open, how the shell opens and leaves it, and every page
// drawn on a recording canvas by keys, pad and thumbs: its plates, its three targets and nothing else, every
// colour the palette's.
//
//   node tools/help.mjs               the checks, a few seconds, Node alone
//
// It exits non-zero when anything fails, and a check that found nothing to check fails.
import './steady.mjs';
import * as KINDS from '../src/parts/index.js';
import { CHAPTERS, SILENT, drawLesson } from '../src/pictures/guide.js';
import { PICTURES, WAYS, PICTURE } from '../src/pictures/mural.js';
import { HELP, HELP_TOUCH, openHelp, helpKey, helpPad, helpTouch, drawHelp, drawHelpEntry } from '../src/help-screen.js';
import { controlsShown } from '../src/settings-screen.js';
import { KEYS, KEPT } from '../src/settings.js';
import { createShell } from '../src/shell.js';
import { canSay, textWidth } from '../src/font.js';
import { C, LIQUID } from '../src/palette.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A canvas that writes nothing and notes every rectangle filled, in what colour.
function recorder(w = 480, h = 270) {
  let style = '';
  const ops = [];
  return {
    canvas: { width: w, height: h },
    ops,
    get fillStyle() {
      return style;
    },
    set fillStyle(v) {
      style = v;
    },
    fillRect(x, y, rw, rh) {
      ops.push({ x, y, w: rw, h: rh, style });
    },
    clearRect() {},
  };
}
const entries = CHAPTERS.flatMap((c, ci) => c.entries.map((e, ei) => ({ ...e, chapter: ci, at: `${c.say} / ${e.say}`, index: ei })));
const SHOWS = ['keys', 'pad', 'thumbs'];
// A way of the words as a list of lines, or the three ways of it.
const waysOf = (e) => (Array.isArray(e.words) ? { all: e.words } : e.words);
const shown = (show) => controlsShown(show === 'thumbs' ? 'touch' : show, KEYS);

console.log('-- every kind of part is explained, or said to be silent');
{
  const kinds = Object.keys(KINDS);
  const covered = new Set(entries.flatMap((e) => e.covers ?? []));
  const silent = new Set(Object.keys(SILENT));
  const neither = kinds.filter((k) => !covered.has(k) && !silent.has(k));
  const both = kinds.filter((k) => covered.has(k) && silent.has(k));
  const strange = [...covered, ...silent].filter((k) => !kinds.includes(k));
  const why = Object.entries(SILENT).filter(([, w]) => typeof w !== 'string' || w.length < 8).map(([k]) => k);
  check('there are kinds to hold the guide to', kinds.length >= 25, `${kinds.length} kinds`);
  check('every kind is in an entry\'s covers or in SILENT', neither.length === 0, neither.join(', ') || `${kinds.length} kinds, ${covered.size} covered, ${silent.size} silent`);
  check('and in no more than one of the two', both.length === 0, both.join(', '));
  check('and nothing is covered or silent that is no kind', strange.length === 0, strange.join(', '));
  check('each silent kind says why', why.length === 0, why.join(', '));
}

console.log('-- every lesson draws');
{
  const named = [...new Set(entries.map((e) => e.lesson).filter((l) => l !== null))];
  const rate = PICTURE.muralRate;
  const bad = [];
  let drawn = 0;
  let biggest = { w: 0, h: 0 };
  for (const name of named) {
    const ways = WAYS[name];
    if (!ways && !PICTURES[name]) bad.push(`${name}: no such picture`);
    for (const show of ways ? SHOWS : [null]) {
      const controls = show ? shown(show) : shown('keys');
      const pic = PICTURES[ways ? ways[show] : name];
      if (!pic) continue;
      for (let m = 0; m < pic.moves; m++) {
        const ctx = recorder();
        const got = drawLesson(ctx, name, 12, 9, (m + 0.5) / rate, controls, show === 'thumbs');
        drawn++;
        if (!got) {
          bad.push(`${name} ${show ?? ''} move ${m}: drew nothing`);
          continue;
        }
        biggest = { w: Math.max(biggest.w, got.w), h: Math.max(biggest.h, got.h) };
        if (!ctx.ops.length) bad.push(`${name} ${show ?? ''} move ${m}: no rectangle`);
        if (got.w > 48 || got.h > 34) bad.push(`${name}: ${got.w} by ${got.h}`);
        if (got.w !== pic.w || got.h !== pic.h) bad.push(`${name}: gave back ${got.w} by ${got.h}, not its picture's ${pic.w} by ${pic.h}`);
        const odd = ctx.ops.find((o) => ![o.x, o.y, o.w, o.h].every(Number.isInteger));
        if (odd) bad.push(`${name} ${show ?? ''} move ${m}: a rectangle at ${odd.x}, ${odd.y}, ${odd.w} by ${odd.h}`);
        const out = ctx.ops.find((o) => o.x < 12 || o.y < 9 || o.x + o.w > 12 + pic.w + 1 || o.y + o.h > 9 + pic.h + 1);
        if (out) bad.push(`${name} ${show ?? ''} move ${m}: a rectangle outside its plaque at ${out.x}, ${out.y}, ${out.w} by ${out.h}`);
      }
    }
  }
  const without = entries.filter((e) => e.lesson === null && e.say !== 'STUCK?').map((e) => e.say);
  const missing = named.filter((l) => !WAYS[l] && !PICTURES[l]);
  check('every entry but STUCK? has a lesson, and every lesson named exists', without.length === 0 && missing.length === 0 && entries.find((e) => e.say === 'STUCK?')?.lesson === null, `${without.length} without: ${without.join(', ') || 'none'}; missing: ${missing.join(', ') || 'none'}`);
  check('there are lessons to draw', named.length >= 10 && drawn >= 40, `${named.length} lessons, ${drawn} moves drawn`);
  check('each draws in every move, at whole pixels, inside its plaque and no larger than 48 by 34', bad.length === 0, bad.slice(0, 4).join('; ') || `the largest ${biggest.w} by ${biggest.h}`);
  check('a lesson that is none gives back nothing', drawLesson(recorder(), 'nothing-of-the-kind', 0, 0, 0, shown('keys'), false) === null);
  const a = recorder();
  const b = recorder();
  drawLesson(a, 'controls', 4, 4, 0.1, shown('keys'), false);
  drawLesson(b, 'controls', 4, 4, 0.1, shown('keys'), false);
  const c = recorder();
  drawLesson(c, 'controls', 4, 4, 0.1 + 1 / rate, shown('keys'), false);
  check('a lesson is moved by the clock it is handed: the same clock is the same picture, a move on is another', same(a.ops, b.ops) && !same(a.ops, c.ops));
}

console.log('-- the words');
{
  const lines = [];
  const bad = [];
  for (const e of entries) {
    if (typeof e.say !== 'string' || !e.say || !canSay(e.say) || e.say.length > 24) bad.push(`${e.at}: its name`);
    const ways = waysOf(e);
    if (!Array.isArray(e.words)) {
      if (!same(Object.keys(e.words).sort(), [...SHOWS].sort())) bad.push(`${e.at}: words by ${Object.keys(e.words)}`);
    }
    for (const [way, list] of Object.entries(ways)) {
      if (!Array.isArray(list) || list.length < 1 || list.length > 4) bad.push(`${e.at} ${way}: ${list?.length} lines`);
      for (const line of list ?? []) {
        lines.push(line);
        if (typeof line !== 'string') bad.push(`${e.at} ${way}: a line that is no string`);
        else if (line.length > 72) bad.push(`${e.at} ${way}: ${line.length} characters: ${line.slice(0, 30)}`);
        else if (!canSay(line)) bad.push(`${e.at} ${way}: "${line}" has a letter the font has not`);
      }
    }
  }
  for (const c of CHAPTERS) if (typeof c.say !== 'string' || !canSay(c.say)) bad.push(`chapter ${c.say}`);
  check('there are words to hold', lines.length >= 50 && entries.length >= 30, `${lines.length} lines in ${entries.length} entries of ${CHAPTERS.length} chapters`);
  check('every line of every way is 72 characters or fewer and is lettered by the font, and no entry has more than four', bad.length === 0, bad.slice(0, 4).join('; ') || `the longest is ${Math.max(...lines.map((l) => l.length))} characters`);
  check('what the font cannot say is refused', !canSay('Lower case') && !canSay('A;B') && !canSay('(A)') && canSay("A B 1 . ! : - / + , ' ? %"));
}

console.log('-- the layouts');
{
  const bad = [];
  const most = Math.max(...CHAPTERS.map((c) => c.entries.length));
  const rows = HELP.rows;
  for (const [name, L] of [['desk', HELP], ['thumb', HELP_TOUCH]]) {
    const rowsEnd = L.y + L.rowsY + L.rows * L.rowH;
    const foot = L.y + L.h - L.footBottom - L.plateH;
    if (rowsEnd > foot) bad.push(`${name}: rows end at ${rowsEnd}, the foot begins at ${foot}`);
    if (L.y + L.h > 270 || L.y < 0) bad.push(`${name}: the panel is from ${L.y} to ${L.y + L.h}`);
    if (L.wordsY + 4 * L.lineH - 3 > L.rowH) bad.push(`${name}: four lines of words end at ${L.wordsY + 4 * L.lineH - 3} of a row of ${L.rowH}`);
    if (L.textX + textWidth('X'.repeat(72)) > L.w - 6) bad.push(`${name}: 72 characters from ${L.textX} pass the panel's ${L.w}`);
    if (L.lessonX + 48 + 2 > L.textX) bad.push(`${name}: a lesson of 48 reaches ${L.lessonX + 48 + 2} where the words begin at ${L.textX}`);
    if (L.lessonY + 34 + 1 > L.rowH) bad.push(`${name}: a lesson of 34 from ${L.lessonY} passes the row's ${L.rowH}`);
    if (L.w > 480) bad.push(`${name}: ${L.w} wide`);
  }
  check('no chapter has more than three entries, and a layout has a row for each', most <= 3 && rows >= most, `${CHAPTERS.length} chapters, the most ${most}, ${rows} rows`);
  check('on each layout the rows end above the foot and the panel ends inside 270', bad.length === 0, bad.join('; ') || `desk to ${HELP.y + HELP.h}, thumb to ${HELP_TOUCH.y + HELP_TOUCH.h}`);
}

console.log('-- what a key, a pad button and a touch mean');
{
  const last = CHAPTERS.length - 1;
  const at = (page) => ({ ...openHelp('title'), page });
  check('opening gives the first page, from where it was opened', same(openHelp('title'), { from: 'title', page: 0 }) && same(openHelp('paused'), { from: 'paused', page: 0 }));
  check('right and D turn on, left and A turn back', same(helpKey(at(3), 'ArrowRight'), { help: { page: 4 } }) && same(helpKey(at(3), 'KeyD'), { help: { page: 4 } }) && same(helpKey(at(3), 'ArrowLeft'), { help: { page: 2 } }) && same(helpKey(at(3), 'KeyA'), { help: { page: 2 } }));
  check('held at the first page and at the last', helpKey(at(0), 'ArrowLeft') === null && helpKey(at(0), 'KeyA') === null && helpKey(at(last), 'ArrowRight') === null && helpKey(at(last), 'KeyD') === null && same(helpKey(at(0), 'ArrowRight'), { help: { page: 1 } }) && same(helpKey(at(last), 'ArrowLeft'), { help: { page: last - 1 } }));
  check('Escape, Backspace, H, Enter and Space go back; M and F are what they are everywhere', ['Escape', 'Backspace', 'KeyH', 'Enter', 'NumpadEnter', 'Space'].every((k) => helpKey(at(2), k) === 'back') && helpKey(at(2), 'KeyM') === 'mute' && helpKey(at(2), 'KeyF') === 'fullscreen');
  check('no other key means anything', ['KeyR', 'KeyP', 'KeyQ', 'KeyO', 'KeyN', 'KeyB', 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'Tab', 'ShiftLeft', 'Backquote', 'KeyX'].every((k) => helpKey(at(2), k) === null));
  check("a pad's d-pad turns, held at both ends; B, Start and LB go back", same(helpPad(at(3), 'right'), { help: { page: 4 } }) && same(helpPad(at(3), 'left'), { help: { page: 2 } }) && helpPad(at(0), 'left') === null && helpPad(at(last), 'right') === null && ['b', 'start', 'lb'].every((b) => helpPad(at(1), b) === 'back'));
  check('no other button means anything', ['a', 'x', 'y', 'rb', 'select', 'up', 'down'].every((b) => helpPad(at(1), b) === null));
  check('a touch on the arrows turns, held at both ends, and on BACK goes back', same(helpTouch(at(3), { help: 'on' }), { help: { page: 4 } }) && same(helpTouch(at(3), { help: 'backward' }), { help: { page: 2 } }) && helpTouch(at(0), { help: 'backward' }) === null && helpTouch(at(last), { help: 'on' }) === null && helpTouch(at(3), { help: 'back' }) === 'back');
  check('the sound and fullscreen are as everywhere, and a touch on nothing, or on what is behind it, is nothing', helpTouch(at(2), 'mute') === 'mute' && helpTouch(at(2), 'full') === 'fullscreen' && ['screen', 'restart', 'pause', 'resume', 'menu', null, 7, { level: 1 }, { settings: 'open' }, { help: 'open' }, { help: 'sideways' }, { help: { page: 3 } }].every((on) => helpTouch(at(2), on) === null));
  check('a page out of range is held to the pages', same(helpKey({ page: 99 }, 'ArrowLeft'), { help: { page: last - 1 } }) && helpKey({ page: -4 }, 'ArrowLeft') === null && helpKey({ page: 'x' }, 'ArrowLeft') === null);
}

console.log('-- the shell');
{
  const s = createShell('title', 3, 1);
  check('H on the title asks for the help, so does the pad\'s LB and a touch on its entry', s.key('KeyH') === 'help' && s.pad('lb') === 'help' && s.touch({ help: 'open' }) === 'help');
  check('opened, it is over the title, which stays the title with its level chosen', s.guide() && s.state === 'title' && s.help?.from === 'title' && s.help.page === 0 && s.chosen === 1 && !s.guide());
  check('the settings cannot open over it', s.key('KeyO') === null && s.pad('select') === null && !s.screen() && s.settings === null && s.touch({ settings: 'open' }) === null);
  check('while it is open no key starts, restarts or pauses, and no touch on what is behind it goes through', ['Space', 'Enter', 'KeyQ', 'KeyR', 'KeyP', 'KeyN', 'ArrowDown', 'ArrowUp', 'KeyS'].every((k) => !['start', 'restart', 'pause', 'resume', 'menu', 'onward', 'again', 'help', 'settings'].includes(s.key(k)) && s.key(k)?.choose === undefined) && s.touch({ level: 1 }) === null && s.touch('restart') === null && s.touch({ page: 1 }) === null && s.touch({ section: true }) === null && s.pad('a') === null && s.pad('start') === 'back');
  check('Escape and H go back, and a page turned stays turned', s.key('Escape') === 'back' && s.key('KeyH') === 'back' && same(s.key('ArrowRight'), { help: { page: 1 } }) && (Object.assign(s.help, { page: 1 }), same(s.key('ArrowRight'), { help: { page: 2 } })));
  check('left it, the title is as it was: the same level chosen, the keys the title\'s', s.unguide() && s.help === null && s.state === 'title' && s.chosen === 1 && s.key('Space') === 'start' && s.key('KeyH') === 'help' && !s.unguide());
  const o = createShell('title', 3, 1);
  o.screen();
  check('and the help does not open over the settings', o.key('KeyH') === null && o.pad('lb') === null && o.touch({ help: 'open' }) === null && !o.guide() && o.help === null && o.settings !== null);
  s.start();
  check("in play, H and LB ask for the hint (the page answers where one is on offer) and never open the help, and there is nothing to touch for it", s.state === 'playing' && s.key('KeyH') === 'hint' && s.pad('lb') === 'hint' && s.touch({ help: 'open' }) === null && s.touch({ hint: true }) === 'hint' && !s.guide() && s.help === null);
  s.pause();
  check('paused, H asks for it, and it opens over the pause', s.key('KeyH') === 'help' && s.pad('lb') === 'help' && s.touch({ help: 'open' }) === 'help' && s.guide() && s.state === 'paused' && s.help.from === 'paused');
  check('over the pause, Escape goes back and does not resume, and nothing under it is touched', s.key('Escape') === 'back' && s.key('KeyR') === null && s.key('KeyQ') === null && s.key('KeyP') === null && s.pad('x') === null && s.pad('y') === null && s.pad('a') === null && s.touch('resume') === null && s.touch('menu') === null && s.touch('restart') === null && s.key('Enter') === 'back');
  check('left, it is the pause again, and Escape goes on', s.unguide() && s.state === 'paused' && s.key('Escape') === 'resume' && s.resume() && s.state === 'playing');
  s.clear();
  check('on the cleared screen it is not there', s.state === 'cleared' && s.key('KeyH') === null && s.pad('lb') === null && !s.guide() && s.touch({ help: 'open' }) === null && s.touch({ hint: true }) === null);
  const c = createShell('playing', 1);
  c.curtain();
  check('behind the curtain it is not there', c.state === 'curtain' && c.key('KeyH') === null && !c.guide());
  const m = createShell('title', 2);
  m.guide();
  m.start();
  check('a change of state closes it', m.help === null);
  check('H is a key the shell keeps, so no control may be given it', Object.hasOwn(KEPT, 'KeyH'));
}

console.log('-- every page drawn, by keys, pad and thumbs');
{
  const known = new Set([...Object.values(C), ...Object.values(LIQUID).flatMap((l) => Object.values(l))].map((c) => c.toLowerCase()));
  const rgba = new Set([...known].map((hex) => `${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)}`));
  const ofPalette = (style) => known.has(String(style).toLowerCase()) || (/^rgba\((\d+),(\d+),(\d+),[\d.]+\)$/.exec(style) && rgba.has(/^rgba\((\d+,\d+,\d+)/.exec(style)[1]));
  const bad = [];
  let pages = 0;
  const ons = ['backward', 'on', 'back'];
  for (const touch of [false, true]) {
    const L = touch ? HELP_TOUCH : HELP;
    for (const show of SHOWS) {
      if ((show === 'thumbs') !== touch && show !== 'pad') continue;
      for (let page = 0; page < CHAPTERS.length; page++) {
        const ctx = recorder();
        const targets = [];
        drawHelp(ctx, { help: { ...openHelp('title'), page }, touch, clock: 1.3 + page, controls: shown(show) }, targets);
        pages++;
        const at = `${touch ? 'thumb' : 'desk'} ${show} page ${page + 1}`;
        if (!ctx.ops.length) bad.push(`${at}: nothing drawn`);
        if (!same(targets.map((t) => t.on?.help), ons)) bad.push(`${at}: targets ${JSON.stringify(targets.map((t) => t.on))}`);
        const least = touch ? 38 : 13;
        for (const t of targets) {
          if (t.w < least || t.h < least) bad.push(`${at}: a target ${t.w} by ${t.h}`);
          if (t.x < 0 || t.y < 0 || t.x + t.w > 480 || t.y + t.h > 270) bad.push(`${at}: a target off the screen at ${t.x}, ${t.y}`);
        }
        for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
          const a = targets[i];
          const b = targets[j];
          if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) bad.push(`${at}: targets ${i} and ${j} overlap`);
        }
        const off = ctx.ops.find((o) => ![o.x, o.y, o.w, o.h].every(Number.isInteger) || o.x < 0 || o.y < 0 || o.x + o.w > 480 || o.y + o.h > 270);
        if (off) bad.push(`${at}: a rectangle ${off.x}, ${off.y}, ${off.w} by ${off.h}`);
        const colour = ctx.ops.find((o) => !ofPalette(o.style));
        if (colour) bad.push(`${at}: the colour ${colour.style}`);
        const low = Math.max(...ctx.ops.filter((o) => !(o.w === 480 && o.h === 270)).map((o) => o.y + o.h));
        if (low > L.y + L.h) bad.push(`${at}: drawn to ${low}, past the panel's ${L.y + L.h}`);
      }
    }
  }
  check('there are pages to draw', pages >= 3 * CHAPTERS.length, `${pages} pages`);
  check('each page has its three targets, in order, none under the least, none over another, and nothing else', bad.length === 0, bad.slice(0, 4).join('; ') || `${pages} pages`);
  const one = (clock, page = 0) => {
    const ctx = recorder();
    drawHelp(ctx, { help: { ...openHelp('title'), page }, touch: false, clock, controls: shown('keys') }, []);
    return ctx.ops;
  };
  check('a page is moved by the shell\'s clock alone: the same clock draws the same, a move on draws another', same(one(2), one(2)) && !same(one(2), one(2 + 1 / PICTURE.muralRate)));
  check('a page out of range is drawn as the nearest', same(one(2, 99), one(2, CHAPTERS.length - 1)) && same(one(2, -3), one(2, 0)));
  const entry = (touch) => {
    const ctx = recorder();
    const targets = [];
    const w = drawHelpEntry(ctx, 6, 6, touch, targets);
    return { ctx, targets, w };
  };
  const eDesk = entry(false);
  const eThumb = entry(true);
  check('the entry that opens it is one plate and one target, {help: open}, of the least size, in the palette', [eDesk, eThumb].every((e) => e.targets.length === 1 && same(e.targets[0].on, { help: 'open' }) && e.ctx.ops.every((o) => ofPalette(o.style))) && eDesk.targets[0].h >= 13 && eThumb.targets[0].w >= 38 && eThumb.targets[0].h >= 38 && eDesk.w > 0 && eThumb.w > 0, `desk ${eDesk.targets[0].w} by ${eDesk.targets[0].h}, thumb ${eThumb.targets[0].w} by ${eThumb.targets[0].h}`);
}

console.log(failed ? `\n${failed} FAILED` : '\nall ok');
process.exit(failed ? 1 : 0);
